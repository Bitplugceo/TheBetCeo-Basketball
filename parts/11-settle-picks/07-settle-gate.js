/* PART of index.html. */
function bbSettleGate(pick, competition, allowPartialSettlement) {
if (!pick || !competition) return {
ok: false,
reason: "no data"
};
const _mk = String(pick.marketKey || "").trim().toLowerCase();
const _periodDependent = bbSettleIsH1Market(_mk) || _mk === "h2" || bbQxIsKey(_mk) || /^q1_team_[ab]$/.test(_mk);
const _periods = getLeagueRegulationPeriods(pick.league || "");
const _eligibility = getLeagueMarketEligibility(pick.league || "", _mk);
if (!_eligibility.playable) return {
ok: false,
reason: _eligibility.reason || "market is not eligible for this league"
};
if (_periodDependent && _periods !== 2 && _periods !== 4) return {
ok: false,
reason: "unknown league regulation-period format; period market settlement blocked"
};
if ((bbQxIsKey(_mk) || /^q1_team_[ab]$/.test(_mk)) && _periods !== 4) return {
ok: false,
reason: "quarter market requires four verified regulation periods"
};
const final = bbIsCompetitionFinalStatus(competition);
if (!final && /^(h2|q4|hq|lq)$/.test(_mk)) return {
ok: false,
reason: "official final game status required for H2/Q4/highest-quarter/lowest-quarter settlement"
};
let sumFits = false;
const sc = bbSettleScoresFromCompetition(pick, competition, allowPartialSettlement);
if (!sc) return {
ok: false,
reason: "no competitors"
};
const h1 = bbSettleIsH1Market(pick.marketKey);
const _earlyQ = /^q[1-3]$/.test(_mk) || /^q1_team_[ab]$/.test(_mk);
if (!final && !(allowPartialSettlement && (h1 || _earlyQ))) return {
ok: false,
reason: "not finished"
};
if (_earlyQ && !final) {
const _cc = competition.competitors || [], [ _hh, _aa ] = bbTwoSides(_cc), _qi = Number(_mk.charAt(1)) - 1;
const _g = r => {
const x = r && r.linescores && r.linescores[_qi];
const raw = x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x;
return bbStrictFinite(raw) ? Number(raw) : NaN;
};
