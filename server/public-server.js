"use strict";

/*
 * ARUBIT Public Server
 * Servidor de solo lectura para la página pública.
 *
 * - Escucha en 0.0.0.0:8000 por defecto.
 * - Solo publica archivos públicos y los JSON de contenido.
 * - No publica /admin, /api ni archivos del servidor.
 */

const http = require("node:http");
const fs = require("node:fs/promises");
const fssync = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const HOST = process.env.PUBLIC_HOST || "0.0.0.0";
const PORT = Number(process.env.PUBLIC_PORT || 8000);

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
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

const PUBLIC_PREFIXES = [
  "/index.html",
  "/software.html",
  "/robots.txt",
  "/sitemap.xml",
  "/site.webmanifest",
  "/css/",
  "/js/",
  "/assets/",
  "/content/",
];

function plain(res, status, message) {
  res.writeHead(status, {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(message);
}

async function serveStatic(req, res, pathname) {
  let requested = pathname;
  if (requested === "/") requested = "/index.html";
  if (requested.endsWith("/")) requested += "index.html";

  if (!PUBLIC_PREFIXES.some((prefix) => requested === prefix || requested.startsWith(prefix))) {
    return plain(res, 404, "No encontrado");
  }

  let decoded;
  try {
    decoded = decodeURIComponent(requested);
  } catch {
    return plain(res, 400, "Solicitud inválida");
  }
  if (decoded.includes("\0") || decoded.split("/").includes("..")) {
    return plain(res, 400, "Solicitud inválida");
  }

  const file = path.resolve(ROOT, `.${decoded}`);
  if (!file.startsWith(`${ROOT}${path.sep}`)) {
    return plain(res, 403, "Acceso denegado");
  }

  let stat;
  try {
    stat = await fs.stat(file);
  } catch {
    return plain(res, 404, "No encontrado");
  }
  if (!stat.isFile()) return plain(res, 404, "No encontrado");

  const ext = path.extname(file).toLowerCase();
  const headers = {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Content-Length": stat.size,
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
  };
  res.writeHead(200, headers);
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  fssync.createReadStream(file).pipe(res);
}

async function route(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const pathname = url.pathname;
  const method = req.method || "GET";

  if (pathname.startsWith("/api/") || pathname === "/admin" || pathname.startsWith("/admin/")) {
    return plain(res, 404, "No encontrado");
  }
  if (method !== "GET" && method !== "HEAD") {
    return plain(res, 405, "Método no permitido");
  }
  return serveStatic(req, res, pathname);
}

const server = http.createServer((req, res) => {
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  route(req, res).catch(() => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    plain(res, 500, "Error interno");
  });
});

server.on("error", (error) => {
  console.error("[public] no se pudo iniciar:", error.message);
  process.exitCode = 1;
});

server.listen(PORT, HOST, () => {
  console.log(`[public] ARUBIT en http://${HOST}:${PORT}/`);
  console.log("[public] Solo página pública. El panel está en el puerto del admin (8001).");
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    console.log(`[public] cerrando (${signal})`);
    server.close(() => process.exit(0));
  });
}
