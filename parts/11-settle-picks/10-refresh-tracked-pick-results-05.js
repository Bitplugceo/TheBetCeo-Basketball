/* PART of index.html. */
const _isPeriodMarket = isPeriodAutoSettleMarket(pick.marketKey);
if (_periodDone && _isPeriodMarket && bbEarlySure(pick.eventId, pick.marketKey, competition, pick.league)) {
const midSettled = settleTrackedPickFromCompetition(pick, competition, true);
if (bbIsCommitSafeSettlementStatus(midSettled) && pick.resultStatus !== midSettled) {
pick.resultStatus = midSettled;
pick.settledAt = (new Date).toISOString();
pick.settlementSource = "api_period";
pick.settledVersion = ENGINE_MODEL_VERSION;
pick.updatedAt = pick.settledAt;
changed = true;
changedPicks.push(pick);
if (!eventStillHasPendingPicks(pick.eventId, pick)) {
g_liveGameStatus.delete(pick.eventId);
}
g_settlementDebugLog.set(_dbgKey, {
pick: `${pick.homeTeam} vs ${pick.awayTeam} · ${pick.marketKey}`,
eventId: pick.eventId,
status: `✅ PERIOD SETTLED: ${midSettled.toUpperCase()}`,
apiFinal: false,
clock: clock,
period: period,
settled: midSettled,
actual: pick.actualScore,
line: pick.lineAtPick || pick.line,
ts: bbFmt12Time(new Date, true)
});
trackerDebug("period-settled pick", {
eventId: pick.eventId,
market: pick.marketKey,
result: midSettled,
actual: pick.actualScore
});
}
}
}
}
if (g_settlementDebugLog.size > 200) {
const keysToDelete = [ ...g_settlementDebugLog.keys() ].slice(0, g_settlementDebugLog.size - 150);
keysToDelete.forEach(k => g_settlementDebugLog.delete(k));
}
});
}
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const archivedChanged = archiveExpiredTrackedPicks();
if (changed || archivedChanged) {
g_trackerState.updatedAt = (new Date).toISOString();
rebuildTrackerStats();
await forceTrackerSaveNow(changedPicks);
bbRecordSettledResults(changedPicks);
try { window.__bbSettlePassAt = Date.now(); } catch (_sp) {}
if (window.bbBreath) await window.bbBreath();
renderTrackedPicks();
}
} catch (err) {
console.error("[BB Engine] refresh failed", err);
}
}
