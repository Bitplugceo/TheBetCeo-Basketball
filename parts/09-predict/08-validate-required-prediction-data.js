/* PART of index.html. */
var BB_MARKET_KEY_ALIASES = {
"1h": "h1",
"2h": "h2",
first_half: "h1",
second_half: "h2",
fulltime: "ft",
full_time: "ft",
full: "ft",
hcp: "handicap",
spread: "handicap",
q1_total: "q1",
q2_total: "q2",
q3_total: "q3",
q4_total: "q4",
highest_quarter: "hq",
lowest_quarter: "lq"
};
var BB_MARKET_LABEL_RULES = [ [ /^winner\s*&\s*total\b/i, "w_ou" ], [ /^winner$/i, "winner" ], [ /^(?:ft\s+)?handicap\b/i, "handicap" ], [ /^team a\s+(?:1h|1st half|first half)\b/i, "h1_team_a" ], [ /^team b\s+(?:1h|1st half|first half)\b/i, "h1_team_b" ], [ /^team a\s+q1\b/i, "q1_team_a" ], [ /^team b\s+q1\b/i, "q1_team_b" ], [ /^team a\s+total\b/i, "team_a" ], [ /^team b\s+total\b/i, "team_b" ], [ /^(?:ft|full[\s-]?time|full game)\s+(?:total|o\/u|over\/under)\b/i, "ft" ], [ /^(?:1h|1st half|first half|h1)\s+(?:total|o\/u|over\/under)\b/i, "h1" ], [ /^(?:2h|2nd half|second half|h2)\s+(?:total|o\/u|over\/under)\b/i, "h2" ], [ /^highest (?:scoring )?quarter\b/i, "hq" ], [ /^lowest (?:scoring )?quarter\b/i, "lq" ], [ /^q([1-4])\s+(?:total|o\/u|over\/under)\b/i, null ] ];
function bbMarketKeyFromLabel(label) {
var n = String(label == null ? "" : label).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
if (!n) return "";
var more = MoreMarkets.LIST.filter(function(d) { return d.name.toLowerCase() === n.toLowerCase(); })[0]; if (more) return more.k;
for (var i = 0; i < BB_MARKET_LABEL_RULES.length; i++) {
var m = BB_MARKET_LABEL_RULES[i][0].exec(n);
if (m) return BB_MARKET_LABEL_RULES[i][1] === null ? "q" + m[1] : BB_MARKET_LABEL_RULES[i][1];
}
return "";
}
function bbResolveMarketIdentity(label, storedKey) {
var labelKey = bbMarketKeyFromLabel(label);
var raw = String(storedKey == null ? "" : storedKey).trim().toLowerCase();
var storedCanon = "";
if (raw) storedCanon = BB_MARKET_KEYS.indexOf(raw) >= 0 ? raw : Object.prototype.hasOwnProperty.call(BB_MARKET_KEY_ALIASES, raw) ? BB_MARKET_KEY_ALIASES[raw] : null;
var res = {
ok: false,
key: "other",
labelKey: labelKey,
storedKey: storedCanon === null ? raw : storedCanon,
conflict: false,
reason: ""
};
if (storedCanon === null) {
if (labelKey) {
res.conflict = true;
res.reason = "stored market key '" + raw + "' is not a recognised market and conflicts with label '" + labelKey + "'";
} else res.reason = "unrecognised market";
return res;
}
if (labelKey && storedCanon && labelKey !== storedCanon) {
res.conflict = true;
res.reason = "market label resolves to '" + labelKey + "' but stored market key is '" + storedCanon + "'";
return res;
}
var key = storedCanon || labelKey;
if (!key) {
res.reason = "unrecognised market";
return res;
}
res.ok = true;
res.key = key;
return res;
}
function validateRequiredPredictionData(league, marketKey, parsed, contextData = null) {
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const mk = String(marketKey || "ft").toLowerCase();
const minRequired = Number(BB_PROTECTED_EDGE_POLICY.recentForm.minValid);
const getSeries = (side, allowed) => {
try {
if (allowed) return getManualAllowedSeries(side, mk, parsed, root);
if (mk === "ft") return typeof resolveFtSeries === "function" ? resolveFtSeries(side, root, {
limit: 5,
manual: parsed?.[side === "A" ? "aFTScored" : "bFTScored"]
}) : getOverallSeries(side, 5, root, parsed?.[side === "A" ? "aFTScored" : "bFTScored"]);
return getManualSeries(side, mk, parsed, root);
} catch (_seriesErr) {
if (typeof engineDebug === "function") engineDebug("Required prediction input series resolution failed", {
league: league,
marketKey: mk,
side: side,
allowed: allowed,
error: String(_seriesErr && _seriesErr.message || _seriesErr)
});
return [];
}
};
const counts = {
aScored: finiteCount(getSeries("A", false)),
bScored: finiteCount(getSeries("B", false)),
aAllowed: finiteCount(getSeries("A", true)),
bAllowed: finiteCount(getSeries("B", true))
};
const ok = Object.values(counts).every(n => n >= minRequired);
const missing = [ [ "aScored", "Team A scored history" ], [ "aAllowed", "Team A allowed history" ], [ "bScored", "Team B scored history" ], [ "bAllowed", "Team B allowed history" ] ].filter(([k]) => !(counts[k] >= minRequired)).map(([k, name]) => name + " " + (counts[k] || 0) + " of " + minRequired);
return {
ok: ok,
missing: missing,
marketKey: mk,
minRequired: minRequired,
counts: counts,
reason: ok ? null : "required_full_statistics_unavailable: " + missing.join(", ")
};
}
function sanitizePredictionResult(result, marketKey = "ft", reason = "non_finite_prediction") {
if (!result || typeof result !== "object") return noPlayProjectionResult(marketKey, reason);
const projectionKeys = [ "projection", "proj", "ftProj", "projAFT", "projBFT", "h1Proj", "projA1H", "projB1H" ];
const lineDependentKeys = [ "edge", "ftEdge", "h1Edge", "aEdge", "bEdge", "h1aEdge", "h1bEdge", "marginEdge", "confidence", "winProbability" ];
const badProjection = projectionKeys.some(k => result[k] != null && result[k] !== "" && (!bbStrictFinite(result[k]) || Number(result[k]) < 0));
const badLineDependent = lineDependentKeys.some(k => typeof result[k] === "number" && !Number.isNaN(result[k]) && !Number.isFinite(result[k])) || bbStrictFinite(result.winProbability) && (Number(result.winProbability) < 0 || Number(result.winProbability) > 1);
const noPoints = projectionKeys.some(k => bbStrictFinite(result[k]) && Number(result[k]) === 0);
if (badProjection || badLineDependent || noPoints) return noPlayProjectionResult(marketKey, reason);
return result;
}
function noPlayProjectionResult(marketKey, reason = "required_full_statistics_unavailable") {
const mk = String(marketKey || "ft").toLowerCase();
const out = {
pick: "NO PLAY",
status: "NO PLAY",
noPlay: true,
noPlayReason: reason,
marketKey: mk,
confidence: null
};
[ "proj", "edge", "ftProj", "ftEdge", "projAFT", "projBFT", "h1Proj", "h1Edge", "projA1H", "projB1H" ].forEach(k => {
out[k] = null;
});
return out;
}
function validateAdvancedObservationAlignment(ctx, marketKey, sideLabel, contextRoot) {
const series = getPeriodAdvancedSeries(ctx, marketKey, contextRoot);
const eventKeys = Array.isArray(series.eventKeys) ? series.eventKeys : series.eventIds;
const n = Math.min(series.ortg.length, series.drtg.length, series.pace.length, series.eventIds.length, series.dates.length, eventKeys.length);
const sound = n >= 5 && series.eventIds.slice(0, n).every((_x, i) => [ series.ortg[i], series.drtg[i], series.pace[i] ].every(v => Number.isFinite(v) && v > 0) && Number.isFinite(Date.parse(series.dates[i])));
const aligned = sound && n >= 5 && series.ortg.length === series.drtg.length && series.drtg.length === series.pace.length && series.pace.length === series.eventIds.length && series.eventIds.length === series.dates.length && series.eventIds.length === eventKeys.length && new Set(eventKeys).size === eventKeys.length;
return {
ok: aligned,
reason: aligned ? "Verified pregame advanced observations are aligned." : series.reason || String(sideLabel || "Team") + ": fewer than five aligned advanced observations.",
datesChecked: sound,
series: series,
count: n
};
}
function bbPaceAuditPeriodDurationMinutes(league, marketKey) {
const mk = String(marketKey || "ft").toLowerCase();
const regulationMinutes = typeof getLeagueRegulationMinutes === "function" ? getLeagueRegulationMinutes(league) : NaN;
if (!Number.isFinite(regulationMinutes) || regulationMinutes <= 0) return NaN;
if (mk === "ft") return regulationMinutes;
const periods = typeof getLeagueRegulationPeriods === "function" ? Number(getLeagueRegulationPeriods(league)) : NaN;
if (mk === "h1" || mk === "h2") return periods === 2 || periods === 4 ? regulationMinutes / 2 : NaN;
if (/^q[1-4]$/.test(mk)) return periods === 4 ? regulationMinutes / 4 : NaN;
return NaN;
}
function getAdvancedStatsEligibility(league, ctxA, ctxB, marketKey = "ft", contextRoot = null) {
const root = contextRoot || (typeof AppState !== "undefined" && AppState.context && AppState.context.data || {});
const a = validateAdvancedObservationAlignment(ctxA, marketKey, "Team A", root);
const b = validateAdvancedObservationAlignment(ctxB, marketKey, "Team B", root);
const periodMinutes = bbPaceAuditPeriodDurationMinutes(league, marketKey);
const both = a.ok && b.ok && Number.isFinite(periodMinutes);
return {
eligible: both,
reason: both ? "Both teams have at least five aligned, accepted pregame possession observations for this period; the advanced-efficiency projection uses the latest five of them." : [ !a.ok ? "Team A: " + a.reason : "", !b.ok ? "Team B: " + b.reason : "", !Number.isFinite(periodMinutes) ? "The competition does not have a verified duration for this market period." : "" ].filter(Boolean).map(x => x.replace(/\.+$/, "")).join("; ") + ".",
market: String(marketKey || "ft").toLowerCase(),
periodMinutes: periodMinutes,
counts: {
aOrtg: a.series.ortg.length,
aDrtg: a.series.drtg.length,
bOrtg: b.series.ortg.length,
bDrtg: b.series.drtg.length,
paceA: a.series.pace.length,
paceB: b.series.pace.length
},
series: {
A: a.series,
B: b.series
}
};
}
const BB_TM_ALIAS_KEY = "BB_TEAM_ALIASES_V1";
const BB_TM_SETTINGS_KEY = "BB_TEAM_MEMORY_SETTINGS_V1";
function bbTmLoad(key, def) {
try {
const raw = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
const v = raw ? JSON.parse(raw) : null;
return v && typeof v === "object" ? v : def;
} catch (_e) {
return def;
}
}
function bbTmSave(key, v) {
try {
if (typeof localStorage !== "undefined") localStorage.setItem(key, JSON.stringify(v));
} catch (_e) {}
}
function bbTeamMemoryEnabled(settings) {
const s = settings || bbTmLoad(BB_TM_SETTINGS_KEY, {});
return s.enabled !== false;
}
function bbTmNum(v) {
return bbStrictFinite(v) ? Number(v) : NaN;
}
function bbTmIsPlaceholderName(name) {
const n = normalizeTeamName(name);
return !n || [ "a", "b", "NaN", "-", "team a", "team b", "home", "away", "unknown" ].includes(n);
}
function bbTmCleanId(id) {
if (id == null || id === "") return "";
const s = typeof normalizeId === "function" ? normalizeId(id) : String(id);
return /^\d+$/.test(String(s)) ? String(s).replace(/^0+(?=\d)/, "") : "";
}
function bbTeamKey(league, id, name, aliases) {
const lg = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "unknown") : String(league || "unknown").toLowerCase().trim();
const al = aliases || bbTmLoad(BB_TM_ALIAS_KEY, {});
const cid = bbTmCleanId(id);
if (cid) return lg + ":id:" + cid;
if (bbTmIsPlaceholderName(name)) return "";
const nm = normalizeTeamName(name);
const manual = al.names && al.names[lg] || {};
const canon = manual[nm] || nm;
const idFor = al.nameToId && al.nameToId[lg] ? al.nameToId[lg][canon] || al.nameToId[lg][nm] : "";
if (idFor) return lg + ":id:" + idFor;
return lg + ":n:" + canon;
}
function bbTmParseScoreline(raw) {
const m = String(raw == null ? "" : raw).trim().match(/^(\d+)\s*[-–:]\s*(\d+)$/);
if (!m) return null;
const a = Number(m[1]), b = Number(m[2]);
return Number.isSafeInteger(a) && Number.isSafeInteger(b) && a >= 0 && b >= 0 ? {
a: a,
b: b
} : null;
}
function bbTmIsSettled(p) {
const s = String(p?.resultStatus || p?.engineResultStatus || "").toLowerCase();
return s === "win" || s === "loss" || s === "push" || s === "no_play_settled";
}
function bbTmGameTs(p) {
const cands = [ p?.eventDate, p?.settledAt, p?.createdAt ];
for (const c of cands) {
if (c == null || c === "") continue;
const num = typeof c === "number" ? c : NaN;
const t = Number.isFinite(num) ? num < 1e12 ? num * 1e3 : num : Date.parse(String(c));
if (Number.isFinite(t)) return t;
}
return NaN;
}
