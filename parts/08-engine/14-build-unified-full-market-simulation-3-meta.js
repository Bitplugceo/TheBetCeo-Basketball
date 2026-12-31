/* PART of index.html. Inside bbBuildUnifiedFullMarketSimulation, piece 3 of 3. */
if (!_otFormatKnown) [ "ft", "team_a", "team_b" ].concat(Object.keys(forecastErrorMarketInputs)).forEach(function(k) { if (forecastErrorMarketInputs[k]) forecastErrorMarketInputs[k].calibrationApplied = false; });
if (_otFormatKnown) Object.keys(forecastErrorMarketInputs).forEach(function(k) {
if (k !== "team_a" && k !== "team_b") forecastErrorMarketInputs[k].calibrationApplied = false;
});
if (opts.better && opts.better.on) [ "team_a", "team_b" ].forEach(function(k) { if (forecastErrorMarketInputs[k]) forecastErrorMarketInputs[k].calibrationApplied = false; }); /* the misses kept on this device are those of the last-five number */
var empirical = paramSources.some(function(x) {
return x && x.source === "verified forecast-error ledger";
});
var meta = {
league: league,
version: BB_UNIFIED_SIM_CONFIG.version,
simulations: n,
validSimulations: samples.ft.length,
uncertaintySource: empirical ? "Priority-5 verified forecast-error ledger + conservative priors" : "league/market-scaled conservative priors (no qualified forecast-error sample)",
periodCount: periods,
quarterMarketsEnabled: quarterEnabled,
quarterSplitReason: p1QuarterSplitReason,
ownQuarterSplits: ownSplits,
betterQuarters: betterQ ? betterQ.moved : null,
quarterSplits: quarterEnabled ? [ splitA12, splitA34, splitB12, splitB34 ] : null,
periodSettlementScope: "REGULATION_ONLY",
fullGameSettlementScope: "REGULATION_MODEL_FOR_ALL_MARKET_LINES; EXTERNAL_SETTLEMENT_USES_OFFICIAL_MARKET_RULES",
overtimeModel: {
formatKnown: _otFormatKnown,
teamAExpectedPoints: 0,
teamBExpectedPoints: 0,
totalExpectedPoints: 0,
configuredAllowanceDiagnostic: {
teamA: _configuredOtTeamA,
teamB: _configuredOtTeamB
},
varianceEstimated: false,
pointsAddedToSamples: false,
limitation: "All engine-side samples and projections are regulation-only. They are compared against the exact displayed market line; the operator retains its own official overtime-inclusive or regulation-only settlement rules."
},
quarterReason: quarterEnabled ? "verified four-period history and matchup shares available; quarter samples exclude overtime" : "quarter markets require validated four-period scoring history; supported half markets remain regulation-only",
advancedStatsRequired: false,
teamCorrelation: rho,
halfTeamCorrelation: h1Rho,
forecastErrorInputs: {
ft: ftP.source,
teamA: aP.source,
teamB: bP.source,
h1: h1P.source,
h1TeamA: h1aP.source,
h1TeamB: h1bP.source,
h2: h2TotalP.source,
winner: winnerP.source,
handicap: handicapP.source,
q1: q1TotalP.source,
q2: q2TotalP.source,
q3: q3TotalP.source,
q4: q4TotalP.source,
hq: hqP.source,
lq: lqP.source
},
forecastErrorMarketInputs: forecastErrorMarketInputs,
forecastErrorSampleDetails: {
ft: {
n: ftP.forecastErrorN || 0,
sd: ftP.forecastErrorSD || null,
scope: ftP.scope || null
},
teamA: {
n: aP.forecastErrorN || 0,
sd: aP.forecastErrorSD || null,
scope: aP.scope || null
},
teamB: {
n: bP.forecastErrorN || 0,
sd: bP.forecastErrorSD || null,
scope: bP.scope || null
},
h1: {
n: h1P.forecastErrorN || 0,
sd: h1P.forecastErrorSD || null,
scope: h1P.scope || null
},
h2: {
n: h2TotalP.forecastErrorN || 0,
sd: h2TotalP.forecastErrorSD || null,
scope: h2TotalP.scope || null
},
h1TeamA: {
n: h1aP.forecastErrorN || 0,
sd: h1aP.forecastErrorSD || null,
scope: h1aP.scope || null
},
h1TeamB: {
n: h1bP.forecastErrorN || 0,
sd: h1bP.forecastErrorSD || null,
scope: h1bP.scope || null
},
winner: {
n: winnerP.forecastErrorN || 0,
sd: winnerP.forecastErrorSD || null,
scope: winnerP.scope || null
},
handicap: {
n: handicapP.forecastErrorN || 0,
