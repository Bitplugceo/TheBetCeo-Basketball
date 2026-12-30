/* PART of index.html. Inside , piece 6 of 15. */
function leagueLabel(v) {
var o = Array.prototype.filter.call(($("leagueSelect") || { options: [] }).options, function(x) {
return x.value === v;
})[0];
if (!o || !o.value || o.value === "unknown" || typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(o.value, o.textContent)) return v;
return String(o.textContent || o.value).trim();
}
function readFixtureOptions() {
var sel = $("fixtureSelect");
if (!sel) return [];
return Array.prototype.filter.call(sel.options, function(o) {
return o.value;
}).map(function(o) {
return {
value: String(o.value),
home: o.dataset.home || "",
away: o.dataset.away || "",
eventDate: o.dataset.eventDate || "",
srMatchId: o.dataset.srMatchId || o.dataset.sportyEventId || ""
};
});
}
function hasFixture(league, value) {
var ls = $("leagueSelect"), fs = $("fixtureSelect");
if (!ls || !fs || ls.value !== league) return false;
return Array.prototype.some.call(fs.options, function(o) {
return o.value === value;
});
}
async function ensureFixtures(league, offset, force) {
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(league)) throw new Error("League excluded from the engine");
var ls = $("leagueSelect");
if (!ls) throw new Error("League list not found");
var key = league + "|" + offset;
if (!force && ctx.loadedKey === key && ctx.loadedAt === _fixtureLoadToken && ls.value === league) return; /* the main screen may have loaded another day since */
var changedLeague = ls.value !== league;
if (changedLeague) {
window.__bbParlaySuppressAutoload = true; ctx.quiet = (ctx.quiet || 0) + 1;
      ls.value = league;
if (ls.value !== league) {
window.__bbParlaySuppressAutoload = false;
throw new Error("League not available in the list");
}
ls.dispatchEvent(new Event("input", {
bubbles: true
}));
ls.dispatchEvent(new Event("change", {
bubbles: true
}));
}
try {
var loading = loadFixtures(offset), late = false, r = await withTimeout(loading, 20000);
      if (r === "__timeout__") { late = true; throw new Error("Match list timed out"); }
      ctx.loadedKey = key; ctx.loadedAt = _fixtureLoadToken;
    } finally {
      if (changedLeague) {
        /* a list that took too long is still loading: the page does not begin a second one beside it until it ends, for a minute at most */
        var turn = ctx.quiet = (ctx.quiet || 0) + 1, open = function () { if (ctx.quiet === turn) window.__bbParlaySuppressAutoload = false; };
        if (late) Promise.race([Promise.resolve(loading), new Promise(function (f) { setTimeout(f, 60000); })]).then(open, open); else open();
      }
    }
}
function apFindSameGame(league, dk, home, away, eventDate) {
var t = Date.parse(String(eventDate || ""));
return scopeGames(dk).filter(function(g) {
var gt = Number(startMs(g));
return g.league === league && (!isFinite(t) || !isFinite(gt) || Math.abs(t - gt) < 2 * 36e5) && (apSameTeams(g.home, g.away, home, away) || bbGameSides(g.home, g.away, gt, home, away, t) === "direct");
})[0] || null;
}
/* the match list of the page counts only for the day its games are on */
function apOfDay(list, dk) {
return list.filter(function(f) { return !isFinite(startMs(f)) || spDayKeyOfMs(startMs(f)) === String(dk); });
}
/* a game that was moved to another day goes to the list of that day and is predicted anew */
function apToDay(g, dk) {
if (g.dayKey === dk) return false;
apWaitAgain(g); g.dayKey = dk; g.at = 0;
return true;
}
async function discover(league, dk) {
var turn = ctx.clears;
var off = keyToOffset(dk);
if (!isFinite(off) || off < 0) return 0;
var _dLs = $("leagueSelect"), _dFs = $("fixtureSelect");
var _dBtn = off === 0 ? $("fixturesTodayBtn") : off === 1 ? $("fixturesTomorrowBtn") : null;
var _reusable = !!(_dLs && _dFs && _dBtn && _dBtn.classList.contains("active") && _dLs.value === league && apOfDay(readFixtureOptions(), dk).length > 0);
if (!_reusable) await ensureFixtures(league, off, true);
var found = await apBoardFilter(apOfDay(readFixtureOptions(), dk)), fresh = 0;
if (turn !== ctx.clears) return 0; /* the list was cleared while this was loading */
found.forEach(function(f) {
var key = league + "|" + f.value;
if (S.games[key]) {
if (f.eventDate) S.games[key].eventDate = f.eventDate;
if (apToDay(S.games[key], dk)) fresh++;
if (typeof S.games[key].srMatchId !== "string") S.games[key].srMatchId = String(f.srMatchId || "");
return;
}
var twin = apFindSameGame(league, dk, f.home, f.away, f.eventDate);
if (twin) {
twin.value = f.value;
if (f.eventDate) twin.eventDate = f.eventDate;
return;
}
S.games[key] = {
key: key,
league: league,
leagueLabel: leagueLabel(league),
value: f.value,
home: f.home,
away: f.away,
eventDate: f.eventDate,
dayKey: dk,
status: "pending",
at: 0,
srMatchId: String(f.srMatchId || "")
};
fresh++;
});
S.run.info[league + "|" + dk] = {
n: found.length,
fresh: fresh,
at: Date.now()
};
return found.length;
}
function bbApLog(level, msg, data) {
try {
if (typeof AFDB !== "undefined" && AFDB && typeof AFDB.log === "function") AFDB.log(level, "AP", String(msg || ""), data === undefined ? null : data);
} catch (_apLogE) {}
try {
if (level === "ERROR" && typeof engineDebug === "function") engineDebug("Auto Parlay failure: " + String(msg || ""), data === undefined ? null : data);
} catch (_apScreenE) {}
}
var _apBoardWarnAt = 0;
function bbApBoardWarn(msg, data) {
try {
var _now = Date.now();
if (_now - _apBoardWarnAt < 6e4) return;
_apBoardWarnAt = _now;
bbApLog("WARN", msg, data || null);
} catch (_apWarnE) {}
}
function setErr(g, msg) {
g.status = "error";
g.err = String(msg || "failed").slice(0, 160);
g.at = Date.now();
bbApLog("ERROR", "game error", { league: g && g.league || "", home: g && g.home || "", away: g && g.away || "", why: g && g.err || "" });
}
async function predictOne(g) {
var tag = engineRule.tag();
for (var turn = 0; turn < 3; turn++) {
await predictOneNow(g);
if (tag === engineRule.tag() || [ "play", "noplay", "projection" ].indexOf(g.status) < 0) return;
tag = engineRule.tag(); apWaitAgain(g);
}
return "again"; /* the mode was changed three times under this game: it waits for its next turn */
}
async function predictOneNow(g) {
var off = keyToOffset(g.dayKey);
if (!isFinite(off) || off < 0) {
g.status = "gone";
g.err = "Match day already passed";
g.at = Date.now();
return;
}
var kickoffAtStartGate = kickoffGate(g);
if (!kickoffAtStartGate.ok) {
g.status = kickoffAtStartGate.reason === "fixture has started" ? "gone" : "error";
g.err = "Pre-match kickoff check failed: " + kickoffAtStartGate.reason;
g.at = Date.now();
return;
}
var _saved = apSavedPredictionFor(g);
if (_saved) {
g.src = _saved.src;
if (_saved.batchId) { g.shadowBatchId = _saved.batchId; g.shadowCapturedAtMs = _saved.capturedAtMs; }
await apFinishGame(g, _saved.picks, _saved.meta);
return;
}
g.src = "";
if (!hasFixture(g.league, g.value)) {
var _reloads = 1;
await ensureFixtures(g.league, off, true);
if (!hasFixture(g.league, g.value) && ctx.want) { await ensureFixtures(g.league, off, true); _reloads++; }
if (!hasFixture(g.league, g.value)) {
if (!ctx.want) return;
g.status = "gone";
g.err = "Not in the league match list after " + _reloads + " reload" + (_reloads === 1 ? "" : "s");
g.at = Date.now();
return;
}
}
var fs = $("fixtureSelect");
fs.value = g.value;
if (fs.value !== g.value) {
g.status = "gone";
g.err = "Match could not be selected in the fixture list";
g.at = Date.now();
return;
}
var busy = await waitFor(function() {
return !root.__engineRunInProgress;
}, 9e4, 250);
if (!busy) {
setErr(g, "Engine busy");
return;
}
if (!sameSelection(g)) {
setErr(g, "Fixture selection changed mid-run");
return;
}
root.__bbFixtureFetchP = null;
root.__lastRunFinalPicks = null;
root.__lastRunFixtureMeta = null;
fs.dispatchEvent(new Event("change", {
bubbles: true
}));
var started = await waitFor(function() {
return !!root.__bbFixtureFetchP;
}, 6e3, 20);
var fp = started ? root.__bbFixtureFetchP : null;
if (!fp) {
setErr(g, "Fetch did not start");
return;
}
var fr = await withTimeout(fp, 3e4);
if (fr === "__timeout__") {
setErr(g, "Fetch timed out");
return;
}
if (!ctx.want) {
return;
}
var aOk = $("aFTScored") && String($("aFTScored").value || "").trim(), bOk = $("bFTScored") && String($("bFTScored").value || "").trim();
if (!aOk || !bOk) {
var st = $("fetchStatus");
g.status = "nodata";
g.err = (st && st.textContent ? st.textContent.trim() : "No recent stats found").slice(0, 160);
g.at = Date.now();
return;
}
if (!sameSelection(g)) {
setErr(g, "Interrupted: the main screen was changed during the run. Tap Build my slip to retry.");
return;
}
/* Design: a game whose lines did not come is asked for them twice more. Without any line it is not predicted: it says "no lines", never "no play", and its ready prediction stands again. */
for (var _lt = 0; _lt < 2 && !apHasLines() && ctx.want && sameSelection(g); _lt++) {
await sleep(_lt ? 2500 : 600);
try { await withTimeout(bbAutoFetchLines(), 14e3); } catch (_eLn) {}
}
if (!ctx.want) return;
if (sameSelection(g) && !apHasLines()) {
g.status = "noline";
g.err = AP_NO_LINES;
g.at = Date.now();
g.best = null;
g.alts = [];
g.projections = [];
return;
}
try {
if (typeof bbEnsureH2HLoaded === "function") await withTimeout(bbEnsureH2HLoaded(), 12e3);
} catch (_eH2h) {}
if (!ctx.want) {
return;
}
if (!sameSelection(g)) {
setErr(g, "Interrupted: the main screen was changed during the run. Tap Build my slip to retry.");
return;
}
var startedMeanwhile = function() {
var gate = kickoffGate(g);
if (gate.ok) return false;
g.status = gate.reason === "fixture has started" ? "gone" : "error";
g.err = "Pre-match kickoff check failed: " + gate.reason;
g.at = Date.now();
return true;
};
if (startedMeanwhile()) return;
root.__bbAutoParlayRun = true;
var rr;
try {
rr = await withTimeout(runEngine(), 3e4);
} finally {
root.__bbAutoParlayRun = false;
}
if (rr === "__timeout__") {
setErr(g, "Run timed out");
return;
}
if (!sameSelection(g)) {
setErr(g, "Interrupted: the main screen was changed during the run. Tap Build my slip to retry.");
return;
}
var picks = root.__lastRunFinalPicks, meta = root.__lastRunFixtureMeta || {};
var normTeam = function(v) {
return String(v || "").toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
};
var metaHome = String(meta.homeTeam || meta.homeTeamName || "").trim(), metaAway = String(meta.awayTeam || meta.awayTeamName || "").trim();
var comparableEventIds = !!(meta.eventId && g.value);
if (comparableEventIds && String(meta.eventId) !== String(g.value) || !comparableEventIds && g.home && g.away && metaHome && metaAway && (normTeam(g.home) !== normTeam(metaHome) || normTeam(g.away) !== normTeam(metaAway))) {
setErr(g, "Fixture identity mismatch: selected " + g.home + " vs " + g.away + ", engine returned " + (metaHome || "?") + " vs " + (metaAway || "?") + ". Leg was not saved.");
return;
}
if (!Array.isArray(picks) || !picks.length) {
var rt = $("results"), txt = rt && rt.textContent ? rt.textContent.replace(/\s+/g, " ").trim().slice(0, 160) : "";
g.status = "nodata";
g.err = txt || "Engine returned no result";
g.at = Date.now();
g.projections = [];
return;
}
if (startedMeanwhile()) return;
await apFinishGame(g, apKeepReady(g, picks), meta);
}
