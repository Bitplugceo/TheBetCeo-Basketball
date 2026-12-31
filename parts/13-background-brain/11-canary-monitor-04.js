/* PART of index.html. Inside , piece 7 of 11. */

  /* Design: A proven setting goes to 20% of games first, then to all of them when it stays better, and is rolled back by
     itself when it does not. */
  var PROMOTION_POLICY = Object.freeze({ canaryShare: 0.2, canaryMinEvents: CANARY_POLICY.minEvents, canaryEntryMinEvents: TIERS.promotion, rollbackCooldownMs: 30 * 86400000, maxHistory: 100, maxArchive: 50 });
  var PROMOTION_AUTHORITY = "owner order 2026-12-14: proven settings may go live (CANARY then CHAMPION, automatic rollback); BB-LEARNER-REPAIR-V2 2026-12-21: champion history kept, improvement required";
  var REGISTRY_VERSION = 2;
  var KINDS = { projection: 1, threshold: 1, thrmult: 1, advanced: 1 };
  var EXPERIMENT_KIND = { projection_blend: "projection", edge_threshold: "threshold", edge_threshold_mult: "thrmult", advanced_blend: "advanced" };

  function hash32(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function canaryArm(eventKey, share) {
    var s = share == null ? PROMOTION_POLICY.canaryShare : share;
    return (hash32("bb-canary|" + String(eventKey)) % 10000) < Math.round(s * 10000) ? "CANARY" : "CONTROL";
  }
  function rowReturn(r, t) {
    if (!(Math.abs(r.edge) >= t)) return 0;
    var o = sideOutcome(r);
    if (!o || o === "PUSH") return 0;
    return lineScore(o, paidOf(r));
  }
  function scopeRows(rows, scope) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    return rows.filter(function (r) { return r.market === mk && (lg === "ALL" || r.league === lg); });
  }
  function perEventChrono(rows, fn) {
    var acc = {};
    rows.forEach(function (r) {
      var v = fn(r);
      if (!isFinite(v)) return;
      var a = acc[r.eventKey] || (acc[r.eventKey] = { s: 0, n: 0, t: r.eventMs });
      a.s += v; a.n++; a.t = Math.min(a.t, r.eventMs);
    });
    return Object.keys(acc).sort(function (x, y) { return acc[x].t - acc[y].t || (x < y ? -1 : 1); }).map(function (k) { return { v: acc[k].s / acc[k].n, t: acc[k].t }; });
  }
  function thresholdPopulation(rows, relative) {
    var out = [];
    rows.forEach(function (r) {
      if (!r.settled || !r.gateOk || !r.decisionOk || !thresholdEligible(r)) return;
      var d = decisionView(r);
      if (relative) {
        var ref = d.thrRef > 0 ? d.thrRef : d.baseThreshold > 0 ? d.baseThreshold : null;
        if (!(ref > 0) || d.edge === null) return;
        d = Object.assign({}, d, { edge: d.edge / ref });
      }
      if (sideOutcome(d) !== null) out.push(d);
    });
    return out;
  }
  function settingOf(kind, x) { return kind === "projection" ? { cfg: x && x.cfg ? x.cfg : null } : { value: x && x.value != null ? Number(x.value) : null }; }
  function settingId(kind, s) { return kind === "projection" ? (s && s.cfg ? cfgId(s.cfg) : "default") : "v" + (s && s.value != null ? Number(s.value) : "default"); }
  function settingFp(kind, scope, s) { return fingerprintOf(kind + "|" + scope + "|" + settingId(kind, s)); }
  function sameSetting(kind, a, b) { if (!a || !b) return false; return kind === "projection" ? !!(a.cfg && b.cfg && sameCfg(a.cfg, b.cfg)) : a.value != null && b.value != null && Number(a.value) === Number(b.value); }
  function defaultSetting(kind, e) { return kind === "projection" ? { cfg: LIVE_BASELINE } : kind === "advanced" ? { value: 0 } : kind === "thrmult" ? { value: 1 } : { value: e && e.defaultValue != null ? Number(e.defaultValue) : null }; }
  /* what plays when a scope has no champion of its own: the champion of all leagues, else the default */
  function withoutOwn(reg, e, what) { var i = incumbentOf(reg, e.kind, e.scope); return i.source === "pooled-champion" ? "champion v" + i.version + " of all leagues " + what : "default " + what; }
