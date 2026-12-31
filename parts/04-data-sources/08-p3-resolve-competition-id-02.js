/* PART of index.html. */
function bbWeightedWindow(clean, weights, rho, maxN) {
const selected = Array.isArray(clean) ? clean.slice(0, maxN || 10) : [];
const values = selected.map(x => x && bbStrictFinite(x.value) ? Number(x.value) : NaN).filter(Number.isFinite);
const n = values.length;
if (!n) return NaN;
if (Array.isArray(weights) && weights.length) {
if (selected.some(x => x && Number.isInteger(x.originalIndex))) {
const row = [];
selected.forEach(x => { if (x && x.originalIndex < weights.length && bbStrictFinite(x.value)) row[x.originalIndex] = Number(x.value); });
const full = Array.from(row, v => v === undefined ? NaN : v);
if (full.some(Number.isFinite)) return bbRecencyWeightedMean(full, weights);
return NaN;
}
if (typeof bbRecencyWeightedMean === "function") return bbRecencyWeightedMean(values, weights);
let wNum = 0, wDen = 0;
for (let i = 0; i < n; i++) {
const w = bbStrictFinite(weights[i]) && Number(weights[i]) >= 0 ? Number(weights[i]) : 1;
wNum += values[i] * w;
wDen += w;
}
return wDen > 0 ? wNum / wDen : values.reduce((s, v) => s + v, 0) / n;
}
const lam = bbStrictFinite(rho) ? Number(rho) : 0;
if (lam > 0 && lam < 1 && n >= 2) {
let num = 0, den = 0;
for (let i = 0; i < n; i++) {
const w = Math.pow(lam, i);
num += values[i] * w;
den += w;
}
const flat = values.reduce((s, v) => s + v, 0) / n;
const rec = den > 0 ? num / den : flat;
const k = n / (n + 2);
return flat + (rec - flat) * k;
}
return values.reduce((sum, value) => sum + value, 0) / values.length;
}
function bbCombineRecentWindows(clean, weights, league, market) {
if (Array.isArray(weights) && weights.length) return bbWeightedWindow(clean, weights, 1, 10);
return bbWeightedWindow(clean, null, bbRecencyBlendLambdaFor(league, market), 10);
}
function avg(arr) {
if (!Array.isArray(arr) || arr.length === 0) return NaN;
const values = arr.filter(bbStrictFinite).map(Number);
if (!values.length) return NaN;
return values.reduce((sum, value) => sum + value, 0) / values.length;
}
function weightedRecentAverage(arr, weights, league, market) {
const clean = cleanSeries(arr);
return bbCombineRecentWindows(clean, weights, league, market);
}
function bbArithmeticMean(values) {
const clean = Array.isArray(values) ? values.filter(v => bbStrictFinite(v)).map(Number) : [];
return clean.length ? clean.reduce((sum, v) => sum + v, 0) / clean.length : NaN;
}
function bbRecencyWeightedMean(values, weights) {
const pairs = Array.isArray(values) ? values.map((v, i) => ({
v: bbStrictFinite(v) ? Number(v) : NaN,
w: Array.isArray(weights) && bbStrictFinite(weights[i]) && Number(weights[i]) >= 0 ? Number(weights[i]) : 1
})) : [];
const valid = pairs.filter(p => Number.isFinite(p.v) && p.w >= 0);
if (!valid.length) return NaN;
const den = valid.reduce((s, p) => s + p.w, 0);
if (!(den > 0)) return bbArithmeticMean(valid.map(p => p.v));
return valid.reduce((s, p) => s + p.v * p.w, 0) / den;
}
function bbP3ResolveCompetitionId(root, side = "") {
root = root || {};
const sideData = side && root[side] ? root[side] : {};
if (sideData.p3HistoryIdentityStatus === "AMBIGUOUS_COMPETITION" || sideData.p3HistoryIdentityStatus === "IDENTITY_CONFLICT") return "";
const direct = [ sideData.teamCompetitionId, sideData.competitionId, sideData.tournamentId ].map(v => v == null ? "" : String(v).trim()).filter(Boolean);
if (direct.length) return Array.from(new Set(direct)).length === 1 ? direct[0] : "";
const overall = sideData.overall || {};
const rows = [ ...Array.isArray(overall.overallGameRows5) ? overall.overallGameRows5 : [], ...Array.isArray(overall.overallGameRows) ? overall.overallGameRows : [], ...Array.isArray(sideData.overallGameRows5) ? sideData.overallGameRows5 : [], ...Array.isArray(sideData.overallGameRows) ? sideData.overallGameRows : [] ];
const rowIds = Array.from(new Set(rows.map(row => {
if (!row) return "";
try {
return String((typeof bbPaceAuditCompetitionIdentity === "function" ? bbPaceAuditCompetitionIdentity(row, root.league) : row.competitionId) || "").trim();
} catch (_rowIdentity) {
return String(row.competitionId || "").trim();
}
}).filter(Boolean)));
if (rowIds.length === 1) return rowIds[0];
if (rowIds.length > 1) return "";
const candidates = [ root.competitionId, root.competitionID, root.competition_id, root.tournamentId, root.fixtureMeta && (root.fixtureMeta.competitionId || root.fixtureMeta.tournamentId || root.fixtureMeta.uniqueTournamentId), root.fixture && (root.fixture.competitionId || root.fixture.tournamentId), root.event && (root.event.competitionId || root.event.tournamentId) ];
for (const value of candidates) if (value != null && String(value).trim()) return String(value).trim();
try {
const id = typeof getFixtureTournamentId === "function" ? getFixtureTournamentId() : null;
if (id != null && String(id).trim()) return String(id).trim();
} catch (_e) {}
return "";
}
