/* Design: The storage, reached directly at Cloudflare and not through the Worker, so a job uses none of the Worker's daily requests. */
import zlib from "zlib";
export function openStore(env = process.env) {
  const T = String(env.CF_TOKEN || "").trim(), A = String(env.CF_ACC || "").trim();
  if (!T || !A) throw new Error("CF_TOKEN and CF_ACC are needed.");
  const base = (env.CF_API || "https://api.cloudflare.com/client/v4") + "/accounts/" + A + "/r2/buckets/" + (env.R2_BUCKET || "thebetceobrain") + "/objects", obj = (k) => base + "/" + encodeURIComponent(k);
  const call = async (url, opt) => {
    for (let i = 0; ; i++) {
      const r = await fetch(url, Object.assign({ signal: AbortSignal.timeout(60000) }, opt, { headers: Object.assign({ Authorization: "Bearer " + T }, opt && opt.headers) })).catch((e) => ({ ok: false, status: 0, why: String(e && e.message || e) }));
      if (r.ok || r.status === 404) return r;
      if (i >= 4 || (r.status && r.status !== 429 && r.status < 500)) throw new Error("storage answered " + (r.status || r.why));
      await new Promise((f) => setTimeout(f, 1500 * (i + 1)));
    }
  };
  const get = async (k) => { const r = await call(obj(k)); return r.ok ? Buffer.from(await r.arrayBuffer()) : null; }, put = (k, body, type) => call(obj(k), { method: "PUT", headers: { "Content-Type": type }, body });
  return {
    json: async (k) => { const b = await get(k); return b ? JSON.parse(k.endsWith(".gz") ? zlib.gunzipSync(b) : b) : null; },
    save: (k, v) => (k.endsWith(".gz") ? put(k, zlib.gzipSync(JSON.stringify(v), { level: 9 }), "application/gzip") : put(k, JSON.stringify(v), "application/json")),
  };
}
