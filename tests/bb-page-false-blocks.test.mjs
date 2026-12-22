/* Browser regression: three checks that said "not sure" although everything was there (22 Dec): the EuroLeague and EuroCup feeds carry no competition number, so every pick of
   these leagues was NO PLAY since 12 Dec, their quarter markets found no finished game, and a complete list of earlier meetings counted as incomplete when a team had
   played few games this season. What really is missing or mixed up still blocks. Synthetic data only. */
import { createRequire } from "module"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), file = "file://" + path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 600))); } };
const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(), errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.addInitScript(() => { try { localStorage.setItem("BB_LOCK_TOKEN_V2", JSON.stringify({ token: "t".repeat(64), exp: Date.now() + 36e5 })); } catch (_e) {} });
await page.route("**/*", (r) => (r.request().url().startsWith("file:") ? r.continue() : r.request().url().includes("/lock/v1/") ? r.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true,"locked":false}' }) : r.abort()));
await page.goto(file); await page.waitForFunction(() => typeof bbApplyL10CompletenessGate === "function" && typeof srLoadGamesForStats === "function" && window.BBLast10, { timeout: 60000 });

/* 1. the last ten games of the two European leagues */
const gate = await page.evaluate(() => {
  const out = {}, ls = document.getElementById("leagueSelect"), v = Array.from({ length: 10 }, (_, k) => 70 + k).join(",");
  ["a", "b"].forEach((s) => ["FTScored", "FTAllowed", "1HScored", "1HAllowed", "2HScored", "2HAllowed", "Q1Scored", "Q1Allowed", "Q2Scored", "Q2Allowed", "Q3Scored", "Q3Allowed", "Q4Scored", "Q4Allowed"].forEach((f) => { const el = document.getElementById(s + f); if (el) el.value = v; }));
  const rows = (t, o) => Array.from({ length: 10 }, (_, k) => Object.assign({ id: t + k, competitionId: "", feedScopeVerified: true, feedScopeKey: "incrowd-euro:E" }, typeof o === "function" ? o(k) : o));
  const result = (t) => ({ ok: true, ftCount: 10, h1Count: 10, qCount: 10, seasonResolution: "feed", store: { size: 10 }, strict: { status: "CURRENT_SEASON_ONLY", seasonId: "E2026", window: Array.from({ length: 10 }, (_, k) => ({ eventId: t + k })) } });
  const run = (league, o) => { if (!Array.from(ls.options).some((x) => x.value === league)) { const x = document.createElement("option"); x.value = league; ls.appendChild(x); } ls.value = league;
    const A = bbProviderL10SideState(result("a"), rows("a", o)), B = bbProviderL10SideState(result("b"), rows("b", o)); window.__bbL10Verified = { at: Date.now(), league, teamIds: { A: "", B: "" }, fixtureEventId: "", A, B };
    const p = bbApplyL10CompletenessGate([{ marketKey: "ft", name: "FT Total", pick: "UNDER 160.5", line: 160.5, edge: -6, projection: 154.5 }])[0]; return { pick: p.pick, comps: A.competitionIds, note: String(p.note || p.noPlayReason || "").slice(0, 160) }; };
  out.euroleague = run("euroleague", {}); out.eurocup = run("eurocup", { feedScopeKey: "incrowd-euro:U" }); out.unchecked = run("euroleague", { feedScopeVerified: false }); out.mixed = run("euroleague", (k) => (k < 5 ? {} : { feedScopeKey: "incrowd-euro:U" }));
  out.numbered = run("nba", { competitionId: "132", feedScopeVerified: false, feedScopeKey: "" }); out.none = run("nba", { feedScopeVerified: false, feedScopeKey: "" }); return out;
});
ok("a EuroLeague game with ten checked games keeps its pick", gate.euroleague.pick === "UNDER 160.5" && gate.euroleague.comps.length === 1, gate.euroleague);
ok("a EuroCup game too", gate.eurocup.pick === "UNDER 160.5" && gate.eurocup.comps[0] === "incrowd-euro:U", gate.eurocup);
ok("games whose feed was not checked still block", gate.unchecked.pick === "NO PLAY", gate.unchecked); ok("games of both cups in one list still block", gate.mixed.pick === "NO PLAY", gate.mixed);
ok("leagues with a number work as before", gate.numbered.pick === "UNDER 160.5" && gate.numbered.comps[0] === "132" && gate.none.pick === "NO PLAY", [gate.numbered, gate.none]);

/* 2. the name of the competition, asked by the quarter markets */
const comp = await page.evaluate(() => {
  const id = (l, m) => getCurrentCompetitionIdentity(l, { fixtureMeta: m, competition: m }).competitionId;
  const row = (c) => ({ src: "euroleague", ns: "euroleague|el_" + c, ut: "el_" + c, feedScopeVerified: true, feedScopeProvider: "incrowd-euro:" + c, feedScopeKey: "incrowd-euro:" + c, feedCompetitionCode: c, feedSeasonCode: c + "2026", se: c + "2026", id: "g1", ev: "g1" });
  const cloud = id("euroleague", { eventId: "33", competitionId: "138" });
  return { cloud, cup: id("eurocup", { eventId: "33", competitionId: "basketball-international-eurocup" }), nba: id("nba", { eventId: "33", competitionId: "132" }), own: bbQxSameComp(row("E"), { competitionId: cloud }), other: bbQxSameComp(row("U"), { competitionId: cloud }), numbered: bbQxSameComp(Object.assign(row("E"), { competitionId: "138" }), { competitionId: cloud }) };
});
ok("EuroLeague and EuroCup games are known by their own feed, whatever number the bookmaker gives them", comp.cloud === "feed:incrowd-euro:E" && comp.cup === "feed:incrowd-euro:U", comp);
ok("so their finished games count, and those of the other cup do not", comp.own === true && comp.other === false && comp.numbered === false, comp); ok("other leagues keep their number", comp.nba === "132", comp);

/* 3. the list of earlier meetings */
const meet = await page.evaluate(async () => {
  const lg = Object.keys(SR_LEAGUES).find((k) => (SR_LEAGUES[k].ut || []).length === 1 && getLeagueRegulationPeriods(k) === 4 && !SR_LEAGUES[k].utBySid), ut = SR_LEAGUES[lg].ut[0], now = Math.floor(Date.now() / 1000);
  const game = (id, h, a, days) => ({ _id: id, _utid: ut, _seasonid: 77, time: { uts: now - days * 86400 }, _dt: { uts: now - days * 86400 }, status: { _id: 100, name: "Ended" }, matchstatus: "result", teams: { home: { _id: h, name: "T" + h }, away: { _id: a, name: "T" + a } }, result: { home: 84, away: 80 }, periods: { p1: { home: 21, away: 20 }, p2: { home: 21, away: 20 }, p3: { home: 21, away: 20 }, p4: { home: 21, away: 20 } } });
  const run = async (o) => {
    window.srEnrichQuarters = async () => null; window.srResolveTeam = (n) => (n === "Alba" ? "11" : o.unknown ? "" : "22");
    window.srSeasonMatches = async () => { if (o.seasonFails) throw new Error("no answer"); const r = [game(900, 11, 33, 5), game(901, 22, 44, 6)]; Object.defineProperty(r, "bbIncomplete", { value: true }); return r; };
    window.srGet = async (p) => { if (/^stats_team_versus/.test(p)) { if (o.vsFails) throw new Error("no answer"); return { matches: [game(1, 11, 22, 200), game(2, 22, 11, 400)] }; } if (o.lastFails) throw new Error("no answer"); return { matches: [game(910, 11, 55, 9)] }; };
    let n = -1; try { n = (await srLoadGamesForStats(lg, "Alba", "Bona")).length; } catch (e) { return { error: String(e) }; } return { n, incomplete: window.__bbSrH2HExtra && window.__bbSrH2HExtra.incomplete };
  };
  return { few: await run({}), last: await run({ lastFails: true }), vs: await run({ vsFails: true }), unknown: await run({ unknown: true }) };
});
ok("few games this season do not make the list of meetings incomplete", meet.few.incomplete === false && meet.few.n > 0, meet); ok("nor does a refused question about something else", meet.last.incomplete === false, meet);
ok("a refused list of meetings does", meet.vs.incomplete === true, meet); ok("and so does a team that was not found", meet.unknown.incomplete === true, meet);
ok("no error on the page", errors.length === 0, errors.slice(0, 3));
await browser.close(); console.log("False block tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
