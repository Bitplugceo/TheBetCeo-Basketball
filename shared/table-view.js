/* === TABLE-VIEW BEGIN === */
/* the same text in all five engines: shared/table-view.js */
/* Design (owner's order of 24 Dec 2026): the engines look the same. What stands in the cells of the output table, of Tracked Picks, of the report and in the "why" box
   is written here once; an engine only gives its own numbers, names and unit. Basketball is the model. */
(function (root, make) { var m = make(root); if (typeof module === "object" && module.exports) module.exports = m; root.TableView = m; })(typeof window !== "undefined" ? window : globalThis, function (root) {
  "use strict";
  var fin = function (v) { return (typeof v === "number" && Number.isFinite(v)) || (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))); };
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var plus = function (t) { return /^-0(\.0+)?$/.test(t) ? t.slice(1) : Number(t) > 0 ? "+" + t : t; };
  /* Design (owner's order of 28 Dec 2026): a cell without a value shows "NaN", never a dash placeholder; an older record that holds a dash is shown with "NaN" too. This is a locked design choice: an audit must not report "NaN" where a value is missing. */
  var NONE = "NaN";
  function shown(v) { var t = String(v == null ? "" : v).trim(); return !t || /^(?:nan%?|[—–-]+|--:--|\?)$/i.test(t) ? NONE : t; }
  function num(v) { return fin(v) ? Number(v).toFixed(1).replace(/^-(0\.0)$/, "$1") : NONE; }
  /* one decimal; two only where one would read the same as the needed edge although it is not the same */
  function edge(v, need) {
    if (!fin(v)) return NONE; var x = Number(v), n = fin(need) ? Math.abs(Number(need)) : NaN, a = Math.abs(x), d = 1;
    while (d < 6 && a.toFixed(d) === n.toFixed(d) && Math.abs(a - n) > 1e-6) d++;
    return plus(x.toFixed(d));
  }
  /* a handicap line with its sign, "-5.5" or "+5.5" */
  function hcp(v) { return fin(v) ? plus(String(Math.round(Number(v) * 100) / 100)) : ""; }
  function team(name, line) { return String(name || "") + (fin(line) ? " " + hcp(line) : ""); }
  /* a handicap pick with the name of the team. line = the line from the home side */
  function hcpPick(side, home, away, line) {
    var s = String(side || "").trim().toLowerCase().replace(/\s+/g, "_"), h = /^(home|a|team_a)$/.test(s);
    return h || /^(away|b|team_b)$/.test(s) ? team(h ? home || "Home" : away || "Away", fin(line) ? (h ? 1 : -1) * Number(line) : null) : fin(line) ? hcp(line) : "";
  }
  /* the side a handicap or a winner is played on, HOME or AWAY; in brackets the side it leans to while it is no play. By how much stands in the "why" box. */
  function side(home, noPlay) { var w = home ? "HOME" : "AWAY"; return noPlay ? "(" + w + ")" : w; }
  function margin(v, home, away) { if (!fin(v)) return NONE; var x = Number(v); return Math.abs(x) < 0.05 ? "level" : (x > 0 ? home : away) + " by " + Math.abs(x).toFixed(1); }
  /* the score of a settled pick, always "110 - 98"; what an older version saved in its own words is read too */
  function score(t) {
    var s = String(t == null ? "" : t).trim(); if (!s || /^(?:void|nan|[—–-]+|--:--|\?)$/i.test(s)) return "";
    var m = /^(?:Team [AB] covers|Push)\s*\((\d+)\s*-\s*(\d+)/i.exec(s) || /^(\d+)\s*[-:]\s*(\d+)(?:\s*\(.*\))?$/.exec(s);
    return m ? m[1] + " - " + m[2] : s;
  }
  function isVoid(p) { var st = String(p && p.resultStatus || "").toLowerCase(); return st === "void" || st === "push" && /^void$/i.test(String(p.actualScore || "").trim()); }
  function word(p) { return isVoid(p) ? "VOID" : String(p && p.resultStatus || "pending").toUpperCase(); }
  function scoreHtml(t) { t = score(t); return t ? '<div class="tracker-status-score" style="font-size:9px; font-weight:800; line-height:1.15; margin-top:2px; color:inherit; opacity:0.95;">' + esc(t) + "</div>" : ""; }
  /* the line above Tracked Picks. c = { live, pending, wins, losses, pushes, voids, waiting (open, but no longer in the table) } */
  /* Owner's order of 30 Dec 2026: the first count that is seen is the right one. What the phone kept from the last time is old, so until the server has answered (asking ... answered)
     the line says that the count is being read. Without an answer the count of the phone is shown after twenty seconds, and the line says so. */
  var ask = null, READING = "Reading the count…";
  function asking(repaint) { var a = ask = { done: false, ok: false, paint: repaint }; setTimeout(function () { if (ask === a && !a.done) answered(false); }, 2e4); }
  function answered(ok) { if (!ask || ask.done && (ask.ok || !ok)) return; ask.done = true; ask.ok = !!ok; try { ask.paint(); } catch (e) { console.error("the count line", e); } }
  /* the server has answered (ok) and the games that ended meanwhile are being settled: that is waited for, eight seconds at most */
  function answeredAfter(ok, work) { return Promise.race([Promise.resolve(work).catch(function () {}), new Promise(function (r) { setTimeout(r, 8e3); })]).then(function () { answered(ok); }); }
  function sure() { return !ask || ask.done; }
  function counts(c) {
    if (!sure()) return READING;
    var n = function (v, one, more) { return " • " + v + " " + (v === 1 ? one : more); };
    return c.live + " live • " + c.pending + " pending" + n(c.wins, "win", "wins") + n(c.losses, "loss", "losses") + (c.pushes ? n(c.pushes, "push", "pushes") : "") + (c.voids ? n(c.voids, "void", "voids") : "") + (c.waiting ? " • " + c.waiting + " awaiting final score" : "") + (ask && !ask.ok ? " • count of this phone, the server has not answered yet" : "");
  }
  /* a pick stands in the table until ten hours after the start of its game, open or settled; the report, the archive and the counts keep it */
  var STAY = 10 * 36e5;
  function onPage(start, now) { return !(Number(start) > 0) || (now || Date.now()) - Number(start) < STAY; }
  /* no result eight hours after the start: the row says so while it still stands in the table, so it can be settled by hand */
  function stale(start, now) { return Number(start) > 0 && (now || Date.now()) - Number(start) > 8 * 36e5; }
  function empty(saved, kind) { return !saved ? "No tracked picks saved yet." : kind && kind !== "all" ? "No picks of this kind. Tap All to see the others." : "No live/recent picks in this window. Older picks are still saved: tap 📊 to see them."; }
  /* the lines of the "why" box. x = { lockWhy, grade, noPlay (why it is no play), chance (0 to 1), h2h, form, games, projection, line, edge, unit, required, more } */
  function why(x) {
    var out = [], said = String(x.noPlay || "").split(/(?<=[.])\s+(?=[A-Z])/), no = said.slice(1).filter(function (t) { return /^No pick: /.test(t); })[0], r = (said[0].trim() + (no ? " " + no : "")).trim().replace(/\.$/, "").replace(/^NO PLAY\s*—\s*/, ""), h = x.h2h;
    if (x.lockWhy) out.push(String(x.lockWhy));
    out.push("Grade: " + (x.grade ? (/^[ABC]$/.test(String(x.grade)) ? x.grade : NONE) + (fin(x.chance) && Number(x.chance) > 0 && Number(x.chance) <= 1 ? " · win chance " + (Number(x.chance) * 100).toFixed(1) + "%" : "") : "NO PLAY" + (r ? " — " + r : "")));
    var met = !!h && typeof h === "object" && fin(h.hits) && fin(h.used);
    out.push("H2H check: " + (!h || h === "NONE" || typeof h === "object" && !met ? "no meetings to check, the form decides alone" : h === "GAP" ? "the list of past meetings did not load completely, no pick" : h === "OFF" ? "not checked"
      : Number(h.hits) + "/" + Number(h.used) + " same-market meetings" + (fin(h.need) && Number(h.need) > 0 ? " (needed " + Number(h.need) + ")" : "") + " — " + (h.result || "too few, the form decides alone")));
    if (x.form && x.form.text) out.push("Form check: last five " + (x.games || "games") + ", " + x.form.text + " — " + (x.form.status === "PASS" ? "passed" : x.form.status === "FAIL" ? "failed" : "not enough games"));
    var t = shown(x.projection) !== NONE ? "Projection " + x.projection : ""; if (x.line) t += (t ? " vs line " : "Line ") + x.line; if (shown(x.edge) !== NONE) t += (t ? " · edge " : "Edge ") + x.edge + (x.unit || "");
    if (t) out.push(t);
    out.push("Required: " + shown(x.required));
    return out.concat(x.more || []).filter(Boolean);
  }
  /* a tap, Enter or Space on the prediction opens and closes its box */
  function toggle(el, box) {
    if (el.__tvToggle) return; el.__tvToggle = true; /* a second listener would close what the first one opens */
    el.style.cursor = "pointer"; el.tabIndex = 0; el.setAttribute("role", "button"); el.setAttribute("aria-expanded", "false");
    var go = function (e) { e.stopPropagation(); box.open = !box.open; el.setAttribute("aria-expanded", box.open ? "true" : "false"); };
    el.addEventListener("click", go); el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(e); } });
  }
  /* the small words in the table that can be tapped can be reached with keys too */
  if (typeof document !== "undefined" && document.addEventListener) document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " " || !e.target || !e.target.matches || !e.target.matches(".tracker-disp-toggle,.tracker-custom-settle-btn,.tracker-settled-edit-btn,.tracker-delete-pick-btn,#trackerHeadTitle")) return;
    e.preventDefault(); e.target.click();
  });
  return { num: num, shown: shown, edge: edge, hcp: hcp, team: team, hcpPick: hcpPick, side: side, margin: margin, score: score, isVoid: isVoid, word: word, scoreHtml: scoreHtml, counts: counts, asking: asking, answered: answered, answeredAfter: answeredAfter, sure: sure, READING: READING, onPage: onPage, stale: stale, empty: empty, why: why, toggle: toggle };
});
/* === TABLE-VIEW END === */
