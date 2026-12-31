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

