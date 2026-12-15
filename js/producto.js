/*
 * Arubit · Página de detalle de un software (software.html?id=...)
 * Cada sección se muestra solo si el software tiene datos para ella.
 */
(function () {
  "use strict";
  var A = window.Arubit;
  var $ = A.$, el = A.el;

  var id = new URLSearchParams(location.search).get("id") || "";

  function show(sel) { $(sel).hidden = false; }

  function noEncontrado() {
    $("#p-name").textContent = "No encontramos este software";
    $("#p-sum").textContent = "Puede que ya no esté publicado. Mira todo nuestro catálogo.";
    $("#p-ctas").appendChild(A.link("Ver todo el software", "index.html#software", "btn"));
    $(".p-gallery").hidden = true;
    document.title = "Software no encontrado · Arubit";
  }

  function pintar(item, todos) {
    document.title = item.nombre + " · Arubit";
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", item.resumen);

    var badges = $("#p-badges");
    badges.appendChild(A.badge(item.estado));
    if (item.destacado) badges.appendChild(el("span", "badge star", "Destacado"));
    if (item.lanzamiento && item.estado !== "disponible") badges.appendChild(el("span", "badge soon", item.lanzamiento));
    $("#p-cat").textContent = item.categoria || "";
    $("#p-name").textContent = item.nombre;
    $("#p-sum").textContent = item.resumen;

    var plats = $("#p-plats");
    (item.plataformas || []).forEach(function (p) { plats.appendChild(el("span", null, p)); });

    var interes = "Hola Arubit, me interesa " + item.nombre + ". ¿Me dan más información?";
    var demo = A.safeHref(item.demoUrl);
    var ctas = $("#p-ctas");
    if (demo) ctas.appendChild(A.link("Probar la demo →", demo, "btn lg"));
    ctas.appendChild(A.link(item.estado === "disponible" ? "Lo quiero" : "Quiero probarlo", A.waLink(interes), demo ? "btn ghost lg" : "btn lg"));
    if (A.safeSrc(item.documento)) ctas.appendChild(A.link("Ficha técnica (PDF)", item.documento, "btn ghost lg"));
    var navWa = $("#nav-wa");
    navWa.href = A.waLink(interes);
    navWa.target = "_blank";
    navWa.rel = "noopener";

    var promo = A.datos.promociones.filter(function (x) { return x.software === item.id; })[0];
    if (promo) {
      var pp = $("#p-promo");
      pp.href = A.waLink("Hola Arubit, me interesa la promoción «" + promo.titulo + "» de " + item.nombre + ".");
      pp.target = "_blank";
      pp.rel = "noopener";
      pp.appendChild(el("b", null, promo.titulo));
      if (promo.descripcion) pp.appendChild(el("span", null, promo.descripcion));
      pp.hidden = false;
    }

    if (item.precio) {
      $("#p-price").textContent = item.precio;
      show("#p-price");
    }

    // Galería
    var fotos = [item.imagen].concat(item.galeria || []).map(A.safeSrc).filter(Boolean);
    var main = $("#p-img");
    var actual = 0;
    if (!fotos.length) {
      $(".p-gallery").classList.add("empty-gal");
      $("#p-main").disabled = true;
      $("#p-main").appendChild(el("span", "ph", "[ ]"));
      main.hidden = true;
    } else {
      main.src = fotos[0];
      main.alt = "Captura de " + item.nombre;
      $("#p-main").addEventListener("click", function () { A.lightbox(fotos, actual); });
      var thumbs = $("#p-thumbs");
      if (fotos.length > 1) {
        fotos.forEach(function (src, i) {
          var b = el("button", i === 0 ? "on" : "");
          b.type = "button";
          b.setAttribute("aria-label", "Ver captura " + (i + 1));
          var im = el("img");
          im.src = src;
          im.alt = "";
          b.appendChild(im);
          b.addEventListener("click", function () {
            actual = i;
            main.src = src;
            Array.prototype.forEach.call(thumbs.children, function (x) { x.classList.toggle("on", x === b); });
          });
          thumbs.appendChild(b);
        });
      }
    }

    // Sobre / para quién
    if (item.descripcion || item.publico || (item.tecnologias || []).length) {
      show("#p-about-sec");
      $("#p-desc").textContent = item.descripcion || item.resumen;
      if (item.publico || (item.tecnologias || []).length) {
        show("#p-who-box");
        $("#p-who").textContent = item.publico || "";
        var tech = $("#p-tech");
        (item.tecnologias || []).forEach(function (t) { tech.appendChild(el("span", null, t)); });
      }
    }

    // Beneficios
    var bens = (item.beneficios || []).filter(function (b) { return b && b.titulo; });
    if (bens.length) {
      show("#p-ben-sec");
      var cont = $("#p-ben");
      bens.forEach(function (b, i) {
        var art = el("article", "reveal");
        art.appendChild(el("span", "num", ("0" + (i + 1)).slice(-2)));
        art.appendChild(el("h3", null, b.titulo));
        if (b.texto) art.appendChild(el("p", null, b.texto));
        cont.appendChild(art);
      });
    }

    // Funciones
    if ((item.funciones || []).length) {
      show("#p-func-sec");
      var ul = $("#p-funcs");
      item.funciones.forEach(function (f) { ul.appendChild(el("li", "reveal", f)); });
    }

    // Video
    var emb = A.embedUrl(item.videoUrl);
    if (emb) {
      show("#p-video-sec");
      var fr = document.createElement("iframe");
      fr.src = emb;
      fr.title = "Video de " + item.nombre;
      fr.loading = "lazy";
      fr.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen";
      fr.referrerPolicy = "strict-origin-when-cross-origin";
      $("#p-video").appendChild(fr);
    } else if (A.safeHref(item.videoUrl)) {
      ctas.appendChild(A.link("Ver video", item.videoUrl, "btn ghost lg"));
    }

    // Preguntas
    var faq = (item.faq || []).filter(function (q) { return q && q.pregunta; });
    if (faq.length) {
      show("#p-faq-sec");
      var box = $("#p-faq");
      faq.forEach(function (q) {
        var d = el("details");
        d.appendChild(el("summary", null, q.pregunta));
        if (q.respuesta) d.appendChild(el("p", null, q.respuesta));
        box.appendChild(d);
      });
    }

    // Llamado final
    $("#cta-title").textContent = item.estado === "disponible" ? "¿Listo para usar " + item.nombre + "?" : "¿Quieres probar " + item.nombre + " antes que nadie?";
    $("#cta-text").textContent = item.estado === "disponible"
      ? "Escríbenos y te mostramos cómo funciona con tu propio negocio."
      : "Estamos buscando negocios que lo prueben y nos den su opinión.";
    var ca = $("#cta-actions");
    ca.appendChild(A.link("Escribir por WhatsApp →", A.waLink(interes), "btn lg"));
    if (demo) ca.appendChild(A.link("Probar la demo", demo, "btn ghost lg"));

    // Relacionados
    var otros = todos.filter(function (o) { return o.id !== item.id; });
    otros.sort(function (a, b) { return (b.categoria === item.categoria ? 1 : 0) - (a.categoria === item.categoria ? 1 : 0); });
    if (otros.length) {
      show("#p-rel-sec");
      var rel = $("#p-rel");
      otros.slice(0, 3).forEach(function (o) {
        var a = el("a", "card reveal");
        a.href = A.productUrl(o);
        var th = el("div", "thumb");
        var s = A.safeSrc(o.imagen);
        if (s) { var im = el("img"); im.src = s; im.alt = ""; im.loading = "lazy"; th.appendChild(im); }
        else th.appendChild(el("span", "ph", "[ ]"));
        a.appendChild(th);
        var body = el("div", "body");
        var bd = el("div", "badges");
        bd.appendChild(A.badge(o.estado));
        body.appendChild(bd);
        body.appendChild(el("h3", null, o.nombre));
        body.appendChild(el("p", null, o.resumen));
        body.appendChild(el("span", "more", "ver detalles →"));
        a.appendChild(body);
        rel.appendChild(a);
      });
    }
    A.observar();
  }

  A.cargar().then(function (todos) {
    var item = todos.filter(function (i) { return i.id === id; })[0];
    if (!item) return noEncontrado();
    pintar(item, todos);
  });
})();
