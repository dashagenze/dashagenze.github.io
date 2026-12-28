// «Под куполом»: карты таро по правилам напёрстков. Каждая угаданная карта открывает свою часть кейса.
// Тексты — в text.js (TEXT[язык].dome), здесь только правила.
const DOME = {
  // карта, сколько карт на столе, сколько перестановок, длительность одной
  rounds: [['janet', 3, 3, 620], ['luna', 3, 4, 540], ['pier', 4, 5, 480], ['nil', 4, 6, 430]],
  decoys: ['max', 'martin', 'fler', 'sharlota', 'gared', 'miranda'],
};
const Dome = (() => {
  const $ = i => document.getElementById(i), el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms)), mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  let T, cb = {}, on = false, token = 0, n = 0, open = new Set(), cards = [], table = null, miss = 0, busy = false, won = false, say = () => '';
  const key = () => DOME.rounds[n][0], img = k => `tex/tarot_${k}.png`;
  // реплика хранится функцией, чтобы при смене языка пересказать её заново
  const tell = (f, mood) => { say = f; $('dsay').innerHTML = f(T); if (mood) cb.mood(mood); };
  const button = (k, run) => { const b = $('dgo'); b.hidden = !k; b.dataset.key = k || ''; b.textContent = k ? T[k] : ''; b.onclick = run; if (k) b.focus({ preventScroll: true }); };

  // четыре места под карты кейса: рубашка, пока карта не угадана
  function slots() {
    $('dslots').replaceChildren(...DOME.rounds.map(([k], i) => {
      const id = 'c' + i, got = open.has(id), b = el('button', (got ? 'got' : '') + (i === n && !got ? ' now' : ''), `<img src="${img(got ? k : 'back')}" alt=""><span>${T.tabs[id]}</span>`); b.disabled = !got; b.onclick = () => cb.show(id); return b;
    })); $('dcount').textContent = T.count(n + 1);
  }
  // образец у гадалки: искомая карта с названием всё время на виду
  const sample = () => { const s = $('dfield').querySelector('.sample'); if (s) s.innerHTML = `<small>${T.find}</small><img src="${img(key())}" alt=""><b>${T.names[key()]}</b>`; };
  const label = (c, up) => { c.up = up; c.lastChild.textContent = up ? T.names[c.key] : ''; };
  const face = (c, up) => { c.firstChild.style.backgroundImage = `url(${img(up ? c.key : 'back')})`; label(c, up); };
  async function flip(c, up) { const f = c.firstChild; await f.animate([{ transform: 'none' }, { transform: 'scaleX(.04)' }], { duration: 150, easing: 'ease-in' }).finished; face(c, up); await f.animate([{ transform: 'scaleX(.04)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' }).finished; }
  const place = c => c.style.left = (c.seat + .5) / cards.length * 100 + '%', target = () => cards.find(c => c.key === key());

  function deal() {
    const size = DOME.rounds[n][1]; busy = won = false; miss = 0; slots(); $('dfield').className = 'tarot'; $('dfield').replaceChildren(el('div', 'teller', '<img src="media/teller.jpg" alt=""><img class="eyes" src="media/teller-eyes.jpg" alt=""><div class="sample"></div>'), table = el('div', 'table')); sample();
    cards = mix([key(), ...mix(DOME.decoys).slice(0, size - 1)]).map((k, i) => { const c = el('button', 'tarot-card', '<i></i><span></span>'); c.key = k; c.seat = i; c.disabled = true; face(c, true); c.onclick = () => guess(c); return c; }); cards.forEach(place); table.style.setProperty('--n', size); table.append(...cards); target().classList.add('want');
    tell(t => t.watch[n](t.names[key()])); button('mix', shuffle); Snd.clip('rustle_1');
  }
  async function shuffle() {
    if (busy) return; busy = true; const me = token, [, , swaps, ms] = DOME.rounds[n], N = Math.max(2, swaps - miss), D = ms + miss * 130, w = target(); button(); cards.forEach(c => { c.disabled = true; c.classList.remove('wrong'); }); tell(t => t.eyes(t.names[key()])); $('dfield').classList.add('spell');
    // чужие карты прячутся первыми, искомая последней: видно, за какой рубашкой следить
    await Promise.all(cards.filter(c => c !== w && c.up).map(c => flip(c, false))); if (me !== token) return; w.classList.add('want'); await wait(650); if (me !== token) return; await flip(w, false); await wait(450); w.classList.remove('want'); let prev = '';
    for (let i = 0; i < N && me === token; i++) {
      let a, b, id; do { a = Math.random() * cards.length | 0; b = Math.random() * cards.length | 0; id = [a, b].sort().join(); } while (a === b || id === prev); prev = id; const A = cards.find(c => c.seat === a), B = cards.find(c => c.seat === b), dx = (b - a) / cards.length * table.clientWidth, up = table.clientHeight * .2;
      Snd.clip('rustle_' + (1 + i % 3), .5); A.style.zIndex = 2; const go = (c, x, y) => c.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(-50%,-50%) translate(${x / 2}px,${y}px) rotate(${y > 0 ? 5 : -5}deg)` }, { transform: `translate(-50%,-50%) translate(${x}px,0)` }], { duration: D, easing: 'ease-in-out' }).finished;
      await Promise.all([go(A, dx, up), go(B, -dx, -up)]); if (me !== token) return; A.seat = b; B.seat = a; place(A); place(B); A.style.zIndex = ''; await wait(70);
    }
    if (me !== token) return; cards.sort((a, b) => a.seat - b.seat); table.append(...cards); cards.forEach((c, i) => { c.disabled = false; c.setAttribute('aria-label', T.card(i + 1)); }); tell(t => t.where(t.names[key()])); $('dfield').classList.remove('spell'); busy = false; cards[0].focus({ preventScroll: true });
  }
  async function guess(c) {
    if (busy || !on) return; busy = true; const me = token, ok = c.key === key(); cards.forEach(x => { x.disabled = true; x.removeAttribute('aria-label'); }); await flip(c, true); if (me !== token) return;
    if (!ok) { miss++; c.classList.add('wrong'); Snd.clip('fail', .5); cb.mood('yawn'); await wait(350); if (me !== token) return; await flip(target(), true); if (me !== token) return; target().classList.add('want'); tell(t => t.wrong(t.names[c.key], t.names[key()])); busy = false; button('mix', shuffle); return; }
    Snd.clip('tarot'); c.classList.add('want'); open.add('c' + n); if (n === 3) cb.done(); tell(t => t.right[n], 'joy'); await wait(750); if (me !== token) return; won = true; slots(); prize(); busy = false;
    button(n < 3 ? 'draw' : 'finish', () => { if (n < 3) { n++; deal(); } else { Snd.clip('unlock'); cb.win(); } });
  }
  // угаданная карта: ролик этой части кейса и коротко, что сделано
  function prize() { const k = 'c' + n, V = clip(PRIZE[k]); $('dfield').className = 'prize'; $('dfield').replaceChildren(el('div', 'big', `<img src="${img(key())}" alt=""><b>${T.names[key()]}</b>`), el('figure', '', `<video src="media/${V}.mp4" poster="media/${V}.jpg" muted loop playsinline autoplay></video>`), el('div', 'facts', `<h3>${T.heads[k]}</h3>` + facts(T.did[k], T))); }
  return {
    begin(t, c) { T = t; cb = c; on = true; token++; n = 0; open = new Set(); deal(); Snd.tune('s1_waltz'); },
    end() { on = false; token++; Snd.tune(null); $('dfield').replaceChildren(); },
    // язык сменили посреди игры
    words(t) { T = t; if (!on) return; tell(say); slots(); sample(); cards.forEach((c, i) => { label(c, c.up); if (!c.disabled) c.setAttribute('aria-label', T.card(i + 1)); }); const b = $('dgo'); if (b.dataset.key) b.textContent = T[b.dataset.key]; if (won) prize(); },
    get open() { return open; }, get state() { return { n, busy, won, cards: cards.map(c => c.key), want: DOME.rounds[n]?.[0] }; },
  };
})();
