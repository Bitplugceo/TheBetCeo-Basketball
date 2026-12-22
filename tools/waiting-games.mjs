/* Design: Waiting games. Lists the finished games of the saved records that have no result yet, with the reason that can be seen from the storage.
   Only names, times and ids of games are printed, never a pick. It reads the storage directly and stores nothing. */
import { createRequire } from "module"; import { openStore } from "./r2-store.mjs"; const require = createRequire(import.meta.url), J = require("./evidence-job.js");
const store = openStore(), user = J.engineUser(), base = await store.json("evidence/v1/" + user + "/base.json.gz"), now = Date.now(), all = Object.values((base && base.batches) || {}), per = new Map();
console.log("Records " + all.length); const one = all[all.length - 1]; console.log("Fields of a record: " + Object.keys(one).join(",")); console.log("Fields of a market: " + Object.keys(one.markets[0]).join(","));
for (const b of all) {
  const ko = Number(b.eventDateMs); if (!(ko > 0) || ko > now - 2 * 36e5) continue; const open = (b.markets || []).filter((m) => m && !m.result); if (!open.length) continue;
  const k = [b.league, b.eventId, ko].join("|"), x = per.get(k) || { b, n: 0, open: 0, done: 0, why: {}, from: {} }; x.n++; x.open += open.length; x.done += b.markets.length - open.length;
  for (const m of open) { const w = [m.settlementStatus, m.settlementReason, m.unsettleableReason, m.excludeReason, m.settlementSource].filter(Boolean).join("/") || "-"; x.why[w] = (x.why[w] || 0) + 1; } const o = String(b.source || b.origin || b.engine || "-"); x.from[o] = (x.from[o] || 0) + 1; per.set(k, x);
}
console.log("Finished games with an open record: " + per.size);
for (const x of [...per.values()].sort((p, q) => p.b.eventDateMs - q.b.eventDateMs)) {
  const s = await store.json("learn/" + user + "/settle/" + x.b.eventId).catch(() => null);
  console.log([x.b.league, new Date(x.b.eventDateMs).toISOString().slice(5, 16), "id " + x.b.eventId, (x.b.teamAName || x.b.homeTeam) + " - " + (x.b.teamBName || x.b.awayTeam), "team ids " + x.b.teamAId + "/" + x.b.teamBId, "records " + x.n, "open " + x.open, "done " + x.done, JSON.stringify(x.why), JSON.stringify(x.from), s ? "result file: " + s.source : "no result file"].join(" ; "));
}
