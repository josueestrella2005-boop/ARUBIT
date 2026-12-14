(function () {
  var cfg = window.ARUBIT || {};
  document.getElementById('y').textContent = new Date().getFullYear();

  // Enlace "Ingresar"
  document.querySelectorAll('[data-login]').forEach(function (a) { if (cfg.appUrl) a.href = cfg.appUrl; });

  // Menú móvil
  var burger = document.querySelector('.burger'), menu = document.getElementById('menu');
  burger.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });
  menu.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', false); }
  });

  // Sombra del menú al hacer scroll
  var nav = document.querySelector('.nav');
  var onScroll = function () { nav.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // Botones de plan -> preselecciona en el formulario
  document.querySelectorAll('[data-plan]').forEach(function (b) {
    b.addEventListener('click', function () { document.querySelector('#lead select').value = b.dataset.plan; });
  });

  // Formulario -> WhatsApp
  document.getElementById('lead').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target;
    var msg = 'Hola Arubit, soy ' + f.nombre.value.trim() + ' de ' + f.negocio.value.trim() +
      '. Quiero una demo del sistema de facturación (plan ' + f.plan.value + ').';
    window.open('https://wa.me/' + cfg.whatsapp + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
  });

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Contadores del panel
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var end = parseFloat(el.dataset.count), isInt = el.hasAttribute('data-int');
    var fmt = function (v) { return isInt ? Math.round(v) : '$' + v.toFixed(2).replace('.', ','); };
    if (reduce) { el.textContent = fmt(end); return; }
    var t0 = null;
    var step = function (t) {
      if (!t0) t0 = t; var p = Math.min((t - t0) / 1400, 1);
      el.textContent = fmt(end * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    setTimeout(function () { requestAnimationFrame(step); }, 300);
  });

  // Texto que se escribe solo
  document.querySelectorAll('.typing').forEach(function (el) {
    var txt = el.dataset.text, i = 0;
    if (reduce) { el.textContent = txt; return; }
    setTimeout(function tick() {
      el.textContent = txt.slice(0, ++i);
      if (i < txt.length) setTimeout(tick, 28); else el.classList.add('done');
    }, 1500);
  });

  // Aparición al hacer scroll
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    document.querySelectorAll('.card, .plan, .steps li, .ia-demo, .faq details').forEach(function (el) { el.classList.add('reveal'); io.observe(el); });
  }
})();
