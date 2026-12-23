// שפת המסכים: עברית או אנגלית. כל שחקן בוחר לעצמו, גם כשמשחקים יחד באותו חדר.
// Texts in index.html carry their English in data-en. Texts in the code use T(hebrew, english).
let UI = 'he';
try {
  UI = /[?&]en\b/.test(location.search) ? 'en' : JSON.parse(localStorage.getItem('fr.ui')) || 'he';   // an English link always opens in English
  localStorage.setItem('fr.ui', JSON.stringify(UI));
} catch { if (/[?&]en\b/.test(location.search)) UI = 'en'; }
const T = (he, en) => UI === 'en' ? en : he;
if (UI === 'en') {
  document.documentElement.lang = 'en'; document.documentElement.dir = 'ltr'; document.title = 'Throw the Shroom';
  document.querySelectorAll('[data-en]').forEach(e => e.innerHTML = e.dataset.en);
  document.querySelectorAll('[data-en-ph]').forEach(e => e.placeholder = e.dataset.enPh);
  document.querySelectorAll('.heonly').forEach(e => e.hidden = true);
  Object.assign(TRAITS, TRAITS_EN); Object.assign(JOKES, JOKES_EN);
}
document.getElementById('ui').onclick = () => {
  try { localStorage.setItem('fr.ui', JSON.stringify(UI === 'en' ? 'he' : 'en')); } catch {}
  const to = UI === 'en' ? '' : '?en';
  if (location.search === to) location.reload(); else location.href = location.pathname + to + location.hash;
};
