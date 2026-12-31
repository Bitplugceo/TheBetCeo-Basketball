/* PART of index.html. */
  function recordGames(leagueKey, teamId, games) {
    if (!leagueKey || teamId == null || String(teamId) === "" || !Array.isArray(games)) {
      return { ok: false, error: "invalid_arguments", added: 0, updated: 0, size: 0 };
    }
    var arr = slot(leagueKey, teamId);
    var byId = Object.create(null);
    arr.forEach(function (g) { byId[g.id] = g; });
    var added = 0, updated = 0, considered = 0;
    games.forEach(function (raw) {
      considered++;
      var g = normalizeGame(raw);
      if (!g) return;
      var prev = byId[g.id];
      if (!prev) { arr.push(g); byId[g.id] = g; added++; return; }
      if (!prev.completedAtKnown && g.completedAtKnown) {
        prev.playedAt = g.playedAt; prev.completedAtKnown = true;
        prev.homeScore = g.homeScore; prev.awayScore = g.awayScore;
        prev.homeAway = g.homeAway; prev.opponent = g.opponent;
        prev.provider = g.provider || prev.provider;
        if (g.seasonId) prev.seasonId = g.seasonId;
        prev.verified = g.verified || prev.verified;
        updated++;
      } else if (g.verified && !prev.verified) {
        prev.verified = true; updated++;
          if (g.completedAtKnown) { ["playedAt", "homeScore", "awayScore", "homeAway", "opponent", "seasonId"].forEach(function (k) { if (g[k] != null && g[k] !== "") prev[k] = g[k]; }); prev.provider = g.provider || prev.provider; }
              } else if (g.completedAtKnown && (g.verified || !prev.verified) && ["playedAt", "homeScore", "awayScore", "homeAway", "opponent"].some(function (k) { return prev[k] !== g[k]; })) {
                ["playedAt", "homeScore", "awayScore", "homeAway", "opponent"].forEach(function (k) { prev[k] = g[k]; }); prev.provider = g.provider || prev.provider; updated++;
              }
    });
    arr.sort(function (a, b) { return playedMsOf(b) - playedMsOf(a); });
    if (arr.length > MAX_WINDOW) arr.length = MAX_WINDOW;
    /* Design: The games were read from their source a moment ago and stand here. Whether the phone could also store them says nothing about them, so a full phone
       never blocks a pick. Only the teams looked at last are stored. */
    state.at = state.at || {}; state.at[slotKey(leagueKey, teamId)] = Date.now();
    var names = Object.keys(state.teams); if (names.length > MAX_TEAMS) names.sort(function (a, b) { return (state.at[b] || 0) - (state.at[a] || 0); }).slice(MAX_TEAMS).forEach(function (k) { delete state.teams[k]; delete state.at[k]; });
    var saved = persist();
    return { ok: true, saved: saved, considered: considered, added: added, updated: updated, size: arr.length, dropped: 0 };
  }

  function getWindow(leagueKey, teamId) {
    var arr = state.teams[slotKey(leagueKey, teamId)];
    return Array.isArray(arr) ? arr.slice(0, MAX_WINDOW) : [];
  }


  
  
  
  
  var api = {
    constants: { MAX_WINDOW: MAX_WINDOW, SCHEMA: SCHEMA, LS_KEY: LS_KEY },
    recordGames: recordGames,
    getWindow: getWindow,
    _state: function () { return state; },
    _persist: persist
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.BBLast5 = api;
})(typeof window !== "undefined" ? window : globalThis);

(function (root) {
  "use strict";
  var REQUIRED = 5;
  function updateLabels() {
    var doc = root.document; if (!doc || !doc.querySelectorAll) return 0;
    var nodes = doc.querySelectorAll(".last5-label-note[data-count-for]"), updated = 0;
    for (var i = 0; i < nodes.length; i++) {
      var span = nodes[i], input = doc.getElementById(span.getAttribute("data-count-for"));
      if (!input) continue;
      var r = parseGames(input.id), n = Array.isArray(r) ? r.length : 0, bad = r && r.err;
      var req = parseInt(span.getAttribute("data-required"), 10) || REQUIRED;
      var h2hNote = span.getAttribute("data-h2h") === "1";
      var label = bad ? r.err : h2hNote ? (n >= 2 ? n + "/" + req + " USED" : n + " (needs 2+)") : n >= req ? (n + "/" + req + " VERIFIED") : (n + "/" + req + " INCOMPLETE");
      /* Design: a box says how many games of this season there are, and never calls older games or a gap in the last five verified. */
      if (!bad && !h2hNote && root.GamesUsed && typeof bbL5State === "function") { var own = /^([ab])(?:FT|1H|2H|Q[1-4])(?:Scored|Allowed)(Home|Away)?$/.exec(input.id), st = own ? bbL5State(own[1].toUpperCase()) : null; if (st) label = (own[2] ? n && n < req && st.seasonId ? n + "/" + req + " THIS SEASON" : "" : root.GamesUsed.count({ n: n, need: req, season: st.season, whole: st.whole })) || label; }
      var short = !bad && !h2hNote && n > 0 && n < req && / INCOMPLETE$/.test(label);
      if (span.textContent !== label) {
        if (short) {
          span.innerHTML = '<span class="l5-count-short">' + n + '</span>/' + req + ' INCOMPLETE';
        } else {
          span.textContent = label;
        }
        updated++;
      }
    }
    return updated;
  }
  function updateAll() { try { updateLabels(); } catch (_e1) {} }
  root.bbUpdateSampleCountLabels = updateLabels;
  if (typeof root.document !== "undefined" && root.document.addEventListener) {
    root.document.addEventListener("input", function () { updateAll(); }, true);
    root.document.addEventListener("change", function () { updateAll(); }, true);
    var _lbN = 0;
    setInterval(function () { if (!root.document.hidden && (_lbN++ % 10 === 0 || Date.now() - (Number(root.__bbLastInteract) || 0) < 18e4)) updateAll(); }, 1500);
  }
})(typeof window !== "undefined" ? window : globalThis);

