'use strict';
/* Kampfmodus: Daten, Regeln, Ablauf, Oberfläche. Wird vor game.js geladen und nutzt dessen Helfer erst zur Laufzeit. */
const TYPES = {
  s:{name:'Schaum',  beats:'f', col:'#8fd3ff'},
  h:{name:'Hopfen',  beats:'s', col:'#b6e05a'},
  f:{name:'Schnaps', beats:'h', col:'#ff9b70'},
  n:{name:'Neutral', beats:'',  col:'#d9e4f2'},
};
/* p Stärke, a Trefferchance, c Kraftkosten, x Zusatzwirkung */
const MOVES = {
  nuss:   {name:'Kopfnuss',      t:'n', p:42, a:1,   c:0},
  doppel: {name:'Doppelschluck', t:'n', p:34, a:.95, c:1, x:'twice'},
  konter: {name:'Konter',        t:'n', p:50, a:1,   c:1, x:'counter'},
  spritz: {name:'Spritzer',      t:'s', p:44, a:1,   c:0},
  welle:  {name:'Schaumwelle',   t:'s', p:82, a:.95, c:2},
  tsunami:{name:'Biertsunami',   t:'s', p:135,a:.85, c:4},
  ranke:  {name:'Rankenhieb',    t:'h', p:44, a:1,   c:0},
  sturm:  {name:'Hopfensturm',   t:'h', p:82, a:.95, c:2},
  saat:   {name:'Bittersaat',    t:'h', p:52, a:1,   c:2, x:'drain'},
  lawine: {name:'Hopfenlawine',  t:'h', p:135,a:.85, c:4},
  glut:   {name:'Glutbiss',      t:'f', p:44, a:1,   c:0},
  feuer:  {name:'Feuerwasser',   t:'f', p:82, a:.95, c:2},
  flamb:  {name:'Flambieren',    t:'f', p:40, a:.95, c:1, x:'burn'},
  atem:   {name:'Drachenatem',   t:'f', p:135,a:.85, c:4},
  nick:   {name:'Nickerchen',    t:'n', p:0,  a:1,   c:2, x:'heal'},
  krone:  {name:'Schaumkrone',   t:'s', p:0,  a:1,   c:1, x:'shield'},
  prost:  {name:'Zuprosten',     t:'n', p:0,  a:.9,  c:1, x:'drunk'},
  lachen: {name:'Auslachen',     t:'n', p:0,  a:1,   c:1, x:'weak'},
  feuern: {name:'Anfeuern',      t:'n', p:0,  a:1,   c:1, x:'strong'},
  super_s:{name:'Fassdusche',    t:'s', p:150,a:1,   c:0, x:'super'},
  super_h:{name:'Hopfenernte',   t:'h', p:150,a:1,   c:0, x:'super'},
  super_f:{name:'Flammenrunde',  t:'f', p:150,a:1,   c:0, x:'super'},
};
const SUPER = {s:'schützt dein ganzes Team', h:'heilt dein ganzes Team', f:'setzt den Gegner in Brand und stärkt dich'};
/* Kombo: Diese Attackenart verbraucht diese Wirkung beim Ziel und trifft dafür härter */
const COMBO = {s:'burn', h:'drunk', f:'weak'};
const WHAT = {
  twice:() => 'trifft zweimal', counter:() => 'doppelt so stark nach einem Treffer in derselben Runde', drain:() => 'heilt um den halben Schaden',
  burn:() => 'lässt den Gegner 3 Runden brennen', heal:r => `heilt ${30 + r * 5} % der Ausdauer`, shield:r => `senkt Schaden 3 Runden lang um ${35 + r * 5} %`,
  drunk:r => `macht den Gegner ${2 + Math.ceil(r / 2)} Runden betrunken: 40 % seiner Aktionen gehen daneben`, weak:r => `senkt gegnerischen Schaden 3 Runden lang um ${25 + r * 5} %`, strong:r => `erhöht den eigenen Schaden 3 Runden lang um ${30 + r * 10} %`,
};
/* Reihenfolge wie KINDS und CREATURES.draw. moves: die ersten zwei kann das Tier sofort. */
const CREW = [
  {t:'h', hp:74,  atk:17, spd:9, price:15,  moves:['ranke', 'prost', 'sturm', 'doppel', 'saat', 'feuern'],   say:'Flink, klein und ständig am Zuprosten'},
  {t:'h', hp:88,  atk:17, spd:7, price:30,  moves:['ranke', 'sturm', 'nick', 'flamb', 'lachen', 'lawine'],   say:'Ausgewogen, kann sich selbst heilen'},
  {t:'s', hp:102, atk:16, spd:4, price:30,  moves:['spritz', 'welle', 'krone', 'konter', 'ranke', 'tsunami'], say:'Zäh und stark im Kontern'},
  {t:'s', hp:98,  atk:18, spd:6, price:60,  moves:['spritz', 'doppel', 'welle', 'lachen', 'feuer', 'tsunami'], say:'Acht Arme, viele Tricks'},
  {t:'f', hp:88,  atk:19, spd:6, price:30,  moves:['glut', 'feuer', 'prost', 'flamb', 'sturm', 'atem'],      say:'Hart im Austeilen, blendet den Gegner'},
  {t:'h', hp:136, atk:16, spd:2, price:100, moves:['ranke', 'krone', 'saat', 'konter', 'nick', 'lawine'],    say:'Kaum kleinzukriegen'},
  {t:'s', hp:150, atk:17, spd:3, price:160, moves:['spritz', 'welle', 'nick', 'nuss', 'feuern', 'tsunami'],  say:'Riesige Ausdauer, singt sich gesund'},
  {t:'f', hp:104, atk:21, spd:10, price:220, moves:['glut', 'doppel', 'feuer', 'welle', 'lachen', 'atem'],   say:'Schneller als alle anderen'},
  {t:'f', hp:124, atk:23, spd:7, price:350, moves:['glut', 'flamb', 'feuer', 'feuern', 'sturm', 'atem'],     say:'Feuerspucker mit Durst'},
  {t:'h', hp:112, atk:20, spd:6, price:45,  moves:['ranke', 'nick', 'saat', 'krone', 'prost', 'lawine'],     say:'Heilt schneller, als du zuschlagen kannst'},
  {t:'f', hp:92,  atk:22, spd:11, price:55, moves:['glut', 'doppel', 'lachen', 'flamb', 'welle', 'atem'],    say:'Ein Partyhut und keine Angst'},
  {t:'s', hp:118, atk:20, spd:7, price:80,  moves:['spritz', 'konter', 'nick', 'welle', 'sturm', 'tsunami'], say:'Schlägt mit der Muschel zurück'},
  {t:'s', hp:114, atk:23, spd:12, price:130, moves:['spritz', 'feuern', 'welle', 'doppel', 'lachen', 'tsunami'], say:'Schnell, laut und immer gut gelaunt'},
  {t:'f', hp:168, atk:20, spd:2, price:190, moves:['glut', 'krone', 'feuer', 'konter', 'nick', 'atem'],      say:'Ein Fels mit Schnurrbart'},
  {t:'h', hp:130, atk:24, spd:8, price:260, moves:['ranke', 'sturm', 'feuern', 'saat', 'feuer', 'lawine'],   say:'Spießt erst Brezeln auf, dann Gegner'},
  {t:'s', hp:140, atk:26, spd:8, price:330, moves:['spritz', 'nuss', 'welle', 'lachen', 'glut', 'tsunami'],  say:'Mit dem Kopf durch jede Wand'},
  {t:'h', hp:190, atk:23, spd:4, price:450, moves:['ranke', 'prost', 'sturm', 'nick', 'krone', 'lawine'],    say:'Kaum jemand hat Nessie je verlieren sehen'},
  {t:'f', hp:180, atk:28, spd:9, price:700, moves:['glut', 'feuern', 'feuer', 'flamb', 'tsunami', 'atem'],   say:'Die Legende der Tiefe'},
];
const STARTERS = [1, 2, 4], LEARN = [0, 0, 12, 20, 30, 45], RANK_MAX = 5, LV_MAX = 200;
const GEAR = {
  kette:  {name:'Kronkorkenkette', text:'15 % mehr Schaden'},
  deckel: {name:'Bierdeckel',      text:'20 % mehr Ausdauer'},
  flosse: {name:'Taucherflossen',  text:'+4 Tempo'},
  kanne:  {name:'Thermoskanne',    text:'startet mit 2 Kraft mehr'},
  auge:   {name:'Glasauge',        text:'15 % mehr Volltreffer'},
  ring:   {name:'Rettungsring',    text:'übersteht einmal pro Kampf einen K.-o.-Schlag'},
};
const GEAR_PRICE = 80;
const SNACKS = {
  brezel:  {name:'Brezel',   price:6, text:'heilt 45 % der Ausdauer'},
  espresso:{name:'Espresso', price:6, text:'gibt 3 Kraft und macht nüchtern'},
  rollmops:{name:'Rollmops', price:8, text:'entfernt alles Schlechte und stärkt 3 Runden'},
};
const FOE_T = ['f', 'h', 's', 'f', 's', 'h', 's', 'f'];
const FOE_MOVES = {s:['spritz', 'welle', 'krone', 'tsunami'], h:['ranke', 'sturm', 'saat', 'lawine'], f:['glut', 'feuer', 'flamb', 'atem']};
const TRICKS = ['prost', 'lachen', 'feuern', 'doppel'];

/* Spielstand */
const crewFresh = () => ({caps:0, trades:0, team:[], crew:{}, gear:[], snacks:{brezel:2, espresso:1, rollmops:0}});
function crewParse(s, d, int){
  s.caps = int(d.caps); s.trades = int(d.trades, 500);
  for (const k in SNACKS) if (d.snacks) s.snacks[k] = int(d.snacks[k], 999);
  if (Array.isArray(d.gear)) s.gear = Object.keys(GEAR).filter(g => d.gear.includes(g));
  const worn = new Set();
  CREW.forEach((c, i) => {
    const o = d.crew?.[i]; if (!o || typeof o !== 'object') return;
    const u = {lv:Math.max(1, int(o.lv, LV_MAX)), xp:int(o.xp), rk:c.moves.map((_, k) => Math.max(k < 2 ? 1 : 0, int(o.rk?.[k], RANK_MAX))), pt:[0, 1, 2].map(k => int(o.pt?.[k], LV_MAX)), use:[], gear:null};
    if (u.pt[0] + u.pt[1] + u.pt[2] > u.lv - 1) u.pt = [0, 0, 0];
    if (Array.isArray(o.use)) u.use = [...new Set(o.use)].filter(k => Number.isInteger(k) && u.rk[k] > 0).slice(0, 4);
    if (!u.use.length) u.use = [0, 1];
    if (s.gear.includes(o.gear) && !worn.has(o.gear)) { u.gear = o.gear; worn.add(o.gear); }
    s.crew[i] = u;
  });
  if (Array.isArray(d.team)) s.team = [...new Set(d.team)].filter(i => Number.isInteger(i) && s.crew[i]).slice(0, 3 + (s.skills.four || 0));
  if (!s.team.length) s.team = Object.keys(s.crew).slice(0, 3).map(Number);
}

/* Regeln */
const xpNeed = lv => Math.round(18 + lv * 14 + lv * lv * .75), grow = lv => 1 + (lv - 1) * .09;
const teamMax = () => 3 + skill('four');
const freePts = u => u.lv - 1 - u.pt[0] - u.pt[1] - u.pt[2];
const eff = (t, d) => TYPES[t].beats === d ? 1.6 : TYPES[d].beats === t ? .65 : 1;
function myUnit(i){
  const c = CREW[i], u = S.crew[i], g = u.gear, hp = Math.round(c.hp * grow(u.lv) * (1 + u.pt[1] * .035) * (1 + skill('armor') * .1) * (g === 'deckel' ? 1.2 : 1));
  return {i, me:true, name:KINDS[i].name, t:c.t, lv:u.lv, max:hp, hp, atk:c.atk * grow(u.lv) * (1 + u.pt[0] * .03) * (1 + skill('claws') * .1) * (g === 'kette' ? 1.15 : 1),
    spd:c.spd + u.pt[2] * .6 + (g === 'flosse' ? 4 : 0), en:(g === 'kanne' ? 3 : 1) + skill('preheat'), cb:1.5 + skill('mixer') * .15, crit:.07 + skill('eye') * .04 + (g === 'auge' ? .15 : 0), ring:g === 'ring', moves:u.use.map(k => ({id:c.moves[k], r:u.rk[k]})), fx:{}, draw:CREATURES.draw[i]};
}
function foeUnit(k, lv, boss){
  const g = (1 + (lv - 1) * .118) * Math.min(1, .58 + lv * .09), r = 1 + Math.min(4, Math.floor(lv / 9)), hp = Math.round((boss ? 185 : 108) * g), t = FOE_T[k];
  const ids = FOE_MOVES[t].slice(0, lv < 3 ? 2 : lv < 8 ? 3 : 4); if (lv >= 4) ids.push(TRICKS[(k + lv) % 4]);
  return {k, name:FOES[k].name, t, lv, max:hp, hp, atk:(boss ? 15.5 : 13) * g, spd:3 + k % 5 + lv * .14, en:1, crit:.05, moves:ids.map(id => ({id, r})), fx:{}, draw:FOES[k].draw, boss};
}
const isBoss = n => n % 5 === 0;
/* Drei Angebote je Stufe, fest aus der Stufe berechnet, damit Neuladen nichts ändert */
function offers(n){
  const lv = 1 + Math.floor((n - 1) * .9), extra = d => Array.from({length:n >= 22 ? 2 : n >= 8 ? 1 : 0}, (_, j) => [(n * 5 + d * 2 + j * 3 + 1) % 6, Math.max(1, lv - 2)]);
  if (isBoss(n)) return [{kind:'boss', title:'Boss', foes:[...extra(0).slice(0, 1), [6 + (n / 5 + 1) % 2, lv]], caps:30 + n * 2, note:'Glücksbringer als Beute'}];
  const b = (n * 2) % 6;
  return [
    {kind:'normal', title:'Stammtisch', foes:[...extra(0), [b, lv]], caps:12 + n, note:''},
    {kind:'loot', title:'Vorratskammer', foes:[...extra(1), [(b + 1) % 6, lv + 1]], caps:8 + Math.ceil(n / 2), note:'2 Snacks als Beute'},
    {kind:'elite', title:'Harte Kerle', foes:[...extra(2), [(b + 2) % 6, lv + 3 + Math.floor(lv / 4)]], caps:26 + n * 2, note:'40 % mehr Erfahrung'},
  ];
}
/* Gewinnchance: 40 schnelle Probekämpfe mit den echten Regeln, gemerkt bis sich Team oder Gegner ändern */
const superMove = u => ({id:'super_' + u.t, r:Math.max(...u.moves.map(m => m.r))});
/* Stimmung 0 bis 100: Treffer, Kombos und Einstecken füllen sie, bei 100 gibt es die Runde aufs Haus */
const moodGain = (r, mine) => (!mine ? r.dmg ? 8 : 0 : r.miss ? 0 : r.dmg ? 12 + (r.e > 1 ? 8 : 0) + (r.crit ? 10 : 0) + (r.combo ? 15 : 0) : 8) * (1 + skill('mood') * .2);
/* Bosse drehen bei halber Ausdauer einmal auf */
function rage(u){
  if (!u.boss || u.raged || u.hp <= 0 || u.hp > u.max / 2) return false;
  u.raged = true; u.en = Math.min(6, u.en + 3); u.fx.drunk = u.fx.weak = 0; u.fx.strong = 3; u.fx.strongBy = .3; return true;
}
function trial(o){
  const mine = S.team.map(myUnit), foes = o.foes.map(([k, lv]) => foeUnit(k, lv, o.kind === 'boss' && k >= 6)); let a = 0, b = 0, mood = 0;
  for (let n = 0; n < 120; n++) {
    const m = mine[a], f = foes[b], sup = mood >= 100, pm = sup ? superMove(m) : think(m, f), pf = think(f, m, true);
    const go = (x, y, p) => { if (x.hp <= 0 || y.hp <= 0) return; if (p) { if (x.me && sup) mood = 0; mood += moodGain(strike(x, y, p, mine), x.me); } else if (x.me) { x.guard = true; x.en++; } };
    if (m.spd >= f.spd) { go(m, f, pm); go(f, m, pf); } else { go(f, m, pf); go(m, f, pm); }
    settleRound(m); settleRound(f); rage(f);
    if (f.hp <= 0 && ++b >= foes.length) return 1;
    if (m.hp <= 0 && (a = mine.findIndex(u => u.hp > 0)) < 0) return 0;
  }
  return 0;
}
const odds = new Map();
function chance(o){
  if (!S.team.length) return 0;
  const key = JSON.stringify([o.kind === 'boss', o.foes, S.team.map(i => { const u = S.crew[i]; return [i, u.lv, u.pt, u.rk, u.use, u.gear]; }), S.spent]);
  if (!odds.has(key)) { if (odds.size > 80) odds.clear(); let w = 0; for (let k = 0; k < 40; k++) w += trial(o); odds.set(key, w / 40); }
  return odds.get(key);
}
const chanceText = r => !S.team.length ? 'Hol dir zuerst ein Tier' : `${r > .9 ? 'Leichtes Spiel' : r > .65 ? 'Gute Chancen' : r > .35 ? 'Ausgeglichen' : r > .1 ? 'Riskant' : 'Sehr gefährlich'}, ${r > .97 ? 'über 95' : r < .05 ? 'unter 5' : `etwa ${Math.round(r * 20) * 5}`} %`;
const beerPrize = () => Math.max(income() * 90, tapValue() * 20, 100) * (1 + skill('loot') * .5);
const bossPearls = n => 1 + Math.floor(n / 10);

const comboOn = (M, d) => M.p > 0 && !!d.fx[COMBO[M.t]];
/* Erwarteter Schaden ohne Zufall; auch für Vorschau und Gegnerplanung */
function expect(a, d, m){
  const M = MOVES[m.id]; if (!M.p) return 0; const hit = comboOn(M, d) ? a.cb || 1.5 : 1;
  return M.p * a.atk / 42 * hit * eff(M.t, d.t) * (1 + (m.r - 1) * .12) * (M.x === 'twice' ? 2 : 1) * (M.x === 'counter' && a.wasHit ? 2 : 1) * (a.fx.strong ? 1 + a.fx.strongBy : 1) * (a.fx.weak ? 1 - a.fx.weakBy : 1) * (d.fx.shield ? 1 - d.fx.shieldBy : 1) * (d.guard ? .4 : 1);
}
function think(a, d, wild){
  const can = a.moves.filter(m => MOVES[m.id].c <= a.en); if (!can.length) return null;
  const score = m => {
    const M = MOVES[m.id], e = expect(a, d, m) * M.a;
    if (M.p) return Math.min(e, d.hp * 1.1) * (M.x === 'drain' ? 1.25 : 1) + (M.x === 'burn' && !d.fx.burn ? d.max * .16 : 0) - M.c * a.atk * .13;
    if (M.x === 'heal') return a.hp < a.max * .45 ? a.max * .4 : 0;
    if (M.x === 'drunk') return d.fx.drunk ? 0 : d.atk * 1.5;
    if (M.x === 'shield' || M.x === 'weak') return (M.x === 'shield' ? a : d).fx[M.x] ? 0 : d.atk * 1.15;
    return a.fx.strong || d.hp < d.max * .4 ? 0 : a.atk * 1.2;
  };
  const list = can.map(m => [score(m) * (wild ? .55 + Math.random() * .9 : 1), m]).sort((x, y) => y[0] - x[0]);
  // Manchmal spart der Gegner auf seinen großen Schlag
  const big = a.moves.find(m => MOVES[m.id].c === 4); if (wild && big && a.en === 3 && Math.random() < .5) return can.find(m => !MOVES[m.id].c) || list[0][1];
  return list[0][1];
}
/* Führt eine Attacke aus und liefert, was passiert ist */
function strike(a, d, m, team = [a]){
  const M = MOVES[m.id], out = {M, dmg:0, notes:[]}; a.en -= M.c;
  if (a.fx.drunk && Math.random() < .4) { out.miss = 'drunk'; return out; }
  if (Math.random() > M.a) { out.miss = 'miss'; return out; }
  if (M.p) {
    out.e = eff(M.t, d.t); out.combo = comboOn(M, d); out.crit = Math.random() < a.crit;
    let v = Math.max(1, Math.round(expect(a, d, m) * (.9 + Math.random() * .2) * (out.crit ? 1.6 : 1)));
    if (v >= d.hp && d.ring) { v = Math.max(0, d.hp - 1); d.ring = false; out.notes.push(`Der Rettungsring hält ${d.name} im Kampf.`); }
    d.hp = Math.max(0, d.hp - v); d.wasHit = true; out.dmg = v;
    if (out.combo) d.fx[COMBO[M.t]] = 0;
    if (M.x === 'super') for (const u of team) if (u.hp > 0) { if (M.t === 's') { u.fx.shield = 3; u.fx.shieldBy = .45; } if (M.t === 'h') u.hp = Math.min(u.max, u.hp + Math.round(u.max * .35)); }
    if (m.id === 'super_f') { if (d.hp) d.fx.burn = 4; a.fx.strong = 3; a.fx.strongBy = .4; }
    if (M.x === 'drain') a.hp = Math.min(a.max, a.hp + Math.round(v / 2));
    if (M.x === 'burn' && d.hp) d.fx.burn = 3;
  } else if (M.x === 'heal') { const h = Math.min(a.max - a.hp, Math.round(a.max * (.3 + m.r * .05))); a.hp += h; out.heal = h; }
  else if (M.x === 'shield') { a.fx.shield = 3; a.fx.shieldBy = .35 + m.r * .05; }
  else if (M.x === 'strong') { a.fx.strong = 3; a.fx.strongBy = .3 + m.r * .1; }
  else if (M.x === 'weak') { d.fx.weak = 3; d.fx.weakBy = .25 + m.r * .05; }
  else if (M.x === 'drunk') d.fx.drunk = 2 + Math.ceil(m.r / 2);
  return out;
}
/* Rundenende: Brand, ablaufende Wirkungen, Kraft */
function settleRound(u){
  let burn = 0; if (u.hp <= 0) return 0;
  if (u.fx.burn) { burn = Math.min(u.hp, Math.round(u.max * .07)); u.hp -= burn; }
  for (const k of ['burn', 'drunk', 'weak', 'strong', 'shield']) if (u.fx[k]) u.fx[k]--;
  u.en = Math.min(6, u.en + 1); u.guard = u.wasHit = false; return burn;
}
function useSnack(u, id){
  if (id === 'brezel') u.hp = Math.min(u.max, u.hp + Math.round(u.max * .45));
  if (id === 'espresso') { u.en = Math.min(6, u.en + 3); u.fx.drunk = 0; }
  if (id === 'rollmops') { u.fx.burn = u.fx.drunk = u.fx.weak = 0; u.fx.strong = 3; u.fx.strongBy = .4; }
}
function gainXp(i, xp){
  const u = S.crew[i], from = u.lv; u.xp += Math.round(xp);
  while (u.lv < LV_MAX && u.xp >= xpNeed(u.lv)) { u.xp -= xpNeed(u.lv); u.lv++; }
  return u.lv - from;
}
const foeXp = (o, won) => o.foes.reduce((a, [, lv]) => a + 18 + lv * 12, 0) * (o.kind === 'elite' ? 1.4 : 1) * (won ? 1 : .35) * (1 + skill('camp') * .2);
/* Beute und Erfahrung; seen = Tiere, die im Kampf standen */
function reward(o, won, seen, practice){
  const world = o.kind === 'guard';
  const ups = [], lines = [];
  for (const i of S.team) { const up = gainXp(i, foeXp(o, won) * (seen.includes(i) ? 1 : .7) * (practice ? .6 : 1)); if (up) ups.push(`${KINDS[i].name} ist jetzt Level ${S.crew[i].lv}`); }
  const caps = Math.round((!won ? 4 : practice ? o.caps / 3 : o.caps) * (1 + skill('corks') * .2)); S.caps += caps; lines.push(`${caps} Kronkorken`);
  if (world) { const t = worldFought(o, won); if (t) lines.push(t); }
  if (won && !practice && !world) {
    const beer = beerPrize(); earn(beer); lines.push(`${fmt(beer)} Bier`);
    if (o.kind === 'boss') {
      const p = bossPearls(S.stage); S.pearls += p; lines.push(pearls(p));
      const rest = Object.keys(GEAR).filter(g => !S.gear.includes(g)); if (rest.length) { const g = rest[Math.floor(Math.random() * rest.length)]; S.gear.push(g); lines.push(GEAR[g].name); } else { S.caps += 40; lines.push('40 Kronkorken extra'); }
    }
    if (o.kind === 'loot') for (let k = 0; k < 2; k++) { const id = Object.keys(SNACKS)[Math.floor(Math.random() * 3)]; S.snacks[id]++; lines.push(SNACKS[id].name); }
    S.stage++;
  }
  save(); return {lines, ups};
}

/* Nach jedem Sieg eine von drei Belohnungen. go liefert den Satz für die Meldung. */
function picks(o){
  const caps = Math.max(8, Math.round(o.caps * .6)), beer = beerPrize(), xp = Math.round(foeXp(o, true) * .5);
  const t = S.team.flatMap(i => S.crew[i].rk.map((r, k) => [i, k, r])).filter(x => x[2] > 0 && x[2] < RANK_MAX), [ti, tk] = t[Math.floor(Math.random() * t.length)] || [];
  const all = [
    {ico:'cap', name:'Trinkgeld', text:`${caps} Kronkorken`, go:() => { S.caps += caps; }},
    {ico:'camp', name:'Nachhilfe', text:`${fmt(xp)} Erfahrung für jedes Tier im Team`, go:() => { for (const i of S.team) gainXp(i, xp); }},
    {ico:'brezel', name:'Snackpaket', text:'je 1 Brezel, Espresso und Rollmops', go:() => { for (const k in SNACKS) S.snacks[k]++; }},
    {ico:'tapxl', name:'Freifass', text:`${fmt(beer)} Bier`, go:() => earn(beer)},
    {ico:'mood', name:'Gute Laune', text:'Der nächste Kampf startet mit 60 % Stimmung', go:() => { S.hype = 60; }},
  ];
  if (t.length) all.push({ico:'eye', name:'Privatstunde', text:`${KINDS[ti].name}: ${MOVES[CREW[ti].moves[tk]].name} steigt auf Stufe ${S.crew[ti].rk[tk] + 1}`, go:() => { S.crew[ti].rk[tk]++; }});
  return all.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]);
}

/* Ablauf */
let fight = null, autoWarAt = 0;
const me = () => fight.mine[fight.at], foe = () => fight.foes[fight.fat];
const alive = () => fight.mine.filter(u => u.hp > 0);
const pause = ms => new Promise(r => setTimeout(r, fight?.auto ? ms * .55 : ms));
function log(t){ fight.log = t; fight.hist.unshift(t); fight.hist.length = Math.min(fight.hist.length, 9); renderFight(); renderWar(); }
function startFight(o, practice){
  if (fight || !S.team.length) return;
  hideEvent(); document.body.classList.remove('world');
  fight = {o, practice, n:S.stage, mine:S.team.map(myUnit), foes:o.foes.map(([k, lv]) => foeUnit(k, lv, o.kind === 'boss' && k >= 6)), at:0, fat:0, seen:[S.team[0]], mode:'main', busy:false, auto:false, over:null, shots:[], pops:[], mood:Math.max(20, S.hype), log:'', hist:[]}; S.hype = 0;
  if (o.kind === 'guard') selectTab(TAB_I.war); hideForFight(true); nextToast(); chime(0, 4, 0, 5); plan(); log(o.kind === 'guard' ? `${foe().name} steht im Weg! Was tut ${me().name}?` : `${foe().name} will an deinen Zapfhahn! Was tut ${me().name}?`);
  render(); $('cmds').querySelector('.move')?.focus({preventScroll:true});
}
function plan(){ foe().plan = think(foe(), me(), true); }
const planText = () => { const m = foe().plan; if (!m) return 'holt Luft'; const M = MOVES[m.id]; return !M.p ? 'plant einen Trick' : `plant ${M.c >= 4 ? 'einen Riesenschlag' : M.c >= 2 ? 'einen starken Angriff' : 'einen Angriff'} (${TYPES[M.t].name})`; };
async function perform(a, d, m){
  const f = fight, M = MOVES[m.id]; log(`${a.name} setzt ${M.name} ein!`);
  const sup = M.x === 'super', big = sup || M.c >= 4; a.lunge = 1; f.shots.push({p:0, me:!!a.me, id:m.id, big, sup});
  await pause(sup ? 1000 : big ? 640 : 460); if (fight !== f) return;
  const r = strike(a, d, m, a.me ? f.mine : [a]); f.mood = Math.min(100, f.mood + moodGain(r, a.me)); const pos = unitPos(d), apos = unitPos(a);
  if (r.miss) { float(r.miss === 'drunk' ? 'Hicks!' : 'Daneben!', apos[0], apos[1] - 50); blip(0, .25); log(r.miss === 'drunk' ? `${a.name} ist zu betrunken und torkelt vorbei.` : `${a.name} trifft nicht.`); }
  else if (M.p) {
    d.hurt = 1; d.crit = r.crit; float('−' + fmt(r.dmg), pos[0], pos[1] - 40, r.crit || big); if (r.combo) f.pops.push({p:0, x:pos[0], y:pos[1]}); burst(r.crit ? 45 : 16, pos[0], pos[1], TYPES[M.t].col);
    blip(r.e > 1 ? 8 : r.e < 1 ? 1 : 4, .16, .06); if (big && !still.matches) flash = .7;
    log([r.combo ? 'Kombo!' : '', r.crit ? 'Volltreffer!' : '', r.e > 1 ? 'Das ist sehr wirksam!' : r.e < 1 ? 'Das wirkt nur schwach.' : '', sup ? `Die Runde ${SUPER[M.t]}.` : '', ...r.notes].filter(Boolean).join(' ') || `${fmt(r.dmg)} Schaden.`);
  } else {
    chime(4, 6); burst(18, ...unitPos(['weak', 'drunk'].includes(M.x) ? d : a), '#7df0c8');
    if (r.heal) float('+' + fmt(r.heal), apos[0], apos[1] - 40);
    log(({heal:`${a.name} ruht sich aus.`, shield:`${a.name} ist jetzt geschützt.`, strong:`${a.name} kommt in Fahrt.`, weak:`${d.name} ist verunsichert.`, drunk:`${d.name} ist betrunken!`})[M.x]);
  }
  await pause(sup ? 900 : 620);
}
async function turn(cmd){
  const f = fight; if (!f || f.busy || f.over) return;
  if (f.mode === 'force' && cmd.k !== 'swap') return;
  f.busy = true; const forced = f.mode === 'force'; f.mode = 'main';
  const mine = async () => {
    const u = me();
    if (cmd.k === 'swap') { f.at = cmd.v; me().enter = 1; if (!f.seen.includes(me().i)) f.seen.push(me().i); if (skill('relay')) me().guard = true; log(`${me().name}, du bist dran!`); chime(3, 6); await pause(650); }
    else if (cmd.k === 'guard') { u.guard = true; u.en = Math.min(6, u.en + 1); log(`${u.name} geht in Deckung und sammelt Kraft.`); await pause(600); }
    else if (cmd.k === 'snack') { S.snacks[cmd.v]--; useSnack(u, cmd.v); save(); log(`${u.name} verputzt: ${SNACKS[cmd.v].name}.`); chime(5, 8); burst(16, ...unitPos(u), '#7df0c8'); await pause(750); }
    else { if (cmd.sup) f.mood = 0; await perform(u, foe(), cmd.v); }
  };
  const theirs = async () => { const p = foe().plan; if (p) await perform(foe(), me(), p); else { log(`${foe().name} holt Luft.`); await pause(500); } };
  if (forced) await mine();
  else {
    const first = cmd.k !== 'move' || me().spd >= foe().spd;
    await (first ? mine : theirs)(); if (fight !== f) return;
    if (me().hp > 0 && foe().hp > 0) { await (first ? theirs : mine)(); if (fight !== f) return; }
    for (const u of [me(), foe()]) { const b = settleRound(u); if (b) { const p = unitPos(u); float('−' + fmt(b), p[0], p[1] - 40); u.hurt = 1; log(`${u.name} brennt und verliert ${fmt(b)}.`); await pause(600); if (fight !== f) return; } }
    if (rage(foe())) { log(`${foe().name} rastet aus: volle Kraft und mehr Schaden!`); foe().hurt = .6; chime(2, 1, 0); await pause(900); if (fight !== f) return; }
  }
  if (foe().hp <= 0) {
    chime(7, 5, 9); log(`${foe().name} ist geschlagen!`); await pause(900); if (fight !== f) return;
    if (f.fat + 1 >= f.foes.length) return finish(true);
    f.fat++; foe().enter = 1; log(`${foe().name} mischt sich ein!`); await pause(700); if (fight !== f) return;
  }
  if (me().hp <= 0) {
    log(`${me().name} kann nicht mehr.`); chime(3, 1); await pause(800); if (fight !== f) return;
    if (!alive().length) return finish(false);
    f.mode = 'force'; f.busy = false; log('Wer springt ein?'); return autoTurn();
  }
  plan(); f.busy = false; log(`Was tut ${me().name}?`); autoTurn();
}
function autoTurn(){
  const f = fight; if (!f?.auto || f.busy || f.over) return;
  setTimeout(() => {
    if (fight !== f || !f.auto || f.busy || f.over) return;
    if (f.mode === 'force') return turn({k:'swap', v:bestSwap()});
    if (f.mood >= 100) return ACT.super(); const m = think(me(), foe()); turn(m ? {k:'move', v:m} : {k:'guard'});
  }, 450);
}
const bestSwap = () => fight.mine.map((u, i) => [u.hp > 0 && i !== fight.at ? eff(u.t, foe().t) / eff(foe().t, u.t) + u.hp / u.max * .3 : -1, i]).sort((a, b) => b[0] - a[0])[0][1];
function finish(won){
  const f = fight, r = reward(f.o, won, f.seen, f.practice);
  f.over = {won, ...r, pick:won && !f.practice ? picks(f.o) : null}; f.busy = false; f.mode = 'over';
  if (won) { chime(4, 5, 7, 9, 12); burst(90); } else chime(4, 2, 0);
  log(won ? 'Gewonnen!' : 'Verloren. Dein Team hat trotzdem dazugelernt.'); render(); $('cmds').querySelector('button')?.focus({preventScroll:true});
}
function hideForFight(on){
  $('hero').hidden = $('hud').hidden = on; $('hint').style.visibility = on ? 'hidden' : '';
  $('fight').hidden = $('cmds').hidden = !on; document.body.classList.toggle('war', on); resize();
}
function endFight(){
  const had = $('scene').contains(document.activeElement), world = fight?.o.kind === 'guard'; fight = null; floats = []; hideForFight(false); warSig = ''; if (!shown) nextToast();
  selectTab(world ? TAB_I.world : TAB_I.war); if (had && world) $('map').querySelector(`[data-r="${wSel}"]`)?.focus({preventScroll:true}); else if (had) { $('war').querySelector('[data-k^="go"]')?.focus({preventScroll:true}); }
}
function autoWar(){
  if (!active() || !skill('horn') || !S.auto.fight || fight || !S.team.length || Date.now() < autoWarAt) return;
  autoWarAt = Date.now() + 20e3; const o = offers(S.stage)[0]; if (chance(o) < .9) return;
  const r = reward(o, true, S.team); toast(`Dein Team hat nebenbei gewonnen: ${r.lines.join(', ')}`);
}

/* Oberfläche. paint() ersetzt HTML nur bei Änderungen und behält den Fokus über data-k. Der Inhalt stammt nur aus Konstanten und Zahlen. */
function paint(el, html){
  if (el._html === html) return; el._html = html;
  const k = el.contains(document.activeElement) ? document.activeElement.dataset.k || '-' : null;
  el.innerHTML = html;
  for (const cv of el.querySelectorAll('canvas[data-pic]')) {
    const [who, i] = cv.dataset.pic.split(':'), c = cv.getContext('2d'), z = who === 'c' ? cv.width / 74 : cv.width / 128;
    c.translate(cv.width / 2, cv.height / 2); c.scale(z, z); if (who === 'c') CREATURES.draw[i](c, .4); else FOES[i].draw(c, 0, 0);
  }
  if (k) (el.querySelector(`[data-k="${k}"]`) || el.querySelector('.move') || el.querySelector('button') || el).focus({preventScroll:true});
}
const ico = id => `<span class="ico">${ICONS[id] || ''}</span>`;
const chip = t => `<span class="chip t-${t}">${ICONS['t_' + t] || ''}${TYPES[t].name}</span>`;
const btn = (a, html, {cls = 'btn', off, extra = ''} = {}) => `<button type="button" class="${cls}" data-a="${a}" data-k="${a}"${off ? ' aria-disabled="true"' : ''} ${extra}>${html}</button>`;
const pic = (w, i, s = 160) => `<canvas data-pic="${w}:${i}" width="${s}" height="${s}" aria-hidden="true"></canvas>`;
const FXN = {burn:'brennt', drunk:'betrunken', weak:'verunsichert', strong:'in Fahrt', shield:'geschützt'};

function unitBox(u, f){
  const p = Math.ceil(u.hp / u.max * 100), list = u.me ? f.mine : f.foes;
  const fx = Object.keys(FXN).filter(k => u.fx[k]).map(k => `<span class="fx">${FXN[k]} ${u.fx[k]}</span>`).join('') + (u.guard ? '<span class="fx">in Deckung</span>' : '');
  return `<div class="ubox"><div class="uname"><b>${u.name}</b><span>Lv. ${u.lv}</span>${chip(u.t)}</div>
    <span class="bar" aria-hidden="true"><i class="${p < 25 ? 'low' : p < 55 ? 'mid' : ''}" style="width:${p}%"></i></span>
    <div class="uline"><span>${fmt(Math.ceil(u.hp))} von ${fmt(u.max)}</span><span class="pips"><span class="vh">Kraft ${u.en} von 6</span>${'<i class="on"></i>'.repeat(u.en)}${'<i></i>'.repeat(6 - u.en)}</span></div>
    <div class="uline"><span>${fx}</span><span aria-hidden="true">${list.map(x => x.hp > 0 ? '●' : '○').join('')}</span></div></div>`;
}
function renderFight(){
  const f = fight; if (!f) return; const u = me(), e = foe(), tip = f.over || f.busy || f.auto || f.mood >= 100 ? null : think(u, e);
  // Balken ohne Neuaufbau ändern, damit sie weich laufen
  paint($('units'), unitBox(u, f) + unitBox(e, f));
  put($('flog'), f.log); put($('intent'), f.over || f.busy || f.mode === 'force' ? '' : `${e.name} ${planText()}`);
  let h = '';
  if (f.over) h = `<div class="spoils"><b>${f.over.won ? 'Sieg!' : 'Kopf hoch!'}</b><p>Beute: ${f.over.lines.join(', ')}</p>${f.over.ups.length ? `<p>${f.over.ups.join('. ')}. </p>` : ''}${f.over.pick ? '<p class="ask">Such dir noch etwas aus:</p>' : ''}</div>${f.over.pick ? `<div class="picks">${f.over.pick.map((x, i) => btn('pick:' + i, `${ico(x.ico)}<b>${x.name}</b><small>${x.text}</small>`, {cls:'stat'})).join('')}</div>` : `<div class="cmdrow">${btn('close', 'Weiter', {cls:'btn main'})}</div>`}`;
  else if (f.mode === 'swap' || f.mode === 'force') h = `<div class="grid4">${f.mine.map((m, i) => btn('swap:' + i, `<b>${m.name}</b><small>${m.hp <= 0 ? 'K. o.' : i === f.at ? 'kämpft gerade' : `${Math.ceil(m.hp / m.max * 100)} % Ausdauer, ${TYPES[m.t].name}${eff(m.t, e.t) > 1 ? ', im Vorteil' : eff(e.t, m.t) > 1 ? ', im Nachteil' : ''}`}</small>`, {cls:'move t-' + m.t, off:f.busy || m.hp <= 0 || i === f.at})).join('')}</div>${f.mode === 'force' ? '' : `<div class="cmdrow">${btn('mode:main', 'Zurück')}</div>`}`;
  else if (f.mode === 'snack') h = `<div class="grid4">${Object.entries(SNACKS).map(([id, s]) => btn('snack:' + id, `<b>${s.name} (${S.snacks[id]})</b><small>${s.text}</small>`, {cls:'move t-n', off:f.busy || !S.snacks[id]})).join('')}</div><div class="cmdrow">${btn('mode:main', 'Zurück')}</div>`;
  else h = `${btn('super', `<i style="width:${f.mood}%"></i><span>${f.mood >= 100 ? `<b>Runde aufs Haus, ${MOVES['super_' + u.t].name}</b> etwa ${fmt(Math.round(expect(u, e, superMove(u))))} Schaden, ${SUPER[u.t]}` : `Stimmung ${Math.floor(f.mood)} %`}</span>`, {cls:'mood' + (f.mood >= 100 ? ' full' : ''), off:f.busy || f.mood < 100})}<div class="grid4">${u.moves.map((m, i) => {
      const M = MOVES[m.id], x = eff(M.t, e.t), co = comboOn(M, e);
      return btn('move:' + i, `<b>${M.name}${m === tip ? ' <em class="tag">Tipp</em>' : ''}</b><small>${M.p ? `etwa ${fmt(Math.round(expect(u, e, m)))} Schaden${co ? ', Kombo' : ''}${x > 1 ? ', wirksam' : x < 1 ? ', schwach' : ''}` : WHAT[M.x](m.r)}</small><span class="need">${M.c ? `${M.c} Kraft` : 'gratis'}</span>`, {cls:'move t-' + M.t + (co ? ' combo' : ''), off:f.busy || M.c > u.en});
    }).join('')}</div><div class="cmdrow">${btn('guard', 'Deckung', {off:f.busy, extra:'title="Weniger Schaden und 1 Kraft extra"'})}${btn('mode:swap', 'Wechseln', {off:f.busy || alive().length < 2})}${btn('mode:snack', 'Snacks', {off:f.busy})}${btn('auto', 'Auto', {extra:`aria-pressed="${f.auto}"`})}${btn('flee', 'Flucht')}</div>`;
  paint($('cmds'), h);
}
const ACT = {
  super:() => { if (fight.busy || fight.over || fight.mode !== 'main') return; if (fight.mood < 100) return log('Die Stimmung muss erst auf 100 %. Treffer, Tricks und Kombos füllen sie.'); turn({k:'move', v:superMove(me()), sup:true}); },
  pick:i => { const x = fight.over?.pick?.[i]; if (!x) return; x.go(); chime(5, 8, 10); save(); endFight(); toast(`${x.name}: ${x.text}`, true); },
  move:i => { const m = me().moves[i]; if (MOVES[m.id].c > me().en) return log(`Dafür fehlt ${me().name} Kraft. Deckung bringt schneller neue.`); turn({k:'move', v:m}); },
  guard:() => turn({k:'guard'}), swap:i => { if (fight.mine[i].hp > 0 && +i !== fight.at) turn({k:'swap', v:+i}); },
  snack:id => { if (S.snacks[id]) turn({k:'snack', v:id}); else log('Davon hast du nichts mehr. Nachschub gibt es im Laden.'); },
  mode:m => { if (fight.busy) return; if (m === 'swap' && alive().length < 2) return log('Es ist niemand da, der einspringen kann.'); fight.mode = m; renderFight(); },
  auto:() => { fight.auto = !fight.auto; renderFight(); autoTurn(); }, close:endFight,
  flee:() => {
    if (fight.over) return endFight(); if (fight.o.kind !== 'guard') { endFight(); return toast('Ihr habt euch verzogen. Es gibt keine Beute.', true); }
    const f = fight; f.auto = false; renderFight(); ask('Flüchten?', f.o.raid ? 'Dann gewinnt die Liga diese Razzia und das halbe Meer wird nüchtern.' : 'Das zählt als Niederlage. Die Liga kommt 3 Punkte weiter.', 'Flüchten', () => { if (fight !== f) return; if (f.over) return endFight(); const t = worldFought(f.o, false); endFight(); save(); toast(t || 'Ihr habt euch verzogen.', true); });
  },
};

/* Kampfbereich im Seitenfeld */
let warView = 'foes', sel = 1, warSig = '';
const tradeCost = () => Math.ceil(400 * 1.5 ** S.trades);
const recruitLv = () => { const top = Math.max(0, ...Object.values(S.crew).map(u => u.lv)); return top ? Math.max(1, Math.floor(top * .8)) : 1 + Math.floor((S.stage - 1) * .9); };
const priceOf = i => !Object.keys(S.crew).length && STARTERS.includes(i) ? 0 : CREW[i].price;
const pay = n => { if (S.caps < n) { toast(`Dir fehlen noch ${n - S.caps} Kronkorken. Du bekommst sie für Kämpfe oder im Laden gegen Bier.`, true); return false; } S.caps -= n; return true; };
const cardOf = i => $('war').querySelector(`[data-k="sel:${i}"]`);
const showCard = () => cardOf(sel)?.scrollIntoView({block:'start'});
// Die angetippte Karte bleibt an ihrer Stelle, auch wenn darüber etwas zuklappt
function keepCard(i, fn){ const y = cardOf(i)?.getBoundingClientRect().top; fn(); renderWar(); const c = cardOf(i); if (c && y !== undefined) panels[TAB_I.war].scrollTop += c.getBoundingClientRect().top - y; }
const WAR = {
  view:v => { warView = v; }, sel:i => keepCard(+i, () => { sel = +i; }),
  more:toggleMore,
  spread:() => { const n = teamFree(); for (const i of S.team) { const u = S.crew[i]; while (freePts(u) > 0) { const w = u.pt.map((p, k) => p / [2, 2, 1][k]); u.pt[w.indexOf(Math.min(...w))]++; } } if (n) { chime(4, 6, 8); toast(`${n} ${n === 1 ? 'Punkt' : 'Punkte'} verteilt.`, true); } },
  hire:i => { i = +i; if (S.crew[i] || !pay(priceOf(i))) return; S.crew[i] = {lv:recruitLv(), xp:0, rk:[1, 1, 0, 0, 0, 0], pt:[0, 0, 0], use:[0, 1], gear:null}; if (S.team.length < teamMax()) S.team.push(i); chime(3, 5, 8); toast(`${KINDS[i].name} gehört jetzt zu dir!`, true); renderWar(); $('war').querySelector(`[data-k="team:${i}"]`)?.focus({preventScroll:true}); showCard(); },
  team:i => { i = +i; const k = S.team.indexOf(i); if (k >= 0) { if (S.team.length === 1) return toast('Mindestens ein Tier muss im Team bleiben.', true); S.team.splice(k, 1); } else if (S.team.length >= teamMax()) return toast('Dein Team ist voll. Schick zuerst ein Tier auf die Bank.', true); else S.team.push(i); blip(5); renderWar(); showCard(); },
  lead:i => { S.team = [+i, ...S.team.filter(x => x !== +i)]; blip(6); renderWar(); showCard(); },
  pt:k => { const u = S.crew[sel]; if (freePts(u) < 1) return toast('Keine freien Punkte. Dein Tier bekommt pro Level einen.', true); u.pt[k]++; blip(4 + +k); },
  repoint:() => { S.crew[sel].pt = [0, 0, 0]; blip(2); },
  train:k => { const u = S.crew[sel], r = u.rk[k]; if (r >= RANK_MAX) return toast('Diese Attacke ist voll trainiert.', true); if (!pay(r ? r * 10 : LEARN[k])) return; u.rk[k]++; if (!r && u.use.length < 4) u.use.push(+k); chime(5, 7); },
  use:k => { k = +k; const u = S.crew[sel], at = u.use.indexOf(k); if (at >= 0) { if (u.use.length === 1) return toast('Eine Attacke muss dabei bleiben.', true); u.use.splice(at, 1); } else if (u.use.length >= 4) return toast('Mehr als vier Attacken passen nicht. Leg zuerst eine ab.', true); else u.use.push(k); blip(5); },
  gear:g => { const u = S.crew[sel]; if (u.gear === g) u.gear = null; else { for (const o of Object.values(S.crew)) if (o.gear === g) o.gear = null; u.gear = g; } blip(6); },
  buygear:g => { if (S.gear.includes(g) || !pay(GEAR_PRICE)) return; S.gear.push(g); chime(4, 6, 9); },
  buysnack:id => { if (!pay(SNACKS[id].price)) return; S.snacks[id]++; blip(6); },
  trade:() => { const c = tradeCost(); if (S.light < c) return missing(c); S.light -= c; S.trades++; S.caps += 10; chime(6, 8); },
  go:k => { if (!S.team.length) { warView = 'team'; return toast('Hol dir zuerst ein Tier in dein Team.', true); } startFight(offers(S.stage)[k]); },
  drill:() => { if (S.stage > 1 && S.team.length) startFight(offers(S.stage - 1)[0], true); },
};
function warFoes(){
  const n = S.stage, first = Math.floor((n - 1) / 5) * 5 + 1;
  const path = Array.from({length:5}, (_, i) => { const m = first + i; return `<li class="${isBoss(m) ? 'boss ' : ''}${m < n ? 'past' : m === n ? 'now' : ''}"${m === n ? ' aria-current="step"' : ''}>${m}<span class="vh">${isBoss(m) ? ', Boss' : ''}${m < n ? ', besiegt' : ''}</span></li>`; }).join('');
  const list = offers(n), low = S.team.length && chance(list[0]) <= .5, all = more.has('foes');
  const offer = (o, k) => { const [main] = o.foes.slice(-1), r = S.team.length ? chance(o) : 0; return `<div class="offer ${o.kind}">${pic('f', main[0], 220)}<div><b>${o.title}</b><span>${o.foes.map(([i, lv]) => `${FOES[i].name} Lv. ${lv} ${chip(FOE_T[i])}`).join('<br>')}</span><small>Beute: ${o.caps} Kronkorken${o.kind === 'boss' ? `, ${pearls(bossPearls(n))}` : ''}${o.note ? ', ' + o.note : ''}</small><em>${chanceText(r)}</em></div>${btn('go:' + k, 'Kämpfen', {cls:'btn main', off:!S.team.length, extra:`aria-label="Gegen ${o.title} kämpfen"`})}</div>`; };
  const drill = n > 1 ? `<div class="drill"><span><b>Übungskampf</b><small>Wiederhole Kampf ${n - 1}. Weniger Erfahrung und Beute, dafür sicherer.</small></span>${btn('drill', 'Üben', {off:!S.team.length})}</div>` : '';
  return `<ol id="path" aria-label="Nächste Kämpfe">${path}</ol>${offer(list[0], 0)}${low && !all ? drill : ''}
    ${moreBtn('foes', list.length > 1 ? 'Andere Gegner und Übungskampf' : 'Mehr zum Kampf')}
    ${all ? `${list.slice(1).map((o, k) => offer(o, k + 1)).join('')}${drill}<p class="lead">Die Chance gilt, wenn du auf Auto kämpfst. Mit Kombos, Deckung und Wechseln schaffst du mehr. Jeder Sieg bringt dir dauerhaft 3 % mehr Bier. Bisher: ${n - 1} Siege.</p>` : ''}`;
}
function warTeam(){
  const u = S.crew[sel], c = CREW[sel], starter = !Object.keys(S.crew).length;
  const card = i => { const o = S.crew[i], t = S.team.indexOf(i); return btn('sel:' + i, `${pic('c', i, 140)}<b>${KINDS[i].name}</b><small>${o ? `Lv. ${o.lv}${t >= 0 ? ', Platz ' + (t + 1) : ''}` : priceOf(i) ? priceOf(i) + ' Korken' : 'geschenkt'}</small>${o && freePts(o) ? '<span class="dot"><span class="vh">freie Punkte</span></span>' : ''}`, {cls:`cc ${o ? (t >= 0 ? 'in' : 'own') : S.caps >= priceOf(i) ? 'can' : 'no'} t-${CREW[i].t}`, extra:`aria-expanded="${i === sel}"`}); };
  let d = `<div class="uname"><b>${KINDS[sel].name}</b>${u ? `<span>Lv. ${u.lv}</span>` : ''}${chip(c.t)}</div><p>${c.say}</p>`;
  if (!u) {
    d += `<p>Attacken: ${c.moves.map(m => MOVES[m].name).join(', ')}</p>${btn('hire:' + sel, priceOf(sel) ? `Anheuern für ${priceOf(sel)} Kronkorken` : 'Als Starter nehmen', {cls:'btn main', off:S.caps < priceOf(sel)})}`;
  } else {
    const v = myUnit(sel), t = S.team.indexOf(sel), left = freePts(u);
    d += `<span class="bar" aria-hidden="true"><i style="width:${u.xp / xpNeed(u.lv) * 100}%"></i></span><small>${fmt(u.xp)} von ${fmt(xpNeed(u.lv))} Erfahrung</small>
      <div class="cmdrow">${btn('team:' + sel, t >= 0 ? 'Auf die Bank' : 'Ins Team')}${t > 0 ? btn('lead:' + sel, 'Zuerst kämpfen') : ''}</div>
      <h3>Punkte verteilen <span>${left ? `${left} frei` : 'keine frei'}</span></h3>
      <div class="pts">${[['Stärke', Math.round(v.atk)], ['Ausdauer', v.max], ['Tempo', nf(v.spd, 1)]].map(([n, x], k) => btn('pt:' + k, `<b>${n} ${typeof x === 'number' ? fmt(x) : x}</b><small>${u.pt[k]} ${u.pt[k] === 1 ? 'Punkt' : 'Punkte'}${left ? ', +1' : ''}</small>`, {cls:'stat', off:!left})).join('')}</div>${u.lv - 1 - left ? btn('repoint', 'Punkte neu verteilen', {cls:'link'}) : ''}
      <h3>Attacken <span>${u.use.length} von 4 dabei</span></h3>
      ${c.moves.map((id, k) => { if (!u.rk[k] && !more.has('moves')) return ''; const M = MOVES[id], r = u.rk[k], cost = r ? r * 10 : LEARN[k], on = u.use.includes(k); return `<div class="mv ${r ? '' : 'no'}"><div><div class="uname"><b>${M.name}</b>${chip(M.t)}</div><small>${[M.p ? `Stärke ${Math.round(M.p * (1 + (Math.max(1, r) - 1) * .12))}` : '', M.x ? WHAT[M.x](Math.max(1, r)) : '', M.c ? `kostet ${M.c} Kraft` : 'gratis', M.a < 1 ? `${Math.round(M.a * 100)} % Treffer` : ''].filter(Boolean).join(', ')}</small><small>${r ? `Stufe ${r} von ${RANK_MAX}` : 'noch nicht gelernt'}</small></div><div class="mvb">${r ? btn('use:' + k, on ? 'Dabei' : 'Mitnehmen', {extra:`aria-pressed="${on}" aria-label="${M.name} mitnehmen"`}) : ''}${r < RANK_MAX ? btn('train:' + k, `${r ? 'Trainieren' : 'Lernen'}: ${cost}`, {cls:'btn main', off:S.caps < cost, extra:`aria-label="${M.name} ${r ? 'trainieren' : 'lernen'} für ${cost} Kronkorken"`}) : ''}</div></div>`; }).join('')}${u.rk.some(r => !r) || more.has('moves') ? moreBtn('moves', `Neue Attacken lernen (${u.rk.filter(r => !r).length})`) : ''}
      ${S.gear.length ? '<h3>Glücksbringer</h3>' : ''}${S.gear.length ? `<div class="gears">${S.gear.map(g => { const w = Object.keys(S.crew).find(i => S.crew[i].gear === g); return btn('gear:' + g, `${ico(g)}<b>${GEAR[g].name}</b><small>${GEAR[g].text}${w !== undefined && +w !== sel ? `, gerade bei: ${KINDS[w].name}` : ''}</small>`, {cls:'stat', extra:`aria-pressed="${u.gear === g}"`}); }).join('')}</div>` : ''}`;
  }
  // Die Details klappen direkt unter der Reihe der gewählten Karte auf
  const block = (title, note, list) => { if (!list.length) return ''; let h = `<h3>${title}<span>${note}</span></h3>`; for (let k = 0; k < list.length; k += 3) { const row = list.slice(k, k + 3); h += row.map(card).join('') + (row.includes(sel) ? `<div class="sheet at${row.indexOf(sel)}">${d}</div>` : ''); } return h; };
  const bench = Object.keys(S.crew).map(Number).filter(i => !S.team.includes(i)).sort((a, b) => S.crew[b].lv - S.crew[a].lv), rest = hireable(), open = teamFree();
  return `${starter ? '<p class="lead">Eins dieser drei Tiere bekommst du geschenkt. Tipp es an und nimm es mit.</p>' : ''}${open ? btn('spread', `${open} ${open === 1 ? 'Punkt' : 'Punkte'} automatisch verteilen`, {cls:'btn main'}) : ''}<div class="crew">${block('Dein Team', `${S.team.length} von ${teamMax()}`, S.team)}${block('Auf der Bank', 'bekommt keine Erfahrung', bench)}${block('Zum Anheuern', '', more.has('hire') ? rest : rest.slice(0, 3))}</div>${!starter && rest.length > 3 ? moreBtn('hire', `Alle ${rest.length} Tiere zeigen`) : ''}`;
}
function warFight(){
  const u = me(), e = foe(), row = (a, d, m) => { const M = MOVES[m.id], x = eff(M.t, d.t); return `<li><span class="uname"><b>${M.name}</b>${chip(M.t)}</span><small>${M.p ? `etwa ${fmt(Math.round(expect(a, d, m)))} Schaden${x > 1 ? ', wirksam' : x < 1 ? ', schwach' : ''}` : WHAT[M.x](m.r)}. ${M.c ? `${M.c} Kraft${M.c > a.en ? ', noch zu wenig' : ''}` : 'Gratis'}</small></li>`; };
  return `<div class="sheet"><b class="big">Das kann ${e.name}</b><ul class="kit">${e.moves.map(m => row(e, u, m)).join('')}</ul></div>${moreBtn('rules', 'Regeln, Kombos und Verlauf')}${!more.has('rules') ? '' : `
    <div class="sheet"><b class="big">Wer schlägt wen?</b><p class="tri">${['s', 'f', 'h'].map(t => `<span>${chip(t)} schlägt ${chip(TYPES[t].beats)}</span>`).join('')}</p><p>Wirksame Attacken machen 60 % mehr Schaden, schwache 35 % weniger. Wer schneller ist, greift zuerst an: ${u.name} ${nf(u.spd, 1)}, ${e.name} ${nf(e.spd, 1)}.</p></div>
    <div class="sheet"><b class="big">Kombos</b><p class="tri">${['s', 'h', 'f'].map(t => `<span>${chip(t)} auf Gegner, der <b class="fx">${FXN[COMBO[t]]}</b>${t === 's' ? '' : ' ist'}</span>`).join('')}</p><p>Eine Kombo macht ${Math.round((u.cb - 1) * 100)} % mehr Schaden, füllt die Stimmung und verbraucht die Wirkung.</p></div>
    <div class="sheet"><b class="big">Verlauf</b><ol class="hist">${fight.hist.map(t => `<li>${t}</li>`).join('')}</ol></div>`}`;
}
function warShop(){
  return `<div class="drill">${ico('cap')}<span><b>10 Kronkorken</b><small>Der Preis steigt mit jedem Tausch und sinkt beim Abtauchen wieder.</small></span>${btn('trade', `${fmt(tradeCost())} Bier`, {cls:'btn main', off:S.light < tradeCost(), extra:`aria-label="10 Kronkorken für ${fmt(tradeCost())} Bier tauschen"`})}</div>
    <h3>Snacks für den Kampf</h3>${Object.entries(SNACKS).map(([id, s]) => `<div class="drill">${ico(id)}<span><b>${s.name}</b><small>${s.text}. Vorrat: ${S.snacks[id]}</small></span>${btn('buysnack:' + id, `${s.price} Korken`, {off:S.caps < s.price, extra:`aria-label="${s.name} für ${s.price} Kronkorken kaufen"`})}</div>`).join('')}
    <h3>Glücksbringer</h3>${Object.entries(GEAR).map(([id, g]) => `<div class="drill">${ico(id)}<span><b>${g.name}</b><small>${g.text}</small></span>${S.gear.includes(id) ? '<em>Gehört dir</em>' : btn('buygear:' + id, `${GEAR_PRICE} Korken`, {off:S.caps < GEAR_PRICE, extra:`aria-label="${g.name} für ${GEAR_PRICE} Kronkorken kaufen"`})}</div>`).join('')}`;
}
function renderWar(){
  $('autofight').hidden = !skill('horn');
  for (const c of document.querySelectorAll('[data-auto]')) if (c.checked !== S.auto[c.dataset.auto]) c.checked = S.auto[c.dataset.auto];
  if (panels[TAB_I.war].hidden) return;
  const sig = fight ? JSON.stringify([fight.hist, fight.at, fight.fat, me().en, foe().en, foe().fx, [...more]]) : JSON.stringify([[...more], warView, sel, S.caps, S.stage, S.trades, S.light >= tradeCost(), S.team, S.crew, S.gear, S.snacks, S.spent]); if (sig === warSig) return; warSig = sig;
  const views = [['foes', 'Gegner'], ['team', 'Team'], ['shop', 'Laden']];
  paint($('war'), fight ? warFight() : `<div class="wartop"><div class="seg" role="group" aria-label="Ansicht">${views.map(([v, t]) => btn('view:' + v, t, {cls:'segb', extra:`aria-pressed="${warView === v}"`})).join('')}</div><span class="caps">${ico('cap')}${fmt(S.caps)}<span class="vh"> Kronkorken</span></span></div>${({foes:warFoes, team:warTeam, shop:warShop})[warView]()}`);
}
function initWar(){
  if (!S.team.length) warView = 'team'; else sel = S.team[0];
  $('war').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const [a, v] = b.dataset.a.split(':'); WAR[a](v); save(); render(); };
  $('cmds').onclick = e => { const b = e.target.closest('[data-a]'); if (!b || !fight) return; const [a, v] = b.dataset.a.split(':'); ACT[a](v); };
  addEventListener('keydown', e => {
    if (!fight || fight.busy || fight.over || fight.mode !== 'main' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || $('dlg').open || !/^[1-5]$/.test(e.key) || e.target.matches('input')) return;
    if (e.key === '5') return ACT.super();
    if (me().moves[e.key - 1]) ACT.move(e.key - 1);
  });
}

/* Zeichnen */
let arena = {y:0, h:100};
function measureArena(){
  if (!fight || !$('cmds').offsetHeight) return; const box = $('fight'), sc = $('scene'), key = sc.clientWidth + 'x' + sc.clientHeight; $('scene').style.setProperty('--under', box.offsetTop + box.offsetHeight + 8 + 'px');
  // Pro Kampf fest: Jede Verschiebung würde die Arena neu zeichnen.
  if (fight.arena === key) return; fight.arena = key;
  const top = box.offsetTop + $('units').offsetHeight + (sc.clientHeight < 450 ? 34 : 72), bot = $('cmds').offsetTop;
  arena = {y:Math.round((top + bot) / 2), h:Math.max(70, bot - top)};
}
const unitPos = u => [W * (u.me ? .26 : .74), arena.y];
function drawFight(c, dt){
  const f = fight, calm = still.matches, t = calm ? 0 : T, size = Math.min(W * .17, arena.h * .4), pos = u => unitPos(u);
  FX.arena(c, t, W, H, {y:arena.y, h:arena.h, ax:pos(me())[0], bx:pos(foe())[0], size, theme:f.practice ? 'normal' : f.o.kind});
  for (const u of [me(), foe()]) {
    for (const k of ['lunge', 'hurt', 'enter']) u[k] = Math.max(0, (u[k] || 0) - dt * (k === 'enter' ? 1.8 : 2.4));
    u.ko = u.hp <= 0 ? Math.min(1, (u.ko || 0) + dt * 1.4) : 0;
    const dir = u.me ? 1 : -1, [x0, y0] = pos(u);
    c.save(); c.globalAlpha = 1 - u.ko * .85;
    c.translate(x0 + (calm ? 0 : dir * (Math.sin(u.lunge * Math.PI) * W * .05 - u.enter ** 2 * W * .35) + Math.sin(u.hurt * 22) * u.hurt * 8), y0 + Math.sin(t * 1.6 + (u.me ? 0 : 2)) * 5 + u.ko * size * .7);
    c.rotate((u.fx.drunk && !calm ? Math.sin(t * 2.4) * .22 : Math.sin(t * 1.1) * .04) + u.ko * dir * -1.1);
    const z = size / (u.me ? 34 : 56); c.scale(z, z); if (u.me) u.draw(c, t); else u.draw(c, t, Math.min(1, u.hurt)); c.restore();
    if (u.ko < .5) { for (const k in FXN) if (u.fx[k]) FX.aura(c, k, x0, y0, size, t); if (u.guard) FX.aura(c, 'guard', x0, y0, size, t); }
    if (u.hurt > .3 && !calm) FX.hit(c, x0, y0, size, (u.hurt - .3) / .7, u.crit);
  }
  f.shots = f.shots.filter(o => (o.p += dt * (f.auto ? 1.8 : 1) * (o.sup ? .62 : o.big ? 1.1 : 1.55)) < 1);
  f.pops = f.pops.filter(o => (o.p += dt * 1.6) < 1);
  if (!calm) for (const o of f.pops) FX.combo?.(c, o.x, o.y, size, o.p);
  if (!calm) for (const o of f.shots) FX.move(c, o.id, o.p, pos(o.me ? me() : foe()), pos(o.me ? foe() : me()), size, t, o.big);
}
