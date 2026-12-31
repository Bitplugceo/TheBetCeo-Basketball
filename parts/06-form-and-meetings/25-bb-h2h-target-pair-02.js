/* PART of index.html. */
function bbH2HVerifyEventCompetition(actualId, selectedIds) {
const a = bbH2HCleanId(actualId);
const sel = (Array.isArray(selectedIds) ? selectedIds : [ selectedIds ]).map(bbH2HCleanId).filter(Boolean);
return {
competitionId: a,
verified: !!a && sel.length > 0 && sel.indexOf(a) >= 0
};
}
