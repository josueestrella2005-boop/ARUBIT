"use strict";

/*
 * ARUBIT Admin Server
 * Servidor local sin dependencias para el panel administrativo.
 *
 * - Sirve el panel y, en loopback, la página pública para previsualizar.
 * - Guarda content/*.json con escritura atómica y validación previa.
 * - Recibe imágenes (PNG/JPG/WebP) y fichas PDF por carga binaria controlada.
 * - Exige sesión y token CSRF para toda la API administrativa.
 *
 * Basado en el panel de ARULINK. Escucha en 127.0.0.1 por defecto.
 */

const http = require("node:http");
const fs = require("node:fs/promises");
const fssync = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {
  createAuthStore,
  verifyPassword,
  passwordProblem,
  emailValid,
  normalizeEmail,
} = require("./auth/store");

const ROOT = path.resolve(__dirname, "..");
const CONTENT_DIR = path.join(ROOT, "content");
const UPLOAD_DIR = path.join(ROOT, "assets", "uploads");
const DOCUMENT_DIR = path.join(ROOT, "assets", "documentos");
const PORT = Number(process.env.ADMIN_PORT || 8001);
const HOST = process.env.ADMIN_HOST || "127.0.0.1";

const auth = createAuthStore();

const SESSION_COOKIE = "arubit_admin_session";
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const PUBLIC_ADMIN_FILES = new Set(["/admin/login.html", "/admin/login.css", "/admin/login.js"]);

const MAX_JSON = 2 * 1024 * 1024;
const MAX_IMAGE = 8 * 1024 * 1024;
const MAX_PDF = 20 * 1024 * 1024;

const ALLOWED_ORIGINS = new Set([
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  ...(process.env.ADMIN_ORIGIN || "").split(",").map((value) => value.trim()).filter(Boolean),
]);

// Defensa contra DNS rebinding: solo se atienden hosts conocidos.
const ALLOWED_HOSTS = new Set([
  `localhost:${PORT}`,
  `127.0.0.1:${PORT}`,
  `[::1]:${PORT}`,
  ...(process.env.ARUBIT_ALLOWED_HOSTS || "")
    .split(",")
    .map((value) => value.trim().replace(/^https?:\/\//, "").replace(/\/$/, ""))
    .filter(Boolean),
  ...[...ALLOWED_ORIGINS].map((origin) => {
    try {
      return new URL(origin).host;
    } catch {
      return "";
    }
  }).filter(Boolean),
]);

const FILES = {
  software: "software.json",
  promociones: "promociones.json",
  servicios: "servicios.json",
  textos: "textos.json",
  imagenes: "imagenes.json",
  documentos: "documentos.json",
  contacto: "contacto.json",
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
};

class ApiError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields || null;
  }
}

const hash = (value) => crypto.createHash("sha256").update(value).digest("hex");
const today = () => new Date().toISOString().slice(0, 10);

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value) {
  return typeof value === "string" ? value : value == null ? "" : String(value);
}

function cleanText(value, field, max, required = true) {
  const result = text(value).trim();
  if (required && !result) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: "Este campo es obligatorio." },
    ]);
  }
  if (result.length > max) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: `Máximo ${max} caracteres.` },
    ]);
  }
  return result;
}

function cleanArray(value, field, maxItems = 30, maxLength = 160) {
  if (value == null) return [];
  if (!Array.isArray(value)) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: "Debe ser una lista." },
    ]);
  }
  if (value.length > maxItems) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: `Máximo ${maxItems} elementos.` },
    ]);
  }
  return value
    .map((item) => {
      if (isObject(item)) {
        return text(item.texto ?? item.nombre ?? item.titulo).trim();
      }
      return text(item).trim();
    })
    .filter(Boolean)
    .map((item) => {
      if (item.length > maxLength) {
        throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
          { field, message: `Cada elemento puede tener hasta ${maxLength} caracteres.` },
        ]);
      }
      return item;
    });
}

function safePath(value, field, folders) {
  const result = text(value).trim();
  if (!result) return "";
  if (result.length > 300 || !folders.some((folder) => result.startsWith(folder))) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: "La ruta del archivo no es válida." },
    ]);
  }
  if (result.includes("..") || result.includes("\\") || result.includes("\0")) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: "La ruta del archivo no es válida." },
    ]);
  }
  return result;
}

function safeLink(value, field, required = false) {
  const result = cleanText(value, field, 500, required);
  if (!result) return "";
  if (
    !/^https?:\/\//i.test(result) &&
    !/^#[\w-]+$/.test(result) &&
    !/^\/[\w./-]+$/.test(result) &&
    !/^mailto:[^\s]+$/i.test(result) &&
    !/^tel:[+\d\s().-]+$/i.test(result)
  ) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: "Usa una URL http(s), un ancla, mailto: o tel:." },
    ]);
  }
  return result;
}

function validateDate(value, field, required = false) {
  const result = cleanText(value, field, 10, required);
  if (!result) return "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(result) || Number.isNaN(Date.parse(`${result}T00:00:00Z`))) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field, message: "Usa una fecha válida (AAAA-MM-DD)." },
    ]);
  }
  return result;
}

// ---------- Validación del catálogo ----------

const ESTADOS = ["disponible", "prototipo", "desarrollo"];
const UPLOAD_FOLDERS = ["/assets/uploads/", "/assets/img/"];
const DOC_FOLDERS = ["/assets/documentos/"];

function slugify(value) {
  return text(value)
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function invalid(field, message) {
  return new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [{ field, message }]);
}

function videoLink(value, field) {
  const result = safeLink(value, field, false);
  if (result && !/^https:\/\//i.test(result)) throw invalid(field, "El video debe ser un enlace https.");
  return result;
}

function cleanPairsList(value, field, a, b, maxItems, maxA, maxB) {
  if (value == null) return [];
  if (!Array.isArray(value)) throw invalid(field, "Debe ser una lista.");
  if (value.length > maxItems) throw invalid(field, `Máximo ${maxItems} elementos.`);
  return value
    .filter(isObject)
    .map((pair, i) => ({
      [a]: cleanText(pair[a], `${field}.${i}.${a}`, maxA, false),
      [b]: cleanText(pair[b], `${field}.${i}.${b}`, maxB, false),
    }))
    .filter((pair) => pair[a] || pair[b]);
}

function validateSoftware(data) {
  if (!isObject(data) || !Array.isArray(data.items)) {
    throw new ApiError(422, "VALIDATION_ERROR", "El catálogo debe tener una lista items.");
  }
  if (data.items.length > 60) throw invalid("items", "Máximo 60 programas.");
  const seen = new Set();
  const items = data.items.map((item, index) => {
    if (!isObject(item)) throw invalid(`items.${index}`, "Elemento no válido.");
    const p = `items.${index}.`;
    const nombre = cleanText(item.nombre, `${p}nombre`, 80);
    let id = slugify(item.id) || slugify(nombre);
    if (!id) throw invalid(`${p}nombre`, "El nombre necesita letras o números.");
    while (seen.has(id)) id = `${id}-${index + 1}`;
    seen.add(id);
    const estado = text(item.estado).trim();
    if (!ESTADOS.includes(estado)) throw invalid(`${p}estado`, "Estado no válido.");
    const galeria = Array.isArray(item.galeria) ? item.galeria : [];
    if (galeria.length > 12) throw invalid(`${p}galeria`, "Máximo 12 capturas.");
    return {
      id,
      nombre,
      categoria: cleanText(item.categoria, `${p}categoria`, 60, false),
      estado,
      resumen: cleanText(item.resumen, `${p}resumen`, 200),
      descripcion: cleanText(item.descripcion, `${p}descripcion`, 3000, false),
      publico: cleanText(item.publico, `${p}publico`, 300, false),
      funciones: cleanArray(item.funciones, `${p}funciones`, 20, 160),
      beneficios: cleanPairsList(item.beneficios, `${p}beneficios`, "titulo", "texto", 8, 60, 240),
      plataformas: cleanArray(item.plataformas, `${p}plataformas`, 8, 30),
      tecnologias: cleanArray(item.tecnologias, `${p}tecnologias`, 12, 40),
      faq: cleanPairsList(item.faq, `${p}faq`, "pregunta", "respuesta", 12, 160, 600),
      imagen: safePath(item.imagen, `${p}imagen`, UPLOAD_FOLDERS),
      galeria: galeria.map((g, i) => safePath(g, `${p}galeria.${i}`, UPLOAD_FOLDERS)).filter(Boolean),
      demoUrl: safeLink(item.demoUrl, `${p}demoUrl`, false),
      videoUrl: videoLink(item.videoUrl, `${p}videoUrl`),
      documento: safePath(item.documento, `${p}documento`, DOC_FOLDERS),
      precio: cleanText(item.precio, `${p}precio`, 60, false),
      lanzamiento: cleanText(item.lanzamiento, `${p}lanzamiento`, 40, false),
      destacado: item.destacado === true,
      publicado: item.publicado !== false,
      actualizado: validateDate(item.actualizado, `${p}actualizado`, false) || today(),
    };
  });
  return { items };
}

function orderValue(value, fallback) {
  const raw = Number(value);
  return Number.isFinite(raw) ? Math.min(9999, Math.max(0, Math.round(raw))) : fallback;
}

function itemsList(data, label, max) {
  if (!isObject(data) || !Array.isArray(data.items)) {
    throw new ApiError(422, "VALIDATION_ERROR", `El archivo de ${label} no tiene el formato esperado.`);
  }
  if (data.items.length > max) {
    throw new ApiError(422, "VALIDATION_ERROR", `No se pueden guardar más de ${max} ${label}.`);
  }
  return data.items;
}

function oneOf(value, field, allowed, fallback) {
  const result = text(value || fallback);
  if (!allowed.includes(result)) throw invalid(field, "Selecciona una opción válida.");
  return result;
}

const PROMO_ICONOS = ["rayo", "regalo", "estrella", "escudo"];

function validatePromociones(data) {
  const items = itemsList(data, "promociones", 50);
  return {
    items: items.map((item, index) => {
      if (!isObject(item)) throw invalid(`items.${index}`, "Elemento no válido.");
      const p = `items.${index}.`;
      const fecha_inicio = validateDate(item.fecha_inicio, `${p}fecha_inicio`);
      const fecha_fin = validateDate(item.fecha_fin, `${p}fecha_fin`);
      if (fecha_inicio && fecha_fin && fecha_fin < fecha_inicio) {
        throw invalid(`${p}fecha_fin`, "La fecha final no puede ser anterior al inicio.");
      }
      return {
        titulo: cleanText(item.titulo, `${p}titulo`, 100),
        descripcion: cleanText(item.descripcion, `${p}descripcion`, 500, false),
        icono: oneOf(item.icono, `${p}icono`, PROMO_ICONOS, "rayo"),
        software: slugify(item.software),
        boton_texto: cleanText(item.boton_texto, `${p}boton_texto`, 60, false),
        activa: item.activa !== false,
        fecha_inicio,
        fecha_fin,
        mostrar_barra: item.mostrar_barra === true,
        mostrar_seccion: item.mostrar_seccion !== false,
        orden: orderValue(item.orden, index + 1),
      };
    }),
  };
}

const SERVICIO_ICONOS = ["codigo", "web", "movil", "ia", "nube", "soporte", "datos", "automatizacion"];

function validateServicios(data) {
  const items = itemsList(data, "servicios", 30);
  return {
    items: items.map((item, index) => {
      if (!isObject(item)) throw invalid(`items.${index}`, "Elemento no válido.");
      const p = `items.${index}.`;
      return {
        titulo: cleanText(item.titulo, `${p}titulo`, 100),
        descripcion: cleanText(item.descripcion, `${p}descripcion`, 700, false),
        icono: oneOf(item.icono, `${p}icono`, SERVICIO_ICONOS, "codigo"),
        imagen: safePath(item.imagen, `${p}imagen`, UPLOAD_FOLDERS),
        caracteristicas: cleanArray(item.caracteristicas, `${p}caracteristicas`, 12, 160),
        boton_texto: cleanText(item.boton_texto, `${p}boton_texto`, 60, false),
        boton_url: safeLink(item.boton_url, `${p}boton_url`, false),
        activo: item.activo !== false,
        orden: orderValue(item.orden, index + 1),
      };
    }),
  };
}

function validateDocumentos(data) {
  const items = itemsList(data, "documentos", 100);
  return {
    items: items.map((item, index) => {
      if (!isObject(item)) throw invalid(`items.${index}`, "Elemento no válido.");
      const p = `items.${index}.`;
      const archivo = safePath(item.archivo, `${p}archivo`, DOC_FOLDERS);
      if (!archivo || !/\.pdf$/i.test(archivo)) throw invalid(`${p}archivo`, "Sube un archivo PDF.");
      return {
        titulo: cleanText(item.titulo, `${p}titulo`, 140),
        descripcion: cleanText(item.descripcion, `${p}descripcion`, 500, false),
        archivo,
        fecha: validateDate(item.fecha, `${p}fecha`),
        publico: item.publico !== false,
      };
    }),
  };
}

function validateImagenes(data) {
  if (!isObject(data)) throw new ApiError(422, "VALIDATION_ERROR", "El archivo de imágenes no tiene el formato esperado.");
  const allowed = ["/assets/uploads/"];
  return {
    logo: safePath(data.logo, "logo", allowed),
    favicon: safePath(data.favicon, "favicon", allowed),
    portada: safePath(data.portada, "portada", allowed),
  };
}

function validateContacto(data) {
  if (!isObject(data)) throw new ApiError(422, "VALIDATION_ERROR", "El archivo de contacto no tiene el formato esperado.");
  const whatsapp = text(data.whatsapp).replace(/\D/g, "");
  if (!/^\d{9,15}$/.test(whatsapp)) {
    throw invalid("whatsapp", "Escribe el número con código de país, solo dígitos. Ej.: 593991234567.");
  }
  const telefono = cleanText(data.telefono, "telefono", 30, false);
  if (telefono && !/^[+\d\s().-]{7,30}$/.test(telefono)) throw invalid("telefono", "Usa un teléfono válido.");
  const correo = cleanText(data.correo, "correo", 254, false);
  if (correo && !emailValid(correo)) throw invalid("correo", "Correo no válido.");
  const social = (field) => {
    const value = cleanText(data[field], field, 300, false);
    if (value && !/^https:\/\//i.test(value)) throw invalid(field, "Usa un enlace que empiece con https://.");
    return value;
  };
  return {
    whatsapp,
    mensaje_whatsapp: cleanText(data.mensaje_whatsapp, "mensaje_whatsapp", 300, false),
    telefono,
    correo,
    direccion: cleanText(data.direccion, "direccion", 180, false),
    ciudad: cleanText(data.ciudad, "ciudad", 80, false),
    horario: cleanText(data.horario, "horario", 120, false),
    facebook: social("facebook"),
    instagram: social("instagram"),
    tiktok: social("tiktok"),
    linkedin: social("linkedin"),
    youtube: social("youtube"),
    appUrl: social("appUrl"),
  };
}

// Textos fijos de la página. Todo es opcional: lo vacío conserva el texto del HTML.
const TEXTOS_CAMPOS = {
  boton_cabecera: 40,
  portada_etiqueta: 80,
  portada_titulo_inicio: 60,
  portada_palabras: 300,
  portada_titulo_fin: 60,
  portada_subtitulo: 400,
  portada_boton_1: 50,
  portada_boton_2: 50,
  portada_chip_1: 60,
  portada_chip_2: 60,
  portada_chip_3: 60,
  franja: 400,
  vitrina_etiqueta: 60,
  vitrina_titulo: 120,
  vitrina_texto: 200,
  catalogo_etiqueta: 60,
  catalogo_titulo: 120,
  catalogo_texto: 300,
  promos_etiqueta: 60,
  promos_titulo: 120,
  servicios_etiqueta: 60,
  servicios_titulo: 120,
  servicios_texto: 300,
  porque_etiqueta: 60,
  porque_titulo: 120,
  sectores_etiqueta: 60,
  sectores_titulo: 120,
  sectores_texto: 300,
  sectores: 600,
  roadmap_etiqueta: 60,
  roadmap_titulo: 120,
  roadmap_texto: 300,
  proceso_etiqueta: 60,
  proceso_titulo: 120,
  preguntas_etiqueta: 60,
  preguntas_titulo: 120,
  documentos_etiqueta: 60,
  documentos_titulo: 120,
  documentos_texto: 300,
  contacto_etiqueta: 60,
  contacto_titulo: 120,
  contacto_texto: 300,
  contacto_boton: 50,
  pie_descripcion: 120,
};

function validateTextos(data) {
  if (!isObject(data)) throw new ApiError(422, "VALIDATION_ERROR", "El archivo de textos no tiene el formato esperado.");
  const result = {};
  for (const [key, max] of Object.entries(TEXTOS_CAMPOS)) {
    result[key] = cleanText(data[key], key, max, false);
  }
  result.porque = cleanPairsList(data.porque, "porque", "titulo", "texto", 9, 80, 240);
  result.pasos = cleanPairsList(data.pasos, "pasos", "titulo", "texto", 8, 80, 240);
  result.preguntas = cleanPairsList(data.preguntas, "preguntas", "pregunta", "respuesta", 20, 200, 1000);
  return result;
}

const VALIDATORS = {
  software: validateSoftware,
  promociones: validatePromociones,
  servicios: validateServicios,
  textos: validateTextos,
  imagenes: validateImagenes,
  documentos: validateDocumentos,
  contacto: validateContacto,
};

function json(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

function fail(res, error) {
  if (error instanceof ApiError) {
    json(res, error.status, {
      ok: false,
      error: { code: error.code, message: error.message, fields: error.fields },
    });
    return;
  }
  console.error("[admin] error inesperado:", error);
  json(res, 500, {
    ok: false,
    error: { code: "INTERNAL_ERROR", message: "No se pudo completar la operación." },
  });
}

async function readBody(req, max) {
  const declared = Number(req.headers["content-length"] || 0);
  if (declared > max) {
    throw new ApiError(413, "TOO_LARGE", "El archivo es demasiado grande.");
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const finish = (error, value) => {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve(value);
    };
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > max) {
        finish(new ApiError(413, "TOO_LARGE", "El archivo es demasiado grande."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => finish(null, Buffer.concat(chunks)));
    req.on("error", (error) => finish(error));
    req.on("aborted", () => finish(new ApiError(400, "ABORTED", "La carga fue cancelada.")));
  });
}

async function readJson(req) {
  const raw = await readBody(req, MAX_JSON);
  try {
    return JSON.parse(raw.toString("utf8"));
  } catch {
    throw new ApiError(400, "INVALID_JSON", "El cuerpo de la solicitud no es JSON válido.");
  }
}

async function atomicWrite(file, content) {
  const directory = path.dirname(file);
  await fs.mkdir(directory, { recursive: true });
  const temporary = path.join(
    directory,
    `.${path.basename(file)}.${process.pid}.${crypto.randomBytes(5).toString("hex")}.tmp`
  );
  await fs.writeFile(temporary, content, { mode: 0o644 });
  await fs.rename(temporary, file);
}

async function readContent(key) {
  const filename = FILES[key];
  if (!filename) throw new ApiError(404, "NOT_FOUND", "Sección desconocida.");
  const file = path.join(CONTENT_DIR, filename);
  let raw;
  try {
    raw = await fs.readFile(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    // Archivo que aún no existe: se crea con una estructura vacía.
    raw = ["software", "promociones", "servicios", "documentos"].includes(key) ? '{\n  "items": []\n}\n' : "{}\n";
    await fs.writeFile(file, raw, { flag: "wx" }).catch(() => {});
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new ApiError(500, "INVALID_CONTENT", `El archivo ${filename} no contiene JSON válido.`);
  }
  return { key, file, raw, data, version: hash(raw) };
}

function isAllowedOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  return ALLOWED_ORIGINS.has(origin);
}

function requireJsonRequest(req) {
  if (!isAllowedOrigin(req)) {
    throw new ApiError(403, "ORIGIN_DENIED", "Origen no autorizado.");
  }
  const type = String(req.headers["content-type"] || "");
  if (!type.toLowerCase().includes("application/json")) {
    throw new ApiError(415, "JSON_REQUIRED", "Se requiere Content-Type: application/json.");
  }
}

// ---------- Sesiones, cookies y CSRF ----------

function parseCookies(req) {
  const header = String(req.headers.cookie || "");
  const result = {};
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const name = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (name) result[name] = value;
  }
  return result;
}

function getSessionToken(req) {
  return parseCookies(req)[SESSION_COOKIE] || "";
}

function useSecureCookies(req) {
  const mode = String(process.env.ARUBIT_SECURE_COOKIES || "auto").toLowerCase();
  if (mode === "1" || mode === "true") return true;
  if (mode === "0" || mode === "false") return false;
  if (req.socket && req.socket.encrypted) return true;
  if (process.env.ARUBIT_TRUST_PROXY === "1") {
    const proto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
    if (proto === "https") return true;
  }
  return false;
}

function sessionCookie(req, token) {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${Math.floor(auth.maxMs / 1000)}`,
  ];
  if (useSecureCookies(req)) parts.push("Secure");
  return parts.join("; ");
}

function expiredSessionCookie(req) {
  const parts = [
    `${SESSION_COOKIE}=`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    "Max-Age=0",
    "Expires=Thu, 01 Jan 1970 00:00:00 GMT",
  ];
  if (useSecureCookies(req)) parts.push("Secure");
  return parts.join("; ");
}

function authenticate(req) {
  return auth.getSession(getSessionToken(req));
}

function sessionPayload(found) {
  return {
    ok: true,
    user: auth.publicUser(found.user),
    csrfToken: found.record.csrf,
    session: {
      idleMinutes: Math.round(auth.idleMs / 60000),
      maxHours: Math.round(auth.maxMs / 3600000),
      lastSeenAt: new Date(found.record.lastSeenAt).toISOString(),
      idleExpiresAt: new Date(found.record.lastSeenAt + auth.idleMs).toISOString(),
    },
  };
}

function requireAuth(req) {
  const found = authenticate(req);
  if (!found) {
    throw new ApiError(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  }
  return found;
}

function requireCsrf(req, found) {
  const sent = String(req.headers["x-csrf-token"] || "");
  const expected = String(found.record.csrf || "");
  const a = Buffer.from(sent);
  const b = Buffer.from(expected);
  const valid = a.length === b.length && a.length > 0 && crypto.timingSafeEqual(a, b);
  if (!valid) {
    throw new ApiError(403, "CSRF_INVALID", "La solicitud no se pudo verificar. Recarga la página.");
  }
  if (String(req.headers["sec-fetch-site"] || "") === "cross-site") {
    throw new ApiError(403, "CSRF_INVALID", "La solicitud no se pudo verificar. Recarga la página.");
  }
}

function clientIp(req) {
  // Detrás de un proxy de confianza (nginx/Cloudflare Tunnel) la IP real llega
  // en X-Forwarded-For. nginx la sobrescribe, no la acumula, para que un
  // cliente no pueda falsificarla.
  if (process.env.ARUBIT_TRUST_PROXY === "1") {
    const forwarded = String(req.headers["x-forwarded-for"] || "")
      .split(",")[0]
      .trim();
    if (forwarded) return ipv(forwarded);
  }
  return ipv(req.socket.remoteAddress || "");
}

function ipv(value) {
  return String(value || "").replace(/^::ffff:/, "");
}

function requestLogFields(req) {
  return {
    ip: clientIp(req),
    userAgent: String(req.headers["user-agent"] || "").slice(0, 160),
  };
}

async function loginRoute(req, res) {
  requireJsonRequest(req);
  const body = await readJson(req);
  const email = normalizeEmail(body && body.email);
  const password = typeof (body && body.password) === "string" ? body.password : "";
  const rate = auth.checkRate(clientIp(req), email);

  if (!rate.allowed) {
    auth.audit("login_rate_limited", { ...requestLogFields(req), email });
    res.setHeader("Retry-After", String(rate.retryAfter));
    throw new ApiError(
      429,
      "RATE_LIMITED",
      `Demasiados intentos fallidos. Inténtalo de nuevo en ${Math.max(1, Math.ceil(rate.retryAfter / 60))} minutos.`,
    );
  }

  if (!emailValid(email) || !password || password.length > 200) {
    auth.recordFailure(clientIp(req), email);
    auth.audit("login_failed", { ...requestLogFields(req), email, reason: "invalid_input" });
    throw new ApiError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
  }

  const user = auth.verifyCredentials(email, password);
  if (!user) {
    auth.recordFailure(clientIp(req), email);
    auth.audit("login_failed", { ...requestLogFields(req), email, reason: "invalid_credentials" });
    throw new ApiError(401, "INVALID_CREDENTIALS", "Correo o contraseña incorrectos.");
  }

  auth.clearFailures(clientIp(req), email);
  auth.markLogin(user, requestLogFields(req));
  const created = auth.createSession(user, requestLogFields(req));
  res.setHeader("Set-Cookie", sessionCookie(req, created.token));
  return json(res, 200, {
    ok: true,
    user: auth.publicUser(user),
    csrfToken: created.csrfToken,
    session: {
      idleMinutes: Math.round(auth.idleMs / 60000),
      maxHours: Math.round(auth.maxMs / 3600000),
      expiresAt: new Date(created.idleExpiresAt).toISOString(),
    },
  });
}

function sessionRoute(req, res) {
  const found = authenticate(req);
  if (!found) {
    throw new ApiError(401, "UNAUTHENTICATED", "Inicia sesión para continuar.");
  }
  return json(res, 200, sessionPayload(found));
}

function logoutRoute(req, res) {
  const found = requireAuth(req);
  requireCsrf(req, found);
  const token = getSessionToken(req);
  auth.revokeSession(token);
  auth.audit("logout", { ...requestLogFields(req), email: found.user.email, userId: found.user.id });
  res.setHeader("Set-Cookie", expiredSessionCookie(req));
  return json(res, 200, { ok: true });
}

async function passwordRoute(req, res) {
  const found = requireAuth(req);
  requireCsrf(req, found);
  requireJsonRequest(req);

  const body = await readJson(req);
  const current = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const next = typeof body.newPassword === "string" ? body.newPassword : "";
  const confirmation = typeof body.confirmPassword === "string" ? body.confirmPassword : "";

  if (!current) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field: "currentPassword", message: "Escribe tu contraseña actual." },
    ]);
  }
  if (!verifyPassword(current, found.user.passwordHash)) {
    auth.audit("password_change_failed", {
      ...requestLogFields(req),
      email: found.user.email,
      reason: "wrong_current_password",
    });
    throw new ApiError(422, "VALIDATION_ERROR", "La contraseña actual no es correcta.", [
      { field: "currentPassword", message: "La contraseña actual no es correcta." },
    ]);
  }
  if (next !== confirmation) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field: "confirmPassword", message: "Las contraseñas no coinciden." },
    ]);
  }
  const problem = passwordProblem(next, {
    email: found.user.email,
    currentHash: found.user.passwordHash,
  });
  if (problem) {
    throw new ApiError(422, "VALIDATION_ERROR", "Revisa los campos marcados.", [
      { field: "newPassword", message: problem },
    ]);
  }

  auth.setPassword(found.user.id, next, {
    event: "password_changed",
    email: found.user.email,
  });
  const revoked = auth.revokeAllSessionsFor(found.user.id);
  auth.audit("sessions_revoked", {
    email: found.user.email,
    userId: found.user.id,
    count: revoked,
    reason: "password_changed",
  });

  // Renueva la sesión actual tras el cambio de credencial.
  const rotated = auth.createSession(found.user, requestLogFields(req));
  res.setHeader("Set-Cookie", sessionCookie(req, rotated.token));
  return json(res, 200, {
    ok: true,
    message: "Contraseña actualizada. Las demás sesiones se cerraron.",
    csrfToken: rotated.csrfToken,
    user: auth.publicUser(found.user),
  });
}

function applySecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
}

async function bootstrap() {
  const keys = Object.keys(FILES);
  const entries = await Promise.all(keys.map((key) => readContent(key)));
  const data = {};
  const versions = {};
  const updated = {};
  for (const entry of entries) {
    data[entry.key] = entry.data;
    versions[entry.key] = entry.version;
    updated[entry.key] = (await fs.stat(entry.file)).mtime.toISOString();
  }
  return { ok: true, data, versions, updated, mode: "local", serverTime: new Date().toISOString() };
}

function detectImage(buffer) {
  if (buffer.length >= 8 && buffer[0] === 0x89 && buffer.toString("ascii", 1, 4) === "PNG") {
    return { ext: "png", mime: "image/png" };
  }
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

function detectPdf(buffer) {
  return buffer.length >= 5 && buffer.toString("ascii", 0, 5) === "%PDF-";
}

function safeFilename(value) {
  const decoded = (() => {
    try {
      return decodeURIComponent(value || "");
    } catch {
      return String(value || "");
    }
  })();
  const base = decoded
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
  const stem = base.replace(/\.[^.]+$/, "").slice(0, 50) || "archivo";
  return stem;
}

async function upload(req, found) {
  if (!isAllowedOrigin(req)) throw new ApiError(403, "ORIGIN_DENIED", "Origen no autorizado.");
  const kind = String(req.headers["x-upload-type"] || "").toLowerCase();
  if (!["image", "document"].includes(kind)) {
    throw new ApiError(400, "INVALID_TYPE", "Tipo de archivo no permitido.");
  }
  const max = kind === "image" ? MAX_IMAGE : MAX_PDF;
  const buffer = await readBody(req, max);
  const filename = safeFilename(req.headers["x-filename"]);
  if (kind === "image") {
    const image = detectImage(buffer);
    if (!image) {
      throw new ApiError(415, "INVALID_IMAGE", "Solo se permiten imágenes PNG, JPG o WebP.");
    }
    const name = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}-${filename}.${image.ext}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await atomicWrite(path.join(UPLOAD_DIR, name), buffer);
    auth.audit("file_uploaded", {
      kind: "image",
      email: found?.user?.email || "",
      path: `/assets/uploads/${name}`,
      size: buffer.length,
    });
    return { ok: true, path: `/assets/uploads/${name}`, mime: image.mime, size: buffer.length };
  }
  if (!detectPdf(buffer)) {
    throw new ApiError(415, "INVALID_PDF", "El archivo no es un PDF válido.");
  }
  const name = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}-${filename}.pdf`;
  await fs.mkdir(DOCUMENT_DIR, { recursive: true });
  await atomicWrite(path.join(DOCUMENT_DIR, name), buffer);
  auth.audit("file_uploaded", {
    kind: "document",
    email: found?.user?.email || "",
    path: `/assets/documentos/${name}`,
    size: buffer.length,
  });
  return { ok: true, path: `/assets/documentos/${name}`, mime: "application/pdf", size: buffer.length };
}

async function saveContent(req, key, found) {
  requireJsonRequest(req);
  if (!VALIDATORS[key]) throw new ApiError(404, "NOT_FOUND", "Sección desconocida.");
  const body = await readJson(req);
  if (!isObject(body) || !Object.prototype.hasOwnProperty.call(body, "data")) {
    throw new ApiError(400, "INVALID_BODY", "La solicitud debe incluir data.");
  }
  if (!body.expectedVersion || typeof body.expectedVersion !== "string") {
    throw new ApiError(400, "VERSION_REQUIRED", "Falta la versión del contenido.");
  }
  const current = await readContent(key);
  if (current.version !== body.expectedVersion) {
    throw new ApiError(409, "VERSION_CONFLICT", "El contenido cambió desde que se abrió el panel. Recarga antes de guardar.");
  }
  const normalized = VALIDATORS[key](body.data);
  const serialized = `${JSON.stringify(normalized, null, 2)}\n`;
  auth.backupContent(key, current.raw);
  await atomicWrite(current.file, serialized);
  const version = hash(serialized);
  auth.audit("content_saved", {
    key,
    email: found?.user?.email || "",
    userId: found?.user?.id || "",
    bytes: serialized.length,
  });
  return {
    ok: true,
    data: normalized,
    version,
    savedAt: new Date().toISOString(),
    file: path.relative(ROOT, current.file),
  };
}

async function serveStatic(req, res, pathname, found) {
  let requested = pathname;
  if (requested === "/") requested = "/index.html";
  if (requested === "/admin") {
    res.writeHead(301, { Location: "/admin/" });
    res.end();
    return;
  }

  const isAdminArea =
    requested === "/admin/" ||
    requested.startsWith("/admin/");

  if (requested === "/admin/") {
    requested = found ? "/admin/index.html" : "/admin/login.html";
  } else if (requested.endsWith("/")) {
    requested += "index.html";
  }

  if (isAdminArea && !found && !PUBLIC_ADMIN_FILES.has(requested)) {
    res.writeHead(302, {
      Location: "/admin/",
      "Cache-Control": "no-store",
    });
    res.end();
    return;
  }

  const allowedPrefixes = [
    "/index.html",
    "/software.html",
    "/css/",
    "/js/",
    "/assets/",
    "/content/",
    "/admin/",
    "/robots.txt",
    "/sitemap.xml",
  ];
  if (!allowedPrefixes.some((prefix) => requested === prefix || requested.startsWith(prefix))) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }

  let decoded;
  try {
    decoded = decodeURIComponent(requested);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Solicitud inválida");
    return;
  }
  if (decoded.includes("\0") || decoded.split("/").includes("..")) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Solicitud inválida");
    return;
  }

  const file = path.resolve(ROOT, `.${decoded}`);
  if (!file.startsWith(`${ROOT}${path.sep}`)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Acceso denegado");
    return;
  }

  let stat;
  try {
    stat = await fs.stat(file);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }
  if (!stat.isFile()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("No encontrado");
    return;
  }

  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || "application/octet-stream";
  const isAdmin = decoded.startsWith("/admin/");
  res.writeHead(200, {
    "Content-Type": type,
    "Content-Length": stat.size,
    "Cache-Control": isAdmin ? "no-store" : "no-cache",
    "X-Content-Type-Options": "nosniff",
    ...(isAdmin
      ? {
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "no-referrer",
          "Content-Security-Policy":
            "default-src 'self'; img-src 'self' data: https:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none';",
        }
      : {}),
  });
  fssync.createReadStream(file).pipe(res);
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const pathname = url.pathname;
  const method = req.method || "GET";

  // DNS rebinding: solo hosts conocidos.
  const host = String(req.headers.host || "").toLowerCase();
  if (!ALLOWED_HOSTS.has(host)) {
    res.writeHead(421, {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end("Host no permitido");
    return;
  }


  // Endpoints de autenticación (públicos por definición).
  if (pathname === "/api/admin/login" && method === "POST") {
    return loginRoute(req, res);
  }
  if (pathname === "/api/admin/session" && method === "GET") {
    return sessionRoute(req, res);
  }

  // Todo lo demás bajo /api/admin/ exige sesión válida y, si modifica,
  // token CSRF ligado a la sesión.
  if (pathname.startsWith("/api/admin/")) {
    const found = requireAuth(req);
    if (MUTATING_METHODS.has(method)) requireCsrf(req, found);

    if (pathname === "/api/admin/logout" && method === "POST") {
      return logoutRoute(req, res);
    }
    if (pathname === "/api/admin/password" && method === "POST") {
      return passwordRoute(req, res);
    }
    if (pathname === "/api/admin/health" && method === "GET") {
      return json(res, 200, {
        ok: true,
        mode: "local",
        authentication: "required",
        serverTime: new Date().toISOString(),
      });
    }
    if (pathname === "/api/admin/content" && method === "GET") {
      return json(res, 200, await bootstrap());
    }
    const saveMatch = pathname.match(/^\/api\/admin\/content\/([a-z]+)$/);
    if (saveMatch && method === "PUT") {
      return json(res, 200, await saveContent(req, saveMatch[1], found));
    }
    if (pathname === "/api/admin/upload" && method === "POST") {
      return json(res, 200, await upload(req, found));
    }
    throw new ApiError(404, "NOT_FOUND", "Endpoint no encontrado.");
  }

  if (pathname.startsWith("/api/")) {
    throw new ApiError(404, "NOT_FOUND", "Endpoint no encontrado.");
  }
  if (method !== "GET" && method !== "HEAD") {
    throw new ApiError(405, "METHOD_NOT_ALLOWED", "Método no permitido.");
  }
  const found = authenticate(req);
  return serveStatic(req, res, pathname, found);
}

const server = http.createServer((req, res) => {
  applySecurityHeaders(res);
  route(req, res).catch((error) => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    fail(res, error);
  });
});

server.on("error", (error) => {
  console.error("[admin] no se pudo iniciar:", error.message);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`[admin] ARUBIT Admin en http://${HOST}:${PORT}/admin/`);
  console.log(`[admin] Autenticación activa · ${auth.count()} administrador(es)`);
  console.log(`[admin] Datos privados en ${auth.dataDir}`);
  if (auth.count() === 0) {
    console.log("[admin] Crea el primer administrador con: node server/create-admin.js");
  }
  console.log(`[admin] Panel local únicamente. No exponer este puerto a internet.`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    console.log(`[admin] cerrando (${signal})`);
      server.close(() => process.exit(0));
  });
}
