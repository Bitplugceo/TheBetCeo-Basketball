/* PART of index.html. */
function injuryOpponentBoostMultiplier(injMult, factor) {
if (injMult == null || injMult === "") return 1;
const inj = Number(injMult);
const f = Number(factor);
if (!(inj < 1) || !Number.isFinite(inj) || !Number.isFinite(f)) return 1;
if (typeof injMult === "boolean") return 1;
return 1 + Math.max(0, Math.min(.2, (1 - inj) * f));
}
/* Design: Every league uses the last 5 games everywhere live; H2H keeps its own window. */
var BB_LIVE_FORM_WINDOW = 5;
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
