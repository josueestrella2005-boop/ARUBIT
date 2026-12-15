/*
 * Arubit · Datos y utilidades compartidas de la página pública.
 * Lee los archivos de content/ que escribe el panel: software, contacto,
 * textos, imágenes, promociones, servicios y documentos.
 * Todo texto del JSON se inserta con textContent, nunca como HTML.
 */
(function () {
  "use strict";

  var ESTADOS = { disponible: "Disponible", prototipo: "Prototipo", desarrollo: "En desarrollo" };

  var empresa = {
    whatsapp: "593997732858",
    mensaje_whatsapp: "Hola Arubit, quisiera más información sobre sus sistemas.",
  };
  // Todo lo que llega de content/ queda aquí para las páginas.
  var datos = { textos: {}, imagenes: {}, promociones: [], servicios: [], documentos: [] };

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
    $$("[data-c]").forEach(function (node) {
      var v = empresa[node.getAttribute("data-c")];
      var hasValue = typeof v === "string" && v.trim();
      if (hasValue) node.textContent = v;
      var wrap = node.closest("[data-c-wrap]");
      if (wrap) wrap.hidden = !hasValue;
    });
    $$("[data-wa]").forEach(function (a) {
      a.href = waLink(a.getAttribute("data-wa") || "");
      a.target = "_blank";
      a.rel = "noopener";
    });
    var mail = $("#c-mail");
    if (mail && empresa.correo) mail.href = "mailto:" + empresa.correo;
    var social = $("#social");
    if (social) {
      social.textContent = "";
      [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["linkedin", "LinkedIn"], ["youtube", "YouTube"]].forEach(function (r) {
        var href = safeHref(empresa[r[0]]);
        if (href) social.appendChild(link(r[1], href));
      });
      social.hidden = !social.children.length;
    }
    var app = safeHref(empresa.appUrl);
    $$("[data-app]").forEach(function (a) {
      a.hidden = !app;
      if (app) { a.href = app; a.target = "_blank"; a.rel = "noopener"; }
    });
  }

  // Textos fijos: data-t pone el texto tal cual; data-k lo pone como [ etiqueta ].
  function aplicarTextos(t) {
    datos.textos = t && typeof t === "object" ? t : {};
    var val = function (k) { var v = datos.textos[k]; return typeof v === "string" && v.trim() ? v.trim() : ""; };
    $$("[data-t]").forEach(function (n) { var v = val(n.getAttribute("data-t")); if (v) n.textContent = v; });
    $$("[data-k]").forEach(function (n) { var v = val(n.getAttribute("data-k")); if (v) n.textContent = "[ " + v + " ]"; });
  }

  function aplicarImagenes(img) {
    datos.imagenes = img && typeof img === "object" ? img : {};
    var logo = safeSrc(datos.imagenes.logo);
    if (logo) {
      $$(".brand").forEach(function (b) {
        b.textContent = "";
        var i = el("img", "brand-img");
        i.src = logo;
        i.alt = "Arubit";
        b.appendChild(i);
      });
    }
    var fav = safeSrc(datos.imagenes.favicon);
    if (fav) {
      var ico = document.querySelector('link[rel="icon"]');
      if (ico) { ico.href = fav; ico.removeAttribute("type"); }
    }
  }

  function hoy() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  // Promociones activas y dentro de su vigencia, en orden.
  function promosVigentes(lista) {
    var h = hoy();
    return (Array.isArray(lista) ? lista : [])
      .filter(function (p) {
        return p && p.titulo && p.activa !== false && (!p.fecha_inicio || p.fecha_inicio <= h) && (!p.fecha_fin || p.fecha_fin >= h);
      })
      .sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
  }

  function promoHref(p) {
    return p.software ? "software.html?id=" + encodeURIComponent(p.software) : waLink("Hola Arubit, me interesa la promoción «" + p.titulo + "».");
  }

  function barraPromo() {
    var bar = $("#promo-bar");
    if (!bar) return;
    var p = datos.promociones.filter(function (x) { return x.mostrar_barra; })[0];
    if (!p) return;
    bar.textContent = "";
    var a = link("", promoHref(p));
    a.appendChild(el("b", null, p.titulo));
    if (p.descripcion) a.appendChild(el("span", null, " " + p.descripcion));
    a.appendChild(el("span", "go", " " + (p.boton_texto || "Ver más") + " →"));
    bar.appendChild(a);
    bar.hidden = false;
  }

  function items(data) {
    return data && Array.isArray(data.items) ? data.items : [];
  }

  function cargar() {
    var opt = function (url, fn) { return getJson(url).then(fn).catch(function () { fn(null); }); };
    var pasos = [
      opt("content/contacto.json", aplicarEmpresa),
      opt("content/textos.json", aplicarTextos),
      opt("content/imagenes.json", aplicarImagenes),
      opt("content/promociones.json", function (d) { datos.promociones = promosVigentes(items(d)); barraPromo(); }),
      opt("content/servicios.json", function (d) {
        datos.servicios = items(d).filter(function (s) { return s && s.titulo && s.activo !== false; })
          .sort(function (a, b) { return (a.orden || 0) - (b.orden || 0); });
      }),
      opt("content/documentos.json", function (d) {
        datos.documentos = items(d).filter(function (x) { return x && x.titulo && x.publico !== false && safeSrc(x.archivo); });
      }),
    ];
    var pSoftware = getJson("content/software.json")
      .then(function (data) {
        return items(data).filter(function (i) { return i && i.publicado !== false && i.nombre && i.id; });
      })
      .catch(function () { return []; });
    return Promise.all(pasos.concat([pSoftware])).then(function (r) { return r[r.length - 1]; });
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
    ESTADOS: ESTADOS, empresa: empresa, datos: datos, promoHref: promoHref, $: $, $$: $$, el: el, safeSrc: safeSrc, safeHref: safeHref,
    waLink: waLink, link: link, badge: badge, productUrl: productUrl, embedUrl: embedUrl,
    cargar: cargar, observar: observar, lightbox: lightbox, reduce: reduce,
  };

  menuMovil();
  anio();
})();
