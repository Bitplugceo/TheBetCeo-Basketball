import "./no-pin-open.mjs";
/* LOCKED NOTES of the second round: LOCKED #1541 (issue 1060) */
/* BB-SB-LIVE-OFF-V1: /sporty/live answers without sending anything to SportyBet (test data only). */
import W from "../new-worker.js";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const sent = []; globalThis.fetch = async (u) => { sent.push(String(u)); throw new Error("no network in tests"); };
const env = { BRAIN_BUCKET: { get: async () => null, put: async () => {}, list: async () => ({ objects: [] }) } };
const r = await W.fetch(new Request("https://w.test/sporty/live?sport=basketball"), env, { waitUntil() {} });
const j = await r.json();
ok("/sporty/live: 410 disabled, live scores come from Sportradar", r.status === 410 && j.error === "disabled" && Array.isArray(j.games) && j.games.length === 0, JSON.stringify(j));
ok("/sporty/live: nothing sent upstream", sent.length === 0, JSON.stringify(sent));
const o = await W.fetch(new Request("https://w.test/sporty/live", { method: "OPTIONS" }), env, { waitUntil() {} });
ok("/sporty/live preflight cached for a day", o.status === 204 && o.headers.get("Access-Control-Max-Age") === "86400");
ok("/sporty/live preflight: nothing sent upstream", sent.length === 0, JSON.stringify(sent));
console.log(`bb live-off tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
