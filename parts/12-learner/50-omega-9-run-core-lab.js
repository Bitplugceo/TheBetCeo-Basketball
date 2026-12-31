/* PART of index.html. Inside installBBOmega, piece 9 of 19. */
const compOf = b => {
if (b && String(b.league || "").toLowerCase().includes("ncaa") && b.competitionId) return String(b.competitionId).trim();
const f = b && b.fixtureMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
const v = f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId || b && b.competitionId;
return v == null ? "" : String(v).trim();
};
async function runCoreLab() {
const out = {
leagues: {},
leagueProgress: {}
};
const lgOf = b => norm(b && b.league) || "unknown";
const raw = allRowsRaw().filter(({b: b, m: m}) => Object.prototype.hasOwnProperty.call(SID, String(m.marketKey || "").toLowerCase()) && fin(m.actualValue) && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && m.settledAt && Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")));
const latest = latestPerEventMarket(raw);
const settledByMkt = new Map;
const settledAdd = (mkt, scope, id) => {
const mkKey = String(mkt || "").toLowerCase();
if (!Object.prototype.hasOwnProperty.call(SID, mkKey) || !scope) return;
const byScope = settledByMkt.get(mkKey) || new Map;
settledByMkt.set(mkKey, byScope);
const set = byScope.get(scope) || new Set;
byScope.set(scope, set);
if (id) {
set.add(id);
const all = byScope.get("__all") || new Set;
byScope.set("__all", all);
all.add(id);
}
};
allRowsRaw().forEach(({b: b, m: m}) => {
if (!b || !m) return;
if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return;
const dateMs = Number(b.eventDateMs);
if (!Number.isFinite(dateMs) || dateMs <= 0) return;
const id = b.eventIdVerified && b.eventId ? String(b.eventId) : norm(b.league) + "|" + norm(b.homeTeam) + "|" + norm(b.awayTeam) + "|" + new Date(dateMs).toISOString().slice(0, 10);
settledAdd(m.marketKey, lgOf(b) + "|COMP:" + compOf(b), id);
});
try {
const _tst = typeof bbALGetLegacyTrackerState === "function" ? bbALGetLegacyTrackerState() : null;
[ "activePicks", "archivedPicks" ].forEach(k => {
const list = _tst && Array.isArray(_tst[k]) ? _tst[k] : [];
list.forEach(p => {
if (!p || !/^(win|loss|push)$/i.test(String(p.resultStatus || ""))) return;
const mk = typeof bbALLegacyMarketKey === "function" ? bbALLegacyMarketKey(p.marketKey) : String(p.marketKey || "").toLowerCase();
const dateMs = Date.parse(String(p.eventDate || "")) || 0;
if (!dateMs) return;
const lg = norm(p.league) || "unknown";
const eid = String(p.eventId || "").trim();
const id = eid && !/^manual-/i.test(eid) ? eid : lg + "|" + norm(p.homeTeam) + "|" + norm(p.awayTeam) + "|" + new Date(dateMs).toISOString().slice(0, 10);
settledAdd(mk, lg, id);
});
});
} catch (_sgTrk) {}
const settledCountFor = (mkt, scope) => {
const byScope = settledByMkt.get(String(mkt || "").toLowerCase());
if (!byScope) return 0;
if (scope == null) return byScope.has("__all") ? byScope.get("__all").size : 0;
return (byScope.get(scope) || new Set).size;
};
const minGamesFor = () => 120;
const fitScope = async (rows, scopeKey, mkt, gateN) => {
const N = rows.length, minGames = minGamesFor(mkt);
const settledN = Number.isFinite(Number(gateN)) ? Number(gateN) : N;
const qxN = rows.filter(r => r.s && r.s.src === "qx-store").length;
const srcTxt = qxN ? " " + qxN + " of these use score series rebuilt from the verified game store (strictly pre-game results only)." : "";
const res = {
n: settledN,
fitN: N,
status: "GATHERING",
note: "Need " + minGames + "+ settled games; have " + settledN + " settled (" + N + " with full replay inputs)." + srcTxt
};
if (N >= 40) {
const cut = Math.floor(N * .6), grid = [];
const h2hRows = rows.filter(r => Math.min(r.s.aH.length, r.s.bH.length) >= 3).length, hcGrid = h2hRows >= 60 ? [ .35, .27, .42, .2, .5, .6, .1 ] : [ .35 ];
[ 1, 0.85, 0.7 ].forEach(rho => [ .5, .4, .6, .3, .7 ].forEach(wo => hcGrid.forEach(hc => grid.push({
wo: wo,
hc: hc,
rho: rho
}))));
res.h2hRows = h2hRows;
res.combos = grid.length + 1;
const _holdRows = rows.slice(cut);
const _holdCaps = _holdRows.map(r => Number(r.cap)).filter(Number.isFinite);
const _minHoldCap = _holdCaps.length ? Math.min(..._holdCaps) : Infinity;
const _trainRows = rows.slice(0, cut).filter(r => Number.isFinite(r.settledAtMs) && r.settledAtMs < _minHoldCap);
if (_trainRows.length < 10) return res;
/* the same as err, in short pieces */
const errSoon = async (th, arr) => {
const e = [];
for (const r of arr) {
if ((e.length & 15) === 0) await breath();
const v = coreProj(r.s, th.wo, th.hc, th.rho, r.mkt);
e.push(Number.isFinite(v) ? Math.abs(r.actual - v) : NaN);
}
return e;
};
