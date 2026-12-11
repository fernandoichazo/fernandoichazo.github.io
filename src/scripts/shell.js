// Comportamiento común del cristal (calco de los scripts de las vistas index.html, perfil.html y
// proyectos.html): ajustes (idioma, CRT y sonido), bip de fósforo, cambio de idioma, cambio de
// pantalla con el tubo que colapsa y se vuelve a abrir, [Esc], teclas 1–4 y flechas del menú.
// Cada pantalla es una ruta de Astro: la configuración llega en <script id="fic-config"> (RobcoLayout).
(function () {
  var root = document.documentElement;
  var CFG = JSON.parse(document.getElementById('fic-config').textContent);
  var I18N = CFG.i18n;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scroller = document.getElementById('pantalla');
  var isHome = root.dataset.view === 'home';
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { return root.dataset.lang === 'en' ? 'en' : 'es'; }
  function page() { return document.querySelector('.page[data-l="' + lang() + '"]'); }
  function home() { return CFG.inicio[lang()]; }
  // Dirección de la pantalla actual en cada idioma (el detalle de un proyecto incluye su id).
  function urlFor(l) { return root.dataset.project && CFG.proyectos ? CFG.proyectos[l] + '/' + root.dataset.project : CFG.rutas[l]; }

  // ---------- Sonido: bip de fósforo sintetizado (sin archivos de audio) ----------
  var audio;
  function beep(freq, dur) {
    if (root.dataset.sound !== 'on') return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
      osc.type = 'square'; osc.frequency.value = freq || 1180;
      gain.gain.setValueAtTime(0.025, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.035));
      osc.connect(gain).connect(audio.destination);
      osc.start(); osc.stop(t + (dur || 0.035));
    } catch (e) {}
  }

  // ---------- Ajustes: idioma, CRT y sonido tras el engranaje ----------
  var desc = document.querySelector('meta[name="description"]');
  var gear = document.querySelector('[data-gear]');
  var prefs = document.querySelector('[data-prefs]');
  var crtBtn = document.querySelector('[data-crt-toggle]');
  var soundBtn = document.querySelector('[data-sound-toggle]');
  var hereEl = document.querySelector('[data-here]');

  function label(btn, attr, prefix, v) {
    btn.setAttribute('aria-pressed', String(v === 'on'));
    btn.setAttribute('aria-label', prefix + I18N[lang()][v]);
    btn.querySelector(attr).textContent = I18N[lang()][v];
  }
  function applyCrt(v) { root.dataset.crt = v; label(crtBtn, '[data-crt-state]', I18N[lang()].crt, v); }
  function applySound(v) { root.dataset.sound = v; label(soundBtn, '[data-sound-state]', I18N[lang()].sound, v); }
  function updateHere() {
    if (isHome) { hereEl.textContent = ''; return; }
    if (window.__ficHere) { hereEl.textContent = window.__ficHere(); return; }
    var h = page().querySelector('.chapter h2');
    hereEl.textContent = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
  }
  function applyLang(l, save) {
    root.dataset.lang = l; root.lang = l;
    document.title = I18N[l].title; desc.setAttribute('content', I18N[l].desc);
    document.querySelectorAll('[data-set-lang]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === l)); });
    gear.setAttribute('aria-label', I18N[l].gear);
    // La barra es común a los dos idiomas: el menú de cada idioma tiene su propia dirección.
    document.querySelectorAll('.bar [data-home]').forEach(function (a) { a.setAttribute('href', CFG.inicio[l]); });
    applyCrt(root.dataset.crt);
    applySound(root.dataset.sound === 'on' ? 'on' : 'off');
    updateHere();
    if (save) { store('fic:lang', l); history.replaceState(null, '', urlFor(l)); }
  }
  // Cambio animado: se apaga el texto visible, se cambia el idioma y el nuevo aparece en cascada
  // (en todas las pantallas, también en el menú principal).
  var LANG_OUT = 300, RELANG_STEP = 80, RELANG_MAX = 14, relangTimer = 0, relangClean = 0;
  var RELANG_SEL = '.pcard, .pd-step, .badge, .pd-pager__link, .h2, .chapter__note, .ptabs__link, .plate, .cover__summary, .dossier__status, .h3, li, dt, dd, p, .ledger__row, .display, .directive, .close__q, .btn, .geo__caption';
  function relang() {
    clearTimeout(relangClean);
    document.querySelectorAll('.relang').forEach(function (e) { e.classList.remove('relang'); e.style.removeProperty('--ri'); });
    var view = scroller.getBoundingClientRect(), i = 0, picked = [];
    document.querySelectorAll('.bar [data-l], .prefs [data-l], [data-here]').forEach(function (e) { if (e.offsetParent) picked.push([e, 0]); });
    page().querySelectorAll(RELANG_SEL).forEach(function (e) {
      if (!e.offsetParent || e.parentElement.closest('.relang-pick')) return; // sin animar dos veces lo anidado
      var r = e.getBoundingClientRect();
      if (r.bottom < view.top || r.top > view.bottom) return; // solo lo que está en pantalla
      e.classList.add('relang-pick'); picked.push([e, Math.min(i++, RELANG_MAX)]);
    });
    document.querySelectorAll('.relang-pick').forEach(function (e) { e.classList.remove('relang-pick'); });
    void document.body.offsetWidth; // reinicia la animación si se cambia de idioma seguido
    // En el menú, la impresión del arranque (.print) ya terminó: se quita para que no se repita al acabar la cascada.
    picked.forEach(function (p) { p[0].classList.remove('print'); p[0].style.setProperty('--ri', p[1]); p[0].classList.add('relang'); });
    relangClean = setTimeout(function () {
      picked.forEach(function (p) { p[0].classList.remove('relang'); p[0].style.removeProperty('--ri'); });
    }, RELANG_MAX * RELANG_STEP + 1300);
  }
  function switchLang(l) {
    if (l === lang()) return;
    if (reduced) { applyLang(l, true); return; }
    clearTimeout(relangTimer);
    root.classList.add('is-lang-out');
    relangTimer = setTimeout(function () {
      applyLang(l, true);
      root.classList.remove('is-lang-out');
      relang();
    }, LANG_OUT);
  }
  document.querySelectorAll('[data-set-lang]').forEach(function (b) {
    b.addEventListener('click', function () { switchLang(b.dataset.setLang); beep(); });
  });
  crtBtn.addEventListener('click', function () { var v = root.dataset.crt === 'on' ? 'off' : 'on'; applyCrt(v); store('fic:crt', v); beep(); });
  soundBtn.addEventListener('click', function () { var v = root.dataset.sound === 'on' ? 'off' : 'on'; applySound(v); store('fic:sound', v); beep(880, 0.08); });

  function setPrefs(open) {
    prefs.hidden = !open;
    gear.setAttribute('aria-expanded', String(open));
    root.dataset.prefs = open ? 'open' : '';
  }
  gear.addEventListener('click', function () { setPrefs(prefs.hidden); beep(); });
  document.addEventListener('click', function (ev) {
    if (!prefs.hidden && !ev.target.closest('.bar__tools')) setPrefs(false);
  });

  // ---------- Cambio de pantalla: el tubo colapsa a una línea y se abre la nueva ----------
  var busy = null;
  function leave(url) {
    if (busy) { busy.cancel(); busy = null; }
    if (reduced || !scroller.animate) { location.href = url; return; }
    busy = scroller.animate([
      { transform: 'scale(1, 1)', filter: 'brightness(1)', opacity: 1 },
      { transform: 'scale(1, 0.01)', filter: 'brightness(3)', opacity: 1, offset: 0.85 },
      { transform: 'scale(0.85, 0.004)', filter: 'brightness(4)', opacity: 0 }
    ], { duration: 220, easing: 'cubic-bezier(0.7, 0, 0.84, 0)', fill: 'forwards' });
    busy.onfinish = function () { location.href = url; };
  }
  // Al volver con el botón Atrás desde la caché, la pantalla no debe quedar colapsada.
  window.addEventListener('pageshow', function () {
    busy = null;
    if (scroller.getAnimations) scroller.getAnimations().forEach(function (a) { a.cancel(); });
  });
  function jumpUrl(v) {
    var a = page().querySelector('[data-jump="' + v + '"]');
    return a ? a.href : null;
  }
  function go(v) {
    var url = jumpUrl(v);
    if (!url) return;
    beep(1480, 0.06);
    leave(url);
  }
  function goHome() { beep(1480, 0.06); leave(home()); }

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-jump], [data-home]');
    if (!a || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button !== 0) return;
    ev.preventDefault();
    setPrefs(false);
    if (a.hasAttribute('data-home')) { if (!isHome) goHome(); return; }
    beep(1480, 0.06);
    leave(a.href);
  });
  document.querySelectorAll('.toc__item > a').forEach(function (a) {
    a.addEventListener('pointerenter', function () { beep(); });
    a.addEventListener('focus', function () { beep(); });
  });

  document.addEventListener('keydown', function (ev) {
    if (root.dataset.boot === 'run' && root.dataset.intro !== 'done') return;
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === 'Escape') {
      if (!prefs.hidden) { setPrefs(false); gear.focus(); return; }
      if (isHome) return;
      ev.preventDefault();
      if (root.dataset.project && window.__ficToList) { window.__ficToList(); return; }
      goHome();
      return;
    }
    if (!isHome) return;
    var t = ev.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable]')) return;
    if (/^[1-4]$/.test(ev.key)) { ev.preventDefault(); go(ev.key); return; }
    // Flechas dentro del menú.
    var link = t.closest && t.closest('.toc__item > a');
    if (link && (ev.key === 'ArrowDown' || ev.key === 'ArrowUp')) {
      ev.preventDefault();
      var all = Array.prototype.slice.call(page().querySelectorAll('.toc__item > a'));
      var i = all.indexOf(link) + (ev.key === 'ArrowDown' ? 1 : -1);
      all[(i + all.length) % all.length].focus();
    }
  });

  window.__ficBeep = beep;
  window.__ficApplyLang = function () { applyLang(lang(), false); };
  applyLang(lang(), false);
  if (isHome) return;

  // Entrada: el tubo se abre con el apartado y lo recorre el barrido de escaneo.
  var sec = root.dataset.view === '2'
    ? page().querySelector(root.dataset.project ? '.pd[data-project="' + root.dataset.project + '"]' : '.plist')
    : page().querySelector('.chapter');
  var h2 = sec.querySelector('h2'); h2.setAttribute('tabindex', '-1'); h2.focus({ preventScroll: true });
  if (!reduced) {
    sec.classList.add('is-scan');
    if (scroller.animate) scroller.animate([
      { transform: 'scale(0.85, 0.004)', filter: 'brightness(4)', opacity: 0 },
      { transform: 'scale(1, 0.01)', filter: 'brightness(3)', opacity: 1, offset: 0.2 },
      { transform: 'scale(1, 1)', filter: 'brightness(1)', opacity: 1 }
    ], { duration: 340, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  }
})();
