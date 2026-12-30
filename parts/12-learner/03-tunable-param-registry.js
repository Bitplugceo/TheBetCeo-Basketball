/* PART of index.html. */
function injuryOpponentBoostMultiplier(injMult, factor) {
if (injMult == null || injMult === "") return 1;
const inj = Number(injMult);
const f = Number(factor);
if (!(inj < 1) || !Number.isFinite(inj) || !Number.isFinite(f)) return 1;
if (typeof injMult === "boolean") return 1;
return 1 + Math.max(0, Math.min(.2, (1 - inj) * f));
}
/* Design: Every league uses the last 10 games everywhere live; H2H keeps its own window. */
var BB_LIVE_FORM_WINDOW = 10;
function resolveFtSeries(side, ctx, opts) {
opts = opts || {};
const limit = Number(opts.limit) > 0 ? Math.min(BB_LIVE_FORM_WINDOW, Math.floor(Number(opts.limit))) : BB_LIVE_FORM_WINDOW;
const contextData = ctx && ctx.contextData || ctx || null;
const manual = opts.manual != null ? opts.manual : null;
if (typeof getOverallSeries === "function") {
return getOverallSeries(side, limit, contextData, manual);
}
return [];
}
window.resolveFtSeries = resolveFtSeries;
const FIXED_BLEND = Object.freeze({
recentFormWeight: .65,
h2hWeight: .35,
offenseWeight: .5,
defenseWeight: .5
});
const TUNABLE_PARAM_REGISTRY = {
h2hFactor: {
value: 1,
min: .5,
max: 1,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b" ],
description: "Overall H2H blend scaling factor applied on top of getH2HWeight's output",
lastVerifiedAt: null
},
h2hMaxWeight: {
value: .35,
min: .35,
max: .35,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Maximum H2H blend weight (a cap, not fixed): the real weight is this cap times the share of the meetings, cut further by volatility, injury and divergence",
lastVerifiedAt: null
},
h2hTierInsufficientPenalty: {
value: .55,
min: .3,
max: .9,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight multiplier applied when sampleTier is 'insufficient'",
lastVerifiedAt: null
},
h2hDivergenceThreshold: {
value: .12,
min: .05,
max: .3,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight relative-divergence threshold above which the divergence penalty kicks in",
lastVerifiedAt: null
},
h2hDivergenceSlope: {
value: 2.5,
min: .5,
max: 5,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight slope applied to divergence beyond h2hDivergenceThreshold",
lastVerifiedAt: null
},
h2hInjuryRiskSlope: {
value: 1.5,
min: .5,
max: 3,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight slope applied to injury-gap risk in the context penalty",
lastVerifiedAt: null
},
h2hVolRiskSlope: {
value: .4,
min: .1,
max: 1,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight slope applied to volatility-ratio risk in the context penalty",
lastVerifiedAt: null
},
h2hBlowoutGapThreshold: {
value: 15,
min: 8,
max: 25,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight point-gap threshold above which the blowout-risk penalty applies",
lastVerifiedAt: null
},
h2hBlowoutRisk: {
value: .2,
min: .05,
max: .4,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "getH2HWeight fixed risk deduction applied when blowoutGap exceeds h2hBlowoutGapThreshold",
lastVerifiedAt: null
},
pickBlowoutGapThreshold: {
value: 15,
min: 8,
max: 25,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b" ],
description: "Projection blowout-gap threshold used by the final pick eligibility gate, independently of H2H risk weighting.",
lastVerifiedAt: null
},
pickBlowoutThresholdMult: {
value: 1.15,
min: 1,
max: 1.5,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b" ],
description: "Final pick threshold multiplier when projected game gap exceeds pickBlowoutGapThreshold.",
lastVerifiedAt: null
},
trapVolRatioThreshold: {
value: 1.15,
min: 1,
max: 2,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "detectTrap: minimum volatility ratio required to flag a moderate-edge caution",
lastVerifiedAt: null
},
trapEdgePctMin: {
value: .02,
min: 0,
max: .1,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "detectTrap: lower bound of the edge-pct band that counts as a moderate-edge caution",
lastVerifiedAt: null
},
trapEdgePctMax: {
value: .06,
min: .02,
max: .2,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "detectTrap: upper bound of the edge-pct band that counts as a moderate-edge caution",
lastVerifiedAt: null
},
h2hLookbackSeasons: {
value: 4,
min: 1,
max: 6,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "How many prior seasons of H2H games to fetch (fetchH2HCore lookbackYears)",
lastVerifiedAt: null
},
recencyDecay: {
value: 1,
min: .75,
max: 1,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Weight per game by age (weight = decay^age, newest first). 1.0 is normal and uses the engine's own Last-10 weighting; any value below 1 switches that weighting off and uses only this decay.",
lastVerifiedAt: null
},
venueReliabilityK: {
value: 5,
min: 2,
max: 20,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Venue signal reliability constant (director order 2026-12-13, model adoption): the venue-vs-overall difference is shrunk by n/(n+K) using the verified venue game count n. Default 5 is provisional — the learner/backtest should select K per league from out-of-sample improvement.",
lastVerifiedAt: null
},
h2hReliabilityK: {
value: 5,
min: 2,
max: 20,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "h2" ],
description: "H2H signal reliability constant (director order 2026-12-13, model adoption): the H2H blend share is R = n/(n+K) on the verified meeting count n, rising through the agreed 10-game maximum (2 -> 28.6%, 5 -> 50%, 10 -> 66.7% of the 35% cap). Default 5 is provisional — the learner/backtest should select K per league from out-of-sample improvement.",
lastVerifiedAt: null
},
recencyBlendLambda: {
value: .8,
min: 0,
max: .95,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Last-10 projection blend (director order 2026-12-13): exponential recency weight (lambda^age, newest first) blended into the flat last-10 mean with small-sample shrinkage n/(n+2). Blends last-5 recent form with the last-10 base in one number; 0 restores the flat equal-per-game mean. Learner-tunable per league/market.",
lastVerifiedAt: null
},
marketCalibrationCorrection: {
value: 0,
min: 0,
max: 1,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "h2", "q1", "q2", "q3", "q4", "team_a", "team_b" ],
description: "Per-market calibration-bin correction strength for the served win probability: within the probability bin, the bin's measured error (observed decisive win rate minus the bin's mean predicted rate, shrunk by bin sample and this strength) is added to the pick's own probability. 0 disables (raw model probability); only the learner may raise it, within these hard bounds and only with verified evidence (>=30 settled outcomes per league|market and >=8 per bin).",
lastVerifiedAt: null
},
teamWeightBase: {
value: .5,
min: .2,
max: .8,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b" ],
description: "Weight of the offense side in the saved comparison number only (0.20 to 0.80, normal 0.50). It does not change the projection.",
lastVerifiedAt: null
},
injuryOppBoostFactor: {
value: .2,
min: 0,
max: .5,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "How much an injured team's opponent projection increases (INJURY_OPPONENT_BOOST_FACTOR)",
lastVerifiedAt: null
},
injuryUsageRedistribution: {
value: .3,
min: 0,
max: .6,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "fetchInjuryMeta: fraction of an injured player's lost production assumed recaptured by teammates' usage bump, applied before the maxInjCap",
lastVerifiedAt: null
},
underEdgeFactor: {
value: 1,
min: 1,
max: 2.5,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b", "h1_team_a", "h1_team_b" ],
description: "Compatibility-only legacy setting; the active calculation returns a neutral multiplier and Unders use the same threshold as Overs.",
lastVerifiedAt: null
},
gradeCutB: {
value: .58,
min: .55,
max: .62,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b", "winner" ],
description: "Win chance where grade B starts",
lastVerifiedAt: null
},
gradeCutA: {
value: .65,
min: .62,
max: .72,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b", "winner" ],
description: "Win chance where grade A starts",
lastVerifiedAt: null
},
edgeMult: {
value: 1,
min: 1,
max: 1,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Protected no-op. Edge scaling is disabled so thresholds and fitted probabilities use the raw projection edge.",
lastVerifiedAt: null
},
injuryMult: {
value: 1,
min: .5,
max: 1.5,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Optional extra injury-impact scale. Default 1.0 is a no-op. Audit #7.",
lastVerifiedAt: null
},
homeCourtPoints: {
value: 2,
min: 0,
max: 4,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b" ],
description: "Base home-court points applied to the projected full-game margin, split evenly between the teams (+points/2 home side, -points/2 away side). Venue role is resolved automatically from the fixture; 0 disables.",
lastVerifiedAt: null
},
homeCourtFormWeight: {
/* Design: Home and away rows are for display only; the base home-court points apply. */
value: 0,
min: 0,
max: 0,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Weight applied to the venue-specific recent-form differential (venue-restricted scoring average vs overall scoring average from the canonical Last-10 history) on top of the base home-court points. Shrinkage grows with venue sample size. 0 disables the form modulation.",
lastVerifiedAt: null
},
homeCourtFormMaxPoints: {
value: 1,
min: 0,
max: 2,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Hard cap in points on the venue-form modulation component per team; the combined home-court shift can never exceed base/2 + this cap in magnitude.",
lastVerifiedAt: null
},
edgeFTPointThreshold: {
value: 5,
min: 2,
max: 15,
type: "scalar",
scope: "global",
appliesTo: [ "ft" ],
description: "Point edge threshold required for FT picks",
lastVerifiedAt: null
},
edgeH1PointThreshold: {
value: 6,
min: 2,
max: 15,
type: "scalar",
scope: "global",
appliesTo: [ "h1" ],
description: "Point edge threshold required for 1H picks",
lastVerifiedAt: null
},
edgeTeamPointThreshold: {
value: 8,
min: 3,
max: 20,
type: "scalar",
scope: "global",
appliesTo: [ "team_a", "team_b" ],
description: "Point edge threshold required for Team Total picks",
lastVerifiedAt: null
},
maxVolRatioOver: {
value: 1.5,
min: 1,
max: 3,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "team_a", "team_b" ],
description: "Volatility-ratio cap above which an Over is forced to NO PLAY (applyBBMarketGate). Provisional - validate on settled data.",
lastVerifiedAt: null
},
/* LOCKED NOTE #51: chosen by the owner, see LOCKED-NOTES.md. */
fatigueB2BPenalty: {
value: -2.5,
min: -6,
max: 0,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b" ],
description: "Points removed from a team on the second night of a back-to-back (full game; half in the first half). Applied by bbFatigueShift (owner order 2026-12-16).",
lastVerifiedAt: null
},
injuryOppBoostFactor_NOTE: null
};
