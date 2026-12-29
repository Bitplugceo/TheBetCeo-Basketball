/* LOCKED NOTE #1419 (LOCKED #1419): issue 293, LOCKED NOTE #1421 (LOCKED #1421): issue 433. Fixed for good, see LOCKED-NOTES.md. */
/* Every question the page and the server ask has a time limit: one that hangs may not hold up the settling, the live scores or the picks (#293, #433). No network.
   Run: node tests/time-limits.test.mjs */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), P = fs.readFileSync(path.join(root, "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, d) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + (d ? " — " + String(d).slice(0, 700) : "")); } };
/* a signal counts only when it is one: not in a text or a remark, not null or undefined; a controller needs a clock that stops it */
const bare = (t) => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""'), clock = (t) => /setTimeout\(|AbortSignal\.timeout\(|\.abort\(\);/.test(t);
const limited = (call, before) => { const c = bare(call), b = bare(before); if (/AbortSignal\.timeout\(/.test(c)) return true; const m = /\bsignal\s*(?::\s*([^,}]+)|(?=[,}]))/.exec(c); if (!m) return false; const v = (m[1] || "signal").trim(); if (/^(undefined|null|false|void 0)$/.test(v)) return false; return clock(b); };
ok("a signal that is none does not count", !limited('fetch(u, { signal: undefined })', "setTimeout(") && !limited('fetch(u, { signal: null })', "setTimeout(") && !limited('fetch("signal: x", {})', "setTimeout(") && !limited("fetch(u, { /* signal: AbortSignal.timeout(5) */ })", "") && !limited("fetch(u, { signal: c.signal })", "") && limited("fetch(u, { signal: c.signal })", "setTimeout(") && limited("fetch(u, { signal: AbortSignal.timeout(9e3) })", ""));
/* the page: every fetch( has a signal in its own words, or stands in a race with a clock, or gets its options from a function that sets one */
const open = []; for (const m of P.matchAll(/(?<![\w.$"'`])fetch\(/g)) {
  let i = m.index + 6, d = 1; for (; d && i < P.length; i++) d += P[i] === "(" ? 1 : P[i] === ")" ? -1 : 0;
  const call = P.slice(m.index, i), before = P.slice(Math.max(0, m.index - 1200), m.index), after = P.slice(i, i + 900), line = P.slice(P.lastIndexOf("\n", m.index) + 1, P.indexOf("\n", m.index));
  if (/^\s*(\/\*|\*|\/\/)/.test(line) || limited(call, before) || /(race|[Ss]oon|withTimeout|inTime|limited)\(\[?$/.test(P.slice(Math.max(0, m.index - 14), m.index)) || /Promise\.race\(\[ask,/.test(after) || /\bsignal\b/.test(before) && /\b(init|opts|options|o|ctrl)\b/.test(call)) continue;
  open.push(line.trim().slice(0, 140)); }
ok("#293 every question of the page has a time limit", open.length === 0, open.join("\n"));
/* an old phone does not know AbortSignal.timeout: the page brings its own */
{ const s = (P.match(/<script id="time-limit-v1">([\s\S]*?)<\/script>/) || [])[1] || "", first = P.indexOf("<script"), at = P.indexOf('<script id="time-limit-v1">');
  const run = (AS) => { let f = null, ms = 0; new Function("AbortSignal", "AbortController", "setTimeout", s)(AS, class { constructor() { this.signal = { aborted: false }; } abort() { this.signal.aborted = true; } }, (g, t) => { f = g; ms = t; }); return { AS, go: () => f && f(), ms: () => ms }; };
  const old = run(function () {}), sig = old.AS.timeout && old.AS.timeout(15000), a = sig && sig.aborted; old.go(); const own = () => "own", neu = run(Object.assign(function () {}, { timeout: own }));
  ok("#293 a phone without AbortSignal.timeout gets one that stops the question at its time; one that has it keeps its own; it stands before every other script", at === first && a === false && sig.aborted === true && old.ms() === 15000 && neu.AS.timeout === own, JSON.stringify([at, first, a, sig])); }
/* the server: the question about today's use */
{ const f = ["worker/usage.js", "new-worker.js"].map((x) => path.join(root, x)).filter((x) => fs.existsSync(x) && /client\/v4\/graphql/.test(fs.readFileSync(x, "utf8"))), t = f.map((x) => fs.readFileSync(x, "utf8")).join("\n"), q = [...t.matchAll(/client\/v4\/graphql"[^]{0,200}/g)].map((x) => x[0]);
  ok("#433 the question about today's use has a time limit", q.length > 0 && q.every((x) => /signal: AbortSignal\.timeout\(\d+\)/.test(x)), q.join("|")); }
console.log((fail ? "FAILED" : "PASSED") + ": " + pass + " passed, " + fail + " failed"); process.exit(fail ? 1 : 0);
