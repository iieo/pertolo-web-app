/* Gegnerfiguren für die Seeschlachten. Exportiert window.FOES. */
(function () {
  'use strict';

  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  // Trefferstärke der gerade gezeichneten Figur, wird bei jedem draw() neu gesetzt.
  var H = 0;

  function P(d) { return new Path2D(d); }

  /* ---------- Farbe ---------- */
  var rgbCache = {};
  function K(hex, a) {
    var v = rgbCache[hex];
    if (!v) {
      var n = parseInt(hex.slice(1), 16);
      v = rgbCache[hex] = [n >> 16, (n >> 8) & 255, n & 255];
    }
    var m = H * 0.45;
    return 'rgba(' + Math.round(v[0] + (255 - v[0]) * m) + ',' + Math.round(v[1] + (255 - v[1]) * m) + ',' +
      Math.round(v[2] + (255 - v[2]) * m) + ',' + (a === undefined ? 1 : a) + ')';
  }
  function stops(g, cols) {
    for (var i = 0; i < cols.length; i++) g.addColorStop(i / (cols.length - 1), K(cols[i]));
    return g;
  }
  function lg(c, x0, y0, x1, y1, cols) { return stops(c.createLinearGradient(x0, y0, x1, y1), cols); }
  function rg(c, x, y, r, cols) { return stops(c.createRadialGradient(x, y, 0, x, y, r), cols); }

  /* ---------- Bausteine ---------- */
  function ell(c, x, y, rx, ry, fill, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill();
  }
  function line(c, path, w, col) { c.lineWidth = w; c.strokeStyle = col; c.stroke(path); }

  // Form mit Verlauf, Muster (inner), Schatten unten und heller Kante oben.
  function shape(c, path, y0, y1, cols, inner, rim) {
    if (cols.length > 3) cols = cols.slice(0, 3);
    c.fillStyle = lg(c, 0, y0, 0, y1, cols);
    c.fill(path);
    c.save();
    c.clip(path);
    if (inner) inner();
    var h = y1 - y0, g = c.createLinearGradient(0, y0, 0, y0 + h * 0.6);
    g.addColorStop(0, 'rgba(255,255,255,.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    line(c, path, rim || 2.4, g);
    g = c.createLinearGradient(0, y1 - h * 0.45, 0, y1);
    g.addColorStop(0, K(cols[cols.length - 1], 0));
    g.addColorStop(1, K(cols[cols.length - 1], 0.75));
    line(c, path, (rim || 2.4) * 2.6, g);
    c.restore();
  }

  function bez(x0, y0, x1, y1, x2, y2, x3, y3, n) {
    var pts = [];
    for (var i = 0; i <= n; i++) {
      var u = i / n, v = 1 - u;
      pts.push([v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3,
        v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3]);
    }
    return pts;
  }
  // Arm mit zum Ende hin wachsender Krümmung.
  function curl(x, y, a, len, k0, k1, t, ph, n) {
    var pts = [[x, y]], ds = len / n;
    for (var i = 1; i <= n; i++) {
      var u = i / n;
      a += (k0 + (k1 - k0) * u * u + sin(t * 2.1 + ph - u * 4) * 0.022 * (0.4 + u)) * ds;
      x += cos(a) * ds; y += sin(a) * ds;
      pts.push([x, y]);
    }
    return pts;
  }
  function norm(pts, i) {
    var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
    return [-dy / l, dx / l];
  }
  function ribbon(pts, w, dy) {
    var p = new Path2D(), n = pts.length - 1, L = [], R = [], i;
    for (i = 0; i <= n; i++) {
      var u = i / n, m = norm(pts, i), r = w(u), oy = dy ? dy * r : 0;
      L.push([pts[i][0] + m[0] * r, pts[i][1] + m[1] * r + oy]);
      R.push([pts[i][0] - m[0] * r, pts[i][1] - m[1] * r + oy]);
    }
    var all = L.concat(R.reverse());
    var last = all[all.length - 1];
    p.moveTo((last[0] + all[0][0]) / 2, (last[1] + all[0][1]) / 2);
    for (i = 0; i < all.length; i++) {
      var q = all[(i + 1) % all.length];
      p.quadraticCurveTo(all[i][0], all[i][1], (all[i][0] + q[0]) / 2, (all[i][1] + q[1]) / 2);
    }
    p.closePath();
    return p;
  }
  // Runder Schlauch: dunkle Basis, Mittelton und Glanz nach oben versetzt.
  function tube(c, pts, w, cols) {
    c.fillStyle = K(cols[2]); c.fill(ribbon(pts, w));
    c.fillStyle = K(cols[1]); c.fill(ribbon(pts, function (u) { return w(u) * 0.74; }, -0.3));
    c.fillStyle = K(cols[0], 0.75); c.fill(ribbon(pts, function (u) { return w(u) * 0.26; }, -1.9));
  }
  function suckers(c, pts, w, side, col, from) {
    var n = pts.length - 1;
    for (var i = Math.round(n * (from || 0.25)); i < n; i++) {
      var r = w(i / n), m = norm(pts, i);
      if (r < 0.9) continue;
      ell(c, pts[i][0] + m[0] * r * 0.62 * side, pts[i][1] + m[1] * r * 0.62 * side, r * 0.3, r * 0.3, col);
    }
  }
  function taper(a, b) { return function (u) { return a + (b - a) * u; }; }

  /* o: ang (Brauenwinkel), brow, lid, iris, seed, look [x,y], open (0..1) */
  function eye(c, x, y, r, t, o) {
    var ang = o.ang, dir = ang > 0 ? 1 : -1;
    c.save();
    c.translate(x, y);
    ell(c, 0, r * 0.1, r * 1.16, r * 1.14, K(o.lid[1]));
    if (H > 0.3) {
      ell(c, 0, 0, r * 1.02, r, lg(c, 0, -r, 0, r, [o.lid[0], o.lid[1]]));
      c.beginPath();
      c.moveTo(-dir * r * 0.62, -r * 0.5);
      c.lineTo(dir * r * 0.5, r * 0.08);
      c.lineTo(-dir * r * 0.62, r * 0.58);
      c.lineWidth = r * 0.3; c.strokeStyle = '#3a1238'; c.stroke();
    } else {
      c.save();
      c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
      c.fillStyle = lg(c, 0, -r, 0, r, ['#d9d3f2', '#ffffff', '#ffffff']);
      c.fillRect(-r, -r, 2 * r, 2 * r);
      var lk = o.look || [-0.3, 0.12], ix = lk[0] * r + sin(t * 0.9 + o.seed) * r * 0.07, iy = lk[1] * r;
      ell(c, ix, iy, r * 0.62, r * 0.66, rg(c, ix, iy + r * 0.3, r * 0.8, [o.iris[0], o.iris[0], o.iris[1]]));
      ell(c, ix - r * 0.05, iy, r * 0.33, r * 0.4, '#25102e');
      ell(c, ix - r * 0.22, iy - r * 0.24, r * 0.2, r * 0.2, '#ffffff');
      ell(c, ix + r * 0.22, iy + r * 0.28, r * 0.1, r * 0.1, 'rgba(255,255,255,.85)');
      var blink = (t + o.seed) % 4.6 > 4.45 ? 1.6 : 0;
      c.rotate(ang);
      c.fillStyle = K(o.lid[1]);
      c.fillRect(-2 * r, -3 * r, 4 * r, r * (3 - 0.5 + blink));
      c.fillStyle = 'rgba(40,12,60,.22)';
      c.fillRect(-2 * r, r * (-0.5 + blink), 4 * r, r * 0.2);
      c.restore();
    }
    if (o.brow) {
      var by = -r * (0.98 + (o.lift || 0) - H * 0.25);
      c.translate(0, by);
      c.rotate(ang * 1.15);
      c.beginPath();
      c.moveTo(-dir * r * 1.15, -r * 0.1);
      c.quadraticCurveTo(-dir * r * 0.2, -r * 0.62, dir * r * 1.12, -r * 0.18);
      c.quadraticCurveTo(dir * r * 1.3, r * 0.22, dir * r * 0.95, r * 0.24);
      c.quadraticCurveTo(-dir * r * 0.1, -r * 0.08, -dir * r * 1.15, -r * 0.1);
      c.closePath();
      c.fillStyle = K(o.brow); c.fill();
    }
    c.restore();
  }

  // Freches Grinsen, bei Treffern zusammengebissene Zähne.
  function grin(c, x, y, w, h, o) {
    o = o || {};
    c.save();
    c.translate(x, y);
    if (H > 0.3) {
      c.beginPath();
      c.moveTo(-w * 0.7, 0);
      c.quadraticCurveTo(0, -h * 0.75, w * 0.75, -h * 0.05);
      c.quadraticCurveTo(w * 0.8, h * 0.75, w * 0.55, h * 0.72);
      c.quadraticCurveTo(0, h * 0.3, -w * 0.55, h * 0.75);
      c.quadraticCurveTo(-w * 0.8, h * 0.7, -w * 0.7, 0);
      c.closePath();
      c.fillStyle = '#fff6ea'; c.fill();
      c.lineWidth = h * 0.13; c.strokeStyle = '#6b1f45'; c.stroke();
      c.beginPath();
      c.moveTo(-w * 0.68, h * 0.38); c.quadraticCurveTo(0, -h * 0.2, w * 0.72, h * 0.32);
      for (var k = -2; k <= 2; k++) { c.moveTo(k * w * 0.24, -h * 0.3 + k * k * h * 0.05); c.lineTo(k * w * 0.24, h * 0.5); }
      c.lineWidth = h * 0.09; c.stroke();
    } else {
      c.beginPath();
      c.moveTo(-w, -h * 0.35);
      c.quadraticCurveTo(0, h * 0.35, w, -h * 0.55);
      c.quadraticCurveTo(w * 0.45, h * 1.25, -w * 0.25, h * 0.95);
      c.quadraticCurveTo(-w * 0.8, h * 0.65, -w, -h * 0.35);
      c.closePath();
      c.fillStyle = '#5a1438'; c.fill();
      c.save();
      c.clip();
      ell(c, w * 0.05, h * 1.05, w * 0.5, h * 0.5, K('#ff7a8c'));
      var n = o.teeth || 5;
      for (var i = 0; i < n; i++) {
        var u0 = i / n, u1 = (i + 1) / n, um = (u0 + u1) / 2;
        c.beginPath();
        c.moveTo(-w + 2 * w * u0, topY(u0, h) - h * 0.3);
        c.lineTo(-w + 2 * w * u0, topY(u0, h));
        c.lineTo(-w + 2 * w * um, topY(um, h) + h * 0.55);
        c.lineTo(-w + 2 * w * u1, topY(u1, h));
        c.lineTo(-w + 2 * w * u1, topY(u1, h) - h * 0.3);
        c.closePath();
        c.fillStyle = i === o.gold ? '#ffcf4a' : '#fffaf0';
        c.fill();
      }
      c.restore();
      c.beginPath();
      c.moveTo(w * 0.86, -h * 0.85); c.quadraticCurveTo(w * 1.18, -h * 0.6, w * 1.08, -h * 0.2);
      c.lineWidth = h * 0.16; c.strokeStyle = 'rgba(90,20,56,.6)'; c.stroke();
    }
    c.restore();
  }
  function topY(u, h) { var v = 1 - u; return -h * 0.35 * v * v + h * 0.7 * u * v - h * 0.55 * u * u; }

  function teeth(c, x0, y0, x1, y1, n, len) {
    c.beginPath();
    for (var i = 0; i < n; i++) {
      var a = i / n, b = (i + 1) / n, m = (a + b) / 2, l = len * (i % 2 ? 0.7 : 1);
      c.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a);
      c.lineTo(x0 + (x1 - x0) * m, y0 + (y1 - y0) * m + l);
      c.lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
    }
    c.fillStyle = '#fffaf0'; c.fill();
  }

  var GOLD = ['#fff3b8', '#ffcf4a', '#d98a1e'];

  var PALM = P('M-4,3 C-13,0 -15,-13 -8,-22 C-5,-26 -1,-28 1,-26 C-3,-20 -2,-15 1,-12 C5,-10 10,-8 8,-2 C6,4 0,5 -4,3Z');
  var FINGER = P('M2,-8 C0,-15 4,-22 10,-25 C14,-19 14,-9 8,-4 C5,-3 3,-5 2,-8Z');
  function claw(c, x, y, rot, s, flip, open, cols, dots) {
    c.save();
    c.translate(x, y); c.rotate(rot); c.scale(s * flip, s);
    c.save();
    c.translate(5, -5); c.rotate(open); c.translate(-5, 5);
    shape(c, FINGER, -25, -3, cols);
    c.restore();
    shape(c, PALM, -28, 5, cols, function () {
      ell(c, -7, -13, 2, 5, 'rgba(255,255,255,.4)', 0.25);
      if (dots) { ell(c, 0, -5, 1.6, 1.6, K(dots, 0.8)); ell(c, -4, -2, 1.1, 1.1, K(dots, 0.8)); ell(c, 4, -3, 1, 1, K(dots, 0.8)); }
    });
    c.restore();
  }

  /* ---------- 0 Krabbenbande ---------- */
  var CARA = P('M-24,-1 C-24,-11 -13,-15 0,-15 C13,-15 24,-11 24,-1 C24,10 12,16 0,16 C-12,16 -24,10 -24,-1Z');
  var CARA_SPIKES = P('M-20,-10 L-28,-9 L-23,-3 L-29,0 L-22,5Z M20,-10 L28,-9 L23,-3 L29,0 L22,5Z');
  var BAND = P('M-23,-5 C-17,-19 17,-19 23,-5 C12,-10 -12,-10 -23,-5Z');
  var KNOT = P('M20,-8 C27,-13 34,-13 37,-9 C33,-8 31,-6 31,-3 C26,-3 22,-4 20,-8Z M20,-7 C24,-4 28,2 27,7 C24,5 21,5 19,6 C18,1 18,-4 20,-7Z');

  function crab(c, t, ph, cols, dots, band) {
    var i, s, w = sin(t * 3 + ph);
    c.save();
    c.translate(0, -Math.abs(w) * 1.6);
    for (s = -1; s <= 1; s += 2) {
      for (i = 2; i >= 0; i--) {
        var st = sin(t * 6 + ph + i * 2 + s) * 1.6;
        tube(c, bez(s * 16, 6 + i * 2, s * (31 - i * 2), -1 + i * 5 + st, s * (34 - i * 5), 8 + i * 4, s * (32 - i * 6), 20 + i * 1.6 + st * 0.4, 8), taper(3, 0.7), cols);
      }
      var ay = -11 + sin(t * 3 + ph + s) * 2.4;
      tube(c, bez(s * 17, 0, s * 27, 4, s * 32, -2, s * 30, ay, 8), taper(3.6, 3), cols);
      claw(c, s * 30, ay, s * (0.12 + 0.12 * sin(t * 3 + ph + s)), s < 0 ? 1.12 : 0.9, s < 0 ? -1 : 1, 0.12 + 0.2 * (0.5 + 0.5 * sin(t * 5 + ph + s * 1.4)), cols, dots);
      tube(c, bez(s * 7, -10, s * 8, -14, s * 8, -17, s * 8.5, -21, 5), taper(2.6, 2.4), cols);
    }
    c.fillStyle = K(cols[2]); c.fill(CARA_SPIKES);
    shape(c, CARA, -15, 16, cols, function () {
      ell(c, 0, 14, 17, 9, K(cols[0], 0.35));
      ell(c, -15, -1, 2.6, 2, K(dots, 0.85)); ell(c, 15, -2, 2.8, 2.2, K(dots, 0.85));
      ell(c, 18, 4, 1.6, 1.4, K(dots, 0.8)); ell(c, -18.5, 4, 1.4, 1.3, K(dots, 0.8)); ell(c, 11, -6, 1.5, 1.2, K(dots, 0.8));
      ell(c, -13, 6, 3.6, 2.2, K('#ff4f6d', 0.35)); ell(c, 13, 6, 3.6, 2.2, K('#ff4f6d', 0.35));
    });
    if (band) {
      shape(c, KNOT, -13, 7, band);
      shape(c, BAND, -16, -5, band, function () {
        for (i = -2; i <= 2; i++) ell(c, i * 7.5, -12 + i * i * 0.9, 1.3, 1.3, '#fff6e0');
      }, 1.4);
    }
    grin(c, -2, 3.5, 9.5, 6, { teeth: 5 });
    var e = { brow: cols[3], lid: cols, iris: ['#ffe08a', '#e07b1c'], seed: ph };
    e.ang = 0.42; eye(c, -8.5, -23, 6.4, t, e);
    e.ang = -0.3; e.lift = 0.22; eye(c, 8.5, -23, 6.4, t, e);
    c.restore();
  }
  function krabben(c, t) {
    c.scale(0.96, 0.96);
    c.save(); c.translate(31, -17); c.scale(0.66, 0.66); crab(c, t, 2.1, ['#ffe9a8', '#f7b13c', '#b8641a', '#7a3513'], '#fff6d0'); c.restore();
    c.save(); c.translate(-29, -20); c.scale(0.58, 0.58); crab(c, t, 4.0, ['#dcc6ff', '#a673ea', '#6233a8', '#3f1c78'], '#f0e2ff'); c.restore();
    c.save(); c.translate(-1, 21); c.scale(1.05, 1.05); crab(c, t, 0.4, ['#ffc0a8', '#ff6a57', '#b52a45', '#7a1838'], '#ffe08a', ['#d6f58a', '#8cc63a', '#3f7d2c']); c.restore();
  }

  /* ---------- 1 Muränenrudel ---------- */
  var EEL_TOP = P('M7,-9.5 C1,-13.5 -11,-13 -20,-6 C-25,-4 -26,1 -22,2 C-15,1 -8,3 -1,6 C3,7 5,5 6,1 C7,-3 8,-6 7,-9.5Z');
  var EEL_JAW = P('M6,9 C-3,12 -13,11 -19,6 C-21,4 -19,2 -17,3 C-10,5 -4,4 3,0 C7,2 8,6 6,9Z');
  function eel(c, hx, hy, tx, ty, s, t, ph, cols, dots, fin) {
    var pts = [], n = 26, i, u, dx = tx - hx, dy = ty - hy;
    for (i = 0; i <= n; i++) {
      u = i / n;
      pts.push([hx + dx * u, hy + dy * u + sin(u * 6.6 - t * 2.4 + ph) * 9 * s * Math.min(1, u * 2.4)]);
    }
    var w = function (v) { return s * (v < 0.25 ? 9 : 9 - 8.6 * Math.pow((v - 0.25) / 0.75, 1.3)); };
    c.fillStyle = K(fin);
    c.fill(ribbon(pts, function (v) { return w(v) * 0.7 + s * (2 + sin(v * 40 - t * 5) * 0.7) * Math.min(1, v * 7); }, -0.75));
    c.fillStyle = K(cols[2]); c.fill(ribbon(pts, w));
    c.fillStyle = K(cols[1]); c.fill(ribbon(pts, function (v) { return w(v) * 0.78; }, -0.26));
    c.fillStyle = K(cols[4], 0.55); c.fill(ribbon(pts, function (v) { return w(v) * 0.24; }, 2.6));
    for (i = 3; i < n - 1; i++) {
      var r = w(i / n), o = i % 3 - 1;
      ell(c, pts[i][0], pts[i][1] + o * r * 0.4 - r * 0.12, r * 0.24, r * 0.2, K(dots, 0.85));
    }
    c.fillStyle = 'rgba(255,255,255,.5)';
    c.fill(ribbon(pts.slice(2, 22), function (v) { return s * 0.75 * sin(v * Math.PI); }, -9.5));

    var open = 0.2 + 0.16 * sin(t * 3 + ph) - H * 0.2;
    c.save();
    c.translate(pts[0][0], pts[0][1]);
    c.rotate(Math.max(-0.35, Math.min(0.35, (pts[2][1] - pts[0][1]) / (pts[2][0] - pts[0][0]) * 0.6)));
    c.scale(s, s);
    c.fillStyle = '#5a1438';
    c.beginPath(); c.moveTo(2, 4); c.lineTo(-19, 1); c.lineTo(-17, 4 + open * 18); c.lineTo(2, 9); c.closePath(); c.fill();
    c.save();
    c.translate(3, 4); c.rotate(-open); c.translate(-3, -4);
    teeth(c, -18, 3.6, -4, 4.6, 5, -4);
    shape(c, EEL_JAW, 0, 12, [cols[0], cols[4], cols[1]]);
    c.restore();
    teeth(c, -21.5, 1.2, -4, 3.6, 6, 4.6);
    shape(c, EEL_TOP, -14, 24, cols, function () {
      ell(c, 4, -5, 2, 1.6, K(dots, 0.85)); ell(c, 5, 1, 1.5, 1.3, K(dots, 0.85)); ell(c, -1, -10, 1.6, 1.2, K(dots, 0.85));
      ell(c, -19, -2.5, 1, 0.8, K(cols[3]));
    });
    eye(c, -8, -6.5, 5, t, { ang: -0.38, brow: cols[3], lid: cols, iris: ['#ffe08a', '#ff7a2e'], seed: ph, look: [-0.34, 0.1] });
    c.restore();
  }
  function muraenen(c, t) {
    eel(c, -24, -27, 55, -10, 0.88, t, 1.2, ['#dcc6ff', '#a673ea', '#5e2fa6', '#3b1a72', '#f3dcff'], '#ffe08a', '#ff7a6b');
    eel(c, -20, 32, 54, 14, 0.84, t, 3.4, ['#ffc9b0', '#ff7a5c', '#b3304a', '#741638', '#ffe6cf'], '#ffe9b0', '#b18cf0');
    eel(c, -30, 3, 57, 2, 1.18, t, 0, ['#ecffa8', '#a5d63f', '#4c8a2c', '#24501f', '#fbffd0'], '#fff3a0', '#ffb84a');
  }

  /* ---------- 2 Stachelrochen ---------- */
  var RAY_FINS = P('M-10,20 C-18,26 -18,34 -12,37 C-6,34 -3,28 -2,22Z M10,20 C18,26 18,34 12,37 C6,34 3,28 2,22Z');
  var DART = P('M-6,3 L-5,-3 L3,-3.4 L1,-7 L16,0 L1,7 L3,3.4Z');
  function rochen(c, t) {
    var cols = ['#f0ff9e', '#a9d93c', '#3f8a3a', '#1f5230'];
    var fl = sin(t * 2.2) * 7, fr = sin(t * 2.2 - 0.35) * 7, i, s;
    c.translate(0, 7 - sin(t * 2.2) * 2);
    c.rotate(-0.06);

    var sw = sin(t * 1.7) * 4;
    var tail = bez(8, 4, 58, -4, 52 + sw, -56, 9 + sw, -44, 22);
    var tw = function (u) { return 5.4 - 3.4 * u; };
    tube(c, tail, tw, cols);
    for (i = 6; i < 21; i += 3) ell(c, tail[i][0], tail[i][1], tw(i / 22) * 0.5, tw(i / 22) * 0.5, K('#fff39a', 0.9));
    var e = tail[22], d = tail[20];
    c.save();
    c.translate(e[0], e[1]);
    ell(c, -6, 2, 17, 17, haloFill(c, -6, 2, 17, '#d9a6ff'));
    c.rotate(Math.atan2(e[1] - d[1], e[0] - d[0]));
    shape(c, DART, -7, 7, ['#f6e2ff', '#b18cf0', '#6a35b8'], null, 1.6);
    c.restore();

    shape(c, RAY_FINS, 20, 37, [cols[1], cols[2], cols[3]]);
    var b = new Path2D();
    b.moveTo(0, -18);
    b.bezierCurveTo(-13, -19, -18, -15, -27, -14 + fl * 0.3);
    b.bezierCurveTo(-39, -14 + fl * 0.6, -47, -14 + fl, -58, -3 + fl);
    b.bezierCurveTo(-49, 0 + fl * 0.8, -39, 13 + fl * 0.3, -24, 19);
    b.bezierCurveTo(-14, 26, -6, 27, 0, 27);
    b.bezierCurveTo(6, 27, 14, 26, 24, 19);
    b.bezierCurveTo(39, 13 + fr * 0.3, 47, 0 + fr * 0.8, 57, -5 + fr);
    b.bezierCurveTo(47, -15 + fr, 39, -14 + fr * 0.6, 27, -14 + fr * 0.3);
    b.bezierCurveTo(18, -15, 13, -19, 0, -18);
    b.closePath();
    shape(c, b, -19, 27, cols, function () {
      for (s = -1; s <= 1; s += 2) {
        var f = s < 0 ? fl : fr;
        for (i = 0; i < 5; i++) {
          c.beginPath();
          c.moveTo(s * (20 + i * 6), 17 - i * 3.4 + f * 0.2);
          c.quadraticCurveTo(s * (24 + i * 6.4), 8 - i * 2 + f * 0.4, s * (24 + i * 6), -1 - i + f * 0.5);
          c.lineWidth = 1.2; c.strokeStyle = K(cols[3], 0.3); c.stroke();
        }
        spot(c, s * 27, -5 + f * 0.4, 4.4); spot(c, s * 38, -5 + f * 0.65, 3.2);
        spot(c, s * 33, 4 + f * 0.4, 2.6); spot(c, s * 46, -4 + f * 0.8, 2); spot(c, s * 22, 5, 2.2);
      }
      ell(c, -1, 25, 22, 18, rg(c, -1, 25, 22, ['#fffbd6', '#f6ffc0', '#dcf58a']));
    }, 2.8);
    ell(c, -15, 12, 3.6, 2.2, K('#ff7a6b', 0.45)); ell(c, 14, 12, 3.6, 2.2, K('#ff7a6b', 0.45));
    grin(c, -2, 14, 12, 7, { teeth: 6 });
    var o = { brow: cols[3], lid: cols, iris: ['#ffb84a', '#d9421e'], seed: 1.1 };
    o.ang = 0.36; eye(c, -11, -13, 8, t, o);
    o.ang = -0.36; o.lift = 0.16; eye(c, 10, -13, 8, t, o);
  }
  function spot(c, x, y, r) {
    ell(c, x, y, r, r * 0.8, K('#2f7a3c', 0.65));
    ell(c, x, y - r * 0.1, r * 0.66, r * 0.5, K('#fff39a'));
  }
  function haloFill(c, x, y, r, col) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, K(col, 0.6)); g.addColorStop(1, K(col, 0));
    return g;
  }

  /* ---------- 3 Hummergarde ---------- */
  var LOB = P('M-13,-12 C-13,-24 13,-26 15,-12 C18,1 15,14 9,19 C1,23 -9,18 -12,9 C-14,1 -13,-6 -13,-12Z');
  var HELM = P('M-16,-13 C-17,-32 15,-35 18,-13 C19,-7 18,-2 15,1 C12,-3 12,-9 10,-13 C2,-17 -8,-17 -16,-13Z');
  var PLUME = P('M-13,-27 C-14,-42 14,-48 24,-26 C27,-18 27,-10 24,-4 C22,-12 18,-20 11,-25 C3,-30 -5,-30 -13,-27Z');
  var FAN = P('M0,0 C-5,4 -6,12 0,16 C6,12 5,4 0,0Z');
  var TRIDENT = P('M-1.2,34 L-1.2,-26 L1.2,-26 L1.2,34Z M-8,-40 C-8,-30 -6,-26 0,-25 C6,-26 8,-30 8,-40 L5.6,-36 C5.4,-31 4,-29 1.4,-28.6 L1.4,-40 L0,-45 L-1.4,-40 L-1.4,-28.6 C-4,-29 -5.4,-31 -5.6,-36Z');
  function lobster(c, t, ph, cols, plume, spear) {
    var i, sw = sin(t * 2.4 + ph), bob = sw * 1.4;
    c.save();
    c.translate(0, bob);
    for (i = 0; i < 2; i++) {
      var a = sin(t * 1.9 + ph + i) * 5;
      tube(c, i ? bez(6, -18, 18, -34, 34, -36, 38 + a * 0.4, -14 + a, 14) : bez(-8, -16, -18, -34, -30, -38, -38, -20 + a, 14), taper(1.3, 0.35), cols);
    }
    var tp = bez(2, 14, 3, 30, 14, 40, 27, 31 + sw * 3, 6);
    c.save();
    c.translate(tp[6][0], tp[6][1]);
    [-2.5, -0.6, -1.55].forEach(function (r) {
      c.save(); c.rotate(r + sw * 0.1); shape(c, FAN, 0, 16, [cols[1], cols[1], cols[2]], function () {
        c.beginPath(); c.moveTo(0, 2); c.lineTo(0, 14); c.lineWidth = 0.9; c.strokeStyle = K(cols[0], 0.7); c.stroke();
      }); c.restore();
    });
    c.restore();
    for (i = 6; i >= 1; i--) {
      var r = 12 - i * 1.15, x = tp[i][0], y = tp[i][1];
      ell(c, x, y, r, r * 0.86, lg(c, x, y - r, x, y + r, [cols[0], cols[1], cols[2]]));
      c.beginPath(); c.ellipse(x, y, r * 0.86, r * 0.7, 0, 0.35, 2.8); c.lineWidth = 1.2; c.strokeStyle = K(cols[3], 0.4); c.stroke();
    }
    for (i = 0; i < 3; i++) {
      var k = sin(t * 5 + ph + i * 1.7) * 1.6;
      tube(c, bez(-8, 6 + i * 4, -18, 4 + i * 5 + k, -22, 11 + i * 5, -19 + i * 2, 17 + i * 5 + k, 7), taper(2, 0.6), cols);
    }
    var ry = (spear ? -5 : 7) + sin(t * 2.6 + ph + 1) * 1.6, rx = spear ? 25 : 23;
    tube(c, spear ? bez(12, 2, 20, 8, 25, 4, rx, ry, 8) : bez(12, 0, 22, -4, 27, 4, rx, ry, 8), taper(3.8, 3), cols);
    claw(c, rx, ry, spear ? 0.3 : 1.7, spear ? 0.8 : 0.72, spear ? 1 : -1, 0.12 + 0.12 * sin(t * 4 + ph), cols, cols[0]);
    shape(c, LOB, -24, 21, cols, function () {
      ell(c, -3, 14, 10, 9, K(cols[0], 0.3));
      for (i = 0; i < 3; i++) {
        c.beginPath(); c.moveTo(-13, 9 + i * 4); c.quadraticCurveTo(0, 14 + i * 4, 16, 7 + i * 4);
        c.lineWidth = 1; c.strokeStyle = K(cols[3], 0.35); c.stroke();
      }
      ell(c, 11, 3, 1.6, 1.6, K(cols[0], 0.7)); ell(c, 8, 7, 1.1, 1.1, K(cols[0], 0.7));
    });
    shape(c, PLUME, -46, -4, plume, function () {
      for (i = 0; i < 9; i++) {
        var an = -2.7 + i * 0.34;
        c.beginPath(); c.moveTo(4 + cos(an) * 13, -14 + sin(an) * 13);
        c.lineTo(4 + cos(an) * 34 + sw * 1.5, -14 + sin(an) * 34);
        c.lineWidth = 1.1; c.strokeStyle = K(plume[2], 0.5); c.stroke();
      }
    });
    grin(c, -5, 3, 7.5, 5, { teeth: 4 });
    var o = { brow: null, lid: cols, iris: ['#ffe08a', '#e07b1c'], seed: ph };
    o.ang = 0.4; eye(c, -8.5, -8, 5.4, t, o);
    o.ang = -0.4; eye(c, 3.5, -8, 5.4, t, o);
    shape(c, HELM, -33, 1, GOLD, function () {
      ell(c, -5, -23, 3.6, 5, 'rgba(255,255,255,.6)', 0.6);
      c.beginPath(); c.moveTo(-17, -15); c.quadraticCurveTo(0, -21, 13, -14); c.lineWidth = 1.4; c.strokeStyle = K('#a85a12', 0.6); c.stroke();
      ell(c, 14.5, -11, 1.5, 1.5, K('#a85a12', 0.7));
    });
    var ly = -4 + sin(t * 2.6 + ph) * 2.4;
    tube(c, bez(-10, 6, -18, 14, -27, 8, -26, ly, 8), taper(4, 3.2), cols);
    if (spear) {
      c.save(); c.translate(-28, ly - 6); c.rotate(-0.12 + sw * 0.03);
      c.fillStyle = lg(c, 0, -45, 0, 34, ['#fff3b8', '#ffcf4a', '#b8641a']); c.fill(TRIDENT); c.restore();
    }
    claw(c, -26, ly, -0.22, spear ? 0.85 : 1.3, -1, 0.1 + 0.16 * (0.5 + 0.5 * sin(t * 4 + ph)), cols, cols[0]);
    c.restore();
  }
  function hummer(c, t) {
    c.translate(2, 0); c.scale(0.92, 0.92);
    c.save(); c.translate(33, -7); c.scale(0.7, 0.7); lobster(c, t, 2.2, ['#d9c2ff', '#9a63e0', '#55299a', '#33145f'], ['#ffd0b8', '#ff7a6b', '#b52a45'], true); c.restore();
    c.save(); c.translate(-17, 3); c.scale(0.95, 0.95); lobster(c, t, 0, ['#ffb39a', '#f04a3e', '#9c1c3c', '#5e0f30'], ['#e6ff9e', '#a5d63f', '#4c8a2c'], false); c.restore();
  }

  /* ---------- 4 Piranhaschwarm ---------- */
  var PIR = P('M-20,0 C-23,-11 -11,-21 6,-20 C20,-18 28,-8 33,-1 C28,9 16,18 2,18 C-7,18 -9,9 -5,4 C-10,1 -15,3 -20,0Z');
  var PIR_JAW = P('M-4,4 C-10,9 -18,8 -24,2 C-29,7 -25,17 -13,19 C-6,20 5,20 7,15 C5,8 0,4 -4,4Z');
  var PIR_TAIL = P('M-2,-4 C4,-8 8,-17 17,-19 C15,-12 12,-6 13,0 C12,6 15,12 17,18 C8,16 4,7 -2,4Z');
  var PIR_DORSAL = P('M-4,-18 L2,-30 L7,-23 L13,-28 L16,-19 L22,-20 L24,-9 C16,-14 6,-18 -4,-18Z');
  var PIR_ANAL = P('M10,14 L14,25 L18,18 L24,20 L26,6Z');
  var PIR_PEC = P('M0,0 C8,-3 15,1 17,8 C10,11 2,9 0,0Z');
  function piranha(c, t, ph, cols, belly, fin) {
    var chomp = 0.5 + 0.5 * sin(t * 6 + ph), open = (0.06 + chomp * 0.24) * (1 - H * 0.8), i, j;
    c.save();
    c.translate(0, sin(t * 2.6 + ph) * 2);
    c.rotate(sin(t * 2.6 + ph + 1) * 0.04);
    c.save(); c.translate(31, 0); c.scale(0.82 + 0.24 * sin(t * 8 + ph), 1); shape(c, PIR_TAIL, -19, 18, fin); c.restore();
    shape(c, PIR_DORSAL, -30, -10, fin); shape(c, PIR_ANAL, 6, 25, fin);
    c.beginPath(); c.moveTo(0, 6); c.lineTo(-20, -2); c.lineTo(-23, 4 + open * 22); c.lineTo(-4, 14); c.closePath();
    c.fillStyle = '#5a1438'; c.fill();
    teeth(c, -20, -0.6, -5, 3, 5, 5.4);
    shape(c, PIR, -21, 18, cols, function () {
      ell(c, 4, 21, 27, 14, rg(c, 4, 21, 27, [belly[0], belly[1], belly[1]]));
      for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) {
        c.beginPath(); c.arc(7 + i * 6 + (j % 2) * 3, -11 + j * 5, 3, -1, 1);
        c.lineWidth = 0.9; c.strokeStyle = K(cols[0], 0.6); c.stroke();
      }
      ell(c, -2, -16, 8, 2, 'rgba(255,255,255,.35)', -0.12);
    });
    c.save();
    c.translate(-2, 9); c.rotate(-open); c.translate(2, -9);
    teeth(c, -23.5, 4, -6, 7, 5, -7);
    shape(c, PIR_JAW, 2, 20, [cols[1], belly[1], belly[2]]);
    c.restore();
    c.save(); c.translate(6, 5); c.rotate(0.25 + sin(t * 7 + ph) * 0.35); shape(c, PIR_PEC, -3, 11, fin); c.restore();
    eye(c, -6, -8, 6.6, t, { ang: -0.42, brow: cols[3], lid: cols, iris: ['#ffd24a', '#e2401c'], seed: ph, look: [-0.32, 0.12] });
    c.restore();
  }
  function piranhas(c, t) {
    c.save(); c.translate(17, -26); c.scale(0.72, 0.72); piranha(c, t, 1.9, ['#e6ff9e', '#93cc3a', '#3b7d34', '#1c4a22'], ['#fff6b8', '#ffd45a', '#d98a1e'], ['#ffe08a', '#f7a52e', '#b35516']); c.restore();
    c.save(); c.translate(22, 32); c.scale(0.64, 0.64); piranha(c, t, 4.1, ['#ffe9a8', '#ffae3c', '#b8561a', '#6e2a10'], ['#ffd9c4', '#ff7a6b', '#b52a45'], ['#dcc6ff', '#a673ea', '#5e2fa6']); c.restore();
    c.save(); c.translate(-17, 5); c.scale(1.18, 1.18); piranha(c, t, 0, ['#dcc6ff', '#9560e0', '#4d2596', '#2c1160'], ['#ffc0a8', '#ff5f4f', '#b3243f'], ['#ffc9a0', '#ff6a57', '#a8264a']); c.restore();
  }

  /* ---------- 5 Riesenkalmar ---------- */
  var MANTLE = P('M0,-52 C9,-45 19,-27 19,-9 C19,1 12,6 0,6 C-12,6 -19,1 -19,-9 C-19,-27 -9,-45 0,-52Z');
  var SFIN = P('M0,-53 C15,-52 31,-41 35,-28 C27,-23 17,-21 11,-22Z');
  var CLUB = P('M-3,0 C-8,-5 -8,-15 0,-21 C8,-15 8,-5 3,0Z');
  function glow(c, x, y, r, t, ph) {
    var p = 0.75 + 0.25 * sin(t * 3 + ph);
    ell(c, x, y, r * 2.4, r * 2.4, haloFill(c, x, y, r * 2.4 * p, '#c9ff5a'));
    ell(c, x, y, r, r * 0.9, K('#d9ff7a')); ell(c, x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.35, '#ffffff');
  }
  function kalmar(c, t) {
    var cols = ['#e6ccff', '#a45cf0', '#55209c', '#2f0f66'], i, pts, w;
    c.translate(5, -4 + sin(t * 1.8) * 1.6);
    c.scale(0.84, 0.84);

    for (i = 0; i < 2; i++) {
      var a = sin(t * 1.9 + i * 2.2) * 5;
      pts = i ? bez(-2, 18, 6, 56, -42, 50, -50, 26 + a, 20) : bez(-12, 14, -44, 26, -34, -30, -50, -22 + a, 20);
      w = taper(3, 2);
      tube(c, pts, w, cols);
      var e = pts[20], d = pts[18];
      c.save(); c.translate(e[0], e[1]); c.rotate(Math.atan2(e[1] - d[1], e[0] - d[0]) + Math.PI / 2); c.scale(0.95, 0.95);
      shape(c, CLUB, -21, 0, cols, function () {
        for (var k = 0; k < 4; k++) { ell(c, -2.2, -4 - k * 4, 1.5, 1.5, K('#ffd0e6')); ell(c, 2.4, -5 - k * 4, 1.2, 1.2, K('#ffd0e6')); }
      });
      c.restore();
    }

    c.rotate(0.42);
    c.scale(1.02, 1.02);
    var arms = [[13, 14, 0.55, 46, -0.01, 0.13], [-12, 14, 2.45, 44, 0.0, -0.12], [9, 17, 0.95, 48, 0.0, 0.12], [-8, 17, 2.1, 46, 0.01, -0.13], [4, 18, 1.35, 44, 0.0, 0.13], [-3, 18, 1.75, 42, 0, -0.13]];
    for (i = 0; i < arms.length; i++) {
      var m = arms[i];
      pts = curl(m[0], m[1], m[2], m[3], m[4], m[5], t, i * 1.3, 18);
      w = taper(5.2, 0.8);
      tube(c, pts, w, cols);
      suckers(c, pts, w, m[5] > 0 ? 1 : -1, K('#ffc4e0'), 0.25);
    }
    var fw = 1 + 0.12 * sin(t * 3.2);
    for (i = -1; i <= 1; i += 2) { c.save(); c.scale(i * fw, 1); shape(c, SFIN, -53, -21, ['#ffc4d8', '#e0589c', '#7c2a94']); c.restore(); }
    shape(c, MANTLE, -52, 6, cols, function () {
      ell(c, -9, -24, 3.4, 13, 'rgba(255,255,255,.28)', 0.26);
      ell(c, 14, -10, 7, 24, K(cols[3], 0.28), -0.18);
      c.beginPath();
      for (i = 0; i < 4; i++) { c.moveTo(-20, -38 + i * 10); c.quadraticCurveTo(0, -30 + i * 10, 20, -38 + i * 10); }
      c.lineWidth = 1.6; c.strokeStyle = K('#ff8fc0', 0.38); c.stroke();
    }, 2.8);
    glow(c, 0, -38, 2.2, t, 0); glow(c, 6, -27, 2.8, t, 1); glow(c, -4, -21, 2.4, t, 2); glow(c, 9, -13, 2, t, 3);
    ell(c, 0, 10, 18, 12, lg(c, 0, -2, 0, 22, [cols[0], cols[1], cols[2]]));
    c.save();
    c.rotate(-0.16);
    grin(c, -4, 17, 6.5, 4.4, { teeth: 4 });
    var o = { brow: cols[3], lid: cols, iris: ['#ecff8a', '#5fae1e'], seed: 0.7 };
    o.ang = 0.34; eye(c, -13, 6, 9, t, o);
    o.ang = -0.4; o.lift = 0.12; eye(c, 8.5, 6, 9, t, o);
    c.restore();
  }

  /* ---------- 6 Kugelfischkönig ---------- */
  var CROWN = P('M-17,0 L-22,-19 L-11,-10 L-7,-23 L0,-12 L7,-23 L11,-10 L22,-19 L17,0 C8,4 -8,4 -17,0Z');
  var CROWN_BAND = P('M-17.6,-3 C-8,2 8,2 17.6,-3 L17,3 C8,7 -8,7 -17,3Z');
  var PUFF_FIN = P('M0,0 C8,-12 19,-12 23,-5 C20,-2 21,2 23,6 C17,12 7,11 0,0Z');
  var SPIKE = P('M-3.6,1 C-1.5,-3 -0.6,-7 0,-12 C0.6,-7 1.5,-3 3.6,1Z');
  function kugelfisch(c, t) {
    var cols = ['#fff6bf', '#ffc93c', '#d9701c', '#7a3010'], i;
    var br = 1 + 0.025 * sin(t * 2.2), R = 34;
    c.translate(-8, 8 + sin(t * 1.7) * 1.4);
    c.scale(0.9, 0.9);

    var wv = sin(t * 2.4) * 4;
    var cape = new Path2D();
    cape.moveTo(6, -31);
    cape.bezierCurveTo(30, -40, 50, -26, 60, -6 + wv);
    cape.bezierCurveTo(66, 8 + wv, 66, 22 + wv, 73, 32 + wv);
    cape.bezierCurveTo(66, 42 + wv, 60, 32, 53, 39 - wv * 0.3);
    cape.bezierCurveTo(46, 45, 40, 36, 32, 41 - wv * 0.4);
    cape.bezierCurveTo(16, 30, 8, 0, 6, -31);
    cape.closePath();
    shape(c, cape, -36, 44, ['#ff8f9a', '#d92d55', '#7a1244'], function () {
      c.beginPath();
      c.moveTo(34, -24); c.quadraticCurveTo(48, 6, 52, 40);
      c.moveTo(44, -20); c.quadraticCurveTo(56, 4 + wv, 63, 36 + wv);
      c.lineWidth = 3; c.strokeStyle = K('#7a1244', 0.4); c.stroke();
      line(c, cape, 11, K('#fff4e2'));
      [[31, -33, 1.2], [44, -26, 0.9], [54, -13, 0.6], [61, 0, 0.3], [64, 14, 0.1], [67, 27, 0.3], [58, 35, 1.3], [46, 38.5, 1.7]].forEach(function (d) {
        ell(c, d[0] - 1, d[1] + wv * (d[0] > 50 ? 0.9 : 0.2), 0.9, 1.7, K('#5a1438'), d[2]);
      });
    });
    c.save();
    c.scale(br, br * (1 - H * 0.03));
    for (i = 0; i < 22; i++) {
      var a = i / 22 * TAU + 0.07;
      if (sin(a) < -0.86) continue;
      c.save(); c.rotate(a + Math.PI / 2); c.translate(0, -R + 1); c.scale(1.1, 0.95 + 0.12 * sin(t * 3 + i * 2) + H * 0.15);
      c.fillStyle = lg(c, 0, -12, 0, 1, ['#fff8dc', '#ffb03c', '#d9701c']); c.fill(SPIKE); c.restore();
    }
    var body = new Path2D(); body.arc(0, 0, R, 0, TAU);
    shape(c, body, -R, R, cols, function () {
      ell(c, -3, 27, 32, 22, rg(c, -3, 27, 32, ['#fffdf0', '#fff3cf', '#ffe3a0']));
      [[17, -17, 6, 4], [26, -6, 4, 5], [8, -26, 5, 3], [-20, -21, 4.6, 3], [27, 6, 2.6, 3], [19, -7, 2.4, 2], [-29, -8, 2.4, 3]].forEach(function (s) {
        ell(c, s[0], s[1], s[2], s[3], K('#c4541a', 0.55), 0.4);
      });
      ell(c, -12, -28, 10, 3, 'rgba(255,255,255,.5)', -0.35);
      ell(c, 33, 4, 9, 26, K('#a8401a', 0.22));
    }, 3.2);
    [[-10, 26], [4, 29], [16, 23], [-22, 19], [25, 14]].forEach(function (s, k) {
      c.save(); c.translate(s[0], s[1]); c.rotate(Math.PI + s[0] * -0.02); c.scale(0.55, 0.5 + 0.04 * sin(t * 3 + k));
      c.fillStyle = K('#f0a545'); c.fill(SPIKE); c.restore();
    });
    ell(c, -26, 7, 6.4, 4.4, K('#ff5f5f', 0.42)); ell(c, 13, 7, 7, 4.6, K('#ff5f5f', 0.42));
    // Mund mit dicken Lippen und Nagezähnen
    c.save();
    c.translate(-8, 10);
    if (H > 0.3) grin(c, 0, 0, 11, 7);
    else {
      ell(c, 0, 1, 11.5, 7.6, lg(c, 0, -7, 0, 9, ['#ffb39a', '#ff6a57', '#b52a45']), -0.08);
      ell(c, 0, 1.4, 8, 4.4, '#5a1438', -0.08);
      c.fillStyle = '#fffaf0';
      c.beginPath(); c.rect(-4.6, -2.6, 4.2, 5); c.rect(0.2, -2.8, 4.2, 4.6); c.fill();
      ell(c, -3, -4.6, 4, 1, 'rgba(255,255,255,.6)', -0.12);
    }
    c.restore();
    var o = { brow: cols[3], lid: cols, iris: ['#b6e05a', '#2f7d3a'], seed: 2 };
    o.ang = 0.34; eye(c, -19, -8, 9.4, t, o);
    o.ang = -0.42; o.lift = 0.2; eye(c, 5, -9, 9.4, t, o);
    c.save(); c.translate(23, 7); c.rotate(0.2 + sin(t * 6) * 0.28); shape(c, PUFF_FIN, -12, 12, ['#ffe9a0', '#ff9a3c', '#c2481c'], function () {
      c.beginPath(); for (i = -1; i <= 1; i++) { c.moveTo(5, i); c.lineTo(20, i * 7); }
      c.lineWidth = 1; c.strokeStyle = K('#a8401a', 0.5); c.stroke();
    }); c.restore();
    c.restore();

    c.save();
    c.translate(-3, -31 * br - H * 3); c.rotate(-0.08 + sin(t * 1.7) * 0.03 + H * 0.12); c.scale(1.14, 1.14);
    shape(c, CROWN, -23, 3, GOLD, function () { ell(c, -9, -5, 3, 8, 'rgba(255,255,255,.45)', 0.2); }, 2);
    shape(c, CROWN_BAND, -3, 7, ['#fff0a8', '#f7b13c', '#b8641a'], null, 1.2);
    [[-22, -19, '#ff7a6b'], [-7, -23, '#b18cf0'], [7, -23, '#b18cf0'], [22, -19, '#ff7a6b']].forEach(function (g) { gem(c, g[0], g[1], 2.3, g[2]); });
    gem(c, 0, 2.4, 2.7, '#ff4f6d'); gem(c, -9, 1.2, 2, '#8cd63a'); gem(c, 9, 1.2, 2, '#8cd63a');
    c.restore();
  }
  function gem(c, x, y, r, col) {
    ell(c, x, y, r, r, K(col)); ell(c, x, y + r * 0.35, r * 0.7, r * 0.45, 'rgba(255,255,255,.25)');
    ell(c, x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.3, '#ffffff');
  }

  /* ---------- 7 Käpt’n Krake ---------- */
  var OCTO = P('M-19,15 C-17,8 -30,0 -30,-15 C-29,-32 -14,-40 1,-40 C17,-40 31,-31 31,-14 C31,0 19,8 21,15 C15,23 -13,23 -19,15Z');
  var HAT = P('M-39,-23 C-31,-25 -27,-46 -6,-47 C-2,-52 6,-52 10,-47 C30,-45 33,-25 42,-24 C34,-12 18,-17 1,-17 C-16,-17 -32,-11 -39,-23Z');
  var HAT_EDGE = P('M-39,-23 C-31,-25 -27,-46 -6,-47 C-2,-52 6,-52 10,-47 C30,-45 33,-25 42,-24');
  var SKULL = P('M-6,-1 C-7,-9 7,-9 6,-1 C6,1 4,2 3.4,2.4 L3.2,5 L-3.2,5 L-3.4,2.4 C-4,2 -6,1 -6,-1Z');
  var BLADE = P('M-2.6,-4 C-5,-18 -4,-30 4,-40 C6,-28 5,-16 2.6,-4Z');
  var PATCH = P('M-8,-6 C-3,-8 4,-8 8.5,-5 C9,3 5,8.5 0.5,8.5 C-4.5,8.5 -8.5,3 -8,-6Z');
  function krake(c, t) {
    var cols = ['#ffd0a8', '#ff7043', '#b3263f', '#641033'], i, pts, w;
    var suck = '#ffe3b8';
    c.translate(-3, 1 + sin(t * 1.6) * 1.2);
    c.scale(0.94, 0.94);

    var arms = [
      [20, 10, 0.1, 50, 0.012, -0.15, 5.6], [-18, 12, 2.75, 44, -0.01, -0.11, 5.4],
      [16, 14, 0.45, 56, 0.004, -0.13, 6.4], [-14, 16, 2.3, 48, 0.0, 0.14, 6.4],
      [9, 17, 1.0, 46, 0.002, -0.15, 6.8], [-5, 18, 1.8, 42, 0.0, 0.16, 6.8]
    ];
    for (i = 0; i < arms.length; i++) {
      var m = arms[i];
      if (i === 1) continue;
      pts = curl(m[0], m[1], m[2], m[3], m[4], m[5], t, i * 1.4, 20);
      w = taper(m[6], 1);
      tube(c, pts, w, cols);
      suckers(c, pts, w, m[5] < 0 ? -1 : 1, K(suck), 0.3);
    }

    // Säbelarm
    var a = sin(t * 2.3) * 3;
    pts = bez(-17, 10, -40, 24, -56, 10, -45, -3 + a, 18);
    w = taper(6, 3);
    c.save();
    c.translate(-45, -4 + a); c.rotate(-0.16 + sin(t * 2.3 + 0.6) * 0.12);
    c.fillStyle = lg(c, -5, 0, 6, 0, ['#ffffff', '#dfe6ff', '#8f9fd6']); c.fill(BLADE);
    c.beginPath(); c.moveTo(0.4, -6); c.quadraticCurveTo(-1, -22, 3.4, -36); c.lineWidth = 0.9; c.strokeStyle = 'rgba(80,95,160,.45)'; c.stroke();
    ell(c, 0, -3, 8, 2.8, lg(c, 0, -6, 0, 0, GOLD));
    c.beginPath(); c.moveTo(0, -2); c.lineTo(0, 9); c.lineWidth = 4; c.strokeStyle = K('#7a3513'); c.stroke();
    ell(c, 0, 10, 2.8, 2.8, K('#ffcf4a'));
    c.restore();
    tube(c, pts, w, cols);
    suckers(c, pts, w, 1, K(suck), 0.3);
    tube(c, bez(-45, -3 + a, -41, -5 + a, -39, 1 + a, -47, 3 + a, 8), taper(3, 1.6), cols);

    shape(c, OCTO, -40, 21, cols, function () {
      ell(c, 26, -8, 9, 24, K(cols[3], 0.22));
      [[23, -6, 3, 4], [26, 3, 2, 2.4], [18, 8, 2, 1.6], [-25, -8, 2, 3], [-22, 1, 1.6, 2]].forEach(function (s) { ell(c, s[0], s[1], s[2], s[3], K('#ffd98a', 0.75)); });
      ell(c, -17, 5, 5, 3, K('#ff3f6a', 0.4)); ell(c, 14, 5, 5, 3, K('#ff3f6a', 0.4));
    }, 3);
    grin(c, -4, 9, 12.5, 7.6, { teeth: 6, gold: 3 });
    eye(c, -13, -5, 9, t, { ang: 0.32, brow: cols[3], lid: cols, iris: ['#ffe08a', '#d98a1e'], seed: 0.5, look: [-0.28, 0.14] });

    c.beginPath(); c.moveTo(1, -9); c.quadraticCurveTo(-10, -14, -25, -22); c.moveTo(15, -9); c.quadraticCurveTo(24, -10, 31, -12);
    c.lineWidth = 2; c.strokeStyle = K('#3a1238'); c.stroke();
    c.save(); c.translate(8, -5);
    shape(c, PATCH, -8, 9, ['#8a4a9a', '#4a1c58', '#2a0c38'], function () { ell(c, -3, -3, 2.4, 1.4, 'rgba(255,255,255,.35)', -0.4); }, 1.4);
    c.restore();

    c.save();
    c.rotate(-0.05 + sin(t * 1.6 + 0.8) * 0.02 + H * 0.06);
    c.translate(0, -H * 2);
    shape(c, HAT, -51, -13, ['#c9a0f5', '#7a3fc0', '#3d1a78'], function () {
      ell(c, 2, -15, 40, 6, 'rgba(30,6,60,.35)');
      ell(c, -16, -36, 9, 3.4, 'rgba(255,255,255,.22)', -0.7);
    });
    line(c, HAT_EDGE, 3.2, K('#c47a1c')); line(c, HAT_EDGE, 1.9, K('#ffd95e'));
    c.save();
    c.translate(2, -32); c.scale(1.12, 1.12);
    c.beginPath(); c.moveTo(-9, -4); c.lineTo(9, 6); c.moveTo(9, -4); c.lineTo(-9, 6);
    c.lineWidth = 2.2; c.strokeStyle = K('#f0dfc8'); c.stroke();
    c.fillStyle = K('#fff8ea'); c.fill(SKULL);
    ell(c, -2.5, -1.4, 1.6, 1.8, K('#4a1c78')); ell(c, 2.5, -1.4, 1.6, 1.8, K('#4a1c78'));
    c.beginPath(); c.moveTo(-1.2, 3); c.lineTo(-1.2, 5); c.moveTo(1.2, 3); c.lineTo(1.2, 5); c.lineWidth = 0.7; c.strokeStyle = K('#4a1c78'); c.stroke();
    c.restore();
    c.restore();
    c.beginPath(); c.arc(29, 5, 3.6, -1.1, 4.2); c.lineWidth = 1.7; c.strokeStyle = K('#ffcf4a'); c.stroke();
  }

  function foe(name, fn) {
    return {
      name: name,
      draw: function (c, t, hurt) {
        t = +t || 0;
        H = Math.max(0, Math.min(1, +hurt || 0));
        c.save();
        try {
          c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash([]);
          c.translate(H * 3, H * 2);
          c.scale(1 - H * 0.07, 1 - H * 0.05);
          fn(c, t);
        } finally {
          c.restore();
          H = 0;
        }
      }
    };
  }

  window.FOES = [
    foe('Krabbenbande', krabben), foe('Muränenrudel', muraenen), foe('Stachelrochen', rochen),
    foe('Hummergarde', hummer), foe('Piranhaschwarm', piranhas), foe('Riesenkalmar', kalmar),
    foe('Kugelfischkönig', kugelfisch), foe('Käpt’n Krake', krake)
  ];
})();
