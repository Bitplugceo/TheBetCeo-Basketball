/* The bookmaker's line moves and the pick moves with it (owner's order of 23 Dec 2026): still playable = it stands on the new line, not playable = NO PLAY at once, never the other side;
   the first line stays beside it. The owner's own examples: 80.5 becomes 82.5, or runs to 90.5, or falls to 70.5. */
import { createRequire } from "node:module"; const W = createRequire(import.meta.url)("../shared/line-watch.js");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " — " + JSON.stringify(x)); } };
const j = (o) => W.judge(Object.assign({ step: 1, big: 4, need: 3, ref: { line: 80.5, edge: 6 }, plays: true }, o)), t = (o, say) => W.text(j(o), say);
const st = (o) => { const x = W.stand(j(o)); return (x.play ? "play " : "none ") + x.line; };
ok("nothing moved", st({ side: "over", first: 80.5, now: 80.5 }) === "play 80.5" && t({ side: "over", first: 80.5, now: 80.5 }) === "");
ok("82.5: the engine still plays it there, so the pick stands on 82.5", st({ side: "over", first: 80.5, now: 82.5 }) === "play 82.5" && t({ side: "over", first: 80.5, now: 82.5 }) === "The line moved from 80.5 to 82.5 and is still playable", t({ side: "over", first: 80.5, now: 82.5 }));
ok("78.5: easier for the pick, it stands on 78.5", st({ side: "over", first: 80.5, now: 78.5 }) === "play 78.5");
const late = { side: "over", first: 80.5, now: 90.5, plays: false, ref: { line: 90.5, edge: -4 } };
ok("90.5: NO PLAY at once, never a bet at 90.5", st(late) === "none 90.5" && t(late) === "The line moved from 80.5 to 90.5 and is not playable any more: NO PLAY now", t(late));
ok("90.5, seen in the list before the engine looked again: the first number already says no", st({ side: "over", first: 80.5, now: 90.5, plays: null }) === "none 90.5" && st({ side: "over", first: 80.5, now: 83.5, plays: null }) === "play 83.5" && st({ side: "over", first: 80.5, now: 84, plays: null }) === "none 84");
ok("70.5: a big move against the pick is no gift, even when the engine likes it", st({ side: "over", first: 80.5, now: 70.5 }) === "none 70.5" && /big move against the pick: NO PLAY/.test(t({ side: "over", first: 80.5, now: 70.5 })));
ok("the big move is counted from the first line, also in small steps", st({ side: "over", first: 78, now: 77.5, open: 80.5 }) === "play 77.5" && st({ side: "over", first: 77.5, now: 76.5, open: 80.5 }) === "none 76.5");
ok("the line stands, but the newest check does not play it", st({ side: "over", first: 80.5, now: 80.5, plays: false }) === "none 80.5" && st({ side: "over", first: 80.5, now: 81, plays: false }) === "none 81" && t({ side: "over", first: 80.5, now: 80.5, plays: false }) === "The newest check does not play it any more: NO PLAY now");
ok("UNDER is the mirror", st({ side: "under", first: 80.5, now: 70.5, plays: null }) === "none 70.5" && st({ side: "under", first: 80.5, now: 78.5, plays: null }) === "play 78.5" && st({ side: "under", first: 80.5, now: 90.5 }) === "none 90.5");
const plus = (v) => (v > 0 ? "+" : "") + v;
ok("home side of a handicap: -3.5 to -5.5 is harder and still good, -7.5 is not", st({ side: "home", first: -3.5, now: -5.5, plays: null, ref: { line: -3.5, edge: 6 } }) === "play -5.5" && st({ side: "home", first: -3.5, now: -7.5, plays: null, ref: { line: -3.5, edge: 6 } }) === "none -7.5");
ok("away side is written with its own sign", t({ side: "away", first: -28.5, now: -27.5, ref: { line: -28.5, edge: 5 } }, (v) => plus(-v)) === "The line moved from +28.5 to +27.5 and is still playable");
ok("without the engine's number a harder line is never played", st({ side: "over", first: 80.5, now: 81.5, need: null, plays: null }) === "none 81.5" && st({ side: "over", first: 80.5, now: 80.5, need: null, plays: null }) === "play 80.5");
ok("no side or no line: nothing", W.judge({ side: "", first: 80.5 }) === null && W.judge({ side: "over", first: null }) === null && W.text(null) === "" && W.open(null));
ok("three runs, one pick: the first", W.firstOf([{ at: 3, l: 90.5 }, { at: 1, l: 80.5 }, { at: 2, l: 78.5 }]).l === 80.5 && W.firstOf([]) === null);
/* engines that decide by chance: 60% now, 55% asked for, the market swings by 5 games */
ok("room from a chance", Math.abs(W.roomOf(0.6, 0.55, 5) - 0.638) < 0.01 && W.roomOf(0.6, null, 5) === null && W.roomOf(0.55, 0.55, 5) === 0, W.roomOf(0.6, 0.55, 5));
/* the part every page uses: a whole day of one pick */
{
  const H = 36e5, now = Date.now(); let news = null, saves = 0, out = [], quiet = false;
  const pick = (o) => Object.assign({ id: "7", mk: "ft", side: "over", line: 80.5, at: now - 10 * H, start: now + 5 * H, st: "pending", edge: 6, win: 0.7 }, o);
  let list = [];
  const P = W.page({ picks: () => list, open: (p) => p.st === "pending", ids: (p) => [p.id], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, start: (p) => p.start, steps: () => [1, 6],
    newest: (ids, mk) => mk === "ft" ? news : null, self: (p) => ({ at: 0, line: p.line, side: p.side, plays: true, edge: p.edge, need: 3, win: p.win }), name: (p) => p.side.toUpperCase() + " " + p.line, plays: () => true, wear: (m, f) => Object.assign({}, m, { line: f.line }), none: (m) => m,
    opened: (p) => p.first == null ? null : p.first, off: (p) => p.off === true, seen: (p) => p.seen, shown: (p) => p.shown, quiet: () => quiet, save: () => { saves++; }, drop: (l) => { out = l; list = list.filter((p) => !l.includes(p)); },
    move: (p, x) => { p.first = p.first == null ? x.first : p.first; p.seen = x.at; p.off = !x.play; p.shown = x.line; if (x.play) Object.assign(p, { line: x.line, edge: x.edge, win: x.chance }, x.grade ? { grade: x.grade } : {}); } });
  const ans = (line, side, plays, edge, h, o) => { news = Object.assign({ at: now - h * H, line, side, plays, edge, need: 3, win: 0.66, grade: "B" }, o); };
  const go = () => { const f = P.follow(), p = list[0]; return (f ? "moved " : "") + (p ? (p.off ? "NO PLAY " + p.shown : p.side + " " + p.line) + " | " + P.short(p) : ""); };
  list = [pick()]; ok("no news, nothing happens", go() === "over 80.5 | ", go());
  ans(82.5, "over", true, 4, 5); ok("30 minutes later 82.5, still played: the table stands on 82.5", go() === "moved over 82.5 | Opening line 80.5" && list[0].win === 0.66 && list[0].grade === "B" && list[0].edge === 4, list[0]);
  ok("looking again changes nothing", go() === "over 82.5 | Opening line 80.5");
  ans(90.5, "under", true, -4, 4); ok("90.5 at night, the engine would now play UNDER: the pick is NO PLAY, it never turns round", go() === "moved NO PLAY 90.5 | Opening line 80.5" && list[0].side === "over", list[0]);
  ans(81.5, "over", true, 5, 3); ok("back at 81.5 and played again: the pick is back", go() === "moved over 81.5 | Opening line 80.5");
  ans(80.5, "over", true, 6, 2); ok("back at the first line: the small letters go", go() === "moved over 80.5 | ");
  ans(82, "over", true, 4.5, 1.5); ok("a whole number at the bookmaker is half a step in the pick's favour", go() === "moved over 81.5 | Opening line 80.5", go()); ans(80.5, "over", true, 6, 1.4); go();
  ans(80.5, "over", false, 2, 1); ok("same line, no play any more", go() === "moved NO PLAY 80.5 | Opening line 80.5" && /newest check does not play it/.test(P.text(list[0])), P.text(list[0]));
  quiet = true; ans(80.5, "over", true, 6, 0.5); ok("the background run moves nothing", go() === "NO PLAY 80.5 | Opening line 80.5"); quiet = false;
  list[0].start = now - 1; ok("NO PLAY when the game starts: it goes out and never counts", P.follow() === true && out.length === 1 && list.length === 0);
  list = [pick({ start: now - 1 })]; ans(90.5, "under", true, -4, 1); ok("a game that has started is not touched", go() === "over 80.5 | ");
  list = [pick({ at: now - H })]; ans(90.5, "under", true, -4, 2); ok("an answer older than the pick says nothing about it", go() === "over 80.5 | ");
  list = [pick()]; ans(82.5, "over", true, 4, 1); go(); ans(80.5, "over", true, 6, 3); ok("an answer older than the last move does not move it back", go() === "over 82.5 | Opening line 80.5", go());
  /* a run on the main page is the newest answer */
  list = [pick(), pick({ at: now - H, line: 90.5 })]; news = null; const me = (line, side) => ({ id: "7", mk: "ft", side, line, at: 0 });
  ok("the first open pick counts", P.firstPick(["sr:match:7"], "FT").line === 80.5 && P.firstPick(["8"], "ft") === null);
  ok("a run at 82.5 takes the pick along and says so", P.boxLine(me(82.5, "over"), { line: 82.5, side: "over", plays: true, edge: 4, need: 3 }, ["7"]) === "The line moved from 80.5 to 82.5 and is still playable" && list[0].line === 82.5);
  ok("a run with NO PLAY makes it NO PLAY", /NO PLAY now$/.test(P.boxLine(me(90.5, "under"), { line: 90.5, side: "under", plays: true, edge: -4, need: 3 }, ["7"])) && list[0].off === true);
  const shown = P.publish([{ id: "7", mk: "ft", side: "under", line: 90.5 }], ["7"], null)[0]; ok("every other screen shows the same NO PLAY", shown.pick === "NO PLAY" && shown.heldPick === "OVER 82.5" && shown.isLock === false && shown.lineNote === "Opening line 80.5", shown);
  const s0 = P.stamp(["7"]); list[0].off = false; ok("the stamp changes with it", P.stamp(["7"]) !== s0);
  { list = [pick()]; ans(80.5, "over", true, 6, 2); P.boxLine(me(80.5, "over"), { line: 80.5, side: "over", plays: false, edge: 2, need: 3 }, ["7"]); const was = list[0].off; P.follow(); ok("an older yes does not overrule a newer no at the same line", was === true && list[0].off === true, list[0]); news = null; ok("no newer word: every screen still says why it is NO PLAY", /newest check does not play it any more: NO PLAY now$/.test(P.text(list[0])) && P.follow() === false, P.text(list[0])); }
  /* the bookmaker's list is newer than the last run */
  const q = [pick()]; const Q = W.page({ picks: () => q, open: () => true, ids: (p) => [p.id], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, start: (p) => p.start, steps: () => [1, 6], newest: () => ({ at: now - 2 * H, line: 81.5, side: "over", plays: true, edge: 5, need: 3, win: 0.68 }), now: () => ({ at: now, line: 82.5 }), self: () => null, move: (p, x) => Object.assign(p, x), save: () => {} });
  Q.follow(); ok("the list says 82.5: the pick is there at once, its chance is a little lower than at 81.5", q[0].line === 82.5 && q[0].edge === 4 && q[0].chance < 0.68 && q[0].chance > 0.6, q[0]);
  const hc = [pick({ mk: "h", side: "away", line: -3.5, edge: -7 })]; const A = W.page({ picks: () => hc, open: () => true, ids: (p) => [p.id], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, start: (p) => p.start, steps: () => [1.5, 4.5], newest: () => ({ at: now, line: -2.5, side: "away", plays: true, edge: -6, need: 4 }), self: () => null, opened: (p) => p.first, move: (p, x) => Object.assign(p, x), save: () => {} });
  A.follow(); ok("an away handicap: +3.5 became +2.5", hc[0].line === -2.5 && A.short(hc[0]) === "Opening line +3.5", [hc[0].line, A.short(hc[0])]);
}
/* one lock per game, on every screen (owner's order of 23 Dec 2026) */
{
  const mk = (id, m, win, o) => Object.assign({ id, mk: m, side: "over", line: 80.5, at: 1, start: Date.now() + 36e5, winProbability: win }, o); let list = [], old = [];
  const P = W.page({ picks: () => list, all: () => list.concat(old), open: (p) => p.st !== "won", ids: (p) => [p.id, p.other], market: (p) => p.mk, side: (p) => p.side, line: (p) => p.line, at: (p) => p.at, start: (p) => p.start, steps: () => [1, 6], newest: () => null, self: () => null, off: (p) => p.off === true, shown: () => null, name: () => "OVER 80.5", plays: (m) => m.pick !== "NO PLAY", none: (m) => m, wear: (m, f) => Object.assign({}, m, { pick: "OVER 80.5", isLock: f.isLock === true }) });
  const who = async () => { await null; await null; return list.concat(old).filter((p) => P.locked(p)).map((p) => p.id + p.mk).sort().join(); };
  list = [mk("1", "ft", 0.55, { isLock: true }), mk("1", "h1", 0.6), mk("2", "ft", 0.55), mk("2", "h1", 0.6)]; ok("the engine's lock stays, a game without one gives it to its strongest pick", await who() === "1ft,2h1", await who());
  list[0].off = true; ok("the locked pick is NO PLAY: the next strongest carries it", await who() === "1h1,2h1", await who()); list[0].off = false; ok("it plays again: the lock is back", await who() === "1ft,2h1"); ok("nothing is written into the picks", list[1].isLock === undefined && list[0].isLock === true);
  list = [mk("1", "ft", 0.55, { isLock: true }), mk("1", "h1", 0.6, { isLock: true }), mk("1", "winner", 0.9)]; ok("two locks of two runs: one is shown; the winner market never takes it from the others", await who() === "1h1", await who());
  list = [mk("1", "ft", 0.55), mk("9", "h1", 0.6, { other: "sr:match:1" })]; ok("one game under two numbers has one lock", await who() === "9h1", await who());
  list = [mk("1", "h1", 0.55)]; old = [mk("1", "ft", 0.6, { isLock: true, st: "won" })]; ok("the locked pick is finished and put away: no second lock comes up", await who() === "1ft", await who()); old = [];
  list = [mk("1", "ft", 0.55), mk("1", "h1", 0.6)]; ok("a copy of a pick carries it too", P.locked(Object.assign({}, list[1])) && !P.locked(Object.assign({}, list[0]))); await null; list = [mk("1", "ft", 0.55, { lean: true })]; ok("a lean has no lock", await who() === "");
  const locks = (l) => P.publish(l, ["1"], null).map((m) => (m.isLock ? m.mk : "")).join(""), m = (k, win, o) => Object.assign({ id: "1", mk: k, pick: "OVER 1.5", side: "over", line: 1.5, winProbability: win }, o);
  list = []; ok("a table of a game that is not followed yet: one lock", locks([m("ft", 0.55), m("h1", 0.6), m("q1", 0.9, { pick: "NO PLAY" })]) === "h1" && locks([m("ft", 0.55, { isLock: true }), m("h1", 0.6)]) === "ft" && locks([m("ft", 0.5, { pick: "NO PLAY", isLock: true })]) === "");
  list = [mk("1", "ft", 0.55, { isLock: true }), mk("1", "h1", 0.6)]; ok("Auto Parlay shows the same lock as the tracker, whatever the newest run says", locks([m("ft", 0.52), m("h1", 0.7, { isLock: true })]) === "ft"); list[0].off = true; await null; ok("also when it moved on", locks([m("ft", 0.52, { isLock: true }), m("h1", 0.7)]) === "h1");
}
console.log("moving lines: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
