/* PART of index.html. */
/* LOCKED INPUT bbSportyResolveField: owner order, do not change. */
function bbSportyResolveField(markets, f, home, away, want, ctx) {
var kind = BB_SPORTY_KINDS[f[0]], isQx = String(f[0]).indexOf("__qx_") === 0;
var desired = Number.isFinite(want) ? want : undefined, found = null;
var candidates = Array.isArray(markets) ? markets : [];
if (!kind) return null;
if (/^q[1-4]$/.test(kind)) {
var qn = kind.charAt(1);
var q236 = candidates.filter(function(m) {
if (!m || String(m.id) !== "236") return false;
var tag = /quarternr=(\d)/i.exec(String(m.specifier || ""));
if (tag ? tag[1] !== qn : !bbSportyDescMatch(m, kind, home, away)) return false;
return !bbSportyQxTeamish(m, home, away);
}).map(function(m) {
return Object.assign({}, m, {
id: "__q236_" + qn,
_rid: m.id
});
});
found = bbSportyPickLine(q236, "__q236_" + qn, desired);
}
var ids = isQx ? BB_SPORTY_QX_IDS[kind] || [] : [ String(f[0]) ];
if (!found) {
for (var i = 0; i < ids.length && !found; i++) found = bbSportyPickLine(candidates, String(ids[i]), desired);
}
var altIds = BB_SPORTY_ALT_IDS[String(f[0])] || [];
if (!found) {
for (var ai = 0; ai < altIds.length && !found; ai++) {
var alt = candidates.filter(function(m) {
if (!m || String(m.id) !== String(altIds[ai])) return false;
var desc = String(m.desc || m.name || "").trim();
return !desc || bbSportyDescMatch(m, kind, home, away);
});
found = bbSportyPickLine(alt, String(altIds[ai]), desired);
}
}
if (!found) {
var byDescription = candidates.filter(function(m) {
return !!(m && bbSportyDescMatch(m, kind, home, away));
}).map(function(m) {
return Object.assign({}, m, {
id: "__desc_" + String(f[0]),
_rid: m.id
});
});
found = bbSportyPickLine(byDescription, "__desc_" + String(f[0]), desired);
}
if (found && kind === "h2" && !bbSportyH2Plausible(found.line, ctx)) return null;
return found;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyParseEvent: owner order, do not change. */
function bbSportyParseEvent(data) {
var out = {};
var markets = data && data.markets || [];
var home = data && data.homeTeamName, away = data && data.awayTeamName;
var _ctx = {};
BB_SPORTY_FIELDS.forEach(function(f) {
var _leagueForSporty = document.getElementById("leagueSelect")?.value || "";
if (!bbSportyFieldAllowedForLeague(f[1], _leagueForSporty)) return;
var r = bbSportyResolveField(markets, f, home, away, NaN, _ctx);
if (r) {
out[f[2]] = {
field: f,
r: r
};
if (f[2] === "FT total") _ctx.ft = Number(r.line);
if (f[2] === "1H total") _ctx.h1 = Number(r.line);
}
});
return out;
}
/* END LOCKED INPUT */
