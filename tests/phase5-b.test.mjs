import "./no-pin-open.mjs";
/* Phase 5 batch B: audit Issues 262-279. Made-up data only, no live services.
   Run: node tests/phase5-b.test.mjs */
import fs from "node:fs"; import { readSplit } from "../tools/split-text.mjs";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const read = (p) => readSplit(p, true);
const html = read("index.html"), worker = read("new-worker.js");
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log("FAIL:", m, x === undefined ? "" : JSON.stringify(x)); } };
const between = (t, a, b) => { const i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error("not found: " + a); return t.slice(i, j); };

/* cancelled/closed markets are not "waiting" (the audit's five games) */
{
  const src = between(html, "function glance()", "function automationTiles()");
  const now = Date.now(), note = "Event cancelled, abandoned, forfeited or postponed past 48h; market voided, not graded.";
  const game = (id, hoursAgo, markets) => ({ league: "l", eventId: id, eventDateMs: now - hoursAgo * 3600e3, markets });
  const batches = [
    game("cancelled", 30, [{ pick: "OVER 1", settlementNote: note }, { pick: "OVER 2", settlementNote: note }]),
    game("mixed", 30, [{ pick: "OVER 1", result: "WIN" }, { pick: "OVER 2", settlementNote: note }]),
    game("settled", 30, [{ pick: "OVER 1", result: "WIN" }]),
    game("waiting", 3, [{ pick: "OVER 1" }]),
    game("recent", 1, [{ pick: "OVER 1" }]),
  ];
  const ctx = { window: { __bbALState: { batches } }, automationTiles: () => "", LearnerHonest: { html: () => "", brain: () => null }, Date };
  vm.createContext(ctx);
  const out = vm.runInContext(src + "\nglance();", ctx);
  ok(out.includes("Waiting for results</span><b>1 game</b>"), "262 tile counts only the game still waiting", out);
}

/* dead horizon setting gone everywhere */
{
  const yml = read(".github/workflows/shadow-slate.yml"), job = read("tools/shadow-slate-job.js");
  ok(!yml.includes("horizon_h") && !yml.includes("BB_SHADOW_HORIZON_H") && yml.includes("max:") && yml.includes("leagues:"), "263 workflow input/env removed, other inputs stay");
  ok(!job.includes("BB_SHADOW_HORIZON_H") && !job.includes("horizonH") && job.includes('new URLSearchParams({ bbShadowSlate: "1", max: String(max) })'), "263 job no longer sends horizonH");
  ok(!html.includes("horizonMs:"), "263 page no longer stores horizonMs");
}

/* overtime verdicts; hockey recipe block gone, locked srIdOf test stays */
{
  ok(!html.includes("noOt") && !worker.includes("noOt"), "264 noOt mark gone from page and server");
  ok(!html.includes('if (P === "ih") {') && html.includes('P === "ih" ||'), "265 hockey block deleted, locked srIdOf line stays");
  const src = between(worker, "function pushCleanWatch(p)", "async function pushSrFinal")
    + between(worker, "function pushVerdict(w, m)", "async function pushWatchTick");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src + "\nthis.clean = pushCleanWatch; this.verdict = pushVerdict;", ctx);
  const match = (sid, home, away, periods) => ({ status: { name: sid === 110 ? "After overtime" : "Ended", _id: sid }, matchstatus: "result", teams: { home: { name: "A" }, away: { name: "B" } }, result: { home, away }, periods });
  const watch = (g, side, line) => ctx.clean({ k: "k", ev: "123456", t: 1, pk: "p", mt: "m", side, line, g });
  const ot = match(110, 112, 108, { p3: { home: 20, away: 18 }, p4: { home: 20, away: 20 } });
  ok(ctx.verdict(watch({ s: "sum", p: "res" }, "over", 215.5), ot).st === "win", "264 OT full-game OVER 215.5 wins (220)");
  ok(ctx.verdict(watch({ s: "home", p: "res" }, "over", 104.5), ot).st === "win", "264 OT team A OVER 104.5 wins (112)");
  ok(ctx.verdict(watch({ s: "hcap", p: "res" }, "home", -3.5), ot).st === "win", "264 OT handicap -3.5 wins (by 4)");
  ok(ctx.verdict(watch({ s: "sum", p: ["p3", "p4"] }, "under", 105.5), ot).st === "win", "264 second-half UNDER still wins");
  ok(ctx.verdict(watch({ s: "sum", p: "res" }, "under", 215.5), ot).st === "loss", "264 OT losing pick says loss");
  ok(ctx.verdict(watch({ s: "sum", p: "res" }, "over", 220), ot).st === "push", "264 OT pick on the line says push");
  ok(ctx.verdict(watch({ s: "sum", p: "res" }, "over", 215.5), match(100, 112, 108)).st === "win", "264 same score without OT (status 100) wins");
  ok(!("noOt" in watch({ s: "sum", p: "res", noOt: true }, "over", 1).g), "264 server drops a noOt mark sent by an old page");
}

/* leftovers removed, check names corrected */
{
  const self = read("tests/page-self-tests.js"), wd = read("tests/run-watchdog-progress.test.mjs");
  ok(!self.includes("const _stubs") && !self.includes("Season ledger check ran without error"), "266 empty season-ledger stub block gone");
  ok(!self.includes("_unk([ [ 1, 2 ] ].concat"), "266 unused fast-list preparation gone");
  ok(self.includes('"Quarter arrays of eight games per team form a reconciled bundle"')
    && self.includes('"Quarter independence: Q1-Q3 stay independently eligible when Q4 has only four games"'), "266 quarter check names say what they check");
  ok(!wd.includes("const runFn") && !wd.includes("const finallyBlock"), "266 watchdog unused blocks gone");
  ok(!read("tests/bb-ratings.test.mjs").includes("replay, under, LIVE")
    && !read("tools/backtest-job.mjs").includes("LATER_FROM")
    && !read("tests/bb-page-absences.test.mjs").includes("node:zlib"), "266 unused imports gone");
}

/* no secret needed */
ok(html.includes("and every six hours on the server.</div>") && !html.includes("once the BB_ENGINE_USER secret is set"), "267 evidence card text corrected");

/* dead gate commands; separate booking/read refusal counters */
{
  const mod = await import("../new-worker.js");
  const Gate = mod.SportyBetGate;
  const mkGate = async () => {
    const store = new Map();
    const state = { storage: { get: async (k) => store.get(k), put: async (k, v) => { store.set(k, v); }, delete: async (k) => { store.delete(k); }, list: async () => new Map(), getAlarm: async () => null, setAlarm: async () => {}, deleteAlarm: async () => {} }, blockConcurrencyWhile: async (f) => f() };
    const g = new Gate(state, {}); await g.ready; return { g, store };
  };
  const op = async (g, body) => { const r = await g.fetch(new Request("https://sb-gate.internal/op", { method: "POST", body: JSON.stringify(body) })); return { status: r.status, js: await r.json() }; };
  const { g } = await mkGate();
  for (const dead of ["reset", "repairtick", "settle", "settletick"]) {
    const r = await op(g, { op: dead });
    ok(r.js.error === "bad_op", "268 dead command " + dead + " answers bad_op", r);
  }
  for (const live of ["repair", "repaircfg", "settlecfg", "state", "diag"]) {
    const r = await op(g, { op: live });
    ok(r.js.ok === true, "268 live command " + live + " still answers", r.js);
  }
  const mins = (ms) => Math.round(ms / 60000);
  { /* refused reads, then first refused booking: 1 minute, not 8 */
    const { g: g2, store } = await mkGate();
    for (let i = 0; i < 3; i++) await g2.noteRateLimit(30000, { kind: "list" });
    ok(mins(await g2.noteRateLimit(30000, { kind: "book" })) === 1, "269 first refused booking after refused reads waits 1 min");
    ok(store.get("gate_state").bookConsec === 1 && store.get("gate_state").consec === 3, "269 counters saved apart", store.get("gate_state"));
  }
  { /* refused bookings, then first refused read: 1 minute, not 16; a good booking resets only bookings */
    const { g: g3 } = await mkGate();
    for (let i = 0; i < 4; i++) await g3.noteRateLimit(30000, { kind: "book" });
    ok(mins(await g3.noteRateLimit(30000, { kind: "list" })) === 1, "269 first refused read after refused bookings waits 1 min");
    await g3.noteOk("book");
    ok(g3.bookConsec === 0 && g3.consec === 1, "269 good booking resets booking counter only");
    g3.bookCooldownUntil = 0; /* the earlier pause has run out */
    ok(mins(await g3.noteRateLimit(30000, { kind: "book" })) === 1, "269 booking after a good booking waits 1 min");
  }
  { /* refused bookings + 1 refused single-game read: no 6-hour event stop */
    const { g: g4 } = await mkGate();
    await g4.noteRateLimit(30000, { kind: "book" }); await g4.noteRateLimit(30000, { kind: "book" });
    await g4.noteRateLimit(30000, { kind: "event" });
    ok(!(g4.eventCooldownUntil > Date.now() + 3600e3), "269 no 6 h event stop from booking refusals");
  }
  { /* five refused reads still escalate as before: 16 minutes */
    const { g: g5 } = await mkGate();
    let ms = 0; for (let i = 0; i < 5; i++) ms = await g5.noteRateLimit(30000, { kind: "list" });
    ok(mins(ms) === 16, "269 five refused reads still wait 16 min", ms);
  }
}

/* other-side newest answer is not counted as passing */
{
  const { judge } = await import("../tools/picks-job.mjs");
  const now = Date.now();
  const market = (side) => ({ marketKey: "ft", pick: side + " 81.5", side: side.toLowerCase(), line: 81.5,
    lastFive: { form: { A: { decided: 5, hits: 3 }, B: { decided: 5, hits: 4 } }, h2h: { decided: 5, hits: 3 } } });
  const row = (side) => [{ eventId: "123", capturedAtMs: now, rule: "meetings-form-last5-1", markets: [market(side)] }];
  const pick = (side) => [{ eventId: "123", marketKey: "ft", side, line: 81.5, resultStatus: "pending", eventDate: new Date(now + 3600e3).toISOString() }];
  const other = judge(pick("over"), row("UNDER"), now);
  ok(other.onWhy["the newest answer plays the other side, the page will follow with NO PLAY"] === 1 && !other.met["meetings and form"], "270 OVER pick vs UNDER answer counted as other side", other);
  const same = judge(pick("under"), row("UNDER"), now);
  ok(same.onWhy["plays, and passes the rule when counted again"] === 1 && same.met["meetings and form"] === 1, "270 UNDER pick vs UNDER answer still passes", same);
  const team = judge([{ ...pick("team_a")[0], marketKey: "handicap" }], [{ eventId: "123", capturedAtMs: now, rule: "meetings-form-last5-1", markets: [{ marketKey: "handicap", pick: "AWAY -3.5", side: "away", line: -3.5, lastFive: market("OVER").lastFive }] }], now);
  ok(team.on === 1 && team.onWhy["the newest answer plays the other side, the page will follow with NO PLAY"] === 1, "270 team_a vs away is the other side", team);
  const oldRule = judge(pick("under"), [{ ...row("UNDER")[0], rule: "meetings-form-1" }], now);
  ok(oldRule.on === 1 && oldRule.old === 1 && oldRule.onWhy["waits to be predicted again under the rule"] === 1 && !oldRule.met["meetings and form"], "270 answer under the old rule waits to be predicted again, never passes as current", oldRule);
}

/* final-gate reasons carry the codes the learner groups by */
{
  const E = require("../shared/bb-evidence-engine.js");
  const whyLine = html.split("\n").find((l) => l.startsWith("var why = r.reason"));
  ok(whyLine.includes("FORM_FAIL") && whyLine.includes("H2H_SUPPORT_FAIL") && !whyLine.includes("H2H FINAL GATE"), "271 why line uses first-check codes", whyLine);
  ok(E.categorizeReason("RECENT FORM: FORM_FAIL — the last five games do not back this pick: x.").id === "MEETINGS_FORM", "271 form refusal groups as MEETINGS_FORM");
  ok(E.categorizeReason("H2H QUALIFICATION: H2H_SUPPORT_FAIL — only 2 of 5 decided same-market meetings support this pick; 3 of 5 required (0 push(es) excluded).").id === "MEETINGS_FORM", "271 meetings refusal groups as MEETINGS_FORM");
}

/* repeated chunk repairs a failed latest-pointer write; older repeat does not move it back */
{
  const mod = await import("../new-worker.js");
  const store = new Map(); let failLatest = 1;
  const bucket = {
    get: async (k) => store.has(k) ? { text: async () => store.get(k), json: async () => JSON.parse(store.get(k)) } : null,
    put: async (k, v) => { if (k.endsWith("ledger/latest.json") && failLatest > 0) { failLatest--; throw new Error("made-up write failure"); } store.set(k, String(v)); },
    delete: async (k) => { store.delete(k); },
    list: async (o) => ({ objects: [...store.keys()].filter((k) => k.startsWith(o.prefix)).map((k) => ({ key: k, size: store.get(k).length })), truncated: false }),
  };
  const env = { BRAIN_BUCKET: bucket };
  const send = async (runId, savedAt) => {
    const body = JSON.stringify({ chunkSchema: "bb-hist-ledger-chunks-v1", runId, seq: 0, total: 1, savedAt, games: { g1: [1] }, fingerprint: "fp-" + runId });
    const sha = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)))].map((b) => b.toString(16).padStart(2, "0")).join("");
    const r = await mod.default.fetch(new Request("https://bb.local/hist-sync/v1/ledger-chunk", { method: "POST", headers: { "X-Engine-User": "phase5buser", "X-Content-SHA256": sha, "Content-Type": "application/json" }, body }), env, { waitUntil: () => {} });
    return { status: r.status, js: await r.json().catch(() => null) };
  };
  const latest = () => { const v = [...store.entries()].find(([k]) => k.endsWith("ledger/latest.json")); return v ? JSON.parse(v[1]) : null; };
  let threw = false;
  try { await send("r3", "2026-12-25T10:00:00.000Z"); } catch (_e) { threw = true; }
  ok(threw || !latest(), "272 first send fails on the pointer write", latest());
  const again = await send("r3", "2026-12-25T10:00:00.000Z");
  ok(again.js && again.js.chunkCompleted === true && latest() && latest().runId === "r3", "272 repeated part completes and pointer names r3", { again, latest: latest() });
  /* an older sealed run repeated afterwards must not move the pointer back */
  failLatest = 0;
  await send("r2", "2026-12-24T10:00:00.000Z"); /* seals r2; its own completion writes pointer (pre-existing path) */
  store.set([...store.keys()].find((k) => k.endsWith("ledger/latest.json")), JSON.stringify({ runId: "r3", savedAt: "2026-12-25T10:00:00.000Z" }));
  const oldAgain = await send("r2", "2026-12-24T10:00:00.000Z");
  ok(oldAgain.js.chunkCompleted === true && latest().runId === "r3", "272 repeated older part does not move pointer back", latest());
}

/* 273 + 274 */
{
  const { WAYS } = await import("../tools/settings-core.mjs");
  ok(WAYS[7] === "same, league's own weights" && read("tools/settings-core.mjs").includes(`["ratings + settings, league's own weights", 7]`), "273 row 7 named for league's own weights");
  const sim = require("../tools/learner-sim.js"), E = require("../shared/bb-evidence-engine.js");
  ok(sim.SCENARIOS.neutral.p() === E.MIN_WIN_RATE && sim.SCENARIOS.invalid_identity.p() === E.MIN_WIN_RATE, "274 neutral scenarios at the learner's break-even");
  const mid = sim.SCENARIOS.noise.p(0, 0, () => 0.5);
  ok(Math.abs(mid - E.MIN_WIN_RATE) < 1e-12, "274 noise centred on break-even", mid);
}

/* dead merge steps gone, key is the signature */
{
  ok(!worker.includes("const activeKeys") && worker.includes("return makeTrackedSignature(safe);"), "275 dead merge steps removed");
  const src = between(worker, "function makeTrackerActiveMergeKey", "__name(makeTrackerActiveMergeKey");
  const ctx = { ensureTrackedPickKeys: (p) => p, makeTrackedSignature: (p) => "sig:" + (p.eventId || "") };
  vm.createContext(ctx);
  ok(vm.runInContext(src + "\nmakeTrackerActiveMergeKey({ eventId: '7' });", ctx) === "sig:7", "275 merge key is the tracked signature");
}

/* history names the pooled champion when there is one, else the default */
{
  const shared = read("shared/bb-evidence-engine.js");
  const src = between(shared, "  function settingOf", "  function incumbentKey");
  const ctx = { LIVE_BASELINE: {}, cfgId: () => "cfg", sameCfg: () => false, fingerprintOf: (s) => s };
  vm.createContext(ctx);
  vm.runInContext(src + "\nthis.withoutOwn = withoutOwn;", ctx);
  const pooled = { entries: { "threshold:ALL|ft": { champion: { version: 6, value: 4.3 } } } };
  const e = { kind: "threshold", scope: "l1|ft" };
  ok(ctx.withoutOwn(pooled, e, "stays live") === "champion v6 of all leagues stays live", "276 challenger loss names pooled champion");
  ok(ctx.withoutOwn(pooled, e, "is live again") === "champion v6 of all leagues is live again", "276 rollback names pooled champion");
  ok(ctx.withoutOwn({ entries: {} }, e, "stays live") === "default stays live", "276 without pooled champion it is the default");
  ok(html.includes("withoutOwn(reg, e, \"stays live\")") && html.includes("withoutOwn(reg, e, \"is live again\")"), "276 page copy synced");
}

/* Team A away turns the live score on both screens */
{
  const src = between(html, "function bbLiveTeamAIsAway(p)", "function bbLiveOvertimeLabel");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src + "\nthis.turned = bbLiveTeamAIsAway;", ctx);
  const away = { homeId: "2", snapshot: { fixtureMeta: { homeAwayReversedWarning: true, homeId: "1", awayId: "2" } } };
  const home = { homeId: "1", snapshot: { fixtureMeta: { homeAwayReversedWarning: false, homeId: "1", awayId: "2" } } };
  ok(ctx.turned(away) === true && ctx.turned(home) === false && ctx.turned({}) === false, "277 turned pick detected, home pick unchanged");
  ok(html.includes("_liveTurned ? _qAv : _qHv") && html.includes("_liveTurned ? _liveInfo.awayScore : _liveInfo.homeScore")
    && html.includes("if (bbLiveTeamAIsAway(p)) { var h0 = h; h = a; a = h0; }"), "277 quarters, tracked score and Results score all turn");
}

/* both slow last steps are named late (timers scaled x1/100) */
{
  const ctx = {
    window: {}, document: { getElementById: () => null }, navigator: { onLine: true }, console,
    setTimeout: (f, ms) => setTimeout(f, Math.max(1, ms / 100)), clearTimeout,
  };
  ctx.window.fetch = async () => ({ status: 200 });
  vm.createContext(ctx);
  vm.runInContext(read("shared/raid.js"), ctx);
  const slow = (ms) => () => new Promise((r) => setTimeout(r, ms));
  const rep = await ctx.window.engineRaid.run({
    log: () => {}, open: () => [], first: [], jobs: [["job", async () => {}]],
    last: [["one", slow(46)], ["two", slow(95)]], after: [],
  });
  ok(rep && rep.late.includes("one") && rep.late.includes("two"), "278 both slow last steps named late", rep && rep.late);
  ok(html.includes("{ let open = true, one = cfg.last[i];"), "278 page copy synced");
}

/* a hung ratings request times out and the next pull tries again */
{
  const src = between(html.slice(html.indexOf('id="bb-team-ratings-v1"')), "function pull(force) {", "function seasons(file)");
  let fetches = 0, timer = null;
  const ctx = {
    BB_WORKER_BASE_URL: "https://example.invalid", localStorage: { setItem: () => {} },
    AbortController, DecompressionStream, Response, console,
    setTimeout: (f, ms) => { timer = { f, ms }; return 1; }, clearTimeout: () => { timer = null; },
    fetch: (url, opts) => { fetches++; return new Promise((_res, rej) => { opts.signal.addEventListener("abort", () => rej(new Error("aborted"))); }); },
  };
  vm.createContext(ctx);
  vm.runInContext("var busy = null, st = { file: null, at: 0, error: null, newSeasons: 0 }, EVERY_MS = 3 * 3600e3;\n"
    + "function seasons(f) { return 0; }\n" + src + "\nthis.pull = pull; this.state = () => ({ busy: !!busy, error: st.error });", ctx);
  const first = ctx.pull(true);
  ok(fetches === 1 && timer && timer.ms === 15000, "279 request carries a 15 s limit", timer && timer.ms);
  timer.f(); /* the limit fires */
  await first;
  ok(ctx.state().busy === false && /aborted/.test(ctx.state().error || ""), "279 hung request ends and frees busy", ctx.state());
  const second = ctx.pull(true);
  ok(fetches === 2, "279 next pull fetches again", fetches);
  timer.f(); await second;
}

console.log("phase5-b: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
