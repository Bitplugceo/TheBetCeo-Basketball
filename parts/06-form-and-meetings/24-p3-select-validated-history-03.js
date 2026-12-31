/* PART of index.html. */
const sig = [ String(ms), comp, String(v), teamId, opponentId, canonical ? "canonical" : provider ].join("|");
if (!byId.has(dedupeKey)) byId.set(dedupeKey, {
id: id,
dedupeKey: dedupeKey,
signature: sig,
value: Number(v),
date: d,
ms: ms,
tag: t,
index: i
}); else if (byId.get(dedupeKey).signature !== sig) conflicts.add(dedupeKey); else identicalDuplicates++;
}
const conflictCount = conflicts.size;
if (conflictCount) reject("conflicting_duplicate_event_quarantined", conflictCount);
const uniqueValidatedCount = Array.from(byId.values()).filter(r => !conflicts.has(r.dedupeKey)).length;
const selected = Array.from(byId.values()).filter(r => !conflicts.has(r.dedupeKey)).sort((a, b) => b.ms - a.ms || a.index - b.index).slice(0, requestedLimit);
const out = selected.map(r => r.value);
out.__bbDates = selected.map(r => r.date);
out.__bbCompetitionTags = selected.map(r => r.tag);
out.__bbEventIds = selected.map(r => r.id);
out.__bbEventKeys = selected.map(r => r.dedupeKey);
out.__bbP3Eligible = true;
out.__bbP3Meta = {
status: "VALIDATED",
cutoffMs: cutoff,
competitionId: competitionId,
requestedLimit: requestedLimit,
rawCount: rawCount,
fetchedCount: rawCount,
alignedRecordCount: alignedRecordCount,
validCandidateCount: validCandidateCount,
uniqueValidatedCount: uniqueValidatedCount,
selectedCount: selected.length,
consumedCount: null,
consumptionStatus: "NOT_MEASURED_BY_HISTORY_SELECTOR",
identicalDuplicates: identicalDuplicates,
duplicateConflicts: Array.from(conflicts),
duplicateConflictCount: conflictCount,
dropped: Object.assign({}, dropped),
policy: "strict cutoff + exact competition + completed event + aligned identity/date + provider-qualified identity"
};
return out;
}
function bbP3HistoryProvenance(side, root, marketKey) {
try {
return isFetchedAuthoritative(side, root, marketKey) ? "VERIFIED_EVENT_LEDGER" : "USER_ASSERTED_UNVERIFIED";
} catch (_provError) {
return "USER_ASSERTED_UNVERIFIED";
}
}
