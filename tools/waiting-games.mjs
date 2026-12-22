/* Design: Waiting games. Lists the finished games of the saved records that have no result yet, with the reason that can be seen from the storage.
   Only names, times and ids of games are printed, never a pick. It reads the storage directly and stores nothing. */
import { createRequire } from "module"; import { openStore } from "./r2-store.mjs"; const require = createRequire(import.meta.url), J = require("./evidence-job.js");
const store = openStore(), user = J.engineUser(), base = await store.json("evidence/v1/" + user + "/base.json.gz"), now = Date.now(), all = Object.values((base && base.batches) || {}), per = new Map();
console.log("Records " + all.length);
for (const b of all) {
  const ko = Number(b.eventDateMs); if (!(ko > 0) || ko > now - 2 * 36e5) continue; const open = (b.markets || []).filter((m) => m && !m.result); if (!open.length) continue;
  const k = [b.league, b.eventId, ko].join("|"), x = per.get(k) || { b, ids: [], n: 0, open: 0, done: 0 }; x.ids.push(b.id); x.n++; x.open += open.length; x.done += b.markets.length - open.length;
  per.set(k, x);
}
console.log("Finished games with an open record: " + per.size);
for (const x of [...per.values()].sort((p, q) => p.b.eventDateMs - q.b.eventDateMs)) {
  const s = await store.json("learn/" + user + "/settle/" + x.b.eventId).catch(() => null);
  const raw = []; for (const id of x.ids.slice(0, 6)) { const r = await store.json("learn/" + user + "/b/" + id).catch(() => null); if (!r) { raw.push("record not found"); continue; } const o = r.markets.filter((m) => m && !m.result), w = {}; for (const m of o) { const k = [m.settleBlockReason, m.settlementNote, m.settleBlockCount ? "x" + m.settleBlockCount : ""].filter(Boolean).join("/") || "never tried"; (w[k] = w[k] || []).push(m.marketKey); } raw.push((r.shadowSlate ? "background" : "app") + (r.reconstructed ? " rebuilt" : "") + " ids " + r.teamAId + "/" + r.teamBId + " comp " + (r.competitionId || "-") + " snapshot " + (r.originalPredictionSnapshot ? "yes" : "no") + " " + Object.entries(w).map(([k, v]) => k + ": " + v.join("+")).join(", ")); }
  console.log([x.b.league, new Date(x.b.eventDateMs).toISOString().slice(5, 16), "id " + x.b.eventId, (x.b.teamAName || x.b.homeTeam) + " - " + (x.b.teamBName || x.b.awayTeam), "records " + x.n, "open " + x.open, "done " + x.done, s ? "result file: " + s.source : "no result file"].join(" ; ")); raw.forEach((t) => console.log("    " + t));
}
