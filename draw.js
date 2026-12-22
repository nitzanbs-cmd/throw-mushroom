// איורים זמניים: לכל מין ציור משלו, לפי מספר הדף שלו באתר (mushrooms.js), עד שיהיו תמונות
const INK = '#2a1710';
let artN = 0;
function art(m, bare) {
  const S = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`, n = v => +v.toFixed(1);
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${S} ${x}/>`;
  const el = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}" fill="${f}" ${S} ${x}/>`;
  const line = (d, w = 1, c = INK, o = .55) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"/>`;
  const dots = (list, r, f, x = '') => list.map(([a, b]) => `<circle cx="${n(a)}" cy="${n(b)}" r="${r}" fill="${f}" ${x}/>`).join('');
  const range = (a, b, s) => { const o = []; for (let i = a; i <= b + 1e-6; i += s) o.push(i); return o; };
  const clip = (d, s) => { const id = 'a' + artN++; return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${s}</g>`; };
  const turn = (a, x, y, s) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`;
  const drop = (x, y, f, k = 1) => p(`M${x},${y} q${-5 * k},${8 * k} 0,${10 * k} q${5 * k},${-2 * k} 0,${-10 * k} Z`, f);
  const stain = (x, y, c, k = 1) => `<path d="M${x},${y} q${8 * k},${-7 * k} ${17 * k},${-3 * k} q${5 * k},${5 * k} ${-2 * k},${8 * k} q${-12 * k},${4 * k} ${-15 * k},${-5 * k} Z" fill="${c}" stroke="${INK}" stroke-width=".9"/>`;
  const shine = (x, y, w = 24, k = 5) => `<path d="M${x},${y} q${n(w * .4)},-9 ${w},-9" fill="none" stroke="#fff" stroke-width="${k}" stroke-linecap="round" opacity=".85"/>`;
  const puff = (x, y) => dots([[0, 0], [7, -5], [14, 1], [10, 7], [20, -4], [24, 5], [3, 8], [17, 10], [28, 0]].map(([a, b]) => [x + a, y + b]), 2, '#7d5530', 'opacity=".85"');

  /* מה יש מתחת */
  const G = {
    soil: () => `<path d="M0,106 Q50,99 100,106 V120 H0 Z" fill="#8f7a4a"/>`,
    grass: () => `<path d="M0,106 Q50,99 100,106 V120 H0 Z" fill="#7c8a45"/>` + line(range(4, 96, 7).map((x, i) => `M${x},112 q${i % 2 ? 3 : -3},-8 ${i % 2 ? 5 : -4},-13`).join(' '), 1.8, '#4f7a35', 1),
    sand: () => `<path d="M0,106 Q50,99 100,106 V120 H0 Z" fill="#ecd59a"/>` + dots(range(6, 94, 8).map((x, i) => [x, 110 + (i * 5) % 7]), .9, '#a07c34'),
    needles: () => G.soil() + line('M8,112 l14,-4 M10,109 l12,4 M30,115 l15,-2 M62,113 l14,3 M66,116 l12,-5 M84,110 l12,4', 1.4, '#4c3a1c', 1),
    leaves: () => G.soil() + p('M8,113 q8,-9 18,-3 q-7,8 -18,3 Z', '#c07a2e') + p('M74,114 q9,-9 19,-2 q-9,7 -19,2 Z', '#a65a28') + line('M9,113 l15,-3 M75,114 l16,-2', .9),
    log: (c = '#8a5a34') => p('M4,102 H94 V117 H4 Z', c) + line('M8,107 H60 M30,111 H88 M10,114 H40', 1) + el(94, 109.5, 3.6, 7.5, '#d2a56c') + line('M94,106 v7', .8),
    burnt: () => `<path d="M0,106 Q50,99 100,106 V120 H0 Z" fill="#3b3532"/>` + line('M10,114 l8,-4 M78,112 l10,3 M30,116 l6,-3', 3, '#0f0c0b', 1),
  };
  const on = (k, ...a) => bare ? '' : G[k](...a);

  /* כובע ורגל */
  const FORM = {
    dome: (x, y, r, h) => `M${x - r},${y} C${x - r},${y - h * 1.33} ${x + r},${y - h * 1.33} ${x + r},${y}`,
    flat: (x, y, r, h) => `M${x - r},${y} C${x - r * .7},${y - h * 1.33} ${x + r * .7},${y - h * 1.33} ${x + r},${y}`,
    box: (x, y, r, h) => `M${x - r},${y} Q${x - r - 1},${y - h} ${x - r * .62},${y - h} L${x + r * .62},${y - h} Q${x + r + 1},${y - h} ${x + r},${y}`,
    umbo: (x, y, r, h) => `M${x - r},${y} Q${x - r * .8},${y - h * .62} ${x - r * .28},${y - h * .7} Q${x},${y - h * 1.32} ${x + r * .28},${y - h * .7} Q${x + r * .8},${y - h * .62} ${x + r},${y}`,
    bell: (x, y, r, h) => `M${x - r},${y} Q${x - r * .8},${y - h} ${x},${y - h} Q${x + r * .8},${y - h} ${x + r},${y}`,
    cone: (x, y, r, h) => `M${x - r},${y} Q${x - r * .62},${y - h * .55} ${x - r * .16},${y - h * .95} Q${x},${y - h * 1.08} ${x + r * .16},${y - h * .95} Q${x + r * .62},${y - h * .55} ${x + r},${y}`,
    wave: (x, y, r, h) => `M${x - r},${y - 2} Q${x - r * .8},${y - h * .8} ${x - r * .3},${y - h * .72} Q${x},${y - h * .55} ${x + r * .3},${y - h * .9} Q${x + r * .85},${y - h} ${x + r},${y}`,
    egg: (x, y, r, h) => `M${x - r},${y} C${x - r * 1.25},${y - h * 1.2} ${x + r * 1.25},${y - h * 1.2} ${x + r},${y}`,
  };
  function shroom(o) {
    const { x = 50, y = 50, r = 40, h = 36, form = 'dome', w = 13, b = w, base = 105, cap, hym, stem, bend = 0, sw = 0, under = 'gills', att = '', tone = INK } = o, ry = o.ry || r * .2, foot = x + (o.lean || 0);
    const L = w / 2, B = b / 2, mid = (y + base) / 2;
    const stemD = `M${x - L},${y} Q${x - L - sw + bend},${mid} ${foot - B},${base} Q${foot},${base + (o.root ? 0 : 4)} ${foot + B},${base} Q${x + L + sw + bend},${mid} ${x + L},${y} Z`;
    let s = el(x, y, r, ry, hym);
    if (under === 'pores') { const step = o.big ? .3 : .2; s += dots(range(-.8, .8, step).flatMap(a => [-.5, 0, .5].map(q => [x + a * r + (q ? 0 : r * step / 2), y + q * ry]).filter(([a1, b1]) => ((a1 - x) / r) ** 2 + ((b1 - y) / ry) ** 2 < .85)), o.big ? 2.3 : Math.max(.8, r * .037), tone, 'opacity=".6"'); }
    else if (under === 'teeth') s += range(-.86, .86, .16).map(a => p(`M${n(x + a * r - 2.8)},${n(y + ry * .5)} l2.8,12 l2.8,-12 Z`, hym)).join('');
    else if (under === 'gills') s += line(range(0, 6.28, o.wide ? .42 : r < 20 ? .5 : .24).map(a => `M${x},${y} L${n(x + Math.cos(a) * r)},${n(y + Math.sin(a) * ry)}`).join(' '), o.wide ? 1.5 : .85, tone, .6);
    if (att.includes('free')) s += `<ellipse cx="${x}" cy="${y + 1}" rx="${L + r * .16}" ry="${n(ry * .62)}" fill="${INK}" opacity=".7"/>`;
    s += p(stemD, stem);
    if (o.tex) s += clip(stemD, o.tex(x, y, base));
    if (o.bulb) s += p(`M${foot - B},${base - 13} Q${foot - B - o.bulb},${base - 4} ${foot - B - 1},${base + 3} H${foot + B + 1} Q${foot + B + o.bulb},${base - 4} ${foot + B},${base - 13}`, o.bulbC || stem);
    if (att.includes('notch')) s += p(`M${x - L - 9},${y + 2} Q${x - L - 4},${y - 5} ${x - L},${y + 6} M${x + L + 9},${y + 2} Q${x + L + 4},${y - 5} ${x + L},${y + 6}`, 'none');
    if (att.includes('decur')) { const e = o.run || 22; s += p(`M${x - L - r * .34},${y + ry * .6} Q${x - L - 1},${y + 7} ${x - L},${y + e} L${x},${y + e - 5} L${x + L},${y + e} Q${x + L + 1},${y + 7} ${x + L + r * .34},${y + ry * .6} Z`, hym) + line(range(-1, 1, o.wide ? .5 : .33).map(a => `M${n(x + a * (L + r * .22))},${n(y + ry * .7)} Q${n(x + a * L)},${y + 9} ${n(x + a * L * .9)},${y + e - 4}`).join(' '), o.wide ? 1.4 : .9, tone); }
    if (o.volva) s += p(`M${foot - B - 7},${base - 19} l4,4 l4,-6 l${B + 2},6 l${B + 2},-6 l4,6 l4,-4 Q${foot + B + 15},${base + 3} ${foot},${base + 4} Q${foot - B - 15},${base + 3} ${foot - B - 7},${base - 19} Z`, o.volva === true ? '#fffaf0' : o.volva);
    if (o.ring) { const t = o.ringY || y + ry + 7, k = o.ring; s += k === 'cuff' ? p(`M${x - L - 3},${t} H${x + L + 3} L${x + L + 2},${t + 6} H${x - L - 2} Z`, '#fffdf6') : k === 'thin' ? p(`M${x - L - 4},${t + 2} Q${x},${t - 2} ${x + L + 4},${t + 2} Q${x},${t + 6} ${x - L - 4},${t + 2} Z`, '#fffdf6') : p(`M${x - L - 1},${t} H${x + L + 1} L${x + L + 8},${t + 10} l-4,3 l-4,-2 Q${x},${t + 16} ${x - L},${t + 11} l-4,2 l-4,-3 Z`, '#fffdf6'); }
    const capD = FORM[form](x, y, r, h) + ` Q${x},${y - ry * 1.15} ${x - r},${y} Z`;
    s += p(capD, cap);
    if (o.top) s += clip(capD, o.top(x, y, r, h)) + p(capD, 'none');
    return s;
  }
  /* כובע שרואים מלמעלה: צלחת או משפך */
  function dish(o) {
    const { x = 50, y = 34, r = 42, ry = 13, d = 34, w = 14, b = w, base = 105, cap, hym, stem, bend = 0, lean = 0 } = o, L = w / 2, foot = x + lean, mid = (y + d + base) / 2;
    const stemD = `M${x - L},${y + d - 4} Q${x - L + bend},${mid} ${foot - b / 2},${base} Q${foot},${base + 4} ${foot + b / 2},${base} Q${x + L + bend},${mid} ${x + L},${y + d - 4} Z`;
    let s = p(stemD, stem) + (o.tex ? clip(stemD, o.tex(x, y, base)) : '');
    s += p(`M${x - r},${y} Q${x - r * .62},${y + d * .62} ${x - L},${y + d} H${x + L} Q${x + r * .62},${y + d * .62} ${x + r},${y} Z`, hym);
    s += line(range(-1, 1, r < 24 ? .3 : .17).map(a => `M${n(x + a * r * .97)},${n(y + ry * .7 * (1 - Math.abs(a)))} Q${n(x + a * r * .5)},${n(y + d * .62)} ${n(x + a * L)},${y + d - 1}`).join(' '), .9);
    s += el(x, y, r, ry, cap);
    if (o.rings) s += o.rings.map(k => `<ellipse cx="${x}" cy="${n(y + ry * .1)}" rx="${n(r * k)}" ry="${n(ry * k)}" fill="none" stroke="${o.ringC}" stroke-width="${o.ringW || 3}" opacity=".85"/>`).join('');
    if (o.hole !== 0) s += `<ellipse cx="${x}" cy="${n(y + ry * .18)}" rx="${n(r * (o.hole || .3))}" ry="${n(ry * (o.hole || .3))}" fill="${INK}" opacity=".35"/>`;
    return s;
  }
  /* מרקמים */
  const mesh = c => (x, y, e) => line(range(-70, 70, 6).map(k => `M${x + k - 30},${y} l70,70 M${x + k + 30},${y} l-70,70`).join(' '), 1.1, c, .8);
  const specks = (c, r = 1.3) => (x, y, e) => dots(range(y + 8, e, 6).flatMap((q, i) => range(-18, 18, 6).map(a => [x + a + (i % 2 ? 3 : 0), q])), r, c);
  const fibres = (c = INK) => (x, y, e) => line(range(-14, 14, 3.5).map(a => `M${x + a},${y} V${e + 6}`).join(' '), .9, c, .5);
  const scaly = c => (x, y, e) => line(range(y + 12, e, 6).flatMap((q, i) => range(-15, 15, 6).map(a => `M${x + a + (i % 2 ? 3 : 0)},${q} q2.5,4 5,0`)).join(' '), 1.5, c, 1);
  const zone = (q, c) => (x, y, e) => `<rect x="0" y="${q}" width="100" height="70" fill="${c}"/>` + line(`M0,${q} H100`, 1.4, INK, .9);
  const scale = (x, y, k = 1, c = '#8a5a3a') => p(`M${n(x - 5 * k)},${n(y)} q${5 * k},${-6 * k} ${10 * k},0 q${-5 * k},${5 * k} ${-10 * k},0 Z`, c);
  const cracks = (c = '#fff3d8') => (x, y, r, h) => line(`M${x - r * .6},${y - h * .35} l8,-7 l5,5 l7,-9 M${x + r * .1},${y - h * .85} l3,9 l8,2 l3,8 M${x + r * .5},${y - h * .3} l7,-6 l5,4 M${x - r * .25},${y - h * .8} l-3,8 M${x - r * .1},${y - h * .3} l6,-4 l5,5`, 2, c, 1);
  const radial = (c, w = 1, step = .16) => (x, y, r, h) => line(range(-1.1, 1.1, step).map(a => `M${x},${n(y - h * .97)} Q${n(x + a * r * .7)},${n(y - h * .75)} ${n(x + a * r)},${y + 2}`).join(' '), w, c, .75);
  const spots = (list, r, c) => (x, y, R0, h) => dots(list.map(([a, b]) => [x + a * R0, y - b * h]), r, c, `stroke="${INK}" stroke-width=".7"`);
  const both = (...f) => (...a) => f.map(g => g(...a)).join('');

  const D = {
    /* ---------- גושיות ואורניה: צינורות ---------- */
    716: () => on('needles') + shroom({ y: 50, r: 39, h: 33, w: 13, cap: '#cf8a34', hym: '#f0d64a', stem: '#f2e3a0', under: 'pores', tex: specks('#a5672a', 1.1) }) + shine(27, 32) + line('M56,20 L82,34 M58,19 L76,40', 1.6, '#4c3a1c', 1) + drop(80, 46, '#f0d9a0') + drop(22, 48, '#f0d9a0', .8),
    85: () => on('leaves') + shroom({ y: 52, r: 44, h: 42, w: 24, b: 32, sw: 6, cap: '#4a2d1c', hym: '#f3ecd4', stem: '#bd9468', under: 'pores', tex: mesh('#f0dcb8'), top: (x, y, r) => `<path d="M14,40 Q24,20 44,16" fill="none" stroke="#7a5236" stroke-width="7" stroke-linecap="round"/>` }),
    110: () => on('leaves') + shroom({ y: 46, r: 41, h: 32, w: 22, b: 50, sw: 14, cap: '#dcd6c8', hym: '#d2331f', stem: '#e2694a', under: 'pores', tex: both((x, y) => `<rect x="0" y="${y}" width="100" height="20" fill="#f0c04a"/>`, mesh('#a51d12')) }) + stain(56, 28, '#2a6bb5'),
    86: () => (bare ? '' : `<path d="M0,96 Q50,90 100,96 V120 H0 Z" fill="#8f7a4a"/>`) + shroom({ y: 45, r: 40, h: 32, w: 24, b: 3, base: 117, sw: 12, root: 1, cap: '#e9e1cf', hym: '#f2dc3c', stem: '#f4e9b8', under: 'pores', tex: mesh('#c9a23a'), top: cracks('#b9a98a') }) + stain(20, 47, '#2a6bb5', .8),
    94: () => on('soil') + shroom({ y: 50, r: 38, h: 36, w: 27, b: 27, sw: 9, cap: '#c9a052', hym: '#ffe02e', stem: '#f8e98e', under: 'pores', top: (x, y, r, h) => dots(range(-34, 34, 6).flatMap((a, i) => range(4, 34, 6).map(b => [x + a + (b % 4), y - b - i % 3])), 1, '#8a6a2a', 'opacity=".7"') }),
    95: () => on('soil') + shroom({ y: 48, r: 39, h: 33, w: 21, b: 25, sw: 4, cap: '#c9505a', hym: '#f0702a', stem: '#ffd84a', under: 'pores', top: (x, y) => `<path d="M8,50 Q30,30 92,50 Z" fill="#e79a86" opacity=".8"/>` }) + `<path d="M43,74 q7,-6 14,0 q3,8 -4,12 q-10,2 -10,-12 Z" fill="#2a6bb5" stroke="${INK}"/>`,
    386: () => on('leaves') + shroom({ y: 48, r: 38, h: 36, w: 19, b: 26, sw: 5, cap: '#d39a3c', hym: '#f3d768', stem: '#f1d890', under: 'pores', tex: specks('#4a2f1a', 1.9), top: both(cracks('#8a5a20')) }) + stain(20, 38, '#221815', .8),
    26: () => on('log') + shroom({ y: 52, r: 33, h: 19, ry: 11, form: 'flat', w: 6, b: 7, base: 102, bend: 5, cap: '#b98548', hym: '#f6ecd2', stem: '#a87840', under: 'pores', big: 1, tex: scaly('#6a4420') }) + scale(34, 44) + scale(50, 39) + scale(66, 44) + line(range(-1, 1, .12).map(a => `M${n(50 + a * 33)},${n(52 - 5 * (1 - a * a))} l${n(a * 5)},7`).join(' '), 1.3, '#4a2d16', 1),

    /* ---------- נטופות, טבורית, משפכים ---------- */
    378: () => on('needles') + dish({ y: 36, r: 44, ry: 19, d: 34, w: 20, b: 18, cap: '#f0924a', hym: '#f6a24e', stem: '#f0a464', rings: [.82, .58, .36], ringC: '#c9571c', ringW: 3.4, hole: .2, tex: (x, y, e) => dots([[45, 80], [54, 88], [47, 97], [56, 76]], 2.6, '#c9571c') }) + stain(62, 32, '#4f9a72') + stain(16, 38, '#4f9a72', .7) + drop(26, 56, '#ff7a1c') + drop(73, 58, '#ff7a1c'),
    836: () => on('leaves') + turn(-13, 50, 62, dish({ y: 36, r: 40, ry: 11, d: 30, w: 19, b: 15, base: 106, cap: '#f0dc9c', hym: '#fffaea', stem: '#f3e5b6', hole: .5 })) + drop(24, 60, '#fff') + drop(38, 66, '#ffe23a') + drop(76, 48, '#ffe23a'),
    523: () => on('log', '#6d4a30') + dish({ x: 74, y: 56, r: 22, ry: 6, d: 26, w: 7, base: 103, bend: 3, lean: -14, cap: '#e8641a', hym: '#ffb52e', stem: '#ee7f22' }) + dish({ x: 17, y: 66, r: 15, ry: 5, d: 18, w: 6, base: 103, lean: 14, cap: '#e8641a', hym: '#ffb52e', stem: '#ee7f22' }) + dish({ x: 42, y: 24, r: 36, ry: 8, d: 46, w: 9, base: 103, bend: 5, lean: 6, cap: '#d94f10', hym: '#ffb52e', stem: '#ee7f22', hole: .45 }),
    140: () => on('leaves') + dish({ x: 24, y: 62, r: 19, ry: 6, d: 13, w: 5, base: 106, lean: 4, cap: '#fff', hym: '#f3efe2', stem: '#fbf8ee' }) + dish({ x: 78, y: 68, r: 17, ry: 5, d: 12, w: 5, base: 107, lean: -5, cap: '#fff', hym: '#f3efe2', stem: '#fbf8ee' }) + dish({ x: 50, y: 38, r: 28, ry: 9, d: 19, w: 6, base: 105, bend: 4, cap: '#fff', hym: '#f3efe2', stem: '#fbf8ee' }),
    585: () => on('grass') + (bare ? '' : line('M88,108 V44 M88,62 l-8,-10 M88,62 l8,-10 M88,46 l-6,-8 M88,46 l6,-8 M88,46 v-9', 2, '#5d8a3a', 1) + dots([[80, 51], [96, 51], [82, 37], [94, 37], [88, 36]], 3.2, '#f2d32e')) + shroom({ x: 42, y: 42, r: 38, h: 18, ry: 9, form: 'flat', w: 25, b: 19, bend: 5, lean: 12, cap: '#8b7262', hym: '#efe6d6', stem: '#fbf6ea', att: 'decur', run: 36, top: fibresTop }),
    130: () => on('needles') + shroom({ y: 50, r: 36, h: 34, form: 'umbo', w: 14, b: 6, bend: -5, cap: '#a5402a', hym: '#8a4a34', stem: '#d98a4a', att: 'decur', wide: 1, run: 26, tex: fibres('#8a2f1a') }) + shine(26, 38, 16, 4) + drop(80, 46, '#e9b79a', .8),
    325: () => on('leaves') + shroom({ y: 46, r: 39, h: 30, w: 13, b: 6, bend: 8, lean: 4, cap: '#fffefa', hym: '#fbf7ea', stem: '#fffefa', att: 'decur', wide: 1, run: 24 }) + line('M22,34 q12,-13 30,-13', 4, '#bfe3ea', 1) + [[14, 45], [30, 50], [68, 50], [86, 45]].map(([x, y]) => drop(x, y, '#cdeaf0', 1.1)).join(''),

    /* ---------- דפים חופשיים, טבעות ונרתיקים ---------- */
    771: () => on('grass') + shroom({ y: 42, r: 34, h: 32, form: 'umbo', w: 9, b: 14, cap: '#bdb5a8', hym: '#e58f8a', stem: '#fbf8f0', att: 'free', volva: true }) + shine(27, 32, 16, 4) + drop(77, 39, '#dfe9e6'),
    48: () => on('soil') + shroom({ y: 46, r: 45, h: 38, w: 23, b: 30, cap: '#fffdf4', hym: '#f6eed6', stem: '#fffdf4', att: 'free', ring: 'skirt', volva: '#ecd9a8' }) + [[-.86,1],[-.45,1.5],[.3,1.2],[.78,1.6]].map(([a, h]) => { const x = n(50 + a * 45), y = n(46 + 8 * Math.sqrt(1 - a * a)); return p(`M${x - 4.4},${y - 2} Q${x},${y} ${x + 5.5},${y - 2} l1,${n(6 * h)} q-3,3 -5,0 q-3,3 -${7.700000000000001-4},-1 Z`, '#fffdf4'); }).join(''),
    43: () => on('soil') + shroom({ y: 44, r: 38, h: 26, form: 'box', w: 11, b: 13, cap: '#f8f5ec', hym: '#a98078', stem: '#f8f5ec', att: 'free', ring: 'skirt', bulb: 9, bulbC: '#ffd400' }) + stain(66, 27, '#ffd400', 1.1) + stain(12, 34, '#ffd400', .8),
    40: () => on('needles') + shroom({ x: 78, y: 86, r: 12, h: 20, form: 'egg', w: 9, base: 107, cap: '#fbf8f0', hym: '#efe5d8', stem: '#fbf8f0', under: 'none' }) + shroom({ x: 42, y: 40, r: 32, h: 27, w: 9, b: 17, lean: 3, cap: '#fbf8f0', hym: '#8a6a62', stem: '#fbf8f0', att: 'free', ring: 'skirt' }) + stain(46, 24, '#e8918c', .9),
    11: () => on('grass') + shroom({ x: 80, y: 90, r: 14, h: 18, w: 11, base: 107, cap: '#fdfbf4', hym: '#f0a0a8', stem: '#fdfbf4' }) + shroom({ x: 42, y: 58, r: 36, h: 36, ry: 12, w: 17, b: 14, cap: '#fdfbf4', hym: '#f2808e', stem: '#fdfbf4', att: 'free', ring: 'thin', ringY: 77 }),
    415: () => on('grass') + shroom({ y: 38, r: 31, h: 26, form: 'umbo', w: 8, b: 12, bulb: 7, bend: 3, cap: '#fffefb', hym: '#fffefb', stem: '#fffefb', att: 'free', ring: 'cuff', ringY: 52, top: (x, y) => `<ellipse cx="50" cy="14" rx="13" ry="8" fill="#ead9c0"/>` }),
    127: () => on('grass') + shroom({ y: 44, r: 45, h: 23, ry: 12, form: 'flat', w: 11, b: 14, cap: '#f4efe2', hym: '#8fb36a', stem: '#ece3d2', att: 'free', ring: 'thin', ringY: 62, bulb: 7, top: () => el(50, 26, 15, 6, '#9a6238') }) + scale(24, 38, .8) + scale(36, 34, .8) + scale(64, 34, .8) + scale(77, 38, .8) + scale(50, 38, .8),
    446: () => on('grass') + shroom({ y: 40, r: 43, h: 26, form: 'umbo', w: 8, b: 11, cap: '#fbf6ea', hym: '#fdf9ee', stem: '#efe3cc', att: 'free', ring: 'cuff', ringY: 60, bulb: 8, top: () => p('M50,4 L70,20 L88,37 L74,29 L68,37 L58,26 L50,36 L42,26 L32,37 L26,29 L12,37 L30,20 Z', '#c9a070') }),
    180: () => on('grass') + shroom({ y: 76, r: 19, h: 66, form: 'egg', ry: 5, w: 9, b: 11, cap: '#fbf7ee', hym: '#2a2322', stem: '#fbf7ee', ring: 'thin', ringY: 88, top: () => `<path d="M20,78 V64 Q50,74 80,64 V78 Z" fill="#3a3230"/><path d="M36,10 h28 v12 q-14,7 -28,0 Z" fill="#c9a072"/>` }) + [[38, 32], [52, 30], [62, 38], [36, 46], [50, 45], [63, 53], [40, 59], [54, 60]].map(([x, y]) => p(`M${x - 5},${y} q5,-6 10,0 l-3,5 l-3,-3 l-2,4 Z`, '#d8c4a0')).join('') + drop(34, 77, '#1c1716', .9) + drop(46, 80, '#1c1716', .7) + drop(66, 77, '#1c1716', .9),

    /* ---------- דפים: מחוברים או עם מפרץ ---------- */
    409: () => on('leaves') + shroom({ y: 50, r: 41, h: 32, form: 'wave', w: 17, b: 22, cap: '#8450b0', hym: '#b48ad6', stem: '#b799d2', att: 'free notch', tex: fibres('#6a3a94') }) + shine(20, 34, 16, 4),
    410: () => on('grass') + shroom({ x: 75, y: 72, r: 20, h: 13, form: 'umbo', w: 5, base: 107, lean: -5, cap: '#a08296', hym: '#c4abbc', stem: '#a58a9a' }) + shroom({ x: 38, y: 44, r: 33, h: 21, form: 'umbo', w: 8, b: 10, lean: 5, bend: -3, cap: '#8f6f7f', hym: '#c4abbc', stem: '#a58a9a', att: 'notch', top: (x, y) => `<ellipse cx="38" cy="26" rx="17" ry="9" fill="#cdb39f"/>` }),
    678: () => on('needles') + shroom({ y: 46, r: 41, h: 20, form: 'flat', w: 16, b: 20, cap: '#b0122c', hym: '#fffdf2', stem: '#fff6f0', att: 'notch', tex: (x, y, e) => `<path d="M30,${y + 20} L70,${y + 30} V120 H30 Z" fill="#e0455a"/>` }) + line('M28,36 q10,-6 20,-6', 4.5, '#ff9aa6', 1),
    747: () => on('needles') + shroom({ y: 48, r: 38, h: 29, w: 15, b: 9, cap: '#a5482a', hym: '#fffaf0', stem: '#fffaf0', att: 'notch', tex: zone(68, '#b8603c'), top: (x, y) => `<path d="M12,48 Q50,30 88,48 V56 H12 Z" fill="#cf7a52"/>` }) + shine(28, 32, 16, 3),
    753: () => on('needles') + shroom({ y: 46, r: 38, h: 27, form: 'umbo', w: 11, cap: '#8c8a8c', hym: '#f1f0ec', stem: '#fbfaf6', att: 'notch', top: both(radial('#3a383a', 1.4), () => `<ellipse cx="50" cy="14" rx="12" ry="9" fill="#3a383a"/>`) }) + shroom({ x: 84, y: 88, r: 13, h: 13, form: 'umbo', w: 5, base: 107, cap: '#8c8a8c', hym: '#f1f0ec', stem: '#fbfaf6', top: radial('#3a383a', 1.1, .3) }),
    160: () => on('leaves') + shroom({ x: 24, y: 60, r: 18, h: 11, form: 'flat', w: 4, base: 107, lean: 8, cap: '#d99a58', hym: '#fbf3e0', stem: '#d9843c' }) + shroom({ x: 77, y: 66, r: 17, h: 12, w: 4, base: 107, lean: -8, cap: '#d99a58', hym: '#fbf3e0', stem: '#d9843c' }) + shroom({ x: 50, y: 38, r: 25, h: 15, form: 'flat', w: 5, bend: 3, cap: '#e9b577', hym: '#fbf3e0', stem: '#d9843c', top: () => `<ellipse cx="50" cy="26" rx="12" ry="6" fill="#c9773a"/>` }),
    439: () => on('sand') + [[22, 62, 19], [78, 60, 19], [50, 40, 25], [33, 78, 17], [67, 80, 18]].map(([x, y, r], i) => shroom({ x, y, r, h: r * .72, form: i % 2 ? 'dome' : 'wave', w: 8, b: 9, base: 106, lean: (50 - x) * .7, cap: ['#7a6656', '#8c7664', '#6a5748', '#8c7664', '#7a6656'][i], hym: '#eee6d6', stem: '#d6c9b6', att: 'notch' })).join(''),
    172: () => on('log') + [[20, 66, 14], [80, 64, 14], [50, 46, 18], [35, 80, 14], [66, 82, 15]].map(([x, y, r]) => shroom({ x, y, r, h: r * 1.65, form: 'bell', w: 5, base: 103, lean: (50 - x) * .45, cap: '#c98a42', hym: '#6a4a38', stem: '#fbf6ea', top: both(radial('#6a3f1c', 1.1, .32), spots([[-.3, .7], [.2, .85], [.35, .5], [-.1, .45], [-.55, .35]], 1.4, '#fff')) })).join(''),
    629: () => on('log') + shroom({ x: 74, y: 64, r: 13, h: 25, form: 'cone', w: 3.5, base: 103, lean: 4, cap: '#8a4326', hym: '#3a2a26', stem: '#fdfaf2' }) + shroom({ x: 40, y: 44, r: 21, h: 38, form: 'cone', w: 4.5, b: 6, base: 103, bend: -3, cap: '#8a4326', hym: '#3a2a26', stem: '#fdfaf2', top: radial('#5a2614', 1.1, .25) }),
    627: () => on('log') + shroom({ y: 46, r: 33, h: 29, form: 'bell', w: 6, b: 8, base: 103, bend: 4, cap: '#f1e4c4', hym: '#a78a9c', stem: '#fffdf6', top: (x, y, r, h) => p('M50,14 L62,48 L74,46 Z', '#a78a9c') }) + [[-.86,1],[-.45,1.5],[.3,1.2],[.78,1.6]].map(([a, h]) => { const x = n(50 + a * 33), y = n(46 + 6 * Math.sqrt(1 - a * a)); return p(`M${x - 4},${y - 2} Q${x},${y} ${x + 5},${y - 2} l1,${n(6 * h)} q-3,3 -5,0 q-3,3 -${7-4},-1 Z`, '#fffefa'); }).join(''),
    502: () => [[26, 50, 12, 10], [73, 46, 12, -9], [50, 30, 15, 0]].map(([x, y, r, l]) => shroom({ x, y, r, h: r * 1.4, form: 'bell', w: 3.4, base: 90, lean: l, cap: '#a3707c', hym: '#e9d6dc', stem: '#c99aa6', top: radial('#6a3f4a', 1, .3) })).join('') + p('M14,100 Q18,82 50,82 Q80,82 92,100 Q80,118 50,118 Q18,118 14,100 Z', '#8a5a30') + clip('M14,100 Q18,82 50,82 Q80,82 92,100 Q80,118 50,118 Q18,118 14,100 Z', [0, 1, 2, 3].map(r => range(10, 95, 14).map(x => p(`M${x + r % 2 * 7},${84 + r * 9} q7,10 14,0 q-7,-6 -14,0 Z`, r % 2 ? '#a87443' : '#9a6638')).join('')).join('')),
    575: () => on('log', '#2b2422') + shroom({ x: 72, y: 66, r: 20, h: 17, w: 6, base: 103, lean: -6, cap: '#d9782a', hym: '#a5835e', stem: '#f1d58a', tex: scaly('#a5521c') }) + shroom({ x: 38, y: 44, r: 31, h: 25, w: 9, b: 11, base: 103, bulb: 5, lean: 4, cap: '#e08a30', hym: '#a5835e', stem: '#f1d58a', att: 'notch', tex: scaly('#a5521c'), top: () => `<ellipse cx="38" cy="22" rx="17" ry="10" fill="#b5501a"/>` }) + shine(20, 33, 14, 4) + drop(62, 42, '#ffd9a0', .9),

    /* ---------- צורות מיוחדות ---------- */
    319: () => on('soil') + shroom({ x: 48, y: 44, r: 43, h: 25, ry: 9, form: 'wave', w: 20, b: 23, bend: -3, lean: 12, cap: '#eebf80', hym: '#ffe6bd', stem: '#fbf0da', under: 'teeth' }) + scale(26, 33, .9, '#d39a54') + scale(46, 30, .9, '#d39a54') + scale(68, 30, .9, '#d39a54'),
    566: () => on('soil') + p('M41,40 L39,96 H61 L59,40 Z', '#fbf8ea') + dots(range(48, 90, 7).flatMap((y, i) => [[44 + i % 2 * 4, y], [54 + i % 2 * 3, y + 2]]), 1.5, '#cfc5a5') + p('M34,98 Q30,84 50,87 Q70,84 66,98 Q68,111 50,111 Q32,111 34,98 Z', '#fffaf0') + p('M32,46 Q33,10 50,10 Q67,10 68,46 Q50,53 32,46 Z', '#66703a') + [[43, 24], [57, 24], [50, 34], [39, 39], [61, 39], [50, 16]].map(([x, y]) => el(x, y, 4, 4.6, '#39431f')).join('') + drop(38, 47, '#4a5526', .9) + [[78, 26, 14], [22, 20, -20], [80, 54, 30]].map(([x, y, a]) => turn(a, x, y, el(x - 4, y - 3, 4, 2, '#e6f1f5') + el(x + 4, y - 3, 4, 2, '#e6f1f5') + el(x, y, 2.6, 3.8, '#1d2a2a'))).join(''),
    163: () => { const d = 'M50,18 Q12,56 44,102 M50,18 Q88,56 56,102 M50,18 V98 M23,46 Q50,60 77,46 M23,74 Q50,88 77,74'; return on('soil') + el(50, 58, 31, 38, '#7a2015') + `<path d="${d}" fill="none" stroke="${INK}" stroke-width="10"/><path d="${d}" fill="none" stroke="#e5452a" stroke-width="6.6"/>` + p('M32,99 Q50,90 68,99 Q66,112 50,112 Q34,112 32,99 Z', '#fffaf0'); },
    485: () => on('burnt') + p('M40,70 L37,106 H63 L60,70 Z', '#f3ead4') + dots([[45, 84], [54, 90], [47, 98]], 1.4, '#c9b893') + p('M24,74 Q36,30 45,8 Q50,1 55,8 Q64,30 76,74 Q50,84 24,74 Z', '#5a4028') + [[50, 17, 3, 6], [45, 33, 3.6, 7], [55, 33, 3.6, 7], [39, 50, 4, 7.5], [50, 50, 4, 7.5], [61, 50, 4, 7.5], [33, 67, 4, 7], [44.5, 69, 4, 7.5], [56, 69, 4, 7.5], [67, 67, 4, 7]].map(([x, y, a, b]) => el(x, y, a, b, '#b5936a')).join(''),
    433: () => on('leaves') + p('M34,84 L38,107 H62 L66,84 Z', '#e4d8c0') + el(50, 62, 34, 32, '#cdb893') + range(0, 6.2, .24).map(a => line(`M${n(50 + Math.cos(a) * 34)},${n(62 + Math.sin(a) * 32)} l${n(Math.cos(a) * 5)},${n(Math.sin(a) * 5)}`, 1.6, INK, 1)).join('') + dots([[34, 52], [46, 58], [60, 54], [70, 66], [30, 68], [44, 74], [58, 72], [50, 86], [66, 82], [36, 82]], 1.8, '#7a5f3c') + el(50, 33, 9, 4.5, '#4a321c') + puff(48, 16),
    578: () => on('sand') + p('M24,46 Q22,22 40,22 L50,30 L60,20 Q80,24 76,50 Q72,80 62,106 H38 Q28,78 24,46 Z', '#8a5a2c') + clip('M24,46 Q22,22 40,22 L50,30 L60,20 Q80,24 76,50 Q72,80 62,106 H38 Q28,78 24,46 Z', range(34, 80, 9).map((y, i) => range(24, 80, 9).map(x => el(x + (i % 2 ? 4.5 : 0), y, 3.8, 3.8, ['#ffd24a', '#c98a2c', '#f0e0a0'][(i + x) % 3]))).flat().join('')) + puff(60, 12),
    688: () => on('sand') + p('M50,100 L20,113 L29,90 L3,76 L31,70 L24,42 L46,60 L64,38 L69,64 L97,66 L75,82 L84,109 Z', '#e8b63c') + el(50, 79, 19, 14, '#3c2c34') + dots([[42, 76], [52, 72], [60, 80], [48, 86], [56, 88]], 1.6, '#8a6f7a') + puff(48, 58),
    684: () => on('soil') + p('M10,58 L23,72 L29,50 L42,70 L50,48 L58,70 L71,50 L77,72 L90,58 Q94,108 50,110 Q6,108 10,58 Z', '#f0e8da') + el(50, 80, 31, 13, '#9a5fb0') + el(50, 83, 20, 7, '#6d3a86'),
    651: () => (bare ? '' : `<path d="M0,92 Q50,84 100,92 V120 H0 Z" fill="#b59a5c"/>`) + p('M16,76 Q10,52 34,46 Q50,36 68,48 Q92,54 84,80 Q78,102 48,102 Q22,102 16,76 Z', '#d9b13a') + line('M24,62 q12,6 10,20 q10,2 14,14 M52,46 q-4,12 8,18 q0,12 12,18 M80,62 q-10,2 -10,12', 1.8, '#7a5a1c', 1) + stain(52, 60, '#ffe100', 1.1) + (bare ? '' : `<path d="M0,98 Q20,92 34,98 Q56,106 78,97 Q90,93 100,97 V120 H0 Z" fill="#a0854a"/>` + line('M22,96 q-8,8 -16,7 M78,98 q8,10 17,9 M46,102 q2,8 -4,13', 1.8, '#f0dca0', 1)),
    80: () => on('sand') + p('M46,24 L42,102 H58 L54,24 Z', '#b5916a') + line(range(32, 96, 7).map((y, i) => `M45,${y} l-7,5 M55,${y + 3} l7,5 M50,${y + 1} l-3,5`).join(' '), 1.8, '#6a4526', 1) + p('M34,96 l5,-8 l6,6 l5,-8 l5,8 l6,-6 l5,8 Q70,112 50,112 Q30,112 34,96 Z', '#fffaf0') + p('M28,26 Q30,8 50,8 Q70,8 72,26 Q50,33 28,26 Z', '#8a4f28') + p('M34,14 Q50,4 66,14 Q50,18 34,14 Z', '#f0e6d2') + puff(66, 24),
    74: () => on('log', '#6d4a30') + p('M22,102 Q2,58 30,30 Q62,4 84,34 Q100,66 66,82 Q48,88 44,102 Z', '#8a3f36') + p('M34,90 Q14,58 38,40 Q62,24 74,44 Q82,62 60,68 Q44,72 42,90', '#c27a6a') + line('M38,86 Q30,62 46,48 M42,80 Q44,62 62,52 M36,70 Q32,56 44,44 M50,66 Q60,64 68,54', 2, '#6d2a24', .9),
    717: () => on('log') + p('M14,60 Q8,36 36,32 Q62,30 60,52 Q56,70 26,76 Z', '#c9a24a') + line(range(0, 1, .14).map(t => `M22,74 Q${n(20 + t * 26)},${n(54 + t * 8)} ${n(14 + t * 44)},${n(44 - Math.sin(t * 3.1) * 8 + t * 6)}`).join(' '), 1.3, '#8a5a1c', 1) + p('M30,104 Q22,66 58,56 Q96,52 94,82 Q86,104 48,106 Z', '#d9b45a') + line(range(0, 1, .11).map(t => `M36,102 q${n(4 + t * 14)},${n(-14 + t * 8)} ${n(8 + t * 24)},${n(-20 + t * 12)} t${n(2 + t * 24)},${n(-18 + t * 14)}`).join(' '), 1.5, '#8a5a1c', 1),
    686: () => on('log') + [[27, 72, .55, -8], [62, 60, .92, 6]].map(([x, y, k, a]) => turn(a, x, 100, `<g transform="translate(${x} ${y}) scale(${k})">` + line(range(-1, 1, .12).map(q => `M${n(q * 34)},${n(-24 + q * q * 18)} l${n(q * 5)},-8`).join(' '), 2, '#8a8078', 1) + p('M0,42 Q-42,24 -36,-6 Q-24,-28 0,-28 Q24,-28 36,-6 Q42,24 0,42 Z', '#f3eee4') + line(range(-1, 1, .22).map(q => `M0,38 Q${n(q * 24)},16 ${n(q * 33)},${n(-20 + q * q * 16)}`).join(' '), 3.6, '#a08a86', 1) + line(range(-1, 1, .22).map(q => `M0,38 Q${n(q * 24)},16 ${n(q * 33)},${n(-20 + q * q * 16)}`).join(' '), 1.2, '#fff', 1) + '</g>')).join(''),
    276: () => (bare ? '' : p('M4,4 H30 V116 H4 Z', '#8a6440') + line('M10,6 V114 M18,10 V60 M24,30 V112 M13,70 V112', 1.2)) + [[27, .8], [90, .84], [58, 1.08]].map(([y, k]) => `<g transform="translate(28 ${y}) scale(${k})">` + p('M0,-9 Q22,-34 46,-25 Q66,-14 62,6 Q56,28 30,26 Q12,24 0,9 Z', '#ffc35a') + p('M0,-8 Q21,-28 42,-20 Q58,-11 55,5 Q50,22 29,21 Q12,19 0,8 Z', '#b5622a') + p('M0,-6 Q16,-19 30,-14 Q42,-8 40,3 Q37,14 22,14 Q10,13 0,6 Z', '#6a3518') + line('M0,-3 L22,-10 M0,0 L30,-1 M0,3 L22,8', 1.3, '#2a1710', .8) + '</g>').join(''),
  };
  function fibresTop(x, y, r, h) { return `<ellipse cx="${x}" cy="${y - h + 2}" rx="${r * .4}" ry="4" fill="#5f4b3e"/>` + radial('#5f4b3e', 1)(x, y, r, h); }
  return `<svg viewBox="0 0 100 120" aria-hidden="true">${(D[m.id] || D[11])()}</svg>`;
}
const picture = (m, k = 0) => m.photos ? `<img src="${m.photos[k].src}" alt="">` : k ? `<span class="flip">${art(m)}</span>` : art(m);

// The forest behind everything: three depths of trunks, bushes, soil and small ferns
function forest(el) {
  const W = el.clientWidth || 400, H = el.clientHeight || 800, n = x => x.toFixed(1);
  let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const trunks = (count, w, base, c, o) => { let s = ''; for (let i = 0; i < count; i++) { const x = (i + .15 + R() * .7) * W / count, a = w * (.7 + R() * .6), t = (R() - .5) * 26; s += `<path d="M${n(x + t)},-5 h${n(a * .7)} L${n(x + a)},${n(base)} q3,8 ${n(a * .4)},14 h${n(-a * 1.8)} q${n(a * .4)},-6 ${n(a * .4)},-14 Z"/>`; if (w > 8) s += `<path d="M${n(x + t * .5 + a * .5)},${n(H * (.12 + R() * .2))} q${n((R() - .5) * 60)},-14 ${n((R() - .5) * 130)},-46" fill="none" stroke="${c}" stroke-width="${n(a * .22)}" stroke-linecap="round"/>`; } return `<g fill="${c}" opacity="${o}">${s}</g>`; };
  const bushes = (y, h, c) => { let s = `M0,${H} V${n(y)}`; for (let x = 0; x < W; x += 46) s += ` q23,${n(-h * (.5 + R()))} 46,0`; return `<path d="${s} V${H} Z" fill="${c}"/>`; };
  const fern = (x, y, k) => { let s = ''; for (let b = -3; b <= 3; b++) { const dx = b * 13 * k, dy = -(44 - Math.abs(b) * 7) * k; s += `M${n(x)},${n(y)} q${n(dx * .3)},${n(dy)} ${n(dx * 1.5)},${n(dy)} `; for (let j = 3; j < 9; j++) { const t = j / 9, px = x + 2 * t * (1 - t) * dx * .3 + t * t * dx * 1.5, py = y + 2 * t * (1 - t) * dy + t * t * dy; s += `M${n(px)},${n(py)} l${n(-5 * k)},${n(5 * k * (1 - t) + 3)} M${n(px)},${n(py)} l${n(5 * k)},${n(5 * k * (1 - t) + 3)} `; } } return s; };
  const floor = H * .74;
  el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${trunks(Math.ceil(W / 42), 7, floor - 30, '#9cb58a', .8)}${bushes(floor - 34, 34, '#86a672')}${trunks(Math.ceil(W / 95), 15, floor, '#6b7a55', .85)}${bushes(floor - 6, 26, '#5d7f4d')}${trunks(Math.ceil(W / 230), 34, floor + 26, '#4a3524', 1)}<path d="M0,${n(floor + 22)} Q${W / 2},${n(floor - 2)} ${W},${n(floor + 26)} V${H} H0 Z" fill="#54402a"/><path d="M0,${n(H * .9)} Q${W / 2},${n(H * .85)} ${W},${n(H * .92)} V${H} H0 Z" fill="#3c2c1c"/><path d="${fern(W * .07, H * .97, 1.3)}${fern(W * .93, H * .95, 1.5)}${fern(W * .72, H * .83, .8)}${fern(W * .28, H * .82, .7)}" fill="none" stroke="#6d9a4c" stroke-width="2.2" stroke-linecap="round"/></svg>`;
}