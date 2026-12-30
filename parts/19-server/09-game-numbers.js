/* PART of new-worker.js. */
/* Design: one file, written every hour by tools/games-job.mjs: the full name and the team number of every team, and for every game the number it has at Sportradar
   (the number the three bookmakers use too) and at ESPN. A game that was saved under an older number of its own is found by that number.
   { teams: { key: [name, "e17" (ESPN's team number) or "s3421" (Sportradar's)] }, games: { number: [Sportradar, ESPN] }, comps: { key: [Sportradar's competition, ESPN's league, country, name] } } */
var BB_NAMES_KEY = "bb-names/v1/names.json", BB_NAMES_MEM = null, BB_NAMES_TTL_MS = 10 * 60e3;
async function bbNamesLoad(env) {
  const now = Date.now();
  if (BB_NAMES_MEM && now - BB_NAMES_MEM.loadedAt < BB_NAMES_TTL_MS) return BB_NAMES_MEM;
  let js = null;
  try { const o = env && env.BRAIN_BUCKET ? await env.BRAIN_BUCKET.get(BB_NAMES_KEY) : null; js = o ? JSON.parse(await o.text()) : null; } catch (_e) { js = null; }
  if (!js || typeof js !== "object" || Array.isArray(js)) js = null;
  const last = BB_NAMES_MEM, part = function (k) { return js && js[k] && typeof js[k] === "object" ? js[k] : last ? last[k] : {}; }, names = {};
  const teams = part("teams"); for (const k of Object.keys(teams)) if (teams[k] && teams[k][0]) names[k] = String(teams[k][0]);
  BB_NAMES_MEM = { loadedAt: js ? now : now - BB_NAMES_TTL_MS + 60e3, at: js ? Number(js.at) || 0 : BB_NAMES_MEM ? BB_NAMES_MEM.at : 0, teams: teams, names: names, games: part("games"), comps: part("comps") };
  return BB_NAMES_MEM;
}
/* Design: the numbers of one game: asked with an older number or with Sportradar's own. */
function bbRealIds(N, id) {
  const n = String(id || ""), g = N && N.games[n];
  if (g) return { sr: String(g[0] || ""), espn: String(g[1] || "") };
  if (N && !N.bySr) { N.bySr = {}; for (const k of Object.keys(N.games)) if (N.games[k] && N.games[k][0]) N.bySr[String(N.games[k][0])] = k; }
  const k = N && N.bySr[n];
  return k ? { sr: n, espn: String(N.games[k][1] || "") } : null;
}
