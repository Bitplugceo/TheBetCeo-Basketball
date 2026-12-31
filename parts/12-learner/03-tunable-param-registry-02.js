/* PART of index.html. */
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
description: "Weight per game by age (weight = decay^age, newest first). 1.0 is normal and uses the engine's own Last-5 weighting; any value below 1 switches that weighting off and uses only this decay.",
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
