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

