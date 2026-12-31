/* PART of index.html. */
var known = dis.filter(function (d) { return d.at <= cut; });
      for (var k = i; k < j; k++) {
        var g = list[k].rows;
        if (!g.some(function (r) { return outcome(r) !== null; })) continue;
        var oi = g.findIndex(function (r) { return r.oldLock === true; });
        if (oi < 0 && !g.some(function (r) { return r.oldLock === false; }) && typeof opts.oldChoose === "function") {
          try { oi = Number(opts.oldChoose(g)); } catch (_e) { oi = -1; }
        }
        if (!(oi >= 0 && oi < g.length)) continue;
        var ni = g.length > 1 ? chooseNew(g, st, opts) : oi;
        if (ni < 0) continue;
        var yo = outcome(g[oi]), yn = outcome(g[ni]);
        compared++;
        if (yo !== null) { if (yo) recOld.w++; else recOld.l++; }
        if (yn !== null) { if (yn) recNew.w++; else recNew.l++; }
        var ys = decide(tally(known)).rule === "evidence" ? yn : yo;
        if (ys !== null) { if (ys) recShown.w++; else recShown.l++; }
        if (oi !== ni && yo !== null && yn !== null) dis.push({ at: list[k].at, old: yo, neu: yn });
      }
      
      i = j;
    }
while (added < list.length) list[added++].rows.forEach(function (r) { addRow(st, r); });
    var t = tally(dis);
    return { matches: compared, disagreements: t.disagreements, oldWins: t.oldWins, newWins: t.newWins, current: recOld, evidence: recNew, shown: recShown, stats: st };
  }
  function tally(dis) {
    var recent = dis.slice(-CFG.WINDOW);
    return { disagreements: recent.length, oldWins: recent.reduce(function (s, d) { return s + d.old; }, 0), newWins: recent.reduce(function (s, d) { return s + d.neu; }, 0) };
  }
  function decide(bt) {
    var ready = bt && bt.disagreements >= CFG.MIN_DISAGREE;
    var rule = ready && bt.newWins - bt.oldWins >= Math.max(1, CFG.MARGIN_Z * Math.sqrt(bt.disagreements)) ? "evidence" : "current";
    var why = !bt || !bt.disagreements ? "the two rules have not disagreed on a settled match yet"
      : !ready ? "the rules disagreed on " + bt.disagreements + " settled match" + (bt.disagreements === 1 ? "" : "es") + " (" + CFG.MIN_DISAGREE + " needed): evidence rule won " + bt.newWins + ", current rule won " + bt.oldWins
      : "on the last " + bt.disagreements + " matches where they disagreed, the evidence rule won " + bt.newWins + " and the current rule won " + bt.oldWins +
        (rule === "evidence" ? "" : " (it needs a lead of " + Math.ceil(Math.max(1, CFG.MARGIN_Z * Math.sqrt(bt.disagreements))) + ")");
    return { rule: rule, why: why };
  }
  var cache = { sig: null, bt: null, live: null };
  function choose(cands, oldIdx, history, opts) {
    opts = opts || {};
    var out = { idx: oldIdx, oldIdx: oldIdx, newIdx: -1, rule: "current", why: "", parts: null, record: null };
    try {
      if (!(oldIdx >= 0)) return out;
      var sig = opts.sig != null ? String(opts.sig) : null;
      if (sig === null || sig !== cache.sig || !cache.bt) {
        var rows = (history || []).filter(Boolean);
        cache.bt = backtest(rows, opts);
        cache.live = buildStats(rows);
        cache.sig = sig;
      }
      var d = decide(cache.bt);
      out.newIdx = chooseNew(cands, cache.live, opts);
      var none = out.newIdx < 0; if (none) out.newIdx = oldIdx;
      out.rule = none ? "current" : d.rule; out.why = none ? "the evidence rule could not judge these picks" : d.why; out.record = cache.bt; out.none = none;
      out.idx = d.rule === "evidence" ? out.newIdx : oldIdx;
      out.parts = score(cands[out.idx], cache.live);
    } catch (_e) { out.idx = oldIdx; out.rule = "current"; out.why = "evidence rule unavailable"; }
    return out;
  }
  function describe(res) {
    if (!res || !(res.idx >= 0)) return "";
    var who = res.rule === "evidence" ? "evidence rule" : "current rule";
    var same = res.newIdx === res.oldIdx && !res.none ? " (both rules chose this pick)" : "";
    var s = res.parts, ev = s ? " Model " + (s.p * 100).toFixed(1) + "%" + (Math.abs(s.shift) >= 0.0005 ? ", record " + (s.shift > 0 ? "+" : "") + (s.shift * 100).toFixed(1) + " pts (" + s.leagueResults + " league / " + s.marketResults + " market results)" : "") + "." : "";
    return "🔒 Chosen by the " + who + same + ": " + res.why + "." + ev;
  }
  var api = { version: "LOCK-RANK-V1", config: CFG, gradeRank: gradeRank, buildStats: buildStats, score: score,
    chooseNew: chooseNew, backtest: backtest, decide: decide, choose: choose, describe: describe,
    resetCache: function () { cache = { sig: null, bt: null, live: null }; } };
  root.LockRankV1 = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
