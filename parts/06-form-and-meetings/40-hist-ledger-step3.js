/* PART of index.html. */



(function (root) {
  "use strict";
  /* the name of stored data: it holds the last 5 games (MAX_WINDOW), not 20; a new name would lose what is saved */
  var LS_KEY = "BB_LAST20_V1";
  var MAX_WINDOW = 5, MAX_TEAMS = 60;
  var SCHEMA = "bb-last20-v1";

  function emptyState() { return { schema: SCHEMA, teams: {} }; }

  var state = (function load() {
    try {
      var raw = root.localStorage ? root.localStorage.getItem(LS_KEY) : null;
      var s = raw ? JSON.parse(raw) : null;
      if (s && typeof s === "object" && s.schema === SCHEMA && s.teams && typeof s.teams === "object" && !Array.isArray(s.teams)) {
        Object.keys(s.teams).forEach(function (k) { if (!Array.isArray(s.teams[k])) delete s.teams[k]; else s.teams[k] = s.teams[k].slice(0, MAX_WINDOW).filter(function (g) { return g && typeof g === "object" && typeof g.id === "string" && [g.homeScore, g.awayScore, g.playedAt].every(function (v) { return typeof v === "number" && isFinite(v); }) && [g.homeScore, g.awayScore].every(function (v) { return Number.isSafeInteger(v) && v > 0; }) && g.playedAt >= 631152000000; }); });
        if (!s.at || typeof s.at !== "object" || Array.isArray(s.at)) s.at = {};
        return s;
      }
    } catch (e) { }
    return emptyState();
  })();

  function persist() {
    try { root.localStorage.setItem(LS_KEY, JSON.stringify(state)); return true; }
    catch (e) { return false; }
  }

  function slotKey(leagueKey, teamId) {
    var part = function (v) { return String(v || "").replace(/[%|]/g, encodeURIComponent); };
    return part(leagueKey) + "|" + part(teamId);
  }

  function isFiniteMs(t) { return typeof t === "number" && isFinite(t); }

  function normalizeGame(g) {
    if (!g || typeof g !== "object") return null;
    var id = g.id != null ? String(g.id) : "";
    if (!id) return null;
    var score = function (v) { return typeof v === "number" || typeof v === "string" && v.trim() !== "" ? Number(v) : NaN; }, hs = score(g.homeScore), as = score(g.awayScore);
        if (!Number.isSafeInteger(hs) || !Number.isSafeInteger(as) || hs < 0 || as < 0) return null;
        if (hs === 0 || as === 0) return null;
        if (!isFiniteMs(g.completedAt) || g.completedAt < 631152000000) return null;
    var playedAt = isFiniteMs(g.completedAt) ? g.completedAt : (isFiniteMs(g.scheduledAt) ? g.scheduledAt : null);
    if (!isFiniteMs(playedAt)) return null;
    if (isFiniteMs(g.completedAt) && g.completedAt > Date.now() + 60000) return null;
    if (!isFiniteMs(g.completedAt) && playedAt > Date.now() + 60000) return null;
    return {
      id: id,
      playedAt: playedAt,
      completedAtKnown: isFiniteMs(g.completedAt),
      homeAway: g.homeAway === "home" ? "home" : (g.homeAway === "away" ? "away" : "neutral"),
      homeScore: hs,
      awayScore: as,
      opponent: String(g.opponent || ""),
      leagueKey: String(g.leagueKey || ""),
      seasonId: g.seasonId != null ? String(g.seasonId) : null,
      provider: String(g.provider || ""),
      verified: g.verified === true
    };
  }

  function playedMsOf(g) { return isFiniteMs(g.playedAt) ? g.playedAt : (isFiniteMs(g.completedAt) ? g.completedAt : g.scheduledAt); }

  function slot(leagueKey, teamId) {
    var k = slotKey(leagueKey, teamId);
    if (!Array.isArray(state.teams[k])) state.teams[k] = [];
        return state.teams[k];
  }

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

(function (root) {
  "use strict";
  function installStyle(doc) {
    if (doc.getElementById("bbInputScrollStyle")) return;
    var st = doc.createElement("style");
    st.id = "bbInputScrollStyle";
    st.textContent = "/* Director order 2026-12-12: no zoom on double-tap; pinch zoom stays available. */" +
      "* { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }";
    (doc.head || doc.documentElement).appendChild(st);
  }
  if (typeof root.document !== "undefined" && root.document.addEventListener) {
    installStyle(root.document);
  }
})(typeof window !== "undefined" ? window : globalThis);
