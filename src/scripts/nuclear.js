/*
 * 404 · Objetivo V.A.T.S. en 3D.
 * Bomba, pedestal, suelo y hongo son listas de segmentos 3D proyectados en un canvas 2D,
 * con el mismo motor de alambre de fósforo que la puerta de bóveda (puerta.js): cámara yaw/pitch,
 * perspectiva y brillo por profundidad. El resto de la vista (textos, botones, destello, pulso
 * electromagnético, sonido) sigue en HTML/CSS.
 */
(function () {
  var root = document.documentElement;
  var sections = Array.prototype.slice.call(document.querySelectorAll('.nuke'));
  if (!sections.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ORDER = ['espoleta', 'carcasa', 'soporte'];
  var AP_BEFORE = 72, AP_COST = 25;
  var PHOS = '27, 255, 128', AMBER = '255, 176, 0', TAU = Math.PI * 2;
  var sin = Math.sin, cos = Math.cos, PI = Math.PI;

  /* ---------- Curvas de tiempo ---------- */
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  var EASE = {
    lin: function (x) { return x; },
    in: function (x) { return Math.pow(x, 2.4); },
    out: function (x) { return 1 - Math.pow(1 - x, 2.4); },
    io: function (x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
    expo: function (x) { return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
  };
  function span(t, delay, dur) { return clamp((t - delay) / dur); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  /* Interpola fotogramas {o, ...valores, e}; e es la curva del tramo que llega a ese fotograma. */
  function sample(frames, k, keys) {
    var out = {}, i = 1;
    while (i < frames.length - 1 && frames[i].o < k) i++;
    var a = frames[i - 1], b = frames[i], local = clamp((k - a.o) / ((b.o - a.o) || 1));
    var e = EASE[b.e || 'lin'](local);
    keys.forEach(function (key) { out[key] = lerp(a[key], b[key], e); });
    return out;
  }

  /* ---------- Escena (unidades: suelo en y = 0; la bomba llega a ~3.2) ---------- */
  var BOMB_C = [0, 2.05, 0], BOMB_RX = 0.61, BOMB_RY = 0.86;

  /* Caída de cada objetivo: giro sobre el eje z (grados, positivo = antihorario) alrededor de un pivote. */
  var FALLS = {
    soporte: {
      duration: 1200, pivot: [0, 2.05],
      bomb: [
        { o: 0, tx: 0, ty: 0, r: 0 },
        { o: 0.22, tx: 0, ty: -0.04, r: 1, e: 'io' },
        { o: 0.72, tx: 0, ty: -0.93, r: -3, e: 'in' },
        { o: 0.84, tx: 0, ty: -0.83, r: -1, e: 'out' },
        { o: 1, tx: 0, ty: -0.93, r: 0, e: 'in' }
      ],
      ped: [{ o: 0, s: 1 }, { o: 0.22, s: 0.92, e: 'io' }, { o: 0.7, s: 0.12, e: 'in' }, { o: 1, s: 0.12 }]
    },
    espoleta: {
      duration: 1500, pivot: [0.3, 1.02],
      bomb: [
        { o: 0, tx: 0, ty: 0, r: 0 },
        { o: 0.12, tx: 0, ty: 0, r: 5, e: 'out' },
        { o: 0.45, tx: 0, ty: 0, r: -28, e: 'io' },
        { o: 0.78, tx: 0.2, ty: -0.75, r: -92, e: 'in' },
        { o: 0.88, tx: 0.21, ty: -0.65, r: -86, e: 'out' },
        { o: 1, tx: 0.225, ty: -0.75, r: -90, e: 'in' }
      ]
    },
    carcasa: {
      duration: 1600, pivot: [0, 2.05],
      bomb: [
        { o: 0, tx: 0, ty: 0, r: 0 },
        { o: 0.24, tx: 0.03, ty: 0.52, r: 10, e: 'out' },
        { o: 0.44, tx: 0, ty: 0, r: -6, e: 'in' },
        { o: 0.56, tx: -0.26, ty: 0.16, r: 24, e: 'out' },
        { o: 0.84, tx: -1.4, ty: -1.42, r: 100, e: 'in' },
        { o: 0.92, tx: -1.5, ty: -1.3, r: 95, e: 'out' },
        { o: 1, tx: -1.54, ty: -1.42, r: 98, e: 'in' }
      ]
    }
  };
  /* Punto de cada objetivo sobre su pieza, en reposo. */
  var TARGETS = {
    espoleta: { p: [0, 2.98, 0], on: 'bomb' },
    carcasa: { p: [-0.48, 2.05, 0.37], on: 'bomb' },
    soporte: { p: [0.3, 0.42, 0.49], on: 'ped' }
  };

  /* ---------- Geometría ---------- */
  function seg(out, a, b, w) { out.push([a[0], a[1], a[2], b[0], b[1], b[2], w]); }
  function strip(out, pts, w, closed) {
    for (var i = 1; i < pts.length; i++) seg(out, pts[i - 1], pts[i], w);
    if (closed) seg(out, pts[pts.length - 1], pts[0], w);
  }
  function ring(cx, cy, cz, r, n, wob) {
    var pts = [];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * TAU, rr = r * (wob ? wob(a) : 1);
      pts.push([cx + cos(a) * rr, cy, cz + sin(a) * rr]);
    }
    return pts;
  }

  var BOMB = [], PED = [], GROUND = [];
  (function () {
    var cy = BOMB_C[1], i, k, n = 28;
    /* Cuerpo: elipsoide de revolución con paralelos (dos bandas marcadas) y meridianos. */
    for (k = 1; k < 10; k++) {
      var v = -PI / 2 + (k / 10) * PI, y = cy + sin(v) * BOMB_RY, r = cos(v) * BOMB_RX;
      strip(BOMB, ring(0, y, 0, r, n), k === 7 || k === 8 ? 1 : 0.6, true);
    }
    for (i = 0; i < 12; i++) {
      var a = (i / 12) * TAU, mer = [];
      for (k = 0; k <= 16; k++) {
        var vv = -PI / 2 + (k / 16) * PI;
        mer.push([cos(a) * cos(vv) * BOMB_RX, cy + sin(vv) * BOMB_RY, sin(a) * cos(vv) * BOMB_RX]);
      }
      strip(BOMB, mer, 0.45, false);
    }
    /* Cono de cola y aletas en cruz. */
    var tailTop = ring(0, 1.25, 0, 0.22, 12), tailBot = ring(0, 1.02, 0, 0.37, 12);
    strip(BOMB, tailTop, 0.7, true); strip(BOMB, tailBot, 0.9, true);
    for (i = 0; i < 12; i += 3) seg(BOMB, tailTop[i], tailBot[i], 0.6);
    for (i = 0; i < 4; i++) {
      var f = (i / 4) * TAU + PI / 4, c = cos(f), s = sin(f);
      strip(BOMB, [[c * 0.22, 1.25, s * 0.22], [c * 0.58, 1.0, s * 0.58], [c * 0.36, 1.0, s * 0.36]], 0.95, true);
    }
    /* Espoleta: cilindro con tapa y antena. */
    var fTop = ring(0, 3.07, 0, 0.146, 12), fBot = ring(0, 2.88, 0, 0.146, 12);
    strip(BOMB, fTop, 1, true); strip(BOMB, fBot, 0.8, true);
    for (i = 0; i < 12; i += 3) seg(BOMB, fTop[i], fBot[i], 0.8);
    seg(BOMB, [0, 3.07, 0], [0, 3.19, 0], 1);

    /* Pedestal: tronco de pirámide con losa encima y molduras. */
    function box(y0, y1, h0, h1, w) {
      var b = [[-h0, y0, -h0], [h0, y0, -h0], [h0, y0, h0], [-h0, y0, h0]];
      var t = [[-h1, y1, -h1], [h1, y1, -h1], [h1, y1, h1], [-h1, y1, h1]];
      strip(PED, b, w, true); strip(PED, t, w, true);
      for (var j = 0; j < 4; j++) seg(PED, b[j], t[j], w);
    }
    box(0, 0.81, 0.56, 0.44, 1);
    box(0.81, 1.02, 0.52, 0.52, 1);
    [0.3, 0.52].forEach(function (yy) {
      var h = 0.56 - (0.12 * yy) / 0.81;
      strip(PED, [[-h, yy, -h], [h, yy, -h], [h, yy, h], [-h, yy, h]], 0.45, true);
    });

    /* Suelo: cuadrícula en y = 0, troceada para fundirla por distancia. */
    var L = 5, STEP = 0.5, PIECE = 0.25;
    for (var g = -L; g <= L + 1e-6; g += STEP) {
      for (var u = -L; u < L - 1e-6; u += PIECE) {
        seg(GROUND, [g, 0, u], [g, 0, u + PIECE], 0.32);
        seg(GROUND, [u, 0, g], [u + PIECE, 0, g], 0.32);
      }
    }
  })();

  /* Hongo: se construye en cada fotograma porque crece, ondula y gira. */
  function noise(a, b, ph) { return 1 + 0.1 * sin(5 * a + 3 * b + ph) + 0.06 * sin(11 * a - 2 * b - ph * 0.7); }
  function mushroom(out, m, x0) {
    var i, k, ph = m.phase;
    /* Polvo de la base: toro aplastado sobre el suelo. */
    if (m.dust > 0) {
      var R = 0.85 * m.dustX, r = 0.27, cyD = 0.2 * m.dustY;
      for (i = 0; i < 14; i++) {
        var u = (i / 14) * TAU, tube = [];
        for (k = 0; k < 10; k++) {
          var v = (k / 10) * TAU, rr = r * noise(u, v, ph) * m.dustX;
          tube.push([x0 + (R + rr * cos(v)) * cos(u), Math.max(0, cyD + rr * sin(v) * 0.8 * m.dustY), (R + rr * cos(v)) * sin(u)]);
        }
        strip(out, tube, 0.42 * m.dust, true);
      }
      strip(out, ring(x0, cyD + 0.26 * m.dustY, 0, R, 36, function (a) { return noise(a, 1.4, ph); }), 0.8 * m.dust, true);
    }
    /* Tallo: superficie de revolución con meridianos que se retuercen al subir. */
    if (m.stem > 0) {
      var H = 2.2 * m.stem, NS = 9;
      if (m.cap > 0) H = Math.min(H, m.capY - 0.3 * m.capS);
      var prof = function (t) { return 0.16 + 0.22 * Math.pow(1 - t, 4) + 0.08 * Math.pow(t, 3); };
      for (k = 0; k <= NS; k++) {
        (function (t) {
          strip(out, ring(x0, t * H, 0, prof(t), 18, function (a) { return noise(a, t * 4, ph); }), t === 0 ? 0.8 : 0.55, true);
        })(k / NS);
      }
      for (i = 0; i < 10; i++) {
        var line = [];
        for (k = 0; k <= 14; k++) {
          var tt = k / 14, a = (i / 10) * TAU + tt * 1.6 + ph * 0.6, pr = prof(tt);
          line.push([x0 + cos(a) * pr, tt * H, sin(a) * pr]);
        }
        strip(out, line, 0.5, false);
      }
    }
    /* Copa: toro (el remolino) bajo una cúpula, con ondulación de nube. */
    if (m.cap > 0) {
      var sc = m.capS * m.billow, cy = m.capY, RT = 0.62 * sc, rt = 0.4 * sc;
      var torus = function (uu, vv) {
        var q = rt * noise(uu, vv, ph);
        return [x0 + (RT + q * cos(vv)) * cos(uu), cy - 0.08 * sc + q * sin(vv) * 0.9, (RT + q * cos(vv)) * sin(uu)];
      };
      /* Solo la cara exterior del remolino: medio tubo por gajo, sin la parte que mira al tallo. */
      for (i = 0; i < 12; i++) {
        var tubeC = [];
        for (k = 0; k <= 9; k++) tubeC.push(torus((i / 12) * TAU, -PI * 0.5 + (k / 9) * PI * 1.25));
        strip(out, tubeC, 0.55 * m.cap, false);
      }
      [0, -PI / 3, PI / 2].forEach(function (vv, idx) {
        var par = [];
        for (var j = 0; j < 40; j++) par.push(torus((j / 40) * TAU, vv));
        strip(out, par, (idx === 0 ? 1 : 0.6) * m.cap, true);
      });
      /* Cúpula: solo lo que asoma por encima del remolino. */
      [0.75, 1.05, 1.32].forEach(function (dv) {
        var dy = cy + 0.12 * sc + sin(dv) * 0.5 * sc, dr = cos(dv) * 0.78 * sc;
        strip(out, ring(x0, dy, 0, dr, 28, function (a) { return noise(a, dv * 3, ph); }), 0.7 * m.cap, true);
      });
      for (i = 0; i < 6; i++) {
        var ua = (i / 6) * TAU + 0.3, arc = [];
        for (k = 0; k <= 4; k++) {
          var dv2 = 0.5 + (k / 4) * (PI / 2 - 0.5), nn = noise(ua, dv2 * 3, ph);
          arc.push([x0 + cos(ua) * cos(dv2) * 0.78 * sc * nn, cy + 0.12 * sc + sin(dv2) * 0.5 * sc, sin(ua) * cos(dv2) * 0.78 * sc * nn]);
        }
        strip(out, arc, 0.4 * m.cap, false);
      }
    }
    /* Anillo de condensación alrededor del tallo, discontinuo. */
    if (m.collar > 0) {
      var cr = ring(x0, 1.65, 0, 0.8 * m.collarS, 40);
      for (i = 0; i < cr.length; i += 2) seg(out, cr[i], cr[(i + 1) % cr.length], 0.55 * m.collar);
    }
    /* Onda expansiva y quemado en el suelo. */
    if (m.wave > 0) {
      strip(out, ring(x0, 0.01, 0, m.waveR, 56), m.wave, true);
      strip(out, ring(x0, 0.01, 0, m.waveR * 0.86, 56), 0.5 * m.wave, true);
    }
    if (m.scorch > 0) {
      strip(out, ring(x0, 0.005, 0, 1.45, 48, function (a) { return 1 + 0.05 * sin(7 * a); }), 0.35 * m.scorch, true);
      strip(out, ring(x0, 0.005, 0, 1.05, 40, function (a) { return 1 + 0.06 * sin(5 * a + 1); }), 0.25 * m.scorch, true);
    }
    /* Bola de fuego: esfera de alambre; el núcleo luminoso se pinta aparte. */
    if (m.ball > 0) {
      var br = 0.46 * m.ballS;
      for (k = -1; k <= 1; k++) strip(out, ring(x0, m.ballY + (k * br) / 2, 0, br * cos((k * PI) / 6), 20), m.ball, true);
      for (i = 0; i < 6; i++) {
        var ma = (i / 6) * PI, mr = [];
        for (k = 0; k <= 12; k++) { var mv = (k / 12) * TAU; mr.push([x0 + cos(ma) * cos(mv) * br, m.ballY + sin(mv) * br, sin(ma) * cos(mv) * br]); }
        strip(out, mr, 0.8 * m.ball, false);
      }
    }
    /* Escombros: salen despedidos y caen. */
    if (m.debris > 0 && m.debrisDirs) {
      m.debrisDirs.forEach(function (d) {
        var dist = d[3] * m.debrisK, p = [x0 + d[0] * dist, Math.max(0, d[1] * dist - 0.6 * m.debrisK * m.debrisK), d[2] * dist];
        seg(out, p, [p[0] - d[0] * 0.2, Math.max(0, p[1] - d[1] * 0.2), p[2] - d[2] * 0.2], m.debris);
      });
    }
  }

  /* ---------- Sonido ---------- */
  var audio;
  function ctxAudio() {
    if (root.dataset.sound !== 'on') return null;
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); return audio; } catch (e) { return null; }
  }
  function buzz() {
    var a = ctxAudio();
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
    var a = ctxAudio();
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

  /* ---------- Cámara ---------- */
  var LOOK_Y = 1.55, CAM = 9, YAW0 = -0.38, PITCH0 = 0.15, MAX_PITCH = 0.55, MIN_PITCH = 0.02;
  var BUCKETS = 6;

  function setup(sec) {
    var q = function (s) { return sec.querySelector(s); };
    var qa = function (s) { return Array.prototype.slice.call(sec.querySelectorAll(s)); };
    var box = q('.nuke__box'), cv = q('.nuke__canvas'), flash = q('.nuke__flash'), empLayer = q('.nuke__emp');
    var screen = document.getElementById('pantalla');
    var apNum = q('[data-ap]'), picks = qa('[data-pick]');
    var running = [], timers = [];
    var c = {
      ctx: cv.getContext('2d'), w: 0, h: 0, dpr: 1, S: 1,
      yaw: YAW0, pitch: PITCH0, vel: 0, drag: null, lookX: 0,
      fire: null, boom: null, detX: 0, debris: null, bbox: null, hot: {}
    };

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

    /* Estado de la escena en el instante `now`. */
    function pose(now) {
      var st = { bomb: { tx: 0, ty: 0, r: 0 }, pivot: [0, 2.05], ped: 1, solid: true, m: null };
      if (c.fire) {
        var f = FALLS[c.fire.id], k = reduced ? 1 : span(now, c.fire.t + 220, f.duration);
        st.bomb = sample(f.bomb, k, ['tx', 'ty', 'r']);
        st.pivot = f.pivot;
        if (f.ped) st.ped = sample(f.ped, k, ['s']).s;
      }
      if (c.boom !== null) {
        st.solid = false;
        var te = reduced ? 1e9 : now - c.boom, out = EASE.expo;
        var capK = span(te, 160, 2100), ballK = span(te, 0, 1700), dustK = out(span(te, 80, 1500));
        var idle = reduced ? 0 : Math.max(0, te - 2300);
        st.m = {
          phase: reduced ? 0 : te / 1400,
          dust: dustK, dustX: lerp(0.15, 1, dustK), dustY: lerp(0.4, 1, dustK),
          stem: out(span(te, 180, 1900)),
          cap: clamp(capK / 0.12),
          capY: capK < 0.12 ? lerp(0.4, 0.8, capK / 0.12) : lerp(0.8, 2.52, out((capK - 0.12) / 0.88)),
          capS: capK < 0.12 ? lerp(0.25, 0.45, capK / 0.12) : lerp(0.45, 1, out((capK - 0.12) / 0.88)),
          billow: 1 + 0.035 * sin(idle / 1150),
          collar: span(te, 1000, 600) * 0.9, collarS: lerp(0.3, 1, out(span(te, 1000, 1300))),
          wave: 1 - span(te, 0, 1300), waveR: lerp(0.3, 4.4, out(span(te, 0, 1300))),
          scorch: out(span(te, 60, 1400)),
          ball: 1 - clamp((ballK - 0.22) / 0.78),
          ballS: ballK < 0.22 ? lerp(0.15, 1.25, out(ballK / 0.22)) : lerp(1.25, 1.1, (ballK - 0.22) / 0.78),
          ballY: ballK < 0.22 ? lerp(0.13, 0.4, ballK / 0.22) : lerp(0.4, 2.38, out((ballK - 0.22) / 0.78)),
          debris: 1 - span(te, 0, 1100), debrisK: out(span(te, 0, 1100)), debrisDirs: c.debris
        };
      }
      return st;
    }
    function bombXf(st, p) {
      var a = (st.bomb.r * PI) / 180, px = p[0] - st.pivot[0], py = p[1] - st.pivot[1];
      return [st.pivot[0] + px * cos(a) - py * sin(a) + st.bomb.tx, st.pivot[1] + px * sin(a) + py * cos(a) + st.bomb.ty, p[2]];
    }
    function pedXf(st, p) { return [p[0], p[1] * st.ped, p[2]]; }

    var V = [0, 0, 0];
    function proj(x, y, z) {
      x -= c.lookX; y -= LOOK_Y;
      var cy = cos(c.yaw), sy = sin(c.yaw), cp = cos(c.pitch), sp = sin(c.pitch);
      var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      var y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      var f = CAM / (CAM - z2);
      V[0] = c.w / 2 + x1 * f * c.S; V[1] = c.h * 0.5 - y1 * f * c.S; V[2] = z2;
      return f;
    }

    var paths = [];
    function draw(now) {
      var ctx = c.ctx, w = c.w, h = c.h, i, s, b;
      ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      c.S = h / 4.05;
      var crt = root.dataset.crt === 'on', st = pose(now);
      for (b = 0; b < BUCKETS; b++) paths[b] = [];
      var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9, track = false;
      function put(a0, a1, a2, b0, b1, b2, wgt) {
        if (wgt <= 0.01) return;
        proj(a0, a1, a2); var ax = V[0], ay = V[1], az = V[2];
        proj(b0, b1, b2); var bx = V[0], by = V[1], bz = V[2];
        if (track) {
          if (ax < minX) minX = ax; if (ax > maxX) maxX = ax;
          if (ay < minY) minY = ay; if (ay > maxY) maxY = ay;
        }
        var depth = clamp(((az + bz) / 2 + 2.2) / 4.4);
        var lvl = Math.min(BUCKETS - 1, Math.floor(wgt * (0.3 + 0.7 * depth) * BUCKETS));
        paths[lvl].push(ax, ay, bx, by);
      }
      /* Suelo, fundido con la distancia al centro de la escena. */
      for (i = 0; i < GROUND.length; i++) {
        s = GROUND[i];
        var mx = (s[0] + s[3]) / 2 - c.lookX, mz = (s[2] + s[5]) / 2, fade = clamp(1 - Math.sqrt(mx * mx + mz * mz * 2.2) / 4.4);
        if (fade > 0) put(s[0], s[1], s[2], s[3], s[4], s[5], s[6] * fade);
      }
      if (st.solid) {
        track = true;
        for (i = 0; i < PED.length; i++) {
          s = PED[i];
          var pa = pedXf(st, s), pb = pedXf(st, [s[3], s[4], s[5]]);
          put(pa[0], pa[1], pa[2], pb[0], pb[1], pb[2], s[6]);
        }
        for (i = 0; i < BOMB.length; i++) {
          s = BOMB[i];
          var ba = bombXf(st, s), bb = bombXf(st, [s[3], s[4], s[5]]);
          put(ba[0], ba[1], ba[2], bb[0], bb[1], bb[2], s[6]);
        }
        track = false;
        c.bbox = [minX, minY, maxX, maxY];
      } else c.bbox = null;
      if (st.m) {
        var MS = [];
        mushroom(MS, st.m, c.detX);
        for (i = 0; i < MS.length; i++) { s = MS[i]; put(s[0], s[1], s[2], s[3], s[4], s[5], s[6]); }
      }

      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      var lw = Math.max(1, c.S * 0.012);
      for (b = 0; b < BUCKETS; b++) {
        var P = paths[b];
        if (!P.length) continue;
        var alpha = 0.12 + (b / (BUCKETS - 1)) * 0.88;
        if (crt && b >= BUCKETS - 2) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.6)'; ctx.shadowBlur = 6; } else ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(' + PHOS + ', ' + alpha.toFixed(3) + ')';
        ctx.lineWidth = b >= BUCKETS - 2 ? lw * 1.4 : lw;
        ctx.beginPath();
        for (i = 0; i < P.length; i += 4) { ctx.moveTo(P[i], P[i + 1]); ctx.lineTo(P[i + 2], P[i + 3]); }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;

      /* Bola de fuego: núcleo luminoso. */
      if (st.m && st.m.ball > 0) {
        var bf = proj(c.detX, st.m.ballY, 0), br = 0.46 * st.m.ballS * bf * c.S * 1.15;
        var g = ctx.createRadialGradient(V[0], V[1], 0, V[0], V[1], br);
        g.addColorStop(0, 'rgba(234, 255, 243, ' + (0.95 * st.m.ball).toFixed(3) + ')');
        g.addColorStop(0.45, 'rgba(' + PHOS + ', ' + (0.7 * st.m.ball).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + PHOS + ', 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(V[0], V[1], br, 0, TAU); ctx.fill();
      }

      if (st.solid) {
        /* Rótulo 404 en la cara de la bomba que mira al espectador, y piloto de la antena. */
        var fx = -sin(c.yaw) * BOMB_RX * 0.97, fz = cos(c.yaw) * BOMB_RX * 0.97;
        var lp = bombXf(st, [fx, 1.92, fz]), lf = proj(lp[0], lp[1], lp[2]);
        ctx.save();
        ctx.translate(V[0], V[1]); ctx.rotate((-st.bomb.r * PI) / 180);
        ctx.font = Math.round(0.3 * lf * c.S) + "px 'Cutive Mono', ui-monospace, monospace";
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgb(' + PHOS + ')';
        if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.6)'; ctx.shadowBlur = 8; }
        ctx.fillText('404', 0, 0);
        ctx.restore();
        var on = sec.dataset.state !== 'armed' || reduced || Math.floor(now / 550) % 2 === 0;
        var ap = bombXf(st, [0, 3.25, 0]), af = proj(ap[0], ap[1], ap[2]);
        ctx.fillStyle = 'rgba(' + PHOS + ', ' + (on ? 1 : 0.25) + ')';
        ctx.beginPath(); ctx.arc(V[0], V[1], Math.max(2.5, 0.055 * af * c.S), 0, TAU); ctx.fill();
      }

      /* Mira V.A.T.S.: líneas guía, retícula y etiquetas que siguen a su pieza. */
      if (sec.dataset.state === 'armed') {
        picks.forEach(function (btn) {
          var id = btn.dataset.pick, tg = TARGETS[id];
          var tp = tg.on === 'bomb' ? bombXf(st, tg.p) : pedXf(st, tg.p);
          proj(tp[0], tp[1], tp[2]);
          var px = V[0], py = V[1], sel = sec.dataset.target === id, top = Math.round(py);
          if (c.hot[id] !== top) { btn.style.top = top + 'px'; c.hot[id] = top; }
          var right = id === 'soporte', edge = right ? btn.offsetLeft : btn.offsetLeft + btn.offsetWidth;
          ctx.strokeStyle = 'rgba(' + AMBER + ', ' + (sel ? 1 : 0.5) + ')';
          ctx.lineWidth = sel ? 1.6 : 1.2;
          ctx.beginPath(); ctx.moveTo(edge, top); ctx.lineTo(px + (right ? 14 : -14), py); ctx.stroke();
          if (sel) {
            var rr = Math.max(10, c.S * 0.07);
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(px, py, rr, 0, TAU);
            ctx.moveTo(px, py - rr * 1.6); ctx.lineTo(px, py - rr * 0.6); ctx.moveTo(px, py + rr * 0.6); ctx.lineTo(px, py + rr * 1.6);
            ctx.moveTo(px - rr * 1.6, py); ctx.lineTo(px - rr * 0.6, py); ctx.moveTo(px + rr * 0.6, py); ctx.lineTo(px + rr * 1.6, py);
            ctx.stroke();
          }
        });
      }

      /* Trazador del disparo y chispa del impacto. */
      if (c.fire && !reduced) {
        var tf = now - c.fire.t;
        if (tf < 300) {
          var k1 = clamp(tf / 160), fade1 = 1 - clamp((tf - 160) / 140);
          ctx.strokeStyle = 'rgba(234, 255, 243, ' + fade1.toFixed(3) + ')'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(w, h + 20); ctx.lineTo(w + (c.fire.x - w) * k1, h + 20 + (c.fire.y - h - 20) * k1); ctx.stroke();
        }
        if (tf > 150 && tf < 530) {
          var k2 = (tf - 150) / 380, sz = c.S * 0.12 * (0.4 + k2 * 1.4);
          ctx.strokeStyle = 'rgba(234, 255, 243, ' + (1 - k2).toFixed(3) + ')'; ctx.lineWidth = 3;
          ctx.beginPath();
          for (i = 0; i < 8; i++) {
            var aa = (i / 8) * TAU;
            ctx.moveTo(c.fire.x + cos(aa) * sz * 0.35, c.fire.y + sin(aa) * sz * 0.35);
            ctx.lineTo(c.fire.x + cos(aa) * sz, c.fire.y + sin(aa) * sz);
          }
          ctx.stroke();
        }
      }
    }

    function fit() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), bw = cv.offsetWidth, bh = cv.offsetHeight;
      if (!bw || !bh) { c.w = 0; return; }
      if (bw !== c.w || bh !== c.h || dpr !== c.dpr) {
        c.w = bw; c.h = bh; c.dpr = dpr;
        cv.width = Math.round(bw * dpr); cv.height = Math.round(bh * dpr);
      }
    }

    var t0 = performance.now();
    function tick(dt, now) {
      /* Tras la detonación la cámara se desplaza hasta centrar el hongo. */
      var goal = c.boom !== null ? c.detX * 0.85 : 0;
      c.lookX += (goal - c.lookX) * (reduced ? 1 : Math.min(1, dt / 700));
      if (c.drag) return;
      c.yaw += c.vel * dt;
      c.vel *= Math.pow(0.996, dt);
      if (Math.abs(c.vel) < 0.00002) {
        var sway = reduced ? 0 : 0.16 * sin((now - t0) / 5200);
        c.yaw += (YAW0 + sway - c.yaw) * Math.min(1, dt / 2400);
        c.pitch += (PITCH0 - c.pitch) * Math.min(1, dt / 2400);
      }
    }
    function busy(now) {
      return !!c.drag || (c.fire && c.boom === null) || (c.boom !== null && now - c.boom < 3200);
    }

    function detonate() {
      var st = pose(performance.now());
      c.detX = bombXf(st, BOMB_C)[0];
      c.debris = [];
      for (var i = 0; i < 14; i++) {
        var az = Math.random() * TAU, el = 0.15 + Math.random() * 1.05;
        c.debris.push([cos(az) * cos(el), sin(el), sin(az) * cos(el), 1.4 + Math.random() * 1.9]);
      }
      c.boom = performance.now();
      proj(c.detX, 0, 0);
      sec.style.setProperty('--fx', ((V[0] / (c.w || 1)) * 100).toFixed(1) + '%');
      sec.dataset.state = 'done';
      boom();
      if (reduced) return;
      play(flash, [{ opacity: 0 }, { opacity: 0.9, offset: 0.08 }, { opacity: 0 }], { duration: 900, easing: 'ease-out' });
      play(box, [
        { transform: 'translate(0, 0)' }, { transform: 'translate(-6px, 4px)' }, { transform: 'translate(5px, -3px)' },
        { transform: 'translate(-3px, 2px)' }, { transform: 'translate(2px, -1px)' }, { transform: 'translate(0, 0)' }
      ], { duration: 520, easing: 'linear', fill: 'none' });
      at(650, emp);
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
      var now = performance.now(), st = pose(now), tg = TARGETS[id];
      var tp = tg.on === 'bomb' ? bombXf(st, tg.p) : pedXf(st, tg.p);
      proj(tp[0], tp[1], tp[2]);
      c.fire = { id: id, t: now, x: V[0], y: V[1] };
      sec.dataset.state = 'firing';
      setAp(AP_BEFORE - AP_COST);
      shot();
      if (reduced) { detonate(); return; }
      play(box, [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: 900, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
      at(220 + fall.duration, function () {
        play(box, [{ transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        detonate();
      });
    }

    function reset() {
      if (sec.dataset.state === 'armed') return;
      timers.forEach(clearTimeout); timers = [];
      running.forEach(function (a) { a.cancel(); }); running = [];
      sec.classList.remove('is-emp');
      c.fire = null; c.boom = null; c.debris = null; c.hot = {};
      setAp(AP_BEFORE);
      sec.dataset.state = 'armed';
      if (!reduced) play(cv, [{ opacity: 0, filter: 'brightness(3)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 500, easing: 'ease-out', fill: 'none' });
      var b = sec.querySelector('[data-pick][aria-pressed="true"]');
      if (b) b.focus({ preventScroll: true });
    }

    /* Arrastrar gira la cámara; un toque sobre la bomba dispara al objetivo elegido. */
    function overBomb(ev) {
      if (!c.bbox || sec.dataset.state !== 'armed') return false;
      var r = cv.getBoundingClientRect(), sx = c.w / (r.width || 1), sy = c.h / (r.height || 1);
      var x = (ev.clientX - r.left) * sx, y = (ev.clientY - r.top) * sy, pad = 12;
      return x > c.bbox[0] - pad && x < c.bbox[2] + pad && y > c.bbox[1] - pad && y < c.bbox[3] + pad;
    }
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      c.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t: performance.now(), v: 0, moved: false };
    });
    cv.addEventListener('pointermove', function (ev) {
      var d = c.drag;
      if (!d || ev.pointerId !== d.id) { cv.classList.toggle('is-over', overBomb(ev)); return; }
      if (!d.moved && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) > 5) { d.moved = true; cv.classList.add('is-dragging'); }
      if (!d.moved) return;
      var now = performance.now(), k = 3 / Math.max(160, Math.min(c.w, c.h));
      var dyaw = (ev.clientX - d.x) * k;
      c.yaw += dyaw;
      c.pitch = Math.max(MIN_PITCH, Math.min(MAX_PITCH, c.pitch + (ev.clientY - d.y) * k));
      d.v = d.v * 0.5 + (dyaw / Math.max(1, now - d.t)) * 0.5;
      d.x = ev.clientX; d.y = ev.clientY; d.t = now;
    });
    function end(ev) {
      var d = c.drag;
      if (!d || ev.pointerId !== d.id) return;
      if (!d.moved && ev.type === 'pointerup' && overBomb(ev)) fire();
      else if (d.moved) c.vel = performance.now() - d.t > 80 ? 0 : Math.max(-0.008, Math.min(0.008, d.v));
      c.drag = null;
      cv.classList.remove('is-dragging');
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);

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
      },
      frame: function (dt, now, paintIdle) {
        tick(dt, now);
        if (!cv.getClientRects().length) return;
        if (!(paintIdle || busy(now))) return;
        fit();
        if (c.w) draw(now);
      }
    };
    setAp(AP_BEFORE);
  }

  sections.forEach(setup);

  /* Un solo bucle: 60 fps durante el disparo y la explosión, ~30 fps en reposo; nada con la pestaña oculta. */
  var prev = performance.now(), last = 0;
  function frame(now) {
    var dt = Math.min(now - prev, 100); prev = now;
    var idle = now - last > 32;
    if (idle) last = now;
    if (!document.hidden) sections.forEach(function (s) { s.__nuke.frame(dt, now, idle); });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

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
