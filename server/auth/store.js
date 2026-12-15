"use strict";

/*
 * ARUBIT · Autenticación y sesiones del panel
 *
 * - Contraseñas con Argon2id (node:crypto), nunca en texto plano.
 * - Usuarios, sesiones, registros y respaldos en un directorio privado
 *   fuera de la raíz pública (por defecto ~/.arubit).
 * - Sesiones opacas: el token solo viaja en cookie HttpOnly; en disco se
 *   guarda únicamente su hash SHA-256.
 * - Registro de auditoría sin contraseñas, hashes, cookies ni tokens.
 */

const crypto = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const ARGON = Object.freeze({
  memory: 19456, // KiB (19 MiB)
  passes: 2,
  parallelism: 1,
  tagLength: 32,
  saltLength: 16,
});

const DEFAULT_DIR = path.join(os.homedir(), ".arubit");
const SESSION_IDLE_MINUTES = Number(process.env.ARUBIT_SESSION_IDLE_MINUTES || 30);
const SESSION_MAX_HOURS = Number(process.env.ARUBIT_SESSION_MAX_HOURS || 12);
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_PER_ACCOUNT = 5;
const RATE_MAX_PER_IP = 25;

const COMMON_PASSWORDS = new Set([
  "123456789012",
  "1234567890123",
  "password1234",
  "contraseña123",
  "administrador",
  "administrator",
  "qwertyuiop12",
  "arubit123456",
  "arulink12345",
  "internet2024",
  "cambiaresto",
]);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const b64 = (buffer) => buffer.toString("base64").replace(/=+$/, "");

function sha256(value) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function emailValid(email) {
  return typeof email === "string" && email.length <= 254 && EMAIL_RE.test(email);
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

function hashPassword(password) {
  const salt = crypto.randomBytes(ARGON.saltLength);
  const tag = crypto.argon2Sync("argon2id", {
    message: Buffer.from(String(password), "utf8"),
    nonce: salt,
    parallelism: ARGON.parallelism,
    tagLength: ARGON.tagLength,
    memory: ARGON.memory,
    passes: ARGON.passes,
  });
  return `$argon2id$v=19$m=${ARGON.memory},t=${ARGON.passes},p=${ARGON.parallelism}$${b64(salt)}$${b64(tag)}`;
}

function verifyPassword(password, encoded) {
  try {
    const parts = String(encoded || "").split("$");
    // ['', 'argon2id', 'v=19', 'm=..,t=..,p=..', salt, hash]
    if (parts.length !== 6 || parts[1] !== "argon2id") return false;
    const params = Object.fromEntries(
      parts[3].split(",").map((pair) => {
        const [key, value] = pair.split("=");
        return [key, Number(value)];
      }),
    );
    if (!params.m || !params.t || !params.p) return false;
    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");
    const actual = crypto.argon2Sync("argon2id", {
      message: Buffer.from(String(password), "utf8"),
      nonce: salt,
      parallelism: params.p,
      tagLength: expected.length,
      memory: params.m,
      passes: params.t,
    });
    return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

function passwordProblem(password, { email = "", currentHash = null } = {}) {
  if (typeof password !== "string") return "La contraseña no es válida.";
  if (password.length < 12) return "Usa al menos 12 caracteres.";
  if (password.length > 200) return "La contraseña no puede superar 200 caracteres.";
  if (password.trim() !== password) return "No empieces ni termines la contraseña con espacios.";
  if (/[\u0000-\u001f\u007f]/.test(password)) return "La contraseña contiene caracteres no permitidos.";
  const classes = [
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
  if (password.length < 16 && classes < 3) {
    return "Combina mayúsculas, minúsculas, números o símbolos (o usa 16 caracteres o más).";
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    return "Esa contraseña es demasiado común. Elige otra.";
  }
  const local = normalizeEmail(email).split("@")[0];
  if (local.length >= 4 && password.toLowerCase().includes(local)) {
    return "La contraseña no debe contener tu correo electrónico.";
  }
  if (currentHash && verifyPassword(password, currentHash)) {
    return "La contraseña nueva debe ser distinta de la actual.";
  }
  return "";
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  try {
    fs.chmodSync(dir, 0o700);
  } catch {
    // En sistemas sin permisos POSIX se conserva el modo por defecto.
  }
}

function writePrivate(file, content) {
  ensureDir(path.dirname(file));
  const temp = `${file}.${process.pid}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(temp, content, { mode: 0o600 });
  fs.chmodSync(temp, 0o600);
  fs.renameSync(temp, file);
  fs.chmodSync(file, 0o600);
}

function readJsonPrivate(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return fallback;
    throw new Error(`No se pudo leer ${path.basename(file)}: ${error.message}`);
  }
}

function cleanIp(value) {
  const raw = String(value || "");
  return raw.replace(/^::ffff:/, "").slice(0, 64);
}

function safeAuditFields(fields) {
  const blocked = /pass|hash|token|cookie|secret|authorization|session/i;
  const result = {};
  for (const [key, value] of Object.entries(fields || {})) {
    if (blocked.test(key)) continue;
    if (value === undefined || value === null) continue;
    result[key] = typeof value === "string" ? value.slice(0, 300) : value;
  }
  return result;
}

class AuthStore {
  constructor(options = {}) {
    this.dataDir = path.resolve(options.dataDir || process.env.ARUBIT_DATA_DIR || DEFAULT_DIR);
    this.usersFile = path.join(this.dataDir, "users.json");
    this.sessionsFile = path.join(this.dataDir, "sessions.json");
    this.auditFile = path.join(this.dataDir, "audit.log");
    this.backupDir = path.join(this.dataDir, "backups", "content");
    this.idleMs = Math.max(60_000, SESSION_IDLE_MINUTES * 60_000);
    this.maxMs = Math.max(this.idleMs, SESSION_MAX_HOURS * 3_600_000);
    this.users = [];
    this.sessions = new Map();
    this.failures = new Map();
    this.lastSessionPersist = 0;
    this.dummyHash = null;
  }

  init() {
    ensureDir(this.dataDir);
    ensureDir(this.backupDir);
    this.users = this.loadUsers();
    this.sessions = this.loadSessions();
    this.pruneSessions();
    this.dummyHash = hashPassword(crypto.randomBytes(32).toString("hex"));
    return this;
  }

  loadUsers() {
    const payload = readJsonPrivate(this.usersFile, { version: 1, users: [] });
    if (!payload || !Array.isArray(payload.users)) {
      throw new Error("users.json no tiene el formato esperado.");
    }
    return payload.users.filter((user) => user && user.id && user.email && user.passwordHash);
  }

  loadSessions() {
    const payload = readJsonPrivate(this.sessionsFile, { version: 1, sessions: [] });
    const list = payload && Array.isArray(payload.sessions) ? payload.sessions : [];
    const map = new Map();
    for (const record of list) {
      if (record && record.id && record.userId) map.set(record.id, record);
    }
    return map;
  }

  saveUsers() {
    writePrivate(
      this.usersFile,
      `${JSON.stringify({ version: 1, users: this.users }, null, 2)}\n`,
    );
  }

  saveSessions() {
    const list = [...this.sessions.values()];
    writePrivate(
      this.sessionsFile,
      `${JSON.stringify({ version: 1, sessions: list }, null, 2)}\n`,
    );
    this.lastSessionPersist = Date.now();
  }

  pruneSessions() {
    const now = Date.now();
    let changed = false;
    for (const [id, record] of this.sessions) {
      if (this.isExpired(record, now)) {
        this.sessions.delete(id);
        changed = true;
      }
    }
    if (changed) this.saveSessions();
  }

  isExpired(record, now = Date.now()) {
    const last = Number(record.lastSeenAt || 0);
    const created = Number(record.createdAt || 0);
    if (!last || !created) return true;
    return now - last > this.idleMs || now - created > this.maxMs;
  }

  count() {
    return this.users.length;
  }

  findByEmail(email) {
    const target = normalizeEmail(email);
    return this.users.find((user) => normalizeEmail(user.email) === target) || null;
  }

  findById(id) {
    return this.users.find((user) => user.id === id) || null;
  }

  publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      email: user.email,
      name: user.name || "",
      role: user.role || "admin",
      createdAt: user.createdAt,
      passwordChangedAt: user.passwordChangedAt,
      lastLoginAt: user.lastLoginAt || null,
    };
  }

  createUser({ email, password, name = "", role = "admin" }) {
    const normalized = normalizeEmail(email);
    if (!emailValid(normalized)) throw new Error("El correo electrónico no es válido.");
    if (this.findByEmail(normalized)) throw new Error("Ya existe un administrador con ese correo.");
    const problem = passwordProblem(password, { email: normalized });
    if (problem) throw new Error(problem);
    const now = new Date().toISOString();
    const user = {
      id: `u_${crypto.randomBytes(12).toString("hex")}`,
      email: normalized,
      name: String(name || "").trim().slice(0, 80),
      role,
      passwordHash: hashPassword(password),
      createdAt: now,
      updatedAt: now,
      passwordChangedAt: now,
      lastLoginAt: null,
    };
    this.users.push(user);
    this.saveUsers();
    this.audit("admin_created", { email: normalized, userId: user.id, role });
    return this.publicUser(user);
  }

  setPassword(userId, password, { event = "password_set", email = "" } = {}) {
    const user = this.findById(userId);
    if (!user) throw new Error("El administrador no existe.");
    const problem = passwordProblem(password, { email: user.email, currentHash: user.passwordHash });
    if (problem) throw new Error(problem);
    user.passwordHash = hashPassword(password);
    user.passwordChangedAt = new Date().toISOString();
    user.updatedAt = user.passwordChangedAt;
    this.saveUsers();
    this.audit(event, { email: email || user.email, userId: user.id });
    return this.publicUser(user);
  }

  verifyCredentials(email, password) {
    const user = this.findByEmail(email);
    // Verificación con hash señuelo para no revelar si el correo existe.
    const hash = user ? user.passwordHash : this.dummyHash;
    const ok = verifyPassword(password, hash);
    if (!user || !ok) return null;
    return user;
  }

  markLogin(user, meta = {}) {
    user.lastLoginAt = new Date().toISOString();
    this.saveUsers();
    this.audit("login_success", {
      email: user.email,
      userId: user.id,
      ip: cleanIp(meta.ip),
      userAgent: String(meta.userAgent || "").slice(0, 160),
    });
  }

  createSession(user, meta = {}) {
    const token = crypto.randomBytes(32).toString("base64url");
    const id = sha256(token);
    const now = Date.now();
    const record = {
      id,
      userId: user.id,
      email: user.email,
      csrf: crypto.randomBytes(32).toString("hex"),
      createdAt: now,
      lastSeenAt: now,
      ip: cleanIp(meta.ip),
      userAgent: String(meta.userAgent || "").slice(0, 160),
    };
    this.sessions.set(id, record);
    this.saveSessions();
    return {
      token,
      csrfToken: record.csrf,
      createdAt: record.createdAt,
      idleExpiresAt: now + this.idleMs,
      absoluteExpiresAt: now + this.maxMs,
    };
  }

  getSession(token) {
    if (!token || typeof token !== "string") return null;
    const id = sha256(token);
    const record = this.sessions.get(id);
    if (!record) return null;
    if (this.isExpired(record)) {
      this.sessions.delete(id);
      this.saveSessions();
      return null;
    }
    const user = this.findById(record.userId);
    if (!user) {
      this.sessions.delete(id);
      this.saveSessions();
      return null;
    }
    record.lastSeenAt = Date.now();
    if (record.lastSeenAt - this.lastSessionPersist > 60_000) this.saveSessions();
    return { record, user };
  }

  revokeSession(tokenOrId) {
    if (!tokenOrId) return false;
    const id = tokenOrId.length === 64 ? tokenOrId : sha256(tokenOrId);
    const existed = this.sessions.delete(id);
    if (existed) this.saveSessions();
    return existed;
  }

  revokeOtherSessions(userId, keepToken) {
    const keepId = keepToken ? sha256(keepToken) : null;
    let removed = 0;
    for (const [id, record] of this.sessions) {
      if (record.userId === userId && id !== keepId) {
        this.sessions.delete(id);
        removed += 1;
      }
    }
    if (removed) this.saveSessions();
    return removed;
  }

  revokeAllSessionsFor(userId) {
    let removed = 0;
    for (const [id, record] of this.sessions) {
      if (record.userId === userId) {
        this.sessions.delete(id);
        removed += 1;
      }
    }
    if (removed) this.saveSessions();
    return removed;
  }

  // ---------- Límite de intentos ----------

  rateKey(ip, email) {
    return `${cleanIp(ip)}|${normalizeEmail(email)}`;
  }

  checkRate(ip, email) {
    const now = Date.now();
    const key = this.rateKey(ip, email);
    const ipKey = `${cleanIp(ip)}|*`;
    for (const [k, entry] of this.failures) {
      if (now - entry.first > RATE_WINDOW_MS) this.failures.delete(k);
    }
    const account = this.failures.get(key);
    if (account && now < account.blockedUntil) {
      return { allowed: false, retryAfter: Math.ceil((account.blockedUntil - now) / 1000) };
    }
    const byIp = this.failures.get(ipKey);
    if (byIp && now < byIp.blockedUntil) {
      return { allowed: false, retryAfter: Math.ceil((byIp.blockedUntil - now) / 1000) };
    }
    return { allowed: true, retryAfter: 0 };
  }

  recordFailure(ip, email) {
    const now = Date.now();
    const bump = (key, max) => {
      const entry = this.failures.get(key) || { count: 0, first: now, blockedUntil: 0 };
      if (now - entry.first > RATE_WINDOW_MS) {
        entry.count = 0;
        entry.first = now;
        entry.blockedUntil = 0;
      }
      entry.count += 1;
      if (entry.count >= max) entry.blockedUntil = now + RATE_WINDOW_MS;
      this.failures.set(key, entry);
    };
    bump(this.rateKey(ip, email), RATE_MAX_PER_ACCOUNT);
    bump(`${cleanIp(ip)}|*`, RATE_MAX_PER_IP);
  }

  clearFailures(ip, email) {
    this.failures.delete(this.rateKey(ip, email));
  }

  // ---------- Auditoría y respaldos ----------

  audit(event, fields = {}) {
    const entry = {
      ts: new Date().toISOString(),
      event,
      ...safeAuditFields(fields),
    };
    try {
      ensureDir(this.dataDir);
      fs.appendFileSync(this.auditFile, `${JSON.stringify(entry)}\n`, { mode: 0o600 });
      const stat = fs.statSync(this.auditFile);
      if (stat.size > 5 * 1024 * 1024) {
        const rotated = `${this.auditFile}.${new Date().toISOString().slice(0, 10)}`;
        fs.renameSync(this.auditFile, rotated);
        fs.chmodSync(rotated, 0o600);
      }
    } catch (error) {
      console.error("[auth] no se pudo escribir el registro de auditoría:", error.message);
    }
  }

  backupContent(key, raw) {
    try {
      ensureDir(this.backupDir);
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const file = path.join(this.backupDir, `${stamp}-${key}.json`);
      fs.writeFileSync(file, raw, { mode: 0o600 });
      fs.chmodSync(file, 0o600);
      const files = fs
        .readdirSync(this.backupDir)
        .filter((name) => name.endsWith(".json"))
        .sort();
      while (files.length > 100) {
        const oldest = files.shift();
        try {
          fs.unlinkSync(path.join(this.backupDir, oldest));
        } catch {
          // El archivo ya no existe.
        }
      }
    } catch (error) {
      console.error("[auth] no se pudo respaldar el contenido:", error.message);
    }
  }
}

function createAuthStore(options = {}) {
  return new AuthStore(options).init();
}

module.exports = {
  createAuthStore,
  hashPassword,
  verifyPassword,
  passwordProblem,
  emailValid,
  normalizeEmail,
  ARGON,
};
