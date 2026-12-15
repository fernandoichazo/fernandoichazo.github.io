(function () {
  var root = document.documentElement;
  var sections = Array.prototype.slice.call(document.querySelectorAll('.nuke'));
  if (!sections.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ORDER = ['espoleta', 'carcasa', 'soporte'];
  var AP_BEFORE = 72, AP_COST = 25;

  /* Punto de impacto del disparo, caída de la bomba y punto de detonación (coordenadas del viewBox 1000×640). */
  var FALLS = {
    soporte: {
      hit: [566, 525],
      ground: 500,
      duration: 1200,
      bomb: {
        origin: '500px 290px',
        frames: [
          { transform: 'translate(0px, 0px) rotate(0deg)', offset: 0 },
          { transform: 'translate(0px, 6px) rotate(-1deg)', offset: 0.22 },
          { transform: 'translate(0px, 141px) rotate(3deg)', offset: 0.72, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
          { transform: 'translate(0px, 126px) rotate(1deg)', offset: 0.84, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
          { transform: 'translate(0px, 141px) rotate(0deg)', offset: 1 }
        ],
        easing: 'cubic-bezier(0.55, 0, 0.9, 0.4)'
      },
      ped: {
        origin: '500px 600px',
        frames: [
          { transform: 'scaleY(1) skewX(0deg)', offset: 0 },
          { transform: 'scaleY(0.92) skewX(-2deg)', offset: 0.22 },
          { transform: 'scaleY(0.12) skewX(-8deg)', offset: 0.7 },
          { transform: 'scaleY(0.12) skewX(-8deg)', offset: 1 }
        ],
        easing: 'cubic-bezier(0.6, 0, 0.9, 0.5)'
      }
    },
    espoleta: {
      hit: [500, 142],
      ground: 690,
      duration: 1500,
      bomb: {
        origin: '545px 440px',
        frames: [
          { transform: 'translate(0px, 0px) rotate(0deg)', offset: 0 },
          { transform: 'translate(0px, 0px) rotate(-5deg)', offset: 0.12 },
          { transform: 'translate(0px, 0px) rotate(28deg)', offset: 0.45 },
          { transform: 'translate(30px, 113px) rotate(92deg)', offset: 0.78, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
          { transform: 'translate(32px, 98px) rotate(86deg)', offset: 0.88, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' },
          { transform: 'translate(34px, 113px) rotate(90deg)', offset: 1 }
        ],
        easing: 'cubic-bezier(0.45, 0, 0.85, 0.4)'
      }
    },
    carcasa: {
      hit: [440, 301],
      ground: 300,
      duration: 1600,
      bomb: {
        origin: '500px 290px',
        frames: [
          { transform: 'translate(0px, 0px) rotate(0deg)', offset: 0 },
          { transform: 'translate(4px, -78px) rotate(-10deg)', offset: 0.24, easing: 'cubic-bezier(0.5, 0, 1, 0.6)' },
          { transform: 'translate(0px, 0px) rotate(6deg)', offset: 0.44, easing: 'cubic-bezier(0.1, 0.5, 0.4, 1)' },
          { transform: 'translate(-40px, -24px) rotate(-24deg)', offset: 0.56, easing: 'cubic-bezier(0.5, 0, 1, 0.7)' },
          { transform: 'translate(-212px, 215px) rotate(-100deg)', offset: 0.84, easing: 'cubic-bezier(0.1, 0.6, 0.4, 1)' },
          { transform: 'translate(-226px, 196px) rotate(-95deg)', offset: 0.92, easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' },
          { transform: 'translate(-232px, 215px) rotate(-98deg)', offset: 1 }
        ],
        easing: 'linear'
      }
    }
  };

  var audio;
  function ctx() {
    if (root.dataset.sound !== 'on') return null;
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); return audio; } catch (e) { return null; }
  }
  function buzz() {
    var a = ctx();
    if (!a) return;
    try {
      var osc = a.createOscillator(), g = a.createGain(), t = a.currentTime;
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(58, t);
      g.gain.setValueAtTime(0.0001, t);
      for (var i = 0; i < 9; i++) {
        var s = t + i * 0.16 + Math.random() * 0.06;
        g.gain.setValueAtTime(0.05 + Math.random() * 0.05, s);
        g.gain.setValueAtTime(0.0001, s + 0.05 + Math.random() * 0.06);
      }
      osc.connect(g).connect(a.destination); osc.start(t); osc.stop(t + 1.6);
    } catch (e) {}
  }
  function shot() { if (window.__ficBeep) window.__ficBeep(1760, 0.05); }
  function boom() {
    var a = ctx();
    if (!a) return;
    try {
      var len = a.sampleRate * 2.6, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
      var src = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
      src.buffer = buf; lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(90, t + 2.4);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      src.connect(lp).connect(g).connect(a.destination); src.start();
    } catch (e) {}
  }

  function setup(sec) {
    var q = function (s) { return sec.querySelector(s); };
    var qa = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
    var box = q('.nuke__box'), bomb = q('.nk-bomb'), ped = q('.nk-ped'), boomG = q('.nk-boom');
    var tracer = q('.nk-tracer'), spark = q('.nk-spark'), flash = q('.nuke__flash'), empLayer = q('.nuke__emp');
    var screen = document.getElementById('pantalla');
    var ball = q('.nk-ball'), wave = q('.nk-wave'), stem = q('.nk-stem'), cap = q('.nk-cap');
    var dust = q('.nk-dust'), collar = q('.nk-collar'), debris = qa('.nk-debris path');
    var apNum = q('[data-ap]'), picks = qa('[data-pick]');
    var running = [], timers = [];

    var path = q('[data-path]');
    if (path) path.textContent = decodeURI(location.pathname) || '/';

    function play(el, frames, opts) {
      if (!el) return null;
      var anim = el.animate(frames, Object.assign({ fill: 'both' }, opts));
      running.push(anim);
      return anim;
    }
    function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function select(id) {
      sec.dataset.target = id;
      picks.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pick === id)); });
    }
    function setAp(v) { sec.style.setProperty('--ap', v + '%'); if (apNum) apNum.textContent = String(v); }

    function detonate(x) {
      boomG.setAttribute('transform', 'translate(' + x + ' 600)');
      sec.style.setProperty('--fx', (x / 10) + '%');
      sec.dataset.state = 'done';
      boom();
      if (reduced) return;
      bomb.style.opacity = '0';
      ped.style.opacity = '0';
      var out = 'cubic-bezier(0.16, 1, 0.3, 1)';
      play(flash, [{ opacity: 0 }, { opacity: 0.9, offset: 0.08 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
      play(box, [
        { transform: 'translate(0, 0)' }, { transform: 'translate(-6px, 4px)' }, { transform: 'translate(5px, -3px)' },
        { transform: 'translate(-3px, 2px)' }, { transform: 'translate(2px, -1px)' }, { transform: 'translate(0, 0)' }
      ], { duration: 520, easing: 'linear', fill: 'none' });
      play(wave, [{ transform: 'scale(1, 1)', opacity: 1 }, { transform: 'scale(14, 4)', opacity: 0 }], { duration: 1300, easing: out });
      play(ball, [
        { transform: 'translate(0px, 40px) scale(0.15)', opacity: 1 },
        { transform: 'translate(0px, 0px) scale(1.25)', opacity: 1, offset: 0.22 },
        { transform: 'translate(0px, -300px) scale(1.1)', opacity: 0 }
      ], { duration: 1700, easing: out });
      play(stem, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(0.2)', opacity: 1, offset: 0.1 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 1900, delay: 180, easing: out });
      play(cap, [
        { transform: 'translate(0px, -60px) scale(0.25)', opacity: 0 },
        { transform: 'translate(0px, -120px) scale(0.45)', opacity: 1, offset: 0.12 },
        { transform: 'translate(0px, -380px) scale(1)', opacity: 1 }
      ], { duration: 2100, delay: 160, easing: out });
      play(dust, [{ transform: 'scale(0.15, 0.4)', opacity: 0 }, { transform: 'scale(1, 1)', opacity: 1 }], { duration: 1500, delay: 80, easing: out });
      play(collar, [{ transform: 'scale(0.3)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(1)', opacity: 0.7 }], { duration: 1300, delay: 1000, easing: out });
      debris.forEach(function (p, i) {
        var ang = -Math.PI * (0.08 + 0.84 * (i / (debris.length - 1))) + (Math.random() - 0.5) * 0.2;
        var dist = 160 + Math.random() * 190, deg = ang * 180 / Math.PI;
        play(p, [
          { transform: 'rotate(' + deg + 'deg) translateX(0px)', opacity: 1 },
          { transform: 'rotate(' + deg + 'deg) translateX(' + dist + 'px)', opacity: 0 }
        ], { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)' });
      });
      at(650, emp);
      at(2300, function () { sec.classList.add('is-idle'); });
    }

    /* Pulso electromagnético: la señal del tubo se rompe en saltos secos (sin destellos) y vuelve. */
    function emp() {
      if (root.dataset.crt === 'off') return;
      buzz();
      var frames = [], n = 16;
      for (var i = 0; i <= n; i++) {
        var calm = i === 0 || i === n, k = 1 - i / n;
        frames.push({
          offset: i / n,
          easing: 'steps(1, end)',
          transform: calm ? 'none' : 'translateX(' + ((Math.random() - 0.5) * 22 * k).toFixed(1) + 'px) skewX(' + ((Math.random() - 0.5) * 5 * k).toFixed(2) + 'deg) scaleY(' + (1 + (Math.random() - 0.3) * 0.04 * k).toFixed(3) + ')',
          filter: calm ? 'none' : 'contrast(' + (1 + Math.random() * 0.35 * k).toFixed(2) + ') blur(' + (Math.random() < 0.3 ? 1.2 * k : 0).toFixed(1) + 'px)'
        });
      }
      play(screen, frames, { duration: 1700, fill: 'none' });
      sec.classList.add('is-emp');
      play(empLayer, [
        { opacity: 0 }, { opacity: 1, offset: 0.04 }, { opacity: 0.55, offset: 0.35 },
        { opacity: 0.9, offset: 0.5 }, { opacity: 0.3, offset: 0.85 }, { opacity: 0 }
      ], { duration: 1800, easing: 'linear' });
      at(1800, function () { sec.classList.remove('is-emp'); });
    }

    function fire(id) {
      if (sec.dataset.state !== 'armed') return;
      id = id || sec.dataset.target;
      var fall = FALLS[id];
      if (!fall) return;
      select(id);
      sec.dataset.state = 'firing';
      setAp(AP_BEFORE - AP_COST);
      shot();
      if (reduced) { bomb.style.opacity = '0'; ped.style.opacity = '0'; detonate(fall.ground); return; }

      var hx = fall.hit[0], hy = fall.hit[1];
      tracer.setAttribute('d', 'M1000 700 L' + hx + ' ' + hy);
      play(tracer, [{ strokeDashoffset: 1, opacity: 1 }, { strokeDashoffset: 0, opacity: 1, offset: 0.6 }, { strokeDashoffset: 0, opacity: 0 }], { duration: 260, easing: 'ease-in' });
      spark.setAttribute('transform', 'translate(' + hx + ' ' + hy + ')');
      play(spark, [{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.8)', opacity: 0 }], { duration: 380, delay: 150, easing: 'ease-out' });
      play(box, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });

      var start = 220;
      bomb.style.transformOrigin = fall.bomb.origin;
      play(bomb, fall.bomb.frames, { duration: fall.duration, delay: start, easing: fall.bomb.easing });
      if (fall.ped) {
        ped.style.transformOrigin = fall.ped.origin;
        play(ped, fall.ped.frames, { duration: fall.duration, delay: start, easing: fall.ped.easing });
      }
      at(start + fall.duration, function () {
        play(box, [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        detonate(fall.ground);
      });
    }

    function reset() {
      if (sec.dataset.state === 'armed') return;
      timers.forEach(clearTimeout); timers = [];
      running.forEach(function (a) { a.cancel(); }); running = [];
      sec.classList.remove('is-idle', 'is-emp');
      bomb.style.opacity = ''; ped.style.opacity = '';
      setAp(AP_BEFORE);
      sec.dataset.state = 'armed';
      if (!reduced) {
        play(bomb, [{ opacity: 0, filter: 'brightness(3)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 500, easing: 'ease-out', fill: 'none' });
        play(ped, [{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: 'ease-out', fill: 'none' });
      }
      var b = sec.querySelector('[data-pick][aria-pressed="true"]');
      if (b) b.focus({ preventScroll: true });
    }

    picks.forEach(function (b) {
      b.addEventListener('click', function () { fire(b.dataset.pick); });
      b.addEventListener('pointerenter', function () { if (sec.dataset.state === 'armed') { select(b.dataset.pick); if (window.__ficBeep) window.__ficBeep(); } });
      b.addEventListener('focus', function () { if (sec.dataset.state === 'armed') select(b.dataset.pick); });
    });
    qa('[data-fire]').forEach(function (b) { b.addEventListener('click', function () { fire(); }); });
    qa('[data-again]').forEach(function (b) { b.addEventListener('click', reset); });

    sec.__nuke = {
      fire: fire,
      reset: reset,
      step: function (dir) {
        if (sec.dataset.state !== 'armed') return;
        var i = (ORDER.indexOf(sec.dataset.target) + dir + ORDER.length) % ORDER.length;
        select(ORDER[i]);
        var b = sec.querySelector('[data-pick="' + ORDER[i] + '"]');
        if (b) b.focus({ preventScroll: true });
        if (window.__ficBeep) window.__ficBeep();
      }
    };
    setAp(AP_BEFORE);
  }

  sections.forEach(setup);

  function visible() {
    var l = root.dataset.lang === 'en' ? 'en' : 'es';
    var s = document.querySelector('.page[data-l="' + l + '"] .nuke');
    return s && s.__nuke;
  }
  document.addEventListener('keydown', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return;
    if (root.dataset.prefs === 'open') return;
    var n = visible();
    if (!n) return;
    var t = ev.target, onControl = t.closest && t.closest('button, a, input, textarea, select, [contenteditable]');
    if (ev.key === ' ' && !onControl) { ev.preventDefault(); n.fire(); return; }
    if ((ev.key === 'r' || ev.key === 'R') && (!onControl || t.closest('.nuke'))) { n.reset(); return; }
    if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { if (!onControl || t.closest('.nuke__tgt')) { ev.preventDefault(); n.step(1); } return; }
    if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { if (!onControl || t.closest('.nuke__tgt')) { ev.preventDefault(); n.step(-1); } }
  });
})();
