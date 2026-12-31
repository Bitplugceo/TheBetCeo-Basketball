/* PART of index.html. */
/* END LOCKED INPUT */
/* LOCKED INPUT srResolveTeam: owner order, do not change. */
function srResolveTeam(name, games) {
const raw = String(name || "").trim();
if (!raw) return null;
if (/^\d+$/.test(raw)) return raw;
const seen = new Map;
(games || []).forEach(g => [ g.home, g.away ].forEach(t => {
if (t && t.code) {
const k = String(t.code);
if (!seen.has(k)) seen.set(k, new Set);
[ t.name, t.shortName ].filter(Boolean).forEach(v => seen.get(k).add(String(v)));
}
}));
const rows = Array.from(seen.entries()).map(([code, names]) => ({
code: code,
names: Array.from(names)
}));
const exact = rows.filter(r => r.names.some(v => normalizeTeamName(v) === normalizeTeamName(raw)));
if (exact.length === 1) return exact[0].code;
if (exact.length > 1) return null;
const ranked = rows.map(r => ({
code: r.code,
score: Math.max(0, ...r.names.map(v => typeof bbSportyNameScore2 === "function" && typeof bbStrictTeamNameMatch === "function" && bbStrictTeamNameMatch(raw, v) ? Math.max(bbSportyNameScore2(raw, v), window.BBTeams ? window.BBTeams.teamScore(raw, v) : 0) : 0))
})).sort((a, b) => b.score - a.score);
return ranked.length && ranked[0].score >= .92 && (!ranked[1] || ranked[0].score - ranked[1].score >= .12) ? ranked[0].code : null;
}
/* END LOCKED INPUT */
var BB_SR_PERIODS_KEY = "BB_SR_PERIODS_V1";
var BB_SR_NONE_TTL_MS = 10 * 60 * 1e3;
/* LOCKED INPUT srNegCacheActive: owner order, do not change. */
function srNegCacheActive(c, now) {
return !!(c && c.none && Number.isFinite(c.at) && now - c.at >= 0 && now - c.at < BB_SR_NONE_TTL_MS);
}
/* END LOCKED INPUT */
/* LOCKED INPUT srPeriodsLoad: owner order, do not change. */
function srPeriodsLoad() {
try {
var o = JSON.parse(localStorage.getItem(BB_SR_PERIODS_KEY) || "{}");
return o && typeof o === "object" && !Array.isArray(o) ? o : {}; /* a list is no store of games */
} catch (_e) {
return {};
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT srPeriodsSave: owner order, do not change. */
function srPeriodsSave(o) {
try {
var ks = Object.keys(o);
if (ks.length > 2500) {
ks.sort(function(a, b) {
return (o[a] && o[a].at || 0) - (o[b] && o[b].at || 0);
});
ks.slice(0, ks.length - 2e3).forEach(function(k) {
delete o[k];
});
}
localStorage.setItem(BB_SR_PERIODS_KEY, JSON.stringify(o));
} catch (_e) {
try {
localStorage.removeItem(BB_SR_PERIODS_KEY);
} catch (_e2) {}
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT srDiagNote: owner order, do not change. */
function srDiagNote(label, e) {
try {
const d = window.__bbSrFetchDiag;
if (d && Array.isArray(d.errors) && d.errors.length < 6) d.errors.push(label + ": " + String(e && e.message || e || "failed").slice(0, 80));
} catch (_dn) {}
}
/* END LOCKED INPUT */
/* LOCKED INPUT srNoResultsDiagnosis: owner order, do not change. */
function srNoResultsDiagnosis(games, idA, idB, nameA, nameB) {
const one = (id, nm) => {
const mine = (games || []).filter(g => g && g.home && g.away && id && (String(g.home.code) === String(id) || String(g.away.code) === String(id)));
const ended = mine.filter(g => g.isEnded);
const q4 = ended.filter(g => srSideHas4(g.home) && srSideHas4(g.away));
return String(nm || "team") + ": " + mine.length + " loaded, " + ended.length + " finished, " + q4.length + " with Q1-Q4";
};
const parts = [ one(idA, nameA), one(idB, nameB) ];
const e = window.__srQuarterEnrich;
if (e && e.need) parts.push("quarter lookup: " + e.need + " needed, " + (e.filled || 0) + " filled, " + (e.failed || 0) + " failed, " + (e.none || 0) + " without quarters");
const d = window.__bbSrFetchDiag;
if (d && d.errors && d.errors.length) parts.push("request errors: " + d.errors.join("; "));
return " (" + parts.join(" | ") + ")";
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSideHas4: owner order, do not change. */
function srSideHas4(sd) {
var q = sd && sd.quarters;
if (!q) return false;
return [ "q1", "q2", "q3", "q4" ].every(function(k) {
return q[k] != null && String(q[k]).trim() !== "" && bbStrictFinite(q[k]) && Number(q[k]) >= 0;
});
}
/* END LOCKED INPUT */
