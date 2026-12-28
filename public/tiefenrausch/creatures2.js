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
  /* Linie bzw. Fläche entlang des zuletzt abgetasteten Bandes, k in Anteilen der halben Breite */
  function along(c, a, b, k, f, w){ c.beginPath(); for (let i = a; i <= b; i++) c[i === a ? 'moveTo' : 'lineTo'](X[i] + NX[i] * L[i] * k, Y[i] + NY[i] * L[i] * k); c.strokeStyle = f; c.lineWidth = w; c.stroke(); }
  function inlay(c, a, b, k0, k1, f){
    c.beginPath(); c.moveTo(X[a], Y[a]);
    for (let i = a; i <= b; i++) c.lineTo(X[i] + NX[i] * L[i] * k0, Y[i] + NY[i] * L[i] * k0);
    for (let i = b; i >= a; i--) c.lineTo(X[i] + NX[i] * L[i] * k1, Y[i] + NY[i] * L[i] * k1);
    c.fillStyle = f; c.fill();
  }
  const spline = pts => (u, out) => {
    const m = pts.length - 1, s = Math.min(m - 1e-6, u * m), i = Math.floor(s), f = s - i;
    const a = pts[Math.max(0, i - 1)], b = pts[i], d = pts[i + 1], e = pts[Math.min(m, i + 2)];
    for (let k = 0; k < 3; k++) out[k] = .5 * (2 * b[k] + (d[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * f * f * f);
  };

  /* Augen, im Einheitskreis gezeichnet. droop: Höhe des Oberlids von -1 (offen) bis 1 (zu) */
  const G_WHITE = lin(0, -1, 0, 1, '#dfeaf8', '#ffffff', '#ffffff');
  const iris = (a, b) => lin(0, -.7, 0, .8, a, a, b);
  const IRIS = {navy:iris('#0d1b3d', '#3f6fc4'), teal:iris('#07343a', '#2fb8a2'), brown:iris('#3a1710', '#c2682f'), berry:iris('#4a0f38', '#d6468f'), green:iris('#0c3324', '#4fae6d'), cyan:iris('#063a5c', '#35e4f2')};
  const openness = (t, ph, every = 4.6) => { const k = (((t + ph) % every) + every) % every; return k < .2 ? Math.abs(k - .1) * 10 : 1; };
  const LID = P('M-.85 -.05Q0 .75 .85 -.05'), JOY = P('M-.8 .35Q0 -.95 .8 .35');
  function eye(c, x, y, r, ir, open = 1, squash = 1, lid = '#26143c', droop = -2, skin = '#fff', tilt = 0){
    at(c, x, y, tilt, r * squash, r, () => {
      if (open < .3) return line(c, LID, lid, .3);
      c.scale(1, .35 + open * .65);
      ell(c, 0, 0, 1, 1.08, G_WHITE);
      ell(c, .16, .04, .76, .86, ir);
      ell(c, .18, .02, .4, .48, '#0a0f24');
      ell(c, -.08, -.36, .28, .3, '#fff'); ell(c, .42, .38, .13, .13, '#ffffffcc');
      if (droop < -1) return;
      const a = Math.asin(droop / 1.2), ex = 1.12 * cos(a), ey = 1.2 * sin(a);
      c.beginPath(); c.ellipse(0, 0, 1.12, 1.2, 0, Math.PI - a, TAU + a); c.quadraticCurveTo(-.1, droop - .5, -ex, ey); c.closePath(); c.fillStyle = skin; c.fill();
      c.beginPath(); c.moveTo(ex, ey); c.quadraticCurveTo(-.1, droop - .5, -ex, ey); c.strokeStyle = lid; c.lineWidth = .2; c.stroke();
    });
  }
  /* Hicks-Bläschen, die aufsteigen und verblassen */
  function hicks(c, t, x, y){
    for (let k = 0; k < 3; k++) {
      const u = (((t * .42 + k / 3) % 1) + 1) % 1, r = 1.7 * sin(u * Math.PI);
      if (r > .15) faded(c, 1 - u * .5, () => { ell(c, x + sin(k * 2.4 + u * 5) * 1.8, y - u * 10, r, r, '#d9f6ff99'); ell(c, x + sin(k * 2.4 + u * 5) * 1.8 - r * .3, y - u * 10 - r * .35, r * .32, r * .32, '#fff'); });
    }
  }

  /* Axolotl */
  const AX = {
    tail:lin(-30, 0, 4, 0, '#ffb3cf', '#ffa0c2', '#ff8fb7'), sail:lin(-32, 0, 4, 0, '#ffe3ee', '#ffb7d2cc', '#ff8fb788'),
    head:P('M-12 -3C-12.4 -13 -4 -17.6 6.6 -17.6C18 -17.6 26 -12 25.6 -3C25.2 5.4 17.6 10.4 7 10.4C-4 10.4 -11.6 5.6 -12 -3Z'), headG:rad(4, -14, 32, '#ffeaf2', '#ffc3d8', '#ff95b9', '#e8638f'),
    rim:P('M-8.6 -9.4C-5 -14.4 1 -16 7.4 -16C12 -16 16 -14.8 19 -12.8'), chin:P('M-9 3C-2 7.4 14 8 23.4 2.6C20.4 7.8 14.4 10.4 7 10.4C-1 10.4 -7 7.6 -9 3Z'),
    mouth:P('M.4 .4Q9 3.6 18.4 -.2C18 5.6 14 8.2 9.6 8.2C5 8.2 1 5.4 .4 .4Z'), freck:dots([[-6, -10, 1.1], [-3, -13, .9], [-8, -6, .8], [1, -14.4, .8], [13, -14, .9], [9.6, -12.6, .7]]),
    leg:P('M-3.6 -3C-3 1 -5 4 -7.4 6.4C-9 8.4 -7 9.6 -5.6 8.4C-6 10.8 -3.4 11.2 -2.8 9C-2 11 .4 10.4 .2 8C1.6 5 3.6 2 3.6 -3C3.4 -8 -3.4 -8 -3.6 -3Z'), legG:lin(0, -3, 0, 10, '#f27aa6', '#ffb7d0'),
    stalk:P('M3 -2.4C-3 -1.6 -11 -1 -18 1.6C-11 1.4 -4 1.8 3 2.8Z'), stalkG:lin(-17, 0, 2, 0, '#ffd0e0', '#ff7fab'),
    frond:(() => { const l = []; for (let k = 0; k < 7; k++) for (const s of [-1, 1]) { const x = -2.6 - k * 2.2, h = 4.3 - Math.abs(k - 2.4) * .5; l.push([x - 1.5, (k > 3 ? (k - 3) * .35 : 0) + s * h * .72, h * .86, 1.15, s * -1.02]); } return dots(l); })(),
    frondG:lin(-18, 0, 0, 0, '#ff6fa6', '#d92c73', '#a81c5c'), frondBack:lin(-18, 0, 0, 0, '#d94585', '#9c1d57')
  };
  function axolotl(c, t){
    c.rotate(sin(t * 1.4) * .045);
    const wave = (u, out) => { out[0] = 3 - 34 * u; out[1] = 7 + sin(t * 2.3 - u * 3.6) * 3.4 * u - 9 * u * u; };
    ribbon(c, 16, AX.sail, (u, out) => { wave(u, out); const b = 7.6 * Math.pow(1 - u, .8), e = Math.pow(sin(Math.PI * Math.min(1, u * .96 + .02)), .7); out[2] = b + 2.6 * e; out[3] = b + 6 * e; });
    c.beginPath(); for (let i = 5; i < 15; i += 2) { c.moveTo(X[i], Y[i]); c.lineTo(X[i] - NX[i] * R[i] * .8 - 1.4, Y[i] - NY[i] * R[i] * .8); } c.strokeStyle = '#ff7fab66'; c.lineWidth = .9; c.stroke();
    at(c, -8, 12, .35 + sin(t * 2.3) * .16, .85, .85, () => fill(c, AX.leg, '#e0658f')); at(c, 14, 11, -.5 - sin(t * 2.3) * .14, .8, .8, () => fill(c, AX.leg, '#e0658f'));
    ribbon(c, 14, AX.tail, (u, out) => { wave(u, out); out[2] = 7.6 * Math.pow(1 - u, .8) + .5; });
    ell(c, 3.4, 7.2, 8, 8, '#ff8fb7'); along(c, 1, 12, -.62, '#fff0f6a0', 1.2);
    const gill = (x, y, r, s, k, g) => at(c, x, y, r + sin(t * 1.9 - k * .7) * .09, s, Math.abs(s), () => { fill(c, AX.frond, g); fill(c, AX.stalk, AX.stalkG); });
    gill(17, -13, -1.02, -.74, 3, AX.frondBack); gill(21.4, -9.6, -.6, -.68, 4, AX.frondBack);
    gill(-2, -13, 1.12, .92, 0, AX.frondG); gill(-8, -9, .56, .98, 1, AX.frondG); gill(-9.6, -2, .02, .86, 2, AX.frondG);
    fill(c, AX.head, AX.headG); fill(c, AX.chin, '#ffe3ec77'); fill(c, AX.freck, '#e0517f66'); line(c, AX.rim, '#ffffffb8', 1.7);
    const op = openness(t, 1.6);
    ell(c, -3.4, 1.6, 4, 2.4, '#ff4f86a0'); ell(c, 21.6, 1, 2.8, 2.2, '#ff4f86a0');
    eye(c, 2, -5.6, 5, IRIS.berry, op, 1, '#7a1f4a'); eye(c, 17, -5.8, 4.5, IRIS.berry, op, .88, '#7a1f4a', -.1, '#ffb0cb', .16);
    fill(c, AX.mouth, '#8c1f4c'); ell(c, 9.8, 6, 4.4, 1.9, '#ff7a9c');
    at(c, 0, 13, .16 + sin(t * 2.3 + 1.4) * .16, .95, .95, () => fill(c, AX.leg, AX.legG));
    hicks(c, t, 26, -14);
  }

  /* Clownfisch */
  const CF = (() => {
    const prof = u => 4.4 * (1 - u) * (1 - u) + 15.4 * Math.pow(Math.max(0, sin(Math.PI * Math.pow(u, .92))), .74), x = u => -18 + 41 * u, y = u => 2 - u * 1.2;
    const edge = (px, s) => { const u = (px + 18) / 41; return y(u) + s * prof(u); };
    const body = new Path2D(), white = new Path2D(), ink = new Path2D();
    for (let i = 0; i <= 44; i++) { const u = sin(i / 44 * Math.PI / 2); body[i ? 'lineTo' : 'moveTo'](x(u), y(u) - prof(u)); }
    for (let i = 44; i >= 0; i--) { const u = sin(i / 44 * Math.PI / 2); body.lineTo(x(u), y(u) + prof(u)); }
    body.closePath();
    for (const [a, b, m] of [[-15.6, -11.8, 2], [-7.6, -1.8, 4.6], [2.4, 6.8, -2.6]]) {
      const mid = 1.4;
      white.moveTo(a, edge(a, -1)); for (let k = 1; k <= 6; k++) { const q = a + (b - a) * k / 6; white.lineTo(q, edge(q, -1)); }
      white.quadraticCurveTo(b + m, mid, b, edge(b, 1)); for (let k = 5; k >= 0; k--) { const q = a + (b - a) * k / 6; white.lineTo(q, edge(q, 1)); }
      white.quadraticCurveTo(a + m * .8, mid, a, edge(a, -1)); white.closePath();
      ink.moveTo(a, edge(a, -1)); ink.quadraticCurveTo(a + m * .8, mid, a, edge(a, 1)); ink.moveTo(b, edge(b, -1)); ink.quadraticCurveTo(b + m, mid, b, edge(b, 1));
    }
    return {body, white, ink,
      bodyG:rad(1, -11, 34, '#ffc46b', '#ff8f34', '#f56a1c', '#c43f12'), whiteG:lin(0, -14, 0, 17, '#ffffff', '#f7fbff', '#bcd3ea'),
      rim:P('M-10 -8.6C-5 -13 1 -13.6 7 -12.6'),
      tail:P('M3 0C-1 -4 -5 -11 -10 -10.8C-13 -10 -12 -6 -13 -3.6C-12 -1.4 -12 1.4 -13 3.6C-12 6 -13 10 -10 10.8C-5 11 -1 4 3 0Z'), tailTip:P('M-7.8 -10.4C-8.6 -10.8 -9.4 -10.9 -10 -10.8C-13 -10 -12 -6 -13 -3.6C-12 -1.4 -12 1.4 -13 3.6C-12 6 -13 10 -10 10.8C-9.4 10.9 -8.6 10.8 -7.8 10.4C-9.6 7 -9 5 -10 3.2C-9 1.2 -9 -1.2 -10 -3.2C-9 -5 -9.6 -7 -7.8 -10.4Z'),
      finG:lin(-13, 0, 3, 0, '#ffb458', '#ee6418'), rays:P('M-1 -1L-8 -7M-1 0L-9 0M-1 1L-8 7'),
      top:P('M-15 3C-15 -2 -13 -6.6 -9 -7.4C-6 -8 -4.4 -5.6 -2 -6C2 -7.4 7 -6 9 2Z'), topTip:P('M-14.7 0C-14 -4 -12.4 -6.8 -9 -7.4C-6 -8 -4.4 -5.6 -2 -6C1.6 -7.2 5.6 -6.4 7.8 -1C5 -4.6 2 -5 -1.8 -3.8C-4.4 -3.4 -6 -5.6 -8.6 -5C-11.6 -4.4 -13 -2.4 -14.7 0Z'),
      hat:P('M-7 1.4L1.4 -17L7.4 -.6Q0 3.6 -7 1.4Z'), hatG:lin(-7, 0, 8, 0, '#58e0d0', '#25b3c0', '#187c9c'), hatS:P('M-4.9 -3.2L-2.7 -8Q1 -6.2 4.2 -9.2L5.9 -4.7Q1 -1 -4.9 -3.2ZM-.9 -12L.6 -15.2Q1.6 -14.6 2.3 -14.6L3.2 -12.1Q1 -10.8 -.9 -12Z'), hatRim:P('M-7 1.4Q0 3.6 7.4 -.6'),
      pom:dots([[0, 0, 2.2], [-1.8, -1.2, 1.5], [1.8, -1, 1.5], [-1.2, 1.5, 1.4], [1.4, 1.4, 1.4], [0, -2.2, 1.4]]),
      smile:P('M12.6 5.6Q17.4 7.2 21.2 4.4C20.8 8.6 18.8 10.4 16.6 10.2C14.4 10 12.8 8.2 12.6 5.6Z')};
  })();
  function clownfisch(c, t){
    const w = sin(t * 7), s = sin(t * 1.6);
    c.rotate(s * .06);
    at(c, -17, 2, w * .2, .92 + w * .06, .95, () => { fill(c, CF.tail, CF.finG); line(c, CF.rays, '#ffd9a088', 1); fill(c, CF.tailTip, '#2a1626'); });
    at(c, -3, -11, w * .03, 1, .95, () => { fill(c, CF.top, '#f3701f'); fill(c, CF.topTip, '#2a1626'); });
    at(c, 0, 15, .1 - w * .05, .62, -.75, () => { fill(c, CF.top, '#e25a17'); fill(c, CF.topTip, '#2a1626'); });
    fill(c, CF.body, CF.bodyG); fill(c, CF.white, CF.whiteG); line(c, CF.ink, '#2a1626', 1.2); line(c, CF.rim, '#fff3d8a8', 1.6);
    at(c, 4.6, -12.6, -.2 + s * .05, .92, .92, () => {
      fill(c, CF.hat, CF.hatG); fill(c, CF.hatS, '#ffe07a'); line(c, CF.hatRim, '#ff7fb0', 2.4); at(c, 1.4, -17, sin(t * 3) * .3, 1.1, 1.1, () => { fill(c, CF.pom, '#ff7fb0'); ell(c, -.6, -1, 1.1, .8, '#ffd3e4'); });
    });
    const op = openness(t, 2.9);
    eye(c, 10.6, -2.8, 5.2, IRIS.brown, op); eye(c, 18.8, -3.2, 4.3, IRIS.brown, op, .76, '#5c1f10', -.08, '#ff9d48', .2);
    ell(c, 9, 4.8, 3.4, 2, '#ff5a4c88'); fill(c, CF.smile, '#7c1f22'); ell(c, 16.8, 8.7, 2.2, 1.1, '#ff8a8a');
    at(c, -1, 6, -.35 + w * .3, .72, .62, () => { fill(c, CF.tail, CF.finG); line(c, CF.rays, '#ffd9a088', 1); fill(c, CF.tailTip, '#2a1626'); });
    hicks(c, t, 25, -5);
  }

  /* Seeotter, treibt auf dem Rücken */
  const SO = {
    body:P('M-24 4C-22 -3 -12 -6.6 0 -6C11 -5.6 18.6 -1 18 7C17 15.6 7 19.6 -5 19C-16 18.4 -24.6 13 -24 4Z'), bodyG:lin(0, -7, 0, 19, '#b57a4c', '#93592f', '#6d3d1f', '#4d2814'),
    belly:P('M-20 2.4C-16 -3 -8 -4.8 1 -4.4C10 -4 14 -.6 13 3C10 9 2 10.6 -6 10C-13 9.4 -19 7 -20 2.4Z'), bellyG:lin(0, -5, 0, 10, '#e9c396', '#c8935f'),
    fur:P('M-14 13.6l1.8 2M-8 15l1.8 2M-1 15l1.6 2M6 14l1.4 1.8M-19 10l1.6 2M12 11l1.2 1.6M-11 2.4l1.4 1.8M-5 5l1.4 1.8M2 4.6l1.4 1.8M7 1.4l1.2 1.6'),
    foot:P('M3 3C-1 2 -4 -2 -7 -8C-8 -10.6 -6 -11.4 -4.8 -10C-5 -13 -2.4 -13.4 -1.8 -11C-1 -13.4 1.6 -13 1.4 -10.4C2.8 -12 4.8 -11 4.2 -8.6C3.4 -4 5 -1 6 2Z'), toes:P('M-4.6 -9.6L-1 -3.4M-1.7 -10.6L.8 -3.6M1.4 -10L2 -3.6'), footG:lin(0, -12, 0, 3, '#6d3d1f', '#93592f'),
    head:P('M-13 1C-13.4 -7.4 -8 -12.6 0 -12.6C8 -12.6 13.4 -7.4 13 1C12.6 8.4 7 11.6 0 11.6C-7 11.6 -12.6 8.4 -13 1Z'), headG:rad(-2, -9, 25, '#c98d5c', '#a3683a', '#7a4725'),
    face:P('M-10.4 2.4C-11 -3 -8 -6 -4 -5.4C-1.6 -5 -1 -3.4 0 -3.4C1.4 -3.4 2 -5 4.4 -5.4C8.4 -6 11.4 -3 10.8 2.4C10.2 8 6 10.6 0 10.6C-6 10.6 -9.8 8 -10.4 2.4Z'), faceG:lin(0, -6, 0, 11, '#fff1da', '#f1d2a6'),
    rim:P('M-10.4 -4.6C-8.6 -9 -5 -11 -.6 -11.2'), nose:P('M-2.6 -1.4C-2.4 -3 2.6 -3 2.8 -1.4C2.8 .4 1 1.8 .1 1.8C-.8 1.8 -2.6 .4 -2.6 -1.4Z'), smile:P('M-4.4 4.4Q-1.8 6.6 .1 4Q2 6.6 4.6 4.4M.1 1.6V4'), open:P('M-2.4 5.4Q.1 4.2 2.6 5.4C2.4 8.4 1 9 .1 9C-.8 9 -2.2 8.4 -2.4 5.4Z'),
    whisk:P('M-7 2.6L-15 1M-7 4L-15 4.8M7.4 2.6L14.6 1M7.4 4L14.6 4.8'), puff:dots([[-5, 2, .5], [-3.6, 3.2, .5], [5.2, 2, .5], [3.8, 3.2, .5]]),
    shell:P('M0 7C-6 7 -10.4 2 -9.6 -3C-9 -5.6 -7 -5.6 -6 -4.8C-5.6 -7.4 -2.8 -8 -1.8 -6.4C-1 -8.2 1.2 -8.2 2 -6.4C3 -8 5.8 -7.4 6.2 -4.8C7.2 -5.6 9.2 -5.6 9.8 -3C10.4 2 6 7 0 7Z'), shellG:rad(0, 7, 15, '#fff0f7', '#ffc2d9', '#d88fe0', '#9a63cf'), ribs:P('M0 6L-7 -2.4M0 6L-4 -5M0 6V-5.6M0 6L4.2 -5M0 6L7.2 -2.4'), shellRim:P('M-9 -1.6C-9 -4.8 -7 -5.6 -6 -4.8C-5.6 -7.4 -2.8 -8 -1.8 -6.4C-1 -8.2 1.2 -8.2 2 -6.4'),
    kelp:P('M-15.6 -5C-12.6 1 -13.4 10 -16.6 16C-15 17 -13.4 17.8 -11.6 18.2C-8.6 11 -8.6 2 -11.2 -5.8Z'), kelpG:lin(-17, 0, -8, 0, '#8ccf5a', '#4f9c45', '#2f7440'), leaf:P('M0 0C-5 -1 -8 -5 -8.6 -10C-4 -9 0 -5 0 0Z')
  };
  function seeotter(c, t){
    const b = sin(t * 1.5);
    c.translate(0, b * .8); c.rotate(b * .04);
    ribbon(c, 12, '#5a3018', (u, out) => { out[0] = -15 - 15 * u; out[1] = 13 + 6 * sin(u * 2.6) - u * 2 + sin(t * 2 - u * 3) * 1.6 * u; out[2] = 4.4 * Math.pow(1 - u, .6) + .6; });
    at(c, -23, 5, -.8 + sin(t * 2.1) * .12, .84, .84, () => fill(c, SO.foot, '#5a3018'));
    fill(c, SO.body, SO.bodyG); fill(c, SO.belly, SO.bellyG); line(c, SO.fur, '#4d281455', .9);
    at(c, -20, 4, -.34 + sin(t * 2.1 + 1) * .14, .95, .95, () => { fill(c, SO.foot, SO.footG); line(c, SO.toes, '#d9a06e88', .8); });
    fill(c, SO.kelp, SO.kelpG); at(c, -13.4, 13, 2.5 - b * .08, .95, .95, () => fill(c, SO.leaf, '#5fae4b'));
    at(c, 14.6, -8, .1 + sin(t * 1.5 + .8) * .06, 1, 1, () => {
      for (const s of [-1, 1]) { ell(c, s * 10.6, -7.6, 3.2, 3, '#7a4725'); ell(c, s * 10.4, -7.2, 1.7, 1.6, '#d99a74'); }
      fill(c, SO.head, SO.headG); fill(c, SO.face, SO.faceG); line(c, SO.rim, '#ffe2bcb0', 1.6);
      ell(c, -7.2, 3, 3, 1.9, '#ff6f6a99'); ell(c, 7.8, 3, 2.8, 1.9, '#ff6f6a99');
      at(c, -5, -1.6, -.06, 3.3, 3.3, () => line(c, JOY, '#3a1a0c', .46)); at(c, 5.6, -1.4, .08, 3.1, 2.7, () => line(c, JOY, '#3a1a0c', .5));
      line(c, SO.whisk, '#fff6e6b0', .6); fill(c, SO.puff, '#a3683a'); line(c, SO.smile, '#5a2a18', 1); fill(c, SO.open, '#8c2f32'); ell(c, .1, 8, 1.4, .8, '#ff8a8a');
      fill(c, SO.nose, '#35160f'); ell(c, -.6, -1.7, 1, .45, '#ffffff99');
    });
    const cy = -7 + sin(t * 1.5 + 1.5) * .7;
    ell(c, 4, 3.2, 3.9, 3.4, '#8a5029');
    ribbon(c, 8, '#8a5029', (u, out) => { out[0] = 4 - 1.6 * u; out[1] = 3 + (cy - 1) * u; out[2] = 3 - u * .4; });
    at(c, -4.4, cy, -.14 + sin(t * 1.5 + 1) * .06, .98, .98, () => { fill(c, SO.shell, SO.shellG); line(c, SO.ribs, '#8a4fbf77', 1); line(c, SO.shellRim, '#ffffffc0', 1.1); });
    ell(c, 3.2, cy + 1.4, 3.6, 2.8, '#a3683a', -.4);
    ell(c, -1, 8.6, 4, 3.6, '#93592f');
    ribbon(c, 10, '#93592f', (u, out) => { out[0] = -1 - 12.6 * sin(u * 1.5); out[1] = 8.6 + (cy - 5.6) * u * u + 2 * sin(u * 3.1); out[2] = 3.6 - u * .5; });
    along(c, 1, 9, -.55, '#d9a06e88', 1);
    ell(c, X[10] + .8, Y[10] - .4, 3.6, 3, '#a3683a', .5); ell(c, X[10] + .4, Y[10] - 1.5, 1.8, .8, '#e0ac7d99', .4);
  }

  /* Delfin */
  const DE = {
    body:P('M-25 13C-22 3 -14 -9 0 -13C9 -15.6 19.6 -15 22 -8C22.6 -6 24 -5.2 26 -5C29.6 -4.8 32.6 -3.6 32.6 -1.4C32.6 .8 29 1.4 25.6 1.8C22 6 17 9 10 9.4C-1 10 -10 7.6 -17 13.4C-20 16 -24 17 -25 13Z'), bodyG:lin(0, -15, 0, 12, '#c4d8ea', '#86a5c4', '#5a7ba2', '#46658d'),
    belly:P('M32 -.2C31 1.2 28.4 1.5 25.6 1.8C22 6 17 9 10 9.4C-1 10 -10 7.6 -17 13.4C-19 15 -21.6 16.2 -23.4 15.6C-19 9.6 -12 4 -2 3.4C6 3 13 3.6 18 2C22 .6 27 1.4 32 -.2Z'), bellyG:lin(0, 0, 0, 13, '#ffffff', '#dfebf7'),
    stripe:P('M-18 5.6C-12 -1 -4 -3.4 4 -2.6C8 -2.2 10.6 -1 12.6 .4C6 .4 -1 .4 -7 1.8C-11 2.8 -15 4.4 -18 5.6Z'), rim:P('M-17 -2.2C-12 -8 -6 -11.4 1 -12.4C6 -13 11 -12.6 14.6 -11'),
    fluke:P('M3 -2C-1 -3 -5 -7 -10.4 -6.8C-12 -3 -8.6 .4 -5 1.4C-7.6 4.4 -7.6 9 -4.6 11.4C.4 10 3.6 4 4 .6Z'), fluG:lin(-9, -4, 4, 4, '#a9c3dd', '#4f7099'),
    dorsal:P('M9 3C7 -4 2 -8 -6.4 -8.6C-3.6 -5.4 -4.4 -1 -7 4Z'), fin:P('M5 -2C5 5 0 12 -9 14C-11.6 14 -11.4 11.8 -9.6 10.8C-6 8 -5 3 -4 -2C-3.4 -6.6 4.6 -6.6 5 -2Z'), finG:lin(2, 0, -8, 13, '#5a7ba2', '#93b1cf'),
    grin:P('M31.4 -1C27 .8 21 1 15.6 -1.2C17 3.8 21 5 24.6 3.2C27.6 1.8 30 1 31.4 -1Z'), teeth:P('M29.6 -.5C26 .7 21.4 .7 17 -.8L18.2 1C22 2 26 1.6 29 .2Z'), dimple:P('M14.2 -2.6Q13.8 -.8 16 -.2'), brow:P('M13.4 -9.9Q16.4 -13 20.2 -11.4'), hole:P('M4 -12.8Q5.4 -11.6 7 -12.8'),
    cap:P('M-8.6 0C-12.6 -4.6 -9.6 -9.4 -2 -9.8C7 -10.4 12 -7 9 -.4Q0 2 -8.6 0Z'), capG:lin(0, -10, 0, 1, '#ffffff', '#f3f8ff', '#bccfe6'), band:P('M-8.4 -1.4Q0 1 8.8 -1.8L8.4 2.4Q0 5 -8 2.6Z'), bandG:lin(-8, 0, 8, 0, '#2f5bb0', '#1c3a80'), fold:P('M-6 -4.4Q-2 -6.4 1 -5M3 -6.6Q6 -7 7.4 -5'), anchor:P('M0 -2.2V2M-1.2 -.9H1.2M-1.9 .6Q-1.4 2.2 0 2.2Q1.4 2.2 1.9 .6'), tie:P('M0 0C-4 -1 -6 2 -10 .6C-9.6 2.4 -10 3.6 -11 4.6C-6 6 -4 2.6 0 2.4Z')
  };
  function delfin(c, t){
    const w = sin(t * 2.4);
    c.rotate(sin(t * 1.6) * .06); c.translate(-.4, 1);
    at(c, -23, 12.4, -.1 + w * .22, .92, .92, () => fill(c, DE.fluke, DE.fluG));
    at(c, 13, 5, -.5 - w * .1, .7, .7, () => fill(c, DE.fin, '#48688f'));
    at(c, -6, -9.6, w * .03, 1, 1, () => fill(c, DE.dorsal, DE.fluG));
    fill(c, DE.body, DE.bodyG); fill(c, DE.stripe, '#dcebf866'); fill(c, DE.belly, DE.bellyG); line(c, DE.rim, '#ffffffb0', 1.6);
    ell(c, 11.6, 1, 3, 1.8, '#ff7f9caa');
    fill(c, DE.grin, '#7b2745'); fill(c, DE.teeth, '#ffffff'); line(c, DE.dimple, '#34507a', 1.1);
    eye(c, 16, -5, 4.3, IRIS.navy, openness(t, 3.3), 1, '#26406a', -.1, '#9ab6d2', -.16);
    line(c, DE.brow, '#34507a', 1.4);
    at(c, 3, 6, .2 + w * .22, 1, .95, () => fill(c, DE.fin, DE.finG));
    at(c, 7.4, -13.6, -.2 + sin(t * 1.6 + 1) * .05, .98, .98, () => {
      at(c, -7.4, 1, .1 + sin(t * 3) * .18, 1, 1, () => fill(c, DE.tie, '#1c3a80'));
      fill(c, DE.cap, DE.capG); line(c, DE.fold, '#9db5d3', 1); fill(c, DE.band, DE.bandG); at(c, 2.4, .7, -.05, .8, .8, () => line(c, DE.anchor, '#ffd970', .9));
    });
  }

  /* Walross */
  const WR = {
    body:P('M-27 15C-26 5 -17 -1 -13 -10C-9 -20 -1 -25 7.6 -24.6C18 -24 24 -16 23 -6C22.4 2 23 9 19 17C16 23 4 24.6 -8 24C-19 23.6 -28 22 -27 15Z'), bodyG:rad(-1, -18, 48, '#eeb3a0', '#c97f77', '#9c545f', '#6b3450'),
    chest:P('M-6 9C0 3 14 3 20.6 8C20 14 18 20 13 22C5 24 -4 23 -8 20C-10 16 -9 12 -6 9Z'), folds:P('M-15.4 -3C-13 0 -11 1.4 -8 1.8M-19.6 3.4C-16 7 -13 8 -9.6 8M-22 11C-19 13.4 -16 14.4 -13 14M-4 16Q6 19.6 17 15.4'),
    rim:P('M-10.4 -11.6C-7 -19 -1 -22.8 7 -22.8C12 -22.6 16 -20.4 18.8 -16.6'), freck:dots([[-6, -13, 1.1], [-3, -17, 1], [-9, -7, .9], [2, -20, .9], [-14, 5, 1.2], [-18, 10, 1.1], [-11, 12, 1]]),
    flip:P('M5 -3C6 4 2 10 -6 12C-9 14 -12 13.4 -11.4 11.4C-13.6 11 -13.4 8.8 -11.4 8.6C-12 6.8 -10 6 -8.4 7C-6 5 -5 1 -4 -3C-3.4 -8 4.4 -8 5 -3Z'), flipG:lin(3, -3, -10, 13, '#b56a6c', '#7e405a'),
    tuskG:lin(0, 0, 0, 19, '#ffe9c2', '#fffaf0', '#ffffff'), tusk:P('M-2.6 0H2.8C3.2 7 2.4 14 -.8 19.4C-1.8 20.4 -2.8 19.6 -2.8 18.4C-1.8 12 -2 6 -2.6 0Z'), tuskS:P('M1.4 3C1.6 8 1 12 -.4 15.6'),
    stache:P('M10.4 -4.6C7 -9 -1 -9 -4.6 -3.8C-6.4 -1 -8.6 .6 -11 -.6C-12.4 -1.4 -12.4 -3.4 -11 -3.8C-14.6 -4.8 -16.2 -.6 -14 2.4C-11 6.4 -3.6 6.8 2 5C6 3.8 9 2 10.4 .4C11.8 2 14.4 3.8 18 4.8C23 6.2 28.6 5 30.4 1.4C31.8 -1.6 30 -4.8 27.4 -3.8C28.8 -3 28.4 -1.2 27.2 -.8C25.2 -.2 23.8 -1.4 22.4 -3.8C19.6 -8.6 13.8 -9 10.4 -4.6Z'), stacheG:lin(0, -8, 0, 7, '#fffaf0', '#ffe6bf', '#dfa86e'),
    hair:P('M8.6 -3.4C5 -4.6 0 -3.4 -3 .6M8.8 -1C5.6 -.4 2 1 -2 3.4M12.2 -3.4C15.8 -4.6 19.6 -3.4 22 .4M12 -1C14.4 -.2 17.6 1.6 20.6 3.2'), brows:P('M-1 -17.6Q3 -20.4 7 -18.2M13 -18.4Q16.4 -20 19.6 -17.4')
  };
  function walross(c, t){
    const w = sin(t * 1.5), b = 1 + sin(t * 1.9) * .012;
    c.translate(-1, 0); c.rotate(w * .035);
    at(c, -20, 16, .2 + w * .1, .85, .8, () => fill(c, WR.flip, '#7e405a')); at(c, -17, 19.6, -.1 + w * .12, .8, .7, () => fill(c, WR.flip, WR.flipG));
    at(c, 18, 14, -.9 - w * .1, .85, .85, () => fill(c, WR.flip, '#7e405a'));
    c.save(); c.scale(b, 2 - b);
    fill(c, WR.body, WR.bodyG); fill(c, WR.chest, '#f7c9b244'); line(c, WR.folds, '#6b345088', 1.3); fill(c, WR.freck, '#6b345055'); line(c, WR.rim, '#fff0e6a8', 1.8);
    c.restore();
    at(c, -7, 11, .1 + w * .16, 1, .95, () => fill(c, WR.flip, WR.flipG));
    at(c, 5, 2, .06, .95, .95, () => { fill(c, WR.tusk, WR.tuskG); line(c, WR.tuskS, '#e9c89499', .9); }); at(c, 15.6, 2, -.06, -.9, .95, () => { fill(c, WR.tusk, WR.tuskG); line(c, WR.tuskS, '#e9c89499', .9); });
    ell(c, 10.4, 4.4, 4.2, 3.4, '#6e1f35'); ell(c, 10.4, 6, 2.6, 1.5, '#ff7f8c');
    ell(c, -3.4, -7.6, 3.6, 2.2, '#ff5f6a88'); ell(c, 20.8, -8, 2, 2, '#ff5f6a88');
    const op = openness(t, .7, 5.2);
    eye(c, 3.6, -12.4, 4.9, IRIS.brown, op, 1, '#4d2038', .06, '#d08d82', -.12); eye(c, 15.6, -12.6, 4.4, IRIS.brown, op, .88, '#4d2038', .26, '#c17a76', .16);
    line(c, WR.brows, '#fff0d8', 2.4);
    at(c, 10.4, -1, sin(t * 2.6) * .035, 1, 1 + sin(t * 1.9) * .02, () => { c.translate(-10.4, 1); fill(c, WR.stache, WR.stacheG); line(c, WR.hair, '#c98a5488', .9); });
    ell(c, 10.4, -7.2, 4.7, 3.7, NOSE); ell(c, 9, -8.8, 1.7, 1, '#ffffffcc', -.3);
  }
  const NOSE = rad(9.4, -8.6, 6.6, '#ff9a86', '#f0424a', '#b81f3c');

  /* Narwal */
  const NW = (() => {
    const spiral = new Path2D(), light = new Path2D();
    for (let k = 0; k < 8; k++) { const x = 2 + k * 2.9, h = 3.1 * (1 - x / 27); spiral.moveTo(x, -h); spiral.quadraticCurveTo(x + 2.2, 0, x + 1.4, h * .94); if (k < 7) { light.moveTo(x + .9, -h * .62); light.lineTo(x + 2.4, -h * .5); } }
    return {spiral, light, horn:P('M0 -3.2Q14 -1.5 27 0Q14 1.8 0 3.2Z'), hornG:lin(0, -3, 0, 3, '#fffdf0', '#ffe3a3', '#dba35a'),
      body:P('M-25 -6C-20 -5 -17 -6 -12 -10C-6 -15.4 1 -17.6 9 -17C19.6 -16 26 -8.6 25.4 .6C24.6 11 15.6 16.6 4.6 16.4C-8 16 -17 9 -22 3C-24 .4 -25.4 -3 -25 -6Z'), bodyG:lin(0, -17, 0, 17, '#f2fbff', '#c6e4f8', '#93c0e6', '#6c9bd0'),
      belly:P('M25.2 2.6C23.6 11.8 15 16.6 4.6 16.4C-5 16 -13 11.6 -18 6.8C-8 11 6 11.4 14 9.4C19 8 23 6 25.2 2.6Z'), rim:P('M-13 -7C-7 -13 1 -15.8 9 -15.2C15 -14.6 20 -11.4 22.4 -6.6'),
      spots:dots([[-9, -9, 2, 1.4, -.5], [-4, -12.6, 1.4, 1, -.3], [-13, -5, 1.5, 1.1, -.5], [-5, -7, 1.1], [1, -14.4, 1.7, 1.1], [0, -10, 1.2, 1], [-10, -3.4, 1.3, 1], [-17, -3, 1.2, .9], [6, -14, 1.1, .8], [-4, -2.6, 1, .8], [-14.6, .4, 1], [-8, 2, 1.1, .8], [11, -14, 1, .7], [-19.6, -.6, .8]]),
      fluke:P('M3 3C-1 2.4 -6 3 -9 -1C-8 -5 -4 -6 -1.6 -4C-2 -8.6 1 -13 6 -13C8 -8 6.4 -2 3 3Z'), flukeG:lin(-6, -10, 4, 2, '#e2f4ff', '#7fb0de'), fin:P('M4.6 -2C5 5 0 11 -8 12.4C-10.6 12.6 -10.6 10.6 -9 9.6C-5.6 7 -5 3 -4 -2C-3.4 -6.4 4.2 -6.4 4.6 -2Z'), finG:lin(2, -2, -8, 12, '#8ab8e2', '#cfe8fa'),
      smile:P('M10.6 5.4Q15 9.6 20.4 5'), tooth:P('M13.4 7.1L14 9.4Q15 9.8 15.6 7.5Z'),
      // Brezel: Schlaufen, gekreuzte Enden
      pretzel:P('M-3.4 5.8C-1.6 2.8 4.6 .4 5.4 -3C6 -6.4 1.4 -7.4 0 -3.4C-1.4 -7.4 -6 -6.4 -5.4 -3C-4.6 .4 1.6 2.8 3.4 5.8M-5.4 -3C-6.4 1.6 -4.6 5.6 0 5.6C4.6 5.6 6.4 1.6 5.4 -3'), front:P('M-5.4 -3C-6.4 1.6 -4.6 5.6 0 5.6C4.6 5.6 6.4 1.6 5.4 -3'), gloss:P('M-5 -5C-4 -6.4 -2.4 -6 -1.4 -4.8M2 -5.4C3 -6.4 4.6 -6 4.8 -4.4M-5 2.4C-4.2 4.2 -2.6 5 -1 5'), salt:dots([[-5.6, -1, .5], [-4.6, 3.4, .5], [-1.4, 5.8, .5], [2.4, 5.2, .5], [5.4, 1.4, .5], [3.6, -5.8, .5], [-3, -5.8, .5], [1.4, 1.6, .5]])};
  })();
  function narwal(c, t){
    const w = sin(t * 1.8);
    c.rotate(sin(t * 1.5) * .05); c.translate(-1, 2);
    at(c, 14, 11, -.4 - w * .12, .8, .75, () => fill(c, NW.fin, '#78a8d8'));
    at(c, -23.4, -4.4, w * .2, 1, 1, () => fill(c, NW.fluke, NW.flukeG));
    at(c, 15, -13, -.93, 1, 1, () => {
      fill(c, NW.horn, NW.hornG); line(c, NW.spiral, '#b9783a', 1); line(c, NW.light, '#ffffffcc', .8);
      at(c, 13, .3, 1 + sin(t * 2.6) * .16, .9, .9, () => {
        c.translate(0, 3); line(c, NW.pretzel, '#7a3d12', 3.5); line(c, NW.pretzel, '#cf7f33', 2.4); line(c, NW.gloss, '#ffc983', .9); fill(c, NW.salt, '#ffffff');
      });
      line(c, HORNTOP, NW.hornG, 3); line(c, HORNBAND, '#b9783a', .9);
    });
    fill(c, NW.body, NW.bodyG); fill(c, NW.belly, '#ffffffb8'); fill(c, NW.spots, '#5b86bd99'); line(c, NW.rim, '#ffffffe0', 1.7);
    const op = openness(t, 2.1);
    ell(c, 4.6, 5.4, 3.6, 2.1, '#ff7fa3aa'); ell(c, 21.8, 4.8, 1.8, 1.7, '#ff7fa3aa');
    eye(c, 9, -1.4, 5.3, IRIS.navy, op, 1, '#274a7a', -.08, '#b4d6f0', -.16); eye(c, 19.4, -1.8, 4.4, IRIS.navy, op, .8, '#274a7a');
    line(c, NW.smile, '#274a7a', 1.3); fill(c, NW.tooth, '#ffffff');
    at(c, -2, 9, .1 + w * .2, 1, .95, () => fill(c, NW.fin, NW.finG));
  }
  const HORNTOP = P('M10.6 0L14 0'), HORNBAND = P('M10.7 -1.8Q12.9 0 12.1 1.6');

  /* Hammerhai */
  const HH = {
    body:P('M-24 5C-17 -5 -5 -12 9 -12C20 -12 25 -4 22 6C19 15 9 18 -1 17C-11 16 -19 11 -24 5Z'), bodyG:lin(0, -12, 0, 17, '#7fd0c8', '#45a3a5', '#2c7c88', '#1f5c6e'),
    belly:P('M21 8C18 15.6 9 18 -1 17C-9 16.2 -15.6 12.8 -20 9C-10 12 4 12 12 7Z'), rim:P('M-19 1.4C-16 -2 -13 -4.4 -9 -6.4'), gills:P('M-4 -1Q-7 2.6 -4.4 7M-8.6 0Q-11.6 3.4 -9 7'),
    dorsal:P('M10 4C7 -4 1 -11.6 -8 -12.6C-5 -7 -5.4 -2 -8 5Z'), finG:lin(0, -12, 0, 12, '#6cc2be', '#2c7484'),
    tail:P('M5 0C0 -4 -3 -14 -10.6 -18C-12.6 -11 -8.6 -6 -9 -1C-9.4 3 -11 6 -9.6 11C-4 9.6 1 4 5 0Z'), pec:P('M6 -2C6 6 0 13 -10 14.4C-13 14.6 -12.6 12.4 -11 11C-7 8 -6 3 -5 -2C-4.4 -7 5.4 -7 6 -2Z'),
    head:P('M-14 -11.4C-15.4 -18 -11 -21.4 -6.6 -19.6C-1 -17.4 2 -16.8 10.4 -16.8C18.6 -16.8 21 -17.6 27 -20.2C31.8 -21.8 35.4 -18.4 34.4 -12C33.6 -7.2 30 -5.4 26.4 -6.4C23.4 -7.2 21.8 -6.6 21 -4.6C20.4 4 17 10 10.4 10C4 10 .6 4 0 -4.6C-.8 -6.6 -3 -7.2 -6 -6.4C-9.8 -5.4 -13.2 -7 -14 -11.4Z'), headG:rad(10, -20, 36, '#b5efe2', '#69c4be', '#3c98a0', '#25707f'),
    snout:P('M.6 -1C5 1 15 1 20.6 -1.4C19.4 6 16 10 10.4 10C5 10 1.6 6 .6 -1Z'), edge:P('M-11.8 -16.4C-10.6 -18.8 -8.6 -18.8 -6 -17.8L-1.6 -16.4M23 -17C26 -18.2 27 -18.8 28.6 -19C30.6 -19.2 32 -18 32.6 -16'), nost:dots([[6.6, -6.4, 1, .6, .3], [14.2, -6.6, 1, .6, -.3]]),
    mouth:P('M2.4 -2.2Q10.6 .8 18.8 -2.8C18.4 4 15.2 7 10.6 7C6 7 3 3.8 2.4 -2.2Z'), teeth:P('M4.4 -1.6L6.2 1.8L8 -.8ZM8.6 -.7L9 3Q10.6 3.6 12 3L12.4 -.7ZM13.4 -.9L15.2 1.6L17 -2.1Z'),
    cloth:P('M1 -14.6C1 -22 5 -25.8 10.6 -25.6C16.6 -25.4 20.2 -21.6 20.2 -15C14 -12.2 7 -12 1 -14.6Z'), clothG:lin(0, -26, 0, -12, '#ff8f7d', '#e8404a', '#b01f3c'), hem:P('M1 -14.6C7 -12 14 -12.2 20.2 -15'), polka:dots([[5, -19, 1.2], [9.4, -22.8, 1.2], [10.4, -17.2, 1.3], [14.8, -20.4, 1.2], [17.2, -16, 1.1], [5.4, -14.8, .9]]),
    knot:P('M1 0C-4 -4 -9 -3 -12.4 -6C-12 -3 -13 -1 -14.4 .4C-9 1.6 -5 2.4 0 2Z')
  };
  function hammerhai(c, t){
    const w = sin(t * 3), s = sin(t * 1.5);
    c.rotate(s * .035); c.translate(0, 2); c.scale(.95, .95);
    at(c, -23, 4, w * .16, .95, .95, () => fill(c, HH.tail, HH.finG));
    at(c, 17, 10, -.7 - w * .08, .75, .7, () => fill(c, HH.pec, '#256878'));
    at(c, -13, -3.4, -.1 + w * .03, .8, .8, () => fill(c, HH.dorsal, HH.finG));
    fill(c, HH.body, HH.bodyG); fill(c, HH.belly, '#e6fbf4d0'); line(c, HH.gills, '#1b5566bb', 1.3); line(c, HH.rim, '#e2fff8a0', 1.5);
    at(c, -2, 10, .15 + w * .14, .95, .9, () => fill(c, HH.pec, HH.finG));
    at(c, 12.6, -4, s * .05, 1, 1, () => {
      c.translate(-12.6, 4);
      fill(c, HH.head, HH.headG); fill(c, HH.snout, '#dffaf0b0'); line(c, HH.edge, '#ffffffb8', 1.5);
      for (const k of [0, 1]) at(c, 1.4, -15, (k ? .5 : .95) + sin(t * 3.4 + k) * .16, .74, .8, () => fill(c, HH.knot, k ? '#e8404a' : '#a81d39'));
      fill(c, HH.cloth, HH.clothG); fill(c, HH.polka, '#ffe9df'); line(c, HH.hem, '#8f1733', 1.6); ell(c, 1.4, -15, 2, 1.8, '#d9323f');
      fill(c, HH.nost, '#1b5566'); ell(c, 1.4, -5.8, 2.6, 1.7, '#ff7f8caa'); ell(c, 19.8, -6.2, 2.2, 1.6, '#ff7f8caa');
      fill(c, HH.mouth, '#6b1f3c'); ell(c, 10.6, 5, 3.8, 1.6, '#ff7a8c'); fill(c, HH.teeth, '#ffffff');
      const op = openness(t, 3.8);
      eye(c, -8.4, -13, 5.1, IRIS.teal, op, 1, '#1b4a5a'); eye(c, 28.8, -13.4, 4.8, IRIS.teal, op, .94, '#1b4a5a', -.05, '#62bab8', .2);
    });
  }

  /* Nessie */
  const NE = {
    body:P('M-33 -9.4C-30 -7 -29 1.6 -25 2.4C-23.4 -4.6 -15 -6.4 -11 .4C-8.6 -8 3 -10 7 -3C10 0 15 2 16.4 6C18 13 12 19.4 3 20C-8 20.8 -20 19.6 -26 14C-31.4 9.4 -35.4 -1 -33 -9.4Z'), bodyG:lin(0, -24, 0, 21, [0, '#cbe67c'], [.35, '#b9dc68'], [.6, '#93c04a'], [.82, '#6a9c38'], [1, '#40702f']),
    belly:P('M-24 13C-14 17 -1 17.6 5 13C8 10.4 9.6 6 10.4 1L15 2.6C18 11 13 19.4 3 20C-8 20.8 -18 19.6 -24 13Z'), rim:P('M-22 -1C-20 -3.6 -16 -3.6 -13.6 -.8M-8 -2C-5.6 -6 .4 -6.6 3.8 -3'), hump:P('M-11 .4C-10.4 3 -11 5.4 -12.4 7.4M-25 2.4C-24.4 4.6 -24.6 6.4 -25.6 7.8'),
    spots:dots([[-3, -1.6, 1.8, 1.4], [1.4, 2.6, 1.5, 1.2], [-6.4, 3.4, 1.3, 1.1], [-17.6, 1.4, 1.6, 1.2], [-20.4, 5.6, 1.2, 1], [-14.4, 7, 1.4, 1.1], [-1.6, 7.4, 1.1, .9], [-25.4, 10, 1]]),
    flip:P('M5 -3C6 4 1 11 -9 13C-12 13.4 -12 11.2 -10.4 10C-7 7 -5.6 2 -4 -3C-3.4 -8 4.4 -8 5 -3Z'), flipG:lin(3, -3, -9, 12, '#6a9c38', '#b4da68'),
    head:P('M-8 0C-8.6 -7 -3 -10 3 -9.4C8 -8.8 10 -6 14 -5.6C18.6 -5 20 .8 16.4 3.6C12 6.8 4 7.8 -1.6 6.8C-5.6 6 -7.8 3.6 -8 0Z'), headG:rad(0, -9, 23, '#e6f7a4', '#b2d962', '#7eb243', '#558a37'), jaw:P('M17.4 2.6C13 6.8 4 7.8 -1.6 6.8C-4 6.4 -6 5.2 -7 3.4C0 6 10 5.6 17.4 2.6Z'),
    ear:P('M-2 1C-3 -3 -3.4 -5.4 -2.6 -7.6C-1.6 -9.4 1.2 -8.8 1 -6.8C.8 -4 1.4 -2 2.4 .4Z'), smile:P('M17 .8Q11.6 5 5.4 2.4Q4.4 1.8 4.6 .8'), rimH:P('M-6 -4C-4 -7.6 0 -8.4 3.6 -7.8'),
    wrap:P('M-7.4 -3.6C-3 -.8 3 -.8 7.4 -3.4C8.6 -1 8.6 1.6 7.6 3.6C3 6 -3 6 -7.6 3.4C-8.6 1 -8.4 -1.6 -7.4 -3.6Z'), clothG:lin(-8, 0, 8, 0, '#b3203a', '#e8434a', '#b3203a'),
    wrapN:P('M-4.4 -1.6V4M3.6 -1.4V4.4M-7.4 .4Q0 3.4 7.6 .2'), wrapY:P('M-1.8 -1.4V5M6.2 -2.6V3.8M-7.6 2Q0 5 7.6 1.8'),
    end:P('M0 -3C-6 -4.4 -9 -1 -16 -2.6L-17 4.6C-10 6 -6 3 0 4Z'), endN:P('M-.4 .4C-6 -.8 -9.6 2.4 -16.4 1M-5 -2.4L-5.3 3M-12 -1.8L-12.5 4.2'), endY:P('M-.4 2C-6 .8 -9.6 4 -16.6 2.6M-7.4 -3L-7.8 3.6M-14 -2.4L-14.6 4.8'), fringe:P('M-16.2 -2L-19 -2.4M-16.4 0L-19.4 0M-16.7 2L-19.7 2.2M-17 4L-19.6 4.6')
  };
  function nessie(c, t){
    const s = sin(t * 1.4), sw = sin(t * 1.4 - .7);
    c.translate(-1, 3); c.rotate(s * .025);
    at(c, 11, 13, -.6 - s * .2, .8, .75, () => fill(c, NE.flip, '#56872f')); at(c, -17, 14, .1 + s * .18, .75, .7, () => fill(c, NE.flip, '#56872f'));
    const hx = 13 + sw * 1.8, hy = -21.6 + s * .5;
    at(c, 8 + sw * .6, -7, .34 + sin(t * 2.2) * .14, .95, .9, () => { fill(c, NE.end, '#c42a40'); line(c, NE.endN, '#23306b', 1.5); line(c, NE.endY, '#ffd45e', .7); line(c, NE.fringe, '#e8434a', 1); });
    fill(c, NE.body, NE.bodyG);
    ribbon(c, 18, NE.bodyG, spline([[6.6, 9, 9], [8.8, 2, 7.8], [9.6 + sw * .5, -5, 6.2], [9.6 + sw, -13, 5.4], [hx - 1, hy + 1, 5.6]]));
    inlay(c, 0, 18, -.97, -.3, '#dbe693'); along(c, 5, 17, .74, '#f4ffc8a0', 1.3);
    c.beginPath(); for (let i = 3; i < 17; i += 2) { c.moveTo(X[i] - NX[i] * L[i] * .9, Y[i] - NY[i] * L[i] * .9); c.lineTo(X[i] - NX[i] * L[i] * .36, Y[i] - NY[i] * L[i] * .36); } c.strokeStyle = '#8aa24488'; c.lineWidth = .8; c.stroke();
    fill(c, NE.belly, '#dbe693'); fill(c, NE.spots, '#4d7f2c88'); line(c, NE.hump, '#4d7f2c88', 1.2); line(c, NE.rim, '#fbffdab8', 1.7);
    at(c, 1, 13, .1 + s * .24, 1, .92, () => fill(c, NE.flip, NE.flipG));
    at(c, 9.7 + sw * .6, -6.4, .04 + sw * .03, .98, 1, () => { fill(c, NE.wrap, NE.clothG); line(c, NE.wrapN, '#23306b', 1.6); line(c, NE.wrapY, '#ffd45e', .8); });
    at(c, hx, hy, .02 + sw * .07, .95, .95, () => {
      at(c, 3.4, -8, .3, .8, .8, () => { fill(c, NE.ear, '#6a9c38'); ell(c, -.8, -7.6, 1.8, 1.7, '#d98a4a'); });
      at(c, -3.6, -7, -.3 + sin(t * 2.4) * .08, .95, .95, () => { fill(c, NE.ear, '#8dbf4a'); ell(c, -.8, -7.6, 1.9, 1.8, '#f0a45c'); });
      fill(c, NE.head, NE.headG); fill(c, NE.jaw, '#f4f6bcb0'); line(c, NE.rimH, '#fdffe6b8', 1.4);
      ell(c, .8, 3, 2.9, 1.8, '#ff6f6aa0'); ell(c, 16, -2.6, .8, .6, '#40702f', .4); ell(c, 13, -3.4, .6, .5, '#40702f', .4); line(c, NE.smile, '#2f5a26', 1.2);
      const op = openness(t, 1.3);
      eye(c, 9, -5.4, 3.5, IRIS.green, op, .8, '#2f5a26'); eye(c, 1.6, -3.4, 4.9, IRIS.green, op, 1, '#2f5a26', -.06, '#a6d058', -.16);
    });
  }

  /* Leviathan */
  const G_CYAN = rad(0, 0, 1, [0, '#dffcffee'], [.3, '#4fe9ffaa'], [1, '#27c8ff00']), G_AURA = rad(0, 0, 1, [0, '#8a4dff66'], [.55, '#4a7dff30'], [1, '#27c8ff00']);
  const LV = {
    body:lin(-20, -28, 14, 28, '#8a5be0', '#5a30ad', '#3a1b80', '#231058'), sail:lin(-10, -30, 0, 26, '#c65cf5', '#8a35d6', '#4a1c9c'),
    runes:['M0 -1.7V1.7M0 -1.7L1.4 -.6L0 .4', 'M-1 -1.6V1.6M1 -1.6V1.6M-1 -.7L1 .7', 'M0 -1.7L1.2 0L0 1.7L-1.2 0Z', 'M0 -1.7V1.7M-1.2 -1.2L0 .1L1.2 -1.2', 'M-1 1.6V-1.6L1 -.4L-1 .6L1 1.6', 'M-1.1 -1.6L1.1 1.6M1.1 -1.6L-1.1 1.6'].map(P),
    wing:P('M3 3C-3 1 -8 -7 -18 -13C-18.4 -8.6 -16.6 -6.4 -18.6 -3.4C-15.6 -2.4 -15.6 0 -18 3C-14.4 3 -13.4 5 -14.6 8.6C-8 8 -2 8 3 3Z'), wingG:lin(-18, 0, 3, 0, '#55f0ff', '#7f5cf0', '#4a1c9c'), bones:P('M1 2.4C-5 0 -10 -6 -17.4 -12M1 3C-6 1.6 -11 -1 -18 -3.4M1 3.6C-6 3.6 -11 3.4 -17.4 3M0 4.4C-5 5.4 -9 6.6 -14 8.2'),
    head:P('M-11 2C-12 -7 -5.4 -12.6 2.6 -11.6C8.6 -10.8 11 -6.8 15.4 -6C20.4 -5.2 22.4 -.6 20.6 3C17 5 10 6 5 6.4C2 9 -3 10.4 -6.4 9.4C-9.6 8.4 -10.8 5.6 -11 2Z'), headG:rad(1, -10, 30, '#b98cff', '#7f49d9', '#4f259f', '#2e1468'),
    jaw:P('M-5 5C0 6 12 5 18.8 2.6C19 7 14 10.6 7 11.4C1 12 -5 10.6 -5 5Z'), jawG:lin(0, 3, 0, 12, '#5a30ad', '#cdb0ff'), maw:P('M1.6 5C8 5.4 14 4.6 19 2.4C18.4 6.4 13.6 8.8 8.4 9C5 9 2.4 7.6 1.6 5Z'), fangs:P('M16.6 3.2L17.2 7L14.6 4ZM11.8 4.4L11.6 7.8L9.2 4.8ZM5.8 8.4L7.2 5.8L8.4 8.9Z'), lip:P('M20 2.6C14.6 5 7 5.6 1.4 5Q-1 4.4 -1.8 2.4'),
    horn:P('M1.6 1.6C-3 .4 -9 -3 -11.6 -10C-7 -7 -1.6 -6 3 -3.2Z'), hornG:lin(-11, -9, 3, 1, '#e4fdff', '#7fe3f5', '#5a6fd0'), hornS:P('M-2.4 -5L-3.2 -1.2M-6 -6.8L-6.4 -3.6'), brow:P('M-4 -5.4C0 -8.6 4 -8 7.4 -5.2'), rim:P('M-8.6 -4.4C-6.4 -9 -2 -10.6 2.4 -10'),
    frill:P('M0 5C-5 6 -9 4 -13.6 5.6C-12.6 1.6 -14.4 .6 -16 -2C-12 -1.6 -11.4 -4 -12.6 -7.4C-7 -6 -3 -5 0 -4Z'), chin:P('M0 0C-1 4 -4 6 -3.6 10C-1 8 2.4 6 3 1Z'),
    crown:P('M-6 0L-7.4 -7.4L-3.6 -4.4L-.2 -9.4L3.4 -4.6L7 -7.8L6 0Q0 2 -6 0Z'), crownG:lin(-6, -8, 6, 2, '#fff6c0', '#ffd34f', '#e8962a'), crownB:P('M-6.2 -1.6Q0 .6 6.2 -1.6'),
    fluke:P('M2 1C-2 -2 -3 -8 -8.4 -11C-9 -7 -6.6 -5.4 -8 -2.4C-6.4 -1.4 -6.4 .6 -8.4 2.6C-6.6 4 -7 6.6 -5.6 9.4C-1 8 1.4 4.6 2 1Z')
  };
  // [Stelle auf dem Band, Rune]
  const RUNES = [[15, 0], [22, 1], [29, 2], [36, 3], [49, 4], [57, 5]];
  function leviathan(c, t){
    const s = k => sin(t * 1.5 - k * .7), n = 72, hx = 8 + s(0) * .7, hy = -13.4 + s(.6) * .7;
    c.translate(1.6, .6);
    shine(c, -1.6, 0, 35 + sin(t * 1.5), G_AURA);
    sample(n, spline([[-28, -9 + s(9), 1], [-30, 1 + s(8) * .8, 2.6], [-25.4, 12 + s(7) * .6, 4.4], [-14, 20 + s(6) * .7, 6], [0, 21.4 + s(5) * .7, 7], [11.6, 17.4 + s(4) * .5, 6.9], [13, 7.4 + s(3) * .4, 6.6], [2, 1.8 + s(3) * .4, 6.9], [-10.4, -1.4 + s(2) * .4, 7], [-15.4, -11 + s(1) * .4, 7], [-7, -17 + s(1) * .5, 7], [hx - 3, hy, 7]]));
    at(c, X[0] + 1, Y[0] + 1, .8 + s(10) * .24, .85, .85, () => { fill(c, LV.fluke, LV.wingG); });
    at(c, -13, -11, .15 + s(1.4) * .16, 1.02, 1.02, () => { fill(c, LV.wing, LV.wingG); line(c, LV.bones, '#c9f8ff99', .9); });
    // In zwei Abschnitten, damit die vordere Windung die hintere sauber überdeckt
    for (const [a, b] of [[0, 47], [44, n]]) {
      c.beginPath(); c.moveTo(X[a], Y[a]);
      for (let i = Math.max(4, a); i < Math.min(b, n - 7); i += 4) {
        const g = Math.min(1, i / 14, (n - 4 - i) / 9, .1 + Math.abs(i - 37) / 13), h = L[i] * .8 + 4.8 * g, j = Math.min(n, i + 4);
        c.lineTo(X[i] + NX[i] * L[i] * .7, Y[i] + NY[i] * L[i] * .7); c.lineTo(X[i] + NX[i] * h + NY[i] * 2.6 * g, Y[i] + NY[i] * h - NX[i] * 2.6 * g);
        c.quadraticCurveTo(X[i + 1] + NX[i + 1] * L[i + 1], Y[i + 1] + NY[i + 1] * L[i + 1], X[j] + NX[j] * L[j] * .8, Y[j] + NY[j] * L[j] * .8);
      }
      for (let i = b; i >= a; i--) c.lineTo(X[i], Y[i]);
      c.fillStyle = LV.sail; c.fill();
      c.beginPath(); c.moveTo(X[a] + NX[a] * L[a], Y[a] + NY[a] * L[a]);
      for (let i = a + 1; i <= b; i++) c.lineTo(X[i] + NX[i] * L[i], Y[i] + NY[i] * L[i]);
      for (let i = b; i >= a; i--) c.lineTo(X[i] - NX[i] * L[i], Y[i] - NY[i] * L[i]);
      c.closePath(); c.fillStyle = LV.body; c.fill();
      inlay(c, Math.max(a, 3), b, -.98, -.42, '#c9a6ffc8');
      c.beginPath(); for (let i = Math.max(a, 6); i < b; i += 2) { c.moveTo(X[i] - NX[i] * L[i] * .95, Y[i] - NY[i] * L[i] * .95); c.lineTo(X[i] - NX[i] * L[i] * .46, Y[i] - NY[i] * L[i] * .46); } c.strokeStyle = '#6a3fb899'; c.lineWidth = .8; c.stroke();
      along(c, Math.max(a, 4), Math.min(b, n - 9), .82, '#d9b8ffa0', 1.1);
    }
    for (const [i, r] of RUNES) {
      const x = X[i] + NX[i] * L[i] * .16, y = Y[i] + NY[i] * L[i] * .16, k = .72 + .28 * sin(t * 2.2 - i * .16), z = L[i] / 6.4;
      faded(c, k, () => { shine(c, x, y, 5.4 * z, G_CYAN); at(c, x, y, Math.atan2(NX[i], -NY[i]), z, z, () => { line(c, LV.runes[r], '#35dcff', 1.3); line(c, LV.runes[r], '#eaffff', .6); }); });
    }
    at(c, hx, hy, s(.4) * .05, 1, 1, () => {
      at(c, -5, 1, s(1.6) * .1, 1, 1, () => fill(c, LV.frill, LV.wingG));
      at(c, 4.4, -9, .34, .72, .72, () => fill(c, LV.horn, '#5aa9d8'));
      at(c, 1, 9.6, .2 + s(1) * .14, 1, .8, () => fill(c, LV.chin, '#55e4f5'));
      fill(c, LV.jaw, LV.jawG); fill(c, LV.maw, '#3a0f3f'); ell(c, 11, 7.4, 4, 1.3, '#ff7fae', -.12);
      fill(c, LV.head, LV.headG); fill(c, LV.maw, '#4a1244'); ell(c, 10.4, 7.6, 4.2, 1.2, '#ff7fae', -.12); fill(c, LV.fangs, '#ffffff'); line(c, LV.lip, '#25104f', 1.1); line(c, LV.rim, '#f0e0ffb0', 1.5);
      at(c, -4.6, -5.4, s(1.2) * .03, 1, 1, () => { fill(c, LV.horn, LV.hornG); line(c, LV.hornS, '#5a6fd0aa', .9); });
      ell(c, -2.4, 3, 3, 1.8, '#ff5fa8a0'); ell(c, 18.6, -2.4, .9, .7, '#25104f', .4); ell(c, 15.4, -3.8, .7, .5, '#25104f', .4);
      const op = openness(t, .6);
      glow(c, 3, -2, 8.4, G_CYAN); eye(c, 10.6, -4.8, 2.9, IRIS.cyan, op, .74, '#1c0b40'); eye(c, 2.8, -2.4, 5, IRIS.cyan, op, 1, '#1c0b40', -.14, '#8f5ce6', -.1);
      at(c, 2.2, -10.4, .12 + s(2) * .05, .9, .9, () => { fill(c, LV.crown, LV.crownG); line(c, LV.crownB, '#b8691c99', .9); ell(c, -7.4, -7.6, 1.2, 1.2, '#fff6c0'); ell(c, -.2, -9.6, 1.4, 1.4, '#ff6f9c'); ell(c, 7, -8, 1.2, 1.2, '#fff6c0'); ell(c, 0, -2.6, 1.4, 1.2, '#4fe9ff'); });
      for (const k of [0, 1]) { const q = s(k + 2) * 2; c.beginPath(); c.moveTo(19.4, 1.4); c.bezierCurveTo(23, 1 + k * 4, 21 - k * 2, 8 + q * .5, 24 - k * 5, 11 + q + k); c.strokeStyle = '#7ff0ff'; c.lineWidth = 1; c.stroke(); }
    });
    for (let k = 0; k < 5; k++) sparkle(c, [-24, -30, 26, 20, -6][k], [-24, 20, -27, 27, 30][k], 2.8, '#bff8ff', sin(t * 2 + k * 1.9));
  }

  const safe = fn => (c, t) => { c.save(); c.lineCap = c.lineJoin = 'round'; try { fn(c, t); } finally { c.restore(); } };
  window.CREATURES.draw.push(...[axolotl, clownfisch, seeotter, delfin, walross, narwal, hammerhai, nessie, leviathan].map(safe));
})();
