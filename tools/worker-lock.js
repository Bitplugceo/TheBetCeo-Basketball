"use strict";
/* no request may wait without end */
const fetch = (url, opt) => globalThis.fetch(url, Object.assign({ signal: AbortSignal.timeout(120000) }, opt));
/* a server without a PIN locks itself (owner's order of 29 Dec 2026): no job can work with it, and it says so */
const NO_PIN = "the Worker holds no PIN, so it stays locked: the BB_ENGINE_PIN secret has to be saved on it";
async function workerLockToken(base, onCall) {
  const pin = String(process.env.BB_ENGINE_PIN || "").trim();
  /* LOCKED NOTE #2322: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  for (let attempt = 0; !pin && attempt < 3; attempt++) {
    if (onCall) onCall();
    const j = await fetch(base + "/lock/v1/check").then(r => r.json()).catch(() => null);
    if (j && j.configured === false) throw new Error(NO_PIN);
    if (j && j.configured === true) throw new Error("the Worker is locked and the BB_ENGINE_PIN repository secret is not available to this job");
    await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
  }
  if (!pin) throw new Error("could not reach the Worker lock route");
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      if (onCall) onCall();
      const res = await fetch(base + "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin }) });
      const j = await res.json().catch(() => null);
      if (j && j.configured === false) throw new Error(NO_PIN);
      if (j && j.ok === true && j.token) { console.log("Worker PIN lock: token obtained."); return { token: String(j.token), exp: Number(j.exp) }; }
      if (res.status === 403 || res.status === 429) throw new Error("the Worker refused the BB_ENGINE_PIN secret (HTTP " + res.status + ")");
    } catch (e) {
      if (attempt === 2 || /secret/.test(String(e && e.message))) throw e;
    }
    await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
  }
  throw new Error("could not reach the Worker lock route");
}
module.exports = { workerLockToken };
