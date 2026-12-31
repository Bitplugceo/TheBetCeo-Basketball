/* PART of index.html. */
function validateExtractedInputs(extracted, league) {
const errors = [];
if (!league) return {
ok: false,
errorHtml: "⚠ Select a league first."
};
const {parsed: parsed} = extracted;
const normA = normalizeTeamName(document.getElementById("teamAName")?.value || "");
const normB = normalizeTeamName(document.getElementById("teamBName")?.value || "");
const tAId = String(selectedTeamIds?.A || "");
const tBId = String(selectedTeamIds?.B || "");
if (tAId && tAId === tBId || normA && normA === normB) errors.push("Team A and Team B cannot be the same team.");
function chk(s, lbl) {
if (s?.err) {
const _esc = typeof escapeHtml === "function" ? escapeHtml(String(s.err)) : String(s.err).replace(/[&<>"']/g, function(c) {
return {
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c];
});
errors.push(`<b>${lbl}:</b> ${_esc}`);
}
}
const prettySeriesLabel = key => {
const labels = {
aFTScored: "Team A FT Scored",
aFTAllowed: "Team A FT Allowed",
bFTScored: "Team B FT Scored",
bFTAllowed: "Team B FT Allowed",
a1HScored: "Team A 1H Scored",
a1HAllowed: "Team A 1H Allowed",
b1HScored: "Team B 1H Scored",
b1HAllowed: "Team B 1H Allowed",
aFTH2H: "Team A FT Head-to-Head",
bFTH2H: "Team B FT Head-to-Head",
a1HH2H: "Team A 1H Head-to-Head",
b1HH2H: "Team B 1H Head-to-Head",
a2HScored: "Team A 2H Scored",
a2HAllowed: "Team A 2H Allowed",
b2HScored: "Team B 2H Scored",
b2HAllowed: "Team B 2H Allowed"
};
return labels[String(key || "")] || "Input series " + String(key || "unknown");
};
Object.entries(parsed || {}).forEach(([key, value]) => chk(value, prettySeriesLabel(key)));
const lineWarnings = validateLinesFromExtracted(league, extracted.lines || {});
if (errors.length) return {
ok: false,
errorHtml: "⚠ <b>Input Errors:</b><br>" + errors.join("<br>"),
warnings: lineWarnings
};
return {
ok: true,
warnings: lineWarnings
};
}
try {
if (typeof computeFTProjection === "function") window.computeFTProjection = computeFTProjection;
if (typeof compute1HProjection === "function") window.compute1HProjection = compute1HProjection;
if (typeof getPick === "function") window.getPick = getPick;
if (typeof getConfidenceGrade === "function") window.getConfidenceGrade = getConfidenceGrade;
if (typeof getH2HWeight === "function") window.getH2HWeight = getH2HWeight;
if (typeof buildConfidenceFeatures === "function") window.buildConfidenceFeatures = buildConfidenceFeatures;
if (typeof resolveConfidenceGradeFromWinProbability === "function") window.resolveConfidenceGradeFromWinProbability = resolveConfidenceGradeFromWinProbability;
if (typeof filterEventsAsOf === "function") window.filterEventsAsOf = filterEventsAsOf;
} catch (_exposeErr) {}
function bbRunPaintClock() {
return typeof performance !== "undefined" && typeof performance.now === "function" ? performance.now() : Date.now();
}
const BB_RUN_STALL_TIMEOUT_MS = 20000;
function bbRunClearWatchdog(runId) {
  const active = window.__bbRunWatchdog;
  if (!active || runId != null && Number(active.runId) !== Number(runId)) return false;
  if (active.timer) clearTimeout(active.timer);
  window.__bbRunWatchdog = null;
  return true;
}
