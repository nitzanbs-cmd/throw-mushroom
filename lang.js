// שפת המסכים: עברית או אנגלית. כל שחקן בוחר לעצמו, גם כשמשחקים יחד באותו חדר.
// Texts in index.html carry their English in data-en. Texts in the code use T(hebrew, english).
let UI = 'he';
try {
  UI = JSON.parse(localStorage.getItem('fr.ui')) || (/[?&]en\b/.test(location.search) ? 'en' : 'he');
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
  location.href = location.pathname + (UI === 'en' ? '' : '?en') + location.hash;
  if (!location.search && UI === 'he') location.reload();
};
