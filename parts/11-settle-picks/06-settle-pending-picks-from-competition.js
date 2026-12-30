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
function bbSettleScoresFromCompetition(pick, competition, allowPartialSettlement = false) {
const comps = competition && competition.competitors || [];
const [ home, away ] = bbTwoSides(comps);
if (!home || !away) return null;
const ftH = bbSettleNum(home.score), ftA = bbSettleNum(away.score);
const lsH = Array.isArray(home.linescores) ? home.linescores : [];
const lsA = Array.isArray(away.linescores) ? away.linescores : [];
let h1H = NaN, h1A = NaN;
const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(pick && pick.league) : getLeagueRegulationPeriods(pick && pick.league || "");
const _eligibility = getLeagueMarketEligibility(pick && pick.league || "", pick && pick.marketKey || "");
if (!_eligibility.playable) return null;
const status = competition && competition.status;
const period = Number(status && status.period || 0);
const halfInfo = typeof isEspnCompetitionLive === "function" ? isEspnCompetitionLive(status) : {
half: /HALFTIME|HALF TIME|\bHT\b/i.test(String(status && (status.type?.name || status.type?.description) || ""))
};
const statusText = [ status?.type?.name, status?.type?.description, status?.type?.shortDetail, status?.displayClock ].filter(Boolean).join(" ");
const h1PeriodComplete = !!allowPartialSettlement && isPickPeriodComplete(pick && pick.marketKey, period, !!halfInfo.half, false, regP, status?.displayClock, statusText);
if (lsH.length === lsA.length && lsH.length >= 1) {
if (regP === 2) {
h1H = bbSettleNum(lsH[0]);
h1A = bbSettleNum(lsA[0]);
} else if (regP === 4 && (lsH.length >= 4 || h1PeriodComplete && lsH.length >= 2)) {
const q1H = bbSettleNum(lsH[0]), q2H = bbSettleNum(lsH[1]);
const q1A = bbSettleNum(lsA[0]), q2A = bbSettleNum(lsA[1]);
if ([ q1H, q2H, q1A, q2A ].every(Number.isFinite)) {
h1H = q1H + q2H;
h1A = q1A + q2A;
}
} else if (regP === 4 && h1PeriodComplete && period === 2 && lsH.length === 1) {
const q1H = bbSettleNum(lsH[0]), q1A = bbSettleNum(lsA[0]);
if (Number.isFinite(ftH) && Number.isFinite(ftA) && Number.isFinite(q1H) && Number.isFinite(q1A) && ftH >= q1H && ftA >= q1A) {
h1H = ftH;
h1A = ftA;
}
}
}
if (!Number.isFinite(h1H) || !Number.isFinite(h1A)) {
h1H = NaN;
h1A = NaN;
}
const final = bbIsCompetitionFinalStatus(competition);
let h2H = NaN, h2A = NaN;
if (final && lsH.length === lsA.length) {
if (regP === 4 && lsH.length >= 4) {
const q3H = bbSettleNum(lsH[2]), q4H = bbSettleNum(lsH[3]);
const q3A = bbSettleNum(lsA[2]), q4A = bbSettleNum(lsA[3]);
if ([ q3H, q4H, q3A, q4A ].every(Number.isFinite)) {
h2H = q3H + q4H;
h2A = q3A + q4A;
}
} else if (regP === 2 && lsH.length >= 2) {
h2H = bbSettleNum(lsH[1]);
h2A = bbSettleNum(lsA[1]);
}
}
return {
ftH: ftH,
ftA: ftA,
h1H: h1H,
h1A: h1A,
h2H: h2H,
h2A: h2A,
final: final
};
}
function bbSettleIsH1Market(mk) {
const k = String(mk || "").toLowerCase();
return k === "h1" || k.startsWith("h1_");
}
/* the two teams of a game, home first; a missing word home or away is worked out from the other team */
function bbTwoSides(list) {
const l = (Array.isArray(list) ? list : []).filter(Boolean), is = (c, w) => String(c.homeAway || "").toLowerCase() === w;
const home = l.find(c => is(c, "home")) || l.find(c => !is(c, "away")), away = l.find(c => is(c, "away") && c !== home) || l.find(c => c !== home && !is(c, "home"));
return home && away ? [ home, away ] : [];
}
function bbWholeScore(v) {
const raw = v !== null && typeof v === "object" ? v.value ?? v.displayValue : v;
if (!bbStrictFinite(raw) || !/^\s*\d+(?:\.0+)?\s*$/.test(String(raw))) return NaN;
return Number.isSafeInteger(Number(raw)) ? Number(raw) : NaN;
}
function bbSettleFtPlausible(a, b) {
return Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0 && a + b >= BB_SETTLE_MIN_FT_TOTAL;
}
function bbSettleH1Plausible(a, b) {
return Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0;
}
function bbSettleFinalPeriodsReconcile(pick, competition, scores) {
try {
const competitors = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
const home = competitors.find(c => c && c.homeAway === "home") || competitors[0];
const away = competitors.find(c => c && c.homeAway === "away") || competitors[1];
if (!home || !away || !scores || scores.final !== true) return {
ok: false,
reason: "official_final_period_reconciliation_unavailable"
};
const regP = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(pick && pick.league || "") : NaN;
if (regP !== 2 && regP !== 4) return {
ok: false,
reason: "unknown_regulation_period_structure"
};
const h = Array.isArray(home.linescores) ? home.linescores : [], a = Array.isArray(away.linescores) ? away.linescores : [];
if (h.length !== a.length || h.length < regP) return {
ok: false,
reason: "missing_or_misaligned_final_period_scores"
};
const hn = h.map(bbSettleNum), an = a.map(bbSettleNum);
if (hn.some(v => !Number.isSafeInteger(v) || v < 0) || an.some(v => !Number.isSafeInteger(v) || v < 0)) return {
ok: false,
reason: "malformed_final_period_scores"
};
const regH = hn.slice(0, regP).reduce((x, y) => x + y, 0), regA = an.slice(0, regP).reduce((x, y) => x + y, 0);
const otH = hn.slice(regP).reduce((x, y) => x + y, 0), otA = an.slice(regP).reduce((x, y) => x + y, 0);
if (h.length > regP && regH !== regA) return {
ok: false,
reason: "regulation_score_not_tied_before_overtime"
};
if (regH + otH !== Number(scores.ftH) || regA + otA !== Number(scores.ftA)) return {
ok: false,
reason: "period_scores_do_not_reconcile_to_official_final"
};
if (regH > Number(scores.ftH) || regA > Number(scores.ftA)) return {
ok: false,
reason: "regulation_period_score_exceeds_official_final"
};
return {
ok: true,
regulationPeriods: regP,
periodCount: h.length,
regulationHome: regH,
regulationAway: regA,
overtimeHome: otH,
overtimeAway: otA
};
} catch (_settlePeriodReconcileError) {
return {
ok: false,
reason: "final_period_reconciliation_exception"
};
}
}
/* "now": this game will never be played. "wait": it may still be played, so it is void 48 hours after its start. "": neither */
function bbNotPlayedKind(status) {
const t = status && typeof status === "object" ? status.type || status : { name: status }, words = [ t.name, t.description ].map(x => String(x || "")).join(" ");
if (/cancel|abandon|walkover|forfeit|\bvoid|no[ _-]?contest|not[ _-]?played|retired|disqualif/i.test(words + " " + String(t.shortDetail || ""))) return "now";
return /postpon|suspend|delay|interrupt/i.test(words) ? "wait" : "";
}
function bbSettleExplicitVoid(pick, competition) {
const kind = bbNotPlayedKind(competition && competition.status);
if (kind !== "wait") return kind === "now";
const raw = pick && (pick.eventDate || pick.gameDate || pick.startTime) || "", start = /^\d{10,13}$/.test(String(raw).trim()) ? Number(raw) * (String(raw).trim().length < 12 ? 1e3 : 1) : Date.parse(raw);
return Number.isFinite(start) && Date.now() - start > BB_SETTLE_POSTPONE_VOID_MS;
}
