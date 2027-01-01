/* PART of index.html. */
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
const _confDisplay = TableView.shown(confText); /* owner 2 Jan 2027: NO PLAY grade cell is NaN (confText already NaN) */
tdConf.className = (_confDisplay === "—" || _confDisplay === "NaN") ? "conf-none" : getConfidenceClass(confText);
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
