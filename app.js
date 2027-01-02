{
const $ = id => document.getElementById(id);
// Older phones have no <dialog>: open and close it by hand
if (!document.createElement('dialog').showModal) document.querySelectorAll('dialog').forEach(d => {
  d.classList.add('old'); d.open = false;
  d.showModal = () => { d.open = true; d.setAttribute('open', ''); };
  d.close = () => { if (!d.open) return; d.open = false; d.removeAttribute('open'); d.dispatchEvent(new Event('close')); };
});
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('fr.' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('fr.' + k, JSON.stringify(v)); } catch {} },
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sp = c => MUSHROOMS[c >> 1], CARDS = MUSHROOMS.length * 2;   // two cards (two pictures) for every species
const fits = (c, t) => sp(c).t.includes(t);
const T_IDS = Object.keys(TRAITS), MAX = 4;
// words that need explaining: shown under the trait in the game, and once below the whole album
const WHAT = {
  myco: T('חיה בשותפות עם שורשי צמחים, נותנת מים ומינרלים ומקבלת סוכרים.', 'Partners with plant roots: gives water and minerals, gets sugars.'),
  sapro: T('מפרקת חומר אורגני מת, כמו עץ ועלים.', 'Breaks down dead organic matter, like wood and leaves.'),
  para: T('ניזונה מיצור חי ופוגעת בו.', 'Feeds on a living host and harms it.'),
};
// ms: the clock after the trait appears, and how fast the computer players throw
const LEVELS = { expert: { limit: 10000, bot: [3000, 6500] }, easy: { limit: 20000, bot: [8000, 11000] } };
const PATIENCE = 10000;                              // ms: after someone pressed "continue", how long the others may still read
const GRACE = 1200;                                  // ms: wait for slower networks

// On this computer every tab is a separate player, so a room can be tried with several tabs
const box = LOCAL ? sessionStorage : localStorage;
const me = { id: box.getItem('fr.id') || Math.random().toString(36).slice(2, 10), name: store.get('name') || '', g: store.get('g') || '', at: Date.now() };
box.setItem('fr.id', me.id);
let lang = UI === 'en' ? 'la' : store.get('lang') || 'he';

/* state, written only by the host:
 {rev, by, host, easy, game, phase: lobby|race|result|end, round, trait, wait, recent, players:[{id,name,bot}], hands:{id:[card]}, deck:[card], res:{win,late,wrong}} */
let G = null, net = null, code = '', online = false, solo = false;
const people = [new Map(), new Map()];
const present = () => { const m = new Map([...people[1], ...people[0]]); m.set(me.id, me); return [...m].sort((a, b) => a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1)); };
const level = () => G && G.easy === true ? LEVELS.easy : LEVELS.expert;   // chosen for the game against the computer; rooms play as experts
const isHost = () => G && G.host === me.id;
const show = id => { ['home', 'lobby', 'game', 'book'].forEach(s => $(s).hidden = s !== id); if (id !== 'lobby') song('lobby', false); };
function song(where, on) {                                           // her song, or the original in English: waiting screen and end screen; removing the player stops it
  const btn = $(where).querySelector('[data-song]'), box = $(where).querySelector('.songbox'), player = box.querySelector('.player');
  box.hidden = !on; btn.setAttribute('aria-expanded', on);
  if (!on) return player.replaceChildren();
  const f = document.createElement('iframe');
  f.src = 'https://www.youtube-nocookie.com/embed/' + T('F-CoFH_Uy2s', '3RDjAtoqFiQ') + '?autoplay=1&playsinline=1&rel=0';
  f.title = T('שיר פטריות', 'Mushroom Song'); f.allow = 'autoplay; encrypted-media; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
  player.replaceChildren(f);
}
['lobby', 'end'].forEach(w => $(w).querySelector('[data-song]').onclick = () => song(w, $(w).querySelector('.songbox').hidden));
$('end').addEventListener('close', () => song('end', false));
const nm = p => p.bot && (BOTS.find(b => b.id === p.id) || p).name || p.name || '';   // the computer players' names, in my language
const nameOf = id => nm(G.players.find(p => p.id === id) || {});
const he = c => UI === 'en' ? sp(c).la : sp(c).he;
// The host's phone remembers how far each list got, also between games, so a joke returns only after its whole list was used.
// The choice travels with the round, so everyone sees the same joke: a place in our own list, or the id of an approved joke
// from the players. Only the id is sent, so a joke that was not approved can never appear.
const KIND = ['wait', 'oops', 'none', 'end', 'trait'];
const ours = (kind, t) => kind === 'trait' ? JOKES.trait[t] : JOKES[kind];
// An approved joke belongs to the language it is written in. Whoever plays in the other language gets one from the list instead.
const mine = x => /[א-ת]/.test(x.text) === (UI === 'he');
const num = v => typeof v === 'string' ? [...v].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) : Number.isInteger(v) && v > 0 ? v : 0;
function joke(kind) {
  const v = (G.j || {})[kind], list = ours(kind, G.trait), x = typeof v === 'string' && EXTRA.find(x => x.id === v && mine(x));
  return x ? x.text : list[num(v) % list.length];
}
function nextJokes(trait) {
  const c = store.get('jokes2') || {}, j = {};
  for (const kind of KIND) {
    const key = kind === 'trait' ? 't.' + trait : kind, list = ours(kind, trait), more = EXTRA.filter(x => mine(x) && x.kind === kind && (kind !== 'trait' || x.trait === trait));
    const n = c[key] = (Number.isInteger(c[key]) ? c[key] : Math.floor(Math.random() * list.length)) + 1, at = n % (list.length + more.length);
    j[kind] = at < list.length ? at : more[at - list.length].id;
    const news = kind === 'wait' || kind === 'trait' ? more.filter(x => !(c.seen || []).includes(x.id)) : [];
    if (news.length && Math.random() < .5) j[kind] = news[0].id;            // a newly approved joke does not wait for its turn in the list
    if (typeof j[kind] === 'string' && news.some(x => x.id === j[kind])) c.seen = [...(c.seen || []), j[kind]].slice(-500);
  }
  store.set('jokes2', c);
  return { j };
}
const the = w => w === 'אורניית' ? 'האורניה' : w.includes('-') ? w.replace('-', '-ה') : 'ה' + w;   // האורניה, but ירוקת-הדפים
const flew = x => {
  if (UI === 'en') return `${nameOf(x.id)} threw the ${he(x.card).split(' ')[0]}!`;
  const p = G.players.find(p => p.id === x.id) || {}, verb = p.g === 'f' ? 'העיפה' : p.g === 'm' ? 'העיף' : 'העיפ/ה';
  return `${nm(p)} ${verb} את ${he(x.card).startsWith('פטרת ') ? he(x.card) : the(he(x.card).split(' ')[0])}!`;
};

function valid(s) {
  const card = c => Number.isInteger(c) && c >= 0 && c < CARDS, list = a => Array.isArray(a) && a.length <= CARDS && a.every(card);
  if (!s || !Number.isFinite(s.rev) || typeof s.host !== 'string' || !['lobby', 'race', 'result', 'end'].includes(s.phase)) return false;
  if (s.phase === 'lobby') return true;
  return Array.isArray(s.players) && s.players.length > 0 && s.players.length <= MAX && s.hands && list(s.deck) &&
    s.players.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' && p.name.length <= 24 && list(s.hands[p.id])) &&
    T_IDS.includes(s.trait) && Number.isInteger(s.round) && Number.isInteger(s.game) && s.wait >= 0 && s.wait < 9000 && Array.isArray(s.recent) &&
    (s.phase === 'race' || (s.res && Array.isArray(s.res.late) && Array.isArray(s.res.wrong) && [...s.res.late, ...s.res.wrong, ...(s.res.win ? [s.res.win] : [])].every(x => x && card(x.card))));
}

/* ---------- the host runs the rounds ---------- */
let throws = {}, timers = [];
const later = (f, ms) => timers.push(setTimeout(f, ms));
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };
function commit(patch) {
  const s = { ...G, ...patch, rev: Math.max(Date.now(), (G ? G.rev : 0) + 1), by: me.id, host: me.id };
  if (net) net.send(s);
  apply(s);
}
const active = () => { const here = new Set(present().map(([id]) => id)); return G.players.filter(p => p.bot || here.has(p.id)); };

const BOTS = [T('פטר', 'Fun Gus'), T('שימרית', 'Yeasty'), T('ד"ר זערור', 'Dr. Zaarur')].map((name, i) => ({ id: 'bot' + i, name, g: i === 1 ? 'f' : 'm', bot: true }));
// The next card of a species the hand does not hold yet, so nobody sees the same mushroom twice
const take = (deck, hand) => deck.splice(Math.max(0, deck.findIndex(c => !hand.some(h => h >> 1 === c >> 1))), 1)[0];
function startGame() {                                                // the computer fills every free seat, up to MAX
  const bots = BOTS.map(b => ({ ...b }));
  const players = [...present().map(([id, p]) => ({ id, name: p.name, g: p.g })), ...bots].slice(0, MAX), n = players.length;
  const deck = shuffle([...Array(CARDS).keys()]), size = n <= 5 ? 7 : n === 6 ? 6 : 5, hands = {};
  for (const p of players) { hands[p.id] = []; while (hands[p.id].length < size) hands[p.id].push(take(deck, hands[p.id])); }
  pts = 0;
  startRound({ game: ((G && G.game) || 0) + 1, round: 0, recent: [], players, hands, deck });
}
function startRound(base = {}) {
  stopTimers(); throws = {};
  Object.assign(G = { ...G }, base);
  const act = active(), holders = t => act.filter(p => G.hands[p.id].some(c => fits(c, t))).length;
  // Any trait that someone at the table can answer. Having no matching mushroom and sitting a round out is part of the game.
  let pool = T_IDS.filter(t => holders(t) && !G.recent.includes(t));
  if (!pool.length) pool = T_IDS.filter(holders);
  if (!pool.length) return later(startRound, 3000);
  const race = pool.filter(t => holders(t) > 1);                      // mostly traits that several players hold
  if (race.length && Math.random() < .75) pool = race;
  const trait = pool[Math.floor(Math.random() * pool.length)], nj = nextJokes(trait);
  G.j = nj.j;
  const wait = Math.min(8500, 3500 + joke('wait').length * 60 + Math.floor(Math.random() * 800));   // a longer joke stays longer
  commit({ phase: 'race', round: G.round + 1, trait, wait, recent: [...G.recent, trait].slice(-5), res: null, out: [], ready: [], ...nj });
  later(resolve, wait + level().limit + 1000);
  const k = G.game + '.' + G.round;
  for (const p of G.players.filter(p => p.bot)) {
    const good = G.hands[p.id].filter(c => fits(c, trait)), bad = G.hands[p.id].filter(c => !fits(c, trait)), oops = Math.random() < (good.length ? .15 : .07);
    const pickFrom = oops && bad.length ? bad : good, [from, spread] = level().bot, ms = from + Math.random() * spread;
    if (pickFrom.length) later(() => onAction(p.id, { k, card: pickFrom[Math.floor(Math.random() * pickFrom.length)], ms }), wait + ms);
  }
}
function onReady(id, a) {                                             // the next round starts when everyone has read the joke
  if (!isHost() || G.phase !== 'result' || a.next !== G.game + '.' + G.round || (G.ready || []).includes(id) || !G.players.some(p => p.id === id)) return;
  const ready = [...(G.ready || []), id];
  if (active().every(p => p.bot || ready.includes(p.id))) return startRound();
  commit({ ready });
  if (ready.length === 1) later(startRound, PATIENCE);
}
function onAction(id, a) {
  if (a.next) return onReady(id, a);
  if (!isHost() || G.phase !== 'race' || a.k !== G.game + '.' + G.round || throws[id] || !(a.ms >= 0 && a.ms <= level().limit) || !(G.hands[id] || []).includes(a.card)) return;
  const first = !Object.values(throws).some(x => x.ok);
  throws[id] = { card: a.card, ms: a.ms, ok: fits(a.card, G.trait) };
  commit({ out: Object.keys(throws) });                               // everyone sees who threw; what they threw is shown when the round closes
  if (throws[id].ok && first) later(resolve, GRACE);
  if (!active().some(p => !throws[p.id] && G.hands[p.id].some(c => fits(c, G.trait)))) later(resolve, 500);   // nobody left who can
}
function resolve() {
  if (!G || G.phase !== 'race') return;
  stopTimers();
  const all = Object.entries(throws).map(([id, x]) => ({ id, ...x })).sort((a, b) => a.ms - b.ms);
  const win = all.find(x => x.ok) || null, wrong = all.filter(x => !x.ok), late = all.filter(x => x.ok && x !== win);
  const hands = { ...G.hands }, deck = [...G.deck];
  if (win) { hands[win.id] = hands[win.id].filter(c => c !== win.card); deck.push(win.card); }
  for (const w of wrong) if (deck.length) { w.drew = take(deck, hands[w.id]); hands[w.id] = [...hands[w.id], w.drew]; }
  const over = win && !hands[win.id].length;
  commit({ phase: over ? 'end' : 'result', hands, deck, res: { win, late, wrong }, ready: [] });
}
function resume() {                                                   // host came back, or someone took over
  if (G.phase === 'race') startRound({ round: G.round });
  else if (G.phase === 'result') { stopTimers(); if ((G.ready || []).length) later(startRound, PATIENCE); }
}
/* score, only against the computer: 10 for every mushroom thrown first and up to 10 more for speed, a mistake costs 30, experts double */
let pts = 0;
function count(r) {
  const w = r.win, x2 = G.easy ? 1 : 2;
  if (w && w.id === me.id) pts += x2 * (10 + Math.round(10 * (1 - w.ms / level().limit)));
  if (r.wrong.some(x => x.id === me.id)) pts -= x2 * 30;
}
let hostGone = 0;
setInterval(() => {
  if (!net || !G || !online) return;
  const l = present();
  if (l.some(([id]) => id === G.host)) { hostGone = 0; return; }
  hostGone = hostGone || Date.now();
  const heir = l.find(([id]) => G.phase === 'lobby' || G.players.some(p => p.id === id));
  if (Date.now() - hostGone > 9000 && heir && heir[0] === me.id) { hostGone = 0; commit({}); resume(); }
}, 2000);

/* ---------- every phone ---------- */
let seen = '', rang = '', goAt = 0, thrown = null, revealTimer = 0, goSoon = 0;
function apply(s) {
  const prev = G && G.hands && G.hands[me.id]; G = s;
  if (s.phase === 'lobby') return drawLobby();
  if ($('game').hidden) show('game');
  const k = s.game + '.' + s.round;
  if (s.phase === 'race' && (seen !== k || !s.res && goAt === 0 && !revealTimer)) {
    seen = k; goAt = 0; thrown = null; clearTimeout(revealTimer);
    if ($('end').open) $('end').close();
    if ($('tell').open) $('tell').close();                          // what was written stays in the form
    goSoon = performance.now() + s.wait;
    revealTimer = setTimeout(() => { revealTimer = 0; goAt = performance.now(); beep(720, .12); buzz(60); draw(); }, s.wait);
  }
  if (s.phase === 'result' || s.phase === 'end') {
    clearTimeout(revealTimer); revealTimer = 0; seen = k; goAt = 0;
    const fresh = rang !== k, mineWin = fresh && s.res.win && s.res.win.id === me.id, oops = fresh && s.res.wrong.some(w => w.id === me.id);
    rang = k; if (fresh && solo) count(s.res);
    if (mineWin) { beep(660, .1); beep(990, .22, .11); buzz([40, 40, 120]); } else if (oops) { beep(150, .35); buzz(300); }
  }
  draw(prev);
}
$('next').onclick = () => {                                           // "continue", or the results after the last card
  if (!G) return;
  if (G.phase === 'end') return finish();
  if (G.phase !== 'result') return;
  const a = { next: G.game + '.' + G.round };
  if (isHost()) onAction(me.id, a); else { $('next').disabled = true; net.act(a); }
};
function toss(c) {
  if (!G || G.phase !== 'race' || !goAt || thrown !== null) return;
  const ms = Math.round(performance.now() - goAt);
  if (ms < 150 || ms > level().limit) return;                                              // a finger that was already on its way
  thrown = c; draw();
  const a = { k: G.game + '.' + G.round, card: c, ms };
  if (isHost()) onAction(me.id, a); else net.act(a);
}

/* the clock runs on every phone from the moment the trait appeared there */
let lastSec = -1, lastCount = 0;
const count321 = () => { const n = G && G.phase === 'race' && !goAt && revealTimer ? Math.ceil((goSoon - performance.now()) / 1000) : 0; return n > 0 && n <= 3 ? n : 0; };   // 3, 2, 1 before the trait
setInterval(() => {
  const on = !!G && G.phase === 'race' && goAt > 0, c = $('clock'), LIMIT = level().limit;
  c.hidden = !on;
  const n = count321();
  if (n !== lastCount) { lastCount = n; if (n) { draw(); beep(440, .08); $('big').animate([{ scale: 1.9 }, { scale: 1.25 }], 220); } }
  if (!on) { lastSec = -1; c.classList.remove('hot'); return; }
  const left = Math.max(0, LIMIT - (performance.now() - goAt)), sec = Math.ceil(left / 1000);
  c.style.setProperty('--p', left / LIMIT);
  if (sec === lastSec) return;
  lastSec = sec; c.firstElementChild.textContent = sec; c.classList.toggle('hot', sec <= 3);
  if (sec === LIMIT / 1000 || thrown !== null) return;
  if (sec > 3) beep(330, .04); else if (sec) { beep(880, .09); beep(880, .09, .5); buzz(40); } else { beep(196, .5); draw(); }
}, 80);

const cardHTML =(c, l = lang) => { const m = sp(c); return `<span class="pc">${picture(m, c & 1)}</span><span class="nm ${l}">${l === 'la' ? m.la : m.he}</span>${m.photos ? `<span class="cr">${m.photos[c & 1].credit}</span>` : ''}`; };
let handKey = '';
function drawHand(prev) {
  const H = G.hands[me.id] || [], key = lang + H.join();
  if (key !== handKey) {
    handKey = key;
    $('hand').replaceChildren(...H.map(c => {
      const b = document.createElement('button'); b.className = 'card'; b.dataset.c = c; b.innerHTML = cardHTML(c);
      if (prev && !prev.includes(c)) b.classList.add('new');
      b.onpointerdown = e => { if (e.button === 0) toss(c); };        // counts the touch itself, not the release
      b.onclick = () => toss(c);
      return b;
    }));
    layout();
  }
  const res = G.phase === 'result' || G.phase === 'end';
  $('hand').classList.toggle('idle', !goAt || thrown !== null);
  $('hand').classList.toggle('show', res && H.some(c => fits(c, G.trait)));
  [...$('hand').children].forEach(b => { const c = +b.dataset.c; b.classList.toggle('out', !res && c === thrown); b.classList.toggle('fit', res && fits(c, G.trait)); });
}
function layout() {
  const h = $('hand'), n = h.children.length; if (!n || $('game').hidden) return;
  const W = h.clientWidth - 8, H = h.clientHeight - 8, g = 8; let best = 0, cols = 3;
  for (let c = 1; c <= Math.min(n, 12); c++) { const r = Math.ceil(n / c), w = Math.min((W - g * (c - 1)) / c, (H - g * (r - 1)) / r / 1.42, 190); if (w > best) { best = w; cols = c; } }
  if (best < 52) { cols = Math.max(4, Math.floor((W + g) / 90)); best = (W - g * (cols - 1)) / cols; h.style.alignContent = 'start'; } else h.style.alignContent = 'center';
  const tall = Math.floor(best * 1.42);
  if (best < 100) best = Math.min((W - g * (cols - 1)) / cols, best * 1.4);   // low on height: use the free width, long names need it
  best = Math.floor(best); h.style.gridTemplateColumns = `repeat(${cols},${best}px)`; h.style.setProperty('--w', best + 'px');
  h.style.gridAutoRows = tall + 'px'; h.classList.toggle('small', best < 80);   // fixed rows: cards never slide over each other
  fitNames(h);
}
// a long name gets smaller letters instead of being cut
function fitNames(box) {
  box.querySelectorAll('.nm').forEach(e => {
    e.style.fontSize = ''; const h = e.clientHeight; e.style.height = h + 'px';
    let x = parseFloat(getComputedStyle(e).fontSize);
    while ((e.scrollHeight > h + 1 || e.scrollWidth > e.clientWidth) && x > 7.5) e.style.fontSize = (x -= .5) + 'px';
    e.style.height = e.style.fontSize ? h + 'px' : '';
  });
}
new ResizeObserver(layout).observe($('hand'));

// The middle box keeps one height on phones, so the cards never change size when a round starts; long text shrinks instead.
function fitCall() {
  const c = $('call'), b = $('big'), s = $('sub'), k = $('kick'); b.style.fontSize = s.style.fontSize = k.style.fontSize = '';
  if (innerWidth >= 700) return;
  $('clock').hidden = !(G.phase === 'race' && goAt > 0);   // measure with the clock already in or out
  let x = parseFloat(getComputedStyle(b).fontSize), y = 15;
  while (c.scrollHeight > c.clientHeight + 1 && (x > 22 || y > 11)) { if (x > 22) b.style.fontSize = (x -= 2) + 'px'; if (x <= 30 && y > 11) s.style.fontSize = (y -= .5) + 'px'; if (x <= 26) k.style.fontSize = '12px'; }
}
function draw(prev) { paint(prev); if (G && G.hands) { fitCall(); document.querySelectorAll('.seat .card').forEach(fitNames); } }
function paint(prev) {
  if (!G || !G.hands) return;
  drawHand(prev);
  const here = new Set(present().map(([id]) => id));
  // around the table: my cards at the bottom, everyone else on the other sides
  const at = Math.max(0, G.players.findIndex(p => p.id === me.id)), n = G.players.length;
  const others = G.players.map((_, i) => G.players[(at + i) % n]).slice(1);
  const sides = others.length === 1 ? ['top'] : others.length === 2 ? ['left', 'right'] : ['left', 'top', 'right'];
  document.querySelectorAll('.seat').forEach(s => {
    const side = s.classList[1], p = others[sides.indexOf(side)], r = G.res;
    s.className = 'seat ' + side; s.replaceChildren(); if (!p) return;
    const k = G.hands[p.id].length, shown = Math.min(k, 12), fan = document.createElement('div'), name = document.createElement('span'), b = document.createElement('b');
    fan.className = 'backs';
    for (let i = 0; i < shown; i++) { const c = document.createElement('i'); c.style.setProperty('--r', (i - (shown - 1) / 2) * Math.min(11, 74 / shown) + 'deg'); fan.append(c); }
    name.textContent = nm(p); b.textContent = k; name.append(' ', b); s.append(fan, name);
    if (!p.bot && !here.has(p.id)) s.classList.add('off');
    if (G.phase === 'race') { if ((G.out || []).includes(p.id)) { const t = document.createElement('em'); t.textContent = T('קלף באוויר!', 'Card in the air!'); s.append(t); s.classList.add('threw'); } return; }
    const x = [r.win, ...r.late, ...r.wrong].find(x => x && x.id === p.id);
    if (!x) return;
    const kind = x === r.win || (r.win && r.win.id === p.id) ? 'won' : r.wrong.includes(x) ? 'oops' : 'late', card = document.createElement('div'), tag = document.createElement('em');
    card.className = 'card'; card.innerHTML = cardHTML(x.card); tag.textContent = { won: T('ראשון!', 'First!'), late: T('מאוחר מדי', 'Too late'), oops: T('טעות!', 'Wrong!') }[kind];
    fan.replaceWith(card); s.append(tag); s.classList.add(kind);
  });
  const bottom = G.players[at], left = G.hands[bottom.id].length;
  const funny = G.phase !== 'race' && joke('trait');
  $('mine').classList.toggle('joke', !!funny);
  $('mine').textContent = funny || `${nm(bottom)} · ${left === 1 ? T('קלף אחרון!', 'last card!') : left + T(' קלפים', ' cards')}`;
  const say = (s, k, b, t) => { $('call').dataset.s = s; $('kick').textContent = k; $('big').textContent = b; $('big').classList.toggle('long', b.length > 20); $('big').classList.toggle('count', typeof b === 'number'); $('sub').textContent = t; };
  $('next').hidden = true;
  if (net && !online) return say('', '', T('מתחברים מחדש…', 'Reconnecting…'), '');
  const inGame = !!G.hands[me.id], q = TRAITS[G.trait];
  if (G.phase === 'race') {
    if (!goAt) say('', T('סיבוב', 'Round') + ' ' + G.round, count321() || T('היכון…', 'Ready…'), inGame ? joke('wait') :T('המשחק כבר התחיל, אפשר לצפות', 'The game has started, you can watch'));
    else if (thrown !== null) say('thrown', q, he(thrown) + T(' באוויר!', ' is flying!'), T('רגע, בודקים מי היה ראשון', 'Checking who was first'));
    else if (performance.now() - goAt >= level().limit) say('', q, T('נגמר הזמן!', 'Time\'s up!'), '');
    else say('go', '', q, inGame ? WHAT[G.trait] || T('נוגעים בפטרייה מתאימה. אין לך? לא זורקים.', 'Tap a matching mushroom. None? Don\'t throw.') : T('המשחק כבר התחיל, אפשר לצפות', 'The game has started, you can watch'));
  } else {
    const { win, late, wrong } = G.res, bits = win ? [he(win.card)] : [];
    for (const w of wrong) bits.push(`${T('טעות של', 'Wrong,')} ${nameOf(w.id)}: ${he(w.card)}. ${joke('oops')}`);
    if (late.length && innerWidth >= 700) bits.push(`${T('מאוחר מדי', 'Too late')}: ${late.map(x => nameOf(x.id)).join(', ')}`);
    if (!win && !wrong.length) bits.push(joke('none'));
    if (inGame && ![win, ...late, ...wrong].some(x => x && x.id === me.id) && !G.hands[me.id].some(c => fits(c, G.trait))) bits.push(T('הפעם לא הייתה לך פטרייה מתאימה', 'You had no matching mushroom this time'));
    say('', q, win ? flew(win) : wrong.length ? T('אף אחד לא נפטר מקלף', 'Nobody got rid of a card') : T('נגמר הזמן!', 'Time\'s up!'), bits.join(' · '));
    const done = (G.ready || []).includes(me.id), b = $('next');
    b.hidden = G.phase === 'result' && !inGame; b.disabled = done && G.phase === 'result';
    b.textContent = G.phase === 'end' ? T('לתוצאות', 'Results') : done ? T('מחכים לאחרים…', 'Waiting for the others…') : T('המשיכו', 'Continue');
  }
}

function finish() {
  const rank = [...G.players].sort((a, b) => G.hands[a.id].length - G.hands[b.id].length);
  $('ewho').textContent = T(`ניצחון ל${/^[א-ת]/.test(nm(rank[0])) ? '' : '־'}${nm(rank[0])}!`, `${nm(rank[0])} wins!`);
  $('etable').replaceChildren(...rank.map(p => { const li = document.createElement('li'), n = G.hands[p.id].length; [nm(p), n === 0 ? T('בלי קלפים', 'no cards') : n === 1 ? T('נשאר קלף אחד', '1 card left') : T(`נשארו ${n} קלפים`, `${n} cards left`)].forEach(t => { const s = document.createElement('span'); s.textContent = t; li.append(s); }); return li; }));
  $('again').hidden = !isHost(); $('emsg').textContent = isHost() ? '' : T(`${nameOf(G.host)} יכול/ה להתחיל עוד משחק.`, `${nameOf(G.host)} can start another game.`);
  $('ejoke').textContent = joke('end');
  if (!$('end').open) offerScore(solo && rank[0].id === me.id);
  if (!$('end').open) { $('end').showModal(); party(); }
}
/* ---------- the winners' table (kept in Nitzan's Google sheet) ---------- */
let entry = null, board = false;           // the table stays hidden until the sheet answers with one
if (BACKEND) fetch(BACKEND + '?what=scores').then(r => r.json()).then(r => { board = Array.isArray(r.top); $('winners').hidden = !board; }).catch(() => {});
function offerScore(won) {
  $('score').hidden = !(won && board && pts > 0); if ($('score').hidden) return;
  entry = { type: 'score', score: pts, level: G.easy ? 'easy' : 'expert', nonce: Math.random().toString(36).slice(2) + Date.now().toString(36) };
  $('pts').textContent = T(`${pts} נקודות! איזה שם לכתוב בטבלה? כולם יראו אותו.`, `${pts} points! Which name goes in the table? Everyone will see it.`);
  $('sname').value = $('me').value.trim(); $('sform').hidden = false; $('smsg').textContent = '';
}
function drawBoard(top, mineId) {
  $('blist').replaceChildren(...(Array.isArray(top) ? top : []).slice(0, 10).map(x => {
    const li = document.createElement('li'), n = document.createElement('b'), l = document.createElement('small'), p = document.createElement('span');
    n.textContent = String(x.name).slice(0, 16); l.textContent = x.level === 'easy' ? T('מתחילים', 'Beginners') : T('מומחים', 'Experts'); p.textContent = +x.score || 0;
    if (mineId && x.id === mineId) li.className = 'me';
    li.append(n, l, p); return li;
  }));
}
$('sform').onsubmit = async e => {
  e.preventDefault(); if (!entry) return;
  const name = $('sname').value.trim(), b = $('sform').querySelector('button');
  if (!name) { $('smsg').textContent = T('צריך לכתוב שם.', 'Write a name.'); $('sname').focus(); return; }
  b.disabled = true; $('smsg').textContent = T('שולחים…', 'Sending…');
  try {
    const r = await (await fetch(BACKEND, { method: 'POST', body: JSON.stringify({ ...entry, name }), signal: AbortSignal.timeout(20000) })).json();
    if (!r.ok) throw r;
    $('sform').hidden = true; $('smsg').textContent = r.rank ? T(`מקום ${r.rank} בטבלה!`, `Number ${r.rank} in the table!`) : T('נשמר!', 'Saved!');
    drawBoard(r.top, entry.nonce); $('bmsg').textContent = $('smsg').textContent; $('board').showModal(); entry = null;
  } catch { $('smsg').textContent = T('זה לא נשלח. אפשר לנסות שוב.', 'Not sent. Try again.'); }
  b.disabled = false;
};
$('winners').onclick = async () => {
  $('blist').replaceChildren(); $('bmsg').textContent = T('רגע…', 'One moment…'); $('board').showModal();
  try {
    const top = (await (await fetch(BACKEND + '?what=scores', { signal: AbortSignal.timeout(20000) })).json()).top;
    drawBoard(top); $('bmsg').textContent = top.length ? '' : T('עוד אף אחד לא ניצח. יש פה הזדמנות.', 'Nobody has won yet. This is your chance.');
  } catch { $('bmsg').textContent = T('הטבלה לא נטענה. אפשר לנסות שוב.', 'The table did not load. Try again.'); }
};
$('boardx').onclick = () => $('board').close();

/* mushrooms fly all over the screen for as long as the end window is open */
function party() {
  const box = $('party'), W = innerWidth, H = innerHeight, size = Math.min(110, Math.max(58, W * .16)), many = W < 700 ? 34 : 54;
  const R = (a, b) => a + Math.random() * (b - a);
  box.replaceChildren();
  const fly = (e, first) => {
    if (!$('end').open || !e.isConnected) return;
    const m = MUSHROOMS[Math.floor(Math.random() * MUSHROOMS.length)], k = R(.6, 1.35), side = Math.random();
    e.innerHTML = picture(m); e.style.width = size * k + 'px';
    const x0 = side < .6 ? R(0, W) : side < .8 ? -size : W + size, y0 = side < .6 ? H + size : R(H * .4, H);
    const x2 = x0 < 0 ? R(W * .5, W + size) : x0 > W ? R(-size, W * .5) : x0 + R(-W * .5, W * .5), top = R(-H * .1, H * .45), spin = R(-900, 900);
    const at = (x, y, r) => `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg)`;
    const a = e.animate([
      { transform: at(x0, y0, 0), easing: 'cubic-bezier(.15,.6,.4,1)' },
      { transform: at((x0 + x2) / 2, top, spin / 2), easing: 'cubic-bezier(.6,0,.85,.4)' },
      { transform: at(x2, H + size * 1.5, spin) },
    ], { duration: R(2200, 3800), delay: first ? R(0, 2200) : R(0, 1800), fill: 'both' });
    a.onfinish = () => { a.cancel(); if (box.children.length > many / 3) e.remove(); else fly(e); };   // a big burst, then fewer, so the results can be read
  };
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) for (let i = 0; i < many; i++) { const e = document.createElement('div'); box.append(e); fly(e, true); }
  [523, 659, 784, 1047, 784, 1047].forEach((f, i) => beep(f, .16, i * .13));
}
$('again').onclick = () => { if (isHost() && G.phase === 'end') { $('end').close(); startGame(); } };
$('end').oncancel = e => e.preventDefault();

/* ---------- sound ---------- */
let ac = null, mute = !!store.get('mute');
function beep(f, len, at = 0) {
  if (mute) return;
  try {
    ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
    o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.08, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
  } catch {}
}
const buzz = x => { try { navigator.vibrate && navigator.vibrate(x); } catch {} };
const drawMute = () => { $('mute').textContent = mute ? T('שקט', 'Muted') : T('צליל', 'Sound'); $('mute').setAttribute('aria-pressed', mute); };
$('mute').onclick = () => { mute = !mute; store.set('mute', mute); drawMute(); };

/* ---------- room ---------- */
let roomWait = 0;
const link = () => location.origin + location.pathname + (UI === 'en' ? '?en' : '') + '#' + code;
function enterRoom(c, host) {
  if (typeof mqtt === 'undefined' || typeof qrcode === 'undefined') {       // needed only for rooms, so they load last
    $('homemsg').textContent = T('רגע, פותחים את החדר…', 'One moment, opening the room…');
    clearTimeout(roomWait); roomWait = setTimeout(() => { if (!solo && !$('home').hidden) enterRoom(c, host); }, 200); return;
  }
  $('homemsg').textContent = '';
  code = c; solo = false; G = null; seen = ''; handKey = ''; online = false; people.forEach(m => m.clear());
  me.at = Date.now(); history.replaceState(null, '', '#' + c);
  try { sessionStorage.setItem('fr.room', c); } catch {}
  const refresh = () => { if (G && G.phase !== 'lobby') draw(); else drawLobby(); };
  net = openRoom(c, me, {
    status(ok) { online = ok; refresh(); },
    person(b, id, p) { p ? people[b].set(id, p) : people[b].delete(id); refresh(); },
    dropped(b) { people[b].clear(); refresh(); },
    state(s) {
      if (!valid(s) || (G && (s.rev < G.rev || (s.rev === G.rev && s.by <= G.by)))) return;
      const back = !G && s.host === me.id;
      net.keep(s); apply(s);
      if (!isHost()) stopTimers(); else if (back) resume();           // the host refreshed the page
    },
    action: onAction,
  });
  if (host) { G = { rev: Date.now(), by: me.id, host: me.id, game: 0, phase: 'lobby' }; net.send(G); }
  const q = qrcode(0, 'M'); q.addData(link()); q.make();
  $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  $('roomcode').textContent = c; $('localnote').hidden = !LOCAL;
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(`${T('בואו לזרוק פטריות!', 'Come throw some mushrooms!')} ${link()}`);
  show('lobby'); drawLobby();
}
function drawLobby() {
  if (!net) return;
  if (G && G.phase === 'lobby' && $('lobby').hidden) show('lobby');
  const l = present();
  const free = Math.max(0, MAX - l.length), row = (t, bot) => { const li = document.createElement('li'); li.textContent = t; if (bot) li.className = 'bot'; return li; };
  $('who').replaceChildren(...l.map(([id, p]) => row(p.name + (id === me.id ? T(' (אני)', ' (me)') : ''))), ...(G && online ? BOTS.slice(0, free).map(b => row(b.name + T(' (מחשב)', ' (computer)'), true)) : []));
  $('start').hidden = !isHost(); $('start').disabled = !online;
  $('lobbymsg').textContent = !online ? T('מתחברים…', 'Connecting…') : !G ? T('מחפשים את החדר. אם זה נמשך, כדאי לבדוק את הקוד.', 'Looking for the room. If this takes long, check the code.') : isHost() ? (l.length > MAX ? T(`משחקים עד ${MAX}. האחרונים שנכנסו יחכו.`, `Up to ${MAX} players. The last to join will wait.`) : free ? T('מתחילים אחרי שכל החברים נכנסו. במקומות הפנויים ישחק המחשב.', 'Start when all your friends are in. The computer takes the empty seats.') : '') : T('מי שפתח את החדר מתחיל את המשחק.', 'Whoever opened the room starts the game.');
}
$('start').onclick = () => { if (isHost()) startGame(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('copy').textContent = T('הועתק', 'Copied'); } catch { $('copy').textContent = link(); } setTimeout(() => $('copy').textContent = T('העתקת הקישור', 'Copy the link'), 2500); };
document.querySelectorAll('[data-exit]').forEach(b => b.onclick = () => {
  if (net) net.close();
  stopTimers(); clearTimeout(revealTimer); revealTimer = 0; net = null; G = null; solo = false; seen = ''; handKey = '';
  try { sessionStorage.removeItem('fr.room'); } catch {}
  if ($('end').open) $('end').close();
  history.replaceState(null, '', location.pathname); show('home');
});

/* ---------- home ---------- */
const needName = () => {
  me.name = $('me').value.trim();
  if (!me.name) { $('homemsg').textContent = T('צריך לכתוב שם, כדי שידעו מי זרק.', 'Write your name, so everyone knows who threw.'); $('me').focus(); return true; }
  $('homemsg').textContent = ''; store.set('name', me.name);
};
$('go').onclick = () => { if (!needName()) enterRoom(String(1000 + Math.floor(Math.random() * 9000)), true); };
$('join').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) $('homemsg').textContent = T('הקוד הוא 4 ספרות.', 'The code has 4 digits.'); else if (!needName()) enterRoom(c, false); };
$('solo').onclick = () => $('pick').showModal();
$('pickx').onclick = () => $('pick').close();
document.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { $('pick').close(); playSolo(b.dataset.level === 'easy'); });
const playSolo = easy => { me.name = $('me').value.trim() || T('אני', 'Me'); people.forEach(m => m.clear()); solo = true; seen = ''; handKey = ''; G = { rev: 0, host: me.id, easy, game: 0 }; startGame(); };
document.querySelectorAll('[name=g]').forEach(r => { r.checked = r.value === me.g; r.onchange = () => store.set('g', me.g = r.value); });
document.querySelectorAll('[name=lang]').forEach(r => { r.checked = r.value === lang; r.onchange = () => { lang = r.value; store.set('lang', lang); drawFan(); }; });
const drawFan = () => $('fan').innerHTML = [14, 2, 40, 38].map(c => `<div class="card">${cardHTML(c)}</div>`).join('');
// The album: one field-guide card for every species. Texts are in cards.js and cards_en.js
const MONTHS = T(['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'], ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']);
const size = s => s.replace(/(\d[\d.]*(?:–[\d.]+)?) (ס"מ|cm)/g, '<bdi class="nb">$1 $2</bdi>');
const part = (t, v) => `<section><h4>${t}</h4><p>${size(v)}</p></section>`;
const look = (t, v) => `<section><h4>${t}</h4><dl><dt>${T('צורה', 'Shape')}</dt><dd>${size(v[0])}</dd><dt>${T('צבע', 'Colour')}</dt><dd>${v[1]}</dd></dl></section>`;
const infoCard = (m, i) => {
  const c = (UI === 'en' ? INFO_EN : INFO)[m.id], f = FAMILY[m.id], fertile = part(T('שכבה פורייה', 'Fertile layer'), c.u);
  const names = UI === 'en' ? `<h3>${i + 1}. <i>${m.la}</i></h3><small>${f[1]}</small>` : `<h3>${i + 1}. ${m.he}</h3><i>${m.la}</i><small>${f[0] ? 'משפחת ה' + f[0] : f[1]}</small>`;
  return `<article class="info" data-m="${m.id}"><header>${names}</header>
<div class="look">${picture(m).replace('<img', '<img loading="lazy"')}<div class="hab">${HABITAT[m.id].split(' ').map(k => `<figure><img loading="lazy" src="pics/hab/${k}.webp" alt=""><figcaption>${T(...HAB[k])}</figcaption></figure>`).join('')}</div></div>
<div class="facts">${part(T('בית גידול', 'Habitat'), c.h)}${c.b ? look(T('גוף הפטרייה', 'Body'), c.b) + fertile : look(T('כובע', 'Cap'), c.c) + fertile + look(T('רגל', 'Stem'), c.r)}${c.x ? part(T('שינוי צבע', 'Colour change'), c.x) : ''}${part(T('אורח חיים', 'Way of life'), Object.keys(WHAT).filter(t => m.t.includes(t)).map(t => TRAITS[t]).join(', ') || c.l)}</div>
<div class="year"><h4>${T('עונה', 'Season')}</h4>${[8, 9, 10, 11, 0, 1, 2, 3, 4, 5, 6, 7].map(k => `<span class="s${SEASON[m.id][k]}" title="${MONTHS[k]}"><u>${MONTHS[k]}</u><em>${k + 1}</em></span>`).join('')}</div><div class="shots" data-m="${m.id}"></div></article>`;
};
const byName = () => [...MUSHROOMS].sort((a, b) => UI === 'en' ? a.la.localeCompare(b.la, 'en') : a.he.localeCompare(b.he, 'he'));
const sourceRow = m => `<li><b>${UI === 'en' ? `<i>${m.la}</i>` : m.he}</b> ${SOURCES[m.id].map(([k, u, who]) => `<a href="${u}" target="_blank" rel="noopener">${[].concat(SOURCE_NAMES[k])[UI === 'en' ? 1 : 0] || SOURCE_NAMES[k]}${who ? `: <bdi>${who}</bdi>` : ''}</a>`).join(', ')}</li>`;
$('album').onclick = () => {
  $('bookt').textContent = MUSHROOMS.length + T(' הפטריות', ' mushrooms');
  $('pages').innerHTML = byName().map(infoCard).join('');
  $('life').innerHTML = Object.keys(WHAT).map(t => `<b>${TRAITS[t]}:</b> ${WHAT[t]}`).join('<br>');
  $('srcs').querySelector('ul').innerHTML = byName().map(sourceRow).join('');
  $('find').value = ''; $('nofind').textContent = ''; fillShots();
  show('book'); scrollTo(0, 0);
};
$('find').oninput = () => {
  const on = new Set(findMushrooms($('find').value).map(m => String(m.id)));
  document.querySelectorAll('#pages .info').forEach(a => a.hidden = !on.has(a.dataset.m));
  $('nofind').textContent = on.size ? '' : T('לא מצאנו פטרייה בשם הזה.', 'No mushroom with this name.');
};
$('bookx').onclick = () => show('home');
$('me').value = me.name; drawFan(); drawMute();
$('forest').innerHTML = '<div class="trees"></div>';
const hash = () => (/^#(\d{4})$/.exec(location.hash) || [])[1];
if (hash()) {
  $('code').value = hash();
  if (me.name && sessionStorage.getItem('fr.room') === hash()) enterRoom(hash(), false);   // a refresh returns to the game
  else $('homemsg').textContent = T(`הוזמנת לחדר ${hash()}. כותבים שם ולוחצים כניסה.`, `You're invited to room ${hash()}. Write your name and press Join.`);
}
addEventListener('hashchange', () => { if (!net && hash()) $('code').value = hash(); });
READY = true;
if (EARLY) { if (!hash()) $('homemsg').textContent = ''; EARLY.click(); EARLY = null; }   // a tap from before the game was ready
}
