/* PART of index.html. */
function bbEdgeBucketForMarket(marketKey) {
const mk = String(marketKey || "ft").toLowerCase();
if (mk === "ft") return "ft";
if (mk === "h1") return "h1";
if (mk === "h2") return "h2";
if (mk === "team_a" || mk === "team_b") return "team";
if (mk === "h1_team_a" || mk === "h1_team_b") return "h1t";
if (mk === "hq" || mk === "lq") return "qx";
if (/^q[1-4]$/.test(mk)) return "q";
if (/^q1_team_[ab]$/.test(mk)) return "q1t";
return null;
}
function bbLeagueEdgeTierValue(league, marketKey, tier) {
const bucket = bbEdgeBucketForMarket(marketKey);
if (!bucket) return NaN;
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
const read = row => {
if (!row || tier !== "play" && tier !== "strong") return NaN;
const v = Number(tier === "play" ? row[bucket] : row.strong && row.strong[bucket]);
return Number.isFinite(v) && v > 0 ? v : NaN;
};
const play = bbEdgePointsFor(league, bucket); if (tier === "play") return play; if (tier === "strong") return play * 1.64; return NaN;
}
const BB_PROTECTED_EDGE_POLICY = function() {
const deep = o => {
Object.keys(o).forEach(k => {
if (o[k] && typeof o[k] === "object") deep(o[k]);
});
return Object.freeze(o);
};
return deep({
version: "protected-edge-v1",
/* Design: Overs and Unders qualify on the same threshold. */
underThresholdAdd: 0,
maxSplitDisagreementMultiple: 1.5,
minAbsoluteEdge: .5,
blowoutMultFloor: 1.15,
blowoutGapMax: 15,
registryFallback: {
ft: 5,
h1: 6,
h2: 6,
team: 8,
winner: 5,
h1team: 3.5,
qext: 2
},
recentForm: {
window: BB_LIVE_FORM_WINDOW,
windowCombined: BB_LIVE_FORM_WINDOW,
minValid: 5,
minValidTeam: 5,
minShare: .6,
enabled: false
},
h2h: {
window: BB_H2H_WINDOW,
minValid: BB_H2H_MIN_MEETINGS,
supportShare: BB_H2H_SUPPORT_SHARE,
canVeto: true
}
});
}();
