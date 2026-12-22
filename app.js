{
const $ = id => document.getElementById(id);
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('fr.' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('fr.' + k, JSON.stringify(v)); } catch {} },
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sp = c => MUSHROOMS[c >> 1], CARDS = MUSHROOMS.length * 2;   // two cards (two pictures) for every species
const fits = (c, t) => sp(c).t.includes(t);
const T_IDS = Object.keys(TRAITS), MAX = 4;
const GRACE = 1200, TIMEOUT = 20000, PAUSE = 5000;   // ms: wait for slower networks, longest round, break between rounds

// On this computer every tab is a separate player, so a room can be tried with several tabs
const box = LOCAL ? sessionStorage : localStorage;
const me = { id: box.getItem('fr.id') || Math.random().toString(36).slice(2, 10), name: store.get('name') || '', at: Date.now() };
box.setItem('fr.id', me.id);
let lang = store.get('lang') || 'he';

/* state, written only by the host:
 {rev, by, host, game, phase: lobby|race|result|end, round, trait, wait, recent, players:[{id,name,bot}], hands:{id:[card]}, deck:[card], res:{win,late,wrong}} */
let G = null, net = null, code = '', online = false, solo = false;
const people = [new Map(), new Map()];
const present = () => { const m = new Map([...people[1], ...people[0]]); m.set(me.id, me); return [...m].sort((a, b) => a[1].at - b[1].at || (a[0] < b[0] ? -1 : 1)); };
const isHost = () => G && G.host === me.id;
const show = id => ['home', 'lobby', 'game', 'book'].forEach(s => $(s).hidden = s !== id);
const nameOf = id => (G.players.find(p => p.id === id) || {}).name || '';
const he = c => sp(c).he;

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

function startGame() {
  const bots = solo ? ['פרימורדיה', 'נבג', 'תפטיר'].map((name, i) => ({ id: 'bot' + i, name, bot: true })) : [];
  const players = [...present().map(([id, p]) => ({ id, name: p.name })), ...bots].slice(0, MAX), n = players.length;
  const deck = shuffle([...Array(CARDS).keys()]), size = n <= 5 ? 7 : n === 6 ? 6 : 5, hands = {};
  for (const p of players) hands[p.id] = deck.splice(0, size);
  startRound({ game: ((G && G.game) || 0) + 1, round: 0, recent: [], players, hands, deck });
}
function startRound(base = {}) {
  stopTimers(); throws = {};
  Object.assign(G = { ...G }, base);
  const act = active(), holders = t => act.filter(p => G.hands[p.id].some(c => fits(c, t))).length;
  let pool = T_IDS.filter(t => holders(t) && !G.recent.includes(t));
  if (!pool.length) pool = T_IDS.filter(holders);
  if (!pool.length) return later(startRound, 3000);
  const race = pool.filter(t => holders(t) > 1);                      // mostly traits that several players hold
  if (race.length && Math.random() < .75) pool = race;
  const trait = pool[Math.floor(Math.random() * pool.length)], wait = 1500 + Math.floor(Math.random() * 1800);
  commit({ phase: 'race', round: G.round + 1, trait, wait, recent: [...G.recent, trait].slice(-5), res: null });
  later(resolve, wait + TIMEOUT);
  const k = G.game + '.' + G.round;
  for (const p of G.players.filter(p => p.bot)) {
    const good = G.hands[p.id].filter(c => fits(c, trait)), bad = G.hands[p.id].filter(c => !fits(c, trait)), oops = Math.random() < (good.length ? .15 : .07);
    const pickFrom = oops && bad.length ? bad : good, ms = 3500 + Math.random() * 6500;
    if (pickFrom.length) later(() => onAction(p.id, { k, card: pickFrom[Math.floor(Math.random() * pickFrom.length)], ms }), wait + ms);
  }
}
function onAction(id, a) {
  if (!isHost() || G.phase !== 'race' || a.k !== G.game + '.' + G.round || throws[id] || !(a.ms >= 0 && a.ms < 1e5) || !(G.hands[id] || []).includes(a.card)) return;
  const first = !Object.values(throws).some(x => x.ok);
  throws[id] = { card: a.card, ms: a.ms, ok: fits(a.card, G.trait) };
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
  for (const w of wrong) if (deck.length) { w.drew = deck.shift(); hands[w.id] = [...hands[w.id], w.drew]; }
  const over = win && !hands[win.id].length;
  commit({ phase: over ? 'end' : 'result', hands, deck, res: { win, late, wrong } });
  if (!over) later(startRound, PAUSE);
}
function resume() {                                                   // host came back, or someone took over
  if (G.phase === 'race') startRound({ round: G.round });
  else if (G.phase === 'result') { stopTimers(); later(startRound, PAUSE); }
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
let seen = '', goAt = 0, thrown = null, revealTimer = 0;
function apply(s) {
  const prev = G && G.hands && G.hands[me.id]; G = s;
  if (s.phase === 'lobby') return drawLobby();
  if ($('game').hidden) show('game');
  const k = s.game + '.' + s.round;
  if (s.phase === 'race' && (seen !== k || !s.res && goAt === 0 && !revealTimer)) {
    seen = k; goAt = 0; thrown = null; clearTimeout(revealTimer);
    if ($('end').open) $('end').close();
    revealTimer = setTimeout(() => { revealTimer = 0; goAt = performance.now(); beep(720, .12); buzz(60); draw(); }, s.wait);
  }
  if (s.phase === 'result' || s.phase === 'end') {
    clearTimeout(revealTimer); revealTimer = 0; seen = k; goAt = 0;
    const mineWin = s.res.win && s.res.win.id === me.id, oops = s.res.wrong.some(w => w.id === me.id);
    if (mineWin) { beep(660, .1); beep(990, .22, .11); buzz([40, 40, 120]); } else if (oops) { beep(150, .35); buzz(300); }
  }
  draw(prev);
  if (s.phase === 'end') finish();
}
function toss(c) {
  if (!G || G.phase !== 'race' || !goAt || thrown !== null) return;
  const ms = Math.round(performance.now() - goAt);
  if (ms < 150) return;                                               // a finger that was already on its way
  thrown = c; draw();
  const a = { k: G.game + '.' + G.round, card: c, ms };
  if (isHost()) onAction(me.id, a); else net.act(a);
}

const cardHTML = (c, l = lang) => { const m = sp(c); return `<span class="pc">${picture(m, c & 1)}</span><span class="nm ${l}">${l === 'la' ? m.la : m.he}</span>${m.photos ? `<span class="cr">${m.photos[c & 1].credit}</span>` : ''}`; };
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
  for (let c = 2; c <= Math.min(n, 12); c++) { const r = Math.ceil(n / c), w = Math.min((W - g * (c - 1)) / c, (H - g * (r - 1)) / r / 1.42, 190); if (w > best) { best = w; cols = c; } }
  if (best < 74) { cols = Math.max(3, Math.floor((W + g) / 90)); best = (W - g * (cols - 1)) / cols; h.style.alignContent = 'start'; } else h.style.alignContent = 'center';
  best = Math.floor(best); h.style.gridTemplateColumns = `repeat(${cols},${best}px)`; h.style.setProperty('--w', best + 'px');
}
new ResizeObserver(layout).observe($('hand'));

function draw(prev) {
  if (!G || !G.hands) return;
  drawHand(prev);
  const here = new Set(present().map(([id]) => id));
  $('players').replaceChildren(...G.players.map(p => {
    const e = document.createElement('div'), b = document.createElement('b');
    e.className = 'pl' + (p.id === me.id ? ' me' : '') + (!p.bot && !here.has(p.id) ? ' off' : '');
    b.textContent = G.hands[p.id].length; e.append(p.name, b); return e;
  }));
  const say = (s, k, b, t) => { $('call').dataset.s = s; $('kick').textContent = k; $('big').textContent = b; $('sub').textContent = t; };
  if (net && !online) return say('', '', 'מתחברים מחדש…', '');
  const inGame = !!G.hands[me.id], q = TRAITS[G.trait];
  if (G.phase === 'race') {
    if (!goAt) say('', `סיבוב ${G.round}`, 'היכון…', inGame ? 'מיד נשלפת תכונה' : 'המשחק כבר התחיל, אפשר לצפות');
    else if (thrown !== null) say('thrown', q, he(thrown) + ' באוויר!', 'רגע, בודקים מי היה ראשון');
    else say('go', 'מי זורק ראשון?', q, inGame ? 'נוגעים בפטרייה מתאימה' : 'המשחק כבר התחיל, אפשר לצפות');
  } else {
    const { win, late, wrong } = G.res, bits = [];
    for (const w of wrong) bits.push(`טעות ${w.id === me.id ? "שלך" : "של " + nameOf(w.id)}: ${he(w.card)}. עוד קלף מהקופה!`);
    if (late.length) bits.push(`מאוחר מדי: ${late.map(x => nameOf(x.id)).join(', ')}`);
    if (!win && !wrong.length) bits.push('מי שיש לו אחת כזאת רואה אותה מסומנת');
    say('', q, win ? (win.id === me.id ? `עפה לך ${he(win.card)}!` : `${nameOf(win.id)}: ${he(win.card)} עפה!`) : 'אף אחד לא נפטר מקלף', bits.join(' · '));
  }
}

function finish() {
  const rank = [...G.players].sort((a, b) => G.hands[a.id].length - G.hands[b.id].length);
  $('ewho').textContent = `ניצחון ל${/^[א-ת]/.test(rank[0].name) ? '' : '־'}${rank[0].name}!`;
  $('etable').replaceChildren(...rank.map(p => { const li = document.createElement('li'), n = G.hands[p.id].length; [p.name, n === 0 ? 'בלי קלפים' : n === 1 ? 'נשאר קלף אחד' : `נשארו ${n} קלפים`].forEach(t => { const s = document.createElement('span'); s.textContent = t; li.append(s); }); return li; }));
  $('again').hidden = !isHost(); $('emsg').textContent = isHost() ? '' : `${nameOf(G.host)} יכול/ה להתחיל עוד משחק.`;
  if (!$('end').open) $('end').showModal();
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
const drawMute = () => { $('mute').textContent = mute ? 'צליל כבוי' : 'צליל פועל'; $('mute').setAttribute('aria-pressed', mute); };
$('mute').onclick = () => { mute = !mute; store.set('mute', mute); drawMute(); };

/* ---------- room ---------- */
const link = () => location.origin + location.pathname + '#' + code;
function enterRoom(c, host) {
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
  $('wa').href = 'https://wa.me/?text=' + encodeURIComponent(`בואו לזרוק פטריות! ${link()}`);
  show('lobby'); drawLobby();
}
function drawLobby() {
  if (!net) return;
  if (G && G.phase === 'lobby' && $('lobby').hidden) show('lobby');
  const l = present();
  $('who').replaceChildren(...l.map(([id, p]) => { const li = document.createElement('li'); li.textContent = p.name + (id === me.id ? ' (אני)' : ''); return li; }));
  $('start').hidden = !isHost(); $('start').disabled = !online || l.length < 2;
  $('lobbymsg').textContent = !online ? 'מתחברים…' : !G ? 'מחפשים את החדר. אם זה נמשך, כדאי לבדוק את הקוד.' : isHost() ? (l.length < 2 ? 'אפשר להתחיל כשמצטרף עוד מישהו.' : l.length > MAX ? `משחקים עד ${MAX}. האחרונים שנכנסו יחכו.` : '') : 'מי שפתח את החדר מתחיל את המשחק.';
}
$('start').onclick = () => { if (isHost()) startGame(); };
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('copy').textContent = 'הועתק'; } catch { $('copy').textContent = link(); } setTimeout(() => $('copy').textContent = 'העתקת הקישור', 2500); };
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
  if (!me.name) { $('homemsg').textContent = 'צריך לכתוב שם, כדי שידעו מי זרק.'; $('me').focus(); return true; }
  $('homemsg').textContent = ''; store.set('name', me.name);
};
$('go').onclick = () => { if (!needName()) enterRoom(String(1000 + Math.floor(Math.random() * 9000)), true); };
$('join').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim(); if (!/^\d{4}$/.test(c)) $('homemsg').textContent = 'הקוד הוא 4 ספרות.'; else if (!needName()) enterRoom(c, false); };
$('solo').onclick = () => { me.name = $('me').value.trim() || 'אני'; people.forEach(m => m.clear()); solo = true; seen = ''; handKey = ''; G = { rev: 0, host: me.id, game: 0 }; startGame(); };
document.querySelectorAll('[name=lang]').forEach(r => { r.checked = r.value === lang; r.onchange = () => { lang = r.value; store.set('lang', lang); drawFan(); }; });
const drawFan = () => $('fan').innerHTML = [14, 2, 40, 38].map(c => `<div class="card">${cardHTML(c)}</div>`).join('');
$('album').onclick = () => {
  $('pages').innerHTML = MUSHROOMS.map(m => `<article class="pg"><div class="pc">${picture(m)}</div><div><b>${m.he}</b><i>${m.la}</i><ul>${m.t.map(t => `<li>${TRAITS[t]}</li>`).join('')}</ul></div></article>`).join('');
  show('book'); scrollTo(0, 0);
};
$('bookx').onclick = () => show('home');
$('me').value = me.name; drawFan(); drawMute();
new ResizeObserver(() => forest($('forest'))).observe($('forest'));
const hash = () => (/^#(\d{4})$/.exec(location.hash) || [])[1];
if (hash()) {
  $('code').value = hash();
  if (me.name && sessionStorage.getItem('fr.room') === hash()) enterRoom(hash(), false);   // a refresh returns to the game
  else $('homemsg').textContent = `הוזמנת לחדר ${hash()}. כותבים שם ולוחצים כניסה.`;
}
addEventListener('hashchange', () => { if (!net && hash()) $('code').value = hash(); });
}
