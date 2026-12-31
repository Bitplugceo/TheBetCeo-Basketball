/* PART of new-worker.js. */
async function sbRepListIds(bucket, prefix) {
  const ids = [];
  /* when each one was written last */
  ids.up = new Map();
  let cursor;
  for (let page = 0; ; page++) {
    if (page >= 200) throw new Error("the list of records is longer than can be read"); /* a part of it is never taken for the whole */
    const cur = await bucket.list(cursor ? { prefix: prefix, cursor: cursor, limit: 1000 } : { prefix: prefix, limit: 1000 });
    for (const o of cur && cur.objects || []) {
      const k = String(o.key || "");
      if (!k.startsWith(prefix)) continue;
      const id = k.slice(prefix.length);
      if (id && LEARN_BATCH_ID_RE.test(id)) { if (!ids.up.has(id)) ids.push(id); ids.up.set(id, Math.max(ids.up.get(id) || 0, Date.parse(o.uploaded) || Number(o.uploaded) || 0)); }
    }
    if (!cur || !cur.truncated) break;
    if (!cur.cursor || cur.cursor === cursor) throw new Error("the list of records is longer than can be read");
    cursor = cur.cursor;
  }
  return ids;
}
__name(sbRepListIds, "sbRepListIds");
/* LOCKED INPUT sbGateStub: owner order, do not change. */
function sbGateStub(env) {
  if (!env || !env.SB_GATE) return null;
  return env.SB_GATE.get(env.SB_GATE.idFromName(SB_GATE_NAME));
}
/* END LOCKED INPUT */
__name(sbGateStub, "sbGateStub");

/* LOCKED INPUT sbGateCall: owner order, do not change. */
async function sbGateCall(env, payload) {
  const stub = sbGateStub(env);
  if (!stub) throw new Error("SB_GATE binding unavailable");
  /* the gate only keeps the book of turns and answers at once: one that is silent for 15 seconds hangs */
  let timer = 0, r, j, gone = false;
  const late = new Promise(function (_ok, no) { timer = setTimeout(function () { gone = true; no(new Error("SB_GATE gate_timeout")); }, 15000); });
  try {
    const ask = function (o) { return stub.fetch("https://sb-gate.internal/op", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(o) }); }, answer = ask(payload);
    /* a turn that comes after nobody waits any more is given back at once */
    if (payload && payload.op === "lease") Promise.resolve(answer).then(async function (rr) { if (!gone) return; const jj = await rr.json(); if (jj && jj.status === "granted") await ask({ op: "report", key: payload.key, kind: payload.kind }); }).catch(function () {});
    r = await Promise.race([answer, late]);
    try { j = await Promise.race([r.json(), late]); } catch (e) { throw /gate_timeout/.test(String(e && e.message)) ? e : new Error("SB_GATE returned invalid JSON: " + String(e && e.message || e)); }
  } finally { clearTimeout(timer); }
  if (!r.ok) throw new Error("SB_GATE HTTP " + r.status + (j && j.error ? ": " + j.error : ""));
  if (!j || typeof j !== "object") throw new Error("SB_GATE returned an invalid response");
  if (j.error) throw new Error("SB_GATE " + String(j.error));
  return j;
}
/* END LOCKED INPUT */
__name(sbGateCall, "sbGateCall");


