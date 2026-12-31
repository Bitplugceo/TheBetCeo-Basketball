/* PART of new-worker.js. Inside SportyBetGate, piece 3 of 3. */
  async settleFetchStep(st, now0, cfg) {
    const bucket = this.env.BRAIN_BUCKET;
    const prefixS = LEARN_V1_PREFIX + cfg.userKey + "/settle/";
    let fetched = 0, looked = 0;
    const seenThisTick = new Set();
    /* games that need no question any more go fast, but not without end in one turn */
    while (fetched < SB_SETTLE_MAX_EVENTS_PER_TICK && looked < 40 && Array.isArray(st.queue) && st.queue.length) {
      looked++;
      const ready = st.queue.findIndex(function (x) { return !x || !x.i || !(Number(x.n) > now0); });
      if (ready < 0) break;
      if (ready > 0) st.queue.unshift(st.queue.splice(ready, 1)[0]);
      const q = st.queue[0];
      if (!q || !q.i) { st.queue.shift(); continue; }
      if (seenThisTick.has(String(q.i))) break;
      seenThisTick.add(String(q.i));
      if ((Number(q.a) || 0) >= SB_SETTLE_ATTEMPT_MAX) {
        st.counts.gaveUp = (Number(st.counts.gaveUp) || 0) + 1;
        if (!st.dead || typeof st.dead !== "object") st.dead = {};
        st.dead[String(q.i)] = now0 + SB_SETTLE_DEAD_COOLDOWN_MS;
        st.queue.shift(); continue;
      }
      try {
        const existing = await bucket.get(prefixS + q.i);
        /* only a result that can be read and is of this game counts */
        let there = null; if (existing) { try { there = JSON.parse(await existing.text()); } catch (_eOld) { there = null; } }
        if (there && String(there.eventId) === String(q.i) && there.payload && typeof there.payload === "object") { if (!there.source || sbSettleSameGame(q, there.source, there.payload) && sbSettleGame(there.source, there.payload).scores.every(sbSettleWholeScore)) { st.queue.shift(); continue; } }
      } catch (_eHead) {}
      const r = await this.settleFetchEvent(q);
      st.counts.fetchAttempts = (Number(st.counts.fetchAttempts) || 0) + 1;
      if (r && r.ok) {
        const body = { v: SB_SETTLE_VERSION, at: new Date().toISOString(), source: r.source, league: q.l, eventId: q.i, payload: r.payload };
        let text = null;
        try { text = JSON.stringify(body); } catch (_eStr) { text = null; }
        if (!text || text.length > SB_SETTLE_PAYLOAD_MAX_BYTES) {
          st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1;
          sbSettleRetryLater(q, "too_large", now0);
        } else {
          try { await bucket.put(prefixS + q.i, text); st.counts.staged = (Number(st.counts.staged) || 0) + 1; st.queue.shift(); }
          catch (_ePut) { st.counts.writeErrors = (Number(st.counts.writeErrors) || 0) + 1; st.lastError = "put_failed:" + q.i; sbSettleRetryLater(q, "put_failed", now0); }
        }
      } else {
        st.counts.fetchErrors = (Number(st.counts.fetchErrors) || 0) + 1;
        sbSettleRetryLater(q, r && r.reason, now0);
        st.queue.push(st.queue.shift());
        if (r && r.reason) st.lastError = String(r.reason).slice(0, 200);
      }
      fetched++;
    }
    if (!st.queue.length) { st.phase = "done"; st.finishedAt = new Date().toISOString(); }
    return fetched ? "fetched" : looked ? "looked" : "fetch_idle";
  }
  settleOnlyThis(q, r) { return r && r.ok && !sbSettleSameGame(q, r.source, r.payload) ? { ok: false, reason: "other_game" } : r; }
  async settleFetchEvent(q) {
    const id = String(q.i);
    const espnSlug = sbSettleEspnSlug(q.l);
    if (espnSlug) {
      const rEspn = this.settleOnlyThis(q, await this.settleFetchEspn(espnSlug, id));
      if (rEspn && rEspn.ok) return rEspn;
      const rSr = this.settleOnlyThis(q, await this.settleFetchSr(id));
      if (rSr && rSr.ok) return rSr;
      if (rSr && /not_final/.test(String(rSr.reason || ""))) return rSr;
      return (rEspn && rEspn.reason) ? rEspn : rSr;
    }
    const rSrOnly = this.settleOnlyThis(q, await this.settleFetchSr(id));
    if (rSrOnly && rSrOnly.ok) return rSrOnly;
    return rSrOnly || { ok: false, reason: "no_source" };
  }
  async settleFetchSr(id) {
    if (!/^\d+$/.test(id)) return { ok: false, reason: "sr_non_numeric" };
    let res = null, text = "";
    try {
      const ctl = new AbortController();
      const to = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, 10000);
      try { res = await fetch(SB_SR_GISMO_BASE + "match_info/" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!res || !res.ok) return { ok: false, reason: "sr_http_" + (res ? res.status : 0) };
      text = await res.text();
    } catch (e) {
      return { ok: false, reason: "sr_error:" + String(e && e.message || e).slice(0, 120) };
    }
    let j = null;
    try { j = text ? JSON.parse(text) : null; } catch (_e) { return { ok: false, reason: "sr_parse" }; }
    const data = j && j.doc && j.doc[0] && j.doc[0].data || null;
    const m = data && (data.match || data) || null;
    if (!m || !m.teams || !m.teams.home || !m.teams.away) return { ok: false, reason: "sr_no_match" };
    const ms = String(m.matchstatus || "");
    const sid = Number(m.status && m.status._id);
    if (!(ms === "result" || sid === 100 || sid === 110 || sid === 120)) return { ok: false, reason: "sr_not_final" };
    const r = m.result || {};
    if (![r.home, r.away].every(sbSettleWholeScore)) return { ok: false, reason: "sr_no_score" };
    return { ok: true, source: "sportradar", payload: await this.settlePeriods(m, id) };
  }
  /* a finished game whose own page has the score but no quarters (seen on 27 December 2026 after an overtime): the match card has them. Only the same game with the same score counts */
  async settlePeriods(m, id) {
    const has = (x) => ["p1", "p2"].every((k) => { const p = x && x.periods && x.periods[k]; return !!p && [p.home, p.away].every(sbSettleWholeScore); }); if (has(m)) return m;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    try { const res = await fetch(SB_SR_GISMO_BASE + "stats_match_get/" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }), j = res.ok ? await res.json() : null, d = j && j.doc && j.doc[0] && j.doc[0].data, x = d && d.result || {};
      return d && String(d._id) === id && has(d) && Number(x.home) === Number(m.result.home) && Number(x.away) === Number(m.result.away) ? Object.assign({}, m, { periods: d.periods }) : m;
    } catch (_e) { return m; } finally { clearTimeout(to); }
  }
