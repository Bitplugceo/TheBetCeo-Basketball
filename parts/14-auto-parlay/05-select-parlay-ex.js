/* PART of index.html. Inside , piece 4 of 15. */
function getTrack() {
var all = readTrackedPicks(), ver = "";
try {
ver = typeof getCurrentModelVersion === "function" ? String(getCurrentModelVersion() || "") : "";
} catch (e) {
ver = "";
}
if (ver) {
var cur = buildTrackRecord(all.filter(function(p) {
return String(p && p.modelVersion || "") === ver;
}));
if (cur.n >= CAL.TRUST_N) return cur;
}
return buildTrackRecord(all);
}
var _trackCache = null, _trackCacheAt = 0;
function getTrackCached() {
var now = Date.now();
if (!_trackCache || now - _trackCacheAt > 6e4) {
try {
_trackCache = getTrack();
} catch (e) {
_trackCache = null;
}
_trackCacheAt = now;
}
return _trackCache;
}
function shrinkRes(st, prior) {
if (!st || st.n < CAL.MIN_LEVEL_N) return prior;
var r = st.w / st.n - st.mp / st.n;
return prior + st.n / (st.n + CAL.K) * (r - prior);
}
function calibrate(T, lg, mk, dir, pRaw, tier) {
var l = normLg(lg), m = String(mk || "").toLowerCase(), d = String(dir || "").toLowerCase(), est = 0, nLM = 0;
if (T) {
est = shrinkRes(T.M[m], 0);
var lm = T.LM[l + "|" + m];
est = shrinkRes(lm, est);
nLM = lm ? lm.n : 0;
var lmd = T.LMD[l + "|" + m + "|" + d];
est = shrinkRes(lmd, est);
}
est = Math.max(-CAL.MAX_ADJ, Math.min(CAL.MAX_ADJ, est));
var pen = (TIER_PEN[tier] != null ? TIER_PEN[tier] : TIER_PEN[1]) * CAL.K / (CAL.K + nLM);
return {
p: Math.max(.01, Math.min(.99, Number(pRaw) + est - pen)),
adj: est,
pen: pen,
n: nLM
};
}
function candKey(c) {
var b = c && c.book || {};
return String(c && c.marketKey || "") + "|" + String(c && c.pick || "") + "|" + String(c && c.line) + "|" + [ b.eventId, b.marketId, b.specifier, b.outcomeId ].map(function(x) {
return String(x == null ? "" : x).trim();
}).join("|");
}
function selectParlayEx(games, legs, opts) {
opts = opts || {};
var gameOf = function(g, i) { return g.key != null && g.key !== "" ? "k:" + g.key : "i:" + i; };
var n = Math.max(1, parseInt(legs, 10) || 1);
var now = isFinite(Number(opts.now)) && opts.now != null ? Number(opts.now) : Date.now();
var out = {
sel: [],
pool: 0,
games: 0
};
var need = opts.minGrade && opts.minGrade !== "ANY" ? gradeRank(opts.minGrade) : gradeRank("C");
var T = opts.track || null;
var pool = [], admittedByGame = {}, low = {};
(games || []).forEach(function(g, gi) {
if (!g || g.status !== "play" || !kickoffGate(g, null, now).ok) return;
var st = startMs(g);
var alts = Array.isArray(g.alts) && g.alts.length ? g.alts : g.best ? [ g.best ] : [];
var tier = leagueTier(g.league);
alts.forEach(function(rawCandidate, idx) {
if (!rawCandidate || typeof rawCandidate !== "object") return;
var _rej0 = candidateRejectReason(rawCandidate, g, {}, now);
if (_rej0 && _rej0 !== "incomplete_book" && _rej0 !== "line_mismatch") return;
if (bbH2HHides(rawCandidate)) return;
var _ident = resolveMarketIdentity(rawCandidate);
if (!_ident.ok) return;
var c = Object.assign({}, rawCandidate, {
marketKey: _ident.key,
marketIdentity: {
key: _ident.key,
labelKey: _ident.labelKey,
storedKey: _ident.storedKey,
verified: true
}
});
var mkCandidate = c.marketKey;
if (mkCandidate === "other" || mkCandidate === "winner") return;
if (!fin(c.line) && !MoreMarkets.noLine(mkCandidate)) return;
var allowed = typeof getAllowedMarketsForLeague === "function" ? getAllowedMarketsForLeague(g.league) : null;
if (allowed && !allowed.has(mkCandidate)) return;
if (typeof getLeagueMarketEligibility === "function") {
var eligibility = getLeagueMarketEligibility(g.league, mkCandidate);
if (!eligibility || !eligibility.playable) return;
}
if (opts.requireBookIdentity && candidateRejectReason(c, g, {
requireBookIdentity: true
}, now)) return;
if (gradeRank(c.grade) < need) return;
var dir = dirOfCand(c), cal = c.honest === true ? { p: Number(c.win), adj: 0, pen: 0, n: 0 } : calibrate(T, g.league, c.marketKey, dir, Number(c.win), tier);
var pushProb = bbResolveKnownPushProbability(c);
if (!Number.isFinite(pushProb)) return;
var slipPart = { game: gameOf(g, gi), league: String(g.league || ""), market: String(c.marketKey || "").toLowerCase(), p: cal.p, price: Number(c.paid), push: pushProb };
if (!SlipMix.allows(slipPart)) { low[slipPart.game] = 1; return; }
(admittedByGame[gameOf(g, gi)] = admittedByGame[gameOf(g, gi)] || []).push(c);
pool.push({
mix: slipPart,
g: g,
gi: gi,
c: c,
idx: idx,
ck: candKey(c),
p: cal.p,
raw: Number(c.win),
cal: cal,
mk: String(c.marketKey || c.market || "").toLowerCase(),
dir: dir,
tier: tier,
lg: String(g.league || ""),
push: pushProb,
kickoff: st
});
});
});
out.pool = pool.length;
out.games = Object.keys(admittedByGame).length;
out.low = Object.keys(low).filter(function(k) { return !admittedByGame[k]; }).length; /* games whose picks do not pay at their price; a game left out for another reason is not one of them */
if (!pool.length) return out;
function rank(x) {
if (String(opts.rankBy || "WIN").toUpperCase() === "TIME") return -x.kickoff;
return x.p * 100;
}
function better(a, b) {
var d = rank(a) - rank(b);
if (Math.abs(d) > CAL.TIE * 100) return d > 0;
if (a.tier !== b.tier) return a.tier > b.tier;
if (a.cal.n !== b.cal.n) return a.cal.n > b.cal.n;
if (d !== 0) return d > 0;
return (startMs(a.g) || 9e15) <= (startMs(b.g) || 9e15);
}
pool.sort(function(a, b) {
/* the picks of one game: the likeliest, then the lock, then the better grade, whichever way the games are ordered */
return rank(b) - rank(a) || (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || a.gi - b.gi || b.p - a.p || Number(!!b.c.lock) - Number(!!a.c.lock) || gradeRank(b.c.grade) - gradeRank(a.c.grade) || a.idx - b.idx;
});
function backupFor(x) {
var bk = null;
pool.forEach(function(y) {
if (gameOf(y.g, y.gi) !== gameOf(x.g, x.gi) || y.ck === x.ck) return;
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
function apCompleteBook(c) {
var b = c && c.book;
return !!(b && b.eventId && b.marketId && (b.specifier || MoreMarkets.noLine(c.marketKey)) && b.outcomeId);
}
function leagueOptions() {
var sel = $("leagueSelect");
if (!sel) return [];
var out = [];
Array.prototype.forEach.call(sel.options, function(o) {
if (!o.value || o.value === "unknown") return;
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(o.value, o.textContent)) return;
out.push({ v: o.value, t: String(o.textContent || o.value).trim() });
});
return out;
}
var BB_SPORTY_DISTINCT = {
women: "women",
womens: "women",
w: "women",
ncaaw: "women",
"g league": "gleague",
gleague: "gleague",
summer: "summer",
preseason: "preseason",
pre: "preseason",
u18: "u18",
u19: "u19",
u20: "u20",
u21: "u21",
u23: "u23",
cup: "cup",
playoffs: "playoffs",
qualifiers: "qualifiers"
};
function spDistinct(s) {
var out = {}, pad = " " + s + " ";
Object.keys(BB_SPORTY_DISTINCT).forEach(function(k) {
if (pad.indexOf(" " + k + " ") >= 0) out[BB_SPORTY_DISTINCT[k]] = 1;
});
return Object.keys(out).sort().join("|");
}
function spWordContains(a, b) {
return b.length >= 3 && (" " + a + " ").indexOf(" " + b + " ") >= 0;
}
