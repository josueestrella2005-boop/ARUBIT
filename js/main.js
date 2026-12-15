/*
 * Arubit · Página de inicio
 * Portada animada, software destacado, catálogo con búsqueda y filtros,
 * línea de "lo que viene" y formulario a WhatsApp.
 */
(function () {
  "use strict";
  var A = window.Arubit;
  var $ = A.$, $$ = A.$$, el = A.el;

  var items = [];
  var filtro = "todos";
  var texto = "";

  // ---------- Palabra que rota en el titular ----------
  function rotar(palabras) {
    var nodo = $("#rot");
    if (!nodo || !palabras.length) return;
    nodo.textContent = palabras[0];
    if (A.reduce || palabras.length < 2) return;
    var i = 0;
    function escribir(palabra, n, borrar) {
      nodo.textContent = palabra.slice(0, n);
      if (!borrar && n < palabra.length) return setTimeout(function () { escribir(palabra, n + 1); }, 70);
      if (!borrar) return setTimeout(function () { escribir(palabra, n, true); }, 1800);
      if (n > 0) return setTimeout(function () { escribir(palabra, n - 1, true); }, 35);
      i = (i + 1) % palabras.length;
      setTimeout(function () { escribir(palabras[i], 1); }, 250);
    }
    setTimeout(function () { escribir(palabras[0], palabras[0].length, true); }, 2200);
  }

  var comas = function (v) { return String(v || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean); };
  var pares = function (v, a, b) {
    return (Array.isArray(v) ? v : []).filter(function (x) { return x && (x[a] || x[b]); });
  };

  // ---------- Secciones que se editan desde «Textos de la página» ----------
  function franja(t) {
    var palabras = comas(t.franja);
    if (!palabras.length) return;
    var box = $("#franja");
    box.textContent = "";
    palabras.concat(palabras).forEach(function (w) { box.appendChild(el("span", null, w)); });
  }

  function porque(t) {
    var lista = pares(t.porque, "titulo", "texto");
    if (!lista.length) return;
    var box = $("#why");
    var iconos = $$(".ic", box).map(function (n) { return n.cloneNode(true); });
    box.textContent = "";
    lista.forEach(function (r, i) {
      var art = el("article", "reveal");
      if (iconos.length) art.appendChild(iconos[i % iconos.length].cloneNode(true));
      art.appendChild(el("h3", null, r.titulo));
      art.appendChild(el("p", null, r.texto));
      box.appendChild(art);
    });
  }

  function sectores(t) {
    var lista = comas(t.sectores);
    if (!lista.length) return;
    var ul = $("#sectors");
    ul.textContent = "";
    lista.forEach(function (x) { ul.appendChild(el("li", null, x)); });
  }

  function pasos(t) {
    var lista = pares(t.pasos, "titulo", "texto");
    if (!lista.length) return;
    var ol = $("#steps");
    ol.textContent = "";
    lista.forEach(function (r, i) {
      var li = el("li", "reveal");
      li.appendChild(el("span", null, String(i + 1).padStart(2, "0")));
      li.appendChild(el("h3", null, r.titulo));
      li.appendChild(el("p", null, r.texto));
      ol.appendChild(li);
    });
  }

  function preguntas(t) {
    var lista = pares(t.preguntas, "pregunta", "respuesta");
    if (!lista.length) return;
    var box = $("#faq");
    box.textContent = "";
    lista.forEach(function (r) {
      var d = el("details");
      d.appendChild(el("summary", null, r.pregunta));
      d.appendChild(el("p", null, r.respuesta));
      box.appendChild(d);
    });
  }

  // ---------- Ofertas, servicios y descargas (módulos del panel) ----------
  var PROMO_ICONOS = { rayo: "⚡", regalo: "🎁", estrella: "★", escudo: "🛡" };

  function ofertas(promos, nombres) {
    var lista = promos.filter(function (p) { return p.mostrar_seccion !== false; });
    if (!lista.length) return;
    var box = $("#promos");
    box.textContent = "";
    lista.forEach(function (p) {
      var card = el("article", "promo reveal");
      card.appendChild(el("span", "promo-ic", PROMO_ICONOS[p.icono] || "⚡"));
      var body = el("div", "promo-body");
      if (p.software && nombres[p.software]) body.appendChild(el("span", "cat", nombres[p.software]));
      body.appendChild(el("h3", null, p.titulo));
      if (p.descripcion) body.appendChild(el("p", null, p.descripcion));
      if (p.fecha_fin) body.appendChild(el("small", "promo-until", "Válido hasta el " + fechaLarga(p.fecha_fin)));
      card.appendChild(body);
      card.appendChild(A.link(p.boton_texto || "La quiero →", A.promoHref(p), "btn sm"));
      box.appendChild(card);
    });
    $("#ofertas").hidden = false;
  }

  function fechaLarga(iso) {
    var d = String(iso).split("-").map(Number);
    return new Date(d[0], d[1] - 1, d[2]).toLocaleDateString("es-EC", { day: "numeric", month: "long" });
  }

  var SERV_ICONOS = { codigo: "</>", web: "◍", movil: "▯", ia: "✦", nube: "☁", soporte: "☏", datos: "▤", automatizacion: "⟳" };

  function servicios(lista) {
    if (!lista.length) return;
    var box = $("#services");
    box.textContent = "";
    lista.forEach(function (s) {
      var card = el("article", "service reveal");
      var src = A.safeSrc(s.imagen);
      if (src) {
        var img = el("img", "service-img");
        img.src = src;
        img.alt = "";
        img.loading = "lazy";
        card.appendChild(img);
      } else card.appendChild(el("span", "service-ic", SERV_ICONOS[s.icono] || "</>"));
      card.appendChild(el("h3", null, s.titulo));
      if (s.descripcion) card.appendChild(el("p", null, s.descripcion));
      if ((s.caracteristicas || []).length) {
        var ul = el("ul", "service-list");
        s.caracteristicas.forEach(function (c) { ul.appendChild(el("li", null, c)); });
        card.appendChild(ul);
      }
      var href = s.boton_url && (/^#[\w-]+$/.test(s.boton_url) || /^\/[\w./-]+$/.test(s.boton_url) || A.safeHref(s.boton_url) || /^(mailto|tel):/i.test(s.boton_url))
        ? s.boton_url
        : A.waLink("Hola Arubit, me interesa el servicio «" + s.titulo + "».");
      card.appendChild(A.link(s.boton_texto || "Me interesa →", href, "service-cta"));
      box.appendChild(card);
    });
    $("#servicios").hidden = false;
    var nav = $('[data-nav="servicios"]');
    if (nav) nav.hidden = false;
  }

  function descargas(docs) {
    if (!docs.length) return;
    var box = $("#docs");
    box.textContent = "";
    docs.forEach(function (d) {
      var a = A.link("", d.archivo, "doc reveal");
      a.target = "_blank";
      a.rel = "noopener";
      a.appendChild(el("span", "doc-ic", "PDF"));
      var body = el("span", "doc-body");
      body.appendChild(el("strong", null, d.titulo));
      if (d.descripcion) body.appendChild(el("small", null, d.descripcion));
      a.appendChild(body);
      a.appendChild(el("span", "doc-go", "Descargar ↓"));
      box.appendChild(a);
    });
    $("#descargas").hidden = false;
  }

  // ---------- Contadores ----------
  function contar(n) {
    $$("[data-n]").forEach(function (dd) {
      var fin = n[dd.getAttribute("data-n")] || 0;
      if (A.reduce || !fin) { dd.textContent = fin; return; }
      var t0 = null;
      requestAnimationFrame(function paso(t) {
        if (t0 === null) t0 = t;
        var p = Math.min((t - t0) / 1100, 1);
        dd.textContent = Math.round(fin * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(paso);
      });
    });
    $$("[data-count]").forEach(function (s) { s.textContent = n[s.getAttribute("data-count")] || 0; });
  }

  function fondo(nodo, src) {
    nodo.textContent = "";
    if (!src) return;
    var img = el("img");
    img.src = src;
    img.alt = "";
    nodo.appendChild(img);
  }

  // ---------- Portada: una ventana por software ----------
  function fotosDe(item) {
    return [item.imagen].concat(item.galeria || []).map(A.safeSrc).filter(Boolean);
  }

  function portada(lista) {
    var propia = A.safeSrc(A.datos.imagenes.portada);
    if (propia) {
      fondo($("#hv-1"), propia);
      $(".hero2-visual .win.back").hidden = true;
      $("#hv-name").textContent = "arubit";
      return;
    }
    if (!lista.length) return;
    var a = lista[0];
    var b = lista[1] || lista[0];
    var fa = fotosDe(a), fb = fotosDe(b);
    fondo($("#hv-1"), fa[0]);
    fondo($("#hv-2"), b === a ? fa[1] || fa[0] : fb[0]);
    $("#hv-name").textContent = a.nombre;
    var n2 = $("#hv-name2");
    if (n2) n2.textContent = b.nombre;
  }

  // ---------- Ventana con pestañas, una por software ----------
  var vitrina = { lista: [], actual: 0, foto: 0, timer: null, pausa: false };

  function vitrinaMostrar(i, foco) {
    var v = vitrina;
    v.actual = i;
    v.foto = 0;
    var item = v.lista[i];
    $$(".btab", $("#btabs")).forEach(function (t, k) {
      var on = k === i;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on);
      t.tabIndex = on ? 0 : -1;
      if (on && foco) t.focus();
      if (on) t.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    $("#bpanel").setAttribute("aria-labelledby", "btab-" + i);
    $("#burl").textContent = "arubit.app/" + item.id;

    var fotos = fotosDe(item);
    var img = $("#bimg");
    img.hidden = !fotos.length;
    $("#bph").hidden = !!fotos.length;
    if (fotos.length) { img.src = fotos[0]; img.alt = "Captura de " + item.nombre; }
    var dots = $("#bdots");
    dots.textContent = "";
    if (fotos.length > 1) {
      fotos.forEach(function (src, k) {
        var d = el("button", k === 0 ? "on" : "");
        d.type = "button";
        d.setAttribute("aria-label", "Captura " + (k + 1) + " de " + item.nombre);
        var t = el("img");
        t.src = src;
        t.alt = "";
        d.appendChild(t);
        d.addEventListener("click", function () {
          v.foto = k;
          img.src = src;
          $$("button", dots).forEach(function (x) { x.classList.toggle("on", x === d); });
        });
        dots.appendChild(d);
      });
    }
    $("#bshot-main").onclick = fotos.length ? function () { A.lightbox(fotos, v.foto); } : null;

    var bd = $("#bbadges");
    bd.textContent = "";
    bd.appendChild(A.badge(item.estado));
    if (item.categoria) bd.appendChild(el("span", "bcat", item.categoria));
    $("#bname").textContent = item.nombre;
    $("#bsum").textContent = item.resumen;
    var ul = $("#blist");
    ul.textContent = "";
    var bens = (item.beneficios || []).filter(function (x) { return x && x.titulo; }).map(function (x) { return x.titulo; });
    (bens.length ? bens : item.funciones || []).slice(0, 4).forEach(function (t) { ul.appendChild(el("li", null, t)); });
    $("#bmore").href = A.productUrl(item);
    var wa = $("#bwa");
    wa.href = A.waLink("Hola Arubit, me interesa " + item.nombre + ". ¿Me dan más información?");
    wa.target = "_blank";
    wa.rel = "noopener";

    var panel = $("#bpanel");
    panel.classList.remove("swap");
    void panel.offsetWidth;
    panel.classList.add("swap");
    vitrinaPrograma();
  }

  function vitrinaPrograma() {
    var v = vitrina;
    clearTimeout(v.timer);
    var bar = $(".btab.on .bprog");
    $$(".bprog").forEach(function (p) { p.style.animation = "none"; });
    if (A.reduce || v.lista.length < 2 || v.pausa) return;
    if (bar) { void bar.offsetWidth; bar.style.animation = ""; }
    v.timer = setTimeout(function () { vitrinaMostrar((v.actual + 1) % v.lista.length); }, 8000);
  }

  function vitrinaIniciar(lista) {
    if (!lista.length) return;
    vitrina.lista = lista;
    $("#destacado").hidden = false;
    var tabs = $("#btabs");
    tabs.textContent = "";
    lista.forEach(function (item, i) {
      var t = el("button", "btab " + item.estado);
      t.type = "button";
      t.id = "btab-" + i;
      t.setAttribute("role", "tab");
      t.setAttribute("aria-controls", "bpanel");
      t.appendChild(el("span", "bdot"));
      t.appendChild(el("span", "bname", item.nombre));
      t.appendChild(el("span", "bprog"));
      t.addEventListener("click", function () { vitrinaMostrar(i); });
      tabs.appendChild(t);
    });
    tabs.addEventListener("keydown", function (e) {
      var n = vitrina.lista.length;
      if (e.key === "ArrowRight") { e.preventDefault(); vitrinaMostrar((vitrina.actual + 1) % n, true); }
      if (e.key === "ArrowLeft") { e.preventDefault(); vitrinaMostrar((vitrina.actual - 1 + n) % n, true); }
    });
    var box = $("#browser");
    function pausar(p) { vitrina.pausa = p; vitrina.pausa ? clearTimeout(vitrina.timer) : vitrinaPrograma(); }
    box.addEventListener("mouseenter", function () { pausar(true); });
    box.addEventListener("mouseleave", function () { pausar(false); });
    box.addEventListener("focusin", function () { pausar(true); });
    box.addEventListener("focusout", function () { pausar(false); });
    vitrinaMostrar(0);
  }

  // ---------- Catálogo ----------
  function tarjeta(item) {
    var card = el("a", "card reveal" + (item.destacado ? " feat" : ""));
    card.href = A.productUrl(item);
    var thumb = el("div", "thumb");
    var src = A.safeSrc(item.imagen);
    if (src) {
      var img = el("img");
      img.src = src;
      img.alt = "";
      img.loading = "lazy";
      thumb.appendChild(img);
    } else thumb.appendChild(el("span", "ph", "[ ]"));
    var nfotos = (src ? 1 : 0) + (item.galeria || []).filter(A.safeSrc).length;
    if (nfotos > 1) thumb.appendChild(el("span", "nphotos", nfotos + " capturas"));
    card.appendChild(thumb);

    var body = el("div", "body");
    var top = el("div", "badges");
    top.appendChild(A.badge(item.estado));
    if (item.destacado) top.appendChild(el("span", "badge star", "Destacado"));
    body.appendChild(top);
    if (item.categoria) body.appendChild(el("span", "cat", item.categoria));
    body.appendChild(el("h3", null, item.nombre));
    body.appendChild(el("p", null, item.resumen));
    if ((item.plataformas || []).length) {
      var pl = el("div", "plats");
      item.plataformas.slice(0, 4).forEach(function (p) { pl.appendChild(el("span", null, p)); });
      body.appendChild(pl);
    }
    var foot = el("div", "card-foot");
    foot.appendChild(el("span", "more", "ver detalles →"));
    if (item.demoUrl) foot.appendChild(el("span", "demo-tag", "demo disponible"));
    else if (item.lanzamiento && item.estado !== "disponible") foot.appendChild(el("span", "demo-tag", item.lanzamiento));
    body.appendChild(foot);
    card.appendChild(body);
    return card;
  }

  function coincide(item) {
    if (filtro !== "todos" && item.estado !== filtro) return false;
    if (!texto) return true;
    var hay = [item.nombre, item.categoria, item.resumen].concat(item.funciones || []).join(" ").toLowerCase();
    return hay.indexOf(texto) >= 0;
  }

  function pintarCatalogo() {
    var cont = $("#catalog");
    cont.textContent = "";
    var lista = items.filter(coincide);
    if (!lista.length) {
      cont.appendChild(el("p", "empty", items.length ? "No encontramos software con ese filtro." : "Pronto publicaremos nuestro software aquí."));
      return;
    }
    lista.forEach(function (i) { cont.appendChild(tarjeta(i)); });
    A.observar();
  }

  $$(".chip[data-filter]").forEach(function (chip) {
    chip.addEventListener("click", function () {
      filtro = chip.getAttribute("data-filter");
      $$(".chip[data-filter]").forEach(function (c) {
        c.classList.toggle("on", c === chip);
        c.setAttribute("aria-pressed", c === chip);
      });
      pintarCatalogo();
    });
  });
  $("#q").addEventListener("input", function (e) {
    texto = e.target.value.trim().toLowerCase();
    pintarCatalogo();
  });

  // ---------- Lo que viene ----------
  function roadmap() {
    var lista = items.filter(function (i) { return i.estado !== "disponible"; });
    lista.sort(function (a, b) { return a.estado === b.estado ? 0 : a.estado === "prototipo" ? -1 : 1; });
    if (!lista.length) return;
    $("#roadmap").hidden = false;
    var ol = $("#timeline");
    ol.textContent = "";
    lista.forEach(function (item) {
      var li = el("li", "reveal " + item.estado);
      var a = el("a");
      a.href = A.productUrl(item);
      var head = el("div", "tl-head");
      head.appendChild(A.badge(item.estado));
      if (item.lanzamiento) head.appendChild(el("span", "tl-date", item.lanzamiento));
      a.appendChild(head);
      a.appendChild(el("h3", null, item.nombre));
      a.appendChild(el("p", null, item.resumen));
      li.appendChild(a);
      ol.appendChild(li);
    });
  }

  // ---------- Formulario ----------
  $("#lead").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target;
    var msg = "Hola Arubit, soy " + f.nombre.value.trim() + ". Me interesa: " + f.interes.value + ".";
    if (f.mensaje.value.trim()) msg += " " + f.mensaje.value.trim();
    window.open(A.waLink(msg), "_blank", "noopener");
  });

  // ---------- Carga ----------
  A.cargar().then(function (lista) {
    items = lista.slice().sort(function (a, b) { return (b.destacado ? 1 : 0) - (a.destacado ? 1 : 0); });
    var n = { todos: items.length, disponible: 0, prototipo: 0, desarrollo: 0, camino: 0 };
    items.forEach(function (i) { if (n[i.estado] != null) n[i.estado]++; });
    n.camino = n.prototipo + n.desarrollo;
    contar(n);
    var t = A.datos.textos || {};
    var palabras = comas(t.portada_palabras);
    rotar(palabras.length ? palabras : ["facturar", "vender más", "automatizar", "crecer", "decidir con datos"]);
    franja(t);
    porque(t);
    sectores(t);
    pasos(t);
    preguntas(t);
    var nombres = {};
    items.forEach(function (i) { nombres[i.id] = i.nombre; });
    ofertas(A.datos.promociones, nombres);
    servicios(A.datos.servicios);
    descargas(A.datos.documentos);
    portada(items);
    vitrinaIniciar(items);
    pintarCatalogo();
    roadmap();

    var sel = $("#interes");
    sel.textContent = "";
    items.forEach(function (i) { sel.appendChild(el("option", null, i.nombre)); });
    A.datos.servicios.forEach(function (s) { sel.appendChild(el("option", null, s.titulo)); });
    if (!A.datos.servicios.some(function (s) { return /medida/i.test(s.titulo); })) sel.appendChild(el("option", null, "Un software a la medida"));
    sel.appendChild(el("option", null, "Otro"));
    var pedido = new URLSearchParams(location.search).get("interes");
    if (pedido) Array.prototype.forEach.call(sel.options, function (o) { if (o.text === pedido) o.selected = true; });
    A.observar();
  });
})();
