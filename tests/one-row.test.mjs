/* LOCKED #104. Owner's order of 30 Dec 2026: a new line of the same market replaces the pick and keeps the opening line; it never stands in the table a second time. Seen live in basketball: the same game and
   market two, three and four times, each with another opening line. A pick that is NO PLAY on the new line goes out of the table and comes back when it plays again before the start. */
import { createRequire } from "node:module"; const W = createRequire(import.meta.url)("../shared/line-watch.js"); let pass = 0, fail = 0;
const same = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(a) + " wanted " + JSON.stringify(b)); } };
const H = 36e5, now = Date.now(); let picks = [], answer = null, gone = [];
const P = W.page({ picks: () => picks, open: (p) => (p.st || "pending") === "pending" && !p.lean, ids: (p) => [p.id, p.id2], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, start: (p) => p.go, steps: () => [1, 9],
  newest: () => answer, self: () => ({}), opened: (p) => (p.open === undefined ? null : p.open), off: (p) => p.off === true, seen: (p) => p.seen, shown: (p) => p.shown,
  move: (p, x) => { if (p.open === undefined) p.open = x.first; p.seen = x.at; if (!x.play) { p.off = true; p.shown = x.line; return; } delete p.off; p.line = x.line; }, drop: (l) => { picks = picks.filter((p) => !l.includes(p)); }, twin: (l) => { gone = gone.concat(l.map((p) => p.n)); picks = picks.filter((p) => !l.includes(p)); } });
const mk = (n, o) => Object.assign({ n, id: "1", mk: "team_b", side: "over", line: 71.5, at: now - 5 * H, go: now + 5 * H }, o), left = () => picks.map((p) => p.n).join();
const says = (line, plays, at) => ({ at: at || now, line, side: "over", plays, edge: plays ? 6 : 1, need: 3, win: 0.6, grade: "B", reach: undefined });
picks = [mk("third", { at: now - H }), mk("first", { open: 73.5 }), mk("second", { at: now - 3 * H, open: 72.5 }), mk("other market", { mk: "ft" }), mk("other game", { id: "2" })]; P.follow();
same("one game and market stands once; the pick made first stays with its opening line", [left(), picks.find((p) => p.n === "first").open, gone.sort().join()], ["first,other market,other game", 73.5, "second,third"]);
picks = [mk("a", { id: "sr:match:77" }), mk("b", { id: "x", id2: "77", at: now - H })]; P.follow(); same("the same game under two numbers is one game", left(), "a");
picks = [mk("a", { st: "win" }), mk("b"), mk("lean", { lean: true })]; P.follow(); same("a settled pick and a hidden lean are left alone", left(), "a,b,lean");
picks = [mk("a", { go: now - H }), mk("b", { go: now - H, at: now - H })]; P.follow(); same("nothing is taken out of a game that has started", left(), "a,b");
picks = [mk("a", { id: "manual-1" }), mk("b", { id: "manual-1", at: now - H })]; P.follow(); same("matches typed by hand are left alone", left(), "a,b");
/* the line moves: the same row */
picks = [mk("a")]; answer = says(72.5, true); P.follow(); same("the new line replaces the old one in the same row, the opening line stays beside it", [picks.length, picks[0].line, picks[0].open, P.short(picks[0])], [1, 72.5, 71.5, "Opening line 71.5"]);
answer = says(74.5, false, now + 1e3); P.follow(); same("NO PLAY on the new line: out of the table", [picks[0].off, picks[0].open], [true, 71.5]);
answer = says(73.5, true, now + 2e3); P.follow(); same("it plays again before the start: back, with its opening line", [picks[0].off === undefined, picks[0].line, P.short(picks[0])], [true, 73.5, "Opening line 71.5"]);
console.log((fail ? "FAIL" : "PASS") + " one row: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
