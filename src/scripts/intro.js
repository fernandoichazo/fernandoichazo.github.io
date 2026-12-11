// Intro del Pip-Boy en la portada: calco del script de la vista index.html.
(function () {
  var root = document.documentElement;
  // ---------- Intro del Pip-Boy ----------
  // Anima la escena del marco: el dispositivo sube, se enciende y la cámara se acerca desde el
  // plano general hasta el encuadre permanente (transformación identidad), donde se enciende la
  // pantalla. data-intro="play" mientras corre y "done" al terminar u omitirse.
  var intro = document.querySelector('.intro');
  var camera = document.querySelector('.stage__camera');
  if (root.dataset.boot !== 'run' || !intro || !camera) return;
  // Debe coincidir con la consulta del CSS que muestra .pp-scene y fija --glass-*.
  var PHONE = '(max-width: 720px), (hover: none) and (pointer: coarse) and (orientation: portrait)';
  var scene = camera.querySelector(window.matchMedia(PHONE).matches ? '.pp-scene' : '.pb-scene');
  var q = function (s) { return scene.querySelector(s); };
  var running = [], timers = [], finished = false;
  function play(el, frames, opts) { if (!el) return; opts.fill = 'both'; running.push(el.animate(frames, opts)); }
  function at(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function finish() {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout);
    root.dataset.intro = 'done';
    running.forEach(function (a) { a.cancel(); });
    try { sessionStorage.setItem('fic:booted', '1'); } catch (e) {}
    window.removeEventListener('keydown', onKey, true);
    document.getElementById('main').focus({ preventScroll: true });
  }
  function onKey(ev) { if ([' ', 'Enter', 'Escape'].indexOf(ev.key) > -1) { ev.preventDefault(); ev.stopPropagation(); finish(); } }

  // Plano general: la escena completa cabe en la ventana.
  var box = scene.getBoundingClientRect();
  var s = Math.min(innerWidth / box.width, innerHeight / box.height);
  var x = (innerWidth - box.width * s) / 2 - box.left * s;
  var y = (innerHeight - box.height * s) / 2 - box.top * s;
  // 1.3–2.3 s: acercamiento hasta el marco.
  play(camera, [{ transform: 'translate(' + x + 'px, ' + y + 'px) scale(' + s + ')' }, { transform: 'none' }], { duration: 1000, delay: 1300, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });

  var rig = q('.pb-rig');
  play(rig, [{ transform: getComputedStyle(rig).transform }, { transform: 'none' }], { duration: 700, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
  play(q('.pb-hand'), [{ transform: 'none' }, { transform: 'rotate(-20deg)', offset: 0.45 }, { transform: 'none' }], { duration: 380, delay: 680, easing: 'ease-in-out' });
  play(q('.pb-switch'), [{ transform: 'none' }, { transform: 'scaleY(-1.08)', offset: 0.7 }, { transform: 'scaleY(-1)' }], { duration: 180, delay: 680, easing: 'cubic-bezier(0.5, 0, 0.75, 0)' });
  scene.querySelectorAll('.pb-led').forEach(function (led) {
    play(led, [{ opacity: 0 }, { opacity: 0.6, offset: 0.3 }, { opacity: 0.15, offset: 0.5 }, { opacity: 1 }], { duration: 160, delay: 860 });
  });
  play(q('.pb-beam'), [{ opacity: 0, transform: 'scaleX(0)' }, { opacity: 1, transform: 'scaleX(1)', offset: 0.4 }, { opacity: 0, transform: 'scaleX(1) scaleY(30)' }], { duration: 450, delay: 900, easing: 'ease-out' });
  play(q('.pb-glow'), [{ opacity: 0 }, { opacity: 1 }], { duration: 350, delay: 1100 });
  play(q('.pb-spill'), [{ opacity: 0.25 }, { opacity: 1 }], { duration: 400, delay: 900 });

  root.dataset.intro = 'play';
  at(2300, finish);
  intro.addEventListener('click', finish);
  window.addEventListener('keydown', onKey, true);
})();
