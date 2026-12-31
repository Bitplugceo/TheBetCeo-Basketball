/* PART of new-worker.js. */
/* LOCKED INPUT srmFind: owner order, do not change. */
function srmFind(games, home, away, startMs) {
  var t = Number(startMs) / 1000, c = [], seen = {};
  (games || []).forEach(function (g) {
    if (!g || seen[g._id]) return; seen[g._id] = 1;
    var dt = Math.abs(Number(g._dt && g._dt.uts) - t);
    if (!(dt <= 3 * 3600)) return;
    var h = srmTeamScore(home, g.teams && g.teams.home, g.__w), a = srmTeamScore(away, g.teams && g.teams.away, g.__w);
    if (h >= 0.65 && a >= 0.65) c.push({ id: String(g._id), score: h + a - dt / 36000, h: h, a: a });
  });
  if (!c.length) return null;
  c.sort(function (x, y) { return y.score - x.score; });
  if (c.length > 1 && c[0].score - c[1].score < 0.3) return null;
  return c[0];
}
/* END LOCKED INPUT */


/* LOCKED INPUT srmFlatten: owner order, do not change. */
function srmFlatten(js) {
  var out = [];
  try {
    var list = function (x) { return Array.isArray(x) ? x.filter(function (y) { return y && typeof y === "object"; }) : []; }; /* a broken country, league or game is left out, the others stay */
    list(js.doc[0].data.sport.realcategories).forEach(function (c) { list(c.tournaments).forEach(function (t) { var w = /women|womens|femenin|feminin|ladies|\bw\b/i.test(String(t.name || "")); list(t.matches).forEach(function (m) { if (m.teams && m.teams.home && m.teams.away && m._id) { m.__w = w; out.push(m); } }); }); });
  } catch (_e) {}
  return out;
}
/* END LOCKED INPUT */

var SRID_PREFIX = "srid/v1/", SRID_DAY_TTL_MS = 3 * 3600e3, SRID_MEM = {};
/* LOCKED INPUT sridCompact: owner order, do not change. */
function sridCompact(js) {
  return srmFlatten(js).map(function (g) {
    const t = function (x) { x = x || {}; return { name: x.name || "", mediumname: x.mediumname || "", nickname: x.nickname || "", abbr: x.abbr || "" }; };
    return { _id: g._id, _dt: { uts: Number(g._dt && g._dt.uts) || 0 }, __w: !!g.__w, teams: { home: t(g.teams.home), away: t(g.teams.away) } };
  });
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridDay: owner order, do not change. */
async function sridDay(env, sport, date, maxAgeMs) {
  const key = sport + "-" + date, now = Date.now(), mem = SRID_MEM[key];
  const old = maxAgeMs > 0 ? maxAgeMs : SRID_DAY_TTL_MS;
  if (mem && now - mem.at < 10 * 60e3 && !(maxAgeMs > 0 && now - Number(mem.read || 0) >= old)) return mem.games;
  let stored = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(SRID_PREFIX + "day-" + key + ".json") : null; stored = o ? JSON.parse(await o.text()) : null; } catch (_e) { stored = null; }
  if (stored && Array.isArray(stored.games) && now - Number(stored.at || 0) < old) { SRID_MEM[key] = { at: now, read: Number(stored.at) || 0, games: stored.games }; return stored.games; }
  try {
    const r = await fetch(SB_SR_GISMO_BASE + "sport_matches/" + sport + "/" + date + "/1", { headers: { Accept: "application/json", Origin: "https://www.sportradar.com", Referer: "https://www.sportradar.com/", "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1" }, signal: AbortSignal.timeout(8000) });
    if (r.ok) {
      const games = sridCompact(await r.json());
      if (games.length) {
        try { await env.BRAIN_BUCKET.put(SRID_PREFIX + "day-" + key + ".json", JSON.stringify({ at: now, games: games }), { httpMetadata: { contentType: "application/json" } }); } catch (_p) {}
        SRID_MEM[key] = { at: now, read: now, games: games }; return games;
      }
    }
  } catch (_f) {}
  const g = stored && Array.isArray(stored.games) ? stored.games : [];
  SRID_MEM[key] = { at: now - 9 * 60e3, games: g };
  return g;
}
/* END LOCKED INPUT */
/* LOCKED INPUT sridResolve: owner order, do not change. */
async function sridResolve(env, sport, home, away, startMs, maxAgeMs) {
  startMs = Number(startMs);
  if (!(startMs > 0) || !home || !away) return null;
  const d = new Date(startMs), day = d.toISOString().slice(0, 10), dates = [day], h = d.getUTCHours();
  if (h < 3) dates.push(new Date(startMs - 86400e3).toISOString().slice(0, 10));
  if (h >= 21) dates.push(new Date(startMs + 86400e3).toISOString().slice(0, 10));
  let games = [];
  for (const dt of dates) games = games.concat(await sridDay(env, sport, dt, maxAgeMs));
  const r = srmFind(games, home, away, startMs);
  return r ? "sr:match:" + r.id : null;
}
/* END LOCKED INPUT */
var SRID_SPORT = "2";
