/* PART of index.html. */
function archiveExpiredTrackedPicks() {
const active = Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks : [];
const archived = Array.isArray(AppState.tracker.state.archivedPicks) ? AppState.tracker.state.archivedPicks : [];
const now = Date.now();
const cutoffMs = TRACKER_SETTLED_VISIBLE_MS;
const stripHeavyData = pick => {
const lean = {
...pick
};
if (lean.diagnostics) {
lean.godsEyeMemory = {
pace: lean.diagnostics.pace,
netA: lean.diagnostics.netA,
netB: lean.diagnostics.netB,
aVol: lean.diagnostics.aVol,
bVol: lean.diagnostics.bVol
};
}
delete lean.diagnostics;
delete lean.massacre;
delete lean.trackerFeedback;
delete lean.teamMemory;
delete lean.intelligence;
delete lean.shadowIntelligence;
return lean;
};
const keepActive = [];
const moveToArchived = [];
let changed = false;
active.forEach(pick => {
const p = ensureTrackedPickKeys({
...pick
});
const isSettled = [ "win", "loss", "push" ].includes(String(p.resultStatus || "").toLowerCase());
const gameTs = safeParseDate(p.eventDate) || safeParseDate(p.createdAt) || 0;
const settledTs = safeParseDate(p.settledAt) || safeParseDate(p.manualSettledAt) || 0;
const refTs = isSettled ? gameTs > 0 && gameTs <= now ? gameTs : settledTs > 0 && settledTs <= now ? settledTs : 1 : gameTs;
const isExpired = refTs > 0 && now - refTs >= cutoffMs;
const isGhost = isSettled && gameTs > 0 && (now - gameTs) / (1e3 * 60 * 60 * 24) > 7;
if (isSettled && isExpired || isGhost) {
moveToArchived.push(stripHeavyData(p));
changed = true;
} else {
keepActive.push(p);
}
});
if (changed) {
const seen = new Set(archived.filter(Boolean).map(p => makeTrackedSignature(p)));
moveToArchived.forEach(p => {
const sig = makeTrackedSignature(p);
if (sig && !seen.has(sig)) {
seen.add(sig);
archived.unshift(p);
}
});
AppState.tracker.state.activePicks = keepActive;
const _retained = bbTrackerRetainArchive(archived, AppState.tracker.state.lifetimeLedger || bbTrackerLedgerEmpty("legacy_unmeasured"), {
age: true,
now: now,
deleted: AppState.tracker.state.deletedSignatures
});
AppState.tracker.state.archivedPicks = _retained.kept;
AppState.tracker.state.lifetimeLedger = _retained.ledger;
rebuildTrackerStats();
saveTrackerStateToLocal().catch(() => {});
}
if (g_settlementDebugLog.size > 200) {
[ ...g_settlementDebugLog.keys() ].slice(0, g_settlementDebugLog.size - 150).forEach(k => g_settlementDebugLog.delete(k));
}
return changed;
}
function bbTrackerRepairWomensLeaguePurge(pick) {
const leagueRaw = String(pick && pick.league || "").trim();
if (!leagueRaw) return false;
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueRaw) : leagueRaw.toLowerCase().trim();
if (typeof bbWomensLeagueAllowed === "function" && bbWomensLeagueAllowed(key)) return false;
if ([ "wnba", "wnba_pre", "usa_wnba_commissioners_cup", "ncaaw", "usa_ncaa_division_i_national_championship_women" ].includes(key)) return false;
if (typeof bbIsWomensCompetitionLabel === "function" && bbIsWomensCompetitionLabel(leagueRaw)) return true;
return false;
}
