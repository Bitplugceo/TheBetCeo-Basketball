/* PART of index.html. */
(function () {
  "use strict";
  var PAIRS = { "227": "228", "228": "227", "69": "70", "70": "69", "__qx_q1a": "__qx_q1b", "__qx_q1b": "__qx_q1a" };
  var MK_INPUT = { ft: "ftMarket", h1: "h1Market", h2: "h2Market", team_a: "teamAMarket", team_b: "teamBMarket", h1_team_a: "h1TeamAMarket", h1_team_b: "h1TeamBMarket", q1: "q1Market", q2: "q2Market", q3: "q3Market", q4: "q4Market", q1_team_a: "teamAQ1Market", q1_team_b: "teamBQ1Market", hq: "hqMarket", lq: "lqMarket" };
  var TEAM_MK = { team_a: 1, team_b: 1, h1_team_a: 1, h1_team_b: 1, q1_team_a: 1, q1_team_b: 1 };
  function digits(v) { var t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, ""); return /^\d{1,12}$/.test(t) ? t : ""; }
  function lineOf(p) { var v = p && (p.lineAtPick != null ? p.lineAtPick : p.line); var n = Number(v); return v == null || v === "" || !isFinite(n) ? NaN : n; }
  function sideOf(p) { var t = String((p && (p.side || p.displayPick || p.pick)) || "").toUpperCase(); return /\bOVER\b/.test(t) ? "OVER" : /\bUNDER\b/.test(t) ? "UNDER" : ""; }
  function startOf(p) {
    var ms = typeof bbScheduledFixtureStartMs === "function" ? bbScheduledFixtureStartMs(p) : NaN;
    if (!(ms > 0) && p && p.eventDate && /\d{1,2}:\d{2}|^\d{10,13}$/.test(String(p.eventDate))) ms = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(p.eventDate) : Date.parse(p.eventDate);
    return Number(ms);
  }
  function teamsMatch(p, d) {
    var h = String(d.homeTeamName || d.homeName || ""), a = String(d.awayTeamName || d.awayName || "");
    return bbGameSides(p.homeTeam, p.awayTeam, startOf(p), h, a, d.estimateStartTime);
  }
  function identityFor(p, d, orient) {
    var mk = String(p.marketKey || "").toLowerCase(), input = MK_INPUT[mk];
    var ev = digits(d.__sb || d.eventId || d.id || p.__sid);
    if (!ev) return { why: "SportyBet event id missing" };
    if (mk === "handicap") {
      /* Design: a handicap is found by its line and its side; both are turned round when the bookmaker lists the two teams the other way */
      var hs = String(p.side || "").toLowerCase(), hl = lineOf(p), turn = orient === "reverse";
      if (hs !== "home" && hs !== "away" || !isFinite(hl) || p.homeAwayReversedWarning) return { why: "no side or line" };
      var os = turn ? hs === "home" ? "away" : "home" : hs, hx = bbSportyHandicapLadder(d.markets, d.homeTeamName, d.awayTeamName).filter(function (x) { return x.suspended !== true && Math.abs(x.line - (turn ? -hl : hl)) < 1e-6 && x.hids[os]; })[0];
      if (!hx) return { why: "SportyBet no longer offers handicap " + hl };
      return { book: { eventId: "sr:match:" + ev, marketId: hx.mid, specifier: hx.specifier, outcomeId: String(hx.hids[os]) }, line: null, providerLine: hx.line };
    }
    if (!input) return { why: "market not bookable here" };
    var side = sideOf(p), ln = lineOf(p);
    if (!side || !isFinite(ln)) return { why: "no side or line" };
    var f = null;
    (typeof BB_SPORTY_FIELDS !== "undefined" ? BB_SPORTY_FIELDS : []).forEach(function (x) { if (x[1] === input) f = x; });
    if (!f) return { why: "market not bookable here" };
    var fid = f[0];
    if (TEAM_MK[mk]) {
      var rev = !!(p.homeAwayReversedWarning || (p.snapshot && p.snapshot.fixtureMeta && p.snapshot.fixtureMeta.homeAwayReversedWarning));
      if ((orient === "reverse") !== rev) fid = PAIRS[String(fid)] || fid;
    }
    var r = bbSportyResolveField(d.markets, [fid, input, f[2]], d.homeTeamName, d.awayTeamName, ln, {}), now = null;
    /* Design: Book follows a line that has moved: the main line of now, when the bookmaker lists it */
    if (!r && p.follow === true) { now = bbSportyResolveField(d.markets, [fid, input, f[2]], d.homeTeamName, d.awayTeamName, NaN, {}); if (now && now.oids && now.suspended !== true) { r = now; ln = Number(now.line); } else now = null; }
    if (!r || !(Math.abs(Number(r.line) - ln) < 1e-6) || !r.specifier) return { why: "SportyBet no longer offers line " + ln };
    if (r.suspended === true) return { why: "SportyBet line " + ln + " is suspended" };
    var mid = String(r.mid != null ? r.mid : r.m && (r.m._rid != null ? r.m._rid : r.m.id) || "");
    if (!/^\d+$/.test(mid)) return { why: "SportyBet market id missing" };
    var oid = r.oids && (side === "OVER" ? r.oids.over : r.oids.under);
    if (oid == null || oid === "") return { why: "SportyBet outcome id missing" };
    return { book: { eventId: "sr:match:" + ev, marketId: mid, specifier: String(r.specifier), outcomeId: String(oid) }, line: now ? ln : null };
  }
  window.bbTicketBook = { identityFor: identityFor, teamsMatch: teamsMatch };
})();
