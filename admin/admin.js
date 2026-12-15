"use strict";

/*
 * ARUBIT ADMIN · Panel de software
 * Edita content/software.json y content/empresa.json a través de la API
 * local (server/admin-server.js). Toda escritura lleva el token CSRF de la
 * sesión y la versión del archivo para no pisar cambios de otra pestaña.
 */
(() => {
  const ESTADOS = { disponible: "Disponible", prototipo: "Prototipo", desarrollo: "En desarrollo" };
  const state = { csrf: "", data: { software: { items: [] }, empresa: {} }, versions: {}, editIndex: -1, draft: null };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function img(src) {
    const i = el("img");
    i.src = src;
    i.alt = "";
    return i;
  }

  let toastTimer;
  function toast(message, error = false) {
    const t = $("#toast");
    t.textContent = message;
    t.classList.toggle("err", error);
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), error ? 6000 : 3000);
  }

  // ---------- API ----------
  async function api(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.method && options.method !== "GET") headers["X-CSRF-Token"] = state.csrf;
    if (options.json !== undefined) {
      headers["Content-Type"] = "application/json";
      options.body = JSON.stringify(options.json);
    }
    const response = await fetch(path, {
      method: options.method || "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers,
      body: options.body,
    });
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (response.status === 401) {
      location.replace("/admin/");
      throw new Error("Sesión vencida.");
    }
    if (!response.ok || !payload || payload.ok === false) {
      const err = new Error(payload?.error?.message || "No se pudo completar la operación.");
      err.fields = payload?.error?.fields || null;
      err.status = response.status;
      throw err;
    }
    return payload;
  }

  async function upload(file, kind) {
    const result = await api("/api/admin/upload", {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "X-Upload-Type": kind,
        "X-Filename": encodeURIComponent(file.name),
      },
      body: file,
    });
    return result.path;
  }

  async function save(key, data) {
    const result = await api(`/api/admin/content/${key}`, {
      method: "PUT",
      json: { data, expectedVersion: state.versions[key] },
    });
    state.data[key] = result.data;
    state.versions[key] = result.version;
    return result;
  }

  // ---------- Lista ----------
  function renderList() {
    const list = $("#list");
    list.textContent = "";
    const items = state.data.software.items;
    if (!items.length) {
      list.appendChild(el("p", "empty", "Aún no hay software. Pulsa «+ Nuevo software» para agregar el primero."));
      return;
    }
    items.forEach((item, index) => {
      const row = el("article", `row${item.publicado === false ? " off" : ""}`);
      const th = el("div", "th");
      if (item.imagen) th.appendChild(img(item.imagen));
      else th.textContent = "[ ]";
      row.appendChild(th);

      const info = el("div");
      info.appendChild(el("h3", null, item.nombre));
      const meta = el("div", "meta");
      meta.appendChild(el("span", `badge ${item.estado}`, ESTADOS[item.estado] || item.estado));
      if (item.publicado === false) meta.appendChild(el("span", "badge oculto", "Oculto"));
      if (item.destacado) meta.appendChild(el("span", "badge star", "Destacado"));
      if (item.categoria) meta.appendChild(el("span", null, item.categoria));
      const fotos = (item.imagen ? 1 : 0) + (item.galeria || []).length;
      meta.appendChild(el("span", null, `· ${fotos} ${fotos === 1 ? "imagen" : "imágenes"}`));
      info.appendChild(meta);
      row.appendChild(info);

      const acts = el("div", "acts");
      const up = el("button", "btn ghost sm", "↑");
      up.type = "button";
      up.disabled = index === 0;
      up.setAttribute("aria-label", `Subir ${item.nombre}`);
      up.addEventListener("click", () => move(index, -1));
      const down = el("button", "btn ghost sm", "↓");
      down.type = "button";
      down.disabled = index === items.length - 1;
      down.setAttribute("aria-label", `Bajar ${item.nombre}`);
      down.addEventListener("click", () => move(index, 1));
      const edit = el("button", "btn ghost sm", "Editar");
      edit.type = "button";
      edit.addEventListener("click", () => openEditor(index));
      const del = el("button", "btn danger sm", "Eliminar");
      del.type = "button";
      del.addEventListener("click", () => remove(index));
      acts.append(up, down, edit, del);
      row.appendChild(acts);
      list.appendChild(row);
    });
  }

  async function commitSoftware(items, okMessage) {
    const previous = state.data.software;
    try {
      await save("software", { items });
      renderList();
      toast(okMessage);
      return true;
    } catch (error) {
      state.data.software = previous;
      renderList();
      toast(error.status === 409 ? "Otra persona guardó cambios. Recarga la página." : error.message, true);
      throw error;
    }
  }

  async function move(index, delta) {
    const items = [...state.data.software.items];
    const [item] = items.splice(index, 1);
    items.splice(index + delta, 0, item);
    await commitSoftware(items, "Orden actualizado.").catch(() => {});
  }

  async function remove(index) {
    const item = state.data.software.items[index];
    if (!window.confirm(`¿Eliminar «${item.nombre}» de la web? Esta acción no se puede deshacer desde el panel.`)) return;
    const items = state.data.software.items.filter((_, i) => i !== index);
    await commitSoftware(items, `«${item.nombre}» eliminado.`).catch(() => {});
  }

  // ---------- Editor ----------
  const dlgEdit = $("#dlg-edit");
  const formEdit = $("#form-edit");

  function blank() {
    return {
      nombre: "", categoria: "", estado: "prototipo", resumen: "", descripcion: "", funciones: [],
      imagen: "", galeria: [], demoUrl: "", videoUrl: "", documento: "", precio: "",
      publico: "", plataformas: [], tecnologias: [], lanzamiento: "", beneficios: [], faq: [],
      destacado: false, publicado: true,
    };
  }

  function openEditor(index) {
    state.editIndex = index;
    const source = index >= 0 ? state.data.software.items[index] : blank();
    state.draft = JSON.parse(JSON.stringify(source));
    const d = state.draft;
    $("#edit-title").textContent = index >= 0 ? `Editar «${d.nombre}»` : "Nuevo software";
    for (const name of ["nombre", "categoria", "resumen", "descripcion", "demoUrl", "videoUrl", "precio", "publico", "lanzamiento"]) {
      formEdit.elements[name].value = d[name] || "";
    }
    formEdit.elements.funciones.value = (d.funciones || []).join("\n");
    formEdit.elements.plataformas.value = (d.plataformas || []).join(", ");
    formEdit.elements.tecnologias.value = (d.tecnologias || []).join(", ");
    d.beneficios = Array.isArray(d.beneficios) ? d.beneficios : [];
    d.faq = Array.isArray(d.faq) ? d.faq : [];
    renderPairs();
    $$('input[name="estado"]', formEdit).forEach((r) => (r.checked = r.value === d.estado));
    formEdit.elements.publicado.checked = d.publicado !== false;
    formEdit.elements.destacado.checked = !!d.destacado;
    clearErrors();
    renderMedia();
    dlgEdit.showModal();
    formEdit.elements.nombre.focus();
  }

  function commaList(value) {
    return value.split(",").map((s) => s.trim()).filter(Boolean);
  }

  // Listas de pares (beneficios y preguntas): cada fila escribe directo en el borrador.
  const PAIRS = {
    beneficios: { a: "titulo", b: "texto", la: "Título", lb: "Explicación", ma: 60, mb: 240, max: 8, item: "beneficio" },
    faq: { a: "pregunta", b: "respuesta", la: "Pregunta", lb: "Respuesta", ma: 160, mb: 600, max: 12, item: "pregunta" },
  };

  function renderPairs() {
    for (const [key, cfg] of Object.entries(PAIRS)) {
      const list = state.draft[key];
      const box = $("#" + key);
      box.textContent = "";
      list.forEach((pair, i) => {
        const row = el("div", "pair");
        const la = el("label", null, `${cfg.la} ${i + 1}`);
        const ia = document.createElement("input");
        ia.maxLength = cfg.ma;
        ia.value = pair[cfg.a] || "";
        ia.addEventListener("input", () => (pair[cfg.a] = ia.value));
        la.appendChild(ia);
        const lb = el("label", null, cfg.lb);
        const ib = document.createElement("textarea");
        ib.rows = 2;
        ib.maxLength = cfg.mb;
        ib.value = pair[cfg.b] || "";
        ib.addEventListener("input", () => (pair[cfg.b] = ib.value));
        lb.appendChild(ib);
        const x = el("button", "btn ghost sm", "Quitar");
        x.type = "button";
        x.setAttribute("aria-label", `Quitar ${cfg.item} ${i + 1}`);
        x.addEventListener("click", () => {
          list.splice(i, 1);
          renderPairs();
        });
        row.append(la, lb, x);
        box.appendChild(row);
      });
      $("#add-" + key).disabled = list.length >= cfg.max;
    }
  }

  for (const [key, cfg] of Object.entries(PAIRS)) {
    $("#add-" + key).addEventListener("click", () => {
      const list = state.draft[key];
      if (list.length >= cfg.max) return;
      list.push({ [cfg.a]: "", [cfg.b]: "" });
      renderPairs();
      const inputs = $$(".pair input", $("#" + key));
      inputs[inputs.length - 1].focus();
    });
  }

  function renderMedia() {
    const d = state.draft;
    const cover = $("#cover");
    cover.textContent = "";
    if (d.imagen) cover.appendChild(img(d.imagen));
    else cover.textContent = "Sin imagen";
    $("#rm-cover").hidden = !d.imagen;

    const gal = $("#gallery");
    gal.textContent = "";
    (d.galeria || []).forEach((src, i) => {
      const box = el("div", "g");
      box.appendChild(img(src));
      const x = el("button", null, "×");
      x.type = "button";
      x.setAttribute("aria-label", `Quitar captura ${i + 1}`);
      x.addEventListener("click", () => {
        d.galeria.splice(i, 1);
        renderMedia();
      });
      box.appendChild(x);
      gal.appendChild(box);
    });

    $("#doc").textContent = d.documento ? d.documento.split("/").pop() : "Sin archivo";
    $("#rm-doc").hidden = !d.documento;
  }

  async function withUpload(input, kind, fn) {
    const files = [...input.files];
    input.value = "";
    if (!files.length) return;
    const label = input.closest("label");
    label.classList.add("busy");
    try {
      for (const file of files) {
        toast(`Subiendo ${file.name}…`);
        fn(await upload(file, kind));
        renderMedia();
      }
      toast("Archivo subido. Recuerda guardar.");
    } catch (error) {
      toast(error.message, true);
    } finally {
      label.classList.remove("busy");
    }
  }

  $("#up-cover").addEventListener("change", (e) => withUpload(e.target, "image", (p) => (state.draft.imagen = p)));
  $("#up-gallery").addEventListener("change", (e) =>
    withUpload(e.target, "image", (p) => {
      if (state.draft.galeria.length >= 12) throw new Error("Máximo 12 capturas.");
      state.draft.galeria.push(p);
    }),
  );
  $("#up-doc").addEventListener("change", (e) => withUpload(e.target, "document", (p) => (state.draft.documento = p)));
  $("#rm-cover").addEventListener("click", () => { state.draft.imagen = ""; renderMedia(); });
  $("#rm-doc").addEventListener("click", () => { state.draft.documento = ""; renderMedia(); });

  function clearErrors() {
    $$("[aria-invalid]", formEdit).forEach((n) => n.removeAttribute("aria-invalid"));
    $("#edit-error").hidden = true;
  }

  function showErrors(error) {
    const box = $("#edit-error");
    const messages = [];
    for (const f of error.fields || []) {
      const name = String(f.field).split(".").pop();
      const input = formEdit.elements[name];
      if (input && input.setAttribute) input.setAttribute("aria-invalid", "true");
      messages.push(f.message);
    }
    box.textContent = messages.length ? messages.join(" ") : error.message;
    box.hidden = false;
  }

  formEdit.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearErrors();
    const f = formEdit.elements;
    const d = state.draft;
    for (const name of ["nombre", "categoria", "resumen", "descripcion", "demoUrl", "videoUrl", "precio", "publico", "lanzamiento"]) {
      d[name] = f[name].value.trim();
    }
    d.funciones = f.funciones.value.split("\n").map((s) => s.trim()).filter(Boolean);
    d.plataformas = commaList(f.plataformas.value);
    d.tecnologias = commaList(f.tecnologias.value);
    d.beneficios = d.beneficios
      .map((p) => ({ titulo: (p.titulo || "").trim(), texto: (p.texto || "").trim() }))
      .filter((p) => p.titulo || p.texto);
    d.faq = d.faq
      .map((p) => ({ pregunta: (p.pregunta || "").trim(), respuesta: (p.respuesta || "").trim() }))
      .filter((p) => p.pregunta || p.respuesta);
    d.estado = (formEdit.querySelector('input[name="estado"]:checked') || {}).value || "prototipo";
    d.publicado = f.publicado.checked;
    d.destacado = f.destacado.checked;
    d.actualizado = new Date().toISOString().slice(0, 10);

    if (!d.nombre || !d.resumen) {
      showErrors({
        fields: [
          !d.nombre && { field: "nombre", message: "Escribe el nombre." },
          !d.resumen && { field: "resumen", message: "Escribe un resumen corto." },
        ].filter(Boolean),
      });
      return;
    }

    const items = [...state.data.software.items];
    if (state.editIndex >= 0) items[state.editIndex] = d;
    else items.push(d);

    const btn = $("#btn-save");
    btn.disabled = true;
    try {
      await save("software", { items });
      dlgEdit.close();
      renderList();
      toast(d.publicado ? `«${d.nombre}» guardado y publicado.` : `«${d.nombre}» guardado (oculto).`);
    } catch (error) {
      if (error.fields) {
        error.fields = error.fields.filter((x) => {
          const m = String(x.field).match(/^items\.(\d+)\./);
          return !m || Number(m[1]) === (state.editIndex >= 0 ? state.editIndex : items.length - 1);
        });
      }
      showErrors(error.status === 409 ? { message: "Otra persona guardó cambios. Recarga la página." } : error);
    } finally {
      btn.disabled = false;
    }
  });

  // ---------- Empresa ----------
  const formEmp = $("#form-empresa");
  function fillEmpresa() {
    const e = state.data.empresa || {};
    for (const input of formEmp.elements) {
      if (input.name) input.value = e[input.name] || "";
    }
  }
  formEmp.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = { ...state.data.empresa };
    for (const input of formEmp.elements) if (input.name) data[input.name] = input.value.trim();
    try {
      await save("empresa", data);
      fillEmpresa();
      toast("Datos de la web guardados.");
    } catch (error) {
      toast((error.fields && error.fields[0]?.message) || error.message, true);
    }
  });

  // ---------- Pestañas, diálogos, sesión ----------
  $$(".tab").forEach((tab) =>
    tab.addEventListener("click", () => {
      $$(".tab").forEach((t) => {
        t.classList.toggle("on", t === tab);
        t.setAttribute("aria-pressed", String(t === tab));
      });
      $("#tab-software").hidden = tab.dataset.tab !== "software";
      $("#tab-empresa").hidden = tab.dataset.tab !== "empresa";
    }),
  );

  $$("dialog").forEach((d) =>
    d.addEventListener("click", (e) => {
      if (e.target.closest("[data-close]")) d.close();
    }),
  );

  $("#btn-new").addEventListener("click", () => openEditor(-1));

  const dlgPass = $("#dlg-pass");
  const formPass = $("#form-pass");
  $("#btn-pass").addEventListener("click", () => {
    formPass.reset();
    $("#pass-error").hidden = true;
    dlgPass.showModal();
  });
  formPass.addEventListener("submit", async (event) => {
    event.preventDefault();
    const f = formPass.elements;
    try {
      const result = await api("/api/admin/password", {
        method: "POST",
        json: {
          currentPassword: f.currentPassword.value,
          newPassword: f.newPassword.value,
          confirmPassword: f.confirmPassword.value,
        },
      });
      state.csrf = result.csrfToken || state.csrf;
      dlgPass.close();
      toast(result.message || "Contraseña actualizada.");
    } catch (error) {
      const box = $("#pass-error");
      box.textContent = (error.fields && error.fields[0]?.message) || error.message;
      box.hidden = false;
    }
  });

  $("#btn-logout").addEventListener("click", async () => {
    try {
      await api("/api/admin/logout", { method: "POST" });
    } finally {
      location.replace("/admin/");
    }
  });

  async function init() {
    try {
      const session = await api("/api/admin/session");
      state.csrf = session.csrfToken;
      const content = await api("/api/admin/content");
      state.data = content.data;
      if (!state.data.software || !Array.isArray(state.data.software.items)) state.data.software = { items: [] };
      state.versions = content.versions;
      renderList();
      fillEmpresa();
    } catch (error) {
      $("#list").textContent = "";
      $("#list").appendChild(el("p", "empty", error.message));
    }
  }
  init();
})();
