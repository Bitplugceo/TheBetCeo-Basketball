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
/* The old games that wait to be rebuilt, found the way the rebuild job found them (reconstruct() in index.html): copies of tracked picks that have a
   result and its number, and no rebuilt record of the current version. Totals only; nothing is changed. */
{
  const E = require("../shared/bb-evidence-engine.js"), TRACKED = "BBAL-LEGACY-TRACKER-", have = new Set([...Object.keys(base.batches), ...(await store.list("learn/" + user + "/b/")).map((k) => k.split("/").pop())]);
  const groups = {}, rebuilt = (k) => have.has("BBAL-RECON-L10V-" + k.replace(/[^A-Za-z0-9]/g, "").slice(0, 60)), day = (t) => new Date(t).toISOString().slice(0, 10);
  for (const b of all) if (String(b.id).startsWith(TRACKED) && (b.markets || []).some((m) => m && m.result && m.actualValue != null)) { const k = String(b.league || "").toLowerCase() + "|" + String(b.eventKey || b.eventId || ""); (groups[k] = groups[k] || []).push(b); }
  const keys = Object.keys(groups), wait = keys.filter((k) => !rebuilt(k)), recs = wait.flatMap((k) => groups[k]), wlp = (list) => { const c = [0, 0, 0, 0]; for (const b of list) for (const m of b.markets) { const i = ["WIN", "LOSS", "PUSH"].indexOf(String(m.result || "").toUpperCase()); c[i < 0 ? 3 : i]++; } return c.join("-"); };
  console.log("Copies of tracked picks: " + keys.length + " games; rebuilt " + (keys.length - wait.length) + "; waiting " + wait.length + " games with " + recs.length + " records, W-L-P-other " + wlp(recs));
  const at = recs.map((b) => b.eventDateMs).filter((t) => t > 1e12).sort((a, b) => a - b); if (at.length) console.log("  from " + day(at[0]) + " to " + day(at[at.length - 1]) + ", " + (recs.length - at.length) + " without a date");
  const pre = "kv/tk3:" + user + ":", man = await store.json(pre + "m"), chunks = Object.keys((man && man.chunks) || {}), picks = [];
  for (let i = 0; i < chunks.length; i += 8) for (const c of await Promise.all(chunks.slice(i, i + 8).map((id) => store.json(pre + "c:" + id).catch(() => null)))) if (Array.isArray(c)) picks.push(...c); else if (c && Array.isArray(c.picks)) picks.push(...c.picks);
  const idOf = (p) => { const k = p && (p.pickId || p.signature || p.id || p.trackerKey); return k ? TRACKED + E.hash32(String(k)).toString(36) : null; }, own = new Map(); for (const p of picks) { const id = idOf(p); if (id) own.set(id, p); }
  const inTracker = recs.filter((b) => own.has(b.id)), same = inTracker.filter((b) => String(own.get(b.id).resultStatus || "").toUpperCase() === String(b.markets[0].result || "").toUpperCase());
  console.log("  the tracker holds " + picks.length + " picks (its own totals " + JSON.stringify((man && man.stats) || null) + "); " + inTracker.length + " of the " + recs.length + " waiting records are copies of a pick it still has, " + same.length + " with the same result");
  const lost = recs.filter((b) => !own.has(b.id)); if (lost.length) { const t = lost.map((b) => b.eventDateMs).filter((x) => x > 1e12).sort((a, b) => a - b); console.log("  not in the tracker any more: " + lost.length + " records, W-L-P-other " + wlp(lost) + (t.length ? ", " + day(t[0]) + " to " + day(t[t.length - 1]) : "")); }
  const allCopies = keys.flatMap((k) => groups[k]); console.log("  all copies of tracked picks: " + allCopies.length + " records, W-L-P-other " + wlp(allCopies) + ", still in the tracker " + allCopies.filter((b) => own.has(b.id)).length);
  const other = new Set(all.filter((b) => !String(b.id).startsWith(TRACKED) && b.reconstructed !== true && Object.keys((b.omegaCtx && b.omegaCtx.series) || {}).length).map((b) => String(b.league || "").toLowerCase() + "|" + String(b.eventKey || b.eventId || ""))); console.log("  games that also have a full record with inputs: " + wait.filter((k) => other.has(k)).length);
  const by = {}; for (const k of wait) { const l = k.split("|")[0]; by[l] = (by[l] || 0) + 1; } console.log("  by league: " + Object.entries(by).sort((p, q) => q[1] - p[1]).map(([k, v]) => k + " " + v).join(", "));
  /* Design: With --delete the copies of picks that the tracker still holds with the same result leave the learner (owner's order of 22 Dec 2026).
     Their numbers go into the list of deleted records first, so no device and no job brings them back. Records whose pick is nowhere else stay. */
  if (process.argv.includes("--delete")) {
    const key = "learn/" + user + "/tombstones.json", ids = same.map((b) => String(b.id)).filter((id) => /^BBAL-LEGACY-TRACKER-[a-z0-9]+$/.test(id)), before = (await store.json(key)) || [];
    if (!Array.isArray(before) || before.length + ids.length > 20000) throw new Error("the list of deleted records is not as expected; nothing was deleted");
    await store.save(key, [...new Set([...before.map(String), ...ids])]); const after = new Set(await store.json(key)); if (!ids.every((id) => after.has(id)) || !before.every((id) => after.has(String(id)))) throw new Error("the list of deleted records was not saved as sent; nothing was deleted");
    const doomed = new Set(ids), files = []; for (const kind of ["b", "r"]) for (const k of await store.list("learn/" + user + "/" + kind + "/")) if (doomed.has(k.split("/").pop())) files.push(k);
    let gone = 0; const t0 = Date.now(); for (const k of files) { if (await store.remove(k)) gone++; const due = t0 + (gone + 1) * 290, wait_ = due - Date.now(); if (wait_ > 0) await new Promise((f) => setTimeout(f, wait_)); }
    console.log("Deleted: " + ids.length + " copies, " + gone + " of " + files.length + " files; the list of deleted records grew from " + before.length + " to " + after.size + ". Kept: " + (recs.length - ids.length) + " records whose pick is nowhere else.");
  }
  const kinds = {}; for (const b of all) { const k = String(b.id).replace(/^(BBAL(?:-[A-Z][A-Z0-9]+)*).*$/, "$1"); kinds[k] = (kinds[k] || 0) + 1; } console.log("Kinds of records: " + JSON.stringify(kinds)); const tombs = await store.json("learn/" + user + "/tombstones.json"); console.log("Deleted by the owner so far: " + ((tombs && tombs.length) || 0));
}
