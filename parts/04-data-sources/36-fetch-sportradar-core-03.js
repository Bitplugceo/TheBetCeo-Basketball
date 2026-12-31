/* PART of index.html. */
const bGameCount = Math.min(bStats?.scored?.length || 0, bStats?.allowed?.length || 0);
const _resolvedHistoryCutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, AppState.context.data) : NaN;
const _historyCutoff = Number.isFinite(_resolvedHistoryCutoff) ? _resolvedHistoryCutoff : (() => {
const _nowEnd = new Date;
_nowEnd.setHours(23, 59, 59, 999);
return _nowEnd.getTime();
})();
const _verifiedHistoryCount = (side, teamId, stats) => {
const rows = stats && (stats.overallGameRows5 || stats.overallGameRows) || [];
const sideData = AppState.context.data && AppState.context.data[side] || {};
const expectedComp = new Set((sideData.teamCompetitionIds || [ sideData.teamCompetitionId ]).map(v => String(v || "")).filter(Boolean));
if (!expectedComp.size || !teamId || !Number.isFinite(_historyCutoff)) return 0;
const seen = new Set;
rows.forEach(row => {
if (!row || row.completed !== true || !String(row.eventId || row.id || "").trim()) return;
const dateMs = bbParseEventTimeMs(row.date);
if (!Number.isFinite(dateMs) || dateMs >= _historyCutoff) return;
if (String(row.teamId || "") !== String(teamId) || !String(row.opponentId || "") || String(row.opponentId) === String(teamId)) return;
if (!expectedComp.has(String(row.competitionId || "")) || String(row.provider || "").toLowerCase() !== "sportradar") return;
if (!bbStrictFinite(row.myFT) || !bbStrictFinite(row.oppFT) || Number(row.myFT) <= 0 || Number(row.oppFT) <= 0) return;
seen.add(String(row.eventId || row.id));
});
return seen.size;
};
const aVerifiedCount = _verifiedHistoryCount("A", teamAId, aStats);
const bVerifiedCount = _verifiedHistoryCount("B", teamBId, bStats);
const requiredVerifiedHistory = 5;
const allGood = aVerifiedCount >= requiredVerifiedHistory && bVerifiedCount >= requiredVerifiedHistory;
if (!allGood) {
const identityWarning = "⚠️ Scores downloaded, but verified history is A " + aVerifiedCount + "/" + requiredVerifiedHistory + " and B " + bVerifiedCount + "/" + requiredVerifiedHistory + ". Competition, event or team provenance is incomplete.";
if (!messages.includes(identityWarning)) messages.push(identityWarning);
if (!fetchAuditIssues.includes(identityWarning)) fetchAuditIssues.push(identityWarning);
setFetchAuditIssues(fetchAuditIssues);
}
if (allGood) {
g_lastFetchedTeams.A = normalizeTeamName(teamAName);
g_lastFetchedTeams.B = normalizeTeamName(teamBName);
updateSectionLocks();
} else {
const missingMsg = "⚠️ " + safeText(teamAName) + " " + aVerifiedCount + "/" + requiredVerifiedHistory + " verified (" + aGameCount + " raw) · " + safeText(teamBName) + " " + bVerifiedCount + "/" + requiredVerifiedHistory + " verified (" + bGameCount + " raw)";
if (!fetchAuditIssues.includes(missingMsg)) fetchAuditIssues.push(missingMsg);
setFetchAuditIssues(fetchAuditIssues);
if (!messages.includes(missingMsg)) messages.push(missingMsg);
}
[ [ "A", teamAName ], [ "B", teamBName ] ].forEach(([ side, name ]) => { const n = bbL5Note(side, name); if (n && !messages.includes(n)) messages.push(n); });
const compactFetchStatus = buildCompactFetchStatus(messages, fetchAuditIssues);
const statusClass = bbFetchStatusClass(allGood, messages, fetchAuditIssues);
setStatusHTML(compactFetchStatus ? '<div style="font-weight:bold;">' + compactFetchStatus + "</div>" : "", statusClass);
try {
bbQxSetDirect("A", teamAId, aStats);
bbQxSetDirect("B", teamBId, bStats);
} catch (_qd) {}
try {
if (typeof bbQxFillQuarterInputs === "function") bbQxFillQuarterInputs();
} catch (_qfe) {}
applyLast5SeriesAlert();
} catch (e) {
logDebug("fetchSportradarCore failed", e);
setStatusText("❌ Sportradar fetch failed: " + (e?.message || String(e)), "err");
}
}
/* END LOCKED INPUT */
const SR_GISMO_BASE = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/";
