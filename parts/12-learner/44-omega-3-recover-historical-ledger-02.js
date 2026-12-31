/* PART of index.html. Inside installBBOmega, piece 3 of 19. */
const eventKey = [ league, competitionKey, eventId ].join("|");
let ev = cp.events[eventKey];
if (!ev) {
ev = cp.events[eventKey] = {
eventId: eventId,
league: league,
eventDateMs: kickoff,
teamA: teamA,
teamB: teamB,
teamAKey: nA,
teamBKey: nB,
roleA: b.roleA || "",
homeTeam: b.homeTeam || "",
awayTeam: b.awayTeam || "",
fixtureMeta: histFixtureMeta(b),
competition: comp,
markets: {},
sourceBatchIds: [],
captures: 0,
conflict: false
};
}
const reversed = histNorm(ev.teamA) === nB && histNorm(ev.teamB) === nA;
if (Math.floor(Number(ev.eventDateMs) / 6e4) !== Math.floor(kickoff / 6e4) || !reversed && (histNorm(ev.teamA) !== nA || histNorm(ev.teamB) !== nB)) {
ev.conflict = true;
changedEvents.add(eventKey);
exclude("EVENT_IDENTITY_CONFLICT", batchId);
processed.set(batchId, bid);
continue;
}
const swapRole = r => r === "home" ? "away" : r === "away" ? "home" : "";
const roleFromBatch = reversed ? swapRole(b.roleA) : b.roleA;
if (ev.roleA && roleFromBatch && ev.roleA !== roleFromBatch) { ev.roleA = ""; ev.roleConflict = true; } else if (!ev.roleA && !ev.roleConflict) ev.roleA = roleFromBatch || "";
ev.captures++;
if (kickoff > ev.eventDateMs) ev.eventDateMs = kickoff;
if (!histListsOk(ev.finalPeriods) || histListsOk(b.finalPeriods) && [ [ "team_a", b.finalPeriods.a ], [ "team_b", b.finalPeriods.b ] ].every(([ mk, list ]) => { const m = (Array.isArray(b.markets) ? b.markets : []).find(m => m && String(m.marketKey || "").toLowerCase() === mk && bbStrictFinite(m.actualValue)); return !m || list.reduce((s, v) => s + v, 0) === Number(m.actualValue); }))
if (b.finalPeriods) ev.finalPeriods = reversed ? { a: b.finalPeriods.b, b: b.finalPeriods.a } : b.finalPeriods;
if (ev.sourceBatchIds.indexOf(batchId) < 0) ev.sourceBatchIds.push(batchId);
const swapMarket = mk => reversed ? mk.replace(/team_([ab])$/, (_t, x) => "team_" + (x === "a" ? "b" : "a")) : mk;
const mRows = Array.isArray(b.markets) ? b.markets : [];
mRows.forEach(m => {
if (!m) return;
const originalMk = String(m.marketKey || "").toLowerCase();
if (String(m.gateClass || "").toUpperCase() === "MARGIN_BLOCK") {
const mid = batchId + "|" + originalMk;
if (!cp.marginBlockedIds[mid]) {
cp.marginBlockedIds[mid] = 1;
cp.marginBlockedRecords = (Number(cp.marginBlockedRecords) || 0) + 1;
}
}
if (/manually settled/i.test(String(m.settlementNote || "")) || m.manualSettlement === true || m.settlementSource === "manual") {
exclude("MANUAL_SETTLEMENT_NOT_AUTO_VERIFIED", batchId + "|" + originalMk);
return;
}
if (m.actualValue == null || !m.settledAt || !Number.isFinite(Date.parse(m.settledAt))) return;
const mk = swapMarket(originalMk);
if (!/^(team_a|team_b|ft|winner|h1_team_a|h1_team_b|q1_team_[ab])$/.test(mk)) return;
let value = bbStrictFinite(m.actualValue) ? Number(m.actualValue) : NaN;
if (!Number.isFinite(value) || (mk === "winner" ? Math.abs(value) > 200 || Math.abs(value - Math.round(value)) > 1e-6 : value < 0 || value > 400)) return;
if (reversed && mk === "winner") value = -value;
const stamp = Date.parse(m.settledAt), prior = ev.markets[mk];
if (!prior || stamp > Number(prior.stamp || 0)) ev.markets[mk] = {
value: value,
stamp: stamp,
settledAt: m.settledAt,
sourceBatchId: bid
}; else if (stamp === Number(prior.stamp || 0) && Math.abs(Number(prior.value) - value) > .01) ev.conflict = true;
});
changedEvents.add(eventKey);
if (!cp.eligibleBatchIds[batchId]) {
cp.eligibleBatchIds[batchId] = 1;
cp.eligibleBatches = (Number(cp.eligibleBatches) || 0) + 1;
}
processed.set(batchId, bid);
}
changedEvents.forEach(eventKey => {
const ev = cp.events[eventKey];
if (!ev || ev.conflict) {
exclude("SETTLEMENT_OR_IDENTITY_CONFLICT", eventKey);
delete store.games["learner:" + cyrb53(eventKey)];
removedFacts.add("learner:" + cyrb53(eventKey));
return;
}
const built = histEventRow(ev);
if (!built.row) {
ev.lastRecoveryReason = built.reason;
delete store.games["learner:" + cyrb53(eventKey)];
ownFacts.delete("learner:" + cyrb53(eventKey));
removedFacts.add("learner:" + cyrb53(eventKey));
return;
}
const row = built.row, gameId = "learner:" + cyrb53(eventKey);
row.id = gameId;
const normA = "learner:" + histNorm(ev.teamA).replace(/[^a-z0-9]+/g, "_");
