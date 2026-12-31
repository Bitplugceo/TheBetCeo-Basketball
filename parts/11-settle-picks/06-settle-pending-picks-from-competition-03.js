/* PART of index.html. */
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
