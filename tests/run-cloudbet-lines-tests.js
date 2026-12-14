#!/usr/bin/env node
/* Cloudbet line pipeline tests (BB-MIDLINE-V2 and the Worker market mapping).
   Runs the SHIPPED functions extracted from index.html / new-worker.js. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const worker = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
let pass = 0, fail = 0;
function t(name, ok, detail) {
  if (ok) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("  FAIL " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}
/* Extract a top-level function (or var) by brace matching. */
function fn(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw new Error("missing " + name);
  let j = src.indexOf("{", i), depth = 0, k = j;
  for (; k < src.length; k++) { const c = src[k]; if (c === "{") depth++; else if (c === "}") { depth--; if (!depth) break; } }
  return src.slice(i, k + 1);
}
function varObj(src, name) {
  const i = src.indexOf("var " + name + " = ");
  let j = src.indexOf(name === "CB_MARKET_MAP" ? "{" : "{", i), depth = 0, k = j;
  for (; k < src.length; k++) { const c = src[k]; if (c === "{") depth++; else if (c === "}") { depth--; if (!depth) break; } }
  return src.slice(i, k + 1) + ";";
}

console.log("# BB-MIDLINE-V2 (app picker)");
const ctx = {};
vm.createContext(ctx);
vm.runInContext("function bbStrictFinite(v){return (typeof v===\"number\"||typeof v===\"string\"&&v.trim()!==\"\")&&Number.isFinite(Number(v));}\n" + ["bbSportyOutcomePrices", "bbSportyIsEstimatedMarket", "bbSportyOutcomeIds", "bbSportyPickLine"].map(n => fn(html, n)).join("\n"), ctx);
const mk = (line, over, under) => ({ id: "225", status: 0, specifier: "total=" + line, outcomes: [{ id: "12", desc: "Over", odds: over, status: 0, isActive: 1 }, { id: "13", desc: "Under", odds: under, status: 0, isActive: 1 }] });
/* Cloudbet "Total - Alternative lines", BG Gottingen v Giessen 46ers, 2026-12-13 (owner screenshot) */
const gottingen = [[155.5, 1.55, 2.20], [156, 1.58, 2.15], [156.5, 1.62, 2.09], [157, 1.66, 2.03], [157.5, 1.70, 1.98], [158, 1.75, 1.92], [158.5, 1.79, 1.86], [159.5, 1.89, 1.77], [160, 1.95, 1.72], [160.5, 2.00, 1.69]].map(x => mk(x[0], x[1], x[2]));
const g = ctx.bbSportyPickLine(gottingen, "225");
t("lopsided Cloudbet ladder: the balanced line 158.5 (1.79/1.86) is picked, not the positional middle 158", g && g.line === 158.5, g && g.line);
/* SportyBet 1H ladder for Joventut v Obradoiro (owner screenshot): main line 86.5 (1.86/1.95) */
const jov = [[81.5, 1.39, 3.00], [82.5, 1.46, 2.75], [83.5, 1.54, 2.50], [84.5, 1.63, 2.30], [85.5, 1.74, 2.10], [86.5, 1.86, 1.95], [87.5, 2.00, 1.81], [88.5, 2.15, 1.70], [89.5, 2.35, 1.60], [90.5, 2.55, 1.51], [91.5, 2.80, 1.44]].map(x => mk(x[0], x[1], x[2]));
t("SportyBet 1H ladder: 86.5 is the main line", ctx.bbSportyPickLine(jov, "225").line === 86.5);
/* live audit case 2026-12-14: Mersin (w) v Gallardo 1H ladder, balanced 70 (1.87/1.90) */
const mersin = [[69, 1.75, 2.02], [69.5, 1.80, 1.96], [70, 1.87, 1.90], [70.5, 1.95, 1.83], [71, 2.00, 1.78]].map(x => mk(x[0], x[1], x[2]));
t("audit case: 70 (1.87/1.90) not 70.5 (1.95/1.83)", ctx.bbSportyPickLine(mersin, "225").line === 70);
const tie = [[83.5, 1.75, 1.82], [84.5, 1.82, 1.75]].map(x => mk(x[0], x[1], x[2]));
t("a perfectly symmetric pair resolves deterministically to the lower line", ctx.bbSportyPickLine(tie, "225").line === 83.5);
t("an explicit wanted line still wins", ctx.bbSportyPickLine(gottingen, "225", 157).line === 157);
t("a single priced line is returned as is", ctx.bbSportyPickLine([mk(160.5, 1.9, 1.9)], "225").line === 160.5);

console.log("# BB-CB-SUSPENDED-LINES-V1 (Worker mapping)");
const w = {};
vm.createContext(w);
vm.runInContext(varObj(worker, "CB_MARKET_MAP") + "\n" + ["cbParseKv", "cbNum", "cbLineNum", "cbResolveTeamSide", "cbOutcome", "cbMapMarkets"].map(n => fn(worker, n)).join("\n"), w);
const sel = (total, outcome, price, status) => ({ outcome, params: "total=" + total, price, status });
const evDisabled = { home: { name: "BG Gottingen", key: "h" }, away: { name: "Giessen 46ers", key: "a" }, markets: {
  "basketball.totals": { submarkets: { "period=ft": { selections: [
    sel(157.5, "over", 1.70, "SELECTION_DISABLED"), sel(157.5, "under", 1.98, "SELECTION_DISABLED"),
    sel(158.5, "over", 1.79, "SELECTION_DISABLED"), sel(158.5, "under", 1.86, "SELECTION_DISABLED"),
    sel(159.5, "over", 1.89, "SELECTION_DISABLED"), sel(159.5, "under", 1.77, "SELECTION_DISABLED") ] } } },
  "basketball.total_period_first_half": { submarkets: { "period=1h": { selections: [ sel(78.5, "over", 1.75, "SELECTION_ENABLED"), sel(78.5, "under", 1.91, "SELECTION_ENABLED") ] } } }
} };
const out = w.cbMapMarkets(evDisabled);
const ft = out.filter(m => m.id === "225");
t("a market whose selections are ALL disabled is still served (3 listed lines), marked suspended", ft.length === 3 && ft.every(m => m.suspended === true && m.providerStatus === "SELECTION_DISABLED"), ft.map(m => m.specifier));
t("enabled markets are served unsuspended", out.filter(m => m.id === "68").every(m => m.suspended === false));
t("the app picks the balanced suspended FT line 158.5 and flags it", (r => r && r.line === 158.5 && r.suspended === true)(ctx.bbSportyPickLine(ft, "225")));
const evMixed = JSON.parse(JSON.stringify(evDisabled));
evMixed.markets["basketball.totals"].submarkets["period=ft"].selections.push(sel(160.5, "over", 1.90, "SELECTION_ENABLED"), sel(160.5, "under", 1.85, "SELECTION_ENABLED"));
const ftMixed = w.cbMapMarkets(evMixed).filter(m => m.id === "225");
t("when any selection is enabled, only enabled lines are served (disabled never mixed in)", ftMixed.length === 1 && ftMixed[0].specifier === "total=160.5" && ftMixed[0].suspended === false, ftMixed.map(m => m.specifier));
const html2 = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
t("suspended prices are never stashed as betting prices", /const overPrice = q\.suspended !== true && q\.over != null/.test(html2));

console.log("\ncloudbet line tests: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
