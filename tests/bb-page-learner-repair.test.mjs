/* LOCKED NOTES of the second round: LOCKED #1501 (issue 803), LOCKED #1502 (issue 804), LOCKED #2332 (issue 775) */
/* BB-LEARNER-REPAIR-V2 page checks: the auto-pause reopen rule (B8), buffer provenance on live picks (B5), the inline
   evidence engine (B14) and the learner dashboard (B13). Test data only; every network request is blocked. */
import { createRequire } from "module"; const require = createRequire(import.meta.url); const { chromium } = require("playwright");
import path from "path"; import { fileURLToPath } from "url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
let pass = 0, fail = 0; const ok = (name, c, extra) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (extra ? " — " + extra : "")); } };
const browser = await chromium.launch(); const page = await browser.newPage();
const errors = []; page.on("pageerror", (e) => errors.push(String(e)));
await page.route("**/*", (r) => r.request().url().startsWith("file:") ? r.continue() : r.abort());
await page.goto("file://" + path.join(__dirname, "..", "index.html"));
await page.waitForTimeout(3000);
const R = await page.evaluate(async () => {
  const out = {}, P = window.bbEdgeLab._pure, H = window.bbEdgeLab.helpers, DAY = 864e5, t0 = Date.UTC(2026, 8, 1);
  let k = 0;
  const row = (res, at) => ({ league: "acb", market: "ft", result: res ? "WIN" : "LOSS", p: null, settled: at, t: at, cap: at, id: "r" + (k++) });
  const seq = (pattern, start, perDay) => pattern.split("").map((c, i) => row(c === "W", start + Math.floor(i / (perDay || 3)) * DAY + (i % (perDay || 3)) * 36e5));
  /* 20 picks with 6 wins: pauses (<= 7 of the last 20) */
  const losing = seq("LLWLLWLLLWLLWLLLWLLW", t0);
  out.paused = P.replayScope(losing, P.CFG.lm, t0 + 8 * DAY);
  /* then 20 shadow picks at 12 of 20 (60%): the old rule reopened here; the evidence is far too thin */
  const thin = losing.concat(seq("WLWLWWLWLWWLWLWLWWLW", t0 + 8 * DAY));
  out.thin = P.replayScope(thin, P.CFG.lm, t0 + 16 * DAY);
  out.thinOldRule = (function () { const l = thin.slice(-20), w = l.filter((r) => r.result === "WIN").length; return w / 20 >= Math.max(P.CFG.resumeFloor, P.CFG.minWin + P.CFG.resumeMargin); })();
  /* a clear recovery: 30 shadow picks, 24 wins */
  const strong = losing.concat(seq("WWWLWWWWLWWWWWLWWWWLWWWWLWWWLW", t0 + 8 * DAY));
  out.strong = P.replayScope(strong, P.CFG.lm, t0 + 20 * DAY);
  /* 28-day cooldown: with 25 losing-ish shadow picks it stays paused; with 5 shadow picks it gets a fresh trial */
  const many = losing.concat(seq("LWLLWLLWLLLWLLWLLWLLWLLWL", t0 + 8 * DAY, 1));
  out.coolMany = P.replayScope(many, P.CFG.lm, t0 + 60 * DAY);
  const few = losing.concat(seq("LWLWL", t0 + 8 * DAY));
  out.coolFew = P.replayScope(few, P.CFG.lm, t0 + 60 * DAY);
  /* the web-worker copy (stringified functions) gives the same answer as the page copy */
  await window.bbWorker.define("edgeScopesTest", window.bbEdgeLab.scopesSource());
  const a = JSON.stringify(await window.bbWorker.call("edgeScopesTest", [strong.concat(many), t0 + 60 * DAY, JSON.parse(JSON.stringify(P.CFG))], 30000)), b = JSON.stringify(Array.from(P.computeScopes(strong.concat(many), t0 + 60 * DAY).entries()));
  out.workerSame = a === b;
  /* inline engine */
  out.engine = window.BBEvidence && window.BBEvidence.VERSION;
  /* dashboard with a v2 registry: champion, challenger, previous champion and history are shown */
  const E = window.BBEvidence, fp = (v) => E.settingFp("threshold", "acb|ft", { value: v });
  const reg = { v: 2, updatedAtMs: t0, entries: { "threshold:acb|ft": { key: "threshold:acb|ft", kind: "threshold", scope: "acb|ft", v: 2, defaultValue: 4, canaryShare: 0.2, nextVersion: 4,
    champion: { version: 2, fingerprint: fp(5), value: 5, sinceMs: t0, explanation: "champ", predecessor: { version: 1, fingerprint: fp(4.5), setting: { value: 4.5 } } },
    challenger: { version: 3, fingerprint: fp(6), value: 6, sinceMs: t0, explanation: "chal", monitor: { verdict: "WATCH", n: 50, need: 40, mean: -0.01, ci: [-0.05, 0.03] } },
    championHistory: [{ version: 1, fingerprint: fp(4.5), value: 4.5, ended: "REPLACED", toMs: t0 }], rejected: [], history: [{ atMs: t0, from: "CHAMPION", to: "CANARY", why: "v3" }], state: "CANARY" } } };
  window.bbEvPromotions.state.fetchedAtMs = Date.now(); window.bbEvPromotions.state.registry = reg;
  out.live = E.livePromotionFor(reg, "acb", "ft", "acb|1", "threshold");
  out.liveArms = {}; for (let i = 0; i < 2000; i++) { const lp = E.livePromotionFor(reg, "acb", "ft", "acb|" + i, "threshold"); out.liveArms[lp.arm + ":" + lp.value] = (out.liveArms[lp.arm + ":" + lp.value] || 0) + 1; }
  /* postSim on a buffered pick uses the main-line edge: champion 5 / challenger 6; main edge 4.5 (moved edge 6.5) */
  const p = { marketKey: "ft", pick: "OVER 101.5", displayPick: "OVER 101.5", edge: 6.5, line: 101.5, bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 2, bbBufMidEdge: 4.5, bbBufMidLine: 99.5 };
  window.bbEvPromotions.postSim([p], "acb", { eventId: "777" });
  out.postSim = { pick: p.pick, thr: p.bbEvThreshold, ver: p.bbEvVersion, reason: p.noPlayReason };
  return out;
});
ok("a losing scope pauses", R.paused.status === "PAUSED" && R.paused.pauses === 1, JSON.stringify(R.paused));
ok("old rule would have reopened on 12 of 20 shadow picks", R.thinOldRule === true);
ok("12 of 20 shadow picks no longer reopen it (B8)", R.thin.status === "PAUSED" && R.thin.reopens === 0, JSON.stringify({ s: R.thin.status, r: R.thin.reopens, n: R.thin.note }));
ok("a clear recovery (24 of 30) reopens it", R.strong.status === "ACTIVE" && R.strong.reopens === 1 && R.strong.note === "recovered", JSON.stringify({ s: R.strong.status, n: R.strong.note }));
ok("after 28 days with enough losing shadow picks it stays paused", R.coolMany.status === "PAUSED" && /still paused/.test(R.coolMany.note), JSON.stringify({ s: R.coolMany.status, n: R.coolMany.note }));
ok("after 28 days with too few shadow picks it gets a fresh trial", R.coolFew.status === "ACTIVE" && /probation/.test(R.coolFew.note), JSON.stringify({ s: R.coolFew.status, n: R.coolFew.note }));
ok("the web-worker copy of the pause rules answers exactly like the page", R.workerSame === true);
ok("the page runs evidence engine v2", /^bb-evidence-v2\./.test(String(R.engine)), R.engine);
const canaryShare = (R.liveArms["CANARY:6"] || 0) / 2000;
ok("live arms: 20% challenger 6, 80% champion 5, never the default", Math.abs(canaryShare - 0.2) < 0.03 && (R.liveArms["CONTROL:5"] || 0) + (R.liveArms["CANARY:6"] || 0) === 2000, JSON.stringify(R.liveArms));
ok("a buffered pick is judged on its main-line edge (4.5 < " + R.postSim.thr + ") and becomes NO PLAY", R.postSim.pick === "NO PLAY" && /did not clear/.test(R.postSim.reason || "") && /4\.50/.test(R.postSim.reason || ""), JSON.stringify(R.postSim));
ok("the pick records which setting version decided it", /^bb-evidence-v2\.[^|]*\|threshold\|(CANARY|CONTROL)\|v[23]\|/.test(String(R.postSim.ver)), R.postSim.ver);
/* dashboard */
await page.evaluate(() => { const d = document.createElement("div"); d.id = "__t"; document.body.appendChild(d); });
const dash = await page.evaluate(() => { if (typeof window.bbEvidence.render !== "function") return "missing render"; window.bbEvidence.render(); const host = document.querySelector("#bbEvidenceHost"); return host ? host.textContent : "missing host"; });
ok("evidence centre renders with a v2 registry", /Champion: v2/.test(dash) && /Challenger: v3/.test(dash) && /Previous champion: v1/.test(dash) && /REPLACED/.test(dash), String(dash).slice(0, 500));
/* LOCKED NOTE #2332: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const buf = await page.evaluate(() => { const ko = Date.now() + 5 * 36e5, b = window.bbALCapturePredictionBatch({ league: "nba", finalLines: { ft: 99.5 }, fixtureMeta: { eventId: "775775", eventDate: new Date(ko).toISOString(), homeTeam: "Synth Home", awayTeam: "Synth Away" }, finalPicks: [{ marketKey: "ft", pick: "OVER 99.5", displayPick: "OVER 99.5", line: 99.5, displayLineUsed: 99.5, proj: 106, edge: 6.5, winProbability: 0.6, pushProbability: 0, confidence: "B", bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 2, bbBufAt: 5, bbBufMidLine: 101, bbBufMidEdge: 4.5, bbBufMidPick: "OVER 101", bbBufMidPrice: 1.91, bbBufPrice: 1.7 }] }); return b && b.markets && b.markets[0] && b.markets[0].features; });
ok("the page saves where a moved line came from, without prices", !!buf && buf.bbBufV === "BB-BUFFER-LINE-V1" && buf.bbBufSteps === 2 && buf.bbBufMidLine === 101 && buf.bbBufMidEdge === 4.5 && buf.bbBufMidPick === "OVER 101" && !("bbBufMidPrice" in buf) && !("bbBufPrice" in buf), JSON.stringify(buf));
ok("no page errors", errors.length === 0, errors.slice(0, 3).join(" | "));
await browser.close();
console.log(`bb page learner-repair tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
