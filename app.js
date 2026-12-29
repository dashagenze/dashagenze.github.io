// Связывает зал, игру и кейс: режимы, языки, сохранение.
{
  const $ = i => document.getElementById(i), KEY = 'dg-arcade';
  let mem = { lang: 'en', won: {}, seen: {}, snd: true }; try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { } const ask = /[?&](ru|en)\b/.exec(location.search); if (ask) mem.lang = ask[1]; const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { } };
  let T = TEXT[mem.lang] || TEXT.en, ready = false, open = new Set(), tab = 'story', cz = 'pingvi', back = null, tt = 0, seen = false; const face = m => { const t = faces[m]; if (t) for (const c of ['face', 'dface']) $(c).getContext('2d').drawImage(t, 0, 0); }, faces = {};
  const mode = m => { document.body.dataset.mode = m; Hall.mode = m === 'load' ? 'title' : m; };
  const id = () => Hall.order[Hall.sel], toast = (h, ms = 1500) => { const e = $('toast'); e.innerHTML = h; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), ms); };
  function words() {
    T = TEXT[mem.lang]; document.documentElement.lang = mem.lang; if (!window.claude) document.title = `${T.name}, ${mem.lang === 'ru' ? 'геймдизайнер' : 'Game Designer'}`; document.querySelectorAll('[data-t]').forEach(e => { if (typeof T[e.dataset.t] === 'string') e.textContent = T[e.dataset.t]; }); if (ready) $('start').firstElementChild.textContent = T.start; Hall.attractText = T.attract;
    $('lang').setAttribute('aria-checked', mem.lang === 'ru'); $('lang').setAttribute('aria-label', 'English / Русский'); $('punch').setAttribute('aria-label', T.seen);
    document.querySelectorAll('[data-cv]').forEach(a => { a.href = `cv/Daria_Genze_Game_Designer_${mem.lang.toUpperCase()}.pdf`; }); $('snd').setAttribute('aria-pressed', mem.snd); $('snd').setAttribute('aria-label', mem.lang === 'ru' ? 'Звук' : 'Sound'); Snd.on = mem.snd; dock(); if (Game.state) panel(Game.state); Dome.words(T.dome); if (!$('case').hidden) kase(cz, tab);
  }
  // качаем заранее: сначала весь кейс автомата, у которого стоим, потом начало соседних, потом остальное
  const pre = {}, SKIN = { mini: ['claw', 'caps', 'stick'], dome: ['arr', 'drape', 'tarot_back', 'tarot_gared', 'tarot_max', 'tarot_sharlota'], night: ['red', 'pill'], hack: ['desk', 'bar', 'progs', 'cursor'], pingvi: ['keys', 'stick'] };
  let aheadT = 0; function ahead(z) {
    const O = Hall.order, i = O.indexOf(z), near = [1, -1, 2, -2].map(d => O[(i + d + O.length) % O.length]), part = (n, a, b) => CASES[n].keys.slice(a, b).flatMap(k => { const c = clip(CLIPS[n][k]); return [`media/${c}.jpg`, `media/${c}.mp4`]; });
    for (const n of [z, ...near]) for (const f of SKIN[n] || []) { const i = pre[f] || (pre[f] = new Image()); if (!i.src) i.src = `tex/${f}.png`; }
    Hall.warm(z, view(z)); Load.plan([...Hall.sheets(z, view(z)), ...Hall.front(z, view(z)), ...part(z, 0, 3), ...near.flatMap(n => [...Hall.sheets(n, view(n)), ...Hall.front(n, view(n)), ...part(n, 0, 1)]), ...near.flatMap(n => part(n, 1, 3))]);
  }
  const GAMES = []; // автоматы, где кейс открывается после игры (таро «Купола» отключено, код в dome.js)
  // верх билета на экране: по нему зал поднимает сцену, чтобы билет не закрывал пингвина
  const lowAt = () => { const d = $('dock'); Hall.low = innerHeight - d.getBoundingClientRect().height - parseFloat(getComputedStyle(d).bottom || 0); };
  function dock() {
    const k = id(), z = T.zones[k], game = GAMES.includes(k), won = game && mem.won[k]; $('zn').innerHTML = z[0].replace(/\S+-\S+/g, m => `<span>${m}</span>`); $('zk').innerHTML = (z2 => `<span>${z[1]}${z2 ? '<i>.</i>' : ''}</span>${z2 ? ` <span>${z2}</span>` : ''}`)(won ? T.won : z[2]); $('go').hidden = !LIVE[k]; $('go').href = LIVE[k] || '#'; $('go').firstElementChild.textContent = T.live; $('tk').classList.toggle('two', !!LIVE[k]); $('zi').innerHTML = icon(k); $('zc').children[1].textContent = T.count(Hall.sel + 1); $('tk').classList.toggle('seen', !!mem.seen[k]); $('play').textContent = game && !won ? T.play : T.see; lowAt(); clearTimeout(aheadT); if (ready) aheadT = setTimeout(() => ahead(k), 150);
  }
  const pick = i => { i = (i + 5) % 5; if (i !== Hall.sel) { Hall.sel = i; Snd.move(); dock(); if (!calm) $('tk').animate([{ transform: `translateY(24px) rotate(${i % 2 ? 1.5 : -1.5}deg)`, opacity: .4 }, {}], { duration: 300, easing: 'ease-out' }); } };
  // --- панель игры
  function panel(s) {
    $('moves').textContent = s.moves;
    if (!$('cells').children.length) $('cells').append(...[0, 1, 2, 3].map(k => { const b = document.createElement('button'); b.className = 'cell'; b.innerHTML = `<i class="ic" style="--k:${k}"></i><small></small><span></span>`; b.onclick = () => show('pingvi', 's' + k); return b; }));
    [...$('cells').children].forEach((b, k) => { const d = s.got[k] >= M3.GOAL; b.disabled = !d; b.classList.toggle('done', d); b.style.backgroundImage = d ? `linear-gradient(#0000 30%,#000a),url(media/${CLIPS['s' + k][k === 2 ? 1 : 0]}.jpg)` : ''; b.children[1].textContent = T.stages[k]; b.children[2].textContent = d ? '▶' : s.got[k] + ' / ' + M3.GOAL; });
    const f = M3.ready(s); $('bonus').disabled = !f && !s.bonus; $('bonus').className = s.bonus ? 'done' : f ? 'full' : ''; $('bt').textContent = f ? T.bonusReady : T.bonus; $('bs').textContent = s.bonus ? T.bonusDone : f ? '' : T.bonusWait; $('bar').style.width = `calc(${s.bonus ? 100 : s.ember / M3.EMBERS * 100}% - 8px)`;
  }
  function begin() { if (id() === 'dome') beginDome(); else beginPingvi(); }
  const enter = f => { mode('game'); Snd.coin(); Hall.warm(id(), view(id())); setTimeout(() => { if (document.body.dataset.mode !== 'game') return; Hall.run = false; face('idle'); f(); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 1150); };
  function beginDome() { enter(() => { $('dome').hidden = false; Dome.begin(T.dome, { mood, done() { mem.won.dome = true; save(); }, show: k => show('dome', k), win() { leave(); dock(); show('dome', 'story'); Hall.joy(); } }); }); }
  function beginPingvi() {
    open = new Set(['story']); enter(() => { $('game').hidden = false; $('done').hidden = true; $('cells').replaceChildren(); Snd.music(true); $('board').focus({ preventScroll: true });
      Game.begin({ update(s, r) { panel(s); if (!r) return; if (r.done.length) { r.done.forEach(k => open.add('s' + k)); toast(r.done.map(k => T.opened(T.stages[k])).join('<br>')); Snd.open(); mood('joy'); } else if (r.pos.length > 5) mood('joy'); },
        bonus(s) { open.add('editor'); panel(s); toast(T.edOpen, 2000); mood('joy'); }, help() { toast(T.help, 1900); mood('yawn'); }, shuffle() { toast(T.shuffle, 900); },
        win() { mem.won.pingvi = true; save(); Snd.music(false); Snd.win(); mood('joy'); $('toast').classList.remove('on'); $('done').hidden = false; $('dcase').focus({ preventScroll: true }); } }); if (!seen) { seen = true; setTimeout(() => toast(T.first, 2600), 900); } });
  }
  let mt = 0; const mood = m => { face(m); clearTimeout(mt); mt = setTimeout(() => face('idle'), 1300); };
  function leave() { if (!$('dome').hidden) Dome.end(); Game.end(); Snd.music(false); $('game').hidden = $('dome').hidden = true; Hall.run = true; mode('hall'); }
  // --- кейс: комната с телевизором. Кассета выбирает часть кейса, кнопки каналов на телевизоре переключают ролики
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, VOICED = /^(t4-cast|dm-2)/, narrow = () => (innerWidth < 761 && innerHeight > 560) || innerWidth < innerHeight, view = z => (CASES[z].cab ? 'cabw cabt' : 'wide tall').split(' ')[+narrow()];
  // страница кейса: h заголовок, kind вид игры, p текст, html вставка, clips ролики или картинки (.jpg), caps подписи [название, пояснение], list показать подписи списком
  // cab: короткий кейс на экране самого автомата, три кнопки: игра, решение, результат
  const short = z => ({ cab: true, keys: [0, 1, 2], opened: () => true, label: k => T.cases.parts[k], page: k => ({ ...T.cases[z][k], clips: [clip(CLIPS[z][k])], caps: [[]] }) }), KEYS = { pingvi: [1, 4, 6], dome: [3, 4, 6], mini: [5, 4, 6], hack: [1, 2, 6], night: [0, 4, 6] }, TAROT = ['gared', 'max', 'sharlota'], GLOW = { 0: '#f2f4ff', 1: '#5abeff', 2: '#ff8038', 3: '#b48cff', 4: '#ff5260', 5: '#52d682', 6: '#ffce46' };
  const CASES = {
    pingvi: short('pingvi'),
    dome: short('dome'), mini: short('mini'), night: short('night'), hack: short('hack'),
  };

  // --- телевизор: каналы, помехи, звук голосов
  const stick = $('stick'), reel = $('reel'), still = $('still'), snow = $('snow'), vs = $('vs'); let pg = null, at = 0, times = 0, snowT = 0, glowT = 0, auto = false, late = false, turn = 0, shown = true, waitT = 0;
  const hush = q => { reel.muted = q; vs.setAttribute('aria-pressed', !q); };
  // если браузер не даёт включить звук сам, играем молча, а кнопка на экране включает
  const run = () => reel.play().catch(e => { if (e.name === 'AbortError' || e.name === 'NotSupportedError') return; if (reel.muted) reel.controls = true; else { hush(true); reel.play().catch(() => { reel.controls = true; }); } });
  const pic = k => k.endsWith('.jpg');
  function static_() { if (calm) return; const g = snow.getContext('2d'), I = g.createImageData(96, 54), t0 = performance.now(); snow.hidden = false; cancelAnimationFrame(snowT); const f = () => { for (let i = 0; i < I.data.length; i += 4) { const v = Math.random() * 210 | 0; I.data[i] = v; I.data[i + 1] = v; I.data[i + 2] = v + 24; I.data[i + 3] = 255; } g.putImageData(I, 0, 0); if (performance.now() - t0 < (cz === 'pingvi' ? 260 : 0) || !shown) snowT = requestAnimationFrame(f); else snow.hidden = true; }; f(); }
  // заставка и ролик из памяти включаются сразу. Не успели скачаться: на экране помехи, потом заставка и огоньки загрузки, а ролик идёт потоком; завис поток, качаем файл заново
  let free = () => { }, slowT = 0; const quiet = () => { free(); clearTimeout(waitT); clearTimeout(slowT); $('wait').hidden = true; reel.onloadeddata = reel.oncanplaythrough = reel.onerror = null; };
  function play(jpg, mp4) {
    const my = ++turn, start = u => { reel.src = u; if (calm) reel.controls = true; else run(); }, go = u => { if (my !== turn) return; quiet(); start(u); }, cover = u => { if (my === turn) { reel.poster = u; shown = true; } };
    quiet(); shown = !!Load.ready(jpg); if (shown) cover(Load.ready(jpg)); else { reel.removeAttribute('poster'); Load.now(jpg).then(cover); }
    if (Load.ready(mp4)) return go(Load.ready(mp4)); waitT = setTimeout(() => { $('wait').hidden = false; }, 300);
    const whole = () => { if (my !== turn) return; free(); reel.onloadeddata = reel.oncanplaythrough = reel.onerror = null; reel.pause(); reel.removeAttribute('src'); reel.load(); Load.now(mp4).then(go); };
    if (Load.part(mp4) > 2e5) return whole(); free = Load.clear(mp4); slowT = setTimeout(whole, 3500); reel.onerror = whole; reel.onloadeddata = () => { clearTimeout(waitT); clearTimeout(slowT); $('wait').hidden = true; }; reel.oncanplaythrough = () => free(); start(mp4);
  }
  function tune(i) {
    at = i; times = 0; late = false; const k = pg.clips[i], p = pic(k), [a, b] = pg.caps[i]; $('case').querySelectorAll('[data-ch]').forEach(e => e.setAttribute('aria-pressed', +e.dataset.ch === i)); tally(pg.score); $('osd').hidden = !a; $('osd').innerHTML = a ? (pg.clips.length > 1 ? `<i>${i + 1}</i>` : '') + `<span>${a}${b && (!pg.list || cz === 'night') ? `. ${b}` : ''}</span>` : '';
    still.hidden = !p; reel.hidden = p; const v = VOICED.test(k); vs.hidden = !v; if (p) { reel.pause(); still.src = 'media/' + k; still.className = k.startsWith('mg') ? 'fit' : ''; } else { hush(!v || !mem.snd); play(`media/${k}.jpg`, `media/${k}.mp4`); } if (cz === 'pingvi' || !p && !shown) static_();
  }
  // короткий ролик играет дважды, длинный один раз, потом уступает место следующему
  // подошли к автомату посреди ролика: первая часть доиграет и покажется ещё раз целиком
  reel.onended = () => { if (calm || !pg) return; if (late) { late = false; return run(); } if (++times < 2 && reel.duration < 10 && !auto || pg.clips.length < 2 && !auto) run(); else onward(); };
  // пока ничего не нажали, автомат сам показывает все три части и остаётся на результате
  function onward() { if (!pg) return; const K = CASES[cz].keys, n = K.indexOf(tab) + 1; if (auto && n < K.length) return go(K[n], 1, true); if (auto) { auto = false; return run(); } tune((at + 1) % pg.clips.length); }
  // рычаг и стрелки: следующая или прошлая часть кейса
  let leanT = 0; function lean(d, by) { auto = false; const K = CASES[cz].keys, e = by || (reds.hidden ? d < 0 ? bk : fw : (d < 0 ? reds : $('rr')).firstChild); stick.dataset.d = d < 0 ? 1 : 2; for (const q of $('case').querySelectorAll('[data-dn]')) delete q.dataset.dn; e.dataset.dn = 1; if (cz === 'night') Snd.lcd(1); clearTimeout(leanT); leanT = setTimeout(() => { stick.dataset.d = 0; delete e.dataset.dn; }, 190); if (cz === 'pingvi') Snd.zap(); go(K[(K.indexOf(goal ?? tab) + d + K.length) % K.length], d); }
  const bk = $('bk'), fw = $('fw'), reds = $('rl'); bk.onclick = () => lean(-1); fw.onclick = () => lean(1); for (const b of document.querySelectorAll('.reds button')) b.onclick = () => lean(+b.dataset.d, b);
  // результат: было и стало. Огоньки загораются по одному, число растёт вместе с ними
  let tallyT = 0; function tally(s) {
    const e = $('score'); cancelAnimationFrame(tallyT); e.hidden = !s; if (!s) return; const big = s.rows.length - 1, last = s.rows[big], from = big ? s.rows[0].n : 0, say = last.u || (n => n + '%'), gap = big ? 14 : 130; e.className = big ? '' : 'solo';
    e.innerHTML = `<p>${s.t}</p>` + s.rows.map((r, i) => `<b class="${i === big ? 'now' : ''}">${say(r.n)}</b><div><i${big ? '' : ` style="--n:${last.of < 11 ? last.of : last.of < 25 ? last.of / 2 : 20}"`}>${Array.from({ length: r.of }, (_, k) => `<u${k < r.lit ? ` class="lit" style="--d:${(i === big ? 700 : 250) + k * gap}ms"` : ''}></u>`).join('')}</i><small>${r.s}</small></div>`).join('');
    const n = e.querySelector('.now'), t0 = performance.now() + 700, len = last.lit * gap, step = () => { const k = Math.max(0, Math.min(1, (performance.now() - t0) / len)); n.textContent = say(Math.round(from + (last.n - from) * k)); if (k < 1) tallyT = requestAnimationFrame(step); }; if (!calm) step();
  }
  stick.onclick = e => { const r = stick.getBoundingClientRect(); lean(e.detail && e.clientX < r.left + r.width * .42 ? -1 : 1); };
  vs.onclick = () => { mem.snd = reel.muted; save(); Snd.on = mem.snd; $('snd').setAttribute('aria-pressed', mem.snd); hush(!mem.snd); if (!calm) run(); };
  // свет в комнате: средний цвет кадра
  const eye = document.createElement('canvas'), eg = (eye.width = 8, eye.height = 5, eye.getContext('2d', { willReadFrequently: true }));
  function shine() { const m = reel.hidden ? still : reel; try { eg.drawImage(m, 0, 0, 8, 5); const d = eg.getImageData(0, 0, 8, 5).data; let r = 0, g = 0, b = 0; for (let i = 0; i < 160; i += 4) { r += d[i] ** 2; g += d[i + 1] ** 2; b += d[i + 2] ** 2; } r = Math.sqrt(r / 40) / 255; g = Math.sqrt(g / 40) / 255; b = Math.sqrt(b / 40) / 255; const l = (r + g + b) / 3 || .01, k = (.3 + l) / l, s = c => Math.max(.02, (l + (c - l) * 1.7) * k); if (l > .02) Hall.light(s(r) ** 1.6, s(g) ** 1.6, s(b) ** 1.6); } catch { Hall.light(.4, .36, .5); clearInterval(glowT); } }

  // --- как автомат меняет одну часть кейса на другую. out: старая уходит в сторону d, через ms мс ставим новую, in: она приходит, enter: первое появление
  // «Маяк» включается, как автомат в розетку, хватайка увозит экран на клешне, в шатре смыкаются кулисы, «электроника» мягко сдвигает кадр, у компьютера окно сворачивается в свою программу и курсор открывает следующую
  let goal = null, swapT = 0, swapQ = 0, bootT = 0, P = 100; const move = (e, k, o) => (e.animate ? e : $(e)).animate(k, { fill: 'both', ...o }), halt = () => { clearTimeout(swapT); clearTimeout(swapQ); cancelAnimationFrame(bootT); goal = null; for (const e of ['pane', 'tube', 'mq', 'cur']) $(e).getAnimations().forEach(a => a.cancel()); $('boot').hidden = true; Hall.power(1, 1); };
  const carry = () => $('case').classList.contains('low') ? 'tube' : 'pane', far = d => `translateX(${d * 2.1 * P}px)`, later = (f, ms) => { swapT = setTimeout(f, ms); };
  // рабочий стол TulaHack: где лежит значок программы n, если считать от угла экрана
  const progs = [...document.querySelectorAll('#desk .prog')], spotOf = n => { const a = $('desk').getBoundingClientRect(), b = progs[n].firstChild.getBoundingClientRect(); return [b.left - a.left, b.top - a.top, b.width / a.width, b.height / a.height]; }, small = n => { const [x, y, w, h] = spotOf(n); return `translate(${x}px,${y}px) scale(${w},${h})`; };
  const pickProg = n => progs.forEach((e, i) => e.classList.toggle('on', i === n)), part = () => CASES.hack.keys.indexOf(goal ?? tab);
  const point = (a, b, ms, delay = 0) => { const at = n => { if (n < 0) return `translate(${1.3 * P}px,${1.02 * P}px)`; const [x, y, w] = spotOf(n); return `translate(${x + w * 1.6 * P * .56}px,${y + w * 1.6 * P * .52}px)`; }; move('cur', [{ transform: at(a) }, { transform: at(b) }], { duration: ms, delay, easing: 'cubic-bezier(.45,0,.2,1)' }); };
  const openProg = n => { pickProg(n); move(carry(), [{ transform: small(n), opacity: .35 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,.75,.3,1)' }); };
  // «Маяк»: темно, неон и вывеска мигают и загораются, по экрану бежит луч, маяк зажигается, и начинается игра
  const FLICK = [[260, .75], [330, .06], [420, .5], [470, .08], [560, .9], [610, .3], [680, 1]];
  function boot() {
    const e = $('boot'), t0 = performance.now(); e.querySelector('i').innerHTML = icon('pingvi'); e.querySelector('b').textContent = T.boot; e.hidden = false; let was = -1;
    const f = t => { const q = t - t0, n = FLICK.findLastIndex(a => q >= a[0]), v = n < 0 ? 0 : FLICK[n][1]; Hall.power(v, q > 760 ? 1 : 0); if (n !== was) { $('mq').animate([{ opacity: .12 + .88 * v }], { duration: 1, fill: 'forwards' }); if (n === 0 || n === 4) Snd.tube(); was = n; } if (q < 780) bootT = requestAnimationFrame(f); }; f(t0);
    later(() => { Snd.lamp(); later(() => { Snd.coin(); later(() => { e.hidden = true; static_(); }, 620); }, 480); }, 1000);
  }
  const SWAP = {
    pingvi: { enter: boot },
    mini: { ms: 330, out(d, q) { if (!q) Snd.claw(); move(carry(), [{ transform: 'none', easing: 'ease-in' }, { transform: far(-d) + ` rotate(${-d * 4}deg)` }], { duration: 330 }); }, in(d) { move(carry(), [{ transform: far(d) + ` rotate(${-d * 3}deg)`, easing: 'cubic-bezier(.15,.7,.3,1)' }, { transform: `rotate(${d * 2.2}deg)`, offset: .5, easing: 'ease-in-out' }, { transform: `rotate(${-d * 1.1}deg)`, offset: .7, easing: 'ease-in-out' }, { transform: `rotate(${d * .4}deg)`, offset: .86, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 900 }); },
      enter() { Snd.claw(); if (carry() === 'pane') move('pane', [{ transform: `translateY(${-(innerHeight + P * .2)}px)`, easing: 'cubic-bezier(.3,.1,.3,1)' }, { transform: `translateY(${.025 * P}px) rotate(1.2deg)`, offset: .62, easing: 'ease-in-out' }, { transform: `translateY(${-.008 * P}px) rotate(-.7deg)`, offset: .8, easing: 'ease-in-out' }, { transform: 'none' }], { duration: 1250, delay: 250 }); } },
    dome: { ms: 300, out(d, q) { if (!q) Snd.cloth(); drape(1, 270); }, in() { drape(0, 560); }, enter() { dk = 1; draw(1); drape(0, 1700, 650); swapT = setTimeout(() => { Snd.cloth(1.1); Snd.rings(); }, 650); } },
    night: { ms: 230, out(d) { move('pane', [{ transform: 'none', opacity: 1 }, { transform: `translateX(${-d * .16 * P}px)`, opacity: 0 }], { duration: 220, easing: 'ease-in' }); }, in(d) { move('pane', [{ transform: `translateX(${d * .2 * P}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.3,1)' }); },
      enter() { move('pane', [{ opacity: 0 }, { opacity: 1 }], { duration: 700, delay: 450, easing: 'ease-out' }); later(() => Snd.lcd(1), 450); } },
    hack: { ms: 700, out(d, q) { const a = CASES.hack.keys.indexOf(tab), b = part(); pickProg(a); if (!q) Snd.key(); move(carry(), [{ transform: 'none', opacity: 1 }, { opacity: 1, offset: .75 }, { transform: small(a), opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.5,0,.8,.4)' }); point(a, b, 300, 230); swapQ = setTimeout(() => { pickProg(part()); if (!q) Snd.key(); }, 560); }, in() { openProg(CASES.hack.keys.indexOf(tab)); },
      enter() { Snd.tube(); pickProg(-1); move('glass', [{ clipPath: 'inset(49.7% 0)', filter: 'brightness(5)' }, { clipPath: 'inset(49.3% 0)', filter: 'brightness(4)', offset: .4 }, { clipPath: 'inset(0)', filter: 'none' }], { duration: 420, delay: 260, fill: 'backwards' }); move(carry(), [{ opacity: 0 }, { opacity: 0 }], { duration: 1 }); point(-1, 0, 480, 760); later(() => { pickProg(0); Snd.key(); later(() => openProg(0), 160); }, 1300); } },
  };
  const mark = k => $('tabs').querySelectorAll('[role=tab]').forEach((b, i) => b.setAttribute('aria-selected', CASES[cz].keys[i] === k));
  function go(k, d, quiet) { const S = SWAP[cz], z = cz; mark(k); if (calm || !S?.out) { halt(); return kase(z, k); } if (goal !== null) { goal = k; return; } halt(); goal = k; S.out(d, quiet); swapT = setTimeout(() => { const g = goal; goal = null; if ($('case').hidden || cz !== z) return; kase(z, g); S.in(d); }, S.ms); }

  // --- кулисы: две половины бархата рисуются полосками, у каждой высоты своя ширина. dk: 1 закрыто, 0 раздвинуто и подхвачено шнуром
  const vel = new Image(); vel.src = 'tex/drape.png'; vel.onload = () => { if (cz === 'dome' && !$('case').hidden) draw(dk); }; let dk = 0, drapeT = 0, hem = [.2, .09, .15];
  function draw(k) {
    dk = k; const c = $('drape'), g = c.getContext('2d'), W = c.width, H = c.height, n = 64, ease = t => t * t * (3 - 2 * t); if (!W || !vel.naturalWidth) return; g.clearRect(0, 0, W, H); const hw = W / 2, u = c.u, tie = .6;
    for (let i = 0; i < n; i++) {
      const v = (i + .5) / n, open = v < tie ? hem[1] + (hem[0] - hem[1]) * (1 - ease(v / tie)) : hem[1] + (hem[2] - hem[1]) * ease((v - tie) / (1 - tie)), q = ease(Math.max(0, Math.min(1, k * 1.28 - (1 - v) * .28 * (1 - k)))), w = open * u + (hw * 1.03 - open * u) * q, y = Math.floor(i * H / n), h = Math.ceil(H / n) + 1;
      for (const s of [1, -1]) { g.save(); if (s < 0) { g.translate(W, 0); g.scale(-1, 1); } g.fillStyle = '#0006'; g.fillRect(0, y, w + .022 * u, h); g.drawImage(vel, 0, i * 400 / n, 280, 400 / n, 0, y, w, h); g.restore(); }
    }
    if (k < .5) for (const s of [1, -1]) {   // шнур с кистью
      g.save(); if (s < 0) { g.translate(W, 0); g.scale(-1, 1); } g.globalAlpha = 1 - k * 2; g.lineCap = 'round'; const y = tie * H, w = hem[1] * u, line = () => { g.beginPath(); g.moveTo(0, y - .035 * u); g.quadraticCurveTo(w * .55, y + .03 * u, w * 1.02, y - .012 * u); };
      for (const [c2, l] of [['#5c2f0c', .026], ['#d8982f', .018], ['#ffe08a', .006]]) { g.strokeStyle = c2; g.lineWidth = l * u; line(); g.stroke(); } const x = w * .42, h = .085 * u; g.fillStyle = '#d8982f'; g.beginPath(); g.arc(x, y + .018 * u, .013 * u, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - .007 * u, y + .026 * u); g.lineTo(x + .007 * u, y + .026 * u); g.lineTo(x + .016 * u, y + h); g.lineTo(x - .016 * u, y + h); g.fill(); g.strokeStyle = '#8a5416'; g.lineWidth = Math.max(1, .003 * u); for (const q of [-.5, 0, .5]) { g.beginPath(); g.moveTo(x + q * .008 * u, y + .034 * u); g.lineTo(x + q * .022 * u, y + h); g.stroke(); } g.restore();
    }
  }
  function drape(to, ms, delay = 0) { cancelAnimationFrame(drapeT); const from = dk, t0 = performance.now() + delay, f = t => { const q = Math.max(0, Math.min(1, (t - t0) / ms)); draw(from + (to - from) * (to ? 1 - (1 - q) ** 2 : q < .5 ? 2 * q * q : 1 - (2 - 2 * q) ** 2 / 2)); if (q < 1 && !$('case').hidden) drapeT = requestAnimationFrame(f); }; drapeT = requestAnimationFrame(f); }

  // --- расстановка: всё считается от экрана телевизора, p — пикселей в одной единице сцены (экран 1,6 на 0,9)
  function fit() {
    const C = $('case'); if (C.hidden) return; const W = innerWidth, H = innerHeight, tall = narrow(), n = CASES[cz].keys.length, set = (e, o) => { for (const k in o) $(e).style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; }, N = $('page'); if (CASES[cz].cab) return fitCab(W, H, tall, set); $('tabs').style.gridAutoRows = ''; C.className = tall ? 'tall' : 'wide'; $('tabs').className = n > 5 ? 'many' : ''; let p, x, y;
    if (tall) {
      p = Math.min((W - 10) / 1.76, H / 3); const top = H < 700 ? .26 : .36; x = W / 2 - .8 * p; y = (top + .08) * p; const w = Math.min(W - 16, 2.3 * p); C.style.setProperty('--p', p + 'px');
      const cols = n > 5 ? 4 : n > 3 ? 3 : n, rows = Math.ceil(n / cols), sh = y + 1.24 * p; set('tabs', { left: (W - w) / 2, top: sh + (rows > 1 ? .035 : .09) * p, width: w, height: (rows > 1 ? .52 : .32) * p, gridTemplateColumns: `repeat(${cols},minmax(0,${.8 * p}px))` });
      set('keys', { left: x + .02 * p, top: y + .955 * p, width: 1.04 * p, height: .21 * p }); N.style.fontSize = Math.min(18, Math.max(15, W / 25)) + 'px'; set('page', { left: 10, top: y + 1.89 * p, width: W - 20, maxHeight: 'none' });
    } else {
      const low = H < 561, hh = low ? 1.62 : 1.76, m = Math.max(8, W * .016), nw0 = Math.max(236, Math.min(350, W * .24)); p = Math.min(H / hh, (W - nw0 - 2 * m) / 2.08); const nw = Math.min(low ? 420 : Math.max(390, W * .24), W - 2 * m - 2.08 * p), gx = (W - 2.08 * p - nw) / 2; x = gx + .08 * p; y = (H - hh * p) * .5 + (low ? .26 : .38) * p; C.style.setProperty('--p', p + 'px');
      const w = Math.min(2.08 * p + nw, n * .68 * p); set('tabs', { left: gx, top: y + 1.075 * p, width: w, height: .2 * p, gridTemplateColumns: `repeat(${n},minmax(0,1fr))` }); set('keys', { left: x + 1.645 * p, top: y + .01 * p, width: .19 * p, height: 'auto' });
      const top = Math.max(62, y - .2 * p), max = y + 1.02 * p - top; set('page', { left: gx + 2.08 * p, top, width: nw, maxHeight: max }); let f = Math.min(23, Math.max(15, nw / 21)); do N.style.fontSize = f + 'px'; while (N.scrollHeight > max && (f -= .5) >= 13.5);
    }
    set('tube', { left: x, top: y, width: 1.6 * p, height: .9 * p }); Hall.room(cz, tall ? 'tall' : 'wide'); C.at = [x, y, p]; Hall.frame(x, y - C.scrollTop, p);
  }
  // автомат: ролик 1,6 на 0,9, под ним на том же экране текст, ниже пульт. Числа в единицах сцены, те же, что в blender/cab.py и cab2.py
  // wide и tall: сколько места корпусу над экраном, под ним и в ширину; short: над экраном на невысоком ноутбуке; mq: вывеска (середина над экраном, высота, ширина названия); seat: пульт (отступ от экрана, высота, колонки)
  const each = (n, w) => [n, w], BODY = {
    pingvi: { wide: [.19, .31, 2.02], tall: [.22, .75, 1.76], short: .06, mq: [[.118, .12, 1.52], [.168, .17, 1.52]], seat: [[.05, .235, each(4, .37)], [.05, .59, each(4, .41)]] },
    mini: { wide: [.33, .335, 2.5], tall: [.43, .75, 1.76], short: .17, mq: [[.263, .1, 1.2], [.338, .14, 1.17]], seat: [[.08, .208, each(4, .37)], [.15, .54, each(4, .41)]] },
    dome: { wide: [.36, .335, 2.4], tall: [.43, .75, 1.76], short: .2, mq: [[.132, .12, 1.08], [.171, .16, 1.4]], seat: [[.04, .245, [5, 1.8, '1fr 1fr 1fr 1fr 1fr']], [.07, .62, [5, 1.74, '60fr 52fr 68fr 80fr 62fr']]] },
    night: { wide: [.3, .3, 2.62], tall: [.27, .78, 1.76], short: .215, mq: [[.117, .13, 1.6], [.117, .15, 1.62]], seat: [[.076, .186, each(3, .42)], [.108, .252, each(3, .53)]] },
    hack: { bar: .07, wide: [.13, .385, 2.15], tall: [.32, .75, 1.76], short: .1, mq: [[0, 0, 1], [.203, .16, 1.17]], seat: [[.2, .165, [5, 1.9, '1fr 1.5fr 1.5fr 1.5fr 1fr']], [.225, .5, [6, 1.66, 'repeat(6,1fr)']]] },
  };
  function fitCab(W, H, tall, set) {
    const C = $('case'), N = $('page'), z = cz, B = BODY[z], low = !tall && H < 561, short = !tall && !low && H < 700, bar = B.bar || 0, scr = .9 + bar, hud = tall ? .95 : .25, [t0, d0, w0] = tall ? B.tall : B.wide, deck = low ? .12 : d0, top = low ? .06 : short ? B.short : t0, all = scr + hud + deck, p = Math.min(H / (all + top), W / (low ? 3.02 : w0), low ? (W - Math.max(14, W * .04) - 254) / 1.74 : 1e4), free = W - Math.max(14, W * .04) - 1.74 * p - 14; C.className = 'cab ' + (tall ? 'tall' : low ? 'wide low' : 'wide') + (low && free < 330 ? ' slim' : '') + (low && free < 290 ? ' tiny' : ''); $('tabs').className = '';
    const spare = Math.max(0, H - (all + top) * p), x = low ? Math.max(14, W * .04) : W / 2 - .8 * p, y = top * p + (low ? 0 : spare * (tall ? .9 : .5)), cx = x + .8 * p, by = y + (scr + hud) * p, R = x + 1.74 * p, two = z !== 'pingvi' && z !== 'mini', box = Hall.box(z, view(z));
    C.style.setProperty('--p', p + 'px'); P = p;
    // пульт: рычаг и кнопки. У «электроники» красные кнопки стоят отдельно по бокам, на телефоне под экраном
    const [st, sh, [cols, cw, tpl]] = B.seat[+tall], own = tpl ? cw : cols * cw, T = $('tabs'), side = z === 'night' && !low, four = side && !tall;
    set('tabs', low ? { left: R, top: H - 104, width: W - R - 14, height: 96, gridTemplateColumns: z === 'hack' ? free < 330 ? 'repeat(6,minmax(0,1fr))' : '38fr 52fr 72fr 82fr 38fr' : two ? free < 290 ? '40fr 36fr 58fr 65fr 40fr' : '52fr 46fr 66fr 78fr 60fr' : free < 290 ? '48fr 38fr 58fr 64fr' : 'repeat(4,minmax(0,1fr))' } : { left: cx - own / 2 * p, top: by + st * p, width: own * p, height: sh * p, gridTemplateColumns: tpl || `repeat(${cols},${cw * p}px)` });
    stick.hidden = two; bk.hidden = fw.hidden = !two || four; reds.hidden = $('rr').hidden = !four; if (!two) { if (T.firstChild !== stick) T.prepend(stick); } else if (side) { if (bk.parentNode !== C) C.append(bk, fw); } else if (T.firstChild !== bk || T.lastChild !== fw) { T.prepend(bk); T.append(fw); }
    if (side) { const d = tall ? { top: by + .43 * p, width: .62 * p, height: .305 * p } : { top: y + (scr + hud - 1.005) * p, width: .3 * p, height: .915 * p }, m = tall ? .715 : 1.189; set(four ? 'rl' : 'bk', { left: cx - m * p, ...d }); set(four ? 'rr' : 'fw', { left: cx + m * p - d.width, ...d }); } else for (const e of ['bk', 'fw']) set(e, { left: '', top: '', width: '', height: '' });
    // название на вывеске: длинное уменьшаем, чтобы не залезало на рисунок
    const [mc, mh, mw] = B.mq[+tall], mq = $('mq'); mq.hidden = !mh && !low; const my = low ? y + scr * p : y - (mc + mh / 2) * p, mhh = (low ? hud : mh) * p; let ml = x, fitW = (low ? 1.52 : mw) * p, mww = 1.6 * p; if (tall && my < 58 && cx + mw / 2 * p > W - 60) { ml = cx - mw / 2 * p; mww = fitW = W - 60 - ml; } /* невысокий телефон: крестик в углу, название левее него */ set('mq', { left: ml, top: my, width: mww, height: mhh }); mq.style.fontSize = ''; const rg = document.createRange(); rg.selectNodeContents(mq); const tw = rg.getBoundingClientRect().width; if (tw > fitW) mq.style.fontSize = parseFloat(getComputedStyle(mq).fontSize) * fitW / tw + 'px';
    set('keys', { left: 'auto', top: y + scr * p, width: 'auto', height: 'auto' }); $('keys').style.right = W - x - 1.6 * p + 'px';
    if (low) set('page', { left: R, top: 8, width: W - R - 14, maxHeight: H - 120 }); else set('page', { left: x, top: y + scr * p, width: 1.6 * p, maxHeight: hud * p }); N.style.height = low ? H - 120 + 'px' : hud * p + 'px';
    let f = Math.min(28, Math.max(15, p * (tall ? .084 : low ? .062 : .041))); do N.style.fontSize = f + 'px'; while (N.scrollHeight > N.clientHeight + 1 && (f -= .5) >= (low ? 12 : 13));
    set('tube', { left: x, top: y, width: 1.6 * p, height: scr * p });
    // слои корпуса: клешня с рамкой, кулисы, стекло «электроники», рабочий стол и то, что стоит перед экраном
    const sc = { left: x, top: y, width: 1.6 * p, height: (low ? scr : scr + hud) * p }, [X0, X1, Z0, Z1, A] = box, hd = tall ? .85 : 1.0; const own0 = z === 'hack'; $('pane').style.transformOrigin = own0 ? `${x}px ${y}px` : `${cx}px ${y - .15 * p}px`; $('tube').style.transformOrigin = own0 ? '0 0' : `50% ${-.15 * p}px`; set('boot', sc); set('desk', sc);
    set('rim', { left: x - .026 * p, top: y - .03 * p, width: 1.652 * p, height: sc.height + .056 * p }); set('claw', { left: cx - .2 * p, top: y - (tall ? .195 : .172) * p, width: .4 * p, height: .24 * p });
    $('glass').style.clipPath = z === 'mini' && !low ? `inset(${Math.max(0, y - (tall ? .222 : .166) * p)}px ${Math.max(0, W - cx - (tall ? .885 : 1.155) * p)}px ${Math.max(0, H - by - .1 * p)}px ${Math.max(0, cx - (tall ? .885 : 1.155) * p)}px)` : z === 'night' && !low ? `inset(${y}px ${W - x - 1.6 * p}px ${H - by}px ${x}px)` : '';
    if (z === 'dome') { const e = $('drape'), q = low ? { left: x, top: y, width: 1.6 * p, height: .9 * p } : { left: cx - hd * p, top: y - .06 * p, width: 2 * hd * p, height: (scr + hud + .085) * p }, r = Math.min(2, devicePixelRatio || 1) * .75; set('drape', q); const w = Math.round(q.width * r), h = Math.round(q.height * r); if (e.width !== w || e.height !== h) { e.width = w; e.height = h; } e.u = p * r; hem = low ? [.07, .02, .03] : tall ? [.15, .045, .075] : [.27, .13, .19]; draw(dk); }
    set('front', { left: x + (X0 + .8) * p, top: y - (Z1 - A) * p, width: (X1 - X0) * p, height: (Z1 - Z0) * p }); const [src] = Hall.front(z, view(z)), fr = $('front'); fr.style.clipPath = low ? `inset(0 ${(X1 - X0) * p - (R - 8 - x - (X0 + .8) * p)}px 0 0)` : ''; if (fr.dataset.s !== (src || '')) { fr.dataset.s = src || ''; fr.hidden = true; if (src) Load.now(src).then(u => { if (fr.dataset.s === src) { fr.src = u; fr.hidden = false; } }); }
    Hall.room(cz, view(cz)); C.at = [x, y, p]; Hall.frame(x, y, p);
  }
  addEventListener('resize', () => { fit(); lowAt(); }); $('case').addEventListener('scroll', () => { const [x, y, p] = $('case').at; Hall.frame(x, y - $('case').scrollTop, p); }, { passive: true }); document.fonts?.ready.then(fit);
  // русские и английские буквы лежат в разных файлах и грузятся, когда впервые понадобятся: берём сразу все и подгоняем вывеску ещё раз
  document.fonts?.addEventListener('loadingdone', fit); for (const f of document.fonts || []) f.load().catch(() => {});

  function kase(z, k) {
    const C = CASES[z], can = n => mem.won[z] || C.opened(n); cz = z; tab = k; pg = C.page(k); const many = pg.clips.length > 1; $('case').dataset.z = z; const live = $('live'); live.hidden = !(live.href = LIVE[z] || '') || !LIVE[z]; live.firstElementChild.textContent = T.live; $('mq').textContent = T.zones[z][0]; $('again').hidden = !(GAMES.includes(z) && document.body.dataset.mode === 'hall');
    const T_ = $('tabs'), sig = z + mem.lang; if (T_.dataset.sig !== sig) { T_.dataset.sig = sig; $('case').append(stick, bk, fw); T_.replaceChildren(...C.keys.map((n, i) => { const b = document.createElement('button'); b.role = 'tab'; b.style.setProperty('--i', KEYS[z][i]); b.style.setProperty('--n', i); b.style.setProperty('--g', GLOW[KEYS[z][i]]); b.innerHTML = `${z === 'hack' ? `<i class="pi" style="--k:${i}"></i>` : z === 'dome' ? `<i class="tar"><u></u><u style="background-image:url(tex/tarot_${TAROT[i]}.png)"></u></i>` : ''}<span>${C.label(n)}</span>`; b.onclick = () => { if (n === (goal ?? tab)) return; auto = false; if (z === 'pingvi') Snd.coin(); go(n, n > (goal ?? tab) ? 1 : -1); }; return b; })); stick.lastElementChild.textContent = fw.children[1].textContent = T.next; bk.children[1].textContent = T.prev; for (const [e, w] of [[reds, T.prev], [$('rr'), T.next]]) { e.children[1].textContent = w; for (const b of e.querySelectorAll('button')) b.setAttribute('aria-label', w); } progs.forEach((e, i) => { e.style.setProperty('--k', i); e.lastChild.textContent = T.files[i]; }); } mark(k); const kn = C.keys.indexOf(k); $('win').style.setProperty('--k', kn); $('win').children[2].textContent = T.files[kn];
    const ch = (i, h, l) => `<button data-ch="${i}"${l ? ` aria-label="${l}"` : ''}>${h}</button>`; $('keys').innerHTML = many ? pg.clips.map((_, i) => ch(i, i + 1, pg.caps[i][0])).join('') : '';
    const lead = C.cab && pg.kind; $('page').innerHTML = `${lead ? `<div class="top"><h3 id="ct">${pg.h}</h3><span>${lead}</span></div>` : `<h3 id="ct">${pg.h}</h3>`}${pg.kind && !C.cab ? `<p class="kind">${pg.kind}</p>` : ''}${pg.p ? `<p>${pg.p}</p>` : ''}${pg.html || ''}${pg.list ? `<div class="guide">${pg.caps.map(([a, b], i) => ch(i, `<i>${i + 1}</i><span><b>${a}</b>${b || ''}</span>`)).join('')}</div>` : ''}`; $('page').scrollTop = 0;
    $('case').querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { auto = false; Snd.zap(); tune(+b.dataset.ch); }); $('case').scrollTop = 0; fit(); tune(0);
  }
  const under = v => { for (const e of document.querySelectorAll('header,#dock,#game,#dome')) e.inert = v; document.body.classList.toggle('tv', v); };
  function show(z, k) { halt(); if ($('case').hidden) back = document.activeElement; $('case').hidden = false; under(true); Snd.hush(true); if (!CASES[z].cab) Snd.tape(); auto = !!CASES[z].cab && !calm; kase(z, k); if (CASES[z].cab && matchMedia('(pointer:coarse)').matches) setTimeout(() => { Hall.warm(z, 'cabw'); Hall.warm(z, 'cabt'); }, 1500); if (CASES[z].cab && !calm && reel.src.startsWith('blob:')) try { reel.currentTime = Hall.films[z].currentTime; late = reel.currentTime > 2; } catch { } if (!calm) SWAP[z]?.enter(); clearInterval(glowT); glowT = setInterval(shine, 120); $('cx').focus({ preventScroll: true }); }
  const shut = () => { if (!$('case').hidden) { halt(); cancelAnimationFrame(drapeT); dk = 0; $('case').hidden = true; pg = null; turn++; shown = true; quiet(); reel.pause(); reel.removeAttribute('src'); reel.load(); clearInterval(glowT); cancelAnimationFrame(tallyT); Hall.room(null); Snd.hush(false); under(false); $('tk').classList.remove('torn'); if (CASES[cz].cab) mode('hall'); dock(); } $('card').hidden = true; back?.focus?.({ preventScroll: true }); };
  function act() { const k = id(); if (GAMES.includes(k) && !mem.won[k]) return begin(); Snd.coin(); if (!CASES[k].cab) return show(k, CASES[k].keys[0]); if (document.body.dataset.mode !== 'hall') return; $('tk').classList.add('torn'); Snd.rip(); mem.seen[k] = true; save(); mode('game'); Hall.warm(k, view(k)); setTimeout(() => { if (document.body.dataset.mode === 'game') show(k, CASES[k].keys[0]); }, calm ? 0 : 950); }
  const start = () => { if (!ready) return; Snd.init(); Snd.coin(); Snd.rip(); $('title').classList.add('gone'); setTimeout(() => $('title').hidden = true, calm ? 0 : 760); mode('hall'); $('play').focus({ preventScroll: true }); };
  $('start').onclick = start; $('play').onclick = act; $('again').onclick = () => { shut(); begin(); }; $('prev').onclick = () => pick(Hall.sel - 1); $('next').onclick = () => pick(Hall.sel + 1); $('quit').onclick = $('dquit').onclick = leave; $('dcase').onclick = () => { leave(); dock(); show('pingvi', 'story'); Hall.joy(); }; $('bonus').onclick = () => Game.state?.bonus ? show('pingvi', 'editor') : Game.light(); $('cx').onclick = $('wx').onclick = $('kx').onclick = shut;
  addEventListener('gesturestart', e => e.preventDefault()); // щипок на айфоне
  $('talk').onclick = () => { back = $('talk'); $('card').hidden = false; $('kx').focus(); }; $('card').addEventListener('pointerdown', e => { if (e.target.id === 'card') shut(); });
  $('snd').onclick = () => { mem.snd = !mem.snd; save(); Snd.init(); words(); }; $('lang').onclick = () => { mem.lang = mem.lang === 'ru' ? 'en' : 'ru'; Snd.move(); save(); words(); };
  // резюме: где браузер умеет, PDF открывается новой вкладкой. claude.ai вкладку с файлом не даёт, часть телефонов вместо показа скачивает: там показываем листы поверх зала
  let saver = null, cvBack = null; const inpage = !!window.claude || navigator.pdfViewerEnabled === false; try { window.claude?.use?.('downloads').then(d => { saver = d; $('cvs').hidden = !d; }, () => { }); } catch { } if (window.claude) $('cvs').hidden = true;
  const cvZoom = on => { $('cv').classList.toggle('zoomed', on); $('cvz').textContent = on ? '−' : '+'; }, cvOff = () => { $('cv').hidden = true; $('leaf').replaceChildren(); cvBack?.focus?.({ preventScroll: true }); };
  async function cvOn(a) {
    const l = mem.lang.toUpperCase(); let P; try { P = (await (await fetch('cv/pages.json')).json())[l]; } catch { return false; }
    $('cvs').href = a.href; cvBack = a; cvZoom(false); $('leaf').replaceChildren(...P.map((p, i) => {
      const d = document.createElement('div'), m = new Image(); d.style.aspectRatio = `${p.w}/${p.h}`; m.src = `cv/${l}-${i + 1}.webp`; m.alt = `${T.name}, ${T.role}, ${i + 1}/${P.length}`; d.append(m);
      for (const [x, y, w, h, u] of p.links) { const k = document.createElement('a'); k.href = u; k.target = '_blank'; k.rel = 'noopener'; k.setAttribute('aria-label', u.replace(/^(mailto:|https:\/\/)/, '')); k.style.cssText = `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${h * 100}%`; d.append(k); } return d; }));
    $('cv').hidden = false; $('cv').scrollTo(0, 0); $('vx').focus({ preventScroll: true }); return true;
  }
  document.querySelectorAll('[data-cv]').forEach(a => a.addEventListener('click', e => { if (!inpage) return; e.preventDefault(); cvOn(a); }));
  $('cvs').addEventListener('click', async e => { if (!saver) return; e.preventDefault(); try { await saver.save({ filename: mem.lang === 'ru' ? 'Дарья Гензе, геймдизайнер.pdf' : 'Daria Genze, Game Designer.pdf', data: await (await fetch($('cvs').href)).blob() }); } catch { } });
  $('vx').onclick = cvOff; $('cvz').onclick = () => cvZoom(!$('cv').classList.contains('zoomed')); $('cv').addEventListener('click', e => { if (e.target.id === 'cv' || e.target.id === 'leaf') cvOff(); });
  Hall.onPick = (w, i) => { if (w === 'move') pick(Hall.sel + i); else if (i === Hall.sel) act(); else pick(i); }; Hall.onStep = () => Snd.step();
  // рамку фокуса показываем, только когда ходят по кнопкам клавишей Tab
  const root = document.documentElement; addEventListener('pointerdown', () => { root.dataset.ptr = ''; }, true); addEventListener('keydown', e => { if (e.key === 'Tab') delete root.dataset.ptr; }, true);
  addEventListener('keydown', e => { const m = document.body.dataset.mode; if (!$('cv').hidden) { if (e.key === 'Escape') cvOff(); return; } if (e.key === 'Escape') { if (!$('case').hidden || !$('card').hidden) shut(); else if (m === 'game') leave(); return; } if (!$('case').hidden && $('card').hidden && CASES[cz].cab) { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && !e.target.closest('video')) lean(d); return; } if (!$('case').hidden && $('card').hidden) { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], B = [...$('tabs').children].filter(b => !b.disabled); if (d && !e.target.closest('video')) B[(B.findIndex(b => b.getAttribute('aria-selected') === 'true') + d + B.length) % B.length].click(); return; } if (!$('card').hidden) return; if (m === 'title' && (e.key === 'Enter' || e.key === ' ') && !e.target.closest('button')) start(); if (m === 'hall') { if (e.key === 'ArrowLeft') pick(Hall.sel - 1); if (e.key === 'ArrowRight') pick(Hall.sel + 1); } });
  words();
  Hall.load(n => $('load').textContent = Math.round(n / 1024) + (mem.lang === 'ru' ? ' КБ' : ' KB')).then(() => { ready = true; $('load').textContent = ''; $('start').disabled = false; const shoot = () => { for (const m of ['idle', 'yawn', 'joy']) { faces[m] = document.createElement('canvas'); faces[m].width = faces[m].height = 96; Hall.portrait(faces[m], m); } }; shoot();
    // видеокарта сбросилась и вернулась: сцену three.js поднимет сам, портреты переснимаем
    $('hall').addEventListener('webglcontextrestored', () => setTimeout(() => { shoot(); mood('idle'); }, 60)); mode('title'); words(); }).catch(e => { console.error(e); $('load').textContent = mem.lang === 'ru' ? 'Не получилось открыть 3D-зал. Пока можно посмотреть ' : 'The 3D hall could not start. Meanwhile, here is '; const a = document.createElement('a'); a.href = `cv/Daria_Genze_Game_Designer_${mem.lang.toUpperCase()}.pdf`; a.target = '_blank'; a.rel = 'noopener'; a.textContent = mem.lang === 'ru' ? 'резюме' : 'my CV'; $('load').append(a); });
}
