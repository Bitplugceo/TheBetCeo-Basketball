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
  const sporty = copy("sportybet", 180, { "68|105.5": [1.86, 1.95] }, { "68|105.5": "total=105.5", "225|219.5": "total=219.5", "90|110.5": "total=110.5", "236:1|55.5": "total=55.5|quarternr=1", "227|112.5": "total=112.5", "228|107.5": "total=107.5", "69|56.5": "total=56.5", "70|49.5": "total=49.5" });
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
  ok(!/confText = isNoPlay/.test(rows), "Model Grade shows A/B/C even on NO PLAY (NaN only when unrated)");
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
  ok(table.rows[1].cells[3].textContent === "B", "grade observer keeps B on NO PLAY row");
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
console.log((fail ? "FAIL" : "PASS") + " bb-sporty-catalogue-fix: " + pass + " passed, " + fail + " failed");
process.exit(fail ? 1 : 0);
