/* PART of index.html. Inside bbDurableInstall, piece 2 of 6. */
var r = origClear.apply(this, arguments);
if (Object.keys(tb).length) setTombs(tb);
keys = keys.concat(Object.keys(overflow));
overflow = {};
Object.keys(BIG).forEach(deleteBig);
keys.forEach(function(k) {
if (k) note(k);
});
return r;
};
}
function parse(s) {
try {
var o = JSON.parse(s);
return o && typeof o === "object" ? o : null;
} catch (_e) {
return null;
}
}
function mergeStores(list) {
var out = {
games: {},
teams: {}
};
list.forEach(function(o) {
if (!o) return;
Object.keys(o).forEach(function(k) {
if (k === "quarantinedGames" && o[k] && typeof o[k] === "object") out[k] = Object.assign({}, out[k], o[k]); else if (k !== "games" && k !== "teams") out[k] = o[k];
});
if (o.games) Object.keys(o.games).forEach(function(id) {
out.games[id] = o.games[id];
});
if (o.teams) Object.keys(o.teams).forEach(function(id) {
out.teams[id] = o.teams[id];
});
});
var quarantined = out.quarantinedGames;
if (quarantined && typeof quarantined === "object") Object.keys(quarantined).forEach(function(id) {
delete out.games[id];
});
var cap = Number(out.maxGames);
if (Number.isFinite(cap) && cap > 0) {
var ids = Object.keys(out.games);
if (ids.length > cap) {
ids.sort(function(a, b) {
return (Number(out.games[a] && out.games[a].t) || 0) - (Number(out.games[b] && out.games[b].t) || 0);
});
ids.slice(0, ids.length - cap).forEach(function(id) {
delete out.games[id];
});
}
}
return out;
}
function trimmedCopy(str) {
var o = parse(str);
if (!o || !o.games) return str;
var ids = Object.keys(o.games);
if (ids.length <= TRIM_GAMES) return str;
ids.sort(function(a, b) {
return (o.games[b] && o.games[b].t || 0) - (o.games[a] && o.games[a].t || 0);
});
var keep = {}, used = {};
ids.slice(0, TRIM_GAMES).forEach(function(id) {
keep[id] = o.games[id];
var g = o.games[id];
if (g) {
used[g.h] = 1;
used[g.a] = 1;
}
});
var teams = {};
if (o.teams) Object.keys(o.teams).forEach(function(id) {
if (used[id]) teams[id] = o.teams[id];
});
o.games = keep;
o.teams = teams;
return JSON.stringify(o);
}
