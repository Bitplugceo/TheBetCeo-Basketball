/* PART of index.html. Inside , piece 4 of 15. */
var diffMk = y.mk !== x.mk;
if (!bk || diffMk && !bk.diffMk || diffMk === bk.diffMk && better(y, bk.y)) bk = {
y: y,
diffMk: diffMk
};
});
return bk ? {
c: bk.y.c,
p: bk.y.p
} : null;
}
function legOf(x) {
var cal = {
p: x.p,
raw: x.raw,
adj: x.cal.adj,
pen: x.cal.pen,
n: x.cal.n,
tier: x.tier,
lg: x.lg,
dir: x.dir,
ck: x.ck,
backup: backupFor(x)
};
var leg = Object.assign({}, x.g, {
best: x.c,
alts: (admittedByGame[gameOf(x.g, x.gi)] || []).slice(),
cal: cal
});
return leg;
}
/* LOCKED NOTE #94: chosen by the owner, see LOCKED-NOTES.md. */
if (String(opts.rankBy || "WIN").toUpperCase() !== "TIME") { out.sel = SlipMix.pick(pool.map(function(x) { return x.mix; }), n).map(function(k) { return legOf(pool[k]); }); return out; }
var usedG = {};
for (var i = 0; i < pool.length && out.sel.length < n; i++) {
var x = pool[i];
if (usedG[gameOf(x.g, x.gi)]) continue;
usedG[gameOf(x.g, x.gi)] = 1;
out.sel.push(legOf(x));
}
return out;
}
function selectParlay(games, legs, opts) {
return selectParlayEx(games, legs, opts).sel;
}
function pickLabel(b, g) {
var raw = String(b && b.pick || "").trim(), t = raw, ln = b && b.line;
var mk = String(b && b.marketKey || "").toLowerCase();
if (MoreMarkets.has(mk)) return t.replace(/\bTEAM A\b/gi, function() { return String(g && g.home || "Team A"); }).replace(/\bTEAM B\b/gi, function() { return String(g && g.away || "Team B"); });
if (g) t = t.replace(/\bTEAM A\b/gi, String(g.home || "Team A")).replace(/\bTEAM B\b/gi, String(g.away || "Team B"));
if (ln == null || !isFinite(Number(ln))) return t;
if (mk === "handicap") {
var hasSide = !!(b && (b.side === "home" || b.side === "away"));
var isB = hasSide ? b.side === "away" : /\bTEAM\s*B\b/i.test(raw);
if (!isB && g && !hasSide) {
var home = String(g.home || "").trim().toLowerCase(), away = String(g.away || "").trim().toLowerCase(), low = t.toLowerCase();
if (away && low.indexOf(away) >= 0 && (!home || low.indexOf(home) < 0)) isB = true;
}
var ownedLine = (isB ? -1 : 1) * Number(ln);
var fmt = (ownedLine > 0 ? "+" : "") + (Object.is(ownedLine, -0) ? "0" : String(ownedLine));
var tokens = [], re = /(?<![\w.])[+-]?\d+(?:\.\d+)?(?![\w.])/g, m;
while ((m = re.exec(t)) !== null) if (Math.abs(Math.abs(Number(m[0])) - Math.abs(Number(ln))) < 1e-9) tokens.push({
index: m.index,
token: m[0]
});
if (tokens.length) {
var last = tokens[tokens.length - 1], signedToken = Number(last.token);
if (Math.abs(signedToken - ownedLine) < 1e-9 && (ownedLine <= 0 || last.token.charAt(0) === "+")) return t;
return t.slice(0, last.index) + fmt + t.slice(last.index + last.token.length);
}
return (t + " " + fmt).trim();
}
var nums = t.match(/-?\d+(?:\.\d+)?/g) || [];
if (nums.some(function(x) {
return Math.abs(Number(x) - Number(ln)) < 1e-9;
})) return t;
var trail = t.match(/\s-?\d+(?:\.\d+)?$/);
if (trail) return t.slice(0, trail.index) + " " + ln;
return (t + " " + ln).trim();
}
function marketLabel(b, g) {
var m = String(b && b.market || ""), mk = String(b && b.marketKey || "").toLowerCase(), h = g && g.home || "Home", a = g && g.away || "Away";
if (mk === "h2") return "2H Total";
if (mk === "handicap") return "FT Handicap";
if (mk === "team_a" || mk === "h1_team_a") return (mk === "h1_team_a" ? "1H " : "") + h + " Total";
if (mk === "team_b" || mk === "h1_team_b") return (mk === "h1_team_b" ? "1H " : "") + a + " Total";
return m.replace(/\bTeam A\b/g, h).replace(/\bTeam B\b/g, a);
}
function sameSelection(g) {
var ls = $("leagueSelect"), fs = $("fixtureSelect");
return !!g && !!g.value && !!ls && !!fs && ls.value === g.league && fs.value === g.value;
}
function fmtPct(x) {
return (x * 100 < 10 ? (x * 100).toFixed(1) : String(Math.round(x * 100))) + "%";
}
function apBookableMarketKey(mk) {
mk = String(mk || "").toLowerCase();
return !!mk && mk !== "winner" && mk !== "other";
}
