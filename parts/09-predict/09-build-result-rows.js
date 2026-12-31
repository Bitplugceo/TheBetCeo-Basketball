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
const confText = isNoPlay || ![ "A", "B", "C" ].includes(_normalizedGrade) ? "NaN" : _normalizedGrade;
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
const _pred = normalizeTeamName(String(displayPickText || p.pick || ""));
if (_home && _pred && _pred === _home) _sideLabel = bbSideWord("HOME"); else if (_away && _pred && _pred === _away) _sideLabel = bbSideWord("AWAY");
}
if ((_sideLabel === "—" || _sideLabel === "NaN")) {
const _leanV = p.marketKey === "winner" ? Number(p.proj) : Number(p.edge);
if (bbStrictFinite(p.marketKey === "winner" ? p.proj : p.edge) && _leanV !== 0) _sideLabel = TableView.side(_leanV > 0, true);
}
tdProj.textContent = _sideLabel;
} else {
tdProj.textContent = bbStrictFinite(p.proj) ? formatProjectionWhole(p.proj) : "NaN";
}
row.appendChild(tdProj);
const tdEdge = document.createElement("td");
let _needEdge = NaN; try { _needEdge = Number(getDisplayedEdgeThreshold(p)); } catch (_nE) {}
tdEdge.textContent = bbStrictFinite(shownEdge) && (_isMarginMarket || bbStrictFinite(shownLine) && shownLine > 0) ? TableView.edge(shownEdge, _needEdge) : "NaN";
row.appendChild(tdEdge);
const tdConf = document.createElement("td");
/* LOCKED NOTE #23: chosen by the owner, see LOCKED-NOTES.md. */
const _confDisplay = isNoPlay ? "NaN" : TableView.shown(confText);
tdConf.className = isNoPlay || (_confDisplay === "—" || _confDisplay === "NaN") ? "conf-none" : getConfidenceClass(confText);
tdConf.textContent = _confDisplay;
tdConf.removeAttribute("title");
row.appendChild(tdConf);
const tdPred = document.createElement("td");
if (isNoPlay) {
tdPred.className = "pred-noplay";
tdPred.style.whiteSpace = "nowrap";
tdPred.style.fontSize = "11px";
tdPred.style.opacity = "0.85";
const predContainer = document.createElement("div");
predContainer.style.display = "inline-block";
const predSpan = document.createElement("span");
predSpan.textContent = "NO PLAY ⓘ";
predSpan.style.cursor = "pointer";
const details = buildPickExplanationDetails(p, false, _bbRowAName, _bbRowBName);
details.open = false;
TableView.toggle(predSpan, details);
predContainer.appendChild(predSpan);
predContainer.appendChild(details);
tdPred.appendChild(predContainer);
tdPred.title = humanizeNoPlayReason(p);
} else {
tdPred.className = getPredictionClass(p.pick);
tdPred.style.whiteSpace = "nowrap";
tdPred.style.fontSize = "11px";
const predContainer = document.createElement("div");
predContainer.style.display = "inline-block";
const predSpan = document.createElement("span");
predSpan.textContent = displayPickText;
predSpan.style.cursor = "pointer";
if (isLock) {
const lockSpan = document.createElement("span");
lockSpan.className = "lock";
lockSpan.textContent = "🔒";
predSpan.appendChild(document.createTextNode(" "));
predSpan.appendChild(lockSpan);
}
const details = buildPickExplanationDetails(p, isLock, _bbRowAName, _bbRowBName);
details.open = false;
tdPred.setAttribute("data-bb-mk", String(p.marketKey || ""));
TableView.toggle(predSpan, details);
predContainer.appendChild(predSpan);
predContainer.appendChild(details);
tdPred.appendChild(predContainer);
}
row.appendChild(tdPred);
});
const _ftCheck = diagnostics && diagnostics.ftInputCheck;
const _h1Check = diagnostics && diagnostics.h1InputCheck;
const _ftProjectionDiag = diagnostics && diagnostics.ftProjectionDiagnostic;
const _h1ProjectionDiag = diagnostics && diagnostics.h1ProjectionDiagnostic;
const _inputWarnings = [];
const _formatCounts = c => c ? `A scored/allowed ${Number(c.aScored) || 0}/${Number(c.aAllowed) || 0}; B scored/allowed ${Number(c.bScored) || 0}/${Number(c.bAllowed) || 0}; minimum ${Number(diagnostics && diagnostics.ftInputCheck && diagnostics.ftInputCheck.minRequired || diagnostics && diagnostics.h1InputCheck && diagnostics.h1InputCheck.minRequired || 5)}` : "counts unavailable";
if (_ftCheck && _ftCheck.ok === false) _inputWarnings.push("FT inputs rejected after source/identity/cutoff checks (" + _formatCounts(_ftCheck.counts) + ").");
if (_h1Check && _h1Check.ok === false && getAllowedMarketsForLeague(league).has("h1")) _inputWarnings.push("1H inputs rejected after source/identity/cutoff checks (" + _formatCounts(_h1Check.counts) + ").");
if (_ftProjectionDiag && _ftProjectionDiag.ok === false) _inputWarnings.push("FT scorer returned NaN/Infinity. " + String(_ftProjectionDiag.reason || "No scorer reason was supplied") + (_ftProjectionDiag.inputCheckOk ? " Inputs passed the upstream validation gate; inspect FT scorer diagnostics." : " Upstream input provenance validation also failed."));
if (_h1ProjectionDiag && _h1ProjectionDiag.ok === false && getAllowedMarketsForLeague(league).has("h1")) _inputWarnings.push("1H scorer returned NaN/Infinity. " + String(_h1ProjectionDiag.reason || "No scorer reason was supplied") + (_h1ProjectionDiag.inputCheckOk ? " Inputs passed the upstream validation gate; inspect H1 scorer diagnostics." : " Upstream input provenance validation also failed."));
if (_inputWarnings.length) {
const _diagRow = table.insertRow();
const _diagCell = _diagRow.insertCell();
_diagCell.colSpan = 5;
_diagCell.textContent = "Some markets have no prediction: there are not enough usable games of these teams. The Debug page says why.";
try { engineDebug("CALCULATION DIAGNOSTIC: " + _inputWarnings.join(" ")); } catch (_diagLog) {}
_diagCell.style.cssText = "text-align:left;white-space:normal;padding:9px;color:#8a3b00;background:#fff5e8;font-size:12px;";
}
/* a line far from what is normal in the league is told under the pick */
const _oddLines = [ ...new Set((Array.isArray(finalPicks) ? finalPicks : []).flatMap(p => p && Array.isArray(p.lineSanityWarnings) ? p.lineSanityWarnings.map(w => w && w.message) : [])) ].filter(Boolean);
if (_oddLines.length) {
const _oddCell = table.insertRow().insertCell();
_oddCell.colSpan = 5;
_oddCell.className = "bb-odd-line";
_oddCell.textContent = "⚠ " + _oddLines.join(" ");
_oddCell.style.cssText = "text-align:left;white-space:normal;padding:6px 9px;color:#d98a00;font-size:11px;";
}
try {
bbEnforceGradeNaN(table);
} catch (_eGn) {}
if (table.classList) table.classList.remove("bb-run-pending");
table.style.display = "table";
table.removeAttribute("aria-busy");
return tracked;
}
