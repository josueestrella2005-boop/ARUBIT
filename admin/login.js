"use strict";

/*
 * ARUBIT ADMIN · Inicio de sesión
 * La verificación real ocurre en el servidor; aquí solo se envía el formulario.
 */
// Nunca autenticar sobre HTTP: el panel y sus cookies exigen HTTPS.
if (
  location.protocol === "http:" &&
  location.hostname !== "127.0.0.1" &&
  location.hostname !== "localhost"
) {
  location.replace(`https://${location.hostname}${location.pathname}${location.search}`);
}

(() => {
  const form = document.getElementById("login-form");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const toggle = document.getElementById("toggle-password");
  const submit = document.getElementById("login-submit");
  const submitText = document.getElementById("login-submit-text");
  const spinner = document.getElementById("login-spinner");
  const alertBox = document.getElementById("login-alert");
  const emailError = document.getElementById("email-error");
  const passwordError = document.getElementById("password-error");

  if (!form || !emailInput || !passwordInput || !submit) return;

  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function showAlert(message, info = false) {
    alertBox.textContent = message;
    alertBox.hidden = false;
    alertBox.classList.toggle("is-info", info);
  }

  function clearAlert() {
    alertBox.hidden = true;
    alertBox.textContent = "";
    alertBox.classList.remove("is-info");
  }

  function fieldError(input, element, message) {
    input.classList.add("invalid");
    input.setAttribute("aria-invalid", "true");
    element.textContent = message;
    element.hidden = false;
  }

  function clearFieldError(input, element) {
    input.classList.remove("invalid");
    input.removeAttribute("aria-invalid");
    element.hidden = true;
    element.textContent = "";
  }

  function setLoading(loading) {
    submit.disabled = loading;
    submitText.textContent = loading ? "Verificando…" : "Iniciar sesión";
    spinner.hidden = !loading;
    form.setAttribute("aria-busy", String(loading));
  }

  toggle?.addEventListener("click", () => {
    const visible = passwordInput.type === "text";
    passwordInput.type = visible ? "password" : "text";
    toggle.setAttribute("aria-pressed", String(!visible));
    toggle.setAttribute("aria-label", visible ? "Mostrar contraseña" : "Ocultar contraseña");
    toggle.querySelector(".icon-eye").hidden = !visible;
    toggle.querySelector(".icon-eye-off").hidden = visible;
    passwordInput.focus({ preventScroll: true });
  });

  emailInput.addEventListener("input", () => clearFieldError(emailInput, emailError));
  passwordInput.addEventListener("input", () => clearFieldError(passwordInput, passwordError));

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearAlert();
    clearFieldError(emailInput, emailError);
    clearFieldError(passwordInput, passwordError);

    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;
    let valid = true;

    if (!EMAIL_RE.test(email)) {
      fieldError(emailInput, emailError, "Escribe un correo electrónico válido.");
      valid = false;
    }
    if (!password) {
      fieldError(passwordInput, passwordError, "Escribe tu contraseña.");
      valid = false;
    }
    if (!valid) {
      form.querySelector(".invalid")?.focus();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        cache: "no-store",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (response.ok && payload?.ok) {
        submitText.textContent = "Acceso concedido";
        window.location.replace("/admin/");
        return;
      }

      if (response.status === 429) {
        const retry = Number(response.headers.get("retry-after") || 0);
        const minutes = retry > 0 ? Math.max(1, Math.ceil(retry / 60)) : 15;
        showAlert(`Demasiados intentos fallidos. Espera ${minutes} minuto${minutes === 1 ? "" : "s"} antes de reintentar.`);
      } else if (response.status === 401) {
        showAlert("Correo o contraseña incorrectos.");
      } else if (response.status === 403) {
        showAlert("La solicitud no se pudo verificar. Recarga la página e inténtalo de nuevo.");
      } else {
        showAlert(payload?.error?.message || "No se pudo iniciar sesión. Inténtalo de nuevo.");
      }
      passwordInput.value = "";
      passwordInput.focus();
    } catch {
      showAlert("No se pudo conectar con el servidor. Verifica que el panel esté en ejecución.");
    } finally {
      setLoading(false);
    }
  });

  emailInput.focus();
})();
