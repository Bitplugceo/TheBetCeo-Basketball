/* === GAMES-USED BEGIN === */
/* the same text in every engine: shared/games-used.js */
/* Design (owner's order of 27 Dec 2026): which games stand behind the numbers. The list of these games is not shown on the
   page any more (owner's order of 29 Dec 2026): it is only kept for the engine and its tests, see known(). The rest days, the test "has a team played since these numbers were saved" and the count beside a box are worked out here too, once for all engines.
   A game here is { t: start in ms, done: it is finished, id, opp: name of the opponent, home, my, their, extra: it went to overtime, old: from an earlier season, other: another competition, note: more about it }. */
(function (root, make) { var m = make(root); if (typeof module === "object" && module.exports) module.exports = m; root.GamesUsed = m; })(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";
  var DAY = 864e5, HOUR = 36e5, LAST = null, MARKS = null;
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  function day(t) { var d = new Date(Number(t)); return isFinite(d) && Number(t) > 0 ? d.getDate() + " " + ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getMonth()] + (Date.now() - d > 300 * DAY ? " " + d.getFullYear() : "") : "?"; }
  /* the last finished game before this one, in any competition */
  function last(list, start) { return (list || []).reduce(function (m, g) { return g && g.done && Number(g.t) > 0 && Number(g.t) < start - HOUR && Number(g.t) > m ? Number(g.t) : m; }, 0); }
  /* full days between that game and this one: 0 = it was yesterday. null = not known, or more than two weeks ago */
  /* zone: the time zone whose calendar counts, "" = by hours */
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function apart(l, start, zone) { var n = (start - l) / DAY; if (zone) try { var at = function (t) { return Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t)) + "T00:00:00Z"); }; n = (at(start) - at(l)) / DAY; } catch (_e) {} return Math.max(0, Math.round(n) - 1); }
  function rest(list, start, zone) { var l = start > 0 ? last(list, start) : 0; if (!l) return null; var d = apart(l, start, zone); return d <= 14 ? d : null; }
  /* has one of these games, still to play when the numbers were saved, ended since? long = how long a game takes */
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function playedSince(list, savedAt, now, start, long) { long = long || 2.25 * HOUR; return (list || []).some(function (g) { var t = Number(g && g.t), end = t + long; return !!g && !g.done && !g.other && t > 0 && end > savedAt && end <= now && !(start > 0 && t >= start - HOUR); }); }
  /* Design: after 75 days without a game a new season has begun. Marks the games of the seasons before it, and says how many of the list belong to this one. rows: the newest first */
  function season(rows, start, gap) { var t = Number(start) || Date.now(), n = 0, now = true; (rows || []).forEach(function (g) { if (now && t - Number(g.t) > (gap || 75) * DAY) now = false; if (now) n++; else g.old = true; t = Number(g.t); }); return n; }
  /* Design (owner's order of 29 Dec 2026): the recent form counts games of this season and of the last one, nothing older. A game of the last twelve months always counts, one of more than two
     years never; between them the breaks of more than 75 days are counted back from this match: after the second one the season before last begins. at(row) = its start in ms; year: seasons are calendar years, as in tennis */
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  function recent(rows, start, at, year) {
    var end = Number(start) || Date.now(), t = end, back = 0, when = at || function (g) { return Number(g.t); }, keep = [];
    (rows || []).slice().sort(function (a, b) { return when(b) - when(a); }).forEach(function (g) {
      var x = when(g), gap = (t - x) / DAY; if (!(x > 0)) return; if (gap > 0) { back += gap > 365 ? 2 : gap > 75 ? 1 : 0; t = x; }
      if (year ? new Date(x).getUTCFullYear() >= new Date(end).getUTCFullYear() - 1 : end - x <= 365 * DAY || end - x <= 730 * DAY && back < 2) keep.push(g);
    });
    return keep;
  }
  /* the words beside a box of the match that is shown: marks = { a: { all: games of this season in the box, venue: the same for the home or away box }, b }; "" = the engine's own words fit */
  function label(id, n, need) { var s = !/H2H/.test(id) && MARKS && MARKS[String(id).charAt(0)], k = s ? (/(Home|Away)$/.test(id) ? s.venue : s.all) : null; return k == null || !(n > k) ? "" : count({ n: n, need: need, season: k }); }
  /* the count beside a box. x = { n: numbers in the box, need, season: finished games of this season, whole: how many of the last ten have all their period scores }; "" = the engine's own words fit */
  function count(x) {
    var need = x.need || 10, s = x.season;
    if (s != null && isFinite(s) && s < need) return s + "/" + need + " THIS SEASON" + (x.n > s ? " + " + (x.n - s) + " OLDER" : "");
    if (x.whole != null && isFinite(x.whole) && x.whole < need) return x.whole + "/" + need + " COMPLETE";
    return "";
  }
  function row(g) { return "<li>" + esc(day(g.t)) + (g.home == null ? " · " : g.home ? " · home" : " · away") + (g.opp === false ? "" : (g.home == null ? "" : g.home ? " v " : " at ") + esc(g.opp || "unknown opponent")) + (isFinite(g.my) && isFinite(g.their) && g.my != null && g.their != null ? " · <b>" + esc(g.my) + "-" + esc(g.their) + "</b>" : "") + (g.extra ? " · overtime left out" : "") + (g.note ? " · " + esc(g.note) : "") + (g.old ? " · earlier season" : "") + "</li>"; }
  function part(name, rows, notes, line) { return '<div class="gamesUsedPart"><b>' + esc(name) + "</b>" + (line ? '<div class="gamesUsedNote">' + esc(line) + "</div>" : "") + (rows.length ? "<ol>" + rows.map(row).join("") + "</ol>" : '<div class="gamesUsedNote">No games.</div>') + (notes || []).filter(Boolean).map(function (n) { return '<div class="gamesUsedNote">' + esc(n) + "</div>"; }).join("") + "</div>"; }
  /* x = { sides: [{ name, rest, rows, notes }], h2h: { rows, notes }, about: what these games are, marks: see label } */
  function html(x) {
    return "<summary>Games used</summary>" + (x.about ? '<div class="gamesUsedNote">' + esc(x.about) + "</div>" : "") + x.sides.map(function (s) { return part(s.name, s.rows || [], s.notes, s.rest == null ? "" : s.rest === 0 ? "Played the day before." : "Rest: " + s.rest + (s.rest === 1 ? " day." : " days.")); }).join("") + (x.h2h ? part("Meetings", x.h2h.rows || [], x.h2h.notes) : "");
  }
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* Design choice of the owner: no list "Games used" on the page, in no engine. What stood in it is kept here for the engine; null forgets it */
  function show(under, x) { MARKS = x && x.marks || null; LAST = under && x ? x : null; var el = root.document && root.document.getElementById("gamesUsed"); if (el) el.remove(); return null; }
  function known() { return LAST ? html(LAST) : ""; }
  return { day: day, last: last, rest: rest, apart: apart, playedSince: playedSince, season: season, recent: recent, label: label, count: count, html: html, show: show, known: known };
});
/* === GAMES-USED END === */
