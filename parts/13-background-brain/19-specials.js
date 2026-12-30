/* PART of index.html. */
/* Design (owner's orders of 24 and 30 Dec 2026): what the server works out every hour for the markets of shared/more-markets.js that need more than the points of the quarters (tools/specials-job.mjs): its
   picks of the winning margin and of all quarters, tested on past games, and the numbers of the longest run, the assists, the free throws and the 2-pointers. The predictions themselves are made with all
   others (parts/08-engine/36-more-markets.js); here is only the reading of that file. */
(function () {
"use strict";
var EVERY = 20 * 6e4, OLD = 6 * 36e5, st = { file: null, at: 0, tried: 0, error: null }, busy = null, NAMES = { margin: "Any Team Margin", sweep: "Any Team Wins All Quarters", run: "Any Team Longest Run" };
function pull(force) {
  if (busy) return busy; if (!force && (st.file && Date.now() - st.at >= 0 && Date.now() - st.at < EVERY - 6e4 || st.tried && Date.now() - st.tried >= 0 && Date.now() - st.tried < 6e4)) return Promise.resolve(st.file); st.tried = Date.now();
  busy = (async function () {
    var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
    try { var r = await fetch(String(BB_WORKER_BASE_URL).replace(/\/+$/, "") + "/evidence/v1/ratings?specials=1", { credentials: "omit", signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); var f = await r.json(); if (!f || f.v !== 1 || !f.leagues) throw new Error("not a file of these markets"); st.file = f; st.at = Date.now(); st.error = null; }
    catch (e) { st.error = String(e && e.message || e); } finally { clearTimeout(stop); busy = null; }
    return st.file;
  })();
  return busy;
}
function fresh() { var age = st.file ? Date.now() - Number(st.file.at) : NaN; return age >= -6e5 && age < OLD ? st.file : null; }
function good(p) { var two = function (x) { return Array.isArray(x) && x.length === 2 && x.every(function (v) { return typeof v === "number" && isFinite(v); }); }; return !!(p && Object.prototype.hasOwnProperty.call(NAMES, p.k) && two(p.A) && two(p.B) && p.p >= 0.55 && p.p <= 1 && typeof p.say === "string"); }
function pair(x, none) { return Array.isArray(x) && x.length === 2 && x.every(Number.isInteger) && x[0] >= 0 && x[0] <= x[1] && (x[1] > 0 || none === true); }
function sure(p) { var n = function (v) { return typeof v === "number" && isFinite(v); }; return good(p) && n(p.p) && pair(p.A) && pair(p.B) && (p.M == null || pair(p.M, true)) && (p.k === "sweep" ? p.say === "YES" : p.k === "margin" ? /^\d+(?:-\d+|\+)$/.test(p.say) && n(p.proj) && p.proj >= 0 : (p.say === "OVER" || p.say === "UNDER") && n(p.line) && p.line > 0 && n(p.proj) && p.proj >= 0); }
/* the row of the match on the page; turned: its home team is Team B */
function rowOf(league, meta) {
  var f = fresh(), R = window.bbTeamRatings, x = null, out = null; if (!f || !R || typeof R.where !== "function") return null; try { x = R.where(f, league, meta); } catch (_e) { x = null; } if (!x) return null;
  Object.keys(f.leagues).forEach(function (ut) { (f.leagues[ut].games || []).forEach(function (g) { if (String(g[0]) === String(x.id) && g[1] * 1000 > Date.now()) out = { g: g, turned: x.d !== g[5] || x.m !== g[7] }; }); }); return out;
}
/* the past of Team A stands under A */
function facing(p, turned) { return turned ? Object.assign({}, p, { A: p.B, B: p.A }) : p; }
function picksFor(league, meta) { var r = rowOf(league, meta); return !r || !Array.isArray(r.g[12]) ? [] : r.g[12].filter(sure).map(function (p) { return facing(p, r.turned); }); }
/* { run, assists, fts, fg2_home, fg2_away }: what is expected (p), how far games fall from it (s) or how often each number came (h), and the past of both teams and their meetings; or null */
function statsFor(league, meta) {
  var r = rowOf(league, meta), all = r && r.g[13], out = {}, n = 0, list = function (l) { return Array.isArray(l) && l.every(function (v) { return typeof v === "number" && v >= 0; }); }; if (!all || typeof all !== "object") return null;
  Object.keys(all).forEach(function (k) { var s = all[k]; if (s && typeof s.p === "number" && s.p > 0 && (list(s.h) && s.h.length || s.s > 0) && list(s.A) && list(s.B) && list(s.M)) { out[k] = facing(s, r.turned); n++; } }); return n ? out : null;
}
/* what came out in a game of the last two weeks, by the number of either source; null: not known (yet) */
function ended(id) { var f = st.file, k = String(id == null ? "" : id).replace(/^sr:match:/i, ""), o = f && f.ended; return o && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; }
window.bbSpecials = { state: st, pull: pull, picksFor: picksFor, statsFor: statsFor, ended: ended };
setTimeout(function () { pull(false); }, window.__bbShadowRun === true ? 500 : 7000); setInterval(function () { if (!document.hidden) pull(false); }, EVERY);
})();
