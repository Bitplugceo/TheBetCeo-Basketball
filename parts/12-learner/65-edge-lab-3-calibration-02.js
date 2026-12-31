/* PART of index.html. Inside bbEdgeLabModule, piece 3 of 5. */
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
