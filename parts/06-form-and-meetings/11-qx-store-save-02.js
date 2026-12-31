/* PART of index.html. */
function bbQxQuartersFromCompetition(competition) {
var comps = competition && competition.competitors || [];
var home = comps.find(function(c) {
return c.homeAway === "home";
}) || comps[0], away = comps.find(function(c) {
return c.homeAway === "away";
}) || comps[1];
if (!home || !away) return null;
var lsH = home.linescores, lsA = away.linescores;
var quarters = bbQxQuartersFromLinescores(lsH || [], lsA || []);
if (!quarters) return null;
var parseScore = function(v) {
var raw = v && typeof v === "object" ? v.value != null ? v.value : v.displayValue : v;
return bbStrictFinite(raw) ? Number(raw) : NaN;
};
var linescoreTotal = function(rows) {
if (!Array.isArray(rows) || rows.length < 4) return NaN;
var total = 0;
for (var i = 0; i < rows.length; i++) {
var raw = rows[i] && typeof rows[i] === "object" ? rows[i].value != null ? rows[i].value : rows[i].displayValue : rows[i];
if (!bbStrictFinite(raw) || Number(raw) < 0) return NaN;
total += Number(raw);
}
return total;
};
var finalH = parseScore(home.score), finalA = parseScore(away.score);
var lineH = linescoreTotal(lsH), lineA = linescoreTotal(lsA);
if (!Number.isFinite(finalH) || !Number.isFinite(finalA) || finalH < 0 || finalA < 0 || !Number.isFinite(lineH) || !Number.isFinite(lineA) || lineH !== finalH || lineA !== finalA) return null;
return quarters;
}
var BB_QX_STORE_KEY = "BB_QX_STORE_V1";
var BB_QX_STORE_MEMORY = {
games: {},
teams: {}
};
var BB_QX_STORE_STATUS = {
backend: "localStorage",
persisted: true,
readError: null,
writeError: null,
lastWriteAt: null
};
/* games or teams of the store: only records of the right shape, each one copied */
function bbQxTake(into, from, isGame) {
if (!from || typeof from !== "object" || Array.isArray(from)) return;
Object.keys(from).forEach(function(id) {
var g = from[id], c = {};
if (id === "__proto__" || id === "constructor" || id === "prototype") return;
if (isGame) { if (!g || typeof g !== "object" || Array.isArray(g)) return; } else { into[id] = g; return; }
for (const k in g) { const v = g[k]; c[k] = v && typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v; }
into[id] = c;
});
}
