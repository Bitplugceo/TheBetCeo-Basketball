/* PART of index.html. */
function bbH2HEvidence(mk, parsed, line, side, seriesOverride) {
const P = BB_PROTECTED_EDGE_POLICY.h2h;
if (side !== "OVER" && side !== "UNDER") return { available: false, n: 0, status: "INSUFFICIENT" };
const L = Number(line);
let series = null;
try {
const one = {
team_a: [ "A", "ft" ],
team_b: [ "B", "ft" ],
h1_team_a: [ "A", "h1" ],
h1_team_b: [ "B", "h1" ]
}[mk];
const num = arr => Array.isArray(arr) ? arr.filter(x => bbStrictFinite(x)).map(Number) : [];
if (/^(hq|lq|q[1-4]|q1_team_[ab])$/.test(mk)) {
series = Array.isArray(seriesOverride) ? seriesOverride.filter(x => bbStrictFinite(x)).map(Number).filter(v => v >= 0) : null;
if ((!series || !series.length) && /^q1_team_[ab]$/.test(mk) && typeof bbH2HFinalManual === "function") {
const typed = bbH2HFinalManual(mk);
if (Array.isArray(typed) && typed.length) series = typed.map(o => o.total).filter(v => bbStrictFinite(v) && Number(v) >= 0).map(Number);
}
} else if (one) {
series = (Array.isArray(getH2HSeries(one[0], one[1], parsed)) ? getH2HSeries(one[0], one[1], parsed) : []).filter(x => bbStrictFinite(x)).map(Number).filter(v => v >= 0);
} else if (/^(ft|h1|h2)$/.test(mk)) {
const a = getH2HSeries("A", mk, parsed), b = getH2HSeries("B", mk, parsed), ok = v => bbStrictFinite(v) && Number(v) >= 0;
series = Array.isArray(a) && Array.isArray(b) && a.length && a.length === b.length ? a.map((v, i) => ok(v) && ok(b[i]) ? Number(v) + Number(b[i]) : NaN).filter(Number.isFinite) : null;
}
} catch (_e) {
series = null;
}
if (!Array.isArray(series)) return {
available: false,
n: 0,
status: "INSUFFICIENT"
};
const vals = series.slice(0, P.window);
let support = 0, push = 0;
vals.forEach(v => {
if (v === L) push++; else if (side === "OVER" === v > L) support++;
});
const n = vals.length;
const decided = n - push, share = decided ? support / decided : NaN;
const supportNeed = Math.ceil(P.supportShare * decided - 1e-9);
let status = "INSUFFICIENT";
if (Number.isFinite(L) && L > 0 && decided >= P.minValid) status = support >= supportNeed ? "SUPPORT" : "CONFLICT";
const avg = n ? vals.reduce((a, b) => a + b, 0) / n : NaN;
return {
available: n > 0,
n: n,
support: support,
push: push,
share: share,
avg: avg,
status: status
};
}
function bbSampleStats(arr) {
const values = Array.isArray(arr) ? arr.filter(bbStrictFinite).map(Number).slice(0, arr.__bbPerTeam ? 2 * BB_LIVE_FORM_WINDOW : BB_LIVE_FORM_WINDOW) : [];
const n = values.length;
const mean = n ? values.reduce((a, b) => a + b, 0) / n : NaN;
const sorted = values.slice().sort((a, b) => a - b);
const share = fn => {
if (typeof fn !== "function" || !n) return NaN;
let s = 0;
for (let i = 0; i < n; i++) {
let r = 0;
try {
r = Number(fn(values[i])) || 0;
} catch (_e) {
r = 0;
}
s += r;
}
return s / n;
};
return {
n: n,
mean: mean,
values: values,
min: n ? sorted[0] : NaN,
max: n ? sorted[n - 1] : NaN,
med: n ? n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2 : NaN,
sd: n > 1 ? Math.sqrt(values.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (n - 1)) : NaN,
share: share
};
}
function filterSeriesForCurrentCompetition(series, contextRoot = null) {
if (!Array.isArray(series)) return [];
const tags = Array.isArray(series.__bbCompetitionTags) ? series.__bbCompetitionTags : null;
const current = getCurrentCompetitionIdentity((contextRoot || {}).league || (contextRoot || {}).leagueKey || "", contextRoot);
if (series.__bbManualSource === true) {
const out = series.filter(v => bbStrictFinite(v) && Number(v) >= 0).slice(0, BB_LIVE_FORM_WINDOW).map(Number);
out.__bbManualSource = true;
return out;
}
if (!tags || tags.length !== series.length || !current || !current.competitionId) {
const out = [];
out.__bbCompetitionUnverified = true;
out.__bbCompetitionTagsUnavailable = !tags || tags.length !== series.length;
out.__bbCompetitionRequired = current && current.competitionId ? current.competitionId : null;
out.__bbCompetitionRejectedCount = series.length;
return out;
}
const same = [];
for (let i = 0; i < series.length; i++) {
const t = tags[i];
if (!t) continue;
const tagId = t.competitionId ?? t.competitionID ?? t.competition_id ?? t.tournamentId ?? t.uniqueTournamentId ?? null;
if (tagId == null || String(tagId).trim() !== String(current.competitionId).trim()) continue;
const tagType = bbCoerceSeasonType(t.seasonType);
if (current.seasonType != null && tagType != null && tagType !== Number(current.seasonType)) continue;
const v = series[i];
if (!bbStrictFinite(v) || Number(v) < 0) continue;
same.push({
value: Number(v),
tag: t,
index: i
});
if (same.length >= (typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 10)) break;
}
const out = same.map(x => x.value);
out.__bbSameCompetitionCount = same.length;
out.__bbCompetitionRequired = String(current.competitionId);
out.__bbCompetitionRejectedCount = Math.max(0, series.length - same.length);
const dates = Array.isArray(series.__bbDates) ? same.map(x => series.__bbDates[x.index]) : null;
if (dates) out.__bbDates = dates;
out.__bbCompetitionTags = same.map(x => x.tag);
return out;
}
