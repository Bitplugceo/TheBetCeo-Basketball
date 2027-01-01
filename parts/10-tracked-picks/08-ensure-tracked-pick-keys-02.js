/* PART of index.html. */
function ensureTrackedPickKeys(pick = {}) {
const next = g_bbSlimPicks.has(pick) ? { ...pick } : bbTrackerSlimPick(pick);
if (String(next.resultStatus || "pending").toLowerCase() !== "pending" && !next.snapshot) g_bbSlimPicks.add(next);
next.homeTeam = !next.homeTeam || next.homeTeam === "—" || next.homeTeam === "–" || next.homeTeam === "-" ? "NaN" : next.homeTeam;
next.awayTeam = !next.awayTeam || next.awayTeam === "—" || next.awayTeam === "–" || next.awayTeam === "-" ? "NaN" : next.awayTeam;
next.homeTeamKey = next.homeTeam && next.homeTeam !== "—" ? normalizeTeamName(next.homeTeam) : next.homeTeamKey || normalizeTeamName(next.homeTeam);
next.awayTeamKey = next.awayTeam && next.awayTeam !== "—" ? normalizeTeamName(next.awayTeam) : next.awayTeamKey || normalizeTeamName(next.awayTeam);
next.matchupKey = next.matchupKey || makeTrackedMatchupKey(next);
next.marketKey = next.marketKey || "other";
next.marketName = !next.marketName || next.marketName === "—" || next.marketName === "–" || next.marketName === "-" ? "NaN" : next.marketName;
next.side = next.side || "";
const _edgeUnit = String(next.edgePctUnit || "percent").toLowerCase();
next.edgePctUnit = [ "fraction", "percent", "percentage_points" ].includes(_edgeUnit) ? _edgeUnit : "percent";
next.inputSource = next.inputSource || "unknown";
next.isLock = !!next.isLock;
const _canonicalGrade = typeof bbCanonicalPredictionGrade === "function" ? bbCanonicalPredictionGrade(next) : bbNormalizeGradeLabel(next.confidence || next.confidenceGrade || next?.diagnostics?.confidenceGrade || "");
next.confidence = _canonicalGrade;
next.confidenceGrade = _canonicalGrade;
next.originalConfidenceGrade = bbNormalizeGradeLabel(next.originalConfidenceGrade || _canonicalGrade);
next.projection = bbStrictFinite(next.projection) ? Number(next.projection) : bbStrictFinite(next.proj) ? Number(next.proj) : null;
next.lineAtPick = bbStrictFinite(next.lineAtPick) ? Number(next.lineAtPick) : bbStrictFinite(next.line) ? Number(next.line) : null;
next.closingLine = next.closingLine !== undefined && next.closingLine !== null && bbStrictFinite(next.closingLine) ? Number(next.closingLine) : null;
next.clv = typeof computeClv === "function" ? computeClv(bbClvSide(next), bbPublishedLine(next), next.closingLine) : null;
next.priceReceipt = next.priceReceipt && typeof next.priceReceipt === "object" ? next.priceReceipt : null;
next.closingReceipt = next.closingReceipt && typeof next.closingReceipt === "object" ? next.closingReceipt : null;
if (next.closingReceipt && next.closingReceipt.status === "PRICED") {
next.closingPrice = Number(next.closingReceipt.price) > 1 ? Number(next.closingReceipt.price) : null;
next.closingOppPrice = Number(next.closingReceipt.oppositePrice) > 1 ? Number(next.closingReceipt.oppositePrice) : null;
next.closingPriceCapturedAt = Number(next.closingReceipt.capturedAt) || null;
}
next.priceClvPct = next.priceReceipt && next.closingReceipt && next.priceReceipt.book && next.priceReceipt.book === next.closingReceipt.book && bbSameBetPrice(next.priceReceipt, next.closingReceipt) && Number(next.priceReceipt.price) > 1 && Number(next.closingReceipt.price) > 1 ? (Number(next.priceReceipt.price) / Number(next.closingReceipt.price) - 1) * 100 : null;
next.edge = bbStrictFinite(next.edge) ? Number(next.edge) : null;
/* a handicap line is no size of anything: its edge is told in points, never in percent */
if (String(next.marketKey || "").toLowerCase() === "handicap" || MoreMarkets.has(next.marketKey)) {
next.edgePct = null;
next.edgeBucket = "unknown";
} else next.edgePct = next.edgePct !== null && next.edgePct !== undefined && bbStrictFinite(next.edgePct) ? Math.abs(Number(next.edgePct)) : bbStrictFinite(next.edge) && bbStrictFinite(next.lineAtPick) && Number(next.lineAtPick) ? Math.abs(Number(next.edge) / Number(next.lineAtPick) * 100) : null;
next.trackerSoftInfluence = next.trackerSoftInfluence || next?.diagnostics?.trackerSoftInfluence || null;
next.trackerFeedback = next.trackerFeedback || next?.diagnostics?.trackerFeedback || null;
next.lockRestricted = !!next.lockRestricted;
next.trackerImpactKey = next.trackerImpactKey || next?.diagnostics?.trackerImpactKey || getTrackerImpactKeyFromPickLike(next);
next.trackerImpactLabel = next.trackerImpactLabel || next?.diagnostics?.trackerImpactLabel || getTrackerImpactLabel(next.trackerImpactKey);
next.resultStatus = String(next.resultStatus || "pending").toLowerCase();
if ([ "win", "loss", "push" ].includes(next.resultStatus) && !next.settledAt) {
next.settledAt = next.manualSettledAt || next.eventDate || next.createdAt || "1970-01-01T00:00:00.000Z";
}
next.modelVersion = normalizeModelVersion(next.modelVersion);
next.createdAt = next.createdAt || (new Date).toISOString();
next.signature = next.signature || makeTrackedSignature(next);
next.pickId = next.pickId || next.signature;
/* Owner 1 Jan 2027: every saved pick that is loaded, merged or synced is
   corrected to the new rules here, the one funnel they all pass through. */
if (typeof bbRegradeSavedPick === "function") bbRegradeSavedPick(next);
return next;
}
function getConfidenceRank(grade = "") {
const raw = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(grade) : String(grade || "").trim().toUpperCase();
if (raw === "A") return 4;
if (raw === "B") return 3;
if (raw === "C") return 2;
return 0;
}
function getTrackedPickEdgeAbsPoints(pick = {}) {
const edge = pick?.edge == null ? NaN : Number(pick.edge);
if (bbStrictFinite(edge)) return Math.abs(edge);
const line = Number(pick?.lineAtPick ?? pick?.line);
const raw = [ pick?.edgePct, pick?.godsEyeMemory?.edgePct ].find(v => bbStrictFinite(v)), pct = Number(raw === undefined ? NaN : raw) * (String(pick?.edgePctUnit || pick?.godsEyeMemory?.edgePctUnit || "percent").toLowerCase() === "fraction" ? 100 : 1);
if (bbStrictFinite(pct) && bbStrictFinite(line) && line > 0) return Math.abs(pct / 100 * line);
return NaN;
}
function getEdgeBucketSortRank(key = "") {
const map = {
micro: 0,
small: 1,
medium: 2,
strong: 3,
extreme: 4,
unknown: 9
};
return map[String(key || "unknown").toLowerCase()] ?? 9;
}
function labelFromKeyMap(key, map, fallback) {
const clean = String(key || "").toLowerCase();
return Object.prototype.hasOwnProperty.call(map, clean) ? map[clean] : fallback;
}
function getTrackedPickEdgeBucketLabel(key = "") {
return labelFromKeyMap(key || "unknown", {
micro: "0–3% edge",
small: "3–5% edge",
medium: "5–7.5% edge",
strong: "7.5–10% edge",
extreme: "10%+ edge"
}, "No edge in percent (handicap)");
}
function getTrackerImpactKeyFromPickLike(pick = {}) {
const reasons = Array.isArray(pick?.trackerSoftInfluence?.reasons) ? pick.trackerSoftInfluence.reasons : [];
if (reasons.includes("tracker no-play block")) return "would_block";
if (reasons.includes("tracker weak market")) return "weak";
if (reasons.includes("tracker strong market")) return "strong";
if (pick?.lockRestricted) return "restricted";
return "none";
}
