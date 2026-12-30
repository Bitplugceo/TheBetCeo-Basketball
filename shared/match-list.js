/* === MATCH-LIST BEGIN === */
/* the same text in all six engines: shared/match-list.js */
/* Owner's order of 30 Dec 2026: "If you tap a league the matches must show at once". A tap on a league opens the list of its matches by itself. The list is the window of the leagues once more, not the
   one of the phone: that one stays as it was opened, so who opened it while the matches were still loading saw none and had to try again. This one fills by itself. The box on the page looks as before. */
(function (root) {
  "use strict";
  var doc = root.document; if (!doc) return;
  var sel, box, list, open = false, back = null, wanted = null, wantedTill = 0;
  var esc = function (v) { return String(v == null ? "" : v).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var plain = function (v) { return String(v || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, ""); };
  function games() { return Array.prototype.filter.call(sel.options, function (o) { return o.value; }); }
  function head() { var o = sel.options[0]; return o && !o.value ? String(o.textContent || "").trim() : ""; }
  function loading() { return !games().length && /loading|reading|…$|\.\.\.$/i.test(head()); }
  /* what the engine already knows of this league before its list has come: root.matchListKnown(league) -> [{ value, text, home, away }] */
  function known() { var l = doc.getElementById("leagueSelect"); try { return root.matchListKnown && l && l.value && root.matchListKnown(l.value) || []; } catch (_e) { return []; } }
  function row(v, text, cls, extra) { return '<button type="button" class="mlo' + cls + '" data-v="' + esc(v) + '"' + (extra || "") + ">" + esc(text) + "</button>"; }
  function draw() {
    if (!open) return;
    var g = games(), wait = !g.length && (loading() || !head() || /^[—–\- ]*select match/i.test(head())), k = g.length ? [] : known(), html = "";
    if (g.length) html = g.map(function (o) { return row(o.value, o.textContent, (o.value === sel.value ? " sel" : "") + (o.disabled ? " off" : "")); }).join("");
    else html = k.map(function (x) { return row(x.value, x.text, wanted && wanted.value === x.value ? " sel" : "", ' data-h="' + esc(x.home) + '" data-a="' + esc(x.away) + '"'); }).join("") +
      '<div class="mln">' + (wait ? '<span class="spinner"></span>' + (k.length ? "Loading the other matches…" : "Loading matches…") : esc(head() || "No matches")) + "</div>";
    if (list.__was !== html) { list.__was = html; list.innerHTML = html; }
  }
  /* a match that was tapped before the list had come is chosen as soon as it stands in the list */
  function settle() {
    if (!wanted) return; if (Date.now() > wantedTill) { wanted = null; return; }
    var g = games(), o = g.filter(function (x) { return x.value === wanted.value; })[0] || g.filter(function (x) { return plain(x.dataset.home) === plain(wanted.home) && plain(x.dataset.away) === plain(wanted.away); })[0];
    if (o) { wanted = null; choose(o.value); }
  }
  function choose(v) { sel.value = v; if (sel.value !== v) return; sel.dispatchEvent(new root.Event("input", { bubbles: true })); sel.dispatchEvent(new root.Event("change", { bubbles: true })); close(); }
  function show() { if (open) return; open = true; back = doc.activeElement; wanted = null; list.__was = null; box.classList.add("open"); draw(); list.scrollTop = 0; var s = list.querySelector(".sel"); if (s) list.scrollTop = s.offsetTop - 80; doc.getElementById("mlClose").focus({ preventScroll: true }); }
  function close() { if (!open) return; open = false; box.classList.remove("open"); if (back && back.focus) back.focus({ preventScroll: true }); }
  function init() {
    sel = doc.getElementById("fixtureSelect"); if (!sel || box) return;
    box = doc.createElement("div"); box.id = "mlBox"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Choose a match");
    box.innerHTML = '<div id="mlSheet"><div id="mlHead"><b>Select match</b><button type="button" id="mlClose">Close</button></div><div id="mlList"></div></div>'; doc.body.appendChild(box); list = doc.getElementById("mlList");
    /* a clear button over the box of the page takes the tap, so the phone's own list does not open; the arrow keys still work on the box itself */
    var hold = doc.createElement("span"), tap = doc.createElement("button"); hold.className = "ml-hold"; tap.type = "button"; tap.id = "mlOpen"; tap.tabIndex = -1; tap.setAttribute("aria-label", "Select match"); sel.parentNode.insertBefore(hold, sel); hold.appendChild(sel); hold.appendChild(tap);
    tap.addEventListener("click", show); sel.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); show(); } });
    doc.getElementById("mlClose").addEventListener("click", close); box.addEventListener("click", function (e) { if (e.target === box) close(); });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
    list.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".mlo"); if (!b || b.classList.contains("off")) return; if (b.dataset.h == null) { choose(b.dataset.v); return; } wanted = { value: b.dataset.v, home: b.dataset.h, away: b.dataset.a }; wantedTill = Date.now() + 6e4; draw(); settle(); });
    new root.MutationObserver(function () { settle(); draw(); }).observe(sel, { childList: true, subtree: true, characterData: true });
    /* a tap on a league, by a finger: its matches show at once */
    doc.addEventListener("click", function (e) { var l = e.target.closest && e.target.closest('[id$="LeagueList"] [data-v]'); if (!l || !l.dataset.v || l.closest("#apLeagueModal")) return; root.setTimeout(function () { var ls = doc.getElementById("leagueSelect"); if (ls && ls.value === l.dataset.v && getComputedStyle(sel.closest(".section") || sel).display !== "none") show(); }, 0); });
    /* the page starts without a league and without a match: the browser is told not to put the last ones back */
    ["leagueSelect", "fixtureSelect"].forEach(function (i) { var x = doc.getElementById(i); if (x) x.setAttribute("autocomplete", "off"); });
  }
  var css = doc.createElement("style"); css.textContent = ".ml-hold{position:relative;display:block}#mlOpen{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;border:0;opacity:0;cursor:pointer;touch-action:manipulation}" +
    "#mlBox{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:none}#mlBox.open{display:block}#mlSheet{position:absolute;left:0;right:0;bottom:0;top:6vh;background:#fff;border-radius:14px 14px 0 0;display:flex;flex-direction:column;color:#111}" +
    "#mlHead{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px;border-bottom:1px solid #eee;font-size:16px}#mlClose{font-size:16px;padding:8px 12px;border:0;color:#111;background:#eef0f4;border-radius:8px}" +
    "#mlList{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0 10px calc(40px + env(safe-area-inset-bottom,0px))}#mlList .mlo{display:block;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid #f0f0f0;border-radius:0;color:#111;padding:13px 8px;font-size:15px;font-weight:400;box-shadow:none;cursor:pointer;touch-action:manipulation}" +
    "#mlList .mlo.sel{background:#e8f0ff;font-weight:600}#mlList .mlo.off{color:#888}#mlList .mln{padding:16px 8px;font-size:15px;color:#555}" +
    "body.dark-mode #mlSheet{background:#171b24;color:#f2f4f8}body.dark-mode #mlHead{border-color:#2a3040}body.dark-mode #mlClose{background:#2a3040;color:#f2f4f8}body.dark-mode #mlList .mlo{color:#f2f4f8;border-color:#2a3040}body.dark-mode #mlList .mlo.sel{background:#22304d}body.dark-mode #mlList .mln{color:#aab1c0}";
  doc.head.appendChild(css);
  if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", init); else init();
  root.MatchList = { open: show, close: close };
})(typeof window !== "undefined" ? window : globalThis);
/* === MATCH-LIST END === */
