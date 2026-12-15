"use strict";

/*
 * ARUBIT · panel administrativo
 * HTML/CSS/JS sin frameworks, con la misma estructura que el panel de Arulink.
 * Guarda contra server/admin-server.js, que valida y escribe content/*.json.
 * Todo dato que viene del contenido pasa por esc() antes de entrar al HTML.
 */
if (
  location.protocol === "http:" &&
  location.hostname !== "127.0.0.1" &&
  location.hostname !== "localhost"
) {
  location.replace(`https://${location.hostname}${location.pathname}${location.search}`);
}

(() => {
  const API = "/api/admin";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const ICON_PATHS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    tag: '<path d="M20.6 13.4 11.4 4.2A2 2 0 0 0 10 3.6H4a1 1 0 0 0-1 1v6a2 2 0 0 0 .6 1.4l9.2 9.2a2 2 0 0 0 2.8 0l5-5a2 2 0 0 0 0-2.8Z"/><circle cx="7.5" cy="7.5" r="1"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
    type: '<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.9.33 1.78.62 2.63a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.85.29 1.73.5 2.63.62A2 2 0 0 1 22 16.92Z"/>',
    external: '<path d="M15 3h6v6M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    refresh: '<path d="M20 11a8.1 8.1 0 0 0-15.5-4A8.1 8.1 0 0 0 4 12"/><path d="M4 4v7h7"/><path d="M4 13a8.1 8.1 0 0 0 15.5 4A8.1 8.1 0 0 0 20 12"/><path d="M20 20v-7h-7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="m3 3 18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a18.7 18.7 0 0 1-2.1 3.2"/><path d="M6.6 6.6C3.6 8.4 2 12 2 12s3.5 7 10 7a10.9 10.9 0 0 0 5.4-1.4"/>',
    trash: '<path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4M12 17h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
    headphones: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3v5ZM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3v5Z"/>',
    star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2Z"/>',
    bolt: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8Z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    spark: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3"/>',
    cloud: '<path d="M17.5 19H7a5 5 0 1 1 1-9.9A6 6 0 0 1 19.4 11 4 4 0 0 1 17.5 19Z"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
    arrowUp: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    circle: '<circle cx="12" cy="12" r="9"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 8.6-8.6"/><path d="m16 7 3 3"/><path d="m18 5 3 3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  };

  const ROUTES = {
    dashboard: { title: "Dashboard", eyebrow: "Vista general" },
    software: { title: "Software", eyebrow: "Contenido del sitio" },
    promociones: { title: "Promociones", eyebrow: "Contenido del sitio" },
    servicios: { title: "Servicios", eyebrow: "Contenido del sitio" },
    textos: { title: "Textos de la página", eyebrow: "Contenido del sitio" },
    imagenes: { title: "Imágenes", eyebrow: "Contenido del sitio" },
    documentos: { title: "Documentos", eyebrow: "Contenido del sitio" },
    contacto: { title: "Contacto y redes", eyebrow: "Contenido del sitio" },
    configuracion: { title: "Configuración", eyebrow: "Sistema" },
  };

  const ESTADOS = {
    disponible: { label: "Disponible", kind: "success", hint: "Listo para usar hoy" },
    prototipo: { label: "Prototipo", kind: "warning", hint: "Se puede ver y probar" },
    desarrollo: { label: "En desarrollo", kind: "info", hint: "Lo estamos construyendo" },
  };

  const PROMO_ICONOS = [["rayo", "Rayo", "bolt"], ["regalo", "Regalo", "gift"], ["estrella", "Estrella", "star"], ["escudo", "Escudo", "shield"]];
  const SERVICIO_ICONOS = [
    ["codigo", "Código", "code"], ["web", "Web", "globe"], ["movil", "Celular", "mobile"], ["ia", "Inteligencia artificial", "spark"],
    ["nube", "Nube", "cloud"], ["soporte", "Soporte", "headphones"], ["datos", "Datos y reportes", "database"], ["automatizacion", "Automatización", "cog"],
  ];

  const state = {
    data: null,
    versions: {},
    updated: {},
    route: "dashboard",
    currentHash: "#/dashboard",
    loading: true,
    error: "",
    saving: false,
    dirty: false,
    drawerDirty: false,
    user: null,
    csrf: "",
    session: null,
    drawer: null,
    confirm: null,
    media: null,
    sidebarOpen: false,
  };

  const icon = (name, className = "") =>
    `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.circle}</svg>`;

  const esc = (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");

  // Solo rutas propias para <img src>.
  const assetSrc = (value) => (typeof value === "string" && /^\/assets\/[\w./-]+$/.test(value) && !value.includes("..") ? value : "");

  const clone = (value) => JSON.parse(JSON.stringify(value));
  const list = (key) => (state.data && state.data[key] && Array.isArray(state.data[key].items) ? state.data[key].items : []);
  const softwares = () => list("software");
  const promotions = () => list("promociones");
  const services = () => list("servicios");
  const documents = () => list("documentos");

  function localToday() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  }

  function formatDate(value) {
    if (!value) return "";
    const [y, m, d] = String(value).split("-").map(Number);
    if (!y || !m || !d) return String(value);
    return new Date(y, m - 1, d).toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric" });
  }

  function formatStamp(iso) {
    if (!iso) return "Sin registro";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "Sin registro";
    return date.toLocaleString("es-EC", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  }

  function promoState(promo) {
    if (promo.activa === false) return { key: "inactive", label: "Inactiva" };
    const today = localToday();
    if (promo.fecha_inicio && promo.fecha_inicio > today) return { key: "scheduled", label: "Programada" };
    if (promo.fecha_fin && promo.fecha_fin < today) return { key: "expired", label: "Vencida" };
    return { key: "active", label: "Activa" };
  }

  function badge(label, kind = "muted") {
    return `<span class="badge badge-${kind}">${esc(label)}</span>`;
  }

  function initials(name) {
    const words = String(name || "").replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "A";
    return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
  }

  function truncate(value, length) {
    const textValue = String(value || "");
    return textValue.length > length ? `${textValue.slice(0, length - 1)}…` : textValue;
  }

  function toast(title, type = "success", detail = "") {
    const stack = $("#toast-stack");
    if (!stack) return;
    const item = document.createElement("div");
    item.className = `toast toast-${type}`;
    const iconName = type === "error" ? "alert" : type === "info" ? "info" : "check";
    item.innerHTML = `
      <span class="toast-icon">${icon(iconName)}</span>
      <span class="toast-copy"><strong>${esc(title)}</strong>${detail ? `<small>${esc(detail)}</small>` : ""}</span>
      <button class="toast-close" type="button" aria-label="Cerrar aviso">×</button>
    `;
    stack.append(item);
    const remove = () => item.remove();
    item.querySelector(".toast-close").addEventListener("click", remove);
    setTimeout(remove, 5200);
  }

  async function request(path, options = {}) {
    const method = String(options.method || "GET").toUpperCase();
    const headers = { ...(options.headers || {}) };
    if (method !== "GET" && method !== "HEAD" && state.csrf) headers["X-CSRF-Token"] = state.csrf;
    let response;
    try {
      response = await fetch(`${API}${path}`, { cache: "no-store", credentials: "same-origin", ...options, headers });
    } catch {
      throw new Error("No se pudo conectar con el servidor local. Verifica que admin-server.js esté ejecutándose.");
    }
    if (response.status === 401) {
      window.location.replace("/admin/");
      throw new Error("La sesión expiró. Vuelve a iniciar sesión.");
    }
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new Error(`El servidor respondió con HTTP ${response.status}.`);
    }
    if (!response.ok || payload.ok === false) {
      const error = new Error(payload.error?.message || `No se pudo completar la operación (HTTP ${response.status}).`);
      error.status = response.status;
      error.code = payload.error?.code;
      error.fields = payload.error?.fields || null;
      throw error;
    }
    return payload;
  }

  async function loadContent(silent = false) {
    if (!silent) {
      state.loading = true;
      state.error = "";
      render();
    }
    try {
      const payload = await request("/content");
      state.data = payload.data;
      state.versions = payload.versions || {};
      state.updated = payload.updated || {};
      state.loading = false;
      state.error = "";
      state.dirty = false;
      applyBrand();
      render();
      if (silent) toast("Contenido actualizado", "info");
    } catch (error) {
      state.loading = false;
      state.error = error.message;
      render();
    }
  }

  async function persist(key, data) {
    state.saving = true;
    updateChrome();
    try {
      const payload = await request(`/content/${key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data, expectedVersion: state.versions[key] }),
      });
      state.data[key] = payload.data;
      state.versions[key] = payload.version;
      state.updated[key] = payload.savedAt;
      state.dirty = false;
      state.drawerDirty = false;
      if (key === "imagenes") applyBrand();
      return payload;
    } finally {
      state.saving = false;
      updateChrome();
    }
  }

  async function uploadFile(file, type) {
    if (!file) throw new Error("Selecciona un archivo.");
    if (type === "image" && !/^image\/(png|jpeg|webp)$/i.test(file.type)) throw new Error("Usa una imagen PNG, JPG o WebP.");
    if (type === "document" && file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) throw new Error("Usa un archivo PDF.");
    const max = type === "image" ? 8 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > max) throw new Error(`El archivo supera el máximo de ${type === "image" ? "8" : "20"} MB.`);
    const payload = await request("/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Filename": encodeURIComponent(file.name),
        "X-Upload-Type": type,
      },
      body: file,
    });
    return payload.path;
  }

  // ---------- Errores de formulario ----------
  function setFieldError(form, name, message) {
    if (!form) return;
    const input = form.querySelector(`[name="${name}"]`);
    if (!input) {
      const box = form.querySelector(".drawer-body, .panel-body") || form;
      const note = document.createElement("p");
      note.className = "inline-error";
      note.textContent = message;
      box.prepend(note);
      return;
    }
    input.classList.add("invalid");
    input.setAttribute("aria-invalid", "true");
    const fieldBox = input.closest(".field") || input.parentElement;
    let target = fieldBox.querySelector(".field-error");
    if (!target) {
      target = document.createElement("p");
      target.className = "field-error";
      fieldBox.append(target);
    }
    target.textContent = message;
  }

  function clearFormErrors(form) {
    if (!form) return;
    form.querySelectorAll(".field-error, .inline-error").forEach((node) => node.remove());
    form.querySelectorAll(".invalid").forEach((node) => {
      node.classList.remove("invalid");
      node.removeAttribute("aria-invalid");
    });
  }

  function applyServerErrors(error, form) {
    if (!form || !Array.isArray(error.fields)) return;
    const seen = new Set();
    error.fields.forEach((item) => {
      const name = String(item.field || "").split(".").pop();
      if (!name || seen.has(name)) return;
      seen.add(name);
      setFieldError(form, name, item.message || "Revisa este dato.");
    });
    form.querySelector(".invalid")?.focus();
  }

  function showSaveError(error, form) {
    if (form) applyServerErrors(error, form);
    toast("No se pudo guardar", "error", error.message);
  }

  // ---------- Marco ----------
  function updateChrome() {
    const status = $("#save-status");
    const textNode = $("#save-status-text");
    if (!status || !textNode) return;
    status.classList.remove("dirty", "saving", "error");
    if (state.saving) {
      status.classList.add("saving");
      textNode.textContent = "Guardando…";
    } else if (state.error) {
      status.classList.add("error");
      textNode.textContent = "Sin conexión";
    } else if (state.dirty || state.drawerDirty) {
      status.classList.add("dirty");
      textNode.textContent = "Cambios sin guardar";
    } else {
      textNode.textContent = "Contenido sincronizado";
    }
    $("#menu-toggle")?.setAttribute("aria-expanded", String(state.sidebarOpen));
    document.body.classList.toggle("sidebar-open", state.sidebarOpen);
  }

  function applyBrand() {
    const logo = assetSrc(state.data?.imagenes?.logo);
    $$("[data-brand-mark]").forEach((node) => {
      node.innerHTML = logo ? `<img src="${esc(logo)}" alt="Arubit">` : `<b>[</b><i></i><b>]</b><span>arubit</span>`;
    });
  }

  function renderNav() {
    $$(".nav-item").forEach((item) => item.classList.toggle("active", item.dataset.route === state.route));
    if (!state.data) return;
    const values = {
      "nav-count-software": softwares().filter((item) => item.publicado !== false).length || "",
      "nav-count-promos": promotions().filter((item) => promoState(item).key === "active").length || "",
      "nav-count-servicios": services().filter((item) => item.activo !== false).length || "",
      "nav-count-docs": documents().filter((item) => item.publico !== false).length || "",
    };
    Object.entries(values).forEach(([id, value]) => {
      const node = document.getElementById(id);
      if (node) node.textContent = String(value);
    });
  }

  function pageHead(description, actions = "") {
    return `<div class="page-head"><div class="page-head-copy"><p>${esc(description)}</p></div>${actions ? `<div class="page-actions">${actions}</div>` : ""}</div>`;
  }

  function emptyState(iconName, title, description, action = "") {
    return `<div class="table-empty"><span class="table-empty-icon">${icon(iconName)}</span><strong>${esc(title)}</strong><p>${esc(description)}</p>${action}</div>`;
  }

  function metricCard(iconName, label, value, meta) {
    return `<article class="metric-card"><div class="metric-top"><span class="metric-label">${esc(label)}</span><span class="metric-icon">${icon(iconName)}</span></div><div class="metric-value">${esc(value)}</div><div class="metric-meta">${meta}</div></article>`;
  }

  function quickAction(iconName, title, hint, attrs) {
    return `<button class="quick-action" type="button" ${attrs}><span class="quick-icon">${icon(iconName)}</span><span class="quick-copy"><strong>${esc(title)}</strong><small>${esc(hint)}</small></span><span class="quick-arrow">→</span></button>`;
  }

  function overviewRow(iconName, title, detail, badgeHtml, route, label = "Editar") {
    return `<div class="overview-row"><span class="overview-icon">${icon(iconName)}</span><span class="overview-copy"><strong>${esc(title)}</strong><small>${esc(detail)}</small></span>${badgeHtml}<a class="row-edit" href="#/${route}">${esc(label)}</a></div>`;
  }

  // ---------- Dashboard ----------
  function dashboardView() {
    const sw = softwares();
    const visibles = sw.filter((item) => item.publicado !== false);
    const count = (estado) => visibles.filter((item) => item.estado === estado).length;
    const activePromos = promotions().filter((item) => promoState(item).key === "active").length;
    const activeServices = services().filter((item) => item.activo !== false).length;
    const publicDocs = documents().filter((item) => item.publico !== false).length;
    const latest = Object.values(state.updated).filter(Boolean).sort().pop();
    const contacto = state.data.contacto || {};
    const recientes = [...sw].sort((a, b) => String(b.actualizado || "").localeCompare(String(a.actualizado || ""))).slice(0, 4);
    return `
      <section class="dashboard-hero">
        <div class="hero-copy">
          <span class="brand-mark hero-mark" data-brand-mark><b>[</b><i></i><b>]</b><span>arubit</span></span>
          <span class="hero-kicker">Panel administrativo</span>
          <h2>Tu software, en vitrina.</h2>
          <p>Publica tus sistemas y prototipos, crea promociones y cambia cualquier texto de la web. Los números se calculan con el contenido real guardado en <code>content/</code>.</p>
        </div>
        <div class="hero-actions">
          <button class="button button-primary" type="button" data-action="new-software">${icon("plus")} Nuevo software</button>
          <a class="button button-secondary" href="/index.html" target="_blank" rel="noopener noreferrer">${icon("external")} Abrir sitio</a>
        </div>
      </section>

      <div class="metric-grid">
        ${metricCard("code", "Software publicado", visibles.length, `<strong>${count("disponible")}</strong> disponibles · <strong>${count("prototipo")}</strong> prototipos · <strong>${count("desarrollo")}</strong> en desarrollo`)}
        ${metricCard("tag", "Promociones activas", activePromos, `<strong>${promotions().length}</strong> promociones registradas`)}
        ${metricCard("layers", "Servicios publicados", activeServices, `<strong>${services().length}</strong> servicios en total`)}
        ${metricCard("file", "Documentos públicos", publicDocs, `<strong>${documents().length}</strong> documentos cargados`)}
      </div>

      <div class="dashboard-columns">
        <section class="panel">
          <div class="panel-head"><div><h3>Accesos rápidos</h3><p>Las tareas más frecuentes, a un clic.</p></div>${badge("Administración", "info")}</div>
          <div class="panel-body">
            <div class="quick-grid">
              ${quickAction("code", "Subir un prototipo", "Nombre, capturas, demo y PDF", 'data-action="new-software"')}
              ${quickAction("tag", "Crear promoción", "Oferta con fecha de inicio y fin", 'data-action="new-promo"')}
              ${quickAction("type", "Cambiar textos", "Titulares, preguntas y secciones", 'data-route="textos"')}
              ${quickAction("phone", "Modificar contacto", "WhatsApp, correo y redes", 'data-route="contacto"')}
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><div><h3>Estado del contenido</h3><p>Resumen de lo que ve el visitante.</p></div>${badge("En línea", "success")}</div>
          <div class="panel-body">
            <div class="overview-list">
              ${overviewRow("code", "Software", `${visibles.length} publicados de ${sw.length}`, visibles.length ? badge("Visibles", "success") : badge("Sin publicar", "muted"), "software")}
              ${overviewRow("tag", "Promociones", `${activePromos} vigentes hoy`, activePromos ? badge("Activas", "success") : badge("Sin vigentes", "muted"), "promociones")}
              ${overviewRow("layers", "Servicios", `${activeServices} publicados`, activeServices ? badge("Visibles", "success") : badge("Ocultos", "muted"), "servicios")}
              ${overviewRow("file", "Documentos", `${publicDocs} públicos`, publicDocs ? badge("Publicados", "success") : badge("Sin documentos", "muted"), "documentos", "Administrar")}
              ${overviewRow("phone", "WhatsApp", contacto.whatsapp ? `+${contacto.whatsapp}` : "Sin número", contacto.whatsapp ? badge("Configurado", "success") : badge("Falta", "warning"), "contacto")}
            </div>
            <div class="notice">${icon("info")}<span>Última actualización registrada: <strong>${esc(formatStamp(latest))}</strong>. La web lee estos archivos al recargar.</span></div>
          </div>
        </section>
      </div>

      <section class="panel" style="margin-top:16px">
        <div class="panel-head"><div><h3>Software actualizado recientemente</h3><p>Lo último que se guardó en el catálogo.</p></div><a class="button button-ghost button-small" href="#/software">Ver todo</a></div>
        <div class="table-wrap"><table class="data-table"><tbody>${recientes.length ? recientes.map((item) => softwareRow(item, sw.indexOf(item), false)).join("") : `<tr><td>${emptyState("code", "Aún no hay software", "Sube tu primer sistema o prototipo.", `<button class="button button-primary button-small" type="button" data-action="new-software">${icon("plus")} Nuevo software</button>`)}</td></tr>`}</tbody></table></div>
      </section>
    `;
  }

  // ---------- Software ----------
  function softwareThumb(item) {
    const src = assetSrc(item.imagen || (item.galeria || [])[0]);
    return src ? `<span class="thumb-wide"><img src="${esc(src)}" alt="" loading="lazy"></span>` : `<span class="thumb-wide empty">[ ]</span>`;
  }

  function softwareRow(item, index, withOrder = true) {
    const estado = ESTADOS[item.estado] || ESTADOS.prototipo;
    const total = softwares().length;
    const fotos = (item.imagen ? 1 : 0) + (item.galeria || []).length;
    return `<tr>
      <td data-label="Software"><div class="entity">${softwareThumb(item)}<span class="entity-copy"><strong>${esc(item.nombre)}</strong><small>${esc(item.categoria || "Sin categoría")} · ${fotos} ${fotos === 1 ? "imagen" : "imágenes"}${item.precio ? ` · ${esc(item.precio)}` : ""}</small></span></div></td>
      <td data-label="Estado"><div class="estado-badges">${badge(estado.label, estado.kind)}${item.destacado ? badge("Destacado", "warning") : ""}</div></td>
      <td data-label="Web">${item.publicado !== false ? badge("Publicado", "success") : badge("Oculto", "muted")}</td>
      <td data-label="Acciones"><div class="row-actions">
        ${withOrder ? `<button class="icon-button" type="button" data-action="move-software" data-dir="-1" data-index="${index}" title="Subir" aria-label="Subir ${esc(item.nombre)}"${index === 0 ? " disabled" : ""}>${icon("arrowUp")}</button>
        <button class="icon-button" type="button" data-action="move-software" data-dir="1" data-index="${index}" title="Bajar" aria-label="Bajar ${esc(item.nombre)}"${index === total - 1 ? " disabled" : ""}>${icon("arrowDown")}</button>` : ""}
        <button class="icon-button" type="button" data-action="edit-software" data-index="${index}" title="Editar" aria-label="Editar ${esc(item.nombre)}">${icon("edit")}</button>
        ${withOrder ? `<button class="icon-button" type="button" data-action="toggle-software" data-index="${index}" title="${item.publicado !== false ? "Ocultar de la web" : "Publicar en la web"}" aria-label="${item.publicado !== false ? "Ocultar" : "Publicar"} ${esc(item.nombre)}">${icon(item.publicado !== false ? "eyeOff" : "eye")}</button>
        <button class="icon-button danger" type="button" data-action="delete-software" data-index="${index}" title="Eliminar" aria-label="Eliminar ${esc(item.nombre)}">${icon("trash")}</button>` : ""}
      </div></td>
    </tr>`;
  }

  function softwareView() {
    const items = softwares();
    const rows = items.length
      ? items.map((item, index) => softwareRow(item, index)).join("")
      : `<tr><td colspan="4">${emptyState("code", "Aún no hay software", "Sube tu primer sistema o prototipo para mostrarlo en la web.", `<button class="button button-primary button-small" type="button" data-action="new-software">${icon("plus")} Nuevo software</button>`)}</td></tr>`;
    return `${pageHead("Publica tus sistemas y prototipos con capturas, demo, video y ficha en PDF. El orden de la lista es el orden en la web.", `<button class="button button-primary" type="button" data-action="new-software">${icon("plus")} Nuevo software</button>`)}
      <section class="panel">
        <div class="panel-head"><div><h3>Catálogo de software</h3><p>${items.length} programas · los destacados salen primero en la vitrina</p></div>${badge("Contenido público", "info")}</div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Software</th><th>Estado</th><th>Web</th><th style="text-align:right">Acciones</th></tr></thead><tbody>${rows}</tbody></table></div>
      </section>`;
  }

  function field(label, name, value, options = {}) {
    const { type = "text", full = false, hint = "", placeholder = "", required = false, max, inputmode, maxlength } = options;
    return `<div class="field${full ? " field-full" : ""}"><label for="field-${name}">${esc(label)}${required ? " *" : ""}</label><input class="input" id="field-${name}" name="${name}" type="${type}" value="${esc(value)}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}${required ? " required" : ""}${max != null ? ` max="${max}"` : ""}${maxlength ? ` maxlength="${maxlength}"` : ""}${inputmode ? ` inputmode="${inputmode}"` : ""}>${hint ? `<p class="field-hint">${esc(hint)}</p>` : ""}</div>`;
  }

  function area(label, name, value, options = {}) {
    const { hint = "", rows = 3, maxlength = 1000, required = false, placeholder = "" } = options;
    return `<div class="field field-full"><label for="field-${name}">${esc(label)}${required ? " *" : ""}</label><textarea class="textarea" id="field-${name}" name="${name}" rows="${rows}" maxlength="${maxlength}"${placeholder ? ` placeholder="${esc(placeholder)}"` : ""}>${esc(value)}</textarea>${hint ? `<p class="field-hint">${esc(hint)}</p>` : ""}</div>`;
  }

  function toggle(name, title, hint, checked) {
    return `<div class="field"><label class="switch-row"><span class="switch-copy"><strong>${esc(title)}</strong><small>${esc(hint)}</small></span><span class="switch"><input type="checkbox" name="${name}"${checked ? " checked" : ""}><span class="switch-track"></span></span></label></div>`;
  }

  function textRow(name, value, placeholder, maxlength = 160) {
    return `<div class="dynamic-row"><input class="input" name="${name}" value="${esc(value)}" maxlength="${maxlength}" placeholder="${esc(placeholder)}"><button class="icon-button danger" type="button" data-action="remove-row" title="Quitar" aria-label="Quitar">${icon("trash")}</button></div>`;
  }

  function pairRow(key, a, b, item = {}, labels = ["Título", "Texto"], max = [80, 600]) {
    return `<div class="dynamic-row texto-par" data-lista="${key}"><input class="input" name="${key}.${a}" value="${esc(item[a] || "")}" maxlength="${max[0]}" placeholder="${esc(labels[0])}" aria-label="${esc(labels[0])}"><textarea class="textarea" name="${key}.${b}" rows="2" maxlength="${max[1]}" placeholder="${esc(labels[1])}" aria-label="${esc(labels[1])}">${esc(item[b] || "")}</textarea><button class="icon-button danger" type="button" data-action="remove-row" title="Quitar" aria-label="Quitar">${icon("trash")}</button></div>`;
  }

  const PAIR_LISTS = {
    beneficios: { a: "titulo", b: "texto", labels: ["Beneficio (corto)", "Explicación"], max: [60, 240], limit: 8 },
    faq: { a: "pregunta", b: "respuesta", labels: ["Pregunta", "Respuesta"], max: [160, 600], limit: 12 },
    porque: { a: "titulo", b: "texto", labels: ["Título", "Texto"], max: [80, 240], limit: 9 },
    pasos: { a: "titulo", b: "texto", labels: ["Paso", "Descripción"], max: [80, 240], limit: 8 },
    preguntas: { a: "pregunta", b: "respuesta", labels: ["Pregunta", "Respuesta"], max: [200, 1000], limit: 20 },
  };

  function pairList(key, items, addLabel) {
    const cfg = PAIR_LISTS[key];
    return `<div class="dynamic-list" id="lista-${key}" data-max="${cfg.limit}">${(items || []).map((item) => pairRow(key, cfg.a, cfg.b, item, cfg.labels, cfg.max)).join("")}</div><button class="button button-ghost button-small dynamic-add" type="button" data-action="add-pair" data-lista="${key}">${icon("plus")} ${esc(addLabel)}</button>`;
  }

  function readPairs(form, key) {
    const cfg = PAIR_LISTS[key];
    return $$(`.texto-par[data-lista="${key}"]`, form)
      .map((row) => ({
        [cfg.a]: row.querySelector(`[name="${key}.${cfg.a}"]`).value.trim(),
        [cfg.b]: row.querySelector(`[name="${key}.${cfg.b}"]`).value.trim(),
      }))
      .filter((item) => item[cfg.a] || item[cfg.b]);
  }

  const commaList = (value) => String(value || "").split(",").map((v) => v.trim()).filter(Boolean);

  function mediaSection() {
    const m = state.media;
    const cover = assetSrc(m.imagen);
    const gallery = m.galeria.map((src, i) => `<div class="gallery-item"><img src="${esc(assetSrc(src))}" alt=""><button class="icon-button danger" type="button" data-action="gallery-remove" data-index="${i}" aria-label="Quitar captura ${i + 1}">${icon("x")}</button><span class="order-btns"><button type="button" data-action="gallery-move" data-dir="-1" data-index="${i}" aria-label="Mover captura ${i + 1} a la izquierda"${i === 0 ? " disabled" : ""}>‹</button><button type="button" data-action="gallery-move" data-dir="1" data-index="${i}" aria-label="Mover captura ${i + 1} a la derecha"${i === m.galeria.length - 1 ? " disabled" : ""}>›</button></span></div>`).join("");
    const doc = m.documento;
    return `
      <div class="drawer-section"><h3>Imagen principal</h3>
        <div class="image-preview-box">${cover ? `<img src="${esc(cover)}" alt="">` : `<span class="preview-placeholder">${icon("image")}</span>`}<span class="preview-meta"><strong>${cover ? "Imagen cargada" : "Sin imagen"}</strong><small>${cover ? "Se ve en la tarjeta del catálogo y en la vitrina." : "Si no subes una, se usa la primera captura."}</small></span></div>
        <div class="upload-actions"><label class="button button-secondary button-small file-label">${icon("upload")} ${cover ? "Reemplazar" : "Subir imagen"}<input class="file-input" type="file" accept="image/png,image/jpeg,image/webp" data-media-upload="imagen"></label>${cover ? `<button class="button button-ghost button-small" type="button" data-action="media-clear" data-field="imagen">${icon("x")} Quitar</button>` : ""}</div>
      </div>
      <div class="drawer-section"><h3>Capturas del sistema <small class="muted">(${m.galeria.length} de 12)</small></h3>
        <div class="gallery-grid">${gallery}</div>
        <label class="button button-secondary button-small file-label">${icon("upload")} Agregar capturas<input class="file-input" type="file" accept="image/png,image/jpeg,image/webp" multiple data-media-upload="galeria"></label>
        <p class="field-hint">PNG, JPG o WebP · máximo 8 MB cada una. Usa ‹ › para ordenarlas.</p>
      </div>
      <div class="drawer-section"><h3>Ficha técnica (PDF)</h3>
        <div class="image-preview-box">${doc ? `<span class="entity-avatar">PDF</span><span class="preview-meta"><strong>Archivo cargado</strong><small>${esc(doc.split("/").pop())}</small></span>` : `<span class="preview-placeholder">${icon("file")}</span><span class="preview-meta"><strong>Sin archivo</strong><small>Opcional. Se descarga desde la página del software.</small></span>`}</div>
        <div class="upload-actions"><label class="button button-secondary button-small file-label">${icon("upload")} ${doc ? "Reemplazar PDF" : "Subir PDF"}<input class="file-input" type="file" accept="application/pdf" data-media-upload="documento"></label>${doc ? `<button class="button button-ghost button-small" type="button" data-action="media-clear" data-field="documento">${icon("x")} Quitar</button>` : ""}</div>
      </div>`;
  }

  function renderMedia() {
    const box = $("#media-box");
    if (box) box.innerHTML = mediaSection();
  }

  function softwareFields(item) {
    const estados = Object.entries(ESTADOS).map(([value, info]) => `<label class="radio-card"><input type="radio" name="estado" value="${value}"${item.estado === value ? " checked" : ""}><strong>${esc(info.label)}</strong><small>${esc(info.hint)}</small></label>`).join("");
    const funciones = (item.funciones || []).length ? item.funciones : [""];
    return `<div class="drawer-section"><h3>Datos principales</h3><div class="form-grid">
        ${field("Nombre", "nombre", item.nombre, { required: true, placeholder: "Ej.: Arubit Inventario", maxlength: 80 })}
        ${field("Categoría", "categoria", item.categoria, { placeholder: "Ej.: Gestión, Ventas, Salud", maxlength: 60 })}
        <div class="field field-full"><span class="field-label">Estado *</span><div class="radio-cards">${estados}</div></div>
        ${field("Resumen corto", "resumen", item.resumen, { required: true, full: true, maxlength: 200, hint: "Se ve en la tarjeta del catálogo y en la vitrina." })}
        ${area("Descripción completa", "descripcion", item.descripcion, { rows: 4, maxlength: 3000 })}
        ${area("¿Para quién es?", "publico", item.publico, { rows: 2, maxlength: 300, placeholder: "Ej.: Tiendas, ferreterías y cafeterías que necesitan facturar" })}
      </div></div>
      <div id="media-box">${mediaSection()}</div>
      <div class="drawer-section"><h3>Funciones</h3><div class="dynamic-list" id="lista-funciones">${funciones.map((v) => textRow("funcion", v, "Ej.: Alertas de stock")).join("")}</div><button class="button button-ghost button-small dynamic-add" type="button" data-action="add-funcion">${icon("plus")} Agregar función</button></div>
      <div class="drawer-section"><h3>Beneficios</h3><p class="field-hint">Hasta 8. Se muestran como tarjetas en la página del software.</p>${pairList("beneficios", item.beneficios, "Agregar beneficio")}</div>
      <div class="drawer-section"><h3>Preguntas frecuentes del software</h3>${pairList("faq", item.faq, "Agregar pregunta")}</div>
      <div class="drawer-section"><h3>Detalles</h3><div class="form-grid">
        ${field("Plataformas", "plataformas", (item.plataformas || []).join(", "), { placeholder: "Web, Celular, Tablet", hint: "Separadas por coma.", maxlength: 300 })}
        ${field("Tecnologías o etiquetas", "tecnologias", (item.tecnologias || []).join(", "), { placeholder: "Facturación SRI, IA local", hint: "Separadas por coma.", maxlength: 500 })}
        ${field("Precio", "precio", item.precio, { placeholder: "Ej.: Desde $15 al mes", maxlength: 60, hint: "Texto libre. Vacío = no se muestra." })}
        ${field("Lanzamiento", "lanzamiento", item.lanzamiento, { placeholder: "Ej.: Marzo 2027", maxlength: 40, hint: "Para prototipos y en desarrollo." })}
        ${field("Enlace a la demo", "demoUrl", item.demoUrl, { type: "url", placeholder: "https://demo.ejemplo.com", maxlength: 500 })}
        ${field("Video (YouTube o Vimeo)", "videoUrl", item.videoUrl, { type: "url", placeholder: "https://youtu.be/…", maxlength: 500 })}
      </div></div>
      <div class="drawer-section"><h3>Publicación</h3><div class="form-grid">
        ${toggle("publicado", "Publicado en la web", "Visible en el catálogo y la vitrina", item.publicado !== false)}
        ${toggle("destacado", "Destacado", "Sale primero en la vitrina", !!item.destacado)}
      </div></div>`;
  }

  function openSoftwareDrawer(index = null) {
    const item = index == null
      ? { nombre: "", categoria: "", estado: "prototipo", resumen: "", descripcion: "", publico: "", funciones: [], beneficios: [], faq: [], plataformas: [], tecnologias: [], imagen: "", galeria: [], demoUrl: "", videoUrl: "", documento: "", precio: "", lanzamiento: "", destacado: false, publicado: true }
      : clone(softwares()[index]);
    state.media = { imagen: item.imagen || "", galeria: [...(item.galeria || [])], documento: item.documento || "" };
    openDrawer({
      kicker: index == null ? "Nuevo software" : "Editar software",
      title: index == null ? "Subir un software" : item.nombre || "Editar software",
      subtitle: "Todo lo que llenes aquí aparece en la tarjeta, la vitrina y la página del software.",
      body: softwareFields(item),
      submitLabel: index == null ? "Publicar software" : "Guardar cambios",
      onSubmit: async (form) => {
        const result = readSoftwareForm(form, item);
        if (!result) return;
        const items = clone(softwares());
        if (index == null) items.push(result);
        else items[index] = result;
        await persist("software", { items });
        closeDrawer(true);
        render();
        toast(index == null ? "Software publicado" : "Software actualizado", "success", "La web lo muestra al recargar.");
      },
    });
  }

  function readSoftwareForm(form, base) {
    clearFormErrors(form);
    const data = new FormData(form);
    const nombre = String(data.get("nombre") || "").trim();
    const resumen = String(data.get("resumen") || "").trim();
    const demoUrl = String(data.get("demoUrl") || "").trim();
    const videoUrl = String(data.get("videoUrl") || "").trim();
    let ok = true;
    if (!nombre) { setFieldError(form, "nombre", "Escribe el nombre."); ok = false; }
    if (!resumen) { setFieldError(form, "resumen", "Escribe un resumen corto."); ok = false; }
    if (demoUrl && !/^https?:\/\//i.test(demoUrl)) { setFieldError(form, "demoUrl", "Usa un enlace que empiece con https://."); ok = false; }
    if (videoUrl && !/^https:\/\//i.test(videoUrl)) { setFieldError(form, "videoUrl", "El video debe ser un enlace https://."); ok = false; }
    if (!ok) { form.querySelector(".invalid")?.focus(); return null; }
    return {
      ...(base.id ? { id: base.id } : {}),
      nombre,
      categoria: String(data.get("categoria") || "").trim(),
      estado: String(data.get("estado") || "prototipo"),
      resumen,
      descripcion: String(data.get("descripcion") || "").trim(),
      publico: String(data.get("publico") || "").trim(),
      funciones: $$('input[name="funcion"]', form).map((input) => input.value.trim()).filter(Boolean),
      beneficios: readPairs(form, "beneficios"),
      faq: readPairs(form, "faq"),
      plataformas: commaList(data.get("plataformas")),
      tecnologias: commaList(data.get("tecnologias")),
      imagen: state.media.imagen,
      galeria: [...state.media.galeria],
      documento: state.media.documento,
      demoUrl,
      videoUrl,
      precio: String(data.get("precio") || "").trim(),
      lanzamiento: String(data.get("lanzamiento") || "").trim(),
      publicado: form.elements.publicado.checked,
      destacado: form.elements.destacado.checked,
      actualizado: localToday(),
    };
  }

  // ---------- Promociones ----------
  function promotionsView() {
    const names = Object.fromEntries(softwares().map((s) => [s.id, s.nombre]));
    const rows = promotions().length
      ? promotions().map((item, index) => {
          const status = promoState(item);
          const vigencia = item.fecha_inicio && item.fecha_fin ? `${formatDate(item.fecha_inicio)} — ${formatDate(item.fecha_fin)}` : item.fecha_inicio ? `Desde ${formatDate(item.fecha_inicio)}` : item.fecha_fin ? `Hasta ${formatDate(item.fecha_fin)}` : "Sin vigencia definida";
          const where = [item.mostrar_barra && "barra superior", item.mostrar_seccion !== false && "sección de ofertas", item.software && `software «${names[item.software] || item.software}»`].filter(Boolean).join(" · ");
          return `<tr>
            <td data-label="Promoción"><div class="entity"><span class="entity-avatar">${esc(initials(item.titulo))}</span><span class="entity-copy"><strong>${esc(item.titulo)}</strong><small>${esc(truncate(item.descripcion, 70) || "Sin descripción")}</small><small class="promo-places">${esc(where || "No se muestra en ningún lugar")}</small></span></div></td>
            <td data-label="Vigencia"><span class="small">${esc(vigencia)}</span></td>
            <td data-label="Estado">${badge(status.label, status.key === "active" ? "success" : status.key === "scheduled" ? "warning" : status.key === "expired" ? "danger" : "muted")}</td>
            <td data-label="Acciones"><div class="row-actions">
              <button class="icon-button" type="button" data-action="edit-promo" data-index="${index}" title="Editar" aria-label="Editar ${esc(item.titulo)}">${icon("edit")}</button>
              <button class="icon-button" type="button" data-action="toggle-promo" data-index="${index}" title="${item.activa !== false ? "Desactivar" : "Activar"}" aria-label="${item.activa !== false ? "Desactivar" : "Activar"} ${esc(item.titulo)}">${icon(item.activa !== false ? "eyeOff" : "eye")}</button>
              <button class="icon-button danger" type="button" data-action="delete-promo" data-index="${index}" title="Eliminar" aria-label="Eliminar ${esc(item.titulo)}">${icon("trash")}</button>
            </div></td>
          </tr>`;
        }).join("")
      : `<tr><td colspan="4">${emptyState("tag", "No hay promociones", "Crea una promoción para destacar una oferta en la web.", `<button class="button button-primary button-small" type="button" data-action="new-promo">${icon("plus")} Crear promoción</button>`)}</td></tr>`;
    return `${pageHead("Crea ofertas, elige dónde se muestran y define su vigencia. Se activan y se apagan solas según las fechas.", `<button class="button button-primary" type="button" data-action="new-promo">${icon("plus")} Nueva promoción</button>`)}
      <section class="panel">
        <div class="panel-head"><div><h3>Promociones</h3><p>${promotions().length} registradas · solo se muestran las activas y vigentes</p></div>${badge("Vigencia automática", "info")}</div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Promoción</th><th>Vigencia</th><th>Estado</th><th style="text-align:right">Acciones</th></tr></thead><tbody>${rows}</tbody></table></div>
      </section>`;
  }

  function promoFields(item) {
    const swOptions = [`<option value="">Ninguno (oferta general)</option>`, ...softwares().map((s) => `<option value="${esc(s.id)}"${item.software === s.id ? " selected" : ""}>${esc(s.nombre)}</option>`)].join("");
    return `<div class="drawer-section"><h3>Datos de la promoción</h3><div class="form-grid">
        ${field("Título", "titulo", item.titulo, { required: true, full: true, placeholder: "Ej.: Primer mes gratis", maxlength: 100 })}
        ${area("Descripción", "descripcion", item.descripcion, { rows: 3, maxlength: 500 })}
        <div class="field"><label for="field-icono">Icono</label><select class="select" id="field-icono" name="icono">${PROMO_ICONOS.map(([value, label]) => `<option value="${value}"${item.icono === value ? " selected" : ""}>${label}</option>`).join("")}</select></div>
        <div class="field"><label for="field-software">Software relacionado</label><select class="select" id="field-software" name="software">${swOptions}</select><p class="field-hint">El botón lleva a ese software y la oferta sale en su página.</p></div>
        ${field("Texto del botón", "boton_texto", item.boton_texto, { placeholder: "Ej.: Quiero la promo", maxlength: 60 })}
        ${field("Orden", "orden", item.orden ?? 1, { type: "number", hint: "Menor número aparece primero." })}
      </div></div>
      <div class="drawer-section"><h3>Dónde se muestra</h3><div class="form-grid">
        ${toggle("mostrar_barra", "Barra superior", "Franja fina arriba de toda la web", !!item.mostrar_barra)}
        ${toggle("mostrar_seccion", "Sección de ofertas", "Tarjeta en la sección «Ofertas» del inicio", item.mostrar_seccion !== false)}
        ${toggle("activa", "Promoción activa", "Apágala sin borrarla", item.activa !== false)}
      </div></div>
      <div class="drawer-section"><h3>Vigencia</h3><div class="form-grid">
        ${field("Vigente desde", "fecha_inicio", item.fecha_inicio, { type: "date", hint: "Opcional." })}
        ${field("Vigente hasta", "fecha_fin", item.fecha_fin, { type: "date", hint: "Opcional. Después de esta fecha deja de mostrarse." })}
      </div></div>`;
  }

  function openPromoDrawer(index = null) {
    const item = index == null
      ? { titulo: "", descripcion: "", icono: "rayo", software: "", boton_texto: "", activa: true, fecha_inicio: "", fecha_fin: "", mostrar_barra: false, mostrar_seccion: true, orden: promotions().length + 1 }
      : clone(promotions()[index]);
    openDrawer({
      kicker: index == null ? "Nueva promoción" : "Editar promoción",
      title: index == null ? "Crear una promoción" : item.titulo || "Editar promoción",
      subtitle: "Define el mensaje, dónde se muestra y su vigencia.",
      body: promoFields(item),
      submitLabel: index == null ? "Crear promoción" : "Guardar cambios",
      onSubmit: async (form) => {
        const result = readPromoForm(form);
        if (!result) return;
        const items = clone(promotions());
        if (index == null) items.push(result);
        else items[index] = result;
        await persist("promociones", { items });
        closeDrawer(true);
        render();
        toast(index == null ? "Promoción creada" : "Promoción actualizada", "success", "La web la muestra si está activa y vigente.");
      },
    });
  }

  function readPromoForm(form) {
    clearFormErrors(form);
    const data = new FormData(form);
    const titulo = String(data.get("titulo") || "").trim();
    const start = String(data.get("fecha_inicio") || "");
    const end = String(data.get("fecha_fin") || "");
    const orden = Number(String(data.get("orden") || "").trim());
    let ok = true;
    if (!titulo) { setFieldError(form, "titulo", "Escribe el título de la promoción."); ok = false; }
    if (!Number.isFinite(orden) || orden < 0 || orden > 9999) { setFieldError(form, "orden", "Usa un número entre 0 y 9999."); ok = false; }
    if (start && end && end < start) { setFieldError(form, "fecha_fin", "La fecha final no puede ser anterior al inicio."); ok = false; }
    if (!ok) { form.querySelector(".invalid")?.focus(); return null; }
    return {
      titulo,
      descripcion: String(data.get("descripcion") || "").trim(),
      icono: String(data.get("icono") || "rayo"),
      software: String(data.get("software") || ""),
      boton_texto: String(data.get("boton_texto") || "").trim(),
      activa: form.elements.activa.checked,
      fecha_inicio: start,
      fecha_fin: end,
      mostrar_barra: form.elements.mostrar_barra.checked,
      mostrar_seccion: form.elements.mostrar_seccion.checked,
      orden,
    };
  }

  // ---------- Servicios ----------
  function serviceIcon(item) {
    const src = assetSrc(item.imagen);
    if (src) return `<span class="thumb"><img src="${esc(src)}" alt="" loading="lazy"></span>`;
    const found = SERVICIO_ICONOS.find(([value]) => value === item.icono);
    return `<span class="thumb">${icon(found ? found[2] : "code")}</span>`;
  }

  function servicesView() {
    const rows = services().length
      ? services().map((item, index) => `<tr>
          <td data-label="Servicio"><div class="entity">${serviceIcon(item)}<span class="entity-copy"><strong>${esc(item.titulo)}</strong><small>${esc(truncate(item.descripcion, 80))}</small></span></div></td>
          <td data-label="Orden"><span class="small">${esc(item.orden ?? "—")}</span></td>
          <td data-label="Estado">${item.activo !== false ? badge("Publicado", "success") : badge("Oculto", "muted")}</td>
          <td data-label="Acciones"><div class="row-actions">
            <button class="icon-button" type="button" data-action="edit-service" data-index="${index}" title="Editar" aria-label="Editar ${esc(item.titulo)}">${icon("edit")}</button>
            <button class="icon-button" type="button" data-action="toggle-service" data-index="${index}" title="${item.activo !== false ? "Ocultar" : "Publicar"}" aria-label="${item.activo !== false ? "Ocultar" : "Publicar"} ${esc(item.titulo)}">${icon(item.activo !== false ? "eyeOff" : "eye")}</button>
            <button class="icon-button danger" type="button" data-action="delete-service" data-index="${index}" title="Eliminar" aria-label="Eliminar ${esc(item.titulo)}">${icon("trash")}</button>
          </div></td>
        </tr>`).join("")
      : `<tr><td colspan="4">${emptyState("layers", "No hay servicios", "Agrega lo que ofrece Arubit además de sus productos.", `<button class="button button-primary button-small" type="button" data-action="new-service">${icon("plus")} Crear servicio</button>`)}</td></tr>`;
    return `${pageHead("Los servicios de Arubit (desarrollo a la medida, webs, IA, soporte…) aparecen en la sección «Servicios» del inicio.", `<button class="button button-primary" type="button" data-action="new-service">${icon("plus")} Nuevo servicio</button>`)}
      <section class="panel">
        <div class="panel-head"><div><h3>Servicios de Arubit</h3><p>${services().length} servicios · el orden define su posición</p></div>${badge("Contenido público", "info")}</div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Servicio</th><th>Orden</th><th>Estado</th><th style="text-align:right">Acciones</th></tr></thead><tbody>${rows}</tbody></table></div>
      </section>`;
  }

  function serviceFields(item) {
    const img = assetSrc(item.imagen);
    const features = (item.caracteristicas || []).length ? item.caracteristicas : [""];
    return `<div class="drawer-section"><h3>Datos del servicio</h3><div class="form-grid">
        ${field("Título", "titulo", item.titulo, { required: true, full: true, placeholder: "Ej.: Software a la medida", maxlength: 100 })}
        ${area("Descripción", "descripcion", item.descripcion, { rows: 3, maxlength: 700 })}
        <div class="field"><label for="field-service-icono">Icono si no hay imagen</label><select class="select" id="field-service-icono" name="icono">${SERVICIO_ICONOS.map(([value, label]) => `<option value="${value}"${item.icono === value ? " selected" : ""}>${label}</option>`).join("")}</select></div>
        ${field("Orden", "orden", item.orden ?? 1, { type: "number", hint: "Menor número aparece primero." })}
      </div></div>
      <div class="drawer-section"><h3>Imagen del servicio</h3><input type="hidden" name="imagen" value="${esc(img)}"><div class="image-preview-box" id="service-image-preview">${img ? `<img src="${esc(img)}" alt=""><span class="preview-meta"><strong>Imagen cargada</strong><small>${esc(img)}</small></span>` : `<span class="preview-placeholder">${icon("image")}</span><span class="preview-meta"><strong>Sin imagen</strong><small>Se usará el icono seleccionado.</small></span>`}</div>
        <div class="upload-actions"><label class="button button-secondary button-small file-label">${icon("upload")} Subir imagen<input class="file-input" type="file" accept="image/png,image/jpeg,image/webp" data-service-upload></label><button class="button button-ghost button-small" type="button" data-action="clear-service-image">${icon("x")} Quitar</button></div></div>
      <div class="drawer-section"><h3>Características</h3><div class="dynamic-list" id="lista-caracteristicas">${features.map((v) => textRow("caracteristica", v, "Ej.: Prototipo antes de empezar")).join("")}</div><button class="button button-ghost button-small dynamic-add" type="button" data-action="add-caracteristica">${icon("plus")} Agregar característica</button></div>
      <div class="drawer-section"><h3>Botón</h3><div class="form-grid">
        ${field("Texto del botón", "boton_texto", item.boton_texto, { placeholder: "Ej.: Cotizar", maxlength: 60, hint: "Vacío = botón de WhatsApp «Me interesa»." })}
        ${field("Enlace del botón", "boton_url", item.boton_url, { placeholder: "#contacto o https://…", maxlength: 500, hint: "Vacío = abre WhatsApp con este servicio." })}
        ${toggle("activo", "Servicio publicado", "Visible en la web", item.activo !== false)}
      </div></div>`;
  }

  function openServiceDrawer(index = null) {
    const item = index == null
      ? { titulo: "", descripcion: "", icono: "codigo", imagen: "", caracteristicas: [], boton_texto: "", boton_url: "", activo: true, orden: services().length + 1 }
      : clone(services()[index]);
    openDrawer({
      kicker: index == null ? "Nuevo servicio" : "Editar servicio",
      title: index == null ? "Crear un servicio" : item.titulo || "Editar servicio",
      subtitle: "Presenta el servicio, su imagen y el botón de contacto.",
      body: serviceFields(item),
      submitLabel: index == null ? "Crear servicio" : "Guardar cambios",
      onSubmit: async (form) => {
        const result = readServiceForm(form);
        if (!result) return;
        const items = clone(services());
        if (index == null) items.push(result);
        else items[index] = result;
        await persist("servicios", { items });
        closeDrawer(true);
        render();
        toast(index == null ? "Servicio creado" : "Servicio actualizado", "success");
      },
    });
  }

  function readServiceForm(form) {
    clearFormErrors(form);
    const data = new FormData(form);
    const titulo = String(data.get("titulo") || "").trim();
    const orden = Number(data.get("orden"));
    const url = String(data.get("boton_url") || "").trim();
    let ok = true;
    if (!titulo) { setFieldError(form, "titulo", "Escribe el título del servicio."); ok = false; }
    if (!Number.isInteger(orden) || orden < 0) { setFieldError(form, "orden", "Usa un número entero mayor o igual a 0."); ok = false; }
    if (url && !/^(https?:\/\/|#[\w-]+$|\/[\w./-]+$|mailto:|tel:)/i.test(url)) { setFieldError(form, "boton_url", "Usa un enlace https://, un ancla como #contacto, mailto: o tel:."); ok = false; }
    if (!ok) { form.querySelector(".invalid")?.focus(); return null; }
    return {
      titulo,
      descripcion: String(data.get("descripcion") || "").trim(),
      icono: String(data.get("icono") || "codigo"),
      imagen: String(data.get("imagen") || ""),
      caracteristicas: $$('input[name="caracteristica"]', form).map((input) => input.value.trim()).filter(Boolean),
      boton_texto: String(data.get("boton_texto") || "").trim(),
      boton_url: url,
      activo: form.elements.activo.checked,
      orden,
    };
  }

  // ---------- Textos ----------
  const DEFAULT_TEXTOS = {
    boton_cabecera: "Hablemos →",
    portada_etiqueta: "Software que trabaja por tu negocio",
    portada_titulo_inicio: "Software para",
    portada_palabras: "facturar, vender más, controlar tu inventario, automatizar, crecer",
    portada_titulo_fin: "hecho en Ecuador.",
    portada_subtitulo: "En Arubit desarrollamos sistemas a la medida y productos listos para usar: facturación, gestión, automatización e inteligencia artificial. Mira lo que tenemos disponible y lo que estamos construyendo.",
    portada_boton_1: "Explorar el software",
    portada_boton_2: "Cotizar un proyecto",
    portada_chip_1: "Factura autorizada por el SRI",
    portada_chip_2: "IA que responde con tus datos",
    portada_chip_3: "Nuevos prototipos cada mes",
    franja: "Facturación electrónica, Inventarios, Punto de venta, Inteligencia artificial, Automatización, Apps web, Reportes, Sistemas a la medida",
    vitrina_etiqueta: "software en acción",
    vitrina_titulo: "Mira nuestros sistemas por dentro",
    vitrina_texto: "Cambia de pestaña para ver cada software.",
    catalogo_etiqueta: "software",
    catalogo_titulo: "Nuestro software",
    catalogo_texto: "Productos listos para usar, prototipos que ya puedes probar y lo que estamos construyendo.",
    promos_etiqueta: "promociones",
    promos_titulo: "Ofertas de este mes",
    servicios_etiqueta: "servicios",
    servicios_titulo: "Lo que hacemos por tu negocio",
    servicios_texto: "Además de nuestros productos, construimos y cuidamos el software que tu empresa necesita.",
    porque_etiqueta: "por qué arubit",
    porque_titulo: "Software que se entiende y que funciona aquí.",
    sectores_etiqueta: "sectores",
    sectores_titulo: "Para negocios de todo tipo",
    sectores_texto: "Si tu caso no está en la lista, lo construimos a la medida.",
    sectores: "Comercio y tiendas, Restaurantes y cafeterías, Ferreterías y distribuidoras, Salud y consultorios, Educación, Proveedores de internet, Servicios profesionales, Transporte y logística",
    roadmap_etiqueta: "lo que viene",
    roadmap_titulo: "En el laboratorio",
    roadmap_texto: "Prototipos y sistemas que estamos construyendo. Escríbenos si quieres probarlos primero.",
    proceso_etiqueta: "proceso",
    proceso_titulo: "Cómo trabajamos un proyecto a la medida",
    preguntas_etiqueta: "preguntas",
    preguntas_titulo: "Preguntas frecuentes",
    documentos_etiqueta: "descargas",
    documentos_titulo: "Catálogos y fichas",
    documentos_texto: "Descarga la información de nuestros sistemas en PDF.",
    contacto_etiqueta: "contacto",
    contacto_titulo: "¿Tienes una idea o necesitas un sistema?",
    contacto_texto: "Cuéntanos y te respondemos por WhatsApp.",
    contacto_boton: "Escribir por WhatsApp →",
    pie_descripcion: "Desarrollo de software",
  };

  const TEXTOS_GRUPOS = [
    { titulo: "Cabecera y portada", campos: [
      ["boton_cabecera", "Botón de la cabecera", 40],
      ["portada_etiqueta", "Etiqueta sobre el titular", 80],
      ["portada_titulo_inicio", "Titular: inicio", 60, "Ej.: «Software para»."],
      ["portada_palabras", "Titular: palabras que van cambiando", 300, "Separadas por coma. Se escriben una tras otra en verde."],
      ["portada_titulo_fin", "Titular: final", 60, "Ej.: «hecho en Ecuador.»"],
      ["portada_subtitulo", "Texto bajo el titular", 400],
      ["portada_boton_1", "Botón principal", 50],
      ["portada_boton_2", "Botón secundario", 50],
      ["portada_chip_1", "Etiqueta flotante 1", 60],
      ["portada_chip_2", "Etiqueta flotante 2", 60],
      ["portada_chip_3", "Etiqueta flotante 3", 60],
      ["franja", "Palabras de la franja que se mueve", 400, "Separadas por coma."],
    ] },
    { titulo: "Vitrina y catálogo", campos: [
      ["vitrina_etiqueta", "Vitrina · etiqueta", 60], ["vitrina_titulo", "Vitrina · titular", 120], ["vitrina_texto", "Vitrina · texto", 200],
      ["catalogo_etiqueta", "Catálogo · etiqueta", 60], ["catalogo_titulo", "Catálogo · titular", 120], ["catalogo_texto", "Catálogo · texto", 300],
    ] },
    { titulo: "Ofertas y servicios", campos: [
      ["promos_etiqueta", "Ofertas · etiqueta", 60], ["promos_titulo", "Ofertas · titular", 120],
      ["servicios_etiqueta", "Servicios · etiqueta", 60], ["servicios_titulo", "Servicios · titular", 120], ["servicios_texto", "Servicios · texto", 300],
    ] },
    { titulo: "Por qué Arubit", campos: [["porque_etiqueta", "Etiqueta", 60], ["porque_titulo", "Titular", 120]], lista: ["porque", "Razones (hasta 9)", "Agregar razón"] },
    { titulo: "Sectores", campos: [["sectores_etiqueta", "Etiqueta", 60], ["sectores_titulo", "Titular", 120], ["sectores_texto", "Texto", 300], ["sectores", "Sectores", 600, "Separados por coma."]] },
    { titulo: "Lo que viene", campos: [["roadmap_etiqueta", "Etiqueta", 60], ["roadmap_titulo", "Titular", 120], ["roadmap_texto", "Texto", 300, "La lista sale sola de los software en prototipo y en desarrollo."]] },
    { titulo: "Cómo trabajamos", campos: [["proceso_etiqueta", "Etiqueta", 60], ["proceso_titulo", "Titular", 120]], lista: ["pasos", "Pasos", "Agregar paso"] },
    { titulo: "Preguntas frecuentes", campos: [["preguntas_etiqueta", "Etiqueta", 60], ["preguntas_titulo", "Titular", 120]], lista: ["preguntas", "Preguntas", "Agregar pregunta"] },
    { titulo: "Descargas", campos: [["documentos_etiqueta", "Etiqueta", 60], ["documentos_titulo", "Titular", 120], ["documentos_texto", "Texto", 300, "La sección aparece cuando hay documentos públicos."]] },
    { titulo: "Contacto y pie de página", campos: [["contacto_etiqueta", "Etiqueta", 60], ["contacto_titulo", "Titular", 120], ["contacto_texto", "Texto", 300], ["contacto_boton", "Botón del formulario", 50], ["pie_descripcion", "Descripción en el pie", 120]] },
  ];

  const DEFAULT_LISTAS = {
    porque: [
      { titulo: "Hecho para Ecuador", texto: "Pensado para el SRI, el RUC y la forma en que trabajan los negocios de aquí." },
      { titulo: "Pruébalo antes", texto: "Publicamos prototipos para que veas y opines antes de que salga la versión final." },
      { titulo: "IA que sí sirve", texto: "Asistentes que responden con los datos de tu empresa, en español y sin enviar tu información afuera." },
      { titulo: "Seguro por diseño", texto: "Verificación en 2 pasos, permisos por usuario y respaldos de la información." },
      { titulo: "Crece contigo", texto: "Empiezas con lo que necesitas y activas más módulos cuando tu negocio crece." },
      { titulo: "Soporte cercano", texto: "Hablas con quien hizo el sistema, por WhatsApp y en tu idioma." },
    ],
    pasos: [
      { titulo: "Escuchamos", texto: "Entendemos tu negocio y lo que necesitas resolver." },
      { titulo: "Prototipo", texto: "Te mostramos un prototipo para que lo pruebes antes de construir." },
      { titulo: "Desarrollo", texto: "Construimos por etapas y ves avances reales cada semana." },
      { titulo: "Entrega y soporte", texto: "Lo ponemos en marcha, capacitamos a tu equipo y damos soporte." },
    ],
    preguntas: [],
  };

  const textosValor = (data, key) => {
    const value = data && data[key];
    if (key in DEFAULT_LISTAS) return Array.isArray(value) && value.length ? value : DEFAULT_LISTAS[key];
    return value != null && String(value).trim() !== "" ? value : DEFAULT_TEXTOS[key] || "";
  };

  function textsView() {
    const data = state.data.textos || {};
    const groups = TEXTOS_GRUPOS.map((group) => {
      const fields = group.campos.map(([key, label, max, hint]) => {
        const value = textosValor(data, key);
        const control = max > 140
          ? `<textarea class="textarea" id="texto-${key}" name="${key}" maxlength="${max}" rows="3">${esc(value)}</textarea>`
          : `<input class="input" id="texto-${key}" name="${key}" value="${esc(value)}" maxlength="${max}">`;
        return `<div class="field field-full"><label for="texto-${key}">${esc(label)}</label>${control}${hint ? `<p class="field-hint">${esc(hint)}</p>` : ""}</div>`;
      }).join("");
      let listHtml = "";
      if (group.lista) {
        const [key, label, addLabel] = group.lista;
        listHtml = `<div class="field field-full"><label>${esc(label)}</label>${pairList(key, textosValor(data, key), addLabel)}</div>`;
      }
      return `<section class="panel form-card"><div class="panel-head"><div><h3>${esc(group.titulo)}</h3></div></div><div class="panel-body"><div class="form-grid">${fields}${listHtml}</div></div></section>`;
    }).join("");
    return `${pageHead("Cambia los titulares y textos fijos de la web. Las etiquetas pequeñas se muestran entre corchetes, así: [ software ]. Si dejas un campo vacío, se usa el texto original.")}
      <form id="texts-form" novalidate>
        ${groups}
        <div class="form-actions"><span class="muted small">Los cambios se ven al recargar la web.</span><button class="button button-primary" type="submit">${icon("check")} Guardar textos</button></div>
      </form>`;
  }

  function readTextsForm(form) {
    const data = new FormData(form);
    const result = {};
    TEXTOS_GRUPOS.forEach((group) => {
      group.campos.forEach(([key]) => { result[key] = String(data.get(key) || "").trim(); });
      if (group.lista) result[group.lista[0]] = readPairs(form, group.lista[0]);
    });
    return result;
  }

  // ---------- Contacto ----------
  function contactView() {
    const data = state.data.contacto || {};
    const social = (name, label, placeholder) => field(label, name, data[name], { placeholder, maxlength: 300 });
    return `${pageHead("El WhatsApp, el correo y las redes que se usan en toda la web.")}
      <form id="contact-form" novalidate>
        <section class="panel form-card">
          <div class="panel-head"><div><h3>Contacto directo</h3><p>Alimenta todos los botones de WhatsApp y la sección de contacto.</p></div>${badge("Enlaces reales", "info")}</div>
          <div class="panel-body"><div class="form-grid">
            ${field("WhatsApp (solo dígitos)", "whatsapp", data.whatsapp, { required: true, inputmode: "numeric", maxlength: 15, hint: "Con código de país, sin + ni espacios. Ej.: 593991234567." })}
            ${field("Teléfono visible", "telefono", data.telefono, { maxlength: 30, hint: "Opcional. Ej.: 099 123 4567." })}
            ${field("Correo", "correo", data.correo, { type: "email", maxlength: 254 })}
            ${field("Horario de atención", "horario", data.horario, { maxlength: 120, placeholder: "Lunes a viernes de 8:00 a 18:00" })}
            ${field("Dirección", "direccion", data.direccion, { full: true, maxlength: 180 })}
            ${field("Ciudad", "ciudad", data.ciudad, { maxlength: 80 })}
            ${field("Acceso a clientes (opcional)", "appUrl", data.appUrl, { placeholder: "https://app.arubit.com", maxlength: 300, hint: "Si lo llenas, aparece el botón «Ingresar» en el pie." })}
            ${area("Mensaje general de WhatsApp", "mensaje_whatsapp", data.mensaje_whatsapp, { rows: 2, maxlength: 300, hint: "Texto inicial de los botones generales de WhatsApp." })}
          </div></div>
        </section>
        <section class="panel form-card">
          <div class="panel-head"><div><h3>Redes sociales</h3><p>Opcional. Enlaces completos que empiecen con https://.</p></div>${badge("Opcional", "muted")}</div>
          <div class="panel-body"><div class="form-grid">
            ${social("facebook", "Facebook", "https://www.facebook.com/…")}
            ${social("instagram", "Instagram", "https://www.instagram.com/…")}
            ${social("tiktok", "TikTok", "https://www.tiktok.com/@…")}
            ${social("linkedin", "LinkedIn", "https://www.linkedin.com/company/…")}
            ${social("youtube", "YouTube", "https://www.youtube.com/@…")}
          </div>
          <div class="form-actions"><span class="muted small">Los cambios se aplican al guardar.</span><button class="button button-primary" type="submit">${icon("check")} Guardar contacto</button></div></div>
        </section>
      </form>`;
  }

  function readContactForm(form) {
    clearFormErrors(form);
    const data = new FormData(form);
    const whatsapp = String(data.get("whatsapp") || "").replace(/\D/g, "");
    let ok = true;
    if (!/^\d{9,15}$/.test(whatsapp)) { setFieldError(form, "whatsapp", "Usa solo dígitos con código de país (9 a 15)."); ok = false; }
    const correo = String(data.get("correo") || "").trim();
    if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) { setFieldError(form, "correo", "Correo no válido."); ok = false; }
    ["facebook", "instagram", "tiktok", "linkedin", "youtube", "appUrl"].forEach((name) => {
      const value = String(data.get(name) || "").trim();
      if (value && !/^https:\/\//i.test(value)) { setFieldError(form, name, "Usa un enlace que empiece con https://."); ok = false; }
    });
    if (!ok) { form.querySelector(".invalid")?.focus(); return null; }
    const out = { whatsapp };
    ["mensaje_whatsapp", "telefono", "correo", "direccion", "ciudad", "horario", "facebook", "instagram", "tiktok", "linkedin", "youtube", "appUrl"].forEach((name) => {
      out[name] = String(data.get(name) || "").trim();
    });
    return out;
  }

  // ---------- Imágenes ----------
  function uploadCard(fieldName, title, description, value) {
    const src = assetSrc(value);
    return `<article class="upload-card">
      <div class="upload-preview ${src ? "has-image" : ""}">${src ? `<img src="${esc(src)}" alt="">` : icon("image")}</div>
      <div class="upload-copy"><h3>${esc(title)}</h3><p>${esc(description)}</p></div>
      <div class="upload-actions">
        <label class="button button-secondary button-small file-label">${icon("upload")} ${src ? "Reemplazar" : "Subir imagen"}<input class="file-input" type="file" accept="image/png,image/jpeg,image/webp" data-upload-target="${fieldName}"></label>
        ${src ? `<button class="button button-ghost button-small" type="button" data-action="clear-image" data-field="${fieldName}">${icon("x")} Quitar</button>` : ""}
      </div>
      <span class="small muted">${src ? "PNG, JPG o WebP · máximo 8 MB." : "Usando el diseño original de la web."}</span>
    </article>`;
  }

  function imagesView() {
    const data = state.data.imagenes || {};
    return `${pageHead("Sube tu logo, el ícono de la pestaña y una imagen para la portada. Los archivos se guardan en assets/uploads/.")}
      <form id="images-form">
        <section class="panel form-card">
          <div class="panel-head"><div><h3>Imágenes de la marca</h3><p>Se suben al elegirlas; pulsa Guardar para publicarlas.</p></div>${badge("Assets locales", "info")}</div>
          <div class="panel-body">
            <div class="upload-grid">
              ${uploadCard("logo", "Logo", "Reemplaza el [■] arubit de la cabecera, el pie y este panel. Mejor en PNG con fondo transparente.", data.logo)}
              ${uploadCard("favicon", "Ícono de la pestaña", "El ícono pequeño del navegador. Cuadrado, 256 × 256 o más.", data.favicon)}
              ${uploadCard("portada", "Imagen de la portada", "Si la subes, reemplaza las capturas de las ventanas junto al titular.", data.portada)}
            </div>
            <div class="form-actions"><span class="muted small">Formatos: PNG, JPG o WebP.</span><button class="button button-primary" type="submit">${icon("check")} Guardar imágenes</button></div>
          </div>
        </section>
      </form>`;
  }

  // ---------- Documentos ----------
  function documentsView() {
    const rows = documents().length
      ? documents().map((item, index) => `<tr>
          <td data-label="Documento"><div class="entity"><span class="entity-avatar">PDF</span><span class="entity-copy"><strong>${esc(item.titulo)}</strong><small>${esc(truncate(item.descripcion, 70) || "Sin descripción")}</small></span></div></td>
          <td data-label="Fecha"><span class="small">${esc(item.fecha ? formatDate(item.fecha) : "Sin fecha")}</span></td>
          <td data-label="Estado">${item.publico !== false ? badge("Publicado", "success") : badge("Oculto", "muted")}</td>
          <td data-label="Archivo"><a class="small text-cyan" href="${esc(item.archivo)}" target="_blank" rel="noopener noreferrer">Abrir PDF</a></td>
          <td data-label="Acciones"><div class="row-actions">
            <button class="icon-button" type="button" data-action="edit-document" data-index="${index}" title="Editar" aria-label="Editar ${esc(item.titulo)}">${icon("edit")}</button>
            <button class="icon-button danger" type="button" data-action="delete-document" data-index="${index}" title="Eliminar" aria-label="Eliminar ${esc(item.titulo)}">${icon("trash")}</button>
          </div></td>
        </tr>`).join("")
      : `<tr><td colspan="5">${emptyState("file", "No hay documentos", "Sube catálogos, fichas o manuales en PDF para que se descarguen desde la web.", `<button class="button button-primary button-small" type="button" data-action="new-document">${icon("plus")} Subir documento</button>`)}</td></tr>`;
    return `${pageHead("PDF públicos (catálogos, fichas, manuales). Aparecen en la sección «Descargas» del inicio.", `<button class="button button-primary" type="button" data-action="new-document">${icon("plus")} Subir documento</button>`)}
      <section class="panel">
        <div class="panel-head"><div><h3>Documentos</h3><p>${documents().length} documentos · solo los públicos aparecen en la web</p></div>${badge("PDF", "info")}</div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Documento</th><th>Fecha</th><th>Estado</th><th>Archivo</th><th style="text-align:right">Acciones</th></tr></thead><tbody>${rows}</tbody></table></div>
      </section>`;
  }

  function documentFields(item) {
    return `<div class="drawer-section"><h3>Datos del documento</h3><div class="form-grid">
        ${field("Título", "titulo", item.titulo, { required: true, full: true, placeholder: "Ej.: Catálogo de software 2027", maxlength: 140 })}
        ${area("Descripción", "descripcion", item.descripcion, { rows: 3, maxlength: 500 })}
        ${field("Fecha", "fecha", item.fecha, { type: "date", hint: "Opcional." })}
        ${toggle("publico", "Visible en la web", "Aparece en Descargas", item.publico !== false)}
      </div></div>
      <div class="drawer-section"><h3>Archivo PDF</h3><input type="hidden" name="archivo" value="${esc(item.archivo)}"><div class="image-preview-box" id="document-file-preview">${item.archivo ? `<span class="entity-avatar">PDF</span><span class="preview-meta"><strong>Archivo cargado</strong><small>${esc(item.archivo)}</small></span>` : `<span class="preview-placeholder">${icon("file")}</span><span class="preview-meta"><strong>Sin archivo</strong><small>Sube un PDF de hasta 20 MB.</small></span>`}</div>
        <div class="upload-actions"><label class="button button-secondary button-small file-label">${icon("upload")} Subir PDF<input class="file-input" type="file" accept="application/pdf" data-document-upload></label></div></div>`;
  }

  function openDocumentDrawer(index = null) {
    const item = index == null ? { titulo: "", descripcion: "", archivo: "", fecha: "", publico: true } : clone(documents()[index]);
    openDrawer({
      kicker: index == null ? "Nuevo documento" : "Editar documento",
      title: index == null ? "Subir un documento" : item.titulo || "Editar documento",
      subtitle: "Los PDF públicos aparecen en la sección Descargas.",
      body: documentFields(item),
      submitLabel: index == null ? "Publicar documento" : "Guardar cambios",
      onSubmit: async (form) => {
        const result = readDocumentForm(form);
        if (!result) return;
        const items = clone(documents());
        if (index == null) items.push(result);
        else items[index] = result;
        await persist("documentos", { items });
        closeDrawer(true);
        render();
        toast(index == null ? "Documento publicado" : "Documento actualizado", "success");
      },
    });
  }

  function readDocumentForm(form) {
    clearFormErrors(form);
    const data = new FormData(form);
    const titulo = String(data.get("titulo") || "").trim();
    const archivo = String(data.get("archivo") || "").trim();
    let ok = true;
    if (!titulo) { setFieldError(form, "titulo", "Escribe el título del documento."); ok = false; }
    if (!archivo || !/\.pdf$/i.test(archivo)) { setFieldError(form, "archivo", "Sube un archivo PDF."); ok = false; }
    if (!ok) { form.querySelector(".invalid")?.focus(); return null; }
    return { titulo, descripcion: String(data.get("descripcion") || "").trim(), archivo, fecha: String(data.get("fecha") || ""), publico: form.elements.publico.checked };
  }

  // ---------- Configuración ----------
  function securityView() {
    const user = state.user || {};
    const idle = state.session?.idleMinutes ?? 30;
    const avatar = initials(String(user.email || "A").split("@")[0]);
    const passwordField = (id, name, label, autocomplete) => `
      <div class="field">
        <label for="${id}">${label}</label>
        <div class="password-field">
          <input class="input" id="${id}" name="${name}" type="password" autocomplete="${autocomplete}" maxlength="200" required>
          <button class="password-toggle" type="button" data-action="toggle-password" data-target="${id}" aria-label="Mostrar contraseña" aria-pressed="false">${icon("eye")}</button>
        </div>
      </div>`;
    return `${pageHead("Tu cuenta y la seguridad del acceso al panel.", `<button class="button button-secondary" type="button" data-action="logout">${icon("logout")} Cerrar sesión</button>`)}
      <div class="settings-grid">
        <section class="panel settings-panel">
          <div class="panel-head"><div><h3>Cuenta</h3><p>Identidad con la que accedes al panel.</p></div>${badge("Administrador", "info")}</div>
          <div class="account-summary">
            <span class="account-avatar" aria-hidden="true">${esc(avatar)}</span>
            <div><strong>${esc(user.email || "")}</strong><small>${esc(user.name || "Administrador Arubit")}</small></div>
          </div>
          <dl class="session-list">
            <div><dt>Último acceso</dt><dd>${esc(formatStamp(user.lastLoginAt))}</dd></div>
            <div><dt>Contraseña actualizada</dt><dd>${esc(formatStamp(user.passwordChangedAt))}</dd></div>
            <div><dt>Cierre por inactividad</dt><dd>${esc(String(idle))} minutos</dd></div>
            <div><dt>Protección</dt><dd><span class="session-badge">${icon("lock")} Sesión en servidor</span></dd></div>
          </dl>
          <p class="settings-note">La sesión se cierra sola tras ${esc(String(idle))} minutos sin actividad. Los inicios de sesión y los cambios quedan registrados.</p>
        </section>

        <section class="panel settings-panel" id="security-panel">
          <div class="panel-head"><div><h3>Seguridad</h3><p>Cambiar contraseña</p></div><span class="security-chip">${icon("shield")} Argon2id</span></div>
          <form id="password-form" class="settings-form" novalidate>
            ${passwordField("current-password", "currentPassword", "Contraseña actual", "current-password")}
            ${passwordField("new-password", "newPassword", "Contraseña nueva", "new-password")}
            ${passwordField("confirm-password", "confirmPassword", "Confirmar contraseña nueva", "new-password")}
            <p class="settings-note">Mínimo 12 caracteres. Al guardar se cierran las demás sesiones abiertas.</p>
            <div class="settings-actions"><button class="button button-primary" type="submit">${icon("key")} Actualizar contraseña</button></div>
          </form>
        </section>
      </div>`;
  }

  // ---------- Render y navegación ----------
  function renderView() {
    switch (state.route) {
      case "software": return softwareView();
      case "promociones": return promotionsView();
      case "servicios": return servicesView();
      case "textos": return textsView();
      case "imagenes": return imagesView();
      case "documentos": return documentsView();
      case "contacto": return contactView();
      case "configuracion": return securityView();
      default: return dashboardView();
    }
  }

  function render() {
    const view = $("#view");
    if (!view) return;
    if (state.loading) {
      view.innerHTML = `<div class="loading-panel" role="status"><span class="spinner" aria-hidden="true"></span><div><strong>Cargando el panel…</strong><p>Leyendo el contenido de Arubit.</p></div></div>`;
      updateChrome();
      return;
    }
    if (state.error) {
      view.innerHTML = `<div class="error-panel"><span class="error-icon">${icon("alert")}</span><h2>No se pudo cargar el administrador</h2><p>${esc(state.error)}</p><p>Asegúrate de ejecutar <code>npm run admin</code> y abre <code>http://localhost:8001/admin/</code>.</p><button class="button button-primary" type="button" data-action="retry">${icon("refresh")} Reintentar</button></div>`;
      updateChrome();
      return;
    }
    const route = ROUTES[state.route] ? state.route : "dashboard";
    state.route = route;
    const info = ROUTES[route];
    $("#page-title").textContent = info.title;
    $("#page-eyebrow").textContent = info.eyebrow;
    document.title = `${info.title} · Administración · Arubit`;
    renderNav();
    view.innerHTML = renderView();
    if (route === "dashboard") applyBrand();
    updateChrome();
  }

  function routeFromHash() {
    const value = (location.hash || "#/dashboard").replace(/^#\/?/, "").split("?")[0];
    return ROUTES[value] ? value : "dashboard";
  }

  function navigate(route) {
    if (route === state.route) {
      render();
      return;
    }
    location.hash = `#/${route}`;
  }

  function openDrawer(config) {
    const root = $("#drawer-root");
    state.drawer = config;
    state.drawerDirty = false;
    root.innerHTML = `
      <div class="drawer-backdrop" data-action="close-drawer"></div>
      <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header class="drawer-header">
          <div class="drawer-heading"><span class="drawer-kicker">${esc(config.kicker || "Editar contenido")}</span><h2 id="drawer-title">${esc(config.title)}</h2>${config.subtitle ? `<p>${esc(config.subtitle)}</p>` : ""}</div>
          <button class="icon-button" type="button" data-action="close-drawer" aria-label="Cerrar">${icon("x")}</button>
        </header>
        <form class="drawer-form" id="drawer-form" novalidate>
          <div class="drawer-body">${config.body}</div>
          <footer class="drawer-footer"><span class="drawer-note">Se guarda en el servidor local.</span><button class="button button-ghost" type="button" data-action="close-drawer">Cancelar</button><button class="button button-primary" type="submit">${esc(config.submitLabel || "Guardar cambios")}</button></footer>
        </form>
      </aside>`;
    document.body.classList.add("drawer-open");
    document.body.classList.remove("modal-open");
    updateChrome();
    setTimeout(() => root.querySelector(".drawer-body input:not([type=hidden]):not([type=radio]), .drawer-body textarea, .drawer-body select")?.focus(), 40);
  }

  function closeDrawer(force = false) {
    if (!state.drawer) return;
    if (!force && state.drawerDirty) {
      openConfirm({
        title: "Descartar cambios",
        message: "Hay cambios sin guardar en este formulario. Si sales ahora, se perderán.",
        confirmLabel: "Descartar y salir",
        onConfirm: () => closeDrawer(true),
      });
      return;
    }
    state.drawer = null;
    state.drawerDirty = false;
    state.media = null;
    $("#drawer-root").innerHTML = "";
    document.body.classList.remove("drawer-open");
    updateChrome();
  }

  function openConfirm({ title, message, confirmLabel = "Confirmar", danger = true, onConfirm }) {
    state.confirm = onConfirm;
    $("#modal-root").innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop>
        <section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div class="modal-body"><span class="modal-icon">${icon(danger ? "trash" : "alert")}</span><h2 id="modal-title">${esc(title)}</h2><p>${esc(message)}</p></div>
          <div class="modal-actions"><button class="button button-ghost" type="button" data-action="close-modal">Cancelar</button><button class="button ${danger ? "button-danger" : "button-primary"}" type="button" data-action="modal-confirm">${esc(confirmLabel)}</button></div>
        </section>
      </div>`;
    document.body.classList.add("modal-open");
    setTimeout(() => $("[data-action=modal-confirm]")?.focus(), 30);
  }

  function closeModal(force = false) {
    if (!state.confirm && !force) return;
    state.confirm = null;
    $("#modal-root").innerHTML = "";
    document.body.classList.remove("modal-open");
  }

  function setSidebar(open) {
    state.sidebarOpen = open;
    updateChrome();
  }

  function setSaveButton(form, saving) {
    const button = form?.querySelector('[type="submit"]');
    if (!button) return;
    if (!button.dataset.originalLabel) button.dataset.originalLabel = button.innerHTML;
    button.disabled = saving;
    button.innerHTML = saving ? `<span class="spinner" style="width:14px;height:14px;border-width:2px"></span> Guardando…` : button.dataset.originalLabel;
  }

  async function saveInline(key, data, message) {
    try {
      await persist(key, data);
      render();
      toast(message, "success");
    } catch (error) {
      showSaveError(error);
    }
  }

  // ---------- Acciones ----------
  function toggleItem(key, index, flag, onMsg, offMsg) {
    const items = clone(list(key));
    items[index][flag] = items[index][flag] === false;
    saveInline(key, { items }, items[index][flag] ? onMsg : offMsg);
  }

  function confirmDelete(key, index, title, message, label, done) {
    const item = list(key)[index];
    if (!item) return;
    openConfirm({
      title,
      message: message.replace("{nombre}", item.nombre || item.titulo || ""),
      confirmLabel: label,
      onConfirm: async () => {
        const items = clone(list(key)).filter((_, position) => position !== index);
        await saveInline(key, { items }, done);
      },
    });
  }

  function moveSoftware(index, dir) {
    const items = clone(softwares());
    const target = index + dir;
    if (target < 0 || target >= items.length) return;
    [items[index], items[target]] = [items[target], items[index]];
    saveInline("software", { items }, "Orden actualizado");
  }

  function addRow(listId, html) {
    const box = $(listId);
    if (!box) return;
    box.insertAdjacentHTML("beforeend", html);
    box.querySelector(".dynamic-row:last-child input")?.focus();
    markDirty(box);
  }

  function markDirty(node) {
    if (node.closest("#drawer-form")) state.drawerDirty = true;
    else state.dirty = true;
    updateChrome();
  }

  async function handleMediaUpload(input) {
    const fieldName = input.dataset.mediaUpload;
    const files = [...(input.files || [])];
    input.value = "";
    if (!files.length || !state.media) return;
    const label = input.closest("label");
    label?.classList.add("busy");
    try {
      for (const file of files) {
        if (fieldName === "galeria" && state.media.galeria.length >= 12) throw new Error("Máximo 12 capturas.");
        const path = await uploadFile(file, fieldName === "documento" ? "document" : "image");
        if (fieldName === "galeria") state.media.galeria.push(path);
        else state.media[fieldName] = path;
        renderMedia();
      }
      state.drawerDirty = true;
      updateChrome();
      toast(files.length > 1 ? "Archivos subidos" : "Archivo subido", "success", "Guarda el software para publicarlo.");
    } catch (error) {
      toast("No se pudo subir", "error", error.message);
      renderMedia();
    }
  }

  async function handleSingleUpload(input, type, onDone) {
    const file = input.files && input.files[0];
    if (!file) return;
    const label = input.closest("label");
    const original = label?.innerHTML;
    if (label) label.innerHTML = `<span class="spinner" style="width:14px;height:14px;border-width:2px"></span> Subiendo…`;
    try {
      const path = await uploadFile(file, type);
      onDone(path);
      state.drawerDirty = true;
      updateChrome();
      toast(type === "document" ? "PDF cargado" : "Imagen cargada", "success", "Guarda para publicar el cambio.");
    } catch (error) {
      toast("No se pudo subir", "error", error.message);
      if (label && original) label.innerHTML = original;
    }
  }

  function handleAction(action, element) {
    const index = Number(element.dataset.index);
    const dir = Number(element.dataset.dir);
    switch (action) {
      case "retry": loadContent(); break;
      case "new-software": openSoftwareDrawer(); break;
      case "edit-software": openSoftwareDrawer(index); break;
      case "toggle-software": toggleItem("software", index, "publicado", "Software publicado", "Software oculto"); break;
      case "move-software": moveSoftware(index, dir); break;
      case "delete-software": confirmDelete("software", index, "Eliminar software", "¿Quieres eliminar «{nombre}» del catálogo? Las imágenes subidas se quedan en el servidor como respaldo.", "Eliminar software", "Software eliminado"); break;
      case "new-promo": openPromoDrawer(); break;
      case "edit-promo": openPromoDrawer(index); break;
      case "toggle-promo": toggleItem("promociones", index, "activa", "Promoción activada", "Promoción desactivada"); break;
      case "delete-promo": confirmDelete("promociones", index, "Eliminar promoción", "¿Quieres eliminar «{nombre}»? Esta acción no se puede deshacer desde el panel.", "Eliminar promoción", "Promoción eliminada"); break;
      case "new-service": openServiceDrawer(); break;
      case "edit-service": openServiceDrawer(index); break;
      case "toggle-service": toggleItem("servicios", index, "activo", "Servicio publicado", "Servicio oculto"); break;
      case "delete-service": confirmDelete("servicios", index, "Eliminar servicio", "¿Quieres eliminar «{nombre}»?", "Eliminar servicio", "Servicio eliminado"); break;
      case "new-document": openDocumentDrawer(); break;
      case "edit-document": openDocumentDrawer(index); break;
      case "delete-document": confirmDelete("documentos", index, "Eliminar documento", "¿Quieres quitar «{nombre}» de la web? El PDF se queda en assets/documentos/ como respaldo.", "Eliminar documento", "Documento eliminado de la web"); break;
      case "add-funcion": addRow("#lista-funciones", textRow("funcion", "", "Ej.: Alertas de stock")); break;
      case "add-caracteristica": addRow("#lista-caracteristicas", textRow("caracteristica", "", "Ej.: Prototipo antes de empezar")); break;
      case "add-pair": {
        const key = element.dataset.lista;
        const cfg = PAIR_LISTS[key];
        const box = $(`#lista-${key}`);
        if (!box || !cfg) break;
        if (box.children.length >= cfg.limit) { toast(`Máximo ${cfg.limit} elementos`, "info"); break; }
        addRow(`#lista-${key}`, pairRow(key, cfg.a, cfg.b, {}, cfg.labels, cfg.max));
        break;
      }
      case "remove-row": { const form = element.closest("form"); element.closest(".dynamic-row")?.remove(); if (form) markDirty(form); break; }
      case "gallery-remove": state.media.galeria.splice(index, 1); renderMedia(); state.drawerDirty = true; updateChrome(); break;
      case "gallery-move": {
        const g = state.media.galeria;
        const target = index + dir;
        if (target >= 0 && target < g.length) [g[index], g[target]] = [g[target], g[index]];
        renderMedia();
        state.drawerDirty = true;
        updateChrome();
        break;
      }
      case "media-clear": state.media[element.dataset.field] = ""; renderMedia(); state.drawerDirty = true; updateChrome(); break;
      case "clear-image":
        state.data.imagenes[element.dataset.field] = "";
        state.dirty = true;
        render();
        toast("Imagen quitada", "info", "Pulsa Guardar imágenes para aplicar el cambio.");
        break;
      case "clear-service-image": {
        const form = $("#drawer-form");
        if (!form) break;
        form.elements.imagen.value = "";
        $("#service-image-preview").innerHTML = `<span class="preview-placeholder">${icon("image")}</span><span class="preview-meta"><strong>Sin imagen</strong><small>Se usará el icono seleccionado.</small></span>`;
        state.drawerDirty = true;
        updateChrome();
        break;
      }
      case "close-drawer": closeDrawer(); break;
      case "close-modal": closeModal(); break;
      case "toggle-password": {
        const input = document.getElementById(element.dataset.target);
        if (!input) break;
        const visible = input.type === "text";
        input.type = visible ? "password" : "text";
        element.setAttribute("aria-pressed", String(!visible));
        element.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
        element.innerHTML = icon(visible ? "eye" : "eyeOff");
        input.focus({ preventScroll: true });
        break;
      }
      case "logout": logout(); break;
      case "modal-confirm": {
        const callback = state.confirm;
        closeModal(true);
        if (callback) Promise.resolve(callback()).catch((error) => toast("No se pudo completar", "error", error.message));
        break;
      }
      default: break;
    }
  }

  async function submitInline(form, key, data, message) {
    setSaveButton(form, true);
    try {
      await persist(key, data);
      render();
      toast(message, "success");
    } catch (error) {
      showSaveError(error, form);
    } finally {
      if (form.isConnected) setSaveButton(form, false);
    }
  }

  function bindEvents() {
    document.addEventListener("click", (event) => {
      const actionElement = event.target.closest("[data-action]");
      if (actionElement) {
        event.preventDefault();
        if (actionElement.disabled) return;
        handleAction(actionElement.dataset.action, actionElement);
        return;
      }
      const routeElement = event.target.closest("[data-route]");
      if (routeElement && !routeElement.classList.contains("nav-item")) {
        event.preventDefault();
        navigate(routeElement.dataset.route);
        return;
      }
      if (event.target.closest("[data-modal-backdrop]") && !event.target.closest(".modal")) {
        closeModal();
        return;
      }
      if (event.target.closest("#logout-button")) {
        logout();
        return;
      }
      if (event.target.closest("#sidebar-overlay")) setSidebar(false);
      if (event.target.closest("#menu-toggle")) setSidebar(!state.sidebarOpen);
      if (event.target.closest("#refresh-button")) {
        if (state.dirty || state.drawerDirty) {
          openConfirm({ title: "Actualizar el panel", message: "Hay cambios sin guardar. Si actualizas ahora, se perderán.", confirmLabel: "Actualizar", onConfirm: () => loadContent(true) });
        } else {
          loadContent(true);
        }
      }
    });

    document.addEventListener("submit", async (event) => {
      const form = event.target;
      event.preventDefault();
      if (form.id === "drawer-form") {
        if (!state.drawer || !state.drawer.onSubmit) return;
        clearFormErrors(form);
        setSaveButton(form, true);
        try {
          await state.drawer.onSubmit(form);
        } catch (error) {
          showSaveError(error, form);
        } finally {
          if (form.isConnected) setSaveButton(form, false);
        }
        return;
      }
      if (form.id === "texts-form") return submitInline(form, "textos", readTextsForm(form), "Textos actualizados");
      if (form.id === "contact-form") {
        const data = readContactForm(form);
        if (data) submitInline(form, "contacto", data, "Contacto actualizado");
        return;
      }
      if (form.id === "images-form") return submitInline(form, "imagenes", clone(state.data.imagenes || {}), "Imágenes actualizadas");
      if (form.id === "password-form") {
        clearFormErrors(form);
        const data = new FormData(form);
        const current = String(data.get("currentPassword") || "");
        const next = String(data.get("newPassword") || "");
        const confirmation = String(data.get("confirmPassword") || "");
        let ok = true;
        if (!current) { setFieldError(form, "currentPassword", "Escribe tu contraseña actual."); ok = false; }
        if (next.length < 12) { setFieldError(form, "newPassword", "Usa al menos 12 caracteres."); ok = false; }
        if (next !== confirmation) { setFieldError(form, "confirmPassword", "Las contraseñas no coinciden."); ok = false; }
        if (!ok) { form.querySelector(".invalid")?.focus(); return; }
        setSaveButton(form, true);
        try {
          const payload = await request("/password", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ currentPassword: current, newPassword: next, confirmPassword: confirmation }),
          });
          if (payload.csrfToken) state.csrf = payload.csrfToken;
          if (payload.user) { state.user = payload.user; renderUser(); }
          form.reset();
          toast("Contraseña actualizada", "success", payload.message || "Las demás sesiones se cerraron.");
          render();
        } catch (error) {
          showSaveError(error, form);
        } finally {
          if (form.isConnected) setSaveButton(form, false);
        }
      }
    });

    document.addEventListener("input", (event) => {
      if (event.target.closest("#drawer-form")) {
        state.drawerDirty = true;
        updateChrome();
      } else if (event.target.closest("#view form") && !event.target.closest("#password-form")) {
        state.dirty = true;
        updateChrome();
      }
      if (event.target.classList.contains("invalid")) {
        event.target.classList.remove("invalid");
        event.target.removeAttribute("aria-invalid");
        event.target.closest(".field")?.querySelector(".field-error")?.remove();
      }
    });

    document.addEventListener("change", async (event) => {
      const target = event.target;
      if (target.matches("[data-media-upload]")) return handleMediaUpload(target);
      if (target.matches("[data-service-upload]")) {
        return handleSingleUpload(target, "image", (path) => {
          const form = $("#drawer-form");
          form.elements.imagen.value = path;
          $("#service-image-preview").innerHTML = `<img src="${esc(assetSrc(path))}" alt=""><span class="preview-meta"><strong>Imagen cargada</strong><small>${esc(path)}</small></span>`;
        });
      }
      if (target.matches("[data-document-upload]")) {
        return handleSingleUpload(target, "document", (path) => {
          const form = $("#drawer-form");
          form.elements.archivo.value = path;
          $("#document-file-preview").innerHTML = `<span class="entity-avatar">PDF</span><span class="preview-meta"><strong>Archivo cargado</strong><small>${esc(path)}</small></span>`;
        });
      }
      if (target.matches("[data-upload-target]")) {
        const file = target.files && target.files[0];
        if (!file) return;
        const fieldName = target.dataset.uploadTarget;
        const preview = target.closest(".upload-card")?.querySelector(".upload-preview");
        if (preview) preview.innerHTML = `<span class="spinner" style="width:22px;height:22px"></span>`;
        try {
          const path = await uploadFile(file, "image");
          state.data.imagenes = { ...(state.data.imagenes || {}), [fieldName]: path };
          state.dirty = true;
          render();
          toast("Imagen cargada", "success", "Pulsa Guardar imágenes para publicarla.");
        } catch (error) {
          toast("No se pudo subir la imagen", "error", error.message);
          render();
        }
      }
    });

    window.addEventListener("hashchange", () => {
      const targetHash = location.hash || "#/dashboard";
      if (targetHash === state.currentHash) return;
      if (state.dirty || state.drawerDirty) {
        history.replaceState(null, "", state.currentHash);
        openConfirm({
          title: "Cambios sin guardar",
          message: "Si sales de esta sección ahora, los cambios que no guardaste se perderán.",
          confirmLabel: "Salir sin guardar",
          onConfirm: () => {
            state.dirty = false;
            state.drawerDirty = false;
            closeDrawer(true);
            location.hash = targetHash;
          },
        });
        return;
      }
      state.currentHash = targetHash;
      state.route = routeFromHash();
      closeDrawer(true);
      setSidebar(false);
      render();
      $("#view")?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      if (state.confirm) { closeModal(); return; }
      if (state.drawer) { closeDrawer(); return; }
      if (state.sidebarOpen) setSidebar(false);
    });

    window.addEventListener("beforeunload", (event) => {
      if (state.dirty || state.drawerDirty) {
        event.preventDefault();
        event.returnValue = "";
      }
    });
  }

  function hydrateStaticIcons() {
    $$("[data-icon]").forEach((node) => {
      node.innerHTML = icon(node.dataset.icon);
      node.removeAttribute("data-icon");
    });
  }

  function renderUser() {
    const email = state.user?.email || "";
    const avatar = document.getElementById("user-avatar");
    const label = document.getElementById("user-email");
    const role = document.getElementById("user-role");
    if (avatar) avatar.textContent = initials(email.split("@")[0] || "A").slice(0, 2) || "A";
    if (label) label.textContent = email || "Sesión activa";
    if (role) role.textContent = state.user ? "Administrador" : "Sin sesión";
  }

  async function logout() {
    const button = document.getElementById("logout-button");
    if (button) button.disabled = true;
    try {
      const response = await fetch(`${API}/logout`, {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: state.csrf ? { "X-CSRF-Token": state.csrf } : {},
      });
      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error?.message || "No se pudo cerrar la sesión.");
      }
      window.location.replace("/admin/");
    } catch (error) {
      if (button) button.disabled = false;
      toast("No se pudo cerrar la sesión", "error", error.message);
    }
  }

  async function initSession() {
    try {
      const response = await fetch(`${API}/session`, { cache: "no-store", credentials: "same-origin" });
      if (response.status === 401) {
        window.location.replace("/admin/");
        return false;
      }
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) throw new Error("No se pudo verificar la sesión.");
      state.user = payload.user;
      state.csrf = payload.csrfToken;
      state.session = payload.session || null;
      renderUser();
      return true;
    } catch {
      state.loading = false;
      state.error = "No se pudo verificar la sesión con el servidor. Recarga la página o comprueba que admin-server.js esté activo.";
      render();
      return false;
    }
  }

  async function init() {
    hydrateStaticIcons();
    bindEvents();
    renderUser();
    const authenticated = await initSession();
    if (!authenticated) return;
    state.route = routeFromHash();
    state.currentHash = location.hash || "#/dashboard";
    if (!location.hash) history.replaceState(null, "", "#/dashboard");
    render();
    loadContent();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
