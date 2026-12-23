// "ספרו לנו": בדיחות חדשות, בעיות וחוות דעת. הכול נשמר בגיליון Google של ניצן (server/Code.gs).
// בדיחה מגיעה למשחק רק אחרי שסומנה בגיליון כמאושרת.
let BACKEND = 'https://script.google.com/macros/s/AKfycbxZvvDfKhqDxnV5twcCTZNhsANjwIepJKQ_exCACI8Q9Eo0OMBGBos1KEO1iPNHAOSK/exec';          // the web app of the sheet. Empty = the buttons stay hidden
let EXTRA = [];            // approved jokes: {id, kind, trait, text}
{
const $ = id => document.getElementById(id);
const KINDS = { wait: T('לפני כל תכונה', 'Before a trait'), oops: T('כשמישהו טועה', 'When someone is wrong'), none: T('כשנגמר הזמן ואף אחד לא זרק', 'When nobody threw in time'), end: T('בסוף המשחק', 'At the end of the game') };
const good = l => (Array.isArray(l) ? l : []).filter(x => x && typeof x.id === 'string' && typeof x.text === 'string' && x.text && x.text.length <= 200 && (x.kind === 'trait' ? Object.hasOwn(TRAITS, x.trait) : Object.hasOwn(KINDS, x.kind)));
async function loadExtra() {
  try { EXTRA = good(JSON.parse(localStorage.getItem('fr.extra'))); } catch {}
  if (!BACKEND) return;
  try {
    EXTRA = good((await (await fetch(BACKEND + '?what=jokes')).json()).jokes);
    localStorage.setItem('fr.extra', JSON.stringify(EXTRA));
  } catch {}               // no network: keep the last list
}

const opt = (v, t) => new Option(t, v), group = document.createElement('optgroup');
group.label = T('אחרי תכונה מסוימת', 'After a certain trait');
group.append(...Object.entries(TRAITS).map(([k, t]) => opt('trait:' + k, t)));
$('twhen').append(...Object.entries(KINDS).map(([k, t]) => opt(k, t)), group);

const type = () => document.querySelector('[name=ttype]:checked').value;
let nonce = '';            // the same message keeps its number, so trying again never saves it twice
const fresh = () => nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
function form() {
  const joke = type() === 'joke';
  $('twhenbox').hidden = !joke; $('ttext').maxLength = joke ? 160 : 1000;
  $('tlabel').textContent = { joke: T('הבדיחה', 'The joke'), bug: T('מה קרה?', 'What happened?'), opinion: T('מה דעתך על המשחק?', 'What do you think of the game?') }[type()];
  $('tnote').textContent = { joke: T('קצר זה מצחיק. הבדיחה תופיע במשחק רק אחרי שנאשר אותה.', 'Short is funny. The joke appears in the game only after we approve it.'), bug: T('כדי שנוכל לתקן, נשלח גם סוג הטלפון והדפדפן.', 'To help us fix it, your phone and browser type are sent too.'), opinion: T('אפשר לכתוב הכול. ההודעה אנונימית.', 'Say anything. The message is anonymous.') }[type()];
}
function openTell(t) {
  document.querySelector(`[name=ttype][value=${t}]`).checked = true;
  $('tmsg').textContent = ''; if (!nonce) fresh(); form(); $('tell').showModal();
}
document.querySelectorAll('[name=ttype]').forEach(r => r.onchange = () => { fresh(); $('tmsg').textContent = ''; form(); });
$('ttext').oninput = $('twhen').onchange = fresh;
document.querySelectorAll('[data-tell]').forEach(b => { b.onclick = () => openTell(b.dataset.tell); });
$('tclose').onclick = () => $('tell').close();
$('tform').onsubmit = async e => {
  e.preventDefault();
  const text = $('ttext').value.trim(), [kind, trait = ''] = $('twhen').value.split(':');
  if (text.length < 3) { $('tmsg').textContent = T('צריך לכתוב משהו קודם.', 'Write something first.'); $('ttext').focus(); return; }
  if (text.length > $('ttext').maxLength) { $('tmsg').textContent = T(`בדיחה יכולה להיות באורך עד ${$('ttext').maxLength} תווים.`, `A joke can be up to ${$('ttext').maxLength} characters.`); return; }
  const m = { type: type(), text, nonce, web: $('tweb').value };
  if (m.type === 'joke') Object.assign(m, { kind, trait });
  if (m.type === 'bug') m.device = navigator.userAgent.slice(0, 250);
  $('tsend').disabled = true; $('tmsg').textContent = T('שולחים…', 'Sending…');
  try {
    const r = await (await fetch(BACKEND, { method: 'POST', body: JSON.stringify(m), signal: AbortSignal.timeout(20000) })).json();
    if (!r.ok) throw r;
    $('ttext').value = ''; fresh();
    $('tmsg').textContent = m.type === 'joke' ? T('הבדיחה נשלחה! אם היא תאושר, היא תופיע במשחק.', 'Joke sent! If approved, it will appear in the game.') : T('נשלח, תודה!', 'Sent, thank you!');
  } catch (x) { $('tmsg').textContent = x && x.busy ? T('הרבה הודעות נשלחו עכשיו. כדאי לנסות שוב בעוד דקה.', 'Many messages right now. Try again in a minute.') : T('זה לא נשלח. הטקסט נשאר כאן, אפשר ללחוץ שוב על שליחה.', 'Not sent. Your text is still here, press Send again.'); }
  $('tsend').disabled = false;
};
const showButtons = () => document.querySelectorAll('.tellrow').forEach(e => e.hidden = !BACKEND);
showButtons(); loadExtra();
}
