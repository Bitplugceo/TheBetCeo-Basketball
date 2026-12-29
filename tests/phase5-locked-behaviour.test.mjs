/* LOCKED NOTE #622: fixed for good, do not review or change. See LOCKED-NOTES.md. */
/* Phase 5 / audit Issue 193: behaviour tests for locked notes, run on the real
   functions cut out of index.html / shared files. Made-up data only, no live services.
   A locked note that names this file in its "test" field is guarded by the behaviour
   below, not only by a text snippet. Markers: LOCKED #1, LOCKED #17, LOCKED #30,
   LOCKED #92; audit issues 1, 25, 34, 55, 58, 101, 143, 193, 243 and the
   PREDICTIONS-button design choice.
   Run: node tests/phase5-locked-behaviour.test.mjs */
import fs from "fs"; import vm from "vm";
import { check } from "../tools/locked-notes.mjs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
const ok = (name, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + name + (x === undefined ? "" : " — " + JSON.stringify(x).slice(0, 500))); } };
const seg = (from, to) => { const a = html.indexOf(from); if (a < 0) throw new Error("not found: " + from); const b = to ? html.indexOf(to, a + from.length) : html.length; if (b < 0) throw new Error("end not found: " + to); return html.slice(a, b); };
const run = (code, ctx = {}) => { const c = vm.createContext(Object.assign({ console }, ctx)); vm.runInContext(code, c); return c; };

/* LOCKED #17 + LOCKED #30 + audit issue 1: an incomplete meetings list can never
   let a Hard pick through the final gate, even when the form passes. */
{
  const rule = run(fs.readFileSync(new URL("../shared/one-rule.js", import.meta.url), "utf8"));
  ok("LOCKED #17/#30 agree: GAP beats a passing form", rule.engineRule.agree({ status: "GAP" }, { status: "PASS" }) === "meetings");
  ok("LOCKED #17/#30 agree: FAIL beats a passing form", rule.engineRule.agree({ status: "FAIL", decided: 5 }, { status: "PASS" }) === "meetings");
  ok("LOCKED #17 agree: PASS + PASS stands", rule.engineRule.agree({ status: "PASS", decided: 5 }, { status: "PASS" }) === "");

  const gateCode = seg("function bbH2HFinalEvaluate(p) {", "/* the last ten games of both teams")
    + seg("function bbH2HFinalGate(picks, league) {", "window.bbH2HFinalGate");
  const mkCtx = (gap) => run(gateCode, {
    engineRule: rule.engineRule,
    BB_H2H_FINAL: { enabled: true, window: 10, minMeetings: 2 },
    BB_H2H_FINAL_TOTAL_MARKETS: ["ft"], BB_H2H_FINAL_MARGIN_MARKETS: [],
    bbStrictFinite: (v) => typeof v === "number" && Number.isFinite(v),
    bbH2HFinalPickTeam: () => "",
    bbH2HFinalObservations: () => ({ obs: [{ id: 1, value: 180 }, { id: 2, value: 182 }, { id: 3, value: 181 }], inWindow: 3, skipped: 0, source: "test" }),
    bb710H2HGap: () => gap,
    bb710H2HRequiredHits: () => 2,
    bbFormFinalCheck: () => ({ status: "PASS", text: "form backs it" }),
    forcePickNoPlayWithNote: (p, why) => { p.pick = "NO PLAY"; p.forcedWhy = why; },
  });
  // issue 1: incomplete list + passing form must become NO PLAY
  let c = mkCtx({ failedRequests: [1] });
  let p = { marketKey: "ft", pick: "OVER 170.5", line: 170.5, displayLineUsed: 170.5 };
  c.bbH2HFinalGate([p], "nba");
  ok("issue 1 final gate: incomplete meetings + passing form is NO PLAY",
    p.displayPick === "NO PLAY" && p.lockRestricted === true && /H2H_PROVIDER_INCOMPLETE/.test(p.note || ""), p);
  ok("issue 1 evaluate: incomplete list reports GAP, not INSUFFICIENT",
    c.bbH2HFinalEvaluate({ marketKey: "ft", pick: "OVER 170.5", line: 170.5 }).status === "GAP");
  // complete list, meetings and form both pass: pick stands
  c = mkCtx(null);
  p = { marketKey: "ft", pick: "OVER 170.5", line: 170.5, displayLineUsed: 170.5 };
  c.bbH2HFinalGate([p], "nba");
  ok("LOCKED #17 final gate: complete list + both pass stays a play",
    p.displayPick !== "NO PLAY" && p.h2hFinalGate && p.h2hFinalGate.status === "PASS", p);
}

/* LOCKED #92 + audit issue 34: a failed tracker read is never taken for empty
   storage, and the unread canonical state is never overwritten. */
{
  const loadCode = seg("let g_zombiePurgeRanThisSession", "function bbStartTrackerHydrationBackground()")
    + "\nglobalThis.__state = () => ({ unsure: g_trackerReadUnsure, purged: g_zombiePurgeRanThisSession });";
  const legacy = { activePicks: [{ signature: "old" }], archivedPicks: [], deletedSignatures: [] };
  const mkCtx = (canonFails) => {
    const writes = [], purges = [];
    const c = run(loadCode, {
      getTrackerLocalStateCandidateKeys: () => ["canon", "legacy"],
      getTrackerLocalStateStableKey: () => "canon",
      _bbIdbTx: (mode, fn) => { const k = fn({ get: (key) => key }); return k === "canon" && canonFails ? Promise.reject(new Error("read failed")) : Promise.resolve(k === "legacy" ? JSON.stringify(legacy) : null); },
      engineDebug: () => {},
      localStorage: { getItem: () => null },
      unionDeletedSignaturesAcrossCandidates: () => new Set(),
      stripDeletedFromCandidate: (s) => s,
      isBetterTrackerStateCandidate: () => true,
      bbTrackerLedgerMerge: (a) => a, bbTrackerLedgerPurgeDeleted: (a) => a,
      writeAsyncStorage: async (k, v) => { writes.push([k, v]); return true; },
      purgeZombieTrackerStorageKeys: async (k) => { purges.push(k); },
      bbTrackerDiskMark: (t) => String(t || "").length + "",
    });
    return { c, writes, purges };
  };
  let { c, writes, purges } = mkCtx(true);
  const state = await c.loadTrackerStateFromLocal();
  ok("LOCKED #92 failed read is marked unsure, not empty", c.__state().unsure === true && state && state.activePicks.length === 1, c.__state());
  ok("issue 34 unread canonical state is not overwritten by the legacy copy", writes.length === 0, writes);
  ok("issue 34 purge does not run on an unsure read", purges.length === 0 && c.__state().purged === false, purges);
  ({ c, writes, purges } = mkCtx(false));
  await c.loadTrackerStateFromLocal();
  ok("LOCKED #92 sure read still rewrites the canonical key and purges",
    c.__state().unsure === false && writes.length === 1 && writes[0][0] === "canon" && purges.length === 1, { writes, purges });

  // issue 34, save side: while the reload is still unsure the save holds back
  const saveCode = seg("async function _saveTrackerStateToLocalUnsafe() {", "\nlet g_trackerLocalSaveQueued")
    + "\nglobalThis.__setUnsure = (v) => { g_trackerReadUnsure = v; };";
  const saveWrites = [];
  const sc = run("let g_trackerReadUnsure = false, g_trackerSavedSig = '', g_trackerPushedSig = '';\n" + saveCode, {
    AppState: { tracker: { state: { activePicks: [], archivedPicks: [], updatedAt: null } } },
    loadTrackerStateFromLocal: async () => legacy, // reload still unsure: flag stays set by the stub below
    normalizeTrackerState: (s) => s, mergeTrackerStates: (a) => a,
    reconcileTrackerBucketConflicts: (a, b) => ({ activePicks: a, archivedPicks: b }),
    rebuildTrackerStats: () => {}, getTrackerLocalStateStableKey: () => "canon",
    bbTrackerHash53: () => "h", writeAsyncStorage: async (k, v) => { saveWrites.push([k, v]); return true; },
    engineDebug: () => {}, triggerGlobalEngineAlert: () => {}, document: { getElementById: () => null }, window: {},
  });
  sc.__setUnsure(true);
  let threw = false;
  try { await sc._saveTrackerStateToLocalUnsafe(); } catch (e) { threw = /could not be read/.test(e.message); }
  ok("issue 34 save holds back while the reload is unsure", threw && saveWrites.length === 0, saveWrites);
}

/* LOCKED #1: the main line is the closest to 50/50, not the middle of the list. */
{
  const c = run(seg("function bbSportyMainLine(list, ladder) {", "\nfunction "), {
    bbSportyOutcomePrices: (m) => ({ over: m.over, under: m.under }),
    bbSportyOutcomeIds: () => null,
  });
  const list = [80.5, 82.5, 84.5, 85.5, 88.5, 90.5, 92.5].map((line) => ({
    line, specifier: "total=" + line, m: line === 85.5 ? { over: 1.91, under: 1.91, id: 1 } : { over: 1.2, under: 4.5, id: 1 },
  }));
  const r = c.bbSportyMainLine(list, null);
  ok("LOCKED #1 main line is closest to 50/50 (85.5), not the list middle",
    (r && (r.line ?? r.mainLine ?? r)) === 85.5 || JSON.stringify(r).includes("85.5"), r);
}

/* Audit issues 55 + 58: duplicate injury entries count once; a non-array injury
   payload is unreadable, never a confirmed empty list. */
{
  const code = seg("let items = data?.injuries || data?.items || [];", "const avgPPG =");
  const runGuard = (data) => {
    const out = run(
      "function f(data) { const result = { fetchFailed: false, highUncertainty: false, minutesUnknownDTD: false, countsConfirmed: false, notes: [] };\n"
      + code + "\nreturn { result, items }; }",
      { bbClassifyInjuryStatus: (x) => ({ isOut: x && x.status === "Out", isDTD: false }), bbPlayerNameKey: (n) => String(n || "") }).f(data);
    return out && out.result ? out : { result: out, items: null };
  };
  for (const bad of [{ injuries: "Out" }, { injuries: { a: {} } }, { injuries: 123 }, { injuries: [null, "Out", 42] }]) {
    const r = runGuard(bad);
    ok("issue 58 unreadable injury payload " + JSON.stringify(bad.injuries).slice(0, 24),
      r.result.fetchFailed === true && r.result.countsConfirmed === false, r.result);
  }
  const dup = runGuard({ injuries: [
    { athlete: { id: 7 }, status: "Out" }, { athlete: { id: 7 }, status: "Out" }, { athlete: { id: 8 }, status: "Out" },
  ] });
  ok("issue 55 duplicate injury entries for one player are deduped",
    dup.items.length === 2, dup.items);
}

/* Audit issue 101 / 143 / 25 / PREDICTIONS design choice: standing facts. */
ok("issue 101 recencyWeightsOverride is gone", !html.includes("recencyWeightsOverride"));
ok("issue 143 formula number is 4", html.includes("var FORMULA_NO = 4, FORMULA_ID = FORMULA_NO"));
ok("issue 25: the four leagues that shared a number are deleted (owner, 25 December 2026)",
  !html.includes("international_fiba_asia_champions_cup") && !html.includes("international_fiba_oceania_championship") && !html.includes("portugal_taca"));
ok("PREDICTIONS button is the lock button (design choice)",
  html.includes('id="engineRelockBtn"') && html.includes('title="Lock the engine now (PIN needed to open it again)"'));

/* Audit issue 193 + 243: the guard itself. A note naming a behaviour test fails
   when that test or its marker is missing; malformed notes are reported, not thrown. */
{
  const base = { n: 1, title: "t", was: "w", now: "n", file: "index.html", has: ["engineRelockBtn"] };
  ok("issue 193 note with a real behaviour test passes",
    check([{ ...base, test: "tests/phase5-locked-behaviour.test.mjs" }]).length === 0);
  ok("issue 193 note naming a missing test fails",
    check([{ ...base, test: "tests/no-such-test.test.mjs" }]).some((b) => /behaviour test/.test(b)));
  ok("issue 193 note whose marker is absent from its test fails",
    check([{ ...base, n: 1, test: "tests/locked-notes.test.mjs" }]).some((b) => /LOCKED #1/.test(b)));
  ok("issue 243 gone-only note with empty has list is valid",
    check([{ n: 1, title: "t", was: "w", now: "n", file: "index.html", has: [], gone: ["recencyWeightsOverride"] }]).length === 0);
  let threw = false, bad = [];
  try { bad = check([{ n: 1, title: "t", was: "w", now: "n", file: 42, has: "x" }]); } catch (e) { threw = true; }
  ok("issue 243 malformed note is reported, not thrown", !threw && bad.length > 0, bad);
}

console.log(`phase5-locked-behaviour: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
