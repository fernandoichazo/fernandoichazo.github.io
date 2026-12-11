// RobCo Holo-Deck del perfil: una holocinta y su lector de sobremesa en alambre de fósforo.
(function () {
  // Esquema 3D en perspectiva dibujado en canvas, con la misma voz que la puerta de certificaciones
  // y el GeoScope de la portada: anillo graduado, líneas lejanas atenuadas y halo con el CRT encendido.
  // - Clic, Enter o Espacio: se abre la tapa, la cinta baja por la ranura y la tapa se cierra; el
  //   lector la reproduce (carretes girando, onda en la pantalla). Otra vez: la expulsa.
  // - Arrastrar con el botón presionado: gira la vista, con inercia al soltar.
  // La etiqueta de la cinta lleva el nombre y el titular del perfil (data-nombre, data-titular).
  var root = document.documentElement;
  var figures = Array.prototype.slice.call(document.querySelectorAll('.holo'));
  if (!figures.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PHOS = '27, 255, 128', TAU = Math.PI * 2;
  var sin = Math.sin, cos = Math.cos;
  var scroller = document.getElementById('pantalla');
  function beep(f, d) { if (window.__ficBeep) window.__ficBeep(f, d); }

  // ---------- Geometría (y hacia arriba, z hacia quien mira) ----------
  // Cada pieza es una lista de segmentos [x1, y1, z1, x2, y2, z2, peso]; peso 1 = trazo principal.
  function seg(out, a, b, w) { out.push([a[0], a[1], a[2], b[0], b[1], b[2], w]); }
  function loop(out, pts, w) { for (var i = 0; i < pts.length; i++) seg(out, pts[i], pts[(i + 1) % pts.length], w); }
  function rect(out, x0, y0, x1, y1, z, w) { loop(out, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], w); }
  function circleXY(out, cx, cy, r, z, n, w) {
    var pts = [];
    for (var i = 0; i < n; i++) { var a = (i / n) * TAU; pts.push([cx + cos(a) * r, cy + sin(a) * r, z]); }
    loop(out, pts, w);
  }
  // Prisma: el mismo contorno delante (z1) y detrás (z0), unido por aristas.
  function prism(out, outline, z0, z1, wf, wb, we) {
    loop(out, outline.map(function (p) { return [p[0], p[1], z1]; }), wf);
    loop(out, outline.map(function (p) { return [p[0], p[1], z0]; }), wb);
    outline.forEach(function (p) { seg(out, [p[0], p[1], z0], [p[0], p[1], z1], we); });
  }

  // Lector: caja de sobremesa con la ranura arriba, pantalla, mandos y rejilla.
  var RW = 1.1, RB = -1.2, RT = 0.1, RD = 0.45;       // medio ancho, base, techo, media profundidad
  var SX = 0.8, SZ = 0.14;                             // medio ancho y media profundidad de la ranura
  var SCREEN = [-0.95, -0.95, 0.3, -0.2];              // x0, y0, x1, y1 (en la cara delantera)
  var READER = [];
  (function () {
    var R = READER, F = RD;
    prism(R, [[-RW, RB], [RW, RB], [RW, RT], [-RW, RT]], -RD, RD, 1, 0.35, 0.55);
    rect(R, -RW + 0.07, RB + 0.07, RW - 0.07, RT - 0.07, F + 0.005, 0.3);          // marco de la cara
    rect(R, SCREEN[0], SCREEN[1], SCREEN[2], SCREEN[3], F + 0.01, 0.95);          // pantalla
    rect(R, SCREEN[0] - 0.05, SCREEN[1] - 0.05, SCREEN[2] + 0.05, SCREEN[3] + 0.05, F + 0.01, 0.45);
    seg(R, [SCREEN[0] - 0.05, SCREEN[1] - 0.05, F + 0.01], [SCREEN[0], SCREEN[1], F + 0.01], 0.3);
    seg(R, [SCREEN[2] + 0.05, SCREEN[3] + 0.05, F + 0.01], [SCREEN[2], SCREEN[3], F + 0.01], 0.3);
    circleXY(R, 0.68, -0.4, 0.15, F + 0.01, 28, 0.85);                            // mando grande
    circleXY(R, 0.68, -0.4, 0.11, F + 0.05, 24, 0.5);
    circleXY(R, 0.68, -0.8, 0.1, F + 0.01, 22, 0.75);                             // mando pequeño
    for (var k = 0; k < 9; k++) {                                                 // marcas del mando grande
      var a = Math.PI * (1.25 - (k / 8) * 1.5);
      seg(R, [0.68 + cos(a) * 0.19, -0.4 + sin(a) * 0.19, F + 0.01], [0.68 + cos(a) * 0.22, -0.4 + sin(a) * 0.22, F + 0.01], 0.35);
    }
    for (var g = 0; g < 12; g++) {                                                // rejilla bajo la pantalla
      var x = -0.93 + g * 0.11;
      seg(R, [x, -1.1, F + 0.005], [x, -1.03, F + 0.005], 0.4);
    }
    rect(R, 0.45, -1.1, 0.95, -1.03, F + 0.005, 0.35);                            // placa de modelo
    // Techo: la ranura y su canal hacia dentro.
    loop(R, [[-SX, RT, -SZ], [SX, RT, -SZ], [SX, RT, SZ], [-SX, RT, SZ]], 0.9);
    loop(R, [[-SX - 0.07, RT, -SZ - 0.07], [SX + 0.07, RT, -SZ - 0.07], [SX + 0.07, RT, SZ + 0.07], [-SX - 0.07, RT, SZ + 0.07]], 0.35);
    [[-SX, -SZ], [SX, -SZ], [SX, SZ], [-SX, SZ]].forEach(function (c) { seg(R, [c[0], RT, c[1]], [c[0], RT - 0.3, c[1]], 0.25); });
    loop(R, [[-SX, RT - 0.3, -SZ], [SX, RT - 0.3, -SZ], [SX, RT - 0.3, SZ], [-SX, RT - 0.3, SZ]], 0.2);
    // Patas.
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) {
      var x0 = c[0] * (RW - 0.12), z0 = c[1] * (RD - 0.1);
      seg(R, [x0 - 0.07, RB, z0], [x0 - 0.07, RB - 0.06, z0], 0.4);
      seg(R, [x0 + 0.07, RB, z0], [x0 + 0.07, RB - 0.06, z0], 0.4);
      seg(R, [x0 - 0.07, RB - 0.06, z0], [x0 + 0.07, RB - 0.06, z0], 0.4);
    });
  })();

  // Tapa de la ranura: bisagra en el borde trasero; coordenadas locales (dz desde la bisagra).
  var LID = [];
  (function () {
    var L = SZ * 2 + 0.06;
    loop(LID, [[-SX - 0.04, 0, 0], [SX + 0.04, 0, 0], [SX + 0.04, 0, L], [-SX - 0.04, 0, L]], 0.85);
    loop(LID, [[-SX + 0.06, 0.012, 0.05], [SX - 0.06, 0.012, 0.05], [SX - 0.06, 0.012, L - 0.05], [-SX + 0.06, 0.012, L - 0.05]], 0.35);
    loop(LID, [[-0.16, 0, L], [0.16, 0, L], [0.12, 0, L + 0.06], [-0.12, 0, L + 0.06]], 0.6); // pestaña
  })();
  var HINGE_Z = -SZ - 0.03;

  // Holocinta: cartucho con esquinas superiores achaflanadas, agarre estriado, etiqueta y ventana.
  var TW = 0.75, TH = 0.5, TT = 0.1;                  // medio ancho, medio alto, medio grosor
  var LABEL = [-0.62, -0.04, 0.62, 0.3];               // x0, y0, x1, y1 en la cara delantera
  var REEL_X = 0.24, REEL_Y = -0.27, REEL_R = 0.11;
  var TAPE = [];
  (function () {
    var T = TAPE, F = TT + 0.004;
    prism(T, [[-TW, -TH], [TW, -TH], [TW, TH - 0.12], [TW - 0.12, TH], [-TW + 0.12, TH], [-TW, TH - 0.12]], -TT, TT, 1, 0.4, 0.55);
    for (var k = 0; k < 12; k++) {                                                // agarre estriado
      var x = -0.55 + k * 0.1;
      seg(T, [x, TH - 0.15, F], [x, TH - 0.05, F], 0.5);
    }
    rect(T, LABEL[0], LABEL[1], LABEL[2], LABEL[3], F, 0.8);                      // etiqueta
    rect(T, -0.44, -0.42, 0.44, -0.12, F, 0.85);                                  // ventana
    seg(T, [-0.44, -0.42, F], [-0.4, -0.38, F], 0.3); seg(T, [0.44, -0.42, F], [0.4, -0.38, F], 0.3);
    rect(T, -0.4, -0.38, 0.4, -0.16, F, 0.3);
    [-0.55, 0.55].forEach(function (x) {                                          // pestañas de protección
      rect(T, x - 0.06, -TH + 0.03, x + 0.06, -TH + 0.12, F, 0.45);
    });
    seg(T, [-TW, -0.05, F - 0.004], [-TW, -0.05, -F], 0.3);                       // ranuras laterales
    seg(T, [TW, -0.05, F - 0.004], [TW, -0.05, -F], 0.3);
  })();
  var LIFT = 1.35, Y_IN = RT - 0.1 - TH;               // subida al estar fuera; centro dentro del lector

  // ---------- Estado ----------
  var DUR = 2200, YAW0 = -0.5, PITCH0 = -0.2;
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  var font = (getComputedStyle(root).getPropertyValue('--pixel') || 'monospace').trim();

  var states = figures.map(function (fig) {
    var cv = fig.querySelector('.holo__canvas');
    return {
      fig: fig, cv: cv, ctx: cv.getContext('2d'), text: fig.querySelector('.holo__text'),
      w: 0, h: 0, dpr: 1, cy: 0.08, inside: false, p: 0, play: 0, reel: 0, clock: 0,
      yaw: YAW0, pitch: PITCH0, vel: 0, drag: null,
    };
  });

  // ---------- Proyección ----------
  var V = [0, 0, 0], CAM = 7;
  function view(c, x, y, z) {
    y -= c.cy;                                         // centro vertical: sigue a la cinta al entrar
    var cy = cos(c.yaw), sy = sin(c.yaw), cp = cos(c.pitch), sp = sin(c.pitch);
    var x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    V[0] = x1; V[1] = y * cp - z1 * sp; V[2] = y * sp + z1 * cp;
  }
  function project(c, x, y, z, S) {
    view(c, x, y, z); var f = CAM / (CAM - V[2]);
    return [V[0] * f * S, -V[1] * f * S];
  }

  // Texto pegado a un plano frontal (z constante): transformación afín desde tres esquinas.
  function planeText(c, S, box, z, dy, units, paint) {
    var tl = project(c, box[0], box[3] + dy, z, S), tr = project(c, box[2], box[3] + dy, z, S), bl = project(c, box[0], box[1] + dy, z, S);
    var ctx = c.ctx;
    ctx.save();
    ctx.transform(tr[0] - tl[0], tr[1] - tl[1], bl[0] - tl[0], bl[1] - tl[1], tl[0], tl[1]);
    ctx.scale(1 / units[0], 1 / units[1]);
    paint(ctx, units[0], units[1]);
    ctx.restore();
  }
  function fitText(ctx, txt, size, maxW) {
    ctx.font = size + 'px ' + font;
    var m = ctx.measureText(txt).width;
    if (m > maxW) ctx.font = (size * maxW / m).toFixed(2) + 'px ' + font;
  }

  var BUCKETS = 6, paths = [];
  function draw(c, t) {
    var ctx = c.ctx, w = c.w, h = c.h;
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var S = Math.min(w / 3.3, h / 3.4);
    if (S < 10) return;
    var crt = root.dataset.crt === 'on', d = c.fig.dataset;
    ctx.save();
    ctx.translate(w / 2, h / 2);

    // Anillo graduado, como el del GeoScope.
    var Rd = Math.min(w, h) * 0.47, dial = -(t / 90000) * TAU;
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.26)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (var k = 0; k < 72; k++) {
      var a = dial + (k / 72) * TAU, r2 = Rd * (k % 18 === 0 ? 1.06 : 1.03);
      ctx.moveTo(cos(a) * Rd, sin(a) * Rd); ctx.lineTo(cos(a) * r2, sin(a) * r2);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.12)';
    ctx.beginPath(); ctx.arc(0, 0, Rd * 0.97, 0, TAU); ctx.stroke();

    // Línea de tiempo (p de 0 a 1): tapa que se abre, cinta que baja, tapa que se cierra.
    var p = c.p;
    var lid = p < 0.5 ? ease(p / 0.22) : 1 - ease((p - 0.78) / 0.22);
    var down = ease((p - 0.18) / 0.6);
    var bob = reduced ? 0 : 0.035 * sin(t / 900) * (1 - down);
    var ty = Y_IN + LIFT * (1 - down) + bob;
    c.cy = 0.08 - 0.5 * down;
    var ghost = 1 - 0.5 * down;                       // dentro del lector la cinta se ve más tenue

    for (var b = 0; b < BUCKETS; b++) paths[b] = [];
    function put(x1, y1, z1, x2, y2, z2, wgt) {
      view(c, x1, y1, z1); var ax = V[0], ay = V[1], az = V[2];
      view(c, x2, y2, z2); var bx = V[0], by = V[1], bz = V[2];
      var fa = CAM / (CAM - az), fb = CAM / (CAM - bz);
      var depth = Math.max(0, Math.min(1, ((az + bz) / 2 + 1.4) / 2.8)); // 0 lejos, 1 cerca
      var lvl = Math.min(BUCKETS - 1, Math.floor(wgt * (0.3 + 0.7 * depth) * BUCKETS));
      if (lvl < 0) return;
      paths[lvl].push(ax * fa * S, -ay * fa * S, bx * fb * S, -by * fb * S);
    }
    var i, s;
    for (i = 0; i < READER.length; i++) { s = READER[i]; put(s[0], s[1], s[2], s[3], s[4], s[5], s[6]); }
    // Tapa: gira sobre la bisagra trasera (eje x).
    var la = lid * 1.95, lc = cos(la), ls = sin(la);
    for (i = 0; i < LID.length; i++) {
      s = LID[i];
      put(s[0], RT + 0.012 + s[1] + s[2] * ls, HINGE_Z + s[2] * lc, s[3], RT + 0.012 + s[4] + s[5] * ls, HINGE_Z + s[5] * lc, s[6]);
    }
    // Cinta.
    for (i = 0; i < TAPE.length; i++) { s = TAPE[i]; put(s[0], s[1] + ty, s[2], s[3], s[4] + ty, s[5], s[6] * ghost); }
    // Carretes: giran al reproducir; la cinta pasa por debajo de uno a otro.
    var ra = c.reel;
    [-1, 1].forEach(function (side) {
      var cx = side * REEL_X, cy = REEL_Y + ty, r = REEL_R * (side < 0 ? 1 : 0.8);
      for (var n = 0; n < 20; n++) {
        var a0 = (n / 20) * TAU, a1 = ((n + 1) / 20) * TAU;
        put(cx + cos(a0) * r, cy + sin(a0) * r, 0.02, cx + cos(a1) * r, cy + sin(a1) * r, 0.02, 0.7 * ghost);
      }
      for (var q = 0; q < 3; q++) {
        var sa = ra + (q / 3) * TAU;
        put(cx + cos(sa) * 0.03, cy + sin(sa) * 0.03, 0.02, cx + cos(sa) * (r - 0.015), cy + sin(sa) * (r - 0.015), 0.02, 0.55 * ghost);
      }
    });
    put(-REEL_X, REEL_Y + ty - REEL_R, 0.02, REEL_X, REEL_Y + ty - REEL_R * 0.8, 0.02, 0.5 * ghost);
    // Guías hacia la ranura mientras la cinta está fuera.
    var guide = 1 - ease(p / 0.15);
    if (guide > 0.02) {
      [[-SX, -1], [SX, -1], [SX, 1], [-SX, 1]].forEach(function (g) {
        var zz = g[1] * SZ, y0 = ty - TH, y1 = RT + 0.02;
        for (var yy = y0; yy > y1; yy -= 0.09) put(g[0], yy, zz, g[0], Math.max(y1, yy - 0.045), zz, 0.3 * guide);
      });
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

    // Textos sobre las caras delanteras, solo si miran hacia quien ve (sin espejo).
    var facing = cos(c.yaw) * cos(c.pitch);
    if (facing > 0.15) {
      var fa2 = Math.min(1, (facing - 0.15) / 0.35);
      if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.6)'; ctx.shadowBlur = 4; }
      // Etiqueta de la cinta: nombre y titular; se apaga al entrar en la ranura.
      var lab = fa2 * (1 - ease((p - 0.45) / 0.25));
      if (lab > 0.01) planeText(c, S, LABEL, TT + 0.006, ty, [124, 34], function (g, W, H) {
        g.fillStyle = 'rgba(' + PHOS + ', ' + (0.95 * lab).toFixed(3) + ')';
        g.textAlign = 'center'; g.textBaseline = 'middle';
        fitText(g, (d.nombre || '').toUpperCase(), 15, W - 10); g.fillText((d.nombre || '').toUpperCase(), W / 2, H * 0.36);
        g.fillStyle = 'rgba(' + PHOS + ', ' + (0.6 * lab).toFixed(3) + ')';
        fitText(g, (d.titular || '').toUpperCase(), 9, W - 16); g.fillText((d.titular || '').toUpperCase(), W / 2, H * 0.74);
      });
      // Pantalla del lector.
      planeText(c, S, SCREEN, RD + 0.012, 0, [125, 75], function (g, W, H) {
        g.textAlign = 'left'; g.textBaseline = 'middle';
        if (c.play > 0.02) {
          var al = c.play * fa2;
          g.fillStyle = 'rgba(' + PHOS + ', ' + (0.9 * al).toFixed(3) + ')';
          fitText(g, d.registro || '', 10, W - 12); g.fillText(d.registro || '', 6, 10);
          var secs = Math.floor(c.clock / 1000), mm = ('0' + Math.floor(secs / 60)).slice(-2), ss = ('0' + (secs % 60)).slice(-2);
          g.textAlign = 'right'; g.font = '10px ' + font; g.fillText('▶ ' + mm + ':' + ss, W - 6, H - 9);
          g.strokeStyle = 'rgba(' + PHOS + ', ' + (0.85 * al).toFixed(3) + ')'; g.lineWidth = 1.1;
          g.beginPath();
          for (var xx = 6; xx <= W - 6; xx += 2) {
            var ph = xx * 0.21 - c.clock / 140;
            var amp = 13 * (0.55 + 0.45 * sin(xx * 0.05 + c.clock / 900)) * (0.6 + 0.4 * sin(ph * 0.37));
            var yy2 = H * 0.5 + sin(ph) * amp;
            if (xx === 6) g.moveTo(xx, yy2); else g.lineTo(xx, yy2);
          }
          g.stroke();
          g.strokeStyle = 'rgba(' + PHOS + ', ' + (0.25 * al).toFixed(3) + ')';
          g.beginPath(); g.moveTo(6, H * 0.5); g.lineTo(W - 6, H * 0.5); g.stroke();
        }
        if (c.play < 0.98 && !c.inside && (reduced || Math.floor(t / 650) % 2 === 0)) {
          g.fillStyle = 'rgba(' + PHOS + ', ' + (0.8 * fa2 * (1 - c.play)).toFixed(3) + ')';
          g.textAlign = 'center'; fitText(g, d.pantalla || '', 11, W - 14); g.fillText(d.pantalla || '', W / 2, H / 2);
        }
      });
      ctx.shadowBlur = 0;
    }
    // Piloto: encendido mientras reproduce.
    var led = project(c, 0.95, -0.12, RD + 0.01, S);
    ctx.fillStyle = 'rgba(' + PHOS + ', ' + (0.15 + 0.8 * c.play).toFixed(3) + ')';
    ctx.beginPath(); ctx.arc(led[0], led[1], Math.max(1.5, S * 0.022), 0, TAU); ctx.fill();

    // Barrido de escaneo sobre el holograma.
    if (!reduced) {
      var top = -h / 2, span = h * 1.3, y = top + ((t % 6000) / 6000) * span;
      var gr = ctx.createLinearGradient(0, y - h * 0.18, 0, y);
      gr.addColorStop(0, 'rgba(' + PHOS + ', 0)'); gr.addColorStop(0.9, 'rgba(' + PHOS + ', 0.07)'); gr.addColorStop(1, 'rgba(' + PHOS + ', 0.22)');
      ctx.fillStyle = gr; ctx.fillRect(-w / 2, y - h * 0.18, w, h * 0.18);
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
  // Visible: mostrado (idioma y pantalla actuales) y dentro de la parte visible del desplazamiento.
  function visible(c) {
    if (!c.cv.getClientRects().length) return false;
    var r = c.cv.getBoundingClientRect(), v = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: innerHeight };
    return r.height > 0 && r.bottom > v.top && r.top < v.bottom;
  }
  var t0 = performance.now(), prev = t0, last = 0;
  function tick(c, dt, now) {
    var target = c.inside ? 1 : 0;
    if (c.p !== target) {
      var step = reduced ? 1 : dt / DUR;
      c.p = target > c.p ? Math.min(1, c.p + step) : Math.max(0, c.p - step);
    }
    var playing = c.inside && c.p === 1;
    c.play += ((playing ? 1 : 0) - c.play) * Math.min(1, dt / (playing ? 500 : 180));
    if (playing) c.clock += dt;
    if (!reduced) c.reel -= dt * 0.006 * c.play;
    if (c.drag) return;
    c.yaw += c.vel * dt;
    c.vel *= Math.pow(0.996, dt);
    if (Math.abs(c.vel) < 0.00002) {               // en reposo: vaivén suave alrededor del ángulo base
      var sway = reduced ? 0 : 0.2 * sin((now - t0) / 5200);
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
    c.inside = !c.inside;
    if (c.inside) c.clock = 0;
    var d = c.fig.dataset;
    c.cv.setAttribute('aria-pressed', String(c.inside));
    c.cv.setAttribute('aria-label', c.inside ? d.expulsar : d.insertar);
    c.text.textContent = c.inside ? d.dentro : d.fuera;
    c.fig.classList.toggle('is-playing', c.inside);
    beep(c.inside ? 520 : 760, 0.06);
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
