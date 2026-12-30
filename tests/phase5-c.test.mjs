/* Phase 5 batch C: audit Issues 280-296. Made-up data only; real code extracted from index.html / new-worker.js where feasible, source checks where the function needs the whole page. */
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const worker = fs.readFileSync(new URL("../new-worker.js", import.meta.url), "utf8");
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error("not found: " + a); return s.slice(i, j); };

/* a newer ready file arriving during a join is joined too */
{
  const code = between(html, "var joining = null;", "/* the learner's sync waits");
  const merged = [];
  const st = { rows: [{ id: "1" }, { id: "2" }], error: null };
  const window = {
    __bbALBridge: { init: async () => {}, invalidate: () => {}, deletedIds: () => new Set() },
    __bbALState: { batches: [] },
    BBAutoParlay: { ready: { merge: (rows) => { merged.push(rows.map((r) => r.id).join(",")); return rows.length; } } },
    bbAutoPicks: { importAuto: async () => { await new Promise((r) => setTimeout(r, 30)); } },
  };
  const deleted = () => new Set(); let extraMemo = null;
  const join = eval(code + "\njoin;");
  const first = join();
  await new Promise((r) => setTimeout(r, 5));
  st.rows = [{ id: "1" }, { id: "2" }, { id: "3" }]; /* newer file during the slow save */
  const n = await first;
  ok("newer file joined after the running join", merged.join("|") === "1,2|1,2,3" && n === 5, [merged, n]);
  const again = await join();
  ok("nothing newer: no extra join", merged.length === 3 && again === 3, [merged, again]);
}

/* one minute of play in both pull limits */
ok("specials limit has play", html.includes("st.file && Date.now() - st.at >= 0 && Date.now() - st.at < EVERY - 6e4 ||"));
ok("settings limit has play", html.includes("Date.now() - st.fetchedAtMs < PULL_EVERY_MS - 6e4"));
{
  const EVERY = 20 * 6e4; let at = 700, reads = [0];
  for (let tick = EVERY; tick <= 3 * 36e5; tick += EVERY) if (!(tick - at < EVERY - 6e4)) { reads.push(tick / 6e4); at = tick + 700; }
  ok("read every 20 minutes despite 0.7s answer", reads.join() === "0,20,40,60,80,100,120,140,160,180", reads);
}

/* league spelling matches the stored game */
{
  const factLeague = eval(between(html, "function factLeague(v) {", "\nlet FB = null;") + "\nfactLeague;");
  ok("spaces and underscore spell the same league", factLeague("Korea KBL") === "korea_kbl" && factLeague("korea_kbl") === "korea_kbl" && factLeague("Republic of Korea KBL Cup") === factLeague("republic_of_korea_kbl_cup"));
  ok("memory settle uses factLeague", html.includes('const glg = factLeague(b0.league || e.league || "?");'));
}

/* labs only use games over when the prediction was saved */
ok("policy lab ctx time capped at cap-3.5h (words of the code only)", html.includes("t: Math.min(r.t, r.cap - 3.5 * MS_H),") && html.includes("fixtureUt(idA, idB, Math.min(r.t, r.cap - 3.5 * MS_H) - 1, r.competitionId)"));
ok("core lab cutoff capped at cap-3.5h (words of the code only)", html.includes("Math.min(evMs, capMs - 3.5 * MS_H)"));
{
  const cap = 1e12, H = 36e5, g = (at, an, a, b) => ({ t: cap - at * H, hn: "alpha", an, lg: "nba", h: a, a: b }), games = [g(3.51, "x", 100, 1), g(30, "x", 101, 2), g(60, "x", 102, 3), g(3.49, "x", 999, 9), g(-5, "x", 998, 9)].concat([g(4, "", 110, 1), g(31, "", 111, 2), g(61, "", 112, 3), g(1, "", 997, 9)].map((v) => ({ ...v, hn: "beta", an: "y" })));
  const run = new Function("MS_H", "bbOmegaNormTeamName", "bbOmegaQxSeriesIndex", "bbOmegaQxPeriodPts", between(html, "function bbOmegaQxSeriesFor(b, mk) {", "\nfunction extractSeries(b, mk, m) {") + "\nreturn bbOmegaQxSeriesFor;")(H, (v) => String(v).toLowerCase(), () => ({ games }), (e, s) => e[s]);
  const r = run({ eventDateMs: cap + 24 * H, capturedAtMs: cap, teamAName: "Alpha", teamBName: "Beta", league: "nba" }, "ft");
  ok("a game started 3h29 before the prediction is not known, one of 3h31 is", !!r && r.aS.join() === "100,101,102" && r.bS.join() === "110,111,112", r);
}

/* markets of one game count as one game in the CI */
{
  const code = between(html, "/* the markets of one game win and lose together", "const ab = {");
  const rows = Array.from({ length: 6 }, (_, i) => ({ competitionId: "9", b: { eventKey: "g" + Math.floor(i / 3) } }));
  const hold = { diffs: [1, 1, 1, -1, -1, -1] }, cut = 0;
  const bootCI = (vals) => vals, S = { lab: {} }, bbOmegaLookAlpha = () => 0.05;
  const ci = eval(code + "\nci;");
  ok("diffs summed per game before CI", JSON.stringify(ci) === "[3,-3]", ci);
}

/* true text */
ok("lab text says not used", html.includes('"); not used, tested again with new results."') && !html.includes("running in shadow and recording live"));
ok("both missing-line texts name the bookmaker", (html.match(/No bookmaker line loaded for this game/g) || []).length === 2 && !html.includes("No SportyBet line loaded"));
ok("learner groups it as LINE_MISSING", /no bookmaker/.test(html) && /LINE_MISSING/.test(html));
ok("Edge Lab names w_ou", /handicap: "Handicap",\nw_ou: "Winner & Total"/.test(html));
ok("settle log contradiction gone", !html.includes("No prediction evidence was deleted") && html.includes('unresolved market record(s) for retry/review." + missTxt'));

/* tuner counter comes down after a clean-up */
ok("clamp present", html.includes("if (S.tunerAuto.lastSettled > settled) S.tunerAuto.lastSettled = settled;"));
{
  let last = 90; const runs = [];
  for (const settled of [15, 34, 35]) { if (last > settled) last = settled; if (settled - last >= 20) { runs.push(settled); last = settled; } }
  ok("runs at 35 after 90 -> 15 clean-up, not 110", runs.join() === "35", runs);
}

/* dead settle function gone everywhere in page and worker */
ok("bbALSettleNow deleted", !html.includes("bbAL" + "SettleNow") && !worker.includes("bbAL" + "SettleNow"));

/* server repair compares omegaCtx.series, full-game markets only */
{
  const markets = eval(between(worker, "var SB_REPAIR_MARKETS", "\n").replace("var SB_REPAIR_MARKETS =", "") );
  ok("no first-half markets repaired", JSON.stringify(markets) === '["ft","team_a","team_b","winner","handicap"]', markets);
  const sbRepDelta = eval(between(worker, "function sbRepDelta", "__name(sbRepDelta") + "\nsbRepDelta;");
  ok("delta of identical series is 0", sbRepDelta([80, 90, 100, 110, 120], [80, 90, 100, 110, 120]) === 0);
  ok("delta of +4 series is 4", sbRepDelta([84, 94, 104, 114, 124], [80, 90, 100, 110, 120]) === 4);
  ok("fewer than 3 stored scores: no comparison", sbRepDelta([80, 90], [80, 90, 100]) === null && sbRepDelta(null, [80, 90, 100]) === null);
  ok("batch reads omegaCtx.series", worker.includes("batch.omegaCtx.series[mk]") && worker.includes('path: "omegaCtx.series." + mk') && !worker.includes("sbRepHarvest"));
}

/* manifest list fixed even when a chunk needs no writing */
ok("non-dirty chunk reconciles manifest", worker.includes("an earlier try wrote this part but not the list") && worker.includes("listed.b !== text.length") && worker.includes("metaChanged = true;"));

/* stale empty scope list cannot leak picks after records load */
ok("scope refresh guard present", html.includes("var had = parseInt(scopeCache.sig, 10) || 0, has = parseInt(sig, 10) || 0;") && html.includes("had * 10 >= has * 9"));
{
  const asyncOk = (had, has) => had * 10 >= has * 9;
  ok("empty -> 4040 records recomputes at once; one new result stays async", !asyncOk(0, 4040) && asyncOk(4040, 4041) && asyncOk(100, 111) && !asyncOk(100, 112));
}

/* strengthened tests are in place */
{
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");
  ok("learner checks", read("./bb-learner-repair.test.mjs").includes("surely better, but by less than the practical minimum") && read("./bb-learner-repair.test.mjs").includes("e1.test.alpha === 0.030396"));
  ok("money checks", read("./bb-money.test.mjs").includes("the uncertainty counts games, not picks"));
  ok("ready check", read("./bb-page-ready.test.mjs").includes('"pending,loss"'));
  ok("backup checks", read("./bb-page-backup.test.mjs").includes("the other saved data is back"));
  ok("specials checks", read("./bb-page-specials.test.mjs").includes("a game that has started is not shown"));
  ok("ten-meetings checks", read("./bb-page-ten-meetings.test.mjs").includes("an eleventh meeting of 2024 does not count"));
  ok("page self-tests checks", read("./page-self-tests.js").includes("corrected one wins in either merge order") && read("./page-self-tests.js").includes('overUp.firstSeenLine === 220'));
  ok("ready test waits for the tag", read("./bb-page-ready.test.mjs").includes("await wait(s, (tag) => window.bbReady.state.tag === tag, hist[2])"));
}

/* old lineMemory store removed both sides (g_engineLineMemory stays) */
ok("page carries no lineMemory field", !/lineMemory\s*:/.test(html) && !html.includes("/linememory") && !html.includes("lmRev") && !html.includes("cache.lm"));
ok("worker carries no lineMemory field", !worker.includes("lineMemory") && !worker.includes("lmRev"));
ok("real line memory untouched", html.includes("g_engineLineMemory"));

console.log((fail ? "FAIL" : "PASS") + " phase5-c: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
