/* PART of index.html. */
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

