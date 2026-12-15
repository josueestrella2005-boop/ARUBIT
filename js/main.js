/*
 * Arubit · Página pública
 * Carga content/empresa.json y content/software.json (los edita el panel
 * administrativo) y arma el catálogo. Todo el texto se inserta con
 * textContent: nada del JSON se interpreta como HTML.
 */
(function () {
  "use strict";

  var ESTADOS = {
    disponible: "Disponible",
    prototipo: "Prototipo",
    desarrollo: "En desarrollo",
  };

  var empresa = {
    whatsapp: "593997732858",
    mensaje_whatsapp: "Hola Arubit, quisiera más información sobre sus sistemas.",
  };
  var items = [];
  var filtro = "todos";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  // Solo rutas locales de la web o enlaces http(s).
  function safeSrc(value) {
    return typeof value === "string" && /^\/assets\/[\w./-]+$/.test(value) && value.indexOf("..") < 0 ? value : "";
  }
  function safeHref(value) {
    return typeof value === "string" && /^https?:\/\//i.test(value) ? value : "";
  }

  function waLink(text) {
    var num = String(empresa.whatsapp || "").replace(/\D/g, "");
    return "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
  }

  function getJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }

  // ---------- Empresa ----------
  function aplicarEmpresa(data) {
    if (!data || typeof data !== "object") return;
    Object.keys(data).forEach(function (k) { if (data[k]) empresa[k] = data[k]; });
    $$("[data-empresa]").forEach(function (node) {
      var v = empresa[node.getAttribute("data-empresa")];
      if (typeof v === "string" && v.trim()) node.textContent = v;
    });
    var extra = $("#contact-extra");
    var partes = [];
    if (empresa.correo) partes.push(empresa.correo);
    if (empresa.ciudad) partes.push(empresa.ciudad);
    extra.textContent = partes.join(" · ");
  }

  // ---------- Catálogo ----------
  function badge(estado) {
    return el("span", "badge " + estado, ESTADOS[estado] || estado);
  }

  function tarjeta(item) {
    var card = el("button", "card reveal" + (item.destacado ? " feat" : ""));
    card.type = "button";
    card.setAttribute("aria-label", "Ver detalles de " + item.nombre);
    var thumb = el("div", "thumb");
    var src = safeSrc(item.imagen);
    if (src) {
      var img = el("img");
      img.src = src;
      img.alt = "";
      img.loading = "lazy";
      thumb.appendChild(img);
    } else {
      thumb.appendChild(el("span", "ph", "[ ]"));
    }
    card.appendChild(thumb);

    var body = el("div", "body");
    var badges = el("div", "badges");
    badges.appendChild(badge(item.estado));
    body.appendChild(badges);
    if (item.categoria) body.appendChild(el("span", "cat", item.categoria));
    body.appendChild(el("h3", null, item.nombre));
    body.appendChild(el("p", null, item.resumen));
    body.appendChild(el("span", "more", "ver detalles →"));
    card.appendChild(body);
    card.addEventListener("click", function () { abrir(item); });
    return card;
  }

  function pintarCatalogo() {
    var cont = $("#catalog");
    cont.textContent = "";
    var lista = items.filter(function (i) { return filtro === "todos" || i.estado === filtro; });
    if (!lista.length) {
      cont.appendChild(el("p", "empty", items.length ? "No hay software en esta categoría por ahora." : "Pronto publicaremos nuestro software aquí."));
      return;
    }
    lista.forEach(function (item) { cont.appendChild(tarjeta(item)); });
    observar();
  }

  function contar() {
    var n = { todos: items.length, disponible: 0, prototipo: 0, desarrollo: 0 };
    items.forEach(function (i) { if (n[i.estado] != null) n[i.estado]++; });
    $$("[data-count]").forEach(function (s) { s.textContent = n[s.getAttribute("data-count")]; });

    // Terminal del inicio
    var out = $("#term-out");
    if (!items.length) { out.textContent = "0 programas publicados"; return; }
    out.textContent = items.slice(0, 4).map(function (i) {
      return "› " + i.nombre + "  [" + (ESTADOS[i.estado] || i.estado).toLowerCase() + "]";
    }).join("\n") + (items.length > 4 ? "\n… y " + (items.length - 4) + " más" : "");

    // Opciones del formulario
    var sel = $("#interes");
    sel.textContent = "";
    items.forEach(function (i) { sel.appendChild(el("option", null, i.nombre)); });
    sel.appendChild(el("option", null, "Un software a la medida"));
    sel.appendChild(el("option", null, "Otro"));
  }

  $$(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      filtro = chip.getAttribute("data-filter");
      $$(".chip").forEach(function (c) {
        var on = c === chip;
        c.classList.toggle("on", on);
        c.setAttribute("aria-pressed", on);
      });
      pintarCatalogo();
    });
  });

  // ---------- Detalle ----------
  var dialog = $("#detail");

  function abrir(item) {
    $("#d-badge").className = "badge " + item.estado;
    $("#d-badge").textContent = ESTADOS[item.estado] || item.estado;
    $("#d-title").textContent = item.nombre;
    $("#d-cat").textContent = item.categoria || "";
    $("#d-desc").textContent = item.descripcion || item.resumen;
    $("#d-price").textContent = item.precio || "";

    var funcs = $("#d-funcs");
    funcs.textContent = "";
    (item.funciones || []).forEach(function (f) { funcs.appendChild(el("li", null, f)); });

    var fotos = [item.imagen].concat(item.galeria || []).map(safeSrc).filter(Boolean);
    var main = $("#d-img");
    var thumbs = $("#d-thumbs");
    thumbs.textContent = "";
    main.hidden = !fotos.length;
    if (fotos.length) {
      main.src = fotos[0];
      main.alt = "Captura de " + item.nombre;
    }
    if (fotos.length > 1) {
      fotos.forEach(function (src, idx) {
        var b = el("button", idx === 0 ? "on" : "");
        b.type = "button";
        b.setAttribute("aria-label", "Ver captura " + (idx + 1));
        var im = el("img");
        im.src = src;
        im.alt = "";
        b.appendChild(im);
        b.addEventListener("click", function () {
          main.src = src;
          $$("button", thumbs).forEach(function (x) { x.classList.toggle("on", x === b); });
        });
        thumbs.appendChild(b);
      });
    }

    var acts = $("#d-actions");
    acts.textContent = "";
    var demo = safeHref(item.demoUrl);
    if (demo) acts.appendChild(enlace("Probar demo →", demo, "btn"));
    var video = safeHref(item.videoUrl);
    if (video) acts.appendChild(enlace("Ver video", video, "btn ghost"));
    if (safeSrc(item.documento)) acts.appendChild(enlace("Descargar ficha (PDF)", item.documento, "btn ghost"));
    acts.appendChild(enlace(
      "Me interesa",
      waLink("Hola Arubit, me interesa " + item.nombre + ". ¿Me dan más información?"),
      demo ? "btn ghost" : "btn"
    ));

    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
  }

  function enlace(texto, href, cls) {
    var a = el("a", cls, texto);
    a.href = href;
    if (/^https?:/i.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }

  dialog.addEventListener("click", function (e) {
    if (e.target === dialog || e.target.hasAttribute("data-close")) dialog.close();
  });

  // ---------- Formulario ----------
  $("#lead").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    var msg = "Hola Arubit, soy " + f.nombre.value.trim() + ". Me interesa: " + f.interes.value + ".";
    if (f.mensaje.value.trim()) msg += " " + f.mensaje.value.trim();
    window.open(waLink(msg), "_blank", "noopener");
  });

  // ---------- Menú móvil ----------
  var burger = $(".burger");
  burger.addEventListener("click", function () {
    var open = document.body.classList.toggle("menu-open");
    burger.setAttribute("aria-expanded", open);
  });
  $("#menu").addEventListener("click", function (e) {
    if (e.target.tagName === "A") {
      document.body.classList.remove("menu-open");
      burger.setAttribute("aria-expanded", "false");
    }
  });

  // ---------- Aparición ----------
  var io = !reduce && "IntersectionObserver" in window
    ? new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.1 })
    : null;
  function observar() {
    $$(".reveal:not(.in)").forEach(function (n) { if (io) io.observe(n); else n.classList.add("in"); });
  }

  $("#y").textContent = new Date().getFullYear();

  // ---------- Carga ----------
  getJson("content/empresa.json").then(aplicarEmpresa).catch(function () {});
  getJson("content/software.json")
    .then(function (data) {
      var lista = data && Array.isArray(data.items) ? data.items : [];
      items = lista.filter(function (i) { return i && i.publicado !== false && i.nombre; });
      items.sort(function (a, b) { return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0); });
    })
    .catch(function () { items = []; })
    .then(function () { contar(); pintarCatalogo(); });
})();
