#!/usr/bin/env node
"use strict";

/*
 * Crea un administrador de ARUBIT de forma interactiva.
 *
 *   node server/create-admin.js
 *
 * La contraseña se escribe sin eco. No se guardan credenciales en el código
 * ni se imprimen contraseñas o hashes.
 */

const {
  createAuthStore,
  emailValid,
  normalizeEmail,
  passwordProblem,
} = require("./auth/store");
const { ask, askHidden, requireTty, fail } = require("./auth/prompt");

async function main() {
  requireTty();
  process.stdout.write("\nARUBIT · Crear administrador\n");
  process.stdout.write("Los datos se guardan fuera de la carpeta pública.\n\n");

  const store = createAuthStore();

  if (store.count() > 0) {
    process.stdout.write(`Ya existen ${store.count()} administrador(es).\n`);
    const answer = await ask("¿Crear otro administrador? [s/N]: ");
    if (!/^s(í|i)?$/i.test(answer)) {
      process.stdout.write("Sin cambios.\n\n");
      return;
    }
    process.stdout.write("\n");
  }

  const email = normalizeEmail(await ask("Correo electrónico: "));
  if (!emailValid(email)) {
    fail("El correo electrónico no es válido.");
    return;
  }
  if (store.findByEmail(email)) {
    fail("Ya existe un administrador con ese correo.");
    return;
  }

  const password = await askHidden("Contraseña (no se mostrará): ");
  const confirmation = await askHidden("Confirmar contraseña: ");
  if (password !== confirmation) {
    fail("Las contraseñas no coinciden.");
    return;
  }
  const problem = passwordProblem(password, { email });
  if (problem) {
    fail(problem);
    return;
  }

  const user = store.createUser({ email, password });
  process.stdout.write(`\n✔ Administrador creado: ${user.email}\n`);
  process.stdout.write("  Inicia sesión en: http://127.0.0.1:8001/admin/\n");
  process.stdout.write(`  Datos privados: ${store.dataDir}\n\n`);
}

main().catch((error) => {
  fail(error.message || "No se pudo crear el administrador.");
});
