/* PART of index.html. */
function buildResultRows({table: table, finalPicks: finalPicks, lockIdx: lockIdx, fixtureMeta: fixtureMeta, finalLines: finalLines, league: league, diagnostics: diagnostics}) {
try {
bbRunHideProgress();
} catch (_hp) {}
const tracked = [];
table.style.display = "none";
table.innerHTML = "<tr><th>Pick</th><th>Projection</th><th>Edge</th><th>Model Grade</th><th>Prediction</th></tr>";
const outputAllowedMarkets = getAllowedMarketsForLeague(league);
const leagueFinalPicks = (Array.isArray(finalPicks) ? finalPicks : []).filter(p => outputAllowedMarkets.has(p && p.marketKey));
leagueFinalPicks.forEach((p, idx) => {
const isLock = !!p.isLock && p.pick !== "NO PLAY" && p.pick !== "NaN";
const isNoPlay = p.pick === "NO PLAY" || p.pick === "NaN" || !p.pick;
if (isNoPlay && (p.isMore === true || MoreMarkets.has(p.marketKey))) return; /* LOCKED NOTE #98: a new market stands in the table only with a prediction that passed */
const _isConditionalQ1Team = p.marketKey === "q1_team_a" || p.marketKey === "q1_team_b";
const _q1TeamDisplayLine = _isConditionalQ1Team ? bbResolveMarketLineForDisplay(p, finalLines) : null;
if (_isConditionalQ1Team && (isNoPlay || !bbStrictFinite(p.proj) || !bbStrictFinite(p.edge) || !bbStrictFinite(_q1TeamDisplayLine) || Number(_q1TeamDisplayLine) <= 0)) return;
const isLean = !isNoPlay && (String(p.displayPick || p.pick || "").startsWith("LEAN ") || p.recommendationTier === "lean");
let payload = buildTrackedPickPayload({
pickRow: p,
isLock: isLock && !isNoPlay,
fixtureMeta: fixtureMeta,
finalLines: finalLines,
league: league,
diagnostics: diagnostics
});
if (!payload && !isNoPlay && fixtureMeta?.eventId) {
const retryRow = {
...p,
line: bbStrictFinite(p.line) ? Number(p.line) : bbStrictFinite(p.displayLineUsed) ? Number(p.displayLineUsed) : null,
pick: String(p.pick || p.displayPick || "").trim(),
note: ""
};
payload = buildTrackedPickPayload({
pickRow: retryRow,
isLock: isLock && !isNoPlay,
fixtureMeta: fixtureMeta,
finalLines: finalLines,
league: league,
diagnostics: diagnostics
});
if (payload) payload.trackerSaveRetry = true;
}
if (payload && !isNoPlay && !payload.isShadow) {
tracked.push(payload);
} else if (!isNoPlay && payload && payload.isShadow) {
engineDebug("TRACKER SHADOW SKIP: shadow (no eventId)", {
marketKey: p.marketKey,
name: p.name,
pick: p.pick,
line: p.line
});
} else if (!isNoPlay && !payload) {
engineDebug("TRACKER SAVE MISS: actionable result row could not be converted to a tracked payload", {
marketKey: p.marketKey,
name: p.name,
pick: p.pick,
line: p.line,
eventId: fixtureMeta?.eventId || ""
});
}
const rawDisplayPickText = isLean ? String(p.bufferedPickText || p.displayPick || p.pick || "").replace(/^LEAN\s+/i, "") : p.bufferedPickText || p.displayPick || p.pick;
const _pickLineForDisplay = bbResolveMarketLineForDisplay(p, finalLines);
const _bbRowAIsAway = !!(fixtureMeta && fixtureMeta.homeAwayReversedWarning), _bbRowAName = _bbRowAIsAway ? fixtureMeta.awayTeam : fixtureMeta?.homeTeam, _bbRowBName = _bbRowAIsAway ? fixtureMeta.homeTeam : fixtureMeta?.awayTeam;
const displayPickText = formatTotalsPickWithLine(formatMarginPickForDisplay(rawDisplayPickText, p.marketKey, _bbRowAName && (_bbRowAName !== "—" && _bbRowAName !== "NaN") ? _bbRowAName : "Team A", _bbRowBName && (_bbRowBName !== "—" && _bbRowBName !== "NaN") ? _bbRowBName : "Team B", _pickLineForDisplay), p.marketKey, _pickLineForDisplay);
const _normalizedGrade = typeof bbResultRowGrade === "function" ? bbResultRowGrade(p) : typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(p.finalConfidenceGrade || p.confidenceGrade || p.grade || p.confidence || p.confidenceDisplay || "") : String(p.finalConfidenceGrade || p.confidenceGrade || p.grade || p.confidence || p.confidenceDisplay || "").toUpperCase();
const confText = isNoPlay ? "NaN" : ![ "A", "B", "C" ].includes(_normalizedGrade) ? "NaN" : _normalizedGrade; /* owner 2 Jan 2027: NO PLAY shows NaN for Model Grade, never A/B/C */
const shownLine = _pickLineForDisplay;
const shownEdge = p.edge;
const _isMarginMarket = p.marketKey === "handicap" || MoreMarkets.has(p.marketKey) && MoreMarkets.def(p.marketKey).kind === "hcp";
const row = table.insertRow();
const tdPick = document.createElement("td");
const _nameStr = String(p.name || "");
const _badgeIdx = _nameStr.indexOf("<span");
if (_badgeIdx !== -1) {
tdPick.appendChild(document.createTextNode(_nameStr.slice(0, _badgeIdx)));
const _badgeEl = document.createElement("span");
_badgeEl.textContent = _nameStr.slice(_badgeIdx).replace(/<[^>]*>/g, "");
tdPick.appendChild(_badgeEl);
} else {
tdPick.textContent = _nameStr;
}
row.appendChild(tdPick);
const tdProj = document.createElement("td");
if (p.marketKey === "winner" || _isMarginMarket) {
const _rawPick = String(p.pick || p.displayPick || "").trim().toUpperCase();
let _sideLabel = "NaN";
if (_rawPick.startsWith("HOME") || _rawPick.startsWith("TEAM A")) _sideLabel = bbSideWord("HOME"); else if (_rawPick.startsWith("AWAY") || _rawPick.startsWith("TEAM B")) _sideLabel = bbSideWord("AWAY"); else {
const _home = normalizeTeamName(String(fixtureMeta?.homeTeam || ""));
const _away = normalizeTeamName(String(fixtureMeta?.awayTeam || ""));
