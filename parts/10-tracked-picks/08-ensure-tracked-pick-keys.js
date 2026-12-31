/* PART of index.html. */
/* Design: A tracked pick keeps what the tracker, reports and settlement show; working data of the prediction is dropped once it is settled. */
const BB_TRACKER_SETTLED_DROP = new Set([ "windowIdentities", "resolvedConfig", "h2hCompetition", "phase1Qualification", "adjustmentDependence", "marketIntegrity", "edgeVsMarket", "evPerUnit", "noVigProb", "closingNoVigProb", "clvNoVig", "engineBuild", "smartLineApplied", "smartLineMeta", "latestSeenLine", "latestSeenAt", "lineMoveProxy", "massacre", "intelligence" ]);
const BB_TRACKER_UPLOAD_DROP = new Set([ "windowIdentities", "resolvedConfig" ]);
const BB_TRACKER_SNAPSHOT_KEEP_MS = 3 * 864e5;
const g_bbSlimPicks = new WeakSet;
function bbTrackerSlimMemory(p) {
const g = p.godsEyeMemory;
if (!g || typeof g !== "object") return g;
const o = {};
[ "pace", "netA", "netB", "aVol", "bVol" ].forEach(k => { if (g[k] != null) o[k] = g[k]; });
[ "edgePct", "edgePctUnit", "sampleTier", "hasH2H", "trap", "volatilityRatio" ].forEach(k => { if (g[k] != null && (p[k] == null || p[k] === "")) o[k] = g[k]; });
return o;
}
function bbTrackerSlimPick(p, nowMs) {
const st = String(p && p.resultStatus || "pending").toLowerCase(), settled = st !== "" && st !== "pending", now = nowMs || Date.now(), o = {};
const born = Date.parse(p && (p.eventDate || p.createdAt) || "") || 0, old = born > 0 && now - born > BB_TRACKER_SNAPSHOT_KEEP_MS;
for (const k in p) {
if (settled && BB_TRACKER_SETTLED_DROP.has(k)) continue;
if (old && (k === "snapshot" && settled && (p._hasSnap === true || now - born > 30 * 864e5) || BB_TRACKER_UPLOAD_DROP.has(k))) continue;
o[k] = p[k];
}
if (settled && o.godsEyeMemory) o.godsEyeMemory = bbTrackerSlimMemory(o);
return o;
}
/* Priced-rate measurement: counts receipts as recorded. Legacy paidAtPick counts
   as priced with book unknown; nothing is reconstructed for old picks. */
function bbPriceReceiptSummary(picks) {
const out = { total: 0, priced: 0, missing: 0, rate: null, byBook: {}, extra: 0, extraByBook: {}, extraByReason: {}, byReason: {}, byLeague: {}, closing: 0, closingSameBook: 0, closingEligible: 0, closingRate: null, lateByBook: {}, agesMs: [], ageMedianMs: null, ageP90Ms: null };
(Array.isArray(picks) ? picks : []).forEach(p => {
if (!p || typeof p !== "object") return;
out.total++;
const league = String(p.league || p.competition || "unknown"), L = out.byLeague[league] || (out.byLeague[league] = { total: 0, priced: 0, missing: 0, rate: null, closing: 0, closingSameBook: 0 });
L.total++;
const r = p.priceReceipt && typeof p.priceReceipt === "object" ? p.priceReceipt : null;
const priced = r ? r.status === "PRICED" && Number(r.price) > 1 : Number(p.paidAtPick) > 1;
if (priced) { out.priced++; L.priced++; const book = r && r.book ? String(r.book) : "unknown"; out.byBook[book] = (out.byBook[book] || 0) + 1; }
else { const x = p.shadowPrice && typeof p.shadowPrice === "object" ? p.shadowPrice : null; if (x && x.status === "PRICED" && Number(x.price) > 1) { out.extra++; out.extraByBook[String(x.book)] = (out.extraByBook[String(x.book)] || 0) + 1; } else if (x) out.extraByReason[String(x.reason)] = (out.extraByReason[String(x.reason)] || 0) + 1; out.missing++; L.missing++; const reason = r && r.reason ? String(r.reason) : "NO_RECEIPT_RECORDED"; out.byReason[reason] = (out.byReason[reason] || 0) + 1; }
if (r && Number.isFinite(Number(r.snapshotAgeMs))) out.agesMs.push(Number(r.snapshotAgeMs));
const ko = Date.parse(String(p.eventDate || "")), created = Date.parse(String(p.createdAt || ""));
if (priced && Number.isFinite(ko) && ko <= Date.now()) out.closingEligible++;
const c = p.closingReceipt && typeof p.closingReceipt === "object" ? p.closingReceipt : null;
const cmp = p.closingComparisonReceipt && typeof p.closingComparisonReceipt === "object" ? p.closingComparisonReceipt : null;
[c, cmp].forEach(x => { if (x && (x.status === "PRICED" || x.status === "BOOK_MISMATCH") && Number(p.closingMinsToTip) <= 45) out.lateByBook[String(x.book || "unknown")] = (out.lateByBook[String(x.book || "unknown")] || 0) + 1; });
if (c && c.status === "PRICED") { out.closing++; L.closing++; if (r && c.book && r.book === c.book) { out.closingSameBook++; L.closingSameBook++; } }
});
out.rate = out.total ? out.priced / out.total : null;
Object.values(out.byLeague).forEach(L => { L.rate = L.total ? L.priced / L.total : null; });
out.closingRate = out.closingEligible ? out.closingSameBook / out.closingEligible : null;
out.agesMs.sort((a, b) => a - b);
if (out.agesMs.length) { out.ageMedianMs = out.agesMs[out.agesMs.length >> 1]; out.ageP90Ms = out.agesMs[Math.min(out.agesMs.length - 1, Math.floor(out.agesMs.length * 0.9))]; }
delete out.agesMs;
return out;
}
/* Shadow measurement report (owner's order of 30 Dec 2026): counts only, no
   price is shown (locked #32). Snapshot log entries are the Worker's own
   record of SportyBet answers/refusals; reading them asks SportyBet nothing. */
function bbShadowMeasurementReport(picks, snapshot) {
const s = bbPriceReceiptSummary(picks), pct = (x) => x == null || !Number.isFinite(x) ? "NaN" : (x * 100).toFixed(1) + "%";
const lines = ["Shadow measurement (partial until a full day has run)",
"Priced receipts: " + s.priced + "/" + s.total + " (" + pct(s.rate) + "); missing " + s.missing,
"By book: " + (Object.entries(s.byBook).map(([k, v]) => k + " " + v).join(", ") || "none yet"),
"Missing, but another bookmaker has the same line (shadow): " + s.extra + "/" + s.missing + " (" + (Object.entries(s.extraByBook).map(([k, v]) => k + " " + v).join(", ") || "none yet") + "); still none: " + (Object.entries(s.extraByReason).map(([k, v]) => k + " " + v).join(", ") || "none"),
"Missing reasons: " + (Object.entries(s.byReason).map(([k, v]) => k + " " + v).join(", ") || "none"),
"Snapshot age at pick: median " + (s.ageMedianMs == null ? "NaN" : Math.round(s.ageMedianMs / 1000) + "s") + ", p90 " + (s.ageP90Ms == null ? "NaN" : Math.round(s.ageP90Ms / 1000) + "s"),
"Same-book closing: " + s.closingSameBook + "/" + s.closingEligible + " eligible (" + pct(s.closingRate) + "); closing captured " + s.closing,
"Late closing evidence by book: " + (Object.entries(s.lateByBook).map(([k, v]) => k + " " + v).join(", ") || "none yet")];
const leagues = Object.entries(s.byLeague).sort((a, b) => b[1].total - a[1].total).slice(0, 12);
if (leagues.length) lines.push("Leagues: " + leagues.map(([k, v]) => k + " " + v.priced + "/" + v.total + " (" + pct(v.rate) + ")").join("; "));
const log = snapshot && Array.isArray(snapshot.log) ? snapshot.log : [];
if (log.length) {
const byHour = {};
log.forEach(x => { const h = new Date(Number(x.at)).getUTCHours(), b = byHour[h] || (byHour[h] = { n: 0, refused: 0 }); b.n++; if (x.limited || x.error) b.refused++; });
lines.push("SportyBet snapshot reads in log: " + log.length + ", refused/failed " + log.filter(x => x.limited || x.error).length + " (" + pct(log.filter(x => x.limited || x.error).length / log.length) + "); today " + (snapshot.today == null ? "NaN" : snapshot.today) + "/" + (snapshot.dailyCap == null ? "NaN" : snapshot.dailyCap));
lines.push("Refusals by UTC hour: " + Object.entries(byHour).sort((a, b) => a[0] - b[0]).map(([h, v]) => h + ":00 " + v.refused + "/" + v.n).join(", "));
} else lines.push("SportyBet snapshot log: NaN (not read yet)");
return lines.join("\n");
}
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
function getTrackerImpactLabel(key = "") {
return labelFromKeyMap(key || "none", {
would_block: "Would have been blocked",
weak: "Weak market",
strong: "Strong market",
restricted: "Lock restricted"
}, "No tracker note");
}
function getLatestSeenLineForTrackedPick(pick = {}) {
const cl = Number(pick?.closingLine);
return bbStrictFinite(cl) && cl > 0 ? cl : null;
}
function getTrackedPickLineMoveProxy(pick = {}) {
if (bbPublishedLine(pick) > 0) pick = Object.assign({}, pick, { lineAtPick: bbPublishedLine(pick) }); /* the line of its first day */
const lineAtPick = [pick?.lineAtPick, pick?.line].map((x) => (x == null || typeof x === "boolean" ? NaN : Number(x))).find((x) => Number.isFinite(x) && x > 0); /* the first of them that is a line */
const latestLine = getLatestSeenLineForTrackedPick(pick);
  const side = String(pick?.side || getPickSideFromText(pick?.predictionText || "")).trim().toLowerCase();
if (!bbStrictFinite(lineAtPick) || lineAtPick <= 0 || !bbStrictFinite(latestLine) || ![ "over", "under" ].includes(side)) {
return {
state: "unknown",
delta: null,
latestLine: bbStrictFinite(latestLine) ? latestLine : null,
favorable: null
};
}
const delta = Number((latestLine - lineAtPick).toFixed(2));
if (Math.abs(delta) < .24) {
return {
state: "flat",
delta: delta,
latestLine: latestLine,
favorable: null
};
}
const favorable = side === "over" ? latestLine > lineAtPick : latestLine < lineAtPick;
return {
state: favorable ? "favorable" : "unfavorable",
delta: delta,
latestLine: latestLine,
favorable: favorable
};
}
function buildSettledPickRecord(items = []) {
return bbTrackerRecord(items);
}
function getBestPickShadowSortScore(pick = {}) {
const lockScore = pick?.isLock ? 1e3 : 0;
const confidenceScore = getConfidenceRank(pick?.confidenceGrade || pick?.confidence) * 100;
const edgeScore = bbStrictFinite(getTrackedPickEdgeAbsPoints(pick)) ? getTrackedPickEdgeAbsPoints(pick) : 0;
return lockScore + confidenceScore + edgeScore;
}
function buildBestPickOnlyShadowExperiment(items = []) {
const settledItems = (Array.isArray(items) ? items : []).filter(pick => {
const status = String(pick?.resultStatus || "").toLowerCase();
return [ "win", "loss", "push" ].includes(status) && !TableView.isVoid(pick);
});
const grouped = new Map;
settledItems.forEach(pick => {
const eventKey = String(pick?.eventId || (pick?.matchupKey ? pick.matchupKey + "|" + String(pick?.eventDate || pick?.createdAt || "").slice(0, 10) : "") || `${pick?.homeTeam || "—"}_${pick?.awayTeam || "—"}_${pick?.eventDate || ""}`);
const groupKey = [ String(pick?.league || "unknown"), eventKey ].join("|");
if (!grouped.has(groupKey)) grouped.set(groupKey, []);
grouped.get(groupKey).push(pick);
});
const bestOnly = [];
grouped.forEach(rows => {
const winner = rows.slice().sort((a, b) => {
const aScore = getBestPickShadowSortScore(a) || 0;
const bScore = getBestPickShadowSortScore(b) || 0;
const scoreDiff = bScore - aScore;
if (scoreDiff !== 0) return scoreDiff;
return Number(getTrackedPickEdgeAbsPoints(b) || 0) - Number(getTrackedPickEdgeAbsPoints(a) || 0);
})[0];
if (winner) bestOnly.push(winner);
});
const allRecord = buildSettledPickRecord(settledItems);
const bestRecord = buildSettledPickRecord(bestOnly);
return {
gameCount: grouped.size,
rows: [ {
mode: "All tracked picks",
gameCount: grouped.size,
...allRecord
}, {
mode: "Best pick only",
gameCount: grouped.size,
...bestRecord
} ]
};
}
function rebuildTrackerStats() {
const all = getCanonicalTrackedPicksPool();
  /* a bet that was given back is no result */
  const _settledForDivergence = all.filter((p) =>
    ["win", "loss", "push"].includes(String(p.resultStatus || "").toLowerCase()) && !TableView.isVoid(p),
  );
const _divergent = _settledForDivergence.filter(p => p.engineResultStatus && String(p.engineResultStatus).toLowerCase() !== String(p.resultStatus).toLowerCase());
const _rec = bbTrackerRecord(all);
AppState.tracker.state.stats = {
total: all.length,
settled: _rec.settled,
wins: _rec.wins,
losses: _rec.losses,
pushes: _rec.pushes,
engineDivergenceCount: _divergent.length,
engineDivergenceRate: _settledForDivergence.length ? parseFloat((_divergent.length / _settledForDivergence.length * 100).toFixed(1)) : null
};
g_bbDerivedStale = true;
try {
const _timeOf = new Map(_settledForDivergence.map(p => [ p, getTrackedPickTimeMs(p) ]));
const _settledSorted = _settledForDivergence.slice().sort((a, b) => _timeOf.get(b) - _timeOf.get(a));
const _recentWindow = _settledSorted.slice(0, 30);
if (_recentWindow.length >= 30) {
const _recentWins = _recentWindow.filter(p => String(p.resultStatus).toLowerCase() === "win").length;
const _recentDecisive = _recentWindow.filter(p => String(p.resultStatus).toLowerCase() === "win" || String(p.resultStatus).toLowerCase() === "loss").length;
const _recentWinRate = _recentDecisive > 0 ? _recentWins / _recentDecisive * 100 : null;
if (bbStrictFinite(_recentWinRate) && _recentWinRate < 48) {
if (!window.g_winRateAlertFired) {
window.g_winRateAlertFired = true;
engineDebug("WARN: Win rate below 48% over last 30 settled picks", {
winRatePct: _recentWinRate.toFixed(1),
decisive: _recentDecisive
});
}
} else {
window.g_winRateAlertFired = false;
}
}
} catch (_alertErr) {
engineDebug("win-rate alert check failed", {
error: _alertErr?.message || String(_alertErr)
});
}
return AppState.tracker.state.stats;
}
