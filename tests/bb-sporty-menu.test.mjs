/* One game of SportyBet is read in full, once, in the place of a reading of the list: no request is added, and no line or price is kept. Made-up games only. */
import "./no-pin-open.mjs"; import fs from "node:fs"; import * as BBS from "../worker/bb-snapshot.js";
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("FAIL " + n + (d !== undefined ? " | " + JSON.stringify(d).slice(0, 500) : "")); } };
const src = fs.readFileSync(new URL("../parts/19-server/10a-sporty-menu.js", import.meta.url), "utf8"), T = Date.UTC(2027, 0, 5, 12), M = 6e4;
const read = async (B, k) => { const o = await B.get(k); return o ? JSON.parse(await o.text()) : null; };
const parse = (o) => { let j = null; try { j = JSON.parse(o.text); } catch (_e) { j = null; } return { biz: j && j.bizCode != null ? j.bizCode : null, rateLimited: o.status === 429 }; };
const F = new Function("BBS", "bbReadJson", "sbParseUpstream", "BB_SPORTY_BASE", "BB_TENNIS_READ_HEADERS", "BB_SPORTY_HEADERS", src + ";return { tick: bbMenuTick, KEY: BB_MENU_KEY };")(BBS, read, parse, "https://s.test/", { t: 1 }, { b: 1 });
const ev = (n, h, size) => ({ eventId: "sr:match:" + n, homeTeamName: "Reds", awayTeamName: "Blues", estimateStartTime: T + h * 36e5, totalMarketSize: size, __tn: "NBA" });
const make = (meta = {}, snap = {}) => { const m = new Map(), B = { get: async (k) => (m.has(k) ? { text: async () => m.get(k) } : null), put: async (k, v) => { m.set(k, String(v)); } }; m.set(BBS.BBS_PREFIX + "meta.json", JSON.stringify({ lastAt: T - 11 * M, lastOkAt: T - 11 * M, lastErr: null, dayCount: 7, ...meta })); m.set(BBS.BBS_PREFIX + "snap.json", JSON.stringify({ v: 1, nPages: 1, pageAt: { 1: T - 31 * M }, events: [ev(1, 5, 80), ev(2, 6, 300), ev(3, 80, 900)], ...snap })); return { env: { BRAIN_BUCKET: B }, m, j: (k) => JSON.parse(m.get(k) || "null") }; };
const good = { status: 200, text: JSON.stringify({ bizCode: 10000, data: { homeTeamName: "Reds", awayTeamName: "Blues", markets: [{ id: "777", name: "Handicap & total", specifier: "hcp=-3.5|total=160.5", outcomes: [{ id: "1", desc: "Reds (-3.5) & over", odds: "3.1" }] }, { id: "777", name: "Handicap & total", specifier: "hcp=-4.5|total=160.5", outcomes: [] }] } }) };
{
  const w = make(), asked = [], ask = async (u) => { asked.push(u); return good; };
  ok("the turn goes to the menu of the game with the most markets that starts soon", (await F.tick(w.env, T, ask)) === true && asked.length === 1 && asked[0].includes("sr%3Amatch%3A2"), asked);
  const k = w.j(F.KEY), meta = w.j(BBS.BBS_PREFIX + "meta.json"); ok("names, numbers and outcomes are kept, without the teams, a line of the pick or a price", k.markets[777].n === 2 && k.markets[777].outcomes[0].join() === "1,{home} (-3.5) & over" && !JSON.stringify(k).includes("3.1") && !/Reds|Blues/.test(JSON.stringify(k)), k);
  ok("it counts as a reading: the list waits its ten minutes and the day's count goes up", meta.dayCount === 8 && meta.lastAt === T && !BBS.bbsDue(w.j(BBS.BBS_PREFIX + "snap.json"), meta, T + 5 * M).due, meta);
  ok("never a second time", (await F.tick(w.env, T + 864e5, ask)) === false && asked.length === 1);
}
for (const [n, meta, snap] of [["while SportyBet refuses", { lastErr: "rate_limited" }], ["during a pause", { pausedUntil: T + M }], ["when the ten minutes are not over", { lastAt: T - 3 * M }], ["when the list is fresh", {}, { pageAt: { 1: T - 5 * M } }], ["when the day is full", { dayCount: BBS.BBS_DAILY_CAP }]]) { const w = make(meta, snap); let n2 = 0; ok("nothing is asked " + n, (await F.tick(w.env, T, async () => { n2++; return good; })) === false && n2 === 0); }
{
  const w = make(); await F.tick(w.env, T, async () => ({ status: 429, text: "" })); const meta = w.j(BBS.BBS_PREFIX + "meta.json"); ok("a refusal pauses the reader like any other", meta.pausedUntil === T + BBS.BBS_PAUSE0_MS && meta.limitedTotal === 1 && w.j(F.KEY).markets === null, meta);
  let n = 0; await F.tick(w.env, T + 36e5, async () => { n++; return good; }); ok("and it is not tried again within six hours", n === 0);
  const g = make(); ok("a closed gate asked nothing, so nothing is counted", (await F.tick(g.env, T, async () => ({ status: 429, text: "", gate: "cooldown" }))) === false && g.j(BBS.BBS_PREFIX + "meta.json").dayCount === 7);
}
ok("the server gives the menu its turn before the list", /const menu = await bbMenuTick\([\s\S]{0,300}const r = menu \? null : await bbSnapshotCron\(/.test(fs.readFileSync(new URL("../parts/19-server/22-worker-v3-default.js", import.meta.url), "utf8")));
console.log(`menu tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
