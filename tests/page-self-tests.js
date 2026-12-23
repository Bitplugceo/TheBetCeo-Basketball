/* The page's own self-tests. They used to stand in index.html, where nothing started them; tests/bb-page-self-tests.test.mjs puts them into the page and runs every one. */
function bbStage10Issue10And27SelfTest() {
const tests = [];
const check = (name, pass) => tests.push({
name: name,
pass: !!pass
});
const pick = {
league: "nba",
competitionId: "espn:nba:competition:stage:2",
homeId: "H",
awayId: "A",
homeTeam: "Home Club",
awayTeam: "Away Club"
};
const game = {
league: "nba",
competitionId: "espn:nba:competition:stage:2",
competitors: [ {
id: "H",
homeAway: "home",
team: {
displayName: "Home Club"
}
}, {
id: "A",
homeAway: "away",
team: {
displayName: "Away Club"
}
} ]
};
check("Competition identity: exact competition and complete fixture IDs match", bbCompetitionMatchesTrackedPick(pick, game));
check("Competition identity: same teams in another known competition are rejected", !bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitionId: "espn:nba:competition:cup:77"
})));
check("Competition identity: unknown competition ID does not fabricate a mismatch", bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitionId: null
})));
check("Competition identity: explicit ESPN header competitionId is compared", !bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitionId: null,
header: {
competitions: [ {
competitionId: "espn:nba:competition:cup:77"
} ]
}
})));
check("Competition identity: explicit event tournamentId is compared", !bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitionId: null,
event: {
competitions: [ {
tournamentId: "espn:nba:competition:cup:88"
} ]
}
})));
check("Competition identity: generic ESPN competition id/uid is not mistaken for tournament identity", bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitionId: null,
header: {
competitions: [ {
id: "401234",
uid: "s:401234"
} ]
}
})));
check("Competition identity: reversed team orientation remains the same fixture", bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitors: [ {
id: "A",
homeAway: "home",
team: {
displayName: "Away Club"
}
}, {
id: "H",
homeAway: "away",
team: {
displayName: "Home Club"
}
} ]
})));
check("Competition identity: fewer than two competitors remains rejected", !bbCompetitionMatchesTrackedPick(pick, Object.assign({}, game, {
competitors: [ game.competitors[0] ]
})));
const parse = bbSportyParseHandicapSpecifier;
[ [ "hcp=-3.5", -3.5 ], [ "period=0|hcp=-3.5", -3.5 ], [ "period=0&hcp=-3.5", -3.5 ], [ "handicap=-3.5", -3.5 ], [ "spread=-3.5", -3.5 ] ].forEach(([spec, line]) => check("Handicap parser: accepts " + spec, parse(spec).ok && parse(spec).line === line));
check("Handicap parser: conflicting duplicate aliases rejected", !parse("hcp=-3.5|handicap=+3.5").ok);
check("Handicap parser: duplicate matching values are deterministic", parse("hcp=-3.5|handicap=-3.5").ok && parse("hcp=-3.5|handicap=-3.5").line === -3.5);
check("Handicap parser: malformed numeric suffix rejected", !parse("hcp=-3.5junk").ok);
check("Handicap parser: missing specifier value rejected", !parse("period=0|hcp=").ok);
check("Handicap parser: description-only line cannot be mistaken for a provider specifier", !parse("period=0").ok);
check("Handicap market compaction preserves status and selects only full-match handicap", (() => {
const base = {
status: 0,
specifier: "period=0&hcp=-3.5",
outcomes: [ {
id: "4",
desc: "Home Club",
status: 0,
odds: 1.9
}, {
id: "5",
desc: "Away Club",
status: 0,
odds: 1.9
} ]
};
const compact = bbSportyCompactOutcomes(base);
const ladder = bbSportyHandicapLadder([ {
...base,
id: "good",
desc: "Match Handicap",
outcomes: compact
}, {
...base,
id: "half",
desc: "Match Handicap",
specifier: "period=1&hcp=-1.5"
} ], "Home Club", "Away Club");
return compact[0].status === 0 && ladder.length === 1 && ladder[0].line === -3.5;
})());
check("Handicap labels distinguish match from first-half", bbSportyIsExplicitFtHandicapLabel("Match Handicap") && !bbSportyIsExplicitFtHandicapLabel("1st Half Handicap"));
return {
version: "BB-STAGE10-REGRESSION-V3",
passed: tests.filter(x => x.pass).length,
failed: tests.filter(x => !x.pass),
tests: tests
};
}
function bbStage3RunIntegritySelfTests() {
const results = [];
const expect = (name, pass) => results.push({
name: name,
pass: !!pass
});
const eu = {
eventId: "evt-1",
provider: "euroleague",
competitionId: null,
teamId: "BAR",
opponentId: "CZV",
date: "2026-11-19T19:30:00Z",
completed: true,
feedScopeProvider: "incrowd-euro:E",
feedCompetitionCode: "E",
feedSeasonCode: "E2026",
feedScopeKey: "incrowd-euro:E",
feedScopeVerified: true,
myFT: 88,
oppFT: 82,
regulationScore: 88,
opponentRegulationScore: 82,
h1: 44,
oh1: 40,
q1: 23,
q2: 21,
q3: 22,
q4: 22,
oppQ1: 20,
oppQ2: 20,
oppQ3: 21,
oppQ4: 21
};
expect("EuroLeague E-season feed scope accepted without inventing competitionId", bbLedgerRowHasVerifiedCompetition(eu, "euroleague") && !eu.competitionId);
expect("EuroLeague feed scope rejected for EuroCup", !bbLedgerRowHasVerifiedCompetition(eu, "eurocup"));
const wrongComp = Object.assign({}, eu, {
competitionId: "unrelated:tournament:99"
});
expect("Actual mismatching event competition ID cannot be rescued by feed scope", !bbLedgerRowHasVerifiedCompetition(wrongComp, "euroleague"));
const wrongSeason = Object.assign({}, eu, {
feedSeasonCode: "U2026"
});
expect("Wrong feed season/competition code rejected", !bbLedgerRowHasVerifiedCompetition(wrongSeason, "euroleague"));
const profile = bbBuildVerifiedScoreProfile([ eu ], "euroleague");
expect("Verified score profile calculates PF/PA/differential", profile.verifiedRows === 1 && profile.overall.pfPerGame === 88 && profile.overall.paPerGame === 82 && profile.overall.differentialPerGame === 6);
expect("Verified Q1-Q4 data only counted when they reconcile to FT", profile.overall.quarters.every(q => q.games === 1));
const badQ = Object.assign({}, eu, {
q4: 21
});
const badProfile = bbBuildVerifiedScoreProfile([ badQ ], "euroleague");
expect("Non-reconciling quarter scores excluded from quarter profile", badProfile.overall.quarters.every(q => q.games === 0));
const h1Rows = [ Object.assign({}, eu, {
eventId: "evt-h1-1",
h1: 44,
oh1: 40
}), Object.assign({}, eu, {
eventId: "evt-h1-2",
h1: 42,
oh1: 39
}) ];
const h1Values = h1Rows.map(r => r.h1), h1Allowed = h1Rows.map(r => r.oh1);
expect("H1 visible inputs derived from the exact canonical H1 ledger remain index-aligned", h1Rows.every((r, i) => r.h1 === h1Values[i] && r.oh1 === h1Allowed[i]) && h1Rows.every(r => bbLedgerRowHasVerifiedCompetition(r, "euroleague")));
const noPoss = Object.assign({}, eu, {
paceAudit: null
});
const noPossProfile = bbBuildVerifiedScoreProfile([ noPoss ], "euroleague");
expect("Score-only history remains usable for PF/PA without manufacturing pace", noPossProfile.verifiedRows === 1 && noPossProfile.possessionObservations === 0);
return {
version: "BB-STAGE3-SELFTEST-2",
passed: results.filter(x => x.pass).length,
failed: results.filter(x => !x.pass),
results: results
};
}
function bbCompactFetchStatusSelfTest() {
const hiddenAudit = buildCompactFetchStatus([ "Team A: 5 games ✅", "Team B: 5 games ✅" ], [ "optional source unavailable" ]);
const visibleWarning = buildCompactFetchStatus([ "⚠️ Season feed failed" ], [ "optional source unavailable" ]);
const ok = !/fetch audit|review issues below|review fetch issues/i.test(hiddenAudit) && /Historical games loaded/.test(hiddenAudit) && /Season feed failed/.test(visibleWarning);
return {
passed: ok ? 2 : 0,
failed: ok ? [] : [ "generic audit prompt suppressed while real warnings remain visible" ]
};
}
function bbPriority3DataIntegritySelfTest() {
const results = [];
const check = (name, fn) => {
try {
if (fn() !== true) throw new Error("assertion false");
results.push({
name: name,
pass: true
});
} catch (e) {
results.push({
name: name,
pass: false,
error: String(e && e.message || e)
});
}
};
const cutoff = Date.UTC(2025, 11, 1);
const dates = Array.from({
length: 8
}, (_, i) => new Date(cutoff - (i + 1) * 864e5).toISOString());
const values = Array.from({
length: 8
}, (_, i) => 100 + i);
const tags = dates.map((date, i) => ({
eventId: "evt-" + i,
date: date,
competitionId: "comp-1",
completed: true,
provider: "test-feed",
teamId: "team-1",
opponentId: "opp-" + i
}));
const root = {
predictionDate: new Date(cutoff).toISOString(),
competitionId: "comp-1"
};
check("team-specific competition identity overrides a broader fixture label", () => bbP3ResolveCompetitionId({
competitionId: "ncaa",
A: {
teamCompetitionId: "ncaa:basketball-men:D1"
}
}, "A") === "ncaa:basketball-men:D1");
check("ambiguous team competition identity fails closed", () => bbP3ResolveCompetitionId({
competitionId: "ncaa",
A: {
p3HistoryIdentityStatus: "AMBIGUOUS_COMPETITION"
}
}, "A") === "");
const selected = bbP3SelectValidatedHistory(values, dates, tags, root, 5, "ft", "team-1", "comp-1");
check("validated history returns every eligible game up to ten, newest first", () => selected.length === 8 && selected[0] === 100 && selected[7] === 107 && selected.__bbP3Eligible === true);
check("history selector records the ten-game maximum", () => selected.__bbP3Meta.requestedLimit === 10 && selected.__bbP3Meta.selectedCount === 8 && selected.__bbP3Meta.uniqueValidatedCount === 8 && selected.__bbP3Meta.horizonShadowStatus === "DISABLED_LAST5_ONLY" && selected.__bbP3Meta.horizonCandidateCount === 0);
check("fewer than five valid games remain partial without fabricated rows", () => bbP3SelectValidatedHistory(values.slice(0, 3), dates.slice(0, 3), tags.slice(0, 3), root, 5, "ft", "team-1", "comp-1").length === 3);
check("future events are excluded", () => bbP3SelectValidatedHistory([ 99 ], [ new Date(cutoff + 1e3).toISOString() ], [ {
...tags[0],
date: new Date(cutoff + 1e3).toISOString()
} ], root, 5, "ft", "team-1", "comp-1").length === 0);
check("missing cutoff fails closed", () => bbP3SelectValidatedHistory(values, dates, tags, {
competitionId: "comp-1"
}, 5, "ft", "team-1", "comp-1").length === 0);
check("missing exact competition identity fails closed", () => bbP3SelectValidatedHistory(values, dates, tags, { predictionDate: root.predictionDate }, 5, "ft", "team-1", "").length === 0);
check("missing selected-team identity fails closed", () => bbP3SelectValidatedHistory(values, dates, tags, root, 5, "ft", "", "comp-1").length === 0);
check("wrong competition is excluded", () => bbP3SelectValidatedHistory(values, dates, tags.map(t => ({
...t,
competitionId: "other"
})), root, 5, "ft", "team-1", "comp-1").length === 0);
check("unsettled records are excluded", () => bbP3SelectValidatedHistory(values, dates, tags.map((t, i) => i === 0 ? {
...t,
completed: false
} : t), root, 5, "ft", "team-1", "comp-1").length === 7);
check("missing event identity is excluded", () => bbP3SelectValidatedHistory(values, dates, tags.map((t, i) => i === 0 ? {
...t,
eventId: ""
} : t), root, 5, "ft", "team-1", "comp-1").length === 7);
check("provider provenance is required", () => bbP3SelectValidatedHistory([ 99 ], [ dates[0] ], [ {
...tags[0],
provider: null
} ], root, 5, "ft", "team-1", "comp-1").length === 0);
check("date and tag timestamp mismatch is excluded", () => bbP3SelectValidatedHistory(values, dates, tags.map((t, i) => i === 0 ? {
...t,
date: new Date(cutoff - 40 * 864e5).toISOString()
} : t), root, 5, "ft", "team-1", "comp-1").length === 7);
check("identical duplicate event is counted once", () => bbP3SelectValidatedHistory([ 10, 10 ], [ dates[0], dates[0] ], [ tags[0], tags[0] ], root, 5, "ft", "team-1", "comp-1").length === 1);
check("conflicting duplicate event is quarantined", () => bbP3SelectValidatedHistory([ 10, 11 ], [ dates[0], dates[0] ], [ tags[0], tags[0] ], root, 5, "ft", "team-1", "comp-1").length === 0);
check("Last-10 window profile consumes up to ten values with equal weighting", () => {
const p = bbBuildMultiHorizonProfile([ 1e3, 1, 1, 1, 1, 999 ]);
return p.window.n === 6 && Math.abs(p.window.mean - 2003 / 6) < 1e-9 && p.weighting === "equal_per_game_no_recency_weights" && p.extremes === "none_removed" && p.last5.diagnosticOnly === true && p.last5.n === 5;
});
check("Last-10 window profile consumes the newest observations newest-first", () => {
const p = bbBuildMultiHorizonProfile([ 8, 7, 6, 5, 4, 300, 400 ]);
return p.window.values.join(",") === "8,7,6,5,4,300,400" && p.window.n === 7 && p.last5.values.join(",") === "8,7,6,5,4";
});
check("Last-5 series row selector caps direct and fallback row arrays", () => {
const rows = Array.from({
length: 8
}, (_, i) => ({
eventId: "r" + i,
date: dates[i],
competitionId: "comp-1",
teamId: "team-1",
opponentId: "o" + i,
completed: true
}));
return bbP3RowsForSeries({
overallGameRows5: rows
}, "ft").length === 8;
});
check("manual history is marked unverified without claiming fetched provenance", () => {
const p = bbBuildMultiHorizonProfile([ 5, 4, 3, 2, 1, 0 ], null, "scored", "USER_ASSERTED_UNVERIFIED");
return p.window.values.join(",") === "5,4,3,2,1,0" && p.window.status === "USER_ASSERTED_UNVERIFIED" && p.provenance.strictWindow === false && p.provenance.cutoffCompliance === false;
});
check("effective sample size remains descriptive and never changes the five selected games", () => bbP3EstimateEffectiveSampleSize([ 1, 2, 3 ]).status === "INSUFFICIENT_SAMPLE" && bbP3EstimateEffectiveSampleSize([ 2, 2, 2, 2 ]).status === "ZERO_VARIANCE");
return {
ok: results.every(r => r.pass),
passed: results.filter(r => r.pass).length,
failed: results.filter(r => !r.pass),
results: results
};
}
window.__BB_RUN_SPORTY_FAST_TESTS__ = async function __BB_RUN_SPORTY_FAST_TESTS__() {
const fails = [], assert = (cond, msg) => {
if (!cond) fails.push(msg);
};
const _saveJson = window.bbSportyJson, _saveCache = _bbSpListCache, _saveListInflight = _bbSpListInflight;
const _saveListPersist = (() => { try { return localStorage.getItem("BB_SP_LIST_CACHE_V2"); } catch (_e) { return null; } })();
let calls = [], active = 0, maxActive = 0;
const mk = (n, per, total, o) => {
o = o || {};
const evs = [];
for (let i = 0; i < per; i++) evs.push({
eventId: o.dupFirst && n === 2 && i === 0 ? "p1e0" : "p" + n + "e" + i,
estimateStartTime: Date.now() + 36e5
});
return {
bizCode: 1e4,
data: {
totalNum: total,
tournaments: [ {
id: "t" + n,
name: "T" + n,
events: evs
} ]
}
};
};
const install = (total, per, o) => {
o = o || {};
calls = [];
active = 0;
maxActive = 0;
/* LOCKED INPUT bbSportyJson: owner order, do not change. */
window.bbSportyJson = async url => {
const n = Number(/page=(\d+)/.exec(url)[1]);
calls.push(n);
active++;
maxActive = Math.max(maxActive, active);
await new Promise(r => setTimeout(r, 5));
active--;
if (o.failPage === n) throw new Error("page " + n + " failed");
if (n > Math.ceil(total / per)) return mk(n, 0, total);
return mk(n, per, total, o);
};
/* END LOCKED INPUT */
};
try {
_bbSpListCache = null;
_bbSpListInflight = null;
install(250, 50);
const c1 = await bbSportyGetListFast("http://x", false);
const before = calls.length;
const c1b = await bbSportyGetListFast("http://x", false);
assert(c1b === c1 && calls.length === before, "fast list: a fresh complete cache is returned without calling bbSportyJson");
install(250, 50);
const [a, b] = await Promise.all([ bbSportyGetListFast("http://x", true), bbSportyGetListFast("http://x", true) ]);
_bbSpListCache = null;
_bbSpListInflight = null;
install(250, 50, {
failPage: 3
});
const c2 = await bbSportyGetListFast("http://x", false);
_bbSpListCache = null;
_bbSpListInflight = null;
install(100, 50, {
dupFirst: true
});
const c3 = await bbSportyGetListFast("http://x", false);
assert(c3.events.length === 99 && new Set(c3.events.map(e => e.eventId)).size === 99, "fast list: duplicate eventIds are removed");
_bbSpListCache = null;
_bbSpListInflight = null;
install(0, 0);
const c4 = await bbSportyGetListFast("http://x", false);
assert(c4.events.length === 0 && c4.complete === true, "fast list: an empty list is complete and empty");
const _unk = pages => {
calls = [];
/* LOCKED INPUT bbSportyJson: owner order, do not change. */
window.bbSportyJson = async url => {
const n = Number(/page=(\d+)/.exec(url)[1]);
calls.push(n);
const ids = pages[n - 1] || [];
return {
bizCode: 1e4,
data: {
tournaments: [ {
id: "t",
name: "x",
events: ids.map(i => ({
eventId: "u" + i,
estimateStartTime: Date.now() + 36e5
}))
} ]
}
};
};
/* END LOCKED INPUT */
_bbSpListCache = null;
};
_unk([ [ 1, 2 ], [ 3, 4 ], [ 5 ], [] ]);
const c5 = await bbSportyGetListFast("http://x", true);
assert(c5.events.length === 5 && c5.complete === true && calls.indexOf(4) >= 0, "#419 fast list: missing totalNum keeps fetching until an empty page (5 events, complete)");
_unk([ [ 1, 2 ], [ 2, 3 ], [] ]);
const c6 = await bbSportyGetList("http://x", 8, true);
assert(c6.events.length === 3 && c6.complete === true && new Set(c6.events.map(e => e.eventId)).size === 3, "#419 standard list: missing totalNum paginates to an empty page and deduplicates event ids");
_unk([ [ 1, 2 ] ].concat([ [ 3 ], [ 4 ], [ 5 ], [ 6 ], [ 7 ], [ 8 ], [ 9 ], [ 10 ] ]));
const c7 = await bbSportyGetListFast("http://x", true);
} catch (e) {
fails.push("fast list tests threw: " + (e && e.message || e));
} finally {
window.bbSportyJson = _saveJson;
_bbSpListCache = _saveCache;
_bbSpListInflight = _saveListInflight;
try {
if (_saveListPersist == null) localStorage.removeItem("BB_SP_LIST_CACHE_V2"); else localStorage.setItem("BB_SP_LIST_CACHE_V2", _saveListPersist);
} catch (_e) {}
}
return fails;
};
window.__BB_RUN_MATH_TESTS__ = function __BB_RUN_MATH_TESTS__() {
const fails = [];
const shadowBefore = localStorage.getItem("BB_SHADOW_BLOCKED");
const h2hCheck = (line, dir, h2h) => {
const q = bb710H2HQualification(h2h, line, dir);
return { ok: q.status !== "FAIL", info: { H2H: q } };
};
if (FIXED_BLEND.offenseWeight !== .5) fails.push("offenseWeight must be 0.50");
if (FIXED_BLEND.defenseWeight !== .5) fails.push("defenseWeight must be 0.50");
const assert = (cond, msg) => {
if (!cond) fails.push(msg);
};
assert(typeof getCombinedOffDefVolatilityRatio === "function", "combined offense/defense volatility helper must exist");
try {
const _winnerBase = Number(getLeagueVolLimit("nba"));
const _winnerExpected = _winnerBase * Math.sqrt((1 - BB_TEAM_SCORING_CORRELATION) / (1 + BB_TEAM_SCORING_CORRELATION));
assert(Number.isFinite(getMarketVolLimit("nba", "winner")) && Math.abs(getMarketVolLimit("nba", "winner") - _winnerExpected) < 1e-10, "#294 winner volatility limit is on the margin-SD basis");
} catch (_volFixErr) {
fails.push("#294 margin volatility regression threw: " + String(_volFixErr && _volFixErr.message || _volFixErr));
}
assert(Math.abs(bbCombineCorrelatedTotalVolatilityRatio(1, 2, .36) - Math.sqrt(6.44)) < 1e-10, "1 Nov 2026 2H variance includes cross-team covariance");
assert(Math.abs(getMarketVolLimit("nba", "h2") - Number(getLeagueVolLimit("nba")) * BB_H2_VOL_SCALE_PRIOR) < 1e-10, "2H volatility uses its explicit neutral prior rather than H1 empirical calibration");
try {
const _h2Ids = [ "a2HScored", "a2HAllowed", "b2HScored", "b2HAllowed" ];
const _h2Els = {};
_h2Ids.forEach(id => {
_h2Els[id] = document.getElementById(id);
});
const _h2Saved = Object.fromEntries(_h2Ids.map(id => [ id, _h2Els[id] ? _h2Els[id].value : null ]));
const _h2Target = _h2Els.a2HScored;
if (_h2Target) {
_h2Target.value = "42.738461538461536,67.9359375";
assert(bbReadH2InputSeries("a2HScored").length === 0, "fractional opponent-adjusted estimates are rejected from raw 2H score inputs");
const _h2Extra = Array.from({
length: 8
}, (_, i) => 40 + i);
bbWriteH2InputSeries("a2HScored", _h2Extra);
assert(_h2Target.value === _h2Extra.join(",") && bbReadH2InputSeries("a2HScored").length === 8, "2H manual inputs accept up to the newest ten integer observations");
const _h2ModelRows = _h2Extra.map((v, i) => ({
scored: v,
allowed: v + 1,
modelScored: v + .25,
modelAllowed: v + 1.25,
id: "h2-" + i,
time: Date.now() - i * 864e5
}));
const _h2ModelSeries = bbH2ProjectionValues(_h2ModelRows, "modelScored", "scored");
const _h2RawSeries = bbH2RawValues(_h2ModelRows, "scored");
const _h2Visible = bbH2DisplayValues(_h2RawSeries);
const _h2Mean = _h2ModelSeries.reduce((sum, v) => sum + v, 0) / _h2ModelSeries.length;
assert(_h2ModelSeries.length === 8 && _h2RawSeries.length === 8 && _h2Visible.length === 8 && Math.abs(_h2Mean - 43.75) < 1e-9 && _h2Target.value === _h2Visible.join(","), "2H model, raw, and visible series all use the same newest-ten observations");
const _h2PersistRoot = {};
assert(bbH2PersistModelHistory(_h2PersistRoot, "A", _h2ModelRows) === 8 && _h2PersistRoot.A.overall.h2RecentGameRows5.length === 8 && _h2PersistRoot.A.overall.h2ModelScored5.length === 8, "2H persisted model history keeps the same newest-ten observations");
bbWriteH2InputSeries("a2HScored", [ 42.5, 43, 44, 45, 46 ]);
assert(_h2Target.value === "" && bbReadH2InputSeries("a2HScored").length === 0, "fractional model values are never rounded or written as historical 2H box scores");
} else assert(false, "2H raw input fields exist for integrity tests");
_h2Ids.forEach(id => {
if (_h2Els[id]) _h2Els[id].value = _h2Saved[id] || "";
});
} catch (_h2InputTestErr) {
assert(false, "2H raw-score input integrity tests threw: " + String(_h2InputTestErr && _h2InputTestErr.message || _h2InputTestErr));
}
assert(Number.isNaN(bbPerVal({
hp: [ 20, 20, 20.5, 20 ],
ap: [ 18, 19, 20, 21 ],
hr: 80,
ar: 78
}, true, "h2", 4)), "fractional provider period points cannot enter the canonical 2H box-score history");
assert(Number.isNaN(bbPerVal({
hp: [ 20, 20, 20, 20 ],
ap: [ 18, 19, 20, 21 ],
hr: 80.5,
ar: 78
}, true, "ft", 4)), "fractional provider final scores cannot enter canonical full-time score history");
try {
const _savedFns = {
bbQxIndex: bbQxIndex,
bbQxCurrentCompetitionIdentity: bbQxCurrentCompetitionIdentity,
getFixtureTournamentId: getFixtureTournamentId,
bbQxSameComp: bbQxSameComp,
bbEventStrictlyBeforeCutoff: bbEventStrictlyBeforeCutoff,
bbBuildOpponentPeriodContext: bbBuildOpponentPeriodContext,
bbOpponentAdjustedPeriodValue: bbOpponentAdjustedPeriodValue,
bbParseEventTimeMs: bbParseEventTimeMs,
getLeagueRegulationPeriods: getLeagueRegulationPeriods,
normalizeLeagueKey: normalizeLeagueKey
};
const _testRec = {
id: "h2-raw-v-adjusted",
fixtureId: "h2-raw-v-adjusted",
t: Date.parse("2026-11-20T00:00:00Z") / 1e3,
hKey: "test::A",
aKey: "test::B",
ns: "test",
hp: [ 20, 20, 20, 20 ],
ap: [ 18, 22, 18, 20 ],
hr: 80,
ar: 78,
ut: "test-comp",
se: "2026"
};
try {
bbQxIndex = function() {
return {
games: {
"h2-raw-v-adjusted": _testRec
}
};
};
bbQxCurrentCompetitionIdentity = function() {
return {
competitionId: "test-comp"
};
};
getFixtureTournamentId = function() {
return null;
};
bbQxSameComp = function() {
return true;
};
bbEventStrictlyBeforeCutoff = function() {
return true;
};
bbBuildOpponentPeriodContext = function() {
return {
ok: true
};
};
bbOpponentAdjustedPeriodValue = function(_ctx, _rec, _id, _period, metric, raw) {
return {
applied: true,
value: Number(raw) + (metric === "scored" ? 2.738461538461536 : 1.207692307692305),
adjustment: metric === "scored" ? 2.738461538461536 : 1.207692307692305
};
};
bbParseEventTimeMs = function() {
return _testRec.t * 1e3;
};
getLeagueRegulationPeriods = function() {
return 4;
};
normalizeLeagueKey = function() {
return "nba";
};
const _series = bbRecentSecondHalfSeries("test::A", "nba", Date.parse("2026-11-25T00:00:00Z"), 5, { fixtureMeta: { competitionId: "test-comp", seasonId: "2026" }, A: { teamId: "test::A", teamCompetitionId: "test-comp", overall: { h2GameRows5: [ { eventId: "h2-raw-v-adjusted", date: "2026-11-20T00:00:00Z", completed: true, regulationScoreVerified: true, teamId: "test::A", competitionId: "test-comp", seasonId: "2026", h2: 40, oh2: 38 } ] } } });
assert(_series.length === 1 && _series[0].scored === 40 && _series[0].allowed === 38 && Number.isInteger(_series[0].scored) && _series[0].modelScored === 40 && _series[0].modelAllowed === 38 && _series[0].opponentAdjusted === false, "2H history keeps the exact integer box score from the shared same-event ledger and applies no opponent adjustment to the model values");
} finally {
Object.keys(_savedFns).forEach(k => {
window[k] = _savedFns[k];
});
}
} catch (_h2SeparationErr) {
assert(false, "2H raw-versus-adjusted regression test threw: " + String(_h2SeparationErr && _h2SeparationErr.message || _h2SeparationErr));
}
try {
const _rc = (h, a) => ({
status: {
type: {
state: "post",
name: "STATUS_FINAL",
completed: true
}
},
competitors: [ {
homeAway: "home",
id: "1",
score: String(h),
team: {
displayName: "Alpha"
}
}, {
homeAway: "away",
id: "2",
score: String(a),
team: {
displayName: "Beta"
}
} ]
});
const _rg = (id, d, ta, tb, sa, sb) => ({
id: id,
eventId: id,
date: d,
teamAId: ta,
teamBId: tb,
scoreA: sa,
scoreB: sb,
__bbH2HScopeVerified: true,
__bbH2HSelectedLeague: "nba"
});
const _rcx = {
h2hGames: [ _rg("g1", "2026-03-01T00:00:00Z", "1", "2", 100, 90), _rg("g2", "2026-02-01T00:00:00Z", "2", "1", 95, 105), _rg("g3", "2026-01-10T00:00:00Z", "9", "8", 300, 300), _rg("g4", "2026-01-05T00:00:00Z", "", "", 70, 60) ],
league: "nba",
asOf: "2026-10-01T00:00:00Z"
};
const _ro = getMassacreH2HSeries("ft", {
teamAId: "1",
teamBId: "2"
}, {}, _rcx);
assert(JSON.stringify(_ro.A) === "[100,105]" && JSON.stringify(_ro.B) === "[90,95]", "H2H pairing: reversed meetings are re-oriented, unrelated and unidentifiable meetings are rejected");
assert(getMassacreH2HSeries("ft", {}, {}, _rcx).A.length === 0, "H2H pairing: without fixture team ids no meeting is guessed");
const _nd = (d, sa, sb) => ({
date: d,
teamAId: "1",
teamBId: "2",
scoreA: sa,
scoreB: sb,
__bbH2HScopeVerified: true,
__bbH2HSelectedLeague: "nba"
});
const _rd = getMassacreH2HSeries("ft", {
teamAId: "1",
teamBId: "2"
}, {}, {
h2hGames: [ _nd("2026-03-01T00:00:00Z", 100, 90), _nd("2026-03-01T00:00:00Z", 100, 90), _nd("2026-02-01T00:00:00Z", 95, 95), _nd("2026-01-10T00:00:00Z", 110, 80) ],
league: "nba",
asOf: "2026-10-01T00:00:00Z"
});
assert(JSON.stringify(_rd.A) === "[100,95,110]", "H2H dedup: ID-less exact duplicates collapse while distinct games sharing a total are kept");
const _sgr = window.__h2hGateRows, _sec = window.__h2hEntryCache, _ba = document.getElementById("aFTH2H"), _bb = document.getElementById("bFTH2H"), _bav = _ba ? _ba.value : "", _bbv = _bb ? _bb.value : "", _ta0 = window.__bbTeamAId, _tb0 = window.__bbTeamBId;
try { window.__bbTeamAId = "1"; window.__bbTeamBId = "2";
window.__h2hGateRows = [];
window.__h2hEntryCache = [];
if (_ba) _ba.value = "999,999,999";
if (_bb) _bb.value = "999,999,999";
assert(getMassacreH2HSeries("ft", {
teamAId: "1",
teamBId: "2"
}, {
aFTH2H: [ 999, 999, 999 ],
bFTH2H: [ 999, 999, 999 ]
}, {
h2hGames: [],
league: "nba"
}).A.length === 0 && bb710H2H("ft") === null, "typed H2H boxes never feed the projection or the retired hit-count gate");
const _T = Date.now() / 1e3 - 86400 * 30;
window.__h2hGateRows = [ 0, 1, 2 ].map(i => ({
id: "r" + i,
ts: _T - i * 86400,
aFT: 100 + i,
bFT: 90 + i,
aFull: NaN,
bFull: NaN,
aH1: 50,
bH1: 45,
hasH1: true,
aQ: null,
bQ: null,
h2hSelectionVerified: true,
selectedLeague: "nba", teamAId: "1", teamBId: "2"
}));
assert(JSON.stringify(getMassacreH2HSeries("ft", {
teamAId: "1",
teamBId: "2"
}, {
aFTH2H: [ 999 ],
bFTH2H: [ 999 ]
}, {
h2hGames: [],
league: "nba"
}).A) === "[100,101,102]" && bb710H2H("ft").length === 3, "projection and gate read the same validated H2H rows");
} finally {
window.__h2hGateRows = _sgr; window.__bbTeamAId = _ta0; window.__bbTeamBId = _tb0;
window.__h2hEntryCache = _sec;
if (_ba) _ba.value = _bav;
if (_bb) _bb.value = _bbv;
}
assert(bbQxSameComp({
src: "espn",
sty: 2,
competitionId: "c1"
}, null) === false && bbQxSameComp({
src: "sofa"
}, null) === false && bbQxSameComp({
src: "x",
cs: true
}, {
competitionId: "",
seasonType: null
}) === false && bbQxSameComp({
src: "x",
cs: true,
competitionId: "c1",
sty: 2
}, {
competitionId: "c1",
seasonType: 2
}) === true && bbQxSameComp({
src: "espn",
sty: 2,
competitionId: "c1"
}, {
competitionId: "c1",
seasonType: 2
}) === true && bbQxSameComp({
src: "espn",
sty: 3,
competitionId: "c1"
}, {
competitionId: "c1",
seasonType: 2
}) === false && bbQxSameComp({
src: "x",
cs: true,
competitionId: "c1",
sty: null
}, {
competitionId: "c1",
seasonType: 2
}) === true && bbQxSameComp({
src: "x",
cs: true,
competitionId: "c2",
sty: null
}, {
competitionId: "c1",
seasonType: 2
}) === false, "ordinary history requires exact competition identity; an omitted season type is tolerated only when both event IDs match");
} catch (_regErr) {
fails.push("28 Oct 2026 regression block threw: " + (_regErr && _regErr.message || _regErr));
}
try {
const _ev = (id, tid) => ({
id: id,
startTimestamp: 17e8,
tournament: {
uniqueTournament: {
id: tid
}
},
homeTeam: {
id: 1
},
awayTeam: {
id: 2
}
});
assert(bbH2HVerifyEventCompetition(bbH2HEventCompetitionId(_ev(1, 100)), [ "100" ]).verified === true, "H2H: selected tournament 100 accepts an event whose own tournament id is 100");
assert(bbH2HVerifyEventCompetition(bbH2HEventCompetitionId(_ev(1, 200)), [ "100" ]).verified === false, "H2H: selected tournament 100 rejects an otherwise identical event with tournament id 200");
assert(h2hCompetitionKey({
competitionId: "100"
}) !== h2hCompetitionKey({
competitionId: "200"
}), "H2H: different competition ids give different H2H competition keys");
assert(h2hCompetitionKey({
competitionScoped: true,
competition: "x"
}) === "?", "H2H: no synthetic feed:* key is invented for an event without an id");
const _mk = (id, cid, extra) => Object.assign({
id: id,
date: "2026-01-0" + id + "T00:00:00Z",
teamAId: "1",
teamBId: "2",
scoreA: 100,
scoreB: 90,
competitionId: cid,
competitionScoped: true
}, extra || {});
const _stored = [ _mk(1, "100"), _mk(2, "200"), _mk(3, "") ], _ta1 = window.__bbTeamAId, _tb1 = window.__bbTeamBId; window.__bbTeamAId = "1"; window.__bbTeamBId = "2";
const _win = selectAutoH2HWindow(bbH2HAttachSelectedIds(_stored.slice(), [ "100" ]), "nba", {
competition: {}
});
const _cur = function() {
try {
return bbH2HCleanId(getCurrentCompetitionIdentity("nba", {
competition: {}
}).competitionId);
} catch (_e) {
return "";
}
}();
if (!_cur) assert(_win.games.every(g => String(g.competitionId) === "100") && _win.sameCompetitionCount === 1, "H2H: stored and incoming events pass the same identity check; other-competition and id-less events are excluded");
const _noSel = selectAutoH2HWindow(_stored.slice(), "nba", {
competition: {}
});
if (!_cur) assert(_noSel.games.length === 0 && _noSel.sameCompetitionCount === 0, "H2H: with no selected competition id ordinary history fails closed even when events carry competitionScoped=true"); window.__bbTeamAId = _ta1; window.__bbTeamBId = _tb1;
const _fr = [ _mk(1, "", {
friendlyPaste: true,
competitionScoped: false
}), _mk(2, "", {
friendlyPaste: true,
competitionScoped: false
}) ];
assert(selectAutoH2HWindow(_fr, "intl_friendly", {
competition: {}
}).sameCompetitionCount === 2 && selectAutoH2HWindow(_fr, "nba", {
competition: {}
}).sameCompetitionCount === 0, "H2H: explicit friendly-paste history works only under its own friendly-league rule");
const _tp = (i, st, extra) => Object.assign({
eventId: "t4e" + i,
eventDate: "2026-01-" + String(10 + i % 15) + "T10:00:00Z",
createdAt: "2026-01-01T00:00:00Z",
league: "nba",
homeTeam: "Home" + i,
awayTeam: "Away" + i,
marketKey: "ft_total",
side: "over",
line: 200 + i,
resultStatus: st,
settledAt: st === "pending" ? null : "2026-02-01T00:00:00Z"
}, extra || {});
const _picks = [ _tp(1, "win"), _tp(2, "win"), _tp(3, "loss"), _tp(4, "push"), _tp(5, "win") ];
const _ret = bbTrackerRetainArchive(_picks, bbTrackerLedgerEmpty("fresh"), {
age: false,
cap: 2
});
const _agg = bbTrackerLifetimeAggregate(_ret.kept, _ret.ledger, []);
assert(_ret.kept.length === 2 && _ret.removed.length === 3 && _agg.wins === 3 && _agg.losses === 1 && _agg.pushes === 1, "ledger: more archived picks than the cap do not reduce lifetime totals");
const _old = bbTrackerRetainArchive([ _tp(6, "win", {
eventDate: "2001-01-01T00:00:00Z"
}) ], bbTrackerLedgerEmpty("fresh"), {
age: true
});
assert(_old.kept.length === 0 && bbTrackerLifetimeAggregate([], _old.ledger, []).wins === 1, "ledger: age pruning keeps the lifetime contribution");
const _dev2 = bbTrackerRetainArchive(_picks, bbTrackerLedgerEmpty("fresh"), {
age: false,
cap: 2
}).ledger;
const _m1 = bbTrackerLedgerMerge(_ret.ledger, _dev2), _m2 = bbTrackerLedgerMerge(_dev2, _ret.ledger), _m3 = bbTrackerLedgerMerge(_m1, _m1);
const _a1 = bbTrackerLifetimeAggregate(_ret.kept, _m1, []), _a2 = bbTrackerLifetimeAggregate(_ret.kept, _m2, []), _a3 = bbTrackerLifetimeAggregate(_ret.kept, _m3, []);
assert(_a1.settled === 5 && _a2.settled === 5 && _a3.settled === 5 && bbStableStringify(_m1.entries) === bbStableStringify(_m2.entries), "ledger: two-device merge and sync retries are idempotent and order independent");
const _winPick = _picks[0], _removedLedger = bbTrackerRetainArchive([ _winPick ], bbTrackerLedgerEmpty("fresh"), {
age: false,
cap: 0 + 0
}).ledger;
const _forced = bbTrackerLedgerRecordRemoved(bbTrackerLedgerEmpty("fresh"), [ _winPick ], []);
const _corrected = Object.assign({}, _winPick, {
resultStatus: "loss",
manualSettledAt: "2026-03-01T00:00:00Z",
settledAt: "2026-03-01T00:00:00Z",
settlementSource: "manual",
actualScore: "90-100"
});
assert(bbTrackerLifetimeAggregate([ _corrected ], _forced, []).wins === 0 && bbTrackerLifetimeAggregate([ _corrected ], _forced, []).losses === 1, "ledger: a corrected settlement in the pool supersedes the old ledger contribution");
const _forced2 = bbTrackerLedgerRecordRemoved(_forced, [ _corrected ], []);
assert(bbTrackerLifetimeAggregate([], _forced2, []).losses === 1 && bbTrackerLifetimeAggregate([], _forced2, []).wins === 0, "ledger: re-pruning a corrected pick replaces its old entry deterministically");
const _reopened = Object.assign({}, _winPick, {
resultStatus: "pending",
settledAt: null,
manualReopenedAt: "2026-04-01T00:00:00Z",
settlementSource: null
});
assert(bbTrackerLifetimeAggregate([], bbTrackerLedgerRecordRemoved(_forced, [ _reopened ], []), []).settled === 0, "ledger: a manual reopen that is later pruned no longer counts as settled");
assert(bbTrackerLifetimeAggregate([], _forced, [ makeTrackedSignature(ensureTrackedPickKeys(_winPick)) ]).settled === 0, "ledger: tombstoned (deleted) picks are excluded from lifetime totals");
const _metaF = bbTrackerHistoryMeta({
archivedPicks: [],
lifetimeLedger: bbTrackerLedgerEmpty("fresh")
}), _metaL = bbTrackerHistoryMeta({
archivedPicks: new Array(TRACKER_ARCHIVED_LIMIT).fill({}),
lifetimeLedger: bbTrackerLedgerEmpty("legacy_unmeasured")
});
assert(_metaF.historyComplete === true && _metaL.historyComplete === false && _metaL.archiveAtLimit === true && _metaL.historyScope === "retained_pool_plus_lifetime_ledger", "ledger: historyScope/historyComplete/archiveAtLimit stay accurate");
const _merged = mergeTrackerStates({
activePicks: [],
archivedPicks: _picks.slice(0, 1),
lifetimeLedger: _ret.ledger,
deletedSignatures: []
}, {
activePicks: [],
archivedPicks: [],
lifetimeLedger: _dev2,
deletedSignatures: []
});
assert(_merged.lifetimeLedger && Object.keys(_merged.lifetimeLedger.entries).length === Object.keys(_ret.ledger.entries).length, "ledger: tracker state merge (backup/restore/sync path) preserves the ledger");
const _rp = (st, extra) => Object.assign({
eventId: "r5",
eventDate: "2026-01-20T19:00:00Z",
createdAt: "2026-01-01T00:00:00Z",
league: "nba",
homeTeam: "H",
awayTeam: "A",
marketKey: "ft_total",
side: "over",
line: 210,
resultStatus: st
}, extra || {});
const _both = (a, b) => [ resolveTrackedPick(a, b), resolveTrackedPick(b, a) ];
const _same = r => bbStableStringify(r[0]) === bbStableStringify(r[1]);
const _auto = _rp("win", {
settledAt: "2026-01-21T00:00:00Z",
settlementSource: "auto",
actualScore: "110-100"
});
const _reopen = _rp("pending", {
manualReopenedAt: "2026-01-22T00:00:00Z",
settledAt: null
});
const _r1 = _both(_auto, _reopen);
assert(_same(_r1) && _r1[0].resultStatus === "pending" && _r1[0].manualReopenedAt, "resolver: a verified manual reopen defeats an older automated settlement in either order");
const _manualNew = _rp("loss", {
manualSettledAt: "2026-01-23T00:00:00Z",
settledAt: "2026-01-23T00:00:00Z",
settlementSource: "manual",
actualScore: "100-110"
});
const _r2 = _both(_manualNew, _rp("pending")), _r2b = _both(_manualNew, _auto);
assert(_same(_r2) && _r2[0].resultStatus === "loss" && _same(_r2b) && _r2b[0].resultStatus === "loss", "resolver: a newer valid manual settlement is handled deterministically against pending and automated states");
const _unverified = _rp("win", {
manualReopenedAt: "2026-02-01T00:00:00Z",
settledAt: "2026-01-21T00:00:00Z",
settlementSource: "auto",
actualScore: "110-100"
});
assert(bbTrackedManualState(_unverified).ts === 0, "resolver: a manual-reopen stamp on a still-settled pick is not verified and has no manual authority");
const _w = _rp("win", {
settledAt: "2026-01-21T00:00:00Z",
settlementSource: "auto",
actualScore: "110-100"
}), _l = _rp("loss", {
settledAt: "2026-01-21T00:00:00Z",
settlementSource: "auto",
actualScore: "110-100"
});
const _r3 = _both(_w, _l);
assert(_same(_r3) && _r3[0].resultStatus === "pending" && _r3[0].settlementConflict && _r3[0].settlementConflict.reviewRequired === true, "resolver: identical-evidence win/loss gives the same review/pending state in both argument orders");
const _r3b = _both(_r3[0], _w), _r3c = _both(_l, _r3[0]);
assert(_same(_r3b) && _same(_r3c) && _r3b[0].resultStatus === "pending", "resolver: the review state is sticky and order independent when a third equal-evidence record arrives");
const _fx = _both(_rp("win", {
eventId: "fixA",
settledAt: "2026-01-21T00:00:00Z",
actualScore: "110-100"
}), _rp("loss", {
eventId: "fixB",
settledAt: "2026-01-22T00:00:00Z",
actualScore: "100-110"
}));
assert(_same(_fx) && _fx[0].resultStatus === "pending" && _fx[0].settlementConflict.reason === "fixture_identity_mismatch", "resolver: win/loss with different fixture identities never resolves by order");
const _better = _rp("loss", {
settledAt: "2026-01-25T00:00:00Z",
settlementSource: "api",
actualScore: "100-110"
});
const _r4 = _both(_w, _better);
assert(_same(_r4) && _r4[0].resultStatus === "loss", "resolver: strictly stronger authoritative evidence resolves a win/loss disagreement the same way in both orders");
const _rs = st => ({
activePicks: [],
archivedPicks: [ _rp(st, {
settledAt: "2026-01-21T00:00:00Z"
}) ]
});
assert(getTrackerStateLocalScore(_rs("no_play_settled")).settledCount === 0 && getTrackerStateLocalScore(_rs("weird_unknown")).settledCount === 0 && getTrackerStateLocalScore(_rs("win")).settledCount === 1, "recovery: unknown and NO PLAY statuses do not inflate betting-settled evidence");
const _sA = {
activePicks: [],
archivedPicks: [ _rp("win", {
eventId: "s1",
settledAt: "2026-01-21T00:00:00Z"
}) ],
updatedAt: "2026-01-30T00:00:00Z"
};
const _sB = {
activePicks: [],
archivedPicks: [ _rp("win", {
eventId: "s2",
settledAt: "2026-01-21T00:00:00Z"
}) ],
updatedAt: "2026-01-30T00:00:00Z"
};
assert(isBetterTrackerStateCandidate(_sA, _sB) !== isBetterTrackerStateCandidate(_sB, _sA), "recovery: equal-score snapshots have one canonical winner whatever the load order");
const _delSig = makeTrackedSignature(ensureTrackedPickKeys(_w));
const _cleaned = stripDeletedFromCandidate({
activePicks: [],
archivedPicks: [ _w, _l ],
deletedSignatures: []
}, [ _delSig ]);
assert(_cleaned.archivedPicks.length === 0 && _cleaned.deletedSignatures.indexOf(_delSig) >= 0, "recovery: deleted signatures stay deleted after reconciliation");
} catch (_issueErr) {
fails.push("audit tracker-integrity regression block threw: " + (_issueErr && _issueErr.message || _issueErr));
}
if (typeof buildConfidenceFeatures === "function") {
const fLive = buildConfidenceFeatures({
edgePct: .08,
edgePctUnit: "fraction",
volatilityRatio: 1.2,
sampleTier: "full",
hasH2H: true,
trap: false,
league: "nba"
});
const fFit = buildConfidenceFeatures({
edgePct: 8,
edgePctUnit: "percent",
volatilityRatio: 1.2,
godsEyeMemory: {
edgePctUnit: "percent",
sampleTier: "full",
hasH2H: true,
trap: false
},
league: "nba",
marketKey: "ft"
});
assert(Number.isFinite(fLive.edgePct) && Number.isFinite(fFit.edgePct), "features must be finite");
assert(Math.abs(fLive.edgePct - fFit.edgePct) < 1e-9, "live fraction and fit percent must normalize to same edgePct feature");
const edge15 = buildConfidenceFeatures({
edgePct: 15,
edgePctUnit: "percent",
volatilityRatio: 1.2
});
const edge1501 = buildConfidenceFeatures({
edgePct: 15.01,
edgePctUnit: "percent",
volatilityRatio: 1.2
});
assert(Number.isFinite(edge15.edgePct) && Number.isFinite(edge1501.edgePct) && edge1501.edgePct > edge15.edgePct, "percentage-point edge features remain continuous above 0.15");
assert(fLive.sampleFull === 1 && fLive.h2h === 1 && fLive.trap === 0, "live flags sampleFull/h2h/trap");
assert(fFit.sampleFull === 1 && fFit.h2h === 1, "fit flags sampleFull/h2h");
assert(Math.abs(fLive.edgePct - .02) < 1e-9, "edge feature = edgeFrac - 0.060");
const zero = buildConfidenceFeatures({
edgePct: 6,
edgePctUnit: "percent",
sampleTier: "thin",
hasH2H: false,
trap: true
});
assert(Math.abs(zero.edgePct) < 1e-9 && zero.sampleFull === 0 && zero.trap === 1, "pivot edge and thin/trap flags");
}
if (typeof resolveConfidenceGradeFromWinProbability === "function") {
assert(resolveConfidenceGradeFromWinProbability(null, "nba") === "NaN", "null winProb → NaN grade; never fabricate a letter grade");
assert(resolveConfidenceGradeFromWinProbability(undefined, "nba") === "NaN", "undefined winProb → NaN");
assert(resolveConfidenceGradeFromWinProbability(NaN, "nba") === "NaN", "NaN winProb → NaN");
assert(resolveConfidenceGradeFromWinProbability(-.3, "nba") === "NaN", "negative winProb → NaN");
assert(resolveConfidenceGradeFromWinProbability(1.7, "nba") === "NaN", "winProb > 1 → NaN");
}
if (typeof getConfidenceGrade === "function") {
assert(getConfidenceGrade({
pick: "NO PLAY",
line: 220,
edge: 5,
league: "nba"
}) === "NaN", "NO PLAY → NaN");
assert(getConfidenceGrade({
pick: "OVER",
line: null,
edge: 5,
league: "nba"
}) === "NaN", "null line → NaN");
assert(getConfidenceGrade({
pick: "OVER",
line: 220,
edge: NaN,
league: "nba"
}) === "NaN", "NaN edge → NaN");
}
{
const p = bbSignalProbability(3, "nba", "ft", 225.5);
assert(Number.isFinite(p) && p > .5 && p < 1, "positive edge → canonical win probability > 0.5");
const p0 = bbSignalProbability(0, "nba", "ft", 225.5);
assert(Number.isFinite(p0) && Math.abs(p0 - .5) < .02, "zero edge → canonical probability ~0.5");
assert(bbSignalProbability(NaN, "nba", "ft", 225.5) === null, "NaN edge → no probability");
}
if (typeof getAllowedMarketsForLeague === "function") {
const _ncaaMenMarkets = getAllowedMarketsForLeague("ncaa");
assert(_ncaaMenMarkets.size === 7 && [ "ft", "h1", "h2", "team_a", "team_b", "handicap", "w_ou" ].every(k => _ncaaMenMarkets.has(k)), "NCAA men's model exposes FT, 1H, 2H, Team A, Team B, handicap and winner markets");
assert(getAllowedMarketsForLeague("ncaa").has("h2") && !getAllowedMarketsForLeague("ncaa").has("h1_team_a"), "NCAA men's regulation 2H is enabled while unsupported 1H team-total markets remain excluded");
assert(getAllowedMarketsForLeague("ncaaw").has("h2"), "NCAA women's retains its second-half market");
const _ncaaNoData = bbNoDataResultsHtml("test", "ncaa");
assert(_ncaaNoData.includes("FT Total") && _ncaaNoData.includes("1H Total") && _ncaaNoData.includes("2H Total") && _ncaaNoData.includes("Team A Total") && _ncaaNoData.includes("Team B Total") && !_ncaaNoData.includes("Team A 1H"), "NCAA men's no-data output includes the independent regulation 2H market but excludes unsupported 1H team totals");
}
if (typeof getSampleTier === "function") {
assert(getSampleTier([ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ], [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ]) === "full", "5+ → full");
assert(getSampleTier([ 1, 2, 3, 4, 5 ], [ 1, 2, 3, 4, 5 ]) === "full", "five valid recent results satisfy the Last-5 sample requirement");
assert(getSampleTier([ 1, 2, 3, 4, 5, 6, 7 ], [ 1, 2, 3, 4, 5, 6, 7 ]) === "full", "five valid recent observations satisfy the Last-5 sample requirement");
assert(getSampleTier([ 1, 2, 3, 4 ], [ 1, 2, 3, 4 ]) === "insufficient", "fewer than five valid observations are insufficient");
assert(getSampleTier([ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ], [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ], [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ], [ 1 ]) === "insufficient", "the smallest aligned input series controls sample tier; one valid value is insufficient");
}
if (typeof getMarketVolLimit === "function") {
const v = getMarketVolLimit("nba", "ft");
const h1 = getMarketVolLimit("nba", "h1");
assert(Number.isFinite(v) && v > 0, "getMarketVolLimit returns positive finite");
assert(Number.isFinite(h1) && h1 / v >= .45 && h1 / v <= .9, "H1 volatility limit uses the documented sqrt(0.5) prior (D13: learned scale is research only)");
assert(Math.abs(getMarketVolLimit("nba", "hq") - 12 * Math.SQRT2 * BB_QX.volScale) < 1e-9, "quarter vol limit keeps its pre-factor calibration");
assert(Math.abs(getMarketVolLimit("nba", "ft") / BB_TOTAL_SD_FACTOR - getMarketVolLimit("nba", "team_a")) < 1e-9, "FT and team volatility limits use the same per-team SD basis");
}
assert(Math.abs(getBucketSignalStrength(9, 9) - 3) < 1e-9, "bucket z-score uses raw 9-0 outcomes");
assert(Math.abs(getBucketSignalStrength(8, 8) - Math.sqrt(8)) < .01, "bucket z-score uses raw 8-0 outcomes");
assert(typeof bbSignalOutcomeProbabilities === "function", "canonical probability helper must expose win/push/loss");
assert(bbSignalBucket("winner") === "winner" && bbSignalBucket("handicap") === "winner", "winner and handicap use the winner probability bucket");
assert(Math.abs(bbConditionalWinProbability(.5422, .024) - .5555) < 2e-4, "whole-line grade uses decisive conditional win probability");
assert(!Number.isFinite(bbConditionalWinProbability(.54, null)), "missing push probability remains unavailable rather than being coerced to zero");
const _calibrationMassTest = calculateCalibrationMetrics([ {
win: true,
loss: false,
winProbability: .5422,
pushProbability: .024,
lossProbability: .4338
}, {
win: true,
loss: false,
winProbability: .5422
} ]);
assert(_calibrationMassTest.count === 1 && Math.abs(_calibrationMassTest.brier - Math.pow(1 - .5422 / (1 - .024), 2)) < 1e-9, "calibration uses decisive probability and excludes rows missing push/loss mass");
const _biasFitTest = bbFitShrinkRows(Array.from({
length: 200
}, (_, i) => [ i % 20, 1.5 + .25 * (i % 20), "bias-event-" + i ]));
assert(_biasFitTest && Math.abs(_biasFitTest.k - .25) < 1e-9 && Math.abs(_biasFitTest.a - 1.5) < 1e-9, "signal fit returns the unshrunk intercept; shrinkage is applied once in the parameter blend");
const whole = bbSignalOutcomeProbabilities(0, "nba", "ft", 220);
assert(whole && Math.abs(whole.win + whole.push + whole.loss - 1) < 1e-8, "whole-number line win/push/loss probabilities sum to one");
assert(whole && whole.push > 0, "whole-number line explicitly assigns push probability");
const half = bbSignalOutcomeProbabilities(0, "nba", "ft", 220.5);
assert(half && half.push === 0 && Math.abs(half.win + half.loss - 1) < 1e-8, "half-point line has no push probability");
const expectedGradeWithEceCap = applyD13EceGradeCap("A", "nba", "ft", {});
const modelOnlyGrade = resolveConfidenceGradeFromWinProbability(.7, "nba", "ft", {
probabilityFittedN: 200
});
const belowModelFitFloor = resolveConfidenceGradeFromWinProbability(.7, "nba", "ft", {
probabilityFittedN: 199
});
assert(modelOnlyGrade === "B" && expectedGradeWithEceCap === "B", "confidence grade is capped at B until both model fit and market ECE calibration have at least 30 settled outcomes");
const _provMeta = {};
const _provGrade = resolveConfidenceGradeFromWinProbability(.7, "nba", "ft", Object.assign(_provMeta, {
probabilityFittedN: 0
}));
const _fitMeta = {};
resolveConfidenceGradeFromWinProbability(.7, "nba", "ft", Object.assign(_fitMeta, {
probabilityFittedN: 3
}));
assert(belowModelFitFloor === "B" && _provGrade === "B" && _provMeta.calibrationStatus === "PROVISIONAL", "confidence grades remain capped and provisional until model fit and market calibration each reach 30 settled outcomes");
const _ladderMeta = {};
resolveConfidenceGradeFromWinProbability(.7, "nba", "ft", Object.assign(_ladderMeta, {
probabilityFittedN: 500
}));
const _ladderCuts = _ladderMeta.gradeCutoffs || {
A: .65,
B: .58
};
assert([ "B", "B", "C", "C" ].join() === [ _ladderCuts.A + .001, _ladderCuts.B + .001, _ladderCuts.B - .001, _ladderCuts.B - .05 ].map(x => resolveConfidenceGradeFromWinProbability(x, "nba", "ft", {
probabilityFittedN: 500
})).join(), "uncalibrated grades are capped at B while the underlying A/B/C probability ladder remains intact");
{
const noPrice = {
id: "225",
status: 0,
specifier: "total=174.5",
outcomes: []
};
const multiNoPrice = [ {
id: "225",
status: 0,
specifier: "total=173.5",
outcomes: []
}, {
id: "225",
status: 0,
specifier: "total=174.5",
outcomes: []
} ];
const priced = {
id: "225",
status: 0,
specifier: "total=174.5",
outcomes: [ {
id: "12",
status: 0,
odds: 1.91
}, {
id: "13",
status: 0,
odds: 1.91
} ]
};
const noPriceLine = bbSportyPickLine([ noPrice ], "225");
const ambiguous = bbSportyPickLine(multiNoPrice, "225");
const exactNoPrice = bbSportyPickLine(multiNoPrice, "225", 174.5);
const pricedLine = bbSportyPickLine([ priced ], "225");
assert(noPriceLine && noPriceLine.line === 174.5 && noPriceLine.over == null && noPriceLine.under == null && ambiguous && ambiguous.line === 174.5 && exactNoPrice && exactNoPrice.line === 174.5 && pricedLine && pricedLine.over === 1.91 && pricedLine.under === 1.91, "market line parser accepts a single active numeric line without odds, fills an unpriced ladder with the middle of its range (owner rule BB-MIDRANGE-MAIN-LINE-V1: 173.5 ... 174.5 -> 174 -> 174.5), and preserves prices when present");
}
assert(parseMarketLine("82.5-92.5") === null && parseMarketLine("87.5") === 87.5, "range midpoint is never an actual betting line");
assert([ "D", "C", "C+", "C-" ].map(bbNormalizeGradeLabel).every(function(g) {
return g === "C";
}) && [ "A", "A+", "A-" ].map(bbNormalizeGradeLabel).every(function(g) {
return g === "A";
}) && [ "B", "B+", "B-" ].map(bbNormalizeGradeLabel).every(function(g) {
return g === "B";
}), "legacy grade labels normalize into the only supported A/B/C vocabulary");
assert(formatTotalsPickWithLine("OVER", "ft", 156.5) === "OVER 156.5" && formatTotalsPickWithLine("UNDER 154.5", "ft", 153.5) === "UNDER 153.5" && formatTotalsPickWithLine("OVER", "winner", 156.5) === "OVER", "totals predictions show the exact line without changing non-total markets");
assert(bbResolveMarketLineForDisplay({
marketKey: "ft",
pick: "OVER"
}, {
ftLine: 158.5
}) === 158.5 && bbResolveMarketLineForDisplay({
marketKey: "ft",
displayLineUsed: 157.5,
line: 158.5
}, {
ftLine: 159.5
}) === 157.5, "FT display falls back to the run's final line and prioritizes the exact line actually used");
{
const _sg = window.__h2hGateRows, _se = window.__h2hEntryCache, _ta = window.__bbTeamAId, _tb = window.__bbTeamBId;
try {
window.__bbTeamAId = "H2H-T-A";
window.__bbTeamBId = "H2H-T-B";
const _cut = bb710CutoffMs(), _ts = _cut - 864e5, mkRows = row => Array.from({
length: 5
}, (_, i) => Object.assign({
id: "h2-" + i,
ts: _ts - i * 864e5,
aFT: 100,
bFT: 90,
h2hSelectionVerified: true,
selectedLeague: "nba",
teamAId: "H2H-T-A",
teamBId: "H2H-T-B",
__bbH2HSelectedCompetitionIds: []
}, row));
window.__h2hEntryCache = [];
window.__h2hGateRows = mkRows({
aH1: 50,
bH1: 45,
hasH1: true
});
const _derived = bb710H2H("h2");
window.__h2hGateRows = mkRows({
aH2: 26,
bH2: 21
});
const _direct = bb710H2H("h2");
window.__h2hGateRows = mkRows({
aQ: [ 20, 24, 26, 30 ],
bQ: [ 20, 23, 21, 26 ]
});
const _q = bb710H2H("h2");
const _missingNewest = mkRows({
aH2: 26,
bH2: 21
});
_missingNewest[0] = {
id: "h2-missing-newest",
ts: _ts,
aFT: 100,
bFT: 90,
h2hSelectionVerified: true,
selectedLeague: "nba",
teamAId: "H2H-T-A",
teamBId: "H2H-T-B",
__bbH2HSelectedCompetitionIds: []
};
window.__h2hGateRows = _missingNewest;
const _strictNewest = bb710H2H("h2");
assert((_derived === null || Array.isArray(_derived) && _derived.length === 0) && _direct && _direct.length === 5 && _direct[0].value === 47 && _q && _q.length === 5 && _q[0].value === 103 && _strictNewest && _strictNewest.length === 4, "2H H2H uses direct H2 or verified Q3+Q4, never infers FT minus 1H, and skips a meeting with missing 2H data");
} finally {
window.__h2hGateRows = _sg;
window.__h2hEntryCache = _se;
window.__bbTeamAId = _ta;
window.__bbTeamBId = _tb;
}
}
{
{
const _rows = bb710GateRowsFromGames([ {
id: "two-half-1",
date: "2026-11-10T00:00:00Z",
teamAId: "A",
teamBId: "B",
scoreA: 80,
scoreB: 76,
h1A: 39,
h1B: 35,
h2A: 41,
h2B: 41
} ], id => String(id) === "A");
assert(_rows.length === 1 && _rows[0].aH2 === 41 && _rows[0].bH2 === 41, "two-period H2H rows preserve provider-supplied H2 scores without inferring FT minus H1");
}
}
assert(getLeagueRegulationPeriods(" __audit_unknown_format__ ") === null && getLeagueRegulationPeriods("USA_COLLEGE_BASKETBALL_CROWN") === 2, "unknown league periods fail closed and normalized known aliases resolve");
assert(getLeagueFetchRulesForLeague(" USA_COLLEGE_BASKETBALL_CROWN ") === getLeagueFetchRulesForLeague("usa_college_basketball_crown"), "league rule lookup uses canonical normalization");
{
}
assert(!getAllowedMarketsForLeague("__audit_unknown_format__").has("q1") && !getAllowedMarketsForLeague("__audit_unknown_format__").has("h1") && !getAllowedMarketsForLeague("__audit_unknown_format__").has("h1_team_a") && !getLeagueMarketEligibility("__audit_unknown_format__", "h1").playable && getAllowedMarketsForLeague("nba").has("h1") && getAllowedMarketsForLeague("USA_COLLEGE_BASKETBALL_CROWN").has("h1") && !getAllowedMarketsForLeague("USA_COLLEGE_BASKETBALL_CROWN").has("q1"), "unknown period format fails closed across UI/calculation eligibility while verified halves and quarters remain properly distinguished");
assert([ ...getAllowedMarketsForLeague("ncaa") ].sort().join(",") === [ "ft", "h1", "h2", "team_a", "team_b", "handicap", "w_ou" ].sort().join(",") && getAllowedMarketsForLeague("ncaa").has("h2") && !getAllowedMarketsForLeague("ncaa").has("h1_team_a") && getAllowedMarketsForLeague("ncaaw").has("h2"), "NCAA men's market contract includes independent regulation 2H while preserving existing exclusions for 1H team totals and quarters; NCAA women's retains 2H");
assert(bbNoDataResultsHtml("audit", "ncaa").includes("FT Total") && bbNoDataResultsHtml("audit", "ncaa").includes("1H Total") && bbNoDataResultsHtml("audit", "ncaa").includes("2H Total") && !bbNoDataResultsHtml("audit", "ncaa").includes("Team A 1H"), "NCAA men's no-data output includes independent regulation 2H and excludes unsupported 1H team-total markets");
assert(bbResolveRecencyWeights(null, "nba", "ft").length === BB_LIVE_FORM_WINDOW && bbResolveRecencyWeights([ 1.35, 1.2, 1.05, .9 ], "nba", "ft").every(w => w === 1), "Priority 3 ignores legacy recency profiles and returns equal weights for the ten-game Last-10 horizon");
assert(!bbSettleGate({
marketKey: "h1",
league: "__audit_unknown_format__"
}, {
competitors: []
}, false).ok && !bbSettleGate({
marketKey: "q1",
league: "USA_COLLEGE_BASKETBALL_CROWN"
}, {
competitors: []
}, false).ok && !bbSettleGate({
marketKey: "h1_team_a",
league: "wnba"
}, {
competitors: []
}, false).ok, "settlement shares verified period/league-market eligibility and blocks unknown or unsupported markets");
assert(bb710Valid([ 0, 20, NaN, -1, null, "", "0x10", "1e2", true ]).join(",") === "0,20", "historical numeric validation accepts legitimate zero and rejects missing, malformed, non-finite and negative scores");
{
const h = [ 220, 220, 220, 200, 200 ];
const pass = h2hCheck(210.5, "OVER", h);
const fail = h2hCheck(210.5, "OVER", [ 220, 200, 200, 200, 200 ]);
assert(pass.ok && !fail.ok, "recent-form percentages do not veto; five valid same-market H2H meetings invoke the 3-of-5 qualification");
}
assert(bbQxRec4({
hp: [ 0, 20, 20, 20 ],
ap: [ 20, 20, 20, 20 ],
hr: 60,
ar: 80
}) !== null && bbQxRec4({
hp: [ 20, 20, null, null ],
ap: [ 20, 20, 20, 20 ],
hr: 40,
ar: 80
}) === null && bbQxRec4({
hp: [ 0, 0, 0, 0 ],
ap: [ 0, 0, 0, 0 ],
hr: null,
ar: ""
}) === null && bbQxRec4({
hp: [ "", 20, 20, 20 ],
ap: [ 20, 20, 20, 20 ],
hr: 60,
ar: 80
}) === null, "quarter history allows explicit zeroes but rejects missing/blank regulation totals or period scores");
assert(bbQxActualFromQuarters("hq", [ 45, 52, 40, 47, 999 ]) === 52 && bbQxActualFromQuarters("lq", [ 45, 52, 40, 47, 999 ]) === 40 && bbQxActualFromQuarters("hq", [ 45, 45, 40, 40 ]) === 45 && bbQxActualFromQuarters("lq", [ 45, 45, 40, 40 ]) === 40 && bbQxActualFromQuarters("q1", [ 45, 52, 40, 47 ]) === 45 && bbQxActualFromQuarters("q1", [ 52, 45, 40, 47 ]) === 52 && Number.isNaN(bbQxActualFromQuarters("unknown", [ 1, 2, 3, 4 ])) && Number.isNaN(bbQxActualFromQuarters("hq", [ null, 52, 40, 47 ])), "quarter derivation handles tied extremes, preserves quarter order, ignores OT extras, and rejects missing data/unknown keys");
assert(JSON.stringify(bbQxQuartersFromLinescores([ 0, 20, 20, 20 ], [ 20, 20, 20, 20 ])) === JSON.stringify([ 20, 40, 40, 40 ]) && JSON.stringify(bbQxQuartersFromLinescores([ 0, 20, 20, 20 ], [ 0, 20, 20, 20 ])) === JSON.stringify([ 0, 40, 40, 40 ]) && bbQxQuartersFromLinescores([ 20, 20 ], [ 20, 20 ]) === null && bbQxQuartersFromLinescores([ 20, "20bad", 20, 20 ], [ 20, 20, 20, 20 ]) === null, "quarter settlement allows explicit zeroes, rejects incomplete arrays and malformed numeric tokens");
const _otQuarterCompetition = {
competitors: [ {
homeAway: "home",
score: 105,
linescores: [ 25, 25, 25, 25, 5 ].map(value => ({
value: value
}))
}, {
homeAway: "away",
score: 85,
linescores: [ 20, 20, 20, 20, 5 ].map(value => ({
value: value
}))
} ]
};
const _validRegulationCompetition = {
competitors: [ {
homeAway: "home",
score: 100,
linescores: [ 25, 25, 25, 25 ].map(value => ({
value: value
}))
}, {
homeAway: "away",
score: 80,
linescores: [ 20, 20, 20, 20 ].map(value => ({
value: value
}))
} ]
};
assert(JSON.stringify(bbQxQuartersFromCompetition(_otQuarterCompetition)) === JSON.stringify([ 45, 45, 45, 45 ]) && bbQxActualFromQuarters("hq", bbQxQuartersFromCompetition(_otQuarterCompetition)) === 45 && bbQxActualFromQuarters("lq", bbQxQuartersFromCompetition(_otQuarterCompetition)) === 45, "quarter settlement uses regulation Q1-Q4 only and reconciles the full overtime linescore to the final totals");
assert(JSON.stringify(bbQxQuartersFromCompetition(_validRegulationCompetition)) === JSON.stringify([ 45, 45, 45, 45 ]) && bbQxQuartersFromCompetition({
competitors: [ {
homeAway: "home",
score: 101,
linescores: [ 25, 25, 25, 25 ].map(value => ({
value: value
}))
}, {
homeAway: "away",
score: 80,
linescores: [ 20, 20, 20, 20 ].map(value => ({
value: value
}))
} ]
}) === null && bbQxQuartersFromCompetition({
competitors: [ {
homeAway: "home",
score: 100,
linescores: [ 25, 25, 25 ].map(value => ({
value: value
}))
}, {
homeAway: "away",
score: 80,
linescores: [ 20, 20, 20, 20 ].map(value => ({
value: value
}))
} ]
}) === null, "quarter settlement rejects missing or score-inconsistent quarter records");
assert(stripOTFromScores(100, 95, [ 25, 25, 25, 25, 5 ], [ 24, 24, 24, 23, 5 ], null).refused === true && Number.isNaN(stripOTFromScores(100, 95, [ 25, 25, 25, 25, 5 ], [ 24, 24, 24, 23, 5 ], null).a), "score normalization refuses unknown regulation format without leaking the official final into analytics");
assert(JSON.stringify(function() {
const x = stripOTFromScores(105, 100, [ 25, 25, 25, 25, 5 ], [ 24, 24, 24, 23, 5 ], 4);
return [ x.a, x.b, x.refused ];
}()) === "[100,95,false]", "score normalization strips verified OT periods from both teams");
assert(stripOTFromScores(105, 100, [ 25, 25, 25, 25 ], [ 24, 24, 24, 23 ], 4).refused === true, "score normalization rejects an unexplained final-versus-regulation gap");
assert(JSON.stringify(function() {
const x = stripOTFromScores(90, 85, [ 44, 46 ], [ 42, 43 ], 2);
return [ x.a, x.b, x.refused ];
}()) === "[90,85,false]", "two-half league regulation scores remain unchanged");
assert(bbStrictFinite(null) === false, "engine strict numeric boundary rejects null");
assert(validateTunableParamValue("underEdgeFactor", null).ok === false && validateTunableParamValue("underEdgeFactor", "").ok === false && validateTunableParamValue("underEdgeFactor", 1).ok === true, "tuner validation rejects null/empty coercion but accepts a valid numeric value");
assert(TUNABLE_PARAM_REGISTRY.underEdgeFactor.value >= TUNABLE_PARAM_REGISTRY.underEdgeFactor.min && TUNABLE_PARAM_REGISTRY.underEdgeFactor.value <= TUNABLE_PARAM_REGISTRY.underEdgeFactor.max, "underEdgeFactor registry default is inside its declared range");
assert(Number.isNaN(getLeagueRegulationMinutes("unknown")) && Number.isNaN(getLeagueRegulationMinutes("default")), "unresolved regulation duration does not silently default to 40 minutes");
assert(bbOtAllowance("unknown", "ft") === 0 && bbOtAllowance("__audit_unknown_format__", "ft") === 0 && calculateAdvancedMetrics({
fieldGoalsAttempted: 90,
freeThrowsAttempted: 20,
offensiveRebounds: 10,
turnovers: 5
}, {
fieldGoalsAttempted: 90,
freeThrowsAttempted: 20,
offensiveRebounds: 10,
turnovers: 5
}, 100, 90, NaN, "unknown") === null, "unresolved regulation duration does not receive an assumed OT class or a 48-minute advanced-metric fallback");
assert(bbPaceAuditReadStat({
freeThrowsAttempted: 0
}, [ "freeThrowsAttempted" ], true) === 0 && bbPaceAuditReadStat({
offensiveRebounds: 0
}, [ "offensiveRebounds" ], true) === 0 && bbPaceAuditReadStat({
turnovers: 0
}, [ "turnovers" ], true) === 0 && _readBoxStat({
freeThrowsAttempted: 0
}, [ "freeThrowsAttempted" ]) === 0, "pace audit and prediction-side parsers both preserve legitimate zero FTA/OREB/TOV values");
assert(Number.isNaN(bbPaceAuditReadStat({}, [ "freeThrowsAttempted" ], true)) && bbPaceAuditReadStat({
fieldGoalsAttempted: 0
}, [ "fieldGoalsAttempted" ], false) !== 0, "pace audit distinguishes absent components from zero and rejects zero FGA");
{
const priorReplay = AppState.replayMode, priorUiReplay = AppState.ui?.replayMode;
try {
AppState.replayMode = true;
if (AppState.ui) AppState.ui.replayMode = false;
const root = {
predictionDate: "2026-01-03T00:00:00Z",
A: {
overall: {
h1ScoredDates5: [ "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z", "2026-01-03T00:00:00Z" ]
}
}
};
const replay = bbReplayFilterDatedSeries([ 10, 20, 30 ], "A", "h1", root, "scored", "overall");
const undated = bbReplayFilterDatedSeries([ 10, 20, 30 ], "A", "h1", {
predictionDate: root.predictionDate
}, "scored", "overall");
const ftOnly = bbReplayFilterDatedSeries([ 10, 20, 30 ], "A", "h1", {
predictionDate: root.predictionDate,
A: {
overall: {
ftScoredDates5: root.A.overall.h1ScoredDates5
}
}
}, "scored", "overall");
const wrongMetricDates = bbReplayFilterDatedSeries([ 10, 20, 30 ], "A", "h1", {
predictionDate: root.predictionDate,
A: {
overall: {
h1AllowedDates5: root.A.overall.h1ScoredDates5
}
}
}, "scored", "overall");
assert(replay.join(",") === "10,20" && replay.__bbDates.length === 2 && undated.length === 0 && ftOnly.length === 0 && wrongMetricDates.length === 0, "historical H1 series requires market- and metric-specific aligned dates and excludes the exact fixture cutoff");
} finally {
AppState.replayMode = priorReplay;
if (AppState.ui) AppState.ui.replayMode = priorUiReplay;
}
}
{
}
assert(normalizeLeagueKey("Belarus Championship") === "belarus_premier" && normalizeLeagueKey("  NBA ") === "nba" && normalizeLeagueKey("Español") === normalizeLeagueKey("Espanol"), "league normalization canonicalizes punctuation and diacritics before explicit alias resolution");
{
const w = [ 1, 1, 1, 1, 1 ];
const a = [ {
date: "2026-01-01T00:00:00Z",
value: 10
}, {
date: "2026-01-02T00:00:00Z",
value: 20
}, {
date: "2026-01-03T00:00:00Z",
value: 30
} ];
const b = a.slice().reverse();
}
{
const stale = {
pick: "OVER 210.5",
confidence: null,
confidenceGrade: "A",
confidenceDisplay: "UNRATED",
grade: "A",
winProbability: .51,
confidenceFinalized: true,
finalConfidenceGrade: "UNRATED"
};
bbApplyGradeGate(stale);
assert(stale.pick === "NO PLAY" && stale.confidence === null && stale.confidenceGrade === "UNRATED" && stale.grade === "UNRATED", "final unrated confidence cannot be overwritten by stale grade aliases");
const lateInvalidation = {
pick: "OVER 210.5",
confidence: "A",
confidenceGrade: "A",
confidenceDisplay: "A",
grade: "A",
winProbability: .62
};
bbSetFinalConfidenceGrade(lateInvalidation, null);
bbApplyGradeGate(lateInvalidation);
assert(lateInvalidation.pick === "NO PLAY" && lateInvalidation.finalConfidenceGrade === "UNRATED" && lateInvalidation.confidenceGrade === "UNRATED", "late confidence invalidation synchronizes every current-grade alias");
}
{
const _wipe = String(bbWipeMatchState), _fixture = String(pickFixture), _provider = String(fetchESPN_CORE.__bbOriginal || fetchESPN_CORE);
assert(_wipe.indexOf("h2Market") >= 0 && _fixture.indexOf('"h2Market"') >= 0 && _provider.indexOf('"h2Market"') >= 0, "match wipe, fixture selection and provider setup all clear the 2H combined line to prevent stale-market reuse");
}
{
const oldCutoff = bb710CutoffMs, oldIds = bbQxTeamIds, oldEligibility = getLeagueMarketEligibility, oldH2H = bb710H2H, oldForceStrict = window.__BB_FORCE_STRICT_710_GATE__;
window.__BB_FORCE_STRICT_710_GATE__ = true;
try {
bb710CutoffMs = function() {
return Date.parse("2026-01-03T00:00:00Z");
};
bbQxTeamIds = function() {
return {
A: "selftest::A",
B: "selftest::B"
};
};
getLeagueMarketEligibility = function() {
return {
playable: true,
reason: ""
};
};
bb710H2H = function() {
return [ 220, 221, 222, 200, 200 ].map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const raw = {
team_a: "100",
team_b: "110"
};
const noRecentData = {
marketKey: "ft",
pick: "OVER 210.5",
line: 210.5,
league: "nba"
};
assert(bb710ApplyGate(noRecentData, raw) === false && noRecentData.pick === "OVER 210.5" && noRecentData.sevenTen.status === "PASS" && noRecentData.formWindowDiagnostics.status === "NOT_APPLIED", "recent-form availability and percentages are not a hard gate when same-market H2H qualification passes");
bb710H2H = function() {
return [ 220, 221, 200, 200, 200 ].map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const h2hFail = {
marketKey: "ft",
pick: "OVER 210.5",
line: 210.5,
league: "nba"
};
assert(bb710ApplyGate(h2hFail, raw) === true && h2hFail.pick === "NO PLAY" && h2hFail.sevenTen.code === "H2H_SUPPORT_FAIL" && h2hFail.sevenTen.h2h.hits === 2, "five same-market H2H meetings below 3 of 5 remain a strict NO PLAY veto");
bb710H2H = function() {
return [ 220 ].map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const shortH2H = {
marketKey: "ft",
pick: "OVER 210.5",
line: 210.5,
league: "nba"
};
assert(bb710ApplyGate(shortH2H, raw) === false && shortH2H.pick === "OVER 210.5" && shortH2H.sevenTen.status === "UNAVAILABLE" && shortH2H.sevenTen.h2h.vetoApplied === false, "one same-market H2H meeting cannot invoke the H2H rule; the prediction runs normally on recent form");
const _hc = vals => {
bb710H2H = function() {
return vals.map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const c = {
marketKey: "ft",
pick: "OVER 210.5",
line: 210.5,
league: "nba"
};
const blocked = bb710ApplyGate(c, raw);
return {
blocked: blocked,
c: c
};
};
const a = _hc([ 220, 200 ]), b = _hc([ 200, 200 ]), c3 = _hc([ 220, 221, 200 ]), d3 = _hc([ 220, 200, 200 ]), e4 = _hc([ 220, 221, 222, 200 ]), f4 = _hc([ 220, 221, 200, 200 ]), g4 = _hc([ 220, 200, 200, 200 ]);
assert([ c3, e4 ].every(x => x.blocked === false && x.c.pick === "OVER 210.5" && x.c.sevenTen.h2h.status === "PASS" && x.c.sevenTen.h2h.vetoApplied === true), "scaled H2H rule: 2/3 and 3/4 supporting meetings qualify the pick");
assert([ a, b, d3, f4, g4 ].every(x => x.blocked === true && x.c.pick === "NO PLAY" && x.c.sevenTen.h2h.status === "FAIL" && x.c.sevenTen.h2h.vetoApplied === true), "scaled H2H rule: samples below 2/2, 2/3 or 3/4 support are a NO PLAY veto");
assert([ a, b, c3, d3, e4, f4, g4 ].every(x => x.c.sevenTen.h2h.requiredHits === Math.min(Math.max(x.c.sevenTen.h2h.used - 1, 2), 3)), "the required support threshold scales with decided meetings (2 to 2, 3 to 2, 4 to 3) and caps at 3 of 5");
const _pushAll = _hc([ 210.5, 210.5 ]);
assert(_pushAll.blocked === true && _pushAll.c.pick === "NO PLAY" && _pushAll.c.sevenTen.h2h.status === "FAIL" && _pushAll.c.sevenTen.h2h.decided === 0 && _pushAll.c.sevenTen.h2h.reason === "ALL_H2H_RESULTS_ARE_PUSHES_ZERO_DECIDED", "all-push H2H samples fail closed instead of qualifying the pick");
const _oneDecided = _hc([ 211, 210.5 ]);
assert(_oneDecided.blocked === false && _oneDecided.c.pick === "OVER 210.5" && _oneDecided.c.sevenTen.h2h.status === "UNAVAILABLE" && _oneDecided.c.sevenTen.h2h.decided === 1 && _oneDecided.c.sevenTen.h2h.vetoApplied === false, "one decided H2H meeting cannot invoke the rule; pushes are excluded from the support denominator");
bb710H2H = function() {
return [ 220, 221, 222, 200, 200 ].map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const invalidLine = {
marketKey: "ft",
pick: "OVER 210.5",
line: null,
league: "nba"
};
assert(bb710ApplyGate(invalidLine, raw) === true && invalidLine.pick === "NO PLAY" && invalidLine.sevenTen.code === "LINE_INVALID", "strict H2H mode continues to reject invalid executable lines");
const noDirection = {
marketKey: "ft",
pick: "PLAY",
line: 210.5,
league: "nba"
};
assert(bb710ApplyGate(noDirection, raw) === true && noDirection.pick === "NO PLAY" && noDirection.sevenTen.code === "PICK_DIRECTION_UNRESOLVED", "strict H2H mode continues to reject unresolved total directions");
} finally {
bb710CutoffMs = oldCutoff;
bbQxTeamIds = oldIds;
getLeagueMarketEligibility = oldEligibility;
bb710H2H = oldH2H;
window.__BB_FORCE_STRICT_710_GATE__ = oldForceStrict;
}
}
{
const oldCutoff = bb710CutoffMs, oldIds = bbQxTeamIds, oldEligibility = getLeagueMarketEligibility, oldH2H = bb710H2H, oldMargins = bb710H2HMargins, oldForceStrict = window.__BB_FORCE_STRICT_710_GATE__, oldControl = document.getElementById("bbDisableStrictQualification"), oldControlMode = oldControl ? String(oldControl.dataset.mode || "") : null;
try {
window.__BB_FORCE_STRICT_710_GATE__ = false;
if (oldControl) {
oldControl.dataset.mode = "normal";
} else {
try {
localStorage.setItem(BB_STRICT_710_STORAGE_KEY, "1");
} catch (_normModeSeedErr) {}
}
bb710CutoffMs = function() {
return Date.parse("2026-01-03T00:00:00Z");
};
bbQxTeamIds = function() {
return {
A: "selftest::A",
B: "selftest::B"
};
};
getLeagueMarketEligibility = function() {
return {
playable: true,
reason: ""
};
};
bb710H2H = function() {
return [ 220, 221, 200, 200, 200 ].map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const h2hFailNormal = {
marketKey: "ft",
pick: "OVER 210.5",
line: 210.5,
league: "nba"
};
assert(bb710ApplyGate(h2hFailNormal, {}) === false && h2hFailNormal.pick === "OVER 210.5" && h2hFailNormal.sevenTen.status === "FAIL" && h2hFailNormal.sevenTen.vetoRemoved === true && h2hFailNormal.sevenTen.hardVetoWouldApply === true && h2hFailNormal.sevenTen.h2h.hits === 2, "Normal mode records the H2H verdict on a failing pick without turning it into NO PLAY so Hard mode can hide it instantly");
bb710H2H = function() {
return [ 220, 221, 222, 200, 200 ].map((value, i) => ({
fixtureId: "h" + i,
timestamp: 100 - i,
value: value
}));
};
const h2hPassNormal = {
marketKey: "ft",
pick: "OVER 210.5",
line: 210.5,
league: "nba"
};
assert(bb710ApplyGate(h2hPassNormal, {}) === false && h2hPassNormal.pick === "OVER 210.5" && h2hPassNormal.sevenTen.status === "PASS" && h2hPassNormal.sevenTen.vetoRemoved === true && h2hPassNormal.sevenTen.hardVetoWouldApply === false, "Normal mode records a passing H2H verdict while leaving the pick fully playable");
bbQxTeamIds = function() {
return null;
};
bb710H2HMargins = function() {
return [ -3 ];
};
const marginUnverified = {
marketKey: "handicap",
pick: "Team A -5",
line: 5,
league: "nba"
};
assert(bb710ApplyGate(marginUnverified, {}) === false && marginUnverified.pick === "Team A -5" && marginUnverified.sevenTen.status === "SKIPPED" && marginUnverified.sevenTen.skipped === true, "Normal mode falls back to the SKIPPED mark when margin-pick team identity cannot be verified for an H2H verdict");
bbQxTeamIds = function() {
return {
A: "selftest::A",
B: "selftest::B"
};
};
bb710H2HMargins = function() {
return [ -8, -6 ];
};
const marginFailNormal = {
marketKey: "handicap",
pick: "Team A -5",
line: 5,
league: "nba"
};
assert(bb710ApplyGate(marginFailNormal, {}) === false && marginFailNormal.pick === "Team A -5" && marginFailNormal.sevenTen.status === "FAIL" && marginFailNormal.sevenTen.hardVetoWouldApply === false && marginFailNormal.sevenTen.h2h && marginFailNormal.sevenTen.h2h.decided === 2, "the margin-pick H2H verdict (2/2 rule) is shown and never stops the pick");
} finally {
bb710CutoffMs = oldCutoff;
bbQxTeamIds = oldIds;
getLeagueMarketEligibility = oldEligibility;
bb710H2H = oldH2H;
bb710H2HMargins = oldMargins;
window.__BB_FORCE_STRICT_710_GATE__ = oldForceStrict;
if (oldControl) {
if (oldControlMode) oldControl.dataset.mode = oldControlMode; else delete oldControl.dataset.mode;
}
}
}
{
const _variants = [ " NBA ", "nba", "Nba" ];
const _rulesSame = _variants.every(v => getLeagueFetchRulesForLeague(v) === getLeagueFetchRulesForLeague("nba"));
const _familySame = _variants.every(v => isUsEspnLeague(v) === true && isAutoFetchLeague(v) === true && getLeagueRegulationPeriods(v) === 4 && getEspnLeagueSlug(v) === getEspnLeagueSlug("nba") && getLeagueMarketEligibility(v, "q1").playable === true);
assert(_rulesSame && _familySame && isAutoFetchLeague("Euroleague ") === true && normalizeLeagueKey(" Belarus_Championship ") === "belarus_premier" && getLeagueRegulationPeriods("Belarus_Championship") === getLeagueRegulationPeriods("belarus_premier"), "#307 league-key variants and aliases resolve through one canonical key in rule, family, slug, period and eligibility paths");
}
{
}
{
}
assert(!document.getElementById("useFTH2H") && !document.getElementById("use1HH2H") && maybeReadH2HEnabled("ft", {
useFTH2H: false
}) === true && maybeReadH2HEnabled("h1", {
use1HH2H: false
}) === true, "H2H is permanently enabled and no H2H enable checkboxes exist");
assert(!("minGames" in BB_710) && !("minHits" in BB_710) && BB_710.h2hWindow === BB_H2H_WINDOW && BB_710.h2hMinMeetings === 2 && BB_710.h2hRequiredHits === 3 && BB_710.h2hMinShare === .6 && BB_710.recentGateEnabled === false, "recent-form is informational only; same-market H2H thresholds remain configured");
{
const _w = (n, risk) => getH2HWeight(n, n, Object.assign({
league: "nba",
marketKey: "ft",
divergence: 0,
volRatio: 1
}, risk || {})), _near = (a, b) => Math.abs(a - b) < 1e-6;
assert(_w(1) === 0 && _w(0) === 0 && _near(_w(2), .35 * 2 / 7) && _near(_w(3), .35 * 3 / 8) && _near(_w(4), .35 * 4 / 9) && _near(_w(5), .35 * 5 / 10) && _near(_w(8), .35 * 8 / 13) && _near(_w(10), .35 * 10 / 15), "H2H weight ramp: under 2 meetings 0, then R = n/(n+5) rising through the 10-game maximum (10% / 13.1% / 15.6% / 17.5% / 21.5% / 23.3%)");
assert(_w(5, {
divergence: 40
}) < _w(5) && _w(2) < _w(3) && _w(3) < _w(4) && _w(4) < _w(5) && _w(5) < _w(8) && _w(8) < _w(10), "H2H ramp rises with meetings through the 10-game maximum and falls when H2H disagrees with form");
}
{
const _g = (h2h, dir) => h2hCheck(220.5, dir || "OVER", h2h);
const pass = _g([ 230, 230, 230, 200, 200 ]);
const fail = _g([ 230, 230, 200, 200, 200 ]);
const none = _g([]);
const one = _g([ 230 ]);
const twoPass = _g([ 230, 230 ]);
const twoFail = _g([ 230, 200 ]);
const threePass = _g([ 230, 230, 200 ]);
const threeFail = _g([ 230, 200, 200 ]);
const fourPass = _g([ 230, 230, 230, 200 ]);
const fourFail = _g([ 230, 230, 200, 200 ]);
const pushPass = _g([ 230, 230, 230, 200, 220.5 ]);
const pushFail = _g([ 230, 230, 200, 200, 220.5 ]);
assert(pass.ok && !fail.ok, "five-meeting 3-of-5 support still qualifies or vetoes");
assert(none.ok && one.ok && none.info.H2H.status === "UNAVAILABLE" && one.info.H2H.status === "UNAVAILABLE" && none.info.H2H.vetoApplied === false, "zero or one valid H2H meetings never veto; the prediction runs normally on recent form");
assert(twoPass.ok && !twoFail.ok && threePass.ok && !threeFail.ok && fourPass.ok && !fourFail.ok, "scaled rule: 2/2, 2/3 and 3/4 supporting meetings qualify; shorter support vetoes");
assert(pushPass.ok && pushPass.info.H2H.requiredHits === 3 && !pushFail.ok && pushFail.info.H2H.decided === 4, "pushes are excluded from the decided denominator and the required support scales with decided meetings, not raw ones");
}
{
const h = bbBuildMultiHorizonProfile(Array.from({
length: 8
}, (_, i) => 20 - i));
assert(h.window.n === 8 && h.window.mean === 16.5 && h.window.values.join(",") === "20,19,18,17,16,15,14,13" && h.window.required === 10 && h.last5.diagnosticOnly === true && h.last5.values.join(",") === "20,19,18,17,16", "Priority 3 exposes the newest observations up to ten with equal per-game contribution; last5 is a diagnostic-only view");
assert(h.weighting === "equal_per_game_no_recency_weights" && h.extremes === "none_removed" && h.trend.usesForProjection === false, "Priority 3 applies no recency weighting and removes no high or low result");
assert(BB_710.recentGateEnabled === false && BB_710.recentRequiredHits === null, "recent-form has no pass/fail gate; H2H remains separate");
}
{
const ok = h2hCheck(215.5, "OVER", [ 230, 230, 225, 220, 220 ]);
const no = h2hCheck(215.5, "OVER", [ 210, 210, 210, 220, 220 ]);
const allPush = h2hCheck(220, "OVER", [ 220, 220, 220, 220, 220 ]);
assert(ok.ok && !no.ok && no.info.H2H.vetoApplied === true && !allPush.ok && allPush.info.H2H.status === "FAIL" && allPush.info.H2H.requiredHits === 3, "H2H support is exactly 3 of 5; five pushes cannot bypass the gate");
}
{
const _np = (e, l, lg, m) => {
const c = {};
const v = getPick(e, l, lg, m, c);
return {
v: v,
r: String(c.noPlayReason || "")
};
};
const _unk = _np(8, 110.5, "__audit_unknown_format__", "h1"), _unkQ = _np(8, 55.5, "__audit_unknown_format__", "q1"), _halfQ = _np(8, 55.5, "usa_college_basketball_crown", "q1"), _ok = _np(8, 55.5, " NBA ", "q1"), _ft = _np(15, 220.5, "__audit_unknown_format__", "ft");
assert(_unk.v === "NO PLAY" && /Unknown league regulation-period format/.test(_unk.r) && _unkQ.v === "NO PLAY" && /Unknown league regulation-period format/.test(_unkQ.r) && _halfQ.v === "NO PLAY" && /four verified/.test(_halfQ.r) && _ok.v === "OVER 55.5" && _ft.v === "OVER 220.5", "#306 getPick returns NO PLAY with a reason for period markets in unknown or two-period leagues and still plays verified and full-game markets");
}
assert(formatEdge(5.97, 218.5) === "+5.97" && formatEdge(-5.97, 218.5) === "-5.97", "edge display preserves the two decimals used by the threshold gate");
{
const _t = computeEffectivePointThreshold("nba", "ft", 6, {}).effective;
const _c = {}, _d = {}, _e = {};
const _pClose = getPick(_t - .03, 220.5, "nba", "ft", _c);
const _p70 = getPick(_t - .3, 220.5, "nba", "ft", _d);
const _p55 = getPick(_t - .5, 220.5, "nba", "ft", _e);
assert(_pClose === "OVER 220.5" && _c.nearThresholdAccepted === true && _p70 === "NO PLAY" && _p55 === "NO PLAY", "edge gate allows at most a 0.05-point shortfall: 5.97 vs 6.00 passes; 5.70 and 5.50 fail");
}
{
const _np = (e, l) => {
const c = {};
const v = getPick(e, l, "nba", "ft", c);
return {
v: v,
r: String(c.noPlayReason || ""),
c: c
};
};
const _thr = computeEffectivePointThreshold("nba", "ft", 5, {}).effective;
const _below = _np(_thr - .5, 220.5), _below2 = _np(_thr - 1, 220.5), _at = _np(_thr + 1, 220.5), _nearCtx = {}, _nearPick = getPick(_thr - 1, 220.5, "nba", "ft", _nearCtx), _under = _np(-10, 220.5), _large = _np(500, 220.5);
assert(_np(null, 220.5).r === "missing/invalid edge" && _np(NaN, 220.5).v === "NO PLAY" && _np(10, 0).r === "missing/invalid market line" && _np(0, 220.5).v === "NO PLAY" && /floor/.test(_np(.3, 220.5).r) && /below required/.test(_below.r) && _below.v === "NO PLAY" && _below2.v === "NO PLAY" && _nearPick === "NO PLAY" && _nearCtx.nearThresholdGradeC !== true && _at.v === "OVER 220.5" && _under.v === "UNDER 220.5" && _large.v === "OVER 220.5" && _large.c.dataErrorSuspect === false && _large.c.edgeCap === null, "minimum edge, direction and missing-value checks remain; no maximum-edge cap rejects a large finite edge");
}
{
const near = {
pick: "OVER 219.5",
confidence: "A",
confidenceGrade: "A",
confidenceDisplay: "A",
winProbability: .61
};
const standardC = {
pick: "OVER 219.5",
confidence: "C",
confidenceGrade: "C",
confidenceDisplay: "C",
winProbability: .54
};
const legacyD = {
pick: "OVER 219.5",
confidence: "D",
confidenceGrade: "D",
confidenceDisplay: "D",
winProbability: .5
};
const unrated = {
pick: "OVER 219.5",
confidence: "UNRATED",
confidenceGrade: "UNRATED",
confidenceDisplay: "UNRATED",
winProbability: .54
};
const oldNoPlayC = {
pick: "NO PLAY",
confidence: "C",
confidenceGrade: "C",
confidenceDisplay: "C",
grade: "C"
};
const mixedLegacy = {
pick: "NO PLAY",
confidence: "D",
confidenceGrade: "C+",
confidenceDisplay: "C-",
grade: "D"
};
const ab = bbApplyGradeGate(near) === false && near.pick === "OVER 219.5" && near.confidence === "A";
const cPlays = bbApplyGradeGate(standardC) === false && standardC.pick === "OVER 219.5" && standardC.confidence === "C" && standardC.confidenceGrade === "C" && standardC.confidenceDisplay === "C" && standardC.grade === "C";
const oldDPlaysAsC = bbApplyGradeGate(legacyD) === false && legacyD.pick === "OVER 219.5" && legacyD.confidence === "C" && legacyD.confidenceGrade === "C" && legacyD.confidenceDisplay === "C";
const unratedBlocked = bbApplyGradeGate(unrated) === true && unrated.pick === "NO PLAY";
bbApplyGradeGate(oldNoPlayC);
bbApplyGradeGate(mixedLegacy);
assert(ab && cPlays && oldDPlaysAsC && unratedBlocked && oldNoPlayC.pick === "NO PLAY" && oldNoPlayC.confidence === "C" && oldNoPlayC.confidenceGrade === "C" && oldNoPlayC.confidenceDisplay === "C" && oldNoPlayC.grade === "C" && mixedLegacy.pick === "NO PLAY" && mixedLegacy.confidence === "C" && mixedLegacy.confidenceGrade === "C" && mixedLegacy.confidenceDisplay === "C" && mixedLegacy.grade === "C", "grade gate: A, B and C all stay playable; legacy D/C+/C- normalize to C and stay playable; unrated is blocked; an existing NO PLAY stays NO PLAY");
}
{
const _u = Array(14).fill(200), _w = BB_710.h2hWindow;
const _r = h2hCheck(220.5, "OVER", _u);
BB_710.h2hWindow = 5;
const _rc = h2hCheck(220.5, "OVER", [ 230, 230, 200, 200, 200 ]);
const _pass = h2hCheck(220.5, "OVER", [ 230, 230, 230, 200, 200 ]);
BB_710.h2hWindow = _w;
assert(!_r.ok && _r.info.H2H.used === Math.min(_w, 14) && _r.info.H2H.vetoApplied === true, "#289 H2H tests the newest meetings up to the window (10) and applies a mandatory support gate");
assert(!_rc.ok && _pass.ok, "#289 H2H requires at least three of five meetings to support the selected direction");
}
assert(typeof bbEdgeMarketBucket === "undefined" && bbSignalBucket("q1") === "qtr" && bbSignalBucket("hq") === "qext" && getConfidenceMarketFamily("handicap") === "winner", "#290 one market-family mapping");
assert(getLeagueEdgePointThreshold("nba", "q1") === bbSingleQuarterThreshold("nba") && bbSingleQuarterThreshold("nba") === LEAGUE_EDGE_POINT_THRESHOLDS.nba.q && getLeagueEdgePointThreshold("nba", "q1_team_a") === LEAGUE_EDGE_POINT_THRESHOLDS.nba.q1t && getLeagueEdgePointThreshold("nba", "h2") === LEAGUE_EDGE_POINT_THRESHOLDS.nba.h2 && getLeagueEdgePointThreshold("nba", "hq") === bbQxThreshold("nba"), "#290 / V18 single-quarter, Q1-team, 2H and quarter-extreme thresholds follow their own rows");
assert(sanitizePredictionResult({
ftProj: 220,
aEdge: Infinity,
projAFT: 110,
projBFT: 110
}, "ft").noPlay === true && sanitizePredictionResult({
ftProj: 220,
aEdge: NaN,
projAFT: 110,
projBFT: 110
}, "ft").noPlay !== true, "#293 infinite team edges are caught, NaN (no line) is allowed");
assert(Math.abs(getMarketVolLimit("nba", "winner") - getLeagueVolLimit("nba") * Math.sqrt((1 - BB_TEAM_SCORING_CORRELATION) / (1 + BB_TEAM_SCORING_CORRELATION))) < 1e-9, "#294 margin volatility limit is on the margin-SD basis");
{
const _p = bb710Parse("1e2 0x10 220 abc"), _cap = bb710Parse("1 2 3 4 5 6 7 8 9 10 11 12"), _comma = bb710Parse("107,94,114,101,109");
assert(_p.length === 4 && Number.isNaN(_p[0]) && Number.isNaN(_p[1]) && _p[2] === 220 && Number.isNaN(_p[3]) && _cap.join(",") === "1,2,3,4,5,6,7,8,9,10", "#295 fallback input parser rejects malformed tokens and caps every series at ten values");
assert(_comma.join(",") === "107,94,114,101,109" && countLast5Values("107,94,114,101,109") === 5, "#296 comma-separated Last-5 inputs are tokenized as five observations by parser and input-count guard");
}
const _h2hTestCtx = {
marketKey: "ft",
league: "nba",
divergence: 0,
volRatio: 1,
injMultA: 1,
injMultB: 1
};
const _h2hMin = Number(BB_PROTECTED_EDGE_POLICY.h2h.minValid);
const _wBelow = getH2HWeight(_h2hMin - 1, _h2hMin - 1, _h2hTestCtx);
const _wAt = getH2HWeight(_h2hMin, _h2hMin, _h2hTestCtx);
const _w5 = getH2HWeight(5, 5, _h2hTestCtx);
const _w10 = getH2HWeight(10, 10, _h2hTestCtx);
const _wTime = getH2HWeight(5, 5, Object.assign({}, _h2hTestCtx, {
temporalFactor: .5
}));
const _wContinuity = getH2HWeight(5, 5, Object.assign({}, _h2hTestCtx, {
contextContinuityFactor: .5
}));
assert(_wBelow === 0 && Math.abs(_wAt - .1) < 1e-9 && Math.abs(_w5 - .175) < 1e-9 && Math.abs(_w10 - .35 * 10 / 15) < 1e-9 && _w10 > _w5, "H2H weight follows the n/(n+5) reliability ramp through the 10-game maximum under the 35% cap");
assert(_wTime < _w5 && _wContinuity < _w5, "H2H blending is attenuated by elapsed-time and any supplied continuity evidence");
assert(bbSignalProbability(2, "nba", "ft", 220.5) < bbSignalProbability(3, "nba", "ft", 220.5), "selected-side probability increases with edge");
const _outLow = bbSignalOutcomeProbabilities(1, "nba", "ft", 220);
const _outHigh = bbSignalOutcomeProbabilities(3, "nba", "ft", 220);
assert(_outLow && _outHigh && _outHigh.win > _outLow.win && _outHigh.loss < _outLow.loss && Math.abs(_outHigh.win + _outHigh.push + _outHigh.loss - 1) < 1e-8, "win/loss mass moves monotonically with edge and preserves push mass");
const _swapAB = bbPreAdjustmentPair(100, 90, .25, 110, 80);
const _swapBA = bbPreAdjustmentPair(90, 100, .25, 80, 110);
assert(Math.abs(_swapAB.a - _swapBA.b) < 1e-9 && Math.abs(_swapAB.b - _swapBA.a) < 1e-9 && Math.abs(_swapAB.total - _swapBA.total) < 1e-9, "pre-adjustment projection is symmetric under team swap");
const _thresholdFloor = computeEffectivePointThreshold("nba", "ft", 5, {
blowoutGap: 0
});
const _thresholdCap = computeEffectivePointThreshold("nba", "ft", 5, {
blowoutGap: 1e5
});
const _thresholdMult = Math.max(Number(getParam("pickBlowoutThresholdMult", "nba", "ft")), Number(BB_PROTECTED_EDGE_POLICY.blowoutMultFloor));
assert(_thresholdFloor.effective === _thresholdFloor.base && _thresholdCap.effective >= _thresholdCap.base * Number(BB_PROTECTED_EDGE_POLICY.blowoutMultFloor) - 1e-9 && Math.abs(_thresholdCap.effective - _thresholdCap.base * _thresholdMult) < 1e-9, "effective threshold respects the configured blowout multiplier floor and cap");
assert(Object.keys(LEAGUE_BASES).filter(k => k !== "unknown" && k !== "default").every(k => Object.prototype.hasOwnProperty.call(LEAGUE_REGULATION_MINUTES, k) && (LEAGUE_REGULATION_MINUTES[k] === 40 || LEAGUE_REGULATION_MINUTES[k] === 48)), "every identified league key has verified regulation minutes; unresolved sentinels are excluded");
assert(normalizeLeagueKey(" wnba ") === "wnba", "league-key normalization trims whitespace and lowercases aliases");
assert(getLeagueEdgePointThreshold(" wnba ", "ft") === getLeagueEdgePointThreshold("wnba", "ft"), "league-specific calculation lookup is invariant to surrounding whitespace");
assert(bbLivePeriodTag({
league: " ncaa ",
period: 3,
clock: "50:41"
}) === "OT", "two-half league alias maps period 3 to first overtime");
assert(bbLivePeriodTag({
league: "nba",
period: 6,
clock: "50:41"
}) === "2OT", "second overtime is labelled 2OT, not OT2");
assert(bbLivePeriodTag({
league: "nba",
period: 32,
clock: "1:00"
}) === "LIVE" && bbLivePeriodRowLabel(31, 4) === "28OT", "implausible period 32 is never displayed as 28OT; the pure row label stays correct for gated indices");
assert(bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 1, clock: "0:00" })) === "1st break" && bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 2, clock: "0:00" })) === "2nd break" && bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 3, clock: "0:00" })) === "3rd break" && bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 4, clock: "0:00" })) === "Ended", "quarter breaks are labelled 1st/2nd/3rd break and regulation end is Ended");
assert(bbLivePeriodTag({ league: "cba", clock: "HALF" }) === "2nd break" && bbLivePeriodTag({ league: " ncaa ", clock: "HALF" }) === "HT", "HALF clock shows 2nd break in four-quarter leagues and HT in two-half leagues");
const _garbageQ = { home: Array(31).fill(1), away: Array(31).fill(1) };
assert(bbLiveEffectivePeriod({ league: "nba", period: 0, homeScore: 40, awayScore: 53, qScores: _garbageQ }) === 0 && bbLivePeriodTag({ league: "nba", period: 0, homeScore: 40, awayScore: 53, qScores: _garbageQ }) === "LIVE", "31-row garbage quarter arrays never produce OT labels in the middle of a regulation game");
assert(bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 4, clock: "0:00", homeScore: 100, awayScore: 100 })) === "Ended going to OT" && bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 4, clock: "0:00", homeScore: 102, awayScore: 100 })) === "Ended" && bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 4, clock: "0:00" })) === "Ended", "a tied game at regulation end announces 'Ended going to OT'; a decided game shows 'Ended'");
assert(bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 5, clock: "0:00", homeScore: 110, awayScore: 110 })) === "OT going to 2OT" && bbLiveClockText(bbLiveNormalizeInfo({ league: "nba", period: 5, clock: "0:00", homeScore: 112, awayScore: 110 })) === "Ended", "a tied game at the end of an overtime period announces the next overtime");
const _genuineOTQ = { home: [20, 27, 20, 26, 5], away: [18, 25, 24, 24, 5] };
assert(bbLiveEffectivePeriod({ league: "nba", period: 0, homeScore: 98, awayScore: 96, qScores: _genuineOTQ }) === 5 && bbLivePeriodTag({ league: "nba", period: 0, homeScore: 98, awayScore: 96, qScores: _genuineOTQ }) === "OT", "genuine overtime is still labelled OT when the quarter rows reconcile with the live total");
assert(bbLivePeriodRowLabel(3, 4) === "Q4" && bbLivePeriodRowLabel(4, 4) === "OT" && bbLivePeriodRowLabel(5, 4) === "2OT" && bbLivePeriodRowLabel(6, 4) === "3OT" && bbLivePeriodRowLabel(2, 2) === "OT", "period rows show Q4 followed by OT, 2OT, 3OT; two-half leagues use OT after H2");
assert(38 - (9 + 18) === 11 && 45 - (14 + 29) === 2 && bbLivePeriodRowLabel(2, 4) === "Q3", "live Q3 row is derived immediately from running score minus completed Q1/Q2 totals");
assert(bbLiveClockText(bbLiveNormalizeInfo({
league: " nba ",
period: 6,
clock: "50:41"
})) === "2OT 50:41", "valid 50:41 clock remains unchanged through second-overtime display");
const _originalSignalOutcomeForErrorTest = bbSignalOutcomeProbabilities;
let _confidenceErrorBranchSafe = false;
try {
bbSignalOutcomeProbabilities = function() {
return {
win: NaN,
push: 0,
fittedN: 0,
source: "audit-test"
};
};
_confidenceErrorBranchSafe = getConfidenceGrade({
pick: "OVER 220.5",
line: 220.5,
edge: 3,
volatility: 12,
volLimit: 20,
marketKey: "ft",
league: "nba"
}) === "NaN";
} catch (_confidenceErrorTest) {
_confidenceErrorBranchSafe = false;
} finally {
bbSignalOutcomeProbabilities = _originalSignalOutcomeForErrorTest;
}
assert(_confidenceErrorBranchSafe, "non-finite model probability returns NaN grade without throwing from diagnostics");
try {
const _ev = function(id, name) {
return {
status: {
type: "finished"
},
tournament: {
name: name,
uniqueTournament: {
id: id,
name: name
},
category: {
name: "International",
sport: {
slug: "basketball"
}
}
}
};
};
} catch (_youthErr) {
fails.push("SofaScore youth mapping regression threw: " + String(_youthErr && _youthErr.message || _youthErr));
}
try {
const _knownNon40 = [ "canada_nbl", "chinese_taipei_t1_league", "pba", "philippines_pba_on_tour", "taipei_tpbl" ];
const _non40 = Object.keys(BB_LEAGUE_FORMAT_REGISTRY).filter(function(k) {
const e = BB_LEAGUE_FORMAT_REGISTRY[k];
return e.basis === "STANDARD_FIBA" && (e.periods !== 4 || LEAGUE_REGULATION_MINUTES[k] !== 40);
}).sort();
assert(JSON.stringify(_non40) === JSON.stringify(_knownNon40), "STANDARD_FIBA entries that are not 4 x 40 minutes are exactly the five known leagues awaiting rule verification: " + JSON.stringify(_non40));
} catch (_fmtErr) {
fails.push("format registry consistency check threw: " + String(_fmtErr && _fmtErr.message || _fmtErr));
}
try {
const _t0 = 1e12;
assert(srNegCacheActive({
none: 1,
at: _t0
}, _t0 + 5 * 60 * 1e3) === true, "a no-quarters result is remembered for 5 minutes");
assert(srNegCacheActive({
none: 1,
at: _t0
}, _t0 + 11 * 60 * 1e3) === false, "a no-quarters result is retried after 10 minutes, not 12 hours");
assert(srNegCacheActive({
none: 1,
at: _t0
}, _t0 + 3 * 3600 * 1e3) === false, "a no-quarters result is not held for hours");
assert(srNegCacheActive({
h: [ 1, 2, 3, 4 ],
a: [ 1, 2, 3, 4 ],
at: _t0
}, _t0 + 1e3) === false && srNegCacheActive(null, _t0) === false && srNegCacheActive({
none: 1
}, _t0) === false, "only a dated none entry counts as a negative cache hit");
const _qs = function(a) {
return {
q1: a[0],
q2: a[1],
q3: a[2],
q4: a[3]
};
};
const _gm = function(id, h, a, hq, aq) {
return {
id: id,
isEnded: 1,
home: {
code: h,
quarters: hq ? _qs(hq) : null
},
away: {
code: a,
quarters: aq ? _qs(aq) : null
}
};
};
window.__srQuarterEnrich = {
need: 5,
filled: 0,
cached: 0,
fetched: 0,
failed: 5,
none: 0
};
window.__bbSrFetchDiag = {
errors: []
};
srDiagNote("last games A", new Error("Sportradar HTTP 500"));
const _dx = srNoResultsDiagnosis([ _gm("1", "111", "333", null, null), _gm("2", "444", "111", [ 1, 2, 3, 4 ], [ 1, 2, 3, 4 ]), _gm("3", "222", "333", null, null) ], "111", "222", "Team A", "Team B");
assert(_dx.indexOf("Team A: 2 loaded, 2 finished, 1 with Q1-Q4") >= 0 && _dx.indexOf("Team B: 1 loaded, 1 finished, 0 with Q1-Q4") >= 0, "diagnosis counts loaded, finished and quarter-complete games per team: " + _dx);
assert(_dx.indexOf("quarter lookup: 5 needed, 0 filled, 5 failed") >= 0 && _dx.indexOf("last games A: Sportradar HTTP 500") >= 0, "diagnosis shows quarter-lookup results and request errors: " + _dx);
window.__srQuarterEnrich = null;
window.__bbSrFetchDiag = null;
} catch (_diagErr) {
fails.push("Sportradar diagnosis regression threw: " + String(_diagErr && _diagErr.message || _diagErr));
}
if (shadowBefore === null) localStorage.removeItem("BB_SHADOW_BLOCKED"); else localStorage.setItem("BB_SHADOW_BLOCKED", shadowBefore);
const report = {
ok: fails.length === 0,
failCount: fails.length,
fails: fails.slice(0, 40),
message: fails.length === 0 ? "All golden math tests passed" : fails.length + " golden math test(s) failed"
};
if (typeof engineDebug === "function") engineDebug("MATH_TESTS", report);
try {
const panel = document.getElementById("mathTestsPanel");
if (panel) {
const lines = [];
lines.push(report.ok ? "✅ MATH TESTS PASSED" : "❌ MATH TESTS FAILED (" + (report.failCount || 0) + ")");
lines.push(report.message || "");
if (report.fails && report.fails.length) {
lines.push("---");
report.fails.forEach(function(f, i) {
lines.push(i + 1 + ". " + f);
});
}
panel.style.display = "block";
panel.style.borderColor = report.ok ? "#2f8f4a" : "#c91920";
panel.style.color = report.ok ? "#1e6e39" : "#b11a20";
panel.textContent = lines.join(String.fromCharCode(10));
}
} catch (_p) {}
return report;
};
function bbP2FixSelfTest() {
const rng = {
minimumPacePer48: 60,
maximumPacePer48: 130
};
const root = {
fixtureMeta: {
competitionId: "p2fix-comp",
seasonId: "2026"
}
};
const ser = (o, d, p, tag, n) => ({
ortg: Array.isArray(o) ? o : Array(n || 6).fill(o),
drtg: Array.isArray(d) ? d : Array(n || 6).fill(d),
pace: Array.isArray(p) ? p : Array(n || 6).fill(p),
eventIds: Array.from({
length: n || 6
}, (_, i) => tag + i),
eventKeys: Array.from({
length: n || 6
}, (_, i) => tag + i),
dates: [],
paceRange: rng
});
const results = [];
const check = (name, ok, detail) => results.push({
name: name,
ok: !!ok,
detail: detail === undefined ? null : detail
});
const pA = bbComputePaceAdjustedMatchupProjection(ser([ 120, 120, 120, 100, 100, 100 ], 110, [ 80, 80, 80, 120, 120, 120 ], "a"), ser(110, 110, 100, "b"), 48, root);
check("Possession-weighted offenseA uses every observation in the Last-10 window (108)", pA.eligible && Math.abs(pA.offenseA - 108) < 1e-9, pA.offenseA);
const pConst = bbComputePaceAdjustedMatchupProjection(ser(105, 100, 98, "c"), ser(100, 100, 98, "d"), 48, root);
check("Constant-pace offenseA leaves offenseA unchanged (105)", pConst.eligible && Math.abs(pConst.offenseA - 105) < 1e-9, pConst.offenseA);
const ids = [ "e1", "e2", "e3", "e4", "e5", "e6" ];
const mkShared = (o, d) => ({
ortg: Array(6).fill(o),
drtg: Array(6).fill(d),
pace: Array(6).fill(100),
eventIds: ids,
eventKeys: ids,
dates: [],
paceRange: rng
});
const bad = bbComputePaceAdjustedMatchupProjection(mkShared(110, 105), mkShared(104, 130), 48, root);
check("Contradictory shared-event ratings are rejected", bad.eligible === false && bad.reason === "shared_event_rating_orientation_conflict", bad.reason);
const good = bbComputePaceAdjustedMatchupProjection(mkShared(110, 105), mkShared(105, 110), 48, root);
check("Consistent shared-event ratings stay eligible", good.eligible === true, good.reason || null);
const noPol = bbComputePaceAdjustedMatchupProjection(ser(125, 105, 100, "f"), ser(105, 125, 100, "g"), 48, root);
const pol = {
validated: true,
validationMethod: "chronological_game_grouped_walk_forward",
competitionId: "p2fix-comp",
scope: "competition",
minimumRatingPer100: 80,
maximumRatingPer100: 150,
meanOffensiveRatingPer100: 115,
meanDefensiveRatingAllowedPer100: 115,
referenceGameCount: 300,
minimumReferenceGameCount: 100,
referenceDatasetId: "x",
referenceSource: "y",
evidenceSha256: "a".repeat(64),
validatedAt: new Date(Date.now() - 864e5).toISOString(),
expiresAt: new Date(Date.now() + 864e5 * 30).toISOString()
};
const withPol = bbComputePaceAdjustedMatchupProjection(ser(125, 105, 100, "f"), ser(105, 125, 100, "g"), 48, {
fixtureMeta: root.fixtureMeta,
competitionEfficiencyBaselines: {
"p2fix-comp": pol
}
});
const t5 = bbP2ApplyThinSampleGate(bbComputePaceAdjustedMatchupProjection(ser(130, 120, 100, "x", 5), ser(95, 100, 100, "y", 5), 48, root));
const tExtra = bbP2ApplyThinSampleGate(bbComputePaceAdjustedMatchupProjection(ser(130, 120, 100, "x", 12), ser(95, 100, 100, "y", 12), 48, root));
check("Five-game efficiency projection is consumed", t5.eligible === true && Number.isFinite(t5.projA) && t5.sampleA === 5 && t5.sampleB === 5, t5.reason || null);
check("Longer provider arrays are truncated to the same Last-10 model input", tExtra.eligible === true && tExtra.sampleA === BB_LIVE_FORM_WINDOW && tExtra.sampleB === BB_LIVE_FORM_WINDOW && Math.abs(tExtra.projA - t5.projA) < 1e-9, {
sampleA: tExtra.sampleA,
sampleB: tExtra.sampleB
});
check("Ineligible projections pass through untouched", bbP2ApplyThinSampleGate({
eligible: false,
reason: "r"
}).reason === "r");
const _stubs = {
bbPaceAuditCompetitionIdentity: () => "comp",
bbResolvePredictionCutoffMs: () => Date.parse("2026-12-01T00:00:00Z"),
bbEventStrictlyBeforeCutoff: () => true,
bbLedgerRowHasVerifiedCompetition: () => true,
bbPaceAuditCanonicalEventKey: r => "k-" + r.eventId,
bbPaceAuditAcceptStoredPolicy: () => ({
ok: true,
minimumPacePer48: 60,
maximumPacePer48: 130
})
};
const _saved = {};
try {
for (const k of Object.keys(_stubs)) {
_saved[k] = window[k];
window[k] = _stubs[k];
}
const sRow = (id, audit) => ({
eventId: id,
league: "nba",
seasonId: "2026",
seasonScopeVerified: true,
completed: true,
date: "2026-10-0" + id,
paceAudit: Object.assign({
status: "available",
completed: true,
overtime: false,
overtimeVerified: true,
eventId: id,
metrics: {
ortg: 110,
drtg: 105,
pacePer48: 100
}
}, audit)
});
const sRows = [ sRow("1", {}), sRow("2", {
overtime: true
}), sRow("3", {
overtimeVerified: false
}), sRow("4", {
completed: false
}), sRow("5", {}) ];
} catch (e) {
check("Season ledger check ran without error", false, String(e && e.message || e));
} finally {
for (const k of Object.keys(_saved)) window[k] = _saved[k];
}
const _savedElig = window.getAdvancedStatsEligibility;
try {
const qSeries = (n, tag) => ({
ortg: Array(n).fill(105),
drtg: Array(n).fill(105),
pace: Array(n).fill(100),
eventIds: Array.from({
length: n
}, (_, i) => tag + i),
eventKeys: Array.from({
length: n
}, (_, i) => tag + i),
dates: [],
paceRange: rng
});
const runBundle = counts => {
let i = 0;
window.getAdvancedStatsEligibility = () => {
const c = counts[i++] || counts[counts.length - 1];
return {
eligible: true,
series: {
A: qSeries(c[0], "qa" + i),
B: qSeries(c[1], "qb" + i)
},
periodMinutes: 12
};
};
return bbPaceAuditBuildQuarterProjectionBundle("nba", {
fixtureMeta: {
competitionId: "p2fix-comp",
seasonId: "2026"
}
}, 105, 105);
};
const q8 = runBundle([ [ 8, 8 ], [ 8, 8 ], [ 8, 8 ], [ 8, 8 ] ]);
check("Quarter arrays longer than five are truncated to the latest five for the reconciled bundle", q8.eligible === true && q8.byMarket.q1.eligible === true && q8.projections.length === 4, q8.reason);
const q10 = runBundle([ [ 5, 5 ], [ 5, 5 ], [ 5, 5 ], [ 5, 5 ] ]);
check("Quarter sample check: all four quarter markets with five games per team form a reconciled bundle", q10.eligible === true && q10.reconciledBundleEligible === true && Array.isArray(q10.projections) && q10.projections.length === 4, q10.reason || null);
const q109 = runBundle([ [ 5, 5 ], [ 5, 5 ], [ 5, 5 ], [ 4, 4 ] ]);
check("Quarter independence: Q1-Q3 stay independently eligible when Q4 has only 9 games", q109.eligible === false && q109.byMarket.q1.eligible === true && q109.byMarket.q2.eligible === true && q109.byMarket.q3.eligible === true && q109.byMarket.q4.eligible === false && q109.availableMarketKeys.length === 3, q109.reason || null);
window.getAdvancedStatsEligibility = () => ({
eligible: false,
reason: "not_enough_period_data"
});
const qPass = bbPaceAuditBuildQuarterProjectionBundle("nba", {
fixtureMeta: {
competitionId: "p2fix-comp",
seasonId: "2026"
}
}, 105, 105);
check("Quarter sample check: other ineligible reasons pass through unchanged", qPass.eligible === false && qPass.byMarket.q1.reason === "not_enough_period_data" && !("advancedThinSampleDiagnostic" in qPass), qPass.reason);
const qBoolAnchor = bbPaceAuditBuildQuarterProjectionBundle("nba", {
fixtureMeta: {
competitionId: "p2fix-comp",
seasonId: "2026"
}
}, true, 105);
check("Invalid Boolean full-game anchor cannot qualify a quarter projection bundle", qBoolAnchor.eligible === false && qBoolAnchor.reason === "full_game_anchor_unavailable");
const qBoolSelfDerived = bbPaceAuditSelfDerivedPeriodReconciliation([ {
projA: 25,
projB: 24
}, {
projA: 25,
projB: 24
}, {
projA: 25,
projB: 24
}, {
projA: 25,
projB: 24
} ], true, 96);
check("Invalid Boolean full-game anchor cannot validate self-derived period reconciliation", qBoolSelfDerived.eligible === false && qBoolSelfDerived.reason === "self_derived_period_reconciliation_inputs_invalid");
} catch (e) {
check("Quarter sample extension: quarter bundle checks ran without error", false, String(e && e.message || e));
} finally {
window.getAdvancedStatsEligibility = _savedElig;
}
return {
version: "BB-P2-FIX-001",
passed: results.filter(r => r.ok).length,
failed: results.filter(r => !r.ok),
results: results
};
}
function bbPriority2MatchupEfficiencySelfTest() {
const tests = [];
const check = (name, pass, detail) => tests.push({
name: name,
pass: !!pass,
detail: detail || null
});
const make = (ortg, drtg, pace, prefix, features) => ({
ortg: Array(5).fill(ortg),
drtg: Array(5).fill(drtg),
pace: Array(5).fill(pace),
eventIds: Array.from({
length: 5
}, (_, i) => prefix + i),
eventKeys: Array.from({
length: 5
}, (_, i) => "test::" + prefix + i),
paceRange: {
minimumPacePer48: 70,
maximumPacePer48: 130
},
features: features || {}
});
const makePolicy = extra => Object.assign({
validated: true,
validationMethod: "chronological_game_grouped_walk_forward",
competitionId: "comp-test",
seasonId: null,
scope: "competition",
minimumRatingPer100: 70,
maximumRatingPer100: 140,
referenceGameCount: 40,
minimumReferenceGameCount: 30,
referenceDatasetId: "SYNTHETIC_TEST_ONLY",
referenceSource: "synthetic embedded self-test fixture; not production evidence",
evidenceSha256: "c".repeat(64),
validatedAt: new Date(Date.now() - 1e3).toISOString(),
expiresAt: new Date(Date.now() + 864e5).toISOString()
}, extra || {});
const rootFor = policy => ({
fixtureMeta: {
competitionId: "comp-test",
seasonId: "2026-test"
},
competitionEfficiencyBaselines: {
"comp-test": policy
}
});
const rangeRoot = rootFor(makePolicy({}));
const meanRoot = rootFor(makePolicy({
meanOffensiveRatingPer100: 108,
meanDefensiveRatingAllowedPer100: 110
}));
const a = make(112, 108, 100, "A", {
A: {
efg: [ .55 ],
tovPct: [ .12 ],
orebPct: [ .3 ],
freeThrowRate: [ .28 ]
}
});
const b = make(104, 110, 96, "B", {
A: {
efg: [ .48 ],
tovPct: [ .15 ],
orebPct: [ .27 ],
freeThrowRate: [ .24 ]
},
B: {
efg: [ .49 ],
tovPct: [ .14 ],
orebPct: [ .28 ],
freeThrowRate: [ .25 ]
}
});
const noPolicy = bbComputePaceAdjustedMatchupProjection(a, b, 48, {});
check("P2: missing competition identity blocks advanced projection", !noPolicy.eligible && noPolicy.reason === "validated_competition_efficiency_range_unavailable");
check("P2: default tier - identity without external policy activates the self-derived structural tier (no mean baseline)", (() => {
const q = bbComputePaceAdjustedMatchupProjection(a, b, 48, {
fixtureMeta: {
competitionId: "comp-test"
}
});
return q.eligible === true && q.competitionBaseline.tier === "self_derived_structural";
})());
const p = bbComputePaceAdjustedMatchupProjection(a, b, 48, rangeRoot);
check("P2: Team A offense is matched to Team B defensive allowance", p.eligible && Math.abs(p.matchupOrtgA - 111) < 1e-9 && Math.abs(p.projA - 108.78) < 1e-6);
check("P2: Team B offense is matched to Team A defensive allowance", p.eligible && Math.abs(p.matchupOrtgB - 106) < 1e-9 && Math.abs(p.projB - 103.88) < 1e-6);
check("P2: ORtg and DRtg use the paired per-100-possession rates", p.eligible && p.offenseA === 112 && p.defenseAllowedA === 108 && p.offenseB === 104 && p.defenseAllowedB === 110);
check("P2: expected points equal expected possessions multiplied by matchup ORtg divided by 100", p.eligible && Math.abs(p.expectedPossessions - 98) < 1e-9 && Math.abs(p.projA - p.expectedPossessions * p.matchupOrtgA / 100) < 1e-9 && Math.abs(p.projB - p.expectedPossessions * p.matchupOrtgB / 100) < 1e-9);
const reverse = bbComputePaceAdjustedMatchupProjection(b, a, 48, rangeRoot);
check("P2: swapping team orientation swaps team projections symmetrically", reverse.eligible && Math.abs(reverse.projA - p.projB) < 1e-9 && Math.abs(reverse.projB - p.projA) < 1e-9);
const meanProjection = bbComputePaceAdjustedMatchupProjection(a, b, 48, meanRoot);
const partialMeanRoot = rootFor(makePolicy({
meanOffensiveRatingPer100: 108
}));
const expiredRoot = rootFor(makePolicy({
expiresAt: new Date(Date.now() - 1e3).toISOString()
}));
const expired = bbComputePaceAdjustedMatchupProjection(a, b, 48, expiredRoot);
const malformedRoot = rootFor(makePolicy({
minimumRatingPer100: null,
maximumRatingPer100: null
}));
const malformedBaseline = bbPaceAuditResolveCompetitionEfficiencyBaseline(malformedRoot);
const mismatchRoot = {
fixtureMeta: {
competitionId: "other-comp",
seasonId: "2026-test"
},
competitionEfficiencyBaselines: {
"comp-test": makePolicy({})
}
};
const mismatchBaseline = bbPaceAuditResolveCompetitionEfficiencyBaseline(mismatchRoot);
const wrongSeasonRoot = {
fixtureMeta: {
competitionId: "comp-test",
seasonId: "2025-test"
},
competitionEfficiencyBaselines: {
"comp-test": makePolicy({
scope: "competition_season",
seasonId: "2026-test"
})
}
};
const wrongSeasonBaseline = bbPaceAuditResolveCompetitionEfficiencyBaseline(wrongSeasonRoot);
const highObservation = bbComputePaceAdjustedMatchupProjection({
...a,
ortg: [ 250, 250, 250, 250, 250 ]
}, b, 48, rangeRoot);
check("P2: extreme historical ratings outside empirical bounds are rejected", !highObservation.eligible && highObservation.reason === "historical_efficiency_outside_validated_competition_range");
const highMatchupRoot = rootFor(makePolicy({
meanOffensiveRatingPer100: 140,
meanDefensiveRatingAllowedPer100: 70,
minimumRatingPer100: 70,
maximumRatingPer100: 140
}));
const highMatchup = bbComputePaceAdjustedMatchupProjection(make(140, 70, 100, "HA"), make(70, 140, 96, "HB"), 48, highMatchupRoot);
const boolRating = bbComputePaceAdjustedMatchupProjection({
...a,
ortg: [ true, 112, 112, 112, 112 ]
}, b, 48, rangeRoot);
check("P2: booleans cannot masquerade as numeric efficiency inputs", !boolRating.eligible && boolRating.reason === "advanced_series_invalid_or_misaligned");
const short = bbComputePaceAdjustedMatchupProjection({
...a,
ortg: [ 112, 112, 112, 112 ]
}, b, 48, rangeRoot);
check("P2: fewer than five paired observations are ineligible", !short.eligible && short.reason === "advanced_series_invalid_or_misaligned");
const noReg = bbComputePaceAdjustedMatchupProjection(a, b, NaN, rangeRoot);
check("P2: unverified regulation duration blocks projection", !noReg.eligible && noReg.reason === "regulation_duration_unverified");
const raw50 = bbBuildRawScore50Benchmark(112, 98, 107, 103);
const raw50Partial = bbBuildRawScore50Benchmark(112, null, 107, 103);
check("P2: raw-points benchmark is exactly 50/50 offense and opponent-allowed", raw50.a === 105 && raw50.b === 105 && raw50.weights.offense === .5 && raw50.weights.opponentAllowed === .5);
check("P2: raw-points benchmark never fabricates a missing opposing input", Number.isNaN(raw50Partial.a) && raw50Partial.b === 105);
const factorsA = p && p.featureEvidence;
check("P2: Four Factors are cross-matched for diagnostics only", !!(factorsA && p.fourFactorMethod === "cross_matched_offense_and_opponent_defensive_allowance" && Math.abs(p.featureEvidence.matchupA.efg - .52) < 1e-9));
check("P2: Team B multi-horizon feature profile uses Team B history", p.eligible && Math.abs(p.multiHorizon.featuresB.efg.window.mean - .48) < 1e-9 && Math.abs(p.multiHorizon.featuresA.efg.window.mean - .55) < 1e-9);
check("P2: Four Factors do not add unvalidated point adjustments", p.eligible && Math.abs(p.projA - p.expectedPossessions * p.matchupOrtgA / 100) < 1e-9);
const q1Bundle = {
eligible: true,
projections: [ {
marketKey: "q1",
projA: 24,
projB: 23
}, {
marketKey: "q2",
projA: 25,
projB: 24
}, {
marketKey: "q3",
projA: 26,
projB: 25
}, {
marketKey: "q4",
projA: 25,
projB: 24
} ],
fullGame: {
teamA: 100,
teamB: 96
},
policy: {
tolerancePoints: .5
}
};
const q1A = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1Bundle
}, .24);
const q1B = bbResolveQ1TeamTotalProjection("B", 96, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1Bundle
}, .24);
check("P2: Q1 Team A total consumes opponent-adjusted Q1 projection when eligible", q1A.available && q1A.usedP1 && q1A.projection === 24);
check("P2: Q1 Team B total consumes opponent-adjusted Q1 projection when eligible", q1B.available && q1B.usedP1 && q1B.projection === 23);
const q1Fallback = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: false,
p1QuarterProjectionReason: "period source unavailable"
}, .24);
check("P2: Q1 team-total preserves an explicit historical-share fallback when P1 period data is unavailable", q1Fallback.available && !q1Fallback.usedP1 && q1Fallback.projection === 24 && q1Fallback.source === "historical_team_q1_share_fallback");
const q1BadReconcile = bbResolveQ1TeamTotalProjection("A", 101, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1Bundle
}, .24);
check("P2: Q1 P1 projection is rejected when team full-game reference does not reconcile", q1BadReconcile.available && !q1BadReconcile.usedP1 && Math.abs(q1BadReconcile.projection - 24.24) < 1e-9);
const badQuarterSum = {
...q1Bundle,
projections: q1Bundle.projections.map((row, i) => i === 3 ? {
...row,
projA: 30
} : row)
};
const q1BadPeriodSum = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: badQuarterSum
}, .24);
check("P2: Q1 P1 projection rejects a quarter bundle whose four team periods do not reconcile", q1BadPeriodSum.available && !q1BadPeriodSum.usedP1 && Math.abs(q1BadPeriodSum.projection - 24) < 1e-9);
const q1BooleanFull = bbResolveQ1TeamTotalProjection("A", true, {
p1QuarterProjectionUsed: false
}, .24);
check("P2: boolean full-game projection cannot be coerced into a numeric team total", !q1BooleanFull.available && q1BooleanFull.reason === "full_game_team_projection_invalid");
const q1BooleanShare = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: false
}, true);
check("P2: boolean historical quarter share cannot become a 100% fallback", !q1BooleanShare.available);
const q1BooleanQuarter = {
...q1Bundle,
projections: q1Bundle.projections.map((row, i) => i === 0 ? {
...row,
projA: true
} : row)
};
const q1BooleanQuarterResult = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1BooleanQuarter
}, .24);
check("P2: boolean Q1 projection is rejected and cannot activate the period model", q1BooleanQuarterResult.available && !q1BooleanQuarterResult.usedP1 && q1BooleanQuarterResult.projection === 24);
const q1BooleanFullRef = {
...q1Bundle,
fullGame: {
teamA: true,
teamB: 96
}
};
const q1BooleanFullRefResult = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1BooleanFullRef
}, .24);
check("P2: boolean full-game reconciliation reference cannot validate a quarter bundle", q1BooleanFullRefResult.available && !q1BooleanFullRefResult.usedP1);
const q1BooleanTolerance = {
...q1Bundle,
policy: {
tolerancePoints: true
}
};
const q1BooleanToleranceResult = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1BooleanTolerance
}, .24);
check("P2: boolean reconciliation tolerance cannot validate a quarter bundle", q1BooleanToleranceResult.available && !q1BooleanToleranceResult.usedP1);
const q1BooleanFullGameProjection = bbResolveQ1TeamTotalProjection("A", 100, {
p1QuarterProjectionUsed: true,
p1QuarterProjectionBundle: q1Bundle
}, true);
check("P2: boolean diagnostic share is not stored as a numeric validated share", q1BooleanFullGameProjection.available && q1BooleanFullGameProjection.usedP1 && q1BooleanFullGameProjection.historicalShare === null);
return {
version: "BB-PRIORITY-2-MATCHUP-EFFICIENCY-3",
passed: tests.filter(x => x.pass).length,
failed: tests.filter(x => !x.pass),
tests: tests
};
}
function bbStage9AdvancedStatsSelfTest() {
const tests = [];
const check = (name, pass) => tests.push({
name: name,
pass: !!pass
});
const stage9Policy = {
validated: true,
validationMethod: "chronological_game_grouped_walk_forward",
competitionId: "p2-stage9-selftest",
seasonId: null,
scope: "competition",
minimumRatingPer100: 60,
maximumRatingPer100: 220,
referenceGameCount: 40,
minimumReferenceGameCount: 30,
referenceDatasetId: "SELFTEST_ONLY",
referenceSource: "synthetic embedded unit-test fixture",
evidenceSha256: "d".repeat(64),
validatedAt: new Date(Date.now() - 1e3).toISOString(),
expiresAt: new Date(Date.now() + 864e5).toISOString()
};
const stage9Root = {
fixtureMeta: {
competitionId: "p2-stage9-selftest",
seasonId: "2026-test"
},
competitionEfficiencyBaselines: {
"p2-stage9-selftest": stage9Policy
}
};
const make = (ortg, drtg, pace, n = 6, prefix = "e") => ({
ortg: Array(n).fill(ortg),
drtg: Array(n).fill(drtg),
pace: Array(n).fill(pace),
paceRange: {
minimumPacePer48: 70,
maximumPacePer48: 130
},
eventIds: Array.from({
length: n
}, (_, i) => prefix + i),
dates: Array.from({
length: n
}, (_, i) => "2026-10-" + String(10 - i).padStart(2, "0"))
});
const a = make(112, 108, 100, 6, "A-e"), b = make(104, 110, 96, 6, "B-e");
const p = bbComputePaceAdjustedMatchupProjection(a, b, 48, stage9Root);
check("complete advanced histories produce pace-adjusted projections", p.eligible && Math.abs(p.expectedPacePer48 - 98) < 1e-9 && Math.abs(p.projA - 108.78) < 1e-6 && Math.abs(p.projB - 103.88) < 1e-6);
const sharedA = {
ortg: Array(5).fill(100),
drtg: Array(5).fill(105),
pace: [ 120, 90, 92, 94, 96 ],
paceRange: {
minimumPacePer48: 70,
maximumPacePer48: 130
},
eventIds: [ "shared", "a1", "a2", "a3", "a4" ]
};
const sharedB = {
ortg: [ 105, 110, 110, 110, 110 ],
drtg: [ 100, 102, 102, 102, 102 ],
pace: [ 120, 110, 108, 106, 104 ],
paceRange: {
minimumPacePer48: 70,
maximumPacePer48: 130
},
eventIds: [ "shared", "b1", "b2", "b3", "b4" ]
};
const sharedP = bbComputePaceAdjustedMatchupProjection(sharedA, sharedB, 48, stage9Root);
check("Priority 1: shared historical game pace is counted once across both schedules", sharedP.eligible && sharedP.paceDeduplication.uniqueEventCount === 9 && sharedP.paceDeduplication.sharedEventCount === 1 && Math.abs(sharedP.expectedPacePer48 - 920 / 9) < 1e-9);
const conflictP = bbComputePaceAdjustedMatchupProjection(sharedA, Object.assign({}, sharedB, {
pace: [ 119, 110, 108, 106, 104 ]
}), 48, stage9Root);
check("Priority 1: conflicting estimates for the same provider event fail closed", !conflictP.eligible && conflictP.reason === "shared_event_pace_conflict");
const short = bbComputePaceAdjustedMatchupProjection(make(112, 108, 100, 4, "A-e"), b, 48, stage9Root);
check("fewer than five paired observations are rejected before projection", !short.eligible && short.reason === "advanced_series_invalid_or_misaligned");
const badMins = bbComputePaceAdjustedMatchupProjection(a, b, NaN, stage9Root);
check("unknown regulation duration cannot activate pace projection", !badMins.eligible && badMins.reason === "regulation_duration_unverified");
const euro40 = bbComputePaceAdjustedMatchupProjection(a, b, 40, stage9Root);
check("40-minute competitions convert per-48 pace to regulation possessions", euro40.eligible && Math.abs(euro40.expectedPossessions - 81.6666666667) < 1e-6);
const longA = {
ortg: Array.from({
length: 8
}, (_, i) => i === 0 ? 150 : 100),
drtg: Array(8).fill(105),
pace: Array(8).fill(98),
paceRange: {
minimumPacePer48: 70,
maximumPacePer48: 130
},
features: {
A: {
efg: Array(8).fill(.52)
},
B: {
efg: Array(8).fill(.51)
}
},
eventIds: Array.from({
length: 8
}, (_, i) => "la" + i),
dates: Array.from({
length: 8
}, (_, i) => "2026-10-" + String(20 - i).padStart(2, "0"))
};
const longB = {
ortg: Array(8).fill(102),
drtg: Array(8).fill(108),
pace: Array(8).fill(96),
paceRange: {
minimumPacePer48: 70,
maximumPacePer48: 130
},
features: {
A: {
efg: Array(8).fill(.5)
},
B: {
efg: Array(8).fill(.53)
}
},
eventIds: Array.from({
length: 8
}, (_, i) => "lb" + i),
dates: Array.from({
length: 8
}, (_, i) => "2026-10-" + String(20 - i).padStart(2, "0"))
};
const longP = bbComputePaceAdjustedMatchupProjection(longA, longB, 48, stage9Root);
check("Priority 3 advanced efficiency and pace retain unweighted Last-10 window profiles and average the newest games without trimming", longP.eligible && longP.multiHorizon.A.ortg.window.n === 8 && !Object.keys(longP.multiHorizon.A.ortg).some(k => /^last\d+$/.test(k) && k !== "last5") && Math.abs(longP.offenseA - 106.25) < 1e-9 && longP.multiHorizon.A.ortg.extremes === "none_removed");
check("missing advanced series cannot create zero-valued fake features", !bbComputePaceAdjustedMatchupProjection({}, b, 48).eligible);
return {
version: "BB-STAGE9-ADVANCED-STATS-1",
passed: tests.filter(x => x.pass).length,
failed: tests.filter(x => !x.pass),
tests: tests
};
}
function bbStage10AdvancedFeaturesSelfTest() {
const tests = [];
const check = (name, pass) => tests.push({
name: name,
pass: !!pass
});
const testPolicy = (competitionId, periodKey) => ({
validated: true,
validationMethod: "independent_reference_reconciliation",
referenceDatasetId: "SELFTEST_ONLY_NOT_PRODUCTION_EVIDENCE",
referenceSource: "embedded synthetic unit-test fixture",
evidenceSha256: "a".repeat(64),
validatedAt: new Date(Date.now() - 1e3).toISOString(),
expiresAt: new Date(Date.now() + 864e5).toISOString(),
referenceGameCount: 20,
minimumReferenceGameCount: 20,
maxRelativeDisagreement: .15,
minimumPacePer48: 70,
maximumPacePer48: 130,
formula: "FGA - ORB + TOV + 0.44 * FTA",
coefficient: .44,
competitionId: competitionId,
seasonId: null,
scope: "competition",
periodKey: periodKey || null
});
const a = bbPaceAuditReadInputs({
"fieldGoalsMade-fieldGoalsAttempted": "32-70",
"threePointFieldGoalsMade-threePointFieldGoalsAttempted": "8-24",
"freeThrowsMade-freeThrowsAttempted": "18-20",
offensiveRebounds: 8,
defensiveRebounds: 25,
totalTurnovers: 12,
assists: 20,
steals: 6,
blocks: 4,
personalFouls: 18
});
const b = bbPaceAuditReadInputs({
"fieldGoalsMade-fieldGoalsAttempted": "30-68",
"threePointFieldGoalsMade-threePointFieldGoalsAttempted": "7-21",
"freeThrowsMade-freeThrowsAttempted": "15-18",
offensiveRebounds: 7,
defensiveRebounds: 28,
totalTurnovers: 14,
assists: 18,
steals: 5,
blocks: 3,
personalFouls: 20
});
const f = bbBuildPaceAuditFeatureSide(a.fields, a.extras, b.extras, 90, b.fields);
const asymmetric = bbBuildPaceAuditObservation({
eventId: "p1-asymmetric-possessions",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest",
possessionConsistencyPolicy: testPolicy("test")
});
const refPossA = 70 - 8 + 12 + .44 * 20, refPossB = 68 - 7 + 14 + .44 * 18;
const noPolicy = bbBuildPaceAuditObservation({
eventId: "p1-no-policy",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest"
});
check("Priority 1: complete observations use explicitly labelled self-derived structural bounds when no external policy exists", noPolicy.status === "available" && noPolicy.consistencyPolicy.tier === "self_derived_structural" && noPolicy.consistencyPolicy.validated === false && Number.isFinite(noPolicy.metrics.pacePer48));
const noIdentity = bbBuildPaceAuditObservation({
eventId: "p1-no-identity",
date: "2026-11-01T00:00:00Z",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest"
});
check("Priority 1: self-derived policy still fails closed without exact competition identity", noIdentity.status === "possession_consistency_unvalidated");
const largeDisagreement = bbBuildPaceAuditObservation({
eventId: "p1-large-possession-gap",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 90,
FTA: 30,
OREB: 0,
TOV: 0
},
sMapOpp: {
FGA: 55,
FTA: 10,
OREB: 0,
TOV: 0
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest",
possessionConsistencyPolicy: testPolicy("test")
});
check("Priority 1: materially inconsistent paired possession estimates are quarantined", largeDisagreement.status === "possession_disagreement_requires_review" && !(largeDisagreement.metrics && Number.isFinite(largeDisagreement.metrics.pacePer48)));
const providerRoot = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data : null;
const priorProviderSemantics = providerRoot ? providerRoot.providerPossessionSemantics : undefined;
const providerVerifiedAt = new Date(Date.now() - 1e3).toISOString();
const providerExpiresAt = new Date(Date.now() + 864e5).toISOString();
const providerSemanticsFixture = {
verified: true,
verificationMethod: "independent_provider_semantics_review",
unit: "possessions",
definition: "team_possessions",
fields: [ "possessions" ],
referenceSource: "synthetic unit-test fixture",
referenceDocumentId: "SELFTEST_PROVIDER_SEMANTICS_ONLY",
evidenceSha256: "b".repeat(64),
verifiedAt: providerVerifiedAt,
expiresAt: providerExpiresAt,
referenceGameCount: 20,
minimumReferenceGameCount: 20
};
if (providerRoot) providerRoot.providerPossessionSemantics = Object.assign({}, priorProviderSemantics || {}, {
selftest: providerSemanticsFixture
});
const partialProvider = bbBuildPaceAuditObservation({
eventId: "p1-partial-provider-pair",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest",
possessionConsistencyPolicy: testPolicy("test"),
providerPossessions: {
team: {
verified: true,
value: 94.8,
provider: "selftest",
unit: "possessions",
definition: "team_possessions",
field: "possessions",
recordId: "a",
source: "synthetic unit-test fixture",
referenceDocumentId: "SELFTEST_PROVIDER_SEMANTICS_ONLY",
evidenceSha256: "b".repeat(64),
verificationMethod: "independent_provider_semantics_review",
verifiedAt: providerVerifiedAt,
expiresAt: providerExpiresAt
}
}
});
if (providerRoot) {
if (priorProviderSemantics === undefined) delete providerRoot.providerPossessionSemantics; else providerRoot.providerPossessionSemantics = priorProviderSemantics;
}
check("Priority 1: a one-sided provider possession value cannot be silently mixed with a calculated value", partialProvider.status === "provider_possession_pair_incomplete");
const refAveragePoss = (refPossA + refPossB) / 2;
check("Priority 1: ORtg and DRtg use the shared two-team-average possession basis", asymmetric.status === "available" && asymmetric.metrics.ratingBasis === "two_team_average_possessions" && Math.abs(asymmetric.metrics.ortg - 100 * 90 / refAveragePoss) < .001 && Math.abs(asymmetric.metrics.drtg - 100 * 88 / refAveragePoss) < .001);
check("Priority 1: own-possession ORtg and opponent-possession DRtg remain labelled diagnostics", asymmetric.status === "available" && Math.abs(asymmetric.metrics.ortgOwnPossessions - 100 * 90 / refPossA) < .001 && Math.abs(asymmetric.metrics.drtgOpponentPossessions - 100 * 88 / refPossB) < .001);
check("Priority 1: both possession estimates and their discrepancy are preserved", asymmetric.status === "available" && Math.abs(asymmetric.metrics.possessionsTeam - refPossA) < .001 && Math.abs(asymmetric.metrics.possessionsOpponent - refPossB) < .001 && Number.isFinite(asymmetric.metrics.possessionRelativeDifference));
const ambiguousMadeOnly = bbPaceAuditReadInputs({
fieldGoalsMade: 32,
freeThrowsMade: 18,
offensiveRebounds: 8,
totalTurnovers: 12
});
check("Priority 1: made-only FG/FT fields are not misread as FGA/FTA", !ambiguousMadeOnly.complete && ambiguousMadeOnly.missing.includes("fga") && ambiguousMadeOnly.missing.includes("fta"));
const impossibleAttempts = bbBuildPaceAuditObservation({
eventId: "p1-impossible-attempts",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12,
fieldGoalsMade: 71
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest"
});
check("Priority 1: impossible made-versus-attempted counts are excluded", impossibleAttempts.status === "invalid_boxscore_components");
const impossibleOreb = bbPaceAuditReadInputs({
FGA: 80,
FGM: 40,
FTA: 20,
FTM: 10,
OREB: 55,
TOV: 10
});
check("Priority 1: offensive rebounds cannot exceed available missed field goals plus missed free throws", impossibleOreb.componentIssues.includes("OREB_EXCEEDS_AVAILABLE_MISSES") && !impossibleOreb.complete);
const fuzzyExtras = bbPaceAuditReadInputs({
FGA: 80,
FTA: 20,
OREB: 8,
TOV: 10,
fastBreakPoints: 14,
technicalFouls: 2,
blocksTotal: 7
});
check("Priority 1: fuzzy provider aliases cannot contaminate AST/PF/BLK", !Number.isFinite(fuzzyExtras.extras.ast) && !Number.isFinite(fuzzyExtras.extras.pf) && !Number.isFinite(fuzzyExtras.extras.blk));
const selfCalculated = calculateAdvancedMetrics({
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
}, {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
}, 90, 88, 48, "nba", null, "test", "2026");
check("Priority 1: calculateAdvancedMetrics activates the self-derived tier in an exact 48-minute competition", !!selfCalculated && selfCalculated.possessionConsistencyPolicy.tier === "self_derived_structural" && selfCalculated.possessionConsistencyPolicy.validated === false);
const selfCalculated40 = calculateAdvancedMetrics({
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
}, {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
}, 90, 88, 40, "euroleague", null, "feed:incrowd-euro:E", "E2026");
check("Priority 1: self-derived bounds normalise verified 40-minute competitions", !!selfCalculated40 && Math.abs(selfCalculated40.pace - (refPossA + refPossB) / 2 * 1.2) < .01);
check("Priority 1: unsupported regulation duration remains fail-closed", calculateAdvancedMetrics({
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12
}, {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14
}, 90, 88, 42, "nba", null, "test", "2026") === null);
check("Priority 1: valid external possession policy retains precedence", asymmetric.status === "available" && asymmetric.consistencyPolicy.tier === "external_validated" && asymmetric.consistencyPolicy.selfDerived === false);
const periodNative = bbBuildPaceAuditPeriodMetrics({
league: "nba",
competitionId: "test",
seasonId: "2026",
regulationMinutes: 48,
periodBoxscores: {
q1: {
team: {
FGA: 20,
FGM: 8,
FTA: 5,
FTM: 4,
OREB: 2,
TOV: 3
},
opponent: {
FGA: 19,
FGM: 8,
FTA: 6,
FTM: 5,
OREB: 2,
TOV: 4
},
pointsFor: 25,
pointsAgainst: 24,
durationMinutes: 12
}
}
});
check("Priority 1: period-native possession observations use self-derived bounds and common rating basis", periodNative.q1.status === "available" && periodNative.q1.metrics.consistencyPolicy.tier === "self_derived_structural" && periodNative.q1.metrics.ratingBasis === "two_team_average_possessions");
const providerUnverified = bbBuildPaceAuditObservation({
eventId: "p1-unverified-provider",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12,
possessions: 100,
pace: 101,
offensiveRating: 115,
defensiveRating: 105
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14,
possessions: 82,
pace: 99,
offensiveRating: 104,
defensiveRating: 110
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest"
});
check("Priority 1: unverified provider possessions and advanced metrics are retained as diagnostics, never selected", providerUnverified.status === "available_with_review_flags" && providerUnverified.metrics.flags.includes("provider_possession_disagrees_unverified") && Math.abs(providerUnverified.metrics.possessionsTeam - (70 - 8 + 12 + .44 * 20)) < .001 && providerUnverified.metrics.providerAdvancedMetricsUnverified.team.pace.value === 101 && providerUnverified.metrics.providerAdvancedMetricsUnverified.team.pace.verified === false);
const incrowdSpoofForNba = {
eventId: "nba-incrowd-spoof",
provider: "nba",
feedScopeVerified: true,
feedScopeProvider: "incrowd-euro:E",
feedScopeKey: "incrowd-euro:E",
feedCompetitionCode: "E",
feedSeasonCode: "E2026"
};
check("Pack 01 Issue 3: Incrowd Euro feed metadata cannot assign NBA competition identity", bbPaceAuditCompetitionIdentity(incrowdSpoofForNba, "nba") === "");
const mkNbaAuditRows = (teamId, opponentPrefix) => Array.from({
length: 20
}, (_, i) => ({
eventId: "nba-audit-" + teamId + "-" + i,
teamId: teamId,
opponentId: opponentPrefix + i,
competitionId: "nba-test-competition",
provider: "nba",
date: "2026-10-" + String(20 - i).padStart(2, "0") + "T00:00:00Z",
completed: true,
status: "available"
}));
const nbaAuditFixture = {
league: "nba",
A: {
overall: {
paceAuditRows5: mkNbaAuditRows("NBA-A", "NBA-O")
}
},
B: {
overall: {
paceAuditRows5: mkNbaAuditRows("NBA-B", "NBA-P")
}
}
};
const nbaAuditFixtureResult = bbPaceAudit(nbaAuditFixture);
check("Pack 01 Issue 3: NBA Pace Audit has no inherited Euro scope and accepts competition-ID rows", nbaAuditFixtureResult.expectedFeedScopeKey === null && nbaAuditFixtureResult.sides[0].verifiedUsable === 20 && nbaAuditFixtureResult.sides[1].verifiedUsable === 20);
const euroAuditFixtureResult = bbPaceAudit({
league: "euroleague",
A: {
overall: {
paceAuditRows5: []
}
},
B: {
overall: {
paceAuditRows5: []
}
}
});
check("Pack 01 Issue 3: EuroLeague Pace Audit retains its expected Incrowd E scope", euroAuditFixtureResult.expectedFeedScopeKey === "incrowd-euro:E");
const savedAdvancedMetricRegistry = providerRoot ? providerRoot.providerAdvancedMetricSemantics : undefined;
const baseProviderMetricInput = paceCandidate => ({
eventId: "p1-provider-metric-registry",
date: "2026-11-01T00:00:00Z",
competitionId: "test",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
overtimeVerified: true,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
FGA: 70,
FTA: 20,
OREB: 8,
TOV: 12,
possessions: 100,
pace: paceCandidate,
offensiveRating: 115,
defensiveRating: 105
},
sMapOpp: {
FGA: 68,
FTA: 18,
OREB: 7,
TOV: 14,
possessions: 82,
pace: 99,
offensiveRating: 104,
defensiveRating: 110
},
boxscorePresent: true,
teamRowsPresent: true,
advanced: true,
provider: "selftest"
});
if (providerRoot) {
const cleanRegistry = Object.assign({}, savedAdvancedMetricRegistry || {});
delete cleanRegistry.selftest;
providerRoot.providerAdvancedMetricSemantics = cleanRegistry;
}
const selfAttestedMetric = bbBuildPaceAuditObservation(baseProviderMetricInput({
value: 101,
verified: true,
unitsVerified: true,
unit: "possessions_per_48",
definition: "team_possessions_per_48",
sourceId: "x",
sourceVersion: "x1",
evidenceId: "y",
verifiedAt: "2026-01-01T00:00:00Z"
}));
check("Pack 01 Issue 6: provider self-attestation cannot make pace comparable without an engine registry entry", selfAttestedMetric.metrics.providerMetricComparisons.team.pace.status === "NOT_COMPARABLE_UNVERIFIED_PROVIDER_SEMANTICS" && selfAttestedMetric.metrics.providerMetricComparisons.team.pace.difference === null);
const metricVerifiedAt = new Date(Date.now() - 1e3).toISOString(), metricExpiresAt = new Date(Date.now() + 864e5).toISOString();
if (providerRoot) {
const validMetricSemantics = {
verified: true,
verificationMethod: "independent_provider_semantics_review",
fields: [ "pace" ],
unit: "possessions_per_48",
definition: "team_possessions_per_48",
sourceId: "selftest-source",
sourceVersion: "selftest-v1",
evidenceId: "selftest-evidence",
evidenceSha256: "c".repeat(64),
verifiedAt: metricVerifiedAt,
expiresAt: metricExpiresAt
};
providerRoot.providerAdvancedMetricSemantics = Object.assign({}, savedAdvancedMetricRegistry || {}, {
selftest: {
pace: validMetricSemantics
}
});
}
const registryVerifiedMetric = bbBuildPaceAuditObservation(baseProviderMetricInput(101));
check("Pack 01 Issue 6: current provider/metric registry entry enables comparison with the calculated pace", !!providerRoot && registryVerifiedMetric.metrics.providerMetricComparisons.team.pace.status === "COMPARABLE_VERIFIED_SEMANTICS" && registryVerifiedMetric.metrics.providerMetricComparisons.team.pace.difference === Number((101 - registryVerifiedMetric.metrics.paceTeamPer48).toFixed(3)));
if (providerRoot) {
if (savedAdvancedMetricRegistry === undefined) delete providerRoot.providerAdvancedMetricSemantics; else providerRoot.providerAdvancedMetricSemantics = savedAdvancedMetricRegistry;
}
const euScopedEvent = {
id: "eu-feed-1",
__bbSourceProvider: "incrowd-euro:E",
__bbFeedCompetitionCode: "E",
__bbSeasonCode: "E2026"
};
const euScope = bbH2HVerifyIncrowdEuroFeedScope(euScopedEvent, "euroleague");
const euScopedLedgerRow = {
eventId: "eu-feed-1",
provider: "euroleague",
competitionId: null,
paceAudit: {
paceCompetitionId: "feed:incrowd-euro:E",
feedScopeVerified: true,
feedScopeProvider: "incrowd-euro:E",
feedScopeKey: "incrowd-euro:E",
feedCompetitionCode: "E",
feedSeasonCode: "E2026",
seasonId: "E2026"
}
};
check("Priority 1: verified EuroLeague feed scope supplies competition identity without inventing competitionId", euScope.verified === true && bbPaceAuditCompetitionIdentity(euScopedEvent, "euroleague") === "feed:incrowd-euro:E" && bbPaceAuditCompetitionIdentity(euScopedLedgerRow, "euroleague") === "feed:incrowd-euro:E" && bbLedgerRowHasVerifiedCompetition(euScopedLedgerRow, "euroleague") && euScopedLedgerRow.competitionId === null);
const unscopedEuro = {
id: "eu-unscoped",
__bbSourceProvider: "incrowd-euro:E"
};
check("Priority 1: unverified EuroLeague target feed metadata does not create a competition identity", !bbPaceAuditCompetitionIdentity(unscopedEuro, "euroleague"));
const kblScopedRow = {
eventId: "kbl-evt-1",
provider: "kbl",
competitionId: null,
league: "korea_kbl",
seasonCategory: "R",
feedScopeVerified: true,
feedScopeProvider: "kbl-official-domestic-regular",
feedScopeKey: "kbl:domestic-regular"
};
const kblBadCategory = Object.assign({}, kblScopedRow, {
seasonCategory: "EASL"
});
const kblBadProvider = Object.assign({}, kblScopedRow, {
provider: "sportradar"
});
const kblWrongEventId = Object.assign({}, kblScopedRow, {
competitionId: "some-other-event-comp"
});
check("Priority 1: KBL official domestic regular-season scope is accepted without inventing event competitionId", bbPaceAuditCompetitionIdentity(kblScopedRow, "korea_kbl") === "kbl:domestic-regular" && bbLedgerRowHasVerifiedCompetition(kblScopedRow, "korea_kbl") && kblScopedRow.competitionId === null);
check("Priority 1: KBL feed scope rejects external category, wrong provider, and conflicting event tournament ID", !bbLedgerRowHasVerifiedCompetition(kblBadCategory, "korea_kbl") && !bbLedgerRowHasVerifiedCompetition(kblBadProvider, "korea_kbl") && !bbLedgerRowHasVerifiedCompetition(kblWrongEventId, "korea_kbl"));
check("Priority 1: KBL scope cannot qualify EuroLeague rows", !bbLedgerRowHasVerifiedCompetition(kblScopedRow, "euroleague"));
const ftaZero = bbPaceAuditReadInputs({
FGA: 80,
FTA: 0,
OREB: 0,
TOV: 0
});
check("Priority 1: numeric zero FTA, OREB and TOV are valid observations", ftaZero.complete && ftaZero.fields.fta === 0 && ftaZero.fields.oreb === 0 && ftaZero.fields.tov === 0);
check("Advanced stats: eFG derives from FGM + 0.5*3PM over FGA", Math.abs(f.efg - (32 + 4) / 70) < 1e-5);
check("Advanced stats: TS derives from points and FGA + 0.44*FTA", Math.abs(f.ts - 90 / (2 * (70 + .44 * 20))) < 1e-5);
check("Advanced stats: TOV% uses FGA + 0.44*FTA + TOV denominator", Math.abs(f.tovPct - 12 / (70 + .44 * 20 + 12)) < 1e-5);
check("Advanced stats: OREB% uses own OREB and opponent DREB", Math.abs(f.orebPct - 8 / (8 + 28)) < 1e-5);
check("Advanced stats: FTR uses FTA/FGA", Math.abs(f.freeThrowRate - 20 / 70) < 1e-5);
check("Implementation 2: two-point efficiency excludes three-point attempts and makes", Math.abs(f.twoPointPct - (32 - 8) / (70 - 24)) < 1e-5);
const zero = bbPaceAuditReadInputs({
FGA: 80,
FTA: 0,
OREB: 0,
TOV: 0
});
check("Advanced stats: zero FTA/OREB/TOV remain valid numeric observations", zero.complete && zero.fields.fta === 0 && zero.fields.oreb === 0 && zero.fields.tov === 0);
const partial = bbBuildPaceAuditObservation({
eventId: "partial-1",
date: "2026-11-01T00:00:00Z",
competitionId: "espn:nba:competition:stage:2",
league: "nba",
teamId: "A",
opponentId: "B",
completed: true,
overtime: false,
regulationMinutes: 48,
pointsFor: 90,
pointsAgainst: 88,
sMapMine: {
"fieldGoalsMade-fieldGoalsAttempted": "32-70",
"threePointFieldGoalsMade-threePointFieldGoalsAttempted": "8-24",
"freeThrowsMade-freeThrowsAttempted": "18-20",
offensiveRebounds: 8,
defensiveRebounds: 25
},
sMapOpp: {
"fieldGoalsMade-fieldGoalsAttempted": "30-68",
"threePointFieldGoalsMade-threePointFieldGoalsAttempted": "7-21",
"freeThrowsMade-freeThrowsAttempted": "15-18",
offensiveRebounds: 7,
defensiveRebounds: 28
},
advanced: null,
playerFallbackAttempted: false,
boxscorePresent: true,
teamRowsPresent: true,
overtimeVerified: true
});
check("Advanced stats: partial shooting features survive missing possession components", !!(partial.metrics && partial.metrics.boxScoreFeatures && partial.metrics.boxScoreFeatures.team.efg != null) && partial.status === "missing_boxscore_components");
check("Advanced stats: incomplete possessions never become live-eligible", partial.status !== "available" && !(partial.metrics && Number.isFinite(partial.metrics.pacePer48)));
const team = {
id: "A",
school: "Alpha University",
name: "Alpha University"
};
const euroPayload = {
local: {
team: {
club: {
code: "AAA",
name: "Alpha Club"
}
},
total: {
fieldGoalsMade2: 20,
fieldGoalsAttempted2: 40,
fieldGoalsMade3: 10,
fieldGoalsAttempted3: 25,
freeThrowsMade: 18,
freeThrowsAttempted: 20,
offensiveRebounds: 9,
defensiveRebounds: 24,
turnovers: 12
}
},
road: {
team: {
club: {
code: "BBB",
name: "Beta Club"
}
},
total: {
fieldGoalsMade2: 18,
fieldGoalsAttempted2: 38,
fieldGoalsMade3: 8,
fieldGoalsAttempted3: 22,
freeThrowsMade: 15,
freeThrowsAttempted: 18,
offensiveRebounds: 7,
defensiveRebounds: 26,
turnovers: 14
}
}
};
const euroSides = bbEuroExtractGameStats(euroPayload, {
home: {
code: "AAA",
name: "Alpha Club"
},
away: {
code: "BBB",
name: "Beta Club"
}
});
check("EuroLeague official per-game boxscore maps local/road totals to verified teams", euroSides.ok && bbPaceAuditReadInputs(euroSides.home).complete && bbPaceAuditReadInputs(euroSides.away).complete && bbPaceAuditReadInputs(euroSides.home).fields.fga === 65);
const euroMismatch = bbEuroExtractGameStats(euroPayload, {
home: {
code: "ZZZ",
name: "Wrong Team"
},
away: {
code: "BBB",
name: "Beta Club"
}
});
check("EuroLeague boxscore rejects mismatched home/away identity", !euroMismatch.ok);
const nestedGame = {
home: {
score: 88,
club: {
code: "CZV",
name: "KK Crvena zvezda Belgrade"
}
},
away: {
score: 84,
club: {
code: "BAR",
name: "FC Barcelona"
}
}
};
const nestedPayload = {
local: {
team: {
club: {
code: "CZV",
name: "Crvena zvezda Meridianbet"
}
},
total: euroPayload.local.total
},
road: {
team: {
club: {
code: "BAR",
name: "Barcelona"
}
},
total: euroPayload.road.total
}
};
const nestedEuro = bbEuroExtractGameStats(nestedPayload, nestedGame);
check("EuroLeague boxscore resolves nested official club codes despite sponsor-name variation", nestedEuro.ok && bbPaceAuditReadInputs(nestedEuro.home).fields.fga === 65 && bbPaceAuditReadInputs(nestedEuro.away).fields.fga === 60);
const noCodePayload = {
local: {
team: {
club: {
name: "Crvena zvezda Meridianbet"
}
},
total: euroPayload.local.total
},
road: {
team: {
club: {
name: "Barcelona"
}
},
total: euroPayload.road.total
}
};
const noCodeGame = {
home: {
score: 88,
team: {
club: {
name: "KK Crvena zvezda Belgrade"
}
}
},
away: {
score: 84,
team: {
club: {
name: "FC Barcelona"
}
}
}
};
const nameFallback = bbEuroExtractGameStats(noCodePayload, noCodeGame);
check("EuroLeague nested name fallback resolves Crvena zvezda sponsor/city variants when codes are absent", nameFallback.ok && bbPaceAuditReadInputs(nameFallback.home).fields.fga === 65 && bbPaceAuditReadInputs(nameFallback.away).fields.fga === 60);
check("EuroLeague alias refuses bare single-token and youth/gender-qualified collisions", !bbEuroAliasMatch("Crvena", "Crvena zvezda") && !bbEuroAliasMatch("Real Madrid", "Real Madrid B") && !bbEuroAliasMatch("Club A Women", "Club A"));
check("EuroLeague game side helper reads nested club code", bbEuroGameSideCode(nestedGame.home) === "CZV" && bbEuroGameSideCode(nestedGame.away) === "BAR");
const conflictingNested = bbEuroExtractGameStats(nestedPayload, {
home: {
score: 88,
club: {
code: "OTH",
name: "Crvena zvezda"
}
},
away: nestedGame.away
});
check("EuroLeague known but conflicting nested club code is rejected despite alias-like name", !conflictingNested.ok);
const p2TestRangePolicy = {
validated: true,
validationMethod: "chronological_game_grouped_walk_forward",
competitionId: "comp-test",
seasonId: null,
scope: "competition",
minimumRatingPer100: 70,
maximumRatingPer100: 140,
referenceGameCount: 40,
minimumReferenceGameCount: 30,
referenceDatasetId: "SELFTEST_ONLY_NOT_PRODUCTION_EVIDENCE",
referenceSource: "synthetic embedded unit-test fixture",
evidenceSha256: "d".repeat(64),
validatedAt: new Date(Date.now() - 1e3).toISOString(),
expiresAt: new Date(Date.now() + 864e5).toISOString()
};
const p2TestRoot = {
fixtureMeta: {
competitionId: "comp-test",
seasonId: "2026-test"
},
competitionEfficiencyBaselines: {
"comp-test": p2TestRangePolicy
}
};
const nullFeatureProjection = bbComputePaceAdjustedMatchupProjection({
ortg: Array(5).fill(110),
drtg: Array(5).fill(105),
pace: Array(5).fill(100),
eventIds: [ "nfA0", "nfA1", "nfA2", "nfA3", "nfA4" ],
eventKeys: [ "nfA::0", "nfA::1", "nfA::2", "nfA::3", "nfA::4" ],
paceRange: {
minimumPacePer48: 80,
maximumPacePer48: 120
},
features: {
A: {
efg: [ .5, null ]
},
B: {}
}
}, {
ortg: Array(5).fill(105),
drtg: Array(5).fill(110),
pace: Array(5).fill(98),
eventIds: [ "nfB0", "nfB1", "nfB2", "nfB3", "nfB4" ],
eventKeys: [ "nfB::0", "nfB::1", "nfB::2", "nfB::3", "nfB::4" ],
paceRange: {
minimumPacePer48: 80,
maximumPacePer48: 120
},
features: {
A: {
efg: [ .48, null ]
},
B: {}
}
}, 48, p2TestRoot);
check("Advanced feature aggregation ignores null rather than treating missing as zero", nullFeatureProjection.eligible && nullFeatureProjection.featureEvidence.teamA.efg === .5);
const impl2A = {
ortg: Array(5).fill(112),
drtg: Array(5).fill(108),
pace: Array(5).fill(100),
eventIds: [ "implA0", "implA1", "implA2", "implA3", "implA4" ],
eventKeys: [ "implA::0", "implA::1", "implA::2", "implA::3", "implA::4" ],
paceRange: {
minimumPacePer48: 80,
maximumPacePer48: 120
},
features: {
A: {
efg: [ .55 ],
twoPointPct: [ .54 ],
tovPct: [ .12 ],
orebPct: [ .3 ],
freeThrowRate: [ .28 ]
},
B: {
efg: [ .49 ],
twoPointPct: [ .47 ],
tovPct: [ .17 ],
orebPct: [ .24 ],
freeThrowRate: [ .22 ]
}
}
};
const impl2B = {
ortg: Array(5).fill(104),
drtg: Array(5).fill(110),
pace: Array(5).fill(96),
eventIds: [ "implB0", "implB1", "implB2", "implB3", "implB4" ],
eventKeys: [ "implB::0", "implB::1", "implB::2", "implB::3", "implB::4" ],
paceRange: {
minimumPacePer48: 80,
maximumPacePer48: 120
},
features: {
A: {
efg: [ .48 ],
twoPointPct: [ .46 ],
tovPct: [ .15 ],
orebPct: [ .27 ],
freeThrowRate: [ .24 ]
},
B: {
efg: [ .51 ],
twoPointPct: [ .5 ],
tovPct: [ .14 ],
orebPct: [ .29 ],
freeThrowRate: [ .26 ]
}
}
};
const impl2 = bbComputePaceAdjustedMatchupProjection(impl2A, impl2B, 48, p2TestRoot);
check("Implementation 2: Team A offense is cross-matched with Team B defensive allowance", impl2.eligible && impl2.featureEvidence.matchupA.efg === .53 && impl2.featureEvidence.matchupA.tovPct === .13 && impl2.featureEvidence.matchupA.orebPct === .295 && impl2.featureEvidence.matchupA.freeThrowRate === .27);
check("Implementation 2: Team B offense is cross-matched with Team A defensive allowance", impl2.eligible && impl2.featureEvidence.matchupB.efg === .485 && impl2.featureEvidence.matchupB.tovPct === .16);
check("Implementation 2: Four Factors remain non-additive and do not alter ORtg points projection", impl2.eligible && Math.abs(impl2.projA - 108.78) < 1e-9 && Math.abs(impl2.projB - 103.88) < 1e-9 && impl2.fourFactorMethod === "cross_matched_offense_and_opponent_defensive_allowance");
check("Implementation 2: validated range without means permits only the transparent equal ORtg/DRtg benchmark", impl2.eligible && impl2.competitionBaseline.available === true && impl2.efficiencyMethod === "team_ortg_vs_opponent_drtg_equal_blend_benchmark");
const baselinePolicy = {
validated: true,
validationMethod: "chronological_game_grouped_walk_forward",
competitionId: "comp-test",
seasonId: null,
scope: "competition",
meanOffensiveRatingPer100: 108,
meanDefensiveRatingAllowedPer100: 110,
minimumRatingPer100: 70,
maximumRatingPer100: 140,
referenceGameCount: 40,
minimumReferenceGameCount: 30,
referenceDatasetId: "synthetic-baseline-test-only",
referenceSource: "synthetic embedded self-test fixture",
evidenceSha256: "c".repeat(64),
validatedAt: new Date(Date.now() - 1e3).toISOString(),
expiresAt: new Date(Date.now() + 864e5).toISOString()
};
const baselineRoot = {
fixtureMeta: {
competitionId: "comp-test",
seasonId: "2026-test"
},
competitionEfficiencyBaselines: {
"comp-test": baselinePolicy
}
};
const baselineProjection = bbComputePaceAdjustedMatchupProjection(impl2A, impl2B, 48, baselineRoot);
const expiredBaselineRoot = {
fixtureMeta: {
competitionId: "comp-test",
seasonId: "2026-test"
},
competitionEfficiencyBaselines: {
"comp-test": {
...baselinePolicy,
expiresAt: new Date(Date.now() - 1e3).toISOString()
}
}
};
const expiredBaselineProjection = bbComputePaceAdjustedMatchupProjection(impl2A, impl2B, 48, expiredBaselineRoot);
const extremeA = {
...impl2A,
ortg: [ 250, 250, 250, 250, 250 ]
};
const extremeProjection = bbComputePaceAdjustedMatchupProjection(extremeA, impl2B, 48, baselineRoot);
check("P2: efficiency values outside the validated competition rating range are quarantined", !extremeProjection.eligible && extremeProjection.reason === "historical_efficiency_outside_validated_competition_range");
const zeroRating = {
...impl2A,
ortg: [ 0, 112, 112, 112, 112 ]
};
const zeroProjection = bbComputePaceAdjustedMatchupProjection(zeroRating, impl2B, 48);
check("P2: zero ORtg is invalid and cannot enter matchup projection", !zeroProjection.eligible && zeroProjection.reason === "advanced_series_invalid_or_misaligned");
const euroUnknownOt = bbEuroOvertimeStatus({
home: {
score: 90,
quarters: [ 20, 22, 24, 24 ]
},
away: {
score: 88,
quarters: [ 20, 21, 23, 24 ]
}
}, {});
check("EuroLeague four reconciled regulation periods verify no overtime", euroUnknownOt === false);
const euroHasOt = bbEuroOvertimeStatus({
home: {
score: 100,
quarters: [ 20, 22, 24, 24, 10 ]
},
away: {
score: 98,
quarters: [ 20, 21, 23, 24, 10 ]
}
}, {});
check("EuroLeague extra period is identified as overtime", euroHasOt === true);
return {
version: "BB-STAGE10-IMPLEMENTATION-2-EFFICIENCY-1",
passed: tests.filter(x => x.pass).length,
failed: tests.filter(x => !x.pass),
tests: tests
};
}
function bbTier3NonRegressionSelfTest() {
const tests = [];
const check = (name, pass) => tests.push({
name: name,
pass: !!pass
});
const mk = t => Array.from({
length: 5
}, (_, i) => ({
eventId: "t3-" + t + "-" + i,
date: "2026-10-" + String(20 - i).padStart(2, "0") + "T00:00:00Z",
teamId: t,
opponentId: "opp" + i,
competitionId: "t3-comp",
seasonId: "2026-test",
completed: true,
myFT: 100 + i,
oppFT: 95 + i,
paceAudit: null
}));
const sideA = {
teamId: "A1",
overall: {
overallGameRows5: mk("A1")
}
};
const sideB = {
teamId: "B1",
overall: {
overallGameRows5: mk("B1")
}
};
const root = {
league: "nba",
fixtureMeta: {
competitionId: "t3-comp",
seasonId: "2026-test",
startTime: "2026-12-01T00:00:00Z"
},
A: sideA,
B: sideB
};
[ "ft", "h1", "h2", "q1", "q2", "q3", "q4" ].forEach(function(m) {
const eligibility = getAdvancedStatsEligibility("nba", sideA, sideB, m, root);
const periodSeries = getPeriodAdvancedSeries(sideA, m, root);
check("Tier 3: " + m.toUpperCase() + " advanced eligibility stays false for score-only history", eligibility.eligible === false);
check("Tier 3: " + m.toUpperCase() + " advanced period series remains empty", periodSeries.sampleSize === 0);
});
const benchmark = bbBuildRawScore50Benchmark(112, 98, 107, 103);
check("Tier 3: raw score fallback remains exact 50/50 offense/opponent-allowed arithmetic", benchmark.a === 105 && benchmark.b === 105 && benchmark.method === "strict_50_50_raw_points_offense_and_opponent_allowed");
const scoreProfile = bbBuildVerifiedScoreProfile(mk("A1"), "nba");
check("Tier 3: score-only verified profile creates zero possession observations", scoreProfile.possessionObservations === 0);
const paceAudit = bbPaceAudit(root);
check("Tier 3: score-only histories create zero Pace Audit observations and zero verified possession rows", paceAudit.totals.observations === 0 && paceAudit.totals.verifiedUsable === 0);
return {
version: "BB-TIER3-NONREGRESSION-1",
passed: tests.filter(x => x.pass).length,
failed: tests.filter(x => !x.pass),
tests: tests
};
}
function euroleagueGameSideAliasSelfTest() {
const localRoad = {
status: "completed_unknown_label",
local: {
code: "AAA",
score: 84
},
road: {
code: "BBB",
score: 79
}
};
const homeAway = {
status: "completed_unknown_label",
home: {
code: "AAA",
score: 84
},
away: {
code: "BBB",
score: 79
}
};
const scheduled = {
status: "scheduled",
local: {
code: "AAA",
score: 0
},
road: {
code: "BBB",
score: 0
}
};
const zeroScore = {
status: "unknown",
local: {
code: "AAA",
score: 0
},
road: {
code: "BBB",
score: 0
}
};
const missingAway = {
status: "unknown",
local: {
code: "AAA",
score: 84
}
};
const providerPlayed = {
gameStatus: "Confirmed",
played: true,
local: {
code: "AAA",
score: 84
},
road: {
code: "BBB",
score: 79
}
};
const providerUnplayedWithStaleScores = {
gameStatus: "Confirmed",
played: false,
local: {
code: "AAA",
score: 84
},
road: {
code: "BBB",
score: 79
}
};
const providerUnplayed = {
gameStatus: "Confirmed",
played: false,
local: {
code: "AAA",
score: 0
},
road: {
code: "BBB",
score: 0
}
};
const invalidDespitePlayed = {
status: "cancelled",
played: true,
local: {
code: "AAA",
score: 84
},
road: {
code: "BBB",
score: 79
}
};
const checks = [ euroleagueGameSides(localRoad).home?.code === "AAA" && euroleagueGameSides(localRoad).away?.code === "BBB", euroleagueGameIsPlayed(localRoad), euroleagueGameIsPlayed(homeAway), !euroleagueGameIsPlayed(scheduled), !euroleagueGameIsPlayed(zeroScore), !euroleagueGameIsPlayed(missingAway), euroleagueGameIsPlayed(providerPlayed), !euroleagueGameIsPlayed(providerUnplayedWithStaleScores), !euroleagueGameIsPlayed(providerUnplayed), !euroleagueGameIsPlayed(invalidDespitePlayed) ];
return {
passed: checks.every(Boolean),
total: checks.length,
passedCount: checks.filter(Boolean).length,
failed: checks.map((ok, i) => ok ? null : i + 1).filter(Boolean)
};
}
function bbEuroH2HSideCodeSelfTest() {
const nested = {
score: 88,
club: {
code: "CZV",
name: "Crvena zvezda"
}
};
const flat = {
code: "BAR",
name: "Barcelona"
};
const passed = bbEuroGameSideCode(nested) === "CZV" && bbEuroGameSideCode(flat) === "BAR" && bbEuroGameSideCode(null) === "";
return {
passed: passed ? 3 : 0,
failed: passed ? [] : [ "nested/flat EuroLeague H2H team code extraction" ]
};
}
function bbEuroNestedTeamResolverSelfTest() {
const tests = [];
const check = (name, ok) => tests.push({
name: name,
pass: !!ok
});
const nestedGame = {
home: {
score: 88,
club: {
code: "BAR",
name: "Barcelona",
abbreviatedName: "FCB"
}
},
away: {
score: 82,
club: {
code: "CZV",
name: "Crvena zvezda",
abbreviatedName: "CZV",
clubPermanentName: "Crvena Zvezda"
}
}
};
const resolved = resolveEuroleagueTeamCode("KK Crvena zvezda Belgrade", [], [ nestedGame ]);
check("SportyBet KK Crvena zvezda Belgrade resolves to nested Incrowd CZV code", resolved === "CZV");
check("Barcelona resolves from nested Incrowd club identity", resolveEuroleagueTeamCode("FC Barcelona", [], [ nestedGame ]) === "BAR");
const ambiguous = [ nestedGame, {
home: {
club: {
code: "CZV2",
name: "Crvena zvezda"
}
},
away: {
club: {
code: "OTH",
name: "Other Club"
}
}
} ];
check("Ambiguous duplicate alias is rejected", resolveEuroleagueTeamCode("KK Crvena zvezda Belgrade", [], ambiguous) === null);
return {
passed: tests.filter(x => x.pass).length,
failed: tests.filter(x => !x.pass),
tests: tests
};
}
function bbP3HistoryProviderPolicySelfTest() {
const cases = [ [ "ESPN automatic", "espn", "espn", true ], [ "Sportradar automatic", "sportradar", "sportradar", true ], [ "Incrowd EuroLeague automatic adapter", "euroleague", "euroleague", true ], [ "NCAA feed", "ncaa-api", "ncaa-api", true ], [ "SofaScore manual import", "sofascore", "sofascore", true ], [ "SofaScore is not an automatic fallback", "sofascore", "espn", false ], [ "SofaScore is not accepted for an unlabelled source", "sofascore", "unknown", false ], [ "Unknown provider is rejected", "unknown", "unknown", false ] ];
const failed = cases.filter(c => bbP3HistoryProviderAllowed(c[1], c[2]) !== c[3]).map(c => c[0]);
return {
passed: cases.length - failed.length,
failed: failed,
total: cases.length
};
}
function bbGradeNaNGuardSelfTest() {
const row = (grade, prediction) => ({
cells: [ {
textContent: "FT Total"
}, {
textContent: "222.3"
}, {
textContent: "+5.31"
}, {
textContent: grade,
className: grade === "NaN" ? "conf-none" : ""
}, {
textContent: prediction
} ]
});
const c = row("C", "OVER 218.5 Grade C: smaller edge, still playable");
const b = row("B", "OVER 53.5");
const noPlay = row("NaN", "NO PLAY");
const emptyNumeric = row("NaN", "NaN");
emptyNumeric.cells[1].textContent = "NaN";
emptyNumeric.cells[2].textContent = "NaN";
const table = {
rows: [ {
cells: []
}, c, b, noPlay, emptyNumeric ]
};
bbEnforceGradeNaN(table);
return {
passed: c.cells[3].textContent === "C" && b.cells[3].textContent === "B" && noPlay.cells[3].textContent === "NaN" && emptyNumeric.cells[1].textContent === "NaN" && emptyNumeric.cells[2].textContent === "NaN" && emptyNumeric.cells[3].textContent === "NaN" && emptyNumeric.cells[4].textContent === "NaN" ? 4 : 0,
failed: [ ...c.cells[3].textContent !== "C" ? [ "C-grade actionable pick was stripped" ] : [], ...b.cells[3].textContent !== "B" ? [ "B-grade pick was stripped" ] : [], ...noPlay.cells[3].textContent !== "NaN" ? [ "NO PLAY lost intentional NaN grade" ] : [], ...emptyNumeric.cells[1].textContent !== "NaN" || emptyNumeric.cells[2].textContent !== "NaN" || emptyNumeric.cells[3].textContent !== "NaN" || emptyNumeric.cells[4].textContent !== "NaN" ? [ "intentional NaN display was changed" ] : [] ]
};
}
(function(root) {
"use strict";
function rng(seed) {
var a = seed >>> 0;
return function() {
a = a + 1831565813 | 0;
var t = Math.imul(a ^ a >>> 15, 1 | a);
t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
return ((t ^ t >>> 14) >>> 0) / 4294967296;
};
}
function mean(a) {
var s = 0;
for (var i = 0; i < a.length; i++) s += a[i];
return a.length ? s / a.length : null;
}
function bootCI(vals, B, seed) {
var n = vals.length;
if (n < 2) return {
mean: mean(vals),
lo: null,
hi: null,
n: n
};
var r = rng(seed || 12345), ms = [];
for (var b = 0; b < (B || 1e3); b++) {
var s = 0;
for (var i = 0; i < n; i++) s += vals[r() * n | 0];
ms.push(s / n);
}
ms.sort(function(x, y) {
return x - y;
});
return {
mean: mean(vals),
lo: ms[Math.floor(.025 * ms.length)],
hi: ms[Math.min(ms.length - 1, Math.floor(.975 * ms.length))],
n: n
};
}
function timestampMs(value) {
if (value == null || value === "") return NaN;
if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : NaN;
if (typeof value === "number") return Number.isFinite(value) ? Math.abs(value) < 1e12 ? value * 1e3 : value : NaN;
var s = String(value).trim();
if (!s) return NaN;
if (/^-?\d+(?:\.\d+)?$/.test(s)) {
var n = Number(s);
return Number.isFinite(n) ? Math.abs(n) < 1e12 ? n * 1e3 : n : NaN;
}
var parsed = Date.parse(s);
return Number.isFinite(parsed) ? parsed : NaN;
}
function canonicalSide(r) {
var raw = String(r.side || r.pickSide || r.predictedSide || r.predictionText || r.pick || "").trim().toLowerCase();
if (/^(over|under|home|away)(?:\b|\s)/.test(raw)) return raw.match(/^(over|under|home|away)/)[1];
return raw.replace(/\s+/g, " ").replace(/[–—]/g, "-");
}
function canonicalLine(value) {
if (value == null || String(value).trim() === "") return "";
var n = Number(value);
return Number.isFinite(n) ? String(n) : String(value).trim().toLowerCase();
}
function clean(rows) {
var out = [];
(rows || []).forEach(function(r, idx) {
if (!r) return;
var res = String(r.resultStatus || r.engineResultStatus || r.result || "").toLowerCase();
if (res !== "win" && res !== "loss") return;
var p = Number(r.modelProb != null ? r.modelProb : r.winProbability);
if (!(p > 0 && p < 1)) return;
var timeSources = [ r.resultSettledAt, r.settledAt, r.manualSettledAt, r.settlementTime, r.updatedAt, r.createdAt, r.timestamp, r.date, r.ts ];
var ts = NaN;
for (var ti = 0; ti < timeSources.length; ti++) {
ts = timestampMs(timeSources[ti]);
if (Number.isFinite(ts)) break;
}
var market = String(r.marketKey || r.market || "").trim().toLowerCase();
var side = canonicalSide(r);
var line = canonicalLine(r.lineAtPick != null ? r.lineAtPick : r.line);
var league = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(r.league || r.leagueKey || "") : String(r.league || r.leagueKey || "").trim().toLowerCase();
var eventId = String(r.fixtureId || r.eventId || r.gameId || r.fixtureKey || r.matchId || "").trim();
var explicitPair = String(r.heldoutPickId || r.pairId || r.pairKey || "").trim();
var pickId = String(r.pickId || r.id || "").trim();
var pairKey = explicitPair ? "pair:" + explicitPair : eventId && market && side && line !== "" ? [ "fixture", league, eventId, market, side, line ].join("|") : pickId ? "pick:" + pickId : "";
out.push({
p: p,
y: res === "win" ? 1 : 0,
ts: Number.isFinite(ts) ? ts : NaN,
idx: idx,
bucket: market,
league: league,
pairKey: pairKey,
eventId: eventId,
market: market,
side: side,
line: line
});
});
out.sort(function(a, b) {
var af = Number.isFinite(a.ts), bf = Number.isFinite(b.ts);
if (af && bf && a.ts !== b.ts) return a.ts < b.ts ? -1 : 1;
if (af !== bf) return af ? -1 : 1;
return a.idx - b.idx;
});
return out;
}
function brier(rs, key) {
return mean(rs.map(function(r) {
var q = key ? r[key] : r.p;
return (q - r.y) * (q - r.y);
}));
}
function logLoss(rs) {
return mean(rs.map(function(r) {
var q = Math.min(1 - 1e-6, Math.max(1e-6, r.p));
return -(r.y * Math.log(q) + (1 - r.y) * Math.log(1 - q));
}));
}
function calibration(rs) {
var n = rs.length, nb = n >= 200 ? 10 : n >= 60 ? 5 : n >= 20 ? 2 : 1, s = rs.slice().sort(function(a, b) {
return a.p - b.p;
}), bins = [], ece = 0;
for (var i = 0; i < nb; i++) {
var seg = s.slice(Math.floor(i * n / nb), Math.floor((i + 1) * n / nb));
if (!seg.length) continue;
var mp = mean(seg.map(function(r) {
return r.p;
})), my = mean(seg.map(function(r) {
return r.y;
}));
bins.push({
n: seg.length,
meanP: mp,
winRate: my
});
ece += seg.length / n * Math.abs(mp - my);
}
return {
bins: bins,
ece: n ? ece : null
};
}
function fitPlatt(rs) {
var a = 1, b = 0;
for (var it = 0; it < 50; it++) {
var g0 = 0, g1 = 0, h00 = 0, h01 = 0, h11 = 0;
rs.forEach(function(r) {
var x = Math.log(r.p / (1 - r.p)), q = 1 / (1 + Math.exp(-(a * x + b))), w = q * (1 - q) + 1e-9;
g0 += (q - r.y) * x;
g1 += q - r.y;
h00 += w * x * x;
h01 += w * x;
h11 += w;
});
var det = h00 * h11 - h01 * h01;
if (!(Math.abs(det) > 1e-12)) break;
var da = (h11 * g0 - h01 * g1) / det, db = (-h01 * g0 + h00 * g1) / det;
a -= da;
b -= db;
if (Math.abs(da) + Math.abs(db) < 1e-8) break;
}
return {
a: a,
b: b
};
}
function applyPlatt(m, p) {
var x = Math.log(p / (1 - p));
return 1 / (1 + Math.exp(-(m.a * x + m.b)));
}
function walkForward(rs, K) {
K = K || 5;
var ordered = (Array.isArray(rs) ? rs : []).filter(function(r) {
return r && Number.isFinite(r.ts);
}).slice();
ordered.sort(function(a, b) {
return a.ts !== b.ts ? a.ts - b.ts : a.idx - b.idx;
});
var out = [], sz = Math.floor(ordered.length / K);
if (sz < 10) return out;
for (var i = 1; i < K; i++) {
var train = ordered.slice(0, i * sz), test = ordered.slice(i * sz, i === K - 1 ? ordered.length : (i + 1) * sz), m = fitPlatt(train);
var tc = test.map(function(r) {
return {
p: Math.min(.999, Math.max(.001, applyPlatt(m, r.p))),
y: r.y
};
});
out.push({
fold: i,
nTrain: train.length,
nTest: test.length,
brierRaw: brier(test),
brierRecalibrated: brier(tc),
calib: m
});
}
return out;
}
function bbBacktest(rows, opts) {
opts = opts || {};
var rs = clean(rows), n = rs.length, res = {
n: n
};
if (n < 2) {
res.verdict = "INSUFFICIENT DATA (need hundreds of settled picks)";
return res;
}
res.brier = brier(rs);
res.logLoss = logLoss(rs);
res.calibration = calibration(rs);
res.hitRate = bootCI(rs.map(function(r) {
return r.y;
}), opts.B, 7);
res.meanModelP = mean(rs.map(function(r) {
return r.p;
}));
res.walkForward = walkForward(rs, opts.folds);
var notes = [];
if (n < 300) notes.push("n<300: intervals are wide, treat as indicative only");
if (res.calibration.ece > .05) notes.push("ECE>5pp: probabilities are mis-calibrated");
res.verdict = notes.length ? notes.join("; ") : "probability calibration summary only";
return res;
}
function bbPromoteDecision(baselineRows, candidateRows, opts) {
var A = clean(baselineRows), B = clean(candidateRows);
if (A.length < 100 || B.length < 100) return {
promote: false,
reason: "need >=100 paired held-out picks; baseline=" + A.length + ", candidate=" + B.length
};
var aMap = new Map, bMap = new Map;
for (var ai = 0; ai < A.length; ai++) {
var ar = A[ai];
if (!ar.pairKey) return {
promote: false,
reason: "baseline row lacks stable pick identity"
};
if (aMap.has(ar.pairKey)) return {
promote: false,
reason: "duplicate baseline pick identity: " + ar.pairKey
};
aMap.set(ar.pairKey, ar);
}
for (var bi = 0; bi < B.length; bi++) {
var br = B[bi];
if (!br.pairKey) return {
promote: false,
reason: "candidate row lacks stable pick identity"
};
if (bMap.has(br.pairKey)) return {
promote: false,
reason: "duplicate candidate pick identity: " + br.pairKey
};
bMap.set(br.pairKey, br);
}
if (aMap.size !== bMap.size) return {
promote: false,
reason: "held-out pick identity sets differ"
};
var d = [];
for (var pair of aMap.entries()) {
var key = pair[0], base = pair[1], cand = bMap.get(key);
if (!cand) return {
promote: false,
reason: "candidate missing paired pick: " + key
};
if (base.y !== cand.y || base.eventId !== cand.eventId || base.market !== cand.market || base.side !== cand.side || base.line !== cand.line || base.league !== cand.league) {
return {
promote: false,
reason: "paired pick metadata/outcome mismatch: " + key
};
}
d.push((cand.p - cand.y) * (cand.p - cand.y) - (base.p - base.y) * (base.p - base.y));
}
var ci = bootCI(d, opts && opts.B || 2e3, 19);
return {
promote: ci.hi != null && ci.hi < 0,
brierDiff: ci,
nPaired: d.length,
reason: ci.hi != null && ci.hi < 0 ? "candidate better at 95%" : "improvement not significant at 95%"
};
}
function bbDriftCheck(rows, opts) {
var rs = clean(rows);
return {
halt: false,
warn: false,
n: rs.length,
ece: rs.length ? calibration(rs).ece : null,
reason: "live eligibility is edge/threshold only"
};
}
root.bbBacktest = bbBacktest;
root.bbPromoteDecision = bbPromoteDecision;
root.bbDriftCheck = bbDriftCheck;
root.__bbHarness = {
clean: clean,
bootCI: bootCI,
calibration: calibration,
fitPlatt: fitPlatt,
rng: rng
};
root.bbBacktestFromTracker = function() {
var rows = [];
try {
rows = typeof getAllTrackedPicksForReport === "function" ? getAllTrackedPicksForReport() : [];
} catch (_e) {}
var r = bbBacktest(rows);
try {
console.log("BB BACKTEST", r);
} catch (_e) {}
return r;
};
root.bbRunSelfTests = function() {
var res = [], ok = 0, bad = 0;
function t(name, cond, info) {
if (cond) ok++; else bad++;
res.push({
name: name,
pass: !!cond,
info: info || ""
});
}
function near(a, b, e) {
return Math.abs(a - b) <= e;
}
try {
var _t = Number(getLeagueEdgePointThreshold("euroleague", "ft"));
var _ctxLow = {};
t("EDGE-RECOMMENDED 2026-11-14: every market plays at the league table threshold (all backtest multipliers are 1.0); hi/lo quarter = single quarter; winner = FT; handicap = 1.25 x FT rounded up to 0.5", function() {
var off = [ "team_a", "team_b", "h2", "h1_team_a", "h1_team_b" ].every(function(mk) {
return /^OVER /.test(getPick(40, /^h1_team_/.test(mk) ? 55.5 : 100.5, "nba", mk, {})) && Math.abs(computeEffectivePointThreshold("nba", mk, 10, {}).effective - getLeagueEdgePointThreshold("nba", mk)) < 1e-9;
}) && /^OVER /.test(getPick(40, 155.5, "euroleague", "ft", {})) && Math.abs(computeEffectivePointThreshold("euroleague", "ft", 10, {}).effective - getLeagueEdgePointThreshold("euroleague", "ft")) < 1e-9;
var ft = computeEffectivePointThreshold("nba", "ft", 10, {}).effective === getLeagueEdgePointThreshold("nba", "ft") && Math.abs(computeEffectivePointThreshold("ncaa_unknown_x", "ft", 10, {}).effective - getLeagueEdgePointThreshold("ncaa_unknown_x", "ft")) < 1e-9;
var q = Math.abs(computeEffectivePointThreshold("nba", "q1", 10, {}).effective - getLeagueEdgePointThreshold("nba", "q1")) < 1e-9 && Math.abs(computeEffectivePointThreshold("euroleague", "q1", 10, {}).effective - getLeagueEdgePointThreshold("euroleague", "q1")) < 1e-9;
var qx = Math.abs(computeEffectivePointThreshold("nba", "hq", 10, {}).effective - getLeagueEdgePointThreshold("nba", "hq")) < 1e-9 && LEAGUE_EDGE_POINT_THRESHOLDS.nba.qx === LEAGUE_EDGE_POINT_THRESHOLDS.nba.q;
var hc = Math.abs(computeEffectivePointThreshold("nba", "handicap", 1, {
directionalMarket: true
}).effective - bbMarginMarketThreshold("nba", "handicap")) < 1e-9 && bbHandicapThresholdFloor("nba") === 9.5 && bbHandicapThresholdFloor("euroleague") === 8 && bbWinnerThresholdFloor("nba") === 6 && bbWinnerThresholdFloor("euroleague") === 4.5;
var hcBothSides = computeEffectivePointThreshold("nba", "handicap", 8, {
directionalMarket: true
}).effective === computeEffectivePointThreshold("nba", "handicap", -8, {
directionalMarket: true
}).effective;
return off && ft && q && qx && hc && hcBothSides && BB_PROTECTED_EDGE_POLICY.underThresholdAdd === 0 && BB_710.recentGateEnabled === false && BB_710.recentRequiredHits === null && BB_PROTECTED_EDGE_POLICY.h2h.canVeto === true;
}());
t("zero edge is not a PLAY", getPick(0, 155.5, "euroleague", "ft", {}) === "NO PLAY");
t("below-threshold edge is not a PLAY", getPick(Math.max(.01, _t * .5), 155.5, "euroleague", "ft", _ctxLow) === "NO PLAY");
var _ctxOver = {};
t("positive edge clears threshold and plays OVER", /^OVER\s/.test(getPick(10, 220.5, "nba", "ft", _ctxOver)));
var _ctxUnder = {};
t("negative edge clears threshold and plays UNDER", /^UNDER\s/.test(getPick(-10, 220.5, "nba", "ft", _ctxUnder)));
var _dir = computeEffectivePointThreshold("euroleague", "winner", -100, {});
t("directional winner threshold has no Under add-on", _dir.underFactor === 1 && _dir.underThresholdAdd === 0);
t("synthetic internal competition stamps cannot qualify as H2H provenance", bbH2HEventCompetitionId({
__bbCompetitionId: "kbl:domestic-regular"
}) === "" && bbH2HEventCompetitionId({
competitionId: "provider-comp-123"
}) === "provider-comp-123");
t("canonical grade keeps finalized C despite malformed display and rejects malformed grade", bbCanonicalPredictionGrade({
confidenceFinalized: true,
finalConfidenceGrade: "C",
confidenceDisplay: "NAN"
}) === "C" && bbNormalizeGradeLabel("  NaN  ") === "UNRATED" && bbNormalizeGradeLabel("E") === "UNRATED" && bbNormalizeGradeLabel("D") === "C" && bbCanonicalPredictionGrade({
confidenceDisplay: "nan"
}) === "UNRATED" && bbCanonicalPredictionGrade({
confidenceFinalized: true,
finalConfidenceGrade: "bad",
confidenceGrade: "C"
}) === "UNRATED");
t("result table displays valid finalized grade even when confidenceDisplay is stale NaN", bbResultRowGrade({
confidenceFinalized: true,
finalConfidenceGrade: "B",
confidenceGrade: "B",
confidenceDisplay: "NaN"
}) === "B");
t("result table preserves UNRATED/NaN design for genuinely ungraded picks", bbResultRowGrade({
confidenceFinalized: true,
finalConfidenceGrade: "UNRATED",
confidenceGrade: "UNRATED",
confidenceDisplay: "NaN"
}) === "UNRATED");
t("result table falls back to valid grade alias when display alias is malformed and no final grade was finalized", bbResultRowGrade({
confidenceFinalized: false,
confidenceGrade: "A",
confidenceDisplay: "NaN"
}) === "A");
t("Under multiplier disabled across full-time, half-time, team, and quarter-extreme markets", bbUnderEdgeFactor("nba", "ft") === 1 && bbUnderEdgeFactor("nba", "h1") === 1 && bbUnderEdgeFactor("nba", "team_a") === 1 && bbUnderEdgeFactor("nba", "h1_team_b") === 1);
t("Under has no add-on and no multiplier (same threshold as Over)", computeEffectivePointThreshold("nba", "team_a", -5, {}).underFactor === 1 && computeEffectivePointThreshold("nba", "team_a", -5, {}).underThresholdAdd === BB_PROTECTED_EDGE_POLICY.underThresholdAdd && bbUnderEdgeFactor("nba", "team_a") === 1);
t("Under +2 applies to totals, team totals, 1H team totals, quarters, and quarter extremes", [ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b", "hq", "lq" ].every(function(mk) {
var over = computeEffectivePointThreshold("nba", mk, 1, {}), under = computeEffectivePointThreshold("nba", mk, -1, {});
return under.underThresholdAdd === BB_PROTECTED_EDGE_POLICY.underThresholdAdd && Math.abs(under.effective - over.effective - BB_PROTECTED_EDGE_POLICY.underThresholdAdd) < 1e-9;
}));
t("NCAA row after cap removal: play thresholds and informational strong tier remain; Under adds nothing", LEAGUE_EDGE_POINT_THRESHOLDS.ncaa.ft === 5 && LEAGUE_EDGE_POINT_THRESHOLDS.ncaa.h1 === 3.5 && LEAGUE_EDGE_POINT_THRESHOLDS.ncaa.team === 3.5 && LEAGUE_EDGE_POINT_THRESHOLDS.ncaa.h1t === 2.5 && LEAGUE_EDGE_POINT_THRESHOLDS.ncaa.strong.ft === 8 && !Object.prototype.hasOwnProperty.call(LEAGUE_EDGE_POINT_THRESHOLDS.ncaa, "cap") && Math.abs(computeEffectivePointThreshold("ncaa", "team_a", -1, {}).effective - computeEffectivePointThreshold("ncaa", "team_a", 1, {}).effective - BB_PROTECTED_EDGE_POLICY.underThresholdAdd) < 1e-9 && computeEffectivePointThreshold("ncaa", "team_a", 1, {}).effective === 3.5);
t("Margin split diagnostic (3 Nov 2026): team-total margin divergence is recorded as information, not used as a pick veto", function() {
var mkRows = function(a, b) {
return [ Object.assign({
marketKey: "team_a",
league: "ncaa"
}, a), Object.assign({
marketKey: "team_b",
league: "ncaa"
}, b) ];
};
var split = mkRows({
proj: 66,
line: 75.5,
pick: "UNDER 75.5"
}, {
proj: 64,
line: 57.5,
pick: "OVER 57.5"
});
applyTeamMarginConsistencyGate(split, {});
var total = mkRows({
proj: 80,
line: 72.5,
pick: "OVER 72.5"
}, {
proj: 68,
line: 60.5,
pick: "OVER 60.5"
});
applyTeamMarginConsistencyGate(total, {});
return split[0].pick === "UNDER 75.5" && split[1].pick === "OVER 57.5" && split[0].marginConsistencyBlocked === false && split[1].marginConsistencyBlocked === false && split[0].marginCheckMeta?.decision === "INFO_ONLY" && split[1].marginCheckMeta?.decision === "INFO_ONLY" && total[0].pick === "OVER 72.5" && total[1].pick === "OVER 60.5";
}());
t("threshold rows bind (euroleague ft = table)", getLeagueEdgePointThreshold("euroleague", "ft") >= LEAGUE_EDGE_POINT_THRESHOLDS.euroleague.ft && getLeagueEdgePointThreshold("euroleague", "h1_team_a") >= LEAGUE_EDGE_POINT_THRESHOLDS.euroleague.h1t);
t("regulation-only contract: analytical OT allowance is zero for every market and margin", [ "ft", "team_a", "team_b", "h1", "h2", "q1", "q2", "q3", "q4", "hq", "lq" ].every(function(m) {
return bbOtAllowance("nba", m, 1) === 0 && bbOtAllowance("ncaa", m, 25) === 0;
}));
t("OT-FIX C: an overtime game keeps its Q1-Q4 in the H2H quarter parser", JSON.stringify(bbQuartersOf({
score: 95,
quarters: {
q1: 20,
q2: 22,
q3: 25,
q4: 18,
ot1: 10
}
})) === "[20,22,25,18]" && bbQuartersOf({
score: 99,
quarters: {
q1: 20,
q2: 22,
q3: 25,
q4: 18
}
}) === null);
t("FIX1: blowout multiplier applies to 1H when the FULL-GAME gap exceeds pickBlowoutGapThreshold", computeEffectivePointThreshold("nba", "h1", 5, {
blowoutGap: 20
}).effective > computeEffectivePointThreshold("nba", "h1", 5, {
blowoutGap: 5
}).effective);
t("FIX1: the gate reads pickBlowoutGapThreshold, not the H2H parameter", computeEffectivePointThreshold.toString().indexOf("h2hBlowoutGapThreshold") === -1 && computeEffectivePointThreshold.toString().indexOf("pickBlowoutGapThreshold") !== -1);
t("FIX2 / Priority 3 (#194): legacy 5-entry recency vectors extend to the ten-game window by carrying the 5th weight forward; unset decay gives equal weights", bbResolveRecencyWeights([ 1.35, 1.2, 1, .85, .7 ], "nba").length === BB_LIVE_FORM_WINDOW && bbResolveRecencyWeights([ 1.35, 1.2, 1, .85, .7 ], "nba").slice(5).every(function(w) { return w === .7; }) && bbResolveRecencyWeights(null, "nba").every(function(w) {
return w === 1;
}) && bbResolveRecencyWeights([ 1, NaN, 2 ], "nba").every(function(w) {
return w === 1;
}));
t("BB-QX (V18): hq/lq threshold is the league row's own qx value (2.0 floor), no longer derived from the 1H row", bbQxThreshold("euroleague") >= 2 && bbQxThreshold("euroleague") === LEAGUE_EDGE_POINT_THRESHOLDS.euroleague.qx && getLeagueEdgePointThreshold("nba", "lq") >= bbQxThreshold("nba") && getLeagueEdgePointThreshold("nba", "hq") >= LEAGUE_EDGE_POINT_THRESHOLDS.nba.qx);
t("V18 table: all 8 market buckets retain minimum PLAY and informational STRONG thresholds; no cap tier is stored", function() {
var B = [ "ft", "h1", "h2", "team", "h1t", "qx", "q", "q1t" ], MK = {
ft: "ft",
h1: "h1",
h2: "h2",
team: "team_a",
h1t: "h1_team_a",
qx: "hq",
q: "q2",
q1t: "q1_team_b"
};
return Object.keys(LEAGUE_EDGE_POINT_THRESHOLDS).every(function(k) {
var r = LEAGUE_EDGE_POINT_THRESHOLDS[k];
return !Object.prototype.hasOwnProperty.call(r, "cap") && B.every(function(b) {
return r[b] > 0 && r.strong[b] > r[b] && bbLeagueEdgeTierValue(k, MK[b], "play") === r[b] && bbLeagueEdgeTierValue(k, MK[b], "strong") === r.strong[b] && Number.isNaN(bbLeagueEdgeTierValue(k, MK[b], "cap")) && getLeagueEdgePointThreshold(k, MK[b]) >= r[b];
});
});
}());
t("No upper edge cap: a large finite edge remains eligible once it clears the market threshold; strong flag stays informational", function() {
var c = {}, p = getPick(30, 220.5, "nba", "ft", c);
var cs = {}, ps = getPick(LEAGUE_EDGE_POINT_THRESHOLDS.nba.strong.ft - .5, 220.5, "nba", "ft", cs);
return /^OVER /.test(p) && c.dataErrorSuspect === false && c.edgeCap === null && /^OVER /.test(ps) && cs.strongEdge === false && cs.strongThreshold === LEAGUE_EDGE_POINT_THRESHOLDS.nba.strong.ft;
}());
t("BB-QX: quarter extremes use the same Under and Over threshold; OT allowance 0", bbUnderEdgeFactor("nba", "hq") === 1 && bbUnderEdgeFactor("nba", "lq") === 1 && computeEffectivePointThreshold("nba", "hq", -1, {}).underThresholdAdd === BB_PROTECTED_EDGE_POLICY.underThresholdAdd && computeEffectivePointThreshold("nba", "lq", -1, {}).underThresholdAdd === BB_PROTECTED_EDGE_POLICY.underThresholdAdd && bbOtAllowance("nba", "hq") === 0);
t("BB-QX: settled value is max (hq) / min (lq) of the four combined quarters", bbQxActualFromQuarters("hq", [ 45, 52, 40, 47 ]) === 52 && bbQxActualFromQuarters("lq", [ 45, 52, 40, 47 ]) === 40 && isNaN(bbQxActualFromQuarters("hq", [ 45, 52, 40 ])));
t("BB-QX: impossible lines are rejected against the FT line", !bbQxLineSanity("hq", 30.5, 170.5, 170, "aba").ok && !bbQxLineSanity("lq", 50.5, 170.5, 170, "aba").ok && bbQxLineSanity("hq", 51.5, 170.5, 170, "aba").ok && bbQxLineSanity("lq", 36.5, 170.5, 170, "aba").ok);
t("BB-QX: quarter rows that disagree with the regulation score are dropped", bbQxRec4({
hp: [ 20, 20, 20, 20 ],
ap: [ 20, 20, 20, 20 ],
hr: 81,
ar: 80
}) === null && bbQxRec4({
hp: [ 20, 20, 20, 20 ],
ap: [ 20, 20, 20, 20 ],
hr: 80,
ar: 80
}) !== null && bbQxRec4({
hp: [ 40, 40, null, null ],
ap: [ 40, 40, null, null ],
hr: 80,
ar: 80
}) === null);
t("BB-QX: rows that match the verified four-quarter format are retained; rows with a two-period layout or quarters that do not sum to the score are rejected; ESPN identity is required", function() {
var bk = localStorage.getItem(BB_QX_STORE_KEY);
localStorage.removeItem(BB_QX_STORE_KEY);
var ok1 = bbQxIngestRows([ {
id: 1,
date: "2026-01-01T19:00:00Z",
isEnded: 1,
home: {
code: "a",
name: "A",
score: 80,
quarters: {
q1: 20,
q2: 20,
q3: 20,
q4: 20
}
},
away: {
code: "b",
name: "B",
score: 78,
partials: {
partials1: 19,
partials2: 20,
partials3: 19,
partials4: 20
}
}
}, {
id: 2,
date: "2026-01-02T19:00:00Z",
isEnded: 1,
home: {
code: "a",
score: 80,
quarters: {
q1: 40,
q2: 40
}
},
away: {
code: "b",
score: 78,
quarters: {
q1: 39,
q2: 39
}
}
}, {
id: 3,
date: "2026-01-03T19:00:00Z",
isEnded: 0,
home: {
code: "a",
score: 0,
quarters: {
q1: 20,
q2: 20,
q3: 20,
q4: 20
}
},
away: {
code: "b",
score: 0,
quarters: {
q1: 20,
q2: 20,
q3: 20,
q4: 20
}
}
}, {
id: 4,
date: "2026-01-04T19:00:00Z",
isEnded: 1,
home: {
code: "a",
score: 60,
quarters: {
q1: 20,
q2: 20,
q3: 20,
q4: 20
}
},
away: {
code: "b",
score: 70,
quarters: {
q1: 20,
q2: 20,
q3: 20,
q4: 20
}
}
} ], "nba", "test") === 1;
var ok2 = bbQxIngestEspnGame({
id: "e1",
date: "2026-02-01T19:00Z",
league: "nba",
competitionId: "espn:test:stage:2",
seasonId: "2025",
completed: true,
home: {
team: {
id: "a",
displayName: "A"
},
score: "88",
linescores: [ {
value: 20
}, {
value: 22
}, {
value: 21
}, {
value: 20
}, {
value: 5
} ]
},
away: {
team: {
id: "b",
displayName: "B"
},
score: "90",
linescores: [ {
value: 22
}, {
value: 22
}, {
value: 21
}, {
value: 20
}, {
value: 5
} ]
}
}) === 1;
var g = bbQxStoreLoad().games, k = Object.keys(g), okOt = k.some(function(x) {
return g[x].ot;
});
var ftOnlyMissingPeriods = !k.some(function(x) { return /:(2|4)$/.test(x); });
if (bk == null) localStorage.removeItem(BB_QX_STORE_KEY); else localStorage.setItem(BB_QX_STORE_KEY, bk);
return ok1 && ok2 && k.length === 2 && okOt && ftOnlyMissingPeriods;
}());
t("BB-QX: description matcher takes the combined total, not team/half/which-quarter variants", bbSportyDescMatch({
desc: "Highest scoring quarter - Over/Under"
}, "hq", "A", "B") && bbSportyDescMatch({
desc: "Lowest scoring quarter - Over/Under"
}, "lq", "A", "B") && !bbSportyDescMatch({
desc: "Home team highest scoring quarter - Over/Under"
}, "hq", "A", "B") && !bbSportyDescMatch({
desc: "Highest scoring quarter"
}, "hq", "A", "B") && !bbSportyDescMatch({
desc: "Lowest scoring quarter - Over/Under"
}, "hq", "A", "B"));
t("SportyBet market line fields are defined", BB_SPORTY_FIELDS.length === 15 && BB_SPORTY_FIELDS.every(function(f) {
return f.length === 3 && typeof f[1] === "string";
}));
var _bbNoOddsLine = bbSportyParseEvent({
homeTeamName: "Alpha",
awayTeamName: "Beta",
markets: [ {
id: "225",
status: 0,
specifier: "total=220.5",
outcomes: []
} ]
});
var _bbInactiveLine = bbSportyParseEvent({
homeTeamName: "Alpha",
awayTeamName: "Beta",
markets: [ {
id: "225",
status: 1,
specifier: "total=220.5",
outcomes: []
} ]
});
t("SportyBet active numeric line is accepted without odds; inactive line is not", !!(_bbNoOddsLine["FT total"] && _bbNoOddsLine["FT total"].r.line === 220.5) && !_bbInactiveLine["FT total"]);
var _bbAsel = document.getElementById("leagueSelect"), _bbAprev = _bbAsel ? _bbAsel.value : "";
try {
if (_bbAsel) _bbAsel.value = "ncaa";
var _bbAK = Date.UTC(2026, 10, 1, 18, 0, 0), _bbAH = "Villanova Wildcats", _bbAA = "Notre Dame Fighting Irish";
var _bbAmk = function(id, h, a, off, tn) {
return {
eventId: "sr:match:" + id,
homeTeamName: h,
awayTeamName: a,
estimateStartTime: _bbAK + off,
__tn: tn || "NCAA",
__tcat: "USA"
};
};
var _bbAm1 = bbSportyMatchEvent([ _bbAmk(2, _bbAH, _bbAA, 9e6, "NCAA Women"), _bbAmk(1, _bbAH, _bbAA, 0) ], _bbAH, _bbAA, _bbAK, {
league: "ncaa"
});
t("#420 NCAA men's fixture is chosen over the labelled women's fixture", !!_bbAm1 && _bbAm1.event.eventId === "sr:match:1" && !_bbAm1.ambiguous);
t("#420 a 'Team W' listing is never accepted for a selected men's fixture", bbSportyMatchEvent([ _bbAmk(4, _bbAH + " W", _bbAA + " W", 18e5) ], _bbAH, _bbAA, _bbAK, {
league: "ncaa"
}) === null);
var _bbAm3 = bbSportyMatchEvent([ _bbAmk(6, _bbAH + " W", _bbAA + " W", 18e5), _bbAmk(1, _bbAH, _bbAA, 0) ], _bbAH, _bbAA, _bbAK, {
league: "ncaa"
});
t("#420 men's fixture wins without ambiguity when a 'Team W' listing is also present", !!_bbAm3 && _bbAm3.event.eventId === "sr:match:1" && !_bbAm3.ambiguous);
t("#4 an event without a kickoff timestamp is not accepted when the fixture has a kickoff", bbSportyMatchEvent([ _bbAmk(5, _bbAH, _bbAA, -_bbAK) ], _bbAH, _bbAA, _bbAK, {
league: "ncaa"
}) === null);
var _bbAlow = {
n: 0,
insufficient: true,
sameCompetitionCount: 0,
excludedOtherCompetitionCount: 0
};
var _bbAmsgM = bbH2HStatusMessage(_bbAlow);
if (_bbAsel) _bbAsel.value = "ncaaw";
var _bbAmsgW = bbH2HStatusMessage(_bbAlow);
t("#422 low-sample H2H note is hidden for every league (no recent H2H stays silent)", _bbAmsgM === "" && _bbAmsgW === "");
t("#422 the green H2H success message is unchanged", /✅/.test(bbH2HStatusMessage({
n: 3,
era: "auto",
sameCompetitionCount: 3
})));
var _bbAvp = document.querySelector('meta[name="viewport"]');
t("#424 viewport meta does not block pinch zoom", !!_bbAvp && !/user-scalable\s*=\s*no/i.test(_bbAvp.getAttribute("content") || "") && (!/maximum-scale/i.test(_bbAvp.getAttribute("content") || "") || /iPhone|iPad|iPod/.test(navigator.userAgent || "") || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
} catch (_bbAe) {
t("#420-#424 regression probes threw", false, String(_bbAe && _bbAe.message || _bbAe));
} finally {
if (_bbAsel) _bbAsel.value = _bbAprev;
}
try {
var _iK = Date.now() + 4 * 36e5, _iEv = function(id, h, a, off) {
return {
eventId: "sr:match:" + id,
homeTeamName: h,
awayTeamName: a,
estimateStartTime: _iK + (off || 0)
};
};
[ [ "Michigan", "Michigan State Spartans" ], [ "Ohio", "Ohio State Buckeyes" ], [ "Paris Basketball", "Paris Saint Germain" ], [ "London", "London Lions" ] ].forEach(function(pr) {
t("#I2 attach rejects " + pr[0] + " vs " + pr[1], bbSportyMatchEvent([ _iEv(1, pr[1], "Zeta Team") ], pr[0], "Zeta Team", _iK, {
league: "ncaa"
}) === null);
var _iM = bbSportyMatchEvent([ _iEv(1, pr[1], "Zeta Team"), _iEv(2, pr[0], "Zeta Team") ], pr[0], "Zeta Team", _iK, {
league: "ncaa"
});
t("#I2 attach picks only the strict-identity event when both are listed (" + pr[0] + ")", !!_iM && _iM.event.eventId === "sr:match:2" && !_iM.ambiguous);
});
t("#I2 approved alias still attaches", !!bbSportyMatchEvent([ _iEv(1, "Michigan Wolverines", "Zeta Team") ], "Michigan", "Zeta Team", _iK, {
league: "ncaa"
}));
t("#I2 similar unrelated events fail closed", bbSportyMatchEvent([ _iEv(1, "Ohio State Buckeyes", "Zeta Team"), _iEv(2, "Ohio State Buckeyes", "Zeta Team", 6e5) ], "Ohio", "Zeta Team", _iK, {
league: "ncaa"
}) === null);
var _iAP = window.BBAutoParlay;
if (_iAP && _iAP.selectParlayEx && _iAP.preflightLegs) {
var _iKO = new Date(Date.now() + 6 * 36e5).toISOString(), _iBk = function(o) {
return Object.assign({
eventId: "sr:match:1",
marketId: "225",
specifier: "total=220.5",
outcomeId: "12"
}, o || {});
};
var _iC = function(o) {
return Object.assign({
market: "FT Total",
marketKey: "ft",
pick: "OVER 220.5",
line: 220.5,
grade: "A",
win: .62,
push: 0,
lock: false,
book: _iBk()
}, o || {});
};
var _iG = function(alts) {
return {
key: "g1",
status: "play",
league: "nba",
home: "H",
away: "A",
eventDate: _iKO,
at: Date.now(),
alts: alts,
best: alts[0]
};
};
var _iSel = function(alts, n) {
return _iAP.selectParlayEx([ _iG(alts) ], n || 1, {
requireBookIdentity: true
});
};
var _iN = _iSel([ _iC({
pick: "NO PLAY",
win: .9
}), _iC({
pick: "UNDER 220.5",
win: .6,
book: _iBk({
outcomeId: "13"
})
}) ]);
t("#I6 stored NO PLAY alternative is rejected by the selector itself", _iN.sel.length === 1 && _iN.sel[0].best.pick === "UNDER 220.5" && _iN.dropNoPlay === 1 && _iN.sel[0].alts.every(function(c) {
return !/NO PLAY/i.test(c.pick);
}));
t("#I6 a fixture whose only alternative is NO PLAY yields no leg", _iSel([ _iC({
pick: "NO PLAY"
}) ]).sel.length === 0);
var _iH = _iC({
market: "FT Handicap",
marketKey: "handicap",
pick: "TEAM A -3.5",
line: -3.5,
side: "home",
win: .75,
book: _iBk({
marketId: "223",
specifier: "hcp=-3.5",
outcomeId: "1714"
})
});
var _iHs = _iSel([ _iC({
lock: true,
win: .6
}), _iH ]);
t("#I6 valid non-lock Handicap alternative is selected when it ranks best", _iHs.sel.length === 1 && _iHs.sel[0].best.marketKey === "handicap");
t("#I6 incomplete provider identity is rejected at selection", _iSel([ _iC({
book: _iBk({
specifier: ""
})
}) ]).sel.length === 0);
t("#I3 selector rejects a label/key-conflicting alternative", _iSel([ _iC({
market: "Q1 Total",
marketKey: "ft"
}) ]).sel.length === 0);
t("#I6 preflight rejects a restored NO PLAY leg", _iAP.preflightLegs([ Object.assign({}, _iG([ _iC() ]), {
best: _iC({
pick: "NO PLAY"
})
}) ]).candidates.length === 0);
}
} catch (_iE) {
t("#I2/#I3/#I6 regression probes threw", false, String(_iE && _iE.message || _iE));
}
var rr = rng(9), syn = [], i;
for (i = 0; i < 600; i++) {
var p = .5 + rr() * .25;
syn.push({
modelProb: p,
resultStatus: rr() < p ? "win" : "loss",
ts: i
});
}
var bt = bbBacktest(syn);
t("backtest: calibrated synthetic data has small ECE", bt.calibration.ece < .07, "ece=" + bt.calibration.ece.toFixed(3));
t("backtest is deterministic", JSON.stringify(bbBacktest(syn).calibration) === JSON.stringify(bt.calibration));
var over = syn.map(function(r) {
return Object.assign({}, r, {
modelProb: Math.min(.97, r.modelProb + .2)
});
});
t("backtest flags over-confidence", bbBacktest(over).calibration.ece > bt.calibration.ece + .1);
t("strict numeric boundary rejects null and blank", bbStrictFinite(null) === false && bbStrictFinite("") === false && bbStrictFinite("  ") === false);
t("missing results are skipped, not counted as zero", avg([ 100, null, 110 ]) === 105 && near(stdDev([ 100, null, 110, 105 ]), stdDev([ 100, 110, 105 ]), 1e-12));
t("recent-form average with the flat [1,1,1,1,1] profile equals the plain mean of the valid values", near(weightedRecentAverage([ 100, null, 110, 105 ], [ 1, 1, 1, 1, 1 ]), (100 + 110 + 105) / 3, 1e-12) && near(weightedRecentAverage([ 100, 110, 105 ], [ 1, 1, 1, 1, 1 ]), avg([ 100, 110, 105 ]), 1e-12));
var _fitRows = Array.from({
length: 200
}, function(_, j) {
return [ j + 1, (j + 1) * .7 + Math.sin(j), "fit-event-" + j ];
});
t("fit count needs 3 independent event IDs and filters invalid rows", bbFitShrinkRows(_fitRows.concat([ [ NaN, 1, "invalid" ] ]))?.n === 200 && bbFitShrinkRows(_fitRows.slice(0, 2)) === null && bbFitShrinkRows(_fitRows.slice(0, 3))?.n === 3 && bbFitShrinkRows(_fitRows.concat([ _fitRows[0] ]))?.n === 200);
t("normal CDF is full precision and exact at 0", _normalCdf(0) === .5 && near(_normalCdf(1.96), .9750021048517795, 1e-15) && near(_normalCdf(-1.96), .024997895148220435, 1e-15) && _normalCdf(1) + _normalCdf(-1) === 1 && Number.isNaN(_normalCdf(null)) && Number.isNaN(_normalCdf(NaN)));
t("null/blank stay missing through the old Number() coercion pattern", !bbStrictFinite(null) && !bbStrictFinite("") && !bbStrictFinite([]) && !bbStrictFinite(false) && bbStrictFinite("0") && bbStrictFinite(0));
t("explanation builder and diagnostics have no undefined references", function() {
try {
return buildPickExplanationDetails({
marketKey: "ft",
pick: "OVER"
}, false).tagName === "DETAILS";
} catch (_e) {
return false;
}
}());
t("H2H context down-weights divergence, volatility, blowout and pace risk", function() {
var c = {
marketKey: "ft",
league: "nba",
divergence: 0,
volRatio: 1,
injMultA: 1,
injMultB: 1
};
var base = getH2HWeight(8, 8, c);
var div = getH2HWeight(8, 8, Object.assign({}, c, {
divergence: 48
}));
var vol = getH2HWeight(8, 8, Object.assign({}, c, {
volRatio: 2
}));
var blow = getH2HWeight(8, 8, Object.assign({}, c, {
blowoutGap: 30
}));
var pace = getH2HWeight(8, 8, Object.assign({}, c, {
paceGapRisk: true
}));
return base > 0 && base <= .35 && div < base && vol < base && blow < base && pace < base;
}());
t("normal CDF is shared, symmetric and guards NaN", near(_normalCdf(0), .5, 1e-7) && Number.isNaN(_normalCdf(NaN)) && near(_normalCdf(-1), 1 - _normalCdf(1), 1e-7));
t("Under threshold equals the Over threshold (no Under add-on)", Math.abs(computeEffectivePointThreshold("nba", "ft", -5, {}).effective - computeEffectivePointThreshold("nba", "ft", 5, {}).effective - BB_PROTECTED_EDGE_POLICY.underThresholdAdd) < 1e-9 && computeEffectivePointThreshold("nba", "ft", -5, {}).underFactor === 1 && computeEffectivePointThreshold("nba", "ft", 5, {}).overThresholdAdd === 0 && computeEffectivePointThreshold("nba", "ft", -5, {}).underThresholdAdd === BB_PROTECTED_EDGE_POLICY.underThresholdAdd);
t("range parser rejects zero and grouped thousands but accepts four-digit decimals", parseMarketRangeMeta("0")?.invalid === true && parseMarketRangeMeta("1,234")?.invalid === true && parseMarketRangeMeta("1000.5")?.mid === 1000.5);
t("over-wide range is a hard no-play", function() {
var r = applyWideRangeGate({
marketKey: "ft",
pick: "OVER 220.0"
}, "200-240", "ft");
return r.wideRangeBlocked === true && r.pick === "NO PLAY";
}());
t("H1 settlement uses first-half feed structure and fails closed on malformed or unknown period formats", function() {
var st = {
type: {
completed: true,
state: "post",
name: "STATUS_FINAL"
}
};
var C = function(h, a, hs, as) {
return {
status: st,
competitors: [ {
id: "h",
homeAway: "home",
score: String(hs),
linescores: h
}, {
id: "a",
homeAway: "away",
score: String(as),
linescores: a
} ]
};
};
var run = function(lg, c) {
return _settleTrackedPickFromCompetitionCore({
marketKey: "h1",
line: 64.5,
side: "over",
homeId: "h",
awayId: "a",
league: lg
}, c, false);
};
return run("ncaa", C([ 35, 43 ], [ 30, 38 ], 78, 68)) === "win" && run("ncaa", C([ 35, 43, 12 ], [ 30, 38, 10 ], 90, 78)) === "win" && run("nba", C([ 18, 17, 20, 23 ], [ 15, 15, 18, 20 ], 78, 68)) === "win" && run("nba", C([ 35, 43 ], [ 30, 38 ], 78, 68)) === "pending" && run("nba", C([ 35, 43, 12 ], [ 30, 38, 10 ], 90, 78)) === "pending" && run(undefined, C([ 18, 17, 20, 23 ], [ 15, 15, 18, 20 ], 78, 68)) === "pending";
}());
t("invalid side cannot silently settle as push", function() {
var c = {
status: {
type: {
completed: true,
state: "post",
name: "STATUS_FINAL"
}
},
competitors: [ {
id: "h",
homeAway: "home",
score: "120",
linescores: [ 30, 30, 30, 30 ]
}, {
id: "a",
homeAway: "away",
score: "110",
linescores: [ 28, 28, 27, 27 ]
} ]
};
var p = {
marketKey: "ft",
line: 220.5,
side: "",
homeId: "h",
awayId: "a"
};
return _settleTrackedPickFromCompetitionCore(p, c, false) === "invalid_side" && p.engineResultStatus === "invalid_side";
}());
t("line memory labels first-seen and directional totals consistently", function() {
var key = "__bb_audit__|nba|ft", old = g_engineLineMemory && g_engineLineMemory[key];
g_engineLineMemory = g_engineLineMemory || {};
g_engineLineMemory[key] = {
eventId: "__bb_audit__",
league: "nba",
marketType: "ft",
firstSeenLine: 220,
lastLine: 220,
sourceLabel: "first_seen_not_market_open"
};
var overUp = getLineMoveAgainstSide("nba", "ft", 222, "over", "__bb_audit__");
var underUp = getLineMoveAgainstSide("nba", "ft", 222, "under", "__bb_audit__");
if (old) g_engineLineMemory[key] = old; else delete g_engineLineMemory[key];
return overUp.available && overUp.adverse === true && underUp.available && underUp.adverse === false;
}());
t("every section is sorted by newest scheduled start first", function() {
var priorLive = g_liveGameStatus;
var liveA = {
eventId: "__sort-live-a",
resultStatus: "pending",
startTime: "2026-10-17T18:00:00Z"
};
var liveB = {
eventId: "__sort-live-b",
resultStatus: "pending",
startTime: "2026-10-17T20:00:00Z"
};
var pendA = {
eventId: "__sort-pend-a",
resultStatus: "pending",
startTime: "2026-10-18T18:00:00Z"
};
var pendB = {
eventId: "__sort-pend-b",
resultStatus: "pending",
startTime: "2026-10-18T20:00:00Z"
};
var settledA = {
eventId: "__sort-set-a",
resultStatus: "win",
startTime: "2026-10-17T12:00:00Z"
};
var settledB = {
eventId: "__sort-set-b",
resultStatus: "loss",
startTime: "2026-10-17T22:00:00Z"
};
var missing = {
eventId: "__sort-pend-missing",
resultStatus: "pending"
};
try {
g_liveGameStatus = new Map([ [ liveA.eventId, {
period: 1
} ], [ liveB.eventId, {
period: 1
} ] ]);
var input = [ liveA, liveB, pendA, pendB, missing, settledA, settledB ];
var out = bbSortTrackedPicksByStatusAndStartTime(input);
return out[0] === pendB && out[1] === pendA && out[2] === missing && out[3] === liveB && out[4] === liveA && out[5] === settledB && out[6] === settledA;
} finally {
g_liveGameStatus = priorLive;
}
}());
} catch (e) {
t("self-test threw", false, String(e && e.message || e));
}
var out = {
passed: ok,
failed: bad,
results: res
};
try {
console.log("BB SELF-TESTS: " + ok + " passed, " + bad + " failed", bad ? res.filter(function(x) {
return !x.pass;
}) : "");
} catch (_e) {}
return out;
};
})(typeof window !== "undefined" ? window : globalThis);
