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

