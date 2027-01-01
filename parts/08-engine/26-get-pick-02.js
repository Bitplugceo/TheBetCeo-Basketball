/* PART of index.html. */
function computeEffectivePointThreshold(league, marketKey, signedEdge, context = {}) {
const mk = String(marketKey || "ft").toLowerCase();
const directionalMarket = mk === "winner" || mk === "handicap" || context?.directionalMarket === true;
const pointThreshold = /^(winner|handicap)$/.test(mk) ? bbMarginMarketThreshold(league, mk) : getLeagueEdgePointThreshold(league, mk);
let blowoutMultApplied = 1;
let effective = pointThreshold;
if (bbStrictFinite(context?.blowoutGap)) {
const gapParam = getParam("pickBlowoutGapThreshold", league, mk) ?? getParam("ftBlowoutGapThreshold", league, mk) ?? 15;
const gapThreshold = Math.min(Number(gapParam), BB_PROTECTED_EDGE_POLICY.blowoutGapMax);
const configuredMult = Number(getParam("pickBlowoutThresholdMult", league, mk) ?? 1.15);
const blowoutMult = Math.max(Number.isFinite(configuredMult) ? configuredMult : 1.15, BB_PROTECTED_EDGE_POLICY.blowoutMultFloor);
if (Number(context.blowoutGap) > gapThreshold) {
effective *= blowoutMult;
blowoutMultApplied = blowoutMult;
}
}
const underThresholdAdd = !directionalMarket && bbStrictFinite(signedEdge) && Number(signedEdge) < 0 ? Number.isFinite(Number(BB_PROTECTED_EDGE_POLICY.underThresholdAdd)) ? Number(BB_PROTECTED_EDGE_POLICY.underThresholdAdd) : 0 : 0;
effective += underThresholdAdd;
const _strong = directionalMarket ? NaN : bbLeagueEdgeTierValue(league, mk, "strong");
return {
base: pointThreshold,
strong: Number.isFinite(_strong) ? _strong : null,
overThresholdAdd: 0,
underThresholdAdd: underThresholdAdd,
underFactor: 1,
directionalMarket: directionalMarket,
blowoutMult: blowoutMultApplied,
effective: effective
};
}
var BB_EDGE_THRESHOLD_TOLERANCE_POINTS = .05;
function getPick(edge, line, league, marketKey, context = {}) {
const mk = String(marketKey || "ft").toLowerCase();
const ctx = context && typeof context === "object" ? context : {};
delete ctx.noPlayReason;
ctx.scaledEdge = null;
ctx.effectiveThreshold = null;
ctx.baseThreshold = null;
ctx.thresholdDetails = null;
ctx.dataErrorSuspect = false;
ctx.strongThreshold = null;
ctx.strongEdge = false;
if (!/^(?:winner|ft|h1|h2|team_a|team_b|h1_team_a|h1_team_b|hq|lq|q[1-4]|q1_team_[ab])$/.test(mk)) {
ctx.noPlayReason = mk === "handicap" ? "margin markets must use getMarginPick" : "unknown market";
return "NO PLAY";
}
if (mk === "winner") {
ctx.noPlayReason = "margin markets must use getMarginPick";
return "NO PLAY";
}
if (/^(?:h1|h2|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/.test(mk)) {
const _periodElig = getLeagueMarketEligibility(league, mk);
if (!_periodElig.playable) {
ctx.noPlayReason = _periodElig.reason || "Period-dependent market is NO PLAY until the league format is verified.";
return "NO PLAY";
}
}
if (!bbStrictFinite(line) || Number(line) <= 0) {
ctx.noPlayReason = "missing/invalid market line";
return "NO PLAY";
}
if (!bbStrictFinite(edge)) {
ctx.noPlayReason = "missing/invalid edge";
return "NO PLAY";
}
const _lineBands = typeof getLineSanityBands === "function" ? getLineSanityBands(league) : null;
const _lineBandKey = /^(ft)$/.test(mk) ? "ft" : /^(h1|h2)$/.test(mk) ? "h1" : /^(team_a|team_b)$/.test(mk) ? "team" : /^(h1_team_a|h1_team_b)$/.test(mk) ? "h1Team" : null;
const _lineBand = _lineBandKey && _lineBands ? _lineBands[_lineBandKey] : null;
const _quarterLineBad = /^q[1-4]$/.test(mk) && (Number(line) < 20 || Number(line) > 90);
const _quarterTeamLineBad = /^q1_team_[ab]$/.test(mk) && (Number(line) < 5 || Number(line) > 50);
if ((_quarterLineBad || _quarterTeamLineBad || _lineBand && (Number(line) < Number(_lineBand[0]) * .75 || Number(line) > Number(_lineBand[1]) * 1.25))) {
ctx.dataErrorSuspect = true;
ctx.noPlayReason = "data error suspect: market line " + Number(line) + " is outside the broad sanity range for " + mk;
return "NO PLAY";
}
const scaledEdge = Number(edge);
ctx.scaledEdge = scaledEdge;
ctx.otAllowance = 0;
const thresholdInfo = computeEffectivePointThreshold(league, mk, scaledEdge, ctx);
/* LOCKED #102 (owner, 1 Jan 2027): edge as percentage of the bookmaker's line, points still shown. A fixed points bar is unfair across
   low/high totals (6.5 pts on a 130 line is far bigger than on 230), so the required edge is the smaller of the points threshold and
   line x pct (ft 3.5%, halves/team 5%, quarters 6%). High totals keep today's bar; low totals become comparable. */
const BB_EDGE_PCT = /^(h1|h2|team_a|team_b|h1_team_a|h1_team_b)$/.test(mk) ? 0.05 : /^(hq|lq|q[1-4]|q1_team_[ab])$/.test(mk) ? 0.06 : 0.035;
const _pointsThreshold = Number(thresholdInfo && thresholdInfo.effective);
const threshold = Math.min(_pointsThreshold, Number(line) * BB_EDGE_PCT);
ctx.edgePctOfLine = Math.abs(scaledEdge) / Number(line); ctx.edgePctRequired = BB_EDGE_PCT; ctx.pointsThreshold = _pointsThreshold;
ctx.baseThreshold = Number(thresholdInfo && thresholdInfo.base);
ctx.effectiveThreshold = threshold;
ctx.thresholdDetails = thresholdInfo;
if (!Number.isFinite(threshold) || threshold <= 0) {
ctx.noPlayReason = "invalid/nonpositive edge threshold";
return "NO PLAY";
}
const minEdge = Number(BB_PROTECTED_EDGE_POLICY.minAbsoluteEdge);
if (Math.abs(scaledEdge) + 1e-9 < minEdge) {
ctx.noPlayReason = "absolute edge " + Math.abs(scaledEdge).toFixed(2) + " pts below " + minEdge.toFixed(2) + "-point floor";
return "NO PLAY";
}
const _edgeTolerance = Math.max(0, Math.min(.05, Number(BB_EDGE_THRESHOLD_TOLERANCE_POINTS) || 0));
