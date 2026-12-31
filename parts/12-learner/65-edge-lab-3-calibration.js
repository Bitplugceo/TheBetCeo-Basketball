/* PART of index.html. Inside bbEdgeLabModule, piece 3 of 5. */
function calibration(rows) {
var excludedMissingPushProbability = 0;
var calibrated = rows.filter(function(r) {
return r.play && r.result !== "PUSH" && r.p != null && r.p > 0 && r.p < 1;
}).map(function(r) {
var push = r.pushProbability;
if (push == null || !Number.isFinite(Number(push)) || Number(push) < 0 || Number(push) >= 1) {
excludedMissingPushProbability++;
return null;
}
var decisive = Number(r.p) / (1 - Number(push));
if (!Number.isFinite(decisive) || decisive <= 0 || decisive >= 1) {
excludedMissingPushProbability++;
return null;
}
return Object.assign({}, r, {
p: decisive,
calibrationProbability: decisive
});
}).filter(Boolean);
var play = calibrated;
var recent = play.slice().sort(function(a, b) { return (b.settled || 0) - (a.settled || 0); }).slice(0, 1e3);
var edges = [ [ 0, .52 ], [ .52, .56 ], [ .56, .6 ], [ .6, .65 ], [ .65, 1.01 ] ];
var bucketsOf = function(list) { return edges.map(function(e) {
var rs = list.filter(function(r) {
return r.p >= e[0] && r.p < e[1];
}), t = tally(rs);
return {
lo: e[0],
hi: Math.min(e[1], 1),
n: t.dec,
avgP: t.avgP,
wr: t.wr,
gap: t.avgP != null && t.wr != null ? t.avgP - t.wr : null
};
}); };
var buckets = bucketsOf(play), recentBuckets = bucketsOf(recent), now = tally(recent), nowGap = now.avgP != null && now.wr != null ? now.avgP - now.wr : null;
/* more than luck: more than twice the uncertainty of that many picks */
var real = function(gap, p, n) { return gap != null && Math.abs(gap) > .03 && Math.abs(gap) > 2 * Math.sqrt(p * (1 - p) / n); };
var all = tally(play), grades = {};
[ "A", "B", "C" ].forEach(function(g) {
grades[g] = tally(calibrated.filter(function(r) {
return r.grade === g;
}));
});
var overallGap = all.avgP != null && all.wr != null ? all.avgP - all.wr : null, notes = [];
if (excludedMissingPushProbability) notes.push(excludedMissingPushProbability + " decisive outcomes excluded because their push probability was not stored; no unconditional probability was compared with decisive-only results.");
var span = play.length > recent.length ? "the last 1,000 picks" : "all " + recent.length + " picks";
if (now.dec >= 300 && real(nowGap, now.avgP, now.dec)) notes.push((nowGap > 0 ? "Overconfident in " : "Underconfident in ") + span + ": predicted " + pct(now.avgP) + ", won " + pct(now.wr) + "." + (nowGap > 0 ? " Treat edges as smaller than shown." : ""));
recentBuckets.forEach(function(b) {
if (b.n >= 100 && real(b.gap, b.avgP, b.n)) notes.push("Picks shown at " + Math.round(b.lo * 100) + " to " + Math.round(b.hi * 100) + "%: predicted " + pct(b.avgP) + ", won " + pct(b.wr) + " (" + b.n + " of " + span + ").");
});
if (all.dec >= 30 && overallGap != null) {
if (overallGap > .05) notes.push("Overconfident: predicted win chance runs about " + (overallGap * 100).toFixed(1) + " points above what actually wins. Treat edges as smaller than shown."); else if (overallGap < -.05) notes.push("Underconfident: picks win about " + (Math.abs(overallGap) * 100).toFixed(1) + " points more often than predicted."); else if (!notes.some(function(n) { return /confident in|Picks shown/.test(n); })) notes.push("Well calibrated: predicted and actual win rates are within 5 points.");
} else notes.push("Not enough probability-tagged settled picks yet (" + all.dec + "/30).");
if (grades.A.dec >= 20 && grades.B.dec >= 20) {
if (grades.A.wr <= grades.B.wr) notes.push("Grades are not separating yet: A (" + pct(grades.A.wr) + ") is not beating B (" + pct(grades.B.wr) + ")."); else notes.push("Grades separate: A (" + pct(grades.A.wr) + ") beats B (" + pct(grades.B.wr) + ").");
}
return {
buckets: buckets,
recentBuckets: recentBuckets,
recent: now,
recentGap: nowGap,
all: all,
grades: grades,
overallGap: overallGap,
notes: notes,
probabilitySpace: "DECISIVE_CONDITIONAL_P_WIN_GIVEN_NOT_PUSH",
excludedMissingPushProbability: excludedMissingPushProbability
};
}
function pickSide(p) {
var side = String(p.side || "").trim().toUpperCase();
if (side === "OVER" || side === "UNDER") return side;
var t = String(p.pick || p.displayPick || "").toUpperCase(), found = t.match(/\b(?:OVER|UNDER)(?=\s+-?\d)/g) || t.match(/\b(?:OVER|UNDER)\b/g);
return found ? found[found.length - 1] : "";
}
function sideDir(p) {
var s = typeof bbPickSide === "function" ? bbPickSide(p) : "";
if (s) return s;
var t = lc(p && p.side);
return t === "home" || t === "team_a" ? "home" : t === "away" || t === "team_b" ? "away" : "";
}
function parseLines(data, league) {
var out = {}, ctx = {}, markets = data && data.markets || [], home = data && data.homeTeamName, away = data && data.awayTeamName;
BB_SPORTY_FIELDS.forEach(function(f) {
if (typeof bbSportyFieldAllowedForLeague === "function" && !bbSportyFieldAllowedForLeague(f[1], league)) return;
var r = null;
try {
r = bbSportyResolveField(markets, f, home, away, NaN, ctx);
} catch (e) {
r = null;
}
if (r) {
out[f[0]] = r;
if (f[2] === "FT total") ctx.ft = Number(r.line);
if (f[2] === "1H total") ctx.h1 = Number(r.line);
}
});
return out;
}
async function loadEvent(p, ko) {
var data = null, swapped = false;
if (p.sportyEventId) {
try {
delete _bbSpEventCache[String(p.sportyEventId)];
} catch (e) {}
var r = await bbSportyFetchEvent({
eventId: p.sportyEventId,
homeTeamName: p.homeTeam,
awayTeamName: p.awayTeam,
estimateStartTime: ko
}, "edgelab|" + p.sportyEventId);
if (r && r.ok && r.data) {
data = r.data;
swapped = bbSportyEngineSidesReversed(data.homeTeamName, data.awayTeamName, p.homeTeam, p.awayTeam, false);
}
} else {
var r2 = await bbSportyLookup([ [ p.homeTeam, p.awayTeam ] ], null, ko, {
srMatchId: "",
league: p.league,
forceRefresh: false
});
if (r2 && r2.ok && r2.data) {
data = r2.data;
swapped = !!r2.swapped;
}
}
return data ? {
data: data,
swapped: swapped
} : null;
}
var capAsked = new Map, capBusy = false, capLast = {
at: 0,
captured: 0,
tried: 0,
waiting: 0,
note: ""
};
async function captureClosing() {
if (capBusy || document.hidden || navigator.onLine === false) return capLast;
if (typeof AppState === "undefined" || !AppState.tracker || !AppState.tracker.state) return capLast;
if (typeof bbSportyFetchEvent !== "function" || typeof bbSportyResolveField !== "function") return capLast;
capBusy = true;
var captured = 0, tried = 0, waiting = 0;
try {
var now = Date.now(), groups = new Map;
(AppState.tracker.state.activePicks || []).forEach(function(p) {
if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return;
var mk = lc(p.marketKey);
if (mk === "handicap" ? !sideDir(p) : !CLV_FIELD[mk] || !pickSide(p)) return;
if (num(p.closingLine) != null && !p.closingAt) return;
var ko = typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate);
if (!ko) return;
var mins = (ko - now) / 6e4;
if (mins <= .5) return;
if (mins > CLV_WINDOW_MIN) {
waiting++;
return;
}
if (now - (Number(p.closingAt) || 0) < CLV_MIN_GAP_MS) return;
var gk = String(p.sportyEventId || p.eventId || p.homeTeam + "|" + p.awayTeam) + "|" + ko;
if (!groups.has(gk)) groups.set(gk, {
key: gk,
ko: ko,
picks: []
});
groups.get(gk).picks.push(p);
});
/* the games asked longest ago first, so that none stands in the way of the others */
var list = Array.from(groups.values()).sort(function(a, b) {
return (capAsked.get(a.key) || 0) - (capAsked.get(b.key) || 0) || a.ko - b.ko;
}).slice(0, CLV_MAX_EVENTS);
capAsked.forEach(function(_at, k) {
if (!groups.has(k) && now - _at > 6 * 36e5) capAsked.delete(k);
});
for (var gi = 0; gi < list.length; gi++) {
var g = list[gi], first = g.picks[0];
capAsked.set(g.key, Date.now());
tried++;
var ev = null;
try {
ev = await loadEvent(first, g.ko);
} catch (e) {
ev = null;
}
if (!ev) { g.picks.forEach(function(p) { if (!p.closingReceipt) p.closingReceipt = { v: 1, status: "PRICE_MISSING", reason: "EVENT_REFUSED_OR_MISSING", book: "unknown", marketKey: lc(p.marketKey), capturedAt: Date.now(), sourceRoute: "closing-capture" }; }); continue; }
var parsed = parseLines(ev.data, first.league), stamp = Date.now();
g.picks.forEach(function(p) {
var mk2 = lc(p.marketKey), lp = num(bbPublishedLine(p));
var closeLine = null, side = "", closePrice = null, closeOpp = null, closeMarketId = null, closeSpecifier = null, closeOutcomeId = null, closeMain = null;
if (lp == null) return;
if (mk2 === "handicap") {
side = sideDir(p);
if (!side || typeof bbSportyHandicapLadder !== "function") return;
var lad = bbSportyHandicapLadder(ev.data.markets, ev.data.homeTeamName, ev.data.awayTeamName).filter(function(c) {
return c.suspended !== true && Number.isFinite(Number(c.line)) && Number.isFinite(c.score);
});
if (!lad.length) return;
var bal = lad.reduce(function(a, c) {
return c.score < a.score ? c : a;
}, lad[0]);
closeLine = ev.swapped ? -Number(bal.line) : Number(bal.line);
closePrice = side === "home" ? (ev.swapped ? bal.awayPrice : bal.homePrice) : (ev.swapped ? bal.homePrice : bal.awayPrice);
closeOpp = side === "home" ? (ev.swapped ? bal.homePrice : bal.awayPrice) : (ev.swapped ? bal.awayPrice : bal.homePrice);
closeMarketId = bal.mid || "223"; closeSpecifier = bal.specifier || null; closeOutcomeId = bal.hids ? bal.hids[ev.swapped ? (side === "home" ? "away" : "home") : side] : null; closeMain = true;
} else {
var fid = CLV_FIELD[mk2];
if (ev.swapped && CLV_SWAP[fid]) fid = CLV_SWAP[fid];
var r = parsed[fid];
if (!r || num(r.line) == null) return;
side = pickSide(p);
closeLine = Number(r.line);
closePrice = side === "OVER" ? r.over : r.under;
closeOpp = side === "OVER" ? r.under : r.over;
closeMarketId = r.mid || null; closeSpecifier = r.specifier || null; closeOutcomeId = r.oids ? r.oids[side.toLowerCase()] : (side === "OVER" ? "12" : "13"); closeMain = true;
}
var closeBook = typeof bbReceiptBook === "function" ? bbReceiptBook(ev.data && ev.data._bbProvider) : "unknown";
var closeReceipt = typeof bbMakePriceReceipt === "function" ? bbMakePriceReceipt({ book: closeBook, marketKey: mk2, marketId: closeMarketId, specifier: closeSpecifier, outcomeId: closeOutcomeId, side: String(side || "").toLowerCase(), line: closeLine, price: closePrice, oppositePrice: closeOpp, mainLine: closeMain, quoteAt: Number(ev.data && ev.data._bbFetchedAt) || stamp, sourceRoute: String(ev.data && ev.data._bbProvider || "closing-capture"), eventId: String(p.eventId || ""), reason: "CLOSING_PRICE_NOT_PUBLISHED" }) : null;
var minsToTip = Math.max(0, Math.round((g.ko - stamp) / 6e4));
if (closeReceipt) closeReceipt.validity = minsToTip <= CLV_FRESH_MIN ? "FRESH" : minsToTip <= CLV_WINDOW_MIN ? "WINDOW" : "STALE";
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
var markets = Object.keys(byMarket).map(function(k) {
var s = split(byMarket[k]);
s.market = k;
return s;
}).sort(function(a, b) {
return b.n - a.n;
});
var pend = (AppState.tracker.state.activePicks || []).filter(function(p) {
if (!p || String(p.resultStatus || "pending").toLowerCase() !== "pending") return false;
var mk = lc(p.marketKey);
return (mk === "handicap" || !!CLV_FIELD[mk]) && num(p.closingLine) == null;
}).length;
return {
settled: settled.length,
captured: withClv.length,
fresh: fresh.length,
all: split(fresh),
markets: markets,
awaiting: pend
};
}
var tab = "clv";
var extraTabs = [];
