/* PART of index.html. Inside , piece 2 of 15. */
function isFullPlay(p) {
if (!p || typeof p !== "object") return false;
var pk = String(p.pick || "").trim().toUpperCase();
var dp = String(p.displayPick || p.bufferedPickText || p.pick || "").trim().toUpperCase();
if (!pk || pk === "NO PLAY" || pk === "NAN") return false;
if (!dp || dp === "NO PLAY" || dp === "NAN") return false;
if (/^LEAN\b/.test(pk) || /^LEAN\b/.test(dp) || String(p.recommendationTier || "").toLowerCase() === "lean") return false;
if (p.fullModel === false || p.projectionOnly === true || p.isShadow === true) return false;
if (typeof bbCanonicalPredictionGrade === "function" && bbCanonicalPredictionGrade(p) === "UNRATED") return false;
if (String(p.validationStatus || "").toUpperCase() === "ERROR") return false;
if (!fin(p.winProbability) || !(Number(p.winProbability) > 0 && Number(p.winProbability) <= 1) || fin(p.pushProbability) && !(Number(p.pushProbability) >= 0 && Number(p.pushProbability) < 1)) return false; /* a chance lies between 0 and 1 */
var mkLine = String(p.marketKey || "").toLowerCase();
if (mkLine === "winner") return false; /* a winner alone is never played here */
var ln = usedLine(p);
if (MoreMarkets.has(mkLine)) return !!MoreMarkets.words(p) && (MoreMarkets.noLine(mkLine) || isFinite(ln));
if (!isFinite(ln) || (mkLine === "handicap" ? false : ln <= 0)) return false;
return true;
}
function strength(p) {
var w = Number(p.winProbability), push = bbResolveKnownPushProbability(p);
if (typeof bbConditionalWinProbability === "function") {
var c = bbConditionalWinProbability(w, push);
if (isFinite(c)) return c;
}
return NaN;
}
function edgeMult(p) {
var e = Math.abs(Number(p.highEdgeMultiple));
return isFinite(e) ? e : 0;
}
function cmpPick(a, b) {
return Number(!!b.p.isLock) - Number(!!a.p.isLock) || b.s - a.s || gradeRank(b.p.confidence) - gradeRank(a.p.confidence) || edgeMult(b.p) - edgeMult(a.p);
}
function marketName(p) {
var n = String(p.name || ""), i = n.indexOf("<span");
if (i >= 0) n = n.slice(0, i);
return n.replace(/<[^>]*>/g, "").trim() || String(p.marketKey || "").toUpperCase();
}
function pickText(p, meta) {
var raw = p.bufferedPickText || p.displayPick || p.pick;
try {
if (typeof formatMarginPickForDisplay === "function") raw = formatMarginPickForDisplay(raw, p.marketKey, meta && meta.homeTeam || "Home", meta && meta.awayTeam || "Away", p.line);
} catch (e) {}
return String(raw || "").trim();
}
function resolveMarketIdentity(candidate) {
var rawKey = String(candidate && candidate.marketKey || "").trim().toLowerCase();
var label = String(candidate && (candidate.market || candidate.name || candidate.marketName) || "").trim();
return bbResolveMarketIdentity(label, rawKey);
}
function canonicalParlayMarketKey(candidate) {
var r = resolveMarketIdentity(candidate);
return r.ok ? String(r.key).toLowerCase() : "other";
}
var BAD_STATUS_RE = /^(?:noplay|no[\s_-]play|invalid|error|stale|suspended|closed|inactive|expired|unavailable|removed)$/;
function candidateRejectReason(c, g, o, nowMs) {
o = o || {};
if (!c || typeof c !== "object") return "invalid";
var BADTXT = /^(?:NO PLAY|NAN|NULL|UNDEFINED)$/;
var pk = String(c.pick == null ? "" : c.pick).trim().toUpperCase();
if (!pk || BADTXT.test(pk) || /^LEAN\b/.test(pk)) return "noplay";
var dp = [ c.displayPick, c.bufferedPickText ];
for (var i = 0; i < dp.length; i++) {
if (dp[i] != null && String(dp[i]).trim() !== "") {
var d = String(dp[i]).trim().toUpperCase();
if (BADTXT.test(d) || /^LEAN\b/.test(d)) return "noplay";
}
}
if (c.noPlay === true || c.isNoPlay === true) return "noplay";
if (typeof bbCanonicalPredictionGrade === "function" && bbCanonicalPredictionGrade(c) === "UNRATED") return "unrated";
if (String(c.recommendationTier || "").toLowerCase() === "lean") return "noplay";
if (c.fullModel === false || c.projectionOnly === true || c.isShadow === true) return "invalid";
if (c.invalid === true || c.valid === false || c.playable === false) return "invalid";
if (c.stale === true) return "stale";
if (c.suspended === true || c.isSuspended === true || c.marketSuspended === true) return "suspended";
var st = [ c.status, c.validationStatus, c.state ].map(function(v) { return String(v == null ? "" : v).trim().toLowerCase(); }).find(function(v) { return v && BAD_STATUS_RE.test(v); }) || "";
if (st && BAD_STATUS_RE.test(st)) return /susp/.test(st) ? "suspended" : /stale|expired/.test(st) ? "stale" : /no/.test(st) && /play/.test(st) ? "noplay" : "invalid";
var w = Number(c.win);
if (!(fin(c.win) && w > 0 && w <= 1)) return "invalid";
var _candLine = c.displayLineUsed != null ? c.displayLineUsed : c.lineAtPick != null ? c.lineAtPick : c.line;
if (bbUnsupportedSplitSettlementLine(_candLine)) return "unsupported_split_settlement_line";
if (!Number.isFinite(bbResolveKnownPushProbability(c))) return "push_probability_unavailable";
if (o.requireBookIdentity) {
var bk = c.book || {};
var mk = String(c.marketKey || "").toLowerCase();
if (!apCompleteBook(c)) return "incomplete_book";
if (mk !== "winner" && !MoreMarkets.noLine(mk) && !fin(c.line)) return "line_mismatch";
if (mk !== "handicap" && !MoreMarkets.has(mk) && fin(c.line)) {
var sm = /(?:^|[|,;&\s])total=(-?\d+(?:\.\d+)?)(?=$|[|,;&\s])/i.exec(String(bk.specifier));
if (sm && Math.abs(Number(sm[1]) - Number(c.line)) > 1e-9) return "line_mismatch";
}
}
return "";
}
