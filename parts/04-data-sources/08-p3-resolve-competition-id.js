/* PART of index.html. */
function parseGames(id) {
const el = document.getElementById(id);
const raw = el ? el.value.trim() : "";
if (!raw) return null;
const parts = raw.split(/[,;\s]+/).map(x => x.trim()).filter(Boolean);
if (!parts.length) return null;
if (parts.length > 10) return {
err: "maximum 10 values allowed (newest first)"
};
const out = [];
const _tokRe = /^\d+$/;
for (let i = 0; i < parts.length; i++) {
const tok = String(parts[i]).trim();
if (!_tokRe.test(tok)) return {
err: '"' + parts[i] + '" at position ' + (i + 1) + " is not a strict number"
};
const v = Number(tok);
if (!Number.isFinite(v) || !Number.isInteger(v)) return {
err: '"' + parts[i] + '" at position ' + (i + 1) + " is not a whole-number score"
};
if (v < 0) return {
err: "value at position " + (i + 1) + " out of domain (" + v + ")"
};
if (v > 300) return {
err: "value at position " + (i + 1) + " is too high (" + v + ")"
};
out.push(v);
}
return out;
}
function bbModelCompetitionId(root) {
try {
const d = root || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const selectedLeague = String(document.getElementById("leagueSelect")?.value || "");
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(selectedLeague) : selectedLeague.toLowerCase();
if ((leagueKey === "ncaa" || leagueKey === "ncaaw") && window.__bbResolvedCompetitionId) return String(window.__bbResolvedCompetitionId);
const f = d.fixtureMeta || d.fixture || d.matchMeta || d.eventMeta || {};
const c = f.competition || f.comp || d.competition || d.comp || {};
const id = f.competitionId || f.competitionID || f.competition_id || c.id || c.uid || c.competitionId || d.competitionId || d.competitionID || d.competition_id;
return id == null || String(id).trim() === "" ? "" : String(id).trim();
} catch (_e) {
return "";
}
}
function bbModelSeasonId(root) {
try {
const d = root || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const f = d.fixtureMeta || d.fixture || d.matchMeta || d.eventMeta || {};
const season = f.season || d.season || {};
const value = f.seasonId || f.seasonID || f.season_id || season.id || season.year || d.seasonId || d.seasonID || d.activeSeasonId;
return value == null || String(value).trim() === "" ? "" : String(value).trim();
} catch (_e) {
return "";
}
}
function bbRecencyBlendLambdaFor(league, market) {
try {
const raw = typeof getTunableParam === "function" ? getTunableParam("recencyBlendLambda", league, market) : null;
const num = raw == null ? NaN : Number(raw);
if (bbStrictFinite(num)) return Math.min(.95, Math.max(0, num));
} catch (_eLam) {}
return .8;
}
function bbLastWindowMode(league, market) {
return bbRecencyBlendLambdaFor(league, market) > 0 ? "last10_recency_blend" : "last10_equal_per_game";
}
function bbL10RecencyBlendMean(values, league, market) {
const clean = Array.isArray(values) ? values.filter(v => bbStrictFinite(v)).map(Number) : [];
return window.BBEvidence.recencyBlendMean(clean, bbRecencyBlendLambdaFor(league, market));
}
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
