/* The owner's order of 30 December 2026: "Bangbet + Sportybet alone. And delete the rest permanently", then "Then Let's use those 3 alone" (with Superbet). No code asks the bookmaker that was taken
   out any more. Its name stands only where the past needs it: in the field that holds a game's number in old saved picks, in the notes, and where what is left of it is cleaned up.
   The same test in every engine. Nothing is asked. Run: node tests/only-three-books.test.mjs */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8"), files = [];
(function walk(d) { for (const x of fs.readdirSync(path.join(ROOT, d), { withFileTypes: true })) { const f = d ? d + "/" + x.name : x.name; if (/^(\.git|node_modules|tests)$/.test(x.name)) continue; if (x.isDirectory()) walk(f); else if (/\.(m?js|cjs|html|css|ya?ml|toml|py|sh|json)$/.test(f) && !/^tools\/locked-(notes|inputs)\.json$/.test(f)) files.push(f); } })("");
/* what may stay: the number of a game in saved picks, the cleaning up of old copies, the taking away of the key */
const PAST = /cloudbetEventId|cloudbetId|cloudbet\/v\d|cloudbet-v\d|secret delete CLOUDBET_API_KEY/g, bad = [];
for (const f of files) read(f).split("\n").forEach((l, i) => { if (/cloudbet/i.test(l.replace(PAST, ""))) bad.push(f + ":" + (i + 1) + " " + l.trim().slice(0, 120)); });
bad.slice(0, 20).forEach((b) => console.log("  FAIL still names the bookmaker that was taken out: " + b));
const books = files.filter((f) => f === "worker/books.js"); if (books.length) { const { BOOKS } = await import("../worker/books.js"), l = Object.keys(BOOKS).join(); if (!/^bangbet(,superbet)?$/.test(l)) { bad.push(l); console.log("  FAIL the reader asks " + l); } } else { bad.push("worker/books.js"); console.log("  FAIL there is no reader of the bookmakers"); }
console.log((bad.length ? "FAIL" : "PASS") + " only three bookmakers: " + files.length + " files looked through, " + bad.length + " faults"); process.exit(bad.length ? 1 : 0);
