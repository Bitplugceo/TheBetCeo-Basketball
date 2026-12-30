/* PART of index.html. */
/* LOCKED INPUT srBuildH2H: owner order, do not change. */
function srBuildH2H(teamACode, teamBCode, allGames, league) {
const tA = String(teamACode || ""), tB = String(teamBCode || "");
if (!tA || !tB || tA === tB) { /* a team does not meet itself */
const empty = [];
try {
const coverage = window.__bbSrH2HExtra;
Object.defineProperty(empty, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
Object.defineProperty(empty, "bbFailedSeasons", {
value: (coverage && coverage.failedSeasons || []).slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(empty, "bbFailedRequests", {
value: (coverage && coverage.failedRequests || []).concat([ "team identity unresolved" ]),
enumerable: false,
configurable: true
});
Object.defineProperty(empty, "bbTeamCoverage", {
value: Object.assign({}, coverage && coverage.teamCoverage || {}),
enumerable: false,
configurable: true
});
} catch (_emptyMeta) {}
return empty;
}
let _pool = (allGames || []).filter(g => g && g.home && g.away);
try {
const _ex = window.__bbSrH2HExtra;
if (_ex && String(_ex.A) === tA && String(_ex.B) === tB) {
const _seen = new Set(_pool.map(g => String(g.id)));
(_ex.games || []).filter(g => g && g.home && g.away).forEach(g => {
if (!_seen.has(String(g.id))) _pool.push(g);
});
}
} catch (_exE) {}
let _srFeedIds = [];
try {
const _srK = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
_srFeedIds = ((SR_LEAGUES[_srK] || {}).ut || []).map(function(u) {
return "sportradar:ut:" + String(u);
});
} catch (_srE) {}
const _srSelectedIds = bbH2HSelectedCompetitionIds(league || "", null, _srFeedIds);
const _diag = {
A: tA,
B: tB,
pair: 0,
kept: 0,
conflict: 0,
unverified: 0
};
const _res = _pool.filter(g => g.isEnded && new Set([ g.home.code, g.away.code ]).has(tA) && new Set([ g.home.code, g.away.code ]).has(tB)).map(g => {
const homeIsA = g.home.code === tA, sA = homeIsA ? g.home : g.away, sB = homeIsA ? g.away : g.home;
const _rA = bbH2HRegScore(sA, Number(sA.score), g.overtime === true), _rB = bbH2HRegScore(sB, Number(sB.score), g.overtime === true);
_diag.pair++;
if (_rA.conflict || _rB.conflict) _diag.conflict++; else if (!(_rA.verified && _rB.verified)) _diag.unverified++;
const _finalA = Number(sA.score), _finalB = Number(sB.score);
const _h2hPeriods = getLeagueRegulationPeriods(league);
const _halves = _h2hPeriods === 2;
const _h1Of = sd => {
if (_h2hPeriods !== 2 && _h2hPeriods !== 4) return null;
if (!_halves) return bbQuarterH1(sd);
const q = sd && (sd.quarters || sd.partials);
const v = q ? Number(q.q1 ?? q.partials1) : NaN;
return Number.isFinite(v) && v >= 0 ? v : null;
};
const _h2Of = sd => {
if (!_halves) return null;
const q = sd && (sd.quarters || sd.partials);
const v = q ? Number(q.q2 ?? q.partials2) : NaN;
return Number.isFinite(v) && v >= 0 ? v : null;
};
const h1A = _h1Of(sA), h1B = _h1Of(sB), h2A = _h2Of(sA), h2B = _h2Of(sB);
const _srActualId = bbH2HEventCompetitionId(g);
return {
id: g.id,
eventId: g.id,
competition: league,
league: league,
competitionName: league,
competitionClass: "domestic",
provider: "sportradar",
competitionId: _srActualId,
competitionScoped: bbH2HVerifyEventCompetition(_srActualId, _srSelectedIds).verified,
date: g.date,
teamAId: tA,
teamBId: tB,
scoreA: _rA.verified ? _rA.v : NaN,
scoreB: _rB.verified ? _rB.v : NaN,
regUnverified: !(_rA.verified && _rB.verified),
regulationScoreA: _rA.verified ? _rA.v : null,
regulationScoreB: _rB.verified ? _rB.v : null,
regulationScoreVerified: _rA.verified === true && _rB.verified === true,
overtime: _rA.verified && _rB.verified ? _finalA > _rA.v || _finalB > _rB.v : null,
h1A: _rA.verified && _rB.verified && h1A != null ? h1A : NaN,
h1B: _rA.verified && _rB.verified && h1B != null ? h1B : NaN,
h2A: _rA.verified && _rB.verified && h2A != null ? h2A : NaN,
h2B: _rA.verified && _rB.verified && h2B != null ? h2B : NaN,
qA: _rA.verified && _rB.verified && _h2hPeriods === 4 ? bbQuartersOf(sA) : null,
qB: _rA.verified && _rB.verified && _h2hPeriods === 4 ? bbQuartersOf(sB) : null
};
}).filter(g => g.regulationScoreVerified === true && Number.isFinite(g.scoreA) && Number.isFinite(g.scoreB) && g.scoreA > 0 && g.scoreB > 0).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
_diag.kept = _res.length;
const result = bbH2HAttachSelectedIds(_res, _srSelectedIds);
try {
const _cov = window.__bbSrH2HExtra, coverage = _cov && String(_cov.A) === tA && String(_cov.B) === tB ? _cov : null;
if (coverage && coverage.incomplete || bbMeetingFailed(_pool, tA, tB)) {
Object.defineProperty(result, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
Object.defineProperty(result, "bbFailedSeasons", {
value: (coverage && coverage.failedSeasons || []).slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(result, "bbFailedRequests", {
value: (coverage && coverage.failedRequests || []).slice(),
enumerable: false,
configurable: true
});
Object.defineProperty(result, "bbTeamCoverage", {
value: Object.assign({}, coverage && coverage.teamCoverage || {}),
enumerable: false,
configurable: true
});
}
} catch (_coverageFlag) {}
return result;
}
/* END LOCKED INPUT */
var _srFormPrefetch = { key: "", at: 0 };
/* LOCKED INPUT srPrefetchFormForEvents: owner order, do not change. */
async function srPrefetchFormForEvents(events, league) {
try {
const key = String(league || "") + ":" + (events || []).map(g => g && g.id).join(",");
if (!key || (_srFormPrefetch.key === key && Date.now() - _srFormPrefetch.at < 6e5)) return;
_srFormPrefetch.key = key;
_srFormPrefetch.at = Date.now();
const seen = new Set;
const list = [];
(events || []).forEach(g => {
if (!g || !g.home || !g.away) return;
const ts = Date.parse(g.date || "");
const until = Number.isFinite(ts) && ts > Date.now() ? ts + 126e5 : 0;
const h = String(g.home.code || ""), a = String(g.away.code || "");
if (h && !seen.has(h)) { seen.add(h); list.push({ id: h, until: until }); }
if (a && !seen.has(a)) { seen.add(a); list.push({ id: a, until: until }); }
});
for (let i = 0; i < list.length; i++) {
try { await srGet("stats_team_lastx/" + list[i].id + "/5", 36e5, list[i].until); } catch (_e) {}
await new Promise(r => setTimeout(r, 400));
}
const _vs = (events || []).slice(0, 12);
for (let i = 0; i < _vs.length; i++) {
const g = _vs[i];
if (!g || !g.home || !g.away) continue;
const ts = Date.parse(g.date || "");
const until = Number.isFinite(ts) && ts > Date.now() ? ts + 126e5 : 0;
try { await srGet("stats_team_versus/" + String(g.home.code || "") + "/" + String(g.away.code || ""), 36e5, until); } catch (_e) {}
await new Promise(r => setTimeout(r, 400));
}
} catch (_e) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT loadFixturesSportradar: owner order, do not change. */
async function loadFixturesSportradar(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
try {
const games = await srSeasonMatches(league, "", {
minValidRows: 1,
maxSeasons: 2
});
if (myToken !== _fixtureLoadToken) return;
const _srInc = !!games.bbIncomplete;
const events = games.filter(g => !g.isEnded && !g.isStarted && g.date && bbIsFutureFixtureDate(g.date) && getLocalDateKeyFromISO(g.date) === targetLocalKey).sort((a, b) => new Date(a.date) - new Date(b.date));
if (!events.length) {
const next = games.filter(g => !g.isEnded && g.date && Date.parse(g.date) > Date.now()).sort((a, b) => new Date(a.date) - new Date(b.date))[0];
if (_srInc && !games.length) {
sel.innerHTML = '<option value="">Unable to load matches — some season feeds failed; retry</option>';
return;
}
sel.innerHTML = '<option value="">' + (_srInc ? "No upcoming matches; the list may be incomplete (feed failures) " : "No upcoming matches") + (next ? "(next: " + new Date(next.date).toLocaleDateString() + ")" : "") + "</option>";
return;
}
if (_srInc) {
try {
logDebug("loadFixturesSportradar partial season load", {
failedSeasons: (games.bbFailedSeasons || []).join(",")
});
} catch (_lg) {}
}
sel.innerHTML = '<option value="">— Select match —</option>';
events.forEach(g => {
const opt = document.createElement("option");
opt.value = g.id;
opt.textContent = formatFixtureTime(g.date) + " — " + g.home.name + " vs " + g.away.name;
opt.dataset.home = g.home.name;
opt.dataset.away = g.away.name;
opt.dataset.homeId = g.home.code;
opt.dataset.awayId = g.away.code;
opt.dataset.eventDate = g.date;
opt.dataset.eventTimestamp = String(Math.round(Date.parse(g.date) / 1e3));
opt.dataset.srMatchId = g.srMatchId;
opt.dataset.source = "sportradar";
opt.dataset.sourceProvider = "sportradar";
opt.dataset.competitionId = g.utid != null ? "sportradar:ut:" + String(g.utid) : "";
opt.dataset.seasonId = g.seasonId != null ? String(g.seasonId) : "";
bbApplyFixtureVenueMeta(opt, g);
sel.appendChild(opt);
});
srPrefetchFormForEvents(events, league);
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesSportradar failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
