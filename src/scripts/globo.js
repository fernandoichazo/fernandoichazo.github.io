import GEO_WORLD from '@data/geo/mundo.json';
(function () {
  var root = document.documentElement;
  var canvases = Array.prototype.slice.call(document.querySelectorAll('.geo__canvas'));
  if (!canvases.length) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
  var sinV, cosV;
  var PHOS = '27, 255, 128';

  function project(pt, rot, out) {
    var l = pt[0] + rot, cp = Math.cos(pt[1]), sp = Math.sin(pt[1]), cl = Math.cos(l);
    out[0] = cp * Math.sin(l);
    out[1] = cosV * sp - sinV * cp * cl;
    out[2] = sinV * sp + cosV * cp * cl;
    return out;
  }
  var P = [0, 0, 0];

  function vec(lon, lat) {
    var c = Math.cos(lat);
    return [c * Math.sin(lon), Math.sin(lat), c * Math.cos(lon)];
  }
  function view(v, rot, k, out) {
    var cr = Math.cos(rot), sr = Math.sin(rot);
    var x = v[0] * cr + v[2] * sr, y = v[1], z = v[2] * cr - v[0] * sr;
    out[0] = x * k;
    out[1] = (cosV * y - sinV * z) * k;
    out[2] = (sinV * y + cosV * z) * k;
    return out;
  }
  function shown(q) { return q[2] > 0 || q[0] * q[0] + q[1] * q[1] > 1; }
  var Q = [0, 0, 0];

  // Órbita fija al marco terrestre: gira e inclina junto con el globo.
  var ORB_R = 1.3, ORB_I = 32 * Math.PI / 180, ORB_NODE = 0.6, ORB_PERIOD = 11000;
  var ORB_N = vec(ORB_NODE, 0);
  var ORB_M = [Math.cos(ORB_I) * Math.cos(ORB_NODE), Math.sin(ORB_I), -Math.cos(ORB_I) * Math.sin(ORB_NODE)];
  var ORB_V = [0, 0, 0];
  function orbitAt(u) {
    var cu = Math.cos(u), su = Math.sin(u);
    ORB_V[0] = ORB_N[0] * cu + ORB_M[0] * su;
    ORB_V[1] = ORB_N[1] * cu + ORB_M[1] * su;
    ORB_V[2] = ORB_N[2] * cu + ORB_M[2] * su;
    return ORB_V;
  }

  // 23 de octubre de 2077: lanzamientos [origen, destino, retardo ms].
  var D2R = Math.PI / 180;
  var SITES = {
    mt: [-111.2, 47.5], nd: [-101.3, 48.4], wy: [-104.9, 41.1], mo: [-93.6, 38.7], ca: [-120.6, 34.7],
    cn1: [100.3, 41.0], cn2: [111.0, 37.5], cn3: [102.7, 25.0],
    ru: [37.6, 55.8], ru2: [60.6, 56.8], uk: [-1.8, 51.2], fr: [2.35, 48.9],
    beijing: [116.4, 39.9], shanghai: [121.5, 31.2], harbin: [126.6, 45.8], guangzhou: [113.3, 23.1],
    chongqing: [106.5, 29.6], pyongyang: [125.8, 39.0], vladivostok: [131.9, 43.1],
    washington: [-77.0, 38.9], newyork: [-74.0, 40.7], losangeles: [-118.2, 34.1], boston: [-71.1, 42.4],
    chicago: [-87.6, 41.9], sanfrancisco: [-122.4, 37.8], lasvegas: [-115.1, 36.2], seattle: [-122.3, 47.6],
    london: [-0.1, 51.5], paris: [2.35, 48.9], berlin: [13.4, 52.5], rome: [12.5, 41.9], moscow: [37.6, 55.8],
    novosibirsk: [82.9, 55.0], delhi: [77.2, 28.6], tokyo: [139.7, 35.7], sydney: [151.2, -33.9],
    saopaulo: [-46.6, -23.5], mexico: [-99.1, 19.4], tehran: [51.4, 35.7]
  };
  var LAUNCHES = [
    ['mt', 'beijing', 1200], ['nd', 'harbin', 1350], ['wy', 'shanghai', 1500], ['mo', 'pyongyang', 1650],
    ['ca', 'guangzhou', 1800], ['nd', 'vladivostok', 1950], ['mt', 'chongqing', 2100], ['mo', 'moscow', 2300],
    ['cn1', 'washington', 2700], ['cn2', 'newyork', 2850], ['cn1', 'losangeles', 3000], ['cn3', 'sanfrancisco', 3150],
    ['cn2', 'chicago', 3300], ['cn1', 'boston', 3450], ['cn3', 'seattle', 3600], ['cn2', 'lasvegas', 3750],
    ['ru', 'london', 4000], ['ru2', 'berlin', 4150], ['uk', 'moscow', 4250], ['ru', 'paris', 4400],
    ['fr', 'novosibirsk', 4550], ['ru2', 'rome', 4700], ['cn3', 'delhi', 4850], ['cn2', 'tokyo', 5000],
    ['ru2', 'tehran', 5150], ['cn3', 'sydney', 5300], ['ru', 'saopaulo', 5450], ['cn1', 'mexico', 5600]
  ];
  var MISSILES = LAUNCHES.map(function (l) {
    var o = SITES[l[0]], d = SITES[l[1]];
    var a = vec(o[0] * D2R, o[1] * D2R), b = vec(d[0] * D2R, d[1] * D2R);
    var w = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
    return { a: a, b: b, w: w, sw: Math.sin(w) || 1, at: l[2], dur: 2200 + w * 900, h: 0.06 + 0.22 * w / Math.PI };
  });
  var STRIKE_END = 15000, STRIKE_FADE = 2200, HOLD_MS = 3000;
  var MV = [0, 0, 0];
  function missileAt(m, s, out) {
    var f0 = Math.sin((1 - s) * m.w) / m.sw, f1 = Math.sin(s * m.w) / m.sw;
    MV[0] = m.a[0] * f0 + m.b[0] * f1; MV[1] = m.a[1] * f0 + m.b[1] * f1; MV[2] = m.a[2] * f0 + m.b[2] * f1;
    return view(MV, spin, 1 + m.h * Math.sin(Math.PI * s), out);
  }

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
  var TAU = Math.PI * 2, XS = [], YS = [], ZS = [];
  function fillLand(ctx, rot, R) {
    ctx.beginPath();
    for (var i = 0; i < LAND.length; i++) {
      var ring = LAND[i], n = ring.length, j, h = -1, vis = false;
      var last = ring[n - 1];
      if (n > 1 && last[0] === ring[0][0] && last[1] === ring[0][1]) n--;
      for (j = 0; j < n; j++) {
        project(ring[j], rot, P);
        XS[j] = P[0]; YS[j] = P[1]; ZS[j] = P[2];
        if (P[2] > 0) vis = true; else if (h < 0) h = j;
      }
      if (!vis) continue;
      if (h < 0) {
        ctx.moveTo(XS[0] * R, -YS[0] * R);
        for (j = 1; j < n; j++) ctx.lineTo(XS[j] * R, -YS[j] * R);
        ctx.closePath();
        continue;
      }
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
          ctx.arc(0, 0, R, -a1, -a1 + best, false);
          if (next === s0) break;
          s = next;
        }
        ctx.closePath();
      }
    }
    ctx.fill();
  }

  function draw(c, t, now) {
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

    var sat = (t / ORB_PERIOD) * Math.PI * 2;
    function orbit(front) {
      ctx.save(); ctx.setLineDash([3, 5]);
      ctx.strokeStyle = 'rgba(' + PHOS + ', 0.28)'; ctx.lineWidth = 1;
      ctx.beginPath();
      var pen = false;
      for (var i = 0; i <= 120; i++) {
        view(orbitAt((i / 120) * Math.PI * 2), rot, ORB_R, Q);
        if ((Q[2] > 0) === front) {
          if (pen) ctx.lineTo(Q[0] * R, -Q[1] * R); else ctx.moveTo(Q[0] * R, -Q[1] * R);
          pen = true;
        } else pen = false;
      }
      ctx.stroke();
      ctx.restore();
    }
    function satellite(front) {
      view(orbitAt(sat), rot, ORB_R, Q);
      if ((Q[2] > 0) !== front) return;
      var sx = Q[0] * R, sy = -Q[1] * R;
      ctx.fillStyle = 'rgba(' + PHOS + ', 0.18)'; ctx.beginPath(); ctx.arc(sx, sy, R * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgb(' + PHOS + ')'; ctx.beginPath(); ctx.arc(sx, sy, Math.max(2, R * 0.028), 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    ctx.rotate(AXIS);
    orbit(false);
    satellite(false);
    var g = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
    g.addColorStop(0, 'rgba(' + PHOS + ', 0.16)'); g.addColorStop(0.7, 'rgba(' + PHOS + ', 0.05)'); g.addColorStop(1, 'rgba(' + PHOS + ', 0.02)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.clip();

    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.07)'; ctx.lineWidth = 1;
    strokeRings(ctx, LAND, rot, R, -1);
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.16)'; ctx.lineWidth = 0.8;
    strokeRings(ctx, GRID, rot, R, 1);
    ctx.fillStyle = 'rgba(' + PHOS + ', 0.14)';
    fillLand(ctx, rot, R);
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.45)'; ctx.lineWidth = Math.max(0.6, R * 0.004);
    strokeRings(ctx, BORDERS, rot, R, 1);
    if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.6)'; ctx.shadowBlur = 6; }
    ctx.strokeStyle = 'rgba(' + PHOS + ', 0.9)'; ctx.lineWidth = Math.max(0.9, R * 0.006);
    strokeRings(ctx, LAND, rot, R, 1);
    ctx.shadowBlur = 0;

    if (!reduced) {
      var sweepY = -R + ((t % 5500) / 5500) * (R * 2.6);
      var sg = ctx.createLinearGradient(0, sweepY - R * 0.4, 0, sweepY);
      sg.addColorStop(0, 'rgba(' + PHOS + ', 0)'); sg.addColorStop(0.85, 'rgba(' + PHOS + ', 0.12)'); sg.addColorStop(1, 'rgba(' + PHOS + ', 0.4)');
      ctx.fillStyle = sg; ctx.fillRect(-R, sweepY - R * 0.4, R * 2, R * 0.4);
    }
    ctx.restore();

    if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.7)'; ctx.shadowBlur = 12; }
    ctx.strokeStyle = 'rgb(' + PHOS + ')'; ctx.lineWidth = Math.max(1.2, R * 0.008);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;

    if (strike) drawStrike(ctx, R, now - strike.t0, crt);
    orbit(true);
    satellite(true);
    ctx.restore();

    if (hold && hold.c === c) drawHold(ctx, R, c, now - hold.t0);
    if (strike) drawCaption(ctx, R, c, now - strike.t0);
    ctx.restore();
  }

  function drawStrike(ctx, R, st, crt) {
    var fade = st > STRIKE_END - STRIKE_FADE ? Math.max(0, (STRIKE_END - st) / STRIKE_FADE) : 1;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.lineCap = 'round';
    var flash = 0, i, m, s, age, k;

    for (i = 0; i < MISSILES.length; i++) {
      m = MISSILES[i];
      s = (st - m.at) / m.dur;
      if (s <= 0) continue;
      age = st - m.at - m.dur;
      var head = Math.min(s, 1);
      var trail = age > 0 ? Math.max(0, 1 - age / 1600) : 1;
      if (trail > 0) {
        ctx.strokeStyle = 'rgba(' + PHOS + ', ' + (0.55 * trail) + ')';
        ctx.lineWidth = Math.max(1, R * 0.008);
        ctx.beginPath();
        var pen = false, n = Math.max(2, Math.ceil(head * 48));
        for (k = 0; k <= n; k++) {
          missileAt(m, (k / n) * head, Q);
          if (shown(Q)) {
            if (pen) ctx.lineTo(Q[0] * R, -Q[1] * R); else ctx.moveTo(Q[0] * R, -Q[1] * R);
            pen = true;
          } else pen = false;
        }
        ctx.stroke();
      }
      if (s < 1) {
        missileAt(m, s, Q);
        if (shown(Q)) {
          if (crt) { ctx.shadowColor = 'rgba(' + PHOS + ', 0.9)'; ctx.shadowBlur = 8; }
          ctx.fillStyle = 'rgb(220, 255, 230)';
          ctx.beginPath(); ctx.arc(Q[0] * R, -Q[1] * R, Math.max(1.6, R * 0.014), 0, Math.PI * 2); ctx.fill();
          ctx.shadowBlur = 0;
        }
        continue;
      }
      view(m.b, spin, 1, Q);
      flash += Math.max(0, 1 - age / 450) * 0.07;
      if (Q[2] <= 0) continue;
      var x = Q[0] * R, y = -Q[1] * R;
      if (age < 1100) {
        var e = age / 1100, r = R * (0.02 + 0.16 * (1 - Math.pow(1 - e, 3)));
        ctx.strokeStyle = 'rgba(' + PHOS + ', ' + (0.9 * (1 - e)) + ')';
        ctx.lineWidth = Math.max(1, R * 0.01);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(' + PHOS + ', ' + (0.35 * (1 - e)) + ')';
        ctx.beginPath(); ctx.arc(x, y, r * 0.75, 0, Math.PI * 2); ctx.fill();
      }
      if (age < 300) {
        ctx.fillStyle = 'rgba(235, 255, 240, ' + (1 - age / 300) + ')';
        ctx.beginPath(); ctx.arc(x, y, R * 0.05, 0, Math.PI * 2); ctx.fill();
      }
      var pulse = 0.55 + 0.35 * Math.sin(st / 160 + i);
      ctx.fillStyle = 'rgba(' + PHOS + ', ' + (0.25 * pulse) + ')';
      ctx.beginPath(); ctx.arc(x, y, R * 0.045, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(' + PHOS + ', ' + pulse + ')';
      ctx.beginPath(); ctx.arc(x, y, Math.max(1.4, R * 0.012), 0, Math.PI * 2); ctx.fill();
    }

    if (flash > 0) {
      ctx.fillStyle = 'rgba(' + PHOS + ', ' + Math.min(0.35, flash) + ')';
      ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function label(ctx, R, c, text, y, alpha) {
    var size = Math.max(9, Math.round(R * 0.075));
    ctx.font = size + 'px ' + (c.font || 'monospace');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var w = ctx.measureText(text).width + size;
    ctx.fillStyle = 'rgba(0, 0, 0, ' + (0.6 * alpha) + ')';
    ctx.fillRect(-w / 2, y - size * 0.75, w, size * 1.5);
    ctx.fillStyle = 'rgba(' + PHOS + ', ' + alpha + ')';
    ctx.fillText(text, 0, y);
  }

  function drawHold(ctx, R, c, ht) {
    if (ht < 250) return;
    var p = Math.min(1, ht / HOLD_MS), a = Math.min(1, (ht - 250) / 250);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = 'rgb(' + PHOS + ')'; ctx.lineWidth = Math.max(2, R * 0.025);
    ctx.beginPath(); ctx.arc(0, 0, R * 1.36, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
    var left = Math.ceil((HOLD_MS - ht) / 1000);
    label(ctx, R, c, (c.cv.dataset.armando || 'ARMING') + ' ' + Math.max(1, left), R * 1.16, 1);
    ctx.restore();
  }

  function drawCaption(ctx, R, c, st) {
    var fade = st > STRIKE_END - STRIKE_FADE ? Math.max(0, (STRIKE_END - st) / STRIKE_FADE) : Math.min(1, st / 200);
    var blink = Math.floor(st / 450) % 2 ? 0.45 : 1;
    label(ctx, R, c, c.cv.dataset.fecha || '23.10.2077', -R * 1.16, fade);
    label(ctx, R, c, c.cv.dataset.alerta || 'LAUNCH DETECTED', R * 1.16, fade * blink);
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
  var AUTO = (Math.PI * 2) / PERIOD;
  var spin = reduced ? 1.2 * Math.PI * 2 : 0;
  var tilt = VIEW_LAT, vel = AUTO, drag = null, hold = null, strike = null;
  var STRIKE_ROT = 125 * D2R, STRIKE_TILT = 55 * D2R, HOLD_SLOP = 6;
  var MAX_TILT = 75 * Math.PI / 180;
  var t0 = performance.now(), last = 0, prev = t0;
  function tick(now) {
    var dt = Math.min(now - prev, 100); prev = now;
    if (hold && now - hold.t0 >= HOLD_MS) launch(now);
    if (strike && now - strike.t0 > STRIKE_END) strike = null;
    if (drag || reduced) return;
    if (strike && !strike.free) {
      // Encuadre del ataque: vista sobre el Pacífico norte con deriva lenta.
      strike.aim += AUTO * 0.25 * dt;
      var k = Math.min(1, dt / 700);
      spin += (strike.aim - spin) * k;
      tilt += (STRIKE_TILT - tilt) * k;
      vel = AUTO * 0.25;
      return;
    }
    vel += (AUTO - vel) * Math.min(1, dt / 900);
    spin += vel * dt;
    tilt += (VIEW_LAT - tilt) * Math.min(1, dt / 2600);
  }
  function launch(now) {
    var c = hold.c;
    hold = null;
    if (drag) {
      var id = drag.id;
      drag = null;
      c.cv.classList.remove('is-dragging');
      try { c.cv.releasePointerCapture(id); } catch (e) {}
    }
    var d = ((STRIKE_ROT - spin) % TAU + TAU) % TAU;
    if (d > Math.PI) d -= TAU;
    strike = { t0: now, aim: spin + d, free: false };
  }
  function paint(now) { states.forEach(function (c) { if (visible(c)) { fit(c); if (c.w) draw(c, reduced ? 0 : now - t0, now); } }); }
  function frame(now) {
    tick(now);
    if (!document.hidden && (now - last > 32 || drag)) { last = now; paint(now); }
    if (!reduced) requestAnimationFrame(frame);
  }
  function redraw() { paint(performance.now()); }

  var cosA = Math.cos(AXIS), sinA = Math.sin(AXIS);
  states.forEach(function (c) {
    var cv = c.cv;
    cv.addEventListener('pointerdown', function (ev) {
      if (ev.button !== 0) return;
      ev.preventDefault();
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
      var now = performance.now();
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: now, v: 0, R: c.R || 100 };
      if (strike) strike.free = true;
      hold = reduced || strike ? null : { c: c, t0: now, x: ev.clientX, y: ev.clientY };
      if (!c.font) c.font = getComputedStyle(cv).fontFamily;
      cv.classList.add('is-dragging');
    });
    cv.addEventListener('pointermove', function (ev) {
      if (!drag || ev.pointerId !== drag.id) return;
      var dx = ev.clientX - drag.x, dy = ev.clientY - drag.y, now = performance.now();
      if (hold && Math.abs(ev.clientX - hold.x) + Math.abs(ev.clientY - hold.y) > HOLD_SLOP) hold = null;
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
      hold = null;
      vel = performance.now() - drag.t > 80 ? 0 : Math.max(-0.02, Math.min(0.02, drag.v));
      drag = null;
      cv.classList.remove('is-dragging');
    }
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    cv.addEventListener('lostpointercapture', end);
    cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  });
  if ('ResizeObserver' in window) { var ro = new ResizeObserver(redraw); canvases.forEach(function (cv) { ro.observe(cv); }); }
  new MutationObserver(redraw).observe(root, { attributes: true, attributeFilter: ['data-view', 'data-lang', 'data-crt'] });
  requestAnimationFrame(frame);
})();
