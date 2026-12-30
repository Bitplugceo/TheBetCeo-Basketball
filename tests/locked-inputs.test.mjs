/* The owner locked every part that fetches stats, fixtures and market lines: a changed or removed part fails here and stops the deploy. */
import { check } from "../tools/lock-inputs.mjs";
const r = check(); r.bad.forEach((b) => console.log("  FAIL LOCKED INPUT " + b + ". Change it back, or ask the owner first."));
/* weak tests of the list, part 8 */
{ const fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), { spawnSync } = await import("node:child_process"), here = path.join(path.dirname(new URL(import.meta.url).pathname), "..", "tools"), say = (n, c, x) => { if (!c) { r.bad.push(n); console.log("  FAIL " + n + (x === undefined ? "" : " " + JSON.stringify(x))); } };
  /* so many parts were locked when this was written. Only when the owner has a lock taken away is this number made smaller, in the same change */
  const LEAST = 194, parts = (l) => new Set(Object.keys(l).flatMap((f) => Object.keys(l[f]).map((k) => f + " " + k.replace(/#\d+$/, "")))).size, list = JSON.parse(fs.readFileSync(path.join(here, "locked-inputs.json"), "utf8"));
  say("no locked part has disappeared", r.n >= LEAST && parts(list) >= LEAST, [r.n, parts(list), LEAST]); say("copies of one part count once", parts({ a: { x: "1", "x#2": "1", "x#3": "1" }, b: { x: "1" } }) === 2);
  /* the tool as it is started by hand, on a small engine of its own */
  const box = fs.mkdtempSync(path.join(os.tmpdir(), "lock-")), at = (f) => path.join(box, f), run = (...a) => spawnSync(process.execPath, [at("tools/lock-inputs.mjs"), ...a], { encoding: "utf8" }), saved = () => fs.readFileSync(at("tools/locked-inputs.json"), "utf8"), code = (x) => "/* LOCKED INPUT one: the owner's */ let a = " + x + "; /* END LOCKED INPUT */\n";
  try { fs.mkdirSync(at("tools")); fs.copyFileSync(path.join(here, "lock-inputs.mjs"), at("tools/lock-inputs.mjs")); fs.writeFileSync(at("tools/locked-inputs.json"), "{}"); fs.writeFileSync(at("a.js"), code(1)); run("--accept"); const first = saved(), same = run(); fs.writeFileSync(at("a.js"), code(2)); const changed = run(), kept = saved(); run("--accept");
    say("a plain run checks and never accepts", /one/.test(first) && same.status === 0 && /^PASS 1 /m.test(same.stdout) && changed.status === 1 && /a\.js: one was changed/.test(changed.stdout) && kept === first && saved() !== first && run().status === 0, [same.stdout, changed.stdout]); } finally { fs.rmSync(box, { recursive: true, force: true }); } }
console.log((r.bad.length ? "FAIL" : "PASS") + " locked inputs: " + (r.n - r.bad.length) + " passed, " + r.bad.length + " failed");
process.exit(r.bad.length || r.n < 5 ? 1 : 0);
