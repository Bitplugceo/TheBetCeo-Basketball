/* PART of new-worker.js. */
async function pushWatchTick(env, cfg) {
  const st = await pushLoad(env); const watch = st.watch && typeof st.watch === "object" ? st.watch : {};
  const now = Date.now(), keys = Object.keys(watch); if (!keys.length) return { watch: 0 };
  const byEv = new Map(), gone = [], seen = [], ended = [], late = [];
  keys.forEach((k) => {
    const w = watch[k]; if (!w) return;
    if (now - w.t > (w.late ? PUSH_LATE_GIVE_UP_MS : PUSH_GIVE_UP_MS)) { gone.push(k); return; }
    if (w.t + cfg.endAfterMs > now || (w.chk && now - w.chk < (w.late ? PUSH_LATE_RECHECK_MS : PUSH_RECHECK_MS))) return;
    if (!byEv.has(w.ev)) byEv.set(w.ev, []); byEv.get(w.ev).push(k);
  });
  const evs = Array.from(byEv.keys()).sort((a, b) => (watch[byEv.get(a)[0]].chk || 0) - (watch[byEv.get(b)[0]].chk || 0)).slice(0, PUSH_SR_PER_TICK);
  const items = [];
  for (const ev of evs) {
    const m = await pushSrFinal(ev);
    for (const k of byEv.get(ev)) { seen.push(k); const v = m ? pushVerdict(watch[k], m) : null, now_ = String(m && m.status && m.status.name || ""); if (!v && /suspend|delay|interrupt/i.test(now_)) late.push(k); if (v) { items.push(v); ended.push(k); } else if (/postpon/i.test(String(m && m.status && m.status.name || ""))) late.push(k); }
  }
  let left = keys.length, mine = items;
  if (evs.length || gone.length) await pushChange(env, (x) => {
    const list = x.watch || {}, over = x.done || {};
    /* two looks at the same moment: a game is told by the one that takes it off the list */
    mine = items.filter((_v, i) => list[ended[i]]);
    gone.forEach((k) => { delete list[k]; }); seen.forEach((k) => { if (list[k]) list[k].chk = now; }); late.forEach((k) => { if (list[k]) list[k].late = 1; }); ended.forEach((k) => { delete list[k]; over[k] = now; });
    Object.keys(over).forEach((k) => { if (now - over[k] > 4 * 864e5) delete over[k]; });
    x.watch = list; x.done = over; x.watchTickAt = now; left = Object.keys(list).length;
  });
  /* a message that reached nobody is tried again at the next look */
  if (mine.length) {
    const who = (st.subs || []).filter((s) => s && !s.off), groups = new Map(), again = [];
    ended.forEach((k, i) => { if (mine.indexOf(items[i]) < 0) return; const had = Array.isArray(watch[k].sentTo) ? watch[k].sentTo : [], id = had.slice().sort().join("\n"); if (!groups.has(id)) groups.set(id, { had, items: [], keys: [] }); const g = groups.get(id); g.items.push(items[i]); g.keys.push(k); });
    for (const g of groups.values()) {
      const left_ = who.filter((s) => g.had.indexOf(s.endpoint) < 0); if (!left_.length) continue;
      let r = null; try { r = await pushSendAll(env, st, cfg, pushSettledMessage(cfg, g.items), true, new Set(g.had)); } catch (_e) {}
      const done = left_.filter((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent >= left_.length ? 200 : 0; return c >= 200 && c < 300 || c === 404 || c === 410; }).map((s) => s.endpoint); /* a dead address alone is no phone that has it: the message waits for the new one */
      if (!g.had.length && !left_.some((s) => { const c = r && r.by ? r.by.get(s.endpoint) : r && r.sent ? 200 : 0; return c >= 200 && c < 300; })) done.length = 0;
      if (done.length < left_.length) g.keys.forEach((k) => again.push([k, g.had.concat(done)]));
    }
    if (!(st.subs || []).length) ended.forEach((k, i) => { if (mine.indexOf(items[i]) >= 0) again.push([k, []]); });
    if (again.length) { await pushChange(env, (x) => { x.watch = x.watch || {}; x.done = x.done || {}; again.forEach(([k, sentTo]) => { if (!x.watch[k]) x.watch[k] = Object.assign({}, watch[k], { chk: now, sentTo }); delete x.done[k]; }); left = Object.keys(x.watch).length; }); return { watch: left, read: evs.length, pushed: mine.length - again.length }; }
  }
  return { watch: left, read: evs.length, pushed: mine.length };
}
