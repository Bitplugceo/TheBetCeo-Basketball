/* PART of index.html. */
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
