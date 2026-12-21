/* The handicap box takes the main line and keeps both booking ids, also for a line listed without prices. */
import { createRequire } from "module"; const { chromium } = createRequire(import.meta.url)("playwright");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " " + JSON.stringify(x)); } };
const b = await chromium.launch(), p = await b.newPage();
await p.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await p.goto(new URL("../index.html", import.meta.url).href); await p.waitForFunction(() => typeof bbSportyResolveHandicapLine === "function");
const main = (lines, over) => p.evaluate(({ lines, over }) => bbSportyResolveHandicapLine(lines.map(([l, h, a, m]) => ({ id: "223", specifier: "hcp=" + l, status: 0, cbMain: m === true, suspended: over === true, desc: "Handicap (incl. overtime)", outcomes: [{ id: "1714", desc: "Home", odds: h, isActive: 1 }, { id: "1715", desc: "Away", odds: a, isActive: 1 }] })), "Home", "Away"), { lines, over });
const A = await main([[-9.5, 2.4, 1.5], [-6.5, 1.9, 1.88], [-3.5, 1.5, 2.4]]); ok("the most balanced line is the main line", A.line === -6.5 && A.hids.home === "1714" && A.hids.away === "1715", A);
const B = await main([[-9.5], [-8.5], [-6.5, null, null, true], [-3.5]]); ok("without prices the provider's main line is used, with its ids", B.line === -6.5 && B.hids.home === "1714" && B.hids.away === "1715" && B.suspended === false, B);
const C = await main([[-3.5], [-9.5], [-6.5]]); ok("without prices or a main flag: the middle line", C.line === -6.5, C);
const D = await main([[-9, null, null, true], [-8.5], [-5.5]]); ok("a whole line becomes the .5 line above it", D.line === -8.5 && D.hids.home === "1714", D);
const E = await main([[-6.5, null, null, true], [-5.5]], true); ok("a paused line still fills and says so", E.line === -6.5 && E.suspended === true, E);
await b.close(); console.log((fail ? "FAIL" : "PASS") + " handicap main line: " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
