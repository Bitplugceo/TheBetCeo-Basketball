/* PART of index.html. Inside , piece 3 of 15. */
var n = 0;
need.forEach(function(p) {
try {
if (MoreMarkets.has(p.marketKey)) {
var w = MoreMarkets.words(p), row = MoreMarkets.lines(p.marketKey, ev.more, orient === "reverse").filter(function(r) { return r.prices[w]; })[0], own = MoreMarkets.book(p.marketKey, row, w, ev.sbEventId || ev.eventId || ev.id);
if (own) { p.sportyBook = own; n++; } else why.text = "SportyBet does not offer " + w + " in this market now";
return;
}
if (String(p.marketKey || "").toLowerCase() === "w_ou") {
var wou = bbWouBook(ev, orient === "reverse", usedLine(p), bbWouWords(p)); if (wou) { p.sportyBook = wou; n++; } else why.text = "SportyBet does not offer winner and total at " + usedLine(p) + " now";
return;
}
var ln = usedLine(p), idn = TB.identityFor({
follow: why.follow === true,
marketKey: String(p.marketKey || "").toLowerCase(),
side: dirOf(p),
line: ln,
lineAtPick: ln,
homeTeam: proto.homeTeam,
awayTeam: proto.awayTeam,
homeAwayReversedWarning: !!meta.homeAwayReversedWarning
}, ev, orient);
if (idn && idn.book && dig(idn.book.eventId)) {
p.sportyBook = idn.book;
if (fin(idn.providerLine)) p.providerHandicapLine = idn.providerLine;
if (idn.line != null) p.movedLine = idn.line;
n++;
} else why.text = idn && idn.why || "";
} catch (_ie) {}
});
return n;
}
function bestOfGame(picks, meta) {
var ok = (Array.isArray(picks) ? picks : []).filter(isFullPlay).map(function(p) {
return {
p: p,
s: strength(p)
};
}).filter(function(x) {
return isFinite(x.s);
});
if (!ok.length) return {
best: null,
alts: [],
n: 0
};
ok.sort(cmpPick);
var alts = ok.map(function(x) {
return candFromPick(x.p, x.s, meta);
});
var seen = {}, uniq = [];
alts.forEach(function(c) {
var k = String(c.marketKey || "") + "|" + String(c.pick || "") + "|" + String(c.line);
if (seen[k]) return;
seen[k] = 1;
uniq.push(c);
});
return {
n: uniq.length,
best: uniq[0],
alts: uniq
};
}
function dirOfCand(c) {
var mk = String(c && c.marketKey || "").toLowerCase();
if (mk === "handicap" || mk === "winner") {
var side = String(c && c.side || "").toLowerCase();
if (side === "home" || side === "team_a" || side === "a") return "HOME";
if (side === "away" || side === "team_b" || side === "b") return "AWAY";
return "";
}
if (MoreMarkets.has(mk) && c.sel) return /^TEAM A/.test(c.sel) ? "HOME" : /^TEAM B/.test(c.sel) ? "AWAY" : /^(OVER|UNDER)/.test(c.sel) ? c.sel.split(" ")[0] : "";
if (mk === "w_ou") { var wd = bbWouWords(c); return /^TEAM A/.test(wd) ? "HOME" : /^TEAM B/.test(wd) ? "AWAY" : ""; }
var m = /^(OVER|UNDER)\b/i.exec(String(c && c.pick || "").trim());
return m ? m[1].toUpperCase() : "";
}
