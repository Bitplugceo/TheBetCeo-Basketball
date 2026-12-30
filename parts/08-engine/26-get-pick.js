/* PART of index.html. */
function validateLines(league, ftLine, h1Line, aLine, bLine, h1aLine = null, h1bLine = null) {
const bands = getLineSanityBands(league);
const checks = [ [ ftLine, "FT Total", bands.ft ], [ h1Line, "1H Total", bands.h1 ], [ aLine, "Team A Total", bands.team ], [ bLine, "Team B Total", bands.team ], [ h1aLine, "1H Team A Total", bands.h1Team ], [ h1bLine, "1H Team B Total", bands.h1Team ] ];
const warnings = [];
checks.forEach(([v, label, band]) => {
if (v == null || v === "" || !bbStrictFinite(v) || !Array.isArray(band)) return;
if (Number(v) < band[0] || Number(v) > band[1]) {
const warning = {
type: "line_sanity",
severity: "warning",
league: String(league || ""),
label: label,
line: Number(v),
expectedRange: band.slice(),
message: `${label} ${Number(v)} is outside the expected ${band[0].toFixed(1)}–${band[1].toFixed(1)} range for this league. Please check it.`
};
warnings.push(warning);
engineDebug("Book line outside sanity band — accepted as authoritative input", warning);
}
});
return warnings;
}
function validateLinesFromExtracted(league, lines = {}) {
return validateLines(league, lines.ftLine, lines.h1Line, lines.aLine, lines.bLine, lines.h1aLine, lines.h1bLine);
}
function getResolvedInputSource(side, contextRoot = null, marketKey = "ft") {
try {
const root = contextRoot || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const mk = String(marketKey || "ft").toLowerCase();
const clean = v => String(v || "").trim().toLowerCase();
const byMarket = clean(root?.[side]?.dataSourceByMarket?.[mk]), metaSource = clean(g_fetchMeta?.[side]?.[mk]?.source);
return byMarket || (metaSource !== "manual" ? metaSource : "") || clean(root?.[side]?.dataSource) || metaSource || "manual";
} catch (_eSource) {
return "manual";
}
}
const BB_FETCHED_PROVIDERS = new Set([ "espn", "sportradar", "euroleague", "korea_kbl" ]);
function isFetchedAuthoritative(side, contextRoot = null, marketKey = "ft") {
const source = getResolvedInputSource(side, contextRoot, marketKey);
return BB_FETCHED_PROVIDERS.has(source);
}
function setTeamInputIntegrityTag(side, stats) {
try {
try {
if (typeof bbRefreshHomeVenueReadouts === "function") bbRefreshHomeVenueReadouts();
} catch (_eHvrTag) {}
if (side !== "A" && side !== "B") return;
const id = side === "A" ? "aIntegrityTag" : "bIntegrityTag";
const el = document.getElementById(id);
if (!el) return;
const q = stats?.inputIntegrity || null;
const count = Math.max(0, Math.min(10, Math.floor(Number(q?.completeOverall) || 0)));
if (q?.ok && count >= 10) {
el.style.display = "inline";
el.style.color = "#2f8f4a";
el.textContent = "· " + count + "/10 aligned";
} else if (q && count > 0) {
el.style.display = "inline";
el.style.color = "#d98a00";
el.textContent = "· " + count + "/10 aligned";
} else {
el.style.display = "none";
}
} catch (_eTag) {}
}
function getOverallSeries(side, limit, contextData = null, manualOverride = null) {
const fieldId = side === "A" ? "aFTScored" : "bFTScored";
const root = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const ctx = root?.[side]?.overall || null;
if (isFetchedAuthoritative(side, root) && ctx) {
const raw = ctx.ftScored5;
const dates = ctx.ftScoredDates5;
if (Array.isArray(raw) && raw.length && Array.isArray(dates) && dates.length === raw.length) {
const values = raw.slice(0, 10), dateValues = dates.slice(0, 10), tags = bbTagsForSeries(ctx, values, dateValues, "ft");
const selected = bbP3SelectValidatedHistory(values, dateValues, tags, root, 10, "ft", bbP3ResolveTeamId(root, side), bbP3ResolveCompetitionId(root, side));
if (selected.length) return selected;
}
const ledger = typeof bbP3SelectCanonicalLedgerSeries === "function" ? bbP3SelectCanonicalLedgerSeries(side, ctx, root, "ft", "scored", 10) : [];
if (ledger.length) return ledger;
if (typeof engineDebug === "function") engineDebug("P3 overall history refused: L10 canonical history unavailable or identity/cutoff mismatch", {
side: side,
raw: Array.isArray(raw) ? raw.length : 0,
dates: Array.isArray(dates) ? dates.length : 0,
teamId: bbP3ResolveTeamId(root, side),
competitionId: bbP3ResolveCompetitionId(root, side)
});
return [];
}
const manualRaw = Array.isArray(manualOverride) ? manualOverride : readLooseSeries(fieldId);
return manualRaw.filter(v => bbStrictFinite(v) && Number(v) >= 0).slice(0, BB_LIVE_FORM_WINDOW).map(Number);
}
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
const threshold = Number(thresholdInfo && thresholdInfo.effective);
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
const _thresholdFloor = Math.max(0, threshold - _edgeTolerance);
if (Math.abs(scaledEdge) + 1e-9 < _thresholdFloor || scaledEdge === 0) {
ctx.noPlayReason = "edge " + (scaledEdge > 0 ? "+" : "") + scaledEdge.toFixed(2) + " pts below required " + threshold.toFixed(2) + " pts (maximum allowed shortfall " + _edgeTolerance.toFixed(2) + " pts)";
ctx.nearThresholdAccepted = false;
return "NO PLAY";
}
ctx.thresholdTolerancePointsUsed = Math.max(0, threshold - Math.abs(scaledEdge));
ctx.nearThresholdAccepted = ctx.thresholdTolerancePointsUsed > 1e-9;
ctx.noPlayReason = null;
if (Number.isFinite(thresholdInfo.strong) && thresholdInfo.strong > 0) {
ctx.strongThreshold = Number(thresholdInfo.strong);
ctx.strongEdge = Math.abs(scaledEdge) + 1e-9 >= ctx.strongThreshold;
}
return scaledEdge > 0 ? "OVER " + displayLine(Number(line)) : "UNDER " + displayLine(Number(line));
}
