/* PART of index.html. */
function bbSignalModelParams(league, marketKey) {
marketKey = String(marketKey || "").trim().toLowerCase() || "ft";
const bucket = bbSignalBucket(marketKey);
/* Design: Signals learnt from settled picks are research only; live changes come only through the evidence engine. */
const baseSd = Number(BB_SIGNAL_SD_DEFAULTS[marketKey] || BB_SIGNAL_SD_DEFAULTS[bucket] || 12);
const _spreadOf = bucket === "winner" ? BB_MARGIN_SPREAD : BB_LEAGUE_SPREAD;
const leagueScaledDefaultSd = baseSd * (_spreadOf[normalizeLeagueKey(league)] || _spreadOf.default);
const leagueScaledDefaultK = Number(BB_SIGNAL_K_DEFAULTS[bucket] || .25);
let forecastErrorProfile = null;
try {
const _ctx = typeof AppState !== "undefined" ? AppState.context?.data || {} : {};
const _fixture = _ctx.fixtureMeta || _ctx.fixture || _ctx.matchMeta || _ctx.eventMeta || {};
const _competitionId = typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(_ctx) : String(_fixture.competitionId || _ctx.competitionId || "");
const _seasonId = typeof bbModelSeasonId === "function" ? bbModelSeasonId(_ctx) : "";
const _cutoff = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, _ctx) : NaN;
const _teamA = _fixture.teamAName || _fixture.teamA || _ctx.teamAName || _ctx.A?.teamName || _ctx.A?.name || "";
const _teamB = _fixture.teamBName || _fixture.teamB || _ctx.teamBName || _ctx.B?.teamName || _ctx.B?.name || "";
const _modelVersion = typeof getCurrentPipelineCompatId === "function" ? String(getCurrentPipelineCompatId() || "") : "";
const _bridge = typeof window !== "undefined" ? window.__bbALBridge : null;
if (_bridge && typeof _bridge.forecastErrorProfile === "function") {
forecastErrorProfile = _bridge.forecastErrorProfile(league, String(marketKey || "ft").toLowerCase(), _competitionId, _seasonId, _teamA, _teamB, leagueScaledDefaultSd, _cutoff, _modelVersion);
}
} catch (_forecastErrorRead) {
forecastErrorProfile = null;
}
const _ledgerSd = forecastErrorProfile && forecastErrorProfile.usable === true && bbStrictFinite(forecastErrorProfile.sd) && Number(forecastErrorProfile.sd) > 0 ? Number(forecastErrorProfile.sd) : NaN;
const _servedSd = leagueScaledDefaultSd;
const _servedSource = "league-scaled default spread";
return {
k: leagueScaledDefaultK,
a: 0,
sd: _servedSd,
probabilitySD: _servedSd,
forecastErrorSD: Number.isFinite(_ledgerSd) ? _ledgerSd : null,
n: 0,
source: _servedSource,
forecastErrorN: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.n) ? Number(forecastErrorProfile.n) : 0,
forecastErrorMarketN: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.marketN) ? Number(forecastErrorProfile.marketN) : 0,
forecastErrorLeagueN: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.leagueN) ? Number(forecastErrorProfile.leagueN) : 0,
forecastErrorCompetitionN: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.competitionN) ? Number(forecastErrorProfile.competitionN) : 0,
forecastErrorTeamN: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.teamN) ? Number(forecastErrorProfile.teamN) : 0,
forecastErrorMatchupN: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.matchupN) ? Number(forecastErrorProfile.matchupN) : 0,
forecastErrorBias: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.bias) ? Number(forecastErrorProfile.bias) : null,
forecastErrorMae: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.mae) ? Number(forecastErrorProfile.mae) : null,
forecastErrorRmse: forecastErrorProfile && bbStrictFinite(forecastErrorProfile.rmse) ? Number(forecastErrorProfile.rmse) : null,
forecastErrorScope: forecastErrorProfile && forecastErrorProfile.scope ? String(forecastErrorProfile.scope) : null,
forecastErrorSource: Number.isFinite(_ledgerSd) ? String(forecastErrorProfile.source || "verified pregame final all-market forecast errors") : null
};
}
function bbUnsupportedSplitSettlementLine(line) {
if (!bbStrictFinite(line)) return false;
const x = Number(line), frac = Math.abs(x - Math.floor(x));
return Math.abs(frac - .25) < 1e-9 || Math.abs(frac - .75) < 1e-9;
}
function bbResolveKnownPushProbability(candidate) {
const c = candidate && typeof candidate === "object" ? candidate : {};
const rawLine = c.displayLineUsed != null ? c.displayLineUsed : c.lineAtPick != null ? c.lineAtPick : c.line;
if (bbStrictFinite(rawLine) && bbUnsupportedSplitSettlementLine(rawLine)) return NaN;
const explicit = c.pushProbability != null ? c.pushProbability : c.push;
if (explicit != null && explicit !== "") return bbStrictFinite(explicit) && Number(explicit) >= 0 && Number(explicit) < 1 ? Number(explicit) : NaN;
const mk = String(c.marketKey || c.market || "").toLowerCase();
if (mk === "winner") return 0;
if (!bbStrictFinite(rawLine)) return NaN;
const frac = Math.abs(Number(rawLine) - Math.floor(Number(rawLine)));
return Math.abs(frac - .5) < 1e-9 ? 0 : NaN;
}
function bbConditionalWinProbability(winProbability, pushProbability) {
if (!bbStrictFinite(winProbability) || Number(winProbability) < 0 || Number(winProbability) > 1) return NaN;
const push = pushProbability == null || pushProbability === "" ? NaN : bbStrictFinite(pushProbability) ? Number(pushProbability) : NaN;
if (!(push >= 0 && push < 1)) return NaN;
return Math.min(1, Math.max(0, Number(winProbability) / (1 - push)));
}
