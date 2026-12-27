/* BB-PIN-GUARD-V1: wrong PINs are capped per UTC day across all addresses (test data only). */
import W, { SportyBetGate } from "../new-worker.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const store = new Map(), doStore = new Map();
const bucket = { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); }, list: async () => ({ objects: [] }) };
const state = { storage: { get: async (k) => doStore.get(k), put: async (k, v) => { doStore.set(k, typeof v === "object" ? JSON.parse(JSON.stringify(v)) : v); }, delete: async (k) => doStore.delete(k), setAlarm: async () => {}, getAlarm: async () => null }, blockConcurrencyWhile: async (fn) => fn() };
const env = { BB_ENGINE_PIN: "7391", BB_LOCK_SIGNING_KEY: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef", BRAIN_BUCKET: bucket };
const gate = new SportyBetGate(state, env);
env.SB_GATE = { idFromName: () => "gate", get: () => ({ fetch: (u, init) => gate.fetch(new Request(u, init)) }) };
const unlock = async (ip, pin) => { const r = await W.fetch(new Request("https://w.test/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": ip }, body: JSON.stringify({ pin }) }), env); return { status: r.status, j: await r.json() }; };
let wrong = 0, refused = 0;
const all = [];
for (let a = 0; a < 10; a++) for (let k = 0; k < 4; k++) all.push(unlock("2001:db8:1:" + a.toString(16) + "::1", String(1000 + a * 4 + k)));
for (const r of await Promise.all(all)) { if (r.status === 403) wrong++; if (r.status === 429) refused++; }
ok("40 parallel wrong PINs from the addresses of 10 homes: only 20 are checked, 20 are refused", wrong === 20 && refused === 20, "wrong " + wrong + ", refused " + refused);
const r1 = await unlock("2001:db8:2::1", "7391");
ok("after the daily cap even the right PIN waits for the next UTC day", r1.status === 429 && r1.j.retryInMs > 0 && r1.j.retryInMs <= 86400000, JSON.stringify(r1));
doStore.clear();
const r2 = await unlock("2001:db8:2::1", "7391");
ok("a new day: the right PIN unlocks and does not use up the allowance", r2.status === 200 && r2.j.ok === true && doStore.get("pin_guard").n === 0, JSON.stringify(r2) + " " + JSON.stringify(doStore.get("pin_guard")));
const r3 = await unlock("2001:db8:2::2", "0000");
ok("one wrong PIN counts once", r3.status === 403 && doStore.get("pin_guard").n === 1, JSON.stringify(doStore.get("pin_guard")));
const noGate = Object.assign({}, env, { SB_GATE: undefined });
const r4 = await W.fetch(new Request("https://w.test/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: "7391" }) }), noGate);
ok("without the Durable Object the unlock fails closed", r4.status === 503, String(r4.status));
console.log("pin-guard tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
