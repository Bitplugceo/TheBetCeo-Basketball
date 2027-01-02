// LOCKED #110 Diana 2 Jan 2027: no probation reopen without recovery,
// one batched notification (no flood on open), basketball identity,
// worker push first in cron so settlement tells with app closed.
import fs from "node:fs";
let pass = 0, fail = 0;
const ok = (c, m) => { c ? pass++ : fail++; if (!c) console.log("FAIL", m); };
const read = p => fs.readFileSync(new URL("../" + p, import.meta.url), "utf8");

// 1. Trial reopen cannot lock back instantly (hysteresis), and is silent.
{
  const src = read("parts/12-learner/64-edge-lab-2-replay-scope.js");
  ok(/var why = postProb \? null : triggerFromState/.test(src), "no re-pause during probation until resumeMin new decided picks");
  ok(/LOCKED #110 hysteresis/.test(src), "hysteresis named LOCKED #110");
  const render = read("parts/12-learner/66-edge-lab-4-render-pause-02.js");
  ok(/quiet fresh trial/.test(render) && /cannot lock back instantly/.test(render), "Learning text explains quiet trial + hysteresis");
}
// 2. onScopes: one batched summary, stable tag, cooldown dedupe, basketball title.
{
  const src = read("parts/12-learner/68-edge-lab-two-1-w-03.js");
  const onScopes = src.slice(src.indexOf("function onScopes"), src.indexOf("function refreshScopes"));
  ok((onScopes.match(/notify\(/g) || []).length === 1, "onScopes sends at most one notification per batch");
  ok(/bb-pause-summary/.test(onScopes), "stable summary tag replaces, not stacks");
  ok(/BB_EL_PAUSED_TOLD/.test(onScopes) && /6 \* 36e5|216e5|6 \* 3600e3/.test(onScopes), "persisted told-state with 6h cooldown");
  ok(/🏀 Basketball/.test(onScopes), "pause summary carries basketball identity");
  ok(!/back in play on trial/.test(onScopes), "no trial-reopen wording");
  ok(!/"pause-" \+ k|"resume-" \+ k/.test(onScopes), "no per-scope unique tags");
}
// 3. Page notify wrapper prefixes basketball identity once.
{
  const src = read("parts/12-learner/69-edge-lab-two-2-line-watch-tick.js");
  ok(/🏀 Basketball · /.test(src), "notify() prefixes 🏀 Basketball");
  ok(/indexOf\("🏀"\)/.test(src), "prefix not doubled");
}
// 4. App notify: basketball identity + settled batching stable tag.
{
  const a = read("parts/17-phone-app/10-app-notify.js");
  ok(/🏀 Basketball/.test(a), "app-notify NAME carries basketball emoji");
  ok(!/P \+ "-settled-" \+ k/.test(a), "settled page tells do not use per-pick tags");
  ok(/P \+ "-settled-summary"/.test(a), "settled page tells use one stable summary tag");
}
// 5. Worker: push first in scheduled, basketball cfg, stable settled tag.
{
  const w = read("parts/19-server/22-worker-v3-default.js");
  ok(w.indexOf("pushWatchTick") < w.indexOf("bbMenuTick"), "pushWatchTick runs before slow menu/snapshot in cron");
  const route = read("parts/19-server/24-push-route.js");
  ok(/name: "🏀 Basketball"/.test(route), "worker push cfg name is 🏀 Basketball");
  const tick = read("parts/19-server/23-push-watch-tick-02.js");
  ok(!/settled-" \+ Date\.now\(\)/.test(tick), "worker settled tag is stable, not Date.now()");
  ok(/cfg\.engine \+ "-settled-summary"/.test(tick), "worker settled summary tag");
}
console.log(`bb-notifications: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
