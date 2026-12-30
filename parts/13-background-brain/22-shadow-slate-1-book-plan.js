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
async function predictOne(league, fx) {
  var sel = document.getElementById("fixtureSelect");
  var opt = Array.prototype.find.call(sel.options, function (o) { return o && String(o.value) === fx.id; });
  if (!opt) return "OPTION_GONE";
  if (FAST) { try { fastBase = window.bbFastRepredict.baseline(); } catch (_fb) { fastBase = null; } }
  sel.value = fx.id;
  window.__bbFixtureFetchP = null;
  /* Design: when only the line moved, the teams and their numbers are the same: the saved inputs are used, not about a hundred new requests. A team that has played since is another reason and is fetched. */
  var old = null; window.__bbFastApplied = null; window.__bbFastVerifySnap = null;
  if (FAST && /^(line moved|main line|time is up)$/.test(String(fx.why || ""))) { try { old = await window.bbFastRepredict.saved(fx.recId, fx.id, fx.startMs); } catch (_so) { old = null; } if (old && !(Date.now() - Number(old.at) < 6 * H)) old = null; /* after six hours the stats are fetched anew too */ window.__bbFastVerifySnap = old; }
  onFixtureSelect();
  await waitFor(function () { return !!window.__bbFixtureFetchP; }, 20000);
  if (window.__bbFixtureFetchP) { try { await withTimeout(window.__bbFixtureFetchP, 90000, "stats fetch"); } catch (e) { status.errors.push(fx.id + ": " + e.message); } }
  await waitFor(function () { return !(window.__bbFetchBusy > 0); }, 60000);
  if (!haveStats()) return "NO_STATS";
  var snap = null;
  if (old && !(window.__bbFastApplied && window.__bbFastApplied.snapshotAt === old.at)) old = null;
  if (old) status.fast.reused = (status.fast.reused || 0) + 1;
  if (!old) try { if (FAST && fastBase && typeof window.bbCtxCarryPack === "function" && AppState && AppState.context && AppState.context.data) window.__bbCtxCarry = { at: Date.now(), data: window.bbCtxCarryPack(AppState.context.data) }; } catch (_cc) { window.__bbCtxCarry = null; }
  try { if (FAST && fastBase) snap = window.bbFastRepredict.capture(fastBase, Object.assign({ home: fx.home, away: fx.away, startMs: fx.startMs }, old ? { at: old.at } : {}), cleanBase); } catch (_fc) { snap = null; }
  /* this run already uses only the league games that are saved with it */
  try { window.bbFastRepredict.pin(snap && snap.store, fx.id); } catch (_fp) {}
  window.__bbShadowKeptOlder = null;
  window.__bbShadowAutoPicks = null;
  await withTimeout(runEngine(), OPT.perGameTimeoutMs, "runEngine");
  await waitFor(function () { return mine(fx.id).length || window.__bbShadowKeptOlder === String(fx.id); }, 8000);
  /* Design: NO PLAY rows are never shown as picks. */
  await waitFor(function () { return Array.isArray(window.__bbShadowAutoPicks); }, 5000);
  var autoPicks = Array.isArray(window.__bbShadowAutoPicks) ? window.__bbShadowAutoPicks.filter(function (p) { return p && p.pick !== "NO PLAY" && String(p.eventId || "") === String(fx.id); }) : [];
  mine(fx.id).forEach(function (b) {
    b.autoTrackedPicks = autoPicks.map(function (p) { return Object.assign({}, p, { autoPick: true, autoRunId: runId, autoCapturedAt: Date.now() }); });
  });
  status.autoPicks = (status.autoPicks || 0) + autoPicks.length;
  if (snap) {
    snap.expect = window.bbFastRepredict.signature(window.__lastRunFinalPicks);
    /* the inputs were saved before the run; who is missing is asked by the run itself */
    snap.absence = window.__bbAbsence ? Object.assign({}, window.__bbAbsence) : null;
    var attached = mine(fx.id), sealed = attached.length ? await window.bbFastRepredict.seal(snap).catch(function () { return null; }) : null;
    if (sealed) { attached.forEach(function (b) { b.fastInputs = sealed; }); status.fast.captured++; status.fast.kb = (status.fast.kb || 0) + Math.round(sealed.bytes / 1024); }
    else if (attached.length) status.fast.noSnapshot++; else status.fast.notAttached++;
  } else if (FAST) status.fast.noSnapshot++;
  return mine(fx.id).length ? "CAPTURED" : window.__bbShadowKeptOlder === String(fx.id) ? "KEPT_OLDER" : "PREDICTED_NOT_CAPTURED";
}
async function capturedIndex(fromMs, toMs) {
  try {
    var res = await bbALVaultFetch("shadow?fields=index&from=" + Math.floor(fromMs) + "&to=" + Math.floor(Math.min(toMs, fromMs + 72 * 3600000)));
    return res && res.ok === true && Array.isArray(res.entries) ? res.entries : null;
  } catch (_ci) { return null; }
}
async function readAgain() {
  try { var res = await bbALVaultFetch("ready?again=1"), age = Date.now() - Number(res && res.at); return res && res.ok === true && res.ids && age >= 0 && age < 6 * H ? res : null; } catch (_ra) { return null; }
}
/* Design: inside one league one team that is surely the same at the same start is enough; across leagues both teams must fit. */
function sameGame(home, away, startMs, x, league) {
  var t = Number(x.eventDateMs), one = !!league && lk(x.league || "") === lk(league);
  if (!(Math.abs(t - startMs) <= 2 * 3600000)) return false;
  return !!bbGameSides(x.homeTeam || "", x.awayTeam || "", one ? t : 0, home, away, one ? startMs : 0);
}
/* the automatic pause stands on the whole league: none of its markets can give a pick now */
function onHold(league) { try { var s = window.bbEdgeLab.scopes(false).get("lg|" + lk(league) + "|"); return !!s && s.status === "PAUSED"; } catch (_oh) { return false; } }
/* Design: the slate starts from the bookmakers' own list of games (one short list for every league), so a league is opened only
   when it has a game with lines that is not predicted yet. Schedule feeds are no longer searched league by league.
   One run has room for a limited number of requests, and one college game alone needs about a hundred of them. So the games without a standing answer go first, and only then those that
   have one and are to be predicted once more; in both parts leagues on hold go last and the league with the fewest open games goes first, so one large league never keeps all the others
   waiting. A league on hold is predicted again like any other, so no prediction stays old.
   Returns null when the list cannot be read; the old league-by-league scan then runs. */
var SOON_FIRST_MS = 4 * 3600e3; /* after the NBA, a due game that starts within four hours goes before every other one */
async function bookPlan(leagues, now, horizonEnd) {
  var list = null;
  try { list = await withTimeout(bbSportyGetList(bbWorkerBase(), BB_SP_LOOKUP_PAGES, false), 60000, "List of games"); } catch (e) { status.errors.push("List of games: " + e.message); }
  var events = list && Array.isArray(list.events) ? list.events : [];
  if (!events.length || !window.BBAutoParlay || typeof window.BBAutoParlay.leagueForTournament !== "function") return null;
  var index = await capturedIndex(now, horizonEnd), byKey = {}, memo = {}, hold = {}, out = {}, reasons = status.due = {};
  againList = await readAgain();
  status.captureIndex = index ? index.length : null;
  /* every stored prediction of a game to come: this browser's own copies, and from the server's list those it does not hold */
  var stored = (window.__bbALState && window.__bbALState.batches || []).filter(function (b) { return b && b.shadowSlate === true && Number(b.eventDateMs) > now; }).map(BBCompact.light), held = {};
  stored.forEach(function (x) { held[x.id] = 1; });
  stored = stored.concat((index || []).filter(function (x) { return x && !held[x.id]; }));
  leagues.forEach(function (v) { byKey[lk(v)] = v; });
  var day0 = new Date(now); day0.setHours(0, 0, 0, 0);
  events.forEach(function (e) {
    var ts = Number(e && e.estimateStartTime) || 0, home = String(e && e.homeTeamName || "").trim(), away = String(e && e.awayTeamName || "").trim();
    if (!home || !away || !(ts - now >= OPT.minLeadMs && ts <= horizonEnd)) return;
    var tk = [ e.__tid || "", e.__tn || e.tournamentName || e.competitionName || "", e.__tcat || e.categoryName || e.country || "" ].join("|");
    if (!(tk in memo)) { try { memo[tk] = String(window.BBAutoParlay.leagueForTournament({ id: e.__tid, name: String(e.__tn || e.tournamentName || e.competitionName || ""), category: { name: String(e.__tcat || e.categoryName || e.country || "") }, sport: { name: "Basketball" } }) || ""); } catch (_lf) { memo[tk] = ""; } }
    var league = memo[tk] ? byKey[lk(memo[tk])] : "";
    if (!league) { if (!memo[tk]) status.unknownLeagueGames = (status.unknownLeagueGames || 0) + 1; return; }
    status.gamesInWindow = (status.gamesInWindow || 0) + 1;
    var L = status.leagues[league] || (status.leagues[league] = { provider: providerFor(league), fixtures: 0, inWindow: 0, captured: 0, noStats: 0, errors: 0, ms: 0 });
    L.fixtures++; L.inWindow++;
    var cloudId = String(e.cloudbetEventId || e.eventId || ""), known = stored.filter(function (x) { return !!x.eventId && (x.eventId === String(e.eventId || "") || x.eventId === cloudId) || sameGame(home, away, ts, x, league); }), due = dueOf(known);
    if (!due) { status.skippedAlreadyCaptured++; return; }
    if (justTried(cloudId, ts, now)) { status.skippedJustTried = (status.skippedJustTried || 0) + 1; return; }
    if (!(league in hold)) hold[league] = onHold(league);
    reasons[due] = (reasons[due] || 0) + 1;
    var dayOf = new Date(ts); dayOf.setHours(0, 0, 0, 0);
/* LOCKED NOTE #68: chosen by the owner, see LOCKED-NOTES.md. */
    var rank = (/^(main line|line moved|new result|time is up)$/.test(due) ? 2 : 0) + (hold[league] ? 1 : 0), near = ts - now <= SOON_FIRST_MS, part = out[(near ? "soon" : "") + rank + league] || (out[(near ? "soon" : "") + rank + league] = { league: league, rank: near ? -1 : rank, near: near, games: [] });
    part.games.push({ cloudId: cloudId, recId: known.length ? known.slice().sort(BBCompact.better).pop().id : "", startMs: ts, home: home, away: away, why: due, fromDay: Math.round((dayOf - day0) / 86400000) });
  });
  var order = Object.keys(out).map(function (k) { out[k].games.sort(function (a, b) { return a.startMs - b.startMs; }); return out[k]; });
  /* LOCKED NOTE #2: chosen by the owner, see LOCKED-NOTES.md. */
  /* the owner's order: the NBA first */
  function nbaFirst(p) { return lk(p.league) === "nba" ? 0 : 1; }
  order.sort(function (a, b) { return nbaFirst(a) - nbaFirst(b) || a.rank - b.rank || (a.near && b.near ? a.games[0].startMs - b.games[0].startMs : 0) || a.games.length - b.games.length || a.games[0].startMs - b.games[0].startMs || a.league.localeCompare(b.league); });
  log("List of games: " + events.length + " events, " + (status.gamesInWindow || 0) + " games in the window, " + status.skippedAlreadyCaptured + " already predicted, " + (status.skippedJustTried || 0) + " tried a short time ago, " + order.length + " leagues to open; due: " + JSON.stringify(reasons) + "; the server's list " + (index ? "holds " + index.length : "was not read") + ", the again list " + (againList ? "holds " + Object.keys(againList.ids).length : "was not read"));
  return order;
}
/* Design: one league at a time, soonest game first, so its feeds are loaded once and each game is uploaded when done. A league may stand twice in the plan: its new games, and later on those to be predicted once more. */
async function predictPlan(plan, deadline, budget, nearWorkerCap) {
  var ls = document.getElementById("leagueSelect"), sel = document.getElementById("fixtureSelect"), left = plan.reduce(function (n, p) { return n + p.games.length; }, 0);
  save();
  for (var pi = 0; pi < plan.length && budget > 0; pi++) {
    var league = plan[pi].league, L = status.leagues[league], day = null, t0 = Date.now();
    if (Date.now() > deadline) { status.stoppedByTimeBudget = true; status.gamesNotReached = left; break; }
    if (nearWorkerCap()) { status.stoppedByWorkerBudget = true; status.gamesNotReached = left; break; }
    if (!OPT.dryRun) { ls.value = league; ls.dispatchEvent(new Event("change", { bubbles: true })); await sleep(800); }
    for (var gi = 0; gi < plan[pi].games.length && budget > 0; gi++) {
      var g = plan[pi].games[gi];
      if (Date.now() > deadline) { status.stoppedByTimeBudget = true; status.gamesNotReached = left; break; }
      if (nearWorkerCap()) { status.stoppedByWorkerBudget = true; status.gamesNotReached = left; break; }
      left--;
      if (OPT.dryRun) { status.games.push({ league: league, id: g.cloudId, cloudId: g.cloudId, home: g.home, away: g.away, startMs: g.startMs, why: g.why, outcome: "DRY_RUN" }); continue; }
      try { if (g.fromDay !== day) { await loadDay(league, g.fromDay); day = g.fromDay; } } catch (e) { L.errors++; status.errors.push(league + " fixtures: " + e.message); day = null; continue; }
      var opt = Array.prototype.find.call(sel.options, function (o) {
        if (!o || !o.value) return false;
        if (g.cloudId && (o.dataset.cloudbetEventId === g.cloudId || o.value === g.cloudId)) return true;
        return sameGame(g.home, g.away, g.startMs, { eventDateMs: optionStartMs(o), homeTeam: o.dataset.home, awayTeam: o.dataset.away, league: league }, league);
      });
      if (!opt) { L.errors++; status.errors.push(league + ": " + g.home + " v " + g.away + " is not in the match list"); continue; }
      if (optionStartMs(opt) - Date.now() < OPT.minLeadMs) { status.skippedStarted = (status.skippedStarted || 0) + 1; continue; }
      if (alreadyCaptured(opt.value)) { status.skippedAlreadyCaptured++; continue; }
      budget--;
      await predictAndUpload(league, { id: String(opt.value), cloudId: g.cloudId, recId: g.recId, why: g.why, startMs: optionStartMs(opt), home: opt.dataset.home || g.home, away: opt.dataset.away || g.away }, L);
    }
    L.ms += Date.now() - t0;
  }
  if (left > 0 && status.gamesNotReached == null) status.gamesNotReached = left;
  await finishSlate();
}
