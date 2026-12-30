/* PART of index.html. Inside , piece 7 of 15. */
var AP_NO_LINES = "Bookmaker lines were not loaded for this game (timeout or missing market lines)";
function apHasLines() {
return [ "ftMarket", "h1Market", "h2Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "q1Market", "q2Market", "q3Market", "q4Market", "teamAQ1Market", "teamBQ1Market", "hqMarket", "lqMarket", "hcpMarket" ].some(function(id) {
var el = $(id), t = String(el && el.value || "").trim();
return t !== "" && isFinite(Number(t)) && (id === "hcpMarket" || Number(t) > 0);
});
}
/* a stored answer that was worked out without one line: it says nothing about the game */
function apNoLineGame(g) {
return !!g && !g.best && (g.projections || []).length > 0 && g.projections.every(function(p) { return !p || p.line === null || p.line === undefined; });
}
/* Design: a market whose line did not come this time keeps the answer of the ready prediction, which had one. */
function apKeepReady(g, picks) {
var r = null;
try { r = apShadowSlatePicksFor(g, "ready"); } catch (_kr) { r = null; }
if (!r || r.broken) return picks;
var by = {}, lock = picks.some(function(p) { return p && p.isLock; });
r.picks.forEach(function(p) { if (isFinite(usedLine(p))) by[String(p.marketKey).toLowerCase()] = p; });
return picks.map(function(p) {
var k = p && !isFinite(usedLine(p)) ? by[String(p.marketKey || "").toLowerCase()] : null;
return !k ? p : lock && k.isLock ? Object.assign({}, k, { isLock: false }) : k;
});
}
/* Design: booking details are asked for three games at a time, so a table that is filled at once does not send a hundred questions together. */
var _apBook = { on: 0, wait: [] };
function apBookTurn(fn) {
return new Promise(function(res, rej) {
function go() {
_apBook.on++;
Promise.resolve().then(fn).then(res, rej).then(function() {
_apBook.on--;
var next = _apBook.wait.shift();
if (next) next();
});
}
if (_apBook.on < 3) go(); else _apBook.wait.push(go);
});
}
/* Design: Auto Parlay fills from picks that were already predicted; it never predicts them again. */
var apBookSearch = {};
async function apFinishGame(g, picks, meta) {
g.sidesTurned = !!(meta && meta.homeAwayReversedWarning);
try {
apAttachSportyBook(picks, meta, g);
} catch (_bkId) {}
try {
if (typeof apResolveSportyBookAsync === "function") {
/* Design: the searches of one game are numbered; only the answer to the newest prediction may write into the game. */
var turn = apBookSearch[g.key] = (apBookSearch[g.key] || 0) + 1, from = g.src === "shadow" ? g.shadowBatchId : "";
apBookTurn(function () { return apResolveSportyBookAsync(picks, meta, g); }).then(function (n) {
if (!(Number(n) > 0)) return;
if (from && window.bbReady) window.bbReady.keepBooks(from, picks);
if (apBookSearch[g.key] !== turn) return;
var freshBook = bestOfGame(picks, meta);
if (freshBook && freshBook.best && S.games && S.games[g.key] === g) {
g.best = freshBook.best;
g.alts = freshBook.alts && freshBook.alts.length ? freshBook.alts : [ freshBook.best ];
try { save(); renderLive(); } catch (_renderBook) {}
}
}).catch(function () {});
}
} catch (_bkRes) {  }
var res = bestOfGame(picks, meta);
g.projections = picks.map(function(p) {
if (!p || typeof p !== "object") return null;
var proj = fin(p.proj) ? Number(p.proj) : fin(p.projection) ? Number(p.projection) : fin(p.projectedTotal) ? Number(p.projectedTotal) : fin(p.meanProjection) ? Number(p.meanProjection) : NaN;
var ln = usedLine(p), rawPick = String(p.displayPick || p.bufferedPickText || p.pick || "NO PLAY").trim();
var isNoPlay = !rawPick || /^NO PLAY$/i.test(rawPick);
if (!isFinite(proj) && !isNoPlay && !p.projectionOnly) return null;
return {
market: marketName(p),
marketKey: String(p.marketKey || ""),
line: isFinite(ln) ? ln : null,
projection: isFinite(proj) ? Number(proj) : null,
pick: rawPick || "NO PLAY",
grade: bbCanonicalPredictionGrade(p),
win: fin(p.winProbability) ? Number(p.winProbability) : null,
lock: !!p.isLock,
reason: String(p.noPlayReason || p.whyPick || p.note || "")
};
}).filter(Boolean);
g.at = Date.now();
g.err = "";
g.eventId = String(meta.eventId || g.value || "");
if (meta.eventDate && !g.eventDate) g.eventDate = String(meta.eventDate);

if (res.best) {
g.status = "play";
g.best = res.best;
g.alts = res.alts && res.alts.length ? res.alts : [ res.best ];
} else {
var _allLineBlocked = g.projections.length > 0 && g.projections.every(function(pr) {
return pr.line == null && String(pr.pick || "").toUpperCase() === "NO PLAY" && /line/i.test(String(pr.reason || ""));
});
g.status = _allLineBlocked ? "noline" : (g.projections && g.projections.length ? "projection" : "noplay");
g.best = null;
g.alts = [];
g.err = _allLineBlocked ? AP_NO_LINES : "No actionable pick cleared the engine's own eligibility rules";
}
}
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
if (engineRule.hard() && p.sevenTen && p.sevenTen.rule === "MEETINGS_AND_FORM" && p.sevenTen.status !== "PASS") return; /* made in Normal */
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
function apShadowNormalizeId(v) {
  return String(v == null ? "" : v).trim().replace(/^sr:match:/i, "").toLowerCase();
}
/* Design: every saved prediction the app knows: the learner's records and the ready ones that are not in its list yet. */
function apSavedRows() {
  var st = window.__bbALState, own = st && Array.isArray(st.batches) ? st.batches : [], more = window.bbReady && typeof window.bbReady.extra === "function" ? window.bbReady.extra() : [];
  return more.length ? own.concat(more) : own;
}
/* a ready prediction the app may use: teams, sides and start are checked, it was made before the start, and it was not changed since */
function apReadyRowOk(row) {
  if (!row || row.shadowSlate !== true || !row.id || !apShadowHasLine(row)) return false;
  try { window.__bbALBridge.sealCompact(row); } catch (_sealSmall) {}
  if (row.eventDateVerified !== true || row.eventIdentityVerified !== true || row.homeAwayReversedWarning === true) return false;
  if (String(row.roleA || "unknown") !== "home" && String(row.roleA || "unknown") !== "away") return false;
  var eventMs = Number(row.eventDateMs) || Date.parse(String(row.eventDate || ""));
  var capturedMs = Number(row.capturedAtMs) || Date.parse(String(row.capturedAt || ""));
  if (!(Number.isFinite(eventMs) && eventMs > Date.now() + 60000 && Number.isFinite(capturedMs) && capturedMs > 0 && capturedMs < eventMs)) return false;
  try {
    if (typeof bbALSealOriginalPredictionSnapshot === "function") bbALSealOriginalPredictionSnapshot(row, false);
  } catch (_sealShadow) { return false; }
  return String(row.originalPredictionIntegrity || "") === "VERIFIED" && !!window.__bbALBridge && typeof window.__bbALBridge.snapshotHashValid === "function" &&
    window.__bbALBridge.snapshotHashValid(row.originalPredictionSnapshot);
}
/* Design: ready predictions join the learner's list and its database, so the learning page, the tracker and the results know them at once and the sync does not load them a
   second time. When the background run predicted a game again, the newer answer takes the place of the older one. */
function apImportShadowFastRows(rows) {
  var st = window.__bbALState, B = window.__bbALBridge;
  if (!st || !Array.isArray(st.batches) || !Array.isArray(rows)) return 0;
  var changed = 0, byId = new Map(st.batches.map(function (b, i) { return [String(b && b.id || ""), i]; })), brought = st.readyIds || (st.readyIds = new Set());
  var store = function (row) {
    if (!B || typeof B.putLocal !== "function" || !/persistent/i.test(String(st.dbStatus || ""))) return;
    var own = Object.assign({}, row);
    delete own.autoTrackedPicks;
    try { B.putLocal(own); } catch (_store) {}
  };
  rows.forEach(function (row) {
    if (!apReadyRowOk(row)) return;
    var i = byId.get(String(row.id)), old = i == null ? null : st.batches[i];
    if (i == null) {
      byId.set(String(row.id), st.batches.length);
      brought.add(String(row.id));
      st.batches.push(row);
    } else if (Number(old.capturedAtMs || 0) < Number(row.capturedAtMs || 0)) { if (!row.autoTrackedPicks && old.autoTrackedPicks) row.autoTrackedPicks = old.autoTrackedPicks; st.batches[i] = row; }
    else {
      if (row.autoTrackedPicks && !old.autoTrackedPicks) old.autoTrackedPicks = row.autoTrackedPicks;
      return;
    }
    store(row);
    changed++;
  });
  return changed;
}
function apSeedShadowGamesForDay(dayKey, show) {
  var st = window.__bbALState;
  if (!st || !Array.isArray(st.batches)) return 0;
  var selected = (S.cfg && Array.isArray(S.cfg.leagues) ? S.cfg.leagues : []).filter(function (lg) {
    return !(typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(lg));
  });
  var selectedByNorm = new Map(selected.map(function (lg) { return [apLeagueKey(lg), lg]; }));
  var seeded = 0;
  apSavedRows().forEach(function (b) {
    if (!b || b.shadowSlate !== true || !apShadowHasLine(b)) return;
    var league = selectedByNorm.get(apLeagueKey(b.league));
    if (!league) return;
    var fm = b.fixtureMeta && typeof b.fixtureMeta === "object" ? b.fixtureMeta : {};
    var eventMs = Number(b.eventDateMs) || Date.parse(String(b.eventDate || ""));
    if (!(Number.isFinite(eventMs) && eventMs > Date.now() + 60000)) return;
    var iso = new Date(eventMs).toISOString();
    var localDay = typeof getLocalDateKeyFromISO === "function" ? getLocalDateKeyFromISO(iso) : "";
    if (localDay !== String(dayKey)) return;
    var eventId = String(fm.cloudbetEventId || fm.cloudbetId || fm.eventId || b.eventId || "").trim();
    var home = String(fm.homeTeam || fm.homeTeamName || b.homeTeam || "").trim();
    var away = String(fm.awayTeam || fm.awayTeamName || b.awayTeam || "").trim();
    if (!eventId || !home || !away) return;
    var key = league + "|" + eventId;
    var g = S.games[key] || apFindSameGame(league, dayKey, home, away, iso), seededNew = !g;
    if (!g) {
      g = S.games[key] = {
        key: key, league: league, leagueLabel: leagueLabel(league), value: eventId,
        home: home, away: away, eventDate: iso, dayKey: dayKey,
        status: "pending", at: 0, srMatchId: String(fm.srMatchId || fm.sportyEventId || ""),
        __shadowFastCandidate: true, shadowBatchId: String(b.id)
      };
    } else {
      if (apSameTeams(g.home, g.away, home, away) && apToDay(g, dayKey)) g.eventDate = iso;
      if (g.status !== "pending" || !apSameTeams(g.home, g.away, home, away)) return;
      g.__shadowFastCandidate = true;
      g.shadowBatchId = String(b.id);
      if (!g.eventDate) g.eventDate = iso;
      if (!g.srMatchId) g.srMatchId = String(fm.srMatchId || fm.sportyEventId || "");
    }
    if (!apShadowSlatePicksFor(g, show)) {
      delete g.__shadowFastCandidate;
      if (seededNew) delete S.games[g.key]; else delete g.shadowBatchId;
      return;
    }
    seeded++;
  });
  return seeded;
}
