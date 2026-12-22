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
/* The old games that wait to be rebuilt: finished, but saved without the scores they were predicted from, and never rebuilt since. Totals only. */
{
  const E = require("../shared/bb-evidence-engine.js"), games = new Map(), day = (t) => new Date(t).toISOString().slice(0, 10);
  for (const b of all) { const k = E.eventKeyOf(b), x = games.get(k) || { recs: [], inputs: false, rebuilt: false, tried: false }, has = Object.keys((b.omegaCtx && b.omegaCtx.series) || {}).length > 0;
    if (b.reconstructed === true) { x.tried = true; if (b.reconstructionVersion === "BB-L10-RECONSTRUCT-V4") x.rebuilt = true; } else { x.recs.push(b); if (has) x.inputs = true; } games.set(k, x); }
  const old = [...games.values()].filter((x) => x.recs.length && !x.inputs && x.recs.some((b) => b.markets.some((m) => m && m.result))), left = old.filter((x) => !x.rebuilt), tell = (name, list) => {
    const c = { recs: 0, pick: [0, 0, 0], none: 0, open: 0, number: 0 }, at = [], from = {}; for (const x of list) for (const b of x.recs) { c.recs++; at.push(b.eventDateMs); const kind = b.shadowSlate ? "background" : "app"; from[kind] = (from[kind] || 0) + 1; for (const m of b.markets) { const r = String(m.result || "").toUpperCase(), i = ["WIN", "LOSS", "PUSH"].indexOf(r); if (!r) c.open++; else if (i < 0) c.none++; else c.pick[i]++; if (m.actualValue != null) c.number++; } }
    at.sort((a, b) => a - b); console.log(name + ": " + list.length + " games, " + c.recs + " records (" + JSON.stringify(from) + "), " + (at.length ? day(at[0]) + " to " + day(at[at.length - 1]) + ", half of them before " + day(at[Math.floor(at.length / 2)]) : "") + "; results W-L-P " + c.pick.join("-") + ", only observed " + c.none + ", open " + c.open + ", with the real number " + c.number); };
  tell("Finished games saved without their inputs", old); tell("  of these rebuilt since", old.filter((x) => x.rebuilt)); tell("  still waiting to be rebuilt", left);
  /* a rebuilt game may carry another number than the old one: the same teams on the same day are the same game */
  const near = new Set(), plain = (n) => String(n || "").toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, ""), at = (b, d) => [plain(b.teamAName), plain(b.teamBName)].sort().join("~") + "|" + (Math.floor(Number(b.eventDateMs) / 864e5) + d); for (const b of all) if (b.reconstructed === true && b.reconstructionVersion === "BB-L10-RECONSTRUCT-V4") for (const d of [-1, 0, 1]) near.add(at(b, d));
  const really = left.filter((x) => !x.recs.some((b) => near.has(at(b, 0)))), dated = really.filter((x) => x.recs.some((b) => b.eventDateMs > 1e12));
  tell("  still waiting, also compared by teams and day", really); tell("    of these with a date", dated); tell("    of these with a date and a game number", dated.filter((x) => x.recs.some((b) => b.eventId)));
  const byLeague = {}; for (const x of really) { const k = x.recs[0].league; byLeague[k] = (byLeague[k] || 0) + 1; } console.log("    by league: " + Object.entries(byLeague).sort((p, q) => q[1] - p[1]).slice(0, 40).map(([k, v]) => k + " " + v).join(", "));
  const re = all.find((b) => b.reconstructed === true), raw = re && await store.json("learn/" + user + "/b/" + re.id).catch(() => null); if (raw) console.log("A rebuilt record has: id like " + String(re.id).replace(/[0-9a-f]{6,}/gi, "#") + "; fields " + Object.keys(raw.batch || raw).join(" ") + "; about the rebuild " + Object.keys((raw.batch || raw).reconstruction || {}).join(" "));
  const twin = left.find((x) => x.recs[0].eventDateMs > 1e12), rawOld = twin && await store.json("learn/" + user + "/b/" + twin.recs[0].id).catch(() => null); if (rawOld) console.log("An old record has: id like " + String(twin.recs[0].id).replace(/[0-9a-f]{6,}/gi, "#") + "; fields " + Object.keys(rawOld.batch || rawOld).join(" "));
  const results = {}; for (const b of all) for (const m of b.markets || []) { const r = String((m && m.result) || "").toUpperCase(); if (r) results[r] = (results[r] || 0) + 1; } console.log("All records: " + JSON.stringify(results));
  const list = await store.list("learn/" + user + "/b/"), names = new Set(list.map((k) => k.split("/").pop())); let stored = 0; for (const x of left) for (const b of x.recs) if (names.has(String(b.id))) stored++; console.log("Of the waiting ones " + stored + " records are still stored one by one; stored records in all " + names.size + ".");
}
