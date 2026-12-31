/* PART of index.html. Inside , piece 7 of 15. */
function apTrackedPicksFor(g, autoOnly) {
var st = typeof g_trackerState !== "undefined" ? g_trackerState : null, rows = st && Array.isArray(st.activePicks) ? st.activePicks : [];
if (!rows.length || !g) return null;
var tn = function(v) {
return String(v == null ? "" : v).toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
};
var ids = [ g.value, g.eventId, g.srMatchId ].map(function(v) {
return String(v == null ? "" : v).replace(/^sr:match:/i, "").trim();
}).filter(Boolean);
var ko = startMs(g), h = tn(g.home), a = tn(g.away), byMk = {};
rows.forEach(function(p) {
/* Design: an automatic pick came from a ready prediction, and the newest of those shows every market with today's line. */
if (!p || p.lean || p.isShadow === true || p.autoPick === true !== (autoOnly === true) || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
if (engineRule.hard() && p.lastFive && p.lastFive.rule === "MEETINGS_AND_FORM" && p.lastFive.status !== "PASS") return; /* made in Normal */
if (p.league && g.league && apLeagueKey(p.league) !== apLeagueKey(g.league)) return;
var id = String(p.eventId == null ? "" : p.eventId).replace(/^sr:match:/i, "").trim();
var same = id && ids.indexOf(id) >= 0;
if (!same && h && a) {
var t = Date.parse(String(p.eventDate || ""));
same = apSameTeams(g.home, g.away, p.homeTeam, p.awayTeam) && isFinite(ko) && isFinite(t) && Math.abs(t - ko) < 6 * 3600e3;
}
if (!same) return;
/* a pick made with the teams the other way round would name the wrong team here */
if (((p.snapshot || {}).fixtureMeta || {}).homeAwayReversedWarning === true || h && a && tn(p.homeTeam) === a && tn(p.awayTeam) === h) return;
var at = Date.parse(String(p.createdAt || "")) || Number(p.autoCapturedAt) || 0, mk = String(p.marketKey || "");
if (at && at < apForgottenAt()) return;
/* the pick made first counts */
if (!byMk[mk] || (at || Infinity) < (byMk[mk].at || Infinity)) /* one without a time is not the first */ byMk[mk] = { p: p, at: at };
});
var keys = Object.keys(byMk);
if (!keys.length) return null;
var first = byMk[keys[0]].p;
if (isFinite(Date.parse(String(first.eventDate || ""))) && Date.parse(String(first.eventDate)) <= Date.now()) return null;
var picks = keys.map(function(k) {
var t = byMk[k].p, txt = String(t.predictionText || t.displayPick || t.pick || "").trim();
return Object.assign({}, t, { name: t.marketName || t.name || String(t.marketKey || "").toUpperCase(), pick: txt, displayPick: txt, fromTracked: true, sportyBook: t.sportyBook || null });
});
if (window.bbOnePick) picks = window.bbOnePick.publish(picks, [ first.eventId, g.value, g.eventId ].filter(Boolean), null);
var sr = [ first.sbEventId, first.srEventId, first.sportyEventId, first.eventId ].map(function(v) { var m = /^sr:match:(\d{1,12})$/i.exec(String(v || "").trim()); return m ? m[1] : ""; }).filter(Boolean)[0] || (/^\d{1,12}$/.test(String(first.sbEventId || "").trim()) ? String(first.sbEventId).trim() : "");
var meta = { eventId: String(g.value || first.eventId || ""), homeTeam: first.homeTeam || g.home, awayTeam: first.awayTeam || g.away, eventDate: first.eventDate, srMatchId: sr, sportyEventId: sr };
return { picks: picks, meta: meta };
}

function apShadowNormalizeName(v) {
  return String(v == null ? "" : v).toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
/* Design: the same two pairs of names always give the same answer, so each is compared once; a full evening asks for thousands of them. */
var _apPairs = new Map(), _apNames = new Map();
function apNameKey(v) {
  v = String(v == null ? "" : v);
  var k = _apNames.get(v);
  if (k === undefined) { if (_apNames.size > 4000) _apNames.clear(); _apNames.set(v, k = apShadowNormalizeName(v)); }
  return k;
}
function apSameTeams(h1, a1, h2, a2) {
  var n = apNameKey;
  if (!n(h1) || !n(a1) || !n(h2) || !n(a2)) return false;
  if (n(h1) === n(h2) && n(a1) === n(a2)) return true;
  var k = [h1, a1, h2, a2].join("\u0001"), r = _apPairs.get(k);
  if (r === undefined) {
    try { r = bbGameSides(h1, a1, 0, h2, a2, 0) === "direct"; } catch (_e) { return false; }
    if (_apPairs.size > 20000) _apPairs.clear();
    _apPairs.set(k, r);
  }
  return r;
}
/* the league's key as every part of the app writes it */
var _apKeys = new Map();
function apLeagueKey(v) {
  v = String(v || "");
  var k = _apKeys.get(v);
  if (k === undefined) {
    k = v.toLowerCase();
    try { if (typeof normalizeLeagueKey === "function") k = String(normalizeLeagueKey(k) || k).toLowerCase(); } catch (_e) {}
    if (_apKeys.size > 2000) _apKeys.clear();
    _apKeys.set(v, k);
  }
  return k;
}
function apForgottenAt() {
  return Number(S && S.run && S.run.ignoreBefore) || 0;
}
/* Design: one place answers "is this game already predicted?": Tracked Picks first, then the newest saved prediction
   (automatic or the owner's own run, no-play results included). Only a game with neither is predicted again. */
function apSavedPredictionFor(g) {
  var t = null, s = null;
  try { t = apTrackedPicksFor(g); } catch (_t) { t = null; }
  if (t) return { src: "tracked", picks: t.picks, meta: t.meta };
  try { s = apShadowSlatePicksFor(g); } catch (_s) { s = null; }
  if (s) return { src: s.shadow === false ? "saved" : "shadow", picks: s.picks, meta: s.meta, batchId: s.batchId, capturedAtMs: s.capturedAtMs, ageMs: s.ageMs };
  try { t = apTrackedPicksFor(g, true); } catch (_a) { t = null; }
  return t ? { src: "tracked", picks: t.picks, meta: t.meta } : null;
}
