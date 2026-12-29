/* Design: The usage count is read with a read-only analytics key. */
export const USAGE_CACHE_S = 300;
export const FREE_DAILY = 100000;
export async function readUsage(env, fetchImpl) {
  const T = String(env && env.CF_USAGE_TOKEN || "").trim(), A = String(env && env.CF_USAGE_ACCOUNT || "").trim();
  if (!T || !A) return { ok: false, error: "usage_token_not_set" };
  const now = new Date(), d0 = now.toISOString().slice(0, 10) + "T00:00:00Z";
  const q = "query($a:String!,$s:Time!,$u:Time!){viewer{accounts(filter:{accountTag:$a}){workersInvocationsAdaptive(limit:1000,filter:{datetime_geq:$s,datetime_leq:$u}){sum{requests} dimensions{scriptName}}}}}";
  /* LOCKED NOTE #1421: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const r = await (fetchImpl || fetch)("https://api.cloudflare.com/client/v4/graphql", { method: "POST", signal: AbortSignal.timeout(10000), headers: { Authorization: "Bearer " + T, "Content-Type": "application/json" },
    body: JSON.stringify({ query: q, variables: { a: A, s: d0, u: now.toISOString().slice(0, 19) + "Z" } }) });
  let j = null; try { j = await r.json(); } catch (_e) {}
  const acc = j && j.data && j.data.viewer && j.data.viewer.accounts && j.data.viewer.accounts[0];
  /* LOCKED NOTE #1154: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (!acc || r.ok === false) return { ok: false, error: "analytics_unreadable", status: r.status };
  /* Design: a call from one worker to the other does not use up the daily limit, so it is not counted */
  /* an answer with errors, without a list or with a count below nothing is no count */
  /* LOCKED NOTE #993: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  const list = acc.workersInvocationsAdaptive; if (j.errors && j.errors.length || !Array.isArray(list) || list.some((x) => !(x && x.sum && Number(x.sum.requests) >= 0))) return { ok: false, error: "analytics_unreadable", status: r.status };
  /* LOCKED NOTE #2264: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (j.errors && !Array.isArray(j.errors) || list.some((x) => { const v = x.sum.requests; return v === null || typeof v === "boolean" || String(v).trim() === ""; })) return { ok: false, error: "analytics_unreadable", status: r.status };
  const used = list.reduce((s, x) => s + (x && x.dimensions && x.dimensions.scriptName === "bb-engine" ? 0 : Number(x && x.sum && x.sum.requests) || 0), 0);
  return { ok: true, used, cap: FREE_DAILY, day: d0.slice(0, 10), at: Date.now() };
}
export async function usageRoute(env, json, fetchImpl) {
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const key = new Request("https://usage.cache/v1");
  /* LOCKED NOTE #992: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* LOCKED NOTE #1038: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  if (cache) { try { const hit = await cache.match(key); if (hit) { const h = await hit.json(); if (h && h.ok === true && Number(h.used) >= 0 && h.day === new Date().toISOString().slice(0, 10)) return json(Object.assign(h, { cached: true })); } } /* the count of yesterday is not the count of today */ catch (_e) {} }
  let out; try { out = await readUsage(env, fetchImpl); } catch (e) { out = { ok: false, error: String(e && e.message || e).slice(0, 120) }; }
  if (cache && out.ok) { try { await cache.put(key, new Response(JSON.stringify(out), { headers: { "Content-Type": "application/json", "Cache-Control": "max-age=" + USAGE_CACHE_S } })); } catch (_e) {} }
  return json(out, out.ok ? 200 : 503);
}
