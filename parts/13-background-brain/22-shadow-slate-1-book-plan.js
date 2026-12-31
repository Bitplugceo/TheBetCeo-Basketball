/* PART of index.html. Inside bbShadowSlateInstall, piece 1 of 2. */
(function bbShadowSlateInstall() {
"use strict";
/* Design: The whole-slate run predicts every league's games ahead, exactly as a tap on the page would. */
if (window.__bbShadowRun !== true) return;
var q = {};
try { String(location.search || "").replace(/^\?/, "").split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) q[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); }); } catch (_q) {}
var OPT = {
  leagues: q.leagues ? q.leagues.split(",").map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean) : null,
  max: Math.max(1, Math.min(200, Number(q.max) || 60)),
  minLeadMs: Math.max(0, Number(q.minLeadMin) || 10) * 60000,
  dryRun: q.dryRun === "1",
  perGameTimeoutMs: 120000,
  budgetMs: Math.max(2, Math.min(240, Number(q.budgetMin) || 40)) * 60000
};
var runId = "SS-" + Date.now().toString(36);
var FAST = q.verifyFast !== "0" && !!window.bbFastRepredict, fastBase = null, cleanBase = null;
/* Design: Loading every listed team ahead of time is for a person who may open any game; here only the unpredicted games are
   opened, and each loads its own teams. */
window.srPrefetchFormForEvents = function () { return Promise.resolve(); };
window.__bbShadowSlateRunId = runId;
var status = { runId: runId, startedAtMs: Date.now(), finishedAtMs: null, done: false, options: OPT, leagues: {}, games: [], predicted: 0, captured: 0, skippedAlreadyCaptured: 0, noStats: 0, errors: [], vault: null, blockedWrites: 0 };
status.fast = { captured: 0, notAttached: 0, noSnapshot: 0, verified: 0, rejected: 0, verifyTimedOut: false };
window.__bbShadowSlateStatus = status;
function save() { status.worker = window.__bbWorkerBudget || null; status.blockedWrites = (window.__bbShadowBlocked || []).length; status.blockedSample = (window.__bbShadowBlocked || []).slice(0, 12); try { localStorage.setItem("BB_SHADOW_SLATE_STATUS_V1", JSON.stringify(status)); } catch (_s) {} }
function log(m) { try { console.log("[shadow-slate] " + m); } catch (_l) {} }
function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
async function waitFor(fn, ms, step) {
  var t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (fn()) return true; } catch (_w) {} await sleep(step || 250); }
  return false;
}
function withTimeout(p, ms, label) {
  return Promise.race([Promise.resolve(p), new Promise(function (_, rej) { setTimeout(function () { rej(new Error(label + " timed out after " + ms + " ms")); }, ms); })]);
}
function lk(v) { return typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(v || "") : String(v || "").toLowerCase().trim(); }
function providerFor(league) {
  try {
    if (typeof bbIsRetiredNoHistoryLeague === "function" && bbIsRetiredNoHistoryLeague(league)) return "";
    if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(league)) return "";
    if (typeof isIncrowdEuroAutoFetchLeague === "function" && isIncrowdEuroAutoFetchLeague(league)) return "incrowd";
    if (typeof isKblAutoFetchLeague === "function" && isKblAutoFetchLeague(league)) return "kbl";
    if (typeof isEspnAutoFetchLeague === "function" && isEspnAutoFetchLeague(league)) return "espn";
    if (typeof isSportradarAutoFetchLeague === "function" && isSportradarAutoFetchLeague(league)) return "sportradar";
  } catch (_p) {}
  return "";
}
function optionStartMs(o) {
  var d = o && o.dataset || {};
  var raw = d.eventTimestamp || d.startTimestamp || d.eventDate || "";
  var n = Number(raw);
  if (isFinite(n) && n > 0) return n < 1e12 ? n * 1000 : n;
  var t = Date.parse(String(raw));
  return isFinite(t) ? t : NaN;
}
/* Design: a game is done when one of the background run's own predictions still stands (the rule is BBCompact.again); one the owner made by hand does not count, because
   only these reach every device. The storage job has already compared each of them with the
   newest lines and results; its list says which games are to be predicted once more and which were tried a short time ago without success. */
var againList = null, H = 3600000;
function why(x) {
  var l = againList && againList.ids[x.id], now = Date.now();
  /* one made before the last fix is made anew with fresh numbers, also when its line moved too */
  if (l && Number(l[1]) >= Number(x.capturedAtMs) && !(Number(x.capturedAtMs) < BBCompact.FIXED_AT_MS)) return String(l[0]);
  return BBCompact.again(x, now, againList ? {} : null);
}
function storedOf(eventId) {
  var st = window.__bbALState, id = String(eventId || "");
  return !id ? [] : (st && Array.isArray(st.batches) ? st.batches : []).filter(function (b) { return b && b.shadowSlate === true && String(b.eventId || "") === id; }).map(BBCompact.light);
}
function mine(eventId) {
  return (window.__bbALState && window.__bbALState.batches || []).filter(function (b) { return b && b.shadowSlate === true && String(b.shadowSlateRunId || "") === runId && String(b.eventId || "") === String(eventId); });
}
/* "" = nothing to do; else why the game is due */
function dueOf(list) {
  return list.length ? why(list.slice().sort(BBCompact.better).pop()) : "new";
}
function alreadyCaptured(eventId) { var l = storedOf(eventId); return !!l.length && !dueOf(l); }
/* a game that gave nothing (no statistics, no line) is not tried every hour: again after six hours, and after two when it starts soon or when only the newer answer was not checked */
function justTried(cloudId, startMs, now) {
  var t = againList && againList.tried && againList.tried[String(cloudId || "")];
  return !!t && Number(t[0]) >= BBCompact.FIXED_AT_MS && now - Number(t[0]) < (startMs - now < 3 * H || t[1] === "KEPT_OLDER" ? 2 : 6) * H - 6e5;
}
function batchCount() { var st = window.__bbALState; return st && Array.isArray(st.batches) ? st.batches.length : 0; }
function haveStats() {
  return ["aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed"].every(function (id) { var e = document.getElementById(id); return !!(e && String(e.value || "").trim()); });
}
async function loadDay(league, offset) {
  var sel = document.getElementById("fixtureSelect");
  await withTimeout(loadFixtures(offset), 45000, "loadFixtures " + league + " +" + offset);
  await waitFor(function () { return sel && !/Loading/i.test(sel.options[0] && sel.options[0].text || ""); }, 4000);
  return Array.prototype.slice.call(sel && sel.options || []).filter(function (o) { return o && o.value; }).map(function (o) {
    return { id: String(o.value), startMs: optionStartMs(o), home: o.dataset.home || "", away: o.dataset.away || "" };
  });
}
