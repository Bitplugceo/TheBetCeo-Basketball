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
