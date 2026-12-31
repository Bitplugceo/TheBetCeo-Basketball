/* PART of index.html. Inside buildTrackedPickPayload, piece 1 of 2. */
function getHasH2HForMarket(market, dx = {}) {
if (pickRow?.hasH2H !== undefined) return !!pickRow.hasH2H;
if (market === "ft" || market === "team_a" || market === "team_b") return !!dx.ftHasH2H;
if (market === "h1" || market === "h1_team_a" || market === "h1_team_b") return !!dx.h1HasH2H;
if (market === "winner") return !!dx.ftHasH2H;
return false;
}
function getVolatilityBucket(value) {
if (!bbStrictFinite(value)) return "unknown";
const v = Number(value);
if (v < .7) return "calm";
if (v < 1.3) return "normal";
if (v < 1.9) return "wild";
return "extremely wild";
}
function getInjuryBucketForPayload(market, dx = {}) {
const injA = Number(dx.injMultA ?? 1);
const injB = Number(dx.injMultB ?? 1);
const sides = /^(?:h1_|q1_)?team_a$/.test(market) ? [ injA ] : /^(?:h1_|q1_)?team_b$/.test(market) ? [ injB ] : [ injA, injB ];
if (!sides.every(v => Number.isFinite(v) && v > 0 && v <= 1)) return "unknown";
const target = Math.min(...sides);
if (target <= .75) return "severe";
if (target <= .85) return "high";
if (target <= .92) return "moderate";
if (target < .99) return "light";
return "clean";
}
function getEdgeBucket(edge, line) {
if (!bbStrictFinite(edge) || !bbStrictFinite(line) || !line) return "unknown";
const pct = Math.abs(edge / line);
if (pct < .03) return "micro";
if (pct < .05) return "small";
if (pct < .075) return "medium";
if (pct < .1) return "strong";
return "extreme";
}
function getLineBucket(market, line) {
if (!bbStrictFinite(line)) return "unknown";
const base = Number(getLeagueScoreBase(league));
if (!(base > 0)) return "unknown";
if (market === "ft") {
const r = Number(line) / base;
return r < .82 ? "ft_low" : r < .98 ? "ft_mid" : r < 1.14 ? "ft_high" : "ft_very_high";
}
if (market === "h1") {
const r = Number(line) / (base / 2);
return r < .82 ? "h1_low" : r < 1.12 ? "h1_mid" : "h1_high";
}
if (market === "h2") {
const r = Number(line) / (base / 2);
return r < .82 ? "h2_low" : r < 1.12 ? "h2_mid" : "h2_high";
}
if ([ "team_a", "team_b" ].includes(market)) {
const r = Number(line) / (base / 2);
return r < .82 ? "team_low" : r < 1.05 ? "team_mid" : r < 1.22 ? "team_high" : "team_very_high";
}
if ([ "h1_team_a", "h1_team_b" ].includes(market)) {
const r = Number(line) / (base / 4);
return r < .82 ? "h1team_low" : r < 1.05 ? "h1team_mid" : r < 1.22 ? "h1team_high" : "h1team_very_high";
}
if (market === "hq" || market === "lq" || /^q[1-4]$/.test(market)) {
const ratio = Number(line) / (base / 4);
return ratio < .9 ? market + "_low" : ratio < 1.1 ? market + "_mid" : market + "_high";
}
return "unknown";
}
