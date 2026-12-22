/* Design: The public facts of the storage as two files for work on the learner: all past games with their scores, and every line both bookmakers showed
   with the final scores. No pick, no record of the app and no learnt number is in them. The workflow keeps them in a draft release, which only people
   who may write to this repository can see. CF_TOKEN=... CF_ACC=... node tools/export-data.mjs <folder> */
import fs from "fs"; import zlib from "zlib"; import { openStore } from "./r2-store.mjs"; import { SS_PREFIX } from "./season-store.mjs"; import { LH_PREFIX } from "../worker/bb-line-history.js";
const dir = process.argv[2] || "out", store = openStore(), save = (name, v) => { const b = zlib.gzipSync(JSON.stringify(v), { level: 9 }); fs.writeFileSync(dir + "/" + name, b); return (b.length / 1e6).toFixed(1) + " MB"; }; fs.mkdirSync(dir, { recursive: true });
const many = async (keys, n = 6) => { const out = {}; for (let i = 0; i < keys.length; i += n) (await Promise.all(keys.slice(i, i + n).map((k) => store.json(k)))).forEach((v, j) => { out[keys[i + j]] = v; }); return out; };
const index = await store.json(SS_PREFIX + "index.json"), uts = Object.keys(index.leagues), files = await many(uts.map((u) => SS_PREFIX + "ut/" + u + ".json.gz"));
console.log("Past games: " + uts.length + " competitions, " + save("seasons.json.gz", { index, files: Object.fromEntries(uts.map((u) => [u, files[SS_PREFIX + "ut/" + u + ".json.gz"]])) }));
const days = await store.list(LH_PREFIX + "days/"), lines = await many(days);
console.log("Lines: " + days.length + " days, " + save("lines.json.gz", { coverage: await store.json(LH_PREFIX + "coverage.json"), days: Object.fromEntries(days.map((k) => [k.slice(-18, -8), lines[k]])), names: await store.json("bb-names/v1/names.json") }));
console.log("Games to come: " + save("next.json.gz", await store.json(SS_PREFIX + "next.json.gz")));
