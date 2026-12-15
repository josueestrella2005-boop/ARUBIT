#!/usr/bin/env node
"use strict";

/*
 * Recuperación local de contraseña para un administrador autorizado.
 *
 *   node server/reset-password.js
 *
 * Se ejecuta en la terminal de la VM (acceso local al servidor). Invalida
 * todas las sesiones abiertas del administrador. No envía correos.
 */

const { createAuthStore, emailValid, normalizeEmail } = require("./auth/store");
const { ask, askHidden, requireTty, fail } = require("./auth/prompt");

async function main() {
  requireTty();
  process.stdout.write("\nARUBIT · Restablecer contraseña (recuperación local)\n\n");

  const store = createAuthStore();
  const email = normalizeEmail(await ask("Correo del administrador: "));
  if (!emailValid(email)) {
    fail("El correo electrónico no es válido.");
    return;
  }
  const user = store.findByEmail(email);
  if (!user) {
    fail("No existe un administrador con ese correo.");
    return;
  }

  const password = await askHidden("Contraseña nueva (no se mostrará): ");
  const confirmation = await askHidden("Confirmar contraseña nueva: ");
  if (password !== confirmation) {
    fail("Las contraseñas no coinciden.");
    return;
  }

  store.setPassword(user.id, password, { event: "password_reset_cli" });
  const revoked = store.revokeAllSessionsFor(user.id);
  store.audit("sessions_revoked_cli", { email: user.email, userId: user.id, count: revoked });

  process.stdout.write(`\n✔ Contraseña actualizada para ${user.email}\n`);
  process.stdout.write(`  Sesiones abiertas cerradas: ${revoked}\n`);
  process.stdout.write("  Ya puedes iniciar sesión con la contraseña nueva.\n\n");
}

main().catch((error) => {
  fail(error.message || "No se pudo restablecer la contraseña.");
});
