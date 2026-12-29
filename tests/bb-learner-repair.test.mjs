/* LOCKED NOTES of the second round: LOCKED #1482 (issue 776), LOCKED #1483 (issue 777), LOCKED #1484 (issue 778), LOCKED #1538 (issue 1057) */
/* BB-LEARNER-REPAIR-V2 regression tests (Operation Godfather basketball learner repair, 21 Dec 2026).
   Synthetic, seeded records only; nothing is fetched. Run: node tests/bb-learner-repair.test.mjs
   Each block names the audit issue it guards (docs/learner-audit-2026-12-21.md). */
import { createRequire } from "module"; const require = createRequire(import.meta.url);
import fs from "fs";
const E = require("../shared/bb-evidence-engine.js");
const JOB = require("../tools/evidence-job.js");
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };
const clone = (x) => JSON.parse(JSON.stringify(x));
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const T0 = Date.UTC(2026, 6, 1), DAY = 864e5;

/* one settled ft record; side OVER, line 100; win -> actual 110 */
function rec(i, o) {
  o = o || {};
  const win = o.win !== false, edge = o.edge == null ? 5 : o.edge, ev = o.ev || T0 + i * 3600e3;
  const m = { marketKey: o.market || "ft", line: 100, side: "OVER", edge: edge, baseThreshold: o.thr == null ? 4 : o.thr, decision: Math.abs(edge) >= (o.thr == null ? 4 : o.thr) ? "PLAY" : "NO PLAY",
    gateClass: o.gateClass || (Math.abs(edge) >= (o.thr == null ? 4 : o.thr) ? "PLAY" : "THRESHOLD_BLOCK"), odds: o.odds == null ? null : o.odds, result: win ? "WIN" : "LOSS", actualValue: win ? 110 : 90 };
  if (o.features) m.features = o.features;
  return { id: (o.prefix || "g") + i, league: o.league || "l1", eventId: String((o.idBase || 1000) + i), eventIdVerified: true, eventIdentityVerified: o.identity !== false, competitionId: o.competition === null ? null : "c" + (o.league || "l1"),
    eventDateMs: ev, capturedAtMs: o.cap || ev - 7200e3, teamAName: "A" + (o.prefix || "") + i, teamBName: "B" + (o.prefix || "") + i, markets: [m] };
}

/* ---------- B14: the page runs exactly the shared engine ---------- */
{
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8"), src = fs.readFileSync(new URL("../shared/bb-evidence-engine.js", import.meta.url), "utf8");
  const B = "/* === BB-EVIDENCE-V1 BEGIN === */", EN = "/* === BB-EVIDENCE-V1 END === */";
  const i = html.indexOf(B), j = html.indexOf(EN);
  ok(i > 0 && j > i && html.indexOf(B, i + 1) < 0, "one inline engine block in index.html");
  ok(html.slice(i, j + EN.length) === src.slice(src.indexOf(B), src.indexOf(EN) + EN.length), "inline engine == shared/bb-evidence-engine.js byte for byte (B14)");
  ok(/bb-evidence-v2\./.test(E.VERSION), "engine version v2: " + E.VERSION);
}

/* ---------- B1: PARTIAL identity/competition rows never count as evidence ---------- */
{
  const rows = E.flatten([rec(1), rec(2, { identity: false }), rec(3, { competition: null }), rec(4, { identity: false, competition: null })]);
  ok(rows[0].gateOk === true && rows[1].gateOk === false && rows[2].gateOk === false && rows[3].gateOk === false, "identity-unverified and competition-missing rows fail the gate");
  ok(JSON.stringify(rows[1].gateFailures) === '["event_identity_unverified"]' && JSON.stringify(rows[2].gateFailures) === '["competition_id_missing"]', "gate failures name the check");
  /* 600 good games + 600 unverified games where the unverified ones carry a strong fake signal: the experiments must
     not see them, and their event counts must equal the verified games only */
  const b = [];
  for (let i = 0; i < 600; i++) b.push(rec(i, { edge: 4 + (i % 5), win: i % 2 === 0 }));
  for (let i = 0; i < 600; i++) b.push(rec(i, { prefix: "u", idBase: 9000, identity: false, edge: 4 + (i % 5), win: (i % 5) >= 3 }));
  const rep = E.runAll(b, { promotions: null, nowMs: T0 + 90 * DAY, currentThreshold: { "l1|ft": 4 } });
  const ex = rep.experiments.filter((e) => e.scope === "l1|ft" && e.experiment === "edge_threshold")[0];
  ok(ex && ex.events === 600, "threshold experiment counts only gate-verified events (" + (ex && ex.events) + ")");
  ok(ex && ex.exclusions && ex.exclusions["hard_gate:event_identity_unverified"] === 600, "exclusions report the unverified games: " + JSON.stringify(ex && ex.exclusions));
  ok(rep.coverage.totals.gateVerifiedEvents === 600, "coverage reports 600 gate-verified events: " + rep.coverage.totals.gateVerifiedEvents);
}

/* ---------- B6: threshold population = decisions a threshold could change ---------- */
{
  ["PLAY", "THRESHOLD_BLOCK", "AUTO_PAUSE"].forEach((g) => ok(E.thresholdEligible({ gateOk: true, gateClass: g, decision: g === "PLAY" ? "PLAY" : "NO PLAY" }), g + " is in the threshold population"));
  ok(!E.thresholdEligible({ gateOk: false, gateClass: "PLAY", decision: "PLAY" }), "a row that failed the hard gate is never in the population");
  ["SAFETY_OR_DATA_BLOCK", "FORM_H2H_BLOCK", "INPUT_OR_SIDE_MISSING", "MARGIN_BLOCK", "GRADE_BLOCK", "OTHER_NO_PLAY"].forEach((g) => ok(!E.thresholdEligible({ gateOk: true, gateClass: g, decision: "NO PLAY" }), g + " is not in the threshold population"));
}

/* ---------- B5: buffer provenance ---------- */
{
  const after = E.BUFFER_RELEASE_MS + DAY;
  const buffered = rec(1, { ev: after + DAY, cap: after, edge: 6.5, features: { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 2, bbBufMidLine: 101, bbBufMidEdge: 4.5, bbBufMidPick: "OVER 101", bbBufAt: after } });
  const unknown = rec(2, { ev: after + DAY, cap: after, edge: 6.5 });
  const before = rec(3, { ev: T0, cap: T0 - 3600e3, edge: 6.5 });
  const unmoved = rec(4, { ev: after + DAY, cap: after, edge: 6.5, features: { bbBufV: "BB-BUFFER-LINE-V1", bbBufSteps: 0, bbBufAt: after } });
  const r = E.flatten([buffered, unknown, before, unmoved]);
  ok(r[0].decisionOk && r[0].buffer && r[0].buffer.moved && r[0].buffer.mainEdge === 4.5 && r[0].buffer.mainLine === 101, "a moved pick keeps its main-line decision");
  const dv = E.decisionView(r[0]);
  ok(dv.edge === 4.5 && dv.line === 101 && !("odds" in dv) && dv.bufferedLine === 100, "replay judges the threshold on the main-line edge and line, without a price");
  ok(r[1].decisionOk === false, "a post-release buffer-market record without provenance is not usable for decision experiments");
  const noProof = []; for (let i = 0; i < 200; i++) noProof.push(rec(i, { ev: after + DAY + i * 6 * 3600e3, cap: after, edge: 5, win: i % 5 > 0 }));
  const ex5 = E.runAll(noProof, { promotions: null, nowMs: after + 90 * DAY, currentThreshold: { "l1|ft": 4 } }).experiments.filter((e) => e.scope === "l1|ft" && e.experiment === "edge_threshold")[0];
  ok(ex5 && ex5.events === 0 && ex5.exclusions.buffer_provenance_unknown === 200, "the threshold experiment leaves them out: " + JSON.stringify(ex5 && [ex5.events, ex5.exclusions]));
  const trial = { v: 2, updatedAtMs: T0, entries: { "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", v: 2, champion: null, challenger: { version: 1, fingerprint: E.settingFp("threshold", "l1|ft", { value: 6 }), value: 6, sinceMs: T0 }, championHistory: [], rejected: [], history: [], nextVersion: 2, canaryShare: 0.2, defaultValue: 4 } } };
  const seen = (rows) => E.advancePromotions(clone(trial), [], E.flatten(rows), { nowMs: T0 + 10 * DAY }).registry.entries["threshold:l1|ft"].challenger.monitor.n;
  ok(seen(noProof.slice(0, 30)) === 0, "and the trial does not count them");
  ok(seen(Array.from({ length: 30 }, (_, i) => rec(i + 9, { edge: 5, gateClass: i < 10 ? "PLAY" : "FORM_H2H_BLOCK" }))) === 10, "the trial counts only decisions a threshold could change");
  ok(r[2].decisionOk === true && r[3].decisionOk === true && !(r[3].buffer && r[3].buffer.moved), "pre-release records and unmoved picks keep their own line");
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  ok(/"bbBufV", "bbBufSteps", "bbBufAt", "bbBufMidLine", "bbBufMidEdge", "bbBufMidPick"/.test(html) && !/bbBufMidPrice|bbBufPrice/.test(html), "the page captures the buffer provenance fields, without prices (words of the code only)");
  ok(/bufMoved \? Number\(p\.bbBufMidEdge\) : Number\(p\.edge\)/.test(html), "the live evidence threshold uses the main-line edge of a buffered pick (words of the code only)");
}

/* ---------- B2/B11: a candidate must beat the incumbent; 4 -> 4 is never a change ---------- */
{
  /* the incumbent 4 is the best: edges from 4 up win 60%, all below 50% */
  const b = [];
  const r = rng(5);
  for (let i = 0; i < 3000; i++) { const e = 2 + r() * 8; b.push(rec(i, { edge: e, win: r() < (e >= 4 ? 0.6 : 0.5) })); }
  const rep = E.runAll(b, { promotions: null, nowMs: T0 + 200 * DAY, currentThreshold: { "l1|ft": 4 } });
  const ex = rep.experiments.filter((e) => e.scope === "l1|ft" && e.experiment === "edge_threshold")[0];
  ok(ex && ex.status === "REJECTED", "no validation when the incumbent is best (" + (ex && ex.status + ": " + (ex.reasons || []).join(" | ")) + ")");
  ok(ex && ex.currentThreshold === 4 && ex.chosenThreshold == null, "the incumbent is never the chosen candidate (chosen " + (ex && ex.chosenThreshold) + ")");
  /* LOCKED NOTE #611: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  ok(rep.promotions && rep.promotions.entries && !(rep.promotions.entries["threshold:l1|ft"] && rep.promotions.entries["threshold:l1|ft"].challenger), "no canary");
  /* only edges from 7 up win, so another limit really is tested */
  const r7 = rng(6), better = []; for (let i = 0; i < 3000; i++) { const e = 2 + r7() * 8; better.push(rec(i, { edge: e, win: r7() < (e >= 7 ? 0.65 : 0.48) })); }
  const did = E.runAll(better, { promotions: null, nowMs: T0 + 200 * DAY, currentThreshold: { "l1|ft": 4 } }).experiments.filter((e) => e.test);
  ok(did.length > 0 && did.every((e) => e.experimentId && e.hypothesisId && e.dataFingerprint), "every tested experiment has an id, a hypothesis and a data fingerprint (" + did.length + " tested)");
  /* a VALIDATED experiment whose candidate equals the live setting is refused by the promotion step */
  const fake = { experiment: "edge_threshold", scope: "l1|ft", status: "VALIDATED", events: 500, chosenThreshold: 4, currentThreshold: 4, incumbentFingerprint: E.fingerprintOf(E.incumbentKey("threshold", { value: 4 })), validation: {}, test: {} };
  const out = E.advancePromotions(null, [fake], [], { nowMs: T0 });
  ok(!out.registry.entries["threshold:l1|ft"] && /equals the live setting/.test(fake.promotionNote || ""), "4 -> 4 never starts a canary: " + fake.promotionNote);
}

/* ---------- B9: 120 gate-verified events to start a canary; stale incumbent; cooldown ---------- */
function fakeEx(value, events, incValue, extra) {
  return Object.assign({ experiment: "edge_threshold", scope: "l1|ft", status: "VALIDATED", events: events, chosenThreshold: value, currentThreshold: incValue, incumbentFingerprint: E.fingerprintOf(E.incumbentKey("threshold", { value: incValue })), validation: { n: 100, roi: 0.1, gainPerEvent: 0.05 }, test: { p: 0.001 }, experimentId: "x" + value }, extra || {});
}
{
  let ex = fakeEx(6, 119, 4), out = E.advancePromotions(null, [ex], [], { nowMs: T0 });
  ok(!out.registry.entries["threshold:l1|ft"] && /120/.test(ex.promotionNote), "VALIDATED on 119 events: no canary yet (" + ex.promotionNote + ")");
  ex = fakeEx(6, 120, 4); out = E.advancePromotions(null, [ex], [], { nowMs: T0 });
  const e = out.registry.entries["threshold:l1|ft"];
  ok(e && e.challenger && e.challenger.version === 1 && e.challenger.value === 6 && !e.champion && e.defaultValue === 4 && e.state === "CANARY", "120 events: challenger v1 on canary, no champion, default 4 kept");
  ok(e && typeof e.challenger.fingerprint === "string" && e.challenger.fingerprint === E.settingFp("threshold", "l1|ft", { value: 6 }), "challenger carries its fingerprint");
  /* the live champion is 4.5 but the experiment was measured against 4 */
  const withChamp = { v: 2, updatedAtMs: T0, entries: { "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", v: 2, champion: { version: 1, fingerprint: E.settingFp("threshold", "l1|ft", { value: 4.5 }), value: 4.5, sinceMs: T0 }, challenger: null, championHistory: [], rejected: [], history: [], nextVersion: 2, canaryShare: 0.2, defaultValue: 4 } } };
  ex = fakeEx(7, 300, 4); out = E.advancePromotions(withChamp, [ex], [], { nowMs: T0 });
  ok(!out.registry.entries["threshold:l1|ft"].challenger && /changed since/.test(ex.promotionNote), "an experiment measured against another incumbent is refused: " + ex.promotionNote);
  /* cooldown: the same setting rejected 10 days ago is not retried */
  const cool = JSON.parse(JSON.stringify(withChamp)); cool.entries["threshold:l1|ft"].rejected.push({ version: 9, fingerprint: E.settingFp("threshold", "l1|ft", { value: 7 }), value: 7, atMs: T0 - 10 * DAY, outcome: "ROLLED_BACK" });
  ex = fakeEx(7, 300, 4.5); out = E.advancePromotions(cool, [ex], [], { nowMs: T0 });
  ok(!out.registry.entries["threshold:l1|ft"].challenger && /less than 30 days/.test(ex.promotionNote), "a setting rolled back 10 days ago is not retried: " + ex.promotionNote);
  for (const [days, allowed] of [[29, false], [30, true]]) {
    const c2 = JSON.parse(JSON.stringify(cool)); c2.entries["threshold:l1|ft"].rejected[0].atMs = T0 - days * DAY;
    const ex2 = fakeEx(7, 300, 4.5), out2 = E.advancePromotions(c2, [ex2], [], { nowMs: T0 });
    ok(!!out2.registry.entries["threshold:l1|ft"].challenger === allowed, "cooldown boundary " + days + " days: challenger " + (allowed ? "allowed" : "refused"));
  }
}

/* ---------- B3/B12: the canary needs proven improvement; neutral expires ---------- */
{
  const r = rng(11), noise = (n, mu) => Array.from({ length: n }, () => mu + (r() < 0.5 ? -1 : 1) * 0.9);
  let m = E.canaryMonitor(noise(39, -0.5), { practical: 0.005 });
  ok(m.verdict === "COLLECTING" || m.verdict === "WATCH", "under 40 events nothing is decided except harm: " + m.verdict);
  const alt = (n, mu) => Array.from({ length: n }, (_, i) => mu + (i % 2 ? 0.9 : -0.9));
  ok(E.canaryMonitor(alt(39, 0.5), { practical: 0.005 }).verdict === "ROLLBACK", "harm under 40 events still rolls back");
  ok(E.canaryMonitor(alt(39, -0.5), { practical: 0.005 }).verdict === "COLLECTING" && E.canaryMonitor(alt(40, -0.5), { practical: 0.005 }).verdict === "PASS", "better stream: COLLECTING at 39, PASS at 40");
  ok(E.canaryMonitor(alt(100, 0), { practical: 0.005, ageMs: 120 * DAY }).verdict === "WATCH", "neutral at exactly 120 days: not yet expired");
  m = E.canaryMonitor(((h) => h.concat(h))(noise(300, 0)), { practical: 0.005, ageMs: 10 * DAY });
  ok(m.verdict === "EXPIRE", "neutral after 600 fresh events: EXPIRE (" + m.verdict + ")");
  m = E.canaryMonitor(noise(100, 0), { practical: 0.005, ageMs: 121 * DAY });
  ok(m.verdict === "EXPIRE", "neutral after 120 days: EXPIRE (" + m.verdict + ")");
  m = E.canaryMonitor(noise(120, -0.4), { practical: 0.005, ageMs: 10 * DAY });
  ok(m.verdict === "PASS", "clearly better: PASS (" + m.verdict + " " + m.reason + ")");
  m = E.canaryMonitor(noise(60, 0.5), { practical: 0.005, ageMs: 10 * DAY });
  ok(m.verdict === "ROLLBACK", "clearly worse: ROLLBACK (" + m.verdict + ")");
  m = E.canaryMonitor(noise(120, -0.002), { practical: 0.005, ageMs: 10 * DAY });
  ok(m.verdict !== "PASS", "better but below the practical minimum: no PASS (" + m.verdict + ")");
  const small = Array.from({ length: 120 }, (_, i) => -0.002 + (i % 2 ? 1 : -1) * 0.001);
  ok(E.canaryMonitor(small, { practical: 0.005, ageMs: 10 * DAY }).verdict === "WATCH" && E.canaryMonitor(small, { practical: 0, ageMs: 10 * DAY }).verdict === "PASS", "surely better, but by less than the practical minimum: no PASS");
  /* false-promotion rate of the canary on neutral streams (seeded) */
  let passes = 0; const R = 400;
  for (let s = 0; s < R; s++) { const g = rng(1000 + s); const d = Array.from({ length: 300 }, () => (g() < 0.5 ? -1 : 1) * 0.9); if (E.canaryMonitor(d, { practical: 0.005 }).verdict === "PASS") passes++; }
  ok(passes / R <= 0.05, "neutral canaries promoted in " + passes + " of " + R + " seeded runs (<= 5%)");
}

/* ---------- B4 / §9 A-G: champion registry ---------- */
/* threshold scope l1|ft. Fresh rows after the canary start: edges at `edge`, winning with probability p. */
function fresh(n, edge, p, seed, startMs, league) {
  const r = rng(seed), out = [];
  /* games 6 h apart: the harm monitor clusters games by day and needs >= 5 days of evidence (BB-LEARNER-COMPLETION-V3) */
  for (let i = 0; i < n; i++) out.push(rec(i, { prefix: "f" + seed + "_", idBase: seed * 100000, ev: startMs + (i + 1) * 6 * 3600e3, edge: edge, win: r() < p, league: league || "l1" }));
  return E.flatten(out);
}
function reg(entries) { return { v: 2, updatedAtMs: T0, entries: entries }; }
function entry(scope, o) {
  const e = { key: "threshold:" + scope, kind: "threshold", scope: scope, v: 2, champion: null, challenger: null, championHistory: [], rejected: [], history: [], nextVersion: 1, canaryShare: 0.2, defaultValue: 4 };
  return Object.assign(e, o || {});
}
const S = (v, ver, extra) => Object.assign({ version: ver, fingerprint: E.settingFp("threshold", "l1|ft", { value: v }), value: v, sinceMs: T0 }, extra || {});
{ /* A: the first-ever challenger fails -> no champion, default live, challenger archived */
  const prev = reg({ "threshold:l1|ft": entry("l1|ft", { challenger: S(6, 1), nextVersion: 2 }) });
  const out = E.advancePromotions(prev, [], fresh(80, 5, 0.85, 1, T0), { nowMs: T0 + 10 * DAY });
  const e = out.registry.entries["threshold:l1|ft"];
  ok(e && !e.challenger && !e.champion && e.rejected.length === 1 && e.rejected[0].version === 1 && e.rejected[0].outcome === "ROLLED_BACK", "A: failed first challenger is archived, no champion: " + JSON.stringify(e && { ch: e.challenger, cp: e.champion, rj: e.rejected }));
  ok(E.livePromotionFor(out.registry, "l1", "ft", "l1|1", "threshold") === null, "A: the page's own default threshold is live again");
}
{ /* B: A -> B fails -> champion A stays exactly */
  const champ = S(4.5, 1, { predecessor: { version: null, fingerprint: null, setting: { value: 4 } } });
  const prev = reg({ "threshold:l1|ft": entry("l1|ft", { champion: clone(champ), challenger: S(6, 2), nextVersion: 3 }) });
  const out = E.advancePromotions(prev, [], fresh(80, 5, 0.85, 2, T0), { nowMs: T0 + 10 * DAY });
  const e = out.registry.entries["threshold:l1|ft"];
  ok(e && !e.challenger && e.champion && e.champion.version === 1 && e.champion.fingerprint === champ.fingerprint && e.champion.value === 4.5, "B: champion v1 untouched after challenger v2 fails");
  ok(e && e.rejected.length === 1 && e.rejected[0].version === 2, "B: challenger v2 archived");
  const lp = E.livePromotionFor(out.registry, "l1", "ft", "l1|1", "threshold");
  ok(lp && lp.arm === "CHAMPION" && lp.value === 4.5 && lp.version === 1, "B: every game uses champion v1");
}
let afterC = null;
{ /* C: A -> B succeeds -> B champion, A archived as its exact predecessor */
  const champ = S(4.5, 1, { predecessor: { version: null, fingerprint: null, setting: { value: 4 } } });
  const prev = reg({ "threshold:l1|ft": entry("l1|ft", { champion: clone(champ), challenger: S(6, 2), nextVersion: 3 }) });
  const out = E.advancePromotions(prev, [], fresh(120, 5, 0.2, 3, T0), { nowMs: T0 + 10 * DAY });
  const e = out.registry.entries["threshold:l1|ft"];
  ok(e && !e.challenger && e.champion && e.champion.version === 2 && e.champion.value === 6, "C: challenger v2 becomes champion on proven improvement");
  ok(e && e.championHistory.length === 1 && e.championHistory[0].version === 1 && e.championHistory[0].ended === "REPLACED" && e.championHistory[0].fingerprint === champ.fingerprint, "C: champion v1 archived (REPLACED)");
  ok(e && e.champion.predecessor && e.champion.predecessor.version === 1 && e.champion.predecessor.setting.value === 4.5, "C: v2 records v1 as its predecessor");
  afterC = out.registry;
}
{ /* D: a later challenger C fails -> champion B stays */
  const prev = clone(afterC); const e0 = prev.entries["threshold:l1|ft"];
  const since = T0 + 20 * DAY;
  e0.challenger = { version: 3, fingerprint: E.settingFp("threshold", "l1|ft", { value: 8 }), value: 8, sinceMs: since }; e0.nextVersion = 4;
  const out = E.advancePromotions(prev, [], fresh(80, 7, 0.85, 4, since), { nowMs: since + 10 * DAY });
  const e = out.registry.entries["threshold:l1|ft"];
  ok(e && !e.challenger && e.champion.version === 2 && e.champion.value === 6 && e.championHistory.length === 1 && e.rejected.some((x) => x.version === 3), "D: challenger v3 fails, champion v2 and v1's archive unchanged");
}
{ /* champion rollback restores the exact previous champion (not the default) */
  const prev = clone(afterC);
  const since = T0 + 20 * DAY;
  prev.entries["threshold:l1|ft"].champion.sinceMs = since;
  /* edges 5 now win: champion 6 (skips them) does worse than its predecessor 4.5 */
  const out = E.advancePromotions(prev, [], fresh(80, 5, 0.9, 5, since), { nowMs: since + 10 * DAY });
  const e = out.registry.entries["threshold:l1|ft"];
  ok(e && e.champion && e.champion.version === 1 && e.champion.value === 4.5 && e.champion.fingerprint === E.settingFp("threshold", "l1|ft", { value: 4.5 }) && e.champion.restoredAfter === 2, "rollback restores champion v1 exactly: " + JSON.stringify(e && e.champion));
  ok(e && e.championHistory.some((x) => x.version === 2 && x.ended === "ROLLED_BACK") && e.rejected.some((x) => x.version === 2 && x.outcome === "ROLLED_BACK"), "the rolled-back champion v2 is archived, not deleted");
  ok(e && e.history.slice(-1)[0].to === "CHAMPION" && /restored exactly/.test(e.history.slice(-1)[0].why), "history says v1 was restored");
}
{ /* E: independent scopes */
  const c1 = S(4.5, 1, { predecessor: { version: null, fingerprint: null, setting: { value: 4 } } });
  const c2 = Object.assign(S(5, 1, { predecessor: { version: null, fingerprint: null, setting: { value: 4 } } }), { fingerprint: E.settingFp("threshold", "l2|ft", { value: 5 }) });
  const prev = reg({ "threshold:l1|ft": entry("l1|ft", { champion: clone(c1), challenger: S(6, 2), nextVersion: 3 }), "threshold:l2|ft": entry("l2|ft", { champion: clone(c2), nextVersion: 2 }) });
  const out = E.advancePromotions(prev, [], fresh(80, 5, 0.85, 6, T0), { nowMs: T0 + 10 * DAY });
  ok(JSON.stringify(out.registry.entries["threshold:l2|ft"].champion) === JSON.stringify(c2), "E: a failure in l1 leaves the l2 champion untouched");
  ok(out.registry.entries["threshold:l1|ft"].champion.version === 1, "E: l1 keeps its own champion");
  const lp2 = E.livePromotionFor(out.registry, "l2", "ft", "l2|9", "threshold");
  ok(lp2 && lp2.value === 5 && lp2.arm === "CHAMPION", "E: l2 games use the l2 champion");
}
{ /* F: corrupted registry */
  ok(!E.validateRegistry({ v: 2, entries: { "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", championHistory: "x", rejected: [], history: [], champion: { version: 0, value: 4 } } } }).ok, "F: a malformed v2 registry fails validation");
  ok(!E.validateRegistry({ v: 9, entries: {} }).ok && !E.validateRegistry("nope").ok, "F: unknown version / non-object fail validation");
  const bad = JOB.readRegistry({ ok: true, promotions: { v: 2, entries: [] } });
  ok(bad.promotions === undefined && /validation/.test(bad.registryProblem), "F: the job never advances or overwrites a registry that fails validation");
  const none = JOB.readRegistry({ ok: true, promotions: null });
  ok(none.promotions === null && none.registryBase === null, "F: a missing registry is a first run");
  const good = JOB.readRegistry({ ok: true, promotions: clone(afterC) });
  ok(good.promotions && good.registryBase === String(afterC.updatedAtMs), "F: a valid registry is read with its compare-and-swap base");
  /* v1 -> v2 migration keeps every entry and the live setting */
  const v1 = { v: 1, updatedAtMs: T0, entries: { "projection:ALL|h1": { key: "projection:ALL|h1", kind: "projection", scope: "ALL|h1", state: "CANARY", cfg: { window: 10, wOff: 0.4, hCap: 0.5, lam: 0 }, previous: { window: 5, wOff: 0.2, hCap: 0.5, lam: 0 }, sinceMs: T0, stateAtMs: T0, history: [{ atMs: T0, from: "VALIDATED", to: "CANARY", why: "x" }], canaryShare: 0.2 },
    "threshold:l1|ft": { key: "threshold:l1|ft", kind: "threshold", scope: "l1|ft", state: "CANARY", value: 6, previous: 4, sinceMs: T0, stateAtMs: T0, history: [{ atMs: T0, from: "VALIDATED", to: "CANARY", why: "y" }], canaryShare: 0.2 } } };
  const m2 = E.migrateRegistry(clone(v1), T0 + DAY);
  const me = m2.entries["projection:ALL|h1"], te = m2.entries["threshold:l1|ft"];
  ok(Object.keys(m2.entries).length === 2 && te && te.challenger && te.challenger.value === 6 && te.defaultValue === 4 && !te.champion, "F: the second entry comes over with its setting before it as the default");
  ok(m2.v === 2 && me && me.challenger && me.challenger.version === 2 && JSON.stringify(me.challenger.cfg) === JSON.stringify(v1.entries["projection:ALL|h1"].cfg) && me.champion && JSON.stringify(me.champion.cfg) === JSON.stringify(v1.entries["projection:ALL|h1"].previous) && me.history.length === 1, "F: the live v1 canary migrates to challenger v1 with its history");
  ok(E.validateRegistry(m2).ok, "F: the migrated registry validates");
}
{ /* G: restarts and repeated scheduled runs keep the champion */
  const r1 = E.advancePromotions(clone(afterC), [], [], { nowMs: T0 + 40 * DAY });
  const r2 = E.advancePromotions(JSON.parse(JSON.stringify(r1.registry)), [], [], { nowMs: T0 + 41 * DAY });
  const c0 = afterC.entries["threshold:l1|ft"].champion, c2 = r2.registry.entries["threshold:l1|ft"].champion;
  ok(c2.version === c0.version && c2.fingerprint === c0.fingerprint && c2.value === c0.value, "G: two more scheduled runs without evidence keep champion v2");
  const runA = E.advancePromotions(clone(afterC), [], fresh(60, 5, 0.5, 7, T0 + 30 * DAY), { nowMs: T0 + 50 * DAY });
  const runB = E.advancePromotions(clone(afterC), [], fresh(60, 5, 0.5, 7, T0 + 30 * DAY), { nowMs: T0 + 50 * DAY });
  ok(JSON.stringify(runA.registry) === JSON.stringify(runB.registry), "G: the same inputs give the same registry (deterministic)");
}

/* ---------- B7: repeated testing ---------- */
{
  const mk = (events, p) => ({ hypothesisId: "threshold:l1|ft:abc", status: "VALIDATED", events: events, test: { p: p }, reasons: [] });
  let e1 = mk(300, 0.001), led = E.controlRepeatedTesting([e1], {}, T0);
  ok(e1.status === "VALIDATED" && led["threshold:l1|ft:abc"].looks === 1 && e1.test.alpha === 0.030396, "first look spends alpha x 6/pi^2");
  let e2 = mk(310, 0.001); E.controlRepeatedTesting([e2], led, T0 + DAY);
  ok(e2.status === "PROMISING" && /no new confirmatory look/.test(e2.reasons.join(" ")), "the same hypothesis on barely more data is not re-tested");
  let e3 = mk(400, 0.02); led = E.controlRepeatedTesting([e3], led, T0 + 2 * DAY);
  ok(e3.status === "PROMISING" && e3.test.look === 2, "look 2 must clear alpha x 6/(4 pi^2) (p 0.02 does not)");
  const many = Array.from({ length: 20 }, (_, i) => ({ hypothesisId: "h" + i, status: "VALIDATED", events: 300, test: { p: 0.01 }, reasons: [] }));
  E.controlRepeatedTesting(many, {}, T0);
  ok(many.every((e) => e.status === "PROMISING"), "20 tests at p=0.01 in one run: none survives Holm");
  const mixed = [{ hypothesisId: "strong", status: "VALIDATED", events: 300, test: { p: 0.0001 }, reasons: [] }, ...Array.from({ length: 19 }, (_, i) => ({ hypothesisId: "weak" + i, status: "VALIDATED", events: 300, test: { p: 0.9 }, reasons: [] }))];
  E.controlRepeatedTesting(mixed, {}, T0);
  ok(mixed[0].status === "VALIDATED" && mixed.slice(1).every((e) => e.status === "PROMISING"), "the strongest test survives Holm, the rest do not");
}

/* ---------- canary assignment is stable and near 20% ---------- */
{
  let c = 0; const N = 20000;
  for (let i = 0; i < N; i++) if (E.canaryArm("l1|" + i, 0.2) === "CANARY") c++;
  ok(Math.abs(c / N - 0.2) < 0.01, "canary share " + (c / N).toFixed(4) + " is within 1 point of 20%");
  ok(E.canaryArm("nba|123", 0.2) === E.canaryArm("nba|123", 0.2), "the same game always gets the same arm");
}

/* ---------- report governance ---------- */
{
  const b = []; for (let i = 0; i < 50; i++) b.push(rec(i));
  const rep = E.runAll(b, { promotions: null, nowMs: T0 + 10 * DAY });
  ok(rep.governance && rep.governance.registryVersion === 2 && JSON.stringify(rep.governance.minPractical) === JSON.stringify({ projection: 0.10, advanced: 0.10, threshold: 0.02, thrmult: 0.02 }) && rep.governance.canaryPolicy.minEvents === 40, "report states its governance policy");
}
console.log(`bb learner-repair tests: ${pass} passed, ${fail} failed`); if (fail) process.exit(1);
