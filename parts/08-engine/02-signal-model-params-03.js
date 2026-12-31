/* PART of index.html. */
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
