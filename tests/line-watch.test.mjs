/* The bookmaker's line moves: the pick stays, and one short line says what a new bet should do. The owner's own example first (80.5 in the morning, 78.5 later, 90.5 at night). */
import { createRequire } from "node:module"; const W = createRequire(import.meta.url)("../shared/line-watch.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
const j = (o) => W.judge(Object.assign({ step: 1, big: 4, need: 3, ref: { line: 80.5, edge: 6 }, plays: true }, o)), t = (o, say) => W.text(j(o), say);
ok("nothing moved: up to which line", j({ side: "over", first: 80.5, now: 80.5 }).state === "same" && t({ side: "over", first: 80.5, now: 80.5 }) === "Take it up to 83.5", t({ side: "over", first: 80.5, now: 80.5 }));
ok("78.5: still OVER, and easier", j({ side: "over", first: 80.5, now: 78.5 }).state === "better" && /^Line now 78\.5: better for you, take it up to 83\.5$/.test(t({ side: "over", first: 80.5, now: 78.5 })), t({ side: "over", first: 80.5, now: 78.5 }));
{ const w = j({ side: "over", first: 80.5, now: 78.5 }), old = new Date(Date.now() - 3 * 36e5), hh = (old.getHours() % 12 || 12) + ":" + String(old.getMinutes()).padStart(2, "0") + (old.getHours() < 12 ? " AM" : " PM");
  w.at = old.getTime(); const a = W.text(w), b = W.short(w); w.at = Date.now() - 6e5; ok("a line read hours ago is shown with its time, a fresh one without", a.startsWith("Line now 78.5 (" + hh + "): better") && b.startsWith("now 78.5 (" + hh + ")") && !/[AP]M/.test(W.text(w) + W.short(w)), [a, b, W.text(w)]); }
const late = { side: "over", first: 80.5, now: 90.5, plays: false, ref: { line: 90.5, edge: -4 } };
ok("90.5: never moved to it, only the first line up to the limit", j(late).state === "late" && j(late).limit === 83.5 && t(late) === "Line now 90.5: too late, take only 80.5 to 83.5" && W.open(j(late)), t(late));
ok("82.5: went our way and is still good", j({ side: "over", first: 80.5, now: 82.5 }).state === "ok" && t({ side: "over", first: 80.5, now: 82.5 }) === "Line now 82.5: still good, take it up to 83.5", t({ side: "over", first: 80.5, now: 82.5 }));
ok("70.5: a big move against us is a warning, not a gift", j({ side: "over", first: 80.5, now: 70.5 }).state === "hold" && !W.open(j({ side: "over", first: 80.5, now: 70.5 })) && j({ side: "over", first: 80.5, now: 70.5 }).limit === null);
ok("the line stands, but the newest check does not play it", j({ side: "over", first: 80.5, now: 80.5, plays: false }).state === "off" && j({ side: "over", first: 80.5, now: 79.5, plays: false }).state === "off" && t({ side: "over", first: 80.5, now: 80.5, plays: false }) === "Newest check: no new bet");
ok("UNDER is the mirror", j({ side: "under", first: 80.5, now: 70.5, ref: { line: 80.5, edge: 6 } }).state === "late" && j({ side: "under", first: 80.5, now: 70.5 }).limit === 77.5 && j({ side: "under", first: 80.5, now: 90.5 }).state === "hold" && j({ side: "under", first: 80.5, now: 78.5 }).state === "ok");
const plus = (v) => (v > 0 ? "+" : "") + v, away = (v) => plus(-v);
ok("home side of a handicap: -3.5 to -5.5 went our way", j({ side: "home", first: -3.5, now: -5.5, ref: { line: -3.5, edge: 6 } }).state === "ok" && t({ side: "home", first: -3.5, now: -5.5, ref: { line: -3.5, edge: 6 } }, plus) === "Line now -5.5: still good, take it down to -6.5", t({ side: "home", first: -3.5, now: -5.5, ref: { line: -3.5, edge: 6 } }, plus));
ok("away side is written with its own sign", t({ side: "away", first: -28.5, now: -27.5, ref: { line: -28.5, edge: 5 } }, away) === "Line now +27.5: still good, take it down to +26.5", t({ side: "away", first: -28.5, now: -27.5, ref: { line: -28.5, edge: 5 } }, away));
ok("a line that came back is no news", j({ side: "over", first: 80.5, now: 80.5, plays: true }).moved === 0);
ok("a move smaller than the step says nothing new", t({ side: "over", first: 80.5, now: 81, step: 1 }) === "Take it up to 83.5");
ok("the limit is never a whole number", j({ side: "over", first: 80.5, now: null, ref: { line: 80.5, edge: 6.6 } }).limit === 83.5 && j({ side: "under", first: 80.5, now: null, ref: { line: 80.5, edge: 6.6 } }).limit === 77.5, j({ side: "over", first: 80.5, now: null, ref: { line: 80.5, edge: 6.6 } }));
ok("the limit is never told as worse than the pick", j({ side: "over", first: 80.5, now: 80.5, ref: { line: 80.5, edge: 2 } }).limit === 80.5 && t({ side: "over", first: 80.5, now: 80.5, ref: { line: 80.5, edge: 2 } }) === "");
ok("without the engine's number there is no limit, and nothing is invented", t({ side: "over", first: 80.5, now: 80.5, need: null }) === "" && t({ side: "over", first: 80.5, now: 90.5, need: null }) === "Line now 90.5: too late, take only 80.5", t({ side: "over", first: 80.5, now: 90.5, need: null }));
const sh = (o) => W.short(j(o)); ok("the short form for a table", sh({ side: "over", first: 80.5, now: 80.5 }) === "max 83.5" && sh({ side: "under", first: 80.5, now: 78.5 }) === "now 78.5 · min 77.5" && sh(late) === "now 90.5 · too late" && sh({ side: "over", first: 80.5, now: 70.5 }) === "now 70.5 · no new bet" && sh({ side: "over", first: 80.5, now: 80.5, plays: false }) === "no new bet", [sh({ side: "over", first: 80.5, now: 80.5 }), sh({ side: "under", first: 80.5, now: 78.5 }), sh(late)]);
ok("no side or no line: nothing", W.judge({ side: "", first: 80.5 }) === null && W.judge({ side: "over", first: null }) === null && W.text(null) === "" && W.open(null));
ok("three runs, one pick: the first", W.firstOf([{ at: 3, l: 90.5 }, { at: 1, l: 80.5 }, { at: 2, l: 78.5 }]).l === 80.5 && W.firstOf([]) === null);
/* engines that decide by chance: 60% now, 55% asked for, the market swings by 5 games */
ok("room from a chance", Math.abs(W.roomOf(0.6, 0.55, 5) - 0.638) < 0.01 && W.roomOf(0.6, null, 5) === null && W.roomOf(0.55, 0.55, 5) === 0, W.roomOf(0.6, 0.55, 5));
/* the part every page uses */
{
  /* the made-up times here are old, so the hour stands behind the line; it has its own check above */
  const bare = (v) => String(v).replace(/ \(\d+:\d\d [AP]M\)/g, "");
  const P = W.page({ picks: () => list, open: (p) => p.st === "pending", ids: (p) => [p.id], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, steps: () => [1, 4], newest: (ids, mk) => (ids[0] === "sr:match:7" || ids[0] === "7") && mk === "ft" ? now : null, self: () => null, name: (p) => p.side.toUpperCase() + " " + p.line });
  const list = [{ id: "sr:match:7", mk: "ft", side: "over", line: 90.5, at: 3e6, st: "pending" }, { id: "7", mk: "ft", side: "over", line: 80.5, at: 1e6, st: "pending" }, { id: "7", mk: "ft", side: "over", line: 70.5, at: 5e5, st: "win" }, { id: "7", mk: "h1", side: "home", line: -2.5, at: 1e6, st: "pending" }]; let now = { at: 4e6, line: 90.5, side: "under", plays: true, edge: -4, need: 3 };
  ok("the first open pick counts, whichever number the game is known under", P.firstPick(["7"], "FT").line === 80.5 && P.firstPick(["8"], "ft") === null);
  ok("the owner's evening: 90.5 now", bare(P.text(list[1])) === "Line now 90.5: too late, take only 80.5 to 83.5", P.text(list[1]));
  now = { at: 5e5, line: 70.5, side: "over", plays: true, edge: 9, need: 3 }; ok("an answer older than the pick says nothing about it", P.short(list[1]) === "", P.short(list[1]));
  const box = (n) => P.boxLine({ id: "7", mk: "ft", side: n.side, line: n.line, at: 0 }, n, ["7"]);
  ok("a run at another line: your pick stays", box({ line: 90.5, side: "under", plays: true, edge: -4, need: 3 }) === "Your pick stays OVER 80.5. Line now 90.5: too late, take only 80.5 to 83.5", box({ line: 90.5, side: "under", plays: true, edge: -4, need: 3 }));
  ok("a run at the same line: only how far", box({ line: 80.5, side: "over", plays: true, edge: 6, need: 3 }) === "Take it up to 83.5", box({ line: 80.5, side: "over", plays: true, edge: 6, need: 3 }));
  ok("chance engine: the line may not move at all", P.text(list[1], P.watch(list[1], { at: 4e6, line: 80.5, side: "over", plays: true, chance: 0.56, need: 0.55, sd: 2 })) === "" && bare(P.text(list[1], P.watch(list[1], { at: 4e6, line: 82.5, side: "under", plays: false, chance: 0.6, need: 0.55, sd: 2 }))) === "Line now 82.5: too late, take only 80.5 to 81.5");
  const Q = W.page({ picks: () => list, open: () => true, ids: (p) => [p.id], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, steps: () => [1, 4], newest: () => ({ at: 4e6, line: 81.5, side: "over", plays: true, edge: 5, need: 3 }), now: () => ({ at: 5e6, line: 82.5 }), self: () => null });
  ok("the bookmaker's line of now beats the one of the last run, the limit stays", bare(Q.text(list[1])) === "Line now 82.5: still good, take it up to 83.5", Q.text(list[1]));
  ok("the stamp changes with the picks", P.stamp(["7"]) === "fthome" || P.stamp(["7"]).split(",").length === 3);
}
console.log("moving lines: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
