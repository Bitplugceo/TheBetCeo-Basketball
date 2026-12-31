/* PART of index.html. */
function buildKblH2H(teamACode, teamBCode, allGames, league) {
const tA = String(teamACode || "");
const tB = String(teamBCode || "");
if (!tA || !tB || tA === tB) return [];
const _kblFeedIds = [ "kbl:domestic-regular" ];
const _kblSelectedIds = bbH2HSelectedCompetitionIds(league || "korea_kbl", null, _kblFeedIds);
const _kblOut = (allGames || []).filter(g => g && !(Date.parse(g.date || "") > Date.now())).filter(g => !bbH2HHasInvalidSettlementStatus(g) && (kblGameIsPlayed(g) || String(g?.status || "").toLowerCase() === "result")).filter(g => {
const codes = new Set([ String(g?.home?.code || ""), String(g?.away?.code || "") ]);
return codes.has(tA) && codes.has(tB);
}).filter(g => typeof isGameOnOrAfter2022 === "function" ? isGameOnOrAfter2022(g?.date || g?.gameDate) : true).map(g => {
const hc = String(g?.home?.code || "");
const homeIsA = hc === tA;
const sideA = homeIsA ? g.home : g.away;
const sideB = homeIsA ? g.away : g.home;
const _kblActualId = bbH2HEventCompetitionId(g);
const _kblScopeVerified = !_kblActualId && String(g.provider || "").toLowerCase() === "kbl" && g.feedScopeVerified === true && g.feedScopeProvider === "kbl-official-domestic-regular" && g.feedScopeKey === "kbl:domestic-regular" && [ "R", "P", "PO", "PS" ].includes(String(g.seasonCategory || "").toUpperCase());
const _kblRegA = bbH2HRegScore(sideA, Number(sideA?.score), g.overtime === true);
const _kblRegB = bbH2HRegScore(sideB, Number(sideB?.score), g.overtime === true);
return {
id: String(g.id || ""),
eventId: String(g.id || ""),
competition: "korea_kbl",
league: "korea_kbl",
competitionName: "korea_kbl",
competitionClass: "domestic",
competitionId: _kblActualId,
competitionScoped: _kblActualId ? bbH2HVerifyEventCompetition(_kblActualId, _kblSelectedIds).verified : _kblScopeVerified,
provider: "kbl",
seasonCategory: String(g.seasonCategory || "").toUpperCase(),
feedScopeVerified: _kblScopeVerified,
feedScopeProvider: _kblScopeVerified ? "kbl-official-domestic-regular" : "",
feedScopeKey: _kblScopeVerified ? "kbl:domestic-regular" : "",
date: g.date || g.gameDate || "",
teamAId: tA,
teamBId: tB,
scoreA: _kblRegA.verified ? _kblRegA.v : NaN,
scoreB: _kblRegB.verified ? _kblRegB.v : NaN,
regulationScoreA: Number.isInteger(_kblRegA.v) ? _kblRegA.v : null,
regulationScoreB: Number.isInteger(_kblRegB.v) ? _kblRegB.v : null,
regulationScoreVerified: _kblRegA.verified === true && _kblRegB.verified === true,
overtime: _kblRegA.verified === true && _kblRegB.verified === true ? Number(sideA?.score) > _kblRegA.v || Number(sideB?.score) > _kblRegB.v : null,
h1A: _kblRegA.verified && _kblRegB.verified ? bbQuarterH1(sideA) ?? NaN : NaN,
h1B: _kblRegA.verified && _kblRegB.verified ? bbQuarterH1(sideB) ?? NaN : NaN,
qA: _kblRegA.verified && _kblRegB.verified ? bbQuartersOf(sideA) : null,
qB: _kblRegA.verified && _kblRegB.verified ? bbQuartersOf(sideB) : null
};
}).filter(g => g.regulationScoreVerified === true && Number.isFinite(g.scoreA) && Number.isFinite(g.scoreB) && g.scoreA > 0 && g.scoreB > 0 && (bbH2HVerifyEventCompetition(g.competitionId, _kblSelectedIds).verified || g.feedScopeVerified === true)).sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
const _kblRes = bbH2HAttachSelectedIds(_kblOut, _kblSelectedIds);
/* Design: a meeting whose quarters could not be asked for is a gap in the list, not a game that was never played */
if (bbMeetingFailed(allGames, tA, tB)) Object.defineProperty(_kblRes, "bbIncomplete", { value: true, enumerable: false, configurable: true });
return _kblRes;
}
function bbMeetingFailed(games, a, b) {
return (games || []).some(g => g && g.detailFailed === true && Date.parse(g.date || g.gameDate || "") >= bbLast5H2HFromMs() && [ g.home && g.home.code, g.away && g.away.code ].map(String).sort().join() === [ a, b ].map(String).sort().join());
}
function resolveKblTeamCode(nameOrCode, clubs, allGames) {
const raw = String(nameOrCode || "").trim();
if (!raw) return null;
const upper = raw.toUpperCase();
const norm = raw.toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, "");
const entries = new Map;
const add = (code, names) => {
if (!code) return;
const k = String(code);
if (!entries.has(k)) entries.set(k, new Set);
(names || []).filter(Boolean).forEach(n => entries.get(k).add(String(n)));
};
(clubs || []).forEach(c => add(c.code, [ c.code, c.name, c.nameEn, c.nameFullEn, c.nameFull, c.nameKo ]));
(allGames || []).forEach(g => [ g.home, g.away ].forEach(t => {
if (t) add(t.code, [ t.code, t.name, t.shortName ]);
}));
const exactCode = Array.from(entries.keys()).filter(code => code.toUpperCase() === upper);
if (exactCode.length === 1) return exactCode[0];
const exact = Array.from(entries.entries()).filter(([, names]) => Array.from(names).some(v => {
const vn = v.toLowerCase().replace(/[^a-z0-9\uac00-\ud7a3]/g, "");
return vn && vn === norm;
})).map(([code]) => code);
if (exact.length === 1) return exact[0];
if (exact.length > 1) return null;
const ranked = Array.from(entries.entries()).map(([code, names]) => ({
code: code,
score: Math.max(0, ...Array.from(names).map(v => typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, v) ? bbSportyNameScore2(raw, v) : 0))
})).sort((a, b) => b.score - a.score);
return ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) ? ranked[0].code : null;
}
async function findKblGameByEventId(eventId, opts) {
const eid = String(eventId || "");
if (!eid) return null;
const maxAgeMs = opts && bbStrictFinite(opts.maxAgeMs) ? Number(opts.maxAgeMs) : 1e4;
const _rdTodayP = fetchKblTodayList({
maxAgeMs: maxAgeMs
}).then(v => ({
v: v
}), e => ({
e: e
}));
const teamMap = await fetchKblTeamMap();
const _rdToday = await _rdTodayP;
try {
if (_rdToday.e) throw _rdToday.e;
const today = _rdToday.v;
const hit = (today || []).find(g => String(g?.gmkey || "") === eid);
if (hit) {
let norm = kblNormalizeGame(hit, teamMap);
if (kblGameIsLive(hit) || kblGameIsPlayed(hit)) {
const detail = await fetchKblMatchDetail(eid, {
maxAgeMs: maxAgeMs
});
if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
}
return norm;
}
} catch (_e) {}
const _rdDetailP = fetchKblMatchDetail(eid, {
maxAgeMs: maxAgeMs
});
try {
const now = new Date;
const from = new Date(now.getTime());
from.setDate(from.getDate() - 20);
const to = new Date(now.getTime());
to.setDate(to.getDate() + 20);
const rows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
seasonGrade: 1,
maxAgeMs: maxAgeMs
});
const hit = (rows || []).find(g => String(g?.gmkey || "") === eid);
if (hit) {
let norm = kblNormalizeGame(hit, teamMap);
const detail = await _rdDetailP;
if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
return norm;
}
} catch (_e2) {}
try {
const detail = await _rdDetailP;
if (detail && detail.game) {
let norm = kblNormalizeGame(detail.game, teamMap);
return kblApplyDetailScoreStatus(norm, detail);
}
} catch (_e3) {}
return null;
}
/* LOCKED INPUT fetchKblCompetitionForEvent: owner order, do not change. */
async function fetchKblCompetitionForEvent(league, eventId) {
const g = await findKblGameByEventId(eventId, {
maxAgeMs: 1e4
});
return kblGameToEspnCompetition(g);
}
/* END LOCKED INPUT */
async function pollKblLiveForLeague(league, eventIds, signal) {
if (!eventIds || !eventIds.size) return false;
let didChange = false;
const _rdTodayP = fetchKblTodayList({
maxAgeMs: 8e3
}).catch(() => []);
const teamMap = await fetchKblTeamMap();
if (signal && signal.aborted) return false;
let todayRows = await _rdTodayP;
if (signal && signal.aborted) return false;
const todayById = new Map((todayRows || []).map(g => [ String(g?.gmkey || ""), g ]));
for (const eid of eventIds) {
if (signal && signal.aborted) break;
let raw = todayById.get(String(eid)) || null;
let norm = raw ? kblNormalizeGame(raw, teamMap) : null;
if (!norm) {
norm = await findKblGameByEventId(eid, {
maxAgeMs: 8e3
});
} else if (kblGameIsLive(raw) || kblGameIsPlayed(raw)) {
const detail = await fetchKblMatchDetail(eid, {
maxAgeMs: 8e3
});
if (signal && signal.aborted) break;
if (detail) norm = kblApplyDetailScoreStatus(norm, detail);
}
if (signal && signal.aborted) break;
if (!norm) continue;
const comp = kblGameToEspnCompetition(norm);
if (!comp) continue;
const completed = !!comp.status?.type?.completed;
if (completed) {
g_liveGameStatus.delete(String(eid));
didChange = true;
if (typeof settlePendingPicksFromCompetition === "function") {
if (settlePendingPicksFromCompetition(eid, comp, true)) didChange = true;
}
continue;
}
const _liveMeta = isEspnCompetitionLive(comp.status);
bbLiveRemember(eid, comp);
if (_liveMeta.live) {
const period = Number(comp.status?.period || 0);
const clock = _liveMeta.half ? "HALF" : String(comp.status?.displayClock || "");
const statusName = String(comp.status?.type?.name || "");
const competitors = comp.competitors || [];
const homeC = competitors.find(c => c.homeAway === "home");
const awayC = competitors.find(c => c.homeAway === "away");
const homeScore = bbLiveScoreOf(homeC), awayScore = bbLiveScoreOf(awayC);
const existing = g_liveGameStatus.get(String(eid));
if (!existing || existing.period !== period || existing.clock !== clock) {
g_liveGameStatus.set(String(eid), {
period: period,
clock: clock,
statusName: statusName,
league: league,
capturedAt: Date.now(),
clockFrozen: false,
clockSource: "last-play",
homeScore: homeScore,
awayScore: awayScore,
_expiredAt: null
});
didChange = true;
} else {
if (homeScore !== null && existing.homeScore !== homeScore || awayScore !== null && existing.awayScore !== awayScore) {
if (homeScore !== null) existing.homeScore = homeScore;
if (awayScore !== null) existing.awayScore = awayScore;
didChange = true;
}
if (!existing.clockFrozen && clock !== "HALF" && existing.clockSource !== "last-play") {
existing.clockFrozen = true;
didChange = true;
}
}
if (typeof settlePendingPicksFromCompetition === "function" && (_liveMeta.half || Number(period || 0) >= 1)) {
if (settlePendingPicksFromCompetition(eid, comp, false)) didChange = true;
}
} else if (String(comp.status?.type?.state || "") === "pre") {
if (g_liveGameStatus.has(String(eid))) {
g_liveGameStatus.delete(String(eid));
didChange = true;
}
}
}
return didChange;
}
/* LOCKED INPUT loadFixturesKbl: owner order, do not change. */
async function loadFixturesKbl(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
try {
if (myToken !== _fixtureLoadToken) return;
const teamMap = await fetchKblTeamMap();
if (myToken !== _fixtureLoadToken) return;
let rows = [];
const todayKey = getLocalDateKey(0);
if (targetLocalKey === todayKey) {
try {
rows = await fetchKblTodayList({
maxAgeMs: 60 * 1e3
});
} catch (_eToday) {
rows = [];
}
}
{
let _rangeRows = [];
const y = Number(String(targetLocalKey).slice(0, 4));
const m = Number(String(targetLocalKey).slice(4, 6));
const d = Number(String(targetLocalKey).slice(6, 8));
const center = new Date(y, m - 1, d, 12, 0, 0, 0);
const from = new Date(center.getTime());
from.setDate(from.getDate() - 1);
const to = new Date(center.getTime());
to.setDate(to.getDate() + 1);
try {
_rangeRows = await fetchKblMatchList(kblYmd(from), kblYmd(to), "all", {
seasonGrade: 1,
maxAgeMs: 60 * 1e3
});
} catch (_eRange) {
if (!rows.length) throw _eRange;
_rangeRows = [];
}
rows = Array.isArray(rows) ? rows.slice() : [];
const _far = r => kblTruthy(r?.isEnded) ? 2 : kblTruthy(r?.isStarted) ? 1 : 0, _byK = new Map;
rows.concat(_rangeRows || []).forEach((r, i) => {
const k = String(r?.gmkey || r?.gmKey || "") || "row" + i, was = _byK.get(k);
if (!was || _far(r) > _far(was) || bbH2HHasInvalidSettlementStatus(r) && !bbH2HHasInvalidSettlementStatus(was)) _byK.set(k, r);
});
rows = [ ..._byK.values() ];
}
if (myToken !== _fixtureLoadToken) return;
const events = (rows || []).map(raw => kblNormalizeGame(raw, teamMap)).filter(g => {
if (!g?.date || !bbIsFutureFixtureDate(g.date)) return false;
if (!kblGameIsUpcoming(g) || kblGameIsLive(g)) return false;
if (typeof kblIsDomesticRegular !== "function" || !kblIsDomesticRegular(g)) return false;
if (getLocalDateKeyFromISO(g.date) !== targetLocalKey) return false;
return !!(g.home && g.away && g.home.code && g.away.code && g.home.code !== g.away.code);
}).sort((a, b) => new Date(a.date) - new Date(b.date));
if (!events.length) {
sel.innerHTML = '<option value="">No upcoming matches</option>';
return;
}
sel.innerHTML = '<option value="">— Select match —</option>';
events.forEach(g => {
const homeName = g.home?.name || "Home";
const awayName = g.away?.name || "Away";
const homeId = String(g.home?.code || "");
const awayId = String(g.away?.code || "");
const tipoff = formatFixtureTime(g.date);
const opt = document.createElement("option");
opt.value = String(g.id || g.gmkey || "");
opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
opt.dataset.home = homeName;
opt.dataset.away = awayName;
opt.dataset.homeId = homeId;
opt.dataset.awayId = awayId;
opt.dataset.eventDate = g.date || "";
opt.dataset.eventTimestamp = "";
opt.dataset.source = "korea_kbl";
opt.dataset.sourceProvider = "kbl-official-domestic-regular";
opt.dataset.competitionId = "kbl:domestic-regular";
opt.dataset.seasonCategory = String(g.seasonCategory || "").toUpperCase();
sel.appendChild(opt);
});
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesKbl failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
