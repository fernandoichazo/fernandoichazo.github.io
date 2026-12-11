// Holo-Lock de certificaciones: la puerta de engranaje de la bóveda en alambre de fósforo.
(function () {
  // Esquema 3D en perspectiva dibujado en canvas, con la misma voz que el GeoScope de la portada:
  // anillo graduado que gira despacio, líneas lejanas atenuadas y halo con el CRT encendido.
  // - Clic, Enter o Espacio: la puerta sale del marco y rueda hacia la derecha (y vuelve).
  // - Arrastrar con el botón presionado: gira la vista, con inercia al soltar.
  // Solo se anima mientras se ve el apartado de certificaciones (data-view="3").
  var root = document.documentElement;
  var figures = Array.prototype.slice.call(document.querySelectorAll('.vdoor'));
  if (!figures.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PHOS = '27, 255, 128', TAU = Math.PI * 2;
  var sin = Math.sin, cos = Math.cos;

  // ---------- Geometría (radio de la puerta = 1; y hacia arriba, z hacia quien mira) ----------
  // Cada pieza es una lista de segmentos [x1, y1, z1, x2, y2, z2, peso]; peso 1 = trazo principal.
  var TEETH = 10, STEP = TAU / TEETH, R_IN = 0.9, R_OUT = 1;

  // Perfil de engranaje: dientes trapezoidales (valle, flanco, punta, flanco).
  function cogProfile(scale) {
    var pts = [];
    for (var k = 0; k < TEETH; k++) {
      var a = k * STEP;
      [[0, R_IN], [0.2, R_IN], [0.3, R_OUT], [0.7, R_OUT], [0.8, R_IN]].forEach(function (v) {
        var ang = a + v[0] * STEP, r = v[1] * scale;
        pts.push([cos(ang) * r, sin(ang) * r]);
      });
    }
    return pts;
  }
  function circle(r, n, z, cx, cy) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = (i / n) * TAU; pts.push([(cx || 0) + cos(a) * r, (cy || 0) + sin(a) * r, z]); }
    return pts;
  }
  function loop(out, pts, z, w) {
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length];
      out.push([a[0], a[1], a.length > 2 ? a[2] : z, b[0], b[1], b.length > 2 ? b[2] : z, w]);
    }
  }
  function seg(out, a, b, w) { out.push([a[0], a[1], a[2], b[0], b[1], b[2], w]); }

  // Puerta: cara delantera en z = 0, trasera en z = -DEPTH.
  var DEPTH = 0.38, DOOR = [];
  (function () {
    var prof = cogProfile(1);
    loop(DOOR, prof, 0, 1);
    loop(DOOR, prof, -DEPTH, 0.45);
    prof.forEach(function (p, i) { if (i % 5 !== 0) seg(DOOR, [p[0], p[1], 0], [p[0], p[1], -DEPTH], 0.45); });
    loop(DOOR, circle(0.8, 72, 0), 0, 1);            // aro de la cara
    loop(DOOR, circle(0.76, 72, 0.025), 0, 0.5);
    loop(DOOR, circle(0.5, 56, 0.04), 0, 0.8);       // placa interior
    loop(DOOR, circle(0.17, 28, 0.08), 0, 1);        // cubo
    loop(DOOR, circle(0.08, 16, 0.1), 0, 0.6);
    seg(DOOR, [0, 0.17, 0.08], [0, 0.17, 0.04], 0.5); // canto del cubo
    for (var i = 0; i < 4; i++) {                    // travesaños del cubo a la placa
      var a = (i / 4) * TAU + Math.PI / 4;
      seg(DOOR, [cos(a) * 0.17, sin(a) * 0.17, 0.08], [cos(a) * 0.5, sin(a) * 0.5, 0.04], 0.8);
    }
    for (var b = 0; b < 10; b++) {                   // pernos entre el aro y la placa
      var ab = (b / 10) * TAU + STEP / 2;
      loop(DOOR, circle(0.035, 8, 0.03, cos(ab) * 0.65, sin(ab) * 0.65), 0, 0.7);
    }
    loop(DOOR, circle(0.8, 72, -DEPTH), 0, 0.3);     // aro trasero
  })();

  // Marco: pared cuadrada con el hueco dentado y el túnel hacia atrás.
  var WALL = [], HALF = 1.45, TUNNEL = 0.75;
  (function () {
    var sq = [[-HALF, -HALF, 0], [HALF, -HALF, 0], [HALF, HALF, 0], [-HALF, HALF, 0]];
    loop(WALL, sq, 0, 0.7);
    loop(WALL, sq.map(function (p) { return [p[0] * 0.94, p[1] * 0.94, 0]; }), 0, 0.35);
    var hole = cogProfile(1.04);
    loop(WALL, hole, 0, 0.85);
    loop(WALL, circle(1.04, 72, -TUNNEL), 0, 0.3);
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * TAU;
      seg(WALL, [cos(a) * 1.04, sin(a) * 1.04, 0], [cos(a) * 1.04, sin(a) * 1.04, -TUNNEL], 0.25);
    }
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { // pernos de las esquinas
      loop(WALL, circle(0.05, 10, 0, c[0] * (HALF - 0.16), c[1] * (HALF - 0.16)), 0, 0.5);
    });
    // Soporte del brazo, a la derecha del hueco.
    loop(WALL, [[1.12, -0.22, 0], [1.34, -0.22, 0], [1.34, 0.22, 0], [1.12, 0.22, 0]], 0, 0.7);
  })();

  // ---------- Estado ----------
  var PULL = 0.62, ROLL = 2.35, DUR = 2600;          // salida, desplazamiento lateral, duración (ms)
  var YAW0 = -0.42, PITCH0 = -0.12;
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  var states = figures.map(function (fig) {
    var cv = fig.querySelector('.vdoor__canvas');
    return {
      fig: fig, cv: cv, ctx: cv.getContext('2d'), text: fig.querySelector('.vdoor__text'),
      w: 0, h: 0, dpr: 1, open: false, p: 0, yaw: YAW0, pitch: PITCH0, vel: 0, drag: null,
    };
  });

  // ---------- Proyección ----------
  var V = [0, 0, 0];
  function view(c, x, y, z, cx) {
    x -= cx; z += 0.2;
    var cy = cos(c.yaw), sy = sin(c.yaw), cp = cos(c.pitch), sp = sin(c.pitch);
    var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    V[0] = x1; V[1] = y * cp - z1 * sp; V[2] = y * sp + z1 * cp;
  }
  var CAM = 7;

  // Trazos agrupados por intensidad para no cambiar de estilo en cada segmento.
  var BUCKETS = 6, paths = [];
  function draw(c, t) {
    var ctx = c.ctx, w = c.w, h = c.h;
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var pull = ease(c.p / 0.3), roll = ease((c.p - 0.3) / 0.7);
    var dx = ROLL * roll, dz = PULL * pull, spin = -dx;  // rueda sin deslizar: giro = −avance / radio
    var cx = dx * 0.5;
    var S = Math.min(w / (3.5 + dx * 0.95), h / 3.6);
    if (S < 10) return;
    var crt = root.dataset.crt === 'on';
    ctx.save();
    ctx.translate(w / 2, h / 2);

    // Anillo graduado, como el del GeoScope.
    var Rd = Math.min(w, h) * 0.46, dial = -(t / 90000) * TAU;
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.26)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (var k = 0; k < 72; k++) {
      var a = dial + (k / 72) * TAU, r2 = Rd * (k % 18 === 0 ? 1.06 : 1.03);
      ctx.moveTo(cos(a) * Rd, sin(a) * Rd); ctx.lineTo(cos(a) * r2, sin(a) * r2);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.12)';
    ctx.beginPath(); ctx.arc(0, 0, Rd * 0.97, 0, TAU); ctx.stroke();

    for (var b = 0; b < BUCKETS; b++) paths[b] = [];
    function put(x1, y1, z1, x2, y2, z2, wgt) {
      view(c, x1, y1, z1, cx); var ax = V[0], ay = V[1], az = V[2];
      view(c, x2, y2, z2, cx); var bx = V[0], by = V[1], bz = V[2];
      var fa = CAM / (CAM - az), fb = CAM / (CAM - bz);
      var depth = Math.max(0, Math.min(1, ((az + bz) / 2 + 1.6) / 3.2)); // 0 lejos, 1 cerca
      var lvl = Math.min(BUCKETS - 1, Math.floor(wgt * (0.3 + 0.7 * depth) * BUCKETS));
      paths[lvl].push(ax * fa * S, -ay * fa * S, bx * fb * S, -by * fb * S);
    }
    var i, s;
    for (i = 0; i < WALL.length; i++) { s = WALL[i]; put(s[0], s[1], s[2], s[3], s[4], s[5], s[6]); }
    // Puerta: giro sobre su eje, luego salida (z) y rodada (x).
    var cs = cos(spin), ss = sin(spin), DZ = -0.02 + dz;
    for (i = 0; i < DOOR.length; i++) {
      s = DOOR[i];
      put(s[0] * cs - s[1] * ss + dx, s[0] * ss + s[1] * cs, s[2] + DZ,
          s[3] * cs - s[4] * ss + dx, s[3] * ss + s[4] * cs, s[5] + DZ, s[6]);
    }
    // Brazo hidráulico: del soporte al cubo, con un codo.
    var hub = [dx, 0, 0.08 + DZ], mount = [1.23, 0, 0], elbow = [(mount[0] + hub[0]) / 2, 0.32 * pull, (mount[2] + hub[2]) / 2 + 0.25 * pull];
    if (pull > 0.05) {                               // plegado tras la puerta mientras está cerrada
      var aw = 0.9 * Math.min(1, pull * 1.5);
      put(mount[0], mount[1] + 0.06, mount[2], elbow[0], elbow[1] + 0.06, elbow[2], aw);
      put(mount[0], mount[1] - 0.06, mount[2], elbow[0], elbow[1] - 0.06, elbow[2], aw);
      put(elbow[0], elbow[1], elbow[2], hub[0], hub[1], hub[2], aw);
    }

    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (b = 0; b < BUCKETS; b++) {
      var P = paths[b];
      if (!P.length) continue;
      var alpha = 0.12 + (b / (BUCKETS - 1)) * 0.88;
      if (crt && b >= BUCKETS - 2) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.6)'; ctx.shadowBlur = 6; } else ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(' + PHOS + ', ' + alpha.toFixed(3) + ')';
      ctx.lineWidth = b >= BUCKETS - 2 ? Math.max(1, S * 0.011) : 1;
      ctx.beginPath();
      for (i = 0; i < P.length; i += 4) { ctx.moveTo(P[i], P[i + 1]); ctx.lineTo(P[i + 2], P[i + 3]); }
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Barrido de escaneo sobre el holograma.
    if (!reduced) {
      var top = -h / 2, span = h * 1.3, y = top + ((t % 6000) / 6000) * span;
      var g = ctx.createLinearGradient(0, y - h * 0.18, 0, y);
      g.addColorStop(0, 'rgba(' + PHOS + ', 0)'); g.addColorStop(0.9, 'rgba(' + PHOS + ', 0.07)'); g.addColorStop(1, 'rgba(' + PHOS + ', 0.22)');
      ctx.fillStyle = g; ctx.fillRect(-w / 2, y - h * 0.18, w, h * 0.18);
    }
    ctx.restore();
  }

  // ---------- Bucle ----------
  function fit(c) {
    var r = c.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) { c.w = 0; return; }
    if (r.width !== c.w || r.height !== c.h || dpr !== c.dpr) {
      c.w = r.width; c.h = r.height; c.dpr = dpr;
      c.cv.width = Math.round(r.width * dpr); c.cv.height = Math.round(r.height * dpr);
    }
  }
  function visible(c) { return root.dataset.view === '3' && c.cv.getClientRects().length > 0; }
  var t0 = performance.now(), prev = t0, last = 0;
  function tick(c, dt, now) {
    var target = c.open ? 1 : 0;
    if (c.p !== target) {
      var step = reduced ? 1 : dt / DUR;
      c.p = target > c.p ? Math.min(1, c.p + step) : Math.max(0, c.p - step);
    }
    if (c.drag) return;
    c.yaw += c.vel * dt;
    c.vel *= Math.pow(0.996, dt);
    if (Math.abs(c.vel) < 0.00002) {               // en reposo: vaivén suave alrededor del ángulo base
      var sway = reduced ? 0 : 0.18 * sin((now - t0) / 5200);
      c.yaw += (YAW0 + sway - c.yaw) * Math.min(1, dt / 2400);
      c.pitch += (PITCH0 - c.pitch) * Math.min(1, dt / 2400);
    }
  }
  function frame(now) {
    var dt = Math.min(now - prev, 100); prev = now;
    var paint = !document.hidden && now - last > 32;
    if (paint) last = now;
    states.forEach(function (c) {
      tick(c, dt, now);
      if (visible(c) && (paint || c.drag)) { fit(c); if (c.w) draw(c, now - t0); }
    });
    requestAnimationFrame(frame);
  }

  // ---------- Interacción ----------
  function toggle(c) {
    c.open = !c.open;
    var d = c.fig.dataset;
    c.cv.setAttribute('aria-pressed', String(c.open));
    c.cv.setAttribute('aria-label', c.open ? d.cerrar : d.abrir);
    c.text.textContent = c.open ? d.abierta : d.cerrada;
    c.fig.classList.toggle('is-open', c.open);
  }
  var MAX_PITCH = 1.1;
  states.forEach(function (c) {
    var cv = c.cv;
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      c.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, t: performance.now(), v: 0, moved: false };
    });
    cv.addEventListener('pointermove', function (ev) {
      var d = c.drag;
      if (!d || ev.pointerId !== d.id) return;
      if (!d.moved && Math.hypot(ev.clientX - d.x0, ev.clientY - d.y0) > 5) { d.moved = true; cv.classList.add('is-dragging'); }
      if (!d.moved) return;
      var now = performance.now(), k = 3 / Math.max(120, Math.min(c.w, c.h));
      var dyaw = (ev.clientX - d.x) * k;
      c.yaw += dyaw;
      c.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, c.pitch - (ev.clientY - d.y) * k));
      d.v = d.v * 0.5 + (dyaw / Math.max(1, now - d.t)) * 0.5;
      d.x = ev.clientX; d.y = ev.clientY; d.t = now;
    });
    function end(ev) {
      var d = c.drag;
      if (!d || ev.pointerId !== d.id) return;
      if (!d.moved && ev.type === 'pointerup') toggle(c);
      else c.vel = performance.now() - d.t > 80 ? 0 : Math.max(-0.01, Math.min(0.01, d.v));
      c.drag = null;
      cv.classList.remove('is-dragging');
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);
    cv.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); toggle(c); }
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); c.vel = 0; c.yaw += ev.key === 'ArrowLeft' ? -0.2 : 0.2; }
    });
  });
  requestAnimationFrame(frame);
})();
