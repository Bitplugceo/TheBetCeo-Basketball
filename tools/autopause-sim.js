#!/usr/bin/env node
/* BB-LEARNER-REPAIR-V2 — seeded simulation of the Edge Lab auto-pause (lock #249) using the page's own code.
   It cuts the Edge Lab functions out of index.html (CFG, wilson, tally, breakEven, beFrom, winReset, winPush,
   triggerFromState, recoverCheck, replayScope), feeds one league+market scope with synthetic settled picks of a known
   true win rate, and reports how often it pauses, when it first pauses, how many picks it plays or holds back and how
   often it reopens. Nothing here touches the network or live data. Usage:
     node tools/autopause-sim.js [--runs 2000] [--picks 200] [--perDay 3] [--seed 1] [--json] [--html path] */
"use strict";
const fs = require("fs");
const path = require("path");

function cut(src, start) {
  let i = src.indexOf("{", start), depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return src.slice(start, j + 1);
  }
  throw new Error("unbalanced braces");
}
function loadEdgeLab(htmlPath) {
  const html = fs.readFileSync(htmlPath, "utf8");
  const a = html.indexOf("(function bbEdgeLabModule()");
  if (a < 0) throw new Error("Edge Lab module not found");
  const b = html.indexOf("</script>", a);
  const mod = html.slice(a, b);
  const cfgAt = mod.indexOf("var CFG = {");
  let cfgSrc = cut(mod, cfgAt).replace(/^var CFG = /, "");
  const fn = (name) => {
    const m = new RegExp("(^|[\\n;/ ])function " + name + "\\(").exec(mod);
    if (!m) throw new Error("function " + name + " not found");
    return cut(mod, m.index + m[0].indexOf("function"));
  };
  const names = ["pct", "label", "wilson", "tally", "breakEven", "beFrom", "winReset", "winPush", "triggerFromState", "recoverCheck", "replayScope"];
  const body = "var window = { BB_LEARN_REF_ODDS: 1.80 }; var DAY = 864e5; var CFG = " + cfgSrc + ";\n" +
    names.map(fn).join("\n") + "\nreturn { CFG: CFG, replayScope: replayScope, recoverCheck: recoverCheck, triggerFromState: triggerFromState };";
  return new Function(body)();
}
function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

/* One scope, one run: picks arrive perDay a day; each row is graded at its settle time; replayScope replays the
   prefix that has settled so far, exactly as the page does on every refresh. */
function oneRun(EL, p, picks, perDay, seed, odds) {
  const r = rng(seed), rows = [], t0 = Date.UTC(2026, 0, 1);
  for (let i = 0; i < picks; i++) {
    const at = t0 + Math.floor(i / perDay) * 864e5 + (i % perDay) * 36e5;
    rows.push({ league: "sim", market: "ft", result: r() < p ? "WIN" : "LOSS", odds: odds, settled: at, t: at, cap: at, p: null });
  }
  let first = null;
  /* first-pause pick: smallest prefix whose replay has paused at least once (binary search; replay is monotone in pauses) */
  const fin = EL.replayScope(rows, EL.CFG.lm, rows[rows.length - 1].settled + 1);
  if (fin.pauses > 0) {
    let lo = 1, hi = picks;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (EL.replayScope(rows.slice(0, mid), EL.CFG.lm, rows[mid - 1].settled + 1).pauses > 0) hi = mid; else lo = mid + 1; }
    first = lo;
  }
  return { pauses: fin.pauses, reopens: fin.reopens, played: fin.played, held: fin.held, first: first, endPaused: fin.status === "PAUSED" };
}
function simulate(EL, opt) {
  const out = [];
  const be = 1 / (opt.odds || 1.80);
  for (const p of opt.rates) {
    let anyPause = 0, played = 0, held = 0, reopens = 0, endPaused = 0; const firsts = [];
    for (let s = 0; s < opt.runs; s++) {
      const e = oneRun(EL, p, opt.picks, opt.perDay, opt.seed * 1000003 + s * 7919 + Math.round(p * 1000), opt.odds);
      if (e.pauses) anyPause++;
      played += e.played; held += e.held; reopens += e.reopens; if (e.endPaused) endPaused++;
      if (e.first != null) firsts.push(e.first);
    }
    firsts.sort((a, b) => a - b);
    out.push({ trueWinRate: p, edgeVsBreakEven: +(p - be).toFixed(3), pausedWithinWindow: +(anyPause / opt.runs).toFixed(3), medianFirstPausePick: firsts.length ? firsts[firsts.length >> 1] : null,
      meanPicksPlayed: +(played / opt.runs).toFixed(1), meanPicksHeldBack: +(held / opt.runs).toFixed(1), meanReopens: +(reopens / opt.runs).toFixed(2), pausedAtEnd: +(endPaused / opt.runs).toFixed(3) });
  }
  return { policy: { lm: EL.CFG.lm, resumeMin: EL.CFG.resumeMin, resumeFloor: EL.CFG.resumeFloor, resumeMargin: EL.CFG.resumeMargin, resumeUp: EL.CFG.resumeUp, resumeDown: EL.CFG.resumeDown, resumeH: EL.CFG.resumeH, cooldownDays: EL.CFG.cooldownDays },
    breakEven: +be.toFixed(4), runs: opt.runs, picksPerRun: opt.picks, picksPerDay: opt.perDay, seed: opt.seed, results: out };
}
function args(argv) {
  const o = { runs: 2000, picks: 200, perDay: 3, seed: 1, odds: 1.80, rates: [0.40, 0.45, 0.50, 0.53, 0.556, 0.58, 0.60, 0.65], json: false, html: path.join(__dirname, "..", "index.html") };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--json") o.json = true;
    else if (k === "--rates") o.rates = argv[++i].split(",").map(Number);
    else if (k === "--html") o.html = argv[++i];
    else if (k.startsWith("--")) o[k.slice(2)] = Number(argv[++i]);
  }
  return o;
}
if (require.main === module) {
  const o = args(process.argv.slice(2));
  const r = simulate(loadEdgeLab(o.html), o);
  if (o.json) console.log(JSON.stringify(r, null, 2));
  else {
    console.log("Auto-pause simulation : " + r.runs + " runs x " + r.picksPerRun + " picks, " + r.picksPerDay + "/day, break-even " + r.breakEven + ", seed " + r.seed);
    r.results.forEach((x) => console.log("win rate " + x.trueWinRate.toFixed(3) + " : paused " + x.pausedWithinWindow + " · median first pause pick " + (x.medianFirstPausePick == null ? "-" : x.medianFirstPausePick) + " · played " + x.meanPicksPlayed + " · held back " + x.meanPicksHeldBack + " · reopens " + x.meanReopens + " · paused at end " + x.pausedAtEnd));
  }
}
module.exports = { loadEdgeLab, simulate, oneRun };
