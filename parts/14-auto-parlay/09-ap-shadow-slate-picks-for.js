/* PART of index.html. Inside , piece 8 of 15. */
/* Design: Auto Parlay shows the pick that was really saved before the game, so any sealed shadow prediction counts.
   One made before any market line existed is left out; that game is predicted live. */
function apShadowHasLine(b) {
  return (b && b.markets || []).some(function (m) { return m && m.line != null && m.line !== "" && Number.isFinite(Number(m.line)); });
}
/* Design: the ready predictions come as one finished file (bb-ready-v1). The server used to read and shrink every record of the day inside one request, far more work than
   one request may do there, so nothing ever arrived. */
async function apLoadShadowFastDay(dayKey) {
  if (!window.bbReady || typeof window.bbReady.pull !== "function") return 0;
  await window.bbReady.pull(false);
  return apReadyGames(dayKey).length;
}
/* Design: one check says whether a saved prediction may be shown. The number in the league window and the table both ask it, so "3 ready" always means three games in the table. */
var AP_READY_AGE = 36 * 36e5;
function apRowUsable(b, now) {
  if (!b || !Array.isArray(b.markets) || !b.markets.some(function (m) { return m && m.marketKey && (m.pick != null || m.projection != null); })) return false;
  if (b.shadowSlate === true && !apShadowHasLine(b)) return false;
  var at = Number(b.eventDateMs) || Date.parse(String(b.eventDate || "")), made = Number(b.capturedAtMs) || Date.parse(String(b.capturedAt || ""));
  if (!(at > now && made > 0 && made < at && now - made >= 0 && now - made <= AP_READY_AGE)) return false;
  /* Design: a team that has played another game since this was made has other last five games now: it is predicted again, however young this one is */
  var first = Number(b.playsFirst) || (b.shadowSlate === true && window.bbReady && window.bbReady.playsFirst ? window.bbReady.playsFirst(b.id) : 0);
  if (first > 0 && first < at && first + 2.5 * 36e5 > made && first + 2.5 * 36e5 <= now) return false;
  /* Design: a prediction made in the other mode, or before this rule, is not shown; the game is predicted again */
  if (b.rule !== engineRule.tag()) return false;
  if (b.eventDateVerified !== true || b.eventIdentityVerified !== true || b.homeAwayReversedWarning === true) return false;
  if (String(b.roleA || "unknown") !== "home" && String(b.roleA || "unknown") !== "away") return false;
  return String(b.originalPredictionIntegrity || "") === "VERIFIED" && !!window.__bbALBridge && typeof window.__bbALBridge.snapshotHashValid === "function" && window.__bbALBridge.snapshotHashValid(b.originalPredictionSnapshot);
}
/* the ready predictions of one local day, one per game */
function apReadyGames(dayKey) {
  var now = Date.now(), seen = {};
  apSavedRows().forEach(function (b) {
    var at = Number(b && b.eventDateMs);
    if (!b || b.shadowSlate !== true || !(at > now + 60000) || spDayKeyOfMs(at) !== String(dayKey) || !apRowUsable(b, now)) return;
    var k = String(b.league) + "|" + String(b.eventId || b.id), o = seen[k];
    if (!o || Number(b.capturedAtMs) > Number(o.capturedAtMs)) seen[k] = b;
  });
  return Object.keys(seen).map(function (k) { return seen[k]; });
}
/* the app's leagues with ready games on that day: { league: [games, games with a pick] } */
var _apLg = { key: "", out: {} };
function apReadyLeagues(dayKey) {
  var made = window.bbReady && window.bbReady.state.made || 0, st = window.__bbALState, key = [dayKey, made, st && st.batches ? st.batches.length : 0, Math.floor(Date.now() / 6e4), engineRule.tag(), st && st.batches ? st.batches.reduce(function (a, b) { return a + (Number(b && b.capturedAtMs) || 0); }, 0) : 0].join("|");
  if (_apLg.key === key) return _apLg.out;
  var by = {}, out = {};
  leagueOptions().forEach(function (l) { by[apLeagueKey(l.v)] = l.v; });
  apReadyGames(dayKey).forEach(function (b) {
    var v = by[apLeagueKey(b.league)];
    if (!v) return;
    if (!out[v]) out[v] = [0, 0];
    out[v][0]++;
    if (window.BBCompact && b.markets.some(function (m) { return window.BBCompact.pickOf(window.BBCompact.onMain(m)); })) out[v][1]++;
  });
  _apLg = { key: key, out: out };
  return out;
}
function apBrokenGame(g) {
  return !!g && !g.best && !!window.BBCompact && (g.projections || []).some(function (p) { return p && window.BBCompact.technical(p.reason); });
}
/* Design: the newest answer counts. One that only says something was not read never stands in the way of a ready prediction. */
function apNoAnswer(g) {
  return [ "error", "nodata", "noline", "gone" ].indexOf(g.status) >= 0 || apBrokenGame(g) || apNoLineGame(g);
}
function apReadyBeats(g, s) {
  if (!g || !s || s.shadow === false) return false;
  if (g.light) return true;
  if (apNoAnswer(g)) return !s.broken || g.status !== "projection";
  if (g.status === "pending") return true;
  return g.src !== "tracked" && Number(s.capturedAtMs) > Number(g.src === "shadow" ? g.shadowCapturedAtMs : g.at || 0);
}
/* Design: the ready predictions stand in the table without a tap: when the screen opens, when the day or a league changes, and when newer ones arrive. No fixture list, no stats
   and no lines are fetched for that; Predict then only has to look at the games that are not ready. */
var _apFill = null;
function apShowReady(closedToo) {
  if (!S || S.run.forgot || ctx.running || !$("apModal") || closedToo !== true && !$("apModal").classList.contains("open")) return Promise.resolve(0);
  if (_apFill) { _apFill.again = true; return _apFill.done; }
  var job = _apFill = { again: false };
  job.done = (async function () {
    var n = 0;
    do {
      job.again = false;
      try { n += await apFillReady(); } catch (e) { bbApLog("WARN", "ready predictions could not be shown", { error: String(e && e.message || e).slice(0, 120) }); }
    } while (job.again && !ctx.running);
    _apFill = null;
    return n;
  })();
  return job.done;
}
function apPub(g) { return window.bbOnePick ? window.bbOnePick.stamp([ g.value, g.eventId ]) : ""; }
