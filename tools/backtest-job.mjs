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

async function probe() {
  const s = await ask(SR + "unique_tournament_seasons/132"); say("Sportradar, seasons of tournament 132", s);
  const d = s.j && s.j.doc && s.j.doc[0], list = d && d.data && (Array.isArray(d.data) ? d.data : d.data.seasons || Object.values(d.data.season || {})) || [];
  if (d) console.log("  answer: " + shape(d, 2).slice(0, 900)); if (list.length) console.log("  first: " + JSON.stringify(list[0]).slice(0, 500) + " | last: " + JSON.stringify(list[list.length - 1]).slice(0, 500));
  if (s.j) for (const sid of ["146858", "135927"]) {
    const f = await ask(SR + "stats_season_fixtures2/" + sid); say("Sportradar, season " + sid, f);
    const x = f.j && f.j.doc && f.j.doc[0]; if (!x) continue;
    console.log("  answer: " + shape(x, 2).slice(0, 700)); const m = x.data && x.data.matches || []; const done = m.filter((g) => g.result && g.result.home != null);
    console.log("  games " + m.length + ", with a score " + done.length + ", with periods " + done.filter((g) => g.periods && Object.keys(g.periods).length > 1).length); if (done.length) console.log("  one game: " + JSON.stringify(done[0]).slice(0, 2600));
  }
  for (const [name, path] of [["men's college", "mens-college-basketball/scoreboard?dates=20260110&groups=50&limit=500"], ["women's college", "womens-college-basketball/scoreboard?dates=20260110&groups=50&limit=500"], ["NBA", "nba/scoreboard?dates=20260110&limit=100"], ["NBA, a month", "nba/scoreboard?dates=20260101-20260131&limit=1000"], ["WNBA, a month", "wnba/scoreboard?dates=20260601-20260630&limit=1000"]]) {
    const r = await ask(ESPN + path); say("ESPN, " + name, r); const ev = r.j && r.j.events || []; if (!ev.length) continue;
    const c = ev[0].competitions[0]; console.log("  games " + ev.length + ", with period scores " + ev.filter((e) => e.competitions[0].competitors.every((t) => (t.linescores || []).length > 1)).length + " | " + JSON.stringify({ id: ev[0].id, date: ev[0].date, season: ev[0].season, neutral: c.neutralSite, conf: c.conferenceCompetition, status: c.status && c.status.type && c.status.type.name, period: c.status && c.status.period, teams: c.competitors.map((t) => [t.homeAway, t.id, t.team && t.team.displayName, t.score, (t.linescores || []).map((l) => l.value)]) }).slice(0, 700));
  }
}
if (process.argv.includes("--probe")) await probe(); else console.log("Nothing to do: use --probe.");
