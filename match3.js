// «Три в ряд» с Пингви. Чистая логика отдельно от рисования, чтобы её можно было прогнать без экрана.
// Символы: 0 верёвка, 1 закат, 2 луна, 3 ветер, 4 уголёк (заряжает маяк). Фонарь — фишка-бонус за 4 в ряд.
const M3 = {
  W: 7, H: 7, GOAL: 18, EMBERS: 12, MOVES: 22, MERCY: 5,
  create(rnd = Math.random) {
    const { W, H } = M3, s = { g: [], got: [0, 0, 0, 0], ember: 0, bonus: 0, moves: M3.MOVES, helped: 0, over: false, rnd };
    do { s.g = []; for (let i = 0; i < W * H; i++) { let k; do k = M3.roll(s); while ((i % W > 1 && s.g[i - 1].k === k && s.g[i - 2].k === k) || (i >= 2 * W && s.g[i - W].k === k && s.g[i - 2 * W].k === k)); s.g.push({ k, lamp: false, id: ++M3.id }); } } while (!M3.hint(s));
    return s;
  },
  id: 0,
  // мягкая динамическая сложность: недостающие символы падают чуть чаще, собранные чуть реже
  roll(s) { const w = [0, 1, 2, 3].map(k => s.got[k] >= M3.GOAL ? .8 : 1 + .25 * s.helped); w.push(.95); let r = s.rnd() * w.reduce((a, b) => a + b); for (let k = 0; k < 5; k++) if ((r -= w[k]) < 0) return k; return 4; },
  runs(g) {
    const { W, H } = M3, out = [];
    const scan = (n, m, at) => { for (let a = 0; a < n; a++) for (let b = 0; b < m;) { const k = g[at(a, b)]?.k; let e = b + 1; while (e < m && k != null && g[at(a, e)]?.k === k) e++; if (k != null && e - b > 2) out.push(Array.from({ length: e - b }, (_, i) => at(a, b + i))); b = e; } };
    scan(H, W, (r, c) => r * W + c); scan(W, H, (c, r) => r * W + c); return out;
  },
  near(a, b) { const { W } = M3; return Math.abs(a % W - b % W) + Math.abs((a / W | 0) - (b / W | 0)) === 1; },
  swap(g, a, b) { [g[a], g[b]] = [g[b], g[a]]; },
  hint(s) { const { W, H } = M3, g = s.g; let best = null, v = -1; for (let i = 0; i < W * H; i++) for (const j of [i % W < W - 1 ? i + 1 : -1, i + W < W * H ? i + W : -1]) { if (j < 0) continue; M3.swap(g, i, j); const r = M3.runs(g); M3.swap(g, i, j); if (!r.length) continue; const sc = r.flat().reduce((t, x) => t + 1, 0); if (sc > v) { v = sc; best = [i, j]; } } return best; },
  // что исчезает; фонарь сжигает свою строку и столбец, цепочкой
  blast(g, seed) { const { W, H } = M3, hit = new Set(), q = [...seed], beams = []; while (q.length) { const i = q.pop(); if (hit.has(i) || !g[i]) continue; hit.add(i); if (g[i].lamp) { beams.push(i); for (let c = 0; c < W; c++) q.push((i / W | 0) * W + c); for (let r = 0; r < H; r++) q.push(r * W + i % W); } } return { hit, beams }; },
  // один шаг каскада: {hit, beams, made} или null
  step(s, last = []) { const runs = M3.runs(s.g); if (!runs.length) return null; const { hit, beams } = M3.blast(s.g, runs.flat()); const made = []; for (const r of runs) if (r.length > 3) { const at = r.find(i => last.includes(i)) ?? r[r.length >> 1]; if (!s.g[at].lamp && !made.includes(at)) made.push(at); } return M3.take(s, hit, beams, made); },
  take(s, hit, beams = [], made = []) {
    const gain = [0, 0, 0, 0, 0], pos = []; for (const i of hit) { const p = s.g[i]; gain[p.k]++; pos.push([i, p.k]); }
    const done = []; for (let k = 0; k < 4; k++) { const was = s.got[k]; s.got[k] = Math.min(M3.GOAL, was + gain[k]); if (was < M3.GOAL && s.got[k] >= M3.GOAL) done.push(k); }
    if (!s.bonus) s.ember = Math.min(M3.EMBERS, s.ember + gain[4]);
    for (const i of hit) s.g[i] = made.includes(i) ? { k: s.g[i].k, lamp: true, id: ++M3.id } : null;
    return { hit, beams, made, gain, pos, done };
  },
  fall(s) { const { W, H } = M3, mv = []; for (let c = 0; c < W; c++) { let w = H - 1; for (let r = H - 1; r >= 0; r--) { const i = r * W + c; if (s.g[i]) { const j = w * W + c; if (j !== i) { s.g[j] = s.g[i]; s.g[i] = null; mv.push([s.g[j].id, r, j]); } w--; } } for (let r = w, n = 1; r >= 0; r--, n++) { const j = r * W + c; s.g[j] = { k: M3.roll(s), lamp: false, id: ++M3.id }; mv.push([s.g[j].id, r - w - 1, j]); } } return mv; },
  shuffle(s) { let n = 0; do { for (let i = s.g.length - 1; i; i--) { const j = Math.floor(s.rnd() * (i + 1)); M3.swap(s.g, i, j); } } while ((M3.runs(s.g).length || !M3.hint(s)) && ++n < 500); },
  ready: s => !s.bonus && s.ember >= M3.EMBERS,
  // маяк: собирает с поля все фишки символа, которого не хватает больше всего
  need(s) { let k = -1, v = 0; for (let i = 0; i < 4; i++) { const n = (M3.GOAL - s.got[i]) * 100 + s.g.filter(p => p?.k === i).length; if (M3.GOAL > s.got[i] && n > v) { v = n; k = i; } } return k < 0 ? 0 : k; },
  won: s => s.got.every(v => v >= M3.GOAL),
};
if (typeof module !== 'undefined') module.exports = M3;
