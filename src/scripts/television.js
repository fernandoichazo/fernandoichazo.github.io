// Televisor de la pestaña "Yo": cada canal es la presentación, una anécdota o el cierre.
// Todo se controla desde el panel del televisor: botones CH (o ← → con el foco en el
// televisor), perillas ON/OFF y AUTO. Cambiar de canal pasa por estática y un rodado vertical.
// Clic en la pantalla abre un <dialog> con la pantalla a toda la ventana: crece desde la
// posición del televisor, muestra el texto completo y se cierra con Esc. El texto de cada
// canal también existe oculto (solo para lectores de pantalla) y se anuncia al cambiar.
// Panel: visor con el número de canal y botones CH; perillas: ON/OFF apaga el tubo (se colapsa a una línea y a un punto) y AUTO recorre los
// canales solo, con una barra que se llena hasta el siguiente.
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
  function beep(f, d) { if (window.__ficBeep) window.__ficBeep(f, d); }
  function list(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }

  document.querySelectorAll('[data-tv]').forEach(function (tv) {
    var chans = list(tv, '[data-tv-ch]');
    var panels = list(tv, '[data-tv-panel]');
    var feed = tv.querySelector('.tv__feed');
    var noise = tv.querySelector('.tv__screen .tv__static');
    var dialog = tv.querySelector('[data-tv-dialog]');
    var zscreen = dialog && dialog.querySelector('.tv__zscreen');
    var zchans = dialog ? list(dialog, '[data-tv-zch]') : [];
    var znoise = dialog && dialog.querySelector('.tv__static');
    var zcount = dialog && dialog.querySelector('[data-tv-zcount]');
    var screen = tv.querySelector('.tv__screen');
    var opener = null, zoomAnim = null, zoomAnims = [];
    var chnum = tv.querySelector('.tv__chnum');
    // Botones ON/OFF y AUTO: los del panel del televisor y los de la pantalla ampliada.
    var powerBtns = list(tv, '[data-tv-power]');
    var autoBtns = list(tv, '[data-tv-auto]');
    var progress = list(tv, '.tv__progress');
    var powerAnim = null, autoAnims = [], AUTO_MS = 6000;
    var n = chans.length, cur = 0, anims = [];
    if (!n || n !== panels.length) return;

    list(tv, '.tv__hit, .tv__chbtn').forEach(function (b) { b.hidden = false; });
    powerBtns.concat(autoBtns).forEach(function (b) { b.hidden = false; });
    tv.setAttribute('data-tv-ready', '');
    show(0, false);

    function show(i, animate) {
      i = (i + n) % n;
      var changed = i !== cur;
      cur = i;
      anims.forEach(function (a) { a.cancel(); });
      anims = [];
      chans.forEach(function (c, k) { c.hidden = k !== i; });
      zchans.forEach(function (c, k) { c.hidden = k !== i; });
      if (zcount) zcount.textContent = zchans[i].querySelector('.tv__meta span').textContent;
      panels.forEach(function (p, k) { p.hidden = k !== i; });
      if (chnum) chnum.textContent = String(i + 1).padStart(2, '0');
      tv.style.setProperty('--ch', String(i));
      if (!animate || !changed || reduced || !feed.animate) return;
      if (dialog && dialog.open) {
        anims.push(znoise.animate([{ opacity: 0.9 }, { opacity: 0.5, offset: 0.4 }, { opacity: 0 }], { duration: 360, easing: 'ease-out' }));
        anims.push(zchans[i].animate([
          { transform: 'translateY(-10%)', filter: 'brightness(2.2) blur(3px)' },
          { transform: 'translateY(2%)', filter: 'brightness(1.4) blur(1px)', offset: 0.55 },
          { transform: 'none', filter: 'none' }
        ], { duration: 380, easing: EASE }));
        return;
      }
      anims.push(noise.animate([
        { opacity: 0.95 }, { opacity: 0.6, offset: 0.4 }, { opacity: 0 }
      ], { duration: 360, easing: 'ease-out' }));
      anims.push(feed.animate([
        { transform: 'translateY(-18%)', filter: 'brightness(2.2) blur(2px)' },
        { transform: 'translateY(4%)', filter: 'brightness(1.4) blur(1px)', offset: 0.55 },
        { transform: 'none', filter: 'none' }
      ], { duration: 380, easing: EASE }));
    }

    function step(d, keepAuto) {
      if (!keepAuto) stopAuto();
      press(d);
      // Apagado: se enciende directamente en el canal nuevo (sin el rodado de cambio de canal).
      if (isOff()) { show(cur + d, false); powerOn(); return; }
      show(cur + d, true);
      beep(d > 0 ? 1180 : 990, 0.05);
    }

    // Hunde un instante el botón de canal dibujado en el panel.
    function press(d) {
      var art = tv.querySelector(d > 0 ? '.tv__chart--next' : '.tv__chart--prev');
      if (!art) return;
      art.classList.add('is-pressed');
      setTimeout(function () { art.classList.remove('is-pressed'); }, 160);
    }

    // --- Encendido ---
    // La imagen que se ve ahora: la del televisor o la de la pantalla ampliada.
    function visible() { return dialog && dialog.open ? zchans[cur] : feed; }
    function isOff() { return tv.hasAttribute('data-tv-off'); }
    function setPower(on) {
      powerBtns.forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    }
    function powerOff() {
      if (isOff()) return;
      stopAuto();
      if (powerAnim) powerAnim.cancel();
      setPower(false);
      beep(330, 0.12);
      if (reduced || !feed.animate) { tv.setAttribute('data-tv-off', ''); return; }
      powerAnim = visible().animate([
        { transform: 'none', filter: 'none', opacity: 1 },
        { transform: 'scale(1, 0.008)', filter: 'brightness(3)', opacity: 1, offset: 0.55 },
        { transform: 'scale(0.004, 0.008)', filter: 'brightness(4)', opacity: 1, offset: 0.9 },
        { transform: 'scale(0, 0)', filter: 'brightness(4)', opacity: 0 }
      ], { duration: 520, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' });
      powerAnim.onfinish = function () { tv.setAttribute('data-tv-off', ''); powerAnim.cancel(); powerAnim = null; };
    }
    function powerOn() {
      if (powerAnim) { powerAnim.cancel(); powerAnim = null; }
      if (!isOff()) return;
      tv.removeAttribute('data-tv-off');
      setPower(true);
      beep(1760, 0.08);
      if (reduced || !feed.animate) return;
      powerAnim = visible().animate([
        { transform: 'scale(0.004, 0.008)', filter: 'brightness(4)' },
        { transform: 'scale(1, 0.008)', filter: 'brightness(3)', offset: 0.4 },
        { transform: 'scale(1, 1.04)', filter: 'brightness(1.8)', offset: 0.75 },
        { transform: 'none', filter: 'none' }
      ], { duration: 560, easing: EASE });
      powerAnim.onfinish = function () { powerAnim = null; };
      (dialog && dialog.open ? znoise : noise).animate([{ opacity: 0 }, { opacity: 0.8, offset: 0.5 }, { opacity: 0 }], { duration: 560 });
    }
    powerBtns.forEach(function (b) {
      b.addEventListener('click', function () { if (isOff()) powerOn(); else powerOff(); });
    });

    // --- Modo automático ---
    function stopAuto() {
      if (!tv.hasAttribute('data-tv-auto')) return;
      tv.removeAttribute('data-tv-auto');
      autoBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      autoAnims.forEach(function (a) { a.cancel(); });
      autoAnims = [];
    }
    function runAuto() {
      if (!tv.hasAttribute('data-tv-auto')) return;
      if (!tv.offsetParent || document.hidden) { stopAuto(); return; }
      // La misma barra en el televisor y en la pantalla ampliada, sincronizadas.
      autoAnims = progress.map(function (bar) {
        return bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: AUTO_MS, easing: 'linear' });
      });
      if (!autoAnims.length) return;
      autoAnims[0].onfinish = function () {
        autoAnims.forEach(function (a) { a.cancel(); });
        autoAnims = [];
        if (!tv.hasAttribute('data-tv-auto')) return;
        step(1, true);
        runAuto();
      };
    }
    function startAuto() {
      if (isOff()) powerOn();
      tv.setAttribute('data-tv-auto', '');
      autoBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'true'); });
      beep(1320, 0.05);
      runAuto();
    }
    autoBtns.forEach(function (b) {
      b.addEventListener('click', function () {
        if (tv.hasAttribute('data-tv-auto')) { stopAuto(); beep(880, 0.05); } else startAuto();
      });
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopAuto(); });


    // Abre (o cierra) la pantalla ampliada creciendo desde la pantalla del televisor: se animan
    // su posición y su tamaño reales (no una escala), así el contenido, medido en unidades del
    // contenedor (cqw/cqh), crece con ella sin deformarse. El fondo del diálogo se funde a la vez.
    function flip(reverse, done) {
      // Limpia cualquier animación previa (incluida la del cierre anterior, que queda fija en su
      // último cuadro hasta que se cancela).
      zoomAnims.forEach(function (a) { a.cancel(); });
      zoomAnims = [];
      zoomAnim = null;
      dialog.removeAttribute('data-anim');
      if (reduced || !zscreen.animate) { if (done) done(); return; }
      dialog.setAttribute('data-anim', '');
      var from = screen.getBoundingClientRect(), to = zscreen.getBoundingClientRect();
      var radius = getComputedStyle(zscreen).borderTopLeftRadius;
      var small = {
        top: (from.top - to.top) + 'px', left: (from.left - to.left) + 'px',
        width: from.width + 'px', height: from.height + 'px',
        borderRadius: (from.width * 0.086) + 'px / ' + (from.height * 0.128) + 'px',
        filter: 'brightness(1.5)'
      };
      var big = {
        top: '0px', left: '0px', width: to.width + 'px', height: to.height + 'px',
        borderRadius: radius, filter: 'none'
      };
      var opts = {
        duration: reverse ? 340 : 560, easing: reverse ? 'cubic-bezier(0.5, 0, 0.75, 0)' : EASE, fill: reverse ? 'forwards' : 'none'
      };
      zoomAnim = zscreen.animate(reverse ? [big, small] : [small, big], opts);
      zoomAnims.push(zoomAnim);
      // Fondo oscuro y controles: aparecen (o se van) con la pantalla.
      var fade = reverse ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }];
      try { zoomAnims.push(dialog.animate(fade, Object.assign({}, opts, { pseudoElement: '::backdrop' }))); } catch (e) { /* sin soporte */ }
      var bar = zscreen.querySelector('.tv__zbar');
      if (bar) zoomAnims.push(bar.animate(reverse ? [{ opacity: 1 }, { opacity: 0, offset: 0.4 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1 }], opts));
      var anim = zoomAnim;
      anim.onfinish = function () {
        if (zoomAnim === anim) { zoomAnim = null; if (!reverse) dialog.removeAttribute('data-anim'); }
        if (done) done(anim);
      };
    }
    function openZoom(from) {
      if (!dialog || dialog.open) return;
      opener = from || null;
      dialog.showModal();
      // Foco en el texto del canal (no en un botón) para que se pueda desplazar con el teclado.
      // Apagado, el texto no se ve: el foco queda en el primer botón del diálogo.
      if (!isOff()) zchans[cur].querySelector('.tv__zcap').focus({ preventScroll: true });
      tv.setAttribute('data-tv-zoomed', '');
      flip(false);
      beep(1480, 0.06);
    }
    function closeZoom() {
      if (!dialog || !dialog.open || dialog.hasAttribute('data-closing')) return;
      dialog.setAttribute('data-closing', '');
      flip(true, function (anim) {
        dialog.close();
        zoomAnims.forEach(function (a) { a.cancel(); });
        zoomAnims = [];
        dialog.removeAttribute('data-anim');
      });
      beep(990, 0.05);
    }
    if (dialog) {
      dialog.addEventListener('close', function () {
        dialog.removeAttribute('data-closing');
        tv.removeAttribute('data-tv-zoomed');
        var back = opener && opener.offsetParent ? opener : tv.querySelector('.tv__hit');
        if (back) back.focus({ preventScroll: true });
      });
      dialog.addEventListener('cancel', function (ev) { ev.preventDefault(); closeZoom(); });
      dialog.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); closeZoom(); return; }
        if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); step(ev.key === 'ArrowRight' ? 1 : -1); }
      });
      dialog.addEventListener('click', function (ev) { if (ev.target === dialog) closeZoom(); });
      dialog.querySelector('[data-tv-close]').addEventListener('click', closeZoom);
      list(tv, '[data-tv-zoom]').forEach(function (b) {
        b.addEventListener('click', function () { openZoom(b); });
      });
    }

    list(tv, '[data-tv-step]').forEach(function (b) {
      b.addEventListener('click', function () { step(Number(b.getAttribute('data-tv-step'))); });
    });
    // ← → cambian de canal con el foco en cualquier control del televisor.
    tv.querySelector('.tv__body').addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
      ev.preventDefault();
      step(ev.key === 'ArrowRight' ? 1 : -1);
    });
  });
})();
