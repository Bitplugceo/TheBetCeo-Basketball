/* PART of index.html. Inside , piece 14 of 15. */
function copyText(t, done) {
function fallback() {
try {
var ta = document.createElement("textarea"), was = document.activeElement;
ta.value = t;
ta.setAttribute("readonly", "");
ta.style.position = "fixed";
ta.style.opacity = "0";
ta.style.left = "-9999px";
document.body.appendChild(ta);
var ok = false;
try { ta.select(); ok = document.execCommand("copy"); } catch (_c) {} finally { ta.remove(); try { if (was && was !== document.body) was.focus({ preventScroll: true }); } catch (_f) {} }
done(!!ok);
} catch (e) {
done(false);
}
}
try {
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(t).then(function() {
done(true);
}, fallback);
return;
}
} catch (e) {}
fallback();
}
var _apBoardCache = null;
async function apSportyBoard(maxPages) {
var _ttl = _apBoardCache && _apBoardCache.complete ? 3e5 : 6e4;
if (_apBoardCache && Date.now() - Number(_apBoardCache.at || 0) < _ttl) return _apBoardCache;
var base = bbWorkerBase();
var lst = await bbSportyGetList(base, Math.max(4, Math.min(40, Number(maxPages) || 40)), false);
var keys = new Set(), pairs = [];
(lst.events || []).forEach(function (ev) {
var home = String(ev && ev.homeTeamName || ""), away = String(ev && ev.awayTeamName || "");
var h = bbNormTeam(home), a = bbNormTeam(away);
if (h && h.length && a && a.length) {
keys.add(h.join(" ") + "|" + a.join(" "));
pairs.push([home, away, Number(ev && ev.estimateStartTime) || 0]);
}
});
var _trusted = !!(lst && !lst.partial && (lst.failedPages || []).length === 0 && keys.size && lst.complete);
_apBoardCache = { at: Date.now(), keys: keys, pairs: pairs, count: keys.size, complete: _trusted };
return _apBoardCache;
}
async function apBoardFilter(opts) {
var list = Array.prototype.slice.call(opts || []);
try {
var b = await apSportyBoard();
var board = b && b.complete && b.keys && b.keys.size ? b : null;
if (!board) {
bbApBoardWarn("SportyBet fixture coverage incomplete — listing filter skipped", { league: "scan" });
return list;
}
return list.filter(function (o) {
var h = String(o && (o.home || o.dataset && o.dataset.home) || ""), a = String(o && (o.away || o.dataset && o.dataset.away) || "");
if (!h || !a) return false;
var key = bbNormTeam(h).join(" ") + "|" + bbNormTeam(a).join(" ");
if (board.keys.has(key)) return true;
if ((board.pairs || []).some(function (pair) {
return (bbStrictTeamNameMatch(h, pair[0]) && bbStrictTeamNameMatch(a, pair[1])) || (bbStrictTeamNameMatch(h, pair[1]) && bbStrictTeamNameMatch(a, pair[0]));
})) return true;
var t = Date.parse(String(o && (o.eventDate || o.dataset && o.dataset.eventDate) || ""));
if (!isFinite(t)) return false;
return (board.pairs || []).some(function (pair) {
if (bbGameSides(h, a, t, pair[0], pair[1], pair[2])) return true;
if (!(pair[2] > 0) || Math.abs(pair[2] - t) > 10 * 60000) return false;
return bbStrictTeamNameMatch(h, pair[0]) || bbStrictTeamNameMatch(a, pair[1]) || bbStrictTeamNameMatch(h, pair[1]) || bbStrictTeamNameMatch(a, pair[0]);
});
});
} catch (_abfE) { return list; }
}
function openLeagues() {
var m = $("apLeagueModal"), q = $("apLeagueSearch");
ctx.leaguesWere = S.cfg.leagues.slice().sort().join("|");
q.value = "";
m.classList.add("open");
m.setAttribute("aria-hidden", "false");
drawLeagues("");
}
function closeLeagues() {
var m = $("apLeagueModal");
m.classList.remove("open");
m.setAttribute("aria-hidden", "true");
S.cfg.leagues = S.cfg.leagues.filter(function(v, i, a) {
return a.indexOf(v) === i;
});
if (ctx.leaguesWere !== S.cfg.leagues.slice().sort().join("|")) S.run.forgot = 0; /* looking at the list without a change does not fill a table that was emptied */
save();
render();
apShowReady();
}
function drawLeagues(q) {
q = String(q || "").toLowerCase().trim();
drawLeaguesAll(q);
}
