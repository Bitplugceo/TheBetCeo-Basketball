/* PART of index.html. */
(function bbTeamRatingsInstall() {
"use strict";
/* Design: The team ratings of the coming games, made by the server every day (tools/ratings-job.mjs). The app reads that file at the start and every
   three hours, finds its own game in it while it predicts, and saves the rating with the prediction. The learner judges it there; no pick uses it.
   The same file holds what an average team of each league scores and how far a team's points spread. The live formula takes both from here, so that a
   game gets the same numbers on every phone and in the background run. A small copy of them stays on the device for the next start. */
var EVERY_MS = 3 * 36e5, st = { file: null, at: 0, error: null, last: null, newSeasons: 0 }, busy = null;
var BASE_KEY = "BB_LEAGUE_BASES_V1", BASE_MS = 7 * 864e5, held = null, fixed = null, asked = 0;
function bases() {
  var young = function (at) { var age = Date.now() - Number(at); return Number(at) > 0 && age >= 0 && age < BASE_MS; };
  if (st.file && st.file.bases && young(st.at)) return st.file.bases;
  if (held === null) { try { held = JSON.parse(localStorage.getItem(BASE_KEY) || "null") || false; } catch (_h) { held = false; } }
  return held && held.b && young(held.at) ? held.b : null;
}
/* the league's row of that table; a saved prediction brings the row it was made with, and that one counts for its own game only */
function row(lk) {
  var sel = fixed && document.getElementById("fixtureSelect"); if (fixed && fixed.lk === lk && sel && String(sel.value) === fixed.event) return fixed.row;
  var b = bases(), r = b && Object.prototype.hasOwnProperty.call(b, lk) ? b[lk] : null; return Array.isArray(r) ? r : null;
}
function base(lk) { var r = row(lk); if (r && !(Number.isInteger(r[0]) && r[0] >= 0 && (r.length === 1 || [1, 2, 3].every(function (i) { return typeof r[i] === "number" && isFinite(r[i]) && r[i] > 0; }) && (r[4] == null || typeof r[4] === "number" && r[4] >= 0)))) return null; return r && { n: r[0], ft: r[1] || 0, h1: r[2] || 0, h2: r[3] || 0, sd: r[4] || 0 }; }
function fix(lk, r, eventId) { fixed = lk && eventId ? { lk: lk, row: Array.isArray(r) ? r : null, event: String(eventId) } : null; }
/* resolves at once when the table is known; else it waits for the file, at most 8 seconds. After a failure it is asked for again five seconds later, after three failures in a row not for five minutes */
function ready() {
  var wait = function (ms) { return new Promise(function (f) { setTimeout(f, ms); }); }; if (bases() || st.fails >= 3 && Date.now() - asked < 5 * 6e4) return Promise.resolve();
  var pause = busy ? 0 : Math.max(0, asked + 5e3 - Date.now()); return Promise.race([wait(pause).then(function () { asked = Date.now(); return pull(true); }), wait(8000)]);
}
function pull(force) {
  if (busy) return busy;
  if (!force && st.file && Date.now() - st.at >= 0 && Date.now() - st.at < EVERY_MS) return Promise.resolve(st.file);
  busy = (async function () {
    var ctl = new AbortController, stop = setTimeout(function () { ctl.abort(); }, 15000);
    try {
      var base = typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL.replace(/\/+$/, "") : ""; if (!base) return st.file;
      var res = await fetch(base + "/evidence/v1/ratings", { signal: ctl.signal }); if (!res.ok) throw new Error("HTTP " + res.status);
      var file = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).json(); if (!file || file.v !== 1 || !file.leagues) throw new Error("not a ratings file");
      st.file = file; st.at = Date.now(); st.error = null; st.fails = 0; if (window.bbNewLeagues) window.bbNewLeagues.take(file.joined); st.newSeasons += seasons(file);
      if (file.bases) try { localStorage.setItem(BASE_KEY, JSON.stringify({ at: file.at, b: file.bases })); } catch (_full) {}
    } catch (e) { st.error = String(e && e.message || e); st.fails = (st.fails || 0) + 1; } finally { clearTimeout(stop); busy = null; }
    return st.file;
  })();
  return busy;
}
/* A new season stands in that file before its first game, so nobody has to write its number into the app's list by hand. Only a competition that belongs
   to one league of the app, and a league with one competition, is filled in. */
function seasons(file) {
  var all = typeof SR_LEAGUES === "object" && SR_LEAGUES || {}, names = Object.keys(all), added = 0;
  var run = file.seasons || {}, uts = Object.keys(file.leagues); Object.keys(run).forEach(function (ut) { if (uts.indexOf(ut) < 0) uts.push(ut); });
  uts.forEach(function (ut) {
    var L = { sids: ((file.leagues[ut] || {}).sids || []).concat(Array.isArray(run[ut]) ? run[ut] : []) }, own = names.filter(function (k) { return (all[k].ut || []).map(String).indexOf(ut) >= 0; }), spec = own.length === 1 ? all[own[0]] : null;
    if (!spec || spec.ut.length !== 1 || !Array.isArray(spec.sids)) return;
    L.sids.map(Number).filter(function (v) { return v > Math.max.apply(null, [0].concat(spec.sids.map(Number))); }).sort(function (x, y) { return x - y; }).forEach(function (sid) { if (!names.some(function (k) { return (all[k].sids || []).map(Number).indexOf(sid) >= 0; })) { spec.sids.unshift(sid); added++; } });
  });
  return added;
}
function results(id) { var el = document.getElementById(id), t = String(el && el.value || "").split(/[\s,;]+/).filter(Boolean); return t.every(function (v) { return /^\d+$/.test(v) && Number(v) <= 300; }) ? t.map(Number).slice(0, 5) : []; }
/* the rating of the game that is being predicted, as seen from Team A, or null */
function find(league, meta) { st.last = null; return st.last = where(st.file, league, meta); }
/* the same search in any file of coming games of this shape */
function where(file, league, meta) {
  var ev = window.BBEvidence; if (!file || !ev || typeof ev.ratedGame !== "function") return null;
  var root = typeof AppState !== "undefined" && AppState.context && AppState.context.data || {}, m = Object.assign({}, root.fixtureMeta || {}); Object.keys(meta || {}).forEach(function (k) { if (meta[k] != null && meta[k] !== "") m[k] = meta[k]; });
  var sel = document.getElementById("fixtureSelect"), opt = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex] : null, d = opt && opt.dataset || {};
  /* Design: Sportradar's number, with or without "sr:match:" in front; the number of an ESPN game is another one */
  var full = function (v) { return /^\d{1,12}$/.test(String(v || "")) ? "sr:match:" + v : String(v || ""); }, us = typeof isUsEspnLeague === "function" && isUsEspnLeague(league);
  var ids = [full(d.srMatchId), d.sbEventId, d.sportyEventId, us ? "" : full(m.eventId), d.cloudbetEventId].map(String).filter(function (v) { return /^sr:match:\d{1,12}$/.test(v); });
  var when = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(m.eventDate) : Date.parse(m.eventDate);
  return ev.ratedGame(file, { league: league, startMs: when, ids: ids, a: { own: results("aFTScored"), other: results("aFTAllowed") }, b: { own: results("bFTScored"), other: results("bFTAllowed") } });
}
window.bbTeamRatings = { state: st, pull: pull, find: find, where: where, base: base, row: row, fix: fix, ready: ready };
setTimeout(function () { pull(false); }, 6000);
setInterval(function () { if (!document.hidden) pull(false); }, 30 * 60 * 1000);
})();
