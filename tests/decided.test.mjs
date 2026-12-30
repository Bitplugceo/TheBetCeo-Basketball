/* The shared rule "is this bet decided already?" (shared/decided.js): line passed, part over, two looks a minute apart, zeros for parts not played. Run: node tests/decided.test.mjs */
import fs from "node:fs"; import { createRequire } from "node:module";
const D = createRequire(import.meta.url)("../shared/decided.js"); let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x === undefined ? "" : " - " + JSON.stringify(x))); } };
const G = D.grade;
ok("line passed: OVER has won, UNDER has lost, also while the game runs", G("OVER", 80.5, 81, false) === "win" && G("under", 80.5, 81, false) === "loss");
ok("not passed: open, for both sides, also exactly on the line", G("OVER", 80.5, 80, false) === "" && G("UNDER", 80.5, 80, false) === "" && G("OVER", 80, 80, false) === "" && G("UNDER", 80, 80, false) === "");
ok("part over: every side is graded", G("OVER", 80.5, 80, true) === "loss" && G("UNDER", 80.5, 80, true) === "win" && G("OVER", 80, 80, true) === "push" && G("UNDER", 80.5, 81, true) === "loss");
ok("no side, no line, no count: nothing", [G("", 80.5, 99, true), G("NO PLAY", 80.5, 99, true), G("OVER", null, 99, true), G("OVER", "", 99, true), G("OVER", NaN, 99, true), G("OVER", 80.5, NaN, true), G("OVER", 80.5, -1, true), G("OVER", undefined, 99, true), G("OVER", true, 99, true)].every((x) => x === ""));
let t = 1e12; D.clear();
ok("the first look only remembers, the second counts a minute later", !D.sure("a", "x", 1, t) && !D.sure("a", "x", 1, t + 59999) && D.sure("a", "x", 1, t + 60000));
ok("another score starts again", !D.sure("a", "y", 1, t + 61000) && !D.sure("a", "y", 1, t + 120999) && D.sure("a", "y", 1, t + 121000));
ok("a count that went down starts again", !D.sure("b", "past", 21, t) && !D.sure("b", "past", 23, t + 30000) && !D.sure("b", "past", 22, t + 70000) && !D.sure("b", "past", 22, t + 100000) && D.sure("b", "past", 24, t + 130000));
D.sure("c", "x", 1, t); D.forget("c"); ok("forgotten starts again", !D.sure("c", "x", 1, t + 90000));
D.clear(); ok("nothing waits: the usual time", D.wait(60000, t) === 60000); D.sure("d", "x", 1, t); const w = [D.wait(60000, t + 100), D.wait(60000, t + 40000), D.wait(28000, t + 100), D.wait(60000, t + 60300), D.wait(60000, t + 61000)];
ok("the second look comes just after the minute, never later, never twice a second", w[0] === 60000 && w[1] === 20500 && w[2] === 28000 && w[3] === 1000 && w[4] === 60000, w); D.clear();
const g = (o) => D.game(Object.assign({ of: 4 }, o)), Q = g({ part: 1, h: [4, 0, 0, 0], a: [7, 0, 0, 0], H: 4, A: 7 });
ok("zeros for quarters not played: nothing is over", Q.read(1, 1).over === false && Q.read(1, 2).over === false && Q.read(1, 1).n === 11 && Q.read(3, 4).n === 0 && Q.read(3, 4).over === false, [Q.read(1, 1), Q.read(3, 4)]);
const T3 = g({ part: 3, h: [{ value: 20 }, { displayValue: "20" }, 3], a: ["19", 19, 2], H: "43", A: 40 });
ok("third quarter with points: the first half is over and firm", T3.read(1, 2).over && T3.read(1, 2).firm && T3.read(1, 2).n === 78 && T3.read(1, 2).h === 40 && !T3.read(3, 3).over, T3.read(1, 2));
ok("third quarter without points: over, but not at the first look", g({ part: 3, h: [20, 20, 0], a: [19, 19, 0], H: 40, A: 38 }).read(1, 2).firm === false);
ok("books that do not add up are never firm", g({ part: 3, h: [20, 20, 3], a: [19, 19, 2], H: 45, A: 40 }).read(1, 2).firm === false);
ok("parts that say more than the total: nothing is read", g({ part: 2, h: [20, 20], a: [19, 19], H: 30, A: 38 }).read(1, 2) === null);
ok("the whole game counts the smaller book", g({ part: 2, h: [20, 20], a: [19, 19], H: 43, A: 38 }).total().n === 78 && g({ part: 2, h: [20, 20], a: [19, 19], H: 39, A: 38 }).total().n === 77 && g({ part: 2, h: [], a: [], H: 39, A: 38 }).total().n === 77);
ok("odd numbers are refused", [g({ part: 0, h: [1], a: [1], H: 1, A: 1 }), g({ part: 1, h: [1], a: [1, 2], H: 1, A: 1 }), g({ part: 1, h: [null], a: [1], H: 1, A: 1 }), g({ part: 1, h: [1], a: [1], H: "", A: 1 }), g({ part: 1, h: [-1], a: [1], H: 1, A: 1 }), g({ part: 1, h: ["1.5"], a: [1], H: 2, A: 1 })].every((x) => x === null));
ok("overtime: only after a draw in the regular time", g({ part: 5, h: [20, 20, 20, 20, 3], a: [20, 20, 20, 20, 0], H: 83, A: 80 }).extra() === true && g({ part: 5, h: [20, 20, 20, 21, 3], a: [20, 20, 20, 20, 0], H: 84, A: 80 }).extra() === false && g({ part: 4, h: [20, 20, 20, 20], a: [20, 20, 20, 20], H: 80, A: 80 }).extra() === false && g({ of: 3, part: 4, h: [1, 0, 1], a: [0, 1, 1], H: 2, A: 2 }).extra() === true);
const src = fs.readFileSync(new URL("../shared/decided.js", import.meta.url), "utf8").trimEnd(), html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"); ok("the page has the same text", html.split(src).length === 2);
/* weak tests of the list, part 8 */
{ const j = JSON.stringify; D.clear();
  ok("two looks count for one match only: the first look of another match is a first look", !D.sure("a", "x", 1, t) && D.sure("a", "x", 1, t + 60000) && D.sure("b", "x", 1, t + 61000) === false && D.sure("b", "x", 1, t + 121000));
  D.clear(); D.sure("p", "x", 1, t); D.sure("q", "x", 1, t + 30000); ok("two matches wait for their second look: the earlier one decides when to look again", D.wait(6e5, t + 31000) === 29500 && D.wait(6e5, t + 61000) === 29500, [D.wait(6e5, t + 31000), D.wait(6e5, t + 61000)]);
  D.clear(); for (let i = 0; i <= 900; i++) D.sure("k" + i, "x", 1, t); ok("900 matches are remembered; the 901st takes the place of the oldest one only", D.sure("k1", "x", 1, t + 61000) && D.sure("k900", "x", 1, t + 61000) && D.sure("k450", "x", 1, t + 61000) && D.sure("k0", "x", 1, t + 61000) === false); D.clear();
  ok("the count of each side is its own", j(T3.read(1, 2)) === j({ h: 40, a: 38, n: 78, over: true, firm: true }) && j(T3.read(2, 2)) === j({ h: 20, a: 19, n: 39, over: true, firm: true }) && j(T3.read(3, 3)) === j({ h: 3, a: 2, n: 5, over: false, firm: false }), [T3.read(1, 2), T3.read(2, 2), T3.read(3, 3)]);
  ok("parts that do not exist, or the wrong way round, give nothing", [[2, 1], [0, 2], [1, 0], [-1, 1], [NaN, 2], [1, NaN]].every((x) => T3.read(x[0], x[1]) === null)); ok("the whole game tells home and away apart", j(T3.total()) === j({ h: 43, a: 40, n: 83, over: false, firm: false }) && j(g({ part: 1, h: [], a: [], H: 7, A: 2 }).total()) === j({ h: 7, a: 2, n: 9, over: false, firm: false }), T3.total());
  ok("a zero is a count, not a missing value", D.num({ value: 0, displayValue: "7" }) === 0 && D.num({ value: null, displayValue: "7" }) === 7 && D.num({ displayValue: "0" }) === 0 && D.num(0) === 0);
  ok("how a count may be written", j([" 20 ", "20.0", "20", "007"].map(D.num)) === "[20,20,20,7]" && ["20.5", "x", "", " ", "-1", "2 0", "1e3", null, undefined, true, NaN, Infinity, 2.5, -1].every((x) => Number.isNaN(D.num(x))));
  ok("overtime only when the parts add up to the totals", g({ part: 5, h: [20, 20, 20, 20, 3], a: [20, 20, 20, 20, 0], H: 90, A: 80 }).extra() === false && g({ part: 5, h: [20, 20, 20, 20, 3], a: [20, 20, 20, 20, 0], H: 83, A: 85 }).extra() === false); }
console.log("Decided bets tests: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
