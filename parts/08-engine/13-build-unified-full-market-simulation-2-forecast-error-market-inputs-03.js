/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 2 of 3. */
if (_otFormatKnown && Array.isArray(marketSamples.team_a) && Array.isArray(marketSamples.team_b)) {
const _nJoint = Math.min(marketSamples.team_a.length, marketSamples.team_b.length, samples.regulation_team_a.length, samples.regulation_team_b.length);
const _allocPair = function(total, firstRaw, secondRaw) {
const t = Math.max(0, Math.round(Number(total)));
const a = Math.max(0, Number(firstRaw) || 0), b = Math.max(0, Number(secondRaw) || 0), den = a + b;
if (!(den > 0)) return [ Math.round(t / 2), t - Math.round(t / 2) ];
const first = Math.max(0, Math.min(t, Math.round(t * a / den)));
return [ first, t - first ];
};
for (let i = 0; i < _nJoint; i++) {
const _adjA = Math.max(0, Math.round(Number(marketSamples.team_a[i])));
const _adjB = Math.max(0, Math.round(Number(marketSamples.team_b[i])));
const _rawA = Number(samples.regulation_team_a[i]), _rawB = Number(samples.regulation_team_b[i]);
marketSamples.team_a[i] = _adjA;
marketSamples.team_b[i] = _adjB;
marketSamples.ft[i] = _adjA + _adjB;
const _rawH1A = Number(samples.h1_team_a[i]), _rawH1B = Number(samples.h1_team_b[i]);
if (Array.isArray(samples.h1_team_a) && samples.h1_team_a.length > i && Array.isArray(samples.h1_team_b) && samples.h1_team_b.length > i) {
const _h1A = _allocPair(_adjA, _rawH1A, Math.max(0, _rawA - _rawH1A))[0];
const _h1B = _allocPair(_adjB, _rawH1B, Math.max(0, _rawB - _rawH1B))[0];
marketSamples.h1_team_a = marketSamples.h1_team_a || [];
marketSamples.h1_team_b = marketSamples.h1_team_b || [];
marketSamples.h1_team_a[i] = _h1A;
marketSamples.h1_team_b[i] = _h1B;
marketSamples.h1[i] = _h1A + _h1B;
marketSamples.h2[i] = _adjA - _h1A + (_adjB - _h1B);
}
if (periods === 4 && quarterEnabled) {
const _qa = [ 1, 2, 3, 4 ].map(q => Number(samples["q" + q + "_team_a"][i] || 0));
const _qb = [ 1, 2, 3, 4 ].map(q => Number(samples["q" + q + "_team_b"][i] || 0));
const _h1TotalA = _allocPair(_adjA, _qa[0] + _qa[1], _qa[2] + _qa[3])[0];
const _h1TotalB = _allocPair(_adjB, _qb[0] + _qb[1], _qb[2] + _qb[3])[0];
const _aH1 = _allocPair(_h1TotalA, _qa[0], _qa[1]);
const _aH2 = _allocPair(_adjA - _h1TotalA, _qa[2], _qa[3]);
const _bH1 = _allocPair(_h1TotalB, _qb[0], _qb[1]);
const _bH2 = _allocPair(_adjB - _h1TotalB, _qb[2], _qb[3]);
const _quartersA = [ _aH1[0], _aH1[1], _aH2[0], _aH2[1] ];
const _quartersB = [ _bH1[0], _bH1[1], _bH2[0], _bH2[1] ];
const _qt = [];
for (let q = 0; q < 4; q++) {
marketSamples["q" + (q + 1) + "_team_a"] = marketSamples["q" + (q + 1) + "_team_a"] || [];
marketSamples["q" + (q + 1) + "_team_b"] = marketSamples["q" + (q + 1) + "_team_b"] || [];
marketSamples["q" + (q + 1) + "_team_a"][i] = _quartersA[q];
marketSamples["q" + (q + 1) + "_team_b"][i] = _quartersB[q];
_qt.push(_quartersA[q] + _quartersB[q]);
marketSamples["q" + (q + 1)] = marketSamples["q" + (q + 1)] || [];
marketSamples["q" + (q + 1)][i] = _qt[q];
}
marketSamples.h1[i] = _qt[0] + _qt[1];
marketSamples.h2[i] = _qt[2] + _qt[3];
marketSamples.q1_team_a = marketSamples.q1_team_a || [];
marketSamples.q1_team_b = marketSamples.q1_team_b || [];
marketSamples.q1_team_a[i] = _quartersA[0];
marketSamples.q1_team_b[i] = _quartersB[0];
marketSamples.hq = marketSamples.hq || [];
marketSamples.lq = marketSamples.lq || [];
marketSamples.hq[i] = Math.max.apply(null, _qt);
marketSamples.lq[i] = Math.min.apply(null, _qt);
}
marketSamples.margin = marketSamples.margin || [];
marketSamples.winner_margin = marketSamples.winner_margin || [];
marketSamples.handicap_margin = marketSamples.handicap_margin || [];
marketSamples.margin[i] = _adjA - _adjB;
marketSamples.winner_margin[i] = _adjA - _adjB;
marketSamples.handicap_margin[i] = _adjA - _adjB;
}
}
[ "ft", "team_a", "team_b", "h1", "h2", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b" ].forEach(function(mk) {
var arr = marketSamples[mk] || samples[mk], line = L[mk];
if (!_otFormatKnown && (mk === "ft" || mk === "team_a" || mk === "team_b") || !Array.isArray(arr) || !arr.length || !bbStrictFinite(line)) return;
markets[mk] = bbUnifiedSimSummary(arr, Number(line));
});
var paramSources = [ ftP, aP, bP, h1P, h1aP, h1bP, h2TotalP, winnerP, handicapP, q1TotalP, q2TotalP, q3TotalP, q4TotalP, hqP, lqP ].concat(Object.keys(qTeamParams).map(function(mk) {
return qTeamParams[mk];
}));
var forecastErrorMarketInputs = {
ft: bbUnifiedSimForecastErrorInput(ftP),
team_a: bbUnifiedSimForecastErrorInput(aP),
team_b: bbUnifiedSimForecastErrorInput(bP),
h1: bbUnifiedSimForecastErrorInput(h1P),
h2: bbUnifiedSimForecastErrorInput(h2TotalP),
h1_team_a: bbUnifiedSimForecastErrorInput(h1aP),
h1_team_b: bbUnifiedSimForecastErrorInput(h1bP),
winner: bbUnifiedSimForecastErrorInput(winnerP),
handicap: bbUnifiedSimForecastErrorInput(handicapP),
q1: bbUnifiedSimForecastErrorInput(q1TotalP),
q2: bbUnifiedSimForecastErrorInput(q2TotalP),
q3: bbUnifiedSimForecastErrorInput(q3TotalP),
q4: bbUnifiedSimForecastErrorInput(q4TotalP),
hq: bbUnifiedSimForecastErrorInput(hqP),
lq: bbUnifiedSimForecastErrorInput(lqP),
q1_team_a: bbUnifiedSimForecastErrorInput(qTeamParams.q1_team_a),
q1_team_b: bbUnifiedSimForecastErrorInput(qTeamParams.q1_team_b)
};
