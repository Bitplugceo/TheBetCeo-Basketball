/* PART of index.html. Inside , piece 3 of 15. */
/* Design: the number a prediction was made with can be another service's; then the game is found in today's list by its two teams and its start, and the list's number counts.
   why.text says in plain words what is missing when a pick gets no selection. */
async function apResolveSportyBookAsync(picks, meta, g, why) {
why = why || {};
var TB = window.bbTicketBook;
if (!TB || typeof TB.identityFor !== "function" || typeof TB.teamsMatch !== "function" || !Array.isArray(picks)) return 0;
var dirOf = function(p) {
if (MoreMarkets.has(p && p.marketKey)) return MoreMarkets.words(p);
if (String(p && p.marketKey || "").toLowerCase() === "w_ou") return bbWouWords(p);
if (String(p && p.marketKey || "").toLowerCase() === "handicap") return p.side === "home" || p.side === "away" ? p.side : bbPickSide(p);
var m = /\b(OVER|UNDER)\b/.exec(String(p && (p.displayPick || p.pick) || "").toUpperCase());
return m ? m[1] : "";
};
var need = picks.filter(function(p) {
return p && typeof p === "object" && !p.sportyBook && apBookableMarketKey(p.marketKey) && dirOf(p) && (isFinite(usedLine(p)) || MoreMarkets.noLine(p.marketKey));
});
if (!need.length) return 0;
meta = meta || {};
var proto = {
homeTeam: String(meta.homeTeam || meta.homeTeamName || g && g.home || ""),
awayTeam: String(meta.awayTeam || meta.awayTeamName || g && g.away || ""),
eventDate: g && g.eventDate || meta.eventDate || "",
league: String(g && g.league || "")
};
if (!proto.homeTeam || !proto.awayTeam) return 0;
var dig = function(v) {
var t = String(v == null ? "" : v).trim().replace(/^sr:match:/i, "");
return /^\d{1,12}$/.test(t) ? t : "";
};
var ids = [];
var add = function(v) {
var x = dig(v);
if (x && ids.indexOf(x) < 0) ids.push(x);
};
add(meta.sportyEventId);
add(g && g.srMatchId);
add(meta.srMatchId);
try {
var stash = window.__bbLineStash || {}, fx = [ meta.eventId, g && g.value ].map(String);
Object.keys(stash).forEach(function(k) {
var e = stash[k];
if (e && e.eventId && (e.fixture && fx.indexOf(String(e.fixture)) >= 0)) add(e.eventId);
});
} catch (_st) {}
var readEvent = async function(id) {
var r = await bbFetchT(bbWorkerBase() + "/sporty/event?id=" + encodeURIComponent("sr:match:" + id), {
headers: {
Accept: "application/json"
},
cache: "no-store"
}, 15e3);
var js = await r.json().catch(function() {
return null;
});
var d = js && (js.data || js);
if (!r.ok || !d || !Array.isArray(d.markets)) return null;
if (!d.eventId && !d.id) d.eventId = id;
return d;
};
var ev = null, orient = "";
for (var i = 0; i < ids.length && !ev; i++) {
try {
var d = await readEvent(ids[i]), o = d ? TB.teamsMatch(proto, d) : "";
if (d && o) {
ev = d;
orient = o;
}
} catch (_re) {}
}
if (!ev && typeof bbSportyGetList === "function" && typeof bbSportyMatchEvent === "function") {
try {
var list = await bbSportyGetList(bbWorkerBase(), 8, false);
var mt = list ? bbSportyMatchEvent(list.events || [], proto.homeTeam, proto.awayTeam, startMs(g) || null, {
league: proto.league
}) : null;
var fid = mt && !mt.ambiguous && mt.score >= .9 && mt.event ? dig(mt.event.eventId) : "", at0 = startMs(g);
if (!fid && at0 > 0) {
var near = (list && list.events || []).filter(function(e) { return Math.abs(Number(e.estimateStartTime) - at0) <= 2 * 36e5 && TB.teamsMatch(proto, e); });
if (near.length === 1) fid = dig(near[0].eventId);
}
why.text = !list ? "the game list did not answer, tap Book again" : fid ? "SportyBet's lines of this game are not there yet" : "SportyBet does not have this game yet";
if (fid && ids.indexOf(fid) < 0) {
var d2 = await readEvent(fid), o2 = d2 ? TB.teamsMatch(proto, d2) : "";
if (d2 && o2) {
ev = d2;
orient = o2;
}
}
} catch (_le) {
why.text = "the server did not answer, tap Book again";
}
}
if (!ev) return 0;
