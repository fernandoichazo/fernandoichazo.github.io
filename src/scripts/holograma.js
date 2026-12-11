// Holograma del operador (perfil): calco del script de la vista perfil.html.
(function () {
  // ---------- Holograma del caminante ----------
  // Figura genérica en alambre de fósforo: capucha, capa larga gastada, botas y un rifle viejo
  // apoyado en el suelo como bastón, con las manos sobre la boca del caño. Se proyecta en
  // perspectiva sobre un emisor: gira sobre sí misma, las líneas lejanas se atenúan, la capa se
  // mueve con el viento y flota polvo en el haz. Se puede girar arrastrando, con inercia al soltar.
  var root = document.documentElement;
  var canvases = Array.prototype.slice.call(document.querySelectorAll('.holo__canvas'));
  if (!canvases.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PHOS = '27, 255, 128', TAU = Math.PI * 2;
  var sin = Math.sin, cos = Math.cos;

  // --- Malla: líneas y caras 3D (y hacia arriba, z hacia quien mira) ---
  // Una malla es { l: líneas, q: caras }. Las líneas llevan un tipo de trazo (b normal, h resaltado)
  // y, si están sobre una superficie, la normal de cada punto. Las caras (cuadriláteros) llevan la
  // normal y el material: se rellenan con la luz de una lámpara y tapan lo que queda detrás.
  function wear(a, b) { var x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function mesh() { return { l: [], q: [] }; }
  // Polilínea; con cut > 0 se corta en tramos (desgaste) según un ruido fijo.
  function poly(m, pts, ns, k, seed, cut, two) {
    if (!cut) { m.l.push({ p: pts, n: ns, k: k, two: two }); return; }
    var cp = [pts[0]], cn = ns ? [ns[0]] : null;
    for (var i = 1; i < pts.length; i++) {
      if (wear(i, seed) < cut) { if (cp.length > 1) m.l.push({ p: cp, n: cn, k: k, two: two }); cp = [pts[i]]; cn = ns ? [ns[i]] : null; }
      else { cp.push(pts[i]); if (cn) cn.push(ns[i]); }
    }
    if (cp.length > 1) m.l.push({ p: cp, n: cn, k: k, two: two });
  }
  function line(m, a, b, k) { m.l.push({ p: [a, b], n: null, k: k }); }
  function quad(m, a, b, c, d, n, mat, two) { m.q.push({ p: [a, b, c, d], n: n, mat: mat, two: two }); }
  // Curva suave entre puntos (Catmull-Rom), para costuras y bordes que no sean rectos.
  function curve(P, per) {
    var out = [];
    for (var i = 0; i < P.length - 1; i++) {
      var p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || P[i + 1];
      for (var j = 0; j < per; j++) {
        var t = j / per, t2 = t * t, t3 = t2 * t, o = [];
        for (var c = 0; c < p1.length; c++) o.push(0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * t + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * t2 + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * t3));
        out.push(o);
      }
    }
    out.push(P[P.length - 1].slice());
    return out;
  }
  // Secciones intermedias suaves entre las dadas: las generatrices salen curvas, no quebradas.
  var KEYS5 = ['y', 'x', 'z', 'rx', 'rz'];
  function smooth(S, per) {
    if (!per || S.length < 2) return S;
    var out = [];
    for (var i = 0; i < S.length - 1; i++) {
      var s0 = S[i - 1] || S[i], s1 = S[i], s2 = S[i + 1], s3 = S[i + 2] || S[i + 1];
      for (var j = 0; j < per; j++) {
        if (j === 0) { out.push(s1); continue; }
        var t = j / per, t2 = t * t, t3 = t2 * t, o = { syn: true };
        KEYS5.forEach(function (k) { o[k] = 0.5 * (2 * s1[k] + (-s0[k] + s2[k]) * t + (2 * s0[k] - 5 * s1[k] + 4 * s2[k] - s3[k]) * t2 + (-s0[k] + 3 * s1[k] - 3 * s2[k] + s3[k]) * t3); });
        out.push(o);
      }
    }
    out.push(S[S.length - 1]);
    return out;
  }

  // Superficie por secciones horizontales {y, x, z, rx, rz}. Opciones: gap(y) media abertura al
  // frente; wob(a, y) arrugas y pliegues (multiplica el radio); drop(a, sec) baja el borde;
  // mer generatrices; mat material de las caras (false: sin caras); two si se ve por dentro.
  function loft(m, S0, k, o) {
    o = o || {};
    var S = smooth(S0, o.sub == null ? 2 : o.sub), N = o.n || 40, M = o.mer == null ? 10 : o.mer, NQ = o.nq || 24;
    function at(sec, f) {
      var g = o.gap ? o.gap(sec.y) : 0, a = g + (TAU - 2 * g) * f, w = o.wob ? o.wob(a, sec.y) : 1;
      var dy = o.drop ? o.drop(a, sec) : 0;
      return { p: [sec.x + sec.rx * w * sin(a), sec.y - dy, sec.z + sec.rz * w * cos(a)], n: [sin(a) * sec.rz, 0, cos(a) * sec.rx] };
    }
    S.forEach(function (sec, i) {
      if (sec.syn || sec.skip) return;
      var pts = [], ns = [];
      for (var q = 0; q <= N; q++) { var r = at(sec, q / N); pts.push(r.p); ns.push(r.n); }
      poly(m, pts, ns, sec.k || k, (o.seed || 0) + i, sec.cut != null ? sec.cut : (o.cut || 0), o.two);
    });
    var closed = !o.gap;
    for (var j = 0; j <= (closed ? M - 1 : M); j++) {
      var f = j / M, pts2 = [], ns2 = [];
      S.forEach(function (sec) { var r = at(sec, f); pts2.push(r.p); ns2.push(r.n); });
      var edge = !closed && (j === 0 || j === M);
      poly(m, pts2, ns2, edge ? (o.edgeK || 'h') : k, (o.seed || 0) + 50 + j, edge ? 0 : (o.mcut || 0), o.two);
    }
    if (o.mat === false) return;
    var prev = null, prevSec = null;
    S.forEach(function (sec) {
      var row = [];
      for (var q = 0; q <= NQ; q++) row.push(at(sec, q / NQ));
      if (prev) for (q = 0; q < NQ; q++) {
        var a = prev[q], b = prev[q + 1], c = row[q + 1], d = row[q];
        var nn = [a.n[0] + b.n[0] + c.n[0] + d.n[0], 0, a.n[2] + b.n[2] + c.n[2] + d.n[2]];
        // Inclinación: si la superficie se ensancha hacia abajo, la normal mira un poco arriba.
        var ra = Math.hypot(a.p[0] - prevSec.x, a.p[2] - prevSec.z), rd = Math.hypot(d.p[0] - sec.x, d.p[2] - sec.z), dy = (a.p[1] - d.p[1]) || 1e-3;
        nn[1] = Math.max(-3, Math.min(3, (rd - ra) / dy)) * Math.hypot(nn[0], nn[2]);
        quad(m, a.p, b.p, c.p, d.p, nn, o.mat || 'cloth', o.two);
      }
      prev = row; prevSec = sec;
    });
  }
  // Miembro: cadena de puntos con radios. o.cloth da arrugas (anillos ondulados); o.folds agrega
  // pliegues inclinados [[tramo, t, cantidad], …]; o.mat el material de las caras.
  function limb(m, P, R, k, o) {
    o = o || {};
    var per = o.per || 4, step = o.step || 2, gens = o.gens || 8, NQ = 12, amp = o.cloth || 0, frames = [], i;
    for (i = 0; i < P.length; i++) {
      var d = norm(sub(P[Math.min(i + 1, P.length - 1)], P[Math.max(i - 1, 0)]));
      var ref = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
      var u = norm(cross(d, ref)), v = cross(d, u);
      frames.push([u, v, d]);
    }
    function pt(c, r, f, ang, ph) {
      var n = [cos(ang) * f[0][0] + sin(ang) * f[1][0], cos(ang) * f[0][1] + sin(ang) * f[1][1], cos(ang) * f[0][2] + sin(ang) * f[1][2]];
      var rr = r * (1 + amp * (0.6 * sin(ang * 3 + ph) + 0.4 * sin(ang * 5 - ph * 1.7)));
      return { p: [c[0] + rr * n[0], c[1] + rr * n[1], c[2] + rr * n[2]], n: n };
    }
    var cols = [];
    for (i = 0; i < P.length - 1; i++) {
      for (var s2 = 0; s2 <= per; s2++) {
        if (i > 0 && s2 === 0) continue;
        var t = s2 / per, c = lerp(P[i], P[i + 1], t), r = R[i] + (R[i + 1] - R[i]) * t;
        cols.push({ c: c, r: r, f: t < 0.5 ? frames[i] : frames[i + 1], ph: wear(cols.length, (o.seed || 0)) * 6 });
      }
    }
    cols.forEach(function (cc, ci) {
      if (ci % step && ci !== cols.length - 1) return;
      var pts = [], ns = [];
      for (var q = 0; q <= 18; q++) { var e = pt(cc.c, cc.r, cc.f, TAU * q / 18, cc.ph); pts.push(e.p); ns.push(e.n); }
      poly(m, pts, ns, k, (o.seed || 0) + ci, o.cut || 0);
    });
    for (var g = 0; g < gens; g++) {
      var ang = TAU * g / gens, gp = [], gn = [];
      cols.forEach(function (cc) { var e = pt(cc.c, cc.r, cc.f, ang, cc.ph); gp.push(e.p); gn.push(e.n); });
      poly(m, gp, gn, k);
    }
    // Pliegues inclinados (arrugas de la tela en codos, rodillas, tobillos).
    (o.folds || []).forEach(function (fd, fi) {
      var seg = fd[0], t0 = fd[1], cnt = fd[2];
      for (var w = 0; w < cnt; w++) {
        var tt = Math.min(1, t0 + w * 0.09), cen = lerp(P[seg], P[seg + 1], tt), r = (R[seg] + (R[seg + 1] - R[seg]) * tt) * (1.04 + amp), fr = frames[seg];
        var a0 = wear(fi * 7 + w, 3) * TAU, span = 1.6 + wear(w, fi) * 1.4, tilt = (wear(w, fi + 9) - 0.5) * 0.9, pts = [], ns = [];
        for (var q = 0; q <= 12; q++) {
          var a = a0 + span * q / 12, n = [cos(a) * fr[0][0] + sin(a) * fr[1][0], cos(a) * fr[0][1] + sin(a) * fr[1][1], cos(a) * fr[0][2] + sin(a) * fr[1][2]];
          pts.push(add(add(cen, n, r), fr[2], r * tilt * sin(a - a0))); ns.push(n);
        }
        poly(m, pts, ns, 'b');
      }
    });
    if (o.mat === false) return;
    for (var ci = 1; ci < cols.length; ci++) {
      var A0 = cols[ci - 1], A1 = cols[ci];
      for (var q2 = 0; q2 < NQ; q2++) {
        var a1 = TAU * q2 / NQ, a2 = TAU * (q2 + 1) / NQ;
        var e1 = pt(A0.c, A0.r, A0.f, a1, A0.ph), e2 = pt(A0.c, A0.r, A0.f, a2, A0.ph), e3 = pt(A1.c, A1.r, A1.f, a2, A1.ph), e4 = pt(A1.c, A1.r, A1.f, a1, A1.ph);
        quad(m, e1.p, e2.p, e3.p, e4.p, [e1.n[0] + e2.n[0] + e3.n[0] + e4.n[0], e1.n[1] + e2.n[1] + e3.n[1] + e4.n[1], e1.n[2] + e2.n[2] + e3.n[2] + e4.n[2]], o.mat || 'cloth');
      }
    }
  }
  function ellipsoid(m, c, rx, ry, rz, k, lats, lons, mat) {
    var S = [];
    for (var i = 0; i <= lats; i++) { var la = -Math.PI / 2 + Math.PI * i / lats; S.push({ y: c[1] + sin(la) * ry, x: c[0], z: c[2], rx: Math.max(0.001, rx * cos(la)), rz: Math.max(0.001, rz * cos(la)), skip: i === 0 || i === lats }); }
    loft(m, S, k, { n: 20, mer: lons, sub: 0, nq: 12, mat: mat || 'skin' });
  }
  function ringPts(cx, cy, cz, rx, rz, n, a0, a1) {
    var pts = []; a0 = a0 || 0; a1 = a1 == null ? TAU : a1;
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; pts.push([cx + rx * sin(a), cy, cz + rz * cos(a)]); }
    return pts;
  }

  // --- La figura: un maniquí de exhibición vestido (1 unidad ≈ 0,5 m; suelo en y = -1.1) ---
  // Cabeza lisa sin rasgos, uniones en el cuello y las muñecas. Viste camisa y chaleco de lona,
  // cinturón con bolsas, pantalón de trabajo, botas altas de cuero y una capa larga con la capucha
  // caída sobre la espalda; se apoya en un rifle viejo como bastón.
  var HIPX = -0.03;
  var RB = [0.04, -1.1, 0.62], RT = [-0.02, 0.98, 0.44];
  function rp(y, dx, dz) { var t = (y - RB[1]) / (RT[1] - RB[1]), c = lerp(RB, RT, t); return [c[0] + dx, y, c[2] + dz]; }
  var TORSO = [
    { y: 1.92, x: 0, z: -0.01, rx: 0.37, rz: 0.2 }, { y: 1.75, x: 0, z: 0.01, rx: 0.355, rz: 0.225 },
    { y: 1.58, x: 0, z: 0.02, rx: 0.335, rz: 0.225 }, { y: 1.4, x: 0, z: 0.015, rx: 0.305, rz: 0.205 },
    { y: 1.22, x: HIPX * 0.5, z: 0.005, rx: 0.29, rz: 0.195 }, { y: 1.05, x: HIPX, z: 0, rx: 0.315, rz: 0.205 },
    { y: 0.9, x: HIPX, z: 0, rx: 0.335, rz: 0.215 }, { y: 0.76, x: HIPX, z: 0, rx: 0.315, rz: 0.205 }
  ];
  function torsoAt(y) {
    for (var i = 0; i < TORSO.length - 1; i++) {
      var a = TORSO[i], b = TORSO[i + 1];
      if (y <= a.y && y >= b.y) { var t = (a.y - y) / (a.y - b.y); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, rx: a.rx + (b.rx - a.rx) * t, rz: a.rz + (b.rz - a.rz) * t }; }
    }
    return TORSO[TORSO.length - 1];
  }
  function surf(x, y, off) {
    var s = torsoAt(y), u = Math.max(-0.98, Math.min(0.98, (x - s.x) / s.rx));
    return [x, y, s.z + s.rz * Math.sqrt(1 - u * u) * 1.03 + (off || 0.008)];
  }
  // Trazo sobre la cara frontal del torso, suavizado (las costuras siguen la curva del cuerpo).
  function onTorso(m, xy, k, off, per) { m.l.push({ p: curve(xy, per || 4).map(function (q) { return surf(q[0], q[1], off); }), n: null, k: k }); }
  // Bolsillo con solapa curva y algo abultado.
  function pocket(m, x0, y0, x1, y1, flap) {
    var xm = (x0 + x1) / 2;
    onTorso(m, [[x0, y0], [x0 + 0.005, (y0 + y1) / 2], [x0 + 0.01, y1], [xm, y1 - 0.012], [x1 - 0.01, y1], [x1 - 0.005, (y0 + y1) / 2], [x1, y0]], 'b', 0.02, 3);
    if (flap) onTorso(m, [[x0 - 0.008, y0 + 0.008], [xm - 0.03, y0 - 0.035], [xm, y0 - 0.05], [xm + 0.03, y0 - 0.035], [x1 + 0.008, y0 + 0.008]], 'h', 0.026, 3);
    else onTorso(m, [[x0, y0], [xm, y0 + 0.008], [x1, y0]], 'b', 0.02, 3);
  }

  var STATIC = mesh();
  (function build(m) {
    var q, a, pts, i;
    // Cabeza de maniquí: lisa, en forma de huevo; sin rostro.
    var hx = 0, hz = 0.05;
    loft(m, [
      { y: 2.56, x: hx, z: hz - 0.02, rx: 0.03, rz: 0.035 }, { y: 2.53, x: hx, z: hz - 0.02, rx: 0.1, rz: 0.12 },
      { y: 2.47, x: hx, z: hz - 0.015, rx: 0.14, rz: 0.168 }, { y: 2.38, x: hx, z: hz - 0.005, rx: 0.158, rz: 0.19 },
      { y: 2.28, x: hx, z: hz + 0.005, rx: 0.152, rz: 0.188 }, { y: 2.19, x: hx, z: hz + 0.015, rx: 0.135, rz: 0.17 },
      { y: 2.12, x: hx, z: hz + 0.03, rx: 0.1, rz: 0.135 }, { y: 2.07, x: hx, z: hz + 0.045, rx: 0.055, rz: 0.08 }
    ], 'b', { n: 32, mer: 8, mat: 'skin', nq: 28 });
    // Cuello con la unión del maniquí marcada.
    limb(m, [[0, 1.92, -0.01], [0, 2.12, 0.035]], [0.085, 0.072], 'b', { per: 4, step: 4, gens: 8, mat: 'skin' });
    m.l.push({ p: ringPts(0, 2.02, 0.012, 0.081, 0.081, 20), n: null, k: 'h' });

    // Torso: camisa y chaleco de lona con arrugas suaves; se frunce bajo el cinturón.
    loft(m, TORSO, 'b', {
      n: 40, mer: 12, cut: 0.03, nq: 28,
      wob: function (a2, y) { var bunch = y < 1.1 && y > 0.85 ? 1 : 0.35; return 1 + bunch * (0.022 * sin(a2 * 9 + y * 11) + 0.012 * sin(a2 * 15 - y * 7)); }
    });
    // Cuello de la camisa y bordes del chaleco, curvos.
    onTorso(m, [[-0.14, 1.93], [-0.1, 1.86], [-0.04, 1.78], [0.0, 1.75]], 'h', 0.016);
    onTorso(m, [[0.14, 1.93], [0.1, 1.86], [0.04, 1.78], [0.0, 1.75]], 'h', 0.016);
    onTorso(m, [[-0.16, 1.93], [-0.1, 1.8], [-0.07, 1.62], [-0.065, 1.4], [-0.075, 1.18], [-0.1, 1.05]], 'h', 0.024);
    onTorso(m, [[0.16, 1.93], [0.1, 1.8], [0.07, 1.62], [0.065, 1.4], [0.075, 1.18], [0.1, 1.05]], 'h', 0.024);
    pocket(m, -0.28, 1.66, -0.13, 1.47, true); pocket(m, 0.13, 1.66, 0.28, 1.47, true);
    pocket(m, -0.26, 1.3, -0.12, 1.13, false); pocket(m, 0.12, 1.3, 0.26, 1.13, false);
    [1.6, 1.45, 1.3, 1.16].forEach(function (y) { var c = surf(-0.085, y, 0.03); m.l.push({ p: ringPts(c[0], y, c[2], 0.009, 0.003, 8), n: null, k: 'h' }); });
    // Arrugas de tensión que salen de los botones hacia el costado.
    [1.52, 1.37, 1.22].forEach(function (y, j) { onTorso(m, [[0.07, y], [0.14, y - 0.025], [0.21, y - 0.035 - j * 0.01]], 'b', 0.028, 3); });

    // Cinturón ancho (algo caído al frente), hebilla con pasador y dos bolsas de cuero.
    loft(m, [{ y: 1.0, x: HIPX, z: 0, rx: 0.335, rz: 0.226 }, { y: 0.93, x: HIPX, z: 0, rx: 0.345, rz: 0.232 }], 'h', {
      n: 40, mer: 0, sub: 0, nq: 28, mat: 'leather', drop: function (a2) { return 0.015 * Math.max(0, cos(a2)); }
    });
    var bc = surf(HIPX, 0.95, 0.03);
    m.l.push({ p: [[HIPX - 0.05, 0.985, bc[2]], [HIPX + 0.05, 0.985, bc[2]], [HIPX + 0.05, 0.905, bc[2]], [HIPX - 0.05, 0.905, bc[2]], [HIPX - 0.05, 0.985, bc[2]]], n: null, k: 'h' });
    line(m, [HIPX - 0.02, 0.945, bc[2] + 0.004], [HIPX + 0.045, 0.945, bc[2] + 0.004], 'h');
    [-1, 1].forEach(function (s) {
      var cx = HIPX + s * 0.205, c = surf(cx, 0.9, 0.05);
      loft(m, [{ y: 0.99, x: cx, z: c[2] - 0.02, rx: 0.06, rz: 0.035 }, { y: 0.9, x: cx, z: c[2] - 0.01, rx: 0.065, rz: 0.045 }, { y: 0.82, x: cx, z: c[2] - 0.015, rx: 0.06, rz: 0.04 }, { y: 0.8, x: cx, z: c[2] - 0.02, rx: 0.045, rz: 0.03 }], 'b', { n: 20, mer: 6, nq: 12, mat: 'leather' });
      m.l.push({ p: curve([[cx - 0.062, 0.97, c[2] + 0.012], [cx, 0.935, c[2] + 0.03], [cx + 0.062, 0.97, c[2] + 0.012]], 4), n: null, k: 'h' });
    });
    // Morral en la cadera.
    loft(m, [{ y: 0.96, x: HIPX + 0.37, z: 0.02, rx: 0.055, rz: 0.1 }, { y: 0.78, x: HIPX + 0.385, z: 0.03, rx: 0.07, rz: 0.12 }, { y: 0.66, x: HIPX + 0.38, z: 0.03, rx: 0.06, rz: 0.1 }, { y: 0.62, x: HIPX + 0.375, z: 0.03, rx: 0.04, rz: 0.07 }], 'b', { n: 20, mer: 6, nq: 12, mat: 'leather' });

    // Piernas: pantalón de trabajo con arrugas en la entrepierna, la rodilla y donde se amontona
    // sobre la bota; bolsillo en el muslo y parche en la rodilla flexionada.
    [-1, 1].forEach(function (s) {
      var load = s < 0, kx = s * 0.17 + HIPX, kz = load ? 0.0 : 0.08;
      var P = [[HIPX + s * 0.16, 0.8, 0], [HIPX + s * 0.168, 0.42, 0.02], [kx, 0.02, kz], [s * 0.205 + HIPX * 0.3, -0.38, load ? 0.0 : 0.03]];
      var R = [0.17, 0.145, 0.112, 0.128];
      limb(m, P, R, 'b', { per: 5, step: 2, gens: 10, seed: 200 + s, cloth: 0.05, folds: [[0, 0.05, 2], [1, 0.72, 3], [2, 0.6, 3]] });
      var tx = P[1][0] + s * 0.15;
      m.l.push({ p: curve([[tx, 0.52, 0.07], [tx + s * 0.012, 0.4, 0.075], [tx + s * 0.008, 0.28, 0.06], [tx + s * 0.01, 0.28, -0.05], [tx + s * 0.012, 0.4, -0.065], [tx, 0.52, -0.06]], 3), n: null, k: 'b' });
      m.l.push({ p: curve([[tx - s * 0.002, 0.5, 0.08], [tx + s * 0.006, 0.47, 0.0], [tx - s * 0.002, 0.5, -0.07]], 4), n: null, k: 'b' });
      if (!load) {
        var kp = [kx, 0.04, kz + 0.12];
        poly(m, curve([[kp[0] - 0.065, 0.13, kp[2] - 0.015], [kp[0], 0.14, kp[2] - 0.005], [kp[0] + 0.065, 0.13, kp[2] - 0.015], [kp[0] + 0.07, 0.04, kp[2] + 0.002], [kp[0] + 0.06, -0.05, kp[2] - 0.01], [kp[0], -0.055, kp[2] - 0.004], [kp[0] - 0.06, -0.05, kp[2] - 0.01], [kp[0] - 0.07, 0.04, kp[2] + 0.002], [kp[0] - 0.065, 0.13, kp[2] - 0.015]], 3), null, 'h', 860, 0.12);
      }
      // Bota alta de cuero con arrugas en el tobillo, correa con hebilla, puntera, tacón y suela.
      var bx = s * 0.21, bz = 0;
      loft(m, [
        { y: -0.36, x: bx - s * 0.005, z: bz + 0.01, rx: 0.135, rz: 0.142, k: 'h' }, { y: -0.5, x: bx, z: bz, rx: 0.125, rz: 0.133 },
        { y: -0.66, x: bx, z: bz, rx: 0.108, rz: 0.118 }, { y: -0.8, x: bx, z: bz, rx: 0.092, rz: 0.104 },
        { y: -0.9, x: bx, z: bz + 0.02, rx: 0.087, rz: 0.115 }, { y: -0.97, x: bx, z: bz + 0.06, rx: 0.092, rz: 0.165 },
        { y: -1.02, x: bx, z: bz + 0.09, rx: 0.097, rz: 0.205 }, { y: -1.05, x: bx, z: bz + 0.1, rx: 0.1, rz: 0.215 }
      ], 'b', {
        n: 32, mer: 10, seed: 300 + s, cut: 0.04, mcut: 0.06, nq: 22, mat: 'leather',
        wob: function (a2, y) { return 1 + (y < -0.66 && y > -0.92 ? 0.03 * sin(a2 * 7 + y * 30) : 0.01 * sin(a2 * 5)); }
      });
      loft(m, [{ y: -1.05, x: bx, z: bz + 0.1, rx: 0.106, rz: 0.224 }, { y: -1.1, x: bx, z: bz + 0.1, rx: 0.106, rz: 0.224 }], 'h', { n: 32, mer: 12, sub: 0, nq: 22, mat: 'leather' });
      m.l.push({ p: ringPts(bx, -1.0, bz + 0.12, 0.094, 0.174, 14, -1.15, 1.15), n: null, k: 'b' });
      loft(m, [{ y: -0.555, x: bx, z: bz, rx: 0.128, rz: 0.137 }, { y: -0.6, x: bx, z: bz, rx: 0.126, rz: 0.135 }], 'h', { n: 28, mer: 0, sub: 0, nq: 20, mat: 'leather' });
      var bk = [bx + s * 0.13, -0.578, bz + 0.02];
      m.l.push({ p: [[bk[0], -0.552, bk[2] - 0.026], [bk[0], -0.552, bk[2] + 0.026], [bk[0], -0.604, bk[2] + 0.026], [bk[0], -0.604, bk[2] - 0.026], [bk[0], -0.552, bk[2] - 0.026]], n: null, k: 'h' });
      pts = []; for (q = 0; q <= 7; q++) pts.push([bx + (q % 2 ? 0.035 : -0.035), -0.84 - q * 0.02, bz + 0.11 + q * 0.012]);
      poly(m, pts, null, 'b');
      // Pantalón que se amontona sobre la caña de la bota.
      for (i = 0; i < 3; i++) {
        var yb = -0.3 - i * 0.035, ph = wear(i, s) * 6;
        pts = []; for (q = 0; q <= 24; q++) { a = TAU * q / 24; var r = 0.148 + 0.012 * sin(a * 4 + ph); pts.push([bx + r * sin(a), yb + 0.02 * sin(a * 3 + ph), bz + 0.01 + r * 1.05 * cos(a)]); }
        poly(m, pts, null, 'b', 870 + i + s, 0.12);
      }
    });

    // --- Rifle viejo de cerrojo, apoyado como bastón ---
    function wood(y, w, front, back) { return { y: y, x: rp(y, 0, 0)[0], z: rp(y, 0, (front + back) / 2)[2], rx: w, rz: (back - front) / 2 }; }
    var STOCK = [
      [-1.1, 0.046, -0.075, 0.15], [-1.0, 0.046, -0.068, 0.145], [-0.85, 0.044, -0.058, 0.13], [-0.7, 0.041, -0.048, 0.11],
      [-0.55, 0.037, -0.04, 0.085], [-0.45, 0.033, -0.05, 0.06], [-0.37, 0.031, -0.07, 0.048], [-0.3, 0.032, -0.075, 0.046],
      [-0.24, 0.034, -0.05, 0.05], [-0.15, 0.033, -0.04, 0.048], [0.15, 0.031, -0.036, 0.046], [0.4, 0.027, -0.03, 0.04], [0.6, 0.023, -0.025, 0.034]
    ];
    loft(m, STOCK.map(function (r) { return wood(r[0], r[1], r[2], r[3]); }), 'b', { n: 16, mer: 8, seed: 400, mcut: 0.08, nq: 12, mat: 'wood', sub: 1 });
    for (i = 0; i < 4; i++) {
      pts = [];
      for (q = 0; q <= 14; q++) { var yy = -1.06 + q * 0.055, rr2 = STOCK.filter(function (st) { return st[0] <= yy; }).pop(); var mid = (rr2[2] + rr2[3]) / 2, hw = (rr2[3] - rr2[2]) / 2;
        pts.push(rp(yy, rr2[1] + 0.003, mid + hw * (-0.6 + i * 0.4) + 0.012 * sin(q * 1.3 + i))); }
      poly(m, curve(pts, 2), null, 'b', 410 + i, 0.12);
    }
    var butt = rp(-1.1, 0, 0.0375);
    m.l.push({ p: [[butt[0] - 0.046, -1.1, butt[2] - 0.112], [butt[0] + 0.046, -1.1, butt[2] - 0.112], [butt[0] + 0.046, -1.1, butt[2] + 0.112], [butt[0] - 0.046, -1.1, butt[2] + 0.112], [butt[0] - 0.046, -1.1, butt[2] - 0.112]], n: null, k: 'h' });
    // Trapos atados en la culata, flojos y con la punta suelta.
    [-0.82, -0.77, -0.72].forEach(function (y, j) { var c = rp(y, 0, 0.03); pts = ringPts(c[0], y, c[2], 0.054, 0.104, 16).map(function (pt, k2) { return [pt[0], pt[1] + 0.008 * sin(k2 * 1.7 + j), pt[2]]; }); poly(m, pts, null, 'b', 450 + j, 0.15); });
    m.l.push({ p: curve([rp(-0.77, 0.05, 0.12), rp(-0.82, 0.07, 0.15), rp(-0.9, 0.065, 0.16)], 4), n: null, k: 'b' });
    limb(m, [rp(-0.15, 0, 0.03), rp(0.14, 0, 0.03)], [0.028, 0.028], 'b', { per: 2, step: 1, gens: 8, mat: 'metal' });
    var rr = rp(0.14, 0, 0.03); m.l.push({ p: ringPts(rr[0], 0.14, rr[2], 0.032, 0.032, 14), n: null, k: 'h' });
    line(m, rp(-0.12, 0.031, 0.03), rp(0.1, 0.031, 0.03), 'h');
    m.l.push({ p: curve([rp(0.02, 0.03, 0.03), rp(0.005, 0.08, 0.025), rp(-0.035, 0.125, 0.0)], 4), n: null, k: 'h' });
    ellipsoid(m, rp(-0.045, 0.135, 0.0), 0.022, 0.022, 0.022, 'h', 4, 6, 'metal');
    m.l.push({ p: [rp(-0.12, -0.03, -0.05), rp(0.06, -0.03, -0.05), rp(0.06, -0.03, -0.085), rp(-0.1, -0.03, -0.085), rp(-0.12, -0.03, -0.05)], n: null, k: 'b' });
    m.l.push({ p: [rp(-0.12, 0.03, -0.05), rp(0.06, 0.03, -0.05), rp(0.06, 0.03, -0.085), rp(-0.1, 0.03, -0.085), rp(-0.12, 0.03, -0.05)], n: null, k: 'b' });
    pts = []; for (q = 0; q <= 12; q++) { a = Math.PI * q / 12; pts.push(rp(-0.25 + 0.11 * q / 12, 0, -0.085 - 0.05 * sin(a))); }
    m.l.push({ p: pts, n: null, k: 'h' });
    m.l.push({ p: curve([rp(-0.19, 0, -0.085), rp(-0.2, 0, -0.105), rp(-0.215, 0, -0.118)], 3), n: null, k: 'h' });
    limb(m, [rp(0.14, 0, 0.03), rp(0.6, 0, 0.03), rp(0.98, 0, 0.03)], [0.02, 0.017, 0.014], 'b', { per: 3, step: 3, gens: 6, mat: 'metal' });
    [0.36, 0.56].forEach(function (y) { var c = rp(y, 0, 0.005); loft(m, [{ y: y - 0.012, x: c[0], z: c[2], rx: 0.03, rz: 0.05 }, { y: y + 0.012, x: c[0], z: c[2], rx: 0.03, rz: 0.05 }], 'h', { n: 16, mer: 6, sub: 0, nq: 12, mat: 'metal' }); });
    m.l.push({ p: [rp(0.2, -0.012, 0.05), rp(0.27, -0.012, 0.05), rp(0.27, -0.012, 0.066), rp(0.2, -0.012, 0.06)], n: null, k: 'h' });
    m.l.push({ p: [rp(0.2, 0.012, 0.05), rp(0.27, 0.012, 0.05), rp(0.27, 0.012, 0.066), rp(0.2, 0.012, 0.06)], n: null, k: 'h' });
    line(m, rp(0.95, 0, 0.045), rp(0.95, 0, 0.065), 'h');
    var hood = rp(0.95, 0, 0.06); m.l.push({ p: ringPts(hood[0], 0.95, hood[2], 0.014, 0.014, 10, -1.6, 1.6), n: null, k: 'b' });
    var mz = rp(0.98, 0, 0.03); m.l.push({ p: ringPts(mz[0], 0.98, mz[2], 0.016, 0.016, 12), n: null, k: 'h' });
    // Correa de cuero floja, con su torsión.
    pts = []; for (q = 0; q <= 20; q++) { var tq = q / 20, y2 = 0.36 + (-0.75 - 0.36) * tq, bow = sin(Math.PI * tq); pts.push(rp(y2, 0.035 + 0.07 * bow, -0.065 - 0.15 * bow)); }
    poly(m, pts, null, 'b', 480, 0.06);
    poly(m, pts.map(function (pt, j) { var tw = sin(j / 20 * Math.PI * 2) * 0.008; return [pt[0] + 0.013 + tw, pt[1], pt[2] - 0.004 + tw]; }), null, 'b', 481, 0.1);
  })(STATIC);

  // Mano de maniquí, lisa, cerrada alrededor del caño, con la unión de la muñeca.
  function hand(m, y, s, top, wr) {
    var c = rp(y, 0, 0.03), from = s < 0 ? -2.5 : 0.75;
    // Dedos juntos como una sola pieza que rodea el caño, y el pulgar.
    loft(m, [0, 1, 2, 3].map(function (j) { return { y: y + 0.055 - j * 0.03, x: c[0], z: c[2], rx: 0.05, rz: 0.05 }; }), 'b', {
      n: 14, mer: 4, sub: 1, nq: 10, mat: 'skin',
      wob: function (a2) { var u = ((a2 - from) % TAU + TAU) % TAU; return u < 2.6 ? 1 : 0.55; }
    });
    var back = [c[0] + s * 0.055, y + 0.015, c[2] - 0.012];
    ellipsoid(m, back, 0.034, 0.065, 0.052, 'b', 5, 6, 'skin');
    limb(m, [[c[0] - s * 0.005, y + 0.06, c[2] + 0.05], [c[0] - s * 0.04, y + 0.02, c[2] + 0.05]], [0.02, 0.016], 'b', { per: 2, step: 2, gens: 6, mat: 'skin' });
    if (top) ellipsoid(m, [c[0], y + 0.075, c[2]], 0.05, 0.022, 0.055, 'b', 4, 6, 'skin');
    m.l.push({ p: ringPts(wr[0], wr[1], wr[2], 0.046, 0.046, 16), n: null, k: 'h' }); // unión de la muñeca
  }

  // Partes que se mueven: capa y capucha con el viento, respiración y brazos.
  function dynamic(t) {
    var m = mesh(), breath = sin(t / 1700) * 0.01;
    // Capucha caída: el cuello de tela alrededor de la nuca y la bolsa colgando sobre la espalda.
    loft(m, [
      { y: 2.07, x: 0, z: -0.02, rx: 0.15, rz: 0.15 }, { y: 2.01, x: 0, z: -0.04, rx: 0.22, rz: 0.2 }, { y: 1.95, x: 0, z: -0.05, rx: 0.31, rz: 0.245 }
    ], 'b', { n: 32, mer: 12, seed: 900, gap: function () { return 0.72; }, edgeK: 'h', two: true, nq: 24,
      wob: function (a, y) { return 1 + 0.05 * sin(a * 6 + y * 20); } });
    var sway = 0.012 * sin(t / 1600);
    loft(m, [
      { y: 2.01, x: sway, z: -0.24, rx: 0.17, rz: 0.06 }, { y: 1.94, x: sway, z: -0.29, rx: 0.2, rz: 0.085 },
      { y: 1.84, x: sway * 1.5, z: -0.335, rx: 0.205, rz: 0.09 }, { y: 1.73, x: sway * 2, z: -0.355, rx: 0.175, rz: 0.08 },
      { y: 1.64, x: sway * 2.5, z: -0.355, rx: 0.115, rz: 0.055 }, { y: 1.585, x: sway * 3, z: -0.35, rx: 0.04, rz: 0.02 }
    ], 'b', { n: 28, mer: 10, seed: 920, cut: 0.02, nq: 20, two: true, wob: function (a, y) { return 1 + 0.08 * sin(a * 4 + y * 9) + 0.04 * sin(a * 7 - y * 5); } });
    m.l.push({ p: ringPts(sway, 1.975, -0.275, 0.19, 0.075, 20, Math.PI * 0.55, Math.PI * 1.45), n: null, k: 'h' });
    // Capa larga: cae de los hombros, abierta al frente; los pliegues giran al bajar y se ahondan
    // hacia el ruedo, que está roto e irregular.
    var C = [
      { y: 1.97, rx: 0.33, rz: 0.24 }, { y: 1.9, rx: 0.49, rz: 0.3 },
      { y: 1.78, rx: 0.535, rz: 0.335 }, { y: 1.5, rx: 0.545, rz: 0.365 }, { y: 1.15, rx: 0.565, rz: 0.405 },
      { y: 0.75, rx: 0.6, rz: 0.45 }, { y: 0.3, rx: 0.64, rz: 0.5 }, { y: -0.15, rx: 0.68, rz: 0.55 },
      { y: -0.55, rx: 0.71, rz: 0.58, k: 'h', cut: 0.02 }
    ].map(function (c) { var fall = Math.max(0, (1.9 - c.y) / 2.45); c.x = 0.05 * fall * sin(t / 1500); c.z = -0.03 - 0.08 * fall + 0.04 * fall * sin(t / 1900); c.rx *= 1 + breath; return c; });
    loft(m, C, 'b', {
      n: 56, mer: 20, seed: 600, cut: 0.03, mcut: 0.03, nq: 40, two: true,
      gap: function (y) { return 0.62 + (1.95 - y) * 0.12; },
      wob: function (a, y) {
        var fall = Math.max(0, (1.85 - y) / 2.4), tw = y * 0.9 + t / 1400;
        return 1 + fall * (0.085 * sin(a * 7 + tw) + 0.04 * sin(a * 13 - tw * 0.7) + 0.02 * sin(a * 23 + y * 3));
      },
      drop: function (a, sec) { return sec.y < -0.5 ? 0.04 + 0.2 * wear(Math.round(a * 9), 7) * wear(Math.round(a * 23), 3) : 0; }
    });
    // Costura remendada en la capa.
    m.l.push({ p: curve([[C[5].x - 0.55, 0.75, C[5].z - 0.25], [C[5].x - 0.6, 0.6, C[5].z - 0.15], [C[5].x - 0.62, 0.45, C[5].z - 0.05]], 4), n: null, k: 'b' });
    // Brazos: manga con arrugas en el codo, arremangada bajo el codo; antebrazo y mano de maniquí.
    var lift = breath * 2.5;
    [[-1, 0.96, [-0.34, 1.4, 0.3], true], [1, 0.7, [0.36, 1.22, 0.3], false]].forEach(function (arm) {
      var s = arm[0], hy = arm[1], el = arm[2], sh = [s * 0.4, 1.83 + lift, 0.0];
      var hc = rp(hy, 0, 0.03), wr = [hc[0] + s * 0.075, hy + 0.025, hc[2] - 0.035];
      var cuff = lerp(el, wr, 0.3);
      limb(m, [sh, lerp(sh, el, 0.5), el, cuff], [0.092, 0.085, 0.078, 0.08], 'b', { per: 4, step: 2, gens: 8, seed: 700 + s, cloth: 0.07, folds: [[1, 0.55, 3], [2, 0.1, 2]] });
      limb(m, [lerp(cuff, wr, -0.04), lerp(cuff, wr, 0.1)], [0.088, 0.084], 'h', { per: 2, step: 1, gens: 10, cloth: 0.1, seed: 760 + s }); // vuelta de la manga
      limb(m, [lerp(cuff, wr, 0.08), wr], [0.058, 0.044], 'b', { per: 4, step: 4, gens: 8, mat: 'skin', seed: 780 + s });
      hand(m, hy, s, arm[3], wr);
    });
    return m;
  }

  // Polvo que flota en el haz.
  function dust(ctx, t) {
    for (var i = 0; i < 18; i++) {
      var life = ((t / 9000) + wear(i, 1)) % 1;
      var x = (wear(i, 2) - 0.5) * 2.2 + 0.1 * sin(t / 2000 + i), z = (wear(i, 3) - 0.5) * 1.4;
      var P = project([x, -1.05 + life * 3.6, z], [0, 0, 0]);
      ctx.fillStyle = 'rgba(' + PHOS + ', ' + (0.5 * sin(life * Math.PI)).toFixed(3) + ')';
      ctx.fillRect(P[0] - 1, P[1] - 1, 2, 2);
    }
  }

  // --- Proyección en perspectiva y sombreado ---
  var VIEW_PITCH = 0.12, D = 8, YC = 0.78;
  var cs, sn, cp, sp, K, CX, CY, BOB, BEAM;
  function project(p, out) {
    var x = p[0] * cs + p[2] * sn, z = -p[0] * sn + p[2] * cs, y = p[1] + BOB - YC;
    var y2 = y * cp - z * sp, z2 = y * sp + z * cp;
    var s = D / (D - z2);
    out[0] = CX + x * s * K; out[1] = CY - y2 * s * K; out[2] = z2;
    return out;
  }
  // Normal llevada al espacio de la cámara.
  function toCam(n, out) {
    var x = n[0] * cs + n[2] * sn, z = -n[0] * sn + n[2] * cs;
    var l = Math.hypot(n[0], n[1], n[2]) || 1;
    out[0] = x / l; out[1] = (n[1] * cp - z * sp) / l; out[2] = (n[1] * sp + z * cp) / l;
    return out;
  }
  // Luz principal arriba a la izquierda y algo al frente; una luz de recorte suave desde atrás.
  var KEY = norm([-0.55, 0.6, 0.58]), RIM = norm([0.7, 0.2, -0.6]);
  var MAT = { skin: 1.12, cloth: 0.9, leather: 0.78, wood: 0.85, metal: 1.0 };
  var LEVELS = 7, SHADES = 10, SLICES = 26;
  var ALPHA = { b: [0.03, 0.06, 0.1, 0.16, 0.25, 0.38, 0.55], h: [0.06, 0.13, 0.24, 0.38, 0.56, 0.78, 0.95] };
  var A = [0, 0, 0], B = [0, 0, 0], NC = [0, 0, 0], Q = [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]];
  function slice(z) { return Math.max(0, Math.min(SLICES - 1, Math.floor((z + 1.3) / 2.6 * SLICES))); }
  function strokeMesh(ctx, M, crt, jit) {
    var S = [], i, j, k, s;
    for (i = 0; i < SLICES; i++) S.push(null);
    function bucket(si) {
      if (!S[si]) {
        var o = { dark: new Path2D(), lit: [], b: [], h: [], any: false };
        for (k = 0; k < SHADES; k++) o.lit.push(new Path2D());
        for (k = 0; k < LEVELS; k++) { o.b.push(new Path2D()); o.h.push(new Path2D()); }
        S[si] = o;
      }
      return S[si];
    }
    // Caras: relleno oscuro (tapa lo de atrás) y luz según la lámpara; por dentro, en sombra.
    for (i = 0; i < M.q.length; i++) {
      var f = M.q[i];
      toCam(f.n, NC);
      var inner = NC[2] < 0;
      if (inner && !f.two) continue;
      var z = 0;
      for (j = 0; j < 4; j++) { project(f.p[j], Q[j]); z += Q[j][2]; }
      var nx = inner ? -NC[0] : NC[0], ny = inner ? -NC[1] : NC[1], nz = inner ? -NC[2] : NC[2];
      var lam = Math.max(0, nx * KEY[0] + ny * KEY[1] + nz * KEY[2]);
      var rim = Math.max(0, nx * RIM[0] + ny * RIM[1] + nz * RIM[2]) * (1 - Math.abs(nz));
      var light = inner ? 0.05 + 0.12 * lam : (0.06 + 0.8 * Math.pow(lam, 1.3) + 0.45 * rim) * (MAT[f.mat] || 1);
      var b2 = bucket(slice(z / 4));
      var path = b2.dark;
      path.moveTo(Q[0][0], Q[0][1]); path.lineTo(Q[1][0], Q[1][1]); path.lineTo(Q[2][0], Q[2][1]); path.lineTo(Q[3][0], Q[3][1]); path.closePath();
      var lp = b2.lit[Math.max(0, Math.min(SHADES - 1, Math.floor(light * SHADES)))];
      lp.moveTo(Q[0][0], Q[0][1]); lp.lineTo(Q[1][0], Q[1][1]); lp.lineTo(Q[2][0], Q[2][1]); lp.lineTo(Q[3][0], Q[3][1]); lp.closePath();
      b2.any = true;
    }
    // Líneas: el contorno brilla más; lo que da la espalda a la cámara no se dibuja (queda tapado),
    // salvo en la capa y la capucha, que se ven por dentro.
    for (i = 0; i < M.l.length; i++) {
      var pl = M.l[i].p, ns = M.l[i].n, kind = M.l[i].k, two = M.l[i].two, fa = ns ? toCam(ns[0], NC)[2] : 0, fb;
      project(pl[0], A);
      for (j = 1; j < pl.length; j++) {
        project(pl[j], B);
        var d = Math.max(0, Math.min(1, ((A[2] + B[2]) / 2 + 1) / 2)), v;
        if (ns) {
          fb = toCam(ns[j], NC)[2];
          var ff = (fa + fb) / 2;
          fa = fb;
          if (ff < -0.15 && !two) { A[0] = B[0]; A[1] = B[1]; A[2] = B[2]; continue; }
          var rimL = 1 - Math.abs(ff);
          v = ff < -0.15 ? 0.1 : (0.2 + 0.8 * rimL * rimL) * (0.75 + 0.25 * d);
        } else v = 0.3 + 0.55 * d;
        var lv = Math.max(0, Math.min(LEVELS - 1, Math.floor(v * LEVELS)));
        var bb = bucket(slice((A[2] + B[2]) / 2));
        var lpth = bb[kind][lv];
        lpth.moveTo(A[0] + jit(A[1]), A[1]); lpth.lineTo(B[0] + jit(B[1]), B[1]);
        bb.any = true;
        A[0] = B[0]; A[1] = B[1]; A[2] = B[2];
      }
    }
    // Pintado de atrás hacia adelante, por rebanadas de profundidad.
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (s = 0; s < SLICES; s++) {
      var o = S[s];
      if (!o || !o.any) continue;
      ctx.fillStyle = 'rgba(4, 10, 7, 0.82)'; ctx.fill(o.dark);
      for (k = 0; k < SHADES; k++) { ctx.fillStyle = 'rgba(' + PHOS + ', ' + (0.015 + 0.2 * (k / (SHADES - 1))).toFixed(3) + ')'; ctx.fill(o.lit[k]); }
      for (k = 0; k < LEVELS; k++) {
        ctx.lineWidth = Math.max(0.55, K * (0.004 + 0.004 * k / LEVELS));
        ctx.strokeStyle = 'rgba(' + PHOS + ', ' + ALPHA.b[k] + ')'; ctx.stroke(o.b[k]);
      }
      for (k = 0; k < LEVELS; k++) {
        ctx.lineWidth = Math.max(0.75, K * (0.006 + 0.005 * k / LEVELS));
        ctx.strokeStyle = 'rgba(' + PHOS + ', ' + ALPHA.h[k] + ')'; ctx.stroke(o.h[k]);
      }
    }
  }

  // --- Emisor: anillos en el suelo, marcas que giran y el haz de luz ---
  function emitter(ctx, t, front) {
    var save = [cs, sn, BOB], dial = -(t / 30000) * TAU;
    BOB = 0;
    var P = [0, 0, 0], Q = [0, 0, 0];
    function ellipse(r, y, alpha, half) {
      ctx.beginPath();
      for (var q = 0; q <= 64; q++) {
        var a = TAU * q / 64;
        cs = 1; sn = 0;
        project([r * sin(a), y, r * cos(a)], P);
        var isFront = P[2] >= 0;
        if (q && isFront === (half > 0)) ctx.lineTo(P[0], P[1]); else ctx.moveTo(P[0], P[1]);
      }
      ctx.strokeStyle = 'rgba(' + PHOS + ', ' + alpha + ')'; ctx.stroke();
    }
    var Y = -1.12;
    ctx.lineWidth = 1;
    ellipse(1.35, Y, front ? 0.55 : 0.2, front ? 1 : -1);
    ellipse(1.05, Y, front ? 0.35 : 0.14, front ? 1 : -1);
    ellipse(0.7, Y, front ? 0.25 : 0.1, front ? 1 : -1);
    // Marcas graduadas que giran despacio.
    ctx.beginPath();
    for (var k = 0; k < 48; k++) {
      var a = dial + TAU * k / 48;
      cs = 1; sn = 0;
      project([1.42 * sin(a), Y, 1.42 * cos(a)], P);
      if ((P[2] >= 0) !== front) continue;
      project([(k % 12 ? 1.5 : 1.6) * sin(a), Y, (k % 12 ? 1.5 : 1.6) * cos(a)], Q);
      ctx.moveTo(P[0], P[1]); ctx.lineTo(Q[0], Q[1]);
    }
    ctx.strokeStyle = 'rgba(' + PHOS + ', ' + (front ? 0.45 : 0.18) + ')'; ctx.stroke();
    if (!front) {
      // Haz: un trapecio que se desvanece hacia arriba.
      cs = 1; sn = 0;
      var l0 = project([-1.2, Y, 0], [0, 0, 0]), r0 = project([1.2, Y, 0], [0, 0, 0]);
      var l1 = project([-1.7, 3.3, 0], [0, 0, 0]), r1 = project([1.7, 3.3, 0], [0, 0, 0]);
      var g = ctx.createLinearGradient(0, l0[1], 0, l1[1]);
      g.addColorStop(0, 'rgba(' + PHOS + ', 0.13)'); g.addColorStop(0.55, 'rgba(' + PHOS + ', 0.04)'); g.addColorStop(1, 'rgba(' + PHOS + ', 0)');
      ctx.fillStyle = g;
      BEAM = new Path2D();
      BEAM.moveTo(l0[0], l0[1]); BEAM.lineTo(r0[0], r0[1]); BEAM.lineTo(r1[0], r1[1]); BEAM.lineTo(l1[0], l1[1]); BEAM.closePath();
      ctx.fill(BEAM);
    }
    cs = save[0]; sn = save[1]; BOB = save[2];
  }

  function draw(c, t) {
    var ctx = c.ctx, w = c.w, h = c.h;
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    K = Math.min(h * 0.92 / 4.3, w * 0.9 / 3.4);
    c.K = K;
    if (K < 8) return;
    CX = w / 2; CY = h / 2;
    cs = cos(spin); sn = sin(spin); cp = cos(VIEW_PITCH); sp = sin(VIEW_PITCH);
    var crt = root.dataset.crt === 'on';

    // Interferencia ocasional: unas franjas se desplazan y el holograma titila.
    var glitch = !reduced && (t % 7300) < 180, flick = glitch ? 0.55 + Math.random() * 0.4 : 1;
    var band = glitch ? CY + (Math.random() - 0.5) * K * 3 : 0, shift = glitch ? (Math.random() - 0.5) * K * 0.25 : 0;
    function jit(y) { return glitch && Math.abs(y - band) < K * 0.35 ? shift : 0; }

    BOB = 0; // de pie sobre el emisor: no flota
    ctx.globalAlpha = flick;
    emitter(ctx, t, false);
    // Sombra de contacto bajo los pies y la culata.
    var g0 = project([0.02, -1.1, 0.15], [0, 0, 0]);
    ctx.save(); ctx.translate(g0[0], g0[1]); ctx.scale(1, 0.3);
    var shg = ctx.createRadialGradient(0, 0, 0, 0, 0, K * 0.85);
    shg.addColorStop(0, 'rgba(0, 0, 0, 0.6)'); shg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shg; ctx.beginPath(); ctx.arc(0, 0, K * 0.85, 0, TAU); ctx.fill(); ctx.restore();
    var DYN = dynamic(reduced ? 0 : t);
    strokeMesh(ctx, { l: STATIC.l.concat(DYN.l), q: STATIC.q.concat(DYN.q) }, crt, jit);
    emitter(ctx, t, true);

    if (!reduced) dust(ctx, t);

    // Barrido de escaneo que sube por el haz.
    if (!reduced) {
      var top = CY - K * 2.6, bottom = CY + K * 2.3, sy = bottom - ((t % 4200) / 4200) * (bottom - top);
      var sg = ctx.createLinearGradient(0, sy, 0, sy + K * 0.5);
      sg.addColorStop(0, 'rgba(' + PHOS + ', 0.22)'); sg.addColorStop(1, 'rgba(' + PHOS + ', 0)');
      ctx.save(); ctx.clip(BEAM);
      ctx.fillStyle = sg; ctx.fillRect(CX - K * 2, sy, K * 4, K * 0.5);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  var states = canvases.map(function (cv) { return { cv: cv, ctx: cv.getContext('2d'), w: 0, h: 0, dpr: 1 }; });
  function fit(c) {
    var r = c.cv.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width || !r.height) { c.w = 0; return; }
    if (r.width !== c.w || r.height !== c.h || dpr !== c.dpr) {
      c.w = r.width; c.h = r.height; c.dpr = dpr;
      c.cv.width = Math.round(r.width * dpr); c.cv.height = Math.round(r.height * dpr);
    }
  }
  // Visible: mostrado (idioma y pantalla actuales) y dentro de la parte visible del desplazamiento.
  var scroller = document.getElementById('pantalla');
  function visible(c) {
    if (!c.cv.getClientRects().length) return false;
    var r = c.cv.getBoundingClientRect(), v = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    return r.height > 0 && r.bottom > v.top && r.top < v.bottom;
  }

  // Giro: automático (una vuelta cada PERIOD) y arrastrable, con inercia al soltar.
  var PERIOD = 22000, AUTO = TAU / PERIOD, spin = reduced ? -0.45 : 0, vel = AUTO, drag = null;
  var t0 = performance.now(), last = 0, prev = t0;
  function tick(now) {
    var dt = Math.min(now - prev, 100); prev = now;
    if (drag || reduced) return;
    vel += (AUTO - vel) * Math.min(1, dt / 900);
    spin += vel * dt;
  }
  function paint(now) { states.forEach(function (c) { if (visible(c)) { fit(c); if (c.w) draw(c, reduced ? 0 : now - t0); } }); }
  function frame(now) {
    tick(now);
    if (!document.hidden && (now - last > 32 || drag)) { last = now; paint(now); }
    if (!reduced) requestAnimationFrame(frame);
  }
  function redraw() { paint(performance.now()); }

  states.forEach(function (c) {
    var cv = c.cv;
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      drag = { id: ev.pointerId, x: ev.clientX, t: performance.now(), v: 0, K: c.K || 60 };
      cv.classList.add('is-dragging');
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x, now = performance.now(), da = dx / (drag.K * 1.6);
      spin += da;
      drag.v = da / Math.max(1, now - drag.t);
      drag.x = ev.clientX; drag.t = now;
      if (reduced) redraw();
    });
    function end(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      vel = performance.now() - drag.t > 80 ? AUTO : drag.v;
      drag = null; cv.classList.remove('is-dragging');
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
  });

  window.addEventListener('resize', redraw);
  new MutationObserver(function () { requestAnimationFrame(redraw); }).observe(root, { attributes: true, attributeFilter: ['data-lang', 'data-crt', 'data-view'] });
  if (reduced && scroller) scroller.addEventListener('scroll', function () { requestAnimationFrame(redraw); }, { passive: true });
  if (reduced) redraw(); else requestAnimationFrame(frame);
})();
