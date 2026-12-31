/* PART of index.html. */
function bbQxTrapSample(mk, predictionAsOf) {
var cutoffMs = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(predictionAsOf, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
if (!Number.isFinite(cutoffMs)) return null;
var ids = bbQxTeamIds();
if (!ids.A || !ids.B) return null;
var idx = bbQxIndex(), seen = {}, rows = [], perTeam = {
A: [],
B: []
}, h2h = [];
[ ids.A, ids.B ].forEach(function(id) {
var _tgs = bbQxTeamGames(idx, id, (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), cutoffMs);
_tgs.forEach(function(g) {
var _pv = bbQxActualFromQuarters(mk, g.tot);
if (Number.isFinite(_pv) && _pv > 0) perTeam[id === ids.A ? "A" : "B"].push(_pv);
var key = g.t + "|" + g.rec.hKey + "|" + g.rec.aKey;
if (seen[key]) return;
seen[key] = 1;
rows.push({
t: g.t,
v: bbQxActualFromQuarters(mk, g.tot)
});
});
});
var _qxCur = bbQxCurrentCompetitionIdentity();
Object.keys(idx.games || {}).forEach(function(k) {
var r = idx.games[k];
if (!r || r.fr) return;
if (!(r.hKey === ids.A && r.aKey === ids.B || r.hKey === ids.B && r.aKey === ids.A)) return;
var _rtMs = bbParseEventTimeMs(r.t);
if (!(Number.isFinite(_rtMs) && _rtMs >= bbLast5H2HFromMs()) || !bbEventStrictlyBeforeCutoff(Number(r.t), cutoffMs) || !bbQxSameComp(r, _qxCur)) return;
var g = bbQxGame(r);
if (!g) return;
var v = bbQxActualFromQuarters(mk, g.tot);
if (Number.isFinite(v) && v > 0) h2h.push({
t: g.t,
v: v
});
});
h2h.sort(function(a, b) {
return b.t - a.t;
});
rows.sort(function(a, b) {
return b.t - a.t;
});
var out = rows.map(function(r) {
return r.v;
}).filter(function(v) {
return Number.isFinite(v) && v > 0;
});
out.__bbPerTeam = perTeam;
out.__bbH2H = h2h.slice(0, 20).map(function(x) {
return x.v;
});
out.__bbSampleAudit = {
market: String(mk || ""),
teamAValid: perTeam.A.length,
teamBValid: perTeam.B.length,
combinedExpected: perTeam.A.length + perTeam.B.length,
deduplicatedFixtures: out.length,
requiredPerTeam: 5,
requiredCombined: 10
};
return out;
}
function bbUnifiedSimForecastErrorInput(param) {
var p = param || {}, source = String(p.source || "conservative fallback prior");
var qualified = source === "verified forecast-error ledger";
return {
source: source,
n: bbStrictFinite(p.forecastErrorN) ? Math.max(0, Number(p.forecastErrorN)) : 0,
sd: bbStrictFinite(p.forecastErrorSD) ? Number(p.forecastErrorSD) : null,
scope: p.scope || null,
bias: qualified && bbStrictFinite(p.bias) ? Number(p.bias) : 0,
consumedSD: bbStrictFinite(p.sd) && Number(p.sd) > 0 ? Number(p.sd) : null,
calibrationApplied: qualified && bbStrictFinite(p.forecastErrorSD) && Number(p.forecastErrorSD) > 0
};
}
