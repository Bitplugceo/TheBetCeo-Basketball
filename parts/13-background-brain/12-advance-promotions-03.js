/* PART of index.html. Inside , piece 8 of 11. */
  function advancePromotions(prev, experiments, rows, opts) {
    opts = opts || {};
    var now = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var reg = migrateRegistry(prev && prev.entries ? prev : null, now);
    reg.policy = PROMOTION_POLICY; reg.canaryPolicy = CANARY_POLICY; reg.monitorPolicy = MONITOR_POLICY; reg.minPractical = MIN_PRACTICAL; reg.authority = PROMOTION_AUTHORITY; reg.engine = VERSION;
    if (opts.tests) reg.tests = opts.tests;
    var changes = [];
    function log(entry, from, to, why, extra) {
      entry.history = (entry.history || []).concat([Object.assign({ atMs: now, from: from, to: to, why: why }, extra || {})]).slice(-PROMOTION_POLICY.maxHistory);
      changes.push(Object.assign({ key: entry.key, scope: entry.scope, kind: entry.kind, from: from, to: to, why: why }, extra || {}));
    }
    function archive(list, item) { return (list || []).concat([item]).slice(-PROMOTION_POLICY.maxArchive); }
    function summary(s, kind) { return s ? Object.assign({ version: s.version, fingerprint: s.fingerprint }, kind === "projection" ? { cfg: s.cfg } : { value: s.value }) : null; }
    Object.keys(reg.entries).sort().forEach(function (key) {
      var e = reg.entries[key];
      if (!e || !KINDS[e.kind]) return;
      if (e.challenger) {
        var ch = e.challenger, inc = incumbentOf(reg, e.kind, e.scope);
        var used0 = Array.isArray(ch.passLooksUsed) ? ch.passLooksUsed : [];
        var cm = canaryMonitor(freshDiffs(rows, e.kind, e.scope, ch, inc.setting, ch.sinceMs || 0), { practical: MIN_PRACTICAL[e.kind], ageMs: now - (ch.sinceMs || now), seed: key + "|canary|" + ch.version, looksUsed: used0 });
        var pv = cm.verdict === "PASS" && e.kind === "projection" ? pastVerdict(opts.past, e.scope, cfgId(ch.cfg), cfgId(inc.setting.cfg || LIVE_BASELINE)) : null;
        if (pv && pv.wait) { ch.monitor = Object.assign({}, cm, { verdict: "WAIT", looksUsed: used0, reason: cm.reason + "; it waits, because " + pv.why }); ch.passLooksUsed = used0; syncMirror(e); return; }
        if (pv && !pv.ok) Object.assign(cm, { verdict: "EXPIRE", reason: cm.reason + ", but not on the past seasons: " + pv.why });
        ch.monitor = cm;
        ch.passLooksUsed = cm.looksUsed || used0;
        if (cm.verdict === "PASS") {
          var old = e.champion;
          if (old) e.championHistory = archive(e.championHistory, Object.assign({}, old, { toMs: now, ended: "REPLACED", replacedBy: ch.version }));
          e.champion = Object.assign(summary(ch, e.kind), { sinceMs: now, canarySinceMs: ch.sinceMs, evidence: pv ? Object.assign({}, ch.evidence, { past: { n: pv.n, d: pv.d, se: pv.se, league: pv.league } }) : ch.evidence, explanation: ch.explanation, canaryResult: cm, experimentId: ch.experimentId || null,
            predecessor: old ? Object.assign(summary(old, e.kind), { setting: settingOf(e.kind, old) }) : { version: null, fingerprint: null, setting: inc.setting, source: inc.source } });
          e.challenger = null; e.lastOutcome = "CHAMPION"; delete e.championMonitor;
          log(e, "CANARY", "CHAMPION", "v" + e.champion.version + " " + cm.reason + (old ? "; previous champion v" + old.version + " archived" : ""), { version: e.champion.version });
        } else if (cm.verdict === "ROLLBACK" || cm.verdict === "EXPIRE") {
          var outcome = cm.verdict === "ROLLBACK" ? "ROLLED_BACK" : "EXPIRED";
          e.rejected = archive(e.rejected, Object.assign(summary(ch, e.kind), { sinceMs: ch.sinceMs, atMs: now, outcome: outcome, reason: cm.reason, monitor: cm, experimentId: ch.experimentId || null }));
          e.challenger = null; e.lastOutcome = outcome;
          log(e, "CANARY", outcome, "challenger v" + ch.version + ": " + cm.reason + (e.champion ? "; champion v" + e.champion.version + " stays live" : "; " + withoutOwn(reg, e, "stays live")), { version: ch.version });
        }
      } else if (e.champion) {
        var cp = e.champion, pred = cp.predecessor && cp.predecessor.setting ? cp.predecessor.setting : defaultSetting(e.kind, e);
        var mon = championMonitor(freshDiffs(rows, e.kind, e.scope, cp, pred, cp.sinceMs || 0), { sinceMs: cp.sinceMs || null });
        e.championMonitor = mon;
        if (mon.verdict === "ROLLBACK") {
          e.championHistory = archive(e.championHistory, Object.assign({}, cp, { toMs: now, ended: "ROLLED_BACK", reason: mon.reason }));
          e.rejected = archive(e.rejected, Object.assign(summary(cp, e.kind), { sinceMs: cp.sinceMs, atMs: now, outcome: "ROLLED_BACK", reason: mon.reason, monitor: mon }));
          var pv = cp.predecessor && cp.predecessor.version, restore = null;
          if (pv) for (var i = e.championHistory.length - 1; i >= 0 && !restore; i--) if (e.championHistory[i].version === pv && e.championHistory[i].fingerprint === cp.predecessor.fingerprint) restore = e.championHistory[i];
          if (restore) {
            e.champion = Object.assign(summary(restore, e.kind), { sinceMs: now, restoredAtMs: now, restoredAfter: cp.version, evidence: restore.evidence || null, explanation: restore.explanation || "", predecessor: restore.predecessor || null });
          } else e.champion = null;
          e.lastOutcome = "ROLLED_BACK"; delete e.championMonitor;
          log(e, "CHAMPION", restore ? "CHAMPION" : "DEFAULT", "champion v" + cp.version + " rolled back (" + mon.reason + "); " + (restore ? "previous champion v" + restore.version + " restored exactly" : withoutOwn(reg, e, "is live again")), { rolledBack: cp.version, restored: restore ? restore.version : null });
        }
      }
      syncMirror(e);
    });
    (experiments || []).forEach(function (ex) {
      if (!ex || ex.status !== PROMOTION.VALIDATED) return;
      var kind = EXPERIMENT_KIND[ex.experiment];
      if (!kind) return;
      if (!(ex.events >= PROMOTION_POLICY.canaryEntryMinEvents)) { ex.promotionNote = "VALIDATED; a live canary needs >= " + PROMOTION_POLICY.canaryEntryMinEvents + " gate-verified events (has " + ex.events + ")"; return; }
      var key = kind + ":" + ex.scope;
      var e = reg.entries[key] || newEntry(key, kind, ex.scope);
      var cand = kind === "projection" ? { cfg: ex.candidateCfg } : { value: kind === "advanced" ? ex.chosenW : ex.chosenThreshold };
      if (kind === "projection" ? !cand.cfg : !fin(cand.value)) return;
      if (e.challenger) { ex.promotionNote = "a canary (v" + e.challenger.version + ") is already running in this scope"; return; }
      if (e.champion && sameSetting(kind, e.champion, cand)) { ex.promotionNote = "the candidate is the current champion"; return; }
      var inc = incumbentOf(reg, kind, ex.scope);
      if (kind === "threshold" && inc.source === "default") inc = { source: "default", setting: { value: num(ex.currentThreshold) } };
      if (sameSetting(kind, inc.setting, cand)) { ex.promotionNote = "the candidate equals the live setting"; return; }
      if (ex.incumbentFingerprint !== fingerprintOf(incumbentKey(kind, inc.setting))) { ex.promotionNote = "the live setting changed since this experiment; it is re-run against the new incumbent"; return; }
      var fp = settingFp(kind, ex.scope, cand);
      var cool = (e.rejected || []).filter(function (r) { return r.fingerprint === fp && now - (r.atMs || 0) < PROMOTION_POLICY.rollbackCooldownMs; })[0];
      if (cool) { ex.promotionNote = "this exact setting was " + cool.outcome + " less than 30 days ago"; return; }
      var pv = kind === "projection" ? pastVerdict(opts.past, ex.scope, cfgId(cand.cfg), cfgId(inc.setting.cfg || LIVE_BASELINE)) : null;
      if (pv && !pv.ok) { ex.promotionNote = (pv.wait ? "waits, because " : "not on trial: ") + pv.why; return; }
      if (kind === "threshold" && !e.champion && inc.source === "default") e.defaultValue = num(ex.currentThreshold);
      var isThr = kind === "threshold" || kind === "thrmult", best = (ex.validation && ex.validation.filter ? ex.validation.filter(function (x) { return x.id === ex.candidate; })[0] : null) || {};
      var evidence = isThr
        ? { events: ex.events, validationN: ex.validation && ex.validation.n, validationHitRate: ex.validation && ex.validation.hitRate, gainPerEvent: ex.validation && ex.validation.gainPerEvent, gainCI: ex.validation && ex.validation.gainCI, p: ex.test && ex.test.p, pRunHolm: ex.test && ex.test.pRunHolm, look: ex.test && ex.test.look, forwardN: ex.forward && ex.forward.n, forwardHitRate: ex.forward && ex.forward.hitRate, forwardGain: ex.forward && ex.forward.gainPerEvent }
        : { events: ex.events, valN: best.valN, valDelta: best.valDelta, valCI: best.valCI, pHolm: best.pHolm, pRunHolm: ex.test && ex.test.pRunHolm, look: ex.test && ex.test.look, forwardN: ex.forward && ex.forward.n, forwardDelta: ex.forward && ex.forward.delta, gain: ex.forward && ex.forward.delta != null ? -ex.forward.delta : null, gainBasis: "forward games, not used for the choice; valDelta is the number it was chosen by" };
      if (pv) evidence.past = { n: pv.n, d: pv.d, se: pv.se, league: pv.league };
      var version = [e.champion].concat(e.championHistory || [], e.rejected || []).reduce(function (n, x) { return Math.max(n, (Number(x && x.version) || 0) + 1); }, e.nextVersion || 1);
      e.nextVersion = version + 1;
      var prevVal = inc.setting ? (kind === "projection" ? inc.setting.cfg : inc.setting.value) : null;
      e.challenger = Object.assign({ version: version, fingerprint: fp, sinceMs: now, experimentId: ex.experimentId || null, hypothesisId: ex.hypothesisId || null, dataFingerprint: ex.dataFingerprint || null, evidence: evidence, validatedUnder: VERSION,
        control: inc.source === "default" ? "default" : { source: inc.source, version: inc.version, fingerprint: inc.fingerprint } }, kind === "projection" ? { cfg: cand.cfg } : { value: Number(cand.value) });
      e.challenger.explanation = promotionExplain({ kind: kind, scope: ex.scope, cfg: cand.cfg, value: cand.value, previous: kind === "projection" ? null : prevVal, evidence: evidence });
      var from = e.champion ? "CHAMPION" : (reg.entries[key] ? e.state || "DEFAULT" : "VALIDATED");
      reg.entries[key] = e;
      syncMirror(e);
      log(e, from, "CANARY", "v" + version + ": " + e.challenger.explanation, { version: version });
    });
    reg.updatedAtMs = now;
    return { registry: reg, changes: changes };
  }
