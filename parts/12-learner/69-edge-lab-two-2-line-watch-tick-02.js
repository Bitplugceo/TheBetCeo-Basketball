/* PART of index.html. Inside bbEdgeLab2Module, piece 2 of 4. */
var watch = new Map, evCache = new Map, lwBusy = false, lwLast = 0, alerted = function() {
try {
return new Set(JSON.parse(localStorage.getItem("BB_EL_ALERTED") || "[]"));
} catch (e) {
return new Set;
}
}();
function rememberAlert(k) {
alerted.add(k);
try {
localStorage.setItem("BB_EL_ALERTED", JSON.stringify(Array.from(alerted).slice(-300)));
} catch (e) {}
}
async function lineWatchTick(force) {
if (lwBusy || document.hidden || navigator.onLine === false) return;
if (typeof bbSportyFetchEvent !== "function") return;
lwBusy = true;
try {
var now = Date.now(), groups = new Map;
pending().forEach(function(p) {
var mk = lc(p.marketKey);
if (!H.clvField[mk] || !H.pickSide(p)) return;
var ko = koOf(p);
if (!ko) return;
var mins = (ko - now) / 6e4;
if (mins <= .5 || mins > 480) return;
var gk = String(p.sportyEventId || p.eventId || p.homeTeam + "|" + p.awayTeam) + "|" + ko;
if (!groups.has(gk)) groups.set(gk, {
ko: ko,
picks: []
});
groups.get(gk).picks.push(p);
});
var askedAt = function(k) {
var c = evCache.get(k);
return c ? c.at : 0;
};
/* the games checked longest ago first, so that every press goes on with the next three */
var list = Array.from(groups.entries()).sort(function(a, b) {
return askedAt(a[0]) - askedAt(b[0]) || a[1].ko - b[1].ko;
}), done = 0;
for (var i = 0; i < list.length && done < 3; i++) {
var gk2 = list[i][0], g = list[i][1], c = evCache.get(gk2);
if (!force && c && now - c.at < 8 * 6e4) continue;
var ev = null;
try {
ev = await H.loadEvent(g.picks[0], g.ko);
} catch (e) {
ev = null;
}
done++;
if (!ev) {
evCache.set(gk2, {
at: Date.now(),
parsed: null
});
continue;
}
var parsed = H.parseLines(ev.data, g.picks[0].league);
evCache.set(gk2, {
at: Date.now(),
parsed: parsed
});
g.picks.forEach(function(p) {
var mk = lc(p.marketKey), fid = H.clvField[mk];
if (ev.swapped && H.clvSwap[fid]) fid = H.clvSwap[fid];
var r = parsed[fid], lp = lineOf(p), side = H.pickSide(p);
if (!r || num(r.line) == null || lp == null) return;
var cur = Number(r.line), against = side === "OVER" ? cur - lp : lp - cur, proj = num(p.projection);
var edgeNow = proj == null ? null : side === "OVER" ? proj - cur : cur - proj, th = MOVE_TH[mk] || 1.5;
var level = edgeNow != null && edgeNow <= 0 ? "EDGE GONE" : against >= th ? "AGAINST" : -against >= th ? "IN FAVOR" : "STABLE";
var k = sigOf(p) || p.eventId + "|" + mk + "|" + lp;
watch.set(k, {
pick: p,
cur: cur,
lp: lp,
against: against,
edgeNow: edgeNow,
level: level,
at: Date.now()
});
if ((level === "EDGE GONE" || level === "AGAINST") && !alerted.has(k + "|" + level)) {
Promise.resolve(notify("alerts", level === "EDGE GONE" ? "⚠️ Too late for a new bet" : "📉 The line got harder", pickLabel(p) + " · was " + lp + ", now " + cur + " · " + matchLabel(p), "line-" + k)).then(function(ok) { if (ok) rememberAlert(k + "|" + level); });
}
});
await new Promise(function(res) {
setTimeout(res, 600);
});
}
lwLast = Date.now();
} catch (e) {} finally {
lwBusy = false;
}
}
