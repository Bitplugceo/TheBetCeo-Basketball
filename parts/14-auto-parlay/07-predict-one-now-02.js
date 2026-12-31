/* PART of index.html. Inside , piece 6 of 15. */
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
