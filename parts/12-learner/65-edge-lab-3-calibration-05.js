/* PART of index.html. Inside bbEdgeLabModule, piece 3 of 5. */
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
