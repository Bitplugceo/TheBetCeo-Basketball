#!/usr/bin/env node
/* BB-DO-BUDGET-V1 tests: the SportyBetGate Durable Object must never schedule its alarm in
   the past (tight re-fire loop that exhausted the free-tier 100,000 daily DO requests on
   2026-12-13), must sleep until the next rescan when there is nothing to do, and the live
   feed route must share one upstream fetch between nearby polls. */
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

let pass = 0, fail = 0;
function t(name, ok, detail) {
  if (ok) { pass++; console.log("  ok  " + name); }
  else { fail++; console.log("  FAIL " + name + (detail !== undefined ? " :: " + JSON.stringify(detail) : "")); }
}

function fakeState() {
  const store = new Map();
  const st = {
    alarms: [],
    storage: {
      get: async k => store.get(k),
      put: async (k, v) => { store.set(k, v); },
      delete: async k => store.delete(k),
      list: async () => new Map(),
      getAlarm: async () => (st.alarms.length ? st.alarms[st.alarms.length - 1] : null),
      setAlarm: async at => { st.alarms.push(Number(at)); }
    },
    blockConcurrencyWhile: async fn => fn()
  };
  return st;
}
function bucket(flagMode) {
  return {
    get: async key => {
      if (flagMode === "throw") throw new Error("r2 unavailable");
      if (key === "maintenance/v1/flag.json") {
        const body = JSON.stringify({ schema: "bb-maintenance-v1", enabled: false, at: Date.now(), by: "test" });
        return { text: async () => body, json: async () => JSON.parse(body) };
      }
      return null;
    },
    put: async () => ({}),
    list: async () => ({ objects: [], truncated: false }),
    head: async () => null
  };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bb-do-"));
  const file = path.join(tmp, "worker.mjs");
  fs.copyFileSync(path.join(__dirname, "..", "new-worker.js"), file);
  const mod = await import("file://" + file);
  const Gate = mod.SportyBetGate;

  console.log("# stale nextAlarmAt while the maintenance flag is unreadable");
  {
    const state = fakeState();
    const gate = new Gate(state, { BRAIN_BUCKET: bucket("throw") });
    await gate.ready;
    const past = Date.now() - 3600000;
    gate.repCfg = { enabled: true, userKey: "testuser01" };
    gate.repSt = { phase: "done", queue: [], nextAlarmAt: past, counts: {} };
    gate.settleCfg = { enabled: true, userKey: "testuser01" };
    gate.settleSt = { phase: "done", nextAlarmAt: past, counts: {} };
    const before = Date.now();
    await gate.alarm();
    const at = state.alarms[state.alarms.length - 1];
    t("alarm is never scheduled in the past", at >= before + 9000, { at, before });
    t("frozen ticks refresh nextAlarmAt into the future", gate.repSt.nextAlarmAt > before && gate.settleSt.nextAlarmAt > before);
    let loops = 0;
    for (let i = 0; i < 20; i++) { const a = state.alarms[state.alarms.length - 1]; if (a <= Date.now()) loops++; await gate.alarm(); }
    t("20 consecutive alarms never re-fire immediately", loops === 0, loops);
  }

  console.log("# idle back-off");
  {
    const state = fakeState();
    const gate = new Gate(state, { BRAIN_BUCKET: bucket("ok") });
    await gate.ready;
    const now = Date.now();
    gate.settleCfg = { enabled: true, userKey: "testuser01", gapMs: 10000 };
    gate.settleSt = { phase: "done", lastScanAt: now - 60000, lastTickAt: now - 60000, counts: {} };
    await gate.settleTick();
    t("settle 'done' sleeps until the hourly rescan, not 10 s", gate.settleSt.nextAlarmAt >= now - 60000 + 3600000 - 1000, { next: gate.settleSt.nextAlarmAt - now, outcome: gate.settleSt.lastTickOutcome });
  }

  console.log("# live feed sharing");
  {
    const src = fs.readFileSync(path.join(__dirname, "..", "new-worker.js"), "utf8");
    t("live route shares one upstream fetch between nearby polls", /__bbLiveFeedCache/.test(src) && /LIVE_FEED_SHARE_MS = \d+/.test(src));
    const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
    t("live page stops polling while hidden", /async function lvTick\(\) \{\n[\s\S]{0,300}document\.hidden\) return;/.test(html));
  }

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("\ndo-budget tests: " + pass + " passed, " + fail + " failed");
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
