/* Kampfbühnen und Attacken-Animationen. Exportiert window.FX. */
(() => {
'use strict';
const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, min, max, abs, floor, round, hypot } = Math;
const SCHAUM = '#8fd3ff', HOPFEN = '#b6e05a', SCHNAPS = '#ff9b70', GOLD = '#ffd45e', INK = '#0b0a24';

const rnd = k => { const v = sin(k * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
const clamp = (v, a, b) => max(a, min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const fract = v => v - floor(v);
const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
const fade = (p, a, b, x, y) => seg(p, a, b) * (1 - seg(p, x, y));
const outE = k => 1 - (1 - k) ** 3, inE = k => k * k, ioE = k => k * k * (3 - 2 * k);
const backE = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => round(lerp(v, q[i], k)).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const lighter = (h, k) => mixc(h, '#ffffff', k), darker = (h, k) => mixc(h, INK, k);

function canvas(w, h, scale = 1) {
  const cv = document.createElement('canvas');
  cv.width = max(1, Math.ceil(w * scale)); cv.height = max(1, Math.ceil(h * scale));
  const g = cv.getContext('2d'); g.scale(scale, scale); g.lineCap = g.lineJoin = 'round'; return [cv, g];
}

// ---------- Zeichenhelfer zum Vorrendern ----------
const stops = (g, cols) => { cols.forEach((s, i) => Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (cols.length - 1), s)); return g; };
const vg = (g, a, b, ...cols) => stops(g.createLinearGradient(0, a, 0, b), cols);
const hg = (g, a, b, ...cols) => stops(g.createLinearGradient(a, 0, b, 0), cols);
const rg = (g, x, y, r, ...cols) => stops(g.createRadialGradient(x, y, 0, x, y, r), cols);
const ell = (g, x, y, rx, ry, f, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, max(0, rx), max(0, ry), rot, 0, TAU); g.fill(); };
const box = (g, x, y, w, h, r, f) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const poly = (g, pts, f) => { g.fillStyle = f; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); };
const line = (g, x0, y0, x1, y1, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const path = d => new Path2D(d);
const strk = (g, p, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.stroke(p); };
const fil = (g, p, f) => { g.fillStyle = f; g.fill(p); };
function ball(g, x, y, r) {
  const f = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r);
  f.addColorStop(0, '#ffffff'); f.addColorStop(.6, '#fdf6e6'); f.addColorStop(.88, '#dfe6f0'); f.addColorStop(1, '#a9c2dc');
  ell(g, x, y, r, r, f);
}
function starPath(g, x, y, r, n, inner, rot = -PI / 2, jit = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * inner : r * (1 - jit * rnd(i * 3.7 + n)), a = rot + i / n * PI; g.lineTo(x + cos(a) * q, y + sin(a) * q); }
  g.closePath();
}

// ---------- Sprites, Ursprung in der Mitte ----------
const MUG = path('M-44 -50 L44 -50 L40 62 Q0 74 -40 62 Z'), HANDLE = path('M42 -30 C88 -34 88 34 40 30');
const LEAF = path('M0 58 C-6 40 -20 34 -52 36 C-46 24 -50 14 -60 4 C-44 4 -36 -4 -38 -22 C-26 -18 -16 -26 0 -60 C16 -26 26 -18 38 -22 C36 -4 44 4 60 4 C50 14 46 24 52 36 C20 34 6 40 0 58 Z');
const FLAME = path('M0 70 C-34 70 -46 44 -40 18 C-36 -2 -20 -10 -22 -34 C-10 -28 -4 -18 -4 -8 C6 -24 8 -48 -2 -70 C28 -52 32 -22 30 -8 C36 -14 36 -22 36 -28 C48 -8 46 18 42 34 C36 58 22 70 0 70 Z');
const FLAME_IN = path('M0 66 C-20 66 -28 48 -22 30 C-18 18 -8 14 -8 -4 C4 4 8 -4 6 -18 C22 -4 26 18 24 36 C22 54 14 66 0 66 Z');
const Z_SHAPE = path('M-34 -38 L36 -38 L36 -20 L-6 20 L36 20 L36 40 L-38 40 L-38 22 L4 -18 L-34 -18 Z');
const MOON = path('M22 -62 C-30 -62 -62 -26 -58 14 C-54 50 -18 70 18 62 C40 58 56 42 60 26 C36 40 6 34 -8 8 C-20 -16 -8 -46 22 -62 Z');
const UP = path('M0 -56 L46 -4 L20 -4 L20 48 Q0 56 -20 48 L-20 -4 L-46 -4 Z');
const SHIELD = path('M0 -78 C24 -64 46 -60 66 -60 C70 10 46 56 0 82 C-46 56 -70 10 -66 -60 C-46 -60 -24 -64 0 -78 Z');
const WAVE = path('M-256 188 C-130 184 -120 -110 60 -146 C160 -166 246 -100 232 6 C204 -50 146 -62 110 -22 C70 24 96 140 256 180 L256 192 L-256 192 Z');
const DRAGON = path('M-116 66 C-126 10 -96 -44 -40 -58 L-62 -104 C-30 -98 -4 -82 8 -62 L10 -96 C34 -84 46 -66 48 -46 C78 -44 104 -34 120 -14 C128 -4 122 6 110 6 L50 8 C38 12 34 20 38 28 L104 40 C108 56 92 68 70 68 C40 70 20 62 6 78 C-20 104 -80 112 -116 66 Z');
const PANP = path('M-96 -10 C-92 34 92 34 96 -10 Z');

function mug(g) {
  strk(g, HANDLE, 17, '#5b87a8'); strk(g, HANDLE, 12, '#d8f1fa');
  fil(g, MUG, hg(g, -44, 44, '#ffdf7d', '#ffb937', '#d97f1c')); g.save(); g.clip(MUG);
  g.fillStyle = 'rgba(255,248,214,.5)'; for (const x of [-32, -8, 16]) g.fillRect(x, -40, 9, 110);
  g.fillStyle = 'rgba(120,52,8,.28)'; g.fillRect(26, -50, 20, 124); g.restore();
  strk(g, MUG, 5, '#e6f7fc'); line(g, -36, 62, 36, 62, 5, 'rgba(90,130,170,.6)');
  for (const [x, y, r] of [[-40, -46, 17], [40, -48, 16], [-20, -58, 21], [20, -58, 20], [0, -66, 20], [-42, -26, 10], [34, -34, 9]]) ball(g, x, y, r);
}
function cone(g) {
  ell(g, 0, 4, 40, 58, '#4d7a1f'); line(g, 0, -54, 6, -76, 7, '#5f8a2a');
  const rows = [[56, 1, 0], [40, 2, 17], [22, 3, 19], [2, 3, 21], [-18, 3, 20], [-36, 2, 17], [-50, 1, 0]];
  for (const [y, n, sp] of rows) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * sp * (n === 3 ? 1.15 : 1.35), k = (y + 50) / 110;
    g.beginPath(); g.moveTo(x - 15, y - 16); g.quadraticCurveTo(x - 20, y + 8, x, y + 20); g.quadraticCurveTo(x + 20, y + 8, x + 15, y - 16); g.quadraticCurveTo(x, y - 26, x - 15, y - 16);
    g.fillStyle = vg(g, y - 20, y + 20, mixc('#a5cf4b', '#7fae33', k), mixc('#e2f796', '#bfe062', k)); g.fill();
    g.lineWidth = 2.2; g.strokeStyle = 'rgba(64,104,22,.75)'; g.stroke(); line(g, x, y - 12, x, y + 11, 1.6, 'rgba(255,255,220,.5)');
  }
  ell(g, -16, -22, 7, 20, 'rgba(255,255,235,.38)', .25);
}
function foamLine(g, pts, r, seed) {
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 3; k++) {
    const u = k / 3, j = i * 3 + k; ball(g, lerp(pts[i][0], pts[i + 1][0], u) + (rnd(seed + j) - .5) * r * .5, lerp(pts[i][1], pts[i + 1][1], u) + (rnd(seed + j + 50) - .5) * r * .5, r * (.62 + rnd(seed + j + 90) * .5));
  }
}
function waveS(g, top, midc, low) {
  fil(g, WAVE, vg(g, -150, 190, top, [.35, midc], [1, low])); g.save(); g.clip(WAVE);
  for (let i = 0; i < 9; i++) {
    g.beginPath(); g.moveTo(-250 + i * 26, 192); g.bezierCurveTo(-110 + i * 22, 180 - i * 4, -90 + i * 20, -80 + i * 16, 60 + i * 9, -128 + i * 14);
    g.lineWidth = 5 + rnd(i) * 7; g.strokeStyle = i % 2 ? rgba(lighter(top, .5), .42) : rgba(darker(low, .15), .3); g.stroke();
  }
  g.beginPath(); g.moveTo(232, 6); g.bezierCurveTo(204, -50, 146, -62, 110, -22); g.bezierCurveTo(70, 24, 96, 140, 256, 180); g.lineWidth = 34; g.strokeStyle = rgba(darker(low, .3), .4); g.stroke(); g.restore();
  foamLine(g, [[-160, 100], [-120, 28], [-70, -50], [-10, -110]], 13, 3);
  foamLine(g, [[-20, -114], [60, -146], [130, -148], [190, -112], [226, -60], [234, 4]], 25, 9);
  foamLine(g, [[-250, 182], [-160, 180], [-60, 182], [40, 180], [140, 176], [244, 180]], 17, 21);
}
const SP = {
  foam:[96, 96, g => ball(g, 0, 0, 44)],
  clump:[160, 128, g => { for (const [x, y, r] of [[-46, 18, 28], [46, 20, 28], [-20, -14, 34], [24, -12, 32], [0, 24, 34], [62, 34, 14], [-64, 36, 13]]) ball(g, x, y, r); }],
  drop:[128, 72, g => { const d = path('M54 0 C54 26 14 34 -10 18 C-28 8 -44 4 -58 0 C-44 -4 -28 -8 -10 -18 C14 -34 54 -26 54 0 Z'); fil(g, d, vg(g, -28, 28, '#fff0b0', '#ffc446', '#d9801c')); strk(g, d, 2.5, 'rgba(130,64,10,.5)'); ell(g, 20, -10, 14, 5, 'rgba(255,255,255,.85)', .2); }],
  rain:[24, 72, g => { fil(g, path('M0 -32 C2 -10 9 4 9 16 C9 32 -9 32 -9 16 C-9 4 -2 -10 0 -32 Z'), vg(g, -30, 30, '#e8f6ff', '#6db3ee')); }],
  bubble:[96, 96, g => { ell(g, 0, 0, 43, 43, rg(g, 0, 0, 43, 'rgba(255,240,190,.06)', [.72, 'rgba(255,226,140,.24)'], [.93, 'rgba(255,240,200,.85)'], [1, 'rgba(255,255,255,.5)'])); ell(g, -15, -18, 11, 7, 'rgba(255,255,255,.95)', -.7); ell(g, 17, 19, 5, 4, 'rgba(255,255,255,.55)'); }],
  mug:[184, 176, mug],
  cone:[128, 168, cone],
  leaf:[136, 136, g => { fil(g, LEAF, vg(g, -60, 58, '#c9ee72', '#7fb436', '#3f7a26')); strk(g, LEAF, 3, 'rgba(38,78,20,.7)'); for (const [x, y] of [[0, -46], [-46, 8], [46, 8], [-34, 32], [34, 32]]) line(g, 0, 40, x, y, 2.6, 'rgba(234,255,180,.65)'); }],
  seed:[72, 96, g => { const d = path('M0 -40 C26 -12 28 30 0 40 C-28 30 -26 -12 0 -40 Z'); fil(g, d, hg(g, -26, 26, '#f7e6a4', '#b98a3a', '#6a4418')); strk(g, d, 3, 'rgba(60,34,8,.6)'); ell(g, -8, 0, 4, 16, 'rgba(255,255,255,.55)', .15); fil(g, path('M0 -36 C4 -50 18 -50 24 -44 C16 -34 8 -34 0 -36 Z'), '#a9da4e'); }],
  flame:[112, 160, g => { fil(g, FLAME, vg(g, -70, 70, 'rgba(226,40,40,.75)', '#f4502c', '#ff8a2e')); strk(g, FLAME, 3, 'rgba(255,170,80,.6)'); fil(g, FLAME_IN, vg(g, -20, 66, '#ffb13c', '#ffe066', '#fffbe0')); }],
  fire:[128, 128, g => { g.fillStyle = rg(g, 0, 0, 64, 'rgba(255,246,196,1)', [.22, 'rgba(255,204,84,.9)'], [.5, 'rgba(255,112,36,.52)'], [.78, 'rgba(204,34,44,.18)'], [1, 'rgba(150,10,50,0)']); g.fillRect(-64, -64, 128, 128); }],
  smoke:[128, 128, g => { g.fillStyle = rg(g, 0, 0, 64, 'rgba(74,58,92,.75)', [.55, 'rgba(60,48,84,.4)'], [1, 'rgba(50,40,80,0)']); g.fillRect(-64, -64, 128, 128); }],
  dust:[128, 128, g => { g.fillStyle = rg(g, 0, 0, 64, 'rgba(234,250,190,.85)', [.55, 'rgba(184,216,110,.42)'], [1, 'rgba(140,180,70,0)']); g.fillRect(-64, -64, 128, 128); }],
  star:[128, 128, g => { starPath(g, 0, 3, 48, 5, .5); g.lineWidth = 20; g.strokeStyle = '#b8620f'; g.stroke(); g.lineWidth = 12; g.strokeStyle = g.fillStyle = vg(g, -50, 50, '#fff3a6', '#ffcb3d', '#f59a22'); g.stroke(); g.fill(); ell(g, -12, -16, 9, 6, 'rgba(255,255,255,.9)', -.6); }],
  spark:[128, 128, g => { g.fillStyle = rg(g, 0, 0, 40, 'rgba(255,255,255,.7)', 'rgba(255,255,255,0)'); g.fillRect(-64, -64, 128, 128); starPath(g, 0, 0, 62, 4, .13); g.fillStyle = '#ffffff'; g.fill(); }],
  z:[104, 104, g => { strk(g, Z_SHAPE, 16, '#3d3a8c'); fil(g, Z_SHAPE, vg(g, -38, 40, '#ffffff', '#b9d4ff')); strk(g, Z_SHAPE, 5, '#f4f8ff'); }],
  moon:[144, 144, g => { fil(g, MOON, vg(g, -62, 64, '#fffbd8', '#ffdf7a', '#f0a63c')); strk(g, MOON, 4, 'rgba(255,255,240,.8)'); ell(g, -36, -4, 7, 9, 'rgba(214,142,40,.4)'); ell(g, -20, 30, 9, 7, 'rgba(214,142,40,.4)'); ell(g, -26, -30, 5, 5, 'rgba(214,142,40,.35)'); g.lineWidth = 4; g.strokeStyle = '#8a4b16'; g.beginPath(); g.arc(-22, 6, 7, .3, PI - .3); g.stroke(); }],
  plus:[96, 96, g => { const p = path('M-14 -38 L14 -38 L14 -14 L38 -14 L38 14 L14 14 L14 38 L-14 38 L-14 14 L-38 14 L-38 -14 L-14 -14 Z'); strk(g, p, 14, '#1c7a55'); fil(g, p, vg(g, -38, 38, '#eafff0', '#6ff0b0')); strk(g, p, 5, '#d9ffe8'); }],
  crown:[200, 152, g => {
    const p = path('M-70 48 L-84 -26 L-40 8 L0 -54 L40 8 L84 -26 L70 48 Q0 66 -70 48 Z'); strk(g, p, 9, '#a45f10'); fil(g, p, vg(g, -54, 60, '#fff0a0', '#ffc63a', '#e08a1c'));
    foamLine(g, [[-72, 40], [-84, -22], [-42, 10], [0, -48], [42, 10], [84, -22], [72, 40]], 14, 5); foamLine(g, [[-76, 52], [-26, 58], [26, 58], [82, 50]], 18, 31); ell(g, 0, 18, 12, 15, '#8fd3ff'); ell(g, -4, 12, 4, 5, '#ffffff');
  }],
  mega:[184, 144, g => {
    const h = path('M-30 -24 L66 -58 L66 58 L-30 24 Z'); line(g, -26, 26, -14, 60, 18, '#5b2a7a'); fil(g, h, vg(g, -58, 58, '#ffb199', '#ff6a5c', '#b52c56')); strk(g, h, 4, 'rgba(110,16,60,.6)');
    box(g, -60, -26, 34, 52, 12, vg(g, -26, 26, '#fff3cf', '#e9b85c')); ell(g, 66, 0, 17, 60, '#8c2250'); ell(g, 68, 0, 12, 52, '#ffd9a0'); ell(g, 70, 0, 7, 30, '#7a1d48'); line(g, -14, -20, 48, -42, 7, 'rgba(255,255,255,.55)');
  }],
  pom:[144, 144, g => { for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 24 + rnd(i) * 40; line(g, cos(a) * 6, sin(a) * 6, cos(a) * r, sin(a) * r, 10, ['#d9942a', '#ffcf4d', '#fff0a6', '#ff7f6e'][(i * 7 + (i >> 2)) % 4]); } ell(g, 0, 0, 16, 16, '#fff6cf'); }],
  up:[112, 128, g => { strk(g, UP, 14, '#a45f10'); fil(g, UP, vg(g, -56, 50, '#fffbd0', '#ffcf45', '#f0901f')); strk(g, UP, 4, '#fff0a0'); }],
  down:[112, 128, g => { g.rotate(PI); strk(g, UP, 14, '#2c3358'); fil(g, UP, vg(g, -56, 50, '#7486b8', '#c3d0ec')); strk(g, UP, 4, '#dfe8fb'); }],
  mouth:[176, 136, g => {
    const m = path('M-74 -40 Q0 -58 74 -40 Q78 52 0 58 Q-78 52 -74 -40 Z'); strk(g, m, 16, '#fff6e6'); fil(g, m, '#7a1340'); g.save(); g.clip(m); ell(g, 0, 56, 44, 34, vg(g, 24, 70, '#ff9aa5', '#e8546f')); box(g, -62, -62, 124, 36, 12, '#fffdf5');
    for (const x of [-36, -12, 12, 36]) line(g, x, -52, x, -28, 2.5, 'rgba(160,140,170,.5)'); g.restore(); strk(g, m, 5, '#4d0a2b');
  }],
  shell:[152, 144, g => {
    const p = path('M0 62 C-30 60 -70 14 -66 -14 C-62 -30 -52 -30 -48 -38 C-40 -54 -28 -48 -20 -58 C-10 -68 10 -68 20 -58 C28 -48 40 -54 48 -38 C52 -30 62 -30 66 -14 C70 14 30 60 0 62 Z');
    box(g, -26, 48, 52, 20, 8, '#c25a78'); fil(g, p, rg(g, 0, 60, 128, '#ffe9d2', '#ffb7a0', '#ff8f9c', '#d9588a')); strk(g, p, 5, '#8c2f5e'); for (const [x, y] of [[-52, -20], [-28, -40], [0, -48], [28, -40], [52, -20]]) { line(g, x * .12, 50, x, y, 6, 'rgba(170,52,98,.42)'); line(g, x * .12 - 2, 48, x - 5, y, 2.5, 'rgba(255,255,255,.6)'); }
  }],
  nut:[136, 144, g => {
    const b = path('M0 -58 C40 -50 60 -10 48 24 C38 52 14 62 0 66 C-14 62 -38 52 -48 24 C-60 -10 -40 -50 0 -58 Z'); fil(g, b, rg(g, -14, -14, 82, '#f3c07a', '#c77f3c', '#7a4219')); strk(g, b, 4, '#5a2c10');
    for (const x of [-28, -10, 12, 30]) { g.beginPath(); g.moveTo(x * .4, 58); g.quadraticCurveTo(x * 1.7, 4, x * .8, -44); g.lineWidth = 3; g.strokeStyle = 'rgba(90,44,14,.4)'; g.stroke(); }
    const cap = path('M-46 -20 C-44 -58 -20 -66 0 -66 C20 -66 44 -58 46 -20 C36 -10 28 -24 20 -14 C12 -6 6 -20 0 -12 C-6 -6 -12 -22 -22 -13 C-30 -8 -36 -20 -46 -20 Z'); fil(g, cap, vg(g, -66, -10, '#e4c98c', '#a9824a')); strk(g, cap, 4, '#5a2c10'); ell(g, -22, 6, 7, 14, 'rgba(255,255,255,.5)', .3);
  }],
  pan:[320, 80, g => {
    line(g, 90, -8, 150, -20, 15, '#3a2230'); line(g, 100, -13, 148, -23, 4, '#8a5a50'); fil(g, PANP, vg(g, -10, 26, '#6a7490', '#2a2f48')); ell(g, 0, -10, 96, 14, '#9fb0c8'); ell(g, 0, -9, 88, 11, '#262b42'); ell(g, 0, -6, 70, 7, '#ff9b3d'); ell(g, -14, -7, 34, 3, '#ffe28a');
  }],
  jaw:[256, 128, g => {
    g.beginPath(); g.moveTo(-120, -52); g.quadraticCurveTo(0, 24, 120, -52); g.lineWidth = 32; g.strokeStyle = '#a81e2e'; g.stroke(); g.lineWidth = 18; g.strokeStyle = '#ff6a35'; g.stroke();
    for (let i = 0; i < 7; i++) { const u = i / 6, x = lerp(-104, 104, u), y = -40 + sin(u * PI) * 34, l = (i % 2 ? 42 : 62) - abs(u - .5) * 12; const f = path(`M${x - 17} ${y} Q${x - 6} ${y + l * .5} ${x} ${y + l} Q${x + 6} ${y + l * .5} ${x + 17} ${y} Z`); strk(g, f, 7, '#d93a2a'); fil(g, f, vg(g, y, y + l, '#ffb347', '#fff6c8')); }
  }],
  dragon:[272, 240, g => {
    strk(g, DRAGON, 12, 'rgba(255,196,90,.55)'); fil(g, DRAGON, hg(g, -120, 120, '#7a1240', '#d8322f', '#ff8a35')); g.save(); g.clip(DRAGON);
    ell(g, 60, -34, 80, 18, 'rgba(255,214,120,.5)', .2); for (let i = 0; i < 12; i++) { const x = -96 + (i % 6) * 22, y = -8 + floor(i / 6) * 34 + (i % 2) * 8; g.beginPath(); g.arc(x, y, 13, .2, PI - .2); g.lineWidth = 4; g.strokeStyle = 'rgba(80,6,40,.4)'; g.stroke(); } g.restore();
    for (const [x, y, h] of [[108, 4, 17], [90, 5, 14], [72, 6, 13], [56, 7, 10]]) poly(g, [[x - 7, y], [x + 6, y], [x, y + h]], '#fff7dc');
    for (const [x, y, h] of [[96, 40, 13], [78, 37, 12], [60, 33, 10]]) poly(g, [[x - 6, y], [x + 6, y], [x + 1, y - h]], '#fff7dc');
    ell(g, 22, -24, 17, 13, '#fff1a0', -.2); ell(g, 26, -23, 5, 11, '#5a0a20'); poly(g, [[-2, -46], [46, -26], [44, -36], [8, -58]], '#6a0d34'); ell(g, 108, -14, 5, 4, '#6a0d34', .4);
  }],
  swirl:[160, 160, g => { for (const [w, col] of [[20, '#7a3b0e'], [11, '#ffe27a']]) { g.beginPath(); for (let i = 0; i <= 70; i++) { const a = i / 70 * TAU * 2.4, r = 4 + i * .92; g.lineTo(cos(a) * r, sin(a) * r); } g.lineWidth = w; g.strokeStyle = col; g.stroke(); } }],
  cloud:[256, 144, g => {
    const B = [[-74, 18, 36], [74, 20, 36], [-36, -14, 42], [30, -18, 46], [0, 24, 42], [-104, 34, 20], [104, 34, 20]];
    for (const [x, y, r] of B) ell(g, x, y + 5, r, r * .92, '#3a4266'); for (const [x, y, r] of B) ell(g, x, y, r, r * .9, rg(g, x - r * .2, y - r * .4, r * 1.2, '#dbe4f4', '#93a2c4', '#5c688f'));
  }],
  shield:[160, 184, g => {
    strk(g, SHIELD, 20, '#33476b'); fil(g, SHIELD, vg(g, -76, 80, '#d8965a', '#9c5c34')); g.save(); g.clip(SHIELD); for (const x of [-42, -14, 14, 42]) line(g, x, -90, x, 90, 3.5, 'rgba(70,32,20,.55)'); g.fillStyle = 'rgba(255,230,180,.25)'; g.fillRect(-70, -90, 56, 190); g.fillStyle = vg(g, -18, 12, '#f2f8ff', '#8ba6c8'); g.fillRect(-80, -20, 160, 24); g.restore();
    strk(g, SHIELD, 11, '#cfe2f5'); starPath(g, 0, -8, 26, 5, .5); g.lineWidth = 8; g.strokeStyle = '#a45f10'; g.stroke(); g.fillStyle = '#ffd45e'; g.fill(); for (const [x, y] of [[-54, -48], [54, -48], [0, 66]]) ell(g, x, y, 5, 5, '#6f8bb0');
  }],
  dome:[352, 352, g => {
    ell(g, 0, 0, 160, 160, rg(g, 0, 0, 160, 'rgba(180,228,255,.02)', [.62, 'rgba(170,224,255,.10)'], [.86, 'rgba(160,220,255,.34)'], [.97, 'rgba(236,250,255,.85)'], [1, 'rgba(255,255,255,.4)']));
    g.beginPath(); g.arc(0, 0, 138, PI * 1.08, PI * 1.42); g.lineWidth = 15; g.strokeStyle = 'rgba(255,255,255,.8)'; g.stroke(); g.beginPath(); g.arc(0, 0, 138, PI * 1.48, PI * 1.55); g.stroke(); g.beginPath(); g.arc(0, 0, 142, .15 * PI, .4 * PI); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,.35)'; g.stroke();
    const f = []; for (let i = 0; i <= 14; i++) { const a = .06 * PI + i / 14 * PI * .88; f.push([cos(a) * 157, sin(a) * 157]); } foamLine(g, f, 14, 7); for (let i = 0; i < 9; i++) { const a = PI * 1.05 + i * .33; ball(g, cos(a) * 160, sin(a) * 160, 4 + rnd(i) * 6); }
  }],
  wave:[528, 400, g => waveS(g, '#ffe490', '#ffb732', '#b9611a')],
  wavef:[528, 400, g => waveS(g, '#f2fbff', '#8fd3ff', '#3f86cf')],
};
// Sprites mit Farbe im Namen, etwa "glow#ffd45e".
const TINT = {
  glow:[128, 128, (g, col) => { g.fillStyle = rg(g, 0, 0, 64, rgba(col, 1), [.2, rgba(col, .6)], [.48, rgba(col, .2)], [.76, rgba(col, .05)], [1, rgba(col, 0)]); g.fillRect(-64, -64, 128, 128); }],
  burst:[256, 256, (g, col) => {
    starPath(g, 0, 0, 122, 12, .56, .1, .34); g.fillStyle = darker(col, .35); g.fill(); starPath(g, 0, 0, 106, 12, .58, .1, .34); g.fillStyle = rg(g, 0, 0, 106, '#ffffff', [.4, lighter(col, .6)], [1, col]); g.fill();
    starPath(g, 0, 0, 62, 12, .6, .1, .3); g.fillStyle = '#fffef4'; g.fill();
  }],
  ring:[256, 256, (g, col) => { g.fillStyle = rg(g, 0, 0, 128, [0, rgba(col, 0)], [.66, rgba(col, 0)], [.82, rgba(col, .5)], [.89, 'rgba(255,255,255,.95)'], [.94, rgba(col, .6)], [1, rgba(col, 0)]); g.fillRect(-128, -128, 256, 256); }],
  streak:[256, 32, (g, col) => { const p = path('M-128 0 Q40 -13 112 -9 Q128 0 112 9 Q40 13 -128 0 Z'); fil(g, p, hg(g, -128, 128, rgba(col, 0), rgba(col, .6), '#ffffff')); }],
  arc:[96, 192, (g, col) => { const p = path('M-26 -84 Q64 0 -26 84 Q20 0 -26 -84 Z'); strk(g, p, 9, darker(col, .45)); fil(g, p, hg(g, -26, 26, col, lighter(col, .7))); }],
  beam:[256, 256, (g, col) => {
    for (let k = 0; k < 12; k++) { const u = 1 - k / 12; poly(g, [[-36 * u, -128], [36 * u, -128], [122 * u, 128], [-122 * u, 128]], rgba(col, .1)); }
    g.globalCompositeOperation = 'destination-in'; g.fillStyle = vg(g, -128, 128, '#000', [.7, 'rgba(0,0,0,.55)'], [1, 'rgba(0,0,0,.12)']); g.fillRect(-128, -128, 256, 256);
  }],
  slash:[288, 160, (g, col) => { const p = path('M-134 58 Q-10 -106 134 -18 Q0 -46 -134 58 Z'); strk(g, p, 14, rgba(col, .45)); fil(g, p, hg(g, -134, 134, col, '#ffffff', lighter(col, .4))); }],
};
const made = {};
function spr(name) {
  if (made[name]) return made[name];
  const i = name.indexOf('#'), [w, h, paint] = i < 0 ? SP[name] : TINT[name.slice(0, i)], [cv, g] = canvas(w, h);
  g.translate(w / 2, h / 2); paint(g, i < 0 ? '' : name.slice(i)); return made[name] = cv;
}

// ---------- Zeichnen je Bild. A ist die Deckkraft des Aufrufers. ----------
let C = null, A = 1;
function put(name, x, y, w, a = 1, rot = 0, flip = 1, sq = 1) {
  if (a <= .004 || !(w > .3)) return;
  const im = spr(name), h = w * im.height / im.width * sq; C.globalAlpha = A * min(1, a);
  if (!rot && flip === 1) { C.drawImage(im, x - w / 2, y - h / 2, w, h); return; }
  C.save(); C.translate(x, y); C.scale(flip, 1); if (rot) C.rotate(rot); C.drawImage(im, -w / 2, -h / 2, w, h); C.restore();
}
const add = on => { C.globalCompositeOperation = on ? 'lighter' : 'source-over'; };
const glow = (x, y, r, col, a) => { add(1); put('glow' + col, x, y, r * 2, a); add(0); };
// Band mit veränderlicher Breite entlang einer Punktfolge.
function ribbon(pts, wf, fill, a, off = 0) {
  const n = pts.length - 1; if (n < 1) return; const L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const p = pts[max(0, i - 1)], q = pts[min(n, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, r = wf(i / n), oy = off * r;
    L.push(pts[i][0] + nx * r, pts[i][1] + ny * r + oy); R.push(pts[i][0] - nx * r, pts[i][1] - ny * r + oy);
  }
  C.beginPath(); C.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) C.lineTo(L[i], L[i + 1]); for (let i = R.length - 2; i >= 0; i -= 2) C.lineTo(R[i], R[i + 1]); C.closePath();
  C.globalAlpha = A * min(1, a); C.fillStyle = fill; C.fill();
}
const vine = (pts, w, a) => { const f = u => w * (1.1 - u * .85) * min(1, .25 + u * 12); ribbon(pts, f, '#2f5c1c', a); ribbon(pts, u => f(u) * .74, '#79b335', a, -.12); ribbon(pts, u => f(u) * .24, '#d8f58c', a, -1); };
// Trümmer, die vom Treffpunkt wegfliegen. names wechselt reihum.
function debris(x, y, n, names, i, reach, w, seed, grav = .8, a0 = 0, spread = TAU) {
  if (i <= 0 || i >= 1) return; const e = outE(i);
  for (let k = 0; k < n; k++) {
    const go = .24 + .76 * e, an = a0 + (n > 1 ? (k + rnd(seed + k) * .7) / n - .5 : 0) * spread, v = reach * (.45 + rnd(seed + k * 3) * .7);
    put(names[k % names.length], x + cos(an) * v * go, y + sin(an) * v * go + grav * reach * i * i, w * (.6 + rnd(seed + k * 5) * .7) * (1 - i * .35), 1 - i ** 3, rnd(seed + k * 7) * TAU + i * 5 * (rnd(seed + k) - .5));
  }
}
const ringOut = (x, y, r, col, i, a = 1) => { if (i > 0 && i < 1) put('ring' + col, x, y, r * 2 * (.4 + .6 * outE(i)), a * (1 - i)); };
// Von der Zeichenfläche sichtbarer Ausschnitt in den Koordinaten des Aufrufers.
function view(c) { const m = c.getTransform(), k = m.a || 1, q = m.d || 1; return { x:-m.e / k, y:-m.f / q, w:c.canvas.width / k, h:c.canvas.height / q }; }

// ---------- Attacken ----------
let ax, ay, bx, by, s, d, dist, elev;
const at = (u, lift = 0) => [lerp(ax, bx, u), lerp(ay, by, u) - sin(u * PI) * lift];

const MOVE = {
  nuss(p) {
    const q = inE(seg(p, .04, .7)), i = seg(p, .7, 1), [x, y] = at(q * .93, s * .25);
    if (p < .72) {
      const a = seg(p, .04, .16);
      for (let k = 0; k < 7; k++) { const o = (k - 3) / 3, len = s * (.8 + rnd(k) * 1.1) * (.3 + q); put('streak#d9e4f2', x - d * (len * .5 + s * .1), y + o * s * .46, len, a * (.95 - abs(o) * .3), elev, d); }
      put('nut', x, y, s * .8, a, .4 + p * 9, d); put('arc#ffe9a8', x + d * s * .46, y, s * .42, a * q * 1.3, elev, d);
    }
    if (i > 0) {
      ringOut(bx, by, s * 1.55, '#d9e4f2', i); put('burst#ffd45e', bx - d * s * .12, by, s * 1.75 * (.55 + .45 * backE(seg(i, 0, .4))), 1 - seg(i, .35, .85), i * .3);
      debris(bx, by, 9, ['star'], i, s * 1.5, s * .42, 3, .35);
      for (const k of [-1, 1]) { C.save(); C.translate(bx - d * s * .1 + k * s * .9 * outE(i), by - s * .7 * sin(i * 2.4) + s * .8 * i * i); C.rotate(k * i * 4); C.beginPath(); C.rect(k < 0 ? -s : 0, -s, s, s * 2); C.clip(); put('nut', 0, 0, s * .74, 1 - i ** 3); C.restore(); }
    }
  },
  doppel(p) {
    [[0, .46, -.75, 0], [.2, .7, .55, 9]].forEach(([p0, p1, lift, sd]) => {
      const q = seg(p, p0, p1), i = seg(p, p1, p1 + .28), ty = by + lift * s * .28;
      if (q > 0 && i <= 0) {
        const e = q ** 1.35, pos = u => { const [x, y] = at(u); return [x, lerp(y, ty, u) + sin(u * PI) * lift * s * 1.1]; }, [x, y] = pos(e), tr = [];
        for (let k = 0; k <= 9; k++) tr.push(pos(max(0, e - k * .035)));
        ribbon(tr, u => s * .2 * (1 - u), '#ffc446', .85); ribbon(tr, u => s * .09 * (1 - u), '#fff3c0', .9);
        for (let k = 1; k < 7; k++) { const [fx, fy] = pos(max(0, e - k * .05)); put('foam', fx, fy + (rnd(k + sd) - .5) * s * .4, s * .2 * (1 - k * .1), .9); }
        put('mug', x, y, s * .86, seg(q, 0, .12), q * 8 + sd, d);
      }
      if (i > 0) { ringOut(bx, ty, s, '#ffd45e', i); put('burst#d9e4f2', bx, ty, s * (.7 + .5 * outE(i)), 1 - seg(i, .3, .9), sd + i * .4); debris(bx, ty, 8, ['foam', 'drop', 'drop'], i, s * 1.15, s * .3, 20 + sd, .7); }
    });
  },
  konter(p) {
    const inn = seg(p, 0, .3), bl = seg(p, .26, .5), q = inE(seg(p, .34, .7)), i = seg(p, .7, 1), sx = ax + d * s * .95;
    if (inn < 1) { const x = lerp(lerp(ax, bx, .62), sx + d * s * .2, inE(inn)); put('streak#ff6a6a', x + d * s * .35, ay, s * 1.1, seg(inn, 0, .3), 0, -d); put('arc#ff6a6a', x, ay, s * .32, seg(inn, 0, .3), 0, -d); }
    const hold = 1 - seg(p, .44, .56);
    if (p < .56) { glow(sx, ay, s * 1.1, SCHAUM, .5 * hold); put('arc#d9e4f2', sx + d * s * .2, ay, s * .85 * (1 + sin(bl * PI) * .18), fade(p, .06, .18, .44, .56), 0, d); }
    if (bl > 0) { ringOut(sx, ay, s * .95, '#ffffff', bl); debris(sx, ay, 6, ['spark'], bl, s * .9, s * .34, 41, 0, d > 0 ? 0 : PI, PI); }
    if (p < .72) { const [x, y] = at(lerp(.95 * s / dist, .94, q), s * .2), sp = p * 26, a = seg(p, .08, .2);
      if (q > 0) for (const o of [-.34, 0, .34]) put('streak#8fd3ff', x - d * s * .8, y + o * s, s * 1.5 * (.3 + q), .8, 0, d);
      put('shell', x, y, s * .84, a, q > 0 ? sp : 0, d);
      if (q > 0) for (const k of [0, 1]) { const g0 = sp + k * PI; C.globalAlpha = A * .95; C.lineCap = 'round'; for (const [w, col] of [[.15, '#2c5f96'], [.085, '#e8f7ff']]) { C.strokeStyle = col; C.lineWidth = s * w; C.beginPath(); C.arc(x, y, s * .6, g0, g0 + 1.9); C.stroke(); const hx = x + cos(g0 + 1.95) * s * .6, hy = y + sin(g0 + 1.95) * s * .6, ta = g0 + 1.95 + PI / 2 + .15; C.beginPath(); C.moveTo(hx + cos(ta + 2.5) * s * .24, hy + sin(ta + 2.5) * s * .24); C.lineTo(hx, hy); C.lineTo(hx + cos(ta - 2.5) * s * .24, hy + sin(ta - 2.5) * s * .24); C.stroke(); } }
    }
    if (i > 0) { ringOut(bx, by, s * 1.5, SCHAUM, i); put('burst#8fd3ff', bx, by, s * 1.7 * (.6 + .4 * outE(i)), 1 - seg(i, .3, .85), -i * .5); debris(bx, by, 9, ['spark', 'star', 'spark'], i, s * 1.45, s * .4, 47, .3); put('shell', bx - d * s * .9 * i, by - s * sin(i * PI) * .8, s * .7, 1 - i * i, 18 + i * 12, d); }
  },
  spritz(p) {
    const f = outE(seg(p, .06, .62)), tail = inE(seg(p, .62, .92)), i = seg(p, .62, 1), pts = [], from = [ax + d * s * .55, ay - s * .02];
    const pos = u => [lerp(from[0], bx - d * s * .2, u), lerp(from[1], by, u) - sin(u * PI) * s * .55 + sin(u * 9 - p * 26) * s * .035];
    for (let k = 0; k <= 22; k++) pts.push(pos(lerp(tail, f, k / 22)));
    if (tail < .98 && f > .02) {
      ribbon(pts, u => s * (.1 + u * .13), '#c06f14', 1); ribbon(pts, u => s * (.075 + u * .105), '#ffbe3c', 1); ribbon(pts, u => s * (.022 + u * .03), '#fff4c4', .95, -1.4);
      for (let k = 0; k < 14; k++) { const u = lerp(tail, f, fract(k * .618 + p * 1.6)), [x, y] = pos(u); put(k % 3 ? 'foam' : 'bubble', x, y + (rnd(k) - .5) * s * (.2 + u * .5), s * (.1 + rnd(k + 9) * .16), .95); }
      const [hx, hy] = pos(f); for (let k = 0; k < 5; k++) put('foam', hx - d * k * s * .07, hy + (rnd(k + 2) - .5) * s * .3, s * (.34 - k * .03), 1 - i);
      put('clump', from[0], from[1], s * .36, 1 - tail);
    }
    if (i > 0) { ringOut(bx, by, s * 1.1, SCHAUM, i); const a0 = d > 0 ? PI + .35 : -.35; debris(bx - d * s * .15, by, 13, ['drop', 'foam', 'bubble'], i, s * 1.25, s * .3, 61, .9, a0, PI * 1.25); put('clump', bx - d * s * .15, by, s * (.7 + outE(i) * .6), 1 - i * i); }
  },
  welle(p) {
    const q = seg(p, 0, .7), i = seg(p, .7, 1), a = fade(p, 0, .12, .8, 1), x = lerp(ax - d * s * .1, bx - d * s * .95, ioE(q)) + d * i * s * 1.9, base = by + s * 1.02, hgt = s * (1.1 + ioE(q) * 1.25) * (1 - i * .35), w = hgt * 1.5;
    for (let k = 0; k < 16; k++) { const u = k / 16, fx = x - d * (w * .3 + u * dist * .85); if ((fx - ax) * d > -s * .6) put(k % 4 ? 'foam' : 'clump', fx, base - s * .05 - rnd(k) * s * .16 - sin(u * 9 + p * 14) * s * .04, s * (.42 - u * .2) * (k % 4 ? 1 : 1.5), a * (1 - u)); }
    put('wavef', x - d * w * .34, base - hgt * .4, w * .82, a * .75, 0, d); put('wavef', x, base - hgt * .47 + sin(p * 20) * s * .03, w, a, 0, d);
    for (let k = 0; k < 11; k++) { const u = fract(k * .37 + p * 2.2); put(k % 2 ? 'foam' : 'bubble', x + d * (w * .28 + u * s * .75), base - hgt * (.75 + sin(u * PI) * .3) + u * u * hgt * .9, s * (.24 - u * .12), a * (1 - u)); }
    if (i > 0) { ringOut(bx, by, s * 1.5, SCHAUM, i); debris(bx, by + s * .3, 14, ['foam', 'foam', 'bubble'], i, s * 1.6, s * .42, 71, .8, -PI / 2, PI * 1.2); }
  },
  tsunami(p) {
    const v = view(C), q = seg(p, .02, .7), i = seg(p, .7, 1), a = fade(p, 0, .1, .84, 1), base = by + s * 1.16, x0 = d > 0 ? min(v.x, ax - s * 2) : max(v.x + v.w, ax + s * 2), x = lerp(x0 - d * s, bx - d * s * 1.25, q ** 1.25) + d * i * s * 3.6;
    const H = s * (2.7 + q * .8) * (1 - i * .3), w = H * 1.32, back = d > 0 ? v.x - s : v.x + v.w + s, bob = sin(p * 18) * s * .06, body = x - d * w * .3;
    const surf = (lvl, col, al, ph) => { C.beginPath(); C.moveTo(back, base); for (let k = 0; k <= 16; k++) { const u = k / 16; C.lineTo(lerp(back, body, u), base - s * lvl * (1 - i * .75) * (.65 + .5 * u) - sin(u * 13 + ph + p * 15) * s * .09); } C.lineTo(body, base); C.closePath(); C.globalAlpha = A * a * al; C.fillStyle = col; C.fill(); };
    put('wave', x - d * w * .52, base - H * .54 - bob, w * 1.12, a * .55, 0, d); surf(1.25, '#b9611a', .5, 0); put('wave', x - d * w * .24, base - H * .43 + bob, w * .92, a * .8, 0, d); surf(.85, '#ffb732', .58, 2);
    for (let k = 0; k < 15; k++) { const u = k / 15, fx = lerp(body, back, u); put(k % 3 ? 'clump' : 'foam', fx, base - s * .85 * (1 - i * .75) * (1.1 - .5 * u) + sin(k * 2 + p * 15) * s * .08, s * (.55 - u * .15), a * .95); }
    put('wave', x, base - H * .47, w, a, 0, d);
    for (let k = 0; k < 20; k++) { const u = fract(k * .37 + p * 1.9); put(['foam', 'drop', 'bubble', 'foam'][k % 4], x + d * (w * .2 + u * s * 1.5) - d * rnd(k) * s, base - H * (.8 + sin(u * PI) * .34 * rnd(k + 4)) + u * u * H * .8, s * (.36 - u * .16), a * (1 - u * .8), .8 * u, d); }
    for (let k = 0; k < 10; k++) put('clump', lerp(x + d * w * .45, back, k / 10), base - s * .02 + sin(k + p * 12) * s * .04, s * .62, a);
    if (i > 0) { ringOut(bx, by, s * 2.5, SCHAUM, i); for (let k = 0; k < 9; k++) { const o = (k - 4) / 4; put('clump', bx + o * s * 1.15, by + s * .9 - outE(i) * s * (2.4 - abs(o) * 1.5) * (.7 + rnd(k) * .4), s * (.9 - i * .3), 1 - i * i, o); } debris(bx, by, 16, ['foam', 'drop', 'bubble', 'drop'], i, s * 2.4, s * .44, 91, .7, -PI / 2, PI * 1.4); }
  },
  ranke(p) {
    const coil = 1 - seg(p, .22, .6), ex = ioE(seg(p, .2, .68)), back = seg(p, .78, 1), a = fade(p, 0, .12, .86, 1), i = seg(p, .68, 1), pts = [], N = 26, ox = ax + d * s * .3, oy = ay + s * .22;
    for (let k = 0; k <= N; k++) {
      const u = k / N, sw = outE(seg(p, 0, .3)), cxp = ox + d * s * (sin(u * PI) * .35 - u * u * 2.1 * sw), cyp = oy - s * (1.75 * sin(u * 2.3) + sin(u * 9 - p * 14) * .13 * u);
      const reach = lerp(dist + s * .1, dist * .5, back), lx = ox + d * u * (reach - s * .3), ly = lerp(oy, by, u) - sin(u * PI) * s * 1.05 * (1 - ex) * 1.4 + sin(u * 11 - p * 30) * s * .16 * u * (1 - i) - sin(u * PI) * s * .25, m = clamp(ex * 1.5 - u * .5 * (1 - ex), 0, 1);
      pts.push([lerp(cxp, lx, m), lerp(cyp, ly, m)]);
    }
    vine(pts, s * .15, a);
    for (let k = 1; k < 9; k++) { const j = k * 3 - 1, P = pts[j], Q = pts[j + 1] || pts[j - 1], an = Math.atan2(Q[1] - P[1], Q[0] - P[0]); put('leaf', P[0] + cos(an + (k % 2 ? 1.6 : -1.6)) * s * .16, P[1] + sin(an + (k % 2 ? 1.6 : -1.6)) * s * .16, s * (.36 - k * .012), a, an + (k % 2 ? 2.6 : .5)); }
    put('leaf', ox, oy, s * .4, a, 1.2 * d); put('leaf', ox - d * s * .05, oy + s * .1, s * .34, a, 2.4 * d);
    if (coil < 1 && i <= 0) put('slash#b6e05a', pts[N][0] - d * s * .3, pts[N][1] - s * .1, s * 1.1, .7 * ex, -.5, d);
    if (i > 0) { const e = outE(i); put('slash#b6e05a', bx, by, s * 2.3 * (.6 + .4 * e), 1 - i * i, .75, d); put('slash#e9ffb0', bx + d * s * .1, by + s * .1, s * 1.8 * (.6 + .4 * e), (1 - i) * seg(i, .1, .25), -.55, -d); put('burst#b6e05a', bx, by, s * .95 * e, 1 - seg(i, .15, .6)); debris(bx, by, 9, ['leaf', 'leaf', 'spark'], i, s * 1.4, s * .38, 101, .5); }
  },
  sturm(p) {
    const q = ioE(seg(p, .06, .62)), i = seg(p, .7, 1), a = fade(p, 0, .15, .84, 1), x = lerp(ax + d * s * .9, bx, q), base = by + s * 1.02, H = s * (1.5 + q * 1.15) * (1 + i * .15), top = s * (.6 + q * .55) * (1 + i * .5), wob = u => sin(u * 4 + p * 16) * s * .13 * u;
    const orbit = front => { for (let k = 0; k < 22; k++) { const u = .1 + rnd(k * 3) * .92, an = k * 2.4 + p * (30 - u * 9) * d, z = sin(an); if (z > 0 !== front) continue; const r = (s * .16 + top * u ** 1.1) * 1.05; put(k % 3 === 0 ? 'cone' : k % 3 === 1 ? 'leaf' : 'cone', x + wob(u) + cos(an) * r, base - u * H + z * r * .24, s * (k % 3 === 1 ? .32 : .27) * (1 + z * .28), a * (front ? 1 : .75), an * 1.5); } };
    put('dust', x, base, s * 2.4, a, 0, 1, .4); orbit(false);
    C.lineCap = 'round';
    for (let k = 0; k < 13; k++) { const u = (k + .5) / 13, r = s * .14 + top * u ** 1.1, st = p * (34 - u * 8) * d + k * .8, y = base - u * H; C.globalAlpha = A * a * .92; for (const [w, col, l] of [[.115, k % 2 ? '#4d8a24' : '#78b030', 4.4], [.05, '#eaffb4', 2.4]]) { C.strokeStyle = col; C.lineWidth = s * w; C.beginPath(); C.ellipse(x + wob(u), y, r, r * .25, 0, st, st + l); C.stroke(); } }
    orbit(true);
    if (i > 0) { ringOut(bx, by, s * 1.6, HOPFEN, i); debris(bx, by - s * .2, 14, ['leaf', 'cone', 'leaf'], i, s * 1.8, s * .4, 121, .35); }
  },
  saat(p) {
    const g0 = by + s * .98, gr = outE(seg(p, .46, .74)), wil = seg(p, .86, 1), i = seg(p, .7, 1);
    for (let k = 0; k < 7; k++) { const q = seg(p, k * .022, .44 + k * .016); if (q <= 0 || q >= 1) continue; const tx = bx + (k - 3) * s * .3, pos = u => [lerp(ax + d * s * .4, tx, u), lerp(ay, g0, u * u) - sin(u * PI) * s * (.75 + rnd(k) * .6)], [x, y] = pos(q); for (let j = 1; j < 5; j++) { const [ex, ey] = pos(max(0, q - j * .035)); put('glow#b6e05a', ex, ey, s * (.34 - j * .05), .6); } put('seed', x, y, s * .3, 1, q * 7 + k, d); }
    if (gr > 0) {
      const a = 1 - wil; put('dust', bx, g0, s * 2.6, a * .8, 0, 1, .3);
      for (let k = 0; k < 7; k++) { const o = (k - 3) / 3, pts = [], side = o < 0 ? -1 : 1, h = s * (1.25 + (1 - abs(o)) * .3 + rnd(k) * .35) * gr; if (abs(o) < .1) continue; for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push([bx + o * s * .95 + sin(u * 5.2 + k) * s * .13 * (1 - u * .3) - side * u ** 3 * s * .55 * gr, g0 - u * h + max(0, u - .8) * s * 1.1]); } vine(pts, s * .1, a); for (const [j, f] of [[4, 1], [8, -1], [12, 1]]) put('leaf', pts[j][0] + f * s * .12, pts[j][1], s * .28 * gr, a, f * 1.2); put('cone', pts[16][0], pts[16][1] + s * .08, s * .24 * gr, a); }
    }
    if (i > 0) { put('burst#b6e05a', bx, by, s * 1.2 * outE(i), .8 * (1 - seg(i, .2, .7))); for (let k = 0; k < 10; k++) { const q = seg(p, .68 + k * .012, .9 + k * .01); if (q <= 0) continue; const x = lerp(bx, ax, ioE(q)), y = lerp(by, ay, q) - sin(q * PI) * s * (rnd(k) * 1.9 - .5); for (let j = 0; j < 3; j++) put('glow#7dff7a', x + d * j * s * .16 * sin(q * PI), y, s * (.56 - j * .13), 1 - seg(q, .85, 1)); put('plus', x, y, s * .2, 1 - seg(q, .85, 1)); } glow(ax, ay, s * 1.3, '#5af08a', fade(p, .82, .92, .93, 1) * .38); ringOut(ax, ay, s * 1.3, '#7dff7a', seg(p, .84, 1)); }
  },
  lawine(p) {
    const v = view(C), g0 = by + s * 1.02, i = seg(p, .7, 1), sky = max(v.y - s * .2, by - s * 2.9), a = 1 - seg(p, .86, 1);
    const cl = fade(p, 0, .2, .72, .92); for (let k = 0; k < 7; k++) put('dust', lerp(ax + d * s * .6, bx + d * s * .8, k / 6), sky, s * 1.8, cl * .55, 0, 1, .6);
    for (let k = 0; k < 24; k++) { const u = (k + .5) / 24, m = sin(u * PI); put(k % 3 ? 'leaf' : 'cone', lerp(ax + d * s * .4, bx + d * s, u), sky + (rnd(k * 3) - .5) * s * .75 * m + sin(p * 14 + k) * s * .04, s * (.36 + rnd(k) * .3) * (.6 + m * .4), cl, k * 1.9 + p * 2); }
    const fall = (k, p1, dur, tx, ty, w, name) => {
      const q = seg(p, p1 - dur, p1), b = seg(p, p1, p1 + .3); if (q <= 0 || b >= 1) return; const e = q * q, sx = tx - d * s * (1.6 + rnd(k) * .8);
      if (q < 1) { const x = lerp(sx, tx, e), y = lerp(sky, ty, e); if (w > s * .45) put('streak#b6e05a', x - d * s * .22, y - s * .62, s * 1.5, .5, 1.2, d); put(name, x, y, w, 1, q * 6 + k, d); }
      else put(name, tx + (rnd(k + 3) - .4) * d * s * 1.1 * b, ty - sin(b * PI) * s * (.25 + rnd(k) * .4), w, a * (1 - b * b), 6 + k + b * 4, d);
    };
    for (let k = 0; k < 34; k++) { const o = rnd(k * 7) - .5; fall(k, .34 + k / 34 * .5, .3, bx + o * s * 2.5, g0 - rnd(k * 5) * s * (1.1 - abs(o)) * .9 * seg(k, 0, 20), s * (.34 + rnd(k * 11) * .4), k % 5 === 4 ? 'leaf' : 'cone'); }
    const pile = seg(p, .42, .74); for (let k = 0; k < 15; k++) { const o = (k % 8 - 3.5) / 3.5, row = k > 7 ? 1 : 0, sh = seg(pile, k / 18, k / 18 + .2); put('cone', bx + o * s * (1.2 - row * .4), g0 - row * s * .3 + s * .02, s * .42 * sh, a, k * 1.7); }
    fall(77, .7, .42, bx, by - s * .2, s * 1.75, 'cone');
    if (i > 0) { ringOut(bx, by, s * 2.5, HOPFEN, i); put('burst#b6e05a', bx, by, s * 2.3 * (.6 + .4 * outE(i)), 1 - seg(i, .15, .6), i * .2); for (let k = 0; k < 10; k++) { const o = (k - 4.5) / 4.5; put('dust', bx + o * s * (1.1 + outE(i) * 1.6), g0 - s * (.1 + rnd(k) * .3) * (1 + i), s * (1 + i * .8), (1 - i) * .95); } debris(bx, by, 15, ['cone', 'leaf', 'leaf'], i, s * 2.3, s * .48, 141, .5, -PI / 2, PI * 1.5); }
  },
  glut(p) {
    const q = seg(p, 0, .36), i = seg(p, .7, 1), a = fade(p, .12, .3, .8, .98), snap = seg(p, .5, .7) ** 3, open = lerp(1.08, .28, snap) + sin(i * PI) * .06, w = s * 1.95 * (.7 + .3 * outE(seg(p, .12, .45)));
    if (q < 1) for (let k = 0; k < 9; k++) { const u = clamp(ioE(q) * 1.15 - k * .06, 0, 1), [x, y] = at(u, s * .5); add(1); put('fire', x, y + sin(k * 2 + p * 20) * s * .1, s * (.85 - k * .07), u > 0 && u < 1 ? .9 : 0); add(0); }
    glow(bx, by, s * 1.7, '#ff5a2a', a * .6); put('jaw', bx, by - s * open, w, a); C.save(); C.translate(bx, by + s * open); C.scale(1, -1); put('jaw', 0, 0, w, a); C.restore();
    if (i > 0) { add(1); for (const f of [-1, 1]) for (let k = 0; k < 6; k++) { const o = (k - 2.5) / 2.5; put('fire', bx + o * s * .72, by + f * s * (.42 - o * o * .2), s * .46, 1 - i * i); } add(0); for (const f of [-1, 1]) for (let k = 0; k < 6; k++) { const o = (k - 2.5) / 2.5; ell(C, bx + o * s * .72, by + f * s * (.42 - o * o * .2), s * .045, s * .1 * (1 - i * .5), '#fffbd0', o * f * .4); } }
    const n = 14; add(1); for (let k = 0; k < n; k++) { const u = fract(rnd(k) + p * 1.7); put('fire', bx + (rnd(k * 3) - .5) * s * 2 + sin(u * 6 + k) * s * .1, by + s * .8 - u * s * 2.1, s * (.2 - u * .1), seg(p, .3, .5) * (1 - u) * (1 - seg(p, .85, 1))); } add(0);
    ringOut(bx, by, s * 1.3, SCHNAPS, i);
  },
  feuer(p) {
    const f = outE(seg(p, .08, .6)), tail = inE(seg(p, .7, .98)), i = seg(p, .66, 1), fx = ax + d * s * .5, a = 1 - seg(p, .9, 1), pos = u => [lerp(fx, bx, u), lerp(ay, by, u) - sin(u * PI) * s * .16], pts = [];
    for (let k = 0; k <= 14; k++) pts.push(pos(lerp(tail, f, k / 14))); glow(fx, ay, s * .9, '#ffb03a', a * .7 * (1 - tail));
    for (let k = 0; k < 20; k++) { const u = fract(k / 20 + p * 1.7); if (u > f || u < tail) continue; const [x, y] = pos(u), o = (k % 2 ? 1 : -1) * (.3 + rnd(k) * .7); put('flame', x, y + o * s * (.05 + u * .3), s * (.26 + u * .52), a, 1.35 - o * .5, d); }
    if (f > tail + .02) { ribbon(pts, u => s * (.1 + u * .13), '#ff7a26', a); ribbon(pts, u => s * (.075 + u * .08), '#ffc54a', a); ribbon(pts, u => s * (.03 + u * .035), '#fffbe0', a); }
    add(1); for (let k = 0; k < 16; k++) { const u = fract(k / 16 + p * 2.1); if (u > f || u < tail) continue; const [x, y] = pos(u); put('fire', x, y + sin(k * 5 + p * 30) * s * .16 * u, s * (.4 + u * .75), a * .6); } add(0);
    for (let k = 0; k < 7; k++) { const u = fract(k * .31 + p * 1.8); if (u < f && u > tail) { const [x, y] = pos(u); put('drop', x, y + s * (.3 + rnd(k) * .2) * (.5 + u), s * .2, a, .5, d); } }
    if (i > 0) { ringOut(bx, by, s * 1.4, SCHNAPS, i); for (let k = 0; k < 9; k++) { const an = -PI / 2 + (k - 4) * .42 + (rnd(k) - .5) * .35, r = s * (.5 + outE(i) * (.5 + rnd(k + 4) * .5)); put('flame', bx + cos(an) * r, by + sin(an) * r, s * (.42 + rnd(k + 7) * .36) * (1 - i * .35), .9 - i * i * .9, an + PI / 2, k % 2 ? 1 : -1); } glow(bx, by, s * 1.6, '#ff8a2e', .8 * (1 - i)); debris(bx, by, 8, ['drop', 'fire'], i, s * 1.5, s * .28, 161, .5); }
  },
  flamb(p) {
    const sl = backE(seg(p, 0, .3)), g0 = by + s * .98, a = fade(p, 0, .1, .88, 1), h = outE(seg(p, .46, .72)) * (1 - inE(seg(p, .82, 1))), px = lerp(bx + d * s * 1.8, bx, sl);
    const pour = fade(p, .2, .3, .42, .5); if (pour) for (let k = 0; k < 10; k++) { const u = fract(k * .29 + p * 3), [x, y] = at(lerp(.15, 1, u), s * 1.15); put('drop', x, lerp(y, g0, u * u), s * .26, pour, lerp(-.7, 1.1, u), d); }
    glow(px, g0, s * 1.5, '#ff8a2e', a * (.3 + h * .5));
    if (h > .01) {
      for (let k = 0; k < 15; k++) { const u = fract(k / 15 + p * 1.6), o = (rnd(k * 3) - .5) * 2, w = 1 - u * .55; put('flame', bx + o * s * .8 * w + sin(u * 7 + k) * s * .1, g0 - s * .3 - u * s * 2.35 * h, s * (.85 - u * .4), .68 * min(1, (1 - u) * 2.4) * h, o * -.18, k % 2 ? 1 : -1); }
      add(1); for (let k = 0; k < 14; k++) { const u = fract(k / 14 + p * 2.1); put('fire', bx + (rnd(k * 5) - .5) * s * 1.1 * (1 - u * .4), g0 - u * s * 2.6 * h, s * (1.1 - u * .5), .55 * (1 - u) * h); } add(0);
    }
    put('pan', px, g0 + s * .06, s * 2.5, a, sin(seg(p, .3, .5) * PI) * -.1, -d);
    for (let k = 0; k < 7; k++) { const o = (k - 3) / 3; put('flame', bx + o * s * .72, g0 - s * .12, s * (.3 + .12 * sin(p * 40 + k * 2)) * h, a, o * .3); }
    ringOut(bx, by, s * 1.6, SCHNAPS, seg(p, .74, 1), .7); debris(bx, by - s * .5, 9, ['fire'], seg(p, .66, 1), s * 1.7, s * .26, 181, -.4, -PI / 2, PI);
  },
  atem(p) {
    const f = outE(seg(p, .2, .62)), i = seg(p, .7, 1), a = 1 - seg(p, .84, 1), hd = fade(p, 0, .16, .82, .98), hx = ax + d * s * .35, hy = ay - s * .28 - s * .12 * sin(seg(p, 0, .22) * PI), mx = hx + d * s * .72, my = hy + s * .16, len = dist + s * .95 - s * .72, open = u => s * (.12 + u * 1.12), cy = u => lerp(my, by, min(1, u * 1.15));
    const ch = fade(p, .02, .16, .2, .32); if (ch) { add(1); for (let k = 0; k < 9; k++) { const u = 1 - fract(k / 9 + p * 4), an = k * 2.4; put('fire', mx + cos(an) * u * s * 1.1, my + sin(an) * u * s * 1.1, s * .32, ch); } add(0); }
    if (f > .02) {
      const L = len * f; C.beginPath(); C.moveTo(mx, my - s * .1); for (let k = 1; k <= 12; k++) { const u = k / 12 * f; C.lineTo(mx + d * len * u, cy(u) - open(u) * (.85 + .13 * sin(k * 2.3 - p * 44))); } C.quadraticCurveTo(mx + d * (L + s * .7), cy(f), mx + d * L, cy(f) + open(f) * .9); for (let k = 12; k >= 1; k--) { const u = k / 12 * f; C.lineTo(mx + d * len * u, cy(u) + open(u) * (.85 + .13 * sin(k * 2.7 - p * 40))); } C.closePath(); C.globalAlpha = A * a * .72; C.fillStyle = '#e8402a'; C.fill();
      for (let k = 0; k < 34; k++) { const u = fract(k / 34 + p * 1.5); if (u > f) continue; const o = (k % 2 ? 1 : -1) * (.45 + rnd(k) * .55); put('flame', mx + d * len * u, cy(u) + o * open(u) * .86, s * (.3 + u * .8), a * .92, PI / 2 - o * .75, d); }
      add(1); for (let k = 0; k < 30; k++) { const u = fract(k / 30 + p * 1.9); if (u > f) continue; const o = rnd(k * 7) * 2 - 1; put('fire', mx + d * len * u, cy(u) + o * open(u) * .62, s * (.4 + u * 1.25), a * .5); } put('streak#ffd45e', mx + d * L * .42, lerp(my, cy(f * .8), .5), L * .95, a * .7, Math.atan2(cy(f * .8) - my, L), -d, 2.2); add(0);
    }
    glow(hx, hy, s * 1.4, '#ff5a2a', hd * .5); put('dragon', hx, hy, s * 1.75 * (.8 + .2 * backE(seg(p, 0, .2))), hd * .92, -.06 - sin(seg(p, .05, .26) * PI) * .25, d);
    if (i > 0) { ringOut(bx, by, s * 2.5, SCHNAPS, i); for (let k = 0; k < 11; k++) { const an = -PI / 2 + (k - 5) * .4 + (rnd(k) - .5) * .4, r = s * (.75 + outE(i) * (1 + rnd(k + 5) * .9)); put('flame', bx + cos(an) * r, by + sin(an) * r, s * (.6 + rnd(k + 9) * .6) * (1 - i * .45), .9 - i * i * .9, an + PI / 2, k % 2 ? 1 : -1); } debris(bx, by, 14, ['fire', 'fire', 'smoke'], seg(i, .12, 1), s * 2.4, s * .5, 201, -.2); }
  },
  nick(p) {
    const a = fade(p, 0, .2, .84, 1), up = outE(seg(p, 0, .5)), mx = ax - d * s * .72, my = ay - s * (.35 + up * .6);
    put('glow#2b2a78', ax, ay, s * 3.5, a * .5); add(1); put('glow#7dffc0', ax, ay + s * .1, s * 2.9 * (.85 + .15 * sin(p * PI * 2)), a * .5); put('glow#ffe9a0', mx, my, s * 1.9, a * .6); add(0);
    put('ring#7dffc0', ax, ay + s * .95 - fract(p * 1.6) * s * 1.7, s * 2.2, a * .75 * sin(fract(p * 1.6) * PI), 0, 1, .3); put('moon', mx, my, s * .9, a, -.2 + sin(p * 5) * .1);
    for (let k = 0; k < 4; k++) { const u = seg(p, k * .13, .52 + k * .15); if (u > 0) put('z', ax + d * s * (.25 + u * .75 + sin(u * 6) * .1), ay - s * (.5 + u * 1.05), s * (.24 + u * .28), min(1, u * 6) * (1 - seg(u, .75, 1)) * a, sin(u * 7 + k) * .25); }
    for (let k = 0; k < 9; k++) { const u = fract(k * .37 + p * 1.1); put(k % 3 ? 'plus' : 'spark', ax + (rnd(k * 3) - .5) * s * 2.1, ay + s * (.95 - u * 1.6), s * (.18 + rnd(k) * .1), a * sin(u * PI)); }
  },
  krone(p) {
    const a = 1 - seg(p, .88, 1), dr = seg(p, 0, .4), bnc = dr < 1 ? 1 - dr * dr : -abs(sin(seg(p, .4, .7) * PI)) * -.1, cy = ay - s * .98 - bnc * s * 1.4, sq = 1 - .22 * sin(seg(p, .4, .56) * PI), g = backE(seg(p, .4, .7));
    if (p > .4) { put('dome', ax, ay, s * 2.62 * (.4 + .6 * g), a * seg(p, .4, .5), sin(p * 5) * .05); ringOut(ax, ay, s * 1.7, SCHAUM, seg(p, .42, .8)); debris(ax, ay - s * .8, 11, ['foam', 'bubble', 'foam'], seg(p, .4, .85), s * 1.5, s * .28, 221, .9, -PI / 2, PI * 1.3); }
    for (let k = 0; k < 13; k++) { const u = seg(p, .3 + k * .016, .55 + k * .016), o = (k - 6) / 6; put('foam', ax + o * s * 1.12, ay + s * (.95 + (1 - o * o) * .12 - (k % 2) * .07), s * (.24 + rnd(k) * .26) * u, a); }
    if (dr < 1) put('streak#8fd3ff', ax, cy - s * .7, s * 1.2, dr * .9, PI / 2); put('crown', ax, cy, s * 1.15, a * seg(p, 0, .1), 0, 1, sq); put('spark', ax + s * .42, cy - s * .2, s * .5, a * fade(p, .55, .66, .72, .85), p * 3); put('spark', ax - s * .8, ay - s * .5, s * .4, a * fade(p, .62, .72, .78, .9), p * 3);
  },
  prost(p) {
    const q = inE(seg(p, 0, .4)), mx = (ax + bx) / 2, my = (ay + by) / 2 - s * .45, a = fade(p, 0, .1, .62, .78), i = seg(p, .4, .8), rec = sin(seg(p, .4, .6) * PI) * s * .14, w = s * 1.02;
    for (const f of [-1, 1]) { const x = mx + f * (lerp(dist * .3, s * .36, q) + rec), y = my + lerp(s * .55, 0, q), tl = f * lerp(-.25, .28, q) * -1; put('mug', x, y, w, a, tl * (f > 0 ? -1 : 1), f); }
    if (i > 0) { put('burst#ffd45e', mx, my - s * .3, s * 1.1 * outE(i), 1 - seg(i, .1, .45)); ringOut(mx, my - s * .2, s * 1.3, GOLD, i); debris(mx, my - s * .5, 13, ['foam', 'drop', 'bubble', 'foam'], i, s * 1.5, s * .3, 241, .8, -PI / 2, PI * 1.1); }
    for (let k = 0; k < 10; k++) { const u = seg(p, .42 + k * .012, .72 + k * .012); if (u > 0 && u < 1) put('bubble', lerp(mx, bx + (rnd(k) - .5) * s, u), lerp(my - s * .3, by - s * .3, u) - sin(u * PI) * s * (.3 + rnd(k + 3) * .7), s * (.2 + rnd(k + 7) * .16), 1 - u * .3); }
    const e = seg(p, .64, .8), ea = e * (1 - seg(p, .9, 1)); if (e > 0) { const hy = by - s * .98; put('glow#ffd45e', bx, hy, s * 1.9, ea * .55); C.save(); C.translate(bx, hy); C.scale(1, .55); put('swirl', 0, 0, s * 1.25 * backE(e), ea, p * 16); C.restore(); for (let k = 0; k < 5; k++) { const an = k / 5 * TAU + p * 9; put(k % 2 ? 'bubble' : 'star', bx + cos(an) * s * .85, hy + sin(an) * s * .24, s * (.27 + sin(an) * .05) * e, ea); } }
  },
  lachen(p) {
    const i = seg(p, .7, 1), fin = 1 - seg(p, .86, 1);
    for (let k = 0; k < 5; k++) { const u = seg(p, k * .085, .42 + k * .085); if (u <= 0 || u >= 1) continue; put('arc#ffe08a', lerp(ax + d * s * .75, bx - d * s * .3, u), lerp(ay, by, u) - s * .05, s * (.34 + u * .5), min(1, u * 5) * (1 - seg(u, .75, 1)) * .95, 0, d); }
    for (let k = 0; k < 3; k++) { const u = seg(p, k * .1, .5 + k * .11), o = [-.42, .3, -.1][k]; if (u <= 0 || u >= 1) continue; const ch = abs(sin(p * 24 + k * 1.3)); put('mouth', lerp(ax + d * s * .9, bx - d * s * .5, u), lerp(ay, by, u) + o * s * (.7 + u * .7) - ch * s * .1, s * (.42 + u * .5), min(1, u * 6) * (1 - seg(u, .82, 1)), sin(p * 24 + k) * .12, d, .62 + ch * .5); }
    const g = seg(p, .56, .74); if (g > 0) { put('glow#39406e', bx, by, s * 2.8, g * fin * .55); for (let k = 0; k < 3; k++) { const u = fract(p * 2.2 + k / 3); put('down', bx + (k - 1) * s * .72, by + s * (-.75 + u * 1.2), s * .42, sin(u * PI) * g * fin); } for (const f of [-1, 1]) put('rain', bx + f * s * .55, by - s * .85 + i * s * .5, s * .17 * g, fin, f * -.25); put('mouth', bx, by - s * 1.2, s * .8 * backE(g), fin * g, sin(p * 26) * .1, d, .65 + abs(sin(p * 24)) * .45); }
  },
  feuern(p) {
    const a = fade(p, 0, .1, .88, 1), mx = ax - d * s * 1.2, my = ay - s * .5, j = abs(sin(p * 13));
    glow(ax, ay + s * .35, s * 1.5, '#ffa52e', a * (.16 + .14 * seg(p, .3, .7))); put('ring#ffd45e', ax, ay + s * .92, s * 2.3 * outE(seg(p, 0, .3)), a, 0, 1, .22);
    for (let k = 0; k < 8; k++) { const u = fract(k * .39 + p * 1.25), o = (k % 2 ? 1 : -1) * (.62 + (k >> 1) * .17); put('up', ax + o * s, ay + s * (1.05 - u * 2.1), s * (.34 + (k % 2) * .12), a * sin(u * PI) * seg(p, .1, .35), 0, 1, 1.1); }
    for (let k = 0; k < 3; k++) { const u = fract(p * 2.4 + k / 3); put('arc#ffd45e', mx + d * s * (.52 + u * .42), my + s * u * .05, s * (.2 + u * .2), a * sin(u * PI), .1, d); }
    put('mega', mx, my, s * 1.02 * backE(seg(p, 0, .22)), a, .1 + sin(p * 40) * .035, d);
    for (const f of [-1, 1]) put('pom', ax + f * s * .8, ay + s * (.66 - (f > 0 ? j : 1 - j) * .85), s * .68, a, sin(p * 20 + f) * .5); debris(ax, ay - s * .4, 9, ['star', 'spark'], seg(p, .55, 1), s * 1.45, s * .27, 261, .3, -PI / 2, PI * 1.2);
  },
};

// ---------- Dauerzustände ----------
const AURA = {
  burn(x, y, s, t) {
    glow(x, y + s * .4, s * 1.4, '#ff6a2a', .42 + .06 * sin(t * 9));
    for (let k = 0; k < 9; k++) { const o = (k - 4) / 4, f = sin(t * (7 + k % 3) + k * 2.1); put('flame', x + o * s * .98 + f * s * .02, y + s * (.86 - o * o * .5) - s * .05 * f, s * (.36 + abs(o) * .16) * (1 + f * .1), .95, o * -.12 + f * .06, k % 2 ? 1 : -1, 1 + f * .14); }
    add(1); for (let k = 0; k < 9; k++) { const u = fract(t * .75 + k * .37); put('fire', x + (rnd(k) - .5) * s * 2 + sin(t * 3 + k) * s * .06, y + s * (.6 - u * 1.9), s * (.2 - u * .12), 1 - u); } add(0);
  },
  drunk(x, y, s, t) {
    const hy = y - s * .98; C.save(); C.translate(x, hy); C.scale(1, .5); put('swirl', 0, 0, s * .85, .92, t * 3); C.restore();
    for (let k = 0; k < 6; k++) { const an = k / 6 * TAU + t * 2.1; put(k % 2 ? 'star' : 'bubble', x + cos(an) * s * .82, hy + sin(an) * s * .24, s * (.27 + sin(an) * .06), .8 + sin(an) * .2, k % 2 ? sin(t * 2 + k) * .4 : 0); }
    for (let k = 0; k < 5; k++) { const u = fract(t * .45 + k * .29); put('bubble', x + (k % 2 ? 1 : -1) * s * (.72 + rnd(k) * .35) + sin(t * 3 + k * 2) * s * .08, y + s * (.7 - u * 1.4), s * (.13 + rnd(k + 5) * .1), sin(u * PI)); }
  },
  weak(x, y, s, t) {
    const cy = y - s * 1.2 + sin(t * 1.7) * s * .03; for (let k = 0; k < 11; k++) { const u = fract(t * 1.15 + k * .37); put('rain', x + (k - 5) / 5 * s * .82 - u * s * .08, cy + s * (.2 + u * 1.75), s * .085, .9 * (1 - seg(u, .8, 1)) * seg(u, 0, .1), .06); }
    for (const f of [-1, 1]) { const u = fract(t * .6 + (f > 0 ? .5 : 0)); put('down', x + f * s * 1.02, y + s * (-.25 + u * .9), s * .3, sin(u * PI) * .95); } put('cloud', x, cy, s * 1.45 + sin(t * 2) * s * .04, .97);
  },
  strong(x, y, s, t) {
    add(1); put('glow#ffb52e', x, y + s * .25, s * 2.7, .2 + .05 * sin(t * 4)); for (let k = 0; k < 8; k++) { const u = fract(t * .9 + k * .37), o = (k % 2 ? 1 : -1) * (.7 + (k >> 1) * .13); put('streak#ffc63a', x + o * s * 1.08, y + s * (.95 - u * 1.9), s * (.5 + rnd(k) * .4), sin(u * PI) * .75, -PI / 2); } add(0);
    put('ring#ffd45e', x, y + s * .92, s * 2.2 * (1 + .04 * sin(t * 4)), .8, 0, 1, .22);
    for (let k = 0; k < 4; k++) { const u = fract(t * .6 + k * .25), f = k % 2 ? 1 : -1; put('up', x + f * s * (.98 + (k > 1 ? .12 : -.04)), y + s * (.75 - u * 1.55), s * .33, sin(u * PI)); }
  },
  shield(x, y, s, t) {
    const w = sin(t * 2.2) * .018; put('dome', x, y, s * 2.62 * (1 + w), .95, sin(t * .8) * .06, 1, 1 - w * 2);
    for (let k = 0; k < 5; k++) { const an = -PI / 2 + sin(t * .5 + k * 1.3) * 1.35, tw = max(0, sin(t * 2.3 + k * 1.9)); put('spark', x + cos(an) * s * 1.17, y + sin(an) * s * 1.17, s * .34 * tw, tw); }
  },
  guard(x, y, s, t) {
    const f = last && abs(x - last.bx) < abs(x - last.ax) ? -1 : 1, k = sin(t * 2.4), sx = x + f * s * .74, sy = y + s * (.3 + k * .02); put('arc#8fd3ff', x + f * s * 1.12, y + s * .1, s * .62, .72 + k * .12, 0, f); put('shield', sx, sy, s * .92, 1, f * .06 + k * .015); put('spark', sx - s * .2, sy - s * .3, s * .36 * max(0, sin(t * 1.9)), max(0, sin(t * 1.9)));
  },
};

// ---------- Bühnen ----------
let last = null;
const FISH = [ // Zuschauer als Umrisse, 128 breit, Fußlinie bei y=80
  g => { ell(g, 0, 16, 36, 44, g.fillStyle); for (const f of [-1, 1]) ell(g, f * 46, 6, 9, 24, g.fillStyle, f * .75); g.beginPath(); g.moveTo(-26, -8); g.quadraticCurveTo(-24, -46, -8, -44); g.quadraticCurveTo(-4, -36, 2, -46); g.quadraticCurveTo(8, -36, 14, -40); g.quadraticCurveTo(24, -34, 26, -8); g.fill(); g.fillRect(-24, 40, 48, 50); },
  g => { ell(g, 0, 26, 40, 32, g.fillStyle); g.lineWidth = 11; for (const f of [-1, 1]) { g.beginPath(); g.moveTo(f * 30, 20); g.quadraticCurveTo(f * 56, 4, f * 46, -22); g.stroke(); g.beginPath(); g.arc(f * 44, -40, 18, f > 0 ? -.9 : PI + .9 - TAU, f > 0 ? TAU - 2.1 : PI + 2.1, f < 0); g.lineTo(f * 44, -36); g.fill(); g.beginPath(); g.moveTo(f * 12, 2); g.lineTo(f * 14, -12); g.lineWidth = 6; g.stroke(); ell(g, f * 14, -14, 8, 8, g.fillStyle); g.lineWidth = 11; } g.fillRect(-32, 40, 64, 50); },
  g => { ell(g, 0, -4, 34, 38, g.fillStyle); g.lineWidth = 13; for (const [x, y] of [[-54, -34], [54, -40], [-50, 24], [50, 24]]) { g.beginPath(); g.moveTo(x * .3, 26); g.quadraticCurveTo(x * 1.1, 34, x, y); g.stroke(); } box(g, 42, -72, 26, 30, 4, g.fillStyle); g.fillRect(-30, 20, 60, 70); },
  g => { ell(g, 0, 22, 44, 42, g.fillStyle); for (let i = 0; i < 9; i++) { const a = PI + i / 8 * PI; g.beginPath(); g.moveTo(cos(a - .1) * 40, 22 + sin(a - .1) * 38); g.lineTo(cos(a) * 58, 22 + sin(a) * 56); g.lineTo(cos(a + .1) * 40, 22 + sin(a + .1) * 38); g.fill(); } g.fillRect(-34, 40, 68, 50); },
  g => { g.lineWidth = 32; g.beginPath(); g.moveTo(4, 96); g.quadraticCurveTo(-26, 40, 0, -20); g.stroke(); ell(g, 6, -30, 28, 20, g.fillStyle, -.2); g.beginPath(); g.moveTo(-10, -40); g.quadraticCurveTo(-20, -66, 14, -48); g.fill(); g.fillRect(-20, 50, 44, 40); },
];
const crowdMade = {};
function fan(kind, body, rim) {
  const key = kind + body + rim; if (crowdMade[key]) return crowdMade[key];
  const [cv, g] = canvas(144, 160); g.translate(72, 80); g.fillStyle = g.strokeStyle = rim; FISH[kind](g);
  g.globalCompositeOperation = 'source-atop'; g.translate(0, 5); g.fillStyle = g.strokeStyle = body; FISH[kind](g); g.globalCompositeOperation = 'source-over';
  const ey = [10, -20, -10, 14, -38][kind], gap = [12, 14, 12, 15, 9][kind], ox = kind === 4 ? 8 : 0; for (const f of [-1, 1]) { ell(g, ox + f * gap, ey, 6.5, 7.5, rgba(lighter(rim, .55), .85)); ell(g, ox + f * gap + 1, ey + 1, 3, 4, body); }
  return crowdMade[key] = cv;
}

function planks(g, o, hz, cols, seam, n = 11) {
  g.fillStyle = vg(g, hz, o.h, ...cols); g.fillRect(0, hz, o.w, o.h - hz);
  for (let i = -n; i <= n; i++) { const x0 = o.w / 2 + i * o.w / n * .62, x1 = o.w / 2 + i * o.w / n * 1.9; if (i % 2) poly(g, [[x0, hz], [x0 + o.w / n * .62, hz], [x1 + o.w / n * 1.9, o.h], [x1, o.h]], 'rgba(255,220,170,.05)'); line(g, x0, hz, x1, o.h, max(1, o.s * .018), seam); }
  g.fillStyle = vg(g, hz, hz + o.s * .4, rgba(INK, .5), rgba(INK, 0)); g.fillRect(0, hz, o.w, o.s * .4);
}
function checker(g, o, hz, a, b, n = 9) {
  g.fillStyle = a; g.fillRect(0, hz, o.w, o.h - hz); g.fillStyle = b; const R = 9, yy = r => hz + (o.h - hz) * (r / R) ** 1.75, xx = (i, r) => o.w / 2 + i * o.w / n * lerp(.8, 2.6, (r / R) ** 1.75);
  for (let r = 0; r < R; r++) for (let i = -n; i < n; i++) if ((i + r) & 1) { g.beginPath(); g.moveTo(xx(i, r), yy(r)); g.lineTo(xx(i + 1, r), yy(r)); g.lineTo(xx(i + 1, r + 1), yy(r + 1)); g.lineTo(xx(i, r + 1), yy(r + 1)); g.fill(); }
  g.fillStyle = vg(g, hz, o.h, rgba(INK, .5), [.25, rgba(INK, 0)], [1, rgba(INK, .55)]); g.fillRect(0, hz, o.w, o.h - hz);
}
function bricks(g, x0, y0, x1, y1, h, col, seed, gap) {
  g.fillStyle = darker(col, .5); g.fillRect(x0, y0, x1 - x0, y1 - y0); let r = 0;
  for (let y = y1 - h; y > y0 - h; y -= h, r++) for (let x = x0 - (r % 2) * h * 1.1, k = 0; x < x1; k++) { const w = h * (1.8 + rnd(seed + r * 17 + k) * .8), v = rnd(seed + r * 31 + k * 7); box(g, x + gap, y + gap, w - gap * 2, h - gap * 2, h * .14, v > .5 ? lighter(col, (v - .5) * .16) : darker(col, (.5 - v) * .4)); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + gap * 2, y + gap, w - gap * 4, gap); x += w; }
}
function shade(g, x, y, w, a) { g.save(); g.translate(x, y); g.scale(w, w * .24); g.fillStyle = rg(g, 0, 0, 1, `rgba(4,3,18,${a})`, 'rgba(4,3,18,0)'); g.fillRect(-1, -1, 2, 2); g.restore(); }
function halo(g, x, y, r, col, a) { g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = a; g.drawImage(spr('glow' + col), x - r, y - r, r * 2, r * 2); g.restore(); }
function keg(g, x, y, h, lie) {
  shade(g, x, y, h * .8, .6); g.save(); g.translate(x, y); g.scale(h / 100, h / 100);
  if (lie) { ell(g, 0, -44, 46, 46, '#3b2030'); ell(g, 0, -44, 43, 43, hg(g, -43, 43, '#d0935a', '#7c4731')); g.save(); g.beginPath(); g.arc(0, -44, 36, 0, TAU); g.clip(); g.fillStyle = vg(g, -80, -8, '#c08250', '#8a5036'); g.fillRect(-40, -84, 80, 80); for (const k of [-22, -8, 7, 22]) line(g, k, -84, k, -4, 2, 'rgba(50,20,24,.55)'); g.restore(); g.beginPath(); g.arc(0, -44, 40, 0, TAU); g.lineWidth = 6; g.strokeStyle = '#8ea4b8'; g.stroke(); ell(g, 0, -24, 6, 6, '#ffd45e'); line(g, 0, -24, 0, -14, 5, '#e0a035'); }
  else {
    const p = path('M-32 -96 Q-48 -48 -32 0 Q0 9 32 0 Q48 -48 32 -96 Z'); fil(g, p, hg(g, -44, 44, '#d9985c', '#a5663c', '#56302f')); g.save(); g.clip(p); for (const k of [-.6, -.2, .2, .6]) { g.beginPath(); g.moveTo(k * 32, -98); g.quadraticCurveTo(k * 50, -48, k * 32, 8); g.lineWidth = 2; g.strokeStyle = 'rgba(50,20,24,.5)'; g.stroke(); }
    for (const yy of [-78, -20]) { g.beginPath(); g.moveTo(-46, yy); g.quadraticCurveTo(0, yy + 12, 46, yy); g.lineWidth = 8; g.strokeStyle = '#8ea4b8'; g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.5)'; g.stroke(); } g.restore(); ell(g, 0, -96, 32, 8, '#e0ac70'); ell(g, 0, -95, 26, 6, '#8a5036');
  } g.restore();
}
function crate(g, x, y, h) {
  shade(g, x, y, h * .9, .6); g.save(); g.translate(x, y); g.scale(h / 100, h / 100); for (const [k, col] of [[-34, '#3f9a62'], [-11, '#c46a3a'], [12, '#3f9a62'], [35, '#4c7fb8']]) { box(g, k - 8, -92, 16, 50, 6, hg(g, k - 8, k + 8, lighter(col, .35), col, darker(col, .35))); box(g, k - 4, -114, 8, 28, 3, col); box(g, k - 5, -118, 10, 7, 2, '#ffd45e'); }
  box(g, -52, -58, 104, 58, 4, vg(g, -58, 0, '#b57a48', '#6b3f30')); for (const yy of [-40, -20]) line(g, -50, yy, 50, yy, 4, 'rgba(46,20,24,.6)'); box(g, -52, -58, 12, 58, 3, '#c98d56'); box(g, 40, -58, 12, 58, 3, '#8c5638'); g.restore();
}
function chest(g, x, y, h) {
  shade(g, x, y, h, .6); g.save(); g.translate(x, y); g.scale(h / 100, h / 100); fil(g, path('M-58 -50 Q-54 -104 0 -106 Q54 -104 58 -50 Z'), vg(g, -106, -50, '#9a5a36', '#4d2a2c')); ell(g, 0, -52, 54, 15, '#7a4310');
  for (let i = 0; i < 26; i++) { const k = rnd(i) * 2 - 1, yy = -52 - rnd(i + 40) * 16 * (1 - k * k); ell(g, k * 48, yy, 8, 5, '#a8650f', k * .5); ell(g, k * 48, yy - 2, 8, 5, i % 3 ? '#ffd45e' : '#fff0a8', k * .5); } box(g, -58, -50, 116, 50, 5, vg(g, -50, 0, '#b06c40', '#5b3230')); for (const k of [-46, 34]) box(g, k, -50, 12, 50, 1, '#d9a445'); box(g, -10, -56, 20, 24, 4, '#ffd45e'); ell(g, 0, -44, 3.5, 5, '#4d2a12'); g.restore();
  for (let i = 0; i < 7; i++) ell(g, x + (rnd(i + 9) - .5) * h * 1.7, y + rnd(i + 3) * h * .12, h * .055, h * .028, i % 2 ? '#ffd45e' : '#d99a2c');
}
function lantern(g, x, y, h, rope) { if (rope) line(g, x, y - h * 3, x, y - h * .5, max(1, h * .05), '#1c1430'); halo(g, x, y, h * 2.2, '#ffb84a', .55); g.save(); g.translate(x, y); g.scale(h / 60, h / 60); g.beginPath(); g.arc(0, -28, 9, PI, 0); g.lineWidth = 3.5; g.strokeStyle = '#d6b36a'; g.stroke(); box(g, -14, -28, 28, 9, 3, '#6b4a34'); box(g, -13, -19, 26, 34, 6, vg(g, -19, 15, '#fff6c0', '#ffb63c')); for (const k of [-13, 0, 13]) line(g, k, -18, k, 14, 3, '#5b3b30'); box(g, -16, 14, 32, 8, 3, '#6b4a34'); g.restore(); }
// Podest: Holzdeckel, Matte, Steinstufe oder Eis.
function stand(g, o, x, P) {
  const rx = o.s * 1.16, ry = rx * .2, th = o.s * .2, y = o.gy; shade(g, x, y + th * 1.3, rx * 1.45, .75);
  const drum = (r, yy, h, cols) => { const q = r * .2; g.beginPath(); g.moveTo(x - r, yy); g.lineTo(x - r * .97, yy + h); g.ellipse(x, yy + h, r * .97, q * .97, 0, PI, 0, true); g.lineTo(x + r, yy); g.closePath(); g.fillStyle = hg(g, x - r, x + r, ...cols); g.fill(); };
  if (P.step) { drum(rx * 1.13, y + th * .75, th * .7, P.side); ell(g, x, y + th * .75, rx * 1.13, ry * 1.13, darker(P.top[1], .35)); }
  drum(rx, y, th, P.side); if (P.hoop) { g.save(); g.beginPath(); g.ellipse(x, y + th * .55, rx * .995, ry, 0, .02, PI - .02); g.lineWidth = th * .36; g.strokeStyle = hg(g, x - rx, x + rx, '#dbe9f5', '#8ea4b8', '#46566f'); g.stroke(); g.restore(); }
  ell(g, x, y, rx, ry, P.rim); ell(g, x, y, rx * .945, ry * .9, vg(g, y - ry, y + ry, ...P.top)); g.save(); g.beginPath(); g.ellipse(x, y, rx * .945, ry * .9, 0, 0, TAU); g.clip();
  if (P.planks) for (let i = -4; i <= 4; i++) line(g, x + i * rx * .2, y - ry, x + i * rx * .235, y + ry, max(1, o.s * .018), P.planks);
  if (P.mark) { g.beginPath(); g.ellipse(x, y, rx * .68, ry * .64, 0, 0, TAU); g.lineWidth = o.s * .045; g.strokeStyle = P.mark; g.stroke(); }
  if (P.gloss) poly(g, [[x - rx * .5, y - ry], [x - rx * .15, y - ry], [x - rx * .4, y + ry], [x - rx * .8, y + ry]], P.gloss);
  g.restore(); shade(g, x, y, rx * .72, .5); g.beginPath(); g.ellipse(x, y, rx * .985, ry * .97, 0, PI * 1.05, PI * 1.95); g.lineWidth = max(1, o.s * .02); g.strokeStyle = 'rgba(255,255,255,.4)'; g.stroke();
}

const WOOD = { side:['#c98a52', '#8a5036', '#3f2430'], top:['#b97c4c', '#e0a86a'], rim:'#c5d6e6', planks:'rgba(80,38,28,.55)', hoop:true };
const THEME = {
  normal:{ body:'#1a1440', rim:'#8a6cc8', ray:'#ffe0a0', paint(g, o, D) {
    const { w, h, s, y, hz } = o; g.fillStyle = vg(g, 0, hz, rgba('#0d1140', .86), rgba('#2a2264', .8), rgba('#7a3f74', .84)); g.fillRect(0, 0, w, hz); halo(g, w * .55, hz, w * .5, '#ff9a70', .38);
    for (let i = 0; i < 26; i++) ell(g, rnd(i) * w, rnd(i + 50) * hz * .8, s * .012, s * .012, 'rgba(255,255,255,.5)');
    const pw = w * .36, top = y - s * 1.55; // Kneipe
    g.fillStyle = hg(g, 0, pw, '#4a2f55', '#5b3a5c'); g.fillRect(0, top, pw, hz - top); bricks(g, 0, hz - s * .62, pw, hz, s * .155, '#54406e', 3, max(.7, s * .01));
    for (const x of [0, .5, 1]) box(g, x * pw - s * .05, top, s * .1, hz - top, 0, '#2c1a34'); box(g, 0, hz - s * .68, pw, s * .09, 0, '#2c1a34'); g.save(); g.lineWidth = s * .08; g.strokeStyle = '#2c1a34'; g.beginPath(); g.moveTo(pw * .52, hz - s * .65); g.lineTo(pw * .98, top); g.stroke(); g.restore();
    for (const x of [.22]) { const cx = x * pw, cy = y - s * .62, r = min(s * .36, pw * .2); halo(g, cx, cy, r * 2.4, '#ffb84a', .5); ell(g, cx, cy, r * 1.16, r * 1.16, '#2c1a34'); ell(g, cx, cy, r, r, rg(g, cx, cy, r, '#ffe9a0', '#f0a040', '#a85a3c')); line(g, cx - r, cy, cx + r, cy, r * .13, '#2c1a34'); line(g, cx, cy - r, cx, cy + r, r * .13, '#2c1a34'); D.lights.push([cx, cy, r * 2, '#ffb84a', x * 9]); }
    poly(g, [[-5, top - s * .75], [pw * .8, top - s * .75], [pw + s * .3, top + s * .06], [-5, top + s * .06]], '#33204a'); for (let r = 0; r < 4; r++) for (let x = 0; x < pw * (.84 + r * .06); x += s * .26) ell(g, x + (r % 2) * s * .13, top - s * .62 + r * s * .19, s * .14, s * .12, r % 2 ? '#4a2d62' : '#40275a');
    g.save(); g.translate(pw + s * .42, y - s * .78); line(g, -s * .44, -s * .3, s * .3, -s * .3, s * .05, '#1c1030'); for (const f of [-1, 1]) line(g, f * s * .16, -s * .3, f * s * .16, -s * .12, s * .02, '#d6b36a'); ell(g, 0, s * .1, s * .29, s * .25, '#2c1a34'); ell(g, 0, s * .1, s * .25, s * .21, '#7a4c52'); g.drawImage(spr('mug'), -s * .17, -s * .06, s * .36, s * .34); g.restore();
    const fy = hz - s * .56, fw = s * .3; D.crowd(pw + s * .35, w, fy + s * .06, s * .6); // Zaun
    for (const yy of [.42, .14]) box(g, pw, hz - s * yy, w - pw, s * .07, 0, '#3a2442'); for (let x = pw + s * .05, i = 0; x < w; x += fw, i++) { const dy = rnd(i) * s * .05; g.beginPath(); g.moveTo(x, hz + s * .04); g.lineTo(x, fy + dy); g.quadraticCurveTo(x + fw * .43, fy - s * .12 + dy, x + fw * .86, fy + dy); g.lineTo(x + fw * .86, hz + s * .04); g.closePath(); g.fillStyle = hg(g, x, x + fw * .86, '#80506a', '#5b3857', '#432a4a'); g.fill(); ell(g, x + fw * .43, hz - s * .42, s * .015, s * .015, '#2c1a34'); }
    planks(g, o, hz, ['#4a3058', '#6b4560', '#33213f'], 'rgba(26,12,34,.6)');
    const cols = ['#ffd45e', '#ff8f7a', '#7df0c8', '#8fd3ff', '#ff9ec7'], x0 = pw * .9, y0 = y - s * 1.28, n = max(7, round((w - x0) / (s * .52))); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + w) / 2, y0 + s * .75, w + s * .2, y0 - s * .05); g.lineWidth = max(1, s * .022); g.strokeStyle = '#150d2c'; g.stroke();
    for (let i = 1; i < n; i++) { const u = i / n, v = 1 - u, x = v * v * x0 + 2 * v * u * (x0 + w) / 2 + u * u * (w + s * .2), yy = v * v * y0 + 2 * v * u * (y0 + s * .75) + u * u * (y0 - s * .05); ell(g, x, yy + s * .07, s * .045, s * .062, lighter(cols[i % 5], .45)); box(g, x - s * .025, yy - s * .01, s * .05, s * .04, 1, '#150d2c'); D.lights.push([x, yy + s * .07, s * .24, cols[i % 5], i * 1.7]); }
    keg(g, w - s * .2, hz + s * .42, s * .95); keg(g, w - s * .02, hz + s * .78, s * .8, 1); crate(g, s * .22, hz + s * .5, s * .62); if (w > s * 6) { lantern(g, w - s * .2, hz - s * .74, s * .36); D.lights.push([w - s * .2, hz - s * .74, s * .8, '#ffb84a', 4]); }
    for (const x of [o.ax, o.bx]) stand(g, o, x, WOOD);
  } },
  loot:{ body:'#170f2a', rim:'#b07a4a', ray:'#ffcf80', paint(g, o, D) {
    const { w, s, y, hz } = o, r = s * .56, by = hz - r * 2.12; bricks(g, 0, 0, w, hz, s * .24, '#4a3a58', 5, max(.8, s * .012)); halo(g, w * .5, y - s, w * .5, '#ffab50', .22);
    const n = max(1, round(w / (s * 3.4))); for (let i = 0; i < n; i++) { const cx = (i + .5) / n * w, rw = w / n * .43, ty = by - s * .1; g.beginPath(); g.moveTo(cx - rw, ty); g.ellipse(cx, ty - s * .15, rw, s * 1.15, 0, PI, 0); g.lineTo(cx + rw, ty); g.closePath(); g.fillStyle = vg(g, ty - s * 1.3, ty, '#120b22', '#2c1c38'); g.fill(); g.lineWidth = s * .13; g.strokeStyle = '#6d5872'; g.stroke(); g.lineWidth = s * .02; g.strokeStyle = 'rgba(255,214,150,.3)'; g.stroke(); }
    D.crowd(0, w, by, s * .66, .05); g.fillStyle = '#1b1024'; g.fillRect(0, by, w, hz - by); const m = Math.ceil(w / (r * 2.06)) + 1, off = (w - (m - 1) * r * 2.06) / 2; for (let i = 0; i < m; i++) keg(g, off + i * r * 2.06, hz + r * .05, r * 2.12, 1);
    box(g, 0, by - s * .02, w, s * .13, 0, vg(g, by, by + s * .12, '#9a6540', '#4d2d2e')); for (let x = s * .5; x < w; x += s * 1.6) ell(g, x, by + s * .045, s * .025, s * .025, '#d6b36a'); g.fillStyle = vg(g, by + s * .1, hz, rgba(INK, .34), rgba(INK, .52)); g.fillRect(0, by + s * .11, w, hz - by); g.fillStyle = hg(g, 0, w, rgba(INK, 0), rgba(INK, .38), rgba(INK, 0)); g.fillRect(0, by, w, hz - by);
    planks(g, o, hz, ['#3d2a3c', '#6b4a48', '#2a1b30'], 'rgba(20,10,22,.65)'); for (const x of [.5, .035, .965]) { const yy = y - s * (x === .5 ? .98 : .62); lantern(g, x * w, yy, s * .4, true); D.lights.push([x * w, yy, s * 1.1, '#ffb84a', x * 20]); }
    chest(g, w - s * .3, hz + s * .52, s * .78); keg(g, s * .02, hz + s * .3, s * 1.05); for (let i = 0; i < 3; i++) ell(g, s * (.34 + i * .1), hz + s * .56 - (i === 1 ? s * .02 : 0), s * .06, s * .03, '#ffd45e'); for (const x of [o.ax, o.bx]) stand(g, o, x, { ...WOOD, side:['#9a6540', '#6b3f30', '#2f1a28'], top:['#8e5c40', '#c48c58'], rim:'#e0b458' });
  } },
  elite:{ body:'#120f38', rim:'#5a6ad0', ray:'#e8f0ff', paint(g, o, D) {
    const { w, h, s, y, hz } = o; g.fillStyle = vg(g, 0, hz, '#0a0a2a', '#1a1a56', '#2c2a7a'); g.fillRect(0, 0, w, hz); halo(g, w * .5, y, w * .55, '#5a6aff', .35);
    for (let r = 0; r < 4; r++) { const sz = s * (.3 + r * .07), yy = hz - s * (1.15 - r * .24); for (let x = -(r % 2) * sz * .5, k = 0; x < w + sz; x += sz * .92, k++) { const f = fan(floor(rnd(r * 19 + k) * 5), mixc('#1f1f66', '#120f38', r / 3), mixc('#3d3f9c', '#5a6ad0', r / 3)); g.drawImage(f, x - sz / 2, yy - sz * .7 + rnd(k + r) * sz * .18, sz, sz * 1.11); } g.fillStyle = rgba('#14123f', .35); g.fillRect(0, yy, w, hz - yy); }
    D.crowd(0, w, hz - s * .1, s * .6); for (const x of [.14, .38, .62, .86]) { const lx = x * w, ly = y - s * 1.2; g.save(); g.translate(lx, ly); g.rotate((.5 - x) * -.5); line(g, 0, -s * .5, 0, 0, s * .04, '#0a0a2a'); box(g, -s * .13, -s * .14, s * .26, s * .22, s * .05, '#2b2f5e'); ell(g, 0, s * .09, s * .14, s * .05, '#f4f8ff'); g.restore(); D.lights.push([lx, ly + s * .1, s * .42, '#cfe0ff', x * 12]); }
    g.fillStyle = vg(g, hz, h, '#4a589e', '#6677bb', '#434f92', '#242a62'); g.fillRect(0, hz, w, h - hz); g.fillStyle = vg(g, hz, hz + s * .35, rgba(INK, .55), rgba(INK, 0)); g.fillRect(0, hz, w, s * .35);
    g.save(); g.translate(w / 2, hz + s * .62); g.scale(1, .26); starPath(g, 0, 0, s * .62, 5, .5); g.fillStyle = 'rgba(255,255,255,.16)'; g.fill(); g.beginPath(); g.arc(0, 0, s * .85, 0, TAU); g.lineWidth = s * .08; g.strokeStyle = 'rgba(255,255,255,.16)'; g.stroke(); g.restore();
    D.front(hz - s * 1.25, s * 1.7, g => { const px = max(s * .12, w * .022); [['#ff6a6a', .92], ['#f2f5ff', .6], ['#6aa8ff', .28]].forEach(([col, k]) => { const yy = hz - s * k + s * .1; for (const [off, wd, cc] of [[0, .085, darker(col, .5)], [-.012, .06, col], [-.026, .017, lighter(col, .7)]]) { g.beginPath(); g.moveTo(px, yy + off * s); g.quadraticCurveTo(w / 2, yy + s * .07 + off * s, w - px, yy + off * s); g.lineWidth = s * wd; g.strokeStyle = cc; g.stroke(); } });
    [[px, '#ff5a5f'], [w - px, '#4f8fff']].forEach(([x, col]) => { box(g, x - s * .085, hz - s * 1.12, s * .17, s * 1.4, s * .04, hg(g, x - s * .08, x + s * .08, '#c9d4ee', '#8492bc', '#3c4678')); for (const k of [.92, .6, .28]) box(g, x - s * .13, hz - s * (k + .02), s * .26, s * .24, s * .06, hg(g, x - s * .13, x + s * .13, lighter(col, .3), col, darker(col, .45))); ell(g, x, hz - s * 1.13, s * .12, s * .07, '#ffd45e'); shade(g, x, hz + s * .28, s * .4, .5); }); });
    [[o.ax, '#ff5a5f'], [o.bx, '#4f8fff']].forEach(([x, col]) => stand(g, o, x, { side:[lighter(col, .1), darker(col, .25), darker(col, .65)], top:[darker(col, .32), darker(col, .05)], rim:'#eef3ff', mark:'rgba(255,255,255,.7)' }));
  } },
  boss:{ body:'#1a0628', rim:'#b03a6a', ray:'#ff9ab0', paint(g, o, D) {
    const { w, h, s, y, hz } = o, cx = w / 2; g.fillStyle = vg(g, 0, hz, '#1a0528', '#4a0f48', '#7a1c4c'); g.fillRect(0, 0, w, hz); bricks(g, 0, 0, w, hz, s * .34, '#48183f', 9, max(.8, s * .012)); g.fillStyle = vg(g, 0, hz, rgba('#1a0528', .75), rgba('#5a1040', .25)); g.fillRect(0, 0, w, hz);
    halo(g, cx, y - s * .5, s * 2.6, '#ff3a6a', .5); const ww = s * .72, wy = y - s * .35, win = new Path2D(); win.moveTo(cx - ww, hz); win.lineTo(cx - ww, wy); win.quadraticCurveTo(cx - ww, wy - s * .9, cx, wy - s * 1.35); win.quadraticCurveTo(cx + ww, wy - s * .9, cx + ww, wy); win.lineTo(cx + ww, hz); win.closePath(); fil(g, win, vg(g, wy - s * 1.35, hz, '#ff7a8a', '#b0306a', '#4a1050')); g.save(); g.clip(win); for (let i = -6; i <= 6; i++) { line(g, cx + i * s * .2, hz, cx + i * s * .2 + s * 1.2, wy - s * 1.4, s * .025, 'rgba(60,6,50,.55)'); line(g, cx + i * s * .2, hz, cx + i * s * .2 - s * 1.2, wy - s * 1.4, s * .025, 'rgba(60,6,50,.55)'); } g.restore(); strk(g, win, s * .11, '#2c0a34'); strk(g, win, s * .025, '#c98a4a');
    g.save(); g.translate(cx, hz + s * .04); g.scale(s, s); box(g, -.52, -.12, 1.04, .14, .03, '#5a1f50'); box(g, -.42, -.22, .84, .12, .03, '#6d2a5c'); const th = path('M-.34 -.2 L-.36 -.86 Q-.36 -1.02 -.24 -1.0 L-.2 -1.2 L-.08 -1.05 L0 -1.32 L.08 -1.05 L.2 -1.2 L.24 -1.0 Q.36 -1.02 .36 -.86 L.34 -.2 Z'); fil(g, th, vg(g, -1.3, -.2, '#e8b04c', '#8a4a2a')); box(g, -.24, -.92, .48, .5, .1, '#8c1a44'); for (const [a, b] of [[-.1, -.78], [.1, -.78], [0, -.62]]) ell(g, a, b, .022, .022, '#ffd45e'); box(g, -.32, -.46, .64, .13, .04, '#b0265a'); for (const f of [-1, 1]) { box(g, f * .36 - .06, -.56, .12, .38, .03, '#b87a38'); ell(g, f * .36, -.58, .08, .06, '#ffd45e'); } g.restore();
    const cols = w > s * 6.6 ? [.03, .335, .665, .97] : [.02, .98]; for (const k of cols) { const x = k * w, cw = s * .22; g.fillStyle = hg(g, x - cw, x + cw, '#8a3a6a', '#5a1c52', '#260a30'); g.fillRect(x - cw, 0, cw * 2, hz); for (const f of [-.5, 0, .5]) line(g, x + f * cw, 0, x + f * cw, hz, s * .025, 'rgba(30,4,34,.45)'); box(g, x - cw * 1.35, hz - s * .2, cw * 2.7, s * .24, s * .03, '#4a1648'); box(g, x - cw * 1.35, hz - s * .21, cw * 2.7, s * .05, s * .02, '#a04a78'); if (cols.length === 4 && abs(k - .5) < .3) continue; const f = x < cx ? 1 : -1, tx = clamp(x + f * cw * (cols.length === 2 ? 1.3 : 0), s * .3, w - s * .3), ty = y - s * .5; line(g, tx, ty + s * .06, tx, ty + s * .42, s * .075, '#c98a4a'); poly(g, [[tx - s * .13, ty - s * .02], [tx + s * .13, ty - s * .02], [tx + s * .07, ty + s * .12], [tx - s * .07, ty + s * .12]], '#5a2a30'); halo(g, tx, ty - s * .15, s * 1.3, '#ff7a3a', .5); D.flames.push([tx, ty - s * .22, s * .4]); D.lights.push([tx, ty - s * .15, s * 1.2, '#ff7a3a', k * 17]); }
    for (const x of [o.ax, o.bx]) { const bw = s * .4, b0 = 0, b1 = y - s * .55; poly(g, [[x - bw, b0], [x + bw, b0], [x + bw, b1], [x, b1 + s * .28], [x - bw, b1]], vg(g, b0, b1 + s * .28, '#4a0c3c', '#a01c48')); poly(g, [[x - bw * .84, b0], [x + bw * .84, b0], [x + bw * .84, b1 - s * .04], [x, b1 + s * .2], [x - bw * .84, b1 - s * .04]], vg(g, b0, b1, '#30082e', '#7c1440')); }
    D.crowd(0, w, hz + s * .02, s * .5, .3); checker(g, o, hz, '#4a1746', '#2f0d38'); poly(g, [[cx - s * .4, hz], [cx + s * .4, hz], [cx + w * .3, h], [cx - w * .3, h]], vg(g, hz, h, '#8c1a44', '#c22a52', '#5a1038')); for (const f of [-1, 1]) line(g, cx + f * s * .37, hz, cx + f * w * .285, h, s * .035, '#e0a848');
    for (const x of [o.ax, o.bx]) stand(g, o, x, { side:['#a05088', '#5e2460', '#260a34'], top:['#6a2a66', '#a04a86'], rim:'#e0a848', mark:'rgba(255,190,110,.65)', step:true });
  } },
  guard:{ body:'#0b1c3c', rim:'#5aa8d8', ray:'#c0ecff', paint(g, o, D) {
    const { w, h, s, y, hz } = o, cx = w / 2; bricks(g, 0, 0, w, hz, s * .27, '#2a4a74', 13, max(.8, s * .012)); g.fillStyle = vg(g, 0, hz, rgba('#071430', .7), rgba('#0f2c58', .3)); g.fillRect(0, 0, w, hz); halo(g, cx, y - s * .3, w * .45, '#5ac8ff', .3);
    const dw = min(s * .82, w * .15 + s * .3), top = y - s * 1.02; box(g, cx - dw - s * .14, top - s * .14, dw * 2 + s * .28, hz - top + s * .14, s * .06, '#0c1e3e'); for (const f of [-1, 1]) { const x0 = f < 0 ? cx - dw : cx + s * .012; box(g, x0, top, dw - s * .012, hz - top, s * .03, hg(g, x0, x0 + dw, '#6f9cc4', '#3f6a98', '#27466e')); const px = cx + f * dw * .5; box(g, px - dw * .36, hz - s * .52, dw * .72, s * .4, s * .04, 'rgba(10,30,62,.4)'); ell(g, px, y - s * .52, s * .24, s * .24, '#18335a'); ell(g, px, y - s * .52, s * .19, s * .19, rg(g, px, y - s * .52, s * .2, '#e0faff', '#7cd0f5', '#2f7ab0')); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ell(g, px + cos(a) * s * .215, y - s * .52 + sin(a) * s * .215, s * .014, s * .014, '#bfe2f5'); } line(g, cx + f * s * .1, y - s * .12, cx + f * s * .1, y + s * .12, s * .05, '#d9eefa'); }
    // Leuchtzeichen "kein Bier"
    const nx = cx, ny = top - s * .42, r = s * .27; halo(g, nx, ny, r * 3, '#ff5a7a', .45); g.save(); g.translate(nx, ny); for (const [lw, col] of [[.2, rgba('#ff5a7a', .35)], [.09, '#ff9ab0']]) { g.lineWidth = r * lw; g.strokeStyle = '#d8f6ff'; if (lw < .1) g.stroke(path(`M${-r * .4} ${-r * .3} L${-r * .34} ${r * .42} L${r * .2} ${r * .42} L${r * .26} ${-r * .3} Z M${r * .25} ${-r * .15} Q${r * .55} ${-r * .1} ${r * .22} ${r * .25}`)); g.strokeStyle = col; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.moveTo(-r * .7, -r * .7); g.lineTo(r * .7, r * .7); g.stroke(); } g.restore(); D.lights.push([nx, ny, r * 2, '#ff5a7a', 3]);
    for (const f of [-1, 1]) { const x = cx + f * (dw + s * .42), ly = y - s * 1.32; box(g, x - s * .05, ly - s * .1, s * .1, s * .12, s * .02, '#0c1e3e'); ell(g, x, ly + s * .06, s * .1, s * .13, '#a8dcf0'); halo(g, x, ly + s * .06, s * .9, '#7ad8ff', .3); D.lights.push([x, ly + s * .06, s * .6, '#7ad8ff', f * 5]); }
    D.crowd(0, cx - dw - s * .3, hz + s * .02, s * .66); D.crowd(cx + dw + s * .3, w, hz + s * .02, s * .66); checker(g, o, hz, '#2b5684', '#3d73a4'); g.save(); g.globalAlpha = .2; g.translate(0, hz * 2); g.scale(1, -1); g.beginPath(); g.rect(cx - dw, hz - s * .5, dw * 2, s * .5); g.clip(); g.fillStyle = vg(g, hz, hz - s * .5, '#a0e0ff', 'rgba(160,224,255,0)'); g.fillRect(cx - dw, hz - s * .5, dw * 2, s * .5); g.restore();
    D.front(hz - s * .8, s * 1.2, g => { const post = x => { const b = hz + s * .2; shade(g, x, b, s * .3, .6); ell(g, x, b, s * .13, s * .04, '#a87420'); box(g, x - s * .03, b - s * .72, s * .06, s * .72, s * .02, hg(g, x - s * .03, x + s * .03, '#fff0b0', '#e0a640', '#8a5a1c')); ell(g, x, b - s * .75, s * .065, s * .065, rg(g, x - s * .02, b - s * .77, s * .08, '#fffbe0', '#e8b04a')); }, rope = (a, b) => { const yy = hz - s * .46; for (const [lw, col, dy] of [[.1, '#5a0f34', 0], [.07, '#c22a58', -.008], [.018, '#ff9ab0', -.028]]) { g.beginPath(); g.moveTo(a, yy + dy * s); g.quadraticCurveTo((a + b) / 2, yy + s * .42 + dy * s, b, yy + dy * s); g.lineWidth = s * lw; g.strokeStyle = col; g.stroke(); } };
    for (const f of [-1, 1]) { const p0 = cx + f * (dw + s * .14), sp = s * 1.15; for (let i = 0; i < 4; i++) rope(p0 + f * i * sp, p0 + f * (i + 1) * sp); for (let i = 0; i < 4; i++) post(p0 + f * i * sp); } });
    for (const x of [o.ax, o.bx]) stand(g, o, x, { side:['#a8dcf5', '#4c86b8', '#16345e'], top:['#5a9ac8', '#b4e4f8'], rim:'#eefbff', gloss:'rgba(255,255,255,.35)', mark:'rgba(255,255,255,.55)' });
  } },
};

const stages = [];
function stage(o, theme, scale) {
  const key = [theme, o.w, o.h, o.y, o.s, o.ax, o.bx, scale].join(); let e = stages.find(q => q.key === key);
  if (e) { if (stages[0] !== e) { stages.splice(stages.indexOf(e), 1); stages.unshift(e); } return e; }
  const T = THEME[theme], [cv, g] = canvas(o.w, o.h, scale), D = { lights:[], flames:[], fans:[], over:null, front(y, h, paint) { const [f, q] = canvas(o.w, h, scale); q.translate(0, -y); paint(q); D.over = [f, y, h]; }, crowd(x0, x1, y, size, skip = 0) { const n = max(1, round((x1 - x0) / (size * .92))); for (let i = 0; i < n; i++) { const x = x0 + (i + .5) / n * (x1 - x0); if (skip && abs(x / o.w - .5) < skip) continue; const k = i * 7 + round(x0); D.fans.push([fan(floor(rnd(k) * 5), T.body, T.rim), x, y, size * (.88 + rnd(k + 3) * .3), rnd(k + 5) * 6]); } } };
  T.paint(g, o, D);
  g.globalCompositeOperation = 'source-over'; g.fillStyle = stops(g.createRadialGradient(o.w / 2, o.y, min(o.w, o.h) * .35, o.w / 2, o.y, hypot(o.w, o.h) * .62), [rgba(INK, 0), rgba(INK, .5)]); g.fillRect(0, 0, o.w, o.h);
  e = { key, cv, D, T }; stages.unshift(e); stages.length = min(stages.length, 3); return e;
}
const warm = [...Object.keys(SP), 'burst#ffd45e', 'burst#b6e05a', 'burst#8fd3ff', 'ring#8fd3ff', 'ring#b6e05a', 'ring#ff9b70', 'slash#b6e05a'];
const ok = (...v) => v.every(Number.isFinite);
function guarded(c, fn) {
  const old = C; c.save(); C = c; A = c.globalAlpha; c.globalCompositeOperation = 'source-over'; c.lineCap = c.lineJoin = 'round'; c.setLineDash([]);
  try { fn(); } finally { c.restore(); C = old; }
}

window.FX = {
  arena(c, time, w, h, a) {
    if (!a || !ok(w, h, a.y, a.ax, a.bx, a.size) || w < 2 || h < 2 || a.size < 2) return;
    const tm = +time || 0, th = Object.hasOwn(THEME, a.theme) ? a.theme : 'normal', o = { w:round(w), h:round(h), y:round(a.y), s:round(a.size), ax:round(a.ax), bx:round(a.bx) }; o.hz = round(o.y + o.s * .5); o.gy = o.y + o.s * .95; last = o;
    const m = c.getTransform(), scale = round(min(clamp(hypot(m.a, m.b), 1, 2), max(1, Math.sqrt(8e6 / (w * h)))) * 100) / 100, e = stage(o, th, scale), { D, T } = e; if (warm.length) spr(warm.pop());
    guarded(c, () => {
      const s0 = o.s; c.drawImage(e.cv, 0, 0, o.w, o.h);
      for (const [im, x, y, size, ph] of D.fans) { const j = abs(sin(tm * 2.6 + ph)), vis = .7 + j * .14, sh = im.height * vis, dh = size * 1.11 * vis; c.drawImage(im, 0, 0, im.width, sh, x - size / 2, y - dh, size, dh); }
      if (D.over) c.drawImage(D.over[0], 0, D.over[1], o.w, D.over[2]);
      c.globalCompositeOperation = 'lighter';
      for (const [x, y, r, col, ph] of D.lights) put('glow' + col, x, y, r * 2, .3 + .1 * sin(tm * 2.7 + ph) + .05 * sin(tm * 7.3 + ph * 2));
      for (const x of [o.ax, o.bx]) { const k = sin(tm * .8 + x) * s0 * .05; c.globalAlpha = A * .3; c.drawImage(spr('beam' + T.ray), x - s0 * 1.25 + k, 0, s0 * 2.5, o.gy + s0 * .1); put('glow' + T.ray, x, o.y, s0 * 2.7, .16); }
      c.globalCompositeOperation = 'source-over';
      for (const [x, y, size] of D.flames) for (let k = 0; k < 3; k++) { const f = sin(tm * (6 + k) + x + k * 2); put('flame', x + (k - 1) * size * .22, y + (k === 1 ? -size * .12 : size * .1), size * (k === 1 ? .8 : .55) * (1 + f * .07), .95, f * .1 + (k - 1) * -.12, k ? 1 : -1, 1 + f * .12); }
      for (let k = 0; k < 9; k++) { const u = fract(tm * .07 * (1 + rnd(k)) + rnd(k + 9)), sd = k % 2 ? 1 - rnd(k + 4) * .16 : rnd(k + 4) * .16; put('bubble', sd * w + sin(tm + k) * s0 * .06, h * (1 - u), s0 * (.06 + rnd(k + 2) * .08), sin(u * PI) * .55); }
    });
  },
  move(c, id, p, a, b, size, t, big) {
    if (!Object.hasOwn(MOVE, id) || !a || !ok(p, a[0], a[1], size) || p <= 0 || p >= 1 || size < 2) return;
    const e = b && ok(b[0], b[1]) ? b : a;
    [ax, ay, bx, by] = [a[0], a[1], e[0], e[1]]; s = size * (big ? 1.1 : 1);
    d = bx < ax ? -1 : bx > ax ? 1 : last && abs(ax - last.bx) < abs(ax - last.ax) ? -1 : 1; dist = max(abs(bx - ax), 1); elev = Math.atan2(by - ay, dist);
    guarded(c, () => MOVE[id](p));
  },
  aura(c, kind, x, y, size, time) {
    if (!Object.hasOwn(AURA, kind) || !ok(x, y, size) || size < 2) return;
    guarded(c, () => AURA[kind](x, y, size, +time || 0));
  },
  hit(c, x, y, size, k, crit) {
    if (!ok(x, y, size, k) || k <= 0 || size < 2) return;
    guarded(c, () => {
      const i = 1 - min(1, k), e = outE(i), z = size * (crit ? 1.45 : 1), f = 1 - i * i; glow(x, y, z * 1.5, crit ? '#ffb52e' : '#ffffff', f * .7); ringOut(x, y, z * 1.35, crit ? '#ffb52e' : '#d9e4f2', i);
      if (crit) put('burst#ff6a5c', x, y, z * 1.95 * (.5 + .5 * e), f, .3 - i * .2); put('burst#ffd45e', x, y, z * (crit ? 1.45 : 1.3) * (.5 + .5 * e), f, i * .35);
      const n = crit ? 12 : 7; for (let q = 0; q < n; q++) { const an = q / n * TAU + .3, r = z * (.55 + e * .75); put('streak#ffe9a8', x + cos(an) * r, y + sin(an) * r, z * .5 * (1 - i * .6), f, an); } if (crit) debris(x, y, 8, ['star'], i, z * 1.25, z * .32, 301, .3);
    });
  }
};
})();
