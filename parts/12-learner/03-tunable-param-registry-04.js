/* PART of index.html. */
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
description: "Weight applied to the venue-specific recent-form differential (venue-restricted scoring average vs overall scoring average from the canonical Last-5 history) on top of the base home-court points. Shrinkage grows with venue sample size. 0 disables the form modulation.",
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
/* LOCKED NOTE #37: chosen by the owner, see LOCKED-NOTES.md. */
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
