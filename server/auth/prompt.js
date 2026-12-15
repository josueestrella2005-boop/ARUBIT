"use strict";

/*
 * Entrada interactiva por terminal para las herramientas de administración.
 * La contraseña nunca se muestra ni se registra; solo se lee del TTY.
 */

const readline = require("node:readline");

function requireTty() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Este comando necesita una terminal interactiva (TTY).");
  }
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(String(answer || "").trim());
    });
  });
}

function askHidden(question) {
  requireTty();
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    const stdout = process.stdout;
    let value = "";
    let settled = false;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
    };

    const onData = (chunk) => {
      const text = String(chunk);
      for (const char of text) {
        if (char === "\u0003" || char === "\u0004") {
          // Ctrl+C / Ctrl+D: cancelar sin mostrar nada.
          cleanup();
          stdout.write("\n");
          reject(new Error("Cancelado."));
          return;
        }
        if (char === "\r" || char === "\n") {
          cleanup();
          stdout.write("\n");
          resolve(value);
          return;
        }
        if (char === "\u007f" || char === "\b") {
          value = value.slice(0, -1);
          continue;
        }
        if (char >= " ") value += char;
      }
    };

    stdout.write(question);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on("data", onData);
  });
}

function fail(message) {
  process.stderr.write(`\n✖ ${message}\n\n`);
  process.exitCode = 1;
}

module.exports = { ask, askHidden, requireTty, fail };
