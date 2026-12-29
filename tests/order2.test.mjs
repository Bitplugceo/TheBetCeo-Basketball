/* LOCKED NOTES: LOCKED NOTE #2351 (LOCKED #2351), LOCKED NOTE #2352 (LOCKED #2352), LOCKED NOTE #2353 (LOCKED #2353) */
/* The checks for the owner's order of 29 December 2026. Each one runs the engine's own code on made-up data; nothing is fetched. */
import fs from "node:fs";
const file = (f) => fs.readFileSync(new URL("../" + f, import.meta.url), "utf8"), page = file("index.html");
let good = 0, bad = 0; const same = (n, a, b) => { if (JSON.stringify(a) === JSON.stringify(b)) good++; else { bad++; console.log("  FAIL " + n + "\n    got  " + JSON.stringify(a) + "\n    want " + JSON.stringify(b)); } };
const group = async (n, f) => { try { await f(); } catch (e) { bad++; console.log("  FAIL " + n + " threw " + (e && e.stack || e)); } };
await group("games used, siren line", async () => { const { createRequire } = await import("node:module"), G = createRequire(import.meta.url)("../shared/games-used.js"); G.show({}, { sides: [{ name: "Alpha", rows: [] }], marks: { a: { all: 6 } } });
  same("the engine still knows the games, the page has no list", [/Alpha/.test(G.known()), G.label("aFTScored", 10, 10), (G.show(null), G.known())], [true, "6/10 THIS SEASON + 4 OLDER", ""]); same("no such list and no siren line on the page", [/id\s*=\s*"gamesUsed"/.test(page), /double-tap again/.test(page)], [false, false]); });
await group("a blocked robot", async () => { const { createRequire } = await import("node:module"), { runFault, watchOwn } = createRequire(import.meta.url)("../tools/run-end.js"), f = (o) => runFault(o) !== "";
  same("shut out: red. Quiet day, a part lost, something predicted, a dry run: green", [f({ asked: 20, lost: 20, useful: 0 }), f({ asked: 20, lost: 10, useful: 0, games: 36 }), f({ asked: 20, lost: 0, useful: 0 }), f({ asked: 20, lost: 4, useful: 0 }), f({ asked: 20, lost: 20, useful: 3 }), f({ dry: true, asked: 9, lost: 9 })], [true, true, false, false, false, false]);
  const on = {}, q = (u, e, m) => ({ url: () => u, method: () => m || "GET", failure: () => ({ errorText: e }) }), c = watchOwn({ on: (n, g) => { on[n] = g; } }, (u) => /own/.test(u)), a = (u, s) => ({ status: () => s, request: () => q(u) });
  for (const x of [q("own/1"), q("own/2"), q("own/3", "", "OPTIONS"), q("other")]) on.request(x); on.requestfailed(q("own/1", "net::ERR_FAILED")); on.requestfailed(q("own/2", "net::ERR_ABORTED")); on.requestfailed(q("other", "net::ERR_FAILED")); [401, 403, 404, 200, 429, 502].forEach((s) => on.response(a("own/2", s))); on.response(a("other", 500)); same("what counts as lost", c, { asked: 2, lost: 5 });
  same("the robot hands both numbers over", /lost: (own|asked)\.lost, useful: /.test(file("tools/shadow-slate-job.js")), true); });
/* CHECKS */
console.log("the order of 29 December: " + good + " passed, " + bad + " failed"); process.exit(bad ? 1 : 0);
