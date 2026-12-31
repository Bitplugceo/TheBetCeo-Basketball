/* PART of index.html. Inside installBBAutonomousLearner, piece 17 of 26. */
function bbALBuildInsights() {
if (bbALInsightsCache) return bbALInsightsCache;
const out = {
batches: g_bbAL.batches.length,
markets: 0,
settled: 0,
pending: 0,
unsettleable: 0,
plays: 0,
noPlays: 0,
wins: 0,
losses: 0,
pushes: 0,
observed: 0,
uniqueEvents: new Set,
leagueCounts: Object.create(null), marketCounts: Object.create(null), noIdCount: 0,
pregameEligible: 0,
trainingRows: 0,
changes: g_bbAL.changes.length,
activeCorrectionMarkets: 0,
activeThresholdBuckets: 0
};
g_bbAL.batches.forEach(b => {
out.uniqueEvents.add(b.eventKey);
if (!b.eventIdVerified) out.noIdCount++;
(b.markets || []).forEach(m => {
out.markets++;
if (m.decision === "PLAY") out.plays++; else out.noPlays++;
if (m.result) out.settled++; else if (m.settlementNote) out.unsettleable++; else out.pending++;
if (m.result === "WIN") out.wins++;
if (m.result === "LOSS") out.losses++;
if (m.result === "PUSH") out.pushes++;
if (m.result === "OBSERVED") out.observed++;
out.leagueCounts[b.league] = (out.leagueCounts[b.league] || 0) + 1;
out.marketCounts[m.marketKey] = out.marketCounts[m.marketKey] || {
logged: 0,
settled: 0,
wins: 0,
losses: 0,
noPlay: 0
};
out.marketCounts[m.marketKey].logged++;
if (m.result) out.marketCounts[m.marketKey].settled++;
if (m.result === "WIN") out.marketCounts[m.marketKey].wins++;
if (m.result === "LOSS") out.marketCounts[m.marketKey].losses++;
if (m.decision !== "PLAY") out.marketCounts[m.marketKey].noPlay++;
});
});
out.uniqueEvents = out.uniqueEvents.size;
out.trainingRows = out.pregameEligible = bbALAllTrainingRows().length;
out.activeCorrectionMarkets = Object.keys(g_bbAL.models).filter(k => g_bbAL.models[k] && g_bbAL.models[k].enabled).length;
out.activeThresholdBuckets = Object.keys(g_bbAL.thresholdMultipliers).filter(k => Math.abs((Number(g_bbAL.thresholdMultipliers[k]) || 1) - 1) > .001).length;
bbALInsightsCache = out;
return out;
}
