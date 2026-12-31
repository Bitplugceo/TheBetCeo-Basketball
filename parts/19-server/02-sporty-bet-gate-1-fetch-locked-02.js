/* PART of new-worker.js. Inside SportyBetGate, piece 1 of 3. */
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
