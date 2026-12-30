/* PART of index.html. */
function cacheSet(map, key, val) {
if (map.has(key)) map.delete(key);
if (map.size >= CACHE_MAX) map.delete(map.keys().next().value);
map.set(key, val);
}
function escapeHtml(str) {
return String(str ?? "").replace(/[&<>"']/g, ch => {
if (ch === "&") return "&amp;";
if (ch === "<") return "&lt;";
if (ch === ">") return "&gt;";
if (ch === '"') return "&quot;";
return "&#39;";
});
}
function safeText(str) {
return escapeHtml(str);
}
const g_bbTeamNameMemo = new Map;
function normalizeTeamName(name) {
const raw = String(name || ""), known = g_bbTeamNameMemo.get(raw);
if (known !== undefined) return known;
const out = bbNormalizeTeamNameText(raw);
if (g_bbTeamNameMemo.size > 6e3) g_bbTeamNameMemo.clear();
g_bbTeamNameMemo.set(raw, out);
return out;
}
function bbNormalizeTeamNameText(name) {
return String(name || "").toLowerCase().replace(/[øæœßłđðþı]/g, c => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/-/g, " ")
.replace(/\ba&m\b/g, "a and m").replace(/&/g, " and ").replace(/[.''()<>&"]/g, "").replace(/\bsaint\b/g, "st").replace(/\s+/g, " ").trim();
}
function normalizeDashes(str) {
return String(str ?? "").replace(/[\u2013\u2014\u2212]/g, "-");
}
function readVal(p) {
if (p === null || p === undefined) return NaN;
const raw = typeof p === "object" ? p.value == null || String(p.value).trim() === "" ? p.displayValue : p.value : p;
return bbStrictFinite(raw) ? Number(raw) : NaN;
}
function extractFirstHalf(lm, lo) {
if (!Array.isArray(lm) || !Array.isArray(lo) || lm.length === 0 || lo.length === 0) {
return [ NaN, NaN ];
}
return [ readVal(lm[0]), readVal(lo[0]) ];
}
function resetResultsTable() {
const t = document.getElementById("results");
if (!t) return;
t.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
t.style.display = "none";
try {
if (typeof bbRunHideProgress === "function") bbRunHideProgress();
} catch (_hp) {}
}
function invalidateFetchedAudit() {
setFetchAuditIssues([]);
resetResultsTable();
acknowledgeGlobalEngineAlert();
}
function bbFetchNoteShow(_msg) {}
function bbFetchNoteHide() {}
function setStatusText(msg, type = "") {
const el = document.getElementById("fetchStatus");
if (!el) return;
el.className = type || "";
el.textContent = msg || "";
}
function setStatusHTML(html, type = "") {
const el = document.getElementById("fetchStatus");
if (!el) return;
el.className = type || "";
el.innerHTML = html || "";
}
function buildCompactFetchStatus(messages = [], fetchAuditIssues = []) {
const esc = typeof safeText === "function" ? safeText : typeof escapeHtml === "function" ? escapeHtml : function(s) {
return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
};
const clean = (messages || []).map(m => String(m || "").trim()).filter(Boolean);
const audit = (fetchAuditIssues || []).map(m => String(m || "").trim()).filter(m => m && !clean.includes(m));
const warnings = clean.filter(m => /❌|⚠/.test(m)).concat(audit.map(m => /❌|⚠/.test(m) ? m : "⚠️ " + m));
let summary = "";
if (warnings.length) {
summary = warnings.join(" • ");
} else {
const h2hOnly = clean.filter(m => /^H2H:/i.test(m));
if (h2hOnly.length) summary = h2hOnly[h2hOnly.length - 1]; else if (clean.filter(m => /games ✅/.test(m)).length > 1) summary = "Historical games loaded for both teams ✅"; else if (clean.some(m => /games ✅/.test(m))) summary = clean.find(m => /games ✅/.test(m)); else if (clean.length) summary = clean[clean.length - 1]; else summary = "";
}
return esc(summary.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&"));
}
function bbFetchStatusClass(allGood, messages, fetchAuditIssues) {
const bad = !allGood || fetchAuditIssues && fetchAuditIssues.length || (messages || []).some(m => /❌|⚠/.test(String(m || "")));
return bad ? "err" : "ok";
}
function unlockFetchBtn() {
validateFetchSection();
}
function setManualSource(side, bucket) {
if (bucket) {
g_fetchMeta[side][bucket] = {
source: "manual"
};
} else {
g_fetchMeta[side] = {
ft: {
source: "manual"
},
h1: {
source: "manual"
}
};
}
}
function normalizeId(raw) {
if (raw === null || raw === undefined) return "";
const s = String(raw);
const bare = v => v.replace(/^0+(?=\d)/, "");
const tMatch = s.match(/t:(\d+)/);
if (tMatch) return bare(tMatch[1]);
const groups = s.match(/\d+/g) || [];
return groups.length === 1 ? bare(groups[0]) : s.trim();
}
function matchesTeam(competitor, teamId) {
const tid = normalizeId(teamId);
if (!competitor || !tid) return false;
if (normalizeId(competitor.team?.id) === tid) return true;
if (normalizeId(competitor.team?.uid) === tid) return true;
if (normalizeId(competitor.uid) === tid) return true;
if (normalizeId(competitor.id) === tid) return true;
return false;
}
const _proxyFetchCache = new Map;
const PROXY_FETCH_CACHE_MAX = 200;
const _bbRdInflight = new Map;
const _bbRdDirectBlocked = new Map;
