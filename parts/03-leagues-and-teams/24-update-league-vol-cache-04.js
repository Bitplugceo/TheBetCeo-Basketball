/* PART of index.html. */
function bbLeagueTeamScoreBase(league, fallback, period) {
try {
var per = period === "h1" || period === "h2" ? period : "ft";
var lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
var cut = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, typeof AppState !== "undefined" ? AppState.context?.data : null) : NaN;
var upTo = Number.isFinite(cut) && cut < Date.now() ? cut : Date.now(), ck = lk + "|" + per + "|" + (upTo === cut ? cut : "now");
/* Design: every device takes the same average; this device's own games count only for a league the server's file does not know, and for a look back. */
var shared = upTo === cut ? null : bbSharedLeagueBase(lk);
if (shared) return shared[per] > 0 ? shared[per] : fallback;
/* Design: a prediction worked out again from its saved inputs takes the averages this league had then, not those of the games on this device. */
var kept = upTo === cut ? null : bbKeptLeagueNumbers(lk);
if (kept) return kept[per] > 0 ? kept[per] : fallback;
var hit = _bbTeamBaseCache[ck];
if (hit && Date.now() - hit.at < 30 * 6e4) return bbStrictFinite(hit.v) ? hit.v : fallback;
var st = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null, sum = 0, n = 0, since = upTo - 150 * 864e5;
if (st && st.games) Object.keys(st.games).forEach(function(k) {
var g = st.games[k];
if (!g) return;
var gl = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(g.utn || g.ut || "") : String(g.utn || g.ut || "").toLowerCase();
if (gl !== lk) return;
var t = Number(g.t), ms = t > 0 && t < 1e11 ? t * 1e3 : t;
if (!(ms >= since) || !(ms < upTo)) return;
var reg = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(g, lk) : null;
if (!reg || !(Number(reg.hr) > 0) || !(Number(reg.ar) > 0)) return;
var half = Number(reg.rp) === 2 ? 1 : 2, hp = reg.hp || [], ap = reg.ap || [];
var part = function(arr, from, to) { var t = 0; for (var i = from; i < to; i++) t += Number(arr[i]) || 0; return t; };
if (per === "ft") { sum += Number(reg.hr) + Number(reg.ar); n += 2; return; }
if (hp.length < half * 2 || ap.length < half * 2) return;
sum += per === "h1" ? part(hp, 0, half) + part(ap, 0, half) : part(hp, half, half * 2) + part(ap, half, half * 2);
n += 2;
});
var v = n >= 80 ? sum / n : NaN;
_bbTeamBaseCache[ck] = { at: Date.now(), v: v, n: n / 2 };
return bbStrictFinite(v) ? v : fallback;
} catch (_e) {
return fallback;
}
}
