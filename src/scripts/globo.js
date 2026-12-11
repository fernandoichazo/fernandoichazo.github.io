// GeoScope de la portada: calco del script de la vista index.html.
/* Contornos del mundo: Natural Earth 1:110m vía world-atlas (dominio público / ISC). */
import GEO_WORLD from '@data/geo/mundo.json';
(function () {
  // ---------- Globo terráqueo de fósforo (GeoScope) ----------
  // Proyección ortográfica dibujada en canvas: tierra, costas y fronteras de Natural Earth 1:110m
  // (world-atlas, dominio público), retícula, barrido de escaneo, anillo graduado y un satélite.
  // Gira sobre su eje inclinado; solo se anima cuando está a la vista en el menú.
  var root = document.documentElement;
  var canvases = Array.prototype.slice.call(document.querySelectorAll('.geo__canvas'));
  if (!canvases.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Anillos codificados: "x,y,dx,dy,…" en décimas de grado; los anillos se separan con ";".
  function decode(str) {
    return str.split(';').map(function (ring) {
      var n = ring.split(',').map(Number), pts = [], x = 0, y = 0;
      for (var i = 0; i < n.length; i += 2) {
        x = i ? x + n[i] : n[i]; y = i ? y + n[i + 1] : n[i + 1];
        pts.push([(x / 10) * Math.PI / 180, (y / 10) * Math.PI / 180]);
      }
      return pts;
    });
  }
  var LAND = decode(GEO_WORLD.land), BORDERS = decode(GEO_WORLD.borders);
  var GRID = [];
  for (var lon = -180; lon < 180; lon += 30) { var m = []; for (var la = -90; la <= 90; la += 3) m.push([lon * Math.PI / 180, la * Math.PI / 180]); GRID.push(m); }
  for (var lat = -60; lat <= 60; lat += 30) { var p = []; for (var lo = -180; lo <= 180; lo += 3) p.push([lo * Math.PI / 180, lat * Math.PI / 180]); GRID.push(p); }

  var VIEW_LAT = 18 * Math.PI / 180, AXIS = -23.4 * Math.PI / 180, PERIOD = 40000;
  var sinV, cosV; // inclinación de la vista: cambia al arrastrar el globo
  var PHOS = '27, 255, 128';

  function project(pt, rot, out) {
    var l = pt[0] + rot, cp = Math.cos(pt[1]), sp = Math.sin(pt[1]), cl = Math.cos(l);
    out[0] = cp * Math.sin(l);
    out[1] = cosV * sp - sinV * cp * cl;
    out[2] = sinV * sp + cosV * cp * cl; // > 0: cara visible
    return out;
  }
  var P = [0, 0, 0];

  // Trazos: solo los tramos de la cara pedida (front = 1 visible, -1 trasera).
  function strokeRings(ctx, rings, rot, R, front) {
    ctx.beginPath();
    for (var i = 0; i < rings.length; i++) {
      var ring = rings[i], pen = false;
      for (var j = 0; j < ring.length; j++) {
        project(ring[j], rot, P);
        if (P[2] * front > 0) {
          if (pen) ctx.lineTo(P[0] * R, -P[1] * R); else ctx.moveTo(P[0] * R, -P[1] * R);
          pen = true;
        } else pen = false;
      }
    }
    ctx.stroke();
  }
  // Relleno de tierra recortado contra el horizonte (como el clipCircle de d3): cada anillo se parte
  // en tramos visibles que empiezan y terminan en el borde, y se vuelven a unir siguiendo el borde
  // en sentido horario (los anillos de tierra van en sentido horario, con la tierra a la derecha).
  // Llevar los puntos ocultos al borde de forma radial no sirve: cerca del antípoda la dirección
  // salta 180° y el polígono envuelve todo el disco, invirtiendo mar y tierra.
  var TAU = Math.PI * 2, XS = [], YS = [], ZS = [];
  function fillLand(ctx, rot, R) {
    ctx.beginPath();
    for (var i = 0; i < LAND.length; i++) {
      var ring = LAND[i], n = ring.length, j, h = -1, vis = false;
      var last = ring[n - 1];
      if (n > 1 && last[0] === ring[0][0] && last[1] === ring[0][1]) n--; // anillo cerrado: sin el punto repetido
      for (j = 0; j < n; j++) {
        project(ring[j], rot, P);
        XS[j] = P[0]; YS[j] = P[1]; ZS[j] = P[2];
        if (P[2] > 0) vis = true; else if (h < 0) h = j;
      }
      if (!vis) continue;              // anillo entero en la cara oculta
      if (h < 0) {                     // anillo entero en la cara visible
        ctx.moveTo(XS[0] * R, -YS[0] * R);
        for (j = 1; j < n; j++) ctx.lineTo(XS[j] * R, -YS[j] * R);
        ctx.closePath();
        continue;
      }
      // Tramos visibles, empezando a recorrer desde un punto oculto.
      var segs = [], cur = null;
      for (var k = 1; k <= n; k++) {
        var a = (h + k - 1) % n, b = (h + k) % n;
        if ((ZS[b] > 0) !== (cur !== null)) {
          var t = ZS[a] / (ZS[a] - ZS[b]);
          var ix = XS[a] + t * (XS[b] - XS[a]), iy = YS[a] + t * (YS[b] - YS[a]);
          var il = Math.sqrt(ix * ix + iy * iy) || 1;
          ix /= il; iy /= il;
          if (cur === null) cur = { pts: [ix, iy], a0: Math.atan2(iy, ix) };
          else { cur.pts.push(ix, iy); cur.a1 = Math.atan2(iy, ix); segs.push(cur); cur = null; }
        }
        if (cur !== null) cur.pts.push(XS[b], YS[b]);
      }
      // Unión: desde la salida de un tramo se sigue el borde (horario) hasta la entrada más cercana.
      var used = [];
      for (var s0 = 0; s0 < segs.length; s0++) {
        if (used[s0]) continue;
        var s = s0;
        ctx.moveTo(segs[s].pts[0] * R, -segs[s].pts[1] * R);
        for (;;) {
          used[s] = true;
          var pts = segs[s].pts;
          for (j = 2; j < pts.length; j += 2) ctx.lineTo(pts[j] * R, -pts[j + 1] * R);
          var a1 = segs[s].a1, next = s0, best = Infinity;
          for (var q = 0; q < segs.length; q++) {
            if (used[q] && q !== s0) continue;
            var d = ((a1 - segs[q].a0) % TAU + TAU) % TAU;
            if (d < best) { best = d; next = q; }
          }
          ctx.arc(0, 0, R, -a1, -a1 + best, false); // ángulo de canvas = −ángulo matemático
          if (next === s0) break;
          s = next;
        }
        ctx.closePath();
      }
    }
    ctx.fill();
  }

  function draw(c, t) {
    var ctx = c.ctx, w = c.w, h = c.h;
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    var R = Math.min(w, h) / 2 / 1.5;
    c.R = R;
    if (R < 12) return;
    sinV = Math.sin(tilt); cosV = Math.cos(tilt);
    var crt = root.dataset.crt === 'on';
    var rot = spin;
    ctx.save();
    ctx.translate(w / 2, h / 2);

    // Anillo graduado (gira despacio en sentido contrario) y anillo interior.
    var dial = -(t / 90000) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.32)';
    ctx.lineWidth = Math.max(1, R * 0.012);
    ctx.beginPath();
    for (var k = 0; k < 72; k++) {
      var a = dial + (k / 72) * Math.PI * 2, r1 = R * 1.4, r2 = R * (k % 18 === 0 ? 1.5 : 1.46);
      ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.18)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, R * 1.32, 0, Math.PI * 2); ctx.stroke();

    // Órbita (mitad trasera antes del globo).
    var orbitA = R * 1.3, orbitB = R * 0.34, orbitTilt = 0.24, sat = (t / 11000) * Math.PI * 2;
    function orbit(from, to) {
      ctx.save(); ctx.rotate(orbitTilt); ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(' + PHOS + ', 0.28)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(0, 0, orbitA, orbitB, 0, from, to); ctx.stroke();
      ctx.restore();
    }
    function satellite(front) {
      var sy = Math.sin(sat), sx = Math.cos(sat);
      if ((sy > 0) !== front) return; // y > 0: delante del globo
      ctx.save(); ctx.rotate(orbitTilt);
      ctx.fillStyle = 'rgba(' + PHOS + ', 0.18)'; ctx.beginPath(); ctx.arc(sx * orbitA, sy * orbitB, R * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgb(' + PHOS + ')'; ctx.beginPath(); ctx.arc(sx * orbitA, sy * orbitB, Math.max(2, R * 0.028), 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    orbit(Math.PI, Math.PI * 2);
    satellite(false);

    // Globo con el eje inclinado.
    ctx.save();
    ctx.rotate(AXIS);
    var g = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
    g.addColorStop(0, 'rgba(' + PHOS + ', 0.16)'); g.addColorStop(0.7, 'rgba(' + PHOS + ', 0.05)'); g.addColorStop(1, 'rgba(' + PHOS + ', 0.02)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();

    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.07)'; ctx.lineWidth = 1;
    strokeRings(ctx, LAND, rot, R, -1);                      // costas de la cara trasera
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.16)'; ctx.lineWidth = 0.8;
    strokeRings(ctx, GRID, rot, R, 1);                       // retícula
    ctx.fillStyle = 'rgba(' + PHOS + ', 0.14)';
    fillLand(ctx, rot, R);                                    // tierra
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.45)'; ctx.lineWidth = Math.max(0.6, R * 0.004);
    strokeRings(ctx, BORDERS, rot, R, 1);                    // fronteras de países
    if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.6)'; ctx.shadowBlur = 6; }
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.9)'; ctx.lineWidth = Math.max(0.9, R * 0.006);
    strokeRings(ctx, LAND, rot, R, 1);                       // costas
    ctx.shadowBlur = 0;

    // Barrido de escaneo.
    if (!reduced) {
      var sweepY = -R + ((t % 5500) / 5500) * (R * 2.6);
      var sg = ctx.createLinearGradient(0, sweepY - R * 0.4, 0, sweepY);
      sg.addColorStop(0, 'rgba(' + PHOS + ', 0)'); sg.addColorStop(0.85, 'rgba(' + PHOS + ', 0.12)'); sg.addColorStop(1, 'rgba(' + PHOS + ', 0.4)');
      ctx.fillStyle = sg; ctx.fillRect(-R, sweepY - R * 0.4, R * 2, R * 0.4);
    }
    ctx.restore();

    // Borde del globo.
    if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.7)'; ctx.shadowBlur = 12; }
    ctx.strokeStyle = 'rgb(' + PHOS + ')'; ctx.lineWidth = Math.max(1.2, R * 0.008);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();

    orbit(0, Math.PI);
    satellite(true);
    ctx.restore();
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
  function visible(c) { return root.dataset.view === 'home' && c.cv.getClientRects().length > 0; }
  // Giro: automático (una vuelta cada PERIOD) y arrastrable con el puntero, con inercia al soltar.
  var AUTO = (Math.PI * 2) / PERIOD;              // rad/ms
  var spin = reduced ? 1.2 * Math.PI * 2 : 0;      // sin movimiento: Sudamérica de frente
  var tilt = VIEW_LAT, vel = AUTO, drag = null;
  var MAX_TILT = 75 * Math.PI / 180;
  var t0 = performance.now(), last = 0, prev = t0;
  function tick(now) {
    var dt = Math.min(now - prev, 100); prev = now;
    if (drag || reduced) return;
    vel += (AUTO - vel) * Math.min(1, dt / 900);          // la inercia se apaga y vuelve el giro automático
    spin += vel * dt;
    tilt += (VIEW_LAT - tilt) * Math.min(1, dt / 2600);   // la inclinación regresa despacio
  }
  function paint(now) { states.forEach(function (c) { if (visible(c)) { fit(c); if (c.w) draw(c, reduced ? 0 : now - t0); } }); }
  function frame(now) {
    tick(now);
    if (!document.hidden && (now - last > 32 || drag)) { last = now; paint(now); }
    if (!reduced) requestAnimationFrame(frame);
  }
  function redraw() { paint(performance.now()); }

  // Arrastre: el movimiento en pantalla se lleva al marco del eje inclinado del globo.
  var cosA = Math.cos(AXIS), sinA = Math.sin(AXIS);
  states.forEach(function (c) {
    var cv = c.cv;
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: performance.now(), v: 0, R: c.R || 100 };
      cv.classList.add('is-dragging');
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y, now = performance.now();
      var lx = dx * cosA + dy * sinA, ly = -dx * sinA + dy * cosA;
      var d = lx / drag.R, dtm = Math.max(1, now - drag.t);
      spin += d;
      tilt = Math.max(-MAX_TILT, Math.min(MAX_TILT, tilt + ly / drag.R));
      drag.v = drag.v * 0.5 + (d / dtm) * 0.5;
      drag.x = ev.clientX; drag.y = ev.clientY; drag.t = now;
      if (reduced) redraw();
    });
    function end(ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      // Si el puntero se quedó quieto antes de soltar, no hay impulso.
      vel = performance.now() - drag.t > 80 ? 0 : Math.max(-0.02, Math.min(0.02, drag.v));
      drag = null;
      cv.classList.remove('is-dragging');
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);
  });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(redraw); canvases.forEach(function (cv) { ro.observe(cv); }); }
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['data-view', 'data-lang', 'data-crt'] });
  requestAnimationFrame(frame);
})();
