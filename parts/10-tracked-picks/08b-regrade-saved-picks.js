/* PART of index.html. */
/* LOCKED NOTE #105: chosen by the owner, see LOCKED-NOTES.md. Old saved,
   tracked and shadow predictions are corrected to the rules of 1 Jan 2027:
   odds/price deleted from decisions (a price may only identify a line or
   book a Bangbet code, never decide), Superbet deleted, Bangbet lines only,
   SportyBet availability is market-level (market not offered = NO PLAY that
   market only; the exact line standing elsewhere does not kill it),
   percentage edge thresholds, centre back to the original, grade preserved.
   A settled pick keeps its original result, score and settled time exactly:
   only its corrected play verdict is written beside them, never over them.
   A pending pick that no longer plays becomes NO PLAY and never settles as
   a play; a pending NO PLAY that was stopped only by a deleted rule (price
   door, Superbet, false SportyBet catalogue, old fixed threshold) and now
   clears the percentage edge plays again. A NO PLAY stopped by a rule that
   still stands (last five, volatility, meetings) is never resurrected by
   the edge alone. */
var BB_REGRADE_VERSION = "bb-regrade-2027-01-01-v1";
var BB_REGRADE_PRICE_FIELDS = [ "paidAtPick", "paid", "price", "priceReceipt", "closingReceipt", "closingComparisonReceipt", "shadowPrice", "closingPrice", "closingOppPrice", "closingPriceCapturedAt", "priceClvPct", "clv", "evPerUnit", "noVigProb", "closingNoVigProb", "clvNoVig", "displayPrice", "priceShown" ];
function bbRegradeStripPrice(p) {
var n = 0;
if (!p || typeof p !== "object") return 0;
BB_REGRADE_PRICE_FIELDS.forEach(function(k) { if (k in p) { delete p[k]; n++; } });
return n;
}
function bbRegradeBucket(mk) {
mk = String(mk || "").toLowerCase();
if (mk === "ft" || mk === "handicap" || mk === "hcp_total" || mk === "w_ou") return "ft";
if (mk === "h1" || mk === "h1_hcp" || mk === "h1_hcp_total") return "h1";
if (mk === "h2" || mk === "h2_hcp") return "h2";
if (mk === "team_a" || mk === "team_b") return "team";
if (mk === "h1_team_a" || mk === "h1_team_b") return "h1t";
if (mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q[1-4]_hcp$/.test(mk)) return "q";
if (/^q1_team_[ab]$/.test(mk)) return "q1t";
return null;
}
var BB_REGRADE_CHANCE_MARKETS = { margin: 1, sweep: 1, run: 1, assists: 1, fts: 1, fg2_home: 1, fg2_away: 1, q1_wou: 1 };
function bbRegradeNum(v) {
if (v == null || v === "" || typeof v === "boolean") return NaN;
var n = Number(v);
return Number.isFinite(n) ? n : NaN;
}
function bbRegradeGrade(p) {
var norm = function(v) {
var g = String(v == null ? "" : v).trim().toUpperCase();
if (/^A[+-]?$/.test(g)) return "A";
if (/^B[+-]?$/.test(g)) return "B";
if (/^(?:C[+-]?|D[+-]?)$/.test(g)) return "C";
return "";
};
return norm(p && (p.confidenceGrade || p.confidence || p.grade || p.confidenceDisplay)) ||
norm(p && p.modelGrade) || norm(p && p.originalConfidenceGrade) ||
norm(p && p.diagnostics && p.diagnostics.confidenceGrade) || "";
}
function bbRegradeText(p) {
var t = [ p && p.predictionText, p && p.pick, p && p.displayPick, p && p.decision ].map(function(x) { return String(x == null ? "" : x).trim(); }).filter(Boolean)[0] || "";
return t;
}
function bbRegradeWasPlay(p) {
var t = bbRegradeText(p).toUpperCase();
if (t === "PLAY") return true;
if (!t || t === "NO PLAY" || t === "NAN" || t === "—" || t === "-" || t === "NO_PLAY") return false;
return true;
}
var BB_REGRADE_OLD_RULE_RE = /price|odds|pays too little|value|superbet|below required|did not clear[^.]*threshold|edge[^.]*threshold|threshold[^.]*edge|not offered on sportybet|line not available on sportybet|no bookmaker shows|chance[^.]*below|below[^.]*chance/i;
/* The verdict of one saved prediction under the new rules, without touching
   it. p is tracker-shaped or learner-market-shaped (league may be passed). */
function bbRegradeVerdict(p, league, receiptBookIn) {
var mk = String(p && p.marketKey || "").toLowerCase();
var reasons = [], unknown = false;
var receiptBook = String(receiptBookIn || p && p.priceReceipt && p.priceReceipt.book || p && p.book || p && p.provider || "").toLowerCase();
if (mk === "winner") reasons.push("Winner market is never played");
if (receiptBook === "superbet") reasons.push("Superbet is deleted; the pick stood on a Superbet line");
if (p && p.sportyMarketListed === false) reasons.push("Not offered on SportyBet (market level)");
var grade = bbRegradeGrade(p);
if (!grade) reasons.push("Grade gate: prediction is unrated and cannot be played");
var bucket = bbRegradeBucket(mk), threshold = null, edge = bbRegradeNum(p && p.edge);
if (!Number.isFinite(edge)) edge = bbRegradeNum(p && p.rawEdge);
if (bucket) {
threshold = typeof bbEdgePointsFor === "function" ? Number(bbEdgePointsFor(league || p && p.league, bucket)) : NaN;
var gap = bbRegradeNum(p && p.gameBlowoutGap);
if (Number.isFinite(threshold) && Number.isFinite(gap) && gap > 15) threshold *= 1.15;
if (!Number.isFinite(edge)) {
var proj = bbRegradeNum(p && (p.projection != null ? p.projection : p.proj)), line = bbRegradeNum(p && (p.lineAtPick != null ? p.lineAtPick : p.line));
if (Number.isFinite(proj) && Number.isFinite(line) && mk !== "handicap") edge = proj - line;
}
if (!Number.isFinite(threshold) || threshold <= 0 || !Number.isFinite(edge)) unknown = true;
else if (Math.abs(edge) + 1e-9 < threshold - 0.05) reasons.push("Edge " + Math.abs(edge).toFixed(2) + " pts below the percentage threshold " + threshold.toFixed(2) + " pts for " + mk);
} else if (BB_REGRADE_CHANCE_MARKETS[mk]) {
var chance = p && p.bbCentreOn === true && Number.isFinite(bbRegradeNum(p.bbEvOldWin)) ? bbRegradeNum(p.bbEvOldWin) : bbRegradeNum(p && p.winProbability);
threshold = 0.55;
if (!Number.isFinite(chance)) unknown = true;
else if (chance < 0.55) reasons.push("Chance " + Math.round(chance * 100) + "% below the 55% a pick needs");
} else if (mk && mk !== "other") unknown = true;
return { play: reasons.length === 0, reasons: reasons, unknown: unknown, threshold: Number.isFinite(threshold) ? threshold : null, edge: Number.isFinite(edge) ? edge : null, grade: grade };
}
function bbRegradeUnderlying(p) {
var t = [ p && p.blockedPick, p && p.originalPredictionText, p && p.originalPick ].map(function(x) { return String(x == null ? "" : x).trim(); }).filter(function(x) { return x && x.toUpperCase() !== "NO PLAY" && x.toUpperCase() !== "NAN"; })[0];
if (t) return t;
var mk = String(p && p.marketKey || "").toLowerCase(), line = bbRegradeNum(p && (p.lineAtPick != null ? p.lineAtPick : p.line));
var side = String(p && p.side || "").toLowerCase();
if (bbRegradeBucket(mk) && mk !== "handicap" && Number.isFinite(line) && (side === "over" || side === "under")) return side.toUpperCase() + " " + line;
return "";
}
function bbRegradeSavedPick(p, nowIso) {
if (!p || typeof p !== "object") return { changed: false, verdict: null };
var receiptBook = String(p.priceReceipt && p.priceReceipt.book || p.book || p.provider || "").toLowerCase();
var stripped = bbRegradeStripPrice(p);
if (p.regradeVersion === BB_REGRADE_VERSION && p.regradedPlayStatus) return { changed: stripped > 0, verdict: p.regradedPlayStatus, already: true };
var now = nowIso || new Date().toISOString();
var wasPlay = bbRegradeWasPlay(p);
var v = bbRegradeVerdict(p, null, receiptBook);
var settled = [ "win", "loss", "push", "void", "no_play_settled", "invalid", "invalid_side", "invalid_data" ].includes(String(p.resultStatus || "").toLowerCase());
var verdict, reason;
if (wasPlay) {
verdict = v.play ? "PLAY" : "NO PLAY";
reason = v.play ? (v.unknown ? "Kept: no stored edge to re-judge under the percentage thresholds" : "Clears the percentage edge threshold; odds/Superbet no longer decide") : v.reasons.join("; ");
} else {
var oldReason = String(p.noPlayReason || p.reason || p.whyPick || "");
var underlying = bbRegradeUnderlying(p);
var resurrect = v.play && !v.unknown && underlying && BB_REGRADE_OLD_RULE_RE.test(oldReason) &&
!(p.sportyMarketListed === false) && String(p.marketKey || "").toLowerCase() !== "winner";
verdict = resurrect ? "PLAY" : "NO PLAY";
reason = resurrect ? "Stopped only by a deleted rule (" + oldReason + "); clears the percentage edge threshold now" :
v.play ? "NO PLAY stands: stopped by a rule that still stands" : v.reasons.join("; ");
if (resurrect && !settled) {
p.predictionText = underlying;
if ("pick" in p) p.pick = underlying;
if ("displayPick" in p) p.displayPick = underlying;
if ("bufferedPickText" in p) p.bufferedPickText = underlying;
p.noPlay = false;
if (p.regradeNowOff === true) { delete p.nowOff; delete p.regradeNowOff; }
p.noPlayReason = null;
if (p.status === "NO PLAY") p.status = "PLAY";
delete p.blockedPick;
}
}
if (wasPlay && verdict === "NO PLAY" && !settled) {
var oldText = bbRegradeText(p);
if (oldText && oldText.toUpperCase() !== "NO PLAY") p.blockedPick = p.blockedPick || oldText;
p.predictionText = "NO PLAY";
if ("pick" in p) p.pick = "NO PLAY";
if ("displayPick" in p) p.displayPick = "NO PLAY";
if ("bufferedPickText" in p) p.bufferedPickText = "NO PLAY";
p.noPlay = true;
p.status = "NO PLAY";
p.noPlayReason = reason;
p.isLock = false;
p.lockRestricted = true;
if (p.nowOff !== true) { p.nowOff = true; p.regradeNowOff = true; }
}
/* Grade preserved: restore the letter a deleted price/SportyBet stop
   nullified, from the model grade that was kept; never invent a grade. */
if (v.grade) {
p.confidence = v.grade;
p.confidenceGrade = v.grade;
if (!p.originalConfidenceGrade) p.originalConfidenceGrade = v.grade;
if (!p.modelGrade) p.modelGrade = v.grade;
}
p.regradeVersion = BB_REGRADE_VERSION;
p.regradedAt = now;
p.corrected = true;
p.regradedPlayStatus = verdict;
p.regradeReason = reason;
p.regradeThreshold = v.threshold;
p.regradeEdge = v.edge;
p.regradeChanged = verdict !== (wasPlay ? "PLAY" : "NO PLAY");
p.regradeSettledPreserved = settled;
return { changed: true, verdict: verdict, flipped: p.regradeChanged, settled: settled, priceStripped: stripped };
}
/* Shadow blocked log (BB_SHADOW_BLOCKED): blocked picks kept for measuring.
   Their would-win/would-lose result is history and stays; the corrected
   verdict is written beside it. */
var g_bbShadowRegraded = false;
function bbRegradeShadowBlocked(nowIso) {
var out = { total: 0, changed: 0, play: 0, noPlay: 0 };
try {
if (typeof localStorage === "undefined") return out;
var arr = JSON.parse(localStorage.getItem("BB_SHADOW_BLOCKED") || "[]");
if (!Array.isArray(arr)) return out;
var now = nowIso || new Date().toISOString(), dirty = false;
arr.forEach(function(e) {
if (!e || typeof e !== "object") return;
out.total++;
var stripped = bbRegradeStripPrice(e);
if (e.regradeVersion === BB_REGRADE_VERSION && e.regradedPlayStatus) { if (stripped) dirty = true; }
else {
var probe = { marketKey: e.marketKey, league: e.league, side: String(e.side || "").toLowerCase(), line: e.line, projection: e.proj, predictionText: "NO PLAY", blockedPick: String(e.side || "") + " " + e.line, noPlayReason: e.noPlayReason || e.reason || "", confidenceGrade: e.confidenceGrade || e.confidence || "B", resultStatus: e.result ? "no_play_settled" : "pending" };
/* A shadow entry has no grade of its own; the edge/market rules decide it,
   so the probe carries a neutral grade instead of inventing one for it. */
var v = bbRegradeVerdict(probe, e.league);
var oldRule = BB_REGRADE_OLD_RULE_RE.test(String(e.noPlayReason || e.reason || ""));
e.regradedPlayStatus = v.play && !v.unknown && oldRule ? "PLAY" : "NO PLAY";
e.regradeReason = e.regradedPlayStatus === "PLAY" ? "Stopped only by a deleted rule; clears the percentage edge threshold now" : v.reasons.join("; ") || "NO PLAY stands: stopped by a rule that still stands";
e.regradeVersion = BB_REGRADE_VERSION;
e.regradedAt = now;
e.corrected = true;
e.regradeThreshold = v.threshold;
dirty = true;
out.changed++;
}
if (e.regradedPlayStatus === "PLAY") out.play++; else out.noPlay++;
});
if (dirty) localStorage.setItem("BB_SHADOW_BLOCKED", JSON.stringify(arr));
g_bbShadowRegraded = true;
} catch (_e) {}
return out;
}
/* Learner batches, shadow-slate batches among them: the original decision,
   pick, grade and result are the learner's history and stay exactly as
   captured (the sealed snapshot is not touched); the corrected decision is
   written beside them and every price field is removed. Auto tracked picks
   riding on a shadow batch are tracker-shaped and corrected in full. */
function bbRegradeLearnerBatches(batches, nowIso) {
var out = { batches: 0, markets: 0, changed: 0, flipped: 0, priceStripped: 0, changedBatchIds: [] };
var now = nowIso || new Date().toISOString();
(Array.isArray(batches) ? batches : []).forEach(function(b) {
if (!b || typeof b !== "object") return;
out.batches++;
var batchChanged = false;
(Array.isArray(b.markets) ? b.markets : []).forEach(function(m) {
if (!m || typeof m !== "object") return;
out.markets++;
var receiptBook = String(m.priceReceipt && m.priceReceipt.book || m.book || m.provider || "").toLowerCase();
var stripped = bbRegradeStripPrice(m);
out.priceStripped += stripped;
if (stripped) batchChanged = true;
if (m.regradeVersion === BB_REGRADE_VERSION && m.regradedDecision) return;
var wasPlay = String(m.decision || "").toUpperCase() === "PLAY" || bbRegradeWasPlay(m);
var v = bbRegradeVerdict(m, b.league, receiptBook);
var verdict;
if (wasPlay) verdict = v.play ? "PLAY" : "NO PLAY";
else {
var oldReason = String(m.reason || m.noPlayReason || (m.features && m.features.noPlayReason) || "");
verdict = v.play && !v.unknown && BB_REGRADE_OLD_RULE_RE.test(oldReason) ? "PLAY" : "NO PLAY";
}
m.regradedDecision = verdict;
m.regradeReason = verdict === "PLAY" && !wasPlay ? "Stopped only by a deleted rule; clears the percentage edge threshold now" :
verdict === "NO PLAY" && wasPlay ? v.reasons.join("; ") :
verdict === "PLAY" ? "Clears the percentage edge threshold; odds/Superbet no longer decide" : v.reasons.join("; ") || "NO PLAY stands: stopped by a rule that still stands";
m.regradeVersion = BB_REGRADE_VERSION;
m.regradedAt = now;
m.corrected = true;
m.regradeThreshold = v.threshold;
m.regradeChanged = verdict !== (wasPlay ? "PLAY" : "NO PLAY");
if (m.regradeChanged) out.flipped++;
out.changed++;
batchChanged = true;
});
(Array.isArray(b.autoTrackedPicks) ? b.autoTrackedPicks : []).forEach(function(p) {
var r = bbRegradeSavedPick(p, now);
if (r.changed && !r.already) { out.changed++; batchChanged = true; }
if (r.flipped) out.flipped++;
});
if (batchChanged && b.id) out.changedBatchIds.push(String(b.id));
});
return out;
}
if (typeof window !== "undefined") {
window.bbRegradeSavedPick = bbRegradeSavedPick;
window.bbRegradeShadowBlocked = bbRegradeShadowBlocked;
window.bbRegradeLearnerBatches = bbRegradeLearnerBatches;
window.BB_REGRADE_VERSION = BB_REGRADE_VERSION;
}
