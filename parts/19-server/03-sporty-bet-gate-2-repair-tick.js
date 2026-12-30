/* PART of new-worker.js. Inside SportyBetGate, piece 2 of 3. */
  async gateOp(payload) {
    const res = await this.fetch(new Request("https://sb-gate.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }));
    try { return await res.json(); } catch (_e) { return { ok: false, error: "bad_gate_response" }; }
  }
  async alarm() {
    await this.ready;
    const previous = this.tickSerial || Promise.resolve();
    let release;
    this.tickSerial = new Promise(resolve => { release = resolve; });
    await previous;
    try {
      try { await this.repairTick(); } catch (_eRep) {}
      try { await this.settleTick(); } catch (_eSettle) {}
    } finally {
      const nowEnd = Date.now();
      let next = nowEnd + SB_REPAIR_HEARTBEAT_MS;
      const rNext = Number(this.repSt && this.repSt.nextAlarmAt) || 0;
      const sNext = Number(this.settleSt && this.settleSt.nextAlarmAt) || 0;
      if (rNext > nowEnd) next = Math.min(next, rNext);
      if (sNext > nowEnd) next = Math.min(next, sNext);
      next = Math.max(next, nowEnd + SB_ALARM_MIN_GAP_MS);
      /* with both jobs off nothing has to wake up; switching one on sets the clock again */
      const on = [this.repCfg, this.settleCfg].some((c) => c && c.enabled && c.userKey);
      try { if (on) await this.state.storage.setAlarm(next); else await this.state.storage.deleteAlarm(); } catch (_e) {}
      release();
    }
  }
  async ensureAlarmOp() {
    await this.ready;
    const rep = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    let next = null;
    try { next = await this.state.storage.getAlarm(); } catch (_e) {}
    const at = Date.now();
    const set = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT, on = !!(rep.enabled && rep.userKey || set.enabled && set.userKey);
    if (on && (next == null || next > at + 600000)) { await this.state.storage.setAlarm(at + 1000); next = at + 1000; }
    return this.json({ ok: true, nextAlarmAt: next, enabled: on });
  }
  async repairPersist() {
    await this.state.storage.put("rep_state", { cfg: this.repCfg, st: this.repSt });
  }
  repairSnapshot() {
    const cfg = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    const st = this.repSt && typeof this.repSt === "object" ? this.repSt : null;
    const now = Date.now();
    return {
      enabled: !!cfg.enabled, userKey: cfg.userKey || null, gapMs: cfg.gapMs || SB_REPAIR_GAP_MS,
      phase: st ? st.phase || "idle" : "idle",
      queueDepth: st && Array.isArray(st.queue) ? st.queue.length : 0,
      batchesTotal: st ? Number(st.batchesTotal) || 0 : 0,
      repairedTotal: st ? Number(st.repairedTotal) || 0 : 0,
      idxCursor: st ? Number(st.idxCursor) || 0 : 0,
      repCursor: st ? Number(st.repCursor) || 0 : 0,
      counts: st && st.counts && typeof st.counts === "object" ? st.counts : {},
      startedAt: st ? st.startedAt || null : null,
      finishedAt: st ? st.finishedAt || null : null,
      lastScanAt: st ? Number(st.lastScanAt) || 0 : 0,
      lastTickAt: st ? Number(st.lastTickAt) || 0 : 0,
      lastTickOutcome: st ? st.lastTickOutcome || null : null,
      lastError: st ? st.lastError || null : null,
      nextAlarmAt: st ? Number(st.nextAlarmAt) || 0 : 0,
      nextTickInMs: st && st.nextAlarmAt ? Math.max(0, (Number(st.nextAlarmAt) || 0) - now) : null,
      version: SB_REPAIR_VERSION
    };
  }
  async repairOp(body) {
    await this.ready;
    const mode = String(body.mode || "state");
    if (mode === "cfg") {
      const c = Object.assign({}, SB_REPAIR_DEFAULT, this.repCfg && typeof this.repCfg === "object" ? this.repCfg : {});
      if (body.enabled != null) c.enabled = !!body.enabled;
      if (body.userKey != null) {
        const uk = String(body.userKey);
          c.userKey = SB_REPAIR_USER_RE.test(uk) ? uk : null;
          if (this.repCfg && c.userKey !== (this.repCfg.userKey || null)) this.repSt = sbRepNewState();
        this.repTurn = (this.repTurn || 0) + 1;
        }
        if (body.gapMs != null) c.gapMs = Math.min(120000, Math.max(SB_REPAIR_MIN_GAP_MS, Math.round(Number(body.gapMs) || SB_REPAIR_GAP_MS)));
        this.repCfg = c;
      await this.repairPersist();
      let cur = null;
      try { cur = await this.state.storage.getAlarm(); } catch (_e) {}
      if (c.enabled && c.userKey && (cur == null || cur > Date.now() + 600000)) await this.state.storage.setAlarm(Date.now() + 1000);
      return this.json({ ok: true, repair: this.repairSnapshot() });
    }
    return this.json({ ok: true, repair: this.repairSnapshot() });
  }
  async repShardGet(lg) {
    const v = await this.state.storage.get("rep:idx/" + lg);
    if (v && typeof v === "object" && v.t && typeof v.t === "object") return v;
    return { t: {} };
  }
  async repairRescan(now0) {
    const cfg = this.repCfg && typeof this.repCfg === "object" ? this.repCfg : SB_REPAIR_DEFAULT;
    const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
    const prefixR = LEARN_V1_PREFIX + cfg.userKey + "/r/";
    const turn = this.repTurn;
    const bIds = await sbRepListIds(this.env.BRAIN_BUCKET, prefixB);
    const rIds = await sbRepListIds(this.env.BRAIN_BUCKET, prefixR);
    if (turn !== this.repTurn) return; /* another user was set while the list was read: these are not their records */
    const done = new Set(rIds);
    const st = this.repSt && typeof this.repSt === "object" ? this.repSt : sbRepNewState();
    /* Design: a record is written again when its result comes, so it is read again then. The lists made before (one game several times, results missing) are made anew once. */
    const anew = Number(st.lists) !== SB_REPAIR_LISTS;
    if (anew) {
      const old = await this.state.storage.list({ prefix: "rep:idx/" });
      for (const k of old.keys()) await this.state.storage.delete(k);
      st.lists = SB_REPAIR_LISTS;
    }
    const queue = bIds.filter(function (id) { return anew || !done.has(id) || (bIds.up.get(id) || 0) > (rIds.up.get(id) || 0); });
    if (st.failed && typeof st.failed === "object") {
      const here = new Set(bIds); Object.keys(st.failed).forEach(function (id) { if (!here.has(id)) delete st.failed[id]; });
      if (!anew) for (let i = queue.length - 1; i >= 0; i--) if (Number(st.failed[queue[i]]) > 0 && Number(st.failed[queue[i]]) >= (bIds.up.get(queue[i]) || 0)) queue.splice(i, 1);
    }
    st.queue = queue;
    st.idxCursor = 0;
    st.repCursor = 0;
    st.phase = queue.length ? "index" : "done";
    st.lastScanAt = now0;
    st.batchesTotal = bIds.length;
    st.repairedTotal = rIds.length;
    st.startedAt = new Date(now0).toISOString();
    st.finishedAt = queue.length ? null : new Date().toISOString(); /* a new round is not finished */
    st.lastError = null;
    this.repSt = st;
  }
  async repairTick() {
    const now0 = Date.now();
    const cfg = Object.assign({}, SB_REPAIR_DEFAULT, this.repCfg && typeof this.repCfg === "object" ? this.repCfg : {});
    this.repCfg = cfg;
    let _mm = null;
    try { _mm = await bbMaintRead(this.env); } catch (_mfE) { _mm = { state: "unavailable", reason: "flag_read_failed" }; }
    if (!_mm || _mm.state !== "disabled") { if (this.repSt && typeof this.repSt === "object") this.repSt.nextAlarmAt = now0 + SB_REPAIR_HEARTBEAT_MS; return; }
    if (cfg.enabled && cfg.userKey && this.env && this.env.BRAIN_BUCKET) {
      const sc = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : null;
      if (!sc || !sc.userKey && (sc.enabled || !sc.set)) {
        this.settleCfg = Object.assign({}, SB_SETTLE_DEFAULT, sc || {}, { enabled: true, userKey: cfg.userKey });
        try { await this.settlePersist(); } catch (_eArm) {}
      }
    }
    let nextAt = now0 + (cfg.enabled && cfg.userKey ? Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS) : SB_REPAIR_HEARTBEAT_MS);
    let outcome = "ok";
    let st = this.repSt && typeof this.repSt === "object" ? this.repSt : null;
    if (typeof sbRepSoundState === "function") sbRepSoundState(st);
    const touchedShards = new Map(), turn = this.repTurn; let from = null, failed = false, counted = null;
    const shardCache = new Map();
    try {
      if (!cfg.enabled || !cfg.userKey || !this.env || !this.env.BRAIN_BUCKET) { outcome = "disabled"; return; }
      if (!st) { st = this.repSt = sbRepNewState(); }
      /* the settle job rings the same clock: the rest between two rounds is kept */
      const rest = Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS), since = now0 - (Number(st.lastTickAt) || 0);
      if (Number(st.lastTickAt) > 0 && since >= 0 && since < rest) { outcome = "paced"; st.nextAlarmAt = Math.max(Number(st.nextAlarmAt) || 0, Number(st.lastTickAt) + rest); return; }
      const bucket = this.env.BRAIN_BUCKET;
      const scanDue = (st.phase === "idle" || st.phase === "done") && now0 - (Number(st.lastScanAt) || 0) >= (st.phase === "idle" ? 0 : SB_REPAIR_RESCAN_MS);
      if (scanDue || !Array.isArray(st.queue)) {
        await this.repairRescan(now0);
        outcome = "scanned";
        return;
      }
      if (st.phase !== "index" && st.phase !== "repair") { outcome = "done"; return; }
      const isIndex = st.phase === "index";
      const cursorKey = isIndex ? "idxCursor" : "repCursor";
      const prefixB = LEARN_V1_PREFIX + cfg.userKey + "/b/";
      const prefixR = LEARN_V1_PREFIX + cfg.userKey + "/r/";
      let processed = 0, cpuUsed = 0, bytesLoaded = 0, heavyHit = false; from = [st.phase, cursorKey, Number(st[cursorKey]) || 0]; counted = Object.assign({}, st.counts);
      while (processed < SB_REPAIR_MAX_BATCHES_PER_TICK && st[cursorKey] < st.queue.length && cpuUsed < SB_REPAIR_CPU_BUDGET_MS && bytesLoaded < SB_REPAIR_BYTES_PER_TICK) {
        const id = String(st.queue[st[cursorKey]] || "");
        st[cursorKey] = (Number(st[cursorKey]) || 0) + 1;
        processed++;
        if (!id) continue;
        st.counts.scanned = (Number(st.counts.scanned) || 0) + 1;
        let text = null, upAt = 0;
        try { const obj = await bucket.get(prefixB + id); upAt = obj && obj.uploaded && obj.uploaded.getTime ? obj.uploaded.getTime() : 0; text = obj ? await obj.text() : null; }
        catch (_eGet) { text = null; }
        const never = function () { if (!(upAt > 0)) return; if (!st.failed || typeof st.failed !== "object") st.failed = {}; st.failed[id] = upAt; };
        if (!text) { st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; st.lastError = "read_failed:" + id; continue; }
        bytesLoaded += text.length;
        if (text.length >= SB_REPAIR_HEAVY_BATCH_BYTES) heavyHit = true;
        if (text.length > LEARN_POST_MAX_BYTES) never();
        if (text.length > LEARN_POST_MAX_BYTES) { st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; if (heavyHit) break; continue; }
        const tp0 = Date.now();
        let batch = null;
        try { batch = JSON.parse(text); } catch (_eParse) { batch = null; }
        cpuUsed += Date.now() - tp0;
        if (!batch || typeof batch !== "object" || !Array.isArray(batch.markets)) never();
        if (!batch || typeof batch !== "object" || !Array.isArray(batch.markets)) { st.counts.readErrors = (Number(st.counts.readErrors) || 0) + 1; if (heavyHit) break; continue; }
        const lg = sbRepNormLg(batch.league || "unknown");
        if (isIndex) {
          let shard = touchedShards.get(lg);
          if (!shard) { shard = await this.repShardGet(lg); touchedShards.set(lg, shard); }
          const tg0 = Date.now();
          sbRepAddBatchGames(shard, batch);
          cpuUsed += Date.now() - tg0;
          st.counts.indexed = (Number(st.counts.indexed) || 0) + 1;
        } else {
          let shard = shardCache.get(lg);
          if (!shard) { shard = await this.repShardGet(lg); shardCache.set(lg, shard); }
                    const ts0 = Date.now();
                    sbRepAddBatchGames(shard, batch); touchedShards.set(lg, shard);
          const r = sbRepRepairBatch(batch, shard);
          st.counts.repaired = (Number(st.counts.repaired) || 0) + (r.repaired || 0);
          st.counts.mismatches = (Number(st.counts.mismatches) || 0) + (r.mismatches || 0);
          st.counts.insufficientGames = (Number(st.counts.insufficientGames) || 0) + (r.insufficient || 0);
          st.counts.marketsSkipped = (Number(st.counts.marketsSkipped) || 0) + (r.skipped || 0);
          st.counts.batchesRepaired = (Number(st.counts.batchesRepaired) || 0) + (r.dirty ? 1 : 0);
          batch._rep = { v: SB_REPAIR_VERSION, at: new Date().toISOString(), dirty: r.dirty, repaired: r.repaired, mismatches: r.mismatches, insufficient: r.insufficient, skipped: r.skipped };
          let out = null;
          try { out = JSON.stringify(batch); } catch (_eStr) { out = null; }
          cpuUsed += Date.now() - ts0;
          if (out && out.length <= LEARN_POST_MAX_BYTES) {
            try { await bucket.put(prefixR + id, out); st.counts.twinsWritten = (Number(st.counts.twinsWritten) || 0) + 1; }
            catch (_ePut) { st.counts.writeErrors = (Number(st.counts.writeErrors) || 0) + 1; st.lastError = "put_failed:" + id; }
          } else { never(); st.counts.tooLarge = (Number(st.counts.tooLarge) || 0) + 1; }
        }
        if (heavyHit) break;
      }
      if (st[cursorKey] >= st.queue.length) {
        if (isIndex) { st.phase = "repair"; st.repCursor = 0; }
        else { st.phase = "done"; st.finishedAt = new Date().toISOString(); }
      }
      outcome = isIndex ? "indexed" : "repaired";
    } catch (e) {
        outcome = "tick_error"; failed = true;
        if (st) {
          st.lastError = String(e && e.message || e);
          st.counts.tickErrors = (Number(st.counts.tickErrors) || 0) + 1;
        }
      } finally {
        if (!failed && turn === this.repTurn) for (const pair of touchedShards) {
          try { await this.state.storage.put("rep:idx/" + pair[0], pair[1]); } catch (eIdx) { failed = true; outcome = "tick_error"; if (st) st.lastError = "shard_write:" + String(eIdx && eIdx.message || eIdx); }
        }
        /* the same records again at the next tick; after five tries they are passed over, so one broken record never stops the rest */
        if (st && from) { st.again = failed ? (Number(st.again) || 0) + 1 : 0; if (failed && st.again <= 5) { st.phase = from[0]; st[from[1]] = from[2]; st.finishedAt = null; } }
        if (st && counted && failed && st.again <= 5) st.counts = Object.assign(counted, st.counts.tickErrors ? { tickErrors: st.counts.tickErrors } : {});
      if (st && outcome !== "paced") {
        st.lastTickAt = Date.now();
        st.lastTickOutcome = outcome;
        nextAt = Math.max(nextAt, Date.now() + (cfg.enabled && cfg.userKey ? Math.max(SB_REPAIR_MIN_GAP_MS, cfg.gapMs || SB_REPAIR_GAP_MS) : SB_REPAIR_HEARTBEAT_MS));
        if (outcome === "done") nextAt = Math.max(nextAt, (Number(st.lastScanAt) || 0) + SB_REPAIR_RESCAN_MS);
        st.nextAlarmAt = nextAt;
        try { await this.repairPersist(); } catch (_ePersist) {}
      }
    }
  }
  async settlePersist() {
    await this.state.storage.put("settle_state", { cfg: this.settleCfg, st: this.settleSt });
  }
  settleSnapshot() {
    const cfg = this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : SB_SETTLE_DEFAULT;
    const st = this.settleSt && typeof this.settleSt === "object" ? this.settleSt : null;
    const now = Date.now();
    return {
      enabled: !!cfg.enabled, userKey: cfg.userKey || null, gapMs: cfg.gapMs || SB_SETTLE_GAP_MS,
      phase: st ? st.phase || "idle" : "idle",
      queueDepth: st && Array.isArray(st.queue) ? st.queue.length : 0,
      scanCursor: st ? Number(st.scanCursor) || 0 : 0,
      scanTotal: st && Array.isArray(st.scanIds) ? st.scanIds.length : 0,
      counts: st && st.counts && typeof st.counts === "object" ? st.counts : {},
      startedAt: st ? st.startedAt || null : null,
      finishedAt: st ? st.finishedAt || null : null,
      lastScanAt: st ? Number(st.lastScanAt) || 0 : 0,
      lastTickAt: st ? Number(st.lastTickAt) || 0 : 0,
      lastTickOutcome: st ? st.lastTickOutcome || null : null,
      lastError: st ? st.lastError || null : null,
      nextAlarmAt: st ? Number(st.nextAlarmAt) || 0 : 0,
      nextTickInMs: st && st.nextAlarmAt ? Math.max(0, (Number(st.nextAlarmAt) || 0) - now) : null,
      version: SB_SETTLE_VERSION
    };
  }
  async settleOp(body) {
    await this.ready;
    const mode = String(body.mode || "state");
    if (mode === "cfg") {
      const c = Object.assign({}, SB_SETTLE_DEFAULT, this.settleCfg && typeof this.settleCfg === "object" ? this.settleCfg : {});
      if (body.enabled != null) { c.enabled = !!body.enabled; c.set = true; }
      if (body.userKey != null) {
        const uk = String(body.userKey);
        c.userKey = SB_SETTLE_USER_RE.test(uk) ? uk : null;
        if (this.settleCfg && c.userKey !== (this.settleCfg.userKey || null)) this.settleSt = sbSettleNewState();
        this.settleTurn = (this.settleTurn || 0) + 1;
      }
      if (body.gapMs != null) c.gapMs = Math.min(120000, Math.max(10000, Math.round(Number(body.gapMs) || SB_SETTLE_GAP_MS)));
      this.settleCfg = c;
      await this.settlePersist();
      let cur = null;
      try { cur = await this.state.storage.getAlarm(); } catch (_e) {}
      if (c.enabled && c.userKey && (cur == null || cur > Date.now() + 600000)) await this.state.storage.setAlarm(Date.now() + 1000);
      return this.json({ ok: true, settle: this.settleSnapshot() });
    }
    return this.json({ ok: true, settle: this.settleSnapshot() });
  }
