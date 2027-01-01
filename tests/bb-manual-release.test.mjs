// LOCKED #104 Diana 1 Jan 2027: owner release button for paused league/market (NBA hold).
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log("FAIL", m); };
const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

// releaseScope persists epoch per scope, bumps rev, survives reload (localStorage).
{
  const store = {};
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  const src = read("parts/12-learner/64-edge-lab-2-replay-scope-02.js");
  const start = src.indexOf("var RELEASE_KEY");
  const end = src.indexOf("var sigMemo");
  const code = src.slice(start, end);
  const make = () => new Function("localStorage", code + "; return { relStore, releaseScope };")(localStorage);
  const a = make();
  ok(typeof a.releaseScope === "function", "releaseScope exists");
  const t0 = Date.now();
  const r1 = a.releaseScope("lg|nba|");
  ok(r1 && r1.scopes["lg|nba|"] >= t0 && r1.rev === 1, "NBA whole-league release persisted with epoch+rev");
  const b = make(); // reload
  ok(b.relStore().scopes["lg|nba|"] === r1.scopes["lg|nba|"], "release survives reload");
  const r2 = b.releaseScope("lm|nba|h1");
  ok(r2.rev === 2 && r2.scopes["lg|nba|"] > 0 && r2.scopes["lm|nba|h1"] >= t0, "market release keeps league release");
  ok(a.releaseScope("") === null && a.releaseScope(null) === null, "empty key rejected");
}
// Ledger filter: rows settled before release epoch excluded (fresh start),
// rows after count again so auto-pause can re-trigger on new evidence.
{
  const src = read("parts/12-learner/63-edge-lab-1-ledger-rows-03.js");
  ok(/relScopes\["lg\|" \+ lg/.test(src) && /relScopes\["lm\|" \+ lg/.test(src) && /relScopes\["gm\|\|"/.test(src),
    "ledger honours lg/lm/gm release epochs");
}
// UI: Learning page On hold + League trust render Release buttons, wired.
{
  const pause = read("parts/12-learner/66-edge-lab-4-render-pause-02.js");
  ok(/data-release/.test(pause) && /Release/.test(pause), "renderPause has Release buttons");
  ok(!/No buttons\./.test(pause), "stale 'No buttons' text removed");
  const render = read("parts/12-learner/66-edge-lab-4-render-pause-03.js");
  ok(/data-release/.test(render) && /releaseScope\(/.test(render), "render wires release clicks");
  const api = read("parts/12-learner/67-edge-lab-5.js");
  ok(/releaseScope: releaseScope/.test(api), "bbEdgeLab.releaseScope exposed");
}
console.log(`bb-manual-release: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
