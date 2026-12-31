/* === LEARNER-HONEST BEGIN === */
/* Design: What the learners really did, in one block on top of the Learning page (owner's order of 31 December 2026). It only repeats what is recorded: whether anything learned plays now, how many
   changes, and the last one with its day and the number of games behind it. "TESTING" and "0" are honest answers and are shown as they are. A change without a day or a number says so.
   The same file stands in all six engines: shared/learner-honest.js, copied into the page as it is.
   LearnerHonest.html({ live: 2, off: false, parts: [["Name", "what it does"]], changes: [{ what, at, n }] }) */
(function (root) {
  "use strict";
  var esc = function (x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }, whole = function (v) { return typeof v === "number" && Number.isInteger(v) && v >= 0 ? v : null; };
  var time = function (v) { var t = typeof v === "number" ? v : typeof v === "string" ? Date.parse(v) : NaN; return t > 0 && t <= Date.now() + 6e5 ? t : null; }, day = function (t) { return new Date(t).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }); };
  function last(list) { return (Array.isArray(list) ? list : []).filter(function (c) { return c && c.what; }).map(function (c) { return { what: String(c.what), at: time(c.at), n: whole(c.n) }; }).sort(function (a, b) { return (b.at || 0) - (a.at || 0); })[0] || null; }
  function lines(o) {
    o = o || {}; var n = whole(o.live), c = last(o.changes);
    return ["Learner: " + (n === null ? "NaN" : o.off ? "OFF" : n > 0 ? "LIVE" : "TESTING") + ". Live learned changes applied: " + (n === null ? "NaN" : n) + ".",
      "Last change: " + (c ? c.what + ", " + (c.at ? day(c.at) : "day not recorded") + ", " + (c.n === null ? "number of games not recorded" : "on " + c.n.toLocaleString() + (c.n === 1 ? " game" : " games")) : "none yet") + "."]
      .concat((o.parts || []).filter(function (p) { return p && p[0] && p[1]; }).map(function (p) { return p[0] + ": " + p[1]; }));
  }
  function html(o) { var l = lines(o); return '<div class="learner-honest" style="background:#151f2e;border-radius:10px;padding:10px;margin:0 0 10px;font-size:12px;line-height:1.5;color:#c9d4e2"><b style="color:#fff">' + esc(l[0]) + "</b>" + l.slice(1).map(function (t) { return "<div>" + esc(t) + "</div>"; }).join("") + "</div>"; }
  /* the private brain on the server, in its own words; it changes no pick */
  function brain() { try { var r = root.engineBrain.rows()[0]; return ["Brain", r[1]]; } catch (_e) { return null; } }
  var api = { html: html, lines: lines, brain: brain }; root.LearnerHonest = api; if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
/* === LEARNER-HONEST END === */
