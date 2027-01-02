// תמונות מהקהילה. כל תמונה מחכה בגיליון של ניצן, ומופיעה במשחק רק אחרי שסומנה שם כמאושרת (server/Code.gs).
// The photo button stays hidden until the server answers that it knows photos.
let PHOTOS = [];           // approved photos: {id, m: mushroom id, by}
const plainName = s => s.toLowerCase().replace(/[^a-zא-ת0-9]+/g, ' ').trim();
const findMushrooms = q => { const w = plainName(q).split(' ').filter(Boolean); return MUSHROOMS.filter(m => { const n = plainName(m.he + ' ' + m.la); return w.every(x => n.includes(x)); }); };
const shotsFor = id => PHOTOS.filter(p => p.m === id);
{
const $ = id => document.getElementById(id);
const nameOf = m => UI === 'en' ? m.la : m.he;
const SHORT = 1200, LONG = 4000;      // the smallest short side we accept, and the longest side we send
let kind = null, file = null, nonce = '', busy = false;
const fresh = () => nonce = Math.random().toString(36).slice(2) + Date.now().toString(36);
const say = t => $('phmsg').textContent = t;

(async () => {
  try {
    const r = await (await fetch(BACKEND + '?what=photos')).json();
    if (!Array.isArray(r.photos)) return;
    PHOTOS = r.photos.filter(p => p && typeof p.id === 'string' && typeof p.by === 'string' && MUSHROOMS.some(m => m.id === p.m));
    $('photo').hidden = false; fillShots();
  } catch {}
})();

/* ---------- choosing the mushroom ---------- */
function choose(m) {
  kind = m; $('phlist').replaceChildren(); $('phfind').value = m ? nameOf(m) : ''; fresh(); say('');
}
$('phfind').oninput = () => {
  kind = null; const q = $('phfind').value, l = plainName(q) ? findMushrooms(q) : [];
  $('phlist').replaceChildren(...l.slice(0, 6).map(m => {
    const b = document.createElement('button'), i = document.createElement('i');
    b.type = 'button'; b.className = 'second'; i.textContent = m.la; i.dir = 'ltr';
    b.append(...(UI === 'en' ? [i] : [m.he + ' ', i])); b.onclick = () => choose(m); return b;
  }));
  say(plainName(q) && !l.length ? T('המין הזה עוד לא במשחק.', 'This species is not in the game yet.') : '');
};

/* ---------- the picture: drawn again, so the place saved inside the file is not sent ---------- */
const load = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(f); });
function jpeg(img, max, q) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
$('phfile').onchange = async () => {
  const f = $('phfile').files[0]; file = null; $('phview').hidden = true; fresh(); say('');
  if (!f) return;
  let img;
  try { img = await load(f); } catch { say(T('התמונה הזאת לא נפתחת. כדאי לנסות קובץ JPG.', 'This picture does not open. Try a JPG file.')); return; }
  if (f !== $('phfile').files[0]) return;
  const w = img.naturalWidth, h = img.naturalHeight;
  if (Math.min(w, h) < SHORT) {
    say(T(`התמונה קטנה מדי (${w}×${h}). צריך לפחות ${SHORT} פיקסלים בצד הקצר. תמונה שהגיעה בוואטסאפ נשלחת מוקטנת, אז כדאי לבחור את המקור מהגלריה.`, `The picture is too small (${w}×${h}). The short side needs at least ${SHORT} pixels. WhatsApp shrinks pictures, so choose the original from your gallery.`));
    $('phfile').value = ''; return;
  }
  file = img; $('phview').src = img.src; $('phview').hidden = false;
};

$('photo').onclick = () => { say(''); if (!nonce) fresh(); $('ph').showModal(); };
$('phx').onclick = () => $('ph').close();
$('phby').oninput = $('phmail').oninput = fresh;
$('phform').onsubmit = async e => {
  e.preventDefault();
  if (busy) return;
  const by = $('phby').value.replace(/\s+/g, ' ').trim(), mail = $('phmail').value.trim();
  const stop = (t, el) => { say(t); el.focus(); };
  if (!kind) { const l = findMushrooms($('phfind').value); if (plainName($('phfind').value) && l.length === 1) choose(l[0]); else return stop(T('צריך לבחור פטרייה מהרשימה.', 'Choose a mushroom from the list.'), $('phfind')); }
  if (!file) return stop(T('צריך לבחור תמונה.', 'Choose a picture.'), $('phfile'));
  if (by.length < 2) return stop(T('צריך לכתוב שם לקרדיט.', 'Write a name for the credit.'), $('phby'));
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) return stop(T('כתובת המייל לא נראית שלמה.', 'The email address looks incomplete.'), $('phmail'));
  if (!$('phok').checked) return stop(T('צריך לסמן שהתמונה שלך ושמותר להציג אותה.', 'Please confirm the picture is yours and may be shown.'), $('phok'));
  busy = true; $('phsend').disabled = true; say(T('שולחים… זה יכול לקחת חצי דקה.', 'Sending… this can take half a minute.'));
  await new Promise(r => setTimeout(r, 50));
  try {
    const m = { type: 'photo', m: kind.id, he: kind.he, la: kind.la, by, mail, ok: true, nonce, web: $('phweb').value, size: file.naturalWidth + '×' + file.naturalHeight, full: jpeg(file, LONG, .92), view: jpeg(file, 1200, .82), thumb: jpeg(file, 240, .7) };
    const r = await (await fetch(BACKEND, { method: 'POST', body: JSON.stringify(m), signal: AbortSignal.timeout(120000) })).json();
    if (!r.ok) throw r;
    file = null; $('phfile').value = ''; $('phview').hidden = true; choose(null);      // the name and email stay, for another picture
    say(T('התמונה נשלחה, תודה! אם היא תאושר, היא תופיע בכרטיס של הפטרייה עם השם שלך.', 'Picture sent, thank you! If approved, it will appear on the mushroom card with your name.'));
  } catch (x) { say(x && x.busy ? T('הרבה תמונות נשלחו עכשיו. כדאי לנסות שוב מאוחר יותר.', 'Many pictures right now. Try again later.') : T('זה לא נשלח. הכול נשאר כאן, אפשר ללחוץ שוב על שליחה.', 'Not sent. Everything is still here, press Send again.')); }
  busy = false; $('phsend').disabled = false;
};

/* ---------- approved photos on the cards ---------- */
globalThis.fillShots = () => document.querySelectorAll('.shots').forEach(box => {
  const l = shotsFor(Number(box.dataset.m)); box.replaceChildren();
  if (!l.length) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'second';
  b.textContent = T(`תמונות מהשטח (${l.length})`, `Field photos (${l.length})`);
  b.onclick = () => {
    b.remove();
    l.forEach(async p => {
      const f = document.createElement('figure'), c = document.createElement('figcaption'); c.textContent = T('טוענים…', 'Loading…'); f.append(c); box.append(f);
      try {
        const r = await (await fetch(BACKEND + '?what=photo&id=' + encodeURIComponent(p.id))).json();
        if (!/^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+=w1200$/.test(r.src)) throw 0;
        const i = new Image(); i.alt = ''; i.referrerPolicy = 'no-referrer';
        await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = r.src; }); f.prepend(i); c.textContent = T('צילום: ', 'Photo: ') + p.by;
      } catch { c.textContent = T('התמונה לא נטענה.', 'The photo did not load.'); }
    });
  };
  box.append(b);
});
}
