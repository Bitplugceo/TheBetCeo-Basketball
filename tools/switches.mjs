/* Design (owner's order of 31 Dec 2026): changes one switch of the new layers (shared/switches.js) in the storage, or shows them all. It is started by hand under Actions, "Switches". "on" needs the
   owner's word: OWNER_SAID=yes. The same text stands in all six engines; what differs stands in tools/switches-sport.mjs.
   CF_TOKEN=... CF_ACC=... LAYER=centre LEAGUE=nba MARKET=ft VALUE=shadow node tools/switches.mjs      (without LAYER: only show) */
import path from "path"; import { fileURLToPath } from "url"; import { createRequire } from "module"; import { openStore } from "./r2-store.mjs"; import { KEY, BUILT } from "./switches-sport.mjs";
const S = createRequire(import.meta.url)("../shared/switches.js");
export function lines(t) { const out = []; if (!t) return ["No table: every new part is off."]; for (const [k, L] of Object.entries(t.layers)) for (const [l, M] of Object.entries(L)) for (const [m, v] of Object.entries(M)) out.push(`${k} | ${l} | ${m}: ${v}`); return ["Table number " + t.n + ", changed " + new Date(t.at).toISOString()].concat(out.length ? out : ["every new part is off"]); }
export async function main(env = process.env, store = openStore(env), now = Date.now(), say = console.log) {
  const had = await store.json(KEY), old = had === null ? null : S.sound(had, now); if (had !== null && !old) { if (env.RESET !== "yes") throw new Error("the stored table is broken: every new part counts as off. RESET=yes starts a new one"); }
  if (!env.LAYER) { lines(old).forEach((x) => say(x)); return old; }
  if (env.VALUE === "on" && env.OWNER_SAID !== "yes") throw new Error("only the owner's word switches a part on: OWNER_SAID=yes");
  const next = S.change(old, { layer: env.LAYER, league: env.LEAGUE, market: env.MARKET, value: env.VALUE }, now, BUILT); if (!S.sound(next, now)) throw new Error("the new table would be broken; nothing is stored");
  await store.save(KEY, next); const back = await store.json(KEY); if (JSON.stringify(back) !== JSON.stringify(next)) throw new Error("the table was not stored as it should be"); lines(next).forEach((x) => say(x)); return next;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.log("::error::Switches: " + (e && e.message || e)); process.exit(1); });
