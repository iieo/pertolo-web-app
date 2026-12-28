(() => {
  'use strict';
  const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
  const P = d => new Path2D(d);

  // Verläufe sind nicht an einen Context gebunden, deshalb reicht es, sie einmal anzulegen.
  const lab = document.createElement('canvas').getContext('2d');
  const stops = (g, s) => { s.forEach((f, i) => Array.isArray(f) ? g.addColorStop(f[0], f[1]) : g.addColorStop(i / (s.length - 1), f)); return g; };
  const lin = (x0, y0, x1, y1, ...s) => stops(lab.createLinearGradient(x0, y0, x1, y1), s);
  const rad = (x, y, r, ...s) => stops(lab.createRadialGradient(x, y, 0, x, y, r), s);

  const fill = (c, p, f) => { c.fillStyle = f; c.fill(p); };
  const line = (c, p, f, w) => { c.strokeStyle = f; c.lineWidth = w; c.stroke(p); };
  const ell = (c, x, y, rx, ry, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fill(); };
  const at = (c, x, y, rot, sx, sy, fn) => { c.save(); c.translate(x, y); c.rotate(rot); c.scale(sx, sy); fn(); c.restore(); };
  // Multipliziert statt zu setzen, damit ein vom Aufrufer gewähltes Ausblenden erhalten bleibt.
  const faded = (c, a, fn) => { const old = c.globalAlpha; c.globalAlpha = old * Math.max(0, Math.min(1, a)); fn(); c.globalAlpha = old; };
  const glow = (c, x, y, r, g) => at(c, x, y, 0, r, r, () => ell(c, 0, 0, 1, 1, g));
  const shine = (c, x, y, r, g) => { c.globalCompositeOperation = 'lighter'; glow(c, x, y, r, g); c.globalCompositeOperation = 'source-over'; };
  const dots = list => { const p = new Path2D(); for (const [x, y, rx, ry = rx, rot = 0] of list) { p.moveTo(x + rx * cos(rot), y + rx * sin(rot)); p.ellipse(x, y, rx, ry, rot, 0, TAU); } return p; };

  const G_HONEY = rad(0, 0, 1, [0, '#fff6cfee'], [.25, '#ffe08a99'], [.6, '#ffe08a2e'], [1, '#ffe08a00']);
  const G_FOAM = rad(0, 0, 1, [0, '#d9ffefdd'], [.3, '#7df0c877'], [1, '#7df0c800']);
  const G_AQUA = rad(0, 0, 1, [0, '#e9ffffee'], [.35, '#6ff0ff88'], [1, '#6ff0ff00']);
  const STAR4 = P('M0 -1Q.13 -.13 1 0Q.13 .13 0 1Q-.13 .13 -1 0Q-.13 -.13 0 -1Z');
  const sparkle = (c, x, y, r, f, a) => { if (a > .02) faded(c, a, () => at(c, x, y, 0, r, r, () => fill(c, STAR4, f))); };

  /* Band mit wechselnder Breite: fn(u, o) füllt o = [x, y, halbe Breite links, halbe Breite rechts] */
  const o = [0, 0, 0, 0], X = new Float32Array(80), Y = new Float32Array(80), L = new Float32Array(80), R = new Float32Array(80), NX = new Float32Array(80), NY = new Float32Array(80);
  function sample(n, fn){
    for (let i = 0; i <= n; i++) { o[3] = -1; fn(i / n, o); X[i] = o[0]; Y[i] = o[1]; L[i] = o[2]; R[i] = o[3] < 0 ? o[2] : o[3]; }
    for (let i = 0; i <= n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1), dx = X[b] - X[a], dy = Y[b] - Y[a], d = Math.hypot(dx, dy) || 1;
      NX[i] = dy / d; NY[i] = -dx / d;
    }
  }
  function outline(p, n){
    p.moveTo(X[0] + NX[0] * L[0], Y[0] + NY[0] * L[0]);
    for (let i = 1; i <= n; i++) p.lineTo(X[i] + NX[i] * L[i], Y[i] + NY[i] * L[i]);
    for (let i = n; i >= 0; i--) p.lineTo(X[i] - NX[i] * R[i], Y[i] - NY[i] * R[i]);
    p.closePath();
  }
  function ribbon(c, n, f, fn){ sample(n, fn); c.beginPath(); outline(c, n); c.fillStyle = f; c.fill(); }
  const spline = pts => (u, out) => {
    const m = pts.length - 1, s = Math.min(m - 1e-6, u * m), i = Math.floor(s), f = s - i;
    const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(m, i + 2)];
    for (let k = 0; k < 3; k++) out[k] = .5 * (2 * b[k] + (d[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * f * f * f);
  };

  /* Augen, im Einheitskreis gezeichnet */
  const G_WHITE = lin(0, -1, 0, 1, '#dfeaf8', '#ffffff', '#ffffff');
  const iris = (a, b) => lin(0, -.7, 0, .8, a, a, b);
  const IRIS = {navy:iris('#0d1b3d', '#3f6fc4'), teal:iris('#07343a', '#2fb8a2'), brown:iris('#3a1710', '#c2682f'), plum:iris('#2a1050', '#9a5be0'), berry:iris('#4a0f38', '#d6468f'), green:iris('#0c3324', '#4fae6d'), gold:iris('#3c2206', '#f0a92c')};
  const openness = (t, ph, every = 4.6) => { const k = (((t + ph) % every) + every) % every; return k < .2 ? Math.abs(k - .1) * 10 : 1; };
  const LID = P('M-.85 -.05Q0 .75 .85 -.05'), JOY = P('M-.8 .35Q0 -.95 .8 .35');
  function eye(c, x, y, r, ir, open = 1, squash = 1, lid = '#26143c'){
    at(c, x, y, 0, r * squash, r, () => {
      if (open < .3) return line(c, LID, lid, .3);
      c.scale(1, .35 + open * .65);
      ell(c, 0, 0, 1, 1.08, G_WHITE);
      ell(c, .16, .04, .76, .86, ir);
      ell(c, .18, .02, .4, .48, '#0a0f24');
      ell(c, -.08, -.36, .28, .3, '#fff'); ell(c, .42, .38, .13, .13, '#ffffffcc');
    });
  }

  /* Plankton: kleiner Ruderfußkrebs */
  const PL = {
    body:P('M17 -1C17 -10 9 -14.6 0 -13.6C-9 -12.6 -15 -6 -20 1.4C-14 8.6 -7 12.4 1 12.2C10 12 17 8 17 -1Z'),
    bodyG:rad(3, -7, 27, '#eafff6', '#9ff5d8', '#4fd6a8', '#1f957a'), rim:P('M-13 -6.4C-8 -10.6 -3 -12 2 -11.8C6 -11.6 9 -10.4 11.4 -8.4'),
    plates:P('M-3 -11C-6 -3 -6 4 -2.6 10.4M-9 -8.6C-11.4 -3 -11.4 3 -8.6 8'), core:rad(0, 0, 1, [0, '#fffbd0'], [.4, '#ffeaa0cc'], [1, '#ffe08a00']),
    fork:P('M3 0C-2 -1 -6 -6 -12 -8C-11 -4 -9 -2 -5.6 0C-9 2 -11 4 -12 8C-6 6 -2 1 3 0Z'), forkG:lin(-12, 0, 3, 0, '#d9fff0', '#48c9a4'), smile:P('M6.4 4.4Q9 7.2 11.6 4.4')
  };
  function plankton(c, t){
    shine(c, 0, 0, 30, G_FOAM);
    const w = sin(t * 3);
    at(c, -19, 1.4, w * .2, 1, 1, () => fill(c, PL.fork, PL.forkG));
    for (let k = 0; k < 5; k++) {
      const x = -10 + k * 4.8, l = sin(t * 6 - k * .8) * 3;
      c.beginPath(); c.moveTo(x, 9); c.quadraticCurveTo(x + 1, 15, x - 3 + l, 19 - Math.abs(k - 2)); c.strokeStyle = '#48c9a4'; c.lineWidth = 2.2; c.stroke();
      ell(c, x - 3 + l, 19 - Math.abs(k - 2), 1.6, 1.6, '#e9fff5');
    }
    for (let k = 0; k < 2; k++) ribbon(c, 14, k ? '#8ff5d2' : '#3fbf9b', (u, out) => {
      const v = u * (k ? 1 : .86); out[0] = (k ? 8 : 12) + 9 * sin(v * 3) - v * v * 25 * (k ? 1 : .7); out[1] = -10 - 17 * sin(v * 1.75) + sin(t * 2.4 - u * 3 + k) * 2 * u; out[2] = 1.5 - u;
    }), ell(c, X[14], Y[14], 2.2, 2.2, k ? '#fff3b4' : '#ffe08a');
    fill(c, PL.body, PL.bodyG); glow(c, -7, .4, 7.4 + sin(t * 2.2) * .8, PL.core); line(c, PL.plates, '#ffffff77', 1.3); line(c, PL.rim, '#ffffffb0', 1.7);
    const op = openness(t, 1.2);
    eye(c, 4.4, -1.8, 4.6, IRIS.teal, op); eye(c, 13.2, -2, 3.8, IRIS.teal, op, .84);
    ell(c, 1.4, 4.8, 2.4, 1.4, '#ff9ec7bb'); line(c, PL.smile, '#0f5a50', 1.4);
  }

  /* Seepferdchen */
  const SH = (() => {
    const s = spline([[4, -19, 5], [-2, -14, 5], [-3.5, -7, 5.6], [1, 1, 8], [1, 9, 6.6], [-3, 16, 4.4], [-4, 21.6, 3], [-.6, 26.8, 2.4], [5.4, 28, 2], [9.8, 24, 1.7], [8, 19.2, 1.4], [4.2, 20.6, 1.1]]);
    const body = new Path2D(), belly = new Path2D(), rings = new Path2D(), back = new Path2D(), n = 60;
    sample(n, s); outline(body, n);
    belly.moveTo(X[12], Y[12]);
    for (let i = 12; i <= 38; i++) belly.lineTo(X[i] + NX[i] * L[i], Y[i] + NY[i] * L[i]);
    for (let i = 38; i >= 12; i--) belly.lineTo(X[i] + NX[i] * L[i] * .25, Y[i] + NY[i] * L[i] * .25);
    for (let i = 13; i < 50; i += 3) { rings.moveTo(X[i] + NX[i] * L[i] * .92, Y[i] + NY[i] * L[i] * .92); rings.quadraticCurveTo(X[i + 1], Y[i + 1], X[i] - NX[i] * L[i] * .8, Y[i] - NY[i] * L[i] * .8); }
    for (let i = 8; i <= 34; i++) back[i === 8 ? 'moveTo' : 'lineTo'](X[i] - NX[i] * L[i] * .82, Y[i] - NY[i] * L[i] * .82);
    return {body, belly, rings, back,
      col:lin(-10, -20, 10, 26, '#ffc27a', '#ff9d4d', '#f0762f', '#c9501f'),
      head:P('M-6 0C-7 -6 -2 -9.5 4 -8.5C8 -8 10 -5 11.5 -2.6C14 -2 17 -2.2 19.5 -2.8C21.5 -3 21.8 1.4 19.8 1.6C16 2 13 3 10 4.6C6 7.6 -4 7 -6 0Z'),
      headG:lin(0, -9, 0, 7, '#ffd296', '#ffa455', '#e96f2c'),
      crown:P('M-5 -5C-8 -8 -8 -11 -7 -13C-5 -11.5 -4 -11 -3 -10C-3 -13 -1.5 -15 .5 -16C1 -13.5 1.6 -12 2.4 -11C3.6 -13 5.4 -14 7 -14C6.6 -11 6 -9 5 -7Z'), crownG:lin(0, -16, 0, -5, '#fff0b8', '#ffc24f'),
      fin:P('M0 -7C-6 -10 -11 -8 -13 -4C-11.5 -3 -12 -1.5 -13.5 0C-12 1.4 -12 3 -13 4.6C-9 7.6 -4 7 0 5Z'), rays:P('M-1 -4L-10 -5M-1 -1L-11 0M-1 2L-10 4'), finG:lin(-13, 0, 0, 0, '#fff0b8', '#ffb347'),
      smile:P('M13.5 1.4Q11.6 3.2 9.6 2.2')};
  })();
  function seepferdchen(c, t){
    c.rotate(sin(t * 1.5) * .06); c.translate(-1, 0);
    at(c, -5.5, 2, sin(t * 11) * .14, 1, 1 + sin(t * 13) * .08, () => { fill(c, SH.fin, SH.finG); line(c, SH.rays, '#e98a2c99', 1); });
    fill(c, SH.body, SH.col); fill(c, SH.belly, '#ffe3a8d9'); line(c, SH.rings, '#c4521f66', 1.1); line(c, SH.back, '#ffe2b0a0', 1.2);
    at(c, 4, -19, .1 + sin(t * 1.5 + 1) * .05, 1, 1, () => {
      fill(c, SH.crown, SH.crownG); fill(c, SH.head, SH.headG);
      ell(c, -1, -6.4, 4, 1.4, '#fff3d6a0', -.25); ell(c, 5.4, 3, 2.2, 1.4, '#ff6d6d88');
      eye(c, 4, -2, 4, IRIS.brown, openness(t, 2.4)); line(c, SH.smile, '#9c3c18', 1);
    });
  }

  /* Kugelfisch */
  const KF = (() => {
    const spikes = new Path2D();
    for (let k = 0; k < 18; k++) {
      const a = k * TAU / 18 + .17; if (cos(a) > .93 || cos(a) < -.95) continue;
      spikes.moveTo(cos(a - .13) * 18, sin(a - .13) * 18); spikes.lineTo(cos(a) * 25, sin(a) * 25); spikes.lineTo(cos(a + .13) * 18, sin(a + .13) * 18); spikes.closePath();
    }
    return {spikes, spikeG:rad(0, 0, 25, [0, '#e59a1d'], [.72, '#e59a1d'], [1, '#fff0b0']),
      body:rad(-1, -9, 31, '#fff2a6', '#ffd64f', '#f6b02c', '#d98518'),
      belly:P('M18.6 4C12 9 -8 11 -16.5 9.5A19 19 0 0 0 18.6 4Z'), bellyG:lin(0, 5, 0, 19, '#fffbe6', '#ffe7b0'),
      spots:dots([[-8, -11, 3.4, 2.6, -.5], [-1.5, -14.6, 2.6, 1.7], [-13.5, -4, 2.4, 2.8], [-6.5, -4.6, 1.7], [-12, 3, 1.6], [6, -15, 1.7, 1.1, .4]]),
      small:dots([[-8, 13, .9], [-2, 15, .9], [4, 14.5, .9], [-3, 11.5, .7], [9, 13, .8]]),
      rim:P('M-14.5 -9A17 17 0 0 1 9 -14.6'),
      tail:P('M2 0C-3 -3 -7 -11 -11 -10.4C-13 -8 -10.4 -6 -11.6 -3.6C-9.6 -1.6 -9.6 1.6 -11.6 3.6C-10.4 6 -13 8 -11 10.4C-7 11 -3 3 2 0Z'), tailG:lin(-12, 0, 2, 0, '#ffe58c', '#e89a20'),
      rays:P('M-2 -1L-9 -7M-2 0L-9 0M-2 1L-9 7'), fin:P('M0 -3C-4 -7 -10 -6 -11 -2C-9.6 -1 -10 1 -11 2C-10 6 -4 6 0 3Z'), top:P('M-5 1C-6 -5 -10 -7 -12 -7C-9 -10 0 -8 4 1Z')};
  })();
  function kugelfisch(c, t){
    const p = 1 + sin(t * 1.9) * .035, w = sin(t * 8);
    at(c, -18, 0, w * .16, .85 + w * .1, 1, () => { fill(c, KF.tail, KF.tailG); line(c, KF.rays, '#c97d1470', 1.1); });
    c.scale(p, p);
    at(c, -1, -18, w * .06, 1, 1, () => fill(c, KF.top, '#f0a92c'));
    fill(c, KF.spikes, KF.spikeG); ell(c, 0, 0, 19, 19, KF.body); fill(c, KF.belly, KF.bellyG);
    fill(c, KF.spots, '#c9761799'); fill(c, KF.small, '#e8b45c'); line(c, KF.rim, '#fffde0b0', 1.8);
    const op = openness(t, 3.1);
    eye(c, 4, -3.6, 6, IRIS.gold, op); eye(c, 15, -4, 5, IRIS.gold, op, .74);
    ell(c, 1, 5, 3.4, 2, '#ff8a5caa');
    ell(c, 12, 5.4, 3.6, 2.9, '#ef7a4d'); ell(c, 12.2, 5.6, 1.7, 1.2 + sin(t * 1.9) * .3, '#8c2f22'); ell(c, 11.2, 3.7, 1.5, .6, '#ffc3a0');
    at(c, -5, 5, -.25 + w * .4, .85, 1, () => { fill(c, KF.fin, '#f3a62b'); line(c, KF.rays, '#fff0b088', .9); });
  }

  /* Krake */
  const KR = {
    head:P('M-15 3C-20 -8 -19 -27 1 -28C21 -28 23 -9 18 2C16 8 12 10 2 10C-8 10 -13 8 -15 3Z'),
    headG:rad(-3, -20, 36, '#e6c6ff', '#b981f2', '#8f4fd6', '#5f2ba6'),
    front:lin(0, 0, 0, 30, '#9656db', '#a868ea', '#d6a6ff'), rear:lin(0, 0, 0, 30, '#5a2a9c', '#7440bd'),
    spots:dots([[-9, -17, 3, 3.8, .4], [-3.6, -23.6, 2.3, 1.6, -.3], [-12.4, -8, 1.8, 2.4, .2], [-4.6, -14, 1.5], [6, -25, 1.7, 1]]),
    rim:P('M-15.6 -12C-14 -22 -7 -26 1 -26'), smile:P('M4 2.4Q8 6.6 12 2.4')
  };
  function krake(c, t){
    c.translate(0, 1 + sin(t * 2.2) * .8);
    const arm = (x, spread, len, w, ph, f, suckers) => {
      const fn = (u, out) => {
        out[0] = x + spread * u * u + spread * .35 * u + sin(t * 2.4 + ph - u * 3.6) * 4.2 * u;
        out[1] = 4 + len * (u - .2 * u * u * u) + cos(t * 2.4 + ph - u * 3) * 1.3 * u; out[2] = w * (1 - u * .78);
      };
      ribbon(c, 12, f, fn); ell(c, X[12], Y[12], L[12], L[12], f);
      if (suckers) for (let i = 3; i < 12; i += 2) ell(c, X[i] + L[i] * .1, Y[i], L[i] * .42, L[i] * .34, '#f3dcffcc');
    };
    for (let k = 0; k < 4; k++) arm(-6.5 + k * 5.4, -11 + k * 7.6, 19, 3.4, k * 1.7 + 1, KR.rear, false);
    for (let k = 0; k < 5; k++) arm(-9.4 + k * 5.5, -14 + k * 6.9, 24 - Math.abs(k - 2) * 1.6, 3.9, k * 1.25, KR.front, true);
    fill(c, KR.head, KR.headG); fill(c, KR.spots, '#efd6ff88'); line(c, KR.rim, '#ffffff90', 1.8);
    const op = openness(t, .4);
    eye(c, 2, -5, 5.6, IRIS.plum, op); eye(c, 14, -5, 4.9, IRIS.plum, op, .82);
    ell(c, -3.6, 2.4, 2.8, 1.7, '#ff8fc8aa'); ell(c, 16, 2.2, 1.8, 1.5, '#ff8fc8aa'); line(c, KR.smile, '#3f1874', 1.5);
  }

  /* Anglerfisch */
  const AF = {
    body:P('M-19 1C-17 -12 -5 -20 8 -18C18 -16 23 -9 22.5 -2C25 1 26.4 5 25 9C21 18 9 21 -2 18C-11 16 -17 9 -19 1Z'),
    bodyG:rad(0, -13, 38, '#b7cbe8', '#7f9ac6', '#546f9f', '#33476f'),
    mouth:P('M4 5.4C11 6.4 18 3.4 22.5 -2C25 1 26 4.4 24.8 7.6C20 14.6 8 14.4 4 5.4Z'),
    teeth:P('M8.4 5.6L10.6 10L12.4 5.1ZM13.2 4.8L15.6 9L16.8 3.4ZM17.6 3L19.8 6.8L20.6 .4ZM11 12.2L12.6 8.8L14.6 13ZM16 13L17.8 9L19.6 12.2ZM20.8 11.4L22 7L23.8 9.4Z'),
    lip:P('M3.6 5C6.6 14.6 20 15.4 25 7.8'), freck:dots([[-9, -7, 1.7], [-5, -11.4, 1.3], [-12.4, -1.5, 1.4], [-4.6, -5, 1.2], [-9, 3.4, 1.3], [1, -14.6, 1.2]]),
    belly:P('M-16 8C-6 14 12 17 23.4 12C17 19.4 6 20.4 -2 18C-9 16.4 -13.6 12.6 -16 8Z'), rim:P('M-15.6 -5C-11.6 -13.4 -2 -17.4 8 -16.2'),
    tail:P('M3 0C-3 -3 -7 -11 -12 -11.6C-13 -8 -10.6 -7 -11.6 -4C-9.4 -2 -9.4 2 -11.6 4C-10.6 7 -13 8 -12 11.6C-7 11 -3 3 3 0Z'), tailG:lin(-12, 0, 3, 0, '#9fc0ea', '#48628f'),
    rays:P('M-2 -1L-9.6 -7.6M-2 0L-9 0M-2 1L-9.6 7.6'), top:P('M-9 3C-13 -4 -14 -7 -13 -9C-10 -9 -9.4 -7 -8 -7.6C-7 -10 -5 -10.6 -4 -10C-3 -8 -1 -8 0 -8.6C2 -8 3 -3 4 2Z')
  };
  function anglerfisch(c, t){
    const w = sin(t * 5), s = sin(t * 1.7) * 2.4, lx = 25 + s, ly = -20 + cos(t * 1.7) * 1.4;
    shine(c, lx, ly, 15 + sin(t * 3), G_HONEY);
    at(c, -18, 1, w * .17, 1, 1, () => { fill(c, AF.tail, AF.tailG); line(c, AF.rays, '#c7dcf577', 1); });
    at(c, -2, -15, w * .04, 1, 1, () => fill(c, AF.top, '#6b88b6'));
    c.beginPath(); c.moveTo(6, -16); c.bezierCurveTo(5, -30, 19 + s, -34, lx, ly - 3); c.strokeStyle = '#8ba6cf'; c.lineWidth = 2.2; c.stroke();
    fill(c, AF.body, AF.bodyG); fill(c, AF.belly, '#a9c0e066'); fill(c, AF.freck, '#d9e8ff66'); line(c, AF.rim, '#eaf4ffa0', 1.7);
    fill(c, AF.mouth, '#1a2140'); ell(c, 14.6, 11.4, 5, 1.9, '#e2708a', -.1); fill(c, AF.teeth, '#fffdf2'); line(c, AF.lip, '#9db7dc', 1.8);
    const op = openness(t, 1.9);
    eye(c, 7, -5.4, 5.8, IRIS.navy, op); eye(c, 17.6, -7.4, 4, IRIS.navy, op, .72);
    ell(c, .4, 2, 2.6, 1.5, '#ff9ec788');
    at(c, -5, 7, -.4 + w * .28, .8, .75, () => { fill(c, AF.tail, AF.tailG); line(c, AF.rays, '#c7dcf566', 1); });
    ell(c, lx, ly, 4.7, 4.7, '#ffe08a'); ell(c, lx - .6, ly - .8, 3, 3, '#fffbe2');
  }

  /* Schildkröte */
  const SK = {
    shell:P('M-23 5C-22 -10 -11 -19 1 -19C13 -19 21 -9 21.6 4Q0 11 -23 5Z'), shellG:rad(-2, -15, 32, '#7fe0a8', '#3fae7c', '#23805f', '#155347'),
    scutes:P('M-5.6 -15.4Q0 -17 5.6 -15.4L9 -7L5 1.6L-6 1.8L-10.4 -6.4ZM-8.6 -14.6L-13.4 -6L-19.6 -4.4C-17.6 -9.4 -13.6 -13 -8.6 -14.6ZM8.6 -14.2C13.6 -12 17 -8.6 18.6 -4L12 -6.6ZM-13 -3.6L-9 2.6L-9.6 4.4Q-15 4 -20.6 2.6L-20.2 -1.6ZM12 -4.2L19.4 -1.4L19.8 2.2Q14.6 4 8.6 4.6L8 2.4Z'),
    scuteG:lin(0, -17, 0, 5, '#c9f7c0', '#7fd48f', '#3d9d72'), rim:P('M-23 5Q0 11.4 21.6 4'), top:P('M-18.6 -7.4C-14 -14.6 -7 -17.6 1 -17.6'),
    belly:P('M-20 5.4Q0 11.4 19 4.6C16 11.6 8 13.6 -2 13.4C-12 13.2 -18 10 -20 5.4Z'),
    skin:lin(0, -7, 0, 8, '#c8f0a0', '#8fd27c', '#4f9f63'), head:P('M-10 3C-8 -1 -5 -7 2 -7.4C9 -7.6 12 -3 11.6 .6C11 5 6 6.6 1 6.6C-3 6.6 -7 7.6 -10 8Z'),
    flip:P('M-4 -2C1 -4 5 -1 5 3C5 11 -2 20 -13 23C-15.6 23.4 -16 21 -14.4 19.4C-10 14 -7 6 -4 -2Z'), flipG:lin(2, -2, -12, 22, '#a7e08a', '#5cb06c', '#8fdc8c'),
    scales:dots([[0, 3, 1.7, 2.2], [-2.6, 8.4, 1.6, 2, .4], [-6, 13.6, 1.5, 1.8, .6], [1.6, 8, 1.1, 1.5, .3], [-10, 18, 1.2, 1.4, .8]]),
    smile:P('M5 2.6Q8 4.4 10.4 2')
  };
  function schildkroete(c, t){
    const w = sin(t * 1.9), flip = (x, y, r, s, f) => at(c, x, y, r, s, s, () => { fill(c, SK.flip, f); fill(c, SK.scales, '#2f805a77'); });
    flip(14, 3, -.55 - w * .3, .72, '#4b9a63'); flip(-13, 4, .5 + w * .22, .5, '#4b9a63');
    at(c, 21.5, -3.5 + w * .5, sin(t * 1.9 + 1) * .06, .92, .92, () => {
      fill(c, SK.head, SK.skin); ell(c, 0, -5, 4.4, 1.3, '#f2ffd8a0', -.2); 
      ell(c, .4, 2.6, 2.1, 1.3, '#ff9e8caa'); eye(c, 4.6, -1.6, 3.7, IRIS.green, openness(t, 2.8)); line(c, SK.smile, '#1f5c42', 1.1);
    });
    fill(c, SK.belly, '#f3e3a6'); fill(c, SK.shell, SK.shellG); fill(c, SK.scutes, SK.scuteG); line(c, SK.top, '#effff0b0', 1.6); line(c, SK.rim, '#f7e7a8', 2.6);
    flip(-14, 6, .75 - w * .22, .62, SK.flipG); flip(9, 5, .1 + w * .36, 1, SK.flipG);
  }

  /* Wal */
  const WA = {
    body:P('M-26 -8C-20 -6 -14 -9 -8 -12C0 -16 10 -16.6 17 -14.6C27 -12 31.6 -4.6 31.4 2C31 10.4 22 15 11 15C-4 15 -16 7 -22 -1C-23.6 -3 -25.6 -5 -26 -8Z'),
    bodyG:lin(0, -16, 0, 15, '#9fd4ff', '#5da2ec', '#3274c8', '#1f529c'),
    belly:P('M31.3 3C29.6 11 21.4 15 11 15C-2.4 15 -13 8.6 -19 2.6C-7 8 7 9.4 17 7C23 6 28 4.8 31.3 3Z'), bellyG:lin(0, 3, 0, 15, '#ffffff', '#cfe4ff'),
    grooves:P('M29.4 6.4C22 10.4 10 11 -4 9M27 9.6C20 12.8 9 13 -1.6 11.4M22.6 12.6C16 14.4 9 14.6 4 14'),
    rim:P('M-14 -7.6C-4 -14 8 -15.6 17 -13C23 -11.4 27.4 -7.6 29.4 -3'),
    fluke:P('M2.4 2C-1 1 -7 2.4 -9.4 -1.6C-8 -5.4 -3.6 -6 -1.4 -3.6C-1.6 -8.4 1.4 -13 6 -12.6C7.6 -8 6 -2.6 2.4 2Z'), flukeG:lin(-6, -10, 3, 2, '#a9dbff', '#4a8bdb'),
    fin:P('M4 -1C4 5 -1 12 -9 13C-11 13 -11 11.4 -9.6 10.2C-6 7 -5 3 -4 -1Z'), finG:lin(2, 0, -8, 12, '#3f80d2', '#7dbcf6'),
    dorsal:P('M-9 -11.4C-10 -14.4 -12.4 -15.6 -14.4 -15.4C-14 -13 -14.4 -11 -15.4 -8.6Z'),
    stars:dots([[-10, -6.6, 1], [-5, -9.6, 1.3], [0, -6, .8], [3.4, -11, 1.1], [8.4, -8, .8], [-14.4, -3.4, .8], [-6, -2.6, .8], [12, -11.4, .9], [3, -1.6, .7], [-1, -12, .6]]), smile:P('M17 6.8Q14.8 5.6 14.4 3.4')
  };
  function wal(c, t){
    const w = sin(t * 1.7);
    c.rotate(sin(t * 1.7 - 1) * .025);
    at(c, 10, 9, .15 + w * .16, .8, .75, () => fill(c, WA.fin, '#2a61ad'));
    at(c, -24, -5.6, w * .2, 1, 1, () => fill(c, WA.fluke, WA.flukeG));
    fill(c, WA.dorsal, '#4f93e0'); fill(c, WA.body, WA.bodyG); fill(c, WA.belly, WA.bellyG); line(c, WA.grooves, '#8fb8e8aa', .8);
    fill(c, WA.stars, '#d9f3ffcc'); line(c, WA.rim, '#ecf8ffb8', 1.3); line(c, WA.smile, '#1b4584', 1);
    ell(c, 15.4, 3, 2, 1.1, '#ff9ec7aa'); eye(c, 19.6, .2, 2.9, IRIS.navy, openness(t, 3.7));
    at(c, 3, 8, .1 + w * .2, 1, .95, () => fill(c, WA.fin, WA.finG));
    faded(c, .8, () => { for (let k = 0; k < 3; k++) { const u = (((t * .5 + k / 3) % 1) + 1) % 1, r = 1.5 * sin(u * Math.PI); c.beginPath(); c.arc(16 + sin(k * 3 + u * 5) * 2.4, -16 - u * 12, Math.max(.01, r), 0, TAU); c.fillStyle = '#d9f6ff'; c.fill(); } });
  }

  /* Manta */
  const MA = {
    skin:lin(0, -29, 0, 29, [0, '#5ff0e4'], [.2, '#3f8fe0'], [.42, '#5a56cf'], [.5, '#6a62dc'], [.58, '#4a45bb'], [.8, '#2f78cf'], [1, '#48e0d8']),
    ridge:lin(-16, 0, 20, 0, '#8d86f500', '#a9a4ff99', '#c9c6ffcc'), horn:P('M-4 -3.4C1 -4.2 7 -4 10.4 -1.4C12 0 11 1.6 9.2 1.2C5 .4 0 1.4 -4 2.4Z'),
    patch:P('M11 -5.4C6 -7.4 0 -10.4 -3.6 -15.4C-3 -9 1 -4.8 6.6 -3.6Z'), gills:P('M4.6 -2.6l-2.6 -1M2 -2.2l-2.6 -1M-.6 -1.8l-2.6 -1')
  };
  function manta(c, t){
    const f = sin(t * 1.8), ty = 26 + f * 3.4, tx = -15 - f * 2.4;
    ribbon(c, 12, '#6a62dc', (u, out) => { out[0] = -13 - u * 19; out[1] = sin(t * 1.8 - u * 3) * 3.4 * u; out[2] = 1.5 * (1 - u) + .35; });
    for (const s of [-1, 1]) at(c, 19, s * 3.2, s * (.08 + f * .06), 1, -s, () => { fill(c, MA.horn, '#7d78ea'); });
    c.beginPath(); c.moveTo(21, 0); c.bezierCurveTo(21, -5, 17, -7, 13, -8.4); c.bezierCurveTo(8, -13, 1, -22, tx, -ty);
    c.bezierCurveTo(-7, -ty * .74, -7, -8, -16, -2.4); c.quadraticCurveTo(-17.6, 0, -16, 2.4);
    c.bezierCurveTo(-7, 8, -7, ty * .74, tx, ty); c.bezierCurveTo(1, 22, 8, 13, 13, 8.4); c.bezierCurveTo(17, 7, 21, 5, 21, 0); c.closePath();
    c.fillStyle = MA.skin; c.fill();
    c.beginPath(); c.moveTo(13, -8.2); c.bezierCurveTo(8, -12.8, 1, -21.6, tx + .8, -ty + .6); c.strokeStyle = '#d6fffbcc'; c.lineWidth = 1.2; c.stroke();
    ell(c, 2, 0, 17, 4.6, MA.ridge);
    for (const s of [-1, 1]) {
      at(c, 0, 0, 0, 1, s, () => { fill(c, MA.patch, '#e4e8ffb0'); line(c, MA.gills, '#2c2a8aa0', .9); });
      for (let k = 0; k < 5; k++) {
        const u = .16 + k * .18, x = -3 - 9 * u * u, y = s * (4 + (ty - 7) * u), a = .55 + .45 * sin(t * 2.4 - k * .9);
        faded(c, a, () => glow(c, x, y, 4.2 - k * .35, G_AQUA)); ell(c, x, y, 1.35 - k * .1, 1.35 - k * .1, '#dffffd');
      }
      eye(c, 14, s * 5.6, 2.7, IRIS.navy, openness(t, 1.1));
    }
    c.beginPath(); c.moveTo(19, -2); c.quadraticCurveTo(20.6, 0, 19, 2); c.strokeStyle = '#2c2a8a'; c.lineWidth = 1; c.stroke();
  }

  /* Seedrache */
  const SD = {
    body:lin(0, -22, 0, 16, '#a4f7c8', '#3fd39a', '#17966f', '#0d6354'), sail:lin(0, -20, 0, 12, '#fff3b4', '#ffcf55', '#e8942f'),
    head:P('M-7 4C-9 -3 -4 -8.6 2 -7.4C6 -6.6 8.6 -3.6 12 -3C14.6 -2.6 15 1.6 12.6 3C8.6 5 4 6.8 -1 7C-4 7 -6.4 6.4 -7 4Z'), headG:lin(0, -8, 0, 7, '#c0ffd8', '#4fdaa2', '#1a9a74'),
    jaw:P('M12.8 2.4C8.6 5 4 6.8 -1 7C-3 7 -5 6.6 -6 5.6C0 5.4 5 3.4 12.8 2.4Z'), smile:P('M12.4 1.6C8 3 4.6 3.8 2.6 2.4'),
    horn:P('M1 -6.4C-1 -10.6 -5.6 -13.4 -11 -13C-8.4 -11 -5.6 -8.6 -4.4 -4.8Z'), horn2:P('M4 -6.6C4 -9.6 2 -12.4 -1.6 -13.6C-.8 -11 -.4 -9 0 -6.6Z'), hornG:lin(-10, -13, 1, -5, '#fffbe0', '#ffcf55'),
    mane:P('M-3 -5C-8 -6.4 -12 -4.4 -14.6 -5.6C-13.6 -2.4 -11 -1.4 -12.6 1C-10 1.4 -9.6 2.6 -11 5.6C-7 6.4 -4 5 -2 3Z'),
    leaf:P('M2 0C-1 -3 -3 -9 -8 -10.6C-8.6 -6.6 -7 -5 -8.4 -2.6C-7 -1.6 -7 .4 -8.8 2C-7.4 4 -8.6 6 -8.4 9C-3 8 -1 3 2 0Z'), rays:P('M0 -1L-6.4 -7M0 0L-6.4 -1M0 1L-6.4 6.4')
  };
  function seedrache(c, t){
    const s = k => sin(t * 1.7 - k * .8), n = 66;
    const pts = [[-26, -7 + s(8) * 1.8, 1], [-25, 2 + s(7) * 1.4, 2.1], [-18.6, 7 + s(6) * 1.2, 3.8], [-11, 3 + s(5) * 1.2, 5.2], [-4, -1 + s(4), 6.2], [3, 3 + s(3), 6.7], [10, 6.6 + s(2) * .7, 6.5], [16, 2 + s(1) * .5, 5.4], [16.4, -6 + s(0) * .5, 5], [14.6, -12 + s(0) * .6, 4.6], [17, -18 + s(0) * .8, 4.4]];
    sample(n, spline(pts));
    at(c, X[0] + 1, Y[0] + 1.6, 1.25 + s(9) * .25, .82, .82, () => { fill(c, SD.leaf, SD.sail); line(c, SD.rays, '#c8761f77', .9); });
    // Rückensegel: Bögen zwischen Spitzen, die zum Schwanz zeigen
    c.beginPath(); c.moveTo(X[5], Y[5]);
    for (let i = 5; i <= 57; i += 4) {
      const g = Math.min(1, i / 16, (62 - i) / 9), h = L[i] * .8 + 5.6 * g, j = i + 4, b = L[j] * .8 + .8, x = X[i] + NX[i] * h + NY[i] * 2.4 * g, y = Y[i] + NY[i] * h - NX[i] * 2.4 * g;
      c.lineTo(x, y); c.quadraticCurveTo(X[i + 2] + NX[i + 2] * b, Y[i + 2] + NY[i + 2] * b, X[j] + NX[j] * b, Y[j] + NY[j] * b);
    }
    for (let i = 61; i >= 5; i--) c.lineTo(X[i], Y[i]);
    c.fillStyle = SD.sail; c.fill();
    c.beginPath(); outline(c, n); c.fillStyle = SD.body; c.fill();
    c.beginPath(); c.moveTo(X[3], Y[3]);
    for (let i = 3; i <= n; i++) c.lineTo(X[i] - NX[i] * L[i] * .98, Y[i] - NY[i] * L[i] * .98);
    for (let i = n; i >= 3; i--) c.lineTo(X[i] - NX[i] * L[i] * .34, Y[i] - NY[i] * L[i] * .34);
    c.fillStyle = '#ffe39ae0'; c.fill();
    c.beginPath(); for (let i = 8; i < n; i += 3) { c.moveTo(X[i] - NX[i] * L[i] * .95, Y[i] - NY[i] * L[i] * .95); c.lineTo(X[i] - NX[i] * L[i] * .4, Y[i] - NY[i] * L[i] * .4); }
    c.strokeStyle = '#c98a2a88'; c.lineWidth = .8; c.stroke();
    c.beginPath(); for (let i = 12; i < n - 6; i += 5) { const x = X[i] + NX[i] * L[i] * .22, y = Y[i] + NY[i] * L[i] * .22, r = L[i] * .2; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); }
    c.fillStyle = '#d6ffe6aa'; c.fill();
    c.beginPath(); for (let i = 5; i <= n - 3; i++) c[i === 5 ? 'moveTo' : 'lineTo'](X[i] + NX[i] * L[i] * .8, Y[i] + NY[i] * L[i] * .8);
    c.strokeStyle = '#eafff2a0'; c.lineWidth = .9; c.stroke();
    at(c, 6, 7 + s(2.6), -.5 + s(4) * .3, .95, .8, () => { fill(c, SD.leaf, SD.sail); line(c, SD.rays, '#c8761f77', .9); });
    at(c, 18, -18 + s(0) * .8, s(1) * .06, .92, .92, () => {
      at(c, 0, 0, s(2) * .1, 1, 1, () => fill(c, SD.mane, SD.sail)); fill(c, SD.horn2, '#f0b844'); fill(c, SD.head, SD.headG); fill(c, SD.jaw, '#ffe39a'); fill(c, SD.horn, SD.hornG);
      ell(c, -.6, 2.4, 2, 1.2, '#ff9e8c99'); ell(c, 11.8, -1.2, .7, .5, '#0d6354'); line(c, SD.smile, '#0b5145', .9);
      eye(c, 2.6, -1.8, 3.3, IRIS.gold, openness(t, .9));
      for (const k of [0, 1]) { const q = s(k + 3) * 2; c.beginPath(); c.moveTo(12, 1.4); c.bezierCurveTo(16, 4 + k * 3, 11 - k * 3, 9 + q, 14 - k * 6, 13 + q + k); c.strokeStyle = '#ffe08a'; c.lineWidth = 1; c.stroke(); }
    });
    for (let k = 0; k < 4; k++) sparkle(c, [-19, -8, 4, 27][k], [-9, 11, -13, 3][k], 2.6, '#fff3b4', sin(t * 2 + k * 1.7));
  }

  /* Qualle */
  const J = {
    halo:rad(0, 0, 125, [0, '#ffc6deb0'], [.3, '#ff9ec76b'], [.65, '#ff8fc424'], [1, '#ff9ec700']), hot:rad(0, 0, 125, [0, '#ffb45c90'], [.45, '#ff9a5a4d'], [1, '#ff8a5a00']),
    bell:lin(0, -58, 0, 22, [0, '#ffe6f1f5'], [.3, '#ffb7d7ec'], [.68, '#fb86b9e6'], [1, '#e85a9fee']),
    inner:rad(0, -8, 48, [0, '#fff4dccc'], [.45, '#ffd6e688'], [1, '#ffb0d400']), side:lin(-57, 0, 57, 0, [0, '#ffd9ecaa'], [.13, '#ffb0d400'], [.8, '#c43c8b00'], [1, '#b5308466']),
    thinA:lin(0, 5, 0, 95, '#ffaad0', '#ff9ccbdd', '#ffd4e855'), thinB:lin(0, 5, 0, 95, '#e567a8', '#ec80b9dd', '#ffb8dc55'),
    armA:lin(0, -10, 0, 82, [0, '#ffd3e600'], [.2, '#ffd3e6e0'], [.7, '#ffb4d6cc'], [1, '#ffe9f244']), armB:lin(0, -10, 0, 82, [0, '#f58abf00'], [.2, '#f58abfe0'], [.7, '#f9a2cdcc'], [1, '#ffd3e644']),
    gold:lin(-56, 0, 56, 0, '#ffd15c', '#fff6cc', '#ffc648', '#fff1b4', '#ffd15c'),
    shine:P('M-43 -21C-40 -37 -29 -48 -14 -52C-11 -52.6 -10 -49.6 -13 -48C-26 -42.6 -33 -34 -37 -20C-38.4 -16.6 -43.4 -17 -43 -21Z'),
    canals:P('M0 -52C-10 -42 -42 -30 -46 4M0 -52C-4 -38 -23 -20 -25 5M0 -52C4 -38 23 -20 25 5M0 -52C10 -42 42 -30 46 4'),
    petals:P('M-4 -39C-9 -48 -21 -45 -19 -38C-17 -33 -8 -34 -4 -39ZM4 -39C9 -48 21 -45 19 -38C17 -33 8 -34 4 -39Z'),
    rim:P('M-50 -21C-43 -44 -24 -55.6 0 -55.6C24 -55.6 43 -44 50 -21'),
    smile:P('M-6 -1.6Q0 5 6 -1.6'), laugh:P('M-8.4 -3Q0 -.6 8.4 -3C8.2 5 4.6 8.4 0 8.4C-4.6 8.4 -8.2 5 -8.4 -3Z'),
    spots:[[-31, -31, 3], [-6, -47, 2.4], [13, -34, 2.7], [33, -29, 3.2], [-43, -9, 2.4], [43, -8, 2.5], [25, -44, 2.2], [-18, -31, 1.8], [1, -29, 1.7]],
    coral:P('M0 4C-1 -4 -5 -6 -9 -9M-3.6 -5C-3 -10 -4 -13 -5.6 -16M0 2C1 -5 3 -9 2.4 -14M1.6 -6C4 -8 6 -9 8 -12'), coralG:lin(0, -16, 0, 4, '#ffc0a8', '#ff7a6b', '#e2525f'),
    star:(() => { const p = new Path2D(); for (let k = 0; k < 5; k++) { const a = -TAU / 4 + k * TAU / 5, b = a + TAU / 10; if (!k) p.moveTo(cos(a - TAU / 10) * 6, sin(a - TAU / 10) * 6); p.quadraticCurveTo(cos(a - .16) * 15, sin(a - .16) * 15, cos(a) * 14, sin(a) * 14); p.quadraticCurveTo(cos(a + .16) * 15, sin(a + .16) * 15, cos(b) * 6, sin(b) * 6); } p.closePath(); return p; })(),
    starG:rad(-2, -4, 17, '#fff3b8', '#ffd05e', '#ff9d4a'), pearl:rad(-.3, -.35, 1.3, '#ffffff', '#ffe9f3', '#e7a9cf')
  };
  const HEM = 8;
  function jelly(c, t, opt){
    const q = Math.max(0, Math.min(1, (opt && opt.squeeze) || 0)), lv = (opt && opt.level) || 0, co = Math.max(0, Math.min(1, (opt && opt.combo) || 0));
    const pulse = sin(t * 1.7), gold = lv >= 10;
    glowHalo();
    c.scale(1 + q * .13 - pulse * .025, 1 - q * .15 + pulse * .03);

    for (let k = 0; k < 9; k++) {
      const x0 = -46 + k * 11.5, len = [58, 80, 66, 86, 74, 87, 64, 82, 60][k], w = k % 2 ? 1.9 : 2.7;
      ribbon(c, 24, k % 2 ? J.thinB : J.thinA, (u, out) => {
        out[0] = x0 * (1 - .16 * u) + sin(t * 1.8 + k * .8 - u * 4.2) * 9.5 * u * (1 + q * .4); out[1] = 6 + len * u * (1 - q * .12); out[2] = w * (1 - u * .72);
      });
      ell(c, X[24], Y[24], gold ? 2.6 : 1.9, gold ? 2.6 : 1.9, gold ? '#fff0b0' : '#ffe3f0');
      if (gold) for (let i = 6; i < 24; i += 6) faded(c, .5 + .5 * sin(t * 3.4 - i * .5 + k), () => { glow(c, X[i], Y[i], 5.5, G_HONEY); ell(c, X[i], Y[i], 1.4, 1.4, '#fffbe0'); });
    }
    for (let k = 0; k < 4; k++) {
      const x0 = [-23, 21, -8, 8][k], len = [70, 66, 82, 76][k], ph = k * 1.9;
      ribbon(c, 60, k < 2 ? J.armB : J.armA, (u, out) => {
        const w = 7.6 * Math.pow(1 - u, .7) + .5, r = .42 * Math.min(1, u * 4);
        out[0] = x0 * (1 + .1 * u) + sin(t * 1.5 + ph - u * 3.6) * 8 * u; out[1] = -10 + (len + 6) * u * (1 - q * .1);
        out[2] = w * (1 + r * sin(u * 40 - t * 2.2 + ph)); out[3] = w * (1 + r * sin(u * 40 - t * 2.2 + ph + 2.4));
      });
      c.beginPath(); for (let i = 8; i <= 54; i++) c[i === 8 ? 'moveTo' : 'lineTo'](X[i], Y[i]); c.strokeStyle = '#fff2f899'; c.lineWidth = 1.5; c.stroke();
    }

    const hemY = i => 7 + sin(t * 1.8 + i * 1.1) * 1.3 - Math.pow(Math.abs(i / HEM * 2 - 1), 2) * 3;
    const hem = new Path2D(), bell = P('M-55 4C-59 -32 -35 -58 0 -58S59 -32 55 4');
    const st = 110 / HEM;
    hem.moveTo(55, hemY(0));
    for (let i = 0; i < HEM; i++) hem.quadraticCurveTo(55 - st * (i + .5), hemY(i + .5) + 19, 55 - st * (i + 1), hemY(i + 1));
    bell.lineTo(55, hemY(0));
    for (let i = 0; i < HEM; i++) bell.quadraticCurveTo(55 - st * (i + .5), hemY(i + .5) + 19, 55 - st * (i + 1), hemY(i + 1));
    bell.closePath();
    fill(c, bell, J.bell); fill(c, bell, J.side); ell(c, 0, -8, 48, 48 * .98, J.inner);
    faded(c, .35 + .65 * co, () => glow(c, 0, -10, 40, G_HONEY));
    line(c, J.canals, '#ffffff40', 1.5); fill(c, J.petals, '#ffffff5c');
    line(c, hem, gold ? J.gold : '#ffe4f0d0', gold ? 3.2 : 2.2);
    for (let i = 0; i <= HEM; i++) {
      const x = 55 - st * i, y = hemY(i);
      if (gold) glow(c, x, y, 7, G_HONEY);
      ell(c, x, y, gold ? 2.7 : 2, gold ? 2.7 : 2, gold ? '#fff3b4' : '#fff2f8');
    }
    line(c, J.rim, '#ffffff99', 1.8); fill(c, J.shine, '#ffffffb8'); ell(c, -4, -50.6, 3.4, 1.9, '#ffffffb0', -.05);
    if (lv >= 3) J.spots.forEach(([x, y, r], i) => { const a = .65 + .35 * sin(t * 2.3 + i * 1.7); faded(c, a, () => glow(c, x, y, r * 3.4, G_HONEY)); ell(c, x, y, r, r, '#fff6cd'); });

    if (lv >= 6) {
      at(c, -20, -54, -.42 + pulse * .02, 1, 1, () => { line(c, J.coral, J.coralG, 3.8); line(c, J.coral, '#ffe0d288', 1); });
      at(c, 20, -54, .42 - pulse * .02, -1, 1, () => { line(c, J.coral, J.coralG, 3.8); line(c, J.coral, '#ffe0d288', 1); });
      for (const [x, y, r] of [[-29, -48, 3.2], [-12, -57, 3.6], [12, -57, 3.6], [29, -48, 3.2]]) glow(c, x, y, r, J.pearl);
      at(c, 0, -65, sin(t * 1.3) * .07, 1, 1, () => {
        if (gold) glow(c, 0, 0, 26, G_HONEY);
        fill(c, J.star, J.starG); fill(c, STARDOTS, '#fff8d8cc');
      });
    }

    const joy = q > .12, op = openness(t, 2.2, 5.3), fy = q * 1.5;
    ell(c, -30, .5 + fy, 7, 4.2, '#ff3f8c77'); ell(c, 30, .5 + fy, 7, 4.2, '#ff3f8c77');
    if (joy) {
      for (const x of [-17, 17]) at(c, x, -10 + fy, 0, 9.5, 9.5, () => line(c, JOY, '#5c1140', .4));
      fill(c, J.laugh, '#7a1746'); ell(c, 0, 5.4, 4.4, 2.5, '#ff7a9c');
    } else {
      eye(c, -17, -11, 10, IRIS.berry, op, .92, '#5c1140'); eye(c, 17, -11, 10, IRIS.berry, op, .92, '#5c1140');
      line(c, J.smile, '#7a1746', 2.8);
    }
    if (gold || co > .3) for (let k = 0; k < 6; k++) { const a = k * TAU / 6 + t * .25; sparkle(c, cos(a) * 73, -16 + sin(a) * 58, 5, '#fff3b4', sin(t * 2.4 + k * 2.1) * (gold ? 1 : co)); }

    function glowHalo(){
      c.globalCompositeOperation = 'lighter';
      faded(c, .75 + .1 * pulse + q * .15 + Math.min(lv, 12) * .008, () => ell(c, 0, 0, 125, 125, J.halo));
      if (co > .01 || q > .01) faded(c, co * .75 + q * .25, () => ell(c, 0, 0, 125, 125, J.hot));
      c.globalCompositeOperation = 'source-over';
    }
  }
  const STARDOTS = dots([[0, 0, 1.7], [0, -7, 1.3], [6.6, -2.2, 1.3], [4.1, 5.7, 1.3], [-4.1, 5.7, 1.3], [-6.6, -2.2, 1.3]]);

  /* Lichträuber-Hai */
  const HA = {
    body:P('M-42 -2C-30 -17 -6 -26 18 -24C38 -22 54 -13 58 -5C59.6 -1 57 2 53 3C52 16 40 24 22 24.4C-6 25 -30 12 -42 -2Z'),
    bodyG:lin(0, -25, 0, 25, '#b9dcf0', '#77a9cf', '#4a7daa', '#31587f'),
    belly:P('M53 3C52 16 40 24 22 24.4C0 25 -20 16 -32 7C-14 12 8 11 22 5C34 8 46 6 53 3Z'), bellyG:lin(0, 3, 0, 25, '#ffffff', '#d3e6f5'),
    mouth:P('M21 5C32 9 46 7 53.4 2.6C54 14 45 21.6 36 21C28 20.4 22.6 14 21 5Z'), mouthG:lin(0, 3, 0, 21, '#5a1838', '#8f2c4c'),
    teethT:P('M24.4 6.2L27.6 12L30 7.4ZM30.6 7.5L34 13.4L36.4 7.8ZM37 7.8L40.6 13.2L42.8 7ZM43.4 6.8L47 11.4L48.6 5.2ZM49 5L51.4 8.6L53 2.8Z'), teethB:P('M28 16.6L30.4 13.4L32.4 19.6ZM33 20L36 15.6L38.4 20.8ZM39.4 20.6L42.4 15.6L44.4 19Z'), lip:P('M21 5C22.6 14 28 20.4 36 21C45 21.6 54 14 53.4 2.6'),
    rim:P('M-30 -11C-14 -21 4 -23.6 18 -22.2C34 -20.6 47 -14.6 54 -8'), gills:P('M4 -7Q0 0 4 7M-2.4 -6Q-6 .4 -2.4 6.4M-8.6 -5Q-12 .4 -8.6 5.6'),
    dorsal:P('M12 3C8 -5 0 -13 -10 -13.6C-6 -8 -7 -2 -10 4Z'), finG:lin(0, -14, 0, 14, '#8fbfe0', '#3f719e'),
    tail:P('M5 0C-1 -4 -6 -16 -16 -21C-18 -13 -12 -7 -12.6 -1C-13 4 -16 8 -13.6 15C-6 13 -1 5 5 0Z'), pec:P('M7 -2C6 7 -2 16 -15 17C-18 17 -17.6 14.6 -15.6 13C-10 9 -8 4 -7 -3Z'),
    mask:P('M10 -14C16 -20.6 26 -20 32 -15.6C37 -19.6 46 -18 50 -11.6C48.6 -4.6 41 -2.6 35 -5.6C30 .4 18 1.6 13 -5L3 -8.6C1.6 -10 2 -11.6 4 -11.8Z'), maskTie:P('M5 -10C-1 -14 -8 -13 -12 -17C-12 -11 -8 -9 -10 -5C-5 -6 0 -7 5 -8.6Z'), maskG:lin(0, -20, 0, 1, '#4b4f8e', '#262a5c'),
    brows:P('M15 -20.6L27 -16.4M39 -16.4L47.4 -19.4'), squintA:P('M-.7 -.7L.6 0L-.7 .7'), squintB:P('M.7 -.7L-.6 0L.7 .7'), smirk:P('M18.6 7.4Q19 4 22.6 3')
  };
  function shark(c, t, hurt){
    const h = Math.max(0, Math.min(1, hurt || 0)), w = sin(t * 4.2);
    if (h) { c.rotate(-h * .08); c.scale(1 - h * .1, 1 + h * .07); }
    const g = 1 + sin(t * 3.3) * .07;
    at(c, -41, -1, w * .13, 1 - Math.abs(w) * .12, 1, () => fill(c, HA.tail, HA.finG));
    at(c, 22, 18, -.5 - w * .1, .75, .7, () => fill(c, HA.pec, '#3a6892'));
    at(c, -2, -21, w * .03, 1.1, 1.05, () => fill(c, HA.dorsal, HA.finG));
    fill(c, HA.body, HA.bodyG); fill(c, HA.belly, HA.bellyG); line(c, HA.rim, '#eefaffb8', 2); line(c, HA.gills, '#2b527acc', 1.8);
    fill(c, HA.maskTie, '#373b76'); fill(c, HA.mask, HA.maskG);
    if (h > .25) {
      for (const [x, s, p] of [[23, 6, HA.squintA], [42, 5, HA.squintB]]) at(c, x, -9.6, 0, s, s, () => line(c, p, '#ffffff', .42));
    } else {
      const op = openness(t, 1.4);
      eye(c, 23.4, -9.4, 6.6, IRIS.navy, op, 1, '#dfe8ff'); eye(c, 42, -10.4, 5.2, IRIS.navy, op, .84, '#dfe8ff'); line(c, HA.brows, '#2b4f78', 3);
    }
    ell(c, 55, -7.6, 1.5, 1, '#2b527a', .4); ell(c, 14.4, 3.4, 4, 2.2, '#ff9ec788');
    fill(c, HA.mouth, HA.mouthG); ell(c, 35, 19, 7, 2.6, '#ff7a8c');
    glow(c, 40, 11.6, 21 * g, G_HONEY); ell(c, 40, 11.6, 6.4 * g, 6.4 * g, '#ffe79c'); ell(c, 38.4, 9.8, 3.2, 2.8, '#fffdf0');
    fill(c, HA.teethT, '#ffffff'); fill(c, HA.teethB, '#ffffff'); line(c, HA.lip, '#ecf5fc', 1.8); line(c, HA.smirk, '#2b527a', 1.6);
    at(c, 2, 13, .1 + w * .14, 1, .95, () => fill(c, HA.pec, HA.finG));
    for (let k = 0; k < 3; k++) sparkle(c, [54, 28, 47][k], [17, 24, 25][k], 3.6, '#fff3b4', sin(t * 3 + k * 2));
    if (h) { faded(c, h * .6, () => fill(c, HA.body, '#fff')); for (let k = 0; k < 5; k++) { const a = -2.7 + k * .55; sparkle(c, 26 + cos(a) * 34, -6 + sin(a) * 27, 5.5, '#ffe08a', h); } }
  }

  /* Blasen */
  const BU = {
    gold:rad(0, 0, 30, [0, '#fff8d255'], [.55, '#ffdd7a77'], [.86, '#ffc648c0'], [1, '#fff0b0f0']), pink:rad(0, 0, 30, [0, '#ffeaf433'], [.6, '#ffb3d466'], [.88, '#ff8fc2b0'], [1, '#ffe0eef0']),
    halo:rad(0, 0, 1, [0, '#ff9ec788'], [.6, '#ff9ec755'], [1, '#ff9ec700']),
    shine:P('M-23 -8C-21 -17 -14 -23 -5 -24C-3 -24 -3 -21.6 -5 -21C-13 -19 -18 -14 -20 -7C-20.6 -5 -23.4 -5.6 -23 -8Z'), low:P('M8 24.4A26 26 0 0 0 24 9'),
    star:(() => { const p = new Path2D(); for (let k = 0; k < 10; k++) { const a = -TAU / 4 + k * TAU / 10, r = k % 2 ? 7 : 14; p[k ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } p.closePath(); return p; })(), starG:lin(0, -14, 0, 13, '#fffdf0', '#ffe07a', '#ffab36'),
    box:P('M-12 -2H12V11Q12 13 10 13H-10Q-12 13 -12 11Z'), boxG:lin(0, -2, 0, 13, '#ff8fb8', '#ff7a6b', '#e2525f'), lid:P('M-13 -8H13Q14.4 -8 14.4 -6.6V-2.4Q14.4 -1 13 -1H-13Q-14.4 -1 -14.4 -2.4V-6.6Q-14.4 -8 -13 -8Z'), lidG:lin(0, -8, 0, -1, '#ffc4d8', '#ff8a92'),
    band:P('M-2.8 -8H2.8V13H-2.8Z'), bandG:lin(0, -8, 0, 13, '#fff6cc', '#ffd15c', '#f0a92c'), bow:P('M0 -8C-4 -17 -13 -17 -11.4 -11.6C-10.4 -8.4 -4 -7.6 0 -8C4 -7.6 10.4 -8.4 11.4 -11.6C13 -17 4 -17 0 -8Z'), bowIn:P('M-2.6 -9.2C-5 -13.6 -9.4 -14 -9 -11.6C-8.4 -9.8 -5 -9.2 -2.6 -9.2ZM2.6 -9.2C5 -13.6 9.4 -14 9 -11.6C8.4 -9.8 5 -9.2 2.6 -9.2Z')
  };
  function bubble(c, t, g, edge, inside){
    const w = sin(t * 2.3) * .025; c.scale(1 + w, 1 - w);
    inside(); ell(c, 0, 0, 29, 29, g); c.beginPath(); c.arc(0, 0, 28.6, 0, TAU); c.strokeStyle = edge; c.lineWidth = 1.4; c.stroke();
    fill(c, BU.shine, '#ffffffd9'); ell(c, -21.4, .4, 1.7, 2.1, '#ffffffc0'); line(c, BU.low, '#ffffff88', 2);
  }
  function gold(c, t){
    shine(c, 0, 0, 44 + sin(t * 3) * 2, G_HONEY);
    bubble(c, t, BU.gold, '#fff6cc', () => at(c, 0, 1, sin(t * 1.4) * .16, 1.08, 1.08, () => {
      fill(c, BU.star, BU.starG); line(c, BU.star, BU.starG, 3.4); ell(c, -3, -5, 2.4, 1.5, '#ffffffcc', -.6);
    }));
    for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + t * .4; sparkle(c, cos(a) * 25, sin(a) * 25, 5.4, '#fffdf0', sin(t * 3 + k * 2.2)); }
  }
  function gift(c, t){
    shine(c, 0, 0, 43 + sin(t * 3) * 2, BU.halo);
    bubble(c, t, BU.pink, '#ffeaf4', () => at(c, 0, 2, sin(t * 1.6) * .1, 1.05, 1.05, () => {
      fill(c, BU.box, BU.boxG); fill(c, BU.lid, BU.lidG); fill(c, BU.band, BU.bandG); fill(c, BU.bow, BU.bandG); fill(c, BU.bowIn, '#d98a1e88'); ell(c, 0, -8.6, 2.7, 2.3, '#fff3b4');
    }));
    for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .6 - t * .3; sparkle(c, cos(a) * 26, sin(a) * 26, 5, '#ffffff', sin(t * 2.6 + k * 1.9)); }
  }

  const safe = fn => (c, t, x) => { c.save(); c.lineCap = c.lineJoin = 'round'; try { fn(c, t, x); } finally { c.restore(); } };
  window.CREATURES = {
    draw:[plankton, seepferdchen, kugelfisch, krake, anglerfisch, schildkroete, wal, manta, seedrache].map(fn => { const d = safe(fn); return (c, t) => d(c, t); }),
    jelly:safe(jelly), shark:safe(shark), gold:safe(gold), gift:safe(gift)
  };
})();
