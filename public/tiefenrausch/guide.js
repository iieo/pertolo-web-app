'use strict';
/* Wegweiser: Es gibt immer genau einen nächsten Schritt. Der erste passende Eintrag gewinnt, Dringendes steht oben. */
const more = new Set(), snooze = {};
const toggleMore = k => { if (!more.delete(k)) more.add(k); };
const moreBtn = (k, shut) => btn('more:' + k, more.has(k) ? 'Weniger zeigen' : shut, {cls:'btn more', extra:`aria-expanded="${more.has(k)}"`});
const teamFree = () => S.team.reduce((a, i) => a + freePts(S.crew[i]), 0);
const hireable = () => CREW.map((_, i) => i).filter(i => !S.crew[i]).sort((a, b) => priceOf(a) - priceOf(b));
// Was sich mit dem Bier in der Kasse zusammen erforschen lässt, Günstiges zuerst
const labNow = () => { let left = S.light; return LAB.filter(l => !has(l.id) && l.ok()).sort((a, b) => a.cost - b.cost).filter(l => labCost(l) <= left && (left -= labCost(l), true)); };
const freeUps = r => UPS.filter(u => !r.ups.includes(u.id) && (!u.req || r.ups.includes(u.req)));
const buyStep = i => ({k:'life', at:'life', text:`Hol dir mehr Gäste: ${KINDS[i].name}`, pre:() => { if (items[i].b.hidden) more.add('list'); }, to:() => items[i].b});
const STEPS = [
  () => !S.team.length && {k:'starter', at:'war', text:'Such dir deinen ersten Kämpfer aus', pre:() => { warView = 'team'; }, to:'#war [data-a^="hire"]'},
  () => { const r = running(); return r && r.raid >= 0 && {k:'raid', at:'world', text:`Wehr die Razzia ab: ${regName(r.raid)}`, pre:() => { wSel = r.raid; }, to:'#wcard [data-a="fight"]'}; },
  () => { const r = running(); return r && r.ev >= 0 && {k:'ev', at:'world', text:`Entscheide dich: ${EVENTS[r.ev].title}`, to:'#wcard [data-a^="ev"]:not([aria-disabled])'}; },
  () => S.world.run?.over && {k:'sea', at:'world', text:'Schließ die Runde ab', to:'#wcard [data-a="again"]'},
  () => { const n = teamFree(); return n > 0 && {k:'pts', at:'war', text:`Verteile ${n} ${n === 1 ? 'Teampunkt' : 'Teampunkte'}`, pre:() => { warView = 'team'; }, to:'#war [data-a="spread"]'}; },
  () => { const l = labNow(); return l.length > 0 && {k:'lab', at:'lab', text:l.length > 1 ? `Erforsche ${l.length} neue Sachen` : `Erforsche ${l[0].name}`, to:() => l.length > 1 ? $('laball') : labItems[LAB.indexOf(l[0])].b}; },
  () => { const k = SKILLS.filter(canLearn).sort((a, b) => a.cost[skill(a.id)] - b.cost[skill(b.id)])[0]; return k && {k:'skill', at:'pearl', text:`Lerne das Talent ${k.name}`, pre:() => { branch = k.b; picked = k.id; }, to:'#learn'}; },
  () => { const g = pearlGain(); return g >= 5 && g >= S.pearls * .5 && {k:'dive', at:'pearl', text:`Tauch ab und hol dir ${pearls(g)}`, to:'#dive'}; },
  () => S.stage > 1 && S.own[0] < 10 && S.light >= costOf(0, 1) && buyStep(0),
  () => { const i = bestBuy(0); return i >= 0 && S.light >= costOf(i, 1) * 5 && buyStep(i); },
  () => !tabs[TAB_I.world].hidden && !S.world.run && {k:'sea', at:'world', text:S.world.n ? `Bekehre das nächste Meer: ${seaName(S.world.n)}` : 'Bekehre dein erstes Meer', to:'#wcard [data-a="start"]'},
  () => { const r = running(), i = r && share(r, 'f') > .4 ? r.reg.findIndex((q, i) => q.g && chance(worldOffer(i)) > .5) : -1; return i >= 0 && {k:'door', at:'world', text:`Besiege den Türsteher: ${regName(i)}`, pre:() => { wSel = i; }, to:'#wcard [data-a="fight"]'}; },
  () => { const r = running(), u = r && freeUps(r).filter(u => r.pts >= upCost(u)).sort((a, b) => a.cost - b.cost)[0]; return u && {k:'up', at:'world', text:`Kauf im Ausschank: ${u.name}`, to:`#wups [data-a="up:${u.id}"]`}; },
  () => { const i = S.team.length < teamMax() ? hireable()[0] : undefined; return i !== undefined && S.caps >= priceOf(i) && {k:'hire', at:'war', text:`Heuere ein neues Tier an: ${KINDS[i].name}`, pre:() => { warView = 'team'; sel = i; }, to:`#war [data-a="hire:${i}"]`}; },
  () => { const i = S.team.length < teamMax() ? Object.keys(S.crew).map(Number).find(i => !S.team.includes(i)) : undefined; return i !== undefined && {k:'bench', at:'war', text:`Hol ${KINDS[i].name} ins Team`, pre:() => { warView = 'team'; sel = i; }, to:`#war [data-a="team:${i}"]`}; },
  () => {
    for (const i of S.team) { const u = S.crew[i], k = u.use.find(k => u.rk[k] < RANK_MAX && u.rk[k] <= 1 + u.lv / 5 && u.rk[k] * 20 <= S.caps); if (k !== undefined) return {k:'train', at:'war', text:`Trainiere ${MOVES[CREW[i].moves[k]].name} (${KINDS[i].name})`, pre:() => { warView = 'team'; sel = i; }, to:`#war [data-a="train:${k}"]`}; }
  },
  () => S.team.length && chance(offers(S.stage)[0]) > .5 && {k:'fight', at:'war', text:isBoss(S.stage) ? `Besiege den Boss in Kampf ${S.stage}` : `Gewinne Kampf ${S.stage}`, pre:() => { warView = 'foes'; }, to:'#war [data-a="go:0"]'},
  () => S.stage > 1 && S.team.length && {k:'drill', at:'war', text:'Übe, bis dein Team stärker ist', pre:() => { warView = 'foes'; more.add('foes'); }, to:'#war [data-a="drill"]'},
];
function nextStep(){ for (const f of STEPS) { const s = f(); if (s && !(snooze[s.k] > Date.now())) return s; } return null; }
let step = null;
function renderGuide(){
  const g = GOALS[S.goal], n = g?.now?.(); step = fight ? null : nextStep();
  $('guide').hidden = !!fight || (!step && !g);
  put($('goaltext'), g ? `Ziel: ${g.name}${n ? ` (${n[0]} von ${n[1]})` : ''}` : 'Alle Ziele geschafft');
  put($('steptext'), step ? step.text : 'Zapf in Ruhe weiter');
  $('stepgo').hidden = $('stepskip').hidden = !step;
  const at = step ? TAB_I[step.at] : -1;
  dots.forEach((d, i) => { d.hidden = i !== at || !panels[i].hidden; }); pubDot.hidden = !PUB.includes(at) || PUB.some(i => !panels[i].hidden);
}
function initGuide(){
$('laball').onclick = () => {
  const l = labNow(); if (!l.length) return; for (const x of l) { S.light = Math.max(0, S.light - labCost(x)); S.lab.push(x.id); S.buys++; }
  chime(3, 5, 8, 10); burst(60); toast(`${l.length}-mal geforscht!`, true); save(); render(); (labItems.find(x => !x.b.hidden)?.b || $('morelab')).focus({preventScroll:true});
};
$('stepgo').onclick = () => {
  const s = step; if (!s) return; s.pre?.(); const i = TAB_I[s.at]; tabs[i].hidden = false; selectTab(i);
  const el = typeof s.to === 'string' ? document.querySelector(s.to) : s.to(); if (!el) return;
  el.scrollIntoView({block:'center'}); el.focus({preventScroll:true, focusVisible:true});
  document.querySelectorAll('.here').forEach(x => x.classList.remove('here')); el.classList.add('here'); setTimeout(() => el.classList.remove('here'), 2600);
};
$('stepskip').onclick = () => { if (step) snooze[step.k] = Date.now() + 180e3; render(); ($('stepgo').hidden ? $('tabs').querySelector('[aria-selected=true]') : $('stepgo')).focus(); };
}
