/* PART of new-worker.js. Inside SportyBetGate, piece 1 of 3. */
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
