/* BB-PIN-LOCK-V4: a token never reveals the PIN, expiry is capped, no signing key means no token (test data only). */
import W from "../new-worker.js";
import crypto from "crypto";
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
const store = new Map();
const bucket = { get: async (k) => store.has(k) ? { text: async () => store.get(k) } : null, put: async (k, v) => { store.set(k, String(v)); }, delete: async (k) => { store.delete(k); }, list: async () => ({ objects: [] }) };
const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
const SB_GATE = { idFromName: () => "gate", get: () => ({ fetch: async () => new Response(JSON.stringify({ ok: true, allowed: true, n: 0 }), { status: 200 }) }) };
const env = { BB_ENGINE_PIN: "7391", BB_LOCK_SIGNING_KEY: KEY, BRAIN_BUCKET: bucket, SB_GATE };
const unlock = async (e, pin) => (await W.fetch(new Request("https://w.test/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json", "CF-Connecting-IP": "203.0.113.9" }, body: JSON.stringify({ pin }) }), e)).json();
const check = async (e, t) => (await (await W.fetch(new Request("https://w.test/lock/v1/check?token=" + encodeURIComponent(t)), e)).json()).valid;
const hmac = (k, m) => crypto.createHmac("sha256", k).update(m).digest("hex");
const t = await unlock(env, "7391");
ok("the right PIN gives a v4 token with a 12-hour life", t.ok === true && /^v4\.\d+\.[0-9a-f]{64}$/.test(t.token) && Math.abs(t.exp - Date.now() - 43200000) < 5000, JSON.stringify(t));
ok("that token is valid", await check(env, t.token) === true);
const [, exp, sig] = String(t.token).split(".");
let found = null;
for (let i = 0; i < 10000 && !found; i++) { const p = String(i).padStart(4, "0"); if (hmac(p + "|bb-lock-v2", "v4." + exp) === sig || hmac(p + "|bb-lock-v4", "v4." + exp) === sig) found = p; }
ok("no 4-digit PIN reproduces the token's signature", found === null, String(found));
const far = "v4.9999999999999999";
const realKey = KEY + "|" + crypto.createHash("sha256").update("bb-pin|7391").digest("hex") + "|bb-lock-v4";
ok("a token more than 12 hours ahead is refused even when signed with the real key", await check(env, far + "." + hmac(realKey, far)) === false);
const old = "v2." + (Date.now() + 3600000);
ok("an old PIN-signed v2 token is refused", await check(env, old + "." + hmac("7391|bb-lock-v2", old)) === false);
const r = await unlock({ BB_ENGINE_PIN: "7391", BRAIN_BUCKET: bucket, SB_GATE }, "7391");
ok("without the signing key no token is issued", r.ok === false && r.error === "signing_key_missing", JSON.stringify(r));
console.log("pin-lock tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
