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
vm.runInContext("function bbStrictFinite(v){return (typeof v===\"number\"||typeof v===\"string\"&&v.trim()!==\"\")&&Number.isFinite(Number(v));}\n" + ["bbSportyOutcomePrices", "bbSportyIsEstimatedMarket", "bbSportyOutcomeIds", "bbSportyMidRangeLine", "bbSportyPickLine"].map(n => fn(html, n)).join("\n"), ctx);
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
t("audit case: balanced main is the whole 70 (1.87/1.90), so by the owner's whole-to-half rule the engine uses 70.5 with its real prices", (r => r && r.line === 70.5 && r.over === 1.95 && r.under === 1.83)(ctx.bbSportyPickLine(mersin, "225")));
const tie = [[83.5, 1.75, 1.82], [84.5, 1.82, 1.75]].map(x => mk(x[0], x[1], x[2]));
t("owner mid-range rule: 83.5 ... 84.5 -> middle 84 -> 84.5", ctx.bbSportyPickLine(tie, "225").line === 84.5);
t("owner mid-range rule: 160.5 ... 180.5 -> 170.5, no odds needed", ctx.bbSportyPickLine([160.5, 165.5, 170.5, 175.5, 180.5].map(l => mk(l, null, null)), "225").line === 170.5);
t("owner mid-range rule: a single whole line 150 -> 150.5", ctx.bbSportyPickLine([mk(150, null, null)], "225").line === 150.5);
t("owner mid-range rule: a single .5 line is used as is (150.5)", ctx.bbSportyPickLine([mk(150.5, null, null)], "225").line === 150.5);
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
t("suspended lines carry no price (odds null)", ft.every(m => m.outcomes.every(o => o.odds === null)));
t("suspended ladder 157.5 ... 159.5 fills with the middle 158.5 (no odds used)", (r => r && r.line === 158.5 && r.suspended === true && r.over === null)(ctx.bbSportyPickLine(ft, "225")) && ft.filter(m => m.cbMain).length === 1);
const evMixed = JSON.parse(JSON.stringify(evDisabled));
evMixed.markets["basketball.totals"].submarkets["period=ft"].selections.push(sel(160.5, "over", 1.90, "SELECTION_ENABLED"), sel(160.5, "under", 1.85, "SELECTION_ENABLED"));
const ftMixed = w.cbMapMarkets(evMixed).filter(m => m.id === "225");
t("when any selection is enabled, only enabled lines are served (disabled never mixed in)", ftMixed.length === 1 && ftMixed[0].specifier === "total=160.5" && ftMixed[0].suspended === false, ftMixed.map(m => m.specifier));
const html2 = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
t("suspended prices are never stashed as betting prices", /const overPrice = q\.suspended !== true && q\.over != null/.test(html2));

console.log("# BB-CB-SUSPENDED-LINES-V2 + BB-CB-MAIN-LINE-V1 (real Cloudbet shape: disabled = price 0)");
/* Maccabi Tel-Aviv v Zalgiris (37704134), raw dump run 49271009142: every FT selection disabled,
   price 0, maxStake 0; Cloudbet lists the main line first. cloudbet.com shows O/U 177 and spread +1.5. */
const sel0 = (k, v, outcome) => ({ outcome, params: k + "=" + v, price: 0, status: "SELECTION_DISABLED", maxStake: 0 });
const pairT = v => [sel0("total", v, "over"), sel0("total", v, "under")];
const pairH = v => [sel0("handicap", v, "home"), sel0("handicap", v, "away")];
const maccabi = { home: { name: "Maccabi Tel-Aviv", key: "h" }, away: { name: "BC Zalgiris Kaunas", key: "a" }, markets: {
  "basketball.totals": { submarkets: { "period=ot&period=ft": { selections: [177, 174, 174.5, 175, 175.5, 176, 176.5, 177.5, 178, 178.5, 179].flatMap(pairT) } } },
  "basketball.handicap": { submarkets: { "period=ot&period=ft": { selections: [1.5, -3, -2.5, -2, -1.5, -1, 1, 2, 2.5, 3, 3.5].flatMap(pairH) } } },
  "basketball.total_period_first_half": { submarkets: { "period=1h&period=q1&period=q2": { selections: [88.5, 87, 87.5, 88, 89].flatMap(pairT) } } },
  "basketball.moneyline": { submarkets: { "period=ot&period=ft": { selections: [{ outcome: "home", params: "", price: 0, status: "SELECTION_DISABLED" }, { outcome: "away", params: "", price: 0, status: "SELECTION_DISABLED" }] } } },
  "basketball.2nd_half_total": { submarkets: { "period=2h": { selections: [{ outcome: "over", params: "total=87.5", price: 1.86, status: "SELECTION_ENABLED" }, { outcome: "under", params: "total=87.5", price: 1.88, status: "SELECTION_ENABLED" }] } } },
  "basketball.team_totals": { submarkets: {
    "period=ot&period=ft&team=home": { selections: [sel0("team=home&total", 90.5, "over"), sel0("team=home&total", 90.5, "under"), sel0("team=home&total", 89.5, "over"), sel0("team=home&total", 89.5, "under")] },
    "period=ot&period=ft&team=away": { selections: [sel0("team=away&total", 86.5, "over"), sel0("team=away&total", 86.5, "under"), sel0("team=away&total", 85.5, "over"), sel0("team=away&total", 85.5, "under")] } } }
} };
const mOut = w.cbMapMarkets(maccabi);
const mFt = mOut.filter(m => m.id === "225");
t("price-0 disabled FT ladder is served (11 lines), not dropped", mFt.length === 11, mFt.length);
t("FT total: paused ladder 174 ... 179 -> middle 176.5 (owner mid-range rule)", (r => r && r.line === 176.5 && r.suspended === true)(ctx.bbSportyPickLine(mFt, "225")), ctx.bbSportyPickLine(mFt, "225"));
t("1H total: app takes 88.5 (cloudbet.com main)", (r => r && r.line === 88.5)(ctx.bbSportyPickLine(mOut.filter(m => m.id === "68"), "68")));
t("enabled 2H line keeps its real prices and is not suspended", mOut.filter(m => m.id === "90").every(m => m.suspended === false && m.outcomes[0].odds > 1));
t("team totals: each team gets its own main line (home 90.5, away 86.5)", (ctx.bbSportyPickLine(mOut.filter(m => m.id === "227"), "227") || {}).line === 90.5 && (ctx.bbSportyPickLine(mOut.filter(m => m.id === "228"), "228") || {}).line === 86.5);
t("owner rule: a listed paused ladder fills with or without main-line flags (174 ... 179 -> 176.5)", (r => r && r.line === 176.5 && r.suspended === true)(ctx.bbSportyPickLine(mFt.map(m => Object.assign({}, m, { cbMain: false })), "225")));
t("owner rule: a market that is not listed at all still returns nothing (never invented)", ctx.bbSportyPickLine([], "225") === null);
const both2h = JSON.parse(JSON.stringify(maccabi));
both2h.markets["basketball.total_period_second_half"] = { submarkets: { "period=ot&period=2h&period=q1&period=q2": { selections: [{ outcome: "over", params: "total=88.5", price: 1.85, status: "SELECTION_ENABLED" }, { outcome: "under", params: "total=88.5", price: 1.89, status: "SELECTION_ENABLED" }, { outcome: "over", params: "total=86.5", price: 1.84, status: "SELECTION_ENABLED" }, { outcome: "under", params: "total=86.5", price: 1.88, status: "SELECTION_ENABLED" }] } } };
both2h.markets["basketball.2nd_half_total"].submarkets["period=2h"].selections = [{ outcome: "over", params: "total=87.5", price: 1.85, status: "SELECTION_ENABLED" }, { outcome: "under", params: "total=87.5", price: 1.92, status: "SELECTION_ENABLED" }];
t("2H field uses Cloudbet's regulation (excl. OT) ladder, never the incl.-OT one", (r => r && r.line === 87.5)(ctx.bbSportyPickLine(w.cbMapMarkets(both2h).filter(m => m.id === "90"), "90")));
/* app handicap resolver on the same suspended spread */
const h = {};
vm.createContext(h);
vm.runInContext("function bbStrictFinite(v){return (typeof v===\"number\"||typeof v===\"string\"&&v.trim()!==\"\")&&Number.isFinite(Number(v));}\n" + ["bbSportyIsEstimatedMarket", "bbSportyIsExplicitFtHandicapLabel", "bbSportyParseHandicapSpecifier", "bbSportyNameIn", "bbSportyOutcomeSide", "bbSportySidePrices", "bbSportyHandicapLadder", "bbSportyHcpWholeToHalf", "bbSportyResolveHandicapLine"].map(n => { try { return fn(html, n); } catch (e) { return ""; } }).join("\n"), h);
if (typeof h.bbSportyResolveHandicapLine === "function" && typeof h.bbSportySidePrices === "function") {
  let hc = null, err = null;
  try { hc = h.bbSportyResolveHandicapLine(mOut, "Maccabi Tel-Aviv", "BC Zalgiris Kaunas", NaN); } catch (e) { err = String(e); }
  t("suspended spread: app takes Cloudbet's main spread 1.5 with no prices", hc && hc.line === 1.5 && hc.suspended === true && hc.homePrice === null, hc || err);
  let hc2 = null;
  try { hc2 = h.bbSportyResolveHandicapLine(mOut.map(m => Object.assign({}, m, { cbMain: false })), "Maccabi Tel-Aviv", "BC Zalgiris Kaunas", NaN); } catch (e) { hc2 = String(e); }
  t("owner rule: a suspended spread with no cbMain flag still fills with a listed spread, no prices", hc2 && Number.isFinite(hc2.line) && hc2.suspended === true && hc2.homePrice === null, hc2);
} else t("handicap resolver extractable", false);

/* UT Martin v Northwestern State (37705531), raw dump run 49276578287: -8.5 (1.80/1.94) and -9.5
   (1.94/1.80) are exactly as balanced; Cloudbet lists -8.5 first (its main). BB-CB-MAIN-TIE-V1. */
const hs = (o, l, p) => ({ outcome: o, params: "handicap=" + l, price: p, status: "SELECTION_ENABLED" });
const utm = { home: { name: "UT Martin Skyhawks", key: "h" }, away: { name: "Northwestern State", key: "a" }, markets: {
  "basketball.handicap": { submarkets: { "period=ot&period=ft": { selections: [hs("home", -8.5, 1.8), hs("away", -8.5, 1.94), hs("home", -11.5, 2.3), hs("away", -11.5, 1.57), hs("home", -10.5, 2.12), hs("away", -10.5, 1.67), hs("home", -9.5, 1.94), hs("away", -9.5, 1.8), hs("home", -7.5, 1.68), hs("away", -7.5, 2.1)] } } } } };
if (typeof h.bbSportyResolveHandicapLine === "function") {
  const uOut = w.cbMapMarkets(utm);
  const uh = h.bbSportyResolveHandicapLine(uOut, "UT Martin Skyhawks", "Northwestern State", NaN);
  t("spread tie: app takes Cloudbet's main -8.5, not -9.5", uh && uh.line === -8.5 && uh.homePrice === 1.8, uh);
}
const tt = (l, o, u) => [{ outcome: "over", params: "total=" + l, price: o, status: "SELECTION_ENABLED" }, { outcome: "under", params: "total=" + l, price: u, status: "SELECTION_ENABLED" }];
const tieT = { home: { name: "H", key: "h" }, away: { name: "A", key: "a" }, markets: {
  "basketball.totals": { submarkets: { "period=ot&period=ft": { selections: [].concat(tt(161.5, 1.8, 1.94), tt(160.5, 1.94, 1.8), tt(162.5, 2.1, 1.68)) } } } } };
t("total tie: app takes Cloudbet's main 161.5 (listed first), not the lower 160.5", (r => r && r.line === 161.5 && r.over === 1.8)(ctx.bbSportyPickLine(w.cbMapMarkets(tieT).filter(m => m.id === "225"), "225")));

console.log("# BB-WHOLE-TO-HALF-V1 (owner's design choice) + BB-NCAA-HCP-FILL-V1");
const wh = { home: { name: "Hapoel Galil Elyon", key: "h" }, away: { name: "Hapoel Beer Sheva", key: "a" }, markets: {
  "basketball.totals": { submarkets: { "period=ot&period=ft": { selections: [].concat(tt(174, 1.9, 1.87), tt(173.5, 1.84, 1.93), tt(174.5, 1.95, 1.82), tt(175, 1.99, 1.78)) } } },
  "basketball.handicap": { submarkets: { "period=ot&period=ft": { selections: [hs("home", -5, 1.86), hs("away", -5, 1.92), hs("home", -5.5, 1.94), hs("away", -5.5, 1.84), hs("home", -4.5, 1.79), hs("away", -4.5, 2.0)] } } } } };
const whOut = w.cbMapMarkets(wh);
t("whole main total 174 -> engine uses 174.5 with Cloudbet's 174.5 prices", (r => r && r.line === 174.5 && r.over === 1.95 && r.under === 1.82)(ctx.bbSportyPickLine(whOut.filter(m => m.id === "225"), "225")));
t("whole main total with no .5 line listed -> 167.5 shown, no prices", (r => r && r.line === 167.5 && r.over === null)(ctx.bbSportyPickLine([mk(167, 1.9, 1.9)], "225")));
t("a typed (wanted) whole line is never changed", ctx.bbSportyPickLine([mk(167, 1.9, 1.9), mk(167.5, 1.95, 1.85)], "225", 167).line === 167);
const whh = h.bbSportyResolveHandicapLine(whOut, "Hapoel Galil Elyon", "Hapoel Beer Sheva", NaN);
t("whole main spread -5 -> engine uses -4.5 with its prices", whh && whh.line === -4.5 && whh.homePrice === 1.79, whh);
t("half lines are untouched (UT Martin spread stays -8.5)", (x => x && x.line === -8.5)(h.bbSportyResolveHandicapLine(w.cbMapMarkets(utm), "UT Martin Skyhawks", "Northwestern State", NaN)));
{ const f = {}; vm.createContext(f); vm.runInContext(fn(html, "bbSportyFieldAllowedForLeague"), f);
  t("NCAA fills the FT handicap (Sacred Heart v Queens was left empty)", f.bbSportyFieldAllowedForLeague("hcpMarket", "ncaa") === true && f.bbSportyFieldAllowedForLeague("q1Market", "ncaa") === false); }
console.log("# BB-SLATE-PREFETCH-V1 (Worker /sporty/events + app slate ids)");
(async () => {
  const b = { URL, setTimeout, clearTimeout, Promise, JSON, Object, String, Date, calls: [] };
  vm.createContext(b);
  vm.runInContext("var BB_SPORTY_CORS = {};\nfunction bbSportyJson(o, st){ return { status: st, json: async () => o }; }\n" +
    "async function cbEventRoute(req, u, env){ calls.push(u.search); var id = u.searchParams.get('id'); if (id === '3') return { status: 502, json: async () => ({ ok: false }) }; if (id === '4') return new Promise(function(){}); return { status: 200, json: async () => ({ ok: true, data: { markets: [{ id: '225' }] }, quoteAgeMs: 0 }) }; }\n" +
    fn(worker, "cbEventsBatchRoute").replace("function cbEventsBatchRoute", "var CB_BATCH_MAX_IDS = 15;\nasync function cbEventsBatchRoute"), b);
  const ids = Array.from({ length: 20 }, (_, i) => String(i + 1)).join(",");
  const t0 = Date.now();
  const r = await b.cbEventsBatchRoute({}, new URL("https://w.example/sporty/events?fresh=1&ids=sr:match:1,1,2,3,4,bad," + ids), {});
  const js = await r.json();
  t("batch: one request returns many games, keyed sr:match:<id>, duplicates and bad ids dropped", r.status === 200 && js.events["sr:match:1"] && js.events["sr:match:2"] && !js.events["sr:match:3"]);
  t("batch: at most 15 games per request", b.calls.length === 15, b.calls.length);
  t("batch: a failed or slow game is listed as missing, never blocks the rest", js.missing.indexOf("sr:match:3") >= 0 && js.missing.indexOf("sr:match:4") >= 0 && Date.now() - t0 < 12000);
  t("batch: each game is built by the same single-event route with fresh passed through", b.calls.every(q => /fresh=1/.test(q)));
  const a = {}; vm.createContext(a);
  vm.runInContext("var BB_SLATE_PREFETCH_HORIZON_MS = 48 * 36e5;\n" + fn(html, "bbSportySlateIds"), a);
  const now = Date.now() / 1e3;
  const opts = [{ value: "" , dataset: {} }, { value: "x", dataset: { srMatchId: "37707239", eventTimestamp: String(now + 3600) } }, { value: "y", dataset: { sportyEventId: "sr:match:37689824", eventTimestamp: String(now + 7200) } }, { value: "z", dataset: { srMatchId: "37707239", eventTimestamp: String(now + 3600) } }, { value: "old", dataset: { srMatchId: "1", eventTimestamp: String(now - 7200) } }];
  const got = a.bbSportySlateIds({ options: opts });
  t("app: slate ids come from the match list (sr:match keys, no duplicates, started games skipped)", JSON.stringify(got) === JSON.stringify(["sr:match:37707239", "sr:match:37689824"]), got);
  t("Worker: the main router sends /sporty/events to the batch route (a 400 on the first deploy)", /url\.pathname === "\/sporty\/events" \|\|/.test(worker));
  t("app: Select match is wired to load the slate ahead", /fixtureSelect\.addEventListener\(t, function\(\) \{\nbbSportyPrefetchSlate\("open-list"\)/.test(html) && /bbSpEventStore\(k, \{/.test(html));
  t("empty line boxes are re-checked fresh 25 s and 75 s later while the same match is selected (BB-LINES-LATE-TOPUP-V1)", /\[25e3, 75e3\]\.forEach\(function\(delay, k\)/.test(html) && /"auto-late\|" \+ evId/.test(html));
  console.log("\ncloudbet line tests: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})();
