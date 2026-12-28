(() => {
'use strict';
const TAU = Math.PI * 2, NIGHT = '#061228', HONEY = '#ffe08a', FOAM = '#7df0c8', CORAL = '#ff7a6b', PINK = '#ff9ec7';
const rnd = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fract = v => v - Math.floor(v);
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mixc = (a, b, k) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const rgba = (h, a) => `rgba(${rgb(h).join(',')},${a})`;
const lighter = (h, k) => mixc(h, '#ffffff', k), darker = (h, k) => mixc(h, NIGHT, k);

let W = 1, H = 1, D = 1, u = 1, fy = 1, A = 1;
let cache = new Map();

function canvas(w, h, scale = 1) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil(w * scale)); cv.height = Math.max(1, Math.ceil(h * scale));
  const g = cv.getContext('2d'); g.scale(scale, scale); g.lineCap = g.lineJoin = 'round';
  return [cv, g];
}

// ---------- wiederverwendete Sprites ----------
const sprites = {};
const sprite = (key, make) => sprites[key] || (sprites[key] = make());
const glowSprite = col => sprite('glow' + col, () => {
  const [cv, g] = canvas(128, 128), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, rgba(col, 1)); r.addColorStop(.18, rgba(col, .62)); r.addColorStop(.45, rgba(col, .2)); r.addColorStop(.75, rgba(col, .05)); r.addColorStop(1, rgba(col, 0));
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return cv;
});
const puffSprite = col => sprite('puff' + col, () => {
  const [cv, g] = canvas(128, 128), r = g.createRadialGradient(64, 58, 4, 64, 64, 64);
  r.addColorStop(0, rgba(col, .8)); r.addColorStop(.5, rgba(col, .4)); r.addColorStop(1, rgba(col, 0));
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return cv;
});
const raySprite = col => sprite('ray' + col, () => {
  const [cv, g] = canvas(128, 256), a = g.createLinearGradient(0, 0, 128, 0), b = g.createLinearGradient(0, 0, 0, 256);
  for (let i = 0; i <= 10; i++) a.addColorStop(i / 10, rgba(col, Math.pow(Math.sin(i / 10 * Math.PI), 2) * (.75 + .25 * Math.cos(i * 2.4))));
  g.fillStyle = a; g.fillRect(0, 0, 128, 256);
  b.addColorStop(0, '#000'); b.addColorStop(.35, 'rgba(0,0,0,.55)'); b.addColorStop(1, 'rgba(0,0,0,0)');
  g.globalCompositeOperation = 'destination-in'; g.fillStyle = b; g.fillRect(0, 0, 128, 256); return cv;
});
const bubbleSprite = () => sprite('bubble', () => {
  const [cv, g] = canvas(64, 64), r = g.createRadialGradient(32, 32, 14, 32, 32, 29);
  r.addColorStop(0, 'rgba(220,250,255,.05)'); r.addColorStop(.75, 'rgba(210,246,255,.22)'); r.addColorStop(1, 'rgba(230,252,255,.75)');
  g.fillStyle = r; g.beginPath(); g.arc(32, 32, 29, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.ellipse(22, 20, 7, 4.5, -.7, 0, TAU); g.fill();
  g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(43, 44, 3, 0, TAU); g.fill(); return cv;
});
const vignette = () => sprite('vig', () => {
  const [cv, g] = canvas(256, 256), r = g.createRadialGradient(128, 118, 95, 128, 128, 182);
  r.addColorStop(0, rgba(NIGHT, 0)); r.addColorStop(.5, rgba(NIGHT, .1)); r.addColorStop(1, rgba(NIGHT, .42));
  g.fillStyle = r; g.fillRect(0, 0, 256, 256); return cv;
});
// Lichtnetz: kachelbares Zellrauschen, hell dort, wo zwei Zellgrenzen zusammenlaufen.
const caustic = () => sprite('caustic', () => {
  const n = 256, cells = 6, [cv, g] = canvas(n, n), im = g.createImageData(n, n), pts = [];
  for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) pts.push([(i + .1 + rnd(i * 13 + j * 57) * .8) / cells, (j + .1 + rnd(i * 31 + j * 17 + 5) * .8) / cells]);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const px = x / n + Math.sin(y / n * TAU * 2) * .012, py = y / n + Math.sin(x / n * TAU * 3) * .012;
    let a = 9, b = 9;
    for (const p of pts) {
      let dx = Math.abs(px - p[0]), dy = Math.abs(py - p[1]); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy);
      const d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d;
    }
    const v = Math.pow(1 - Math.min(1, (b - a) * cells * 1.5), 5), o = (y * n + x) * 4;
    im.data[o] = 255; im.data[o + 1] = 252; im.data[o + 2] = 224; im.data[o + 3] = v * 255;
  }
  g.putImageData(im, 0, 0); return cv;
});
const grain = () => sprite('grain', () => {
  const [cv, g] = canvas(128, 128), im = g.createImageData(128, 128);
  for (let i = 0; i < 128 * 128; i++) { const v = rnd(i * .731) < .5 ? 0 : 255; im.data.set([v, v, v, rnd(i * 1.37 + 9) * 5], i * 4); }
  g.putImageData(im, 0, 0); return cv;
});

// ---------- Zeichenhelfer (Vorrendern) ----------
function vgrad(g, y0, y1, ...stops) {
  const l = g.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => l.addColorStop(Array.isArray(s) ? s[0] : i / (stops.length - 1), Array.isArray(s) ? s[1] : s)); return l;
}
function hgrad(g, x0, x1, ...stops) {
  const l = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((s, i) => l.addColorStop(i / (stops.length - 1), s)); return l;
}
function glow(g, x, y, r, col, a) { g.save(); g.globalAlpha *= a; g.globalCompositeOperation = 'screen'; g.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2); g.restore(); }
const wave = (x, seed) => Math.sin(x * .0052 / u + seed) * .55 + Math.sin(x * .0131 / u + seed * 2.3) * .3 + Math.sin(x * .029 / u + seed * 4.1) * .15;
function hill(g, y, amp, seed, fill) {
  g.fillStyle = fill; g.beginPath(); g.moveTo(-5, H + 5);
  for (let x = -5; x <= W + 12; x += 6) g.lineTo(x, y + wave(x, seed) * amp);
  g.lineTo(W + 12, H + 5); g.fill();
}
// Geschlossene weiche Kurve durch Punkte (Mittelpunkt-Quadratik).
function smooth(g, p) {
  const n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath(); g.moveTo(...m(p[n - 1], p[0]));
  for (let i = 0; i < n; i++) g.quadraticCurveTo(p[i][0], p[i][1], ...m(p[i], p[(i + 1) % n]));
  g.closePath();
}
function rock(g, x, y, w, h, col, seed, rim = .28) {
  const p = [], n = 9;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI * (1 - i / n), r = .86 + rnd(seed + i * 3.1) * .3;
    p.push([x + Math.cos(a) * w * .5 * r, y - Math.pow(Math.sin(a), .75) * h * r]);
  }
  p.push([x + w * .5, y + h * .4], [x - w * .5, y + h * .4]);
  g.save(); smooth(g, p); g.fillStyle = vgrad(g, y - h, y + h * .25, lighter(col, .16), col, darker(col, .38)); g.fill(); g.clip();
  for (let i = 0; i < 5; i++) {
    const rx = x + (rnd(seed + i * 7) - .6) * w * .7, ry = y - h * (.35 + rnd(seed + i * 5) * .6), rr = w * (.1 + rnd(seed + i) * .16);
    const r = g.createRadialGradient(rx, ry, 0, rx, ry, rr); r.addColorStop(0, rgba(lighter(col, .45), rim)); r.addColorStop(1, rgba(lighter(col, .45), 0));
    g.fillStyle = r; g.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
  }
  for (let i = 0; i < 9; i++) {
    g.fillStyle = rgba(darker(col, .5), .25); g.beginPath();
    g.ellipse(x + (rnd(seed + i * 11) - .4) * w * .8, y - h * rnd(seed + i * 13) * .8, w * .018 + 1, w * .011 + .7, 0, 0, TAU); g.fill();
  }
  g.restore();
}
function strokes(g, segs, col, tip) {
  const pass = (scale, off, f) => { for (const s of segs) { g.strokeStyle = f(s); g.lineWidth = Math.max(.7, s[4] * scale); g.beginPath(); g.moveTo(s[0] - s[4] * off, s[1] - s[4] * off); g.lineTo(s[2] - s[4] * off, s[3] - s[4] * off); g.stroke(); } };
  const c = s => mixc(col, tip, s[5]);
  pass(1, 0, s => darker(c(s), .34)); pass(.78, .09, c); pass(.24, .22, s => lighter(c(s), .42));
}
function branchCoral(g, x, y, h, col, tip, seed, spread = .5, depth = 5) {
  const segs = [];
  (function grow(x, y, len, a, w, d, k) {
    const mx = x + Math.cos(a) * len, my = y + Math.sin(a) * len;
    segs.push([x, y, mx, my, w, 1 - d / depth]);
    if (d <= 1) return;
    const n = d === depth ? 3 : 2;
    for (let i = 0; i < n; i++) grow(mx, my, len * (.7 + rnd(k + i * 3) * .2), a + (i - (n - 1) / 2) * spread * (n === 3 ? 1.15 : 1.5) + (rnd(k * 1.7 + i) - .5) * .35, w * .76, d - 1, k * 2.1 + i + 1);
  })(x, y, h * .27, -Math.PI / 2, h * .1, depth, seed);
  strokes(g, segs, col, tip);
}
function fanCoral(g, x, y, h, col, seed) {
  const segs = [];
  (function grow(x, y, len, a, w, d, k) {
    const mx = x + Math.cos(a) * len, my = y + Math.sin(a) * len; segs.push([x, y, mx, my, w, 1 - d / 7]);
    if (d > 1) for (const s of [-1, 1]) grow(mx, my, len * .84, a + s * (.24 + rnd(k + s) * .14), w * .74, d - 1, k * 1.9 + s);
  })(x, y, h * .23, -Math.PI / 2, h * .06, 7, seed);
  strokes(g, segs, col, lighter(col, .25));
}
function brainCoral(g, x, y, r, col, seed) {
  g.save(); g.beginPath(); g.ellipse(x, y, r, r * .82, 0, Math.PI, 0); g.ellipse(x, y, r, r * .2, 0, 0, Math.PI); g.closePath();
  const f = g.createRadialGradient(x - r * .35, y - r * .6, r * .1, x, y - r * .2, r * 1.15);
  f.addColorStop(0, lighter(col, .4)); f.addColorStop(.45, col); f.addColorStop(1, darker(col, .42)); g.fillStyle = f; g.fill(); g.clip();
  for (const [o, c2] of [[0, rgba(darker(col, .4), .45)], [r * .035, rgba(lighter(col, .6), .3)]]) {
    g.strokeStyle = c2; g.lineWidth = Math.max(.8, r * (o ? .025 : .055));
    for (let k = -3; k <= 3; k++) {
      g.beginPath();
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI, px = x + k / 3.4 * r * Math.sin(a) + Math.sin(i * 1.5 + k + seed) * r * .065, py = y + r * .1 + o - Math.sin(a / 2 + .02) * r * .95; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke();
    }
  }
  g.restore();
}
function tubes(g, x, y, h, col, seed, n = 5) {
  for (let i = 0; i < n; i++) {
    const m = i - (n - 1) / 2, w = h * (.17 + rnd(seed + i) * .06), tx = x + m * h * .2, th = h * (.5 + rnd(seed + i * 5) * .5) * (1 - Math.abs(m) * .1), topX = tx + m * h * .07, topY = y - th;
    const body = () => { g.beginPath(); g.moveTo(tx - w * .36, y + 3); g.quadraticCurveTo(tx - w * .5, y - th * .5, topX - w * .55, topY); g.lineTo(topX + w * .55, topY); g.quadraticCurveTo(tx + w * .5, y - th * .5, tx + w * .36, y + 3); };
    body(); g.fillStyle = hgrad(g, tx - w * .6, tx + w * .7, lighter(col, .12), lighter(col, .38), col, darker(col, .45)); g.fill();
    body(); g.fillStyle = vgrad(g, topY, y, rgba(col, 0), rgba(darker(col, .65), .6)); g.fill();
    g.fillStyle = rgba(darker(col, .4), .3); for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(tx + (topX - tx) * j / 8 + (rnd(seed + i * 9 + j) - .5) * w * .6, y - th * (j + .8) / 8.5, w * .055, w * .07, 0, 0, TAU); g.fill(); }
    g.fillStyle = lighter(col, .45); g.beginPath(); g.ellipse(topX, topY, w * .58, w * .25, 0, 0, TAU); g.fill();
    g.fillStyle = darker(col, .58); g.beginPath(); g.ellipse(topX, topY + w * .03, w * .4, w * .15, 0, 0, TAU); g.fill();
  }
}
function starfish(g, x, y, r, col, rot) {
  g.save(); g.translate(x, y); g.scale(1, .62); g.rotate(rot); g.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, q = i % 2 ? r * .42 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
  g.closePath(); g.lineWidth = r * .34; g.strokeStyle = g.fillStyle = darker(col, .28); g.stroke(); g.fill();
  g.translate(-r * .05, -r * .1); g.lineWidth = r * .24; g.strokeStyle = g.fillStyle = col; g.stroke(); g.fill();
  g.fillStyle = lighter(col, .5); for (let i = 0; i < 5; i++) for (const q of [.3, .62, .9]) { const a = i / 5 * TAU; g.beginPath(); g.arc(Math.cos(a) * r * q, Math.sin(a) * r * q, r * .065, 0, TAU); g.fill(); }
  g.restore();
}
function sand(g, y, amp, seed, top, bottom) {
  hill(g, y, amp, seed, vgrad(g, y - amp, H, top, bottom));
  g.save(); g.lineWidth = Math.max(1, 1.6 * u);
  const n = Math.round(W / (52 * u)) + 6;
  for (let i = 0; i < n; i++) {
    const k = rnd(seed + i * 3.3), ry = y + amp + (H - y) * (.12 + k * .85), rx = rnd(seed + i * 7.7) * W, l = (24 + k * 60) * u;
    g.strokeStyle = rgba(i % 2 ? lighter(top, .35) : darker(bottom, .3), .22); g.beginPath(); g.moveTo(rx - l, ry); g.quadraticCurveTo(rx - l * .3, ry - 5 * u, rx, ry); g.quadraticCurveTo(rx + l * .3, ry + 4 * u, rx + l, ry - 1); g.stroke();
  }
  for (let i = 0; i < n * 2; i++) {
    const k = rnd(seed + i * 5.1); g.fillStyle = rgba(i % 3 ? darker(bottom, .3) : lighter(top, .4), .3); g.beginPath();
    g.ellipse(rnd(seed + i * 9.3) * W, y + amp + (H - y) * k * .95, (1 + k * 2.4) * u, (.7 + k * 1.4) * u, 0, 0, TAU); g.fill();
  }
  g.restore();
}
function water(g, stops, light, la) {
  g.fillStyle = vgrad(g, 0, H, ...stops); g.fillRect(0, 0, W, H);
  g.save(); g.translate(W * .5, -H * .08); g.scale(Math.max(W, H) * .85, H * .75); g.globalAlpha = la; g.drawImage(glowSprite(light), -1, -1, 2, 2); g.restore();
}
function haze(g, y0, y1, col, a) { g.fillStyle = vgrad(g, y0, y1, rgba(col, 0), rgba(col, a)); g.fillRect(0, y0, W, H - y0); }
function shade(g, x, y, w, a = .3) {
  g.save(); g.translate(x, y); g.scale(w, w * .22); const r = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  r.addColorStop(0, rgba(NIGHT, a)); r.addColorStop(1, rgba(NIGHT, 0)); g.fillStyle = r; g.fillRect(-1, -1, 2, 2); g.restore();
}

// ---------- Fundstücke aus der Kneipe ----------
function mug(g, x, y, h, rot) {
  shade(g, x, y, h * .8, .4); g.save(); g.translate(x, y); g.rotate(rot); g.scale(h / 50, h / 50);
  g.strokeStyle = 'rgba(214,240,248,.8)'; g.lineWidth = 5; g.beginPath(); g.moveTo(17, -35); g.bezierCurveTo(37, -36, 37, -9, 17, -11); g.stroke();
  const body = () => { g.beginPath(); g.moveTo(-18, -42); g.lineTo(18, -42); g.lineTo(16, 0); g.quadraticCurveTo(0, 4, -16, 0); g.closePath(); };
  body(); g.fillStyle = hgrad(g, -18, 18, '#ffd668', '#f6a92f', '#c9741f'); g.fill(); g.strokeStyle = 'rgba(224,246,250,.65)'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.3)'; for (const k of [-11, -1, 9]) g.fillRect(k, -34, 3.4, 29);
  g.fillStyle = '#d9e6e4'; for (const [a, b, r] of [[-14, -41, 7], [-4, -43, 9], [8, -43, 8], [16, -40, 6]]) { g.beginPath(); g.arc(a, b + 2, r, 0, TAU); g.fill(); }
  g.fillStyle = '#fffaf0'; for (const [a, b, r] of [[-14, -42, 7], [-4, -45, 9], [8, -44, 8], [16, -41, 5.5], [-15, -34, 4]]) { g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); }
  g.restore();
}
function bottle(g, x, y, h, rot) {
  shade(g, x, y, h * .7, .35); g.save(); g.beginPath(); g.rect(x - h * 2, y - h * 2, h * 4, h * 2); g.ellipse(x, y, h * .3, h * .06, 0, 0, Math.PI); g.clip(); g.translate(x, y + h * .12); g.rotate(rot); g.scale(h / 70, h / 70);
  g.beginPath(); g.moveTo(-11, 6); g.lineTo(-11, -36); g.quadraticCurveTo(-10, -46, -4.5, -51); g.lineTo(-4.5, -68); g.lineTo(4.5, -68); g.lineTo(4.5, -51); g.quadraticCurveTo(10, -46, 11, -36); g.lineTo(11, 6); g.closePath();
  g.fillStyle = hgrad(g, -11, 11, '#67b56c', '#2f8055', '#155044'); g.fill(); g.fillStyle = 'rgba(230,255,220,.55)'; g.fillRect(-7.5, -38, 2.6, 34);
  g.fillStyle = '#f3e2b4'; g.fillRect(-11, -30, 22, 17); g.fillStyle = '#d9763c'; g.beginPath(); g.arc(0, -21.5, 5, 0, TAU); g.fill(); g.fillStyle = HONEY; g.fillRect(-5.5, -71, 11, 5); g.restore();
}
function keg(g, x, y, h) {
  shade(g, x, y, h * .9, .45); g.save(); g.translate(x, y); g.scale(h / 70, h / 70); g.beginPath(); g.moveTo(-22, -68); g.quadraticCurveTo(-34, -34, -22, 0); g.quadraticCurveTo(0, 7, 22, 0); g.quadraticCurveTo(34, -34, 22, -68); g.closePath();
  g.fillStyle = hgrad(g, -30, 30, '#c98a52', '#a0623a', '#5b3431'); g.fill(); g.strokeStyle = 'rgba(60,28,28,.4)'; g.lineWidth = 1.6; g.beginPath(); for (const k of [-.55, 0, .55]) { g.moveTo(k * 22, -66); g.quadraticCurveTo(k * 34, -34, k * 22, 2); } g.stroke();
  g.strokeStyle = '#8fb0b8'; g.lineWidth = 5; for (const [yy, w] of [[-53, 27], [-15, 27]]) { g.beginPath(); g.moveTo(-w, yy); g.quadraticCurveTo(0, yy + 8, w, yy); g.stroke(); }
  g.fillStyle = '#d9a468'; g.beginPath(); g.ellipse(0, -68, 22, 6, 0, 0, TAU); g.fill(); g.strokeStyle = HONEY; g.lineWidth = 5; g.beginPath(); g.moveTo(0, -27); g.lineTo(0, -19); g.moveTo(-5, -30); g.lineTo(5, -30); g.stroke(); g.restore();
}
const PROPS = [
  [[bottle, 292, 92, 58, .95], [mug, -292, 84, 36, -.08]], [[mug, 322, 92, 36, .1], [bottle, -262, 98, 56, -.6]],
  [[mug, 292, 96, 38, -.12], [bottle, -276, 96, 58, 1.15]], [[keg, 300, 72, 58], [mug, -286, 92, 36, .08]], [[keg, 316, 60, 56], [mug, 356, 66, 34, .06], [bottle, -300, 98, 56, .7]]
];

// ---------- Pflanzen ----------
// Palette: Fuß, Mitte, durchleuchtete Spitze, Lichtkante; far = Dunstfarbe der hinteren Ebene.
let palettes = 0;
function pal(foot, mid, tip, rim, far) {
  const L = (f, m, t, r, ra) => ({ stops: [[0, rgba(f, 1)], [.16, rgba(mixc(f, m, .5), 1)], [.42, rgba(m, 1)], [.86, rgba(t, 1)], [1, rgba(mixc(t, r, .5), 1)]], rim: rgba(r, ra), fold: rgba(darker(f, .35), .34) });
  return { id: ++palettes, foot, mid, tip, rim, crown: mixc(mid, tip, .55), vein: rgba(rim, .7),
    layers: [L(mixc(foot, far, .5), mixc(mid, far, .55), mixc(tip, far, .5), mixc(rim, far, .3), .3), L(foot, mixc(mid, foot, .22), mixc(tip, mid, .25), rim, .5), L(mixc(foot, mid, .2), mid, tip, rim, .8)] };
}
function rise(c, y, h, stops) { const g = c.createLinearGradient(0, y, 0, y - h); for (const s of stops) g.addColorStop(s[0], s[1]); return g; }
const B = new Float64Array(8);
function bladePts(t, seed, i, n, x, y, h, spread, wide) {
  const k = n > 1 ? i / (n - 1) * 2 - 1 : 0, j = (rnd(seed + i * 1.7) - .5) * 1.1 / n, l = h * (.62 + rnd(seed + i * 2.3) * .42) * (1 - k * k * .34);
  const x0 = x + (k + j) * spread * .33, lean = (k * .62 + (rnd(seed + i * 5.1) - .5) * .7) * l * .78, ph = t * .95 + x0 * .012 / u + seed;
  const mid = Math.sin(ph) * l * .035, tip = Math.sin(ph - .75) * l * .15;
  B[0] = x0; B[1] = y + (1 - k * k) * 5 * u; B[2] = x0 + lean * .1 + mid; B[3] = y - l * .58; B[4] = x0 + lean + tip; B[5] = y - l + Math.abs(lean + tip) * .3; B[6] = wide * (.75 + rnd(seed + i * 4.4) * .5);
}
function seagrass(c, t, x, y, h, p, seed, n = 13, spread = h * .95) {
  for (let d = 0; d < 3; d++) {
    const L = p.layers[d], hh = h * [1, .86, .62][d], yy = y + d * h * .045, s = seed + d * 19, m = Math.max(3, Math.round(n * [.5, .48, .42][d])), wide = h * .05 + 1.7 * u, sp = spread * [1, .86, .94][d];
    c.fillStyle = rise(c, yy, hh, L.stops); c.beginPath();
    for (let i = 0; i < m; i++) { bladePts(t, s, i, m, x, yy, hh, sp, wide); const w = B[6]; c.moveTo(B[0] - w * .32, B[1]); c.quadraticCurveTo(B[2] - w, B[3], B[4], B[5]); c.quadraticCurveTo(B[2] + w, B[3], B[0] + w * .32, B[1]); c.closePath(); }
    c.fill();
    c.fillStyle = L.fold; c.beginPath();
    for (let i = 0; i < m; i++) { bladePts(t, s, i, m, x, yy, hh, sp, wide); const w = B[6]; c.moveTo(B[0], B[1]); c.quadraticCurveTo(B[2] + w * .05, B[3], B[4], B[5]); c.quadraticCurveTo(B[2] + w, B[3], B[0] + w * .32, B[1]); c.closePath(); }
    c.fill();
    c.strokeStyle = L.rim; c.lineWidth = Math.max(.6, wide * .14); c.beginPath();
    for (let i = 0; i < m; i++) { bladePts(t, s, i, m, x, yy, hh, sp, wide); const w = B[6]; c.moveTo(B[0] * .4 + B[2] * .6 - w * .56, B[1] * .4 + B[3] * .6); c.quadraticCurveTo(B[2] - w * .52, B[3] - (B[1] - B[3]) * .25, B[4], B[5]); }
    c.stroke();
  }
}
const floatSprite = p => sprite('float' + p.id, () => {
  const [cv, g] = canvas(48, 48), r = g.createRadialGradient(18, 16, 1, 24, 24, 22);
  r.addColorStop(0, lighter(p.tip, .55)); r.addColorStop(.35, p.tip); r.addColorStop(.8, p.mid); r.addColorStop(1, darker(p.mid, .25)); g.fillStyle = r; g.beginPath(); g.arc(24, 24, 22, 0, TAU); g.fill(); return cv;
});
// Breite gewellte Tangblätter: Band um eine Mittellinie, Ränder kräuseln sich.
const N = 12, SX = new Float64Array(N + 1), SY = new Float64Array(N + 1), SW = new Float64Array(N + 1), NX = new Float64Array(N + 1), NY = new Float64Array(N + 1);
function edge(c, side, from, to, cont) {
  const step = from < to ? 1 : -1, ex = i => SX[i] + NX[i] * SW[i] * side * (1 + .2 * Math.sin(i * 2.1 + side)), ey = i => SY[i] + NY[i] * SW[i] * side * (1 + .2 * Math.sin(i * 2.1 + side));
  if (!cont) c.moveTo(ex(from), ey(from)); else c.lineTo(ex(from), ey(from));
  for (let i = from + step; i !== to; i += step) c.quadraticCurveTo(ex(i), ey(i), (ex(i) + ex(i + step)) / 2, (ey(i) + ey(i + step)) / 2);
  c.lineTo(ex(to), ey(to));
}
function wrack(c, t, x, y, h, p, seed, n = 6) {
  const im = floatSprite(p);
  for (let q = 0; q < n; q++) {
    const i = q % 2 ? n - 1 - (q >> 1) : q >> 1, k = n > 1 ? i / (n - 1) * 2 - 1 : 0, d = q < n * .4 ? 0 : q < n * .75 ? 1 : 2, L = p.layers[d];
    const l = h * (.62 + rnd(seed + i * 2.9) * .38) * (d === 2 ? .74 : 1), wd = h * (.07 + rnd(seed + i) * .035), x0 = x + k * h * .2, lean = (k * .5 + (rnd(seed + i * 4) - .5) * .35) * l * .75, ph = t * .8 + seed + i * .42;
    for (let j = 0; j <= N; j++) {
      const v = j / N; SX[j] = x0 + lean * Math.pow(v, 1.6) + Math.sin(ph - v * 2) * l * .11 * Math.pow(v, 1.5) + Math.sin(v * 7 + i) * l * .018; SY[j] = y - l * v + Math.abs(lean) * .25 * v * v;
      SW[j] = wd * (Math.pow(Math.sin(Math.PI * Math.pow(v, .72) * .985 + .015), .8) + .05) * (j === N ? 0 : 1);
    }
    for (let j = 0; j <= N; j++) { const a = Math.max(0, j - 1), b = Math.min(N, j + 1), dx = SX[b] - SX[a], dy = SY[b] - SY[a], m = Math.hypot(dx, dy) || 1; NX[j] = -dy / m; NY[j] = dx / m; }
    c.fillStyle = rise(c, y, l, L.stops); c.beginPath(); edge(c, 1, 0, N); edge(c, -1, N, 0, true); c.fill();
    c.fillStyle = L.fold; c.beginPath(); edge(c, 1, 0, N); for (let j = N; j >= 0; j--) c.lineTo(SX[j], SY[j]); c.fill();
    c.strokeStyle = L.rim; c.lineWidth = Math.max(.7, wd * .1); c.beginPath(); edge(c, -1, 2, N);
    c.moveTo(SX[1], SY[1]); for (let j = 2; j < N; j++) c.lineTo(SX[j], SY[j]); c.stroke();
    if (d) for (const j of [2, 4]) { const r = wd * (.42 - j * .04), s = j === 2 ? 1 : -1; c.drawImage(im, SX[j] + NX[j] * SW[j] * s - r, SY[j] + NY[j] * SW[j] * s - r, r * 2, r * 2); }
  }
}
// Reich gezeichnete Wedel und Fächer liegen als Sprite vor und werden zur Spitze hin geschert.
const SPR = 320;
const fanSprite = p => sprite('fan' + p.id, () => {
  const [cv, g] = canvas(SPR, SPR), segs = [], X = SPR / 2, R = SPR * .47, by = SPR * .98;
  const lobe = (cx, cy, r, a0, a1, seed, d) => {
    const pts = [[cx, cy]]; for (let i = 0; i <= 22; i++) { const a = a0 + (a1 - a0) * i / 22, q = r * (.93 + .07 * Math.sin(i * 1.9 + seed) + .04 * Math.sin(i * 4.3)); pts.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
    g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath();
    const f = g.createRadialGradient(cx, cy, 0, cx, cy, r); f.addColorStop(0, d ? p.foot : darker(p.foot, .2)); f.addColorStop(.5, d ? p.mid : mixc(p.mid, p.foot, .4)); f.addColorStop(1, d ? p.tip : mixc(p.tip, p.mid, .5));
    g.fillStyle = f; g.fill(); g.save(); g.clip();
    for (let i = 0; i <= 26; i++) { const a = a0 + (a1 - a0) * (i + .5 * rnd(seed + i)) / 26; g.strokeStyle = i % 2 ? rgba(p.foot, .3) : rgba(p.rim, .4); g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a) * r * .5 + 4, cy + Math.sin(a) * r * .5, cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
    for (const q of [.55, .72, .87]) { g.strokeStyle = rgba(p.foot, .2); g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, r * q, a0, a1); g.stroke(); g.strokeStyle = rgba(p.rim, .28); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, r * q + 4, a0, a1); g.stroke(); }
    g.restore(); g.strokeStyle = rgba(p.rim, .85); g.lineWidth = 2.6; g.beginPath(); pts.slice(1).forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke();
  };
  const stem = (x1, y1) => { g.strokeStyle = p.foot; g.lineWidth = 11; g.beginPath(); g.moveTo(X, by); g.quadraticCurveTo(X, y1 + 30, x1, y1); g.stroke(); g.strokeStyle = rgba(p.mid, .8); g.lineWidth = 4; g.stroke(); };
  stem(X - 48, 205); stem(X + 52, 215); lobe(X - 48, 205, R * .7, -2.95, -.95, 3, 0); lobe(X + 52, 215, R * .72, -2.2, -.2, 7, 0); stem(X, 245); lobe(X, 245, R * 1.05, -2.45, -.7, 5, 1); return cv;
});
const frondSprite = p => sprite('frond' + p.id, () => {
  const [cv, g] = canvas(SPR / 2, SPR), X = SPR / 4, by = SPR * .98, top = SPR * .05, grad = rise(g, by, by - top, p.layers[2].stops), n = 17;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const k = i / n, y = by - (by - top) * (.12 + k * .84), l = SPR * .23 * Math.pow(Math.sin(Math.PI * (.13 + k * .85)), .8), ex = X + s * l, ey = y - l * .62, w = 7.5 * (1 - k * .45);
    g.fillStyle = grad; g.beginPath(); g.moveTo(X, y); g.quadraticCurveTo(X + s * l * .5, y - l * .1 - w - 4, ex, ey); g.quadraticCurveTo(X + s * l * .6, y + w - 3, X, y + w * .5); g.fill();
    g.fillStyle = p.layers[2].fold; g.beginPath(); g.moveTo(X, y); g.lineTo(ex, ey); g.quadraticCurveTo(X + s * l * .6, y + w - 3, X, y + w * .5); g.fill();
    g.strokeStyle = rgba(p.rim, .55 * (s < 0 ? 1 : .6)); g.lineWidth = 1.4; g.beginPath(); g.moveTo(X + s * l * .2, y - l * .1 - w * .5); g.quadraticCurveTo(X + s * l * .55, y - l * .16 - w * .8, ex, ey); g.stroke();
  }
  g.strokeStyle = p.foot; g.lineWidth = 5; g.beginPath(); g.moveTo(X, by); g.lineTo(X, top + 6); g.stroke(); g.strokeStyle = rgba(p.rim, .7); g.lineWidth = 1.8; g.beginPath(); g.moveTo(X - 1.5, by - 60); g.lineTo(X - .5, top + 6); g.stroke(); return cv;
});
// Halbierte Stufen gegen Flimmern bei kleiner Darstellung.
function mip(im, h) {
  while (im.height > h * D * 1.7 && im.height > 40) {
    if (!im.half) { const [cv, g] = canvas(im.width / 2, im.height / 2); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, im.width / 2, im.height / 2); im.half = cv; }
    im = im.half;
  }
  return im;
}
function lean(c, im, x, y, w, h, rot, shear) { im = mip(im, h); c.save(); c.translate(x, y); c.rotate(rot); c.transform(1, 0, -shear, 1, 0, 0); c.drawImage(im, -w / 2, -h * .98, w, h); c.restore(); }
function fanAlgae(c, t, x, y, h, p, seed, n = 3) {
  const im = fanSprite(p);
  for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, s = h * [.8, .66, 1][i % 3] * (.9 + rnd(seed + i) * .2); lean(c, im, x + k * h * .38, y + (i % 3 === 2 ? h * .05 : 0), s, s, k * .2 + Math.sin(t * .7 + seed + i * .8) * .025, Math.sin(t * .8 + seed + i * .7) * .09); }
}
function fern(c, t, x, y, h, p, seed, n = 6) {
  const im = frondSprite(p);
  for (let q = 0; q < n; q++) { const i = q % 2 ? n - 1 - (q >> 1) : q >> 1, k = n > 1 ? i / (n - 1) * 2 - 1 : 0, s = h * (.66 + rnd(seed + i) * .34) * (1 - Math.abs(k) * .12); c.globalAlpha = A * (q < 2 ? .72 : 1); lean(c, im, x + k * h * .1, y, s * .5, s, k * .78 + Math.sin(t * .85 + seed + i * .5) * .04, Math.sin(t * .85 + seed + i * .5 - .6) * .1); }
  c.globalAlpha = A;
}
function kelp(c, t, x, y, h, size, p, d, seed, drift = 0) {
  const n = Math.max(6, Math.round(h / (size * .6))), px = [], py = [], L = p.layers[d], g = rise(c, y, h, L.stops);
  for (let i = 0; i <= n; i++) { const k = i / n; px.push(x + drift * k * k + Math.sin(t * .55 + seed - k * 3) * size * .75 * Math.pow(k, 1.4) + Math.sin(k * 5 + seed) * size * .22); py.push(y - h * k); }
  const leaves = [[], []];
  for (let i = 1; i <= n; i++) {
    const s = i % 2 ? 1 : -1, l = size * (1.25 - .5 * i / n) * (.8 + rnd(seed + i) * .4), a = Math.sin(t * .8 + seed - i * .5) * .18 - .35 - rnd(seed + i * 3) * .5;
    leaves[i % 2].push([px[i], py[i], px[i] + s * Math.cos(a) * l, py[i] + Math.sin(a) * l * .9, l * .27, s, l]);
  }
  c.strokeStyle = g; c.lineWidth = Math.max(1.5, size * .12); c.beginPath(); c.moveTo(px[0], py[0]);
  for (let i = 1; i < n; i++) c.quadraticCurveTo(px[i], py[i], (px[i] + px[i + 1]) / 2, (py[i] + py[i + 1]) / 2); c.stroke();
  for (const set of leaves) {
    const up = v => c.bezierCurveTo(v[0] + v[5] * v[6] * .2, v[1] - v[4] * 1.5 + (v[3] - v[1]) * .2, v[0] + v[5] * v[6] * .62, v[3] - v[4] * .35 + (v[1] - v[3]) * .2, v[2], v[3]);
    const down = v => c.bezierCurveTo(v[0] + v[5] * v[6] * .7, v[3] + v[4] * 1.1 + (v[1] - v[3]) * .2, v[0] + v[5] * v[6] * .3, v[1] + v[4] * .5, v[0], v[1]);
    c.fillStyle = g; c.beginPath(); for (const v of set) { c.moveTo(v[0], v[1]); up(v); down(v); } c.fill();
    c.fillStyle = L.fold; c.beginPath(); for (const v of set) { c.moveTo(v[0], v[1]); c.quadraticCurveTo(v[0] + v[5] * v[6] * .5, (v[1] + v[3]) / 2 - v[4] * .1, v[2], v[3]); down(v); } c.fill();
    c.strokeStyle = L.rim; c.lineWidth = Math.max(.6, size * .022); c.beginPath(); for (const v of set) { c.moveTo(v[0], v[1]); up(v); } c.stroke();
  }
  if (d) { const im = floatSprite(p), r = size * .1; for (let i = 1; i < n; i++) { const s = i % 2 ? 1 : -1; c.drawImage(im, px[i] + s * r * .9 - r, py[i] - r * 1.2, r * 2, r * 2.3); } }
}
function anemone(c, t, x, y, s, p, seed) {
  c.fillStyle = rise(c, y + s * .1, s * .62, [[0, rgba(darker(p.foot, .2), 1)], [1, rgba(p.mid, 1)]]); c.beginPath(); c.moveTo(x - s * .52, y + s * .06); c.quadraticCurveTo(x - s * .34, y - s * .22, x - s * .52, y - s * .42); c.quadraticCurveTo(x, y - s * .68, x + s * .52, y - s * .42); c.quadraticCurveTo(x + s * .34, y - s * .22, x + s * .52, y + s * .06); c.quadraticCurveTo(x, y + s * .16, x - s * .52, y + s * .06); c.fill();
  for (let d = 0; d < 3; d++) {
    const n = [11, 10, 9][d], L = p.layers[d], y0 = y - s * [.5, .44, .36][d], len = s * [1.05, .9, .68][d], w = s * .13, tips = [];
    const run = o => { c.beginPath(); for (let i = 0; i < n; i++) { const k = i / (n - 1) * 2 - 1, l = len * (.82 + rnd(seed + i + d * 9) * .24), b = Math.sin(t * 1.1 + seed + i * .45 + d) * s * .13, bx = x + k * s * .4, tx = x + k * s * (.98 - d * .06) + b, ty = y0 - l * (1 - Math.abs(k) * .52); c.moveTo(bx + o, y0); c.quadraticCurveTo(bx + k * s * .2 - b * .3 + o, y0 - l * .7, tx + o, ty); tips[i] = [tx, ty]; } c.stroke(); };
    c.strokeStyle = L.fold; c.lineWidth = w * 1.25; run(w * .15); c.strokeStyle = rise(c, y0, len, L.stops); c.lineWidth = w; run(0); c.strokeStyle = L.rim; c.lineWidth = w * .2; run(-w * .22);
    const im = floatSprite(p), r = w * .78; for (const q of tips) c.drawImage(im, q[0] - r, q[1] - r, r * 2, r * 2);
  }
}
function glowPlant(c, t, x, y, h, p, seed, n = 5) {
  seagrass(c, t, x, y, h * .5, p, seed, 9, h * .7);
  const ends = []; for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, l = h * (.55 + rnd(seed + i) * .45); ends.push([x + k * h * .06, x + k * h * .22 + Math.sin(t * .8 + seed + i * .5) * h * .06, y - l, h * (.07 + rnd(seed + i * 7) * .035)]); }
  const stems = () => { c.beginPath(); for (const e of ends) { c.moveTo(e[0], y); c.bezierCurveTo(e[0], y - (y - e[2]) * .7, e[1], e[2] - h * .12, e[1] + (e[1] < x ? -1 : 1) * h * .04, e[2]); } c.stroke(); };
  c.strokeStyle = rise(c, y, h, p.layers[1].stops); c.lineWidth = Math.max(1.4, h * .04); stems(); c.strokeStyle = p.layers[1].rim; c.lineWidth = Math.max(.5, h * .01); stems();
  const im = glowSprite(p.tip), orb = floatSprite(p); c.globalCompositeOperation = 'screen';
  ends.forEach((e, i) => { const r = e[3] * 4; c.globalAlpha = A * (.6 + .3 * Math.sin(t * 1.4 + seed + i * 1.7)); c.drawImage(im, e[1] - r, e[2] - r, r * 2, r * 2); });
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
  for (const e of ends) c.drawImage(orb, e[1] - e[3], e[2] - e[3] * 1.15, e[3] * 2, e[3] * 2.3);
}
function worms(c, t, x, y, h, p, seed) {
  const n = 7, ends = [];
  for (const [w, f] of [[.15, '#5f4378'], [.11, null], [.04, 'rgba(255,255,255,.6)']]) {
    c.strokeStyle = f || rise(c, y, h, [[0, '#7b5a8c'], [1, '#f3cfd8']]); c.lineWidth = h * w; c.beginPath();
    for (let i = 0; i < n; i++) { const k = i - (n - 1) / 2, l = h * (.45 + rnd(seed + i) * .55), ex = x + k * h * .24 + Math.sin(t * .8 + seed + i * .5) * h * .05, o = w < .1 ? -h * .035 : 0; c.moveTo(x + k * h * .15 + o, y); c.quadraticCurveTo(x + k * h * .15 + o, y - l * .5, ex + o, y - l); ends[i] = [ex, y - l]; } c.stroke();
  }
  const q = h * .13, plume = (a, b, s) => { c.moveTo(a, b + q * .3); c.bezierCurveTo(a + s * q * .5 - q * .55, b - q * .8, a + s * q * 1.2 - q * .5, b - q * 1.7, a + s * q * 1.5, b - q * (2.7 - Math.abs(s) * .75)); c.bezierCurveTo(a + s * q * 1.3 + q * .6, b - q * 1.5, a + s * q * .5 + q * .6, b - q * .7, a, b + q * .3); };
  c.fillStyle = p.mid; c.beginPath(); for (const [a, b] of ends) for (const s of [-1, 1]) plume(a, b, s); c.fill();
  c.fillStyle = p.crown; c.beginPath(); for (const [a, b] of ends) plume(a, b, 0); c.fill();
  c.strokeStyle = p.vein; c.lineWidth = Math.max(.5, h * .014); c.beginPath(); for (const [a, b] of ends) for (const s of [-1, 0, 1]) { c.moveTo(a, b); c.quadraticCurveTo(a + s * q * .7, b - q * 1.1, a + s * q * 1.35, b - q * (2.3 - Math.abs(s) * .7)); } c.stroke();
}
const DRAW = { grass: seagrass, wrack, fan: fanAlgae, fern, anemone: (c, t, x, y, h, p, s) => anemone(c, t, x, y, h, p, s), glow: glowPlant, worms: (c, t, x, y, h, p, s) => worms(c, t, x, y, h, p, s) };
// Listen in Einheiten u: [Art, Abstand vom Rand (negativ = von rechts), Tiefe unter der Bodenlinie, Höhe, Palette, Anzahl]
const place = (list, y0) => list.map(([kind, x, y, h, p, n], i) => ({ kind, x: x < 0 || Object.is(x, -0) ? W + x * u : x * u, y: y0 + y * u, h: h * u, p, n, seed: i * 3.7 + 1.3 })).sort((a, b) => a.y - b.y);
function plants(c, t, list) { for (const q of list) DRAW[q.kind](c, t, q.x, q.y, q.h, q.p, q.seed, q.n); }
// Lockere Zusatzgruppen für breite Bilder, zur Mitte hin niedriger.
function scatter(kinds, from, gap) {
  const out = [], w = W / u; for (let x = from, i = 0; x < w - from; x += gap * (.55 + rnd(i * 3 + from) * .9), i++) { const [kind, h, p, n] = kinds[Math.floor(rnd(i * 5 + from) * kinds.length)], e = Math.abs(x / w - .5) * 2; out.push([kind, x, 16 + rnd(i + from) * 34, h * (.55 + e * .6), p, n]); } return out;
}

// ---------- Zeichenhelfer (pro Bild) ----------
function rays(c, t, col, n, a, slant = .32) {
  const im = raySprite(col), L = H * .92; c.globalCompositeOperation = 'screen';
  for (let k = 0; k < n; k++) {
    const w = Math.max(W / n, 90 * u) * (.7 + rnd(k + 40) * 1.1), x = W * ((k + .2 + rnd(k + 9) * .6) / n) + Math.sin(t * .13 + k * 1.9) * W * .03;
    c.globalAlpha = A * a * (.55 + .45 * Math.sin(t * (.25 + rnd(k) * .2) + k * 2.2));
    c.save(); c.transform(1, 0, (k + .5 - n / 2) / n * slant * 2 + .08, 1, x, 0); c.drawImage(im, -w / 2, -4, w, L * (.75 + rnd(k + 3) * .3)); c.restore();
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
}
function bubbles(c, t, spots, n = 7) {
  const im = bubbleSprite();
  spots.forEach(([x, y, s = 1], j) => {
    for (let i = 0; i < n; i++) {
      const q = j * 31 + i, p = fract(rnd(q) + t * (.05 + rnd(q + 7) * .035)), r = (2 + rnd(q + 3) * 5.5) * u * s * (.75 + p * .4);
      c.globalAlpha = A * .8 * Math.min(1, p * 10, (1 - p) * 5);
      const bx = x + Math.sin(t * 1.3 + q + p * 9) * (4 + p * 13) * u, by = y - p * (y + 20 * u); c.drawImage(im, bx - r, by - r, r * 2, r * 2);
    }
  });
  c.globalAlpha = A;
}
function fishSchool(c, t, y, col, a, n, size, speed, seed) {
  const span = 170 * u, L = W + span * 2, dir = seed % 2 ? 1 : -1, p = fract(rnd(seed) + dir * t * speed * u / L), cx = p * L - span;
  c.globalAlpha = A * a; c.fillStyle = col; c.beginPath();
  for (let i = 0; i < n; i++) {
    const s = size * u * (.7 + rnd(seed + i) * .5), x = cx + (rnd(seed + i * 3) - .5) * span * 1.5 + Math.sin(t * .5 + i) * 5 * u, yy = y + (rnd(seed + i * 5) - .5) * 62 * u + Math.sin(t * .8 + i * 1.3) * 4 * u, w = Math.sin(t * 7 + i * 2) * s * .22;
    c.moveTo(x + dir * s, yy); c.quadraticCurveTo(x + dir * s * .1, yy - s * .62, x - dir * s * .75, yy);
    c.lineTo(x - dir * s * 1.3, yy - s * .42 + w); c.lineTo(x - dir * s * 1.12, yy + w * .5); c.lineTo(x - dir * s * 1.3, yy + s * .42 + w); c.lineTo(x - dir * s * .75, yy);
    c.quadraticCurveTo(x + dir * s * .1, yy + s * .62, x + dir * s, yy);
  }
  c.fill(); c.globalAlpha = A;
}
function lights(c, t, list, col) {
  const im = glowSprite(col); c.globalCompositeOperation = 'screen';
  for (const [x, y, r, a, ph] of list) {
    c.globalAlpha = A * a * (.78 + .14 * Math.sin(t * 2.1 + ph) + .08 * Math.sin(t * 5.3 + ph * 2.7)); c.drawImage(im, x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
}
function motes(c, t, col, n, a) {
  const im = glowSprite(col); c.globalCompositeOperation = 'screen';
  for (let i = 0; i < n; i++) {
    const x = fract(rnd(i * 3 + 1) + t * (rnd(i) - .5) * .008) * W + Math.sin(t * .4 + i * 2) * 14 * u, y = fract(rnd(i * 7 + 2) - t * (.004 + rnd(i + 9) * .008)) * H, r = (2.5 + rnd(i * 5) * 5) * Math.max(.7, u);
    c.globalAlpha = A * a * (.35 + .35 * Math.sin(t * .9 + i * 1.7)) * Math.min(1, y / (H * .1), (H - y) / (H * .1)); c.drawImage(im, x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
}

// ---------- Zone 1: Korallenriff ----------
const R1 = pal('#0b5560', '#1fa585', '#b9f58f', '#f4ffc9', '#4fc0cd'), R2 = pal('#6d1650', '#e14b86', '#ffc3bd', '#fff0e2', '#69b4cf'), R3 = pal('#3b2a86', '#8d6fe0', '#e0c8ff', '#fbf2ff', '#5fb6d2'), R4 = pal('#8a3a1c', '#f0913a', '#ffe08a', '#fff8d6', '#63b8cc'), R5 = pal('#073f55', '#127e84', '#5fd6a4', '#c9ffd8', '#1f7d9c');
const reef = {
  plants: () => [['grass', 12, 6, 120, R1, 16], ['wrack', 182, 14, 104, R2, 6], ['fan', 226, 34, 62, R3, 3], ['grass', 206, 50, 60, R1, 15], ['anemone', 88, 66, 30, R4], ['grass', 142, 74, 40, R1, 13], ['fern', 24, 74, 64, R2, 6],
    ['grass', -16, 8, 118, R1, 16], ['wrack', -196, 18, 96, R1, 6], ['fern', -232, 40, 58, R2, 6], ['grass', -258, 54, 46, R1, 14], ['anemone', -126, 66, 34, R3], ['fan', -30, 74, 66, R4, 3], ...scatter([['grass', 56, R1, 13], ['fern', 48, R2, 5], ['fan', 46, R3, 3], ['grass', 40, R1, 12]], 400, 135)],
  front: () => [['wrack', 58, 6, 104, R5, 6], ['grass', 118, 8, 60, R5, 14], ['wrack', -88, 6, 84, R5, 5], ['grass', -136, 8, 62, R5, 14]],
  paint(g, z) {
    water(g, ['#8be8df', '#45bfd0', '#2799bd', '#1d7ea8'], '#fdffe0', .75);
    const ridge = (y, amp, seed, col, s) => {
      hill(g, y, amp, seed, col);
      for (let i = 0; i < W / (70 * u) + 2; i++) {
        const x = i * 70 * u + rnd(seed + i) * 40 * u, e = Math.min(1, Math.abs(x / W - .5) * 2.6), yy = y + wave(x, seed) * amp + 6 * u, r = (14 + rnd(seed + i * 3) * 24) * u * s * (.5 + e * .8);
        g.fillStyle = g.strokeStyle = col;
        if (i % 3 === 0) { g.beginPath(); g.arc(x, yy, r, Math.PI, 0); g.fill(); }
        else if (i % 3 === 1) { g.lineWidth = r * .3; g.beginPath(); for (const k of [-1, 0, 1]) { g.moveTo(x, yy + 4); g.quadraticCurveTo(x + k * r * .7, yy - r * .5, x + k * r * .8, yy - r * (1.5 - Math.abs(k) * .4)); } g.stroke(); }
        else { g.beginPath(); g.ellipse(x, yy - r * .9, r * 1.2, r * .26, 0, 0, TAU); g.fill(); g.fillRect(x - r * .16, yy - r * .9, r * .32, r); }
      }
    };
    ridge(H * .69, 34 * u, 1.2, '#48b4cb', 1.1); haze(g, H * .55, H * .8, '#56c3d2', .4);
    ridge(H * .765, 24 * u, 4.4, '#2f9bbb', 1.2); haze(g, H * .65, H * .9, '#46b4c8', .35);
    for (const s of [-1, 1]) {
      const X = d => s < 0 ? d * u : W - d * u, m = '#237fa6';
      rock(g, X(10), fy + 10 * u, 250 * u, (s < 0 ? 250 : 200) * u, m, 3 + s, .2); rock(g, X(120), fy + 12 * u, 170 * u, 105 * u, lighter(m, .06), 9 + s, .2);
      fanCoral(g, X(68), fy - (s < 0 ? 150 : 122) * u, 105 * u, s < 0 ? '#8f78c4' : '#5c8fce', 5 + s);
      branchCoral(g, X(150), fy - 44 * u, 84 * u, '#4aa3c4', '#8fd6dc', 11 + s, .5, 4);
    }
    sand(g, fy, 12 * u, 2.2, '#f6e2b0', '#cfa877');
    hill(g, fy, 12 * u, 2.2, vgrad(g, fy - 15 * u, H, rgba('#3fb0c6', .4), rgba('#3fb0c6', 0)));
    shade(g, 105 * u, fy + 50 * u, 200 * u);
    rock(g, 40 * u, fy + 42 * u, 210 * u, 104 * u, '#4d6f92', 21); rock(g, 150 * u, fy + 48 * u, 110 * u, 50 * u, '#5b7d9b', 25);
    branchCoral(g, 58 * u, fy - 40 * u, 150 * u, '#e8574f', '#ffb09a', 2.3, .52);
    tubes(g, 8 * u, fy - 10 * u, 130 * u, '#a56bd0', 4, 3);
    brainCoral(g, 122 * u, fy + 28 * u, 40 * u, '#f0a24a', 1);
    branchCoral(g, 188 * u, fy + 44 * u, 62 * u, '#e76fa6', '#ffd0e2', 7.1, .55, 4);
    shade(g, W - 110 * u, fy + 52 * u, 210 * u);
    rock(g, W - 34 * u, fy + 44 * u, 220 * u, 122 * u, '#476a90', 33); rock(g, W - 150 * u, fy + 50 * u, 120 * u, 46 * u, '#5a7c9c', 37);
    fanCoral(g, W - 40 * u, fy - 52 * u, 142 * u, '#f0609a', 3);
    tubes(g, W - 108 * u, fy + 8 * u, 104 * u, '#f3b13f', 9, 4);
    brainCoral(g, W - 170 * u, fy + 42 * u, 31 * u, '#58c4a0', 3);
    branchCoral(g, W - 12 * u, fy + 14 * u, 88 * u, '#7c6ee0', '#c8beff', 5.7, .5, 4);
    starfish(g, W * .5 - 118 * u, H - 34 * u, 15 * u, CORAL, .4); starfish(g, W - 232 * u, fy + 92 * u, 12 * u, '#ffb04f', 1);
    for (let i = 0, n = Math.floor((W - 620 * u) / (190 * u)); i < n; i++) {
      const x = 330 * u + (i + rnd(i + 4) * .5) * 190 * u, y = fy + (20 + rnd(i) * 26) * u; shade(g, x, y + 3 * u, 46 * u, .2);
      i % 3 === 0 ? brainCoral(g, x, y, 24 * u, '#e58ab4', i) : i % 3 === 1 ? branchCoral(g, x, y, 50 * u, '#f2874e', '#ffd9a8', i + 2, .55, 4) : rock(g, x, y, 70 * u, 26 * u, '#7f9bae', i);
    }
    for (let i = 0; i < 4 + W / 300; i++) { const x = rnd(i * 5 + 2) * W, y = fy + (H - fy) * (.45 + rnd(i * 3) * .45), r = (4 + rnd(i) * 4) * u; g.fillStyle = i % 2 ? '#fff0dc' : '#ffc9c0'; g.beginPath(); g.arc(x, y, r, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(180,120,100,.4)'; g.lineWidth = r * .12; g.beginPath(); for (const k of [-.5, 0, .5]) { g.moveTo(x, y); g.lineTo(x + k * r * 1.2, y - r * .8); } g.stroke(); }
    // Lichtnetz als Streifen mit weichem oberen Rand; wird später nur verschoben.
    const h = H - fy + 14 * u, [net, n] = canvas(W + 160 * u, h, Math.min(D, 1.5));
    n.save(); n.scale(.85 * u, .34 * u); n.fillStyle = n.createPattern(caustic(), 'repeat'); n.fillRect(0, 0, (W + 160 * u) / (.85 * u), h / (.34 * u)); n.restore();
    n.globalCompositeOperation = 'destination-in'; n.fillStyle = vgrad(n, 0, h, [0, 'rgba(0,0,0,0)'], [.35, 'rgba(0,0,0,.7)'], [1, '#000']); n.fillRect(0, 0, W + 160 * u, h); z.net = net;
  },
  anim(c, t, z) {
    fishSchool(c, t, H * .3, '#1f86ac', .5, 13, 9, 13, 3); fishSchool(c, t, H * .47, '#2d9dbd', .55, 10, 7, 9, 8);
    const y = fy - 14 * u, w = W + 160 * u, h = H - y; c.globalCompositeOperation = 'screen';
    c.globalAlpha = A * .42; c.drawImage(z.net, -80 * u + Math.sin(t * .22) * 70 * u, y, w, h);
    c.globalAlpha = A * .3; c.drawImage(z.net, -80 * u - Math.sin(t * .17 + 1) * 70 * u, y - 4 * u, w * 1.04, h * 1.08);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
    plants(c, t, z.plants); rays(c, t, '#fffbd6', 6, .42); bubbles(c, t, [[150 * u, fy], [W - 72 * u, fy - 20 * u]], 7);
  },
  strip(g) { rock(g, 0, H + 14 * u, 150 * u, 72 * u, '#24507a', 51, .16); rock(g, W + 4 * u, H + 14 * u, 170 * u, 62 * u, '#24507a', 57, .16); branchCoral(g, 14 * u, H - 40 * u, 74 * u, '#c2456b', '#ff94a4', 4.4, .55, 4); tubes(g, W - 16 * u, H - 18 * u, 74 * u, '#d3664f', 14, 4); },
  motes: ['#fffbe0', 20, .5]
};

// ---------- Zone 2: Tangwald ----------
const F1 = pal('#143f33', '#4a9a4c', '#def283', '#fbffc4', '#3a8068'), F2 = pal('#3d3a18', '#a3913a', '#ffe58c', '#fffbd0', '#437f62'), F3 = pal('#0f4a45', '#2f9a7c', '#a9f0b4', '#e6ffd6', '#34796a'), F4 = pal('#0a2f2c', '#1f6a46', '#7fbf5c', '#d3f08c', '#1b4f45'), FR = pal('#57203a', '#b9506a', '#ffb59a', '#ffe9cc', '#437a66');
const forest = {
  plants: () => [['wrack', 176, 14, 128, F2, 7], ['fern', 118, 30, 96, F1, 7], ['grass', 226, 40, 92, F1, 18], ['fan', 24, 58, 76, FR, 3], ['grass', 88, 70, 62, F3, 16], ['fern', 178, 76, 56, F3, 6], ['grass', 262, 70, 38, F1, 12],
    ['wrack', -160, 18, 116, F2, 7], ['fern', -214, 34, 88, F3, 7], ['grass', -112, 58, 78, F1, 18], ['fan', -262, 58, 48, FR, 3], ['grass', -188, 78, 48, F1, 14], ['fern', -34, 76, 74, F1, 6], ...scatter([['grass', 66, F1, 14], ['fern', 54, F3, 6], ['wrack', 62, F2, 5], ['grass', 46, F3, 12]], 400, 120)],
  front: () => [['wrack', 66, 6, 116, F4, 7], ['grass', 128, 8, 72, F4, 15], ['fern', -70, 8, 98, F4, 6], ['grass', -130, 8, 66, F4, 15]],
  paint(g) {
    water(g, ['#9ecb7c', '#4f9a74', '#2a705f', '#17484a'], '#f6ffb8', .8);
    const far = (n, col, s, seed, gap) => {
      const p = pal(darker(col, .12), col, lighter(col, .1), lighter(col, .3), col);
      for (let i = 0; i < n; i++) {
        const x = (i + rnd(seed + i) * .8) / n * W, e = Math.abs(x / W - .5) * 2; if (e < gap) continue;
        kelp(g, seed * 3, x, H * .84, H * (.55 + e * .4 + rnd(seed + i * 3) * .15), s * u, p, 0, seed + i * 2.7);
      }
    };
    far(Math.round(9 + W / (90 * u)), '#5fa57c', 25, 3, .1); haze(g, H * .2, H * .85, '#4d9875', .5);
    hill(g, H * .74, 30 * u, 2.7, '#3c8069'); far(Math.round(7 + W / (110 * u)), '#3b806a', 34, 17, .42); haze(g, H * .35, H * .9, '#33705f', .5);
    hill(g, H * .79, 22 * u, 5.1, '#2b6658');
    for (const s of [-1, 1]) { const X = d => s < 0 ? d * u : W - d * u; rock(g, X(20), fy + 14 * u, 260 * u, 130 * u, '#24584f', 13 + s, .2); rock(g, X(150), fy + 16 * u, 150 * u, 62 * u, '#2b6457', 17 + s, .2); }
    sand(g, fy, 14 * u, 3.4, '#4f8a5e', '#1f4f47');
    const moss = (x, y, w, h, seed) => {
      shade(g, x, y + 4 * u, w * .75, .4); rock(g, x, y, w, h, '#3d6a62', seed);
      for (let i = 0; i < 9; i++) { const k = i / 8 - .5, r = w * (.07 + rnd(seed + i) * .05), mx = x + k * w * .78, my = y - h * (.98 - k * k * 2.4), f = g.createRadialGradient(mx - r * .3, my - r * .4, 0, mx, my, r); f.addColorStop(0, '#c0dd74'); f.addColorStop(1, '#5f9f52'); g.fillStyle = f; g.beginPath(); g.ellipse(mx, my, r * 1.35, r * .8, k, 0, TAU); g.fill(); }
    };
    moss(56 * u, fy + 48 * u, 190 * u, 84 * u, 5); moss(W - 60 * u, fy + 52 * u, 210 * u, 98 * u, 23); moss(W - 186 * u, fy + 58 * u, 92 * u, 38 * u, 29);
    const shroom = (x, y, h, col, seed) => {
      for (let i = 0; i < 3; i++) {
        const k = i - 1, sx = x + k * h * .42, sh = h * (.62 + rnd(seed + i) * .45), r = h * .27, cx = sx + k * h * .08, cy = y - sh;
        g.strokeStyle = '#e8eec0'; g.lineWidth = h * .085; g.beginPath(); g.moveTo(sx, y); g.quadraticCurveTo(sx - k * 3, y - sh * .5, cx, cy); g.stroke(); glow(g, cx, cy, r * 2.6, col, .5);
        g.fillStyle = vgrad(g, cy - r, cy + r * .3, lighter(col, .5), col); g.beginPath(); g.ellipse(cx, cy, r, r * .8, 0, Math.PI, 0); g.ellipse(cx, cy, r, r * .2, 0, 0, Math.PI); g.fill();
      }
    };
    shroom(304 * u, fy + 40 * u, 50 * u, '#ffcf6b', 2); shroom(W - 312 * u, fy + 62 * u, 42 * u, '#ff9d7a', 5);
    for (let i = 0, n = Math.floor((W - 640 * u) / (210 * u)); i < n; i++) { const x = 340 * u + (i + rnd(i + 3) * .5) * 210 * u; i % 2 ? shroom(x, fy + 40 * u, 36 * u, '#ffcf6b', i) : moss(x, fy + 36 * u, 80 * u, 28 * u, i + 60); }
    starfish(g, W * .5 + 128 * u, H - 34 * u, 13 * u, '#f0a35e', .8);
  },
  anim(c, t, z) {
    fishSchool(c, t, H * .36, '#2f7a63', .6, 12, 9, 11, 5); fishSchool(c, t, H * .24, '#4c9471', .6, 9, 7, 8, 12);
    const extra = clamp(Math.round((W / u - 800) / 260), 0, 4);
    for (const s of [-1, 1]) {
      const X = d => s < 0 ? d * u : W - d * u;
      for (let i = 0; i < extra; i++) kelp(c, t, X(210 + i * 115), fy + 14 * u, H * (.6 - i * .09), 38 * u, F1, 0, 31 + i * 3 + s);
      kelp(c, t, X(158), fy + 14 * u, H * .62, 40 * u, F1, 0, 4 + s, -s * 8 * u); kelp(c, t, X(96), fy + 24 * u, H * .84, 48 * u, F3, 1, 7 + s, -s * 14 * u); kelp(c, t, X(30), fy + 30 * u, H * .95, 58 * u, F1, 2, 1 + s * 2, s * 12 * u);
    }
    rays(c, t, '#f4ffb0', 5, .5, .4); plants(c, t, z.plants); bubbles(c, t, [[186 * u, fy + 20 * u], [W - 150 * u, fy + 10 * u]], 6);
  },
  strip(g) { rock(g, 6 * u, H + 14 * u, 170 * u, 58 * u, '#17413f', 61, .12); rock(g, W, H + 14 * u, 150 * u, 74 * u, '#17413f', 67, .12); },
  ahead(c, t) { kelp(c, t, -6 * u, H + 5, H * .56, 74 * u, F4, 1, 12, -10 * u); kelp(c, t, W + 6 * u, H + 5, H * .46, 74 * u, F4, 1, 18, 10 * u); },
  motes: ['#eaffa8', 30, .75]
};

// ---------- Zone 3: Schiffsfriedhof ----------
function ship(g, wood, lit, far) {
  const hull = () => { g.beginPath(); g.moveTo(-275, -52); g.quadraticCurveTo(-205, -6, -110, 0); g.lineTo(140, 0); g.lineTo(152, -58); g.lineTo(262, -74); g.quadraticCurveTo(262, 30, 220, 130); g.lineTo(-120, 140); g.quadraticCurveTo(-232, 90, -275, -52); g.closePath(); };
  const spar = (x0, y0, x1, y1, w) => { g.strokeStyle = darker(wood, .3); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.strokeStyle = lighter(wood, .14); g.lineWidth = w * .32; g.beginPath(); g.moveTo(x0 - w * .2, y0); g.lineTo(x1 - w * .2, y1); g.stroke(); };
  const sail = (x, y, w, h, seed) => {
    g.fillStyle = vgrad(g, y, y + h, rgba(lighter(wood, .55), .75), rgba(lighter(wood, .3), .4)); g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y);
    g.quadraticCurveTo(x + w * .58, y + h * .5, x + w * .44, y + h * .84);
    for (let i = 1; i <= 7; i++) g.lineTo(x + w * (.44 - i * .125), y + h * (i % 2 ? .62 + rnd(seed + i) * .2 : .9 + rnd(seed + i) * .12));
    g.quadraticCurveTo(x - w * .36, y + h * .4, x - w / 2, y); g.fill();
    g.fillStyle = rgba(darker(wood, .1), .45); for (const [a, b, r] of [[-.12, .35, .07], [.2, .25, .05], [.12, .55, .045]]) { g.beginPath(); g.ellipse(x + a * w, y + b * h, r * w, r * w * 1.4, .4, 0, TAU); g.fill(); }
  };
  spar(-262, -44, -345, -104, 9); spar(-34, 8, -34, -330, 13); spar(98, 5, 108, -150, 11);
  spar(-112, -262, 44, -270, 7); spar(-126, -146, 58, -152, 8); sail(-34, -262, 138, 92, 3); sail(-34, -146, 164, 98, 9); spar(98, -150, 124, -190, 6);
  g.strokeStyle = rgba(lighter(wood, .3), .5); g.lineWidth = 2; g.beginPath(); g.moveTo(-34, -326); g.quadraticCurveTo(-200, -210, -340, -102); g.moveTo(-34, -300); g.quadraticCurveTo(40, -120, 108, -150); g.moveTo(-34, -240); g.quadraticCurveTo(-90, -100, -120, 0); g.moveTo(-34, -240); g.quadraticCurveTo(30, -100, 60, 0); g.stroke();
  g.fillStyle = darker(wood, .18); g.beginPath(); g.ellipse(-34, -302, 17, 5, 0, 0, TAU); g.fill(); g.fillRect(-48, -322, 28, 20);
  hull(); g.fillStyle = vgrad(g, -70, 140, lighter(wood, .16), wood, darker(wood, .5)); g.fill(); if (far) return;
  g.save(); hull(); g.clip(); g.strokeStyle = rgba(darker(wood, .55), .5); g.lineWidth = 2.4;
  for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(-290, -60 + i * 25); g.quadraticCurveTo(-190, -4 + i * 19, -90, i * 18); g.lineTo(290, i * 18 - 4); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = -230 + rnd(i) * 460, r = Math.floor(rnd(i + 40) * 7); g.beginPath(); g.moveTo(x, r * 18 + 1); g.lineTo(x, r * 18 + 17); g.stroke(); }
  g.fillStyle = vgrad(g, -70, 0, lighter(wood, .28), wood); g.fillRect(152, -58, 120, 14);
  // Leck mit sichtbaren Spanten
  smooth(g, [[-152, 44], [-118, 26], [-86, 38], [-52, 24], [-28, 52], [-44, 88], [-84, 100], [-126, 94], [-158, 74]]); g.fillStyle = darker(wood, .78); g.fill(); g.save(); g.clip();
  g.strokeStyle = darker(wood, .28); g.lineWidth = 8; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-142 + i * 32, 10); g.quadraticCurveTo(-154 + i * 32, 60, -136 + i * 32, 110); g.stroke(); } g.restore();
  for (const x of [8, 52, 96, 182, 224]) {
    const y = x > 150 ? -12 : 34; g.fillStyle = lighter(wood, .22); g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
    g.fillStyle = lit.includes(x) ? '#ffd77c' : darker(wood, .7); g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill();
  }
  g.restore();
  g.strokeStyle = lighter(wood, .2); g.lineWidth = 6; g.beginPath(); g.moveTo(-275, -54); g.quadraticCurveTo(-205, -8, -110, -2); g.lineTo(140, -2); g.moveTo(150, -60); g.lineTo(264, -76); g.stroke();
  g.lineWidth = 3.5; g.beginPath(); for (let i = 0; i < 9; i++) { const x = -96 + i * 27; if (i === 4 || i === 5) continue; g.moveTo(x, -2); g.lineTo(x, -22); } g.moveTo(-100, -22); g.lineTo(-10, -22); g.moveTo(62, -22); g.lineTo(140, -22);
  for (let i = 0; i < 5; i++) { g.moveTo(158 + i * 24, -62 - i * 3.4); g.lineTo(158 + i * 24, -84 - i * 3.4); } g.moveTo(152, -84); g.lineTo(262, -99); g.stroke();
  for (let i = 0; i < 13; i++) { const x = -190 + i * 34, y = x < -110 ? -22 + (x + 190) * .22 : x > 145 ? -68 : 0, l = 16 + rnd(i) * 30; g.fillStyle = vgrad(g, y, y + l, '#4fae97', rgba('#2a7480', .5)); g.beginPath(); g.moveTo(x - 12, y - 3); g.quadraticCurveTo(x - 6, y + l * .5, x - 2 + rnd(i) * 5, y + l); g.quadraticCurveTo(x + 5, y + l * .45, x + 13, y - 3); g.fill(); g.beginPath(); g.ellipse(x, y - 1, 16, 4, 0, 0, TAU); g.fill(); }
}
const S1 = pal('#0f3450', '#2b8890', '#a5f0cf', '#eafff2', '#2f6695'), S2 = pal('#2a2762', '#6e64c0', '#cfc3ff', '#f6f0ff', '#2f5f96'), S3 = pal('#4c2350', '#b55c8c', '#ffc2c4', '#fff0ea', '#33608f'), S4 = pal('#0b2342', '#1d5674', '#5cb8b0', '#bdf5e2', '#174068');
const wreck = {
  plants: () => [['grass', 8, 20, 124, S1, 17], ['wrack', 214, 20, 98, S1, 6], ['fern', 252, 42, 66, S2, 6], ['fan', 18, 72, 60, S3, 3], ['grass', 74, 84, 44, S1, 14], ['grass', 226, 78, 42, S1, 13],
    ['grass', -18, 32, 112, S1, 17], ['wrack', -210, 40, 84, S2, 6], ['fan', -246, 58, 54, S3, 3], ['grass', -190, 74, 56, S1, 16], ['fern', -58, 82, 60, S1, 6], ...scatter([['grass', 58, S1, 13], ['fern', 50, S2, 5], ['fan', 42, S3, 3], ['wrack', 50, S1, 5]], 400, 145)],
  front: () => [['wrack', 52, 6, 98, S4, 6], ['grass', 112, 8, 60, S4, 14], ['grass', -124, 8, 74, S4, 15]],
  paint(g, z) {
    water(g, ['#4286b8', '#28619a', '#174477', '#0f2c57'], '#c8ecff', .6);
    hill(g, H * .74, 34 * u, 1.9, '#285f94');
    g.save(); g.translate(Math.max(150 * u, W * .16), H * .665); g.rotate(-.16); g.scale(-.5 * u, .5 * u); ship(g, '#215386', [], true); g.restore();
    hill(g, H * .725, 12 * u, 3.9, '#265b90'); haze(g, H * .4, H * .84, '#2a639a', .6);
    hill(g, H * .775, 24 * u, 6.2, '#1e5085'); haze(g, H * .6, H * .9, '#1d4e82', .4);
    const sx = W - Math.max(128 * u, W * .15), sy = fy - 62 * u, k = .92 * u, rot = .15;
    g.save(); g.translate(sx, sy); g.rotate(rot); g.scale(k, k); ship(g, '#3b6287', [52, 224], false); g.restore();
    const at = (x, y) => [sx + (x * Math.cos(rot) - y * Math.sin(rot)) * k, sy + (x * Math.sin(rot) + y * Math.cos(rot)) * k];
    haze(g, H * .55, H * .92, '#1c4b7d', .5);
    z.lights = [[...at(52, 34), 52 * u, .75, 1], [...at(224, -12), 52 * u, .7, 4]];
    sand(g, fy, 14 * u, 4.9, '#5f8db0', '#23486f'); shade(g, sx, fy + 16 * u, 300 * u, .35);
    const ax = 52 * u, ay = fy + 26 * u; shade(g, ax + 6 * u, ay, 90 * u, .4);
    g.save(); g.translate(ax, ay); g.rotate(-.3); g.scale(u, u);
    for (const [w, col, o] of [[17, '#28435f', 0], [12, '#58809c', -1], [4, '#a5c8d6', -4]]) {
      g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(o, 4); g.lineTo(o, -128); g.moveTo(-36, -108 + o); g.lineTo(36, -108 + o); g.moveTo(-62 + o, -42); g.quadraticCurveTo(-50 + o, 4, o, 8 + o); g.quadraticCurveTo(50 + o, 4, 62 + o, -42); g.stroke(); g.beginPath(); g.arc(o, -144, 15, 0, TAU); g.lineWidth = w * .7; g.stroke();
    }
    g.fillStyle = '#58809c'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 64, -62); g.lineTo(s * 82, -26); g.lineTo(s * 42, -34); g.fill(); } g.restore();
    hill(g, fy + 32 * u, 7 * u, 8.8, vgrad(g, fy + 20 * u, H, '#4f7ea4', '#1f426a'));
    const cx = 150 * u, cy = fy + 62 * u; shade(g, cx, cy + 5 * u, 96 * u, .5); glow(g, cx, cy - 46 * u, 130 * u, '#ffc95e', .55);
    g.save(); g.translate(cx, cy); g.rotate(-.05); g.scale(u * .95, u * .95);
    g.fillStyle = vgrad(g, -104, -44, '#a8663c', '#5f3429'); g.beginPath(); g.moveTo(-52, -46); g.lineTo(-50, -76); g.quadraticCurveTo(0, -112, 50, -76); g.lineTo(52, -46); g.fill();
    g.fillStyle = '#371f28'; g.beginPath(); g.moveTo(-46, -46); g.lineTo(-44, -70); g.quadraticCurveTo(0, -98, 44, -70); g.lineTo(46, -46); g.fill();
    g.fillStyle = vgrad(g, -74, -34, '#ffe89a', '#e9a43c'); g.beginPath(); g.moveTo(-46, -36); g.quadraticCurveTo(-34, -60, -14, -60); g.quadraticCurveTo(2, -76, 18, -62); g.quadraticCurveTo(38, -58, 46, -36); g.fill();
    for (let i = 0; i < 17; i++) { const x = -38 + rnd(i) * 76, y = -42 - (1 - Math.abs(x) / 46) * 22 * rnd(i + 20); g.fillStyle = '#d18b2c'; g.beginPath(); g.ellipse(x, y + 1.6, 6.5, 4.4, 0, 0, TAU); g.fill(); g.fillStyle = i % 4 ? '#ffdc7a' : '#fff3bd'; g.beginPath(); g.ellipse(x, y, 6.5, 4.2, 0, 0, TAU); g.fill(); }
    g.fillStyle = PINK; g.beginPath(); g.moveTo(14, -72); g.lineTo(23, -63); g.lineTo(14, -52); g.lineTo(5, -63); g.fill(); g.fillStyle = FOAM; g.beginPath(); g.arc(-20, -58, 6, 0, TAU); g.fill();
    g.fillStyle = vgrad(g, -42, 2, '#b06f42', '#653829'); g.beginPath(); g.moveTo(-54, -42); g.lineTo(54, -42); g.lineTo(49, 3); g.lineTo(-49, 3); g.fill();
    g.strokeStyle = 'rgba(60,28,28,.4)'; g.lineWidth = 2; g.beginPath(); for (const y of [-28, -13]) { g.moveTo(-52, y); g.lineTo(52, y); } g.stroke();
    g.fillStyle = '#e8b659'; for (const x of [-42, 32]) g.fillRect(x, -43, 10, 46); g.fillRect(-55, -45, 110, 6); g.fillStyle = HONEY; g.beginPath(); g.arc(0, -36, 9, 0, TAU); g.fill(); g.fillStyle = '#5b3226'; g.beginPath(); g.arc(0, -37, 2.6, 0, TAU); g.fill(); g.fillRect(-1.2, -37, 2.4, 6); g.restore();
    for (const [x, y] of [[88, 70], [208, 74], [222, 66], [98, 78]]) { g.fillStyle = '#b97b2c'; g.beginPath(); g.ellipse(x * u, fy + y * u + 1.5, 7 * u, 3.6 * u, 0, 0, TAU); g.fill(); g.fillStyle = HONEY; g.beginPath(); g.ellipse(x * u, fy + y * u, 7 * u, 3.4 * u, 0, 0, TAU); g.fill(); }
    z.lights.push([cx, cy - 50 * u, 115 * u, .5, 2]); z.chest = [cx, cy - 55 * u];
    shade(g, W - 90 * u, fy + 72 * u, 150 * u, .45); rock(g, W - 24 * u, fy + 74 * u, 150 * u, 58 * u, '#3f668a', 71);
    g.save(); g.translate(W - 128 * u, fy + 48 * u); g.rotate(-.22); g.scale(u, u); g.fillStyle = vgrad(g, -26, 26, '#8d6a5c', '#5c4550', '#38304a'); g.beginPath(); g.moveTo(-40, -20); g.quadraticCurveTo(0, -34, 40, -20); g.quadraticCurveTo(48, 0, 40, 20); g.quadraticCurveTo(0, 34, -40, 20); g.fill();
    g.strokeStyle = '#7e9db0'; g.lineWidth = 5; for (const x of [-22, 22]) { g.beginPath(); g.moveTo(x, -25); g.quadraticCurveTo(x + 5, 0, x, 25); g.stroke(); } g.fillStyle = '#a07b68'; g.beginPath(); g.ellipse(-40, 0, 8, 20, 0, 0, TAU); g.fill(); g.fillStyle = '#4a3745'; g.beginPath(); g.ellipse(-40, 0, 5, 15, 0, 0, TAU); g.fill(); g.restore();
    for (let i = 0, n = Math.floor((W - 700 * u) / (230 * u)); i < n; i++) rock(g, 340 * u + (i + rnd(i) * .5) * 230 * u, fy + 58 * u, (50 + rnd(i + 3) * 50) * u, 24 * u, '#46708f', i + 80);
  },
  anim(c, t, z) {
    // Wal zieht vorbei und verblasst im Dunst, bevor er das Wrack erreicht.
    const p = fract(.32 + t * .009), wx = W * (-.12 + p * .7), wy = H * .27 + Math.sin(t * .3) * 6 * u, s = 74 * u, fl = Math.sin(t * .9) * s * .12;
    c.globalAlpha = A * .5 * Math.sin(p * Math.PI); c.fillStyle = '#1d4f86'; c.beginPath(); c.moveTo(wx + s, wy); c.bezierCurveTo(wx + s * .9, wy - s * .56, wx - s * .1, wy - s * .5, wx - s, wy - s * .02 + fl * .5);
    c.lineTo(wx - s * 1.42, wy - s * .26 + fl); c.quadraticCurveTo(wx - s * 1.22, wy + fl * .8, wx - s * 1.36, wy + s * .2 + fl); c.lineTo(wx - s * .92, wy + s * .1 + fl * .4); c.bezierCurveTo(wx - s * .3, wy + s * .34, wx + s * .85, wy + s * .46, wx + s, wy);
    c.moveTo(wx + s * .35, wy + s * .18); c.lineTo(wx + s * .02, wy + s * .18); c.quadraticCurveTo(wx, wy + s * .34, wx - s * .2, wy + s * .56); c.quadraticCurveTo(wx + s * .14, wy + s * .55, wx + s * .35, wy + s * .18); c.fill(); c.globalAlpha = A;
    fishSchool(c, t, H * .42, '#1c4d82', .6, 12, 8, 10, 7); lights(c, t, z.lights, '#ffc766'); rays(c, t, '#bfe6ff', 5, .36, .4);
    const im = glowSprite('#fff4c0'); c.globalCompositeOperation = 'screen';
    for (let i = 0; i < 6; i++) { const q = fract(rnd(i) + t * .12), r = 6 * u; c.globalAlpha = A * Math.sin(q * Math.PI); c.drawImage(im, z.chest[0] + (rnd(i + 5) - .5) * 80 * u - r, z.chest[1] - q * 60 * u - r, r * 2, r * 2); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = A;
    plants(c, t, z.plants); bubbles(c, t, [[W - 185 * u, fy - 20 * u], [214 * u, fy + 30 * u, .7]], 7);
  },
  strip(g) {
    rock(g, -4 * u, H + 14 * u, 170 * u, 62 * u, '#17355c', 91, .12); rock(g, W + 6 * u, H + 14 * u, 180 * u, 72 * u, '#17355c', 97, .12);
    g.save(); g.translate(W - 58 * u, H - 8 * u); g.scale(u, u); for (const [a, l] of [[-.55, 92], [-.2, 74]]) { g.save(); g.rotate(a); g.fillStyle = hgrad(g, -8, 8, '#3d5878', '#1b3353'); g.beginPath(); g.moveTo(-8, 10); g.lineTo(-8, -l); g.lineTo(-2, -l + 9); g.lineTo(3, -l - 5); g.lineTo(8, -l + 4); g.lineTo(8, 10); g.fill(); g.restore(); } g.restore();
  },
  motes: ['#cfeaff', 26, .6]
};

// ---------- Zone 4: Vulkangraben ----------
function crack(g, pts, w) {
  for (const [k, col] of [[4.2, 'rgba(255,70,60,.16)'], [2.2, 'rgba(255,96,56,.42)'], [1, '#ff9a4a'], [.42, '#ffe9a0']]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.moveTo(...pts[0]);
    for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts[pts.length - 1]); g.stroke(); }
}
function chimney(g, x, y, h, w, col, seed, vents) {
  const L = [], R = [], n = 9; for (let i = 0; i <= n; i++) { const k = i / n, r = w * (.5 - .27 * Math.pow(k, .8)) * (.88 + rnd(seed + i) * .3), cx = x + Math.sin(k * 2.4 + seed) * w * .12; L.push([cx - r, y - h * k]); R.unshift([cx + r, y - h * k]); }
  const top = [(L[n][0] + R[0][0]) / 2, y - h], tw = (R[0][0] - L[n][0]) / 2 * 1.25;
  glow(g, top[0], top[1], w * 1.15, '#ff6a4a', .7);
  smooth(g, [...L, ...R]); g.fillStyle = hgrad(g, x - w * .5, x + w * .5, lighter(col, .17), col, darker(col, .5)); g.fill(); g.save(); g.clip();
  g.fillStyle = vgrad(g, y - h, y, [0, 'rgba(255,110,80,.55)'], [.28, 'rgba(255,90,90,.1)'], [1, 'rgba(10,4,30,.35)']); g.fillRect(x - w, y - h, w * 2, h + 9);
  g.strokeStyle = rgba(darker(col, .6), .4); g.lineWidth = Math.max(1, w * .03); for (let i = 1; i < n; i++) { g.beginPath(); g.moveTo(L[i][0], L[i][1]); g.quadraticCurveTo(x, L[i][1] + h * .05, R[n - i][0], R[n - i][1]); g.stroke(); }
  for (const s of [-1, 1]) { const p = []; for (let i = 0; i < 5; i++) p.push([x + s * w * (.1 + rnd(seed + i * 3 + s) * .13), y - h * (s < 0 ? .72 - i * .13 : .42 - i * .1)]); crack(g, p, w * .024 + .8); }
  g.restore();
  g.fillStyle = lighter(col, .12); g.beginPath(); g.ellipse(top[0], top[1] + 2, tw, tw * .36, 0, 0, TAU); g.fill();
  g.fillStyle = vgrad(g, top[1] - tw * .3, top[1] + tw * .3, '#ff7a48', '#fff0a8'); g.beginPath(); g.ellipse(top[0], top[1] + 1, tw * .72, tw * .22, 0, 0, TAU); g.fill();
  vents.push([top[0], top[1], w]);
}
const V1 = pal('#26104a', '#8a3f94', '#ffa184', '#ffe6b8', '#55305f'), V2 = pal('#3a0f3c', '#cf4a6c', '#ffcf7e', '#fff4c8', '#5a2f62'), V3 = pal('#1f1655', '#5a55c4', '#c6a8ff', '#f4e8ff', '#4c2f6c'), V4 = pal('#170930', '#4e2468', '#d9695f', '#ffc48e', '#35194d');
const volcano = {
  plants: () => [['grass', 196, 24, 72, V1, 15], ['fan', 232, 40, 56, V3, 3], ['wrack', 14, 78, 84, V2, 6], ['worms', 96, 80, 50, V2], ['grass', 158, 84, 44, V1, 14], ['fern', 206, 84, 42, V3, 5],
    ['wrack', -204, 24, 74, V2, 6], ['grass', -244, 42, 60, V1, 14], ['worms', -98, 82, 56, V2], ['fan', -26, 82, 64, V3, 3], ['grass', -166, 86, 46, V1, 14], ...scatter([['grass', 50, V1, 13], ['fan', 40, V3, 3], ['fern', 44, V3, 5], ['wrack', 48, V2, 5]], 400, 150)],
  front: () => [['wrack', 70, 6, 84, V4, 6], ['grass', 122, 8, 52, V4, 13], ['worms', -96, 4, 46, V2], ['grass', -140, 8, 56, V4, 14]],
  paint(g, z) {
    z.vents = []; z.lights = [];
    water(g, ['#4b3479', '#3a2569', '#2d1a57', '#241143'], '#b79cff', .42);
    glow(g, W * .5, H * .86, Math.max(W, H) * .62, '#e2456a', .42);
    const cone = (x, y, w, h, col) => {
      glow(g, x, y - h, w * .5, '#ff7a5c', .7); g.fillStyle = vgrad(g, y - h, y, mixc(col, '#c9506e', .5), col); g.beginPath(); g.moveTo(x - w * .5, y + 9); g.quadraticCurveTo(x - w * .17, y - h * .45, x - w * .09, y - h); g.quadraticCurveTo(x, y - h * .93, x + w * .09, y - h); g.quadraticCurveTo(x + w * .17, y - h * .45, x + w * .5, y + 9); g.fill();
      g.strokeStyle = 'rgba(255,146,98,.6)'; g.lineWidth = w * .018; g.beginPath(); g.moveTo(x - w * .03, y - h * .95); g.quadraticCurveTo(x - w * .06, y - h * .6, x - w * .1, y - h * .42); g.moveTo(x + w * .03, y - h * .95); g.quadraticCurveTo(x + w * .035, y - h * .7, x + w * .11, y - h * .5); g.stroke();
    };
    const cw = Math.max(330 * u, W * .34);
    cone(W * .17, H * .8, cw, H * .36, '#4c2c71'); cone(W * .85, H * .8, cw * 1.15, H * .45, '#4a2a70'); cone(W * .6, H * .79, cw * .7, H * .16, '#512f76');
    hill(g, H * .75, 26 * u, 3.8, '#472769'); haze(g, H * .4, H * .86, '#5b2c6d', .5);
    hill(g, H * .79, 20 * u, 7.3, '#371c59'); g.fillStyle = '#371c59';
    for (let i = 0; i < W / (44 * u) + 1; i++) { const x = (i + rnd(7.3 + i) * .7) * 44 * u, y = H * .79, e = Math.pow(Math.abs(x / W - .5) * 2, 1.6), h = (12 + e * 150 * (.4 + rnd(7.3 + i * 3))) * u, w = (18 + h / u * .16) * u; g.beginPath(); g.moveTo(x - w, y + 22 * u); g.quadraticCurveTo(x - w * .3, y - h * .5, x - w * .16, y - h); g.quadraticCurveTo(x, y - h - 5 * u, x + w * .16, y - h * .97); g.quadraticCurveTo(x + w * .3, y - h * .5, x + w, y + 22 * u); g.fill(); }
    haze(g, H * .6, H * .9, '#6b2b62', .38);
    chimney(g, 150 * u, fy + 14 * u, 150 * u, 84 * u, '#3a2058', 5, z.vents); chimney(g, W - 172 * u, fy + 16 * u, 118 * u, 78 * u, '#3a2058', 11, z.vents);
    chimney(g, 48 * u, fy + 40 * u, 292 * u, 136 * u, '#33194d', 2, z.vents); chimney(g, W - 58 * u, fy + 42 * u, 246 * u, 142 * u, '#33194d', 8, z.vents);
    hill(g, fy, 13 * u, 1.4, vgrad(g, fy - 13 * u, H, '#4a2860', '#1c0d35'));
    const seams = Math.round(3 + W / (330 * u));
    for (let i = 0; i < seams; i++) {
      const x = W * (i + .2 + rnd(i + 3) * .6) / seams, y = fy + (28 + rnd(i + 8) * 40) * u, l = (90 + rnd(i) * 80) * u, p = [];
      for (let k = 0; k <= 7; k++) p.push([x + (k / 7 - .5) * l, y + (rnd(i * 9 + k) - .5) * 17 * u + Math.sin(k + i) * 5 * u]);
      crack(g, p, (2 + rnd(i + 5) * 2.4) * u); const m = p[3]; crack(g, [m, [m[0] + 14 * u, m[1] + 13 * u], [m[0] + 34 * u, m[1] + 19 * u]], 1.6 * u); z.lights.push([x, y, l * .75, .5, i * 2.1]);
    }
    for (const [x, y, w, h, s] of [[118, 62, 130, 52, 3], [8, 70, 130, 70, 9], [W / u - 134, 64, 150, 48, 13], [W / u - 14, 70, 140, 78, 17]]) { shade(g, x * u, fy + y * u, w * .7 * u, .5); rock(g, x * u, fy + y * u, w * u, h * u, '#45285f', s, .2); }
    for (let i = 0, n = Math.floor((W - 640 * u) / (200 * u)); i < n; i++) rock(g, 330 * u + (i + rnd(i) * .6) * 200 * u, fy + 30 * u, (46 + rnd(i + 2) * 56) * u, (18 + rnd(i) * 22) * u, '#432660', i + 40, .2);
    for (const [x, y] of [[250, 78], [W / u - 226, 80]]) for (let i = 0; i < 4; i++) { const cx = (x + i * 11 - 16) * u, h = (20 + rnd(i + x) * 22) * u, by = fy + y * u, q = (i - 1.5) * 6 * u; g.fillStyle = hgrad(g, cx - 6 * u, cx + 6 * u, '#ffc2e6', '#a45fd8'); g.beginPath(); g.moveTo(cx - 6 * u, by); g.lineTo(cx - 5 * u + q, by - h * .75); g.lineTo(cx + q, by - h); g.lineTo(cx + 5 * u + q, by - h * .75); g.lineTo(cx + 6 * u, by); g.fill(); }
    z.vents.forEach(([x, y, w], i) => z.lights.push([x, y, w * .8, .8, i * 1.7 + 1]));
  },
  anim(c, t, z) {
    const smoke = puffSprite('#75508f');
    z.vents.forEach(([x, y, w], j) => { for (let i = 0; i < 6; i++) { const p = fract(i / 6 + rnd(j) + t * .055), r = w * (.17 + p * .52); c.globalAlpha = A * .5 * Math.min(1, p * 6) * Math.pow(1 - p, 1.3); c.drawImage(smoke, x + Math.sin(p * 5 + t * .35 + j + i) * w * .2 * p - r, y - p * w * 1.7 - r, r * 2, r * 2); } });
    c.globalAlpha = A; lights(c, t, z.lights, '#ff6f45'); rays(c, t, '#bfa4ff', 4, .24, .4);
    const im = glowSprite('#ffb05a'); c.globalCompositeOperation = 'screen';
    z.vents.forEach(([x, y, w], j) => { for (let i = 0; i < 9; i++) { const q = j * 17 + i, p = fract(rnd(q) + t * (.07 + rnd(q + 4) * .06)), r = (3 + rnd(q + 2) * 5) * u * (1.2 - p * .6); c.globalAlpha = A * Math.min(1, p * 12) * (1 - p) * (.75 + .25 * Math.sin(t * 6 + q)); c.drawImage(im, x + Math.sin(t * .9 + q * 2 + p * 6) * w * (.08 + p * .38) - r, y - p * (y * .75) - r, r * 2, r * 2); } });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = A; plants(c, t, z.plants);
    bubbles(c, t, [[236 * u, fy + 30 * u, .7], [W - 250 * u, fy + 36 * u, .7]], 4);
  },
  strip(g) { for (const s of [-1, 1]) { const X = d => s < 0 ? d * u : W - d * u; rock(g, X(0), H + 14 * u, 190 * u, 76 * u, '#220f3c', 101 + s, .12); crack(g, [[X(18), H - 48 * u], [X(30), H - 32 * u], [X(26), H - 18 * u], [X(44), H]], 2 * u); } },
  motes: ['#ffb877', 30, .8]
};

// ---------- Zone 5: Versunkene Stadt ----------
function windowArch(g, x, y, w, h, on, col) {
  g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h + w / 2); g.arc(x, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w / 2, y); g.closePath();
  g.fillStyle = on ? vgrad(g, y - h, y, '#fff0b4', '#ffab58') : darker(col, .5); g.fill();
}
function domeCap(g, x, y, w, col) {
  const f = g.createRadialGradient(x - w * .2, y - w * .36, w * .04, x, y - w * .1, w * .66); f.addColorStop(0, lighter(col, .42)); f.addColorStop(.5, col); f.addColorStop(1, darker(col, .45));
  g.fillStyle = f; g.beginPath(); g.moveTo(x - w * .5, y); g.bezierCurveTo(x - w * .54, y - w * .38, x - w * .2, y - w * .52, x, y - w * .68); g.bezierCurveTo(x + w * .2, y - w * .52, x + w * .54, y - w * .38, x + w * .5, y); g.fill();
  g.strokeStyle = rgba(darker(col, .5), .35); g.lineWidth = Math.max(.8, w * .014); g.beginPath(); for (const k of [-.3, 0, .3]) { g.moveTo(x + k * w, y); g.quadraticCurveTo(x + k * w * 1.1, y - w * .4, x, y - w * .66); } g.stroke();
  g.fillStyle = '#e8c67a'; g.beginPath(); g.arc(x, y - w * .71, w * .045, 0, TAU); g.fill(); g.fillRect(x - w * .012, y - w * .82, w * .024, w * .1);
}
function tower(g, x, y, w, h, col, seed, lit, z, big) {
  g.fillStyle = hgrad(g, x - w / 2, x + w / 2, lighter(col, .2), col, darker(col, .4)); g.fillRect(x - w / 2, y - h, w, h + 4);
  g.fillStyle = lighter(col, .24); g.fillRect(x - w * .58, y - h, w * 1.16, w * .09); if (big) g.fillRect(x - w * .55, y - h * .5, w * 1.1, w * .06);
  domeCap(g, x, y - h, w * 1.08, mixc(col, '#3fb8ae', .45));
  const rows = Math.max(1, Math.floor(h / (w * .8))), n = big ? 2 : 1;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
    const wx = x + (i - (n - 1) / 2) * w * .42, wy = y - h + w * .62 + r * w * .78, on = rnd(seed + r * 5 + i * 3) < lit; if (wy > y - 4) continue;
    windowArch(g, wx, wy, w * .19, w * .36, on, col); if (on) z.lights.push([wx, wy - w * .18, w * .46, .5, seed + r * 2 + i]);
  }
}
function column(g, x, y, w, h, col, broken) {
  g.fillStyle = darker(col, .1); g.fillRect(x - w * .72, y - w * .24, w * 1.44, w * .28);
  g.fillStyle = hgrad(g, x - w / 2, x + w / 2, lighter(col, .1), lighter(col, .34), col, darker(col, .45)); g.beginPath(); g.moveTo(x - w * .5, y - w * .2); g.lineTo(x - w * .42, y - h);
  if (broken) { g.lineTo(x - w * .16, y - h - w * .24); g.lineTo(x + w * .08, y - h + w * .1); g.lineTo(x + w * .42, y - h + w * .32); } else g.lineTo(x + w * .42, y - h);
  g.lineTo(x + w * .5, y - w * .2); g.fill();
  g.strokeStyle = rgba(darker(col, .5), .38); g.lineWidth = Math.max(.8, w * .05); g.beginPath(); for (const k of [-.22, 0, .22]) { g.moveTo(x + k * w, y - w * .26); g.lineTo(x + k * w * .86, y - h + w * .34); } g.stroke();
  if (!broken) { g.fillStyle = lighter(col, .26); g.fillRect(x - w * .66, y - h - w * .18, w * 1.32, w * .22); }
}
const C1 = pal('#0b2c55', '#1f8a98', '#7df0c8', '#e4fff4', '#1f6485'), C2 = pal('#3a2a6c', '#b069b8', '#ff9ec7', '#fff0f7', '#245c84'), C3 = pal('#0c2f66', '#2f7fc8', '#8fdcff', '#eefaff', '#205d86'), C4 = pal('#081c3e', '#175a78', '#56c4b4', '#c4fff0', '#123e63');
const city = {
  plants: () => [['wrack', 178, 26, 92, C1, 6], ['grass', 14, 40, 88, C1, 16], ['glow', 88, 76, 74, C1, 5], ['fan', 238, 62, 50, C2, 3], ['grass', 190, 78, 48, C3, 14], ['fern', 26, 88, 58, C3, 6],
    ['grass', -168, 34, 74, C1, 15], ['fern', -246, 56, 56, C3, 6], ['glow', -130, 78, 64, C2, 4], ['wrack', -20, 80, 82, C1, 6], ['grass', -80, 88, 46, C3, 14], ...scatter([['grass', 52, C1, 13], ['glow', 48, C1, 4], ['fan', 40, C2, 3], ['glow', 42, C3, 4], ['fern', 44, C3, 5]], 400, 145)],
  front: () => [['wrack', 74, 6, 88, C4, 6], ['glow', 22, 0, 84, C1, 4], ['grass', 128, 8, 54, C4, 13], ['glow', -104, 4, 60, C3, 4], ['grass', -140, 8, 58, C4, 14]],
  paint(g, z) {
    z.lights = [];
    water(g, ['#1f6d8a', '#17507c', '#113767', '#0b224c'], '#a8fff0', .45);
    glow(g, W * .5, H * .7, Math.max(W, H) * .5, '#2fb3b0', .4);
    const skyline = (y, col, seed, h0, step, lit) => { for (let i = 0; i < W / (step * u) + 1; i++) { const x = (i + rnd(seed + i) * .5) * step * u, e = Math.abs(x / W - .5) * 2, w = step * (.5 + rnd(seed + i * 3) * .4) * u, h = (24 + (.25 + e) * h0 * (.4 + rnd(seed + i * 7) * .7)) * u; g.fillStyle = col; g.fillRect(x - w / 2, y - h, w, h + 40 * u); g.beginPath(); if (i % 3 !== 2) { g.moveTo(x - w * .5, y - h); g.bezierCurveTo(x - w * .5, y - h - w * .4, x - w * .12, y - h - w * .5, x, y - h - w * .78); g.bezierCurveTo(x + w * .12, y - h - w * .5, x + w * .5, y - h - w * .4, x + w * .5, y - h); } else { g.moveTo(x - w * .6, y - h); g.lineTo(x, y - h - w * .42); g.lineTo(x + w * .6, y - h); } g.fill();
      for (let r = 0; r < h / (17 * u); r++) if (rnd(seed + i * 11 + r) < lit) { g.fillStyle = rgba('#ffd98a', .3 + e * .4); g.fillRect(x + (rnd(seed + i + r * 5) - .5) * w * .6, y - h + (7 + r * 17) * u, 3 * u, 6 * u); } } };
    skyline(H * .78, '#246c8c', 3, 190, 50, .35); haze(g, H * .3, H * .82, '#1f6385', .55);
    skyline(H * .81, '#1a5279', 11, 150, 74, .5); haze(g, H * .5, H * .88, '#1a5b7c', .5);
    // Aquädukt hinter der Mitte, bewusst blass
    g.fillStyle = '#1b5077'; g.beginPath(); g.rect(-5, H * .72, W + 10, H * .13); const aw = 62 * u; for (let x = -aw * .2; x < W + aw; x += aw) { g.moveTo(x + aw * .38, H * .87); g.lineTo(x + aw * .38, H * .775); g.arc(x, H * .775, aw * .38, 0, Math.PI, true); g.lineTo(x - aw * .38, H * .87); g.closePath(); } g.fill('evenodd'); haze(g, H * .68, H * .88, '#1b5a7a', .55);
    const M = '#3a6f94';
    tower(g, 158 * u, fy + 16 * u, 62 * u, 178 * u, '#2c5f86', 5, .7, z); tower(g, W - 176 * u, fy + 16 * u, 56 * u, 132 * u, '#2c5f86', 14, .8, z);
    tower(g, 48 * u, fy + 26 * u, 118 * u, 262 * u, M, 21, .75, z, true);
    const tx = W - 62 * u, ty = fy + 30 * u; g.fillStyle = vgrad(g, ty - 150 * u, ty, darker(M, .35), darker(M, .55)); g.fillRect(tx - 82 * u, ty - 150 * u, 170 * u, 150 * u);
    windowArch(g, tx, ty - 6 * u, 46 * u, 104 * u, true, M); z.lights.push([tx, ty - 56 * u, 118 * u, .62, 3]);
    g.fillStyle = hgrad(g, tx - 60 * u, tx + 60 * u, lighter(M, .2), M, darker(M, .4)); g.fillRect(tx - 60 * u, ty - 222 * u, 120 * u, 50 * u); domeCap(g, tx, ty - 220 * u, 128 * u, '#3a9aa0');
    for (let i = 0; i < 4; i++) { const wx = tx + (i - 1.5) * 28 * u; windowArch(g, wx, ty - 180 * u, 13 * u, 26 * u, true, M); z.lights.push([wx, ty - 192 * u, 30 * u, .5, i * 2.4]); }
    for (const k of [-74, -36, 36, 74]) column(g, tx + k * u, ty - 6 * u, 23 * u, 140 * u, M, false);
    g.fillStyle = vgrad(g, ty - 176 * u, ty - 148 * u, lighter(M, .34), darker(M, .1)); g.fillRect(tx - 100 * u, ty - 176 * u, 204 * u, 25 * u); g.fillStyle = rgba(HONEY, .4); for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(tx + (i - 5.5) * 17 * u, ty - 163 * u, 3 * u, 0, TAU); g.fill(); }
    for (let i = 0; i < 3; i++) { g.fillStyle = mixc(lighter(M, .24), NIGHT, i * .14); g.fillRect(tx - (98 + i * 11) * u, ty - (10 - i * 9) * u, 230 * u, 10 * u); }
    sand(g, fy + 14 * u, 9 * u, 6.6, '#3f7f98', '#143a5f');
    // Freigelegte Bodenplatten in Fluchtperspektive
    g.save(); g.beginPath(); g.rect(0, fy + 28 * u, W, H); g.clip(); const vy = fy - 95 * u, py = [30, 42, 58, 80, 108, 145, 190, 250].map(v => fy + v * u), half = Math.ceil(W / (100 * u)) + 3;
    for (let r = 0; r + 1 < py.length && py[r] < H; r++) for (let k = -half; k < half; k++) { if (rnd(r * 37 + k * 3 + 100) < .42) continue; const a = (py[r] - vy) / (110 * u), b = (py[r + 1] - vy) / (110 * u), s = 58 * u, o = (r % 2) * .5, m = .05; g.fillStyle = rgba(rnd(r + k * 7 + 50) < .5 ? '#6fb0ba' : '#4c8fa6', .3); g.beginPath(); g.moveTo(W / 2 + (k + o + m) * s * a, py[r] + 1); g.lineTo(W / 2 + (k + o + 1 - m) * s * a, py[r] + 1); g.lineTo(W / 2 + (k + o + 1 - m) * s * b, py[r + 1] - 2); g.lineTo(W / 2 + (k + o + m) * s * b, py[r + 1] - 2); g.fill(); } g.restore();
    shade(g, 130 * u, fy + 54 * u, 90 * u, .45); column(g, 128 * u, fy + 52 * u, 34 * u, 88 * u, '#5b93ac', true); column(g, 200 * u, fy + 60 * u, 28 * u, 38 * u, '#548ba6', true);
    g.save(); g.translate(W - 206 * u, fy + 62 * u); g.rotate(-.12); g.scale(u, u); shade(g, 0, 15, 62, .5); g.fillStyle = vgrad(g, -17, 17, '#8fc3cf', '#4d86a2', '#234c72'); g.fillRect(-42, -17, 84, 34); g.beginPath(); g.ellipse(42, 0, 7, 17, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(12,34,70,.3)'; g.lineWidth = 2; g.beginPath(); for (const y of [-8, 0, 8]) { g.moveTo(-40, y); g.lineTo(42, y); } g.stroke(); g.fillStyle = '#a5d3d8'; g.beginPath(); g.ellipse(-42, 0, 7, 17, 0, 0, TAU); g.fill(); g.restore();
    for (const [x, y, h] of [[262, 46, 74], [W / u - 272, 44, 66]]) { const X = x * u, Y = fy + y * u, lh = h * u; shade(g, X, Y, 26 * u, .4); g.strokeStyle = '#1b4468'; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - lh); g.stroke(); g.fillStyle = '#1b4468'; g.fillRect(X - 9 * u, Y - 4 * u, 18 * u, 5 * u); g.fillStyle = vgrad(g, Y - lh - 20 * u, Y - lh, '#fff3bd', '#ffb45c'); g.beginPath(); g.ellipse(X, Y - lh - 9 * u, 8 * u, 11 * u, 0, 0, TAU); g.fill(); g.fillStyle = '#2f6a88'; g.beginPath(); g.moveTo(X - 11 * u, Y - lh - 17 * u); g.lineTo(X, Y - lh - 28 * u); g.lineTo(X + 11 * u, Y - lh - 17 * u); g.fill(); z.lights.push([X, Y - lh - 9 * u, 62 * u, .85, x]); }
  },
  anim(c, t, z) {
    fishSchool(c, t, H * .34, '#2c86a0', .55, 12, 8, 10, 9); lights(c, t, z.lights, '#ffbe62'); rays(c, t, '#a6fff0', 5, .3, .4);
    plants(c, t, z.plants); bubbles(c, t, [[206 * u, fy + 20 * u, .8], [W - 150 * u, fy + 30 * u, .8]], 6);
  },
  strip(g) { rock(g, 0, H + 14 * u, 170 * u, 60 * u, '#10315a', 111, .12); rock(g, W, H + 14 * u, 150 * u, 54 * u, '#10315a', 117, .12); g.save(); g.translate(W - 40 * u, H + 2 * u); g.rotate(.16); column(g, 0, 0, 40 * u, 74 * u, '#24547c', true); g.restore(); },
  motes: ['#b8fff0', 34, .85]
};

const ZONES = [reef, forest, wreck, volcano, city], STRIP = .3;
function layer(i, keep) {
  let z = cache.get(i); if (z) return z;
  for (const k of [...cache.keys()]) if (cache.size >= 2 && k !== keep) cache.delete(k);
  A = 1; const Z = ZONES[i]; z = { plants: place(Z.plants(), fy), front: place(Z.front(), H) };
  const [back, g] = canvas(W, H, D); Z.paint(g, z);
  for (const [draw, x, y, size, rot] of PROPS[i]) draw(g, x < 0 ? W + x * u : x * u, fy + y * u, size * u, rot);
  for (const p of z.plants) shade(g, p.x, p.y, p.h * .75 + 12 * u, .34);
  g.fillStyle = g.createPattern(grain(), 'repeat'); g.fillRect(0, 0, W, H);
  const h = Math.ceil(H * STRIP), [strip, s] = canvas(W, h, D); s.translate(0, h - H); Z.strip(s);
  z.back = back; z.strip = strip; z.stripH = h; cache.set(i, z); return z;
}
const index = v => clamp(Math.round(Number(v)) || 0, 0, ZONES.length - 1);
function passes(c, zone, prev, mix, draw) {
  zone = index(zone); prev = index(prev); mix = Number.isFinite(mix) ? clamp(mix, 0, 1) : 1;
  c.save(); const base = c.globalAlpha; c.lineCap = c.lineJoin = 'round';
  if (zone === prev || mix >= 1) draw(zone, base, base, zone);
  else if (mix <= 0) draw(prev, base, base, zone);
  else { draw(prev, base, base * (1 - mix), zone); draw(zone, base * mix, base * mix, prev); }
  c.restore();
}

window.SCENE = {
  names: ['Korallenriff', 'Tangwald', 'Schiffsfriedhof', 'Vulkangraben', 'Versunkene Stadt'],
  resize(w, h, dpr) {
    W = Math.max(1, w || 1); H = Math.max(1, h || 1);
    D = Math.min(clamp(dpr || 1, 1, 2), Math.max(1, Math.sqrt(8e6 / (W * H))));
    u = clamp(Math.min(W, H) / 800, .4, 1.7); fy = H * .82; cache = new Map();
  },
  back(c, t, zone, prev, mix) {
    passes(c, zone, prev, mix, (i, still, moving, keep) => {
      const z = layer(i, keep); c.globalAlpha = still; c.drawImage(z.back, 0, 0, W, H);
      A = c.globalAlpha = moving; ZONES[i].anim(c, t, z);
    });
  },
  front(c, t, zone, prev, mix) {
    passes(c, zone, prev, mix, (i, still, moving, keep) => {
      const Z = ZONES[i], z = layer(i, keep); A = c.globalAlpha = moving; c.drawImage(z.strip, 0, H - z.stripH, W, z.stripH);
      if (Z.ahead) Z.ahead(c, t); plants(c, t, z.front); motes(c, t, ...Z.motes);
    });
    c.drawImage(vignette(), 0, 0, W, H);
  }
};
})();
