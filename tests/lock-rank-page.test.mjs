/* LOCK-RANK-V1 on the basketball page: selectLock ([AUDIT-LOCKED I29]) stays the current rule; the evidence rule chooses
   only among the picks selectLock could lock. Checks that bbLockRankPool repeats selectLock's eligibility, then the lock
   choice with a synthetic tracker history. Test data only; every non-file request is aborted. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(5000);
const R = await page.evaluate(() => {
  /* 1. bbLockRankPool against selectLock on random candidate sets */
  let s = 12345; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const pickOne = (a) => a[Math.floor(rnd() * a.length)];
  const mkCand = () => ({ marketKey: pickOne(["ft", "h1", "team_a", "winner", "handicap", "q1"]), pick: pickOne(["OVER 200.5", "UNDER 200.5", "NO PLAY", "—", "HOME"]),
    edge: pickOne([1.5, -2, NaN, 0.4]), line: pickOne([200.5, 0, -4.5, NaN]), marginEdgePoints: pickOne([undefined, 2, NaN]),
    winProbability: pickOne([0.55, 0.61, 1.2, NaN, 0.58]), pushProbability: pickOne([0, 0.02]), confidence: pickOne(["A", "B", "C", ""]),
    lockRestricted: rnd() < 0.1, marketIntegrityExpected: rnd() < 0.5,
    marketIntegrity: pickOne([null, { status: "CLEAR" }, { status: "BLOCK" }, { status: "UNVERIFIED" }, { status: "WARNING" }]) });
  let sets = 0, chosenInPool = 0, singles = 0, singleAgree = 0;
  for (let k = 0; k < 3000; k++) {
    const c = Array.from({ length: 1 + Math.floor(rnd() * 5) }, mkCand);
    const li = selectLock(c), pool = bbLockRankPool(c);
    if (li >= 0) { sets++; if (pool.indexOf(li) >= 0) chosenInPool++; }
    c.forEach((m) => { singles++; if ((selectLock([m]) === 0) === (bbLockRankPool([m]).length === 1)) singleAgree++; });
  }
  /* 2. the lock choice with a history where Full Game Total locks keep losing and 1st Half picks win */
  const pick = (k, wp) => ({ marketKey: k, pick: "OVER 200.5", edge: 2, line: 200.5, winProbability: wp, pushProbability: 0, confidence: "C", confidenceGrade: "C", league: "nba", marketIntegrity: { status: "CLEAR" } });
  const keepPool = window.getCanonicalTrackedPicksPool;
  const run = (hist) => {
    window.getCanonicalTrackedPicksPool = () => hist; window.LockRankV1.resetCache();
    const picks = [pick("ft", 0.6), pick("h1", 0.56)];
    const li = selectLock(picks.map((p) => bbLockSelectorCandidateFromPick(p, "nba")));
    const idx = bbLockRankChoose(picks, li, "nba");
    return { li, idx, flags: picks.map((p) => [p.marketKey, !!p.lockOld, !!p.lockNew, p.lockRule]), why: picks[idx] && picks[idx].lockWhy };
  };
  const a = run([]);
  const hist = [], day = 86400e3, now = Date.now();
  for (let g = 0; g < 400; g++) {
    const t = new Date(now - (500 - g) * day).toISOString();
    hist.push({ league: "nba", eventId: "e" + g, eventDate: t, marketKey: "ft", confidence: "C", winProbability: 0.6, pushProbability: 0, resultStatus: g % 10 < 4 ? "win" : "loss", isLock: true });
    hist.push({ league: "nba", eventId: "e" + g, eventDate: t, marketKey: "h1", confidence: "C", winProbability: 0.56, pushProbability: 0, resultStatus: g % 10 < 7 ? "win" : "loss", isLock: false });
  }
  const b = run(hist);
  const c = (() => { window.getCanonicalTrackedPicksPool = () => hist; return bbLockRankChoose([pick("ft", 0.6)], -1, "nba"); })();
  window.getCanonicalTrackedPicksPool = keepPool;
  return { sets, chosenInPool, singles, singleAgree, a, b, c };
});
await browser.close();
ok("selectLock's lock is always in the evidence rule's pool (" + R.chosenInPool + "/" + R.sets + ")", R.sets > 500 && R.chosenInPool === R.sets);
ok("one-pick eligibility agrees with selectLock (" + R.singleAgree + "/" + R.singles + ")", R.singleAgree === R.singles);
ok("no history: selectLock's lock is kept", R.a.idx === R.a.li && R.a.flags[R.a.li][1] === true && R.a.flags[R.a.li][3] === "current", JSON.stringify(R.a));
ok("no history: the why line names the current rule", /Chosen by the current rule/.test(R.a.why || ""));
ok("losing market history: the evidence rule takes the lock", R.b.idx === 1 && R.b.flags[1][3] === "evidence", JSON.stringify(R.b));
ok("the current rule's choice is still recorded", R.b.flags[0][1] === true && R.b.flags[0][2] === false);
ok("the why line names the evidence rule", /Chosen by the evidence rule/.test(R.b.why || ""));
ok("no lock from selectLock: no lock", R.c === -1);
ok("no page errors", errors.length === 0, errors.join(" | "));
console.log("basketball lock-rank page tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
