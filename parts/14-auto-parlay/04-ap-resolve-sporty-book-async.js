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
var TIER_EXPLICIT = {
nba: 3,
usa_nba_cup_2026: 3,
euroleague: 3,
acb: 3,
bbl: 3,
lba: 3,
proa: 3,
turkey_bsl: 3,
bcl: 3,
wnba: 2,
ncaa: 2,
eurocup: 2,
champions_league: 2,
aba: 2,
bnxt: 2,
netherlands_bnxt_dutch_league: 2,
belgium_top: 2,
korea_kbl: 2,
cba: 2,
ausnbl: 2,
nznbl: 2,
bleague: 2,
japan_b_league_one: 2,
taipei_tpbl: 2,
pba: 2,
isl: 2,
lkl: 2,
plk: 2,
russia_super: 2,
brazil_nbb: 2,
argentina_lnb: 2,
mexico_lnbp: 2,
prob: 2,
germany_proa: 2,
spain_primera: 2,
italy_a2: 2,
swiss_sbl: 2,
sweden_sbl: 2,
finland_koris: 2,
portugal_lpb: 2,
nbl_cz: 2,
hungary_nb1: 2,
serbia_kls: 2,
cebl: 2,
united_league: 2,
fiba_eb: 2,
fiba_wc: 2,
international_olympic_tournament: 2,
spain_copa_del_rey_2026: 2,
italy_final_eight: 2,
international_fiba_europe_cup: 2,
international_fiba_asia_cup: 2,
fiba_ac: 2,
fiba_intercontinental_cup: 2,
nba_gl: 1,
ncaaw: 1,
turkey_tbl: 1,
greece_elite_league: 1,
england_slb: 1,
nba_summer: 0,
usa_nba_preseason: 0,
wnba_pre: 0,
aba_pre: 0,
china_cba_preseason: 0
};
var TIER0_RE = /preseason|(^|_)pre($|_)|summer|friendl|(^|_)u(1[5-9]|2[0-2])(?!\d)|youth|espoirs|all_indonesian|wildcard|next_generation|torneo_interligas/;
function leagueTier(lk) {
var s = String(lk || "").toLowerCase().trim();
if (Object.prototype.hasOwnProperty.call(TIER_EXPLICIT, s)) return TIER_EXPLICIT[s];
if (TIER0_RE.test(s)) return 0;
return 1;
}
var CAL = {
K: 30,
MIN_LEVEL_N: 5,
MAX_ADJ: .06,
TIE: .005,
TRUST_N: 40
};
var TIER_PEN = {
3: 0,
2: .005,
1: .015,
0: .03
};
function normLg(v) {
try {
if (typeof normalizeLeagueKey === "function") return normalizeLeagueKey(v);
} catch (e) {}
return String(v || "").toLowerCase().trim();
}
function sideDir(s) {
s = String(s || "").toLowerCase();
return s === "over" || s === "under" || s === "home" || s === "away" ? s : "";
}
function buildTrackRecord(picks) {
var T = {
M: {},
LM: {},
LMD: {},
n: 0
};
function add(map, key, won, mp) {
var r = map[key] || (map[key] = {
n: 0,
w: 0,
mp: 0
});
r.n++;
r.w += won;
r.mp += mp;
}
(Array.isArray(picks) ? picks : []).forEach(function(p) {
if (!p || typeof p !== "object") return;
var res = String(p.resultStatus || p.engineResultStatus || "").toLowerCase();
if (res !== "win" && res !== "loss") return;
if (!fin(p.winProbability) || p.bbCentreOn === true) return; /* the record corrects the old chances only */
var pw = Number(p.winProbability);
if (pw > 1 && pw < 100) pw = pw / 100;
if (!(pw > 0 && pw < 1)) return;
var push = fin(p.pushProbability) ? Number(p.pushProbability) : 0;
var mp = push >= 0 && push < 1 ? Math.min(1, pw / (1 - push)) : pw;
var mk = String(p.marketKey || "").toLowerCase();
if (!mk) return;
var lg = normLg(p.league), dir = sideDir(p.side), won = res === "win" ? 1 : 0;
add(T.M, mk, won, mp);
add(T.LM, lg + "|" + mk, won, mp);
add(T.LMD, lg + "|" + mk + "|" + dir, won, mp);
T.n++;
});
return T;
}
function readTrackedPicks() {
var list = [];
try {
var st = typeof AppState !== "undefined" && AppState && AppState.tracker && AppState.tracker.state || null;
if (st) list = [].concat(Array.isArray(st.activePicks) ? st.activePicks : [], Array.isArray(st.archivedPicks) ? st.archivedPicks : []);
} catch (e) {
list = [];
}
var seen = {}, uniq = [];
list.forEach(function(p) {
if (!p) return;
var k = String(p.pickId || p.signature || "");
if (k) {
if (seen[k]) return;
seen[k] = 1;
}
uniq.push(p);
});
return uniq;
}
