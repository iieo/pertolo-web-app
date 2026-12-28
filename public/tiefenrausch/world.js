(() => {
'use strict';
const TAU = Math.PI * 2, NIGHT = '#061228', HONEY = '#ffe08a', FOAM = '#7df0c8';
const rnd = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fract = v => v - Math.floor(v);
const share = v => clamp(+v || 0, 0, 1);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const lighter = (h, k) => mixc(h, '#ffffff', k), darker = (h, k) => mixc(h, NIGHT, k);

const regions = [
  { id: 'riff', name: 'Korallenriff', x: .2, y: .59, r: .106 },
  { id: 'kelp', name: 'Kelpwald', x: .36, y: .38, r: .106 },
  { id: 'nord', name: 'Nordmeer', x: .52, y: .15, r: .106 },
  { id: 'arktis', name: 'Arktis', x: .82, y: .13, r: .106 },
  { id: 'mangrove', name: 'Mangroven', x: .12, y: .28, r: .106 },
  { id: 'wrack', name: 'Schiffsfriedhof', x: .6, y: .45, r: .106 },
  { id: 'graben', name: 'Tiefseegraben', x: .46, y: .73, r: .106 },
  { id: 'vulkan', name: 'Vulkanschlote', x: .74, y: .8, r: .106 },
  { id: 'stadt', name: 'Versunkene Stadt', x: .86, y: .46, r: .106 },
  { id: 'suedsee', name: 'Südsee', x: .24, y: .9, r: .106 }
];
const links = [[0, 4], [0, 9], [0, 1], [1, 4], [1, 2], [1, 5], [2, 3], [2, 5], [3, 8], [5, 8], [5, 6], [6, 0], [6, 9], [6, 7], [7, 8]];
// Wasserfarbe im Flachen je Region und Höhe des Schelfs (der Graben fällt ab).
const SHELF = [['#35d0c0', 1], ['#2aa57c', .9], ['#5ab4d8', .85], ['#a6e4f2', 1], ['#5fae6a', 1], ['#3f93a0', .8], ['#1a1240', -.9], ['#a0466a', .85], ['#38b4d0', .95], ['#5be0cc', 1.05]];

function canvas(w, h, scale = 1) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * scale)); cv.height = Math.max(1, Math.ceil(h * scale));
  const g = cv.getContext('2d'); g.scale(scale, scale); g.lineCap = g.lineJoin = 'round';
  return [cv, g];
}
const store = {};
const once = (key, make) => store[key] || (store[key] = make());
const glowSprite = col => once('glow' + col, () => {
  const [cv, g] = canvas(96, 96), r = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  r.addColorStop(0, rgba(col, 1)); r.addColorStop(.18, rgba(col, .62)); r.addColorStop(.45, rgba(col, .2)); r.addColorStop(.75, rgba(col, .05)); r.addColorStop(1, rgba(col, 0));
  g.fillStyle = r; g.fillRect(0, 0, 96, 96); return cv;
});
const puffSprite = col => once('puff' + col, () => {
  const [cv, g] = canvas(64, 64), r = g.createRadialGradient(28, 24, 2, 32, 32, 32);
  r.addColorStop(0, rgba(lighter(col, .3), .85)); r.addColorStop(.5, rgba(col, .5)); r.addColorStop(1, rgba(col, 0));
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return cv;
});
const bubbleSprite = () => once('bubble', () => {
  const [cv, g] = canvas(32, 32), r = g.createRadialGradient(16, 16, 6, 16, 16, 14);
  r.addColorStop(0, 'rgba(255,250,225,.08)'); r.addColorStop(.7, 'rgba(255,246,214,.3)'); r.addColorStop(1, 'rgba(255,252,240,.9)');
  g.fillStyle = r; g.beginPath(); g.arc(16, 16, 14, 0, TAU); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(11, 10, 3.4, 2.2, -.7, 0, TAU); g.fill(); return cv;
});
const dotSprite = () => once('dot', () => {
  const [cv, g] = canvas(32, 32), r = g.createRadialGradient(12, 11, 1, 16, 16, 12);
  g.fillStyle = 'rgba(58,26,4,.85)'; g.beginPath(); g.arc(16, 16, 14, 0, TAU); g.fill();
  r.addColorStop(0, '#fffbe0'); r.addColorStop(.35, '#ffd95e'); r.addColorStop(1, '#f09a1c'); g.fillStyle = r; g.beginPath(); g.arc(16, 16, 11, 0, TAU); g.fill(); return cv;
});
// Kachelbares Zellrauschen, hell an den Zellgrenzen.
const caustic = () => once('caustic', () => {
  const n = 256, cells = 6, [cv, g] = canvas(n, n), im = g.createImageData(n, n), pts = [];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + .1 + rnd(i * 13 + j * 57) * .8) / cells, (j + .1 + rnd(i * 31 + j * 17 + 5) * .8) / cells]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const px = x / n + Math.sin(y / n * TAU * 2) * .012, py = y / n + Math.sin(x / n * TAU * 3) * .012;
    let a = 9, b = 9;
    for (const p of pts) {
      let dx = Math.abs(px - p[0]), dy = Math.abs(py - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy);
      const d = dx * dx + dy * dy; if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    const v = Math.pow(1 - Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) * cells * 1.5), 5), o = (y * n + x) * 4;
    im.data[o] = 190; im.data[o + 1] = 250; im.data[o + 2] = 255; im.data[o + 3] = v * 255;
  }
  g.putImageData(im, 0, 0); return cv;
});
const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
}
const fbm = (x, y) => noise(x, y) * .55 + noise(x * 2.1 + 7, y * 2.1 + 3) * .29 + noise(x * 4.3 + 1, y * 4.3 + 9) * .16;

// ---------- Zeichenhelfer ----------
function grad(g, x0, y0, x1, y1, ...cols) { const l = g.createLinearGradient(x0, y0, x1, y1); cols.forEach((s, i) => l.addColorStop(i / (cols.length - 1), s)); return l; }
function ell(g, x, y, rx, ry, fill, rot = 0) { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fill(); }
function poly(g, pts, fill, stroke, lw) { g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.stroke(); } }
function curve(g, pts, col, lw) { g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 4) g.lineTo(pts[2], pts[3]); else if (pts.length === 6) g.quadraticCurveTo(...pts.slice(2)); else g.bezierCurveTo(...pts.slice(2)); g.stroke(); }
function shade(g, x, y, w, a = .35) { g.save(); g.translate(x, y); g.scale(w, w * .3); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1); r.addColorStop(0, rgba(NIGHT, a)); r.addColorStop(1, rgba(NIGHT, 0)); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore(); }
function smooth(g, p) {
  const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath(); g.moveTo(...m(p[n - 1], p[0]));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(p[i][0], p[i][1], ...m(p[i], p[(i + 1) % n]));
  g.closePath();
}
function ring(seed, rx, ry, x = 0, y = 0, rough = .06) {
  const p = [];
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, r = 1 + Math.sin(a * 3 + seed) * rough + Math.sin(a * 5 + seed * 2.3) * rough * .6 + (rnd(seed + i) - .5) * rough * .7; p.push([x + Math.cos(a) * rx * r, y + Math.sin(a) * ry * r]); }
  return p;
}
function rock(g, x, y, w, h, col, seed) {
  const p = [], n = 9;
  for (let i = 0; i <= n; i++) { const a = Math.PI * (1 - i / n), r = .82 + rnd(seed + i * 3.1) * .32; p.push([x + Math.cos(a) * w * .5 * r, y - Math.pow(Math.sin(a), .75) * h * r]); }
  p.push([x + w * .42, y + w * .1], [x, y + w * .15], [x - w * .42, y + w * .1]);
  g.save(); smooth(g, p); g.fillStyle = grad(g, x - w * .4, y - h, x + w * .35, y + h * .2, lighter(col, .35), col, darker(col, .45)); g.fill(); g.clip();
  for (let i = 0; i < 7; i++) ell(g, x + (rnd(seed + i * 11) - .5) * w * .8, y - h * rnd(seed + i * 13) * .85, w * .05, w * .03, rgba(i % 2 ? lighter(col, .5) : darker(col, .5), .35));
  g.restore();
}
// Sockel: unregelmäßige Platte mit Klippe, Brandung und feiner Körnung.
function slab(g, seed, top, mid, side, o = {}) {
  const rx = o.rx || 96, ry = o.ry || 45, y = 10, d = o.d || 17;
  g.save(); g.translate(0, y + d + 4); g.scale(1, .5); const sh = g.createRadialGradient(0, 0, 60, 0, 0, 122); sh.addColorStop(0, rgba(NIGHT, .75)); sh.addColorStop(1, rgba(NIGHT, 0)); g.fillStyle = sh; g.fillRect(-130, -130, 260, 260); g.restore();
  smooth(g, ring(seed, rx + 7, ry + 5, 0, y + d - 1)); g.fillStyle = 'rgba(214,250,250,.28)'; g.fill();
  smooth(g, ring(seed, rx + 3, ry + 2, 0, y + d)); g.fillStyle = 'rgba(232,255,252,.6)'; g.fill();
  for (let k = d; k > 0; k -= .8) { smooth(g, ring(seed, rx - k * .12, ry, 0, y + k)); g.fillStyle = mixc(side, darker(side, .62), k / d); g.fill(); }
  g.lineWidth = 1.3; for (let i = 0; i < 34; i++) { const a = rnd(seed + i * 3) * Math.PI, px = Math.cos(a) * rx * .95, py = y + Math.sin(a) * ry * .97; g.strokeStyle = rgba(i % 2 ? darker(side, .65) : lighter(side, .3), .4); g.beginPath(); g.moveTo(px, py + 2); g.lineTo(px + (rnd(i) - .5) * 3, py + d * (.4 + rnd(seed + i) * .5)); g.stroke(); }
  g.save(); smooth(g, ring(seed, rx, ry, 0, y)); const f = g.createRadialGradient(-22, -8, 6, 0, y, 100); f.addColorStop(0, lighter(top, .22)); f.addColorStop(.5, top); f.addColorStop(1, mid); g.fillStyle = f; g.fill(); g.clip();
  for (let i = 0; i < 46; i++) { const a = rnd(seed + i * 7) * TAU, q = Math.sqrt(rnd(seed + i * 5)); ell(g, Math.cos(a) * q * rx, y + Math.sin(a) * q * ry, 1 + rnd(i) * 3.4, .7 + rnd(i) * 1.4, rgba(i % 2 ? darker(mid, .35) : lighter(top, .5), .3)); }
  if (o.inner) o.inner(g);
  g.restore();
  smooth(g, ring(seed, rx - .8, ry - .8, 0, y)); g.strokeStyle = rgba(lighter(top, .65), .75); g.lineWidth = 1.7; g.stroke();
}
function strokes(g, segs, col, tip) {
  const pass = (scale, off, f) => { for (const s of segs) { g.strokeStyle = f(s); g.lineWidth = Math.max(.9, s[4] * scale); g.beginPath(); g.moveTo(s[0] - s[4] * off, s[1] - s[4] * off); g.lineTo(s[2] - s[4] * off, s[3] - s[4] * off); g.stroke(); } };
  const c = s => mixc(col, tip, s[5]);
  pass(1.25, 0, s => darker(c(s), .5)); pass(.85, .06, c); pass(.26, .22, s => lighter(c(s), .5));
}
function branch(g, x, y, h, col, tip, seed, spread = .5, depth = 4) {
  const segs = [];
  (function grow(x, y, len, a, w, d, k) {
    const mx = x + Math.cos(a) * len, my = y + Math.sin(a) * len;
    segs.push([x, y, mx, my, w, 1 - d / depth]); if (d <= 1) return;
    const n = d === depth ? 3 : 2;
    for (let i = 0; i < n; i++) grow(mx, my, len * (.72 + rnd(k + i * 3) * .2), a + (i - (n - 1) / 2) * spread * (n === 3 ? 1.15 : 1.5) + (rnd(k * 1.7 + i) - .5) * .35, w * .76, d - 1, k * 2.1 + i + 1);
  })(x, y, h * .32, -Math.PI / 2, h * .13, depth, seed);
  shade(g, x, y, h * .35); strokes(g, segs, col, tip);
}
function fan(g, x, y, h, col, seed) {
  shade(g, x, y, h * .4); g.save(); g.translate(x, y);
  const p = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI + .35 + (Math.PI - .7) * i / 16, r = h * (.92 + .1 * Math.sin(i * 1.9 + seed)); p.push([Math.cos(a) * r * .62, Math.sin(a) * r]); }
  poly(g, [[0, 0], ...p], grad(g, 0, -h, 0, 0, lighter(col, .4), col, darker(col, .4)), darker(col, .45), 1.6);
  p.forEach((q, i) => curve(g, [0, 0, q[0] * .3, q[1] * .6, q[0] * .97, q[1] * .97], i % 2 ? rgba(darker(col, .5), .5) : rgba(lighter(col, .7), .7), 1.3));
  for (const k of [.5, .72, .88]) { g.strokeStyle = rgba(lighter(col, .6), .45); g.lineWidth = 1.3; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0] * k, q[1] * k) : g.moveTo(q[0] * k, q[1] * k)); g.stroke(); }
  g.restore();
}
function brain(g, x, y, r, col) {
  shade(g, x, y + 1, r * 1.4, .5); g.save(); g.beginPath(); g.ellipse(x, y, r, r * .85, 0, Math.PI, 0); g.ellipse(x, y, r, r * .25, 0, 0, Math.PI); g.closePath();
  const f = g.createRadialGradient(x - r * .35, y - r * .6, r * .1, x, y - r * .2, r * 1.15); f.addColorStop(0, lighter(col, .5)); f.addColorStop(.5, col); f.addColorStop(1, darker(col, .45)); g.fillStyle = f; g.fill(); g.clip();
  g.strokeStyle = rgba(darker(col, .5), .55); g.lineWidth = r * .08;
  for (let k = -3; k <= 3; k++) { g.beginPath(); for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI, px = x + k / 3.4 * r * Math.sin(a) + Math.sin(i * 1.5 + k) * r * .07, py = y + r * .12 - Math.sin(a / 2) * r; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
  g.restore();
}
function tubes(g, x, y, h, col, seed, n = 4) {
  shade(g, x, y, h * .6);
  for (let i = 0; i < n; i++) {
    const m = i - (n - 1) / 2, w = h * (.24 + rnd(seed + i) * .06), tx = x + m * h * .24, th = h * (.55 + rnd(seed + i * 5) * .45), ox = tx + m * h * .1;
    g.beginPath(); g.moveTo(tx - w * .36, y + 2); g.quadraticCurveTo(tx - w * .5, y - th * .5, ox - w * .55, y - th); g.lineTo(ox + w * .55, y - th); g.quadraticCurveTo(tx + w * .5, y - th * .5, tx + w * .36, y + 2); g.fillStyle = grad(g, tx - w * .5, 0, tx + w * .6, 0, lighter(col, .35), col, darker(col, .5)); g.fill();
    ell(g, ox, y - th, w * .58, w * .27, lighter(col, .5)); ell(g, ox, y - th + w * .04, w * .4, w * .16, darker(col, .6));
  }
}
function starfish(g, x, y, r, col, rot) {
  g.save(); g.translate(x, y); g.scale(1, .62); g.rotate(rot);
  for (const [s, k] of [[darker(col, .4), .42], [col, .24]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? r * .42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = g.strokeStyle = s; g.lineWidth = r * k; g.fill(); g.stroke(); }
  g.restore();
}
function grass(g, x, y, h, col, seed, n = 7) { for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, l = h * (.6 + rnd(seed + i) * .4); curve(g, [x + k * h * .2, y, x + k * h * .25, y - l * .6, x + k * h * .55, y - l], mixc(darker(col, .35), lighter(col, .3), i % 3 / 2), Math.max(1.4, h * .09)); } }
function leafy(g, x, y, r, col, seed) {
  for (let q = 0; q < 3; q++) for (let i = 0; i < 26; i++) {
    const a = rnd(seed + i * 3 + q * 50) * TAU, d = Math.sqrt(rnd(seed + i * 7 + q * 31)) * r * [1, .84, .62][q], s = r * (.2 + rnd(seed + i + q) * .1);
    ell(g, x + Math.cos(a) * d - q * r * .1, y + Math.sin(a) * d * .66 - q * r * .13, s, s * .7, [darker(col, .5), rgba(col, .95), mixc(col, '#dcf58a', .5)][q], a);
  }
}

// ---------- Dioramen (Einheit: 100 = Inselradius) ----------
function kelpStalk(g, x, y, h, seed, col) {
  const n = Math.round(h / 11), P = i => [x + Math.sin(i * .55 + seed) * 4 * (i / n) + (rnd(seed) - .5) * 16 * (i / n) ** 2, y - h * i / n];
  g.strokeStyle = darker(col, .35); g.lineWidth = 3.2; g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...P(i)); g.stroke();
  for (let i = 1; i <= n; i++) {
    const [px, py] = P(i), s = i % 2 ? 1 : -1, l = 24 - 10 * i / n, a = -.45 - rnd(seed + i) * .5, ex = px + s * Math.cos(a) * l, ey = py + Math.sin(a) * l, c = mixc(col, '#d8f58a', i / n * .75);
    g.fillStyle = grad(g, px, py, ex, ey, darker(c, .3), c); g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + s * l * .35, py - l * .75, ex, ey); g.quadraticCurveTo(px + s * l * .7, py + l * .22, px, py); g.fill();
    curve(g, [px, py, px + s * l * .45, py - l * .35, ex, ey], rgba('#f0ffc0', .5), .8); ell(g, px + s * 2.6, py, 2.5, 2.9, '#e8d36a');
  }
}
function berg(g, x, y, w, h, seed, lean = 0) {
  const ax = x + lean * w, L = [x - w * .5, y], R = [x + w * .5, y], F = [x + w * .08, y + w * .13], T = [ax, y - h], S = [x - w * .3, y - h * (.48 + rnd(seed) * .14)], Q = [x + w * .33, y - h * (.42 + rnd(seed + 3) * .2)], M = [x + w * .02, y - h * .42];
  shade(g, x, y + 3, w * .72, .4);
  poly(g, [L, S, T, M, F], grad(g, L[0], T[1], F[0], y, '#ffffff', '#d3f2fb', '#7cc7e6')); poly(g, [F, M, T, Q, R], grad(g, M[0], T[1], R[0], y, '#a5daf0', '#4f9fd0', '#265f9c'));
  poly(g, [S, T, M], 'rgba(255,255,255,.75)'); poly(g, [M, Q, R], 'rgba(20,70,130,.22)'); poly(g, [L, S, [x - w * .16, y - h * .2]], 'rgba(120,200,232,.45)');
  curve(g, [T[0], T[1], M[0], M[1]], 'rgba(255,255,255,.95)', 1.4); curve(g, [M[0], M[1], F[0], F[1]], 'rgba(255,255,255,.7)', 1.2); curve(g, [Q[0], Q[1], M[0], M[1]], 'rgba(220,246,255,.55)', 1);
}
function mast(g, x, y, h, lean, w = 3.6) { curve(g, [x, y, x + lean, y - h], '#2e1c1c', w + 1.6); curve(g, [x, y, x + lean, y - h], '#a77549', w); curve(g, [x - .8, y, x + lean - .8, y - h], '#dcae76', w * .3); }
function sail(g, x, y, w, h, rot, seed) {
  g.save(); g.translate(x, y); g.rotate(rot); const p = [[-w / 2, 0], [w / 2, 0]];
  for (let i = 0; i <= 8; i++) p.push([w / 2 * 1.06 - w * 1.12 * i / 8, h * (i % 2 ? .68 + rnd(seed + i) * .2 : .9 + rnd(seed + i) * .2)]);
  poly(g, p, grad(g, -w / 2, 0, w / 2, h, '#fff4d8', '#d9c69d', '#8f8570'), '#4d3b33', 1.5);
  for (const k of [-.25, 0, .25]) curve(g, [k * w, 1, k * w * 1.3, h * .5, k * w, h * .7], 'rgba(90,70,54,.35)', 1.2);
  ell(g, w * .16, h * .4, w * .09, h * .1, '#1d3c50'); ell(g, -w * .22, h * .55, w * .06, h * .07, '#1d3c50');
  curve(g, [-w / 2 - 4, 0, w / 2 + 4, 0], '#5b3828', 3.4); g.restore();
}
function column(g, x, y, h, w, broken) {
  shade(g, x, y, w * 1.5, .4); g.fillStyle = grad(g, x - w / 2, 0, x + w / 2, 0, '#f4fff6', '#b5d9d0', '#4f8d97');
  if (broken) { g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h * .9); g.lineTo(x - w * .15, y - h); g.lineTo(x + w * .1, y - h * .82); g.lineTo(x + w / 2, y - h * .93); g.lineTo(x + w / 2, y); g.fill(); } else g.fillRect(x - w / 2, y - h, w, h);
  for (const k of [-.18, .1, .32]) curve(g, [x + k * w, y - 1, x + k * w, y - h * .85], 'rgba(38,92,110,.45)', w * .1);
  g.fillStyle = '#dff5ea'; g.fillRect(x - w * .72, y - w * .3, w * 1.44, w * .38); if (!broken) { g.fillRect(x - w * .75, y - h - w * .15, w * 1.5, w * .42); }
}
function palm(g, x, y, h, lean, seed) {
  const tx = x + lean, ty = y - h; let px = x, py = y;
  for (let i = 1; i <= 14; i++) { const k = i / 14, nx = x + lean * k * k, ny = y - h * k, w = 7.5 - k * 3.4; curve(g, [px, py, nx, ny], '#4c2c20', w + 2); curve(g, [px, py, nx, ny], i % 2 ? '#b98551' : '#96663f', w); curve(g, [px - w * .25, py, nx - w * .25, ny], 'rgba(255,226,170,.55)', w * .22); px = nx; py = ny; }
  const frond = (a, l, c) => {
    const ex = tx + Math.cos(a) * l, ey = ty + Math.sin(a) * l * .55 + l * .34, mx = tx + Math.cos(a) * l * .55, my = ty + Math.sin(a) * l * .5 - l * .24;
    const up = [], dn = []; for (let i = 0; i <= 9; i++) { const k = i / 9, m = 1 - k, qx = m * m * tx + 2 * m * k * mx + k * k * ex, qy = m * m * ty + 2 * m * k * my + k * k * ey, w = l * .2 * Math.sin(Math.PI * Math.min(1, k * .85 + .1)) * (i % 2 ? 1 : .5); up.push([qx, qy - w * .6]); dn.unshift([qx, qy + w]); }
    poly(g, [...up, ...dn], c, darker(c, .5), .9); curve(g, [tx, ty, mx, my, ex, ey], rgba('#f1ffb8', .75), 1.1);
  };
  for (const a of [-2.7, -.45, -1.95, -1.15]) frond(a, h * .55, '#1d8a4c');
  for (const a of [2.95, .2, 2.35, .8]) frond(a, h * .56, '#35b85a');
  for (const [a, b] of [[-3, 3], [3, 4], [0, 6]]) { ell(g, tx + a, ty + b, 3.4, 3.6, '#4c2a1c'); ell(g, tx + a - 1, ty + b - 1, 1.1, 1.2, '#c08a5c'); }
}
function lavaLine(g, pts) { g.save(); g.lineCap = 'round'; for (const [c, w] of [['rgba(255,72,20,.35)', 11], ['#c62a12', 6.4], ['#ff7a1c', 4.2], ['#ffd94e', 1.9]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke(); } g.restore(); }
function tentacle(g, x, y, h, dir, seed) {
  const p = []; for (let i = 0; i <= 22; i++) { const k = i / 22, a = -Math.PI / 2 + dir * (Math.sin(k * 3.1 + seed) * .5 + Math.max(0, k - .5) * 6.2); const q = p[i - 1] || [x, y]; p.push(i ? [q[0] + Math.cos(a) * h * .062, q[1] + Math.sin(a) * h * .062] : q); }
  const seg = (col, f, o = 0) => { for (let i = 1; i < p.length; i++) { const w = h * .17 * (1 - i / p.length * .82) * f; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(p[i - 1][0] + o * w, p[i - 1][1]); g.lineTo(p[i][0] + o * w, p[i][1]); g.stroke(); } };
  seg('#2a0f45', 1.3); seg('#a447c2', 1); seg('#e78bea', .3, -dir * .8);
  for (let i = 2; i < 20; i += 2) { const w = h * .05 * (1 - i / 26); ell(g, p[i][0] + dir * w * .9, p[i][1], w * .62, w * .62, '#ffd9f2'); }
}

const glowAt = (c, col, x, y, r, a) => { c.globalAlpha = a; const im = glowSprite(col); c.drawImage(im, x - r, y - r, r * 2, r * 2); };
const lit = (c, f) => { c.globalCompositeOperation = 'lighter'; f(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
function rising(c, t, im, x, y, n, h, r0, r1, a, seed, speed = .16, drift = 8) {
  for (let i = 0; i < n; i++) { const p = fract(rnd(seed + i * 3) + t * speed * (.8 + rnd(seed + i) * .4)), r = r0 + (r1 - r0) * p; c.globalAlpha = a * Math.min(1, p * 6, (1 - p) * 2.2); c.drawImage(im, x + Math.sin(t * .9 + i * 2 + p * 5) * drift * p - r, y - h * p - r, r * 2, r * 2); }
  c.globalAlpha = 1;
}
function fishy(c, x, y, s, dir, col, stripe, wag) {
  c.fillStyle = darker(col, .6); c.beginPath(); c.ellipse(x, y, s * 1.12, s * .74, 0, 0, TAU); c.fill();
  c.fillStyle = col; c.beginPath(); c.moveTo(x - dir * s * .7, y); c.lineTo(x - dir * s * 1.7, y - s * .65 + wag); c.lineTo(x - dir * s * 1.7, y + s * .65 + wag); c.fill();
  c.beginPath(); c.ellipse(x, y, s, s * .62, 0, 0, TAU); c.fill(); c.fillStyle = stripe; c.fillRect(x - s * .3, y - s * .56, s * .34, s * 1.12);
  c.fillStyle = '#101a2c'; c.beginPath(); c.arc(x + dir * s * .6, y - s * .12, s * .16, 0, TAU); c.fill();
}

const ART = [
  { // Korallenriff
    base(g) {
      slab(g, 1.4, '#ffe2ab', '#e8b27c', '#c97f6c', { inner: g => { smooth(g, ring(5, 40, 13, 18, 34)); g.fillStyle = grad(g, 0, 20, 0, 48, '#9ff4e2', '#2fb9bd'); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.5; g.stroke(); } });
      rock(g, -4, -14, 78, 24, '#9a6fa8', 3); fan(g, 40, -10, 74, '#a366e8', 2); branch(g, -44, -2, 80, '#e23f86', '#ffb3c8', 3); tubes(g, 2, -16, 56, '#ffc23d', 5, 4);
      branch(g, 74, 14, 44, '#ff7a3a', '#ffd9a0', 7, .55); brain(g, -10, 14, 19, '#ff7f66'); brain(g, 26, 10, 12, '#4fc99a'); grass(g, -76, 16, 26, '#2fae86', 2); grass(g, 54, 18, 18, '#2fae86', 6);
      starfish(g, -52, 32, 8, '#ff8a4a', .3); ell(g, -26, 40, 4.5, 3, '#fff0f4'); ell(g, -70, 26, 3, 2, '#ffd2e2');
    },
    live(c, t) { for (let i = 0; i < 4; i++) { const a = t * .45 + i * 1.6, d = Math.sin(a) > 0 ? -1 : 1; fishy(c, Math.cos(a) * 82, -38 + Math.sin(a) * 18 - i * 6, 6, d, i % 2 ? '#ff8a3a' : '#ffd84f', '#fffbe8', Math.sin(t * 7 + i) * 2); } }
  },
  { // Kelpwald
    base(g) {
      slab(g, 2.7, '#3f8a5c', '#1f5a50', '#1c4a4c'); rock(g, -52, 6, 40, 18, '#3c7070', 4); rock(g, 60, 8, 34, 22, '#356468', 9);
      [[-60, -14, 100], [-32, -20, 126], [2, -22, 136], [36, -18, 118], [66, -10, 92]].forEach(([x, y, h], i) => kelpStalk(g, x, y, h, i * 2.7 + 1, '#1f7a56'));
    },
    sway: [
      { y: 4, a: .05, p: 0, draw(g) { [[-76, 4, 82], [-18, 0, 110], [20, 2, 116], [52, 4, 94]].forEach(([x, y, h], i) => kelpStalk(g, x, y, h, i * 3.3 + 4, '#2fa05c')); } },
      { y: 24, a: .065, p: 1.3, draw(g) { [[-46, 22, 88], [2, 26, 78], [78, 18, 66]].forEach(([x, y, h], i) => kelpStalk(g, x, y, h, i * 4.1 + 9, '#59b944')); grass(g, -70, 28, 24, '#8fd65a', 3); grass(g, 34, 34, 22, '#8fd65a', 5); } }
    ],
    live(c, t) { lit(c, () => { for (let i = 0; i < 6; i++) glowAt(c, '#c8ff8a', Math.sin(t * .4 + i * 2.2) * 70, -44 + Math.cos(t * .5 + i * 1.7) * 44, 8, .35 + .3 * Math.sin(t * 1.6 + i * 2)); }); }
  },
  { // Nordmeer
    back(c, t) {
      const im = once('aurora', () => { const [cv, g] = canvas(8, 128); g.fillStyle = grad(g, 0, 0, 0, 128, 'rgba(190,110,255,0)', 'rgba(170,120,255,.55)', 'rgba(90,240,200,.85)', 'rgba(110,255,190,.95)', 'rgba(90,255,190,0)'); g.fillRect(0, 0, 8, 128); return cv; });
      lit(c, () => { for (let b = 0; b < 2; b++) for (let i = 0; i < 34; i++) { const k = i / 33, x = -112 + k * 224, y = -104 + b * 24 + Math.sin(k * 6 + t * .5 + b * 2) * 13, h = 62 + Math.sin(k * 11 - t * .7 + b) * 16; c.globalAlpha = (.42 - b * .1) * Math.sin(k * Math.PI) * (.72 + .28 * Math.sin(k * 23 + t * 1.3)); c.drawImage(im, x, y - h * .3, 7.4, h); } });
    },
    base(g) {
      slab(g, 3.9, '#3f86ae', '#2a5f90', '#3b7fae', { d: 11, inner: g => { for (let i = 0; i < 16; i++) { const x = (rnd(i * 3) - .5) * 180, y = 12 + (rnd(i * 5) - .2) * 40; curve(g, [x - 9, y, x - 3, y - 3, x, y, x + 3, y + 3, x + 9, y], 'rgba(190,236,250,.5)', 1.4); } } });
      berg(g, -50, 2, 66, 82, 2, -.05); berg(g, 58, 0, 54, 62, 5, .08); berg(g, 4, 8, 76, 118, 8, .06);
      for (const [x, y, w] of [[-72, 24, 15], [-24, 35, 12], [84, 20, 10], [30, 24, 11]]) { poly(g, [[x - w, y + 3], [x - w * .5, y - 3], [x + w * .6, y - 3], [x + w, y + 3], [x + w * .3, y + 8], [x - w * .6, y + 8]], '#5aa3cb'); poly(g, [[x - w, y], [x - w * .5, y - 6], [x + w * .6, y - 6], [x + w, y], [x + w * .3, y + 4], [x - w * .6, y + 4]], '#f4fdff'); }
      g.save(); g.translate(58, 32); g.scale(.92, .92); curve(g, [0, 0, 1, -34], '#6b4028', 3); poly(g, [[-15, -32], [17, -32], [20, -10], [-12, -10]], '#fff3dc', '#5c2a2a', 1.4); for (const k of [-10, 1, 11]) poly(g, [[k, -31], [k + 5, -31], [k + 7, -11], [k + 2, -11]], '#e2453f');
      g.beginPath(); g.moveTo(-28, -10); g.quadraticCurveTo(-24, 9, 0, 9); g.quadraticCurveTo(26, 9, 30, -14); g.quadraticCurveTo(32, -22, 25, -20); g.quadraticCurveTo(22, -4, 0, -4); g.quadraticCurveTo(-18, -4, -28, -10); g.fillStyle = grad(g, 0, -10, 0, 9, '#c58850', '#5e3423'); g.fill(); g.strokeStyle = '#341c18'; g.lineWidth = 1.3; g.stroke();
      ['#ffd257', '#e2453f', '#f4fdff', '#3f9fce'].forEach((k, i) => { ell(g, -14 + i * 10, 1, 4.4, 4.4, '#2e1a18'); ell(g, -14 + i * 10, 1, 3.4, 3.4, k); }); g.restore();
    }
  },
  { // Arktis
    base(g) {
      slab(g, 5.2, '#ffffff', '#cfeafa', '#8fcbe8', { d: 20, inner: g => { ell(g, 40, 34, 30, 11, '#4aa3cf'); ell(g, 40, 35, 27, 9, '#1d5f96'); ell(g, 34, 33, 11, 2.4, 'rgba(255,255,255,.35)'); } });
      g.save(); smooth(g, [[-104, 4], [-78, -38], [-50, -50], [-20, -34], [6, -48], [44, -62], [80, -30], [100, 4], [40, 2], [0, -4], [-50, 2]]); g.fillStyle = grad(g, 0, -60, 0, 6, '#ffffff', '#d9f0fb', '#a3d0ea'); g.fill(); g.restore();
      for (const [x, y, h] of [[-78, -8, 40], [-60, -18, 50], [82, -8, 38]]) { shade(g, x, y, 14); for (let k = 0; k < 3; k++) { const w = h * (.36 - k * .08), yy = y - h * .28 * k; poly(g, [[x - w, yy], [x, yy - h * .5], [x + w, yy], [x, yy + h * .06]], '#24705f'); poly(g, [[x - w * .8, yy - h * .08], [x, yy - h * .5], [x + w * .55, yy - h * .18], [x + w * .1, yy - h * .14], [x - w * .2, yy - h * .04]], '#f6fdff'); } }
      for (const [x, h, k] of [[34, 46, 0], [47, 66, .1], [60, 40, .25]]) { poly(g, [[x - 7, -14], [x - 6 + k * h, -h - 4], [x + k * h, -h - 16], [x + 2, -12]], '#d4fbff'); poly(g, [[x + 2, -12], [x + k * h, -h - 16], [x + 7 + k * h, -h - 2], [x + 9, -14]], '#58b6de'); }
      shade(g, -16, 20, 52, .4); g.beginPath(); g.ellipse(-18, 14, 40, 44, 0, Math.PI, 0); g.ellipse(-18, 14, 40, 11, 0, 0, Math.PI); g.closePath(); const f = g.createRadialGradient(-34, -16, 4, -18, 4, 52); f.addColorStop(0, '#ffffff'); f.addColorStop(.6, '#d2ecf8'); f.addColorStop(1, '#7fb6d8'); g.fillStyle = f; g.fill(); g.strokeStyle = '#6ba4c8'; g.lineWidth = 1.5; g.stroke();
      g.save(); g.clip(); for (const y of [2, -10, -20]) { g.beginPath(); g.ellipse(-18, y, 40, 9, 0, 0, Math.PI); g.stroke(); } for (let i = 0; i < 14; i++) { const x = -56 + i * 6 + (i % 2) * 2, y = [6, -4, -15][i % 3]; curve(g, [x, y + 5, x, y + 15], '#6ba4c8', 1.4); } g.restore();
      g.beginPath(); g.ellipse(2, 22, 17, 21, 0, Math.PI, 0); g.closePath(); g.fillStyle = '#eef9ff'; g.fill(); g.stroke(); g.beginPath(); g.ellipse(4, 23, 11, 15, 0, Math.PI, 0); g.closePath(); g.fillStyle = grad(g, 0, 8, 0, 23, '#23406c', '#ffb84f'); g.fill();
      shade(g, 72, 15, 13, .5); ell(g, 72, 4, 8.5, 12, '#1c2a44'); ell(g, 71, 6, 5.6, 9, '#ffffff'); ell(g, 72, -9, 6.6, 6, '#1c2a44'); ell(g, 70, -8, 3.6, 3.6, '#ffffff'); poly(g, [[66, -8], [61, -6], [66, -5]], '#ffa030'); ell(g, 69.5, -10, 1, 1.2, '#101a2c'); ell(g, 68, 16, 4, 2, '#ffa030'); ell(g, 76, 16, 4, 2, '#ffa030');
    },
    live(c, t) { c.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) { const p = fract(rnd(i * 3) + t * .09 * (.7 + rnd(i))), x = (rnd(i * 7) - .5) * 210 + Math.sin(t * .8 + i) * 7; c.globalAlpha = Math.min(1, p * 5, (1 - p) * 5) * .95; c.beginPath(); c.arc(x, -112 + p * 146, 1.3 + rnd(i) * 1.5, 0, TAU); c.fill(); } c.globalAlpha = 1; }
  },
  { // Mangroven
    base(g) {
      slab(g, 6.3, '#7a8f4a', '#4d6a3e', '#54442f', { inner: g => { for (const [s, x, y, rx, ry] of [[3, -20, 24, 66, 21], [8, 62, 6, 26, 13]]) { smooth(g, ring(s, rx, ry, x, y)); g.fillStyle = grad(g, 0, y - ry, 0, y + ry, '#2f8f7a', '#175a58'); g.fill(); g.strokeStyle = 'rgba(190,240,170,.55)'; g.lineWidth = 1.5; g.stroke(); } } });
      const tree = (x, y, h, r, seed, col) => {
        shade(g, x, y + 4, r * 1.3, .5);
        for (const [c, w] of [['#2e1d18', 6], ['#9a6840', 3.6], ['#d6a56c', 1]]) for (let i = 0; i < 8; i++) { const k = i / 7 * 2 - 1, ex = x + k * r * 1.02, ey = y + 5 + (1 - k * k) * 9; curve(g, [x + k * 3, y - h * .46, x + k * r * .95, y - h * .46, ex, ey], c, w * (1 - Math.abs(k) * .25)); }
        curve(g, [x, y - h * .38, x + 4, y - h * .7, x - 2, y - h], '#2e1d18', 13); curve(g, [x, y - h * .38, x + 4, y - h * .7, x - 2, y - h], '#94623d', 9.5); curve(g, [x - 2, y - h * .4, x + 1, y - h * .7, x - 4, y - h], '#d6a56c', 2);
        leafy(g, x + r * .42, y - h * .98, r * .74, col, seed + 5); leafy(g, x - r * .4, y - h * 1.02, r * .8, col, seed + 9); leafy(g, x, y - h * 1.24, r * .82, lighter(col, .08), seed);
        for (let i = 0; i < 5; i++) { const vx = x + (i - 2) * r * .4, vy = y - h * .82; curve(g, [vx, vy, vx + 2, vy + 9, vx - 1, vy + 13 + rnd(seed + i) * 11], '#5d9c3f', 1.8); }
      };
      tree(50, -8, 58, 31, 11, '#2f8a4a'); tree(-46, -2, 70, 37, 3, '#3fa04a'); tree(8, 18, 48, 27, 21, '#66b544');
      ell(g, -62, 34, 9, 3.6, '#8fd65a'); ell(g, -42, 40, 6, 2.6, '#8fd65a'); ell(g, -60, 32.5, 3, 2, '#ffb3d2');
    },
    live(c, t) { lit(c, () => { for (let i = 0; i < 9; i++) glowAt(c, '#f2ff7a', Math.sin(t * .33 + i * 2.4) * 84, -30 + Math.cos(t * .47 + i * 1.9) * 42, 9, .5 + .45 * Math.sin(t * 2 + i * 2.6)); }); }
  },
  { // Schiffsfriedhof
    base(g) {
      slab(g, 7.6, '#8fa594', '#57766f', '#38545a');
      for (let i = 0; i < 6; i++) { const x = 52 + i * 9, h = 40 - Math.abs(i - 2) * 6; curve(g, [x, 6, x + 13, 4 - h * .6, x + 1, 4 - h], '#2e1c1c', 5.4); curve(g, [x, 6, x + 13, 4 - h * .6, x + 1, 4 - h], '#93694a', 3.4); }
      curve(g, [48, 6, 74, 13, 104, 2], '#2e1c1c', 6); curve(g, [48, 6, 74, 13, 104, 2], '#93694a', 3.8);
      g.save(); g.translate(-14, 6); g.rotate(-.17); mast(g, 28, -34, 66, 13); sail(g, 38, -86, 44, 34, .2, 4); mast(g, -22, -30, 84, 2, 4.4); sail(g, -21, -104, 40, 24, .02, 2); sail(g, -21, -76, 60, 36, .02, 7);
      poly(g, [[-20, -114], [6, -121], [1, -113], [8, -106], [-20, -103]], '#20283c', '#0c1322', 1.2); ell(g, -9, -112, 4, 3.6, '#f4f4e8'); curve(g, [-14, -106, -4, -107], '#f4f4e8', 1.8);
      const hull = () => { g.beginPath(); g.moveTo(-78, -52); g.lineTo(-50, -48); g.lineTo(-46, -34); g.lineTo(38, -34); g.lineTo(58, -46); g.lineTo(74, -50); g.quadraticCurveTo(64, 6, 34, 12); g.lineTo(-48, 14); g.quadraticCurveTo(-74, 0, -78, -52); g.closePath(); };
      shade(g, 0, 14, 92, .6); hull(); g.fillStyle = grad(g, 0, -50, 0, 14, '#c08850', '#8a5637', '#3f2524'); g.fill(); g.save(); g.clip();
      for (let y = -42; y < 14; y += 7.5) curve(g, [-80, y - 4, 0, y + 5, 80, y - 5], 'rgba(40,20,20,.6)', 1.5); curve(g, [-80, -29, 0, -21, 80, -31], '#ffd05a', 2.6);
      for (const x of [-50, -30, -10]) { g.fillStyle = '#ffd05a'; g.fillRect(x - 5.5, -18, 11, 10); g.fillStyle = '#1b1220'; g.fillRect(x - 4, -16.5, 8, 7); }
      g.restore(); hull(); g.strokeStyle = '#2a1719'; g.lineWidth = 2; g.stroke();
      poly(g, [[14, -20], [26, -26], [33, -17], [47, -19], [44, -3], [31, 6], [22, -1], [12, 3]], '#120d1c', '#d9a56a', 1.5); curve(g, [27, -24, 24, 2], '#7a4c34', 2.6); curve(g, [38, -18, 34, 3], '#7a4c34', 2.6);
      curve(g, [72, -48, 100, -66], '#2e1c1c', 5); curve(g, [72, -48, 100, -66], '#a77549', 3); g.restore();
      g.save(); g.translate(-80, 22); g.rotate(-.35); for (const [c, w] of [['#16293a', 6.4], ['#9fc0c8', 3.6]]) { curve(g, [0, 8, 0, -24], c, w); curve(g, [-14, -2, -8, 12, 0, 11, 8, 12, 14, -2], c, w); curve(g, [-8, -17, 8, -17], c, w); g.beginPath(); g.arc(0, -28, 4, 0, TAU); g.stroke(); } g.restore();
      grass(g, 36, 22, 24, '#3f9f7a', 4); grass(g, -56, 24, 16, '#3f9f7a', 8);
      g.save(); g.translate(64, 26); shade(g, 0, 7, 17, .5); poly(g, [[-13, -6], [13, -6], [12, 7], [-12, 7]], '#8a4f2c', '#321a18', 1.5); g.beginPath(); g.ellipse(0, -9, 13, 9, 0, Math.PI, 0); g.closePath(); g.fillStyle = '#b06b38'; g.fill(); g.stroke(); for (let i = 0; i < 6; i++) ell(g, -9 + i * 3.6, -7, 3, 2.4, i % 2 ? '#ffe788' : '#ffbf3a'); g.restore();
    },
    live(c, t) { lit(c, () => { glowAt(c, '#6affd0', 20, -8, 24, .4 + .15 * Math.sin(t * 1.7)); glowAt(c, '#ffd75a', 64, 18, 16, .4 + .2 * Math.sin(t * 2.6)); }); const y = -66 + Math.sin(t * 1.1) * 6; c.globalAlpha = .82; c.fillStyle = '#d8fff2'; c.beginPath(); c.arc(80, y, 9, Math.PI, 0); c.lineTo(89, y + 12); c.lineTo(85, y + 8); c.lineTo(80, y + 13); c.lineTo(75, y + 8); c.lineTo(71, y + 12); c.fill(); c.globalAlpha = 1; c.fillStyle = '#17324a'; c.beginPath(); c.arc(77, y, 1.7, 0, TAU); c.arc(83, y, 1.7, 0, TAU); c.fill(); }
  },
  { // Tiefseegraben
    base(g) {
      slab(g, 8.8, '#4a5d8f', '#2d3a6a', '#232b58', { inner: g => { const cols = ['#33447c', '#26326a', '#1b2156', '#12143f', '#0a0a28', '#050414', '#010107']; cols.forEach((c, i) => { const k = 1 - i * .115; smooth(g, ring(3.3 + i * .22, 82 * k, 35 * k, 0, 8 + i * 2.6, .09)); g.fillStyle = c; g.fill(); g.strokeStyle = rgba('#8fa6ff', .5 - i * .06); g.lineWidth = 1.4; g.stroke(); }); } });
      const spire = (x, y, w, h, c) => { shade(g, x, y, w); poly(g, [[x - w / 2, y], [x - w * .15, y - h], [x + w * .05, y + w * .15]], lighter(c, .3)); poly(g, [[x + w * .05, y + w * .15], [x - w * .15, y - h], [x + w * .3, y - h * .55], [x + w / 2, y]], darker(c, .35)); };
      spire(-84, 2, 24, 54, '#5a55a8'); spire(-64, -14, 28, 80, '#5f5ab8'); spire(-40, -26, 20, 46, '#5a55a8'); spire(86, 4, 24, 60, '#5a55a8'); spire(66, -16, 28, 72, '#6560c0');
      spire(-74, -4, 8, 34, '#5af0ff'); spire(78, -2, 8, 32, '#5af0ff'); spire(-52, -20, 7, 26, '#ff8ae0');
      tentacle(g, 34, -8, 104, 1, .4); tentacle(g, -20, -10, 96, -1, 1.1); tentacle(g, 8, -14, 68, 1, 2.2);
    },
    live(c, t) {
      lit(c, () => { glowAt(c, '#6a5cff', 0, 14, 66, .38 + .1 * Math.sin(t * .8)); glowAt(c, '#5af0ff', -74, -20, 24, .5); glowAt(c, '#5af0ff', 78, -18, 24, .5); });
      const eyes = [[-34, 12, 7.5, '#ffe75a'], [2, 21, 10, '#ff6a7e'], [36, 13, 6, '#7dffb8']];
      eyes.forEach(([x, y, r, col], i) => { const q = fract(t * .16 + i * .37), o = q > .95 ? .12 : 1; lit(c, () => glowAt(c, col, x, y, r * 3.4, .7)); for (const s of [-1, 1]) { c.fillStyle = col; c.beginPath(); c.ellipse(x + s * r * .85, y, r * .68, r * .62 * o, s * .3, 0, TAU); c.fill(); c.fillStyle = '#0a0612'; c.beginPath(); c.ellipse(x + s * r * .85 + Math.sin(t * .5 + i) * r * .15, y, r * .17, r * .5 * o, 0, 0, TAU); c.fill(); } });
    }
  },
  { // Vulkanschlote
    base(g) {
      slab(g, 10.1, '#5a3a4e', '#38243c', '#2e1c34', { inner: g => { for (const p of [[[-94, 12], [-60, 22], [-34, 18], [-10, 34]], [[90, 20], [64, 26], [42, 20], [20, 36], [2, 52]], [[-60, 22], [-52, 38]], [[64, 26], [70, 42]]]) lavaLine(g, p); } });
      const cone = () => { g.beginPath(); g.moveTo(-74, 10); g.quadraticCurveTo(-36, -18, -23, -88); g.lineTo(23, -88); g.quadraticCurveTo(38, -18, 74, 10); g.quadraticCurveTo(0, 30, -74, 10); g.closePath(); };
      shade(g, 0, 14, 98, .6); cone(); g.fillStyle = grad(g, -60, 0, 64, 0, '#a5687a', '#774456', '#3a2038', '#23142c'); g.fill(); g.save(); g.clip();
      for (let i = 0; i < 17; i++) { const k = i / 16 * 2 - 1; curve(g, [k * 21, -88, k * 32, -24, k * 82 + (rnd(i) - .5) * 9, 22], i % 2 ? 'rgba(24,10,28,.5)' : 'rgba(255,190,170,.2)', 2.6); }
      lavaLine(g, [[-5, -88], [-8, -66], [-2, -50], [-14, -30], [-11, -10], [-24, 20]]); lavaLine(g, [[-13, -32], [4, -16], [6, 2], [18, 24]]); lavaLine(g, [[15, -88], [20, -64], [28, -44], [26, -32]]); g.restore();
      ell(g, 0, -88, 24.5, 8.5, '#2a1528'); ell(g, 0, -88, 23, 7.4, '#c47a80'); ell(g, 0, -87, 19, 5.8, '#ff5a1c'); ell(g, 0, -86.5, 13, 3.6, '#ffe36a');
      for (const [x, y, h, w] of [[-80, 14, 44, 17], [-62, 22, 28, 13], [80, 12, 50, 18], [62, 22, 30, 13]]) { shade(g, x, y, w * 1.4, .5); g.beginPath(); g.moveTo(x - w * .7, y); g.quadraticCurveTo(x - w * .3, y - h * .5, x - w * .42, y - h); g.lineTo(x + w * .42, y - h); g.quadraticCurveTo(x + w * .3, y - h * .5, x + w * .7, y); g.quadraticCurveTo(x, y + w * .3, x - w * .7, y); g.fillStyle = grad(g, x - w * .6, 0, x + w * .6, 0, '#b08a92', '#644a5c', '#2a1a30'); g.fill(); ell(g, x, y - h, w * .43, w * .17, '#ffb04a'); for (let i = 0; i < 4; i++) curve(g, [x - w * .35, y - h * (.2 + i * .19), x + w * .3, y - h * (.17 + i * .19)], 'rgba(20,8,24,.45)', 1.4); }
    },
    live(c, t) {
      lit(c, () => { glowAt(c, '#ff6a24', 0, -90, 48 + Math.sin(t * 2.1) * 5, .75); glowAt(c, '#ff4a1c', -10, -10, 58, .28 + .1 * Math.sin(t * 1.4)); });
      const p = puffSprite('#c4aebf'), q = puffSprite('#94809a'); rising(c, t, p, 0, -92, 6, 52, 9, 25, .75, 3, .13, 16); rising(c, t, q, -80, -30, 4, 50, 5, 14, .8, 11, .2); rising(c, t, q, 80, -38, 4, 50, 5, 14, .8, 17, .2);
      lit(c, () => { for (let i = 0; i < 9; i++) { const k = fract(rnd(i * 5) + t * .4), a = (rnd(i) - .5) * 74; glowAt(c, '#ffb43a', a * k, -90 - Math.sin(k * 2.7) * 44 + k * 12, 5, 1 - k); } });
    }
  },
  { // Versunkene Stadt
    base(g) {
      slab(g, 11.5, '#7fc4bd', '#3f8d97', '#2f6b82', { inner: g => { g.strokeStyle = 'rgba(24,82,100,.4)'; g.lineWidth = 1.3; for (let i = -6; i < 7; i++) { curve(g, [i * 18 - 50, -40, i * 18 + 40, 60], 'rgba(24,82,100,.35)', 1.2); curve(g, [i * 18 + 50, -40, i * 18 - 40, 60], 'rgba(24,82,100,.35)', 1.2); } } });
      shade(g, 58, 0, 40); g.fillStyle = grad(g, 36, 0, 84, 0, '#e8fff4', '#93c9c4', '#3b7d8c'); g.fillRect(38, -42, 44, 42); g.beginPath(); g.ellipse(60, -42, 25, 32, 0, Math.PI, 0); g.closePath(); g.fillStyle = grad(g, 36, 0, 84, 0, '#ffeaa0', '#e0a644', '#7c5434'); g.fill(); g.strokeStyle = '#6b4a34'; g.lineWidth = 1.5; for (const k of [-15, -5, 6, 16]) curve(g, [60, -74, 60 + k * 1.4, -62, 60 + k * 1.4, -43], 'rgba(110,68,34,.5)', 1.3); ell(g, 60, -76, 3.4, 5, '#fff2b8'); for (const x of [48, 60, 72]) { g.beginPath(); g.ellipse(x, -18, 4, 11, 0, Math.PI, 0); g.lineTo(x + 4, -6); g.lineTo(x - 4, -6); g.closePath(); g.fillStyle = '#12405c'; g.fill(); }
      poly(g, [[-86, 4], [-80, -86], [-74, -98], [-68, -86], [-62, 4]], grad(g, -86, 0, -62, 0, '#f2fff5', '#a5d6cd', '#437f8f'), '#2b6377', 1.3); poly(g, [[-80, -86], [-74, -98], [-68, -86]], '#ffd563'); for (const y of [-68, -52, -36]) { ell(g, -74, y, 3, 3.4, '#2b6377'); }
      shade(g, -8, 20, 78, .6);
      [[0, 15, 126, '#5fa3a6', '#cdf0e4'], [0, 8, 112, '#6cb0b0', '#dcf8ec'], [0, 1, 98, '#79bcb8', '#ecfff6']].forEach(([, y, w, c, l]) => { g.fillStyle = c; g.fillRect(-10 - w / 2, y, w, 9); g.fillStyle = l; g.fillRect(-10 - w / 2, y, w, 3); });
      g.fillStyle = grad(g, 0, -46, 0, 1, '#0c2c48', '#1c6a80'); g.fillRect(-52, -46, 84, 47); g.beginPath(); g.ellipse(-10, 1, 9, 30, 0, Math.PI, 0); g.closePath(); g.fillStyle = grad(g, 0, -28, 0, 1, '#a8fff0', '#38c8d4'); g.fill();
      [-50, -34, -20, 0, 14, 30].forEach(x => column(g, x, 1, 46, 8.5));
      g.fillStyle = grad(g, -60, 0, 42, 0, '#f6fff8', '#b9ddd2', '#5b9ba0'); g.fillRect(-60, -57, 100, 9); g.fillStyle = '#ffd05a'; g.fillRect(-60, -52, 100, 2.4);
      poly(g, [[-65, -57], [-10, -86], [20, -71], [26, -73], [30, -65], [45, -57]], grad(g, -60, 0, 42, 0, '#ffffff', '#c6e6da', '#6aa7aa'), '#3b7888', 1.4); poly(g, [[-48, -60], [-10, -80], [26, -60]], '#4d9099'); g.strokeStyle = '#ffd563'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-10, -61); g.lineTo(-10, -76); g.moveTo(-16, -75); g.quadraticCurveTo(-16, -67, -10, -67); g.quadraticCurveTo(-4, -67, -4, -75); g.stroke();
      column(g, 62, 26, 24, 9, true); column(g, 80, 16, 36, 9, true); g.save(); g.translate(-72, 30); g.rotate(1.35); column(g, 0, 12, 26, 8, true); g.restore(); grass(g, 48, 24, 20, '#3fc08a', 5); grass(g, -50, 32, 14, '#3fc08a', 7);
    },
    live(c, t) { lit(c, () => { glowAt(c, '#6afff0', -10, -12, 34, .55 + .15 * Math.sin(t * 1.3)); glowAt(c, '#6afff0', 60, -14, 26, .4 + .12 * Math.sin(t * 1.7 + 2)); glowAt(c, '#ffe28a', -74, -92, 18, .55 + .2 * Math.sin(t * 2)); }); rising(c, t, bubbleSprite(), 40, -20, 5, 80, 2, 4.5, .8, 4, .14); }
  },
  { // Südsee
    base(g) {
      slab(g, 12.9, '#ffe9b0', '#f2c477', '#d99a5e', { d: 11, inner: g => { smooth(g, ring(6, 34, 13, 40, 30)); g.fillStyle = grad(g, 0, 18, 0, 44, '#b8fff0', '#35cfd0'); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.stroke(); smooth(g, ring(9, 60, 18, -22, -8)); g.fillStyle = '#8fce62'; g.fill(); } });
      leafy(g, -78, -4, 17, '#3fae52', 4); leafy(g, 74, -6, 19, '#3fae52', 8);
      shade(g, 4, 6, 46, .5); for (const x of [-20, -6, 10, 24]) { g.fillStyle = '#7d5030'; g.fillRect(x, 0, 4, 9); }
      g.fillStyle = grad(g, -26, 0, 32, 0, '#e0ac68', '#b87c46', '#7b4b30'); g.fillRect(-24, -28, 54, 29); for (let x = -21; x < 30; x += 5) curve(g, [x, -27, x, 0], 'rgba(80,42,26,.45)', 1.1); g.fillStyle = '#43241c'; g.fillRect(-3, -21, 13, 22); g.fillStyle = '#ffca58'; g.fillRect(-18, -20, 10, 9); g.fillRect(16, -20, 10, 9);
      poly(g, [[-36, -24], [-17, -60], [22, -60], [42, -24], [34, -20], [27, -25], [19, -19], [11, -25], [3, -19], [-5, -25], [-13, -19], [-21, -25], [-29, -20]], grad(g, 0, -60, 0, -20, '#ffe08a', '#dba048', '#93602f'), '#5a3524', 1.5); for (let i = 0; i < 13; i++) curve(g, [-15 + i * 3, -58, -31 + i * 5.7, -26], 'rgba(110,66,30,.5)', 1.2);
      g.save(); g.translate(-20, 34); shade(g, 4, 3, 20, .35); curve(g, [0, 2, 3, -28], '#fff6e0', 2.6); g.beginPath(); g.moveTo(-18, -24); g.quadraticCurveTo(4, -48, 24, -22); g.quadraticCurveTo(3, -31, -18, -24); g.fillStyle = '#ff5a7a'; g.fill(); g.beginPath(); g.moveTo(-6, -27); g.quadraticCurveTo(2, -40, 3, -36.5); g.quadraticCurveTo(10, -36, 11, -26); g.quadraticCurveTo(3, -30, -6, -27); g.fillStyle = '#fff6e0'; g.fill(); g.restore();
      g.save(); g.translate(70, 14); g.rotate(.22); ell(g, 0, -16, 6.5, 21, '#27506a'); ell(g, 0, -16, 5.4, 19.6, '#ff8f4a'); g.fillStyle = '#fff6e0'; g.fillRect(-1.2, -34, 2.4, 36); g.restore(); starfish(g, -66, 34, 6, '#ff7a6b', .5); ell(g, -72, 26, 4, 2.6, '#ffe6ee');
    },
    sway: [
      { y: -4, a: .035, p: .4, draw(g) { palm(g, 46, -6, 82, 26, 2); } },
      { y: 10, a: .04, p: 1.6, draw(g) { palm(g, -52, 6, 98, -14, 5); } }
    ]
  }
];

// ---------- Kneipenwelt ----------
const INK = '#2a1420';
function mug(g, x, y, h) {
  g.save(); g.translate(x, y); g.scale(h / 50, h / 50);
  for (const [c, w] of [[INK, 10], ['#f4fbf6', 5.4]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(17, -34); g.bezierCurveTo(37, -35, 37, -9, 17, -11); g.stroke(); }
  g.beginPath(); g.moveTo(-19, -42); g.lineTo(19, -42); g.lineTo(17, 0); g.quadraticCurveTo(0, 5, -17, 0); g.closePath(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = grad(g, -18, 0, 18, 0, '#ffe07a', '#ffb52e', '#d67a18'); g.fill();
  g.fillStyle = 'rgba(255,255,255,.45)'; for (const k of [-11, -1, 9]) g.fillRect(k, -33, 3.6, 28);
  const f = [[-15, -43, 8], [-4, -47, 10], [9, -45, 9], [17, -41, 6.5], [-15, -34, 5]]; for (const [a, b, r] of f) ell(g, a, b, r + 2.4, r + 2.4, INK); for (const [a, b, r] of f) ell(g, a, b, r, r, '#fffaf0'); for (const [a, b, r] of f) ell(g, a + 1, b + r * .5, r * .7, r * .35, '#e6dcc4'); g.restore();
}
function barrel(g, x, y, h) {
  g.save(); g.translate(x, y); g.scale(h / 70, h / 70); g.beginPath(); g.moveTo(-22, -66); g.quadraticCurveTo(-36, -34, -22, 0); g.quadraticCurveTo(0, 8, 22, 0); g.quadraticCurveTo(36, -34, 22, -66); g.closePath(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke();
  g.fillStyle = grad(g, -30, 0, 30, 0, '#eeb070', '#b46f3e', '#6b3b2c'); g.fill(); for (const k of [-.5, 0, .5]) curve(g, [k * 22, -64, k * 36, -34, k * 22, 2], 'rgba(60,24,20,.55)', 2);
  for (const yy of [-54, -14]) { curve(g, [-27, yy, 0, yy + 9, 27, yy], '#33424e', 9); curve(g, [-27, yy, 0, yy + 9, 27, yy], '#b6d0d4', 5.4); }
  ell(g, 0, -67, 23, 7.5, INK); ell(g, 0, -67, 20, 5.8, '#f3c68a'); g.restore();
}
function bottle(g, x, y, h) {
  g.save(); g.translate(x, y); g.scale(h / 70, h / 70); g.beginPath(); g.moveTo(-12, 0); g.lineTo(-12, -36); g.quadraticCurveTo(-11, -46, -5, -51); g.lineTo(-5, -68); g.lineTo(5, -68); g.lineTo(5, -51); g.quadraticCurveTo(11, -46, 12, -36); g.lineTo(12, 0); g.closePath(); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.fillStyle = grad(g, -12, 0, 12, 0, '#9be88a', '#3fa060', '#1c6048'); g.fill();
  g.fillStyle = '#fff0c0'; g.fillRect(-12, -31, 24, 19); ell(g, 0, -21.5, 5.5, 5.5, '#ff9a3a'); g.fillStyle = HONEY; g.fillRect(-6.5, -73, 13, 8); g.restore();
}
function pub(g) {
  shade(g, 0, 1, 34, .6); g.lineJoin = 'round';
  poly(g, [[12, -46], [20, -46], [20, -28], [12, -28]], '#8c93a4', INK, 2.6);
  poly(g, [[-22, 0], [-22, -26], [22, -26], [22, 0]], grad(g, -22, 0, 22, 0, '#fff0cc', '#f0cc90', '#b98a5c'), INK, 3);
  g.strokeStyle = '#7a4630'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-20, -13); g.lineTo(20, -13); g.moveTo(-9, -25); g.lineTo(-20, -13); g.moveTo(9, -25); g.lineTo(20, -13); g.stroke();
  poly(g, [[-29, -23], [-14, -44], [14, -44], [29, -23]], grad(g, 0, -44, 0, -23, '#ff8a6a', '#e2453f', '#9c2738'), INK, 3); for (let r = 0; r < 3; r++) for (let i = -3; i < 4; i++) curve(g, [i * 7 + r * 3 - 3, -38 + r * 6, i * 7 + r * 3, -35 + r * 6, i * 7 + r * 3 + 3, -38 + r * 6], 'rgba(90,16,30,.5)', 1.2);
  g.beginPath(); g.moveTo(-6, 0); g.lineTo(-6, -11); g.quadraticCurveTo(0, -18, 6, -11); g.lineTo(6, 0); g.closePath(); g.fillStyle = '#6a3524'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.8; g.stroke(); ell(g, 3, -6, 1.2, 1.2, HONEY);
  for (const x of [-14.5, 14.5]) { g.fillStyle = INK; g.fillRect(x - 5.2, -12.4, 10.4, 9.4); g.fillStyle = '#ffe36a'; g.fillRect(x - 3.8, -11, 7.6, 6.6); curve(g, [x, -11, x, -4.4], INK, 1.2); }
  curve(g, [22, -21, 35, -21], INK, 2.6); mug(g, 31, -3, 15);
}
function keghouse(g) {
  shade(g, 0, 1, 32, .6); g.beginPath(); g.ellipse(0, -18, 27, 21, 0, 0, TAU); g.fillStyle = INK; g.fill(); ell(g, 0, -18, 25, 19, '#c98448'); g.save(); g.beginPath(); g.ellipse(0, -18, 25, 19, 0, 0, TAU); g.clip(); for (let i = -4; i <= 4; i++) curve(g, [i * 6, -38, i * 6, 4], 'rgba(80,36,24,.5)', 1.6); ell(g, -9, -29, 13, 5, 'rgba(255,232,180,.4)'); g.restore();
  g.strokeStyle = '#b6d0d4'; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -18, 24, 18, 0, 0, TAU); g.stroke(); for (const [r, c] of [[7.4, INK], [5.6, '#ffe36a']]) ell(g, 10, -21, r, r, c); curve(g, [10, -27, 10, -15], INK, 1.3); curve(g, [4, -21, 16, -21], INK, 1.3);
  g.beginPath(); g.moveTo(-14, 0); g.lineTo(-14, -14); g.quadraticCurveTo(-8, -21, -2, -14); g.lineTo(-2, 0); g.closePath(); g.fillStyle = '#6a3524'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); poly(g, [[-3, -38], [3, -38], [4, -46], [-4, -46]], '#8c93a4', INK, 2);
}
const POLES = [-90, 90];
function garland(g) {
  for (const x of POLES) { curve(g, [x, 14, x, -52], INK, 6); curve(g, [x, 14, x, -52], '#c98a52', 3.4); ell(g, x, -54, 3.4, 3.4, HONEY); }
  curve(g, [-90, -50, 0, -4, 90, -50], INK, 1.8);
  ['#ffd23d', '#ff7a6b', '#7df0c8', '#ffd23d', '#ff9ec7', '#ffd23d', '#7df0c8', '#ff7a6b', '#ffd23d'].forEach((c, i) => { const [x, y] = lamp(i); ell(g, x, y + 5, 5.4, 6.6, INK); ell(g, x, y + 5, 4, 5.2, c); ell(g, x - 1, y + 3.4, 1.3, 1.8, '#fffbe6'); });
}
function lamp(i) { const k = (i + 1) / 10, m = 1 - k; return [-90 * m * m + 90 * k * k, -50 * m * m - 8 * m * k - 50 * k * k]; }
// Türsteher: Krabbe mit Sonnenbrille und Schild, weiße Kontur wie ein Aufkleber.
function bouncer(g) {
  const paint = () => {
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { curve(g, [s * 14, -8 + i * 3, s * (26 + i), -12 + i * 6, s * (27 - i * 3), 2 + i * 2.4], '#7e1730', 4.4); curve(g, [s * 14, -8 + i * 3, s * (26 + i), -12 + i * 6, s * (27 - i * 3), 2 + i * 2.4], '#e8483f', 2.4); }
    curve(g, [16, -18, 30, -20, 29, -33], '#b52a35', 6); ell(g, 29, -39, 9, 10, '#7e1730'); ell(g, 29, -39, 7.6, 8.6, '#ff6a4e'); poly(g, [[27, -39], [28, -52], [35, -46]], '#7e1730');
    ell(g, 0, -15, 23, 17, '#7e1730'); ell(g, 0, -16, 21.4, 15.4, '#f0503f'); ell(g, -6, -24, 11, 4.4, 'rgba(255,200,170,.55)');
    g.beginPath(); g.moveTo(-17, -9); g.quadraticCurveTo(0, 8, 17, -9); g.quadraticCurveTo(0, -3, -17, -9); g.fillStyle = '#1d2740'; g.fill(); poly(g, [[-5, -4], [0, -2], [-5, 1]], '#ffffff'); poly(g, [[5, -4], [0, -2], [5, 1]], '#ffffff');
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1.5, -25); g.lineTo(s * 17, -26); g.quadraticCurveTo(s * 17, -14, s * 8, -14.5); g.quadraticCurveTo(s * 2, -15, s * 1.5, -25); g.fillStyle = '#0b1120'; g.fill(); curve(g, [s * 9 - 3, -22.5, s * 9 - 5, -18], '#9fd4ff', 1.8); }
    curve(g, [-18, -26, 18, -26], '#0b1120', 3.2); curve(g, [-6, -8.5, 0, -10.5, 6, -8.5], '#7e1730', 2);
    g.beginPath(); g.moveTo(-40, -32); g.lineTo(-25, -37); g.lineTo(-10, -32); g.quadraticCurveTo(-9, -10, -25, 1); g.quadraticCurveTo(-41, -10, -40, -32); g.closePath(); g.fillStyle = '#0f2f5c'; g.fill(); g.save(); g.clip(); g.translate(-25, -18); g.scale(.84, .84); g.translate(25, 18); g.beginPath(); g.moveTo(-40, -32); g.lineTo(-25, -37); g.lineTo(-10, -32); g.quadraticCurveTo(-9, -10, -25, 1); g.quadraticCurveTo(-41, -10, -40, -32); g.fillStyle = grad(g, -40, 0, -10, 0, '#bfe9ff', '#5ab4f4', '#2b72c4'); g.fill(); g.restore();
    g.beginPath(); g.moveTo(-25, -31); g.quadraticCurveTo(-14, -15, -25, -11); g.quadraticCurveTo(-36, -15, -25, -31); g.fillStyle = '#ffffff'; g.fill();
  };
  g.save(); g.shadowColor = '#ffffff'; g.shadowBlur = 0; const T = g.getTransform().a;
  for (let i = 0; i < 12; i++) { g.shadowOffsetX = Math.cos(i / 12 * TAU) * 2.6 * T; g.shadowOffsetY = Math.sin(i / 12 * TAU) * 2.6 * T; ell(g, 0, -15, 23, 17, '#7e1730'); ell(g, 29, -39, 9, 10, '#7e1730'); poly(g, [[27, -39], [28, -52], [35, -46]], '#7e1730'); curve(g, [16, -18, 30, -20, 29, -33], '#b52a35', 6); poly(g, [[-40, -32], [-25, -37], [-10, -32], [-12, -14], [-25, 1], [-38, -14]], '#0f2f5c'); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) curve(g, [s * 14, -8 + j * 3, s * (26 + j), -12 + j * 6, s * (27 - j * 3), 2 + j * 2.4], '#7e1730', 4.4); }
  g.restore(); paint();
}
function foamBlob(g, seed, rx, ry, big = 1) {
  const n = 76, p = []; for (let i = 0; i < n; i++) { const a = (i + rnd(seed + i * 3)) / n * TAU, w = 1 + Math.sin(a * 3 + seed) * .075 + Math.sin(a * 5 + seed * 2.3) * .045 + (rnd(seed + i * 5) - .5) * .055, r = (2.2 + Math.pow(rnd(seed + i), 2.2) * 8.5) * big; p.push([Math.cos(a) * rx * w, Math.sin(a) * ry * w, r]); }
  for (const [x, y, r] of p) ell(g, x, y + 2, r + 1.6, r * .8 + 1.4, 'rgba(120,62,8,.42)'); for (const [x, y, r] of p) ell(g, x, y, r, r * .78, '#f7e3b4'); for (const [x, y, r] of p) ell(g, x - r * .1, y - r * .16, r * .8, r * .56, '#fffaf0');
}
function pool(g, seed) {
  g.save(); g.scale(1, .6); const halo = g.createRadialGradient(0, 0, 120, 0, 0, 196); halo.addColorStop(0, 'rgba(255,190,60,.7)'); halo.addColorStop(1, 'rgba(255,170,40,0)'); g.fillStyle = halo; g.fillRect(-200, -200, 400, 400);
  smooth(g, ring(seed, 160, 160, 0, 0, .08)); const f = g.createRadialGradient(0, 0, 60, 0, 0, 172); f.addColorStop(0, '#ffd862'); f.addColorStop(.6, '#f7ab2b'); f.addColorStop(.9, '#d98018'); f.addColorStop(1, '#ffc95a'); g.fillStyle = f; g.fill(); g.clip();
  for (let i = 0; i < 16; i++) { g.strokeStyle = `rgba(255,240,180,${.18 + rnd(seed + i) * .3})`; g.lineWidth = 2.4; g.beginPath(); const a = rnd(seed + i * 9) * TAU; g.arc(0, 0, 100 + rnd(seed + i * 4) * 52, a, a + .3 + rnd(i) * .5); g.stroke(); }
  g.restore();
  for (let i = 0; i < 70; i++) { const a = rnd(seed + i * 3) * TAU, q = 96 + rnd(seed + i * 7) * 54, z = 1 + rnd(i * 3 + seed) * 2.6; ell(g, Math.cos(a) * q, Math.sin(a) * q * .6, z, z * .75, 'rgba(255,250,222,.75)'); }
  foamBlob(g, seed, 158, 95, 1.05);
}

// ---------- Zwischenspeicher ----------
let key = '', key2 = '', M = null, sheets = {};
function sheet(name, k, x0, y0, x1, y1, draw) {
  if (sheets[name]) return sheets[name];
  const [cv, g] = canvas(x1 - x0, y1 - y0, k); g.translate(-x0, -y0); draw(g);
  return sheets[name] = { cv, x: x0, y: y0, w: cv.width / k, h: cv.height / k };
}
const put = (c, s, x, y, k = 1) => c.drawImage(s.cv, x + s.x * k, y + s.y * k, s.w * k, s.h * k);
const islandBox = [-160, -165, 160, 112];

function backdrop(w, h, box, D, geo, U, gold) {
  const [cv, g] = canvas(w, h, D), step = Math.max(3, Math.sqrt(w * h / 90000)), nx = Math.ceil(w / step) + 2, ny = Math.ceil(h / step) + 2, F = new Float32Array(nx * ny);
  const small = document.createElement('canvas'); small.width = nx; small.height = ny; const sg = small.getContext('2d'), im = sg.createImageData(nx, ny);
  const mask = sg.createImageData(nx, ny), ramp = (gold ? ['#4a2008', '#6e350b', '#96500f', '#bd6d14', '#dd8d1e', '#f3ad34', '#ffcb5c'] : ['#04102b', '#072148', '#0a3563', '#0f4c7c', '#176a94', '#2288a6', '#3aa9b6']).map(rgb), tint = SHELF.map(s => rgb(s[0])), LV = .11;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = i * step, y = j * step; let e = (fbm(x / U * 4.2 + 3, y / U * 4.2 + 8) - .5) * .95 + .2, tw = 0, tr = 0, tg = 0, tb = 0;
    geo.forEach((q, k) => { const dx = (x - q.x) / (q.R * 2.1), dy = (y - q.y - q.R * .1) / (q.R * 1.55), m = Math.exp(-(dx * dx + dy * dy)); e += m * SHELF[k][1] * .75; tw += m; tr += tint[k][0] * m; tg += tint[k][1] * m; tb += tint[k][2] * m; });
    F[j * nx + i] = e; const b = clamp((Math.floor(e / LV) + .5 + (fract(e / LV) - .5) * .35) * LV, 0, 1) * (ramp.length - 1), lo = Math.min(ramp.length - 2, Math.floor(b)), a = b - lo, o = (j * nx + i) * 4, mix = gold ? 0 : Math.min(.62, tw * .72), n = tw || 1, lum = .45 + b / 6 * .65;
    for (let c = 0; c < 3; c++) { const v = ramp[lo][c] + (ramp[lo + 1][c] - ramp[lo][c]) * a; im.data[o + c] = v * (1 - mix) + [tr, tg, tb][c] / n * lum * mix; } im.data[o + 3] = 255; mask.data[o + 3] = clamp((e - .12) * 1.15, .1, .85) * 255;
  }
  sg.putImageData(im, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, nx, ny, 0, 0, nx * step, ny * step); sg.putImageData(mask, 0, 0); cv.mask = small; cv.maskW = nx * step; cv.maskH = ny * step;
  for (let q = -4; q < 11; q++) {
    const L = q * LV, thick = q % 3 === 0; g.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = F[j * nx + i] - L, b = F[j * nx + i + 1] - L, d = F[(j + 1) * nx + i] - L, e = F[(j + 1) * nx + i + 1] - L, s = (a > 0) + (b > 0) + (d > 0) + (e > 0); if (!s || s === 4) continue;
      let m = 0; const x = i * step, y = j * step, pt = (px, py) => { m++ % 2 ? g.lineTo(px, py) : g.moveTo(px, py); };
      if (a > 0 !== b > 0) pt(x + step * a / (a - b), y); if (a > 0 !== d > 0) pt(x, y + step * a / (a - d)); if (b > 0 !== e > 0) pt(x + step, y + step * b / (b - e)); if (d > 0 !== e > 0) pt(x + step * d / (d - e), y + step);
    }
    g.strokeStyle = `rgba(${gold ? '255,240,190' : '176,240,245'},${thick ? .42 : .2})`; g.lineWidth = thick ? 1.3 : .8; g.stroke();
  }
  const cx = Math.min(box.x + box.w * .955, w - U * .1 - 6), cy = Math.min(box.y + box.h * .95, h - U * .1 - 6), cr = U * .088;
  g.strokeStyle = 'rgba(190,232,245,.11)'; g.lineWidth = 1; g.beginPath(); for (let x = cx % (U * .2); x < w; x += U * .2) { g.moveTo(x, 0); g.lineTo(x, h); } for (let y = cy % (U * .2); y < h; y += U * .2) { g.moveTo(0, y); g.lineTo(w, y); } g.stroke();
  g.strokeStyle = 'rgba(255,224,138,.15)'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + TAU / 32; g.moveTo(cx + Math.cos(a) * cr * 1.3, cy + Math.sin(a) * cr * 1.3); g.lineTo(cx + Math.cos(a) * (w + h), cy + Math.sin(a) * (w + h)); } g.stroke();
  for (let i = 0; i < 90; i++) { const x = rnd(i * 3.3) * w, y = rnd(i * 7.1 + 4) * h, s = U * .011; if (geo.some(q => Math.hypot(x - q.x, (y - q.y) * 1.2) < q.R * 1.9)) continue; curve(g, [x - s, y, x - s * .4, y - s * .8, x, y], 'rgba(180,235,245,.22)', 1.1); curve(g, [x, y, x + s * .4, y - s * .8, x + s, y], 'rgba(180,235,245,.22)', 1.1); }
  doodles(g, box, U); compass(g, cx, cy, cr);
  const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .42, w / 2, h / 2, Math.hypot(w, h) * .56); v.addColorStop(0, rgba(NIGHT, 0)); v.addColorStop(1, rgba(NIGHT, .62)); g.fillStyle = v; g.fillRect(0, 0, w, h);
  const m = clamp(U * .013, 4, 8), o = m * 1.1, bw = w - 2 * o, bh = h - 2 * o, sx = 2 * Math.round(bw / (U * .16)) + 1, sy = 2 * Math.round(bh / (U * .16)) + 1;
  g.globalAlpha = .62; g.fillStyle = NIGHT; g.fillRect(o, o, bw, m); g.fillRect(o, h - o - m, bw, m); g.fillRect(o, o, m, bh); g.fillRect(w - o - m, o, m, bh); g.fillStyle = '#e0c98d';
  for (let i = 0; i < sx; i += 2) for (const y of [o, h - o - m]) g.fillRect(o + i * bw / sx, y, bw / sx, m); for (let i = 1; i < sy; i += 2) for (const x of [o, w - o - m]) g.fillRect(x, o + i * bh / sy, m, bh / sy);
  g.strokeStyle = '#e0c98d'; g.lineWidth = 1; g.strokeRect(o, o, bw, bh); g.strokeRect(o + m, o + m, bw - 2 * m, bh - 2 * m); g.strokeRect(o + m * 1.7, o + m * 1.7, bw - 3.4 * m, bh - 3.4 * m); g.globalAlpha = 1;
  return cv;
}
function compass(g, x, y, r) {
  g.save(); g.translate(x, y); g.scale(r / 100, r / 100); ell(g, 0, 0, 100, 100, 'rgba(6,18,40,.45)'); g.strokeStyle = 'rgba(255,224,138,.75)'; for (const [q, w] of [[98, 3], [88, 1.4], [44, 1.4]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, q, 0, TAU); g.stroke(); }
  for (let i = 0; i < 64; i++) { const a = i / 64 * TAU, q = i % 4 ? 92 : 80; curve(g, [Math.cos(a) * 97, Math.sin(a) * 97, Math.cos(a) * q, Math.sin(a) * q], 'rgba(255,224,138,.6)', 1.4); }
  for (const [n, off, l, b] of [[4, TAU / 8, 66, 15], [4, 0, 94, 18]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + off, p = [Math.cos(a) * l, Math.sin(a) * l], s = d => [Math.cos(a + d * TAU / 8) * b, Math.sin(a + d * TAU / 8) * b]; poly(g, [[0, 0], s(-1), p], off ? '#7fc4d6' : '#ffe9a8', '#0a1c38', 1.6); poly(g, [[0, 0], s(1), p], off ? '#28587e' : '#c4702c', '#0a1c38', 1.6); }
  ell(g, 0, 0, 9, 9, '#0a1c38'); ell(g, 0, 0, 6, 6, '#ff9ec7'); poly(g, [[0, -124], [11, -104], [0, -109], [-11, -104]], '#ff9ec7'); g.restore();
}
function doodles(g, box, U) {
  const at = (x, y, s, f) => { g.save(); g.translate(box.x + x * box.w, box.y + y * box.h); g.scale(U * s / 100, U * s / 100); g.globalAlpha = .62; f(); g.restore(); }, L = '#8fd8e4', B = 'rgba(12,46,82,.75)';
  const blob = f => { g.beginPath(); f(); g.fillStyle = B; g.fill(); g.strokeStyle = L; g.lineWidth = 3.4; g.stroke(); };
  at(.685, .635, .085, () => { // Krake
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { curve(g, [s * (6 + i * 9), 18, s * (24 + i * 14), 62 - i * 12, s * (40 + i * 24), 58 - i * 22, s * (32 + i * 26), 34 - i * 22], L, 12 - i * 2); curve(g, [s * (6 + i * 9), 18, s * (24 + i * 14), 62 - i * 12, s * (40 + i * 24), 58 - i * 22, s * (32 + i * 26), 34 - i * 22], '#12406a', 6 - i); }
    blob(() => { g.moveTo(-28, 26); g.bezierCurveTo(-62, -60, 62, -60, 28, 26); g.closePath(); }); for (const s of [-1, 1]) { ell(g, s * 12, 2, 7, 8, L); ell(g, s * 12, 3, 3, 4, '#0a2444'); }
  });
  at(.71, .285, .085, () => { // Seeschlange
    for (const [x, w] of [[-52, 25], [4, 22], [54, 15]]) { g.beginPath(); g.arc(x, 20, w, Math.PI, 0); g.strokeStyle = L; g.lineWidth = 19; g.lineCap = 'butt'; g.stroke(); g.strokeStyle = '#12406a'; g.lineWidth = 12; g.stroke(); } g.lineCap = 'round';
    curve(g, [-96, 20, -118, -20, -96, -40], L, 19); curve(g, [-96, 20, -118, -20, -96, -40], '#12406a', 12); blob(() => { g.ellipse(-86, -48, 22, 14, -.2, 0, TAU); }); ell(g, -84, -52, 4, 4, L); curve(g, [78, 20, 92, 0, 104, -14], L, 8); for (const x of [-52, 4, 54, -96]) curve(g, [x - 40, 24, x, 30, x + 40, 24], L, 3);
  });
  at(.285, .1, .075, () => { // Schiff
    curve(g, [0, 12, 0, -72], L, 5); curve(g, [-34, 12, -34, -46], L, 4); blob(() => { g.moveTo(-6, -64); g.quadraticCurveTo(48, -40, 6, -6); g.closePath(); }); blob(() => { g.moveTo(-40, -42); g.quadraticCurveTo(-8, -26, -34, -4); g.closePath(); }); blob(() => { g.moveTo(-66, 4); g.lineTo(-50, 14); g.lineTo(34, 14); g.lineTo(66, -2); g.quadraticCurveTo(54, 40, 30, 40); g.lineTo(-40, 40); g.quadraticCurveTo(-60, 34, -66, 4); g.closePath(); }); for (const x of [-60, 0, 60]) curve(g, [x - 30, 46, x - 15, 38, x, 46], L, 3.4);
  });
}
function mistSprite() {
  return once('mist', () => { const n = 160, [cv, g] = canvas(n, n), im = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = Math.abs(x / n - .5) * 2, dy = Math.abs(y / n - .5) * 2, e = Math.pow(Math.pow(dx, 4) + Math.pow(dy, 4), .25), v = clamp((e - .52) * 2.1 + (fbm(x / 15, y / 15) - .5) * 1.15 * Math.min(1, e * 1.3), 0, 1), o = (y * n + x) * 4; im.data[o] = 176; im.data[o + 1] = 216; im.data[o + 2] = 255; im.data[o + 3] = v * v * 235; } g.putImageData(im, 0, 0); return cv; });
}

const DOTS = 54, LAND = 7;
function layout(w, h, box, D) {
  const U = Math.max(60, Math.min(box.w, box.h)), geo = regions.map(q => ({ x: box.x + q.x * box.w, y: box.y + q.y * box.h, R: Math.max(8, q.r * U) }));
  const nk = [Math.round(U), D].join(); if (nk !== key2) { key2 = nk; sheets = {}; }
  const lab = q => (x, y) => Math.abs(x) < q.R * 1.15 && y > q.R * .6 && y < q.R * .74 + 38;
  const dots = geo.map((q, k) => {
    const out = [], calm = lab(q);
    for (let i = 0; out.length < DOTS && i < 900; i++) {
      const j = out.length, a = i * 2.39996 + k * 1.3 + rnd(i + k * 40) * .5, d = (.98 + .95 * Math.sqrt(j / DOTS) + (rnd(i * 3 + k) - .5) * .34) * q.R; let x = Math.cos(a) * d, y = Math.sin(a) * d * .66 + q.R * .06;
      if (j < LAND) { x = (rnd(i * 3 + k) - .5) * 1.5 * q.R; y = (.02 + rnd(i * 7 + k) * .42) * q.R; } else if (Math.abs(x) < q.R * .92 && y < q.R * .5 && y > -q.R * 1.25) continue;
      const near = out.some(p => Math.hypot(p[0] - q.x - x, (p[1] - q.y - y) * 1.2) < q.R * (.19 - i * .00015)); if (near || calm(x, y) || (Math.abs(x) < q.R * 1.15 && y > q.R * .6) || q.x + x < 8 || q.x + x > w - 8 || q.y + y < 8 || q.y + y > h - 8) continue;
      out.push([q.x + x, q.y + y, .8 + rnd(i * 5 + k) * .4, rnd(i * 9 + k) * TAU]);
    }
    return out;
  });
  const lines = links.map(([a, b], i) => {
    const A = geo[a], B = geo[b], dx = B.x - A.x, dy = B.y - A.y, s = (i % 2 ? 1 : -1) * .13, mx = (A.x + B.x) / 2 - dy * s, my = (A.y + B.y) / 2 + dx * s, at = p => { const m = 1 - p; return [m * m * A.x + 2 * m * p * mx + p * p * B.x, m * m * A.y + 2 * m * p * my + p * p * B.y]; };
    const band = new Path2D(); band.moveTo(A.x, A.y); band.quadraticCurveTo(mx, my, B.x, B.y);
    const trace = labels => {
      const path = new Path2D(); let pen = false, seen = 0;
      for (let j = 0; j <= 80; j++) { const [x, y] = at(j / 80), hide = [A, B].some(q => ((x - q.x) / (q.R * 1.14)) ** 2 + ((y - q.y + q.R * .24) / (q.R * .98)) ** 2 < 1 || labels && lab(q)(x - q.x, y - q.y)); if (hide) pen = false; else { pen ? path.lineTo(x, y) : path.moveTo(x, y); pen = true; seen++; } }
      return [path, seen];
    };
    // Auf kleinen Karten bliebe sonst von kurzen Strömungen kein Punkt übrig.
    let [path, seen] = trace(true); if (seen < 12) path = trace(false)[0];
    return { at, path, band };
  });
  return { U, geo, dots, lines, order: geo.map((_, i) => i).sort((a, b) => geo[a].y - geo[b].y), bg: backdrop(w, h, box, D, geo, U) };
}
const pop = (f, a) => { const k = clamp((f - a + .03) / .05, 0, 1); return k && 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2; };

// ---------- Region ----------
function halfRing(c, front, t) {
  c.lineCap = 'round';
  for (const [rx, ry, w, col] of [[124, 66, 9, 'rgba(6,18,40,.8)'], [124, 66, 5, '#ffffff'], [139, 77, 8, 'rgba(6,18,40,.8)'], [139, 77, 4.4, HONEY]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(0, 2, rx, ry, 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); }
  if (!front) { const y = -138 + Math.sin(t * 3) * 6; poly(c, [[-13, y - 16], [13, y - 16], [0, y + 4]], HONEY, 'rgba(6,18,40,.9)', 5); poly(c, [[-13, y - 16], [13, y - 16], [0, y + 4]], HONEY); }
}
function region(c, t, i, q, st, D, KS) {
  const s = st.reg && st.reg[i] || {}, f = share(s.f), reg = Math.min(f, share(s.s)), hit = share(s.hit), art = ART[i], k = q.R / 100, K = k * D, sel = st.sel === i;
  c.save(); c.translate(q.x, q.y); c.scale(k, k);
  if (art.back) art.back(c, t);
  if (sel) halfRing(c, false, t);
  const base = sheet('i' + i, K, ...islandBox, art.base); put(c, base, 0, 0);
  if (reg > .02) { c.globalAlpha = reg * .16; put(c, sheet('a' + i, K, ...islandBox, g => { g.drawImage(base.cv, base.x, base.y, base.w, base.h); g.globalCompositeOperation = 'source-atop'; g.fillStyle = '#ffb52e'; g.fillRect(-160, -165, 320, 280); }), 0, 0); c.globalAlpha = 1; }
  if (art.sway) art.sway.forEach((l, j) => { const im = sheet('w' + i + '_' + j, K, ...islandBox, l.draw); c.save(); c.transform(1, 0, -Math.sin(t * .9 + l.p) * l.a, 1, Math.sin(t * .9 + l.p) * l.a * l.y, 0); put(c, im, 0, 0); c.restore(); });
  if (art.live) art.live(c, t);
  if (reg > .06) { const im = sheet('foam' + i % 3, KS, -118, -66, 118, 78, g => foamBlob(g, i % 3 * 2.1 + 1, 98, 46, .8)); c.save(); c.beginPath(); c.rect(-130, 14, 260, 80); c.clip(); c.globalAlpha = Math.min(1, reg * 1.6); put(c, im, 0, 24 + Math.sin(t * 1.4 + i) * 1.2); c.restore(); }
  c.restore(); dotsOn(c, t, i, q, st, D, 0, LAND); c.save(); c.translate(q.x, q.y); c.scale(k, k);
  const a = pop(f, .5), b = pop(f, .25), d = pop(f, .8);
  if (a) { put(c, sheet('garland', KS, -100, -64, 100, 20, garland), 0, 14 * (1 - a), a); }
  if (d) put(c, sheet('big', KS * 1, -32, -64, 42, 8, g => { shade(g, 0, 0, 30, .6); mug(g, 0, 0, 56); }), 6, 42, d * .74);
  if (b) { put(c, sheet('pub', KS, -36, -52, 44, 12, pub), -50, 46, b); put(c, sheet('keg', KS, -13, -29, 13, 5, g => { shade(g, 0, 0, 14, .6); barrel(g, 0, 0, 25); }), d ? -8 : -4, 54, b); }
  if (a) { put(c, sheet('keghouse', KS, -34, -50, 34, 12, keghouse), 54, 45, a * .92); put(c, sheets.keg, 24, 54, a * .9); }
  if (b || a) lit(c, () => { if (b) glowAt(c, '#ffc23a', -50, 38, 34, .5 * b * (.8 + .2 * Math.sin(t * 2.3 + i))); if (a) for (let j = 0; j < 9; j++) { const [x, y] = lamp(j); glowAt(c, '#ffcf5a', x, y + 6, 13, .55 * (.7 + .3 * Math.sin(t * 2.6 + j * 1.9))); } });
  if (d) for (const [x, y, e] of [[-50, 4, 1], [90, -36, -1], [-90, -36, 1]]) { curve(c, [x, y, x, y - 34 * d], INK, 3.4); c.beginPath(); c.moveTo(x, y - 34 * d); for (let j = 1; j <= 6; j++) c.lineTo(x + e * j * 4.6 * d, y - 34 * d + Math.sin(t * 4 - j * .9 + i) * j * .45); for (let j = 6; j >= 0; j--) c.lineTo(x + e * j * 4.6 * d, y - 34 * d + 17 + Math.sin(t * 4 - j * .9 + i) * j * .45); c.closePath(); c.fillStyle = '#ffc93a'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2; c.stroke(); put(c, sheet('mini', KS, -9, -20, 12, 4, g => mug(g, 0, 0, 16)), x + e * 13 * d, y - 34 * d + 14, .8 * d); }
  if (reg > .12) rising(c, t, bubbleSprite(), 6, 0, Math.round(reg * 7), 110, 2, 6, .9, i * 7, .15, 40);
  c.restore();
}
function dotsOn(c, t, i, q, st, D, from, to) {
  const s = st.reg && st.reg[i] || {}, f = share(s.f), n = f * DOTS, m = Math.min(f, share(s.s)) * DOTS, list = M.dots[i]; if (!n) return;
  const dot = dotSprite(), mini = sheet('dotmug', D * Math.max(1, q.R / 54), -6, -12, 8, 3, g => mug(g, 0, 0, 10)), r0 = clamp(q.R * .058, 2.1, 4.6), ms = clamp(q.R / 64, .55, 1.15);
  for (let j = from; j < to && j < list.length && j < n; j++) {
    const [x, y, z, ph] = list[j], g = Math.min(1, n - j), b = Math.sin(t * 1.7 + ph);
    if (j < m - .5) put(c, mini, x, y + 4 * ms + b * .7, ms * z * g); else { const r = r0 * z * g * (j < LAND ? 1.2 : 1) * (1 + b * .08); c.drawImage(dot, x - r, y - r, r * 2, r * 2); }
  }
}
function overlay(c, t, i, q, st, KS) {
  const s = st.reg && st.reg[i] || {}, hit = share(s.hit), k = q.R / 100, small = clamp(42 / q.R, 1, 1.3);
  c.save(); c.translate(q.x, q.y); c.scale(k, k);
  if (s.guard) {
    c.lineWidth = 3.4; c.strokeStyle = 'rgba(170,226,255,.9)'; c.fillStyle = 'rgba(120,200,255,.13)'; c.beginPath(); c.ellipse(0, 12, 114, 118, 0, Math.PI, 0); c.ellipse(0, 12, 114, 55, 0, 0, Math.PI); c.closePath(); c.fill(); c.setLineDash([13, 9]); c.lineDashOffset = -t * 6; c.stroke(); c.setLineDash([]);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.beginPath(); c.ellipse(0, 12, 101, 105, 0, Math.PI * 1.13, Math.PI * 1.3); c.stroke();
    put(c, sheet('guard', KS * 1.3, -48, -60, 44, 16, g => { shade(g, 0, 5, 34, .6); bouncer(g); }), 58, 48 + Math.sin(t * 2 + i) * 1.4, 1.2 * small);
  }
  if (st.sel === i) halfRing(c, true, t);
  if (hit > 0) {
    const p = 1 - hit; lit(c, () => glowAt(c, '#fff0b0', 0, 0, 150, hit * .85)); c.strokeStyle = `rgba(255,255,255,${hit})`; c.lineWidth = 3 + 9 * hit; c.beginPath(); c.ellipse(0, 6, 60 + 120 * p, 36 + 74 * p, 0, 0, TAU); c.stroke();
    const im = bubbleSprite(); c.globalAlpha = hit; for (let j = 0; j < 12; j++) { const a = j / 12 * TAU + i, d = 40 + 105 * p, r = 7 * (.6 + rnd(j)); c.drawImage(im, Math.cos(a) * d - r, Math.sin(a) * d * .6 - Math.sin(p * Math.PI) * 46 - r, r * 2, r * 2); } c.globalAlpha = 1;
  }
  c.restore();
}

function draw(c, t, w, h, box, st) {
  if (!(w > 0 && h > 0 && box.w > 0 && box.h > 0)) return;
  t = +t || 0; const D = clamp(Math.abs(c.getTransform().a) || window.devicePixelRatio || 1, .5, 3), nk = [w, h, box.x, box.y, box.w, box.h, D].join();
  if (nk !== key) { key = nk; M = layout(w, h, box, D); }
  const { U, geo, lines, order } = M, KS = U * .098 / 100 * D, F = i => share(st.reg && st.reg[i] && st.reg[i].f), G = i => Math.min(F(i), share(st.reg && st.reg[i] && st.reg[i].s));
  c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.setLineDash([]); c.lineCap = c.lineJoin = 'round'; c.imageSmoothingEnabled = true;
  c.drawImage(M.bg, 0, 0, w, h);
  const mean = geo.reduce((a, _, i) => a + G(i), 0) / geo.length;
  if (mean > .02) { M.gold ||= backdrop(w, h, box, D, geo, U, true); c.globalAlpha = Math.pow(mean, 1.4) * .92; c.drawImage(M.gold, 0, 0, w, h); c.globalAlpha = 1; }
  const net = M.net ||= canvas(w, h, Math.min(1, 900 / Math.max(w, h)))[1], pat = once('pattern', () => net.createPattern(caustic(), 'repeat'));
  net.globalCompositeOperation = 'copy';
  for (const [z, vx, vy, a] of [[U / 820, 5, 3, .25], [U / 1150, -4, 5, .18]]) { net.save(); const ox = t * vx, oy = t * vy, zy = z * .68; net.translate(ox, oy); net.scale(z, zy); net.globalAlpha = a; net.fillStyle = pat; net.fillRect(-ox / z, -oy / zy, w / z, h / zy); net.restore(); net.globalCompositeOperation = 'lighter'; }
  net.globalCompositeOperation = 'destination-in'; net.drawImage(M.bg.mask, 0, 0, M.bg.maskW, M.bg.maskH);
  c.globalCompositeOperation = 'lighter'; c.drawImage(net.canvas, 0, 0, w, h); c.globalCompositeOperation = 'source-over';

  geo.forEach((q, i) => {
    const f = F(i), s = G(i); if (f > .01) { const r = q.R * (1.5 + f * 1.5); c.globalAlpha = .3 + .55 * f; c.drawImage(glowSprite('#ffa526'), q.x - r, q.y - r * .78, r * 2, r * 1.56); c.globalAlpha = 1; }
    if (s > .02) { const im = sheet('pool' + i, KS * .8, -185, -118, 185, 122, g => pool(g, i * 1.9 + 1)), k = q.R / 100 * (.62 + .42 * s) * (1 + Math.sin(t * .8 + i) * .008); c.globalAlpha = Math.min(1, .35 + s * .75); put(c, im, q.x, q.y + q.R * .1, k); c.globalAlpha = 1; }
  });

  c.strokeStyle = 'rgba(206,250,255,.16)'; for (const m of [.03, .014]) { c.lineWidth = U * m; for (const l of lines) c.stroke(l.band); }
  const dw = clamp(U * .0068, 2, 4.4); c.lineDashOffset = -t * dw * 3.2; c.setLineDash([.01, dw * 3.2]);
  lines.forEach((l, i) => { const [a, b] = links[i], gold = Math.min(F(a), F(b)) > .12; c.strokeStyle = 'rgba(4,14,34,.6)'; c.lineWidth = dw * 1.75; c.stroke(l.path); c.strokeStyle = gold ? HONEY : '#b9f1f5'; c.lineWidth = dw; c.stroke(l.path); }); c.setLineDash([]);

  for (const i of order) region(c, t, i, geo[i], st, D, KS);
  for (const i of order) dotsOn(c, t, i, geo[i], st, D, LAND, DOTS);

  const size = clamp(U * .045, 18, 32), cargo = [sheet('cbar', D * size / 32, -17, -17, 17, 17, g => { g.rotate(1.2); barrel(g, 0, 14, 27); }), sheet('cbot', D * size / 32, -17, -17, 17, 17, g => { g.rotate(1.1); bottle(g, 0, 15, 30); })];
  (st.flow || []).forEach((o, i) => {
    const l = lines[o.l]; if (!l) return; const p0 = share(o.p), p = o.back ? 1 - p0 : p0, [x, y] = l.at(p), z = size / 32 * Math.min(1, p0 * 9 + .25, (1 - p0) * 9 + .25), dir = o.back ? -1 : 1;
    for (let j = 1; j < 6; j++) { const e = p - dir * j * .02; if (e < 0 || e > 1) break; const [a, b] = l.at(e), r = size * (.2 - j * .025); c.globalAlpha = .8 - j * .13; c.drawImage(bubbleSprite(), a - r, b - r, r * 2, r * 2); }
    c.globalAlpha = 1; c.drawImage(glowSprite('#ffd257'), x - size, y - size, size * 2, size * 2); c.save(); c.translate(x, y + Math.sin(t * 3 + i) * 1.5); c.rotate(Math.sin(t * 2.2 + i * 1.7) * .22); put(c, cargo[(o.l + (o.back ? 1 : 0)) % 2], 0, 0, z); c.restore();
  });
  for (const i of order) overlay(c, t, i, geo[i], st, KS);

  const lg = share(st.league);
  if (lg > .005) { const m = mistSprite(); for (const [s, a] of [[1, .58], [-1, .38]]) { const e = .5 * (1 - lg) + .04 + Math.sin(t * .23 * s + s) * .022; c.globalAlpha = a * Math.min(1, .3 + lg); c.save(); if (s < 0) { c.translate(w, h); c.scale(-1, -1); } c.drawImage(m, -w * e, -h * e, w * (1 + 2 * e), h * (1 + 2 * e)); c.restore(); } }
  c.restore();
}

window.WORLD = { regions, links, draw };
})();
