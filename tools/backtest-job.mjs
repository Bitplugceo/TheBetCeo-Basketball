/* Design: Backtest on past seasons (being built). For now it only looks at what the two sources answer to this machine. It stores nothing.
   node tools/backtest-job.mjs --probe */
const SR = "https://stats.fn.sportradar.com/sportradar/en/Etc:UTC/gismo/", ESPN = "https://site.api.espn.com/apis/site/v2/sports/basketball/";
const shape = (v, deep) => (Array.isArray(v) ? "[" + v.length + (v.length && deep > 0 ? " x " + shape(v[0], deep - 1) : "") + "]" : v && typeof v === "object" ? (deep > 0 ? "{" + Object.keys(v).slice(0, 60).map((k) => k + ":" + shape(v[k], deep - 1)).join(",") + "}" : "{" + Object.keys(v).length + "}") : JSON.stringify(v));
async function ask(url) {
  const at = Date.now();
  try { const r = await fetch(url, { signal: AbortSignal.timeout(30000) }), t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (_e) { j = null; } return { status: r.status, bytes: t.length, ms: Date.now() - at, j, t }; }
  catch (e) { return { status: 0, bytes: 0, ms: Date.now() - at, j: null, t: String(e && e.message || e) }; }
}
const say = (name, r) => console.log(name + ": HTTP " + r.status + ", " + r.bytes + " bytes, " + r.ms + " ms" + (r.j ? "" : " | " + r.t.replace(/\s+/g, " ").slice(0, 200)));

const doc = (r) => r.j && r.j.doc && r.j.doc[0] && r.j.doc[0].event !== "exception" ? r.j.doc[0].data : null;
async function probe() {
  /* do two teams' earlier meetings, or one team's last games, name the older seasons of their league? */
  for (const [name, sid] of [["NBA", 142074], ["NCAA", 143502], ["Italy Serie A", 144998], ["Argentina", 146858], ["WNBA", 135953]]) {
    const f = await ask(SR + "stats_season_fixtures2/" + sid), d = doc(f), g = d && d.matches && d.matches.find((m) => m.periods && m.periods.p1); if (!g) { say(name, f); continue; }
    const h = g.teams.home.uid, a = g.teams.away.uid; console.log(name + ": " + g.teams.home.name + " (" + h + ") - " + g.teams.away.name + " (" + a + ")");
    for (const path of ["stats_team_versus/" + h + "/" + a, "stats_team_lastx/" + h + "/200", "stats_season_meta/" + sid, "stats_uniquetournament_seasons/" + d._utid, "unique_tournament_seasons/" + d._utid]) {
      const r = await ask(SR + path), x = doc(r), m = x && (x.matches || []), by = {}; say("  " + path, r); if (!x) { console.log("    " + (r.t || "").slice(0, 160)); continue; }
      (Array.isArray(m) ? m : Object.values(m)).forEach((y) => { const k = y._utid + "/" + y._seasonid; by[k] = by[k] || { n: 0, first: 1e12, last: 0, q: 0 }; by[k].n++; const u = y.time && y.time.uts || y._dt && y._dt.uts || 0; by[k].first = Math.min(by[k].first, u); by[k].last = Math.max(by[k].last, u); if (y.periods && y.periods.p1) by[k].q++; });
      console.log("    keys " + Object.keys(x).join(",").slice(0, 300)); const l = Object.entries(by).sort((p, q) => q[1].last - p[1].last); if (l.length) console.log("    seasons " + l.length + ": " + l.slice(0, 24).map(([k, v]) => k + " " + new Date(v.first * 1000).toISOString().slice(0, 7) + ".." + new Date(v.last * 1000).toISOString().slice(0, 7) + " " + v.n + "g " + v.q + "q").join(" | "));
    }
  }
}
if (process.argv.includes("--probe")) await probe(); else console.log("Nothing to do: use --probe.");
