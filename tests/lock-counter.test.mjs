/* LOCKED NOTE #1422 (LOCKED #1422): issue 482, LOCKED NOTE #1423 (LOCKED #1423): issue 2467. Fixed for good, see LOCKED-NOTES.md. */
/* The counter of wrong PINs: whom it counts as one caller (#2467) and what it does with a stored count that is damaged (#482). A made-up PIN and a store of our own; no network.
   Run: node tests/lock-counter.test.mjs */
import fs from "node:fs"; import { fileURLToPath } from "node:url"; import path from "node:path";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), own = fs.existsSync(path.join(root, "worker/engine-lock.js"));
let pass = 0, fail = 0; const j = JSON.stringify, ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (d === undefined ? "" : " — " + j(d).slice(0, 700))); } };
globalThis.fetch = async () => { throw new Error("no network in tests"); };
const PIN = "0".repeat(2) + "73", WRONG = "9999", box = () => { const m = new Map(); let n = 0; return { m, get: async (k) => (m.has(k) ? { etag: m.get(k).e, text: async () => m.get(k).v } : null), put: async (k, v, o) => { const c = o && o.onlyIf, h = m.get(k); if (c && c.etagDoesNotMatch && h || c && c.etagMatches && (!h || h.e !== c.etagMatches)) return null; m.set(k, { v: String(v), e: "e" + ++n }); return { etag: "e" + n }; }, delete: async (k) => { m.delete(k); } }; };
/* one engine with an empty store: try(ip, pin) gives the status; spoil(v) writes v over every count that is stored */
async function engine(more) {
  const B = box(), ask = (ip, pin) => new Request("https://w.test/lock/v1/unlock", { method: "POST", headers: { "CF-Connecting-IP": ip }, body: j({ pin }) });
  const spoilBox = (v) => { for (const k of [...B.m.keys()]) if (k.startsWith("lock/v1/fails/")) B.m.set(k, { v: j(v), e: "x" + Math.random() }); };
  if (own) { const L = (await import("../worker/engine-lock.js")).createEngineLock(Object.assign({ pinVars: ["P"], salt: "t", keyVar: "K", bucket: (e) => e.B }, more)), env = { P: PIN, K: "made-up-".repeat(5), B }; return { try: async (ip, pin) => { const q = ask(ip, pin), r = await L.route(q, env, new URL(q.url)); return r.status; }, spoil: spoilBox, all: () => [...B.m].filter(([k]) => k.startsWith("lock/v1/fails/")).map(([, x]) => x.v) }; }
  const M = await import("../new-worker.js"), st = new Map(), isIH = !!M.IceHockeyGate, env = { BB_ENGINE_PIN: PIN, BB_LOCK_SIGNING_KEY: "0123456789abcdef".repeat(4), BRAIN_BUCKET: B };
  if (isIH) { const g = new M.IceHockeyGate({ storage: { get: async (k) => (st.has(k) ? structuredClone(st.get(k)) : undefined), put: async (k, v) => { st.set(k, structuredClone(v)); }, delete: async (k) => st.delete(k) }, blockConcurrencyWhile: async (f) => f() }, env); env.IH_GATE = { idFromName: (n) => n, get: () => ({ fetch: (u, o) => g.fetch(new Request(u, o)) }) }; }
  else env.SB_GATE = { idFromName: () => "g", get: () => ({ fetch: async () => new Response(j({ ok: true, allowed: true, n: 0 })) }) };
  return { try: async (ip, pin) => (await M.default.fetch(ask(ip, pin), env, { waitUntil() {} })).status, spoil: (v) => { spoilBox(v); for (const k of [...st.keys()]) if (/^fails:/.test(k)) st.set(k, v); } };
}
const tries = async (e, ips, pin = WRONG) => { const out = []; for (const ip of ips) out.push(await e.try(ip, pin)); return out; }, W4 = [403, 403, 403, 403, 403], same = (a, b) => j(a) === j(b);
{ const e = await engine(), home = ["1", "2", "3:4", "a:b:c:d", "ffff"].map((x, i) => (i === 3 ? "2001:db8:1:2:" : "2001:db8:1:2::") + x), a = await tries(e, home), b = await tries(e, ["2001:db8:1:2::77", "2001:0DB8:0001:0002:0:0:0:9", "2001:db8:1:3::1", "2001:db8::1", "203.0.113.5"]);
  ok("#2467 the addresses of one home network (IPv6) are one caller, however they are written; the next home and another kind of address are not", same([a, b], [W4, [429, 429, 403, 403, 403]]), [a, b]); }
{ const e = await engine(), a = await tries(e, Array(5).fill("203.0.113.7")), b = await tries(e, ["203.0.113.7", "203.0.113.8"]); ok("#2467 an address of the old kind (IPv4) counts as it is: its neighbour is not locked with it", same([a, b], [W4, [429, 403]]), [a, b]); }
{ const e = await engine(); await tries(e, ["2001:db8:5:6::1", "2001:db8:5:6::2"]); const a = await e.try("2001:db8:5:6::3", PIN), b = await tries(e, Array(5).fill("2001:db8:5:6::4")); ok("#2467 the right PIN of anyone at home starts the count of that home anew", same([a, b], [200, W4]), [a, b]); }
for (const [what, v] of [["a list", []], ["a number", 5], ["a word", "x"], ["nothing", null], ["words for numbers", { n: "a", until: "b", at: "c" }], ["a wait of years", { n: 2, until: Date.now() + 1e12, at: Date.now() }], ["a count of the future", { n: 2, until: 0, at: Date.now() + 1e12, prevAt: Date.now() + 1e12 }]]) {
  const e = await engine(), ip = "203.0.113.20"; await e.try(ip, WRONG); e.spoil(v); const right = await e.try(ip, PIN); await e.try(ip, WRONG); e.spoil(v); const six = await tries(e, Array(6).fill(ip)), n = six.filter((x) => x === 403).length;
  ok("#482 a stored count that is damaged (" + what + "): the right PIN opens, and wrong ones are counted and locked as ever", right === 200 && (v && v.n === 2 ? n === 3 : n === 5) && six[5] === 429, [right, six]); }
if (own && /lock-try/.test(fs.readFileSync(path.join(root, "worker/engine-lock.js"), "utf8"))) {
  const say = (answers) => ({ tries: () => ({ fetch: async () => new Response(j(answers.length > 1 ? answers.shift() : answers[0])) }) }), good = { allow: true, n: 1, until: 0 }, out = [];
  for (const l of [[{}], [[]], [{ ok: false }], [good, {}], [good, { allow: false }], [good, []], [good, good]]) { const e = await engine(say(l.slice())); out.push(await tries(e, ["203.0.113.30"]).then((x) => x[0]), await engine(say(l.slice())).then((x) => x.try("203.0.113.30", PIN))); }
  ok("#482 an answer of the counter that says nothing: the store counts; about all callers together it lets nobody in", same(out, [403, 200, 403, 200, 403, 200, 429, 429, 429, 429, 429, 429, 403, 200]), out); }
console.log((fail ? "FAILED" : "PASSED") + ": " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
