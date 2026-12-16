/* BB-PIN-LOCK-V3: the Worker refuses every request without a PIN token. Scheduled jobs get one
   from /lock/v1/unlock with the BB_ENGINE_PIN repository secret (the same secret the deploy
   workflow gives the Worker). Returns { token, exp }, or null when the Worker has no PIN set. */
"use strict";
async function workerLockToken(base) {
  const pin = String(process.env.BB_ENGINE_PIN || "").trim();
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(base + "/lock/v1/unlock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ pin: pin }) });
      const j = await res.json().catch(() => null);
      if (j && j.configured === false) { console.log("Worker PIN lock: not configured on the Worker (no token needed)."); return null; }
      if (j && j.ok === true && j.token) { console.log("Worker PIN lock: token obtained."); return { token: String(j.token), exp: Number(j.exp) }; }
      if (!pin) throw new Error("the Worker is locked and the BB_ENGINE_PIN repository secret is not available to this job");
      if (res.status === 403 || res.status === 429) throw new Error("the Worker refused the BB_ENGINE_PIN secret (HTTP " + res.status + ")");
    } catch (e) {
      if (attempt === 2 || /secret/.test(String(e && e.message))) throw e;
    }
    await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
  }
  throw new Error("could not reach the Worker lock route");
}
module.exports = { workerLockToken };
