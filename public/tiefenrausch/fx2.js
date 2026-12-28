/* Bier-Finale (super_s, super_h, super_f) und Kombo-Effekt. Erweitert window.FX, nach fx.js laden. */
(() => {
'use strict';
if (!window.FX) return;
const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, min, max, abs, floor, hypot } = Math;
const rnd = k => { const v = sin(k * 91.7 + 47.3) * 43758.5453; return v - floor(v); };
const clamp = (v, a, b) => max(a, min(b, v)), lerp = (a, b, k) => a + (b - a) * k, fract = v => v - floor(v);
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1), fade = (p, a, b, x, y) => seg(p, a, b) * (1 - seg(p, x, y));
const outE = k => 1 - (1 - k) ** 3, ioE = k => k * k * (3 - 2 * k), backE = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const ok = (...v) => v.every(Number.isFinite);

// ---------- Sprites, Ursprung in der Mitte ----------
const grad = (f, cols) => { cols.forEach((q, i) => Array.isArray(q) ? f.addColorStop(q[0], q[1]) : f.addColorStop(i / (cols.length - 1), q)); return f; };
const vg = (g, a, b, ...cols) => grad(g.createLinearGradient(0, a, 0, b), cols), hg = (g, a, b, ...cols) => grad(g.createLinearGradient(a, 0, b, 0), cols);
const rg = (g, x, y, r, ...cols) => grad(g.createRadialGradient(x, y, 0, x, y, r), cols);
const ell = (g, x, y, rx, ry, f, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); };
const line = (g, x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const path = d => new Path2D(d), fil = (g, p, f) => { g.fillStyle = f; g.fill(p); }, strk = (g, p, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.stroke(p); };
const soft = (g, r, ...cols) => { g.fillStyle = rg(g, 0, 0, r, ...cols); g.fillRect(-r, -r, r * 2, r * 2); };
function ball(g, x, y, r) { ell(g, x, y, r, r, grad(g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r), ['#ffffff', [.58, '#fff8e8'], [.86, '#e6e4e8'], [1, '#aebfd8']])); }
function star(g, r, n, inner, jit = 0) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * inner : r * (1 - jit * rnd(i + n)), a = -PI / 2 + i / n * PI; g.lineTo(cos(a) * q, sin(a) * q); } g.closePath(); }

const GLASS = path('M-150 -190 L150 -190 C156 -60 156 90 146 196 Q0 226 -146 196 C-156 90 -156 -60 -150 -190 Z'), GRIP = path('M-146 -110 C-290 -130 -290 130 -146 104');
function maß(g, full) {
  for (const [w, col] of [[58, '#3f6d92'], [46, '#bfe3f2'], [20, 'rgba(255,255,255,.55)']]) strk(g, GRIP, w, col);
  fil(g, GLASS, full ? hg(g, -150, 150, '#ffe07a', '#ffc13d', '#f09a22', '#b85f14') : hg(g, -150, 150, 'rgba(226,246,255,.55)', 'rgba(150,200,226,.3)', 'rgba(90,140,180,.5)'));
  g.save(); g.clip(GLASS);
  if (full) { g.fillStyle = vg(g, -190, 220, 'rgba(255,246,190,.55)', 'rgba(255,200,80,0)', 'rgba(130,54,6,.42)'); g.fillRect(-160, -200, 320, 430); }
  for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) {
    const x = -108 + q * 72, y = -92 + r * 78;
    ell(g, x, y, 29, 32, full ? 'rgba(140,62,8,.28)' : 'rgba(60,110,150,.25)'); ell(g, x - 3, y - 3, 25, 28, full ? rg(g, x - 8, y - 10, 34, '#fff2b0', '#ffc64a', 'rgba(224,130,26,.85)') : 'rgba(220,244,255,.3)'); ell(g, x - 10, y - 13, 7, 9, 'rgba(255,255,255,.75)', .5);
  }
  if (full) for (let i = 0; i < 26; i++) ell(g, (rnd(i) - .5) * 270, -150 + rnd(i + 40) * 340, 3 + rnd(i + 80) * 5, 3 + rnd(i + 80) * 5, 'rgba(255,250,214,.65)');
  g.fillStyle = 'rgba(255,255,255,.38)'; g.fillRect(-134, -190, 20, 400); g.fillStyle = 'rgba(70,30,0,.16)'; g.fillRect(112, -190, 40, 420); g.restore();
  strk(g, GLASS, 13, '#3f6d92'); strk(g, GLASS, 7, '#e9f8fd'); line(g, -128, 200, 128, 200, 14, 'rgba(210,238,248,.9)');
}
function haube(g) {
  for (const [x, y, r] of [[-150, -160, 34], [-132, -112, 24], [140, -150, 32], [70, -140, 30], [-60, -146, 32], [148, -106, 18], [-140, -80, 14]]) ball(g, x, y, r);
  for (let i = 0; i < 9; i++) ball(g, -144 + i * 36, -196 - sin(i / 8 * PI) * 26 + rnd(i) * 14, 40 + rnd(i + 9) * 12);
  for (let i = 0; i < 6; i++) ball(g, -92 + i * 37, -240 - sin(i / 5 * PI) * 22, 36 + rnd(i + 30) * 10);
}
const BRACT = path('M-34 -34 C-48 8 -26 34 0 52 C26 34 48 8 34 -34 C16 -48 -16 -48 -34 -34 Z');
const LEAF = path('M0 116 C-12 80 -40 68 -104 72 C-92 48 -100 28 -120 8 C-88 8 -72 -8 -76 -44 C-52 -36 -32 -52 0 -120 C32 -52 52 -36 76 -44 C72 -8 88 8 120 8 C100 28 92 48 104 72 C40 68 12 80 0 116 Z');
function hop(g) {
  ell(g, 0, 10, 128, 190, '#2f5a1c'); const rows = 10;
  for (let r = rows - 1; r >= 0; r--) {
    const u = r / (rows - 1), y = -190 + u * 372, wide = 136 * sin(PI * (.16 + u * .72)) ** .8, n = max(2, Math.round(wide / 27)) + (r % 2);
    const order = [...Array(n).keys()].sort((a, b) => abs(b - (n - 1) / 2) - abs(a - (n - 1) / 2));
    for (const i of order) {
      const o = n > 1 ? i / (n - 1) * 2 - 1 : 0, z = .98 - abs(o) * .2; g.save(); g.translate(o * wide * .84, y - abs(o) * 14); g.rotate(-o * .42); g.scale(z, z * 1.06);
      fil(g, BRACT, abs(o) > .72 ? vg(g, -44, 52, '#4f8428', '#a4cf4c') : o < .2 ? vg(g, -44, 52, '#6da032', '#c6e862', '#f4fbae') : vg(g, -44, 52, '#5f942e', '#b4dc54', '#e4f490'));
      strk(g, BRACT, 4, 'rgba(38,78,16,.8)'); for (const v of [-13, 0, 13]) line(g, v * .6, -30, v, 30 - abs(v), 2.4, 'rgba(255,255,220,.42)'); g.restore();
    }
  }
  g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = hg(g, -140, 140, 'rgba(22,58,20,.5)', [.3, 'rgba(22,58,20,0)'], [.62, 'rgba(22,58,20,0)'], [1, 'rgba(18,48,20,.62)']); g.fillRect(-200, -290, 400, 580); g.restore();
  for (const f of [-1, 1]) { g.save(); g.translate(f * 74, -212); g.rotate(f * 1.05); g.scale(.62, .62); hopLeaf(g); g.restore(); }
  line(g, 0, -206, 14, -262, 24, '#2f5a1c'); line(g, 0, -206, 14, -262, 14, '#8abf3e'); ell(g, -52, -60, 16, 62, 'rgba(255,255,235,.32)', .2);
}
function hopLeaf(g, gold) {
  fil(g, LEAF, gold ? vg(g, -116, 110, '#fffcd0', '#ffe159', '#d3a526') : vg(g, -116, 110, '#d4f27c', '#86bd3a', '#3c7626')); strk(g, LEAF, 7, gold ? 'rgba(140,84,10,.75)' : 'rgba(34,72,18,.8)');
  for (const [x, y] of [[0, -92], [-90, 16], [90, 16], [-68, 60], [68, 60]]) line(g, 0, 76, x, y, 5, gold ? 'rgba(255,255,230,.8)' : 'rgba(236,255,184,.7)');
}
const SHOT = path('M-84 -104 L84 -104 L62 104 Q0 122 -62 104 Z'), LIQ = path('M-78 -56 L78 -56 L62 78 Q0 92 -62 78 Z');
const FLAME = path('M0 140 C-66 140 -92 90 -80 38 C-72 0 -42 -18 -44 -66 C-22 -54 -10 -34 -8 -14 C14 -46 16 -96 -4 -140 C56 -104 64 -44 60 -16 C72 -28 74 -44 72 -56 C96 -16 92 36 84 68 C72 116 44 140 0 140 Z');
const FLAME2 = path('M0 132 C-42 132 -56 96 -44 60 C-36 36 -16 28 -16 -8 C8 8 16 -8 12 -36 C44 -8 52 36 48 72 C44 108 28 132 0 132 Z');
const SP = {
  mugfull:[640, 600, g => { g.translate(40, 20); maß(g, true); }],
  mugempty:[640, 600, g => { g.translate(40, 20); maß(g, false); }],
  mughead:[640, 600, g => { g.translate(40, 20); haube(g); }],
  foam:[96, 96, g => ball(g, 0, 0, 45)],
  clump:[256, 208, g => { for (const [x, y, r] of [[-78, 34, 42], [76, 38, 42], [-104, 62, 20], [106, 64, 20], [-38, -26, 52], [40, -22, 50], [0, 36, 54], [6, -58, 30]]) ball(g, x, y, r); }],
  // Schaumrolle: Bierwirbel im Schaum, die Lichtkante kommt als eigenes Sprite darüber und dreht nicht mit.
  roll:[640, 640, g => {
    const arm = (u, o, n) => { const a = n * TAU / 3 + u * 2.5, r = 26 + u * 224 + o; return [cos(a) * r, sin(a) * r]; };
    for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, r = 246 + rnd(i) * 26; ball(g, cos(a) * r, sin(a) * r, 26 + rnd(i + 50) * 26); }
    ell(g, 0, 0, 252, 252, '#fbf1dc'); for (let i = 0; i < 150; i++) { const a = i * 2.4, r = 244 * Math.sqrt(1 - i / 150); ball(g, cos(a) * r, sin(a) * r, 24 + rnd(i + 90) * 22); }
    for (let n = 0; n < 3; n++) {
      for (const [k, col] of [[1, '#c9781e'], [.76, '#ffb92f'], [.34, '#ffe28a']]) { const w = u => 27 * k * sin(PI * min(1, .06 + u * .94)) ** .7; g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 40; i++) g.lineTo(...arm(i / 40, w(i / 40), n)); for (let i = 40; i >= 0; i--) g.lineTo(...arm(i / 40, -w(i / 40), n)); g.fill(); }
      for (let i = 0; i < 26; i++) { const u = i / 25, f = i % 2 ? 1 : -1, [x, y] = arm(u, f * (14 + 26 * sin(PI * u) + rnd(i + n * 30) * 9), n); ball(g, x, y, 12 + u * 9 + rnd(i + n * 40) * 11); }
    }
    ball(g, 0, 0, 34); ball(g, 26, 18, 22); ball(g, -22, 20, 24);
  }],
  rollshade:[320, 320, g => { ell(g, 0, 0, 148, 148, grad(g.createRadialGradient(-46, -66, 20, 0, 0, 148), ['rgba(255,255,255,.3)', [.45, 'rgba(255,255,255,0)'], [.78, 'rgba(96,96,160,.14)'], [1, 'rgba(70,66,130,.4)']])); }],
  drop:[128, 72, g => { const p = path('M54 0 C54 26 14 34 -10 18 C-28 8 -44 4 -58 0 C-44 -4 -28 -8 -10 -18 C14 -34 54 -26 54 0 Z'); fil(g, p, vg(g, -28, 28, '#fff0b0', '#ffc446', '#d9801c')); strk(g, p, 2.5, 'rgba(130,64,10,.5)'); ell(g, 20, -10, 14, 5, 'rgba(255,255,255,.85)', .2); }],
  bubble:[128, 128, g => { ell(g, 0, 0, 58, 58, rg(g, 0, 0, 58, 'rgba(255,240,190,.06)', [.72, 'rgba(255,226,140,.24)'], [.93, 'rgba(255,240,200,.9)'], [1, 'rgba(255,255,255,.55)'])); ell(g, -20, -24, 15, 9, 'rgba(255,255,255,.95)', -.7); ell(g, 23, 25, 6, 5, 'rgba(255,255,255,.6)'); }],
  crown:[400, 240, g => {
    const p = path('M-140 70 L-160 -46 L-84 14 L0 -92 L84 14 L160 -46 L140 70 Q0 104 -140 70 Z'); strk(g, p, 18, '#a45f10'); fil(g, p, vg(g, -92, 100, '#fff3aa', '#ffc63a', '#df861a')); ell(g, 0, 36, 20, 24, '#4fa8ea'); ell(g, -6, 28, 7, 8, '#ffffff');
    for (const [x, y, r] of [[-160, -52, 24], [0, -92, 27], [160, -52, 24], [-122, -16, 13], [122, -16, 13], [-44, -36, 14], [44, -36, 14]]) ball(g, x, y, r); for (let i = 0; i < 11; i++) ball(g, -155 + i * 31, 78 + sin(i / 10 * PI) * 16, 25 + rnd(i) * 10);
  }],
  hop:[400, 580, g => { g.translate(0, 26); hop(g); }],
  minihop:[140, 200, g => { g.scale(.34, .34); g.translate(0, 26); hop(g); }],
  leaf:[256, 256, g => hopLeaf(g)],
  gold:[128, 128, g => { g.scale(.5, .5); hopLeaf(g, true); }],
  leafs:[128, 128, g => { g.scale(.5, .5); hopLeaf(g); }],
  plus:[96, 96, g => { const p = path('M-14 -38 L14 -38 L14 -14 L38 -14 L38 14 L14 14 L14 38 L-14 38 L-14 14 L-38 14 L-38 -14 L-14 -14 Z'); strk(g, p, 14, '#1c7a55'); fil(g, p, vg(g, -38, 38, '#eafff0', '#6ff0b0')); }],
  shot:[256, 288, g => {
    fil(g, SHOT, hg(g, -84, 84, 'rgba(230,248,255,.62)', 'rgba(170,214,236,.3)', 'rgba(120,170,206,.6)')); fil(g, LIQ, vg(g, -56, 90, '#ffe79a', '#ff9a3a', '#c83a24')); ell(g, 0, -56, 78, 13, '#fff3c0');
    strk(g, SHOT, 14, '#4a6f96'); strk(g, SHOT, 8, '#effaff'); line(g, -52, -84, -40, 66, 13, 'rgba(255,255,255,.75)'); line(g, -50, 100, 50, 100, 22, 'rgba(214,240,250,.95)');
  }],
  flame:[208, 300, g => { fil(g, FLAME, vg(g, -140, 140, 'rgba(214,32,44,.8)', '#f4502c', '#ff9330')); strk(g, FLAME, 5, 'rgba(255,120,50,.35)'); fil(g, FLAME2, vg(g, -36, 132, '#ffb13c', '#ffe066', '#fffbe0')); g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg(g, -150, 150, '#000', [.72, '#000'], [.95, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']); g.fillRect(-104, -150, 208, 300); }],
  fire:[128, 128, g => soft(g, 64, 'rgba(255,240,180,1)', [.24, 'rgba(255,196,78,.85)'], [.5, 'rgba(255,108,36,.48)'], [.78, 'rgba(204,34,44,.16)'], [1, 'rgba(150,10,50,0)'])],
  ember:[48, 48, g => soft(g, 24, '#fffbe0', [.26, '#ffd070'], [.46, 'rgba(255,120,40,.6)'], [1, 'rgba(255,60,20,0)'])],
  smoke:[128, 128, g => soft(g, 64, 'rgba(74,58,92,.75)', [.55, 'rgba(60,48,84,.4)'], [1, 'rgba(50,40,80,0)'])],
  dust:[128, 128, g => soft(g, 64, 'rgba(234,250,190,.85)', [.55, 'rgba(184,216,110,.42)'], [1, 'rgba(140,180,70,0)'])],
  dark:[128, 128, g => soft(g, 64, 'rgba(6,4,24,.7)', [.5, 'rgba(6,4,24,.42)'], [1, 'rgba(6,4,24,0)'])],
  shard:[72, 72, g => { const p = path('M-28 18 L-6 -30 L28 6 L6 26 Z'); fil(g, p, vg(g, -30, 26, '#ffffff', '#a8d8f0')); strk(g, p, 4, '#4a6f96'); }],
  spark:[128, 128, g => { soft(g, 40, 'rgba(255,255,255,.7)', 'rgba(255,255,255,0)'); star(g, 62, 4, .13); g.fillStyle = '#ffffff'; g.fill(); }],
  column:[256, 256, g => { g.fillStyle = hg(g, -128, 128, 'rgba(255,60,30,0)', [.2, 'rgba(255,92,34,.6)'], [.38, 'rgba(255,184,70,.9)'], [.5, 'rgba(255,244,196,1)'], [.62, 'rgba(255,184,70,.9)'], [.8, 'rgba(255,92,34,.6)'], [1, 'rgba(255,60,30,0)']); g.fillRect(-128, -128, 256, 256); g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg(g, -128, 128, 'rgba(0,0,0,0)', [.3, 'rgba(0,0,0,.7)'], [.85, '#000'], [1, 'rgba(0,0,0,0)']); g.fillRect(-128, -128, 256, 256); }],
  flash:[384, 384, g => { star(g, 184, 10, .46, .3); g.fillStyle = '#a4500e'; g.fill(); star(g, 164, 10, .46, .3); g.fillStyle = rg(g, 0, 0, 164, '#fffdf0', [.35, '#ffef9e'], [1, '#ffae2c']); g.fill(); star(g, 92, 10, .5, .3); g.fillStyle = '#fffef4'; g.fill(); }],
  cap:[128, 128, g => {
    for (const [r, f] of [[60, '#6d1a24'], [55, rg(g, -16, -20, 80, '#ff9c8c', '#e2433f', '#9c1f30')]]) { g.beginPath(); for (let i = 0; i <= 84; i++) { const a = i / 84 * TAU, q = r - 5 + cos(a * 21) * 4.5; g.lineTo(cos(a) * q, sin(a) * q); } g.closePath(); g.fillStyle = f; g.fill(); }
    ell(g, 0, 0, 39, 39, '#fff3d0'); star(g, 31, 5, .48); g.fillStyle = '#f2a51f'; g.fill(); ell(g, -20, -26, 13, 6, 'rgba(255,255,255,.8)', -.7);
  }],
};
const hex = (h, a) => `rgba(${[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')},${a})`;
const TINT = {
  glow:[128, (g, c) => soft(g, 64, hex(c, 1), [.2, hex(c, .6)], [.48, hex(c, .2)], [.76, hex(c, .05)], [1, hex(c, 0)])],
  ring:[320, (g, c) => soft(g, 160, [0, hex(c, 0)], [.68, hex(c, 0)], [.84, hex(c, .5)], [.9, 'rgba(255,255,255,.95)'], [.95, hex(c, .6)], [1, hex(c, 0)])],
};
const made = {};
function spr(name) {
  if (made[name]) return made[name];
  const i = name.indexOf('#'), [w, h, paint] = i < 0 ? SP[name] : [TINT[name.slice(0, i)][0], TINT[name.slice(0, i)][0], TINT[name.slice(0, i)][1]];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.lineCap = g.lineJoin = 'round'; g.translate(w / 2, h / 2); paint(g, name.slice(i)); return made[name] = cv;
}
const warm = [...Object.keys(SP), 'glow#ffc85a', 'glow#a8f070', 'glow#ff6a2a', 'ring#8fd3ff', 'ring#b6e05a', 'ring#ff9b70', 'ring#ffd45e'];

// ---------- Zeichnen je Bild. Ursprung ist der Gegner, Einheit ist die Figurengröße, +x zeigt vom Angreifer weg. ----------
let C, A, R; // R: sichtbarer Rand und Lage des Angreifers in diesen Einheiten
const G = 1.02; // Höhe der Standfläche
function put(name, x, y, w, a = 1, rot = 0, flip = 1, sq = 1) {
  if (a <= .004 || !(w > .004)) return;
  const im = spr(name), h = w * im.height / im.width * sq; C.globalAlpha = A * min(1, a);
  if (!rot && flip === 1) { C.drawImage(im, x - w / 2, y - h / 2, w, h); return; }
  C.save(); C.translate(x, y); if (rot) C.rotate(rot); C.scale(flip, 1); C.drawImage(im, -w / 2, -h / 2, w, h); C.restore();
}
const add = on => { C.globalCompositeOperation = on ? 'lighter' : 'source-over'; };
const glow = (x, y, r, col, a) => { add(1); put('glow' + col, x, y, r * 2, a); add(0); };
const ring = (x, y, r, col, i, a = 1, sq = 1) => { if (i > 0 && i < 1) put('ring' + col, x, y, r * 2 * (.25 + .75 * outE(i)), a * (1 - i), 0, 1, sq); };
const dim = a => { if (a > .004) { C.globalAlpha = A * a; C.fillStyle = '#0b0a24'; C.fillRect(R.l - .1, R.t - .1, R.r - R.l + .2, R.b - R.t + .2); } };
function burst(x, y, n, names, i, reach, w, seed, grav = .8, a0 = -PI / 2, spread = TAU) {
  if (i <= 0 || i >= 1) return; const e = outE(i);
  for (let k = 0; k < n; k++) {
    const an = a0 + ((k + rnd(seed + k) * .7) / n - .5) * spread, v = reach * (.45 + rnd(seed + k * 3) * .7) * (.15 + .85 * e);
    put(names[k % names.length], x + cos(an) * v, y + sin(an) * v + grav * reach * i * i, w * (.6 + rnd(seed + k * 5) * .7) * (1 - i * .35), 1 - i ** 3, rnd(seed + k * 7) * TAU + i * 6 * (rnd(seed + k) - .5));
  }
}
function band(pts, wf, fill, a, off = 0) {
  const n = pts.length - 1, L = [], Q = []; if (n < 1) return;
  for (let i = 0; i <= n; i++) {
    const p = pts[max(0, i - 1)], q = pts[min(n, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, r = wf(i / n), o = off * r;
    L.push([pts[i][0] + nx * (r + o), pts[i][1] + ny * (r + o)]); Q.push([pts[i][0] - nx * (r - o), pts[i][1] - ny * (r - o)]);
  }
  C.beginPath(); for (const [x, y] of L) C.lineTo(x, y); for (const [x, y] of Q.reverse()) C.lineTo(x, y); C.closePath(); C.globalAlpha = A * min(1, a); C.fillStyle = fill; C.fill();
}

const HIT = .62;
const SUPER = {
  super_s(p, t) {
    const end = 1 - seg(p, .92, 1), i = seg(p, HIT, .95); dim(fade(p, 0, .16, .74, .96) * .4);
    // Glas
    const mx = -R.dist * .5 - .6, my = lerp(R.t - 1.8, -1.32, backE(seg(p, 0, .2))) - outE(seg(p, .56, .72)) * (3.2 - R.t), tilt = ioE(seg(p, .2, .37)) * 1.82 - ioE(seg(p, .54, .66)) * 1.1 + sin(seg(p, 0, .24) * TAU) * .07, pour = seg(p, .27, .56), z = 3.3;
    const lip = (x, y) => [mx + x * cos(tilt) - y * sin(tilt), my + x * sin(tilt) + y * cos(tilt)];
    // Rolle
    const gx = -R.dist * .5 + .42, go = seg(p, .43, .84), rx = go < .46 ? lerp(gx, .05, (go / .46) ** 1.5) : lerp(.05, R.r + 2.2, ((go - .46) / .54) ** 1.15), rr = 1.6 * outE(seg(p, .34, .6)) * (.96 + .04 * sin(p * 40)), rolls = p > .34 && p < .845;
    // Bierteppich vom Glas bis zur Rolle
    const lay = seg(p, .33, .42) * (1 - seg(p, .84, 1)), x1 = min(rx, R.r + .5), x0 = max(gx - 1.2 * lay, R.l - .5);
    if (lay > 0) {
      C.beginPath(); C.moveTo(x0, G + .24); for (let k = 0; k <= 14; k++) { const u = k / 14; C.lineTo(lerp(x0, x1, u), G + .2 - lay * (.7 * sin(min(1, u * 1.2) * PI * .5) + sin(u * 12 - p * 34) * .06 * u)); } C.lineTo(x1, G + .24); C.closePath(); C.globalAlpha = A * lay * .94; C.fillStyle = '#f0a02c'; C.fill();
      C.globalAlpha = A * lay * .5; C.fillStyle = '#ffd978'; C.beginPath(); C.moveTo(x0, G + .1); for (let k = 0; k <= 14; k++) { const u = k / 14; C.lineTo(lerp(x0, x1, u), G + .18 - lay * (.42 * u + sin(u * 12 - p * 34 + .5) * .05 * u)); } C.lineTo(x1, G + .1); C.fill();
      const n = 13; for (let k = 0; k < n; k++) { const u = (k + .5) / n, h = min(1, .3 + u * 2); put('clump', lerp(x0, x1, u) + (rnd(k + 40) - .5) * .12, G + .06 - lay * (.12 + .42 * u) * h + sin(k * 2 + p * 22) * .04, (.56 + rnd(k) * .4) * (.4 + .6 * lay) * h, lay, 0, k % 2 ? 1 : -1); }
      for (let k = 0; k < n; k++) put('clump', lerp(x0, x1, k / n), G + .17 + rnd(k + 5) * .09, (.5 + rnd(k + 20) * .34) * min(1, .45 + k * .2), lay, 0, k % 2 ? -1 : 1);
    }
    // Strahl
    if (pour > 0 && pour < 1) {
      const [lx, ly] = lip(.9, -.84), top = seg(pour, .78, 1), len = outE(seg(pour, 0, .3)), pts = []; for (let k = 0; k <= 12; k++) { const u = lerp(top, 1, k / 12) * len; pts.push([lx + (gx - lx + .1) * sin(u * PI / 2), lerp(ly, G - .1, u ** 1.35)]); }
      const w = .34 * min(1, pour * 5), wob = q => u => w * q * (.75 + .3 * u + .07 * sin(u * 16 - p * 70)); band(pts, wob(1.12), '#b9611a', 1); band(pts, wob(1), '#ffb732', 1); band(pts, wob(.5), '#ffe48a', .95, .35);
      for (let k = 0; k < 16; k++) { const u = fract(k / 16 + p * 3), q = pts[floor(u * 12)], f = k % 2 ? 1 : -1; put(k % 3 ? 'foam' : 'clump', q[0] + f * w * (.95 + rnd(k) * .2), q[1], .2 + u * .16, .95); }
      for (let k = 0; k < 14; k++) { const u = fract(k * .37 + p * 5), an = -PI * (.12 + rnd(k) * .76); put(['foam', 'drop', 'clump'][k % 3], gx + cos(an) * u * 1.3, G - .1 + sin(an) * u * 1.25 + u * u * .9, .34 * (1 - u * .5), len * (1 - u), an); }
    }
    glow(mx, my, 2.5, '#ffc85a', fade(p, .02, .18, .5, .64) * .55);
    put('mugempty', mx, my, z, seg(pour, .05, .4), tilt); put('mugfull', mx, my, z, 1 - seg(pour, .15, .85), tilt);
    const hd = seg(pour, 0, .4), [hx, hy] = lip(hd * .3, -hd * .45); put('mughead', hx, hy + hd * hd * .9, z * (1 - hd * .45), 1 - seg(pour, .22, .4), tilt);
    const gl = fade(p, .12, .17, .19, .27); put('spark', mx - .5, my - .62, 1.3 * gl, gl, p * 6);
    // Schaumrolle samt Gischt
    if (rolls) {
      const cy = G + .12 - rr, a = 1 - seg(p, .8, .845); put('dark', rx, G + .12, rr * 2.3, .7 * a, 0, 1, .22);
      for (let k = 0; k < 12; k++) { const u = fract(k / 12 + p * 2.6), an = PI * (1.02 + rnd(k) * .5); put(k % 3 ? 'foam' : 'drop', rx + cos(an) * rr * (1 + u * .55), cy + sin(an) * rr * (1 + u * .4) + u * u * .7, .34 * (1 - u * .55), a * (1 - u)); }
      for (let k = 0; k < 16; k++) { const u = (k % 8) / 7, up = k < 8 ? 1 : .5; put('clump', rx - rr * (.45 + u * 1.5), G - rr * 1.35 * (1 - u) ** 1.5 * up - .1 + sin(k + p * 26) * .03, rr * (.72 - u * .3), a * seg(p, .4, .46), -.5 * (1 - u), k % 2 ? 1 : -1); }
      put('roll', rx, cy, rr * 2.12, a, (rx - gx) / max(rr, .3) + p * 3); put('rollshade', rx, cy, rr * 2.15, a);
      for (let k = 0; k < 9; k++) { const an = -1.25 + k * .2, w = 1 + .06 * sin(k * 2 + p * 30); put('clump', rx + cos(an) * rr * w, cy + sin(an) * rr * w, rr * (.34 + rnd(k) * .16), a, an + 1.4); }
      for (let k = 0; k < 7; k++) put('clump', rx + (k - 3.8) * rr * .27, G + .1 - rnd(k) * .1, rr * .46, a, 0, k % 2 ? 1 : -1);
      for (let k = 0; k < 14; k++) { const u = fract(k * .29 + p * 3.1); put(['drop', 'foam', 'bubble'][k % 3], rx + rr * (.7 + u * .9), G - rr * (1.1 + rnd(k) * .8) * sin(u * PI * .85) * .95, .3 * (1 - u * .4), a * (1 - u) * seg(p, .44, .5), .8 * u); }
    }
    // Einschlag und Schaumkrone
    if (i > 0) {
      ring(0, 0, 3, '#8fd3ff', i); burst(0, -.1, 22, ['foam', 'drop', 'clump', 'drop', 'bubble'], seg(i, 0, .85), 2.7, .44, 91, .7, -PI / 2, PI * 1.5);
      const m = seg(p, .66, .76), k1 = (1 + .05 * sin(p * 30)) * end; for (let k = 0; k < 13; k++) { const o = (k % 7 - 3) / 3, row = k > 6; put('clump', o * (row ? 1 : 1.32), G - (row ? .34 : -.02) - (1 - o * o) * .1 + (1 - end) * .3, (.78 + rnd(k) * .24) * backE(seg(m, abs(o) * .3, abs(o) * .3 + .7)) * k1, end, 0, k % 2 ? 1 : -1); }
      const cr = seg(p, .74, .86); put('clump', 0, -.72 - backE(cr) * .1, 1.25 * backE(cr), end); put('crown', 0, lerp(-2.3, -1.08, backE(cr)) + sin(p * 22) * .02, 1.55 * min(1, cr * 3), end * min(1, cr * 4), (1 - cr) * -.5);
      for (let k = 0; k < 18; k++) { const u = seg(p, .66 + rnd(k) * .16, .9 + rnd(k + 9) * .14); put('bubble', (rnd(k + 30) - .5) * 3 + sin(u * 7 + k) * .12, G - .3 - u * 2.7, .16 + rnd(k + 60) * .3, sin(u * PI) * .95 * end); }
    }
  },

  super_h(p, t) {
    const end = 1 - seg(p, .9, 1), i = seg(p, HIT, .95), ay = R.ay, ax = -R.dist; dim(fade(p, 0, .16, .74, .96) * .34);
    // Heilglühen beim Angreifer
    const heal = fade(p, .04, .3, .78, 1); glow(ax, ay, 1.75 + sin(p * 9) * .08, '#a8f070', heal * .6); put('ring#b6e05a', ax, ay + G, 2.3, heal * .6, 0, 1, .26);
    for (let k = 0; k < 12; k++) { const u = fract(k / 12 + p * 1.3), an = k * 2.4 + u * 3; put(k % 3 ? 'gold' : 'plus', ax + cos(an) * 1.02, ay + G - u * 2.2 + sin(an) * .16, .23 + rnd(k) * .07, heal * sin(u * PI) * .95, k % 3 ? an : 0); }
    // Ranken: Krümmung wächst zur Spitze, dadurch entrollen sie sich beim Wachsen
    const whip = sin(seg(p, HIT, .84) * PI) * .3, wilt = seg(p, .84, 1);
    const vine = (x, lean, curl, L, th, d0, seed) => {
      const g = outE(seg(p, d0, d0 + .36)) * (1 - wilt); if (g < .03) return; const n = 30, ds = L * g / n, pts = [[x, G + .16]]; let an = -PI / 2 + lean + sign(lean) * whip + sin(p * 11 + seed) * .025, px = x, py = G + .16;
      for (let k = 0; k < n; k++) { const u = k / n; an += curl * (.25 + 6.6 * u ** 4) / n * (1.7 - .7 * g); px += cos(an) * ds; py += sin(an) * ds; pts.push([px, py]); }
      const f = q => u => th * q * (1.05 - u * .86) * (.45 + .55 * g) * min(1, .3 + u * 9); band(pts, f(1.22), '#23491a', 1); band(pts, f(1), '#6fa830', 1); band(pts, f(.36), '#d0f07c', .95, -1.1);
      for (const f of [-1, 1]) put('leaf', x + f * .15, G + .1, th * 3 * g, 1, f * 1.15);
      for (let k = 0; k < 8; k++) { const u = .1 + k * .1, q = pts[floor(u * n)], nq = pts[floor(u * n) + 1], ta = Math.atan2(nq[1] - q[1], nq[0] - q[0]), f2 = (k + seed) % 2 ? 1 : -1, w = (.62 - u * .32) * th / .16 * backE(seg(g, u * .8, u * .8 + .25)), oa = ta + f2 * PI / 2; if (k % 4 === 2) put('minihop', q[0] + cos(oa) * w * .3, q[1] + w * .46, w * .62, 1, sin(p * 13 + k) * .12); else put('leaf', q[0] + cos(oa) * w * .44, q[1] + sin(oa) * w * .44, w, 1, oa + PI / 2 + f2 * .3 + sin(p * 12 + k) * .08); }
    };
    C.save(); put('dust', 0, G + .1, 4.4 * seg(p, .05, .3), fade(p, .05, .2, .4, .6) * .8, 0, 1, .3);
    vine(-1.02, -.2, 2.1, 3.5, .15, .12, 1); vine(1.05, .2, -2.1, 3.6, .15, .16, 2); vine(-.45, -.36, 2.5, 3, .11, .2, 3); vine(.5, .34, -2.5, 3, .11, .22, 4);
    // Dolde
    const q = seg(p, .36, HIT), land = seg(p, HIT, .74), sqz = land > 0 && land < 1 ? sin(land * PI * 2.5) * (1 - land) * .2 : 0, brk = seg(p, .8, .93), hw = 2.35, hh = hw * 1.45;
    if (q > 0) {
      const y = lerp(R.t - 2.2, G + .1 - hh * .47, q ** 1.9), fl = 1 + q * .03 * (land ? 0 : 1); put('dark', 0, G + .1, 3.4 * q, q * .95 * (1 - brk), 0, 1, .24);
      if (q < 1) for (let k = 0; k < 6; k++) { const o = (k - 2.5) / 2.5, x = o * hw * .46, l = .8 + rnd(k) * 1.1; band([[x, y - .9 - l], [x, y - .9]], u => .035 * u, '#f0ffb8', .6 * q); }
      if (brk < 1) { glow(0, y, 2.2, '#a8f070', .28 * q * (1 - brk)); put('hop', 0, y + hh * .5 * max(0, sqz) * .8, hw * fl * (1 + sqz * .7), 1 - brk ** 2, lerp(-.3, .05, q) + sqz * .12, 1, 1 - sqz); }
    }
    // vordere Ranken
    vine(-1.5, -.42, 2.9, 3.3, .17, .06, 5); vine(1.52, .42, -2.9, 3.3, .17, .1, 6); C.restore();
    if (i > 0) {
      ring(0, G - .1, 3.1, '#b6e05a', i, 1, .5); ring(0, 0, 2.9, '#b6e05a', seg(i, .05, 1), .8);
      for (let k = 0; k < 12; k++) { const o = (k - 5.5) / 5.5; put('dust', o * (1 + outE(i) * 1.8), G + .02 - (.1 + rnd(k) * .35) * (1 + i), 1.15 + i, (1 - i) * .95); }
      burst(0, .2, 26, ['leafs', 'gold', 'leafs', 'minihop'], i, 2.9, .44, 141, .45, -PI / 2, PI * 1.35);
      burst(0, -.5, 18, ['leafs', 'gold'], seg(p, .8, 1), 2, .4, 171, .4);
    }
    // Blätterregen über die ganze Bühne
    const rain = fade(p, .26, .46, .86, 1), W = R.r - R.l; for (let k = 0; k < 44; k++) { const u = fract(rnd(k) + p * (1 + rnd(k + 50) * .5)), sw = sin(p * 9 + k * 2); put(k % 5 < 3 ? 'gold' : 'leafs', R.l + fract(rnd(k + 9) + u * .06) * W + sw * .16, lerp(R.t - .3, G + .5, u), .2 + rnd(k + 70) * .2, rain * min(1, (1 - u) * 5), k + sw * .8 + p * 4, .55 + .45 * abs(cos(p * 10 + k))); }
  },

  super_f(p, t) {
    const i = seg(p, HIT, .98), ax = -R.dist, ay = R.ay, sx = ax + .8, sy = ay - .8; dim(fade(p, 0, .16, .8, 1) * .42);
    const apex = clamp(-R.t - .7, 1.7, 3), fly = seg(p, .2, HIT), pos = u => { const e = u ** 1.15; return [lerp(sx, 0, e), lerp(sy, .1, e) - 4 * e * (1 - e) * (apex - .55)]; };
    const flameAt = (x, y, w, a, rot, k) => put('flame', x, y, w, a, rot + sin(p * 60 + k * 2.1) * .07, k % 2 ? 1 : -1, 1 + .1 * sin(p * 74 + k));
    if (p < HIT) {
      const up = backE(seg(p, .02, .18)), [x, y] = pos(fly), rot = fly ? ioE(fly) * TAU + .3 * fly : sin(p * 60) * .06 * seg(p, .1, .2), z = 1.3 * up;
      if (fly > 0) {
        for (let k = 15; k > 0; k--) { const u = fly - k * .03; if (u <= 0) continue; const [qx, qy] = pos(u), [nx, ny] = pos(u + .01), an = Math.atan2(ny - qy, nx - qx), sm = k > 10; put(sm ? 'smoke' : 'flame', qx + (rnd(k) - .5) * .16, qy + (rnd(k + 4) - .5) * .16 - k * .01, (1.12 - k * .055) * (sm ? 1.7 : 1), 1 - k / 17, an - PI / 2 + sin(p * 50 + k) * .16, k % 2 ? 1 : -1); }
        add(1); for (let k = 0; k < 12; k++) { const u = fly - k * .028; if (u <= 0) continue; const [qx, qy] = pos(u); put('fire', qx, qy, 1.15 - k * .06, .5 * (1 - k / 12)); } add(0);
        add(1); for (let k = 0; k < 22; k++) { const l = k * .03 + .02 * fract(p * 9 + k * .3), u = fly - l; if (u <= 0) continue; const [qx, qy] = pos(u); put('ember', qx + (rnd(k + 60) - .5) * .8, qy + (rnd(k + 80) - .3) * .8 + l * l * 3, .22 - k * .005, 1 - k / 24); } add(0);
      }
      glow(x, y, 2 * z, '#ff6a2a', .6); C.save(); C.translate(x, y); C.rotate(rot); C.scale(z, z); const lit = seg(p, .08, .2);
      if (lit > 0) { const sway = fly ? -.5 * (1 - abs(fly - .5)) : 0; for (let k = 0; k < 3; k++) flameAt((k - 1) * .22, k === 1 ? -.66 : -.5, (k === 1 ? .86 : .56) * lit, 1, sway + (k - 1) * .16, k); }
      put('shot', 0, 0, 1.02); C.restore(); const gl = fade(p, .06, .11, .13, .2); put('spark', x - .3, y - .3, gl, gl, p * 5);
      put('dark', 0, G + .1, 2.2 * fly, fly * .7, 0, 1, .24); return;
    }
    // Feuersäule: steigt, steht, sinkt in sich zusammen
    const rise = outE(seg(p, HIT, .72)), fall = seg(p, .83, 1), pw = rise * (1 - fall * .75), a = 1 - seg(p, .9, 1), H = min(G - R.t + .4, 5.2) * rise * (1 - fall * .6), W = (u) => pw * (.62 + .22 * (1 - u) ** 3 + .1 * sin(u * 9 - p * 40));
    glow(0, -.4, 3.8, '#ff6a2a', .55 * a * pw); put('dark', 0, G + .12, 3.4, .5 * a, 0, 1, .22);
    for (let k = 0; k < 12; k++) { const u = fract(k / 12 + p * 1.6), f = k % 2 ? 1 : -1; put('smoke', f * (W(u) + .25 + rnd(k) * .3), G - u * H * 1.02, .9 + u * .9, sin(u * PI) * .75 * a); }
    // Von oben nach unten zeichnen, damit die Spitzen vor den Flammen darüber liegen.
    const N = 46, run = p * 2.4 * N, base = floor(run); for (let j = N - 1; j >= 0; j--) { const u = (j + run - base) / N, k = ((j - base) % N + N) % N, f = k % 3 - 1, x = (f * .66 + (rnd(k) - .5) * .8) * W(u); flameAt(x, G - .3 - u * H, (1.12 - u * .3 + rnd(k + 7) * .25) * (.35 + .65 * pw), a * min(1, (1 - u) * 5) * min(1, u * 10 + .2), f * .2 * (1 - u), k); }
    add(1); put('column', 0, G + .15 - H * .5, 2.5 * pw, .5 * a, 0, 1, H * 1.12 / max(.1, 2.5 * pw)); for (let k = 0; k < 16; k++) { const u = fract(k / 16 + p * 3), o = rnd(k * 7) * 2 - 1; put('fire', o * W(u) * .55, G - u * H, .85 * pw, .4 * a * (1 - u)); } add(0);
    // Flammenring am Boden
    const sp = outE(seg(p, HIT, .8)); for (let k = 0; k < 15; k++) { const o = (k - 7) / 7, x = o * (.6 + sp * 1.5); flameAt(x, G - .26 + (1 - abs(o)) * .16, (.92 - abs(o) * .4) * (.5 + .5 * sp) * (1 - fall * .55), a, o * .28, k + 50); }
    // Funkenspirale, Splitter und Glut
    add(1); for (let k = 0; k < 34; k++) { const u = fract(k / 34 + p * 1.25), an = k * 1.9 + u * 9 + p * 8, r = 1.05 + u * .45; put('ember', cos(an) * r * (.4 + .6 * pw), G - u * H * 1.05 + sin(an) * .14, .2 + rnd(k) * .12, a * (sin(an) > -.3 ? 1 : .35) * min(1, (1 - u) * 4)); }
    for (let k = 0; k < 30; k++) { const an = -PI / 2 + (rnd(k) - .5) * 2.6, v = 1.6 + rnd(k + 30) * 2.6, e = outE(i); put('ember', cos(an) * v * e, -.1 + sin(an) * v * e + i * i * 3 * (.4 + rnd(k + 9)), (.17 + rnd(k + 3) * .17) * (1 - i * .4), 1 - i ** 4); } add(0);
    ring(0, 0, 3.1, '#ff9b70', i); ring(0, G, 2.9, '#ff9b70', seg(i, .08, .9), .9, .3);
    burst(0, 0, 16, ['shard'], seg(p, HIT, .86), 2.5, .36, 211, .7); burst(0, -.1, 10, ['drop'], seg(p, HIT, .82), 2.1, .4, 231, .6);
    const fl = seg(p, HIT, .7); put('flash', 0, 0, 2.7 * (.5 + .5 * outE(fl)), 1 - fl * fl, fl * .3);
  },
};
const sign = v => v < 0 ? -1 : 1;

function guarded(c, fn) {
  const old = [C, A]; c.save(); C = c; A = c.globalAlpha; c.globalCompositeOperation = 'source-over'; c.lineCap = c.lineJoin = 'round'; c.setLineDash([]); c.shadowBlur = 0; c.filter = 'none';
  try { fn(); } finally { c.restore(); [C, A] = old; }
}
const move0 = FX.move, arena0 = FX.arena;
FX.move = (c, id, p, a, b, size, t, big) => {
  if (!Object.hasOwn(SUPER, id)) return move0(c, id, p, a, b, size, t, big);
  if (!a || !b || !ok(p, a[0], a[1], b[0], b[1], size) || p <= 0 || p >= 1 || size < 2) return;
  const s = size * 1.05, d = b[0] < a[0] ? -1 : 1, m = c.getTransform(), kx = m.a || 1, ky = m.d || 1, vx = -m.e / kx, vy = -m.f / ky, e0 = (vx - b[0]) * d / s, e1 = (vx + c.canvas.width / kx - b[0]) * d / s;
  R = { l:min(e0, e1), r:max(e0, e1), t:(vy - b[1]) / s, b:(vy + c.canvas.height / ky - b[1]) / s, dist:max(2, abs(b[0] - a[0]) / s), ay:(a[1] - b[1]) / s };
  guarded(c, () => { c.translate(b[0], b[1]); c.scale(d * s, s); SUPER[id](p, +t || 0); });
};
// Sprites einzeln je Bild vorbereiten, damit der erste Einsatz nicht ruckelt.
FX.arena = (...q) => { arena0(...q); if (warm.length) spr(warm.pop()); };
FX.combo = (c, x, y, size, p) => {
  if (!ok(x, y, size, p) || p <= 0 || p >= 1 || size < 2) return;
  guarded(c, () => {
    c.translate(x, y); c.scale(size, size); const e = outE(p), f = 1 - p * p;
    glow(0, 0, 1.15, '#ffc85a', (1 - p) * .7); ring(0, 0, 1.25, '#ffd45e', p); ring(0, 0, .85, '#ffd45e', seg(p, .12, .9), .8);
    put('flash', 0, 0, 1.5 * (.35 + .65 * backE(seg(p, 0, .3))) * (1 - seg(p, .5, 1) * .4), 1 - seg(p, .35, .8), -.2 + p * .5);
    for (let k = 0; k < 8; k++) { const an = k / 8 * TAU + .39, r = .5 + e * .75; put('spark', cos(an) * r, sin(an) * r, .34 * f, f, p * 3); }
    burst(0, 0, 9, ['cap'], p, 1.25, .3, 401, .5);
  });
};
})();
