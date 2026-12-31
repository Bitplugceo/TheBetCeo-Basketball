/* PART of index.html. Inside , piece 4 of 15. */
function getTrack() {
var all = readTrackedPicks(), ver = "";
try {
ver = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "") : "";
} catch (e) {
ver = "";
}
if (ver) {
var cur = buildTrackRecord(all.filter(function(p) {
return String(p && p.modelVersion || "") === ver;
}));
if (cur.n >= CAL.TRUST_N) return cur;
}
return buildTrackRecord(all);
}
var _trackCache = null, _trackCacheAt = 0;
function getTrackCached() {
var now = Date.now();
if (!_trackCache || now - _trackCacheAt > 6e4) {
try {
_trackCache = getTrack();
} catch (e) {
_trackCache = null;
}
_trackCacheAt = now;
}
return _trackCache;
}
function shrinkRes(st, prior) {
if (!st || st.n < CAL.MIN_LEVEL_N) return prior;
var r = st.w / st.n - st.mp / st.n;
return prior + st.n / (st.n + CAL.K) * (r - prior);
}
function calibrate(T, lg, mk, dir, pRaw, tier) {
var l = normLg(lg), m = String(mk || "").toLowerCase(), d = String(dir || "").toLowerCase(), est = 0, nLM = 0;
if (T) {
est = shrinkRes(T.M[m], 0);
var lm = T.LM[l + "|" + m];
est = shrinkRes(lm, est);
nLM = lm ? lm.n : 0;
var lmd = T.LMD[l + "|" + m + "|" + d];
est = shrinkRes(lmd, est);
}
est = Math.max(-CAL.MAX_ADJ, Math.min(CAL.MAX_ADJ, est));
var pen = (TIER_PEN[tier] != null ? TIER_PEN[tier] : TIER_PEN[1]) * CAL.K / (CAL.K + nLM);
return {
p: Math.max(.01, Math.min(.99, Number(pRaw) + est - pen)),
adj: est,
pen: pen,
n: nLM
};
}
function candKey(c) {
var b = c && c.book || {};
return String(c && c.marketKey || "") + "|" + String(c && c.pick || "") + "|" + String(c && c.line) + "|" + [ b.eventId, b.marketId, b.specifier, b.outcomeId ].map(function(x) {
return String(x == null ? "" : x).trim();
}).join("|");
}
