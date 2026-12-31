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
async function apFillReady() {
  var dk = dayKeyOf(S.cfg.day), todo = [], n = 0, i;
  try { await window.bbAutoPicks.toMainLine(); } catch (_ml) {}
  if (S.run.forgot) return 0;
  scopeGames(dk).forEach(function (g) {
    if (g.status === "pending" || !(Number(startMs(g)) > Date.now() + 60000)) return;
    var s = apShadowSlatePicksFor(g, true);
    if (s && s.shadow === false && apNoAnswer(g)) s = apShadowSlatePicksFor(g, "ready");
    if (apReadyBeats(g, s) || s && g.src === "shadow" && g.pub !== apPub(g)) todo.push([ g, s ]); else if (!s && g.light && window.bbReady && window.bbReady.state.made) delete S.games[g.key];
  });
  apSeedShadowGamesForDay(dk, true);
  pendingFor(dk).forEach(function (g) {
    if (g.__shadowFastCandidate !== true) return;
    var own = apTrackedPicksFor(g), s = own || apShadowSlatePicksFor(g, true);
    if (s) todo.push([ g, s, !!own ]);
  });
  for (i = 0; i < todo.length && !ctx.running && !S.run.forgot; i++) {
    var g = todo[i][0], s = todo[i][1];
    delete g.__shadowFastCandidate;
    delete g.light;
    g.src = todo[i][2] ? "tracked" : "shadow";
    g.shadowBatchId = s.batchId || "";
    g.shadowCapturedAtMs = s.capturedAtMs || 0;
    g.pub = apPub(g);
    var tag = engineRule.tag();
        await apFinishGame(g, s.picks, s.meta);
        if (tag !== engineRule.tag()) apWaitAgain(g);
        n++;
    if (n % 20 === 0) await sleep(0);
  }
  if (n) save(true);
  render();
  return n;
}
/* one chosen match on the main page: its ready prediction as { at, picks: [{ market, pick, win, grade }], none: [market, …] }, or null */
function apReadyOf(g) {
  var s = apShadowSlatePicksFor(g, true);
  if (!s || s.shadow === false) return null;
  var held = [], all = bestOfGame(s.picks, s.meta).alts.filter(function (c) { return !candidateRejectReason(c, g, {}, Date.now()) && !bbH2HHides(c); }), seen = {};
  var picks = all.filter(function (c) { var k = String(c.marketKey); if (seen[k]) return false; seen[k] = 1; return true; }).map(function (c) { return { market: marketLabel(c, g), pick: pickLabel(c, g), win: Number(c.win), grade: c.grade || "", note: c.lineNoteLong || "" }; });
  s.picks.forEach(function (p) { if (p.heldPick) held.push(marketName(p) + ": " + p.noPlayReason); });
  var none = s.picks.filter(function (p) { return !p.heldPick && isFinite(usedLine(p)) && !seen[canonicalParlayMarketKey(p)]; }).map(function (p) { return marketName(p); });
  return { at: s.capturedAtMs, broken: s.broken, picks: picks, held: held, none: none.filter(function (v, i) { return none.indexOf(v) === i; }) };
}
async function apProcessShadowFastQueue(dayKey) {
  var queue = Object.freeze(pendingFor(dayKey).filter(function (g) { return g && g.status === "pending" && g.__shadowFastCandidate === true; }));
  if (!queue.length) return 0;
  bbApLog("INFO", "precomputed shadow queue ready — no fixture, stats or market-line fetch required", { day: dayKey, games: queue.length });
  for (var i = 0; i < queue.length && ctx.want; i++) {
    var g = queue[i];
    if (!g || g.status !== "pending") continue;
    var t0 = Date.now();
    var turns = "";
    try { turns = await predictOne(g); } catch (e) { setErr(g, e && e.message || e); }
    if (g.status === "pending" && (turns === "again" || !ctx.want)) continue;
    delete g.__shadowFastCandidate;
    if (g.status === "pending") {
      g.status = "error";
      g.err = g.err || "Verified shadow prediction could not be applied";
    }
    save();
    renderLive();
    bbApLog(g.status === "play" ? "INFO" : "WARN", "precomputed shadow game populated", {
      position: i + 1, total: queue.length, league: g.league, home: g.home, away: g.away,
      status: g.status, source: g.src || "", ms: Date.now() - t0
    });
  }
  return queue.length;
}
/* show: only to fill the table. After "Forget all predictions" nothing is shown until Predict is tapped or leagues are chosen (S.run.forgot); leagues chosen then show what the background run has ready, and Predict analyses such games anew. */
function apShadowSlatePicksFor(g, show) {
  if (!g) return null;
  /* "ready": only what the background run made, not the owner's own runs */
  var readyOnly = show === "ready"; if (readyOnly) show = true;
  var rows = apSavedRows(), forgotten = apForgottenAt();
  if (!rows.length) return null;
  var now = Date.now(), ko = Number(startMs(g));
  if (!(Number.isFinite(ko) && ko > now)) return null;
  var league = apLeagueKey(g.league);
  if (!league) return null;
  var idsOf = function(o) { return [ o.value, o.eventId, o.srMatchId, o.cloudbetEventId ].map(apShadowNormalizeId).filter(Boolean); }, gids = idsOf(g);
  var best = null;
  rows.forEach(function (b) {
    if (!b || readyOnly && b.shadowSlate !== true || Number(b.eventDateMs) > 0 && Number(b.eventDateMs) <= now || !Array.isArray(b.markets) || !b.markets.length) return;
    var be0 = Number(b.eventDateMs) || Date.parse(String(b.eventDate || ""));
    if (!(be0 > now) || Math.abs(be0 - ko) > 2 * 36e5 || apLeagueKey(b.league) !== league || !apSameTeams(g.home, g.away, b.homeTeam, b.awayTeam) || !apRowUsable(b, now)) return;
    var captured = Number(b.capturedAtMs) || Date.parse(String(b.capturedAt || ""));
    var be = Number(b.eventDateMs) || Date.parse(String(b.eventDate || ""));
    if (captured < forgotten && !(show === true && b.shadowSlate === true)) return;
    var sameId = idsOf(b).concat(idsOf(b.fixtureMeta || {})).some(function(id) { return gids.indexOf(id) >= 0; });
    if (!sameId && Math.abs(be - ko) > 90 * 60e3) return;
    var broken = !!window.BBCompact && window.BBCompact.broken(b);
    if (!best || best.broken && !broken || best.broken === broken && captured > best.capturedAtMs) best = { batch: b, capturedAtMs: captured, eventMs: be, broken: broken };
  });
  if (!best || best.broken && show !== true) return null;
  var batch = best.batch, fm = batch.fixtureMeta && typeof batch.fixtureMeta === "object" ? batch.fixtureMeta : {};
  var picks = batch.markets.filter(function (m) { return m && m.marketKey && (m.pick != null || m.projection != null); }).map(function (m) {
    m = window.BBCompact ? window.BBCompact.onMain(m) : m;
    var pick = String(m.pick || "NO PLAY");
    var feat = m.features && typeof m.features === "object" ? m.features : {};
    return {
      marketKey: String(m.marketKey), name: String(m.marketName || m.marketKey).trim(), marketName: String(m.marketName || m.marketKey).trim(),
      pick: pick, displayPick: pick, line: m.line == null ? null : Number(m.line), displayLineUsed: m.line == null ? null : Number(m.line), reach: m.reach || null, dq: m.dq || null,
      proj: m.projection == null ? null : Number(m.projection), projection: m.projection == null ? null : Number(m.projection),
      edge: m.edge == null ? null : Number(m.edge), rawEdge: m.rawEdge == null ? null : Number(m.rawEdge),
      winProbability: m.winProbability == null ? null : Number(m.winProbability), pushProbability: m.pushProbability == null ? null : Number(m.pushProbability),
      confidence: String(m.confidence || "UNRATED"), confidenceDisplay: String(m.confidence || "UNRATED"),
      side: m.side || "", noPlayReason: String(m.reason || ""), note: String(m.reason || ""),
      leagueAllowed: m.leagueAllowed !== false, isLock: feat.isLock === true, fullModel: feat.fullModel === false ? false : true,
      projectionOnly: feat.projectionOnly === true, sportyBook: m.sportyBook || batch.shadowSlate === true && window.bbReady && window.bbReady.bookOf(batch.id, m) || null,
      modelVersion: m.modelVersion || batch.modelVersion || null, configFingerprint: m.configFingerprint || "", paid: m.paid || null,
      bbCentre: feat.bbCentre, bbCentreOn: feat.bbCentreOn === true, bbChanceLow: feat.bbChanceLow, bbChanceHigh: feat.bbChanceHigh
    };
  });
  if (!picks.length) return null;
  if (window.bbOnePick) picks = window.bbOnePick.publish(picks, [batch.eventId, batch.rawEventId, fm.eventId, fm.cloudbetEventId, g.value, g.eventId].filter(Boolean), batch);
  var sportyId = String(fm.sportyEventId || fm.sportyMatchId || fm.srMatchId || fm.sr_match_id || "").trim();
  var meta = Object.assign({}, fm, {
    eventId: String(batch.eventId || g.value || ""), cloudbetEventId: String(g.value || ""),
    homeTeam: String(batch.homeTeam || g.home || ""), awayTeam: String(batch.awayTeam || g.away || ""),
    eventDate: batch.eventDate || new Date(best.eventMs).toISOString(),
    competitionId: batch.competitionId || fm.competitionId || null,
    sportyEventId: sportyId, srMatchId: sportyId
  });
  return { picks: picks, meta: meta, batchId: String(batch.id || ""), shadow: batch.shadowSlate === true, broken: best.broken, capturedAtMs: best.capturedAtMs, ageMs: now - best.capturedAtMs };
}
function pendingFor(dk) {
var order = S.cfg.leagues;
return Object.keys(S.games).map(function(k) {
return S.games[k];
}).filter(function(g) {
return g.status === "pending" && g.dayKey === dk && order.indexOf(g.league) >= 0;
});
}
function scopeGames(dk) {
return Object.keys(S.games).map(function(k) {
return S.games[k];
}).filter(function(g) {
return g.dayKey === dk && S.cfg.leagues.indexOf(g.league) >= 0;
});
}
var _wakeTurn = 0, _wakeP = null;
function acquireWake() {
if (!navigator.wakeLock || ctx.wake) return Promise.resolve();
if (_wakeP) return _wakeP;
var turn = _wakeTurn, own = _wakeP = navigator.wakeLock.request("screen").then(function(w) {
if (_wakeP === own) _wakeP = null;
if (turn !== _wakeTurn) { w.release(); return; }
ctx.wake = w;
w.addEventListener && w.addEventListener("release", function() {
if (ctx.wake === w) ctx.wake = null;
});
}, function() { if (_wakeP === own) _wakeP = null; });
return own;
}
function releaseWake() {
_wakeTurn++;
_wakeP = null;
try {
if (ctx.wake) ctx.wake.release();
} catch (e) {}
ctx.wake = null;
}
var AP_INTENT_KEY = "BB_AP_RESUME_INTENT_V1", AP_INTENT_MAX_MS = 12 * 3600 * 1e3;
function apIntentSet() {
try {
localStorage.setItem(AP_INTENT_KEY, JSON.stringify({
at: Date.now(),
dk: dayKeyOf(S.cfg.day)
}));
} catch (e) {}
}
function apIntentClear() {
try {
localStorage.removeItem(AP_INTENT_KEY);
} catch (e) {}
}
