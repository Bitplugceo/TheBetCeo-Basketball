/* PART of index.html. */
function bbTrackerSummarySnapshot() {
const kept = bbTrackerLook();
if (!kept.sum) {
const pool = getCanonicalTrackedPicksPool();
const buckets = {
win: 0,
loss: 0,
push: 0,
noPlay: 0,
invalid: 0,
pending: 0,
void: 0,
unknown: 0
};
const open = [];
pool.forEach(p => {
const k = bbTrackerStatusCategory(p);
if (k === "no_play_settled") buckets.noPlay++; else if (buckets[k] != null) buckets[k]++;
if (k === "pending") open.push(p);
});
kept.sum = { rec: bbTrackerRecord(pool), buckets: buckets, open: open, total: pool.length, priceReceipts: typeof bbPriceReceiptSummary === "function" ? bbPriceReceiptSummary(pool) : null };
}
const { rec, buckets, open, total, priceReceipts } = kept.sum;
const live = open.filter(p => p?.eventId && typeof g_liveGameStatus !== "undefined" && g_liveGameStatus && g_liveGameStatus.has(p.eventId)).length;
const _bbNowPw = Date.now();
const pendingOnPage = open.filter(p => bbTrackerPickOnPage(p, _bbNowPw)).length;
return {
...rec,
...buckets,
total: total,
settled: buckets.win + buckets.loss + buckets.push,
pending: buckets.pending,
pendingOnPage: pendingOnPage,
awaitingResult: Math.max(0, buckets.pending - pendingOnPage),
live: live,
priceReceipts: priceReceipts || null
};
}
TableView.asking(() => { bbRenderTrackerSummaryHeader(); if (window.__rvRepaint) window.__rvRepaint(); });
function bbRenderTrackerSummaryHeader() {
try {
const summaryEl = document.getElementById("trackerSummary");
if (!summaryEl) return null;
let el = document.getElementById("trackerSummaryCounts");
if (!el) {
summaryEl.innerHTML = '<span id="trackerSummaryCounts"></span>';
el = document.getElementById("trackerSummaryCounts");
}
const s = bbTrackerSummarySnapshot();
el.textContent = TableView.counts({ live: s.live, pending: s.pendingOnPage, wins: s.wins, losses: s.losses, pushes: s.pushes, voids: s.voids, waiting: s.awaitingResult }) + (s.priceReceipts && s.priceReceipts.total ? ` • priced receipts ${s.priceReceipts.priced}/${s.priceReceipts.total}` : "") + (s.invalid || s.unknown ? ` • ${s.invalid + s.unknown} data/status issues` : "");
return s;
} catch (_eHdr) {
return null;
}
}
function bbEdgePctText(p) {
if (!bbStrictFinite(p.edgePct)) return "NaN";
const v = Number(p.edgePct) * (String(p.edgePctUnit || "percent").toLowerCase() === "fraction" ? 100 : 1);
return (v > 0 ? "+" : "") + v.toFixed(1) + "%";
}
