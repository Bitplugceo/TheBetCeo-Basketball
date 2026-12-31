/* PART of index.html. */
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

