/* PART of index.html. Inside , piece 8 of 11. */
  function incumbentOf(reg, kind, scope) {
    var entries = reg && reg.entries || {}, e = entries[kind + ":" + scope];
    if (e && e.champion) return { source: "champion", scope: scope, version: e.champion.version, fingerprint: e.champion.fingerprint, setting: settingOf(kind, e.champion) };
    var parts = String(scope).split("|");
    if (parts[0] !== "ALL") {
      var a = entries[kind + ":ALL|" + parts[1]];
      if (a && a.champion) return { source: "pooled-champion", scope: "ALL|" + parts[1], version: a.champion.version, fingerprint: a.champion.fingerprint, setting: settingOf(kind, a.champion) };
    }
    return { source: "default", setting: defaultSetting(kind, e) };
  }
  function incumbentKey(kind, setting) { return kind === "projection" ? "cfg:" + cfgId(setting.cfg || LIVE_BASELINE) : (kind === "advanced" ? "w:" : "t:") + (setting.value == null ? "null" : Number(setting.value)); }

  function freshDiffs(rows, kind, scope, cand, ctrl, sinceMs) {
    var fresh = scopeRows(rows, scope).filter(function (r) { return r.eventMs > sinceMs && r.capturedAtMs > sinceMs && r.gateOk; });
    if (kind === "threshold" || kind === "thrmult") {
      var cv = Number(cand && cand.value), ov = ctrl && ctrl.value != null ? Number(ctrl.value) : NaN;
      if (!isFinite(cv) || !isFinite(ov)) return [];
      return perEventChrono(thresholdPopulation(fresh, kind === "thrmult"), function (r) { return -rowReturn(r, cv) + rowReturn(r, ov); });
    }
    if (kind === "advanced") {
      var nw = Number(cand && cand.value), ow = ctrl && ctrl.value != null ? Number(ctrl.value) : 0;
      return perEventChrono(fresh.filter(function (r) { return r.observed && r.actual !== null && r.advProjection !== null && r.advBase !== null; }), function (r) {
        var a = advReplay(r, nw), b = advReplay(r, ow);
        return isFinite(a) && isFinite(b) ? Math.abs(a - r.actual) - Math.abs(b - r.actual) : NaN;
      });
    }
    var cc = cand && cand.cfg, oc = ctrl && ctrl.cfg || LIVE_BASELINE;
    if (!cc) return [];
    return perEventChrono(fresh.filter(function (r) { return r.observed && r.replayable && windowOk(r, cc) && windowOk(r, oc); }), function (r) {
      var a = deltaReplay(r, cc), b = deltaReplay(r, oc);
      return isFinite(a) && isFinite(b) ? Math.abs(a - r.actual) - Math.abs(b - r.actual) : NaN;
    });
  }
  function scopeWho(scope) {
    var parts = String(scope).split("|");
    return parts[0] === "ALL" ? "every eligible league's " + parts[1] + " market" : parts[0] + " " + parts[1];
  }
  function promotionExplain(entry) {
    var ev = entry.evidence || {};
    if (entry.kind === "thrmult") return "Edge threshold: " + scopeWho(entry.scope) + " now uses " + entry.value + "x each league's own; validation gain " + (ev.gainPerEvent == null ? "?" : ev.gainPerEvent) + " score per game on unseen games, forward gain " + (ev.forwardGain == null ? "?" : ev.forwardGain) + ".";
    if (entry.kind === "threshold") return "Edge threshold for " + entry.scope + " changed to " + entry.value + " points: validation gain " + (ev.gainPerEvent == null ? "?" : ev.gainPerEvent) + " score per game on unseen games; held on the forward games.";
    if (entry.kind === "advanced") return "Advanced stats: " + scopeWho(entry.scope) + " projection now uses " + round(entry.value * 100, 0) + "% of the advanced-stats projection; error on unseen games lower by " + (ev.forwardDelta == null ? "an amount not measured yet, in" : round(-ev.forwardDelta, 3)) + " points per game (on the games after the choice).";
    var c = entry.cfg || {};
    return "Projection blend for " + entry.scope + " set to Last-" + c.window + ", offence weight " + c.wOff + ", H2H cap " + c.hCap + ", recency lambda " + (c.lam || 0) + (c.f === 2 ? ", distance from the league average counted " + 2 * c.g + " times" : "") + "." + (ev.past ? " On " + ev.past.n + " past games" + (ev.past.league ? " of the league" : "") + " it was " + Math.abs(ev.past.d) + " points a game nearer." : "");
  }

  function syncMirror(e) {
    var ch = e.challenger, cp = e.champion, isP = e.kind === "projection";
    delete e.cfg; delete e.value; delete e.championSinceMs; delete e.monitor;
    if (ch) {
      e.state = "CANARY"; e.sinceMs = ch.sinceMs; e.stateAtMs = ch.sinceMs;
      if (isP) e.cfg = ch.cfg; else e.value = ch.value;
      e.previous = cp ? (isP ? cp.cfg : cp.value) : (isP ? null : e.kind === "thrmult" ? 1 : e.kind === "advanced" ? null : (e.defaultValue != null ? e.defaultValue : null));
      e.explanation = ch.explanation; e.evidence = ch.evidence; e.monitor = ch.monitor || null;
    } else if (cp) {
      e.state = "CHAMPION"; e.sinceMs = cp.sinceMs; e.stateAtMs = cp.sinceMs; e.championSinceMs = cp.sinceMs;
      if (isP) e.cfg = cp.cfg; else e.value = cp.value;
      e.previous = cp.predecessor && cp.predecessor.setting ? (isP ? cp.predecessor.setting.cfg : cp.predecessor.setting.value) : null;
      e.explanation = cp.explanation; e.evidence = cp.evidence; e.monitor = e.championMonitor || null;
    } else {
      e.state = e.lastOutcome && e.lastOutcome !== "CHAMPION" ? e.lastOutcome : "DEFAULT";
      e.previous = null;
    }
    e.canaryShare = e.canaryShare || PROMOTION_POLICY.canaryShare;
    return e;
  }
  function newEntry(key, kind, scope) {
    return { key: key, kind: kind, scope: scope, v: REGISTRY_VERSION, champion: null, challenger: null, championHistory: [], rejected: [], history: [], nextVersion: 1, canaryShare: PROMOTION_POLICY.canaryShare, defaultValue: null, authority: PROMOTION_AUTHORITY };
  }

  function validateRegistry(reg) {
    var errors = [];
    if (!reg || typeof reg !== "object") return { ok: false, errors: ["not an object"] };
    if (reg.v !== 1 && reg.v !== 2) errors.push("unknown version " + reg.v);
    if (!reg.entries || typeof reg.entries !== "object" || Array.isArray(reg.entries)) errors.push("entries missing");
    else Object.keys(reg.entries).forEach(function (k) {
      var e = reg.entries[k];
      if (!e || typeof e !== "object") { errors.push(k + ": not an object"); return; }
      if (e.key !== k) errors.push(k + ": key mismatch");
      if (!KINDS[e.kind]) errors.push(k + ": unknown kind " + e.kind);
      if (typeof e.scope !== "string" || k !== e.kind + ":" + e.scope) errors.push(k + ": scope mismatch");
      if (reg.v === 2) {
        ["championHistory", "rejected", "history"].forEach(function (f) { if (!Array.isArray(e[f])) errors.push(k + ": " + f + " not a list"); });
        [e.champion, e.challenger].forEach(function (s, i) {
          if (s == null) return;
          if (!(s.version > 0) || typeof s.fingerprint !== "string") errors.push(k + ": " + (i ? "challenger" : "champion") + " without version/fingerprint");
          if (e.kind === "projection" ? !(s.cfg && typeof s.cfg === "object" && !Array.isArray(s.cfg)) : !fin(s.value)) errors.push(k + ": " + (i ? "challenger" : "champion") + " without a setting");
        });
      }
    });
    if (reg.tests != null && (typeof reg.tests !== "object" || Array.isArray(reg.tests))) errors.push("tests ledger malformed");
    return { ok: errors.length === 0, errors: errors };
  }

  function migrateRegistry(prev, nowMs) {
    if (!prev || typeof prev !== "object" || !prev.entries || typeof prev.entries !== "object" || Array.isArray(prev.entries) || prev.v !== 1 && prev.v !== REGISTRY_VERSION) return { v: REGISTRY_VERSION, entries: {}, tests: {} };
    var reg = JSON.parse(JSON.stringify(prev));
    reg.tests = reg.tests && typeof reg.tests === "object" ? reg.tests : {};
    if (reg.v === REGISTRY_VERSION) return reg;
    Object.keys(reg.entries).sort().forEach(function (k) {
      var e = reg.entries[k];
      if (!e || typeof e !== "object" || e.v === REGISTRY_VERSION) return;
      var kind = e.kind, n = newEntry(k, kind, e.scope);
      n.history = Array.isArray(e.history) ? e.history.slice() : [];
      n.canaryShare = e.canaryShare || PROMOTION_POLICY.canaryShare;
      n.migratedFromV1 = { atMs: nowMs || null, state: e.state };
      var isP = kind === "projection";
      var cur = isP ? { cfg: e.cfg } : { value: e.value };
      var prv = e.previous == null ? null : isP ? { cfg: e.previous } : { value: e.previous };
      var hadChampion = n.history.some(function (h) { return h && h.to === "CHAMPION"; });
      var prevIsChampion = !!prv && (isP || kind === "advanced" || hadChampion);
      function rec(s, version, sinceMs, extra) { return Object.assign({ version: version, fingerprint: settingFp(kind, e.scope, s), sinceMs: sinceMs || null }, isP ? { cfg: s.cfg } : { value: Number(s.value) }, extra || {}); }
      if (e.state === "CANARY") {
        if (prevIsChampion) n.champion = rec(prv, n.nextVersion++, e.championSinceMs || null, { migrated: true, explanation: "champion carried over from the v1 registry" });
        else if (prv && kind === "threshold") n.defaultValue = Number(prv.value);
        n.challenger = rec(cur, n.nextVersion++, e.sinceMs, { evidence: e.evidence || null, explanation: e.explanation || "", monitor: e.monitor || null, validatedUnder: "bb-evidence-v1.0.0", migrated: true, control: n.champion ? { version: n.champion.version, fingerprint: n.champion.fingerprint } : "default" });
      } else if (e.state === "CHAMPION") {
        if (prv && kind === "threshold" && !hadChampion) n.defaultValue = Number(prv.value);
        n.champion = rec(cur, n.nextVersion++, e.championSinceMs || e.sinceMs, { evidence: e.evidence || null, explanation: e.explanation || "", migrated: true });
      } else if (cur.cfg || cur.value != null) {
        var last = n.history.slice(-1)[0];
        n.rejected.push(Object.assign({ version: n.nextVersion++, fingerprint: settingFp(kind, e.scope, cur), atMs: e.stateAtMs || null, outcome: e.state, reason: last && last.why || "", migrated: true }, isP ? { cfg: cur.cfg } : { value: Number(cur.value) }));
        n.lastOutcome = e.state;
      }
      reg.entries[k] = syncMirror(n);
    });
    reg.v = REGISTRY_VERSION;
    reg.migratedFrom = 1;
    return reg;
  }

  /* Design: No formula setting goes live without its result on past seasons. The backtest (tools/backtest-job.mjs) keeps for every setting how much
     nearer (minus) or further off it was than the live formula, over all past games and in each league. A league with 200 past games or more is judged
     by its own games; that a setting is nearer beyond chance may be proven there or over all games. It must also beat the setting it would replace.
     Without a result for the formula now live nothing new starts. Thresholds and the share of advanced stats have no past seasons to stand on (no old
     lines or box scores are kept) and keep their own tests. */
  var PAST_POLICY = Object.freeze({ minGames: 1000, minLeagueGames: 200, z: 1.645 });
  function pastVerdict(past, scope, candidateId, currentId) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    if (!past || !Array.isArray(past.settings) || !past.all) return { ok: false, wait: true, why: "the past seasons could not be read" };
    if (past.formula !== FORMULA_ID) return { ok: false, wait: true, why: "the past seasons have not been played again with formula " + FORMULA_ID + " yet" };
    var i = past.settings.indexOf(candidateId), j = past.settings.indexOf(currentId);
    if (i < 0 || j < 0) return { ok: false, wait: true, why: "the past seasons have not been played again with this setting yet" };
    function at(t, k) { return t && fin(t.n) && t.n > 0 && Array.isArray(t.d) && Array.isArray(t.se) && fin(t.d[k]) && fin(t.se[k]) && t.se[k] >= 0 ? { n: Array.isArray(t.k) ? fin(t.k[k]) ? t.k[k] : 0 : t.n, d: t.d[k], se: t.se[k] } : null; }
    function proven(x, min) { return !!x && x.n >= min && x.d + PAST_POLICY.z * x.se < 0; }
    var own = lg !== "ALL" && past.per && past.per[lg] ? past.per[lg][mk] : null;
    if (!(own && own.n >= PAST_POLICY.minLeagueGames)) own = null;
    var a = at(past.all[mk], i), o = at(own, i), x = o || a, now = at(o ? own : past.all[mk], j);
    if (!x || !now) return { ok: false, wait: false, why: "no past game can judge this market" };
    var out = { ok: false, wait: false, n: x.n, d: x.d, se: x.se, league: !!o }, told = "on " + x.n + " past games" + (o ? " of its own league" : "") + " it was " + Math.abs(x.d) + " points a game " + (x.d < 0 ? "nearer" : "further off") + " than the live formula";
    if (!(x.d < 0) || !(proven(o, PAST_POLICY.minLeagueGames) || proven(a, PAST_POLICY.minGames))) out.why = told + (x.d < 0 ? ", which can be chance" : "");
    else if (!(x.d < now.d)) out.why = told + ", the setting it would replace " + Math.abs(now.d);
    else { out.ok = true; out.why = told; }
    return out;
  }
  function pastSummary(past) {
    if (!past || !past.summary) return null;
    return { formula: past.formula, current: past.formula === FORMULA_ID, atMs: past.at, fromMs: past.from, toMs: past.to, laterFromMs: past.laterFrom, games: past.games, leagues: past.leagues, markets: past.summary };
  }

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
