// איורים זמניים: נבנים מהתכונות, כדי שאפשר יהיה לשחק עוד לפני שיש תמונות
const INK = '#2a1710';
let artN = 0;
function art(m, bare) {
  const [shape, cap, hym, stem] = m.art, has = t => m.t.includes(t), id = 'a' + artN++;
  const S = `stroke="${INK}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, f, x = '') => `<path d="${d}" fill="${f}" ${S} ${x}/>`;
  const el = (cx, cy, rx, ry, f, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}" ${S} ${x}/>`;
  const line = (d, w = 1, c = INK, o = .55) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  const dots = (list, r, f, x = '') => list.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="${r}" fill="${f}" ${x}/>`).join('');
  const range = (a, b, s) => { const o = []; for (let i = a; i <= b + 1e-6; i += s) o.push(i); return o; };

  let out = '';
  // קרקע
  if (has('wood')) out += p('M4,104 H96 V117 H4 Z', '#8a5a34') + line('M8,108 H60 M30,112 H92 M10,115 H40', 1) + el(95, 110.5, 3.5, 6.5, '#d2a56c');
  else out += `<path d="M0,106 Q50,99 100,106 V120 H0 Z" fill="${has('burnt') ? '#3b3532' : has('sand') ? '#ecd59a' : '#8f7a4a'}"/>`;
  if (bare) out = '';                                                 // pulled out of the ground, for flying
  if (has('burnt')) out += line('M10,114 l8,-4 M78,112 l10,3 M30,116 l6,-3', 3, '#0f0c0b', 1);
  if (has('sand')) out += dots(range(6, 94, 8).map((x, i) => [x, 110 + (i * 5) % 7]), .9, '#a07c34');

  const capShape = ['convex', 'flat', 'bell', 'tall', 'smallcap', 'funnel'].includes(shape);
  if (capShape) {
    const G = {
      convex: { y: 50, r: 40, d: 'M10,50 Q10,13 50,13 Q90,13 90,50', top: 13 },
      flat: { y: 44, r: 44, d: 'M6,44 Q12,24 50,24 Q88,24 94,44', top: 24 },
      bell: { y: 54, r: 25, d: 'M25,54 Q27,14 50,14 Q73,14 75,54', top: 14 },
      tall: { y: 72, r: 19, d: 'M31,72 Q26,10 50,10 Q74,10 69,72', top: 10 },
      smallcap: { y: 26, r: 18, d: 'M32,26 Q33,8 50,8 Q67,8 68,26', top: 8 },
      funnel: { y: 28, r: 42, top: 28 },
    }[shape];
    const w = has('thin') ? 4 : has('fat') ? 27 : shape === 'bell' || shape === 'smallcap' ? 8 : 13;
    const base = 105, x0 = 50 - w / 2, x1 = 50 + w / 2, ry = shape === 'funnel' ? 8 : G.r * .2;
    const stemD = `M${x0},${G.y} L${x0 - 1},${base} H${x1 + 1} L${x1},${G.y} Z`;
    const under = () => {
      let s = el(50, G.y, G.r, ry, hym);
      if (has('pores')) s += dots(range(-.8, .8, .2).flatMap((a, i) => [-.5, 0, .5].map(b => [50 + a * G.r + (b ? 0 : 3), G.y + b * ry]).filter(([x, y]) => ((x - 50) / G.r) ** 2 + ((y - G.y) / ry) ** 2 < .85)), 1.5, INK, 'opacity=".6"');
      else if (has('teeth')) s += range(-.85, .85, .17).map(a => p(`M${50 + a * G.r - 2.6},${G.y + ry * .5} l2.6,9 l2.6,-9 Z`, hym)).join('');
      else if (shape !== 'smallcap') s += line(range(0, 6.28, .26).map(a => `M50,${G.y} L${(50 + Math.cos(a) * G.r).toFixed(1)},${(G.y + Math.sin(a) * ry).toFixed(1)}`).join(' '), .9);
      return s;
    };
    const stemS = () => {
      let s = p(stemD, stem);
      if (has('bulb')) s += p(`M${x0 - 1},${base - 14} Q${x0 - 11},${base - 2} ${50 - w / 2 - 3},${base + 2} H${50 + w / 2 + 3} Q${x1 + 11},${base - 2} ${x1 + 1},${base - 14}`, stem);
      if (has('mesh')) s += `<clipPath id="${id}"><path d="${stemD}"/></clipPath><g clip-path="url(#${id})">${line(range(-60, 60, 6).map(k => `M${50 + k - 30},${G.y} l60,60 M${50 + k + 30},${G.y} l-60,60`).join(' '), 1, '#8a2a1a', .75)}</g>`;
      if (has('volva')) s += p(`M${x0 - 7},${base - 17} l4,3 l4,-5 l${w / 2 + 2},5 l${w / 2 + 2},-5 l4,5 l4,-3 Q${x1 + 14},${base + 3} 50,${base + 4} Q${x0 - 14},${base + 3} ${x0 - 7},${base - 17} Z`, '#fffaf0');
      if (has('ring')) s += p(`M${x0 - 1},${Math.min(G.y + 14, 84)} H${x1 + 1} L${x1 + 7},${Math.min(G.y + 22, 92)} Q50,${Math.min(G.y + 27, 97)} ${x0 - 7},${Math.min(G.y + 22, 92)} Z`, '#fffdf6');
      return s;
    };
    if (shape === 'funnel') {
      out += stemS();
      out += p(`M8,28 Q36,46 ${x0},68 H${x1} Q64,46 92,28 Z`, hym);
      out += line(range(-1, 1, .18).map(a => `M${(50 + a * 41).toFixed(1)},${(34 - Math.abs(a) * 4).toFixed(1)} Q${(50 + a * 18).toFixed(1)},48 ${(50 + a * w / 2).toFixed(1)},67`).join(' '), .9);
      out += el(50, 28, 42, 9, cap) + el(50, 30, 20, 4, INK, 'opacity=".3"');
    } else {
      out += under();
      if (has('free')) out += `<ellipse cx="50" cy="${G.y + 1}" rx="${w / 2 + 6}" ry="${ry * .6}" fill="${INK}" opacity=".75"/>`;
      if (has('notch')) out += p(`M${x0 - 9},${G.y + 1} Q${x0 - 4},${G.y - 4} ${x0},${G.y + 5} M${x1 + 9},${G.y + 1} Q${x1 + 4},${G.y - 4} ${x1},${G.y + 5}`, 'none');
      out += stemS();
      if (has('decur')) out += p(`M${x0 - 14},${G.y + 5} Q${x0 - 1},${G.y + 8} ${x0},${G.y + 24} L50,${G.y + 19} L${x1},${G.y + 24} Q${x1 + 1},${G.y + 8} ${x1 + 14},${G.y + 5} Z`, hym) + line(range(-1, 1, .33).map(a => `M${50 + a * (w / 2 + 10)},${G.y + 6} Q${50 + a * w / 2},${G.y + 9} ${50 + a * w / 2.3},${G.y + 20}`).join(' '), .9);
      out += p(G.d + ` Q50,${G.y - ry * 1.1} ${50 - G.r},${G.y} Z`, cap);
    }
    if (has('scales')) {
      const k = shape === 'tall' ? [[42, 26], [56, 30], [38, 42], [52, 46], [62, 50], [44, 58]] : shape === 'flat' ? [[24, 35], [38, 30], [52, 28], [66, 31], [78, 36], [46, 36], [60, 37]] : [[26, 36], [38, 24], [52, 20], [66, 26], [76, 38], [46, 34], [60, 37]];
      out += k.map(([x, y]) => p(`M${x - 5},${y} q5,-6 10,0 q-5,5 -10,0 Z`, '#8a5a3a')).join('');
    }
    if (has('hairy')) out += line(range(10, 90, 6).map(x => `M${x},${G.y - 1} l${(x - 50) / 12},5`).join(' '), 1.3, INK, .9);
    if (has('slime')) out += `<path d="M${50 - G.r * .55},${G.top + 13} q10,-10 24,-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>` + p(`M${50 + G.r * .62},${G.y - 4} q-3,12 1,14 q5,-1 3,-14 Z`, '#d9f0ee', 'opacity=".9"');
    if (has('milk')) out += [[27, 50], [70, 54], [80, 44]].map(([x, y]) => p(`M${x},${y} q-5,8 0,10 q5,-2 0,-10 Z`, '#ff9a3c')).join('');
  } else if (shape === 'ball') {
    out += p('M20,78 Q16,40 50,40 Q84,40 80,78 Q76,106 50,107 Q24,106 20,78 Z', cap) + dots([[36, 56], [50, 50], [64, 57], [30, 72], [46, 68], [60, 74], [72, 72], [40, 86], [58, 90]], 1.8, hym);
  } else if (shape === 'club') {
    out += p('M28,50 Q26,22 50,22 Q76,22 73,50 Q70,78 60,106 H40 Q32,78 28,50 Z', cap) + dots([[40, 42], [52, 36], [62, 46], [46, 54], [58, 60], [44, 68], [54, 74]], 4, hym, `stroke="${INK}"`);
  } else if (shape === 'star') {
    out += p('M50,98 L22,112 L30,90 L4,78 L30,72 L26,46 L46,62 L62,42 L68,66 L96,68 L74,82 L82,108 Z', cap) + el(50, 80, 17, 12, hym);
  } else if (shape === 'cup') {
    out += p('M12,60 L24,72 L30,54 L42,70 L50,52 L58,70 L70,54 L76,72 L88,60 Q90,106 50,108 Q10,106 12,60 Z', cap) + el(50, 78, 28, 11, hym);
  } else if (shape === 'ear') {
    out += p('M28,104 Q8,60 34,34 Q66,10 84,42 Q94,72 62,84 Q50,90 48,104 Z', cap) + p('M38,86 Q24,58 44,44 Q64,32 72,50 Q76,66 56,70 Q46,74 44,88', hym);
    if (has('decur')) out += line('M44,86 L40,56 M44,86 L52,46 M44,86 L64,48 M44,86 L70,58', 1.2);
  } else if (shape === 'fan') {
    out += p('M50,104 Q4,84 8,52 Q22,28 50,28 Q78,28 92,52 Q96,84 50,104 Z', cap) + line(range(-1, 1, .2).map(a => `M50,100 Q${50 + a * 30},76 ${50 + a * 40},${36 + a * a * 18}`).join(' '), 1.6, hym, 1);
    if (has('hairy')) out += line(range(-1, 1, .14).map(a => `M${50 + a * 42},${30 + a * a * 22} l${a * 5},-7`).join(' '), 1.4, INK, .9);
  } else if (shape === 'morel') {
    out += p('M40,68 L38,106 H62 L60,68 Z', stem) + p('M26,72 Q28,8 50,6 Q72,8 74,72 Q50,82 26,72 Z', cap);
    out += [[50, 18], [42, 30], [57, 31], [36, 45], [50, 45], [64, 45], [34, 62], [49, 62], [65, 62]].map(([x, y]) => el(x, y, 5, 6.5, hym)).join('');
  } else if (shape === 'phallus') {
    out += p('M41,36 L39,96 H61 L59,36 Z', stem) + p('M36,98 Q32,86 50,88 Q68,86 64,98 Q66,110 50,110 Q34,110 36,98 Z', '#fffaf0') + p('M33,42 Q35,12 50,12 Q65,12 67,42 Q50,48 33,42 Z', cap);
    out += [[44, 24], [56, 24], [50, 33], [40, 36], [60, 36]].map(([x, y]) => el(x, y, 3.4, 4, hym)).join('');
  } else if (shape === 'cage') {
    out += el(50, 58, 32, 38, hym) + `<g fill="none" stroke="${INK}" stroke-width="9"><path d="M50,20 Q14,58 44,102 M50,20 Q86,58 56,102 M50,20 V98 M22,46 Q50,58 78,46 M22,74 Q50,86 78,74"/></g><g fill="none" stroke="${cap}" stroke-width="6"><path d="M50,20 Q14,58 44,102 M50,20 Q86,58 56,102 M50,20 V98 M22,46 Q50,58 78,46 M22,74 Q50,86 78,74"/></g>` + p('M34,100 Q50,92 66,100 Q64,112 50,112 Q36,112 34,100 Z', '#fffaf0');
  }
  if (has('powder')) out += dots([[60, 12], [67, 7], [74, 13], [70, 19], [80, 8], [84, 17], [63, 20], [77, 22], [88, 12]], 2, '#7d5530', 'opacity=".85"');
  // כתם של שינוי צבע
  const stain = has('blue') ? '#1f5fa8' : has('yellow') ? '#ffd400' : has('dark') ? '#221815' : '';
  if (stain) {
    const y = shape === 'funnel' ? 27 : shape === 'ball' ? 62 : 34;
    out += `<path d="M58,${y} q8,-7 17,-3 q5,5 -2,8 q-12,4 -15,-5 Z" fill="${stain}" stroke="${INK}" stroke-width="1"/>`;
  }
  return `<svg viewBox="0 0 100 120" aria-hidden="true">${out}</svg>`;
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