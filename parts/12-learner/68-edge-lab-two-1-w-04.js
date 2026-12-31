/* PART of index.html. Inside bbEdgeLab2Module, piece 1 of 4. */
var tier = lc(info.sampleTier), score = 0;
if (tier === "full") score += 2; else if (tier === "thin") score += 1;
if (info.hasH2H) score += 1;
if (tier !== "full" && tier !== "thin" && tier !== "insufficient") return null;
var lvl = tier === "insufficient" ? "LOW" : score >= 3 ? "HIGH" : score === 2 ? "MEDIUM" : "LOW";
var why = "Recent games: " + (tier === "full" ? "5+ for each team" : tier === "thin" ? "small sample" : "too few") + " · H2H: " + (info.hasH2H ? "yes" : "none recent");
return {
level: lvl,
score: score,
tier: tier,
h2h: !!info.hasH2H,
why: why
};
}
function dqOfPick(p) {
if (p && p.dataQuality && /^(HIGH|MEDIUM|LOW)$/.test(p.dataQuality.level)) return p.dataQuality;
return dq({
sampleTier: p && p.sampleTier,
hasH2H: p && (p.hasH2H != null ? p.hasH2H : p.snapshot && p.snapshot.hasH2H)
});
}
window.bbDqChipHtml = function(p) {
try {
return DataQuality.html(p);
} catch (e) {
return "";
}
};
