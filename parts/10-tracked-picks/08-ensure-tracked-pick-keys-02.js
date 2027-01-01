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
delete next.priceReceipt; delete next.closingReceipt; delete next.closingComparisonReceipt; delete next.shadowPrice; delete next.closingPrice; delete next.closingOppPrice; delete next.closingPriceCapturedAt; delete next.priceClvPct;
next.edge = bbStrictFinite(next.edge) ? Number(next.edge) : null;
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
if (typeof bbRegradeSavedPick === "function") bbRegradeSavedPick(next);
return next;
}
