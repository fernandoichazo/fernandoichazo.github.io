// Holograma del operador (perfil): calco del script de la vista perfil.html.
(function () {
  // ---------- Holograma del caminante ----------
  // Un ranger del yermo en alambre de fósforo: casco y máscara de gas, peto de placas, gabardina
  // larga de cuello alto con esclavina, vaqueros, botas y el tanque de filtros a la espalda. Se
  // proyecta en perspectiva sobre un emisor: gira sobre sí mismo, las líneas lejanas se atenúan, la
  // gabardina se mueve con el viento y flota polvo en el haz. Se gira arrastrando, con inercia al soltar.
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
  // mer generatrices; mat material de las caras (false: sin caras); two si se ve por dentro;
  // arc(y) → [a0, a1] limita la superficie a ese arco (paneles, placas que solo cubren el frente).
  function loft(m, S0, k, o) {
    o = o || {};
    var S = smooth(S0, o.sub == null ? 2 : o.sub), N = o.n || 40, M = o.mer == null ? 10 : o.mer, NQ = o.nq || 24;
    function at(sec, f) {
      var a;
      if (o.arc) { var ar = o.arc(sec.y); a = ar[0] + (ar[1] - ar[0]) * f; }
      else { var g = o.gap ? o.gap(sec.y) : 0; a = g + (TAU - 2 * g) * f; }
      var w = o.wob ? o.wob(a, sec.y) : 1;
      var dy = o.drop ? o.drop(a, sec) : 0;
      return { p: [sec.x + sec.rx * w * sin(a), sec.y - dy, sec.z + sec.rz * w * cos(a)], n: [sin(a) * sec.rz, 0, cos(a) * sec.rx] };
    }
    S.forEach(function (sec, i) {
      if (sec.syn || sec.skip) return;
      var pts = [], ns = [];
      for (var q = 0; q <= N; q++) { var r = at(sec, q / N); pts.push(r.p); ns.push(r.n); }
      poly(m, pts, ns, sec.k || k, (o.seed || 0) + i, sec.cut != null ? sec.cut : (o.cut || 0), o.two);
    });
    var closed = !o.gap && !o.arc;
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

  // --- La figura: un ranger del yermo (1 unidad ≈ 0,5 m; suelo en y = -1.1) ---
  // Casco de acero y máscara de gas de dos lentes con respirador; peto de placas con bandolera;
  // cinturón y canana cruzada; vaqueros con correa en el muslo; botas de trabajo y guantes; vendas
  // en los antebrazos; gabardina larga y abierta, de cuello alto con esclavina y abertura atrás, y
  // el tanque de filtros a la espalda. De pie, en guardia, con los brazos a los costados.
  var HIPX = 0;
  var TORSO = [
    { y: 1.92, x: 0, z: -0.01, rx: 0.37, rz: 0.2 }, { y: 1.75, x: 0, z: 0.01, rx: 0.355, rz: 0.225 },
    { y: 1.58, x: 0, z: 0.02, rx: 0.335, rz: 0.225 }, { y: 1.4, x: 0, z: 0.015, rx: 0.305, rz: 0.205 },
    { y: 1.22, x: 0, z: 0.005, rx: 0.29, rz: 0.195 }, { y: 1.05, x: 0, z: 0, rx: 0.315, rz: 0.205 },
    { y: 0.9, x: 0, z: 0, rx: 0.335, rz: 0.215 }, { y: 0.76, x: 0, z: 0, rx: 0.315, rz: 0.205 }
  ];
  function torsoAt(y) {
    if (y >= TORSO[0].y) return TORSO[0];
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
  // Secciones del torso agrandadas, para piezas que lo envuelven (peto, placas).
  function shellSecs(ys, off) { return ys.map(function (y) { var s = torsoAt(y); return { y: y, x: s.x, z: s.z, rx: s.rx + off, rz: s.rz * 1.03 + off }; }); }
  // Óvalo sobre un plano (centro y normal): lentes, pernos, agujeros. Devuelve sus puntos.
  function disc(m, c, n, rx, ry, k, seg) {
    n = norm(n);
    var u = norm(cross([0, 1, 0], n)), v = cross(n, u), pts = [], ns = [];
    for (var i = 0; i <= seg; i++) {
      var a = TAU * i / seg;
      pts.push([c[0] + u[0] * cos(a) * rx + v[0] * sin(a) * ry, c[1] + u[1] * cos(a) * rx + v[1] * sin(a) * ry, c[2] + u[2] * cos(a) * rx + v[2] * sin(a) * ry]);
      ns.push(n);
    }
    m.l.push({ p: pts, n: ns, k: k });
    return pts;
  }
  // Óvalo relleno (las caras tapan lo de atrás).
  function plate(m, c, n, rx, ry, k, seg, mat) {
    var pts = disc(m, c, n, rx, ry, k, seg);
    for (var i = 0; i < seg; i++) quad(m, c, pts[i], pts[i + 1], c, norm(n), mat);
    return pts;
  }
  // Anillo horizontal con normales (se oculta lo que da la espalda).
  function ring(m, cx, cy, cz, rx, rz, n, k, a0, a1) {
    var pts = ringPts(cx, cy, cz, rx, rz, n, a0, a1), A0 = a0 || 0, A1 = a1 == null ? TAU : a1;
    m.l.push({ p: pts, n: pts.map(function (p, i) { var a = A0 + (A1 - A0) * i / n; return [sin(a), 0, cos(a)]; }), k: k });
  }

  var STATIC = mesh();
  (function build(m) {
    var q, a, pts, i;
    // Casco de acero: cúpula alta y lisa; el ala, con su labio, cae justo sobre los lentes al frente
    // y baja sobre las orejas y la nuca. Correa de las gafas alrededor y barboquejo a los lados.
    var HZ = 0.03;
    function helmetDrop(a2) { return 0.06 * Math.max(0, -cos(a2)) + 0.03 * Math.abs(sin(a2)); }
    loft(m, [
      { y: 2.64, x: 0, z: HZ, rx: 0.03, rz: 0.03 }, { y: 2.628, x: 0, z: HZ, rx: 0.1, rz: 0.11 },
      { y: 2.6, x: 0, z: HZ, rx: 0.155, rz: 0.17 }, { y: 2.555, x: 0, z: HZ - 0.003, rx: 0.194, rz: 0.211 },
      { y: 2.5, x: 0, z: HZ - 0.006, rx: 0.214, rz: 0.233 }, { y: 2.44, x: 0, z: HZ - 0.01, rx: 0.224, rz: 0.243 },
      { y: 2.385, x: 0, z: HZ - 0.012, rx: 0.229, rz: 0.249 }
    ], 'b', { n: 36, mer: 12, nq: 28, mat: 'metal', seed: 30, sub: 1,
      drop: function (a2, sec) { return sec.y < 2.4 ? helmetDrop(a2) : 0; } });
    // Labio del ala: un aro grueso, algo abierto hacia afuera.
    loft(m, [
      { y: 2.39, x: 0, z: HZ - 0.012, rx: 0.231, rz: 0.251, k: 'h' }, { y: 2.37, x: 0, z: HZ - 0.013, rx: 0.243, rz: 0.263, k: 'h' },
      { y: 2.355, x: 0, z: HZ - 0.014, rx: 0.239, rz: 0.259, k: 'h' }
    ], 'b', { n: 40, mer: 0, sub: 0, nq: 30, mat: 'metal', drop: function (a2) { return helmetDrop(a2); } });
    ring(m, 0, 2.455, HZ - 0.01, 0.223, 0.242, 40, 'b'); // correa de las gafas
    [-1, 1].forEach(function (s) {
      var pts2 = curve([[s * 0.222, 2.36, 0.0], [s * 0.19, 2.25, 0.03], [s * 0.14, 2.14, 0.07], [s * 0.07, 2.08, 0.1], [0, 2.07, 0.105]], 4);
      m.l.push({ p: pts2, n: null, k: 'b' });
      disc(m, [s * 0.224, 2.36, 0.0], [s, 0, 0], 0.016, 0.016, 'h', 8); // remache del barboquejo
    });

    // Capucha de goma bajo el casco (la cabeza entera) y, encima, la careta rígida con su borde.
    loft(m, [
      { y: 2.39, x: 0, z: 0.03, rx: 0.152, rz: 0.165 }, { y: 2.3, x: 0, z: 0.035, rx: 0.158, rz: 0.175 },
      { y: 2.22, x: 0, z: 0.04, rx: 0.146, rz: 0.168 }, { y: 2.15, x: 0, z: 0.045, rx: 0.118, rz: 0.145 },
      { y: 2.09, x: 0, z: 0.04, rx: 0.08, rz: 0.11 }
    ], 'b', { n: 32, mer: 10, nq: 24, mat: 'rubber', seed: 40 });
    var FACE = [
      { y: 2.375, x: 0, z: 0.04, rx: 0.16, rz: 0.172, k: 'h' }, { y: 2.31, x: 0, z: 0.045, rx: 0.166, rz: 0.19 },
      { y: 2.24, x: 0, z: 0.05, rx: 0.156, rz: 0.188 }, { y: 2.17, x: 0, z: 0.055, rx: 0.128, rz: 0.168 },
      { y: 2.105, x: 0, z: 0.055, rx: 0.088, rz: 0.13, k: 'h' }
    ];
    loft(m, FACE, 'b', { n: 30, mer: 8, nq: 22, mat: 'metal', seed: 45, edgeK: 'h',
      arc: function (y) { var hw = 1.45 - Math.max(0, 2.24 - y) * 2.2; return [-hw, hw]; } });
    // Lentes redondos grandes en su bisel grueso, girados hacia afuera y algo hacia abajo.
    [-1, 1].forEach(function (s) {
      var th = s * 0.42, n = norm([sin(th), -0.08, cos(th)]), c = [s * 0.074, 2.3, 0.218];
      var o1 = disc(m, c, n, 0.068, 0.064, 'h', 24);                    // borde exterior del bisel
      var top = add(c, n, 0.022);
      var o2 = disc(m, top, n, 0.062, 0.058, 'h', 24);                  // canto del bisel
      for (q = 0; q < 24; q++) { a = TAU * (q + 0.5) / 24; quad(m, o1[q], o1[q + 1], o2[q + 1], o2[q], add(n, [sin(a) * 0.5, cos(a) * 0.5, 0], 1), 'metal'); }
      var i1 = disc(m, add(top, n, 0.002), n, 0.05, 0.047, 'h', 24);   // aro interior
      for (q = 0; q < 24; q++) quad(m, o2[q], o2[q + 1], i1[q + 1], i1[q], n, 'metal');
      plate(m, add(top, n, -0.006), n, 0.049, 0.046, 'b', 24, 'lens'); // cristal, algo hundido
      disc(m, add(top, n, -0.005), n, 0.043, 0.04, 'h', 20);           // brillo del cristal
      disc(m, add(top, n, -0.004), n, 0.028, 0.026, 'b', 16);          // reflejo
    });
    // Puente entre los lentes que baja hasta el respirador.
    m.l.push({ p: curve([[0, 2.36, 0.205], [0, 2.31, 0.228], [0, 2.255, 0.245], [0, 2.215, 0.255]], 4), n: null, k: 'h' });
    // Respirador: cuerpo redondeado que avanza hacia abajo, con fuelle de anillos y rejilla al frente.
    var R0 = [0, 2.205, 0.2], R1 = [0, 2.145, 0.3];
    limb(m, [R0, lerp(R0, R1, 0.5), R1], [0.078, 0.074, 0.066], 'b', { per: 3, step: 3, gens: 12, mat: 'metal' });
    for (i = 0; i < 4; i++) {
      var rc = lerp(R0, R1, 0.18 + i * 0.17), rr0 = 0.08 - i * 0.003;
      limb(m, [add(rc, norm([0, -0.6, 1]), -0.009), add(rc, norm([0, -0.6, 1]), 0.009)], [rr0, rr0], 'h', { per: 1, step: 1, gens: 12, mat: 'metal' });
    }
    var fn = norm([0, -0.6, 1]);
    plate(m, add(R1, fn, 0.004), fn, 0.068, 0.066, 'h', 24, 'metal');
    disc(m, add(R1, fn, 0.008), fn, 0.052, 0.05, 'h', 20);
    for (i = -2; i <= 2; i++) {
      var gx = i * 0.019, gh = 0.036 * Math.sqrt(1 - Math.pow(i / 2.6, 2));
      var gc = add(R1, fn, 0.01);
      m.l.push({ p: [[gc[0] + gx, gc[1] + gh * 0.86, gc[2] + gh * 0.5], [gc[0] + gx, gc[1] - gh * 0.86, gc[2] - gh * 0.5]], n: null, k: 'b' });
    }
    // Filtros laterales: dos latas cortas bajo los pómulos, apuntando hacia afuera y abajo.
    [-1, 1].forEach(function (s) {
      var F0 = [s * 0.12, 2.2, 0.135], F1 = [s * 0.175, 2.155, 0.17], fd = norm(sub(F1, F0));
      limb(m, [F0, F1], [0.034, 0.038], 'b', { per: 2, step: 2, gens: 10, mat: 'metal' });
      limb(m, [add(F1, fd, -0.012), F1], [0.041, 0.041], 'h', { per: 1, step: 1, gens: 10, mat: 'metal' });
      plate(m, add(F1, fd, 0.002), fd, 0.036, 0.036, 'h', 16, 'metal');
      disc(m, add(F1, fd, 0.004), fd, 0.018, 0.018, 'b', 10);
    });
    // Mentonera: el borde inferior de la careta se cierra bajo el respirador.
    m.l.push({ p: curve([[-0.1, 2.14, 0.17], [-0.05, 2.105, 0.2], [0, 2.095, 0.21], [0.05, 2.105, 0.2], [0.1, 2.14, 0.17]], 4), n: null, k: 'b' });

    // Cuello de goma y la placa redonda de la garganta (sin número).
    limb(m, [[0, 1.9, -0.01], [0, 2.12, 0.04]], [0.09, 0.08], 'b', { per: 4, step: 4, gens: 8, mat: 'rubber' });
    var gn = [0, 0.35, 1];
    plate(m, [0, 1.99, 0.17], gn, 0.088, 0.072, 'h', 24, 'metal');
    disc(m, [0, 1.991, 0.174], gn, 0.07, 0.056, 'b', 20);
    [-1, 1].forEach(function (s) { disc(m, [s * 0.058, 1.99, 0.176], gn, 0.009, 0.009, 'h', 6); });

    // Torso: camisa de lona con arrugas; se frunce bajo el cinturón.
    loft(m, TORSO, 'b', {
      n: 40, mer: 12, cut: 0.03, nq: 28,
      wob: function (a2, y) { var bunch = y < 1.1 && y > 0.85 ? 1 : 0.35; return 1 + bunch * (0.022 * sin(a2 * 9 + y * 11) + 0.012 * sin(a2 * 15 - y * 7)); }
    });

    // Peto: placa pectoral con quilla al centro y pectorales marcados.
    var CH = shellSecs([1.9, 1.82, 1.72, 1.62, 1.54, 1.49], 0.035);
    CH[0].k = 'h'; CH[CH.length - 1].k = 'h';
    loft(m, CH, 'b', { arc: function () { return [-1.35, 1.35]; }, n: 28, mer: 8, nq: 20, mat: 'metal', edgeK: 'h', sub: 1 });
    onTorso(m, [[0, 1.88], [0, 1.7], [0, 1.52]], 'h', 0.052);
    [-1, 1].forEach(function (s) {
      onTorso(m, [[0, 1.6], [s * 0.12, 1.58], [s * 0.22, 1.64], [s * 0.29, 1.74]], 'b', 0.05);
      onTorso(m, [[s * 0.06, 1.88], [s * 0.18, 1.84], [s * 0.3, 1.86]], 'b', 0.048);
      [[0.25, 1.56], [0.28, 1.8]].forEach(function (r) { var c = surf(s * r[0], r[1], 0.05); disc(m, c, [s * 0.6, 0, 1], 0.012, 0.012, 'h', 6); });
    });
    // Tres placas abdominales superpuestas.
    [[1.47, 1.37], [1.35, 1.26], [1.24, 1.15]].forEach(function (b, j) {
      var S2 = shellSecs([b[0], (b[0] + b[1]) / 2, b[1]], 0.03 - j * 0.003);
      S2[0].k = 'h'; S2[2].k = 'h';
      loft(m, S2, 'b', { arc: function () { return [-1.1 + j * 0.06, 1.1 - j * 0.06]; }, n: 22, mer: 6, nq: 16, mat: 'metal', sub: 0, edgeK: 'h' });
    });
    onTorso(m, [[0, 1.47], [0, 1.15]], 'b', 0.045);

    // Bandolera: del hombro derecho a la cadera izquierda, con hebilla.
    var B0 = [-0.21, 1.92], B1 = [0.31, 1.03], bd = norm([B1[0] - B0[0], B1[1] - B0[1], 0]), bp = [-bd[1], bd[0]];
    [-1, 1].forEach(function (e) {
      pts = []; for (q = 0; q <= 10; q++) { var tq = q / 10; pts.push([B0[0] + (B1[0] - B0[0]) * tq + bp[0] * 0.028 * e, B0[1] + (B1[1] - B0[1]) * tq + bp[1] * 0.028 * e]); }
      onTorso(m, pts, 'h', 0.075, 2);
    });
    for (q = 1; q < 10; q += 2) {
      var tb = q / 10, mx = B0[0] + (B1[0] - B0[0]) * tb, my = B0[1] + (B1[1] - B0[1]) * tb;
      onTorso(m, [[mx - bp[0] * 0.018, my - bp[1] * 0.018], [mx + bp[0] * 0.018, my + bp[1] * 0.018]], 'b', 0.078, 1);
    }
    var bkc = surf(-0.08, 1.7, 0.085);
    m.l.push({ p: [[bkc[0] - 0.035, bkc[1] + 0.03, bkc[2]], [bkc[0] + 0.035, bkc[1] + 0.03, bkc[2]], [bkc[0] + 0.035, bkc[1] - 0.03, bkc[2]], [bkc[0] - 0.035, bkc[1] - 0.03, bkc[2]], [bkc[0] - 0.035, bkc[1] + 0.03, bkc[2]]], n: null, k: 'h' });

    // Cinturón ancho con hebilla.
    loft(m, [{ y: 1.0, x: HIPX, z: 0, rx: 0.335, rz: 0.226 }, { y: 0.93, x: HIPX, z: 0, rx: 0.345, rz: 0.232 }], 'h', {
      n: 40, mer: 0, sub: 0, nq: 28, mat: 'leather', drop: function (a2) { return 0.012 * Math.max(0, cos(a2)); }
    });
    var bc = surf(HIPX, 0.95, 0.03);
    m.l.push({ p: [[HIPX - 0.05, 0.985, bc[2]], [HIPX + 0.05, 0.985, bc[2]], [HIPX + 0.05, 0.905, bc[2]], [HIPX - 0.05, 0.905, bc[2]], [HIPX - 0.05, 0.985, bc[2]]], n: null, k: 'h' });
    line(m, [HIPX - 0.02, 0.945, bc[2] + 0.004], [HIPX + 0.045, 0.945, bc[2] + 0.004], 'h');
    // Canana: cruza la cadera en diagonal, con los cartuchos asomando al frente.
    function cana(a2, dy) { return [HIPX + 0.372 * sin(a2), 0.85 - 0.075 * sin(a2) - 0.03 * Math.max(0, cos(a2)) + dy, 0.252 * cos(a2)]; }
    var ct = [], cb = [], cn = [], NC2 = 40;
    for (q = 0; q <= NC2; q++) { a = TAU * q / NC2; ct.push(cana(a, 0.024)); cb.push(cana(a, -0.024)); cn.push([sin(a), 0, cos(a)]); }
    m.l.push({ p: ct, n: cn, k: 'h' }); m.l.push({ p: cb, n: cn, k: 'h' });
    for (q = 0; q < NC2; q++) { a = TAU * (q + 0.5) / NC2; quad(m, ct[q], ct[q + 1], cb[q + 1], cb[q], [sin(a), 0, cos(a)], 'leather'); }
    for (q = -14; q <= 14; q++) {
      a = q * 0.08;
      var c0 = cana(a, 0.02), nn = [sin(a), 0, cos(a)], c1 = [c0[0], c0[1] + 0.05, c0[2] + 0.004];
      m.l.push({ p: [add(c0, nn, 0.006), add(c1, nn, 0.006)], n: [nn, nn], k: 'b' });
      m.l.push({ p: [add(c1, nn, 0.006), add(add(c1, [0, 1, 0], 0.012), nn, 0.006)], n: [nn, nn], k: 'h' });
    }

    // Piernas: vaqueros rectos con arrugas en la rodilla y amontonados en el tobillo.
    [-1, 1].forEach(function (s) {
      var P = [[s * 0.155, 0.82, 0], [s * 0.168, 0.42, 0.012], [s * 0.175, 0.02, 0.03], [s * 0.188, -0.42, 0.005], [s * 0.198, -0.82, 0]];
      var R = [0.17, 0.148, 0.12, 0.112, 0.114];
      limb(m, P, R, 'b', { per: 5, step: 2, gens: 10, seed: 200 + s, cloth: 0.04, folds: [[0, 0.1, 2], [1, 0.75, 3], [3, 0.55, 4]] });
      pts = curve(P.map(function (p, j) { return [p[0] + s * R[j] * 1.02, p[1], p[2]]; }), 4);
      m.l.push({ p: pts, n: pts.map(function () { return [s, 0, 0]; }), k: 'b' }); // costura exterior
      if (s < 0) {
        // Correa en el muslo derecho con la funda por fuera.
        [0.58, 0.44].forEach(function (y) {
          var tq = (0.82 - y) / 0.4, c = lerp(P[0], P[1], tq), r = 0.17 + (0.148 - 0.17) * tq + 0.008;
          limb(m, [[c[0], y + 0.018, c[2]], [c[0], y - 0.018, c[2]]], [r, r], 'h', { per: 1, step: 1, gens: 8, mat: 'leather' });
        });
        loft(m, [{ y: 0.64, x: -0.33, z: 0.03, rx: 0.03, rz: 0.07 }, { y: 0.5, x: -0.335, z: 0.035, rx: 0.038, rz: 0.08 }, { y: 0.34, x: -0.33, z: 0.035, rx: 0.034, rz: 0.07 }, { y: 0.3, x: -0.325, z: 0.03, rx: 0.02, rz: 0.04 }], 'b', { n: 18, mer: 6, nq: 12, mat: 'leather' });
      } else {
        // Rotos en el muslo y la rodilla.
        [[0.2, 0.5, 0.15], [0.15, 0.34, 0.158], [0.21, 0.2, 0.148], [0.16, 0.02, 0.148]].forEach(function (r, j) {
          pts = disc(m, [r[0], r[1], r[2]], [0.3 * (r[0] - 0.17) / 0.05, 0, 1], 0.022 + 0.008 * wear(j, 4), 0.011, 'b', 9);
        });
      }
      // Bota de trabajo baja, con cordones, puntera y suela.
      var bx = s * 0.2, bz = 0;
      loft(m, [
        { y: -0.78, x: bx, z: bz, rx: 0.106, rz: 0.112, k: 'h' }, { y: -0.88, x: bx, z: bz + 0.01, rx: 0.1, rz: 0.115 },
        { y: -0.96, x: bx, z: bz + 0.05, rx: 0.1, rz: 0.16 }, { y: -1.01, x: bx, z: bz + 0.085, rx: 0.103, rz: 0.2 },
        { y: -1.05, x: bx, z: bz + 0.095, rx: 0.106, rz: 0.212 }
      ], 'b', { n: 30, mer: 10, seed: 300 + s, cut: 0.03, nq: 20, mat: 'leather' });
      loft(m, [{ y: -1.05, x: bx, z: bz + 0.095, rx: 0.112, rz: 0.222 }, { y: -1.1, x: bx, z: bz + 0.095, rx: 0.112, rz: 0.222 }], 'h', { n: 30, mer: 12, sub: 0, nq: 20, mat: 'leather' });
      ring(m, bx, -1.0, bz + 0.11, 0.096, 0.18, 14, 'b', -1.15, 1.15);
      pts = []; for (q = 0; q <= 6; q++) pts.push([bx + (q % 2 ? 0.032 : -0.032), -0.86 - q * 0.017, bz + 0.118 + q * 0.008]);
      poly(m, pts, null, 'b');
      // El vaquero se amontona sobre la bota.
      for (i = 0; i < 3; i++) {
        var yb = -0.74 - i * 0.035, ph = wear(i, s) * 6;
        pts = []; for (q = 0; q <= 24; q++) { a = TAU * q / 24; var rr = 0.12 + 0.01 * sin(a * 4 + ph); pts.push([bx + rr * sin(a), yb + 0.018 * sin(a * 3 + ph), bz + 0.005 + rr * 1.05 * cos(a)]); }
        poly(m, pts, null, 'b', 870 + i + s, 0.12);
      }
    });

    // Tanque de filtros a la espalda: placa, tres cilindros con bandas, colectores y la manguera.
    var TZ = -0.375;
    m.l.push({ p: [[-0.15, 1.85, -0.31], [0.15, 1.85, -0.31], [0.15, 1.27, -0.31], [-0.15, 1.27, -0.31], [-0.15, 1.85, -0.31]], n: null, k: 'h' });
    quad(m, [-0.15, 1.85, -0.31], [0.15, 1.85, -0.31], [0.15, 1.27, -0.31], [-0.15, 1.27, -0.31], [0, 0, -1], 'metal');
    [-0.078, 0, 0.078].forEach(function (x) {
      limb(m, [[x, 1.34, TZ], [x, 1.76, TZ]], [0.04, 0.04], 'b', { per: 2, step: 2, gens: 8, mat: 'metal' });
      [1.4, 1.49, 1.58, 1.67].forEach(function (y) { limb(m, [[x, y - 0.014, TZ], [x, y + 0.014, TZ]], [0.045, 0.045], 'h', { per: 1, step: 1, gens: 8, mat: 'metal' }); });
    });
    limb(m, [[-0.14, 1.79, TZ], [0.14, 1.79, TZ]], [0.032, 0.032], 'h', { per: 2, step: 2, gens: 8, mat: 'metal' });
    limb(m, [[-0.14, 1.31, TZ], [0.14, 1.31, TZ]], [0.028, 0.028], 'h', { per: 2, step: 2, gens: 8, mat: 'metal' });
    limb(m, [[0, 1.29, TZ], [0, 1.2, TZ + 0.01]], [0.018, 0.014], 'b', { per: 2, step: 2, gens: 6, mat: 'metal' });
    limb(m, [[0, 1.81, TZ], [0, 1.94, -0.35], [0, 2.04, -0.26], [0, 2.1, -0.16]], [0.022, 0.022, 0.022, 0.02], 'b', { per: 3, step: 1, gens: 6, mat: 'rubber' });
  })(STATIC);

  // Guante caído junto al muslo: puño, palma hacia adentro, dedos algo cerrados y el pulgar.
  function glove(m, s, wr) {
    limb(m, [add(wr, [0, 1, 0], 0.01), [wr[0] + s * 0.004, wr[1] - 0.05, wr[2] + 0.01]], [0.056, 0.05], 'b', { per: 2, step: 2, gens: 8, mat: 'rubber' });
    ellipsoid(m, [wr[0] + s * 0.004, wr[1] - 0.1, wr[2] + 0.015], 0.036, 0.066, 0.058, 'b', 5, 7, 'rubber');
    limb(m, [[wr[0] + s * 0.002, wr[1] - 0.14, wr[2] + 0.03], [wr[0] - s * 0.006, wr[1] - 0.2, wr[2] + 0.045], [wr[0] - s * 0.014, wr[1] - 0.235, wr[2] + 0.012]], [0.043, 0.036, 0.029], 'b', { per: 3, step: 2, gens: 8, mat: 'rubber' });
    limb(m, [[wr[0] - s * 0.03, wr[1] - 0.07, wr[2] + 0.05], [wr[0] - s * 0.046, wr[1] - 0.13, wr[2] + 0.076]], [0.02, 0.016], 'b', { per: 2, step: 2, gens: 6, mat: 'rubber' });
  }
  function interp(S, y) {
    for (var i = 0; i < S.length - 1; i++) {
      var a = S[i], b = S[i + 1];
      if (y <= a.y && y >= b.y) { var t = (a.y - y) / (a.y - b.y); return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, rx: a.rx + (b.rx - a.rx) * t, rz: a.rz + (b.rz - a.rz) * t }; }
    }
    return S[S.length - 1];
  }
  function on(S, a, y, off) { var s = interp(S, y); return [s.x + (s.rx + off) * sin(a), y, s.z + (s.rz + off) * cos(a)]; }

  // Partes que se mueven: la gabardina con el viento, la respiración y los brazos.
  function dynamic(t) {
    var m = mesh(), breath = sin(t / 1700) * 0.008, i, a, pts;
    // Gabardina larga, abierta al frente (más hacia el ruedo) y con abertura atrás desde la cadera.
    var C = [
      { y: 1.96, rx: 0.36, rz: 0.25 }, { y: 1.88, rx: 0.44, rz: 0.29 }, { y: 1.7, rx: 0.44, rz: 0.3 },
      { y: 1.45, rx: 0.41, rz: 0.29 }, { y: 1.2, rx: 0.39, rz: 0.28 }, { y: 1.0, rx: 0.42, rz: 0.295 },
      { y: 0.75, rx: 0.46, rz: 0.32 }, { y: 0.4, rx: 0.5, rz: 0.355 }, { y: 0.0, rx: 0.54, rz: 0.39 },
      { y: -0.45, rx: 0.58, rz: 0.43, k: 'h' }
    ].map(function (c) { var fall = Math.max(0, (1.2 - c.y) / 1.65); c.x = 0.025 * fall * sin(t / 1700); c.z = -0.01 - 0.02 * fall + 0.025 * fall * sin(t / 2100); c.rx *= 1 + breath * (1 - fall); return c; });
    function gap(y) { return Math.min(1.05, 0.48 + Math.max(0, 1.92 - y) * 0.22); }
    function slit(y) { return y > 0.3 ? 0 : (0.3 - y) * 0.13; }
    var coat = {
      n: 30, mer: 9, cut: 0.02, mcut: 0.02, nq: 20, two: true, mat: 'leather', edgeK: 'h',
      wob: function (a2, y) { var fall = Math.max(0, (1.0 - y) / 1.5), tw = y * 1.1 + t / 1500; return 1 + 0.012 * sin(a2 * 5 + y * 4) + fall * (0.045 * sin(a2 * 6 + tw) + 0.02 * sin(a2 * 11 - tw * 0.6)); },
      drop: function (a2, sec) { return sec.y < -0.4 ? 0.015 + 0.09 * wear(Math.round(a2 * 11), 7) * wear(Math.round(a2 * 29), 3) : 0; }
    };
    loft(m, C, 'b', Object.assign({}, coat, { seed: 600, arc: function (y) { return [gap(y), Math.PI - slit(y)]; } }));
    loft(m, C, 'b', Object.assign({}, coat, { seed: 640, arc: function (y) { return [Math.PI + slit(y), TAU - gap(y)]; } }));
    // Costura de la cintura en la espalda y botones en el borde delantero.
    pts = []; var ns = [];
    for (i = 0; i <= 16; i++) { a = Math.PI - 1.3 + 2.6 * i / 16; pts.push(on(C, a, 0.86, 0.012)); ns.push([sin(a), 0, cos(a)]); }
    m.l.push({ p: pts, n: ns, k: 'b' });
    [1.62, 1.38, 1.14, 0.9, 0.66].forEach(function (y) { a = TAU - gap(y) - 0.08; disc(m, on(C, a, y, 0.012), [sin(a), 0, cos(a)], 0.014, 0.014, 'h', 8); });
    // Agujeros de bala y desgarros.
    [[0.95, 0.3], [1.25, 0.12], [-1.2, -0.1], [2.4, 0.2]].forEach(function (h2) { a = h2[0]; disc(m, on(C, a, h2[1], 0.012), [sin(a), 0, cos(a)], 0.016, 0.013, 'h', 8); });

    // Esclavina: el cuello vuelto cae sobre los hombros y en la espalda llega a media escápula.
    var CP = [
      { y: 2.0, x: 0, z: -0.02, rx: 0.3, rz: 0.25 }, { y: 1.94, x: 0, z: -0.02, rx: 0.49, rz: 0.36 },
      { y: 1.83, x: 0, z: -0.025, rx: 0.575, rz: 0.415 }, { y: 1.72, x: 0, z: -0.03, rx: 0.6, rz: 0.44, k: 'h' }
    ];
    loft(m, CP, 'b', { n: 40, mer: 14, seed: 660, nq: 28, two: true, mat: 'leather', edgeK: 'h', cut: 0.015,
      gap: function (y) { return 0.62 + (2.0 - y) * 0.5; },
      wob: function (a2, y) { return 1 + 0.02 * sin(a2 * 5 + 1) + 0.015 * sin(a2 * 9 + y * 6); },
      drop: function (a2, sec) { return sec.y < 1.78 ? 0.2 * Math.pow(Math.max(0, -cos(a2)), 1.5) + 0.03 * Math.max(0, -cos(a2 * 3)) : 0; } });
    [[0.95, 1.8], [1.1, 1.76], [0.85, 1.75]].forEach(function (h2) { a = h2[0]; disc(m, on(CP, a, h2[1], 0.012), [sin(a), 0.4, cos(a)], 0.017, 0.014, 'h', 8); });
    // Cuello alto, abierto al frente, que sube por detrás de la cabeza con el forro a la vista.
    loft(m, [
      { y: 1.97, x: 0, z: -0.03, rx: 0.22, rz: 0.205 }, { y: 2.08, x: 0, z: -0.045, rx: 0.24, rz: 0.225 },
      { y: 2.18, x: 0, z: -0.06, rx: 0.285, rz: 0.26 }, { y: 2.24, x: 0, z: -0.07, rx: 0.32, rz: 0.29, k: 'h' }
    ], 'b', { n: 32, mer: 12, seed: 680, nq: 22, two: true, mat: 'fleece', edgeK: 'h',
      gap: function (y) { return 1.0 + (y - 1.97) * 0.7; },
      wob: function (a2, y) { return 1 + 0.03 * sin(a2 * 7 + y * 12); },
      // Más bajo hacia el frente: sube alto por detrás de la cabeza y se dobla hacia las solapas.
      drop: function (a2, sec) { return (sec.y - 1.97) * 1.3 * Math.pow(Math.max(0, cos(a2)), 0.7); } });
    // Solapas: se abren desde el cuello hasta el pecho.
    [-1, 1].forEach(function (s) {
      var tip = on(C, s < 0 ? TAU - gap(1.5) : gap(1.5), 1.5, 0.01);
      m.l.push({ p: curve([[s * 0.2, 1.97, 0.13], [s * 0.31, 1.84, 0.17], [s * 0.3, 1.68, 0.22], tip], 4), n: null, k: 'h' });
      m.l.push({ p: curve([[s * 0.16, 1.95, 0.16], [s * 0.2, 1.8, 0.24], tip], 4), n: null, k: 'b' });
    });

    // Brazos: mangas anchas con arrugas en el codo, vendas en el antebrazo y guantes.
    var lift = breath * 2;
    [-1, 1].forEach(function (s) {
      var sh = [s * 0.415, 1.84 + lift, -0.01], el = [s * 0.49, 1.33, -0.03], wr = [s * 0.515, 0.88, 0.03];
      limb(m, [sh, lerp(sh, el, 0.5), el, lerp(el, wr, 0.5), wr], [0.13, 0.112, 0.1, 0.098, 0.094], 'b', { per: 3, step: 2, gens: 9, seed: 700 + s, cloth: 0.06, mat: 'leather', folds: [[1, 0.6, 3], [2, 0.05, 2]] });
      for (i = 0; i < 6; i++) {
        var tt = 0.1 + i * 0.135, c1 = lerp(el, wr, tt), c2 = lerp(el, wr, tt + 0.075), rr = 0.104 + 0.006 * wear(i, s), tl = (wear(i, s + 5) - 0.5) * 0.035;
        limb(m, [[c1[0], c1[1] + tl, c1[2]], c2], [rr, rr - 0.002], 'h', { per: 1, step: 1, gens: 6, cloth: 0.05, seed: 740 + i + s * 10, mat: 'cloth' });
      }
      limb(m, [lerp(el, wr, 0.95), add(wr, [0, -1, 0], 0.015)], [0.1, 0.1], 'h', { per: 1, step: 1, gens: 8, mat: 'leather' });
      glove(m, s, wr);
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
  var MAT = { skin: 1.12, cloth: 0.9, leather: 0.78, rubber: 0.62, fleece: 1.05, metal: 1.0, lens: 1.9 };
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
    // Sombra de contacto bajo los pies.
    var g0 = project([0, -1.1, 0.05], [0, 0, 0]);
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
