/* PART of index.html. */
const h1Edge = bbStrictFinite(h1Proj) && bbStrictFinite(lines.h1Line) && lines.h1Line > 0 ? h1Proj - lines.h1Line : NaN;
return sanitizePredictionResult({
h1Proj: h1Proj,
appliedConfig: { h2hFactor: _h1AppliedH2h, injuryMult: _injuryConfigScale1H },
formula: _h1Formula,
homeCourtAdjustment: {
A: _hcaA1H,
B: _hcaB1H
},
preAdjustmentProjA1H: _preAdjH1.a,
preAdjustmentProjB1H: _preAdjH1.b,
preAdjustmentH1Proj: _preAdjH1.total,
h1Edge: h1Edge,
projA1H: projA1H,
projB1H: projB1H,
h1SampleTier: h1SampleTier,
historyProvenance: {
A: _provA1H,
B: _provB1H
},
h1HasH2H: h1HasH2H,
h1ProjectionOnly: false,
h1FullModel: h1SampleTier === "full",
advancedStats1HMeta: _advancedStatsH1Meta,
defensiveFloorFlag: bbStrictFinite(aAllowed) && aAllowed <= leagueBase1H * .92 || bbStrictFinite(bAllowed) && bAllowed <= leagueBase1H * .92,
aVol1: aVol1,
bVol1: bVol1,
h1VolRatio: combinedVol,
aS1: projA1H,
bS1: projB1H,

}, "h1");
}
const BB_H1_VOL_SCALE_PRIOR = Math.SQRT1_2;
const BB_H2_VOL_SCALE_PRIOR = Math.SQRT1_2;
function getMarketVolLimit(league, marketKey) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const baseRaw = typeof getLeagueVolLimit === "function" ? getLeagueVolLimit(lk) : NaN;
const base = Number(baseRaw);
if (!Number.isFinite(base) || base <= 0) return NaN;
const key = String(marketKey || "").toLowerCase();
if (key === "hq" || key === "lq") return base * Math.SQRT2 / BB_TOTAL_SD_FACTOR * BB_QX.volScale;
if (/^q[1-4]$/.test(key)) return base * Math.SQRT2 / BB_TOTAL_SD_FACTOR * BB_QX.volScale * BB_QX.singleQuarterSpread;
if (/^q1_team_[ab]$/.test(key)) return base / BB_TOTAL_SD_FACTOR * BB_QX.volScale * BB_QX.singleQuarterSpread;
if (key === "team_a" || key === "team_b") return base / BB_TOTAL_SD_FACTOR;
if (key === "h1" || key === "h1_team_a" || key === "h1_team_b") {
/* Design: First-half volatility uses the fixed square root of one half. */
const h1Scale = BB_H1_VOL_SCALE_PRIOR;
return key === "h1" ? base * h1Scale : base * h1Scale / BB_TOTAL_SD_FACTOR;
}
if (key === "h2") return base * BB_H2_VOL_SCALE_PRIOR;
if (key === "winner" || key === "handicap") return base * Math.sqrt((1 - BB_TEAM_SCORING_CORRELATION) / (1 + BB_TEAM_SCORING_CORRELATION));
return key === "ft" || key === "w_ou" ? base : NaN;
}
function getSeasonYearForDateAndLeague(dateObj, league) {
const year = dateObj.getUTCFullYear();
const month = dateObj.getUTCMonth();
const l = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const LEAGUE_SEASON_START_MONTH = BB_SEASON_START_MONTH;
if (Object.prototype.hasOwnProperty.call(LEAGUE_SEASON_START_MONTH, l)) {
const startMonth = LEAGUE_SEASON_START_MONTH[l];
return month >= startMonth ? year + 1 : year;
}
if ([ "wnba", "wnba_pre" ].includes(l) && month < 4) return year - 1;
if ([ "wnba", "wnba_pre" ].includes(l)) return year;
const singleYearLeagues = BB_SINGLE_YEAR_LEAGUES;
if (singleYearLeagues.includes(l)) return year;
return month < 8 ? year - 1 : year;
}
