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
  const now = Date.now(), seasons = new Map();
  for (const back of [1, 30, 90, 180, 300, 365, 540, 730, 1100, 1460]) {
    const day = new Date(now - back * 864e5).toISOString().slice(0, 10), r = await ask(SR + "sport_matches/2/" + day + "/1"); say("Day " + day, r);
    const d = r.j && r.j.doc && r.j.doc[0] && r.j.doc[0].data, cats = d && d.sport && d.sport.realcategories || []; let n = 0, score = 0, per = 0, leagues = 0;
    for (const c of cats) for (const t of c.tournaments || []) { leagues++; for (const m of t.matches || []) { n++; if (m.result && m.result.home != null) score++; if (m.periods && m.periods.p1) per++; const sid = t.seasonid != null ? t.seasonid : m._seasonid; if (sid) seasons.set(String(sid), [t._utid, c.name, t.name, day]); } }
    console.log("  leagues " + leagues + ", games " + n + ", with a score " + score + ", with periods " + per);
  }
  console.log("Seasons seen: " + seasons.size);
  const pick = [...seasons].filter(([, x]) => /NBA|NCAA|Euroleague|Liga Endesa|WNBA|BNXT|Serie A/i.test(x[2])).slice(0, 14);
  for (const [sid, x] of pick) { const f = await ask(SR + "stats_season_fixtures2/" + sid), y = f.j && f.j.doc && f.j.doc[0] && f.j.doc[0].data, m = y && y.matches || []; console.log("  season " + sid + " " + JSON.stringify(x) + ": HTTP " + f.status + ", " + f.bytes + " bytes, " + (y && y.name) + ", " + (y && y._pages || f.j && f.j.doc && f.j.doc[0]._pages) + " page(s), games " + m.length + ", with periods " + m.filter((g) => g.periods && g.periods.p1).length + (m[0] ? ", periods per game " + m[0].numberofperiods + ", first start " + new Date(m[0].time.uts * 1000).toISOString() : "")); }
}
if (process.argv.includes("--probe")) await probe(); else console.log("Nothing to do: use --probe.");
