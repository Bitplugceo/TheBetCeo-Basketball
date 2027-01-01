// LOCKED #106 LOCKED #107 Diana 2 Jan 2027: NO PLAY shows NaN for Model Grade.
// Diana 1 Jan 2027 screenshot: Raptors v Clippers 1H total 105.5 offered on
// SportyBet, engine said "Not offered on SportyBet", Model Grade NaN.
import fs from "node:fs";
import { joinLines, sportyCopy } from "../worker/book-lines.js";
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log("FAIL", m); };
const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");
const T = Date.parse("2027-01-01T18:07:00Z"), M = 60e3;
const names = { home: "Toronto Raptors", away: "LA Clippers" };
const copy = (book, ageMin, p, own) => ({ book, at: T - ageMin * M, home: names.home, away: names.away, p, shut: {}, own: own || {} });

// SportyBet snapshot for a tomorrow game is kept up to 8h by design; the
// catalogue flag must survive past the 90-minute line-freshness window.
{
  const bang = copy("bangbet", 1, { "68|105.5": [1.86, 1.95], "225|219.5": [1.9, 1.9], "90|110.5": [1.9, 1.9], "236:1|55.5": [1.9, 1.9], "227|112.5": [1.9, 1.9], "228|107.5": [1.9, 1.9], "69|56.5": [1.9, 1.9], "70|49.5": [1.9, 1.9] });
  const sporty = copy("sportybet", 180, { "68|105.5": [1.86, 1.95] }, { "68|105.5": "total=105.5", "225|219.5": "total=219.5", "90|110.5": "total=110.5", "236:1|55.5": "quarternr=1|total=55.5", "227|112.5": "total=112.5", "228|107.5": "total=107.5", "69|56.5": "total=56.5", "70|49.5": "total=49.5" });
  const J = joinLines([bang, sporty], names, T);
  const byId = id => (J.markets || []).find(m => String(m.id) === id);
  ok(byId("68") && byId("68").sporty === true, "1H total exact line sporty=true from 3h catalogue");
  ok(byId("68") && /1st half/.test(byId("68").desc), "68 is 1st half total");
  for (const [id, word] of [["225", /Total/], ["90", /2nd half/], ["236", /1st quarter/], ["227", /Toronto Raptors total/], ["228", /LA Clippers total/], ["69", /1st half - Toronto/], ["70", /1st half - LA/]])
    ok(byId(id) && byId(id).sporty === true && word.test(byId(id).desc), id + " mapping + sporty flag: " + (byId(id) || {}).desc);
}
// Market offered at a different line: market flag true, exact-line flag false.
{
  const J = joinLines([copy("bangbet", 1, { "68|105.5": [1.9, 1.9] }),
    copy("sportybet", 180, {}, { "68|104.5": "total=104.5" })], names, T);
  const m = J.markets.find(x => String(x.id) === "68");
  ok(m && m.sportyMarket === true && m.sporty !== true, "market offered, exact line not: sportyMarket only");
}
// Catalogue older than the 8h snapshot keep window does not count.
{
  const J = joinLines([copy("bangbet", 1, { "68|105.5": [1.9, 1.9] }),
    copy("sportybet", 481, {}, { "68|105.5": "total=105.5" })], names, T);
  const m = J.markets.find(x => String(x.id) === "68");
  ok(m && m.sporty !== true && m.sportyMarket !== true, "catalogue >8h does not count");
}
// sportyCopy itself keys 68 correctly from a SportyBet-shaped market.
{
  const s = sportyCopy({ estimateStartTime: T + 7 * 3600e3, homeTeamName: names.home, awayTeamName: names.away,
    markets: [{ id: "68", specifier: "total=105.5", status: 0, outcomes: [{ id: "12", odds: "1.86", isActive: 1 }, { id: "13", odds: "1.95", isActive: 1 }] }] }, T);
  ok(s.own["68|105.5"] === "total=105.5" && !!s.p["68|105.5"], "sportyCopy 68|105.5");
}
// Full-close must not kill a pick whose SportyBet flag is not stamped yet;
// only an explicit not-listed flag kills. Grade must survive a NO PLAY stop.
{
  const src = read("parts/08-engine/37-bb-full-close.js");
  const win = {};
  new Function("window", src)(win);
  const unknown = { marketKey: "h1", pick: "OVER 105.5", winProbability: 0.62, confidence: "B" };
  win.BBFullClose.apply([unknown], T);
  ok(unknown.pick === "OVER 105.5", "unknown sporty flag does not kill pick in full-close");
  const listed = { marketKey: "h1", pick: "OVER 105.5", winProbability: 0.62, sportyListed: true, confidence: "B" };
  win.BBFullClose.apply([listed], T);
  ok(listed.pick === "OVER 105.5" && listed.bookable === true, "listed pick stands");
  const unlisted = { marketKey: "h1", pick: "OVER 105.5", winProbability: 0.62, sportyListed: false, confidence: "B" };
  win.BBFullClose.apply([unlisted], T);
  ok(unlisted.pick === "NO PLAY" && unlisted.confidence === "B", "explicit unlisted NO PLAY, grade preserved");
}
// Price/SportyBet pass runs before full-close in the display pipeline, and
// the stash propagation carries sporty + sportyMarket.
{
  const pipe = read("parts/09-predict/22-run-engine-9-final-picks-for-display-03.js");
  ok(pipe.indexOf("bbPricePass(finalPicksForDisplay") >= 0 &&
     pipe.indexOf("bbPricePass(finalPicksForDisplay") < pipe.indexOf("BBFullClose.apply"),
     "bbPricePass before BBFullClose.apply in display pipeline");
  const price = read("parts/05-games-and-lines/17-apply-main-lines-03.js");
  ok(/sportyMarketListed/.test(price) && /ladder/.test(price), "market-listed derived from ladder sporty flags");
  const more = read("shared/more-markets.js");
  ok(/sporty: m\.sporty === true/.test(more), "more-markets rows carry sporty flag");
  const rows = read("parts/09-predict/09-build-result-rows.js");
  ok(/confText = isNoPlay \? "NaN"/.test(rows), "Model Grade is NaN on NO PLAY (owner 2 Jan 2027, LOCKED #106)");
}
// --- A2/C1/C2/C3/C5/A3/A4 proved-fault regressions (1 Jan 2027) ---
import { BBS_MARKETS, bbsListPath } from "../worker/bb-snapshot.js";
import { NAMES, MORE } from "../worker/books-sport.js";
// C1: every page-box market is requested in the SportyBet catalogue, incl.
// quarter team totals and highest/lowest quarter.
{
  for (const id of ["756", "757", "1193", "1195"])
    ok(BBS_MARKETS.includes(id) && bbsListPath(1).includes(id), "catalogue requests " + id);
  for (const id of Object.keys(NAMES))
    ok(BBS_MARKETS.includes(id), "page box " + id + " in catalogue request");
  // more-markets: sporty explicitly false when SportyBet does not confirm
  const J = joinLines([copy("bangbet", 1, { "292|219.5": [2, 2, 2, 2] })], names, T, false, MORE);
  const m = J.markets.find(x => String(x.id) === "292");
  ok(m && m.sporty === false && m.sportyMarket === false, "more market sporty=false if not confirmed");
}
// A2: catalogue window aligns snapshot keep (near game 4h, far game 8h) and
// a stale catalogue is distinct from not-offered.
{
  const bang = copy("bangbet", 1, { "68|105.5": [1.9, 1.9] });
  const near = Object.assign(copy("sportybet", 300, {}, { "68|105.5": "total=105.5" }), { start: T + 2 * 3600e3 });
  let m = joinLines([bang, near], names, T).markets.find(x => String(x.id) === "68");
  ok(m && m.sporty !== true && m.sportyStale === true, "near game catalogue 5h old: stale, distinct");
  const far = Object.assign(copy("sportybet", 300, {}, { "68|105.5": "total=105.5" }), { start: T + 20 * 3600e3 });
  m = joinLines([bang, far], names, T).markets.find(x => String(x.id) === "68");
  ok(m && m.sporty === true, "far game catalogue 5h old still counts (8h keep)");
  const none = joinLines([bang], names, T).markets.find(x => String(x.id) === "68");
  ok(none && none.sporty === false && none.sportyMarket === false && none.sportyStale !== true,
     "no catalogue copy: explicit false, not stale");
}
// C2/C3: SportyBet favourite is the main line, authoritative over Bangbet's
// price-closest main; favourite flag survives sportyCopy.
{
  const ev = { estimateStartTime: T + 7 * 3600e3, homeTeamName: names.home, awayTeamName: names.away, markets: [
    { id: "68", specifier: "total=104.5", status: 0, favourite: 0, outcomes: [{ id: "12", odds: "1.7", isActive: 1 }, { id: "13", odds: "2.1", isActive: 1 }] },
    { id: "68", specifier: "total=105.5", status: 0, favourite: 1, outcomes: [{ id: "12", odds: "1.86", isActive: 1 }, { id: "13", odds: "1.95", isActive: 1 }] },
    { id: "68", specifier: "total=106.5", status: 0, favourite: 0, outcomes: [{ id: "12", odds: "2.1", isActive: 1 }, { id: "13", odds: "1.7", isActive: 1 }] }] };
  const s = sportyCopy(ev, T - 180 * M);
  ok(s.fav && s.fav["68|105.5"], "sportyCopy keeps favourite flag");
  const bang = copy("bangbet", 1, { "68|104.5": [1.9, 1.9], "68|105.5": [1.8, 2.0], "68|106.5": [2.0, 1.8] });
  const J = joinLines([bang, s], names, T);
  const main = J.markets.find(x => String(x.id) === "68" && x.cbMain);
  ok(main && /total=105\.5/.test(main.specifier) && main.favourite === 1,
     "SportyBet favourite main authoritative over Bangbet main: " + (main || {}).specifier);
}
// C5: canonical specifier everywhere in the basketball pipeline: order,
// separator and numeric spelling do not change identity.
{
  const s = sportyCopy({ estimateStartTime: T + 7 * 3600e3, homeTeamName: names.home, awayTeamName: names.away,
    markets: [{ id: "236", specifier: "quarternr=01&total=55.50", status: 0, favourite: 1,
      outcomes: [{ id: "12", odds: "1.9", isActive: 1 }, { id: "13", odds: "1.9", isActive: 1 }] }] }, T);
  ok(Object.values(s.own).includes("quarternr=1|total=55.5"), "sportyCopy own specifier canonical: " + JSON.stringify(s.own));
  const J = joinLines([copy("bangbet", 1, { "236:1|55.5": [1.9, 1.9] }),
    Object.assign(copy("sportybet", 180, {}, { "236:1|55.5": "total=55.50|quarternr=1" }), { start: T + 20 * 3600e3 })], names, T);
  const m = J.markets.find(x => String(x.id) === "236");
  ok(m && m.specifier === "quarternr=1|total=55.5" && m.sporty === true, "joined specifier canonical: " + (m || {}).specifier);
  const ladder = read("parts/05-games-and-lines/17-apply-main-lines-03.js");
  ok(/bbCanonSpec/.test(ladder), "ladder matching canonicalises specifier");
  const stash = read("parts/05-games-and-lines/18-auto-apply-event.js");
  ok(/sportyMarket/.test(stash) && /bbCanonSpec/.test(stash), "stash threads sportyMarket + canonical match");
}
// C3: no fabricated .5 main line in bbSportyMainLine.
{
  const src = read("parts/05-games-and-lines/04-sporty-main-line-02.js");
  ok(!/main \+ \.5/.test(src) && !/Math\.floor\(mid/.test(src), "no fabricated .5 main line");
}
// A3: NO PLAY row still shows model grade; force-no-play preserves grade+pick.
{
  const rows2 = read("parts/09-predict/09-build-result-rows-02.js");
  ok(!/_confDisplay = isNoPlay \? "NaN"/.test(rows2), "result row grade not forced NaN on NO PLAY");
  const force = read("parts/08-engine/21-apply-sibling-market-contradiction-gate.js");
  ok(/modelGrade/.test(force) && /blockedPick/.test(force), "force NO PLAY preserves modelGrade + blockedPick");
}
// A4: league scope one row per game; shadow capture keeps grade+chance.
{
  const scopes = read("parts/12-learner/64-edge-lab-2-replay-scope-02.js");
  ok(/one row per game/.test(scopes), "lg scope collapses to one row per game");
  const ledger = read("parts/12-learner/63-edge-lab-1-ledger-rows-03.js");
  ok(/game:/.test(ledger), "ledger rows carry game identity");
  const gate = read("parts/12-learner/64-edge-lab-2-replay-scope-04.js");
  ok(/shadowWinProbability/.test(gate), "auto-pause preserves shadow chance for capture");
  const cap = read("parts/12-learner/27-learner-11-al-capture-prediction-batch-02.js");
  ok(/modelGrade/.test(cap) && /shadowWinProbability/.test(cap), "capture keeps model grade + shadow chance");
  const cfg = read("parts/12-learner/63-edge-lab-1-ledger-rows.js");
  ok(/lg: \{\s*min: 30,\s*recent: 20,\s*recentMax: \.35/.test(cfg), "auto-pause thresholds unchanged");
}
// Live fail 1 Jan 19:42 device browser: grade still NaN on NO PLAY and 1H
// still "Not offered". The renderer (rows-02) and the grade-NaN observer
// both forced NaN on any NO PLAY row, whatever the model grade was.
{
  const rows2 = read("parts/09-predict/09-build-result-rows-02.js");
  ok(!/isNoPlay \? "NaN"/.test(rows2), "renderer does not force NaN grade on NO PLAY");
  const enf = read("parts/08-engine/32-enforce-grade-nan.js");
  const F = new Function(enf.replace(/\(function bbGradeNaNObserver[\s\S]*$/, "") + ";return bbEnforceGradeNaN;")();
  const cell = t => ({ textContent: t, className: "" });
  const table = { rows: [{ cells: [] }, { cells: [cell("1H Total"), cell("111.8"), cell("+6.3"), cell("B"), cell("NO PLAY ⓘ")] },
    { cells: [cell("FT"), cell("221.9"), cell("+2.4"), cell("NaN"), cell("NO PLAY ⓘ")] }] };
  F(table);
  ok(table.rows[1].cells[3].textContent === "NaN", "grade observer forces NaN on NO PLAY row (LOCKED #106)");
  ok(table.rows[2].cells[3].textContent === "NaN", "unrated row stays NaN");
}
// bbPricePass: main-line record may miss its own sporty flag when the parsed
// specifier does not match the market specifier exactly; the ladder row for
// the same line carries the flag and must count. Handicap: hcpFrom sporty
// flag counts even when its specifier carries no parseable hcp= value.
{
  const src = read("parts/08-engine/36-more-markets.js").slice(0, read("parts/08-engine/36-more-markets.js").indexOf("/* the last five"))
    + read("parts/05-games-and-lines/17-apply-main-lines-03.js");
  const stash = { a: { at: 1, eventId: "9", fixture: "f", prices: [], hcp: { line: -4.5, a: 1.4, b: 2.6 }, hcpFrom: { sporty: true },
    lines: { h1Market: { line: 105.5, marketId: "68", specifier: "total=105.5",
      ladder: [{ line: 104.5, specifier: "total=104.5", sporty: true, sportyMarket: true },
               { line: 105.5, specifier: "total=105.5", sporty: true, sportyMarket: true }] } } } };
  const win = { __bbSportyVerifiedEvent: { eventId: "9", fixture: "f", league: "nba" }, __bbLineStash: stash };
  const run = new Function("window", "PriceRule", "document", "BB_BUFFER_MARKETS", "bbStrictFinite", "bbSportyIsEstimatedMarket",
    src + ";return bbPricePass;")(win, { of: () => null, price: () => null }, { getElementById: () => ({ value: "f" }) },
    { h1: "h1Market" }, v => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v)), () => false);
  const picks = [{ marketKey: "h1", line: 105.5, pick: "OVER 105.5", winProbability: 0.62 },
                 { marketKey: "handicap", line: -4.5, pick: "TEAM A -4.5", winProbability: 0.62 }];
  run(picks, "nba");
  ok(picks[0].pick === "OVER 105.5" && picks[0].sportyListed === true, "ladder sporty flag counts for main line");
  ok(picks[1].pick === "TEAM A -4.5" && picks[1].sportyListed === true, "handicap sporty flag counts without hcp= specifier");
}
// 1 Jan late: synthetic/alt parsed ids must match canonical catalogue ids.
{
  const src = read("parts/05-games-and-lines/17-apply-main-lines-03.js");
  const fn = new Function("bbCanonSpec", src + "; return { bbCanonMarketId, bbBufferLadderOf };")(
    s => String(s || "").split(/[|&]/).filter(Boolean).sort().join("|"));
  ok(fn.bbCanonMarketId("__q236_1", "total=52.5").id === "236", "q1 synthetic -> 236");
  ok(fn.bbCanonMarketId("__q236_2", "total=52.5").spec.includes("quarternr=2"), "q2 spec quarternr");
  ok(fn.bbCanonMarketId("60018", "total=105.5").id === "68", "alt 60018 -> 68 1H");
  ok(fn.bbCanonMarketId("60020", "total=49.5").id === "70", "alt 60020 -> 70 team B 1H");
  const lad = fn.bbBufferLadderOf([{ id: "236", specifier: "quarternr=1|total=52.5", sporty: true, sportyMarket: true }], { mid: "__q236_1", specifier: "total=52.5", line: 52.5 });
  ok(lad.length === 1 && lad[0].sporty === true, "q1 ladder sporty flag via canonical id");
  ok(/mainLineOnly === false/.test(src) && /Not the main line/.test(src), "main-line only gate present");
  const gsrc = read("parts/08-engine/18-apply-grade-gate.js");
  ok(!/p\.modelGrade = "C"; return "C"/.test(gsrc), "no grade floor C for projected NO PLAY row (owner 2 Jan 2027)");
  ok(/NO PLAY[\s\S]{0,120}UNRATED/.test(gsrc), "NO PLAY row grade is UNRATED so the cell shows NaN (owner 2 Jan 2027)");
  const rsrc = read("parts/09-predict/09-build-result-rows.js");
  ok(/isNoPlay \? "NaN"/.test(rsrc), "result rows show NaN grade beside NO PLAY, never A/B/C");
  const esrc = read("parts/08-engine/32-enforce-grade-nan.js");
  ok(/NO PLAY/.test(esrc) && /cells\[3\]\.textContent = "NaN"/.test(esrc), "grade enforcer forces NaN on NO PLAY rows");
  const tsrc = read("parts/10-tracked-picks/19-render-tracked-picks-02.js");
  ok(/bbIsNoPlayTracked/.test(tsrc) && /visiblePicks[\s\S]{0,300}!bbIsNoPlayTracked/.test(tsrc), "NO PLAY games do not show in tracked picks table at all (owner 2 Jan 2027)");
  const fsrc = read("parts/05-games-and-lines/13-sporty-fetch-event-03.js");
  ok(/sportyMarket: m\.sportyMarket === true/.test(fsrc) && /sportyStale: m\.sportyStale === true/.test(fsrc), "event fetch keeps catalogue sportyMarket/sportyStale flags (stale refresh fix)");
  ok(/favourite: m\.favourite/.test(fsrc) && /cbMain: m\.cbMain === true/.test(fsrc), "event fetch keeps main-line favourite flags");
  const css = read("parts/18-look/03-engine-3-tracked-picks-table-dark-mode.css");
  ok(css.includes("td:not(.conf-a):not(.conf-b):not(.conf-c)"), "grade cell background not erased on NO PLAY rows");
}
console.log(`bb-sporty-catalogue-fix late: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
