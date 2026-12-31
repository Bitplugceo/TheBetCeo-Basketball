/* PART of index.html. */
min: 2,
max: 20,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1", "h2" ],
description: "H2H signal reliability constant (director order 2026-12-13, model adoption): the H2H blend share is R = n/(n+K) on the verified meeting count n, rising through the agreed 5-game maximum (2 -> 28.6%, 5 -> 50% of the 35% cap). Default 5 is provisional — the learner/backtest should select K per league from out-of-sample improvement.",
lastVerifiedAt: null
},
recencyBlendLambda: {
value: .8,
min: 0,
max: .95,
type: "scalar",
scope: "global",
appliesTo: [ "ft", "h1" ],
description: "Last-5 projection blend: exponential recency weight (lambda^age, newest first) blended into the flat last-5 mean with small-sample shrinkage n/(n+2), over the last five games only; 0 restores the flat equal-per-game mean. Learner-tunable per league/market.",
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
