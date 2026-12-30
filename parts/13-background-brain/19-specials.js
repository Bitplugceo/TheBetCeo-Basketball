/* PART of index.html. */
/* Design: Three markets that stand alone (owner's order of 24 Dec 2026): the winning margin of either team, either team wins all quarters (only Yes), the longest run of points. The server
   makes their picks every hour (tools/specials-job.mjs) and only where they are strong; for most games there is none, and then nothing is shown. They come after the last row of a match's
   table, and in Auto Parlay in a table of their own. They are never a lock, never a leg of the slip or of a code, and Tracked Picks and the learners never see them: their record is kept
   by the server and stands above their table. */
(function () {
"use strict";
var EVERY = 20 * 6e4, OLD = 6 * 36e5, st = { file: null, at: 0, tried: 0, error: null }, busy = null, last = null, NAMES = { margin: "Any Team Margin", sweep: "Any Team Wins All Quarters", run: "Any Team Longest Run" };
var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
function pull(force) {
  if (busy) return busy; if (!force && (st.file && Date.now() - st.at >= 0 && Date.now() - st.at < EVERY - 6e4 || st.tried && Date.now() - st.tried >= 0 && Date.now() - st.tried < 6e4)) return Promise.resolve(st.file); st.tried = Date.now();
  busy = (async function () {
    var ctl = new AbortController(), stop = setTimeout(function () { ctl.abort(); }, 15000);
    try { var r = await fetch(String(BB_WORKER_BASE_URL).replace(/\/+$/, "") + "/evidence/v1/ratings?specials=1", { credentials: "omit", signal: ctl.signal }); if (!r.ok) throw new Error("HTTP " + r.status); var f = await r.json(); if (!f || f.v !== 1 || !f.leagues) throw new Error("not a file of these markets"); st.file = f; st.at = Date.now(); st.error = null; if (last) list(last[0], last[1]); }
    catch (e) { st.error = String(e && e.message || e); } finally { clearTimeout(stop); busy = null; }
    return st.file;
  })();
  return busy;
}
function fresh() { var age = st.file ? Date.now() - Number(st.file.at) : NaN; return age >= -6e5 && age < OLD ? st.file : null; }
function good(p) { var two = function (x) { return Array.isArray(x) && x.length === 2 && x.every(function (v) { return typeof v === "number" && isFinite(v); }); }; return !!(p && Object.prototype.hasOwnProperty.call(NAMES, p.k) && two(p.A) && two(p.B) && p.p >= 0.55 && p.p <= 1 && typeof p.say === "string"); }
function pair(x, none) { return Array.isArray(x) && x.length === 2 && x.every(Number.isInteger) && x[0] >= 0 && x[0] <= x[1] && (x[1] > 0 || none === true); }
function sure(p) { var n = function (v) { return typeof v === "number" && isFinite(v); }; return good(p) && n(p.p) && pair(p.A) && pair(p.B) && (p.M == null || pair(p.M, true)) && (p.k === "sweep" ? p.say === "YES" : p.k === "margin" ? /^\d+(?:-\d+|\+)$/.test(p.say) && n(p.proj) && p.proj >= 0 : (p.say === "OVER" || p.say === "UNDER") && n(p.line) && p.line > 0 && n(p.proj) && p.proj >= 0); }
/* LOCKED NOTE #52: chosen by the owner, see LOCKED-NOTES.md. */
/* Owner's order (29 Dec 2026): these markets follow the same table of letters as all others. The key is the market's own, so an A waits until its own chances are proven, like everywhere */
function grade(p, league, key) { return typeof resolveConfidenceGradeFromWinProbability === "function" ? resolveConfidenceGradeFromWinProbability(p, league || "", key, {}) : "NaN"; }
function word(p) { return p.k === "run" ? p.say + " " + p.line : p.say; }
/* what stands behind it, in one line */
function why(p) { var c = function (n, x) { return n + " " + x[0] + " of " + x[1]; }; return "Chance " + Math.round(100 * p.p) + "%. Behind it: " + c("home team's last games", p.A) + ", " + c("away team's", p.B) + (p.M && p.M[1] ? ", " + c("meetings", p.M) : "") + "." + (p.k === "margin" ? " Expected margin " + p.proj + "." : p.k === "run" ? " Usual longest run " + p.proj + "." : ""); }
/* the picks of the match on the page */
function picksFor(league, meta) {
  var f = fresh(), R = window.bbTeamRatings; if (!f || !R || typeof R.where !== "function") return []; var x = null; try { x = R.where(f, league, meta); } catch (_e) { x = null; } if (!x) return []; var out = [];
  Object.keys(f.leagues).forEach(function (ut) { (f.leagues[ut].games || []).forEach(function (g) { if (String(g[0]) === String(x.id) && g[1] * 1000 > Date.now()) out = (Array.isArray(g[12]) ? g[12] : []).filter(sure); }); }); return out;
}
/* after the last row of the output table, and only where there is a pick */
function rows(table, league, meta) {
  if (!table || window.__bbShadowRun === true) return 0; var run = window.__bbRunSeq, n = 0;
  var put = function () {
    if (window.__bbRunSeq !== run || !table.rows || table.rows.length < 2) return; Array.from(table.querySelectorAll("tr.bb-special")).forEach(function (r) { r.remove(); });
    picksFor(league, meta).forEach(function (p) {
      var tr = table.insertRow(), g = grade(p.p, league, p.k); tr.className = "bb-special"; [NAMES[p.k], p.k === "sweep" ? "NaN" : String(p.proj), "NaN", g, ""].forEach(function (t, i) { var td = tr.insertCell(); td.textContent = t; if (i === 3) td.className = typeof getConfidenceClass === "function" ? getConfidenceClass(g) : ""; if (i === 4) { td.className = p.say === "UNDER" ? "pred-under" : "pred-over"; td.style.whiteSpace = "nowrap"; td.style.fontSize = "11px"; td.innerHTML = '<details><summary style="list-style:none;cursor:pointer">' + esc(word(p)) + '</summary><div style="white-space:normal;font-weight:600;text-align:left">' + esc(why(p)) + "</div></details>"; } }); n++;
    });
  };
  put(); if (!fresh() || Date.now() - st.at > EVERY) pull(false).then(put, function () {}); return n;
}
function plain(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(function (x) { return x.length > 2; }); }
function alike(a, b) { var w = function (s) { return plain(s).filter(function (x) { return !/^(?:new|san|los|city|the|team|club)$/.test(x); }); }, A = w(a), B = w(b), few = A.length <= B.length ? A : B, many = few === A ? B : A; return few.length > 0 && few.every(function (x) { return many.indexOf(x) >= 0; }); }
/* Auto Parlay: a table of their own under the picks. c: { leagues, day, dayOf(ms), games: the games of that day, start(game), label(league) } */
function list(el, c) {
  if (!el || !c) return; last = [el, c]; var f = fresh(), out = []; if (!f) pull(false);
  if (f) Object.keys(f.leagues).forEach(function (ut) {
    var L = f.leagues[ut], lg = (L.keys || []).filter(function (k) { return c.leagues.indexOf(k) >= 0; })[0]; if (!lg) return;
    (L.games || []).forEach(function (g) { var ms = g[1] * 1000; if (!(ms > Date.now()) || c.dayOf(ms) !== c.day) return; var own = c.games.filter(function (x) { return x.league === lg && Math.abs(c.start(x) - ms) < 36e5 && (alike(x.home, g[2]) && alike(x.away, g[3]) || alike(x.home, g[3]) && alike(x.away, g[2])); })[0]; (Array.isArray(g[12]) ? g[12] : []).filter(sure).forEach(function (p) { out.push({ ms: ms, lg: lg, home: own ? own.home : g[2], away: own ? own.away : g[3], id: own ? own.value : "", p: p }); }); });
  });
  out.sort(function (x, y) { return y.p.p - x.p.p || x.ms - y.ms; }); if (!out.length) { if (el.innerHTML) el.innerHTML = ""; return; }
  var rec = f.record || {}, told = Object.keys(NAMES).filter(function (k) { return rec[k] && pair([rec[k][1], rec[k][0]]); }).map(function (k) { return NAMES[k] + " " + rec[k][1] + " of " + rec[k][0]; }).join(" · "), html = '<div class="apSectionTitle">Stand-alone picks · ' + out.length + (told ? " · won so far: " + esc(told) : "") + '</div><div class="apTblWrap"><table id="apSpecTbl"><thead><tr><th>Time</th><th>League</th><th>Match</th><th>Market</th><th>Line</th><th>Pick</th><th>Grade</th><th>Win%</th></tr></thead><tbody>' + out.map(function (x) {
    var name = window.MatchOpen ? window.MatchOpen.link({ league: x.lg, id: x.id, home: x.home, away: x.away, start: x.ms }) : esc(x.home + " vs " + x.away), g = grade(x.p.p, x.lg, x.p.k); return "<tr><td>" + esc(new Date(x.ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })) + "</td><td>" + esc(c.label(x.lg)) + "</td><td>" + name + "</td><td>" + esc(NAMES[x.p.k]) + "</td><td>" + (x.p.k === "run" ? esc(x.p.line) : "NaN") + '</td><td title="' + esc(why(x.p)) + '">' + esc(x.p.say) + '</td><td class="' + (typeof getConfidenceClass === "function" ? getConfidenceClass(g) : "") + '">' + g + "</td><td>" + Math.round(100 * x.p.p) + "%</td></tr>"; }).join("") + "</tbody></table></div>"; if (el.__html !== html || !el.innerHTML) { el.innerHTML = html; el.__html = html; }
}
window.bbSpecials = { state: st, pull: pull, rows: rows, list: list, picksFor: picksFor };
if (window.__bbShadowRun !== true) { setTimeout(function () { pull(false); }, 7000); setInterval(function () { if (!document.hidden) pull(false); }, EVERY); }
})();
