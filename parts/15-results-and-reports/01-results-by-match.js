/* PART of index.html. */
/* Design: Results by match open from the icon in the tracker header and can be filtered by league. */
(function () {
  "use strict";
  if (window.ResultsView) return;
  var PAGE = 40;
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var GRADE_SCORE = { "A+": 9, "A": 8, "A-": 7, "B+": 6, "B": 5, "B-": 4, "C+": 3, "C": 2, "C-": 1 };
  function gradeScore(g) { var k = String(g || "").toUpperCase().replace(/GRADE|\s/g, ""); return GRADE_SCORE[k] || 0; }
  /* Design: Inside a game the lock comes first, then the higher win chance, then the grade, then the edge. Games run by
     start time. */
  function winOf(r) { var w = Number(r.win); return r.win != null && r.win !== "" && Number.isFinite(w) && w > 0 && w <= 1 ? w : -1; }
  function cmpPick(a, b) { return (b.isLock ? 1 : 0) - (a.isLock ? 1 : 0) || winOf(b) - winOf(a) || gradeScore(b.grade) - gradeScore(a.grade) || Math.abs(Number(b.edge) || 0) - Math.abs(Number(a.edge) || 0) || String(a.pick).localeCompare(String(b.pick)); }
  function dayKey(t) { var d = new Date(Number(t) || 0); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function dayLabel(t) { try { return new Date(Number(t) || 0).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" }); } catch (_e) { return dayKey(t); } }
  var BADGE = { win: ["WON", "#1f7a3a", "rgba(46,160,67,.16)"], loss: ["LOST", "#b3261e", "rgba(217,48,37,.14)"], push: ["PUSH", "#8a6d00", "rgba(255,193,7,.18)"],
    void: ["VOID", "#6b7280", "rgba(107,114,128,.16)"], live: ["LIVE", "#0b63c5", "rgba(33,150,243,.15)"], pending: ["PENDING", "#6b7280", "rgba(107,114,128,.12)"] };
  function badge(st) { var b = BADGE[st] || BADGE.pending; return '<span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:11px;font-weight:900;letter-spacing:.3px;color:' + b[1] + ";background:" + b[2] + '">' + b[0] + "</span>"; }

  function install(cfg) {
    var storeKey = cfg.storageKey || "results_view_leagues_v1";
    var S = { open: false, shown: PAGE, leagues: null, mode: "main" };
    try { var saved = JSON.parse(localStorage.getItem(storeKey) || "null"); if (Array.isArray(saved)) S.leagues = saved; } catch (_e) {}
    try { if (localStorage.getItem(storeKey + "_mode") === "all") S.mode = "all"; } catch (_e) {}
    var css = document.createElement("style");
    css.textContent =
      "#rvOverlay{position:fixed;top:0;left:0;right:0;bottom:auto;height:calc(100% + var(--bb-bottom-gap,0px));min-height:100vh;background:var(--panel,#fff);color:var(--text,#111);z-index:10050;display:none;flex-direction:column;padding-top:env(safe-area-inset-top);padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right);box-sizing:border-box}" +
      "#rvOverlay.open{display:flex}" +
      "#rvOverlay .rv-head{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:12px 14px;background:var(--tracker-head-bg,#3a404c);color:var(--tracker-head-text,#fff);font-weight:900;font-size:15px;flex-shrink:0}" +
      "#rvOverlay .rv-head button{background:transparent;border:1px solid rgba(255,255,255,.35);color:inherit;border-radius:8px;padding:5px 10px;font-weight:900;cursor:pointer}" +
      "#rvOverlay .rv-head [data-rv=close]{justify-self:end}#rvOverlay .rv-head .rv-tag{font-size:22px;line-height:1;padding:2px 6px;border:0;background:none;border-radius:0}#rvOverlay .rv-head .rv-tag.on{border:0;background:none;filter:drop-shadow(0 0 5px #fff) drop-shadow(0 0 2px #fff)}" +
      "#rvOverlay .rv-lgpanel{position:absolute;left:0;right:0;z-index:2;background:var(--panel,#fff);color:var(--text,#111);bottom:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:10px 12px calc(24px + env(safe-area-inset-bottom));display:none;box-sizing:border-box}" +
      "#rvOverlay .rv-lgpanel.open{display:block}#rvOverlay .rv-lgtop{display:flex;align-items:center;justify-content:space-between;font-weight:900;font-size:13px;margin-bottom:8px}" +
      "#rvOverlay .rv-lgtop button{border:1px solid var(--panel-border,rgba(127,127,127,.35));background:transparent;color:inherit;border-radius:8px;padding:4px 10px;font-weight:900;cursor:pointer}" +
      "#rvOverlay .rv-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}" +
      "#rvOverlay .rv-grid .rv-chip{box-sizing:border-box;margin:0;width:100%;min-height:44px;border-radius:10px;text-align:center;line-height:1.25;padding:6px 4px;overflow-wrap:anywhere}" +
      "#rvOverlay .rv-seg{display:grid;grid-template-columns:1fr 1fr;gap:0;border:1px solid var(--panel-border,rgba(127,127,127,.35));border-radius:10px;overflow:hidden;margin:2px 0 10px}" +
      "#rvOverlay .rv-seg button{border:0;background:transparent;color:inherit;font-weight:900;font-size:12px;padding:8px 6px;cursor:pointer}#rvOverlay .rv-seg button.on{background:var(--tracker-head-bg,#333);color:var(--tracker-head-text,#fff)}" +
      "#rvOverlay .rv-body{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:12px 12px calc(24px + env(safe-area-inset-bottom))}" +
      "#rvOverlay .rv-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:2px 0 6px}" +
      "#rvOverlay .rv-card{background:var(--panel-soft,rgba(127,127,127,.1));border:1px solid var(--panel-border,rgba(127,127,127,.2));border-radius:10px;padding:5px 10px}" +
      "#rvOverlay .rv-card span{display:block;font-size:10.5px;color:var(--muted,#666);font-weight:700}#rvOverlay .rv-card b{display:block;font-size:18px;font-weight:900;line-height:1.15}" +
      "#rvOverlay .rv-sub{font-size:11px;color:var(--muted,#666);margin:0 0 10px}" +
      "#rvOverlay .rv-chip{font-size:11px;font-weight:800;padding:5px 10px;border-radius:999px;border:1px solid var(--panel-border,rgba(127,127,127,.35));background:transparent;color:inherit;cursor:pointer}" +
      "#rvOverlay .rv-chip.on{background:var(--tracker-head-bg,#333);color:var(--tracker-head-text,#fff);border-color:var(--tracker-head-bg,#333)}" +
      "#rvOverlay table{width:100%;border-collapse:collapse;font-size:13px}#rvOverlay th{text-align:left;font-size:12px;font-weight:900;padding:8px 6px;border-bottom:1px solid var(--panel-border,rgba(127,127,127,.3))}" +
      "#rvOverlay td{padding:9px 6px;vertical-align:top;border-bottom:1px solid var(--panel-border,rgba(127,127,127,.12))}" +
      "#rvOverlay tr.rv-main td{font-weight:800}#rvOverlay tr.rv-bk td:first-child{color:var(--muted,#777);font-weight:600}#rvOverlay .rv-lg{display:block;font-size:10px;font-weight:700;color:var(--muted,#777);text-transform:uppercase;margin-top:2px}" +
      "#rvOverlay .rv-more{display:block;margin:14px auto 0;font-weight:900;padding:9px 16px;border-radius:10px;border:1px solid var(--panel-border,#999);background:transparent;color:inherit;cursor:pointer}" +
      "#rvOverlay .rv-empty{padding:24px 6px;text-align:center;color:var(--muted,#777);font-weight:700}";
    document.head.appendChild(css);
    var ov = document.createElement("div");
    ov.id = "rvOverlay"; ov.setAttribute("aria-hidden", "true"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", "Results");
    ov.innerHTML = '<div class="rv-head"><span>Results</span><button type="button" class="rv-tag" data-rv="ftoggle" aria-label="Choose leagues" title="Choose leagues">🏷️</button><button type="button" data-rv="close" aria-label="Close results">✕</button></div><div class="rv-lgpanel" id="rvLgPanel"></div><div class="rv-body" id="rvBody"></div>';
    document.body.appendChild(ov);

    function allRows() {
      var rows = [];
      try { rows = cfg.rows() || []; } catch (e) { rows = []; try { console.warn("results view rows", e); } catch (_e) {} }
      return rows.filter(function (r) { return r && r.matchKey && r.pick; });
    }
    /* Design: a match that two sources spell in two ways stands once: the same league, the same start, and on both sides every word of the shorter name is in the longer one */
    /* LOCKED NOTE #85: chosen by the owner, see LOCKED-NOTES.md. */
    function oneEach(list) {
      var words = function (s) { return String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter(function (w) { return w.length > 3; }); }, twin = function (x, y) { var a = words(x), b = words(y), s = a.length <= b.length ? a : b, l = s === a ? b : a; return s.length > 0 && s.every(function (w) { return l.indexOf(w) >= 0; }); }, out = [];
      list.slice().sort(function (a, b) { return a.t - b.t; }).forEach(function (g) {
        var n = g.match.split(" vs "), same = null; for (var i = out.length - 1; i >= 0 && g.t - out[i].t <= 9e5; i--) { var m = out[i].match.split(" vs "); if (g.t > 0 && out[i].league === g.league && out[i].match !== g.match && n.length === 2 && m.length === 2 && twin(n[0], m[0]) && twin(n[1], m[1])) { same = out[i]; break; } }
        if (same) g.picks.forEach(function (p) { if (!same.picks.some(function (q) { return q.pick === p.pick; })) same.picks.push(p); }); else out.push(g);
      });
      return out;
    }
    function build(rows) {
      var by = new Map();
      rows.forEach(function (r) { var g = by.get(r.matchKey); if (!g) { g = { key: r.matchKey, t: Number(r.t) || 0, league: r.league || "", leagueLabel: r.leagueLabel || r.league || "", match: r.match || "", picks: [] }; by.set(r.matchKey, g); } g.picks.push(r); if ((Number(r.t) || 0) > g.t) g.t = Number(r.t) || 0; });
      var games = oneEach(Array.from(by.values()));
      games.forEach(function (g) { g.picks.sort(cmpPick); });
      games.sort(function (a, b) { return a.t - b.t || winOf(b.picks[0]) - winOf(a.picks[0]) || String(a.match).localeCompare(String(b.match)); });
      return games;
    }
    /* Design: Today's games only; Main picks / All picks switch; the label icon opens the league list. */
    /* new text goes in only when it is another text, and the button that was in use stays in use */
    function put(el, h) {
      if (el.__h === h) return; var names = ["data-rv", "data-m", "data-lg"], a = document.activeElement, k = a && el.contains(a) && a.getAttribute("data-rv") ? names.map(function (n) { return a.getAttribute(n); }) : null;
      el.__h = h; el.innerHTML = h;
      var b = k && Array.prototype.filter.call(el.querySelectorAll("[data-rv]"), function (x) { return names.every(function (n, i) { return x.getAttribute(n) === k[i]; }); })[0]; if (b) b.focus({ preventScroll: true });
    }
    function render() {
      var body = document.getElementById("rvBody"), panel = document.getElementById("rvLgPanel"); if (!body) return;
      var today = dayKey(Date.now());
      var games = build(allRows()).filter(function (g) { return g.t > 0 && dayKey(g.t) === today; });
      var lgCount = {}, lgLabel = {};
      games.forEach(function (g) { lgCount[g.league] = (lgCount[g.league] || 0) + 1; lgLabel[g.league] = g.leagueLabel; });
      var lgs = Object.keys(lgCount).sort(function (a, b) { return String(lgLabel[a]).localeCompare(String(lgLabel[b])); });
      var sel = Array.isArray(S.leagues) ? S.leagues.slice() : []; /* a league you chose stays chosen on a day without its games */
      var useSel = sel.length > 0, selSet = new Set(sel), all = S.mode === "all";
      var shownGames = useSel ? games.filter(function (g) { return selSet.has(g.league); }) : games;
      var c = { win: 0, loss: 0, push: 0, pending: 0, void: 0 };
      shownGames.forEach(function (g) { (all ? g.picks : g.picks.slice(0, 1)).forEach(function (p) { var k = p.status === "live" ? "pending" : p.status; c[k] = (c[k] || 0) + 1; }); });
      var dec = c.win + c.loss, hit = dec ? Math.round(100 * c.win / dec) : null;
      var tag = ov.querySelector(".rv-tag"); if (tag) tag.classList.toggle("on", useSel);
      if (panel) {
        panel.style.top = ((ov.querySelector(".rv-head") || {}).offsetHeight || 52) + "px";
        panel.classList.toggle("open", !!S.filterOpen);
        put(panel, S.filterOpen ? '<div class="rv-lgtop"><span>Leagues today' + (useSel ? " · " + sel.length + " selected" : "") + '</span><button type="button" data-rv="fclose" aria-label="Close leagues">✕</button></div>' +
          (lgs.length ? '<div class="rv-grid"><button type="button" class="rv-chip' + (useSel ? "" : " on") + '" data-rv="all">All leagues (' + games.length + ")</button>" +
            lgs.map(function (k) { return '<button type="button" class="rv-chip' + (selSet.has(k) ? " on" : "") + '" data-rv="lg" data-lg="' + esc(encodeURIComponent(k)) + '">' + esc(lgLabel[k]) + " (" + lgCount[k] + ")</button>"; }).join("") + "</div>"
            : '<div class="rv-empty">No games today yet.</div>') : "");

      }
      var html = '<div class="rv-seg"><button type="button" data-rv="mode" data-m="main" class="' + (all ? "" : "on") + '">Main picks</button><button type="button" data-rv="mode" data-m="all" class="' + (all ? "on" : "") + '">All picks</button></div>';
      /* the first count that is seen is the right one, see TableView.asking */
      if (window.TableView && !TableView.sure()) { put(body, html + '<div class="rv-empty">' + TableView.READING + "</div>"); return; }
      html += '<div class="rv-cards"><div class="rv-card"><span>Won</span><b style="color:#1f7a3a">' + c.win + '</b></div><div class="rv-card"><span>Lost</span><b style="color:#b3261e">' + c.loss + '</b></div><div class="rv-card"><span>Pending</span><b>' + c.pending + "</b></div></div>";
      html += '<div class="rv-sub">Today, ' + esc(dayLabel(Date.now())) + " · " + (all ? "all picks" : "main picks") + ": " + (hit == null ? "none settled yet" : hit + "% won of " + dec + " settled") + (c.push ? " · " + c.push + " push" : "") + (c.void ? " · " + c.void + " void" : "") +
        " · " + shownGames.length + (shownGames.length === 1 ? " game" : " games") + (useSel ? " in " + (sel.length === 1 ? esc(lgLabel[sel[0]] || sel[0]) : sel.length + " leagues") : "") + "</div>";
      if (!shownGames.length) { put(body, html + '<div class="rv-empty">No tracked games today' + (useSel ? " in the selected leagues" : "") + ".</div>"); return; }
      html += "<table><thead><tr><th>Match</th><th>Pick</th><th>Actual result</th><th>Result</th></tr></thead><tbody>";
      shownGames.slice(0, S.shown).forEach(function (g, gi) {
        (all ? g.picks : g.picks.slice(0, 1)).forEach(function (p, i) {
          html += '<tr class="' + (i ? "rv-bk" : "rv-main") + '"><td>' + (i ? "Backup" : "#" + (gi + 1) + " " + esc(g.match) + (useSel && sel.length === 1 ? "" : '<span class="rv-lg">' + esc(g.leagueLabel) + "</span>")) + "</td><td>" + esc(p.pick) + (p.isLock ? ' <span class="lock">🔒</span>' : "") + "</td><td>" + esc(p.actual && !/^[—–-]+$/.test(String(p.actual).trim()) ? p.actual : "NaN") + "</td><td>" + badge(p.status) + "</td></tr>";
        });
      });
      html += "</tbody></table>";
      if (shownGames.length > S.shown) html += '<button type="button" class="rv-more" data-rv="more">Show more (' + (shownGames.length - S.shown) + (shownGames.length - S.shown === 1 ? " game" : " games") + " left)</button>";
      put(body, html);
    }
    function save() { try { localStorage.setItem(storeKey, JSON.stringify(S.leagues || [])); } catch (_e) {} }
    ov.addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-rv]") : null; if (!b) return;
      var act = b.getAttribute("data-rv");
      if (act === "close") return close();
      if (act === "ftoggle") S.filterOpen = !S.filterOpen;
      else if (act === "fclose") S.filterOpen = false;
      else if (act === "mode") { S.mode = b.getAttribute("data-m") === "all" ? "all" : "main"; S.shown = PAGE; try { localStorage.setItem(storeKey + "_mode", S.mode); } catch (_e) {} }
      else if (act === "all") { S.leagues = []; save(); S.shown = PAGE; }
      else if (act === "lg") { var k = decodeURIComponent(b.getAttribute("data-lg") || ""); var cur = new Set(S.leagues || []); if (cur.has(k)) cur.delete(k); else cur.add(k); S.leagues = Array.from(cur); save(); S.shown = PAGE; }
      else if (act === "more") S.shown += PAGE;
      render();
    });
    var timer = null;
    var from = null;
    function open() { if (!S.open) from = document.activeElement; S.open = true; S.shown = PAGE; ov.classList.add("open"); ov.setAttribute("aria-hidden", "false"); render(); var x = ov.querySelector("[data-rv=close]"); if (x) x.focus({ preventScroll: true }); if (!timer) timer = setInterval(function () { if (S.open && !document.hidden) render(); }, 10000); }
    function close() { if (S.open && from && from.focus) from.focus({ preventScroll: true }); from = null; S.open = false; S.filterOpen = false; ov.classList.remove("open"); ov.setAttribute("aria-hidden", "true"); if (timer) { clearInterval(timer); timer = null; } }
    window.__rvRepaint = function () { if (S.open) render(); };
    function addButton() {
      var host = document.querySelector(cfg.headSelector || "#trackerModal .tracker-head-actions");
      if (!host || document.getElementById("trackerResultsBtn")) return !!host;
      var btn = document.createElement("button");
      btn.type = "button"; btn.id = "trackerResultsBtn"; btn.className = "tracker-insights-btn"; btn.title = "Results by match (filter by league)"; btn.setAttribute("aria-label", "Results"); btn.textContent = "📊";
      btn.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); open(); });
      host.insertBefore(btn, host.firstChild);
      return true;
    }
    if (!addButton()) document.addEventListener("DOMContentLoaded", addButton);
    document.addEventListener("keydown", function (e) { if (S.open && e.key === "Escape") close(); });
    window.ResultsView = { open: open, close: close, render: render, _build: function () { return build(allRows()); } };
    return window.ResultsView;
  }
  window.installResultsView = install;
})();

(function () {
  "use strict";
  if (typeof window.installResultsView !== "function") return;
  /* Design: Results read "label : value". */
  var SHORT = { ft: "FT", h1: "1H", h2: "2H", q1: "Q1", q2: "Q2", q3: "Q3", q4: "Q4", hq: "Highest Q", lq: "Lowest Q" };
  function niceLeague(k) { var l = bbTrackerLeagueLabel(k); return l === k && /^[a-z0-9_]+$/.test(k) ? k.replace(/_/g, " ").toUpperCase() : l; }
  function margin(h, a, home, away) { var d = h - a; return (d === 0 ? "Level" : (d > 0 ? home : away) + " won by " + Math.abs(d)) + " : " + h + " - " + a; }
  function actualText(p, home, away) {
    var mk = String(p.marketKey || "").toLowerCase(), raw = p.actualScore;
    if (raw == null || raw === "" || !(raw = TableView.score(raw))) return "";
    if (MoreMarkets.has(mk)) return "Result : " + String(raw);
    var fs = typeof parseFinalScore === "function" ? parseFinalScore(String(raw)) : { home: NaN, away: NaN, total: NaN };
    if (mk === "winner" || mk === "handicap" || mk === "w_ou") {
      if (!Number.isFinite(fs.home) || !Number.isFinite(fs.away)) return String(raw);
      return margin(fs.home, fs.away, home, away) + (mk === "w_ou" ? " · Total : " + (fs.home + fs.away) : "");
    }
    var v = typeof actualForMarket === "function" ? actualForMarket(p) : NaN;
    if (!Number.isFinite(v)) return String(raw);
    var pre = /^h1_/.test(mk) ? "1H " : /^q1_/.test(mk) ? "Q1 " : "";
    if (/team_a$/.test(mk)) return pre + home + " : " + v;
    if (/team_b$/.test(mk)) return pre + away + " : " + v;
    return (SHORT[mk] || "Total") + " : " + v;
  }
  function pickText(p, home, away) {
    var mk = String(p.marketKey || "").toLowerCase(), line = p.lineAtPick != null ? p.lineAtPick : p.line;
    var raw = p.predictionText || p.pick || "";
    var t = MoreMarkets.has(mk) ? raw : /^(winner|handicap|w_ou)$/.test(mk) && typeof formatMarginPickForDisplay === "function"
      ? (mk === "handicap" ? bbTableText(p) : formatMarginPickForDisplay(raw, mk, home, away, line)) : formatTotalsPickWithLine(raw, mk, line);
    t = String(t || "").replace(/^TEAM A\b/i, home).replace(/^TEAM B\b/i, away);
    var mn = String(p.marketName || "").split("<")[0].trim();
    return (mn ? mn + " · " : "") + t;
  }
  function winPct(p) { var w = Number(p.winProbability), q = Number(p.pushProbability); if (p.winProbability == null || !Number.isFinite(w) || w < 0 || w > 1) return null; return Number.isFinite(q) && q >= 0 && q < 1 ? Math.min(1, w / (1 - q)) : w; }
  function rows() {
    var pool = typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : [];
    return pool.filter(function (p) {
      return p && p.nowOff !== true && (typeof isRetainedMarketKey !== "function" || isRetainedMarketKey(p.marketKey)) && !/^\s*(NO PLAY|NAN)?\s*$/i.test(String(p.predictionText || p.pick || ""));
    }).map(function (p) {
      var home = p.homeTeam && (p.homeTeam !== "—" && p.homeTeam !== "NaN") ? p.homeTeam : "A", away = p.awayTeam && (p.awayTeam !== "—" && p.awayTeam !== "NaN") ? p.awayTeam : "B";
      var st = String(p.resultStatus || "pending").toLowerCase();
      var lv = null; try { lv = st === "pending" && p.eventId && typeof g_liveGameStatus !== "undefined" && g_liveGameStatus ? g_liveGameStatus.get(p.eventId) : null; if (lv && typeof bbLiveNormalizeInfo === "function") lv = bbLiveNormalizeInfo(lv); } catch (_e) { lv = null; }
      var t = safeParseDate(p.eventDate) || safeParseDate(p.createdAt);
      var act = actualText(p, home, away);
      if (!act && lv) { var h = Number(lv.homeScore != null ? lv.homeScore : lv.home), a = Number(lv.awayScore != null ? lv.awayScore : lv.away); if (bbLiveTeamAIsAway(p)) { var h0 = h; h = a; a = h0; } act = Number.isFinite(h) && Number.isFinite(a) ? "Live : " + h + " - " + a : "Live"; }
      return {
        matchKey: String(p.eventId || (home + "|" + away + "|" + (Math.abs(Number(t) || 0) < 8e15 ? new Date(Number(t) || 0).toISOString().slice(0, 10) : ""))),
        t: t, league: String(p.league || ""), leagueLabel: p.league ? niceLeague(p.league) : "Other",
        match: home + " vs " + away, pick: pickText(p, home, away), actual: act,
        status: TableView.isVoid(p) ? "void" : /^(win|loss|push|void)$/.test(st) ? st : lv ? "live" : "pending",
        grade: p.confidenceGrade || p.confidence, edge: p.edgePct, isLock: !!(window.bbOnePick && window.bbOnePick.locked(p)), win: winPct(p)
      };
    });
  }
  window.installResultsView({ storageKey: "bb_results_leagues_v1", rows: rows });
})();
