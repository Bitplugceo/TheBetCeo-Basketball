/* PART of index.html. */
function showRunError(table, html) {
try {
table.style.display = "table";
if (typeof bbRunHideProgress === "function") bbRunHideProgress();
} catch (_se) {}
const row = table.insertRow();
const esc = typeof safeText === "function" ? safeText : typeof escapeHtml === "function" ? escapeHtml : function(s) {
return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
};
const body = html && typeof html === "object" && html.__html != null ? String(html.__html) : esc(html);
row.innerHTML = `<td colspan="5" style="color:#ff6b6b;text-align:left;padding:8px;">${body}</td>`;
}
function avgOrNaN(arr, weights = null, league = null, market = null) {
return Array.isArray(arr) && arr.length ? weightedRecentAverage(arr, weights, league, market) : NaN;
}
function getFixtureSideRole(side) {
if (side !== "A" && side !== "B") return "";
try {
const meta = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
if (!meta) return "";
const selectedId = String(typeof selectedTeamIds !== "undefined" && selectedTeamIds && selectedTeamIds[side] || "").trim();
const selectedName = normalizeTeamName(document.getElementById(side === "A" ? "teamAName" : "teamBName")?.value || "");
const homeId = String(meta.homeId || "").trim(), awayId = String(meta.awayId || "").trim();
if (selectedId && homeId && selectedId === homeId) return "home";
if (selectedId && awayId && selectedId === awayId) return "away";
const homeName = normalizeTeamName(meta.homeTeam || ""), awayName = normalizeTeamName(meta.awayTeam || "");
if (selectedName && homeName && selectedName === homeName) return "home";
if (selectedName && awayName && selectedName === awayName) return "away";
} catch (_roleErr) {}
return "";
}
function bbSideWord(word) {
return String(word == null ? "" : word).toUpperCase();
}
function bbParseEventTimeMs(value) {
if (value == null || value === "") return NaN;
if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : NaN;
if (/^(19|20)\d{6}$/.test(String(value).trim())) return NaN;
if (typeof value === "number") {
if (!Number.isFinite(value)) return NaN;
return Math.abs(value) < 1e12 ? value * 1e3 : value;
}
const raw = String(value).trim();
if (!raw) return NaN;
if (/^-?\d+(?:\.\d+)?$/.test(raw)) {
const n = Number(raw);
if (!Number.isFinite(n)) return NaN;
return Math.abs(n) < 1e12 ? n * 1e3 : n;
}
const parsed = Date.parse(raw);
return Number.isFinite(parsed) ? parsed : NaN;
}
function bbEventStrictlyBeforeCutoff(value, cutoffMs) {
const ms = bbParseEventTimeMs(value);
return Number.isFinite(ms) && Number.isFinite(cutoffMs) && ms < cutoffMs;
}
function normalizeAsOfCutoff(predictionDate) {
if (predictionDate == null || predictionDate === "") return null;
if (/^\d{4}-\d{2}-\d{2}$/.test(String(predictionDate))) {
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
const own = fm && (fm.startTime || fm.tipoff || fm.gameDateTime || fm.commenceTime || fm.dateTime || fm.commence_time), kick = own || fm && fm.eventDate;
const kt = bbParseEventTimeMs(kick);
if (Number.isFinite(kt) && (own || [ new Date(kt).toISOString().slice(0, 10), getLocalDateKeyFromISO(new Date(kt).toISOString()).replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3") ].includes(String(predictionDate)))) return kt;
} catch (_k) {}
return null;
}
const t = bbParseEventTimeMs(predictionDate);
return Number.isFinite(t) ? t : null;
}
function bbResolvePredictionCutoffMs(explicit, contextData) {
let raw = null;
try {
raw = typeof resolvePredictionAsOf === "function" ? resolvePredictionAsOf(explicit, contextData) : explicit;
} catch (_e) {
raw = explicit;
}
if (raw != null && raw !== "") {
const normalized = normalizeAsOfCutoff(raw);
return Number.isFinite(normalized) ? normalized : null;
}
try {
const fm = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
const fields = fm ? [ fm.startTime, fm.tipoff, fm.gameDateTime, fm.commenceTime, fm.commence_time, fm.dateTime, fm.eventDate, fm.predictionDate, fm.asOf, fm.date ] : [];
for (const value of fields) {
const ms = bbParseEventTimeMs(value);
if (Number.isFinite(ms)) return ms;
}
} catch (_fmError) {}
return null;
}
