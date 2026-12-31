/* PART of index.html. Inside bbEdgeLabModule, piece 3 of 5. */
var receiptBook = p.priceReceipt && p.priceReceipt.status === "PRICED" ? String(p.priceReceipt.book || "") : "";
if (receiptBook && receiptBook !== "unknown" && receiptBook !== closeBook) { /* a bookmaker nobody knows is not the same one */
if (closeReceipt) { closeReceipt.status = "BOOK_MISMATCH"; closeReceipt.reason = closeBook === "unknown" ? "CLOSING_BOOK_UNKNOWN" : "CLOSING_BOOK_DIFFERS_FROM_RECEIPT_BOOK"; }
p.closingComparisonReceipt = closeReceipt;
return;
}
p.closingLine = closeLine;
p.clv = typeof computeClv === "function" ? computeClv(side, lp, closeLine) : null;
p.closingAt = stamp;
p.closingMinsToTip = minsToTip;
p.closingSource = "auto";
p.closingReceipt = closeReceipt;
p.closingBook = closeBook;
p.closingPrice = closeReceipt && closeReceipt.status === "PRICED" ? closeReceipt.price : null;
p.closingOppPrice = closeReceipt ? closeReceipt.oppositePrice : null;
p.closingPriceCapturedAt = stamp;
p.priceClvPct = p.priceReceipt && closeReceipt && p.priceReceipt.book === closeReceipt.book && bbSameBetPrice(p.priceReceipt, closeReceipt) && Number(p.priceReceipt.price) > 1 && Number(closeReceipt.price) > 1 ? (Number(p.priceReceipt.price) / Number(closeReceipt.price) - 1) * 100 : null;
captured++;
});
await new Promise(function(res) {
setTimeout(res, 700);
});
}
if (captured && typeof scheduleTrackerSave === "function") scheduleTrackerSave();
} catch (e) {
capLast.note = String(e && e.message || e).slice(0, 120);
} finally {
capBusy = false;
}
capLast = {
at: Date.now(),
captured: captured,
tried: tried,
waiting: waiting,
note: capLast.note
};
return capLast;
}
function clvData() {
var pool = [];
try {
pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : [];
} catch (e) {
pool = [];
}
var settled = pool.filter(function(p) {
return p && /^(win|loss|push)$/i.test(String(p.resultStatus || ""));
});
var withClv = pool.filter(function(p) {
return p && num(p.closingLine) != null && num(p.clv) != null;
});
var fresh = withClv.filter(function(p) {
var m = num(p.closingMinsToTip);
return m != null && m >= 0 && m <= CLV_FRESH_MIN;
});
function split(arr) {
var pos = arr.filter(function(p) {
return p.clv > 0;
}), neg = arr.filter(function(p) {
return p.clv < 0;
}), zero = arr.filter(function(p) {
return num(p.clv) === 0;
});
function rec(a) {
var s = a.filter(function(p) {
return /^(win|loss)$/i.test(String(p.resultStatus || ""));
}), w = s.filter(function(p) {
return /^win$/i.test(p.resultStatus);
}).length;
return {
n: s.length,
w: w,
wr: s.length ? w / s.length : null
};
}
var sum = arr.reduce(function(a, p) {
return a + (num(p.clv) || 0);
}, 0);
return {
n: arr.length,
pos: pos.length,
neg: neg.length,
zero: zero.length,
avg: arr.length ? sum / arr.length : null,
beat: arr.length ? pos.length / arr.length : null,
posRec: rec(pos),
negRec: rec(neg)
};
}
var byMarket = {};
fresh.forEach(function(p) {
var k = lc(p.marketKey);
(byMarket[k] = byMarket[k] || []).push(p);
});
