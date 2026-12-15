/*
 * Arubit · Datos y utilidades compartidas de la página pública.
 * Lee content/empresa.json y content/software.json (los escribe el panel).
 * Todo texto del JSON se inserta con textContent, nunca como HTML.
 */
(function () {
  "use strict";

  var ESTADOS = { disponible: "Disponible", prototipo: "Prototipo", desarrollo: "En desarrollo" };

  var empresa = {
    whatsapp: "593997732858",
    mensaje_whatsapp: "Hola Arubit, quisiera más información sobre sus sistemas.",
  };

  function $(sel, ctx) { return (ctx || document).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function safeSrc(v) {
    return typeof v === "string" && /^\/assets\/[\w./-]+$/.test(v) && v.indexOf("..") < 0 ? v : "";
  }
  function safeHref(v) {
    return typeof v === "string" && /^https?:\/\//i.test(v) ? v : "";
  }

  function waLink(text) {
    return "https://wa.me/" + String(empresa.whatsapp || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(text || empresa.mensaje_whatsapp);
  }

  function link(text, href, cls) {
    var a = el("a", cls, text);
    a.href = href;
    if (/^https?:/i.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
    return a;
  }

  function badge(estado) {
    return el("span", "badge " + estado, ESTADOS[estado] || estado);
  }

  function getJson(url) {
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(url);
      return r.json();
    });
  }

  function productUrl(item) {
    return "software.html?id=" + encodeURIComponent(item.id);
  }

  // Video de YouTube o Vimeo como reproductor embebido; null si no se reconoce.
  function embedUrl(url) {
    var u = safeHref(url);
    if (!u) return null;
    var m = u.match(/(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/shorts\/|youtube\.com\/embed\/)([\w-]{11})/i);
    if (m) return "https://www.youtube-nocookie.com/embed/" + m[1];
    m = u.match(/vimeo\.com\/(\d+)/i);
    if (m) return "https://player.vimeo.com/video/" + m[1];
    return null;
  }

  function aplicarEmpresa(data) {
    if (data && typeof data === "object") {
      Object.keys(data).forEach(function (k) { if (data[k]) empresa[k] = data[k]; });
    }
    $$("[data-empresa]").forEach(function (node) {
      var v = empresa[node.getAttribute("data-empresa")];
      if (typeof v === "string" && v.trim()) node.textContent = v;
    });
    $$("[data-wa]").forEach(function (a) {
      a.href = waLink(a.getAttribute("data-wa") || "");
      a.target = "_blank";
      a.rel = "noopener";
    });
  }

  function cargar() {
    var pEmpresa = getJson("content/empresa.json").then(aplicarEmpresa).catch(function () { aplicarEmpresa(null); });
    var pSoftware = getJson("content/software.json")
      .then(function (data) {
        var lista = data && Array.isArray(data.items) ? data.items : [];
        return lista.filter(function (i) { return i && i.publicado !== false && i.nombre && i.id; });
      })
      .catch(function () { return []; });
    return Promise.all([pEmpresa, pSoftware]).then(function (r) { return r[1]; });
  }

  // ---------- Comunes a todas las páginas ----------
  function menuMovil() {
    var burger = $(".burger");
    var menu = $("#menu");
    if (!burger || !menu) return;
    burger.addEventListener("click", function () {
      var open = document.body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", open);
    });
    menu.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        document.body.classList.remove("menu-open");
        burger.setAttribute("aria-expanded", "false");
      }
    });
  }

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = !reduce && "IntersectionObserver" in window
    ? new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
      }, { threshold: 0.08 })
    : null;
  function observar() {
    $$(".reveal:not(.in)").forEach(function (n) { if (io) io.observe(n); else n.classList.add("in"); });
  }

  function anio() {
    $$("[data-year]").forEach(function (n) { n.textContent = new Date().getFullYear(); });
  }

  // Visor de imágenes a pantalla completa
  function lightbox(fotos, start) {
    var dlg = $("#lightbox");
    if (!dlg || !fotos.length) return;
    var idx = start || 0;
    var img = $("img", dlg);
    var count = $(".lb-count", dlg);
    function show() {
      img.src = fotos[idx];
      count.textContent = (idx + 1) + " / " + fotos.length;
    }
    dlg.onclick = function (e) {
      var t = e.target.closest("[data-lb]");
      if (t) {
        var act = t.getAttribute("data-lb");
        if (act === "close") return dlg.close();
        idx = (idx + (act === "next" ? 1 : -1) + fotos.length) % fotos.length;
        show();
      } else if (e.target === dlg) dlg.close();
    };
    dlg.onkeydown = function (e) {
      if (e.key === "ArrowRight") { idx = (idx + 1) % fotos.length; show(); }
      if (e.key === "ArrowLeft") { idx = (idx - 1 + fotos.length) % fotos.length; show(); }
    };
    show();
    dlg.showModal();
  }

  window.Arubit = {
    ESTADOS: ESTADOS, empresa: empresa, $: $, $$: $$, el: el, safeSrc: safeSrc, safeHref: safeHref,
    waLink: waLink, link: link, badge: badge, productUrl: productUrl, embedUrl: embedUrl,
    cargar: cargar, observar: observar, lightbox: lightbox, reduce: reduce,
  };

  menuMovil();
  anio();
})();
