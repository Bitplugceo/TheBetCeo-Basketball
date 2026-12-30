/* PART of index.html. */
var BB_H2H_Q_IDS = Object.freeze([ "aQ1H2H", "bQ1H2H", "aQ2H2H", "bQ2H2H", "aQ3H2H", "bQ3H2H", "aQ4H2H", "bQ4H2H", "hqH2H", "lqH2H" ]);
function bbPickDir(p) {
var t = String(p && p.pick || "").toUpperCase();
if (t.indexOf("OVER") === 0) return "OVER";
if (t.indexOf("UNDER") === 0) return "UNDER";
if (/^(HOME|TEAM A)\b/.test(t)) return "HOME";
if (/^(AWAY|TEAM B)\b/.test(t)) return "AWAY";
return "";
}
function bbAttachPlayReasons(picks, league) {
(Array.isArray(picks) ? picks : []).forEach(function(p) {
if (!p || !p.pick || p.pick === "NO PLAY" || (p.pick === "—" || p.pick === "NaN") || !bbPickDir(p)) return;
var reason = bbPlayReasonText(p);
if (reason) {
p.playReason = reason;
p.whyPick = reason;
}
p.noPlayReason = null;
});
return picks;
}
const BB_SIGNAL_K_DEFAULTS = {
ft: .25,
period: .25,
team: .25,
h1team: .25,
qext: .25,
qtr: .25
};
/* Design: how far real results fall from the projection, measured on past games (NBA 2024-25, checked on later games). The numbers stay fixed. */
const BB_SIGNAL_SD_DEFAULTS = {
ft: 19,
h1: 12.6,
h2: 13.5,
team: 12.2,
h1team: 8.5,
q1team: 5.9,
qext: 6.4,
qtr: 8.8,
winner: 14.5
};
/* average miss of a league's full-game number, NBA = 1, from the replay of past games */
const BB_LEAGUE_SPREAD = { nba: 1, ncaa: .94, ncaaw: .87, wnba: .94, euroleague: .9, acb: .92, lba: .88, bbl: .94, turkey_bsl: .95, bleague: .91, united_league: .89, proa: .89, default: .92 };
/* the miss of the margin, NBA = 1, measured on the past games of each league; it does not follow that of the total */
const BB_MARGIN_SPREAD = { nba: 1, wnba: .9, ncaa: .94, ncaaw: 1.08, default: .96 };
const BB_SIGNAL_MIN_FIT_EVENTS = 3;
const BB_TEAM_SCORING_CORRELATION = .36;
const BB_TOTAL_SD_FACTOR = Math.sqrt(2 + 2 * BB_TEAM_SCORING_CORRELATION);
function bbSignalBucket(mk) {
const m = String(mk || "ft").toLowerCase();
if (m === "winner" || m === "handicap") return "winner";
if (/^(team_a|team_b)$/.test(m)) return "team";
if (/^h1_team_[ab]$/.test(m)) return "h1team";
if (/^q1_team_[ab]$/.test(m)) return "q1team";
if (m === "h1" || m === "h2") return "period";
if (/^q[1-4]$/.test(m)) return "qtr";
if (m === "hq" || m === "lq") return "qext";
return "ft";
}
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
function bbSignalOutcomeProbabilities(selectedSideEdge, league, marketKey, line, selectedSide = "") {
if (!bbStrictFinite(selectedSideEdge)) return null;
const edge = Number(selectedSideEdge);
const cfg = bbSignalModelParams(league, marketKey);
if (!Number.isFinite(edge) || !(cfg.sd > 0) || !(cfg.k > 0) || !Number.isFinite(Number(cfg.a)) || Math.abs(Number(cfg.a)) > cfg.sd) return null;
const side = String(selectedSide || "").toLowerCase();
const biasDirection = [ "under", "away", "team_b", "h1_team_b" ].includes(side) ? -1 : [ "over", "home", "team_a", "h1_team_a" ].includes(side) ? 1 : 0;
const intercept = bbStrictFinite(cfg.a) ? Number(cfg.a) : 0;
const mu = cfg.k * edge + biasDirection * intercept;
const cdf = _normalCdf;
const isWholeLine = line !== null && line !== undefined && line !== "" && bbStrictFinite(line) && Math.abs(Number(line) - Math.round(Number(line))) < 1e-9;
if (isWholeLine) {
const pWin = 1 - cdf((.5 - mu) / cfg.sd);
const pLoss = cdf((-.5 - mu) / cfg.sd);
const pPush = Math.max(0, Math.min(1, 1 - pWin - pLoss));
return {
win: pWin,
push: pPush,
loss: pLoss,
fittedN: cfg.n,
source: cfg.source,
forecastErrorSD: bbStrictFinite(cfg.forecastErrorSD) ? Number(cfg.forecastErrorSD) : null,
probabilitySD: Number(cfg.probabilitySD || cfg.sd),
forecastErrorN: Number(cfg.forecastErrorN || 0),
forecastErrorMarketN: Number(cfg.forecastErrorMarketN || 0),
forecastErrorLeagueN: Number(cfg.forecastErrorLeagueN || 0),
forecastErrorCompetitionN: Number(cfg.forecastErrorCompetitionN || 0),
forecastErrorTeamN: Number(cfg.forecastErrorTeamN || 0),
forecastErrorMatchupN: Number(cfg.forecastErrorMatchupN || 0),
forecastErrorBias: cfg.forecastErrorBias,
forecastErrorMae: cfg.forecastErrorMae,
forecastErrorRmse: cfg.forecastErrorRmse,
forecastErrorScope: cfg.forecastErrorScope,
forecastErrorSource: cfg.forecastErrorSource
};
}
const pWin = cdf(mu / cfg.sd);
return {
win: pWin,
push: 0,
loss: 1 - pWin,
fittedN: cfg.n,
source: cfg.source,
forecastErrorSD: bbStrictFinite(cfg.forecastErrorSD) ? Number(cfg.forecastErrorSD) : null,
probabilitySD: Number(cfg.probabilitySD || cfg.sd),
forecastErrorN: Number(cfg.forecastErrorN || 0),
forecastErrorMarketN: Number(cfg.forecastErrorMarketN || 0),
forecastErrorLeagueN: Number(cfg.forecastErrorLeagueN || 0),
forecastErrorCompetitionN: Number(cfg.forecastErrorCompetitionN || 0),
forecastErrorTeamN: Number(cfg.forecastErrorTeamN || 0),
forecastErrorMatchupN: Number(cfg.forecastErrorMatchupN || 0),
forecastErrorBias: cfg.forecastErrorBias,
forecastErrorMae: cfg.forecastErrorMae,
forecastErrorRmse: cfg.forecastErrorRmse,
forecastErrorScope: cfg.forecastErrorScope,
forecastErrorSource: cfg.forecastErrorSource
};
}
