/* The main line is where OVER and UNDER are closest to 50/50, never the middle of the listed lines (owner's order of 23 Dec 2026: "the perfect one according to SportyBet, not an overpriced one").
   Part one: made-up lists. Part two: tests/data/cloudbet-lines.json, a real answer of Cloudbet, through the worker's own mapping and the page. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url)), src = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra === undefined ? "" : " — " + JSON.stringify(extra))); } };
const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), W = new Function("__name", cut("function cbParseKv", "var CB_EXPLICITLY_UNSUPPORTED_MARKETS") + cut("function cbLineNum", "function cbMedian") + "return { cbMapMarkets };")(() => {});
const real = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "cloudbet-lines.json"), "utf8")).competitions.flatMap((c) => c.events).filter((e) => e.home && e.away), games = real.map((e) => ({ id: e.id, m: W.cbMapMarkets(e) }));
const browser = await chromium.launch(), page = await browser.newPage();
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort()); await page.goto("file://" + path.join(__dirname, "..", "index.html")); await page.waitForFunction(() => typeof bbSportyPickLine === "function");
const R = await page.evaluate((games) => {
  const row = (l, o, u, x) => Object.assign({ id: "225", specifier: "total=" + l, status: 0, cbKey: "basketball.totals", outcomes: [{ id: "12", desc: "Over", odds: o, status: 0, isActive: 1 }, { id: "13", desc: "Under", odds: u, status: 0, isActive: 1 }] }, x), at = (l) => { const r = bbSportyPickLine(l, "225"); return r && r.line; };
  /* the owner's example: SportyBet lists 80.5 to 90.5 with 85.5 in the middle, Cloudbet lists 82.5 to 92.5 */
  const long = []; for (let l = 82.5; l <= 92.5; l++) long.push(row(l, +(1.9 + (l - 85.5) * 0.09).toFixed(2), +(1.9 - (l - 85.5) * 0.07).toFixed(2)));
  const no = (l, x) => row(l, null, null, Object.assign({ suspended: true }, x));
  const out = { owner: at(long), turned: at(long.slice().reverse()), own: at(long.map((m) => m.specifier === "total=86.5" ? Object.assign({}, m, { favourite: 1 }) : m)), whole: at([row(224.5, 1.8, 2), row(225, 1.9, 1.9), row(225.5, 1.95, 1.85)]), wholeOnly: at([row(224, 1.8, 2), row(225, 1.9, 1.9), row(226, 2, 1.8)]), marked: at([no(82.5), no(85.5, { cbMain: true }), no(92.5)]), bare: at([no(80.5), no(85.5), no(90.5)]), none: at([]) };
  let n = 0, off = 0, mid = 0; const bad = [];
  for (const g of games) { const by = {}; g.m.forEach((m) => { if (/total=/.test(m.specifier)) (by[m.cbKey + m.id + "|" + m.specifier.replace(/total=.*/, "")] = by[m.cbKey + m.id + "|" + m.specifier.replace(/total=.*/, "")] || []).push(m); });
    for (const k of Object.keys(by)) { const l = by[k].map((m) => ({ line: +/total=([\d.]+)/.exec(m.specifier)[1], m, p: bbSportyOutcomePrices(m) })).filter((x) => x.p.over > 1 && x.p.under > 1); if (l.length < 2) continue;
      const gap = (x) => Math.abs(1 / x.p.over - 1 / x.p.under), best = Math.min(...l.map(gap)), r = bbSportyPickLine(by[k].map((m) => Object.assign({}, m, { id: "x" })), "x"); if (!r) { if (by[k][0].cbKey !== "basketball.total_period_second_half") { off++; bad.push([g.id, k, null]); } if (l.filter((x) => x.m.cbMain).length !== 1 || Math.abs(gap(l.find((x) => x.m.cbMain)) - best) > 1e-9) mid++; continue; } const hit = l.find((x) => x.line === r.line); n++;
      const whole = l.some((x) => Number.isInteger(x.line) && Math.abs(gap(x) - best) < 1e-9); if (!whole && (!hit || gap(hit) > best + 1e-9)) { off++; bad.push([g.id, k, r.line]); }
      if (l.filter((x) => x.m.cbMain).length !== 1 || Math.abs(gap(l.find((x) => x.m.cbMain)) - best) > 1e-9) mid++; } }
  return Object.assign(out, { n, off, flag: mid, bad: bad.slice(0, 5) });
}, games);
ok("the owner's example: 85.5, not 87.5, although the list reaches from 82.5 to 92.5", R.owner === 85.5 && R.turned === 85.5, R);
ok("SportyBet's own main line comes first", R.own === 86.5, R.own);
ok("a whole number is never played: the closest .5 line beside it, else the one above", R.whole === 225.5 || R.whole === 224.5, R.whole); ok("only whole numbers listed", R.wholeOnly === 225.5, R.wholeOnly);
ok("without prices: the line the bookmaker marks, then the middle", R.marked === 85.5 && R.bare === 85.5 && R.none === null, R);
ok("real lists of Cloudbet: always the pair closest to 50/50 (" + R.n + " lists)", R.n >= 4 && R.off === 0, R); ok("the worker marks the same line", R.flag === 0, R.flag);
await browser.close(); console.log("main line: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
