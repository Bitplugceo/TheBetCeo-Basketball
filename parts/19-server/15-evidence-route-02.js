/* PART of new-worker.js. */
var SB_SRGET_TTL_MS = 18e5;
var SB_SRGET_HISTORY_TTL_MS = 3e5;
var SB_SRGET_KEY_PREFIX = "srget/v1/";
var SB_SRGET_PREFIXES = ["stats_team_lastx/", "stats_team_versus/", "stats_season_fixtures2/", "unique_tournament_seasons/"];
function sbSrGetCacheKey(targetUrl) {
  try {
    const u = new URL(String(targetUrl || ""));
    if (u.hostname !== "stats.fn.sportradar.com") return null;
    const m = u.pathname.match(/gismo\/(.+)$/);
    if (!m) return null;
    const p = m[1];
    for (let i = 0; i < SB_SRGET_PREFIXES.length; i++) {
      if (p.indexOf(SB_SRGET_PREFIXES[i]) === 0) {
        const _hist = SB_SRGET_PREFIXES[i] === "stats_team_lastx/" || SB_SRGET_PREFIXES[i] === "stats_team_versus/";
        const usual = u.pathname === "/sportradar/en/Etc:UTC/gismo/" + p && !u.search;
        return { key: SB_SRGET_KEY_PREFIX + (usual ? "" : "q" + u.pathname.slice(0, -p.length)) + p + u.search, ttl: SB_SRGET_PREFIXES[i] === "stats_season_fixtures2/" ? 6e4 : _hist ? SB_SRGET_HISTORY_TTL_MS : SB_SRGET_TTL_MS };
      }
    }
    return null;
  } catch (_e) { return null; }
}
__name(sbSrGetCacheKey, "sbSrGetCacheKey");

/* LOCKED INPUT getAllowedProxyConfig: owner order, do not change. */
function getAllowedProxyConfig(targetUrl) {
  let parsed;
  try {
    parsed = new URL(targetUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:")
    return null;
  const host = parsed.hostname.toLowerCase();
  if (host === "sofascore.com" || host.endsWith(".sofascore.com")) return null;
  if (host === "espn.com" || host.endsWith(".espn.com")) {
    return {
      origin: "https://www.espn.com",
      referer: "https://www.espn.com/",
      cookie: ""
    };
  }
  if (host === "api.kbl.or.kr") {
    return {
      origin: "https://www.kbl.or.kr",
      referer: "https://www.kbl.or.kr/",
      cookie: ""
    };
  }
  if (host === "feeds.incrowdsports.com" || host === "api-live.euroleague.net" || host === "live.euroleague.net") {
    return {
      origin: "https://www.euroleaguebasketball.net",
      referer: "https://www.euroleaguebasketball.net/",
      cookie: ""
    };
  }
if (host === "stats.fn.sportradar.com") {
    return {
      origin: "https://www.sportradar.com",
      referer: "https://www.sportradar.com/",
      cookie: ""
    };
  }
  if (host === "ncaa-api.henrygd.me") {
    return {
      origin: "https://ncaa-api.henrygd.me",
      referer: "https://ncaa-api.henrygd.me/",
      cookie: ""
    };
  }
  return null;
}
/* END LOCKED INPUT */
__name(getAllowedProxyConfig, "getAllowedProxyConfig");

var LEARN_V1_PREFIX = "learn/";
var LEARN_BATCH_ID_RE = /^[A-Za-z0-9][A-Za-z0-9|_.:-]{0,127}$/;
var LEARN_META_MAX_BYTES = 512 * 1024;
var LEARN_POST_MAX_ROWS = 200;
var LEARN_POST_MAX_BYTES = 1536 * 1024;
var LEARN_LIST_MAX = 5000;
var LEARN_ALL_MAX = 3000;
var LEARN_IDS_MAX = 40;
var LEARN_RAW_IDS_MAX = 100;
function learnJson(data, status = 200) {
  return jsonResponse(data, status, TRACKER_NO_STORE_HEADERS);
}
__name(learnJson, "learnJson");

