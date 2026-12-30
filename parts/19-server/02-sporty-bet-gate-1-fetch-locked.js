/* PART of new-worker.js. Inside SportyBetGate, piece 1 of 3. */

export class SportyBetGate {
  constructor(state, env) {
    this.state = state; this.env = env;
    this.cooldownUntil = 0; this.cooldownReason = null; this.eventCooldownUntil = 0;
    this.inflight = new Map(); this.activeKey = null; this.activeSince = 0; this.nextAllowedAt = 0; this.eventNextAllowedAt = 0;
    this.eventGapMs = SB_EVENT_GAP_MS;
    this.repCfg = null; this.repSt = null;
    this.settleCfg = null; this.settleSt = null;
    this.lastUpstreamStartAt = 0; this.lastUpstreamEndAt = 0; this.lastUpstreamRoute = null;
    this.lastSincePreviousStartMs = null; this.lastSincePreviousResponseEndMs = null;
    this.lastUpstreamTrace = null;
    this.gapMs = SB_GATE_GAP_DEFAULT_MS; this.consec = 0; this.okStreak = 0; this.bookConsec = 0;
    this.serial = Promise.resolve();
    this.stats = { upstream: 0, shared: 0, cooldownHits: 0, rateLimited: 0, errors: 0, lastIncident: null };
    this.ready = this.state.blockConcurrencyWhile(async () => {
      const saved = await this.state.storage.get("gate_state");
      const legacy = await this.state.storage.get("cooldown");
      const v = saved || legacy || {};
      this.cooldownUntil = Number(v.cooldownUntil != null ? v.cooldownUntil : v.until) || 0;
      this.eventCooldownUntil = Number(v.eventCooldownUntil != null ? v.eventCooldownUntil : v.eventUntil) || 0;
      this.cooldownReason = v.cooldownReason || v.reason || null;
      this.bookCooldownUntil = Number(v.bookCooldownUntil) || 0;
      this.nextAllowedAt = Number(v.nextAllowedAt) || 0;
      this.eventNextAllowedAt = Number(v.eventNextAllowedAt) || 0;
      this.lastUpstreamStartAt = Number(v.lastUpstreamStartAt) || 0;
      this.lastUpstreamEndAt = Number(v.lastUpstreamEndAt) || 0;
      this.lastUpstreamRoute = v.lastUpstreamRoute || null;
      this.lastSincePreviousStartMs = v.lastSincePreviousStartMs == null ? null : Number(v.lastSincePreviousStartMs);
      this.lastSincePreviousResponseEndMs = v.lastSincePreviousResponseEndMs == null ? null : Number(v.lastSincePreviousResponseEndMs);
      this.lastUpstreamTrace = v.lastUpstreamTrace && typeof v.lastUpstreamTrace === "object" ? v.lastUpstreamTrace : null;
      this.countedReports = v.countedReports && typeof v.countedReports === "object" ? v.countedReports : {};
      this.gapMs = Math.min(60000, Math.max(8000, Number(v.gapMs) || SB_GATE_GAP_DEFAULT_MS));
      this.consec = v.rule === 2 ? Math.max(0, Number(v.consec) || 0) : 0; /* the count from before rule 2 never came down */
      this.okStreak = Math.max(0, Number(v.okStreak) || 0);
      this.bookConsec = Math.max(0, Number(v.bookConsec) || 0);
      if (v.stats && typeof v.stats === "object") this.stats = Object.assign(this.stats, v.stats);
      this.eventGapMs = Math.min(60000, Math.max(10000, Number(v.eventGapMs) || SB_EVENT_GAP_MS));
      try {
        const rp = await this.state.storage.get("rep_state");
        if (rp && typeof rp === "object") {
          this.repCfg = rp.cfg && typeof rp.cfg === "object" ? Object.assign({}, SB_REPAIR_DEFAULT, rp.cfg) : null;
          this.repSt = rp.st && typeof rp.st === "object" ? rp.st : null;
        }
      } catch (_eRep) {}
      try {
        const sp = await this.state.storage.get("settle_state");
        if (sp && typeof sp === "object") {
          this.settleCfg = sp.cfg && typeof sp.cfg === "object" ? Object.assign({}, SB_SETTLE_DEFAULT, sp.cfg) : null;
          this.settleSt = sp.st && typeof sp.st === "object" ? sp.st : null;
        }
      } catch (_eSettle) {}
      const activeAge = Date.now() - (Number(v.activeSince) || 0);
      if (v.activeKey && v.activeSince && activeAge >= 0 && activeAge < SB_GATE_LEASE_TTL_MS) {
        this.activeKey = String(v.activeKey);
        this.activeSince = Number(v.activeSince);
        this.inflight.set(this.activeKey, this.activeSince);
      } else {
        this.activeKey = null;
        this.activeSince = 0;
      }
    });
  }
  json(o, st) { return new Response(JSON.stringify(o), { status: st || 200, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } }); }
  async persistGateState() {
    const saved = {
      countedReports: this.countedReports || {}, cooldownUntil: this.cooldownUntil, cooldownReason: this.cooldownReason, bookCooldownUntil: this.bookCooldownUntil || 0,
      eventCooldownUntil: this.eventCooldownUntil, nextAllowedAt: this.nextAllowedAt, eventNextAllowedAt: this.eventNextAllowedAt || 0,
      eventGapMs: this.eventGapMs,
      gapMs: this.gapMs, consec: this.consec, okStreak: this.okStreak, bookConsec: this.bookConsec || 0, rule: 2,
      lastUpstreamStartAt: this.lastUpstreamStartAt, lastUpstreamEndAt: this.lastUpstreamEndAt,
      lastUpstreamRoute: this.lastUpstreamRoute, lastSincePreviousStartMs: this.lastSincePreviousStartMs,
      lastSincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs,
      lastUpstreamTrace: this.lastUpstreamTrace,
      activeKey: this.activeKey, activeSince: this.activeSince, stats: this.stats
    };
    await this.state.storage.put("gate_state", saved);
    await this.state.storage.put("cooldown", { until: this.cooldownUntil, eventUntil: this.eventCooldownUntil, reason: this.cooldownReason });
  }
  async noteRateLimit(ms, meta) {
    const now = Date.now();
    const isBook = String((meta && meta.kind) || "") === "book"; /* bookings count their own refusals, line reads theirs */
    if (isBook) this.bookConsec = Math.min(20, (this.bookConsec || 0) + 1);
    else { this.consec = Math.min(20, this.consec + 1); this.okStreak = 0; }
    const inRow = isBook ? this.bookConsec : this.consec;
    this.stats.rateLimited++;
    this.stats.errors++;
    const requested = Math.max(1000, Math.round(Number(ms) || SB_GATE_DEFAULT_COOLDOWN_MS));
    const isList = String((meta && meta.kind) || "") === "list";
    const cap = isList && inRow >= SB_GATE_LIST_DEEP_CONSEC ? SB_GATE_LIST_MAX_COOLDOWN_MS : SB_GATE_MAX_COOLDOWN_MS;
    const escalated = Math.min(cap, SB_GATE_DEFAULT_COOLDOWN_MS * Math.pow(2, inRow - 1));
    const cooldownMs = Math.min(cap, Math.max(requested, escalated));
    if (isBook) { this.bookCooldownUntil = Math.max(this.bookCooldownUntil || 0, now + cooldownMs); this.stats.lastIncident = Object.assign({ at: now, cooldownMs: cooldownMs, consecutive: inRow, lane: "book" }, meta || {}); await this.persistGateState(); return Math.max(1000, this.bookCooldownUntil - now); }
    this.cooldownUntil = Math.max(this.cooldownUntil, now + cooldownMs);
    this.cooldownReason = "upstream_rate_limited";
    if (String((meta && meta.kind) || "") === "event" && inRow >= SB_EVENT_PENALTY_CONSEC) {
      this.eventCooldownUntil = Math.max(this.eventCooldownUntil, now + SB_EVENT_PENALTY_MS);
    }
    this.stats.lastIncident = Object.assign({ at: now, cooldownMs: cooldownMs, consecutive: inRow }, meta || {});
    await this.persistGateState();
    return Math.max(1000, this.cooldownUntil - now);
  }
  /* Design: One good answer to a line read ends the pause for line reads, the rule the line snapshot has itself (10 min, doubling up to 4 h).
     Before, ten good answers in a row were needed to forget one refusal, so every single refusal meant four hours without a line. */
  async noteOk(kind) {
    this.stats.upstream++;
    if (kind === "book") { this.bookConsec = 0; await this.persistGateState(); return; }
    this.okStreak++;
    if (kind === "list") {
      this.consec = 0;
      this.okStreak = 0;
    } else if (this.okStreak >= 10 && this.consec > 0) {
      this.consec--;
      this.okStreak = 0;
    }
    await this.persistGateState();
  }
  async fetch(request) {
    await this.ready;
    let look = null; try { look = await request.clone().json(); } catch (_e) { look = null; }
    if (look && look.op === "storageInventory") return this.fetchLocked(request); /* it only reads */
    const previous = this.serial;
    let release;
    this.serial = new Promise(resolve => { release = resolve; });
    await previous;
    try {
      return await this.fetchLocked(request);
    } finally {
      release();
    }
  }
  async fetchLocked(request) {
    let body = {};
    try { body = await request.json(); } catch (_e) {}
    const op = String(body.op || "lease");
    const now0 = Date.now();
    if (op === "pinguard") {
      const day = new Date(now0).toISOString().slice(0, 10);
      let pg = await this.state.storage.get("pin_guard");
      /* callers that knew the PIN, for 30 days; the key is a hash, never an address */
      if (!pg || pg.day !== day) pg = { day: day, n: 0, known: (pg && pg.known) || {} };
      const known = pg.known = pg.known && typeof pg.known === "object" ? pg.known : {}, caller = String(body.caller || "").slice(0, 80);
      for (const k of Object.keys(known)) if (!(known[k] > now0)) delete known[k];
      const max = Math.max(1, Number(body.max) || 1);
      if (body.mode === "reserve") {
        const friend = !!caller && known[caller] > now0;
        if (pg.n >= max && !friend) return this.json({ ok: true, allowed: false, day: pg.day, n: pg.n });
        pg.n += 1;
      } else if (body.mode === "release") {
        pg.n = Math.max(0, pg.n - 1);
        if (caller) known[caller] = now0 + 30 * 86400000;
        const all = Object.keys(known); if (all.length > 50) all.sort((a, b) => known[a] - known[b]).slice(0, all.length - 50).forEach((k) => { delete known[k]; });
      }
      await this.state.storage.put("pin_guard", pg);
      return this.json({ ok: true, allowed: true, day: pg.day, n: pg.n });
    }
    if (op === "state") {
      return this.json({ ok: true, bookCooldownUntil: this.bookCooldownUntil || 0, eventCooldownUntil: this.eventCooldownUntil || 0, eventNextAllowedAt: this.eventNextAllowedAt || 0, cooldownUntil: this.cooldownUntil, cooldownRemainingMs: Math.max(0, this.cooldownUntil - now0), cooldownReason: this.cooldownReason, activeKey: this.activeKey, activeSince: this.activeSince, activeAgeMs: this.activeSince ? Math.max(0, now0 - this.activeSince) : 0, nextAllowedAt: this.nextAllowedAt, nextAllowedInMs: Math.max(0, this.nextAllowedAt - now0), gapMs: this.gapMs, lastUpstreamStartAt: this.lastUpstreamStartAt || null, lastUpstreamEndAt: this.lastUpstreamEndAt || null, lastUpstreamRoute: this.lastUpstreamRoute, lastSincePreviousStartMs: this.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs, lastUpstreamTrace: this.lastUpstreamTrace, consecutive429: this.consec, okStreak: this.okStreak, stats: this.stats });
    }
    if (op === "report") {
      const rk = String(body.key || "");
      const currentStart = Number(body.upstreamRequestStartEpochMs) || 0;
      const currentEnd = Number(body.upstreamResponseEndEpochMs) || 0;
      const previousStart = this.lastUpstreamStartAt;
      const previousEnd = this.lastUpstreamEndAt;
      const previousRoute = this.lastUpstreamRoute;
      if (currentStart > 0) {
        this.lastSincePreviousStartMs = previousStart > 0 ? currentStart - previousStart : null;
        this.lastSincePreviousResponseEndMs = previousEnd > 0 ? currentStart - previousEnd : null;
        this.lastUpstreamStartAt = currentStart;
        this.lastUpstreamEndAt = currentEnd > 0 ? currentEnd : Date.now();
        this.lastUpstreamRoute = body.route || null;
        if (body.requestTrace && typeof body.requestTrace === "object") this.lastUpstreamTrace = body.requestTrace;
      }
      const owned = !!rk && this.activeKey === rk;
      const seen = this.countedReports && typeof this.countedReports === "object" ? this.countedReports : this.countedReports = {}, t0 = Date.now();
      Object.keys(seen).filter((k) => !(Number(seen[k]) > t0 - 3600000)).forEach((k) => { delete seen[k]; });
      const mark = !rk ? "" : currentStart > 0 ? [rk, currentStart, currentEnd, body.kind || ""].join("|") : [rk, body.kind || "", body.rateLimited ? "no" : "ok"].join("|");
      if (mark && seen[mark] && (currentStart > 0 || !owned && Number(seen[mark]) > t0 - 60000)) return this.json({ ok: true, released: false, duplicate: true, nextAllowedAt: this.nextAllowedAt });
      if (mark) { seen[mark] = t0; Object.keys(seen).sort((a, b) => seen[b] - seen[a]).slice(100).forEach((k) => { delete seen[k]; }); }
      if (owned) {
        this.inflight.delete(rk);
        this.activeKey = null;
        this.activeSince = 0;
        this.nextAllowedAt = Math.max(this.nextAllowedAt, Date.now() + this.gapMs);
        if (String(body.kind || "") === "event") {
          this.eventNextAllowedAt = Math.max(this.eventNextAllowedAt || 0, Date.now() + (this.eventGapMs || SB_EVENT_GAP_MS));
        }
      }
      if (body.rateLimited) {
        const ms = await this.noteRateLimit(Number(body.retryAfterMs) || SB_GATE_DEFAULT_COOLDOWN_MS, { route: body.route, key: rk, httpStatus: body.httpStatus, appCode: body.appCode, kind: body.kind, requestId: body.requestId || null, requestTrace: body.requestTrace || null, upstreamBodySnippet: body.upstreamBodySnippet || null });
        const until = String(body.kind || "") === "book" ? this.bookCooldownUntil : this.cooldownUntil;
                return this.json({ ok: true, cooldownUntil: until, cooldownRemainingMs: Math.max(0, until - Date.now()), retryAfter: Math.max(1, Math.ceil(ms / 1000)), released: owned, nextAllowedAt: this.nextAllowedAt, previousUpstreamRequestStartEpochMs: previousStart || null, previousUpstreamResponseEndEpochMs: previousEnd || null, previousUpstreamRoute: previousRoute, sincePreviousStartMs: this.lastSincePreviousStartMs, sincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs });
      }
      const status = Number(body.httpStatus) || 0;
      const appCode = body.appCode == null ? null : Number(body.appCode);
      if (status >= 200 && status < 400 && (appCode == null || appCode === 10000)) await this.noteOk(String(body.kind || ""));
      else {
        this.stats.errors++; this.okStreak = 0;
        await this.persistGateState();
      }
      return this.json({ ok: true, released: owned, nextAllowedAt: this.nextAllowedAt, previousUpstreamRequestStartEpochMs: previousStart || null, previousUpstreamResponseEndEpochMs: previousEnd || null, previousUpstreamRoute: previousRoute, sincePreviousStartMs: this.lastSincePreviousStartMs, sincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs });
    }
    if (op === "ensurealarm") {
      return this.ensureAlarmOp();
    }
    if (op === "repair" || op === "repaircfg") {
      return this.repairOp(Object.assign({}, body, { mode: op === "repair" ? "state" : "cfg" }));
    }
    if (op === "settlecfg") {
      return this.settleOp(Object.assign({}, body, { mode: "cfg" }));
    }
    if (op === "storageInventory") {
      const viewerUser = body && body.viewerUser ? String(body.viewerUser) : "";
      const DO_INV_CAP = 100000;
      const entries = [];
      let cursor = undefined, pages = 0, truncated = false;
      try {
        for (;;) {
          const page = await this.state.storage.list(cursor ? { startAfter: cursor, limit: 500 } : { limit: 500 });
          pages++;
          const pageKeys = page && typeof page.keys === "function" ? Array.from(page.keys()) : page instanceof Map ? Array.from(page.keys()) : Array.isArray(page) ? page.map(e => e.key) : [];
          if (!pageKeys.length) break;
          for (const k of pageKeys) {
            const v = await this.state.storage.get(k);
            let bytes = null, kind = typeof v;
            if (v !== null && typeof v === "object") {
              try { bytes = JSON.stringify(v).length; } catch (_e) { bytes = null; kind = "object"; }
            } else if (v !== undefined) { try { bytes = String(v).length; } catch (_e2) { bytes = null; } }
            entries.push({ key: k, kind: kind, bytes: bytes, dataBearing: !(k === "gate_state" || k === "cooldown") });
          }
          if (entries.length >= DO_INV_CAP) { truncated = pageKeys.length === 500; break; }
          if (pageKeys.length < 500) break;
          const nextCursor = pageKeys[pageKeys.length - 1];
          if (nextCursor === cursor) break;
          cursor = nextCursor;
        }
      } catch (_eList) {
        return this.json({ ok: false, error: "storage_list_failed", detail: String(_eList && _eList.message || _eList), note: "an enumeration error is never reported as a complete inventory" }, 500);
      }
      let alarm = null;
      try { alarm = await this.state.storage.getAlarm(); } catch (_eA) {}
      const rep = this.repairSnapshot(), settle = this.settleSnapshot();
      const _redactUser = (u) => (!u ? null : (viewerUser && u === viewerUser ? u : "<redacted>"));
      const repRed = Object.assign({}, rep, { userKey: _redactUser(rep.userKey) });
      const settleRed = Object.assign({}, settle, { userKey: _redactUser(settle.userKey) });
      return this.json({ ok: true, readOnly: true, doName: SB_GATE_NAME, entries: entries, alarm: alarm, counts: { total: entries.length, dataBearing: entries.filter(e => e.dataBearing).length, operational: entries.filter(e => !e.dataBearing).length }, pagination: { pages: pages, truncated: truncated, cap: DO_INV_CAP, complete: !truncated }, writers: { repair: { enabled: !!(this.repCfg && this.repCfg.enabled), queueDepth: Array.isArray(this.repSt && this.repSt.queue) ? this.repSt.queue.length : null, counts: (this.repSt && this.repSt.counts) || null }, settle: { enabled: !!(this.settleCfg && this.settleCfg.enabled), state: this.settleSt ? { phase: this.settleSt.phase || null } : null } }, snapshots: { repair: repRed, settle: settleRed } });
    }
    if (op === "diag") {
      const covered = (s) => Object.assign({}, s, { userKey: s && s.userKey ? "<redacted>" : null });
      return this.json({ ok: true, bookCooldownUntil: this.bookCooldownUntil || 0, eventCooldownUntil: this.eventCooldownUntil || 0, eventNextAllowedAt: this.eventNextAllowedAt || 0, cooldownUntil: this.cooldownUntil, cooldownRemainingMs: Math.max(0, this.cooldownUntil - now0), cooldownReason: this.cooldownReason, activeKey: this.activeKey, activeSince: this.activeSince, activeAgeMs: this.activeSince ? Math.max(0, now0 - this.activeSince) : 0, nextAllowedAt: this.nextAllowedAt, nextAllowedInMs: Math.max(0, this.nextAllowedAt - now0), gapMs: this.gapMs, lastUpstreamStartAt: this.lastUpstreamStartAt || null, lastUpstreamEndAt: this.lastUpstreamEndAt || null, lastUpstreamRoute: this.lastUpstreamRoute, lastSincePreviousStartMs: this.lastSincePreviousStartMs, lastSincePreviousResponseEndMs: this.lastSincePreviousResponseEndMs, lastUpstreamTrace: this.lastUpstreamTrace, consecutive429: this.consec, okStreak: this.okStreak, stats: this.stats, repair: covered(this.repairSnapshot()), settle: covered(this.settleSnapshot()) });
    }
    if (op !== "lease") return this.json({ ok: false, error: "bad_op" }, 400);

    const key = String(body.key || "");
    if (!key) return this.json({ ok: false, error: "missing_key" }, 400);
    const now = Date.now();
    if (this.activeKey) {
      const activeAge = now - this.activeSince;
      if (activeAge < SB_GATE_LEASE_TTL_MS) {
        this.stats.shared++;
        return this.json({ ok: false, status: "busy", retryAfterMs: Math.max(250, SB_GATE_LEASE_TTL_MS - activeAge), activeKey: this.activeKey });
      }
      this.inflight.delete(this.activeKey);
      this.activeKey = null;
      this.activeSince = 0;
      this.nextAllowedAt = Math.max(this.nextAllowedAt, now + this.gapMs);
      this.stats.errors++;
    }
    if (String(body.kind || "") === "book" && this.bookCooldownUntil > now) {
      this.stats.cooldownHits++;
      return this.json({ ok: false, status: "cooldown", retryAfter: Math.max(1, Math.ceil((this.bookCooldownUntil - now) / 1000)), cooldownUntil: this.bookCooldownUntil, cooldownReason: "booking_rate_limited", waitMs: 0 });
    }
    if (this.cooldownUntil > now && String(body.kind || "") !== "book") {
      this.stats.cooldownHits++;
      return this.json({ ok: false, status: "cooldown", retryAfter: Math.max(1, Math.ceil((this.cooldownUntil - now) / 1000)), cooldownUntil: this.cooldownUntil, cooldownReason: this.cooldownReason, waitMs: 0 });
    }
    if (String(body.kind || "") === "event" && this.eventCooldownUntil > now) {
      this.stats.cooldownHits++;
      return this.json({ ok: false, status: "cooldown", retryAfter: Math.max(1, Math.ceil((this.eventCooldownUntil - now) / 1000)), cooldownUntil: this.eventCooldownUntil, cooldownReason: "event_penalty_freeze", waitMs: 0 });
    }
    const waitMs = Math.max(Math.max(0, this.nextAllowedAt - now), String(body.kind || "") === "event" ? Math.max(0, (this.eventNextAllowedAt || 0) - now) : 0);
    const maxWaitRaw = Number(body.maxWaitMs);
    const maxWait = maxWaitRaw == null || !isFinite(maxWaitRaw) ? Infinity : Math.max(0, maxWaitRaw);
    if (waitMs > maxWait) {
      return this.json({ ok: false, status: "busy", retryAfter: Math.max(1, Math.ceil(waitMs / 1000)), waitMs: waitMs });
    }
    this.activeKey = key;
    this.activeSince = now;
    this.inflight.set(key, now);
    try {
      await this.persistGateState();
    } catch (e) {
      this.inflight.delete(key);
      this.activeKey = null;
      this.activeSince = 0;
      throw e;
    }
    return this.json({ ok: true, status: "granted", waitMs: waitMs, activeSince: now, nextAllowedAt: this.nextAllowedAt, gapMs: this.gapMs });
  }
