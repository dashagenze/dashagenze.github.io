// Загрузка файлов. Картинки автоматов, заставки и ролики скачиваются заранее, пока человек ходит по залу, и потом берутся из памяти.
// Если сеть замолчала на 4–5 секунд, запрос обрывается и повторяется: на плохом интернете отдельные запросы зависают навсегда
const Load = (() => {
  const got = {}, wait = {}; let queue = [], busy = 0, hot = 0;
  async function get(u, stop, tell, n = 0) {
    const c = new AbortController(), off = () => c.abort(); stop?.addEventListener('abort', off); const max = 4500 + n * 2500; let t = setTimeout(off, max);
    try {
      const r = await fetch(u, { signal: c.signal }); if (!r.ok) throw Object.assign(Error(u + ' ' + r.status), { gone: r.status === 404 }); const rd = r.body.getReader(), parts = []; let sum = 0;
      for (; ;) { clearTimeout(t); t = setTimeout(off, max); const { done, value } = await rd.read(); if (done) break; parts.push(value); sum += value.length; tell?.(sum); }
      return new Blob(parts, { type: r.headers.get('content-type') || '' });
    } catch (e) { if (stop?.aborted || e.gone || n > 4) throw e; } finally { clearTimeout(t); stop?.removeEventListener('abort', off); }
    await new Promise(r => setTimeout(r, 300 * (n + 1))); return get(u, stop, tell, n + 1);
  }
  // качает файл целиком и отдаёт адрес из памяти; если не вышло, отдаёт обычный адрес
  function pull(u, back) {
    if (wait[u]) return wait[u].p; const stop = new AbortController(), w = wait[u] = { stop, back };
    return w.p = get(u, stop.signal, n => { w.sum = n; }).then(b => got[u] = URL.createObjectURL(b)).catch(() => { if (wait[u] === w) delete wait[u]; return u; });
  }
  function step() { while (!hot && busy < 3 && queue.length) { const u = queue.shift(); if (wait[u]) continue; busy++; pull(u, true).finally(() => { busy--; step(); }); } }
  // фоновые загрузки уступают дорогу, прерванные вернутся в начало очереди
  const yield_ = but => { for (const k in wait) if (wait[k].back && !got[k] && k !== but) { const w = wait[k]; delete wait[k]; queue.unshift(k); w.stop.abort(); } };
  return {
    ready: u => got[u], file: (u, tell) => get(u, null, tell),
    // нужно прямо сейчас
    now(u) {
      if (got[u]) return Promise.resolve(got[u]);
      if (wait[u]) wait[u].back = false; yield_();
      hot++; return pull(u).finally(() => { hot--; step(); });
    },
    part: u => wait[u]?.sum || 0,
    // ролик пойдёт потоком: пока он набирает запас, остальное ждёт. Отдаёт функцию «можно продолжать»
    clear(u) { yield_(); queue = queue.filter(k => k !== u); hot++; let on = true; return () => { if (on) { on = false; hot--; step(); } }; },
    // список на потом, самое нужное в начале
    plan(list) { queue = list.filter(u => !wait[u]); step(); },
  };
})();
