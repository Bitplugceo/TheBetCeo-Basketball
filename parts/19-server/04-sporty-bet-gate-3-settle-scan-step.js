/* PART of new-worker.js. Inside SportyBetGate, piece 3 of 3. */
  async settleScanStart(now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const turn = this.settleTurn, listed = await sbSettleListRecent(this.env.BRAIN_BUCKET, prefixB);
    if (turn !== this.settleTurn) return; /* the settings were changed while the list was read */
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : sbSettleNewState();
    const leftWas = await this.state.storage.get("settle_left"), all = sbSettlePickScanIds(listed, st.openIds, Number(st.scannedThrough) || 0, leftWas), ids = all.slice(0, SB_SETTLE_SCAN_MAX_IDS), rest = all.slice(SB_SETTLE_SCAN_MAX_IDS, SB_SETTLE_SCAN_MAX_IDS + SB_SETTLE_LEFT_MAX_IDS);
    if (rest.length || Array.isArray(leftWas) && leftWas.length) await this.state.storage.put("settle_left", rest);
    st.lost = [];
    st.scanIds = ids;
    st.openNext = [];
    st.scanStartedAt = now0;
    st.scanCursor = 0;
    if (!Array.isArray(st.queue)) st.queue = [];
    if (!st.dead || typeof st.dead !== "object") st.dead = {};
    Object.keys(st.dead).forEach(function (k) { if (!(Number(st.dead[k]) > now0)) delete st.dead[k]; });
    st.phase = ids.length ? "scan" : "fetch";
    st.lastScanAt = now0;
    st.startedAt = new Date(now0).toISOString();
    st.finishedAt = null; /* a new round is not finished */
    st.lastError = null;
    this.settleSt = st;
  }
  async settleScanStep(st, now0) {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const bucket = this.env.BRAIN_BUCKET;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const ids = Array.isArray(st.scanIds) ? st.scanIds : [];
    const byId = new Map((Array.isArray(st.queue) ? st.queue : []).map(function (q) { return [String(q.i), q]; }));
    let processed = 0, cpuUsed = 0, bytesLoaded = 0;
    while (processed < SB_SETTLE_SCAN_MAX_BATCHES && st.scanCursor < ids.length && cpuUsed < SB_SETTLE_SCAN_CPU_BUDGET_MS && bytesLoaded < SB_SETTLE_SCAN_BYTES_PER_TICK) {
      const id = String(ids[st.scanCursor] || "");
      st.scanCursor = (Number(st.scanCursor) || 0) + 1;
      processed++;
      if (!id) continue;
      st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
      let text = null;
      try { const obj = await bucket.get(prefixB + id); text = obj ? await obj.text() : null; }
      catch (_eGet) { text = null; }
      /* a record that could not be read now stays on the list */
      const lose = function (x) { if (!Array.isArray(st.lost)) st.lost = []; if (x && st.lost.length < 1000 && st.lost.indexOf(x) < 0) st.lost.push(x); };
      const later = function () { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); };
      if (!text) { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      bytesLoaded += text.length;
      if (text.length > LEARN_POST_MAX_BYTES) { later(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; continue; }
      const tp0 = Date.now();
      let batch = null;
      try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
      cpuUsed += Date.now() - tp0;
      if (!batch || typeof batch !== "object") { later(); st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; continue; }
      if (sbSettleStillOpen(batch, now0)) { if (Array.isArray(st.openNext) && st.openNext.length < SB_SETTLE_OPEN_MAX_IDS) st.openNext.push(id); else lose(id); }
      const c = sbSettleBatchCandidate(batch, now0);
      if (!c) continue;
      if (st.dead && Number(st.dead[c.i]) > now0) { st.counts.skippedDead = (Number(st.counts.skippedDead) || 0) + 1; continue; }
      const ex = byId.get(c.i);
      if (ex) { if (c.k && (!ex.k || c.k < ex.k)) ex.k = c.k; continue; }
      c.b = id;
      byId.set(c.i, c);
      st.queue.push(c);
      st.counts.candidates = (Number(st.counts.candidates) || 0) + 1;
    }
    st.queue.sort(function (a, b) { return ((Number(a.a) || 0) - (Number(b.a) || 0)) || ((Number(b.k) || 0) - (Number(a.k) || 0)); });
    if (st.queue.length > SB_SETTLE_QUEUE_CAP) {
      st.counts.droppedOverCap = (Number(st.counts.droppedOverCap) || 0) + (st.queue.length - SB_SETTLE_QUEUE_CAP);
      if (!Array.isArray(st.lost)) st.lost = [];
      for (const q of st.queue.slice(SB_SETTLE_QUEUE_CAP)) if (q.b && st.lost.length < 1000 && st.lost.indexOf(q.b) < 0) st.lost.push(q.b);
      st.queue.length = SB_SETTLE_QUEUE_CAP;
    }
    if (st.scanCursor >= ids.length) {
      st.phase = "fetch"; st.scanIds = [];
      if (Array.isArray(st.lost) && st.lost.length) {
        const was = await this.state.storage.get("settle_left");
        await this.state.storage.put("settle_left", [...new Set(st.lost.concat(Array.isArray(was) ? was : []))].slice(0, SB_SETTLE_LEFT_MAX_IDS));
        st.lost = [];
      }
      if (Array.isArray(st.openNext)) {
        st.openIds = st.openNext;
        st.openNext = [];
        st.scannedThrough = Number(st.scanStartedAt) || now0;
      }
    }
    return "scanned";
  }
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
  async settleFetchEspn(slug, id) {
    if (!/^\d+$/.test(id)) return { ok: false, reason: "espn_non_numeric" };
    let res = null, text = "";
    try {
      const ctl = new AbortController();
      const to = setTimeout(function () { try { ctl.abort(); } catch (_e) {} }, 10000);
      try { res = await fetch("https://site.api.espn.com/apis/site/v2/sports/basketball/" + slug + "/summary?event=" + encodeURIComponent(id), { headers: { "Accept": "application/json" }, signal: ctl.signal }); }
      finally { clearTimeout(to); }
      if (!res || !res.ok) return { ok: false, reason: "espn_http_" + (res ? res.status : 0) };
      text = await res.text();
    } catch (e) {
      return { ok: false, reason: "espn_error:" + String(e && e.message || e).slice(0, 120) };
    }
    let j = null;
    try { j = text ? JSON.parse(text) : null; } catch (_e) { return { ok: false, reason: "espn_parse" }; }
    const comp = j && j.header && j.header.competitions && j.header.competitions[0] || null;
    if (!comp) return { ok: false, reason: "espn_no_comp" };
    const t = comp.status && comp.status.type || null;
    if (!(t && (t.completed || t.state === "post"))) return { ok: false, reason: "espn_not_final" };
    const cs = Array.isArray(comp.competitors) ? comp.competitors : [];
    if (cs.length < 2 || ![cs[0].score, cs[1].score].every(sbSettleWholeScore)) return { ok: false, reason: "espn_no_score" };
    return { ok: true, source: "espn", payload: comp };
  }
  async settleTick() {
    const now0 = Date.now();
    let _mm = null;
    try { _mm = await bbMaintRead(this.env); } catch (_mfE) { _mm = { state: "unavailable", reason: "flag_read_failed" }; }
    if (!_mm || _mm.state !== "disabled") { if (this.settleSt && typeof this.settleSt === "object") this.settleSt.nextAlarmAt = now0 + SB_SETTLE_HEARTBEAT_MS; return; }
    const cfg = Object.assign({}, SB_SETTLE_DEFAULT, this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : {});
    this.settleCfg = cfg;
    const active = !!(cfg.enabled && cfg.userKey && this.env && this.env.BRAIN_BUCKET);
    const gap = active ? Math.max(10000, Math.min(cfg.gapMs || SB_SETTLE_GAP_MS, 120000)) : SB_SETTLE_HEARTBEAT_MS;
    let nextAt = now0 + gap;
    let outcome = "ok";
    let st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : null;
    sbSettleSoundState(st);
    try {
      if (!active) { outcome = "disabled"; return; }
      if (!st) st = this.settleSt = sbSettleNewState();
      if (st.phase !== "scan" && st.lastTickAt && now0 - Number(st.lastTickAt) < gap) {
        outcome = "paced";
        nextAt = Number(st.lastTickAt) + gap;
        return;
      }
      if ((st.phase === "idle" || st.phase === "done" || st.phase === "fetch") && now0 - (Number(st.lastScanAt) || 0) >= (st.phase === "idle" ? 0 : SB_SETTLE_RESCAN_MS)) {
        await this.settleScanStart(now0);
        outcome = "scanned";
        return;
      }
      if (st.phase === "scan") {
        /* Design: a finished game never waits for the reading of the records. */
        if (Array.isArray(st.queue) && st.queue.length) { await this.settleFetchStep(st, now0, cfg); st.phase = "scan"; }
        outcome = await this.settleScanStep(st, now0);
        return;
      }
      if (st.phase === "fetch") {
        outcome = await this.settleFetchStep(st, now0, cfg);
        return;
      }
      outcome = "done";
    } catch (e) {
      outcome = "tick_error";
      if (st) {
        st.lastError = String(e && e.message || e);
        st.counts.tickErrors = (Number(st.counts.tickErrors) || 0) + 1;
      }
    } finally {
      if (st) {
        if (outcome !== "paced") st.lastTickAt = Date.now();
        st.lastTickOutcome = outcome;
        nextAt = Math.max(nextAt, Date.now() + (st.phase === "scan" ? Math.max(30000, Math.min(gap, 12000)) : gap));
        if (outcome === "done") nextAt = Math.max(nextAt, (Number(st.lastScanAt) || 0) + SB_SETTLE_RESCAN_MS);
        if (st.phase === "fetch" && Array.isArray(st.queue) && st.queue.length) {
          const soonest = st.queue.reduce(function (m, x) { return Math.min(m, Number(x && x.n) || 0); }, Infinity);
          nextAt = Math.max(nextAt, Math.min(soonest, (Number(st.lastScanAt) || 0) + SB_SETTLE_RESCAN_MS));
        }
        st.nextAlarmAt = nextAt;
        try { await this.settlePersist(); } catch (_ePersist) {}
      }
    }
  }
}
