/* PART of index.html. Inside , piece 8 of 15. */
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
