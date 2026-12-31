/* PART of index.html. */
(function () {
  "use strict";
  if (typeof window.installResultsView !== "function") return;
  /* Design: Results read "label : value". */
  var SHORT = { ft: "FT", h1: "1H", h2: "2H", q1: "Q1", q2: "Q2", q3: "Q3", q4: "Q4", hq: "Highest Q", lq: "Lowest Q" };
  function niceLeague(k) { var l = bbTrackerLeagueLabel(k); return l === k && /^[a-z0-9_]+$/.test(k) ? k.replace(/_/g, " ").toUpperCase() : l; }
  function margin(h, a, home, away) { var d = h - a; return (d === 0 ? "Level" : (d > 0 ? home : away) + " won by " + Math.abs(d)) + " : " + h + " - " + a; }
  function actualText(p, home, away) {
    var mk = String(p.marketKey || "").toLowerCase(), raw = p.actualScore;
    if (raw == null || raw === "" || !(raw = TableView.score(raw))) return "";
    if (MoreMarkets.has(mk)) return "Result : " + String(raw);
    var fs = typeof parseFinalScore === "function" ? parseFinalScore(String(raw)) : { home: NaN, away: NaN, total: NaN };
    if (mk === "winner" || mk === "handicap" || mk === "w_ou") {
      if (!Number.isFinite(fs.home) || !Number.isFinite(fs.away)) return String(raw);
      return margin(fs.home, fs.away, home, away) + (mk === "w_ou" ? " · Total : " + (fs.home + fs.away) : "");
    }
    var v = typeof actualForMarket === "function" ? actualForMarket(p) : NaN;
    if (!Number.isFinite(v)) return String(raw);
    var pre = /^h1_/.test(mk) ? "1H " : /^q1_/.test(mk) ? "Q1 " : "";
    if (/team_a$/.test(mk)) return pre + home + " : " + v;
    if (/team_b$/.test(mk)) return pre + away + " : " + v;
    return (SHORT[mk] || "Total") + " : " + v;
  }
  function pickText(p, home, away) {
    var mk = String(p.marketKey || "").toLowerCase(), line = p.lineAtPick != null ? p.lineAtPick : p.line;
    var raw = p.predictionText || p.pick || "";
    var t = MoreMarkets.has(mk) ? raw : /^(winner|handicap|w_ou)$/.test(mk) && typeof formatMarginPickForDisplay === "function"
      ? (mk === "handicap" ? bbTableText(p) : formatMarginPickForDisplay(raw, mk, home, away, line)) : formatTotalsPickWithLine(raw, mk, line);
    t = String(t || "").replace(/^TEAM A\b/i, home).replace(/^TEAM B\b/i, away);
    var mn = String(p.marketName || "").split("<")[0].trim();
    return (mn ? mn + " · " : "") + t;
  }
  function winPct(p) { var w = Number(p.winProbability), q = Number(p.pushProbability); if (p.winProbability == null || !Number.isFinite(w) || w < 0 || w > 1) return null; return Number.isFinite(q) && q >= 0 && q < 1 ? Math.min(1, w / (1 - q)) : w; }
  function rows() {
    var pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : [];
    return pool.filter(function (p) {
      return p && p.nowOff !== true && (typeof isRetainedMarketKey !== "function" || isRetainedMarketKey(p.marketKey)) && !/^\s*(NO PLAY|NAN)?\s*$/i.test(String(p.predictionText || p.pick || ""));
    }).map(function (p) {
      var home = p.homeTeam && (p.homeTeam !== "—" && p.homeTeam !== "NaN") ? p.homeTeam : "A", away = p.awayTeam && (p.awayTeam !== "—" && p.awayTeam !== "NaN") ? p.awayTeam : "B";
      var st = String(p.resultStatus || "pending").toLowerCase();
      var lv = null; try { lv = st === "pending" && p.eventId && typeof g_liveGameStatus !== "undefined" && g_liveGameStatus ? g_liveGameStatus.get(p.eventId) : null; if (lv && typeof bbLiveNormalizeInfo === "function") lv = bbLiveNormalizeInfo(lv); } catch (_e) { lv = null; }
      var t = safeParseDate(p.eventDate) || safeParseDate(p.createdAt);
      var act = actualText(p, home, away);
      if (!act && lv) { var h = Number(lv.homeScore != null ? lv.homeScore : lv.home), a = Number(lv.awayScore != null ? lv.awayScore : lv.away); if (bbLiveTeamAIsAway(p)) { var h0 = h; h = a; a = h0; } act = Number.isFinite(h) && Number.isFinite(a) ? "Live : " + h + " - " + a : "Live"; }
      return {
        matchKey: String(p.eventId || (home + "|" + away + "|" + (Math.abs(Number(t) || 0) < 8e15 ? new Date(Number(t) || 0).toISOString().slice(0, 10) : ""))),
        t: t, league: String(p.league || ""), leagueLabel: p.league ? niceLeague(p.league) : "Other",
        match: home + " vs " + away, pick: pickText(p, home, away), actual: act,
        status: TableView.isVoid(p) ? "void" : /^(win|loss|push|void)$/.test(st) ? st : lv ? "live" : "pending",
        grade: p.confidenceGrade || p.confidence, edge: p.edgePct, isLock: !!(window.bbOnePick && window.bbOnePick.locked(p)), win: winPct(p)
      };
    });
  }
  window.installResultsView({ storageKey: "bb_results_leagues_v1", rows: rows });
})();
