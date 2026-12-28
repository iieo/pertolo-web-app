'use strict';
/* Weltmodus: Bier breitet sich über zehn Meeresregionen aus. Ziel: 95 % aller Tiere sind Stammtrinker, bevor die Nüchternheitsliga fertig ist. */
const REGS = [
  {pop:14, c:'warm', need:3}, {pop:9, c:'mild', need:0}, {pop:11, c:'kalt', need:1}, {pop:5, c:'kalt', need:6}, {pop:7, c:'warm', need:5},
  {pop:8, c:'mild', need:2}, {pop:10, c:'tief', need:4}, {pop:6, c:'warm', need:7}, {pop:13, c:'tief', need:0}, {pop:12, c:'warm', need:8},
]; // pop in 100 Mio., need: ab dem wievielten bekehrten Meer hier ein Türsteher steht
const LINKS = [[0, 4], [0, 9], [0, 1], [1, 4], [1, 2], [1, 5], [2, 3], [2, 5], [3, 8], [5, 8], [5, 6], [6, 0], [6, 9], [6, 7], [7, 8]];
const CLIMATE = {warm:'warm', kalt:'eiskalt', tief:'tief und dunkel', mild:'mild'};
const SEAS = ['Heimatmeer', 'Nordsee', 'Ostsee', 'Mittelmeer', 'Karibik', 'Atlantik', 'Pazifik', 'Eismeer'];
const seaName = n => SEAS[n] || `Meer ${n + 1}`;
const POP = REGS.reduce((a, r) => a + r.pop, 0), GOAL = .95;
const DRINKS = {
  pils:    {name:'Pils',     from:0, text:'Kommt überall ordentlich an', k:{warm:.8, kalt:.8, tief:.8, mild:1.1}},
  gluh:    {name:'Glühwein', from:0, text:'Stark in kalten Meeren, schwach in warmen', k:{warm:.5, kalt:1.5, tief:.9, mild:1}},
  cocktail:{name:'Cocktail', from:0, text:'Stark in warmen Meeren, schwach in kalten', k:{warm:1.35, kalt:.5, tief:.7, mild:1}},
  rum:     {name:'Rum',      from:1, text:'Stark in der Tiefe, aber die Liga arbeitet 20 % schneller', k:{warm:1, kalt:.9, tief:1.5, mild:1.1}, loud:1.2},
};
const UPS = [
  {id:'post',   g:0, cost:5,  name:'Flaschenpost',       text:'Fässer erreichen Nachbarmeere doppelt so oft'},
  {id:'gull',   g:0, cost:9,  name:'Möwentaxi',          text:'Bier breitet sich überall 25 % schneller aus'},
  {id:'stream', g:0, cost:12, name:'Fass im Strom',      text:'Fässer reisen noch einmal doppelt so oft', req:'post'},
  {id:'ship',   g:0, cost:16, name:'Kneipenschiff',      text:'Legt von selbst in neuen Meeren an', req:'post'},
  {id:'pipe',   g:0, cost:24, name:'Bierpipeline',       text:'Bier breitet sich 40 % schneller aus', req:'gull'},
  {id:'snack',  g:1, cost:6,  name:'Gratis-Nüsse',       text:'Gäste werden 60 % schneller zu Stammtrinkern'},
  {id:'warm',   g:1, cost:8,  name:'Wärmflasche',        text:'70 % schneller in eiskalten Meeren'},
  {id:'ice',    g:1, cost:8,  name:'Eiswürfel',          text:'70 % schneller in warmen Meeren'},
  {id:'deep',   g:1, cost:8,  name:'Taucherglocke',      text:'70 % schneller in der Tiefe'},
  {id:'song',   icon:'karaoke', g:1, cost:14, name:'Karaoke',            text:'Stammtrinker 60 % schneller, die Liga aber auch 15 %', req:'snack'},
  {id:'dance',  g:1, cost:18, name:'Unterwasserdisco',   text:'Ausbreitung 50 % schneller, die Liga aber auch 25 %', req:'song'},
  {id:'legend', g:1, cost:26, name:'Goldenes Trinkhorn', text:'Doppelt so schnell zu Stammtrinkern', req:'song'},
  {id:'label',  g:2, cost:6,  name:'Falsches Etikett',   text:'Steht „alkoholfrei“ drauf: Die Liga arbeitet 25 % langsamer'},
  {id:'press',  g:2, cost:11, name:'Nette Presse',       text:'Die Liga arbeitet 25 % langsamer', req:'label'},
  {id:'sofa',   g:2, cost:15, name:'Katersofa',          text:'Niemand beschwert sich mehr: Liga 25 % langsamer', req:'press'},
  {id:'bribe',  g:2, cost:18, name:'Geldumschlag',       text:'Wirft die Liga sofort um 15 Prozentpunkte zurück', req:'label'},
];
const UP_GROUPS = ['Ausschank', 'Angebot', 'Tarnung'];
const upOf = id => UPS.find(u => u.id === id);
const clamp01 = v => Math.max(0, Math.min(1, v));
const hot = r => r.reg.map((_, i) => i).filter(i => r.reg[i].f > 0), dry = r => r.reg.map((_, i) => i).filter(i => !r.reg[i].f);
const anyOf = a => a[Math.floor(Math.random() * a.length)];
const pour = (r, i, v) => { const q = r.reg[i], cap = q.g ? .5 : 1; if (q.f < cap) q.f = Math.min(cap, q.f + v); };
/* Entscheidungen. go liefert den Satz, der danach gezeigt wird. */
const EVENTS = [
  {title:'Reporterfisch', text:'Ein Reporterfisch will über deine Kneipen schreiben.', opts:[
    {name:'Runde ausgeben', info:'kostet 6 Punkte, Liga −8', cost:6, go:r => { r.league -= .08; return 'Der Artikel wird sehr freundlich.'; }},
    {name:'Interview geben', info:'ein Meer trinkt mehr, Liga +4', go:r => { const i = anyOf(hot(r)); pour(r, i, .15); r.league += .04; return `${regName(i)} will jetzt auch probieren.`; }}]},
  {title:'Fass geplatzt', text:'Mitten in der Strömung ist ein Fass aufgegangen.', opts:[
    {name:'Party daraus machen', info:'erreicht ein neues Meer, Liga +3', go:r => { const d = dry(r), i = d.length ? anyOf(d) : anyOf(hot(r)); pour(r, i, .04); r.league += .03; return `In ${regName(i)} schäumt es.`; }},
    {name:'Aufräumen', info:'+6 Punkte', go:r => { r.pts += 6; return 'Sauber. Alle loben dich.'; }}]},
  {title:'Der Wal hat Geburtstag', text:'Er wird 90 und hat alle eingeladen.', opts:[
    {name:'Freibier für alle', info:'kostet 8 Punkte, überall wird mehr getrunken', cost:8, go:r => { hot(r).forEach(i => pour(r, i, .1)); return 'Das Fest geht drei Tage.'; }},
    {name:'Karte schicken', info:'+4 Punkte', go:r => { r.pts += 4; return 'Der Wal hat sich gefreut.'; }}]},
  {title:'Spion der Liga', text:'An deiner Theke sitzt jemand mit falschem Bart und trinkt Wasser.', opts:[
    {name:'Unter den Tisch trinken', info:'Risiko: Liga −15 oder +7', go:r => { const ok = Math.random() < .6; r.league += ok ? -.15 : .07; return ok ? 'Der Spion ist jetzt Stammgast.' : 'Der Spion verträgt erstaunlich viel.'; }},
    {name:'Rauswerfen', info:'Liga −3', go:r => { r.league -= .03; return 'Der Bart bleibt hier.'; }}]},
  {title:'Happy Hour', text:'Die Kraken wollen acht Gläser zum Preis von einem.', opts:[
    {name:'Einverstanden', info:'viele neue Stammtrinker, Liga +4', go:r => { for (const q of r.reg) q.s = Math.min(q.f, q.s + .12); r.league += .04; return 'Acht Arme, acht Gläser.'; }},
    {name:'Preise erhöhen', info:'+8 Punkte', go:r => { r.pts += 8; return 'Sie murren und zahlen trotzdem.'; }}]},
  {title:'Die Strömung dreht', text:'Für einen Moment fließt alles in deine Richtung.', opts:[
    {name:'Fässer hinterherwerfen', info:'Fässer in alle Nachbarmeere', go:r => { LINKS.forEach(([a, b], l) => { if (r.reg[a].f > .02) r.flow.push({l, p:0, back:false}); if (r.reg[b].f > .02) r.flow.push({l, p:0, back:true}); }); return 'Überall treiben Fässer.'; }},
    {name:'Strömung verkaufen', info:'+6 Punkte', go:r => { r.pts += 6; return 'Wem auch immer. Verkauft ist verkauft.'; }}]},
  {title:'Kater im Riff', text:'Einige Stammgäste brauchen eine Pause.', opts:[
    {name:'Wasser und Brezeln', info:'Liga −10', go:r => { r.league -= .1; return 'Sogar die Liga nickt anerkennend.'; }},
    {name:'Konterbier', info:'ein Meer trinkt viel mehr, Liga +5', go:r => { const i = anyOf(hot(r)); pour(r, i, .25); r.league += .05; return `${regName(i)} ist wieder munter.`; }}]},
];
const RAIDS = [.3, .55, .8];

/* Spielstand: n bekehrte Meere, guards besiegte Türsteher, run laufende Runde */
const worldFresh = () => ({n:0, guards:0, run:null});
function worldParse(d, num, int){
  const w = worldFresh(); if (!d || typeof d !== 'object') return w;
  w.n = int(d.n, 999); w.guards = int(d.guards); const o = d.run; if (!o || !Object.hasOwn(DRINKS, o.drink) || !Array.isArray(o.reg)) return w;
  const at = (v, len) => Number.isInteger(v) && v >= 0 && v < len ? v : -1;
  w.run = {drink:o.drink, reg:REGS.map((_, i) => { const f = num(o.reg[i]?.f, 1); return {f, s:num(o.reg[i]?.s, f), g:o.reg[i]?.g === true}; }), pts:num(o.pts, 1e6), league:num(o.league, 1), raids:int(o.raids, 3), raid:at(o.raid, 10), raidIn:num(o.raidIn, 75), treats:int(o.treats, 99), ev:at(o.ev, EVENTS.length), evIn:num(o.evIn, 200), last:at(o.last, EVENTS.length), ups:UPS.map(u => u.id).filter(id => Array.isArray(o.ups) && o.ups.includes(id)), flow:[], over:['won', 'lost'].includes(o.over) ? o.over : null, prize:typeof o.prize === 'string' ? o.prize.slice(0, 200).replace(/[<>&]/g, '') : ''};
  if (!hot(w.run).length) w.run = null;
  return w;
}
const guarded = (i, n) => i !== 0 && i !== 1 ? REGS[i].need <= n + 2 && REGS[i].need > 0 : REGS[i].need > 0 && REGS[i].need <= n;
function newRun(drink, start, n){
  const r = {drink, reg:REGS.map((_, i) => ({f:0, s:0, g:i !== start && guarded(i, n)})), pts:4, league:0, raids:0, raid:-1, raidIn:0, treats:0, ev:-1, evIn:45, last:-1, ups:[], flow:[], over:null, prize:''};
  r.reg[start].f = .02; return r;
}
const share = (r, k) => r.reg.reduce((a, q, i) => a + q[k] * REGS[i].pop, 0) / POP;
function raidLost(r){ const q = r.reg[r.raid]; q.f *= .5; q.s = Math.min(q.s, q.f); r.raid = -1; }
/* Ein Schritt der Ausbreitung. Liefert Meldungen als [Art, Region]. */
function worldStep(r, dt, n, help, calm = 1, rnd = Math.random){
  const u = id => r.ups.includes(id), out = [], D = DRINKS[r.drink];
  const grow = .026 * help * (u('gull') ? 1.25 : 1) * (u('pipe') ? 1.4 : 1) * (u('dance') ? 1.5 : 1) / (1 + n * .1);
  const habit = .009 * (u('snack') ? 1.6 : 1) * (u('song') ? 1.6 : 1) * (u('legend') ? 2 : 1);
  const fit = {warm:u('ice') ? 1.7 : 1, kalt:u('warm') ? 1.7 : 1, tief:u('deep') ? 1.7 : 1, mild:1};
  const seed = i => { const q = r.reg[i]; if (!q.f) { r.pts += 3; out.push(['new', i]); } pour(r, i, .012); };
  r.reg.forEach((q, i) => {
    if (!q.f) return; const c = REGS[i].c, cap = q.g ? .5 : 1;
    if (i !== r.raid && q.f < cap) q.f = Math.min(cap, q.f + (grow * D.k[c] * fit[c] * (q.g ? .6 : 1) * q.f * (1.02 - q.f)) * dt);
    if (q.f > .995 && !q.g) q.f = 1;
    q.s = Math.min(q.f, q.s + habit * (q.f - q.s) * dt + (q.f - q.s < .02 ? .001 * dt : 0));
  });
  const sail = .02 * (u('post') ? 2 : 1) * (u('stream') ? 2 : 1);
  LINKS.forEach(([a, b], l) => { for (const back of [false, true]) { const x = r.reg[back ? b : a], y = r.reg[back ? a : b]; if (x.f > .06 && r.flow.length < 30 && rnd() < dt * sail * x.f * (y.f < .05 ? 1.4 : .35)) r.flow.push({l, p:0, back}); } });
  r.flow = r.flow.filter(o => { o.p += dt / 4; if (o.p < 1) return true; seed(LINKS[o.l][o.back ? 0 : 1]); return false; });
  if (u('ship') && rnd() < dt * .03) { const d = dry(r); if (d.length) { const i = d[Math.floor(rnd() * d.length)]; seed(i); out.push(['ship', i]); } }
  const F = share(r, 'f');
  r.pts += dt * (.035 + .13 * F);
  if (F > .03) r.league = Math.max(0, r.league) + dt / 430 * calm * (.35 + F) * (1 + n * .13) * (D.loud || 1) * (u('label') ? .75 : 1) * (u('press') ? .75 : 1) * (u('sofa') ? .75 : 1) * (u('song') ? 1.15 : 1) * (u('dance') ? 1.25 : 1);
  if (r.raid >= 0 && (r.raidIn -= dt) <= 0) { out.push(['lost', r.raid]); raidLost(r); }
  if (r.raids < 3 && r.league >= RAIDS[r.raids] && r.raid < 0) {
    const h = hot(r).filter(i => !r.reg[i].g).sort((a, b) => r.reg[b].f - r.reg[a].f); r.raids++; if (h.length) { r.raid = h[Math.floor(rnd() * Math.min(3, h.length))]; r.raidIn = 45; out.push(['raid', r.raid]); }
  }
  if (r.ev < 0 && (r.evIn -= dt) <= 0) { do r.ev = Math.floor(rnd() * EVENTS.length); while (r.ev === r.last); r.last = r.ev; r.evIn = 50 + rnd() * 30; out.push(['ev', r.ev]); }
  if (share(r, 's') >= GOAL) r.over = 'won'; else if (r.league >= 1) { r.league = 1; r.over = 'lost'; }
  return out;
}

/* Laufzeit */
const regName = i => WORLD.regions[i].name;
let wSel = 0, wDrink = 'pils', wSpeed = 1, wAt = Date.now(), wSay = '', wHit = REGS.map(() => 0), bubbles = [], bubAt = 8, mapBox = {x:0, y:0, w:1, h:1};
const worldOn = () => !panels[TAB_I.world].hidden && !fight;
const species = () => S.own.filter(n => n > 0).length, worldHelp = () => (1 + species() * .02) * (1 + skill('wwind') * .08), seaBonus = () => 25 + skill('wfame') * 5;
const upCost = u => Math.ceil(u.cost * (1 - skill('wsale') * .07)), raidTime = () => 45 + skill('wguard') * 15, treatCost = r => 4 + r.treats * 2;
const running = () => S.world.run && !S.world.run.over ? S.world.run : null;
function worldTick(){
  const now = Date.now(), dt = Math.min(2, (now - wAt) / 1000) * wSpeed; wAt = now;
  const r = running(); if (!r || fight || !dt || !active() || $('dlg').open) return;
  for (let left = dt; left > 0 && !r.over; left -= .25) for (const [k, i] of worldStep(r, Math.min(.25, left), S.world.n, worldHelp(), 1 - skill('wlaw') * .05)) {
    if (k === 'new') { wHit[i] = 1; toast(`${regName(i)} hat das erste Bier probiert. +3 Punkte`); chime(5, 8); }
    if (k === 'ship') toast(`Das Kneipenschiff legt an: ${regName(i)}`);
    if (k === 'raid') { r.raidIn = raidTime(); wSel = i; toast(`Razzia der Liga: ${regName(i)}!`, true); chime(3, 2, 0); }
    if (k === 'lost') { wHit[i] = 1; toast(`Zu spät: ${regName(i)} ist zur Hälfte wieder nüchtern.`, true); }
    if (k === 'ev') { toast(`Entscheidung: ${EVENTS[i].title}`); blip(9, .3); }
  }
  if ((bubAt -= dt) <= 0) { bubAt = 7 + Math.random() * 6; const h = hot(r); addBubble(anyOf(h), 1 + skill('wbub') + Math.floor(Math.random() * 2 + share(r, 'f') * 2)); }
  for (const b of bubbles) if ((b.left -= dt) <= 0) dropBubble(b); else if (skill('net') && b.left < 10) popBubble(b);
  bubbles = bubbles.filter(b => b.el);
  if (r.over) worldEnd(r);
}
function worldEnd(r){
  bubbles.forEach(dropBubble); bubbles = []; r.raid = r.ev = -1;
  if (r.over === 'won') {
    const caps = 40 + S.world.n * 20, p = 2 + S.world.n * 2; S.world.n++; S.caps += caps; S.pearls += p; r.prize = `${caps} Kronkorken, ${pearls(p)} und dauerhaft ${seaBonus()} % mehr Bier`;
    chime(4, 5, 7, 9, 12, 14); burst(90); toast('Alle trinken mit! Das Meer gehört dir.', true);
  } else { const caps = 8 + Math.round(share(r, 'f') * 25); S.caps += caps; r.prize = `${caps} Kronkorken`; chime(4, 2, 0); toast('Die Liga hat gewonnen. Alle sind nüchtern.', true); }
  save(); render();
}
function addBubble(i, v){
  if (bubbles.length >= 4) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'pbub'; b.textContent = '+' + v; b.setAttribute('aria-label', `${v} ${v === 1 ? 'Punkt' : 'Punkte'} einsammeln, ${regName(i)}`);
  const o = {el:b, i, v, left:14, dx:(Math.random() - .5) * 60}; b.onclick = () => popBubble(o); $('pbubs').append(b); bubbles.push(o); placeBubble(o);
}
const regXY = i => [mapBox.x + WORLD.regions[i].x * mapBox.w, mapBox.y + WORLD.regions[i].y * mapBox.h];
function placeBubble(o){ if (!o.el) return; const [x, y] = regXY(o.i); o.el.style.left = x + o.dx + 'px'; o.el.style.top = y - 30 + 'px'; }
function dropBubble(o){ if (!o.el) return; const had = o.el === document.activeElement; o.el.remove(); o.el = null; if (had) $('map').querySelector(`[data-r="${o.i}"]`).focus({preventScroll:true}); }
function popBubble(o){ const r = running(); if (!r || !o.el) return; r.pts += o.v; const [x, y] = regXY(o.i); if (worldOn()) { float('+' + o.v, x + o.dx, y - 30); burst(12, x + o.dx, y - 30); blip(7 + o.v, .15); } dropBubble(o); render(); }

/* Kämpfe im Weltmodus */
function worldOffer(i, raid){
  const n = S.stage, lv = Math.max(1, Math.floor((n - 1) * .85) + (raid ? 1 : 0)), foes = [[(i * 2 + S.world.n) % 6, lv]]; if (n >= 10) foes.unshift([(i + 3 + S.world.n) % 6, Math.max(1, lv - 2)]);
  return {kind:'guard', raid:!!raid, region:i, title:raid ? 'Razzia' : 'Türsteher', foes, caps:10 + n, note:''};
}
function worldFought(o, won){
  const r = running(), q = r?.reg[o.region]; if (!r) return ''; wSel = o.region; wHit[o.region] = 1;
  if (o.raid) { if (r.raid !== o.region) return ''; if (won) { r.raid = -1; } if (won) { r.league = Math.max(0, r.league - .1); r.pts += 6; return 'Razzia abgewehrt, Liga −10, +6 Punkte'; } raidLost(r); return `${regName(o.region)} ist zur Hälfte wieder nüchtern`; }
  if (won) { q.g = false; S.world.guards++; r.league = Math.max(0, r.league - .05); r.pts += 8; if (!q.f) { q.f = .02; } return `${regName(o.region)} ist offen, Liga −5, +8 Punkte`; }
  r.league = Math.min(.99, r.league + .03); return 'Liga +3';
}

/* Oberfläche */
const signed = v => nf(v, 0);
const WACT = {
  drink:d => { if (DRINKS[d].from <= S.world.n) wDrink = d; else toast('Rum gibt es nach deinem ersten bekehrten Meer.', true); },
  start:() => { const r = S.world.run = newRun(wDrink, wSel, S.world.n); r.pts += skill('wcash') * 3; if (skill('wtwo')) { const near = LINKS.filter(l => l.includes(wSel)).map(l => l[0] === wSel ? l[1] : l[0]).filter(i => !r.reg[i].g); if (near.length) r.reg[near[0]].f = .02; } wHit[wSel] = 1; bubAt = 5; wSay = ''; wSpeed = wSpeed || 1; chime(3, 5, 8, 10); toast(`${DRINKS[wDrink].name} für ${regName(wSel)}! Sammle die Blasen auf der Karte ein.`, true); },
  speed:v => { wSpeed = +v; },
  up:id => {
    const r = running(), x = upOf(id); if (!r || r.ups.includes(id)) return;
    if (x.req && !r.ups.includes(x.req)) return toast(`Dafür brauchst du zuerst ${upOf(x.req).name}.`, true);
    if (r.pts < upCost(x)) return toast(`Dir fehlen noch ${Math.ceil(upCost(x) - r.pts)} Punkte.`, true);
    r.pts -= upCost(x); r.ups.push(id); S.buys++; if (id === 'bribe') r.league = Math.max(0, r.league - .15); chime(4, 7, 9); toast(`Ausgebaut: ${x.name}`, true);
  },
  ev:k => { const r = running(); if (!r || r.ev < 0) return; const o = EVENTS[r.ev].opts[k]; if (o.cost > r.pts) return toast(`Dafür brauchst du ${o.cost} Punkte.`, true); r.pts -= o.cost || 0; wSay = o.go(r); r.league = clamp01(r.league); if (r.league >= 1) r.league = .99; r.ev = -1; toast(wSay, true); chime(4, 6); },
  fight:() => { const r = running(); if (!r) return; if (!S.team.length) { warView = 'team'; selectTab(TAB_I.war, true); return toast('Hol dir zuerst ein Tier in dein Team.', true); } const raid = r.raid === wSel; if (raid || r.reg[wSel].g) startFight(worldOffer(wSel, raid)); },
  yield:() => { const r = running(); if (!r || r.raid < 0) return; wHit[r.raid] = 1; toast(`${regName(r.raid)} ist zur Hälfte wieder nüchtern.`, true); raidLost(r); },
  treat:() => {
    const r = running(), c = r && treatCost(r); if (!r || !r.reg[wSel].f || r.raid === wSel) return; if (r.pts < c) return toast(`Dafür brauchst du ${c} Punkte.`, true);
    r.pts -= c; r.treats++; pour(r, wSel, .12); r.league = Math.min(.99, r.league + .015); wHit[wSel] = 1; chime(5, 7); toast(`Lokalrunde für ${regName(wSel)}!`, true);
  },
  more:toggleMore,
  toraid:() => { wSel = running()?.raid ?? wSel; },
  quit:() => ask('Runde aufgeben?', 'Der Fortschritt in diesem Meer geht verloren. Bekehrte Meere behältst du.', 'Aufgeben', () => { S.world.run = null; bubbles.forEach(dropBubble); bubbles = []; save(); render(); $('wcard').querySelector('[data-a="start"]')?.focus(); }),
  again:() => { S.world.run = null; },
};
const wbtn = (a, h, o) => btn(a, h, o);
function regionCard(r){
  const i = wSel, R = REGS[i], q = r?.reg[i], raid = r && r.raid === i;
  let h = `<div class="uname"><b>${regName(i)}</b><span>${CLIMATE[R.c]}, ${nf(R.pop / 10, 1)} Mrd. Tiere</span></div>`;
  if (!r) return h + `<p>${DRINKS[wDrink].k[R.c] > 1.2 ? 'Hier schmeckt dein Getränk besonders gut.' : DRINKS[wDrink].k[R.c] < .7 ? 'Hier kommt dein Getränk schlecht an.' : 'Ein solider Startpunkt.'}</p>${wbtn('start', `Mit ${DRINKS[wDrink].name} hier anfangen`, {cls:'btn main'})}`;
  if (raid) { const o = worldOffer(i, true); return h + `<p><b>Razzia!</b> Die Liga räumt deine Kneipen aus. Läuft die Zeit auf der Karte ab, ist das halbe Meer weg. Gegner: ${o.foes.map(([k, lv]) => `${FOES[k].name} Lv. ${lv}`).join(', ')}. ${chanceText(S.team.length ? chance(o) : 0)}.</p><div class="cmdrow">${wbtn('fight', 'Kämpfen', {cls:'btn main'})}${wbtn('yield', 'Nachgeben: halbes Meer weg')}</div>`; }
  if (q.g) { const o = worldOffer(i); return h + `<p>Ein Türsteher der Liga lässt höchstens die Hälfte der Tiere trinken. Gegner: ${o.foes.map(([k, lv]) => `${FOES[k].name} Lv. ${lv}`).join(', ')}. ${chanceText(S.team.length ? chance(o) : 0)}.</p>${wbtn('fight', 'Türsteher herausfordern', {cls:'btn main'})}`; }
  return h + `<p>${!q.f ? 'Hier trinkt noch niemand. Fässer kommen über die Strömung aus Nachbarmeeren.' : q.f >= 1 ? 'Alle trinken mit. Prost!' : 'Das Bier breitet sich aus. Mit einer Lokalrunde hilfst du nach.'}</p>${q.f && q.f < 1 ? wbtn('treat', `Lokalrunde: ${treatCost(r)} Punkte, Liga +1,5`, {off:r.pts < treatCost(r)}) : ''}`;
}
function renderWorld(){
  const show = worldOn(), w = S.world, r = w.run; document.body.classList.toggle('world', show); $('map').hidden = !show; if (!fight) { $('hero').hidden = show; }
  $('wpause').hidden = !fight; $('wbody').hidden = !!fight;
  if (!show) return;
  $('map').querySelectorAll('.reg').forEach((b, i) => {
    const q = r?.reg[i], f = q ? Math.floor(q.f * 100) : 0;
    put(b.children[1], !r ? CLIMATE[REGS[i].c] : r.raid === i ? `Razzia ${Math.ceil(r.raidIn)} s` : `${f} %`); const lb = `${regName(i)}, ${b.children[1].textContent}${q?.g ? ', bewacht' : ''}`; if (b.getAttribute('aria-label') !== lb) b.setAttribute('aria-label', lb); b.setAttribute('aria-pressed', String(i === wSel)); b.classList.toggle('alarm', !!r && r.raid === i);
  });
  $('wnote').hidden = !!r; $('wbars').hidden = !r; $('wspeed').hidden = $('wups').hidden = $('wquit').hidden = !r || !!r.over;
  put($('wtitle'), r ? `${seaName(r.over === 'won' ? w.n - 1 : w.n)}, ${DRINKS[r.drink].name}` : `Nächstes Ziel: ${seaName(w.n)}`);
  put($('wbonus'), w.n ? `${w.n} ${w.n === 1 ? 'Meer' : 'Meere'} bekehrt, ${w.n < SEAS.length ? `noch ${SEAS.length - w.n} bis zum großen Ziel, ` : ''}${w.n * seaBonus()} % mehr Bier` : `Mach alle acht Weltmeere zu Stammgästen. Jedes bringt dauerhaft ${seaBonus()} % mehr Bier`);
  if (r) {
    const f = share(r, 'f'), s = share(r, 's');
    put($('wdrunk'), `${nf(Math.floor(s * 1000) / 10, 1)} % Stammtrinker, Ziel 95 %`); put($('wtipsy'), `${nf(Math.floor(f * 1000) / 10, 1)} % haben schon probiert`); $('wbar1').style.width = f * 100 + '%'; $('wbar2').style.width = s * 100 + '%';
    put($('wleague'), `Nüchternheitsliga ${Math.floor(r.league * 100)} von 100`); $('wbar3').style.width = r.league * 100 + '%'; put($('wpts'), String(Math.floor(r.pts)));
  }
  let h = '';
  if (r?.over) h = `<div class="sheet"><b class="big">${r.over === 'won' ? 'Dieses Meer trinkt mit!' : 'Die Liga war schneller'}</b><p>Du bekommst: ${r.prize}.</p>${r.over === 'lost' ? '<p>Tipp: Bau früher die Tarnung aus und besiege Türsteher. Beides bremst die Liga.</p>' : ''}${wbtn('again', r.over === 'won' ? 'Nächstes Meer' : 'Noch einmal', {cls:'btn main'})}</div>`;
  else {
    if (!r) h += `<p class="lead">Mach alle Meerestiere zu Stammtrinkern, bevor die Nüchternheitsliga es verhindert. Wähle ein Getränk und tippe auf der Karte ein Startmeer an.</p><div class="drinks" role="group" aria-label="Getränk">${Object.entries(DRINKS).map(([id, d]) => wbtn('drink:' + id, `<span class="ico">${ICONS[id] || ''}</span><b>${d.name}</b><small>${d.from > w.n ? 'Nach dem ersten Meer' : d.text}</small>`, {cls:'stat', off:d.from > w.n, extra:`aria-pressed="${id === wDrink}"`})).join('')}</div>`;
    if (r && r.raid >= 0 && r.raid !== wSel) h += `<div class="drill alarm"><span><b>Razzia: ${regName(r.raid)}</b><small>Läuft die Zeit auf der Karte ab, wird das halbe Meer nüchtern.</small></span>${wbtn('toraid', 'Ansehen')}</div>`;
    if (r && r.ev >= 0) { const e = EVENTS[r.ev]; h += `<div class="sheet choice"><b class="big">${e.title}</b><p>${e.text}</p><div class="pts two">${e.opts.map((o, k) => wbtn('ev:' + k, `<b>${o.name}</b><small>${o.info}</small>`, {cls:'stat', off:(o.cost || 0) > r.pts})).join('')}</div></div>`; }
    h += `<div class="sheet">${regionCard(r)}</div>`;
  }
  paint($('wcard'), h);
  if (r && !r.over) {
    paint($('wups'), UP_GROUPS.map((g, k) => { const list = UPS.filter(u => u.g === k && (more.has('ups') || freeUps(r).includes(u))); return !list.length ? '' : `<h3>${g}</h3><div class="ups">${list.map(u => { const has = r.ups.includes(u.id), open = !u.req || r.ups.includes(u.req); return wbtn('up:' + u.id, `<span class="ico">${ICONS[u.icon || u.id] || ''}</span><span><b>${u.name}</b><small>${u.text}</small></span><em>${has ? 'Fertig' : open ? `${upCost(u)} Punkte` : `Erst ${upOf(u.req).name}`}</em>`, {cls:'up ' + (has ? 'done' : open && r.pts >= upCost(u) ? 'ok' : ''), off:has || !open || r.pts < upCost(u)}); }).join('')}</div>`; }).join('') + moreBtn('ups', `Auch Gekauftes und Gesperrtes zeigen (${UPS.length - freeUps(r).length})`));
    for (const b of $('wspeed').querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.a.split(':')[1] === wSpeed));
  }
}
function measureMap(){
  const m = W < 560, top = $('hud').offsetTop + $('hud').offsetHeight + (m ? 14 : 24), pad = m ? 34 : 80; mapBox = {x:pad, y:top, w:W - pad * 2, h:Math.max(120, H - top - (m ? 62 : 100))};
  $('map').querySelectorAll('.reg').forEach((b, i) => { const [x, y] = regXY(i); b.style.left = x + 'px'; b.style.top = y + 'px'; }); bubbles.forEach(placeBubble);
}
function initWorld(){
  $('map').insertAdjacentHTML('afterbegin', WORLD.regions.map((g, i) => `<button type="button" class="reg" data-r="${i}"><b>${g.name}</b><span></span></button>`).join(''));
  $('map').addEventListener('click', e => { const b = e.target.closest('.reg'); if (!b) return; wSel = +b.dataset.r; blip(4); render(); });
  $('wback').onclick = () => { selectTab(TAB_I.war); $('cmds').querySelector('button')?.focus({preventScroll:true}); };
  $('world').onclick = e => { const b = e.target.closest('[data-a]'); if (!b || fight) return; const [a, v] = b.dataset.a.split(':'); WACT[a](v); save(); render(); };
}
function drawWorld(c, dt){
  wHit = wHit.map(v => Math.max(0, v - dt * 1.2)); const r = S.world.run;
  WORLD.draw(c, still.matches ? 3 : T, W, H, mapBox, {reg:REGS.map((_, i) => ({f:r?.reg[i].f || 0, s:r?.reg[i].s || 0, guard:r ? r.reg[i].g : false, hit:wHit[i]})), sel:wSel, flow:r?.flow || [], league:r?.league || 0});
}
