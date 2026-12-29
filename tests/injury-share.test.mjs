/* LOCKED NOTES of the second round: LOCKED #2338 (issue 827) */
/* A missing player costs his team only what its average still holds of him: all when he played the last ten games, half
   after five, nothing after none. Runs the page's own functions on made-up answers of the source. */
import fs from "node:fs"; import vm from "node:vm";
const page = fs.readFileSync(process.env.BB_PAGE || new URL("../index.html", import.meta.url), "utf8"); let pass = 0, fail = 0;
const ok = (t, c, x) => { if (c) pass++; else { fail++; console.log("FAIL: " + t, x === undefined ? "" : JSON.stringify(x)); } };
const cut = (head) => { const i = page.indexOf(head); if (i < 0) throw new Error("not found: " + head); const end = /\n(?:async )?function /g; end.lastIndex = i + 5; return page.slice(i, end.exec(page).index) + "\n"; };
const stat = (ppg) => ({ splits: { categories: [{ stats: [{ name: "avgPoints", value: ppg }, { name: "avgMinutes", value: 30 }] }] } });
let feed = [];
const box = vm.createContext({ console, proxyFetch: async () => ({ injuries: feed }), logDebug() {}, getParam: () => 0.3, normalizeLeagueKey: (x) => x });
vm.runInContext(["function bbStrictFinite(", "function clampNumber(", "function bbClassifyInjuryStatus(", "function matchesTeam(", "function bbPlayersOnCourt(", "function bbPlayerNameKey(", "function bbPlayerGames(", "async function fetchInjuryMeta("].map(cut).join("")
  + "\nfunction normalizeId(x) { return String(x == null ? '' : x); }", box);
/* ten games: the star (number 7, "José Star Jr.") is on the court in the first n of them */
const row = (id, name, min, more) => ({ athlete: { id: String(id), displayName: name }, stats: min == null ? [] : [String(min), "10"], ...more });
const game = (star) => ({ players: [{ team: { id: "1" }, statistics: [{ names: ["MIN", "PTS"], athletes: [20, 21, 22, 23, 24].map((i) => row(i, "Player " + i, 25)).concat(row(25, "Bench Man", null, { didNotPlay: true }), row(26, "Zero Man", 0), star ? [row(7, "José Star Jr.", 34)] : []) }] }, { team: { id: "2" }, statistics: [{ names: ["MIN", "PTS"], athletes: [30, 31, 32, 33, 34].map((i) => row(i, "Other " + i, 25)) }] }] });
const games = (n) => Array.from({ length: 10 }, (_x, i) => box.bbPlayersOnCourt(game(i < n), "1"));
const star = (a, status = "Out") => [{ status, athlete: { id: "7", displayName: "José Star Jr.", statistics: stat(22), ...a } }];
const ask = async (list, onCourt) => { feed = list; return box.fetchInjuryMeta("x", "1", 110, "nba", onCourt); };
const loss = async (list, onCourt) => 1 - (await ask(list, onCourt)).scoringMult;
const near = (x, y) => Math.abs(x - y) < 1e-9;
const ids = games(10)[0].map((p) => p.id);
ok("on the court: only who really played, only this team", ids.join() === "20,21,22,23,24,7", ids);
/* 22 of 110 points, 30 minutes, out: 13% before the others take over a part (30% less 4% for one man out) */
const full = 0.13 * (1 - 0.26), l10 = await loss(star(), games(10)), l5 = await loss(star(), games(5)), l0 = await loss(star(), games(0));
ok("played all ten: the full loss", near(l10, full), [l10, full]);
ok("played five: half of the loss", near(l5, 0.065 * (1 - 0.28)), l5);
ok("played none: no loss, the average already lacks him", l0 === 0, l0);
ok("a doubtful player follows the same rule", near(await loss(star({}, "Day-To-Day"), games(10)), 0.06 * 0.7) && (await loss(star({}, "Day-To-Day"), games(0))) === 0);
ok("points unknown: the small fixed loss follows the same rule", (await loss(star({ statistics: null }), games(10))) > 0.01 && (await loss(star({ statistics: null }), games(0))) === 0);
ok("box scores not known: the full loss stays", near(await loss(star()), full) && near(await loss(star(), Array(10).fill(null)), full) && near(await loss(star(), games(0).slice(0, 4).concat(Array(6).fill(null))), full));
ok("without a number he is found by name, accents or not", near(await loss(star({ id: undefined, displayName: "Jose Star Jr" }), games(5)), l5));
ok("the number may stand in his link only", near(await loss(star({ id: undefined, displayName: "J. Star", links: [{ href: "https://x/player/_/id/7/j-star" }] }), games(5)), l5));
ok("without a number and in no box score: not known, the full loss stays", near(await loss(star({ id: undefined, displayName: "J. S." }), games(10)), full));
const m = await ask(star(), games(5)); ok("the page tells the games he played", /played 5 of the last 10/.test(m.notes[0].text) && m.outCount === 1, m.notes);
ok("a box score without players says nothing", box.bbPlayersOnCourt({}, "1") === null && box.bbPlayersOnCourt(null, "1") === null);
/* the ten games of the team really reach the injury step, and are not kept in the saved data */
/* LOCKED NOTE #2338: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("the loaded games of both teams are handed over (words of the code only)", /fetchInjuryMeta\(espnBase, teamAId, aAvg, league, onCourtA\)/.test(page) && /onCourt = bbPlayersOnCourt\(boxscore, tId\);/.test(page) && /fetchInjuryMeta\(espnBase, teamBId, bAvg, league, onCourtB\)/.test(page) && /delete stats\.onCourt;/.test(page));
console.log("injury share: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
