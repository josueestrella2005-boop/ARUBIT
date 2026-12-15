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
  (function rotar() {
    var palabras = ["facturar", "vender más", "automatizar", "crecer", "decidir con datos"];
    var nodo = $("#rot");
    if (!nodo || A.reduce) return;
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
  })();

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

  // ---------- Portada y destacado ----------
  function portada(dest) {
    if (!dest) return;
    var fotos = [dest.imagen].concat(dest.galeria || []).map(A.safeSrc).filter(Boolean);
    fondo($("#hv-1"), fotos[0]);
    fondo($("#hv-2"), fotos[1] || fotos[0]);
    $("#hv-name").textContent = dest.nombre;

    var sec = $("#destacado");
    sec.hidden = false;
    $("#sp-name").textContent = dest.nombre;
    $("#sp-sum").textContent = dest.resumen;
    var img = $("#sp-img");
    img.src = fotos[0] || "";
    img.alt = "Captura de " + dest.nombre;
    img.hidden = !fotos.length;
    var tabs = $("#sp-tabs");
    tabs.textContent = "";
    if (fotos.length > 1) {
      fotos.forEach(function (src, i) {
        var b = el("button", i === 0 ? "on" : "");
        b.type = "button";
        b.setAttribute("role", "tab");
        b.setAttribute("aria-selected", i === 0);
        b.setAttribute("aria-label", "Captura " + (i + 1));
        var t = el("img");
        t.src = src;
        t.alt = "";
        b.appendChild(t);
        b.addEventListener("click", function () {
          img.src = src;
          $$("button", tabs).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
        });
        tabs.appendChild(b);
      });
    }
    img.onclick = function () { A.lightbox(fotos, Math.max(0, fotos.indexOf(img.getAttribute("src")))); };

    var ul = $("#sp-benefits");
    ul.textContent = "";
    var bens = (dest.beneficios || []).filter(function (b) { return b && b.titulo; });
    if (bens.length) {
      bens.slice(0, 4).forEach(function (b) {
        var li = el("li");
        li.appendChild(el("strong", null, b.titulo));
        if (b.texto) li.appendChild(el("span", null, b.texto));
        ul.appendChild(li);
      });
    } else {
      (dest.funciones || []).slice(0, 5).forEach(function (f) { ul.appendChild(el("li", null, f)); });
    }
    $("#sp-more").href = A.productUrl(dest);
    var wa = $("#sp-wa");
    wa.href = A.waLink("Hola Arubit, quiero una demo de " + dest.nombre + ".");
    wa.target = "_blank";
    wa.rel = "noopener";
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
    portada(items.filter(function (i) { return i.destacado; })[0] || items[0]);
    pintarCatalogo();
    roadmap();

    var sel = $("#interes");
    sel.textContent = "";
    items.forEach(function (i) { sel.appendChild(el("option", null, i.nombre)); });
    sel.appendChild(el("option", null, "Un software a la medida"));
    sel.appendChild(el("option", null, "Otro"));
    var pedido = new URLSearchParams(location.search).get("interes");
    if (pedido) Array.prototype.forEach.call(sel.options, function (o) { if (o.text === pedido) o.selected = true; });
    A.observar();
  });
})();
