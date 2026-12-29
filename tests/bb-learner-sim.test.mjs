/* LOCKED NOTES of the second round: LOCKED #1485 (issue 779) */
/* BB-LEARNER-REPAIR-V2 (brief §18): a small, seeded run of tools/learner-sim.js, the whole path from experiment to
   champion on synthetic games with a known truth. Guards both errors: promoting what is not better, and never
   promoting what clearly is. Synthetic data only; nothing is fetched. Full run: node tools/learner-sim.js */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
const S = require("../tools/learner-sim.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const bad = S.simulate({ seeds: 8, events: 3000, scenarios: ["neutral", "slightly_worse", "much_worse", "noise", "invalid_identity", "train_win_forward_fail"] }).results;
ok(JSON.stringify(Object.keys(bad).sort()) === JSON.stringify(["invalid_identity", "much_worse", "neutral", "noise", "slightly_worse", "train_win_forward_fail"]), "every bad scenario ran");
ok(["much_worse", "slightly_worse", "invalid_identity", "train_win_forward_fail"].every((k) => bad[k].validated === 0 && !(bad[k].canaryStarted > 0)), "what is worse is not even tried: " + JSON.stringify(Object.keys(bad).map((k) => [k, bad[k].validated, bad[k].canaryStarted])));
Object.keys(bad).forEach((k) => ok(bad[k].becameChampion === 0, k + ": no false champion in 8 seeded runs (" + JSON.stringify(bad[k].outcomes) + ")"));
ok(bad.invalid_identity.validated === 0, "a signal carried only by identity-unverified games is never validated");
const good = S.simulate({ seeds: 6, events: 8000, scenarios: ["genuine_strong"] }).results.genuine_strong;
ok(good.validated >= 0.8 && good.becameChampion >= 0.3, "a large real gain on 8,000 games is validated and reaches champion (" + JSON.stringify(good) + ")");
console.log(`bb learner-sim tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
