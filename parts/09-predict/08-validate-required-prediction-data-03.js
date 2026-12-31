/* PART of index.html. */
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
