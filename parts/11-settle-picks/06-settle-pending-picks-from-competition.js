/* PART of index.html. */
/* Design: many games may finish in one go; the counters are worked out once after them. */
let g_bbStatsTimer = 0;
function bbStatsSoon() {
if (g_bbStatsTimer) return;
g_bbStatsTimer = setTimeout(() => {
g_bbStatsTimer = 0;
try {
rebuildTrackerStats();
} catch (_e) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _e);
}
}, 0);
}
function settlePendingPicksFromCompetition(eventId, competition, gameFinal) {
if (!eventId || !competition) return false;
const explicitFinal = !!gameFinal && !bbEspnNotPlayed(competition.status);
const settlementCompetition = explicitFinal && !bbIsCompetitionFinalStatus(competition) ? Object.assign({}, competition, {
completed: true
}) : competition;
try {
bbShadowSettleFromCompetition(eventId, settlementCompetition, !!(gameFinal || bbIsCompetitionFinalStatus(settlementCompetition)));
} catch (_sh) { if (typeof trackerDebug === "function") trackerDebug("swallowed: shadowSettleFromCompetition", { error: String(_sh && _sh.message || _sh).slice(0, 200) }); }
competition = settlementCompetition;
const eid = String(eventId);
const active = Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : [];
const reopened = bbIsCompetitionFinalStatus(competition) ? [] : active.filter(p => p && String(p.eventId || "") === eid && bbEarlyWrong(p, competition));
const pending = active.filter(p => p && String(p.eventId || "") === eid && String(p.resultStatus || "pending").toLowerCase() === "pending" && bbCompetitionMatchesTrackedPick(p, competition));
const early = bbIsCompetitionFinalStatus(competition) ? active.concat(Array.isArray(g_trackerState?.archivedPicks) ? g_trackerState.archivedPicks : []).filter(p => p && String(p.eventId) === eid && (bbEarlySettled(p) || bbFinalSettled(p) && bbCompetitionMatchesTrackedPick(p, competition))) : [];
if (!pending.length && !early.length && !reopened.length) return false;
let changed = reopened.length > 0;
const changedPicks = reopened.slice();
early.forEach(p => {
if (!bbCheckWithFinal(p, competition)) return;
changed = true;
changedPicks.push(p);
});
const statusName = String(competition?.status?.type?.name || "");
const period = Number(competition?.status?.period || 0);
const _liveMetaHalf = typeof isEspnCompetitionLive === "function" ? isEspnCompetitionLive(competition && competition.status) : {
half: false
};
const isHalf = !!_liveMetaHalf.half || String(statusName).toUpperCase().includes("HALFTIME") || String(competition?.status?.type?.description || "").toUpperCase().includes("HALFTIME");
const completed = !bbEspnNotPlayed(competition?.status) && !!(gameFinal || bbIsCompetitionFinalStatus(competition));
pending.forEach(pick => {
const mk = String(pick.marketKey || "").toLowerCase();
const periodDone = completed || typeof isPickPeriodComplete === "function" && isPickPeriodComplete(pick.marketKey, period, isHalf, completed, getLeagueRegulationPeriods(pick.league || ""), competition?.status?.displayClock, [ statusName, competition?.status?.type?.description, competition?.status?.type?.shortDetail ].filter(Boolean).join(" "));
const _explicitVoid = bbSettleExplicitVoid(pick, competition);
if (!_explicitVoid && !completed && !(isPeriodAutoSettleMarket(mk) && periodDone && bbEarlySure(eid, mk, competition, pick.league))) {
if (!bbSettleDecided(pick, competition)) return;
changed = true;
changedPicks.push(pick);
trackerDebug("live-board settled pick", { eventId: pick.eventId, market: pick.marketKey, result: pick.resultStatus, actual: pick.soFar || pick.actualScore, source: "decided" });
return;
}
const settled = settleTrackedPickFromCompetition(pick, competition, !completed);
if (applyAutoSettleStatus(pick, settled, completed ? "api_scoreboard" : "api_period_live")) {
changed = true;
changedPicks.push(pick);
trackerDebug("live-board settled pick", {
eventId: pick.eventId,
market: pick.marketKey,
result: settled,
actual: pick.actualScore,
source: completed ? "final" : "period"
});
}
});
if (changed) {
g_trackerState.updatedAt = (new Date).toISOString();
bbStatsSoon();
try {
if (typeof forceTrackerSaveNow === "function") queueSettleSave(changedPicks);
bbRecordSettledResults(changedPicks);
} catch (_s) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _s);
}
}
return changed;
}
const BB_SETTLE_MIN_FT_TOTAL = 45;
const BB_SETTLE_POSTPONE_VOID_MS = 48 * 60 * 60 * 1e3;
function bbSettleNum(v) {
if (v === null || v === undefined || v === "") return NaN;
const raw = typeof v === "object" ? v.value ?? v.displayValue : v;
if (!bbStrictFinite(raw)) return NaN;
const n = Number(raw);
return Number.isInteger(n) ? n : NaN;
}
