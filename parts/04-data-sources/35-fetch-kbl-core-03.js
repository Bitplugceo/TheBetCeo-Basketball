/* PART of index.html. */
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
const _last5Issues = applyLast5SeriesAlert();
if (_last5Issues.length) {
}
} catch (e) {
logDebug("fetchKblCore failed", e);
setStatusText("❌ KBL fetch failed: " + (e?.message || String(e)), "err");
}
}
/* END LOCKED INPUT */
