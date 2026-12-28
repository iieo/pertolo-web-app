'use strict';
const $ = id => document.getElementById(id);
const MUG_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M43 26q15-2 14 11t-15 13" fill="none" stroke="#cfe6f7" stroke-width="6" stroke-linecap="round"/><path d="M11 20h34l-2 34q0 5-5 5H18q-5 0-5-5z" fill="#f7a823"/><path d="M35 20h10l-2 34q0 5-5 5h-6z" fill="#d9820f"/><path d="M18 27l1 24M27 27v24" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/><path d="M10 24a8 8 0 0 1 3-14 9 9 0 0 1 16-3 9 9 0 0 1 15 4 7 7 0 0 1 2 13q-2 3-5 1t-5 0v7q-3 4-6 0v-6q-3-3-6 0t-7 0-7-2z" fill="#fff6dc"/></svg>';
const KEY = 'tiefengluehen-v1', GROW = 1.15, TAU = Math.PI * 2;

/* Inhalte. Neue Stammgäste nur hinten anfügen: Spielstände speichern die Anzahl nach Position. */
const KINDS = [
  {name:'Plankton',     base:15,   rate:.2,   show:24, y:[.2,.88],  v:8,  s:.5},
  {name:'Seepferdchen', base:100,  rate:1,    show:6,  y:[.55,.82], v:9,  s:.85},
  {name:'Kugelfisch',   base:1100, rate:8,    show:6,  y:[.3,.75],  v:20, s:.85},
  {name:'Krake',        base:12e3, rate:47,   show:3,  y:[.6,.82],  v:11, s:1.2},
  {name:'Anglerfisch',  base:13e4, rate:260,  show:4,  y:[.5,.85],  v:16, s:1.1},
  {name:'Schildkröte',  base:14e5, rate:1400, show:3,  y:[.28,.6],  v:14, s:1.3},
  {name:'Wal',          base:2e7,  rate:7800, show:2,  y:[.26,.5],  v:10, s:2.8},
  {name:'Manta',        base:3e8,  rate:44e3, show:3,  y:[.3,.7],   v:18, s:1.9},
  {name:'Seedrache',    base:5e9,  rate:26e4, show:2,  y:[.35,.75], v:13, s:2.8},
  {name:'Axolotl',      base:8e10, rate:16e5, show:3,  y:[.6,.84],  v:9,  s:1},
  {name:'Clownfisch',   base:13e11, rate:1e7, show:4,  y:[.4,.8],   v:22, s:.8},
  {name:'Seeotter',     base:2e13, rate:65e6, show:2,  y:[.24,.5],  v:10, s:1.4},
  {name:'Delfin',       base:33e13, rate:43e7, show:2, y:[.26,.6],  v:24, s:1.8},
  {name:'Walross',      base:55e14, rate:29e8, show:2, y:[.6,.8],   v:8,  s:2},
  {name:'Narwal',       base:9e16, rate:2e10, show:2,  y:[.3,.65],  v:15, s:2},
  {name:'Hammerhai',    base:15e17, rate:14e10, show:2, y:[.35,.75], v:20, s:2.1},
  {name:'Nessie',       base:26e18, rate:1e12, show:1, y:[.3,.55],  v:9,  s:3},
  {name:'Leviathan',    base:45e19, rate:75e11, show:1, y:[.35,.65], v:11, s:3.6},
];
const ZONES = [0, 3e3, 1e5, 1e7, 1e9];
const own = (i, n) => ({ok:() => S.own[i] >= n, need:`Ab ${n} × ${KINDS[i].name}`});
const LAB = [
  {id:'bloom',   name:'Planktonbräu',    text:'Plankton bringt dreimal so viel',              cost:600, ...own(0, 10), kind:0, x:3},
  {id:'grass',   name:'Hopfenwiese',     text:'Seepferdchen bringen dreimal so viel',         cost:3e3,  ...own(1, 10), kind:1, x:3},
  {id:'clean',   name:'Zapfstation',    text:'Kugelfische: +2 % je Plankton',                cost:15e3,  ...own(2, 5),  kind:2, by:0, add:.02},
  {id:'focus',   name:'Kräftiger Schluck',     text:'Jeder Tipp bringt 3 % mehr vom Ertrag',  cost:4e4,  ok:() => S.tap >= 5, need:'Ab 5 × Größerer Krug'},
  {id:'ink',     name:'Dunkelbier',      text:'Kraken bringen dreimal so viel',               cost:2e5,  ...own(3, 10), kind:3, x:3},
  {id:'lamp',    name:'Laternenumzug',      text:'Anglerfische: +3 % je Krake',                  cost:12e5,  ...own(4, 5),  kind:4, by:3, add:.03},
  {id:'current', name:'Bierstrom',        text:'Alle Stammgäste bringen die Hälfte mehr',        cost:3e6,  ok:() => zoneNow() >= 2, need:'Ab dem Schiffsfriedhof', all:1.5},
  {id:'shell',   name:'Dicker Bierbauch',    text:'Schildkröten bringen dreimal so viel',         cost:2e7,  ...own(5, 10), kind:5, x:3},
  {id:'song',    name:'Trinklied',        text:'Alle Stammgäste: +1 % je Wal',                   cost:15e7,  ...own(6, 5)},
  {id:'wing',    name:'Torkeltanz',        text:'Mantas: +4 % je Schildkröte',                  cost:3e9, ...own(7, 5),  kind:7, by:5, add:.04},
  {id:'fire',    name:'Drachenschnaps',     text:'Seedrachen bringen dreimal so viel',           cost:8e10, ...own(8, 10), kind:8, x:3},
  {id:'abyss',   name:'Fass ohne Boden',   text:'Alle Stammgäste bringen doppelt so viel',        cost:1e12, ok:() => zoneNow() >= 4, need:'Ab der Versunkenen Stadt', all:2},
  {id:'gill',    name:'Kiemensauna',       text:'Axolotl bringen dreimal so viel',              cost:16e11, ...own(9, 10), kind:9, x:3},
  {id:'anemone', name:'Anemonenbar',       text:'Clownfische: +4 % je Seepferdchen',            cost:26e12, ...own(10, 5), kind:10, by:1, add:.04},
  {id:'clam',    name:'Muschelöffner',     text:'Seeotter bringen dreimal so viel',             cost:4e14, ...own(11, 10), kind:11, x:3},
  {id:'echo',    name:'Echo-Bestellung',   text:'Alle Stammgäste bringen die Hälfte mehr',      cost:66e14, ...own(12, 5), all:1.5},
  {id:'tusk',    name:'Bartwichse',        text:'Walrosse bringen dreimal so viel',             cost:11e16, ...own(13, 10), kind:13, x:3},
  {id:'spire',   name:'Brezelhorn',        text:'Narwale: +5 % je Axolotl',                     cost:18e17, ...own(14, 5), kind:14, by:9, add:.05},
  {id:'hammer',  name:'Fassanstich',       text:'Hammerhaie bringen dreimal so viel',           cost:3e19, ...own(15, 10), kind:15, x:3},
  {id:'fog',     name:'Nebel über Loch Ness', text:'Nessies bringen dreimal so viel',           cost:5e20, ...own(16, 10), kind:16, x:3},
  {id:'rune',    name:'Runen der Tiefe',   text:'Alle Stammgäste bringen doppelt so viel',      cost:9e21, ...own(17, 5), all:2},
];
const ACHS = [
  {id:'tap1',   icon:'a_tap',    name:'Erster Schluck',     text:'100-mal getippt',             ok:() => S.taps >= 100},
  {id:'tap2',   icon:'a_tap',    name:'Schluckspecht',   text:'2.000-mal getippt',           ok:() => S.taps >= 2000},
  {id:'light1', icon:'a_light',  name:'Bierdeckel voll',   text:'10 Tsd. Bier gezapft',     ok:() => S.total >= 1e4},
  {id:'light2', icon:'a_light',  name:'Zapfmeister',     text:'100 Mio. Bier gezapft',    ok:() => S.total >= 1e8},
  {id:'light3', icon:'a_light',  name:'Meer aus Bier', text:'1 Bio. Bier gezapft',      ok:() => S.total >= 1e12},
  {id:'herd1',  icon:'a_herd',   name:'Kleine Runde', text:'25 Stammgäste einer Art',       ok:() => S.own.some(n => n >= 25)},
  {id:'herd2',  icon:'a_herd',   name:'Große Runde',  text:'100 Stammgäste einer Art',      ok:() => S.own.some(n => n >= 100)},
  {id:'all',    icon:'a_all',    name:'Volle Kneipe',     text:`Alle ${KINDS.length} Arten gleichzeitig`, ok:() => S.own.every(n => n > 0)},
  {id:'combo',  icon:'a_combo',  name:'Im Rausch',       text:'Pegel von 50',            ok:() => S.best >= 50},
  {id:'bub1',   icon:'a_bubble', name:'Freibierjäger',      text:'10 Blasen gefangen',          ok:() => S.bubbles >= 10},
  {id:'shark1', icon:'a_shark',  name:'Zähne zeigen',    text:'5 Haie vertrieben',           ok:() => S.sharks >= 5},
  {id:'quest1', icon:'a_quest',  name:'Guter Wirt',     text:'10 Aufträge erledigt',        ok:() => S.quests >= 10},
  {id:'lab1',   icon:'a_lab',    name:'Braukunst', text:'6 Forschungen gleichzeitig',  ok:() => S.lab.length >= 6},
  {id:'dive1',  icon:'a_dive',   name:'Kater überlebt', text:'Zum ersten Mal abgetaucht',   ok:() => S.dives >= 1},
  {id:'dive2',  icon:'a_dive',   name:'Trinkfest',    text:'5-mal abgetaucht',            ok:() => S.dives >= 5},
  {id:'war1',   icon:'a_battle', name:'Rausschmeißer',     text:'5 Schlägereien gewonnen',    ok:() => S.stage > 5},
  {id:'war2',   icon:'crown',    name:'Meereskrone',     text:'25 Schlägereien gewonnen',   ok:() => S.stage > 25},
  {id:'world1', icon:'a_world',  name:'Prost, Heimat',   text:'Ein Meer bekehrt',            ok:() => S.world.n >= 1},
  {id:'world2', icon:'globe',    name:'Sieben Weltmeere', text:'7 Meere bekehrt',            ok:() => S.world.n >= 7},
  {id:'guard1', icon:'a_guard',  name:'Hausverbot aufgehoben', text:'10 Türsteher besiegt',  ok:() => S.world.guards >= 10},
  {id:'crew1',  icon:'a_herd',   name:'Dreamteam',       text:'5 Tiere angeheuert',          ok:() => Object.keys(S.crew).length >= 5},
  {id:'crew2',  icon:'a_battle', name:'Schwarzer Gurt',  text:'Eine Attacke voll trainiert', ok:() => Object.values(S.crew).some(u => u.rk.includes(RANK_MAX))},
  {id:'luck1',  icon:'loot',     name:'Drei Richtige',   text:'Drei gleiche am Muschelautomat', ok:() => S.jackpots >= 1},
  {id:'pearl1', icon:'pearl',    name:'Perlenkette',     text:'50 Perlen gefunden',          ok:() => S.pearls >= 50},
];

/* Zustand */
const fresh = () => ({light:0, run:0, total:0, own:KINDS.map(() => 0), tap:0, pearls:0, spent:0, skills:{}, lab:[], ach:[],
  taps:0, buys:0, bubbles:0, sharks:0, quests:0, dives:0, best:0, quest:null, stage:1, pend:0, jackpots:0, boost:0,
  auto:{fight:true}, sound:true, t:Date.now(), goal:0, hype:0, ...crewFresh(), world:worldFresh()});
function parse(raw){
  const s = fresh();
  let d; try { d = JSON.parse(raw); } catch { return s; }
  if (!d || typeof d !== 'object') return s;
  const num = (v, max = 1e300) => Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0;
  const int = (v, max) => Math.floor(num(v, max));
  const ids = (v, defs) => Array.isArray(v) ? defs.map(x => x.id).filter(id => v.includes(id)) : [];
  s.light = num(d.light); s.run = num(d.run); s.total = Math.max(num(d.total), s.run);
  s.own = KINDS.map((_, i) => int(d.own?.[i], 4000)); s.tap = int(d.tap, 400);
  s.pearls = int(d.pearls); s.lab = ids(d.lab, LAB); s.ach = ids(d.ach, ACHS);
  for (const k of SKILLS) s.skills[k.id] = int(d.skills?.[k.id], k.cost.length);
  s.spent = Math.min(s.pearls, int(d.spent));
  for (const k of ['taps', 'buys', 'bubbles', 'sharks', 'quests', 'best']) s[k] = int(d[k]);
  s.dives = d.dives === undefined && s.pearls ? 1 : int(d.dives); s.stage = Math.max(1, int(d.stage, 1000));
  s.light = Math.min(1e300, s.light + num(d.pend)); s.jackpots = int(d.jackpots); s.boost = num(d.boost);
  s.auto.fight = d.auto?.fight !== false;
  const q = d.quest;
  if (q && ['taps', 'own', 'total', 'buys', 'stage'].includes(q.type) && KINDS[q.kind] && num(q.goal) > 0) s.quest = {type:q.type, kind:q.kind, goal:num(q.goal), base:num(q.base)};
  crewParse(s, d, int); s.world = worldParse(d.world, num, int);
  s.hype = int(d.hype, 100); s.goal = d.goal === undefined ? -1 : int(d.goal, GOALS.length);
  s.sound = d.sound !== false; s.t = num(d.t) || Date.now();
  return s;
}
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let S = parse(read()), qty = '1', boostUntil = 0, combo = 0, lastTap = 0, saveWarned = false, idle = false;
boostUntil = Math.min(S.boost, Date.now() + 60e3);
function save(){
  if (idle) return;
  S.boost = boostUntil;
  try { localStorage.setItem(KEY, JSON.stringify(S)); }
  catch { if (!saveWarned) { saveWarned = true; toast('Speichern geht in diesem Browser gerade nicht.'); } }
}

/* Rechnen */
const has = id => S.lab.includes(id), skill = id => S.skills[id] || 0;
const lasting = () => (1 + S.pearls * .1) * (1 + S.ach.length * .02) * (1 + (S.stage - 1) * .03) * (1 + S.world.n * seaBonus() / 100) * (1 + skill('tapxl') * .15) * (1 + skill('endless') * .1) * (1 + species() * skill('full') * .01);
const allMult = () => LAB.reduce((a, l) => l.all && has(l.id) ? a * l.all : a, lasting()) * (has('song') ? 1 + S.own[6] * .01 : 1);
function kindRate(i, all = allMult()){
  let r = KINDS[i].rate * 2.5 * 2 ** Math.floor(S.own[i] / 25) * all;
  for (const l of LAB) if (l.kind === i && has(l.id)) r *= l.x || 1 + S.own[l.by] * l.add;
  return r;
}
const perSec = () => { const all = allMult(); return KINDS.reduce((a, _, i) => S.own[i] ? a + kindRate(i, all) * S.own[i] : a, 0); };
const tapValue = () => 2 ** S.tap * lasting() + perSec() * ((has('focus') ? .06 : .03) + skill('arm') * .01);
const income = () => perSec() + skill('helper') * tapValue() * (1 + skill('shrimp') * .5);
const boosted = () => Date.now() < boostUntil ? 5 : 1;
const comboMult = () => 1 + Math.min(combo, 50) * (.02 + skill('stand') * .01);
const labCost = l => l.cost * (1 - skill('book') * .15);
const tapCost = () => 50 * 5 ** S.tap * (skill('brain') ? .5 : 1);
const baseCost = i => KINDS[i].base * (1 - skill('saver') * .05) * GROW ** S.own[i];
const costOf = (i, n) => Math.ceil(baseCost(i) * (GROW ** n - 1) / (GROW - 1));
function buyCount(i){
  if (qty !== 'max') return +qty;
  let n = Math.floor(Math.log(S.light * (GROW - 1) / baseCost(i) + 1) / Math.log(GROW));
  while (n > 1 && costOf(i, n) > S.light) n--;
  return Math.max(1, n);
}
const PEARL = 1e5, pearlX = () => 1 + skill('diver') * .1, pearlGain = () => Math.floor((S.run / PEARL) ** .4 * pearlX() + 1e-9);
const freePearls = () => S.pearls - S.spent;
const earn = n => { for (const k of ['light', 'run', 'total']) S[k] = Math.min(S[k] + n, 1e300); };
const unlocked = i => i === 0 || S.own[i] > 0 || S.run >= KINDS[i].base * .5;
const zoneNow = () => ZONES.findLastIndex(z => S.run >= z);

const UNITS = ['', ' Tsd.', ' Mio.', ' Mrd.', ' Bio.', ' Brd.', ' Trio.', ' Trd.', ' Quad.', ' Qrd.'];
const nf = (v, d) => v.toLocaleString('de-DE', {maximumFractionDigits:d});
function fmt(v){
  if (v < 1000) return nf(v < 100 ? Math.floor(v * 10 + 1e-6) / 10 : Math.floor(v), 1);
  if (v < 1e4) return nf(Math.floor(v), 0);
  const e = Math.floor(Math.log10(v) / 3);
  if (e >= UNITS.length) return v.toExponential(2).replace('.', ',').replace('e+', ' e');
  return nf(Math.floor(v / 1000 ** e * 100) / 100, 2) + UNITS[e];
}
const pearls = n => `${fmt(n)} ${n === 1 ? 'Perle' : 'Perlen'}`;

/* Volles Bier gibt es nur, wer spielt: Nach einer Minute ohne Eingabe oder im Hintergrund zählt es wie eine Pause.
   Pausen zählen stark reduziert und höchstens 8 Stunden (mehr mit Talent). */
const ACTIVE_MS = 60e3; let activeAt = Date.now();
const active = () => !document.hidden && Date.now() - activeAt < ACTIVE_MS;
const awayRate = () => .1 + skill('sleep') * .1, awayMax = () => (8 + skill('night') * 4) * 3600;
function wake(){ if (idle) return; if (!active()) advance(); activeAt = Date.now(); }
for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, wake, {capture:true, passive:true});
function advance(always){
  const now = Date.now(), sec = Math.max(0, (now - S.t) / 1000), from = S.t;
  S.t = now;
  if (always || sec > 300) {
    const got = income() * Math.min(sec, awayMax()) * awayRate();
    earn(got);
    if (sec > 60 && got >= 1 && !$('dlg').open)
      ask('Willkommen zurück', `Deine Stammgäste haben ${fmt(got)} Bier gezapft, während du weg warst. Richtig viel fließt nur, wenn du mitspielst.`, 'Weiter geht’s');
    return;
  }
  if (!active()) { if (now - activeAt < awayMax() * 1000) earn(income() * sec * awayRate()); return; }
  const extra = Math.min(sec, Math.max(0, (Math.min(now, boostUntil) - from) / 1000));
  earn(income() * (sec + extra * 4));
}

/* Dialog und Meldungen */
let onYes = null, toastTimer, queue = [];
function ask(title, text, yes, fn){
  $('dt').textContent = title; $('dp').textContent = text; $('dyes').textContent = yes;
  $('dno').hidden = !fn; onYes = fn || null;
  $('dlg').showModal();
  (fn ? $('dno') : $('dyes')).focus();
}
$('dno').onclick = () => $('dlg').close();
$('dyes').onclick = () => { const f = onYes; $('dlg').close(); f?.(); };
let shown = null, shownAt = 0;
function nextToast(){
  clearTimeout(toastTimer); shown = fight && !queue[0]?.now ? undefined : queue.shift(); shownAt = Date.now(); $('toast').textContent = shown?.msg || '';
  toastTimer = shown ? setTimeout(nextToast, queue.length ? 2600 : 3500) : 0;
}
// now: sofort zeigen; eine gerade erst erschienene normale Meldung kommt danach noch einmal
function toast(msg, now){
  if (!now) { queue.push({msg}); if (queue.length > 4) queue.shift(); if (!toastTimer && !fight) nextToast(); return; }
  if (shown && !shown.now && Date.now() - shownAt < 2000) queue.unshift(shown);
  queue = queue.filter(q => !q.now); queue.unshift({msg, now}); nextToast();
}

/* Ton: alles auf einer pentatonischen Leiter, damit schnelles Tippen gut klingt */
let ac;
const note = n => 261.6 * 2 ** ([0, 2, 4, 7, 9][((n % 5) + 5) % 5] / 12 + Math.floor(n / 5));
function blip(n, dur = .14, vol = .05, wait = 0){
  if (!S.sound) return;
  try {
    ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + wait;
    o.type = 'triangle'; o.frequency.value = note(n);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .02);
  } catch {}
}
const chime = (...ns) => ns.forEach((n, i) => blip(n, .3, .05, i * .07));

/* Karten */
const put = (el, v) => { if (el.textContent !== v) el.textContent = v; };
const css = (el, cls) => { if (el.className !== cls) el.className = cls; };
function makeItem(parent, icon){
  const b = document.createElement('button'); b.type = 'button'; b.className = 'item';
  b.innerHTML = '<span class="ico"></span><span><b></b><em class="tag" hidden>Lohnt sich am meisten</em><small></small><span class="vh">Preis: </span><span class="cost"></span></span><span class="own"><span class="vh">Im Besitz: </span><span class="num"></span></span><span class="bar" aria-hidden="true"><i></i></span>';
  const q = s => b.querySelector(s);
  if (typeof icon === 'string') { q('.ico').innerHTML = icon; q('.bar').remove(); }
  else {
    const cv = document.createElement('canvas'); cv.width = cv.height = 180; cv.setAttribute('aria-hidden', 'true');
    const c = cv.getContext('2d'); c.translate(90, 90); c.scale(2.5, 2.5); icon?.(c, .4); q('.ico').append(cv);
  }
  if (parent.id === 'lab') b.querySelectorAll('.vh').forEach(e => e.remove());
  parent.append(b);
  return {b, name:q('b'), info:q('small'), cost:q('.cost'), own:q('.num'), bar:q('i'), tag:q('.tag')};
}
function mark(it, state){
  css(it.b, 'item' + (state ? ' ' + state : '') + (it.pop > Date.now() ? ' pop' : ''));
  const dis = String(state !== 'ok'); if (it.b.getAttribute('aria-disabled') !== dis) it.b.setAttribute('aria-disabled', dis);
}
const missing = cost => toast(`Dir fehlen noch ${fmt(cost - S.light)} Bier.`, true);
const bought = it => { it.pop = Date.now() + 320; save(); render(); };

const tapItem = makeItem($('list'), MUG_SVG);
tapItem.name.textContent = 'Größerer Krug'; tapItem.info.textContent = 'Verdoppelt den Grundwert pro Tipp';
tapItem.b.onclick = () => {
  const c = tapCost(); if (S.light < c) return missing(c);
  S.light -= c; S.tap++; S.buys++; chime(4, 7); burst(20);
  if ([3, 6, 10].includes(S.tap)) toast('Deine Qualle hat sich verändert!');
  bought(tapItem);
};
const items = KINDS.map((k, i) => {
  const it = makeItem($('list'), CREATURES.draw[i]); it.name.textContent = k.name;
  it.b.onclick = () => {
    const n = buyCount(i), c = costOf(i, n); if (S.light < c) return missing(c);
    const before = Math.floor(S.own[i] / 25);
    S.light -= c; S.own[i] += n; S.buys += n; blip(i + 2, .2);
    if (Math.floor(S.own[i] / 25) > before) { toast(`${k.name}: ${S.own[i]} Stück, Ertrag verdoppelt!`); chime(5, 7, 9); burst(40); }
    bought(it);
  };
  return it;
});
const labItems = LAB.map(l => {
  const it = makeItem($('lab'), ICONS[l.id] || ''); it.name.textContent = l.name; it.info.textContent = l.text;
  it.b.onclick = () => {
    if (has(l.id)) return toast(`${l.name} ist schon erforscht.`, true);
    if (!l.ok()) return toast(`Noch gesperrt. ${l.need}.`, true);
    if (S.light < labCost(l)) return missing(labCost(l));
    S.light -= labCost(l); S.lab.push(l.id); S.buys++; chime(3, 5, 8, 10); burst(40); toast(`Erforscht: ${l.name}`); bought(it); if (it.b.hidden) (labItems.find(x => !x.b.hidden)?.b || $('morelab')).focus({preventScroll:true});
  };
  return it;
});
/* Talentbaum */
const skillOf = id => SKILLS.find(k => k.id === id);
const skillOpen = k => !k.req || skill(k.req) > 0;
const canLearn = k => skillOpen(k) && freePearls() >= (k.cost[skill(k.id)] ?? Infinity);
let picked = 'helper', branch = 'help';
const cy = k => k.row * 122 + 40, cxOf = k => k.col * 100 + 50;
const branchBtns = BRANCHES.map(([id, name]) => {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'segb'; b.innerHTML = `${name}<span class="dot" hidden><span class="vh">, etwas ist verfügbar</span></span>`;
  b.onclick = () => { branch = id; const own = SKILLS.filter(k => k.b === id); picked = (own.find(canLearn) || own[0]).id; render(); };
  $('branches').append(b); return b;
});
const trees = BRANCHES.map(([id, name]) => {
  const own = SKILLS.filter(k => k.b === id), rows = Math.max(...own.map(k => k.row)) + 1, el = document.createElement('div'); el.className = 'tree'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', `Talente: ${name}`);
  el.innerHTML = `<svg class="links" viewBox="0 0 300 ${rows * 122}" preserveAspectRatio="none" aria-hidden="true">${own.filter(k => k.req).map(k => {
    const p = skillOf(k.req), x = cxOf(p), y = cy(p), m = (y + cy(k)) / 2;
    return `<path vector-effect="non-scaling-stroke" data-from="${p.id}" d="M${x} ${y}C${x} ${m} ${cxOf(k)} ${m} ${cxOf(k)} ${cy(k)}"/>`;
  }).join('')}</svg>`;
  $('tree').append(el); return el;
});
const links = [...$('tree').querySelectorAll('path[data-from]')];
const nodes = SKILLS.map(k => {
  const b = document.createElement('button'); b.type = 'button';
  b.innerHTML = `<span class="ico">${ICONS[k.id] || ICONS.pearl}</span><span class="lbl">${k.name}</span><span class="lvl"></span>`;
  b.style.gridArea = `${k.row + 1} / ${k.col + 1}`;
  b.onclick = () => { picked = k.id; render(); };
  trees[BRANCHES.findIndex(x => x[0] === k.b)].append(b); return b;
});
$('respec').onclick = () => ask('Talente neu verteilen?', `Du bekommst alle ${pearls(S.spent)} zurück und verlernst dafür alle Talente. Das kostet nichts.`, 'Neu verteilen', () => {
  S.spent = 0; for (const k of SKILLS) S.skills[k.id] = 0; S.team.length = Math.min(S.team.length, teamMax()); chime(8, 5, 3); save(); render(); branchBtns[BRANCHES.findIndex(x => x[0] === branch)].focus();
});
$('learn').onclick = () => {
  const k = skillOf(picked), l = skill(k.id), c = k.cost[l];
  if (c === undefined) return toast(`${k.name} ist voll ausgebaut.`, true);
  if (!skillOpen(k)) return toast(`Lerne zuerst ${skillOf(k.req).name}.`, true);
  if (freePearls() < c) return toast(`Dir fehlen noch ${pearls(c - freePearls())}.`, true);
  S.spent += c; S.skills[k.id] = l + 1; chime(5, 8, 10); toast(`Gelernt: ${k.name}`); save(); render();
};
const achItems = ACHS.map(a => {
  const li = document.createElement('li');
  li.innerHTML = '<span class="ico"></span><b></b><small></small><small class="vh"></small>';
  li.children[1].textContent = a.name; li.children[2].textContent = a.text; $('achs').append(li);
  return li;
});
$('questico').innerHTML = ICONS.quest; $('pearlico').innerHTML = ICONS.pearl;

/* Reiter */
const TAB_I = {war:0, world:1, life:2, lab:3, pearl:4, luck:5, ach:6};
const tabs = ['war', 'world', 'life', 'lab', 'pearl', 'luck', 'ach'].map(k => $('t-' + k)), panels = [...document.querySelectorAll('.panel')];
const dots = tabs.map(t => { const d = document.createElement('span'); d.className = 'dot'; d.hidden = true; d.innerHTML = '<span class="vh">, etwas ist verfügbar</span>'; t.append(d); return d; });
const TAB_OPEN = {[TAB_I.world]:() => S.stage > 3 || S.world.n || S.world.run, [TAB_I.lab]:() => S.own[0] >= 10 || S.lab.length || S.dives, [TAB_I.pearl]:() => S.run >= 2e4 || S.pearls, [TAB_I.luck]:() => S.total >= 500, [TAB_I.ach]:() => S.ach.length > 0};
// Die Kneipe bündelt vier Bereiche unter einem Reiter
const PUB = [TAB_I.life, TAB_I.lab, TAB_I.luck, TAB_I.ach], tops = [...$('tabs').children]; let pubAt = TAB_I.life;
const pubDot = dots[0].cloneNode(true); $('t-pub').append(pubDot);
function openTabs(quiet){
  tabs.forEach((t, i) => {
    const open = !TAB_OPEN[i] || !!TAB_OPEN[i](); if (t.hidden === !open) return;
    if (open) { t.hidden = false; if (!quiet) toast(`Neu freigeschaltet: ${t.firstChild.textContent}`); } else if (panels[i].hidden) t.hidden = true;
  });
}
function selectTab(i, focus){
  const pub = PUB.includes(i), top = pub ? $('t-pub') : tabs[i]; if (pub) pubAt = i;
  tops.forEach(t => { t.setAttribute('aria-selected', String(t === top)); t.tabIndex = t === top ? 0 : -1; });
  tabs.forEach((t, j) => { panels[j].hidden = i !== j; if (PUB.includes(j)) t.setAttribute('aria-pressed', String(i === j)); });
  $('subs').hidden = !pub;
  if (focus) top.focus();
  if (ev && i === TAB_I.world) hideEvent();
  document.body.classList.toggle('world', i === TAB_I.world && !fight); resize(); render();
}
const openTop = (t, focus) => selectTab(t === $('t-pub') ? pubAt : tabs.indexOf(t), focus);
PUB.forEach(i => { tabs[i].onclick = () => selectTab(i); });
tops.forEach((t, i) => {
  t.onclick = () => openTop(t);
  t.onkeydown = e => {
    const open = tops.filter(x => !x.hidden), at = open.indexOf(t), n = open.length;
    const to = open[{ArrowRight:(at + 1) % n, ArrowLeft:(at + n - 1) % n, Home:0, End:n - 1}[e.key]];
    if (to) { e.preventDefault(); openTop(to, true); }
  };
});

/* Ziele */
function checkGoals(){
  if (S.goal < 0) { S.goal = 0; while (S.goal < GOALS.length && goalOk(GOALS[S.goal])) S.goal++; }
  while (S.goal < GOALS.length && goalOk(GOALS[S.goal])) {
    const c = goalCaps(S.goal++); S.caps += c; toast(`Ziel geschafft! Du bekommst ${c} Kronkorken.`); chime(4, 7, 9, 12); save();
    if (S.goal === GOALS.length && !$('dlg').open) ask('Die ganze Tiefsee trinkt mit!', 'Alle acht Weltmeere sind Stammgäste. Du hast das Spiel durchgespielt. Kämpfe, Meere und Talente gehen trotzdem weiter.', 'Prost!');
  }
}

/* Aufträge */
function newQuest(){
  let type = ['taps', 'own', 'total', 'buys', 'stage'][S.quests % 5]; if (type === 'stage' && !S.team.length) type = 'taps';
  const can = Math.max(S.light, income() * 120, 100);
  const kind = Math.max(0, KINDS.findLastIndex((_, i) => unlocked(i) && costOf(i, 1) <= can));
  const goal = {taps:Math.min(150, 30 + S.quests * 5), own:(Math.floor(S.own[kind] / 5) + 1) * 5, total:Math.ceil(Math.max(200, income() * 90)), buys:10, stage:1}[type];
  S.quest = {type, kind, goal, base:type === 'own' ? 0 : S[type]};
}
const questNow = q => Math.min(q.goal, Math.max(0, q.type === 'own' ? S.own[q.kind] : S[q.type] - q.base));
const questText = q => ({taps:`Tippe ${q.goal}-mal auf die Qualle`, own:`Hol dir ${q.goal} × ${KINDS[q.kind].name}`, total:`Zapfe ${fmt(q.goal)} Bier`, buys:`Kaufe ${q.goal}-mal etwas`, stage:'Gewinne eine Kneipenschlägerei'})[q.type];
const questPay = () => Math.max(50, income() * 60, tapValue() * 15) * (1 + skill('order') * .5);
// Aufträge laufen nebenbei, die Belohnung kommt von selbst
function checkQuest(){
  if (!S.quest) newQuest(); if (questNow(S.quest) < S.quest.goal) return;
  const p = questPay(); earn(p); S.quests++; newQuest(); toast(`Auftrag erledigt: ${fmt(p)} Bier`); save();
}

// Kürzeste Amortisation gewinnt; extra = Bier, auf das noch gespart werden darf
function bestBuy(extra, all = allMult()){
  let pick = -1, best = Infinity;
  KINDS.forEach((_, i) => {
    const c = costOf(i, 1); if (!unlocked(i) || c > S.light + extra) return;
    const p = c / (kindRate(i, all) * (S.own[i] % 25 === 24 ? S.own[i] + 2 : 1)); if (p < best) { best = p; pick = i; }
  });
  return pick;
}
for (const c of document.querySelectorAll('[data-auto]')) c.onchange = () => { S.auto[c.dataset.auto] = c.checked; save(); render(); };
/* Spielhöhle: Das Ergebnis steht beim Einsatz fest und liegt in S.pend, damit Schließen mitten im Dreh nichts kostet. */
const REEL = [
  {i:'bloom', w:30, x3:5}, {i:'school', w:25, x3:10}, {i:'luck', w:20, x3:15, x2:2}, {i:'pearl', w:13, x3:40, x2:2}, {i:'crown', w:8, x3:150, x2:2}, {i:'abyss', w:4, x3:500, x2:2},
];
const WHEEL = [0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2];
let spinning = false, reelTimer = 0, bet = .01, wheelA = 0, wheelMove = null;
const betNow = () => Math.max(1, Math.floor(S.light * bet));
const drawReel = () => { let n = Math.random() * 100; return REEL.find(s => (n -= s.w) < 0) || REEL[0]; };
function slotPay(s){
  if (s[0] === s[1] && s[1] === s[2]) return s[0].x3;
  const p = s[0] === s[1] || s[0] === s[2] ? s[0] : s[1] === s[2] ? s[1] : null; return p?.x2 || 0;
}
const reels = [...$('reels').children]; ['luck', 'pearl', 'crown'].forEach((i, k) => reels[k].innerHTML = ICONS[i]);
$('pays').innerHTML = REEL.slice().reverse().map(s => `<li>${ICONS[s.i]}<span>3 gleiche ×${s.x3}${s.x2 ? `, 2 gleiche ×${s.x2}` : ''}</span></li>`).join('') + '<li>Im Schnitt kommen 93 % zurück.</li>';
document.querySelectorAll('[name=bet]').forEach(b => { b.checked = b.value === '.01'; b.onchange = () => { bet = +b.value; render(); }; });
function stake(){
  if (spinning) return 0; const b = betNow();
  if (S.light < b) { toast('Dafür brauchst du mindestens 1 Bier.', true); return 0; }
  spinning = true; S.light -= b; $('luckmsg').textContent = ''; $('reels').className = ''; return b;
}
function settle(b, x){
  const win = S.pend; S.light = Math.min(1e300, S.light + win); S.pend = 0; spinning = false;
  $('luckmsg').textContent = x > 1 ? `×${x}! Du gewinnst ${fmt(win)} Bier.` : x === 1 ? 'Einsatz zurück.' : `Leider nichts. ${fmt(b)} Bier verspielt.`;
  if (x > 1) { chime(5, 7, 9, 12, 14); burst(Math.min(90, 30 + x * 3)); float('+' + fmt(win), W / 2, H * .4, true); } else blip(x ? 4 : 0, .25);
  save(); render();
}
$('spin').onclick = () => {
  const b = stake(); if (!b) return;
  const s = [drawReel(), drawReel(), drawReel()], x = slotPay(s); S.pend = b * x; save(); render();
  const triple = s[0] === s[1] && s[1] === s[2], stop = still.matches ? [0, 0, 0] : [10, 16, 24]; let n = 0;
  reelTimer = setInterval(() => {
    reels.forEach((el, i) => { if (n <= stop[i]) el.innerHTML = ICONS[n === stop[i] ? s[i].i : REEL[(n + i * 2) % 6].i]; if (n === stop[i]) blip(2 + i * 2, .1); });
    if (n++ < stop[2]) return;
    clearInterval(reelTimer); if (x) $('reels').className = 'win'; if (triple) S.jackpots++; settle(b, x);
  }, 75);
};
$('turn').onclick = () => {
  const b = stake(); if (!b) return;
  const k = Math.floor(Math.random() * 12), x = WHEEL[k]; S.pend = b * x; save(); render();
  const seg = TAU / 12, to = -(k + .5 + (Math.random() - .5) * .7) * seg, from = wheelA % TAU;
  wheelMove = {from, to:to - TAU * (still.matches ? 0 : 5), p:still.matches ? 1 : 0, done:() => settle(b, x)};
};
function drawWheel(dt){
  if (wheelMove) {
    const m = wheelMove; m.p = Math.min(1, m.p + dt / 3.4); wheelA = m.from + (m.to - m.from) * (1 - (1 - m.p) ** 3);
    if (m.p >= 1) { wheelMove = null; m.done(); }
  }
  if (panels[TAB_I.luck].hidden || !unlockedLuck()) return;
  const c = $('wheel').getContext('2d'), seg = TAU / 12, col = {0:'#2b2350', 1:'#3f7fae', 2:'#d9548d', 3:'#ffd65c'};
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 480, 500); c.translate(240, 262);
  c.fillStyle = '#c9932b'; dot(c, 0, 0, 232); c.fillStyle = '#ffe9a8'; dot(c, 0, -3, 226);
  c.save(); c.rotate(wheelA - TAU / 4); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '800 34px ui-rounded, system-ui, sans-serif';
  WHEEL.forEach((x, i) => {
    c.fillStyle = x || i % 4 ? col[x] : '#372d63'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 214, i * seg, (i + 1) * seg); c.fill();
    c.save(); c.rotate((i + .5) * seg); c.translate(162, 0); c.rotate(TAU / 4); c.fillStyle = x === 3 ? '#3a2600' : '#fff'; c.fillText(x ? '×' + x : '0', 0, 0); c.restore();
  });
  c.restore();
  const g = c.createRadialGradient(-12, -16, 4, 0, 0, 46); g.addColorStop(0, '#fff'); g.addColorStop(1, '#ff9ec7'); c.fillStyle = g; dot(c, 0, 0, 44);
  c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-24, -260); c.lineTo(24, -260); c.lineTo(0, -206); c.fill();
}
const unlockedLuck = () => S.total >= 500;
function renderLuck(){
  const o = unlockedLuck(); $('lucklock').hidden = o; $('casino').hidden = !o; if (!o) return;
  for (const [id, t] of [['spin', 'Drehen'], ['turn', 'Rad drehen']]) { put($(id), spinning ? 'Läuft …' : `${t} für ${fmt(betNow())} Bier`); $(id).setAttribute('aria-disabled', String(spinning || S.light < 1)); }
}

/* Anzeige */
let zone = zoneNow(), prevZone = zone, mix = 1;
function render(){
  checkQuest();
  for (const a of ACHS) if (!S.ach.includes(a.id) && a.ok()) { S.ach.push(a.id); toast(`Erfolg: ${a.name}. Dauerhaft 2 % mehr Bier.`); chime(7, 9, 12); }
  checkGoals(); openTabs();
  const z = zoneNow();
  if (z !== zone) {
    prevZone = zone; mix = still.matches ? 1 : 0;
    if (z > zone) { toast(`Neue Tiefe erreicht: ${SCENE.names[z]}`); chime(0, 2, 4, 7, 9); }
    zone = z;
  }
  const bo = boosted(), on = active();
  put($('light'), fmt(S.light) + ' Bier');
  put($('rate'), `${fmt(income() * (on ? bo : awayRate()))} pro Sekunde, ${fmt(tapValue() * bo)} pro Tipp`);
  put($('zone'), SCENE.names[z]);
  const lo = Math.max(1, ZONES[z]), hi = ZONES[z + 1];
  $('zonebar').style.width = (hi ? Math.min(100, Math.max(0, Math.log(Math.max(1, S.run) / lo) / Math.log(hi / lo) * 100)) : 100) + '%';
  $('boost').hidden = on && bo === 1;
  if (!on) put($('boost'), `Pause: nur ${Math.round(awayRate() * 100)} % Bier. Tipp irgendwo hin!`);
  else if (bo > 1) put($('boost'), `Freibier ×5: noch ${Math.ceil((boostUntil - Date.now()) / 1000)} s`);
  $('hint').hidden = S.total >= 15;

  const q = S.quest, qn = questNow(q);
  put($('questtext'), questText(q)); put($('questinfo'), `${fmt(qn)} von ${fmt(q.goal)}. Belohnung: ${fmt(questPay())} Bier`);
  $('questbar').style.width = qn / q.goal * 100 + '%';

  put(tapItem.cost, fmt(tapCost()) + ' Bier'); put(tapItem.own, String(S.tap)); mark(tapItem, S.light >= tapCost() ? 'ok' : '');
  let next = -1; const all = allMult(), top = S.own[1] ? bestBuy(0, all) : -1;
  const openKinds = KINDS.map((_, i) => i).filter(unlocked), newest = openKinds.slice(-4);
  $('morelist').hidden = openKinds.length <= 4; put($('morelist'), more.has('list') ? 'Nur die neuesten vier zeigen' : `Alle ${openKinds.length} Gäste zeigen`); $('morelist').setAttribute('aria-expanded', String(more.has('list')));
  items.forEach((it, i) => {
    const open = unlocked(i); it.b.hidden = !open || !(more.has('list') || newest.includes(i));
    if (!open) { if (next < 0) next = i; return; }
    const n = buyCount(i), c = costOf(i, n), m = S.own[i] % 25;
    put(it.info, `Je ${fmt(kindRate(i, all))} pro Sekunde, noch ${25 - m} bis ×2`);
    put(it.cost, (n > 1 ? n + ' für ' : '') + fmt(c) + ' Bier');
    put(it.own, String(S.own[i])); it.bar.style.width = m * 4 + '%'; it.tag.hidden = i !== top; mark(it, S.light >= c ? 'ok' : '');
  });
  $('mystery').hidden = next < 0;
  if (next >= 0) put($('mystery'), `Neuer Stammgast ab ${fmt(KINDS[next].base * .5)} gezapftem Bier`);

  const labTodo = LAB.filter(l => !has(l.id) && l.ok()).length, labLater = LAB.find(l => !has(l.id) && !l.ok());
  put($('morelab'), more.has('lab') ? 'Nur Verfügbares zeigen' : `Auch Erforschtes und Gesperrtes zeigen (${LAB.length - labTodo})`); $('morelab').setAttribute('aria-expanded', String(more.has('lab'))); $('morelab').hidden = labTodo === LAB.length;
  const ready = labNow().length; $('laball').hidden = ready < 2; put($('laball'), `Alle ${ready} bezahlbaren erforschen`);
  $('labnext').hidden = more.has('lab') || labTodo > 0; put($('labnext'), labLater ? `Als Nächstes: ${labLater.name}. ${labLater.need}` : 'Alles erforscht!');
  labItems.forEach((it, i) => {
    const l = LAB[i], d = has(l.id), ok = l.ok(), r = !d && ok && S.light >= labCost(l); it.b.hidden = !more.has('lab') && (d || !ok);
    put(it.cost, d ? 'Erforscht' : ok ? fmt(labCost(l)) + ' Bier' : `${l.need} (${fmt(labCost(l))} Bier)`);
    mark(it, d ? 'done' : r ? 'ok' : ok ? '' : 'locked');
  });
  SKILLS.forEach((k, i) => {
    const l = skill(k.id), c = k.cost[l], open = skillOpen(k), rdy = canLearn(k);
    css(nodes[i], 'node ' + (c === undefined ? 'done' : rdy ? 'ok' : !open ? 'locked' : l ? 'part' : ''));
    put(nodes[i].children[2], k.cost.length > 9 ? `Stufe ${l}` : `${l}/${k.cost.length}`); nodes[i].setAttribute('aria-pressed', String(k.id === picked));
  });
  BRANCHES.forEach(([id], i) => { trees[i].hidden = id !== branch; branchBtns[i].setAttribute('aria-pressed', String(id === branch)); branchBtns[i].lastElementChild.hidden = !SKILLS.some(k => k.b === id && canLearn(k)); });
  $('respec').hidden = !S.spent;
  links.forEach(p => p.classList.toggle('lit', skill(p.dataset.from) > 0));
  {
    const k = skillOf(picked), l = skill(k.id), c = k.cost[l], open = skillOpen(k);
    put($('tname'), k.name); put($('ttext'), k.text(Math.min(l + 1, k.cost.length)) + (open ? '' : `. Dafür brauchst du ${skillOf(k.req).name}.`));
    put($('learn'), c === undefined ? 'Voll' : `Lernen: ${pearls(c)}`); 
    $('learn').setAttribute('aria-disabled', String(c === undefined || !open || freePearls() < c));
  }
  const g = pearlGain();
  put($('pearlcount'), `${pearls(freePearls())} frei`);
  put($('pearlinfo'), `${fmt(S.pearls)} gefunden, das sind ${fmt(S.pearls * 10)} % mehr Bier`);
  put($('dive'), g ? `Abtauchen: +${fmt(g)}` : 'Abtauchen'); $('dive').setAttribute('aria-disabled', String(!g));
  put($('divenote'), g >= 20 ? '' : g ? `Die nächste Perle gibt es bei ${fmt(((g + 1) / pearlX()) ** 2.5 * PEARL)} Bier in diesem Tauchgang.` : `Ab 100 Tsd. Bier in einem Tauchgang findest du Perlen. Bisher: ${fmt(S.run)} Bier.`);
  put($('achinfo'), `${S.ach.length} von ${ACHS.length} geschafft, das sind ${S.ach.length * 2} % mehr Bier. Insgesamt gezapft: ${fmt(S.total)} Bier.`);
  achItems.forEach((li, i) => {
    const got = S.ach.includes(ACHS[i].id), cls = got ? 'got' : 'open'; if (li.className === cls) return;
    li.className = cls; li.children[0].innerHTML = got ? (ACHS[i].icon === 'a_light' ? MUG_SVG : ICONS[ACHS[i].icon]) : ICONS.lock; li.children[3].textContent = got ? 'Geschafft' : 'Noch offen';
  });
  renderWar(); renderLuck(); renderWorld();
  renderGuide(); measureArena();
  $('sound').setAttribute('aria-pressed', String(S.sound));
}

for (const [id, k] of [['morelist', 'list'], ['morelab', 'lab']]) $(id).onclick = () => { toggleMore(k); render(); };

/* Bedienung */
const still = matchMedia('(prefers-reduced-motion: reduce)');
let floats = [], sparks = [], motes = [], squeeze = 0, curtain = 0, flash = 0, W = 1, H = 1;
const HY = .56;
function burst(n, x = W / 2, y = H * HY, f = '#ffe08a'){
  if (still.matches) return;
  for (let k = 0; k < n; k++) { const a = Math.random() * TAU, p = 50 + Math.random() * (90 + n * 4); sparks.push({x, y, vx:Math.cos(a) * p, vy:Math.sin(a) * p, a:1, r:2 + Math.random() * 3, f:k % 3 ? f : '#ff9ec7'}); }
  if (sparks.length > 250) sparks.splice(0, sparks.length - 250);
}
function float(s, x, y, big){ floats.push({x, y, a:1, s, big}); if (floats.length > 24) floats.shift(); }
$('hero').addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault(); });
$('hero').onclick = e => {
  combo = Math.min(combo + 1, 50); lastTap = performance.now(); S.taps++; S.best = Math.max(S.best, Math.floor(combo));
  const lucky = Math.random() < .04 + skill('luck') * .03, v = tapValue() * boosted() * comboMult() * (lucky ? 10 : 1);
  earn(v); squeeze = 1; blip(Math.floor(combo / 5) + (S.taps % 3), .12); if (lucky) chime(10, 12, 14);
  const r = $('scene').getBoundingClientRect(), key = e.detail === 0;
  const x = key ? W / 2 : e.clientX - r.left, y = key ? H * HY - 40 : e.clientY - r.top;
  float('+' + fmt(v), x + (Math.random() - .5) * 50, y - 10, lucky); burst(lucky ? 40 : 7, x, y);
  render();
};
document.querySelectorAll('[name=qty]').forEach(r => { r.checked = r.value === '1'; r.onchange = () => { qty = r.value; render(); }; });
$('sound').onclick = () => { S.sound = !S.sound; blip(5); save(); render(); };
function restart(s){ wDrink = 'pils'; wSel = 0; wSpeed = 1; bubbles.forEach(dropBubble); bubbles = []; warView = Object.keys(s.crew).length ? warView : 'team'; s.sound = S.sound; S = s; boostUntil = combo = 0; if (fight) endFight(); hideEvent();
  clearInterval(reelTimer); wheelMove = null; spinning = false; $('luckmsg').textContent = ''; if (!still.matches) curtain = 1; save(); render(); }
$('dive').onclick = () => {
  const g = pearlGain();
  if (!g) return toast('Zapfe in diesem Tauchgang 100 Tsd. Bier, dann findest du eine Perle.', true);
  ask('Abtauchen?', `Du findest ${pearls(g)}. Jede bringt dauerhaft 10 % mehr Bier, und du kannst sie für Talente ausgeben. Bier, Stammgäste, Forschung und der Krug fangen dafür wieder bei null an.`, 'Abtauchen', () => {
    const n = {...S, light:0, run:0, own:KINDS.map(() => 0), tap:0, trades:0, lab:LAB.map(l => l.id).filter(has).slice(0, skill('memory') * 3), quest:null, pend:0, pearls:S.pearls + pearlGain(), dives:S.dives + 1};
    n.own[0] = skill('school') * 10; n.own[1] = skill('school') * 5;
    chime(9, 7, 4, 2, 0); restart(n); toast(`Du hast jetzt ${pearls(n.pearls)}.`);
  });
};
$('reset').onclick = () => ask('Wirklich neu anfangen?', 'Dein ganzer Spielstand wird gelöscht, auch Perlen, Talente, Kämpfer, bekehrte Meere und Erfolge. Das lässt sich nicht rückgängig machen.', 'Alles löschen', () => { restart(fresh()); toast('Neues Spiel gestartet.', true); });

/* Besuch: Freibierblase, Geschenkblase, Hai */
const EV = {
  gold: {size:104, label:'Freibierblase fangen: fünffaches Bier für kurze Zeit', say:'Eine Freibierblase! Schnell antippen.'},
  gift: {size:104, label:'Geschenkblase öffnen', say:'Eine Geschenkblase treibt vorbei!'},
  shark:{size:190, label:'Hai vertreiben, 8-mal antippen', say:'Ein Hai will an dein Bier! Tippe ihn 8-mal an.'},
};
let ev = null, evAt = Date.now() + 40e3, evCtx = $('event').firstElementChild.getContext('2d');
function hideEvent(){
  if (document.activeElement === $('event') && !$('hero').hidden) $('hero').focus();
  $('event').hidden = true; ev = null; evAt = Date.now() + 45e3 + Math.random() * 50e3;
}
function showEvent(type){
  const b = $('event'), e = EV[type], size = e.size * (W < 500 ? .75 : 1), left = Math.random() < .5;
  ev = {type, hp:8, hurt:0, size, end:Date.now() + (type === 'shark' ? 22e3 : 15e3)};
  const cv = b.firstElementChild; cv.width = cv.height = size * 2;
  Object.assign(b.style, {width:size + 'px', height:size + 'px', left:Math.max(4, (left ? W * .16 : W * .84) - size / 2) + 'px', top:H * (.42 + Math.random() * .16) + 'px'});
  b.setAttribute('aria-label', e.label); b.hidden = false; toast(e.say, true); blip(9, .4);
}
function eventTick(){
  const now = Date.now(); if (fight || worldOn() || !active()) return;
  if (ev && ev.type !== 'shark' && skill('net') && now > ev.end - 13e3) return $('event').onclick();
  if (ev) { if (now > ev.end) { if (ev.type === 'shark') toast('Der Hai ist weitergeschwommen.'); hideEvent(); } }
  else if (now > evAt && !document.hidden && !$('dlg').open) { const r = Math.random(); showEvent(r < .45 ? 'gold' : r < .7 ? 'gift' : 'shark'); }
}
$('event').onclick = () => {
  if (!ev) return;
  const x = $('event').offsetLeft + ev.size / 2, y = $('event').offsetTop + ev.size / 2;
  if (ev.type === 'shark' && --ev.hp > 0) { ev.hurt = 1; blip(10 - ev.hp, .12); burst(8, x, y); $('event').setAttribute('aria-label', `Hai vertreiben, noch ${ev.hp}-mal antippen`); return; }
  if (ev.type === 'gold') { const s = 20 + skill('bubble') * 10; boostUntil = Date.now() + s * 1000; S.bubbles++; toast(`Freibier! ${s} Sekunden lang fünffaches Bier.`, true); }
  else {
    const p = (ev.type === 'shark' ? Math.max(income() * 240, tapValue() * 40) : Math.max(income() * 150, tapValue() * 25)) * (1 + skill('sharky') * .5);
    earn(p); float('+' + fmt(p), x, y, true); if (ev.type === 'shark') S.sharks++; else S.bubbles++;
    toast(ev.type === 'shark' ? `Hai vertrieben! Er lässt ${fmt(p)} Bier fallen.` : `In der Blase waren ${fmt(p)} Bier.`, true);
  }
  burst(60, x, y); chime(5, 7, 9, 12); hideEvent(); save(); render();
};

/* Szene */
const cv = $('sea'), cx = cv.getContext('2d');
const rnd = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
function resize(){
  const d = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth || 1; H = cv.clientHeight || 1;
  cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0); SCENE.resize(W, H, d);
  const s = Math.min(W, H) * .44; Object.assign($('hero').style, {width:s + 'px', height:s + 'px', left:'50%', top:HY * 100 + '%'}); measureArena(); measureMap();
}
new ResizeObserver(resize).observe($('scene'));
let last = performance.now(), T = 20, moteAt = 0;
const dot = (c, x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
const MUG = new Path2D('M-9 -8H9L8 12Q8 14 6 14H-6Q-8 14 -8 12Z'), GRIP = new Path2D('M9 -4Q18 -5 17 3Q16 9 8.500 9');
function drawMug(c, fill = 1){
  c.save(); c.lineCap = 'round'; c.lineWidth = 3.4; c.strokeStyle = '#d9efff'; c.stroke(GRIP);
  c.fillStyle = '#ffffff50'; c.fill(MUG);
  c.save(); c.clip(MUG); const g = c.createLinearGradient(-9, 0, 9, 0); g.addColorStop(0, '#ffd257'); g.addColorStop(.5, '#f7a823'); g.addColorStop(1, '#d9820f');
  c.fillStyle = g; c.fillRect(-10, 14 - 22 * fill, 20, 24); c.fillStyle = '#ffffff80'; c.fillRect(-6, -6, 2.6, 17); c.fillStyle = '#ffffff40'; c.fillRect(1, -6, 2, 17); c.restore();
  c.fillStyle = '#fff6dc'; for (const [x, y, q] of [[-7, -9, 4.500], [-1, -11, 5.500], [6, -9, 4.800], [9, -6, 2.600]]) dot(c, x, y, q);
  c.restore();
}
/* Qualle mit Krug: beim Antippen hebt sie ihn zum Mund, der Pegel färbt ihre Nase */
function drawBoozer(c, sq, level){
  CREATURES.jelly(c, T, {squeeze:sq, level:S.tap, combo:level});
  c.fillStyle = `rgba(255,72,72,${.35 + level * .5})`; dot(c, 0, -5, 5 + level * 3); c.fillStyle = '#ffffffa0'; dot(c, -2, -8, 1.6);
  const z = 1.25 + Math.min(S.tap, 12) * .06, x = 58 - sq * 26, y = 22 - sq * 20 + Math.sin(T * 1.6) * 3;
  c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = '#ffb4d2'; c.beginPath(); c.moveTo(36, 8); c.quadraticCurveTo(48, 40, x + 14 * z, y + 4); c.stroke();
  c.save(); c.translate(x, y); c.rotate(-sq * .7 + Math.sin(T * 1.3) * .08); c.scale(z, z); drawMug(c, 1 - sq * .35); c.restore();
}
let hicAt = 0;
function drawSwarm(c, now, dt, u){
  const seen = [];
  for (let i = KINDS.length - 1; i >= 0; i--) {
    const k = KINDS[i], n = Math.min(S.own[i], k.show);
    for (let j = 0; j < n; j++) {
      const q = i * 100 + j * 7, dir = rnd(q) < .5 ? -1 : 1, s = k.s * u * (.85 + rnd(q + 1) * .35), m = 42 * s + 10, L = W + 2 * m;
      let x = (rnd(q + 2) * L + dir * T * k.v * (.7 + rnd(q + 3) * .6)) % L; if (x < 0) x += L; x -= m;
      const y = H * (k.y[0] + (k.y[1] - k.y[0]) * rnd(q + 4)) + Math.sin(T * .7 + q) * 9 + Math.sin(T * 1.9 + q * 3) * 5;
      c.save(); c.translate(x, y); c.rotate(Math.sin(T * 1.3 + q) * .2 + Math.sin(T * .5 + q * 2) * .1); c.scale(dir * s, s); CREATURES.draw[i](c, T + j);
      if (i && j % 2 === 0) { const z = .62 / Math.max(1, k.s * .7); c.translate(27, 11); c.scale(dir * z, z); drawMug(c); }
      c.restore();
      if (x > 0 && x < W) seen.push([x, y]);
    }
  }

  const hy = H * HY + Math.sin(T * 1.1) * 7, js = Math.min(W, H) * .44 / 170;
  if (!still.matches && seen.length && now > moteAt) {
    moteAt = now + Math.max(90, 700 / Math.sqrt(seen.length)); const [x, y] = seen[Math.floor(Math.random() * seen.length)];
    motes.push({x, y, p:0, b:(Math.random() - .5) * 140});
  }
  motes = motes.filter(o => (o.p += dt / 1.5) < 1);
  c.fillStyle = '#ffc64a';
  for (const o of motes) {
    const e = o.p * o.p, side = Math.sin(o.p * Math.PI) * o.b, x = o.x + (W / 2 - o.x) * e + side, y = o.y + (hy - o.y) * e - Math.abs(side) * .4;
    c.globalAlpha = .28; dot(c, x, y, 7); c.globalAlpha = .95; dot(c, x, y, 2.6);
  }
  c.globalAlpha = 1;
  c.save(); c.translate(W / 2, hy); c.rotate(Math.sin(T * 1.2) * (.04 + combo * .003)); c.scale(js, js); drawBoozer(c, squeeze, combo / 50); c.restore();
  if (now > hicAt) { if (hicAt && S.total > 100) { const [x, y] = seen.length && Math.random() < .6 ? seen[Math.floor(Math.random() * seen.length)] : [W / 2 + 60, hy - 50]; float(['Hicks!', 'Prost!', 'Noch eins!', 'Hicks!'][Math.floor(Math.random() * 4)], x, y); } hicAt = now + 5e3 + Math.random() * 6e3; }
  if (combo >= 5) {
    const R = Math.min(W, H) * .25; c.lineCap = 'round'; c.lineWidth = 6; c.strokeStyle = '#06122880'; c.beginPath(); c.arc(W / 2, H * HY, R, 0, TAU); c.stroke();
    c.strokeStyle = combo >= 50 ? '#ffe08a' : '#ff9ec7'; c.beginPath(); c.arc(W / 2, H * HY, R, -TAU / 4, -TAU / 4 + TAU * combo / 50); c.stroke();
  }
}
function frame(now){
  requestAnimationFrame(frame);
  const dt = Math.min(.05, Math.max(0, (now - last) / 1000)), c = cx, u = Math.min(1, Math.max(.55, Math.min(W, H) / 720)); last = now;
  if (!still.matches) T += dt;
  mix = Math.min(1, mix + dt / 3);
  if (now - lastTap > 1300 + skill('crab') * 1000) combo = Math.max(0, combo - dt * 25);
  squeeze = still.matches ? 0 : Math.max(0, squeeze - dt * 5);
  if (worldOn()) drawWorld(c, dt);
  else {
    SCENE.back(c, T, zone, prevZone, mix);
    if (fight) drawFight(c, dt); else drawSwarm(c, now, dt, u);
    if (!fight) SCENE.front(c, T, zone, prevZone, mix);
  }
  sparks = sparks.filter(p => (p.a -= dt * 1.5) > 0);
  for (const p of sparks) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; c.globalAlpha = p.a; c.fillStyle = p.f; dot(c, p.x, p.y, p.r); }
  floats = floats.filter(f => (f.a -= dt * (f.big ? .55 : .9)) > 0);
  c.textAlign = 'center'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#061228'; c.fillStyle = '#ffe08a';
  const text = (s, x, y, px) => { c.font = `800 ${px}px ui-rounded, system-ui, sans-serif`; x = Math.min(W - 60, Math.max(60, x)); c.strokeText(s, x, y); c.fillText(s, x, y); };
  for (const f of floats) { if (!still.matches) f.y -= 65 * dt; c.globalAlpha = Math.min(1, f.a * 2); text(f.s, f.x, f.y, f.big ? 38 : 23); }
  c.globalAlpha = 1;
  if (combo >= 5 && !fight && !worldOn()) text(`Pegel ×${nf(comboMult(), 1)}`, W / 2, H * HY + Math.min(W, H) * .25 + 26, 20);
  if (flash > 0) { flash = Math.max(0, flash - dt * 2.2); c.globalAlpha = flash * .55; c.fillStyle = '#fff3c4'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  if (curtain > 0) {
    curtain = Math.max(0, curtain - dt / 1.6);
    for (let k = 0; k < 90; k++) {
      const x = rnd(k) * W, y = H * (1.25 - (1 - curtain) * 1.9 + rnd(k + 200) * .5), r = 14 + rnd(k + 300) * 46;
      c.fillStyle = '#a8ecff55'; dot(c, x, y, r); c.fillStyle = '#ffffffb0'; dot(c, x - r * .35, y - r * .35, r * .16);
    }
  }
  drawWheel(dt);
  if (ev) {
    const e = evCtx, s = ev.size * 2; ev.hurt = Math.max(0, ev.hurt - dt * 4);
    e.setTransform(1, 0, 0, 1, 0, 0); e.clearRect(0, 0, s, s); e.translate(s / 2, s / 2);
    const z = ev.type === 'shark' ? s / 136 : s / 72; e.scale($('event').offsetLeft > W / 2 && ev.type === 'shark' ? -z : z, z); CREATURES[ev.type](e, T, ev.hurt);
  }
}

openTabs(true); initGuide(); initWar(); initWorld(); advance(true); render(); save(); resize(); requestAnimationFrame(frame);
setInterval(() => { if (idle) return; advance(); autoWar(); eventTick(); worldTick(); render(); }, 200);
setInterval(save, 5000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
/* Der zuletzt geöffnete Tab spielt, ältere Tabs pausieren. Sonst würden sie sich gegenseitig den Spielstand überschreiben. */
const TAB = KEY + '-tab';
addEventListener('storage', e => {
  if (e.key !== TAB || idle) return;
  idle = true; if (fight) endFight(); if ($('dlg').open) $('dlg').close(); // close-Ereignis kommt verzögert
  setTimeout(() => { ask('Pause', 'Das Spiel läuft in einem anderen Tab weiter.', 'Hier weiterspielen');
  $('dlg').addEventListener('close', () => location.reload()); }, 50);
});
try { localStorage.setItem(TAB, Date.now() + '-' + Math.random()); } catch {}
