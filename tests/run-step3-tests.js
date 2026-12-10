#!/usr/bin/env node
/* STEP 3 (rev 3) automated test harness.
   Extracts the shipped BB-HIST-LEDGER-V1 block from index.html and executes the required
   test matrix against that exact code. Exits non-zero on any failure. */
"use strict";
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const INDEX = path.join(ROOT, "index.html");
const html = fs.readFileSync(INDEX, "utf8");

/* ---------------------------------------------------- extract shipped module */
const BEGIN = "/* === BB-HIST-LEDGER-V1 BEGIN === */";
const END = "/* === BB-HIST-LEDGER-V1 END === */";
const a = html.indexOf(BEGIN), b = html.indexOf(END);
if (a < 0 || b < 0 || b < a) { console.error("FATAL: ledger block not found in index.html"); process.exit(2); }
const blockSource = html.slice(a, b + END.length);

const sandbox = { console, Date, JSON, Math, Object, Array, Number, String, RegExp, Error, isFinite, parseInt, parseFloat, Symbol };
vm.createContext(sandbox);
vm.runInContext(blockSource, sandbox, { filename: "bb-hist-ledger-v1.index.html#block" });
const L = sandbox.BBHistLedger;
if (!L) { console.error("FATAL: BBHistLedger did not attach from shipped block"); process.exit(2); }

/* ------------------------------------------------------------------ helpers */
let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) { passed++; }
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}
function eq(x, y) { return JSON.stringify(x) === JSON.stringify(y); }
function deep(o) { return JSON.parse(JSON.stringify(o)); }

const now = Date.now();
const DAY = 86400000;
const H5 = 5 * 3600000;
const C = L.constants.GAME_STATUS, V = L.constants.VERIFICATION;
const BASE = { competitionId: "comp-1", seasonId: "season-2026", leagueKey: "nba", leagueKeyResolved: true };

function led() { return L.createLedger({}); }
function obsGame(l2, o) { return l2.ingest(Object.assign({}, BASE, o)); }
function completedObs(o) {
  return Object.assign({
    providerName: "providerA", status: C.COMPLETED, verification: V.VERIFIED,
    scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 }
  }, o);
}
/* ingest and return the canonical id for exact-ID assertions */
function gid(l2, o) { const r = obsGame(l2, o); if (!r.ok) throw new Error("fixture ingest failed: " + JSON.stringify(r) + " :: " + JSON.stringify(o).slice(0, 120)); return r.canonicalId; }
function ids(hist) { return hist.games.map(g => g.canonicalId); }

/* =====================================================================
   SECTION 1 — HISTORICAL ELIGIBILITY (exact record-ID inclusion/exclusion)
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 10 * DAY;
  // Scheduled-only seed creates the teams; it must never appear in history.
  obsGame(l, Object.assign(completedObs({ providerRecordId: "seed", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: now - 40 * DAY, scores: {} }), { competitionId: "comp-seed", seasonId: "season-seed", status: C.SCHEDULED }));
  const tk1 = l.resolveTeamKey("providerA", "t1", "T1").canonicalId;
  const tk2 = l.resolveTeamKey("providerA", "t2", "T2").canonicalId;

  const inBefore = gid(l, completedObs({ providerRecordId: "e1", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 3 * DAY, completedAt: cutoff - 3 * DAY + 7200000 }));
  const atCutoff = gid(l, completedObs({ providerRecordId: "e2", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff }));
  const afterCutoff = gid(l, completedObs({ providerRecordId: "e3", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 1 * DAY, completedAt: cutoff + 7200000 }));
  const inProgress = gid(l, Object.assign(completedObs({ providerRecordId: "e4", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 4 * DAY, completedAt: cutoff - 4 * DAY + 7200000 }), { status: C.IN_PROGRESS }));
  const postponed = gid(l, Object.assign(completedObs({ providerRecordId: "e5", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 5 * DAY, completedAt: cutoff - 5 * DAY + 7200000 }), { status: C.POSTPONED }));
  const abandoned = gid(l, Object.assign(completedObs({ providerRecordId: "e6", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 6 * DAY, completedAt: cutoff - 6 * DAY + 7200000 }), { status: C.ABANDONED }));
  const incomplete = gid(l, Object.assign(completedObs({ providerRecordId: "e7", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 7 * DAY, completedAt: cutoff - 7 * DAY + 7200000 }), { verification: V.INCOMPLETE, scores: { finalHome: null, finalAway: null } }));
  const providerObserved = gid(l, Object.assign(completedObs({ providerRecordId: "e8", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 8 * DAY, completedAt: cutoff - 8 * DAY + 7200000 }), { verification: V.PROVIDER_OBSERVED }));
  const unknownCompletion = gid(l, completedObs({ providerRecordId: "e9", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 9 * DAY }));
  const suspended = gid(l, Object.assign(completedObs({ providerRecordId: "e10", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 13 * DAY, completedAt: cutoff - 13 * DAY + 7200000 }), { status: L.mapProviderStatus("suspended") }));
  const delayedStatus = gid(l, Object.assign(completedObs({ providerRecordId: "e11", homeTeamId: "t1", homeTeamName: "T1", awayTeamId: "t2", awayTeamName: "T2", scheduledAt: cutoff - 14 * DAY, completedAt: cutoff - 14 * DAY + 3600000 }), { status: L.mapProviderStatus("delayed") }));

  const hist = l.orderedTeamHistory(tk1, cutoff);
  const got = ids(hist);
  t("elig-exact: ONLY e1 enters the pre-cutoff history (exact ID set)", eq(got, [inBefore]), got);
  t("elig-x1: game completed exactly at cutoff excluded by exact ID", !got.includes(atCutoff), null);
  t("elig-x2: game completed after cutoff excluded by exact ID", !got.includes(afterCutoff), null);
  t("elig-x3: in-progress game excluded by exact ID", !got.includes(inProgress), null);
  t("elig-x4: postponed game excluded by exact ID", !got.includes(postponed), null);
  t("elig-x5: abandoned game excluded by exact ID", !got.includes(abandoned), null);
  t("elig-x6: incomplete-score game excluded by exact ID", !got.includes(incomplete), null);
  t("elig-x7: PROVIDER_OBSERVED game excluded from windows (VERIFIED-only rule)", !got.includes(providerObserved), null);
  t("elig-x8: game with unknown completion timestamp excluded (no elapsed-schedule assumption)", !got.includes(unknownCompletion), null);
  t("elig-x9: suspended-status game excluded by exact ID", !got.includes(suspended), null);
  t("elig-x10: delayed-status game excluded by exact ID", !got.includes(delayedStatus), null);
  const el = L.eligibilityOf(l.getGame(inBefore), cutoff);
  t("elig-proof: eligible game proof is actual-completion-timestamp", el.eligible === true && el.proof === "actual-completion-timestamp", el);
  const elUnknown = L.eligibilityOf(l.getGame(unknownCompletion), cutoff);
  t("elig-proof-unknown: unknown completion reason is explicit", elUnknown.eligible === false && elUnknown.reason === "completion_timestamp_unknown", elUnknown);
  const elAt = L.eligibilityOf(l.getGame(atCutoff), cutoff);
  t("elig-boundary: exactly-at-cutoff reason is explicit", elAt.eligible === false && elAt.reason === "completed_at_or_after_cutoff", elAt);
  t("elig-away: away team's history mirrors home team's (same exact ID set)", eq(ids(l.orderedTeamHistory(tk2, cutoff)), [inBefore]), null);

  // Delayed completion: a game that FINISHED long after its scheduled start is eligible
  // because its actual completion timestamp is known and before the cutoff.
  const l2 = led();
  const delayedDone = gid(l2, completedObs({ providerRecordId: "dl1", homeTeamId: "d1", homeTeamName: "D1", awayTeamId: "d2", awayTeamName: "D2", scheduledAt: cutoff - 9 * DAY, completedAt: cutoff - 9 * DAY + 30 * 3600000 }));
  t("elig-delayed: game completed 30h after its scheduled start IS included when completion is known", eq(ids(l2.orderedTeamHistory(l2.resolveTeamKey("providerA", "d1", "D1").canonicalId, cutoff)), [delayedDone]), null);
})();

/* =====================================================================
   SECTION 2 — WINDOW CONSTRUCTION (nested L5/L10/L15/L20, exact IDs)
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  const N = 24;
  const created = [];
  for (let i = 0; i < N; i++) {
    const done = cutoff - (N - i) * DAY + 7200000; // strictly before cutoff, increasing
    created.push(gid(l, completedObs({
      providerRecordId: "w" + i, homeTeamId: "ta", homeTeamName: "TA", awayTeamId: "tb", awayTeamName: "TB",
      scheduledAt: done - 7200000, completedAt: done,
      scores: { finalHome: 100 + i, finalAway: 90 + i }
    })));
  }
  const ta = l.resolveTeamKey("providerA", "ta", "TA").canonicalId;
  const tb = l.resolveTeamKey("providerA", "tb", "TB").canonicalId;
  const hist = l.orderedTeamHistory(ta, cutoff);
  const w = l.deriveWindows(hist);
  const expectedOrder = created.slice().reverse(); // newest first (increasing done => reversed)
  t("win-1: availableCount is 24", w.availableCount === 24, w.availableCount);
  t("win-2: history order is exact newest-first ID sequence", eq(ids(hist), expectedOrder), null);
  t("win-3: L5 contains exactly the 5 newest eligible games (exact IDs)", eq(w.L5.map(g => g.canonicalId), expectedOrder.slice(0, 5)), null);
  t("win-4: L10 contains exactly the 10 newest eligible games (exact IDs)", eq(w.L10.map(g => g.canonicalId), expectedOrder.slice(0, 10)), null);
  t("win-5: L15 contains exactly the 15 newest eligible games (exact IDs)", eq(w.L15.map(g => g.canonicalId), expectedOrder.slice(0, 15)), null);
  t("win-6: L20 contains exactly the 20 newest eligible games (exact IDs)", eq(w.L20.map(g => g.canonicalId), expectedOrder.slice(0, 20)), null);
  t("win-7: windows nested from the same ordered history (L5===L10.slice(0,5), etc.)",
    eq(w.L5, w.L10.slice(0, 5)) && eq(w.L10, w.L15.slice(0, 10)) && eq(w.L15, w.L20.slice(0, 15)), null);
  t("win-8: windowCounts report honest actual sizes", eq(w.windowCounts, { L5: 5, L10: 10, L15: 15, L20: 20 }), w.windowCounts);

  const l2 = led();
  for (let i = 0; i < 7; i++) {
    const done = cutoff - (10 - i) * DAY + 7200000;
    gid(l2, completedObs({ providerRecordId: "s" + i, homeTeamId: "tc", homeTeamName: "TC", awayTeamId: "td", awayTeamName: "TD", scheduledAt: done - 7200000, completedAt: done }));
  }
  const tc = l2.resolveTeamKey("providerA", "tc", "TC").canonicalId;
  const w2 = l2.deriveWindows(l2.orderedTeamHistory(tc, cutoff));
  t("win-9: fewer than 20 games produces honest smaller sample", w2.availableCount === 7 && w2.windowCounts.L20 === 7 && w2.windowCounts.L15 === 7 && w2.windowCounts.L10 === 7 && w2.windowCounts.L5 === 5, w2.windowCounts);
  t("win-10: short-history note recorded, nothing fabricated", /only 7/.test(w2.note), w2.note);

  const rec = l.reconstructAsOf({ homeTeamCanonicalId: ta, awayTeamCanonicalId: tb, cutoffMs: cutoff, predictionId: "p-win" });
  const allIds = rec.reconstruction.home.windows.L20.map(g => g.canonicalId);
  t("win-11: no game counted twice in one team's history", new Set(allIds).size === allIds.length, allIds.length);
  t("win-12: each history row carries its exact version and fingerprint", rec.reconstruction.home.orderedHistory.games.every(g => typeof g.version === "number" && /^fnv1a32p-/.test(g.versionFingerprint || "")), null);
})();

/* =====================================================================
   SECTION 3 — IDENTITY: DOUBLEHEADERS, DUPLICATES, CONFLICTS, ALIASES
   ===================================================================== */
(function () {
  // 3.1 identical duplicate provider records -> one canonical game, idempotent
  const l = led();
  const cutoff = now - 5 * DAY;
  const o = completedObs({ providerRecordId: "d1", homeTeamId: "da", homeTeamName: "Alpha", awayTeamId: "db", awayTeamName: "Beta", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 });
  const r1 = obsGame(l, o);
  const r2 = obsGame(l, Object.assign({}, o, { payloadRef: "retry" }));
  t("id-1: identical duplicate provider records resolve to one canonical game", r1.ok && r2.ok && r1.canonicalId === r2.canonicalId && r2.action === "unchanged" && l.recordCount() === 1, { count: l.recordCount(), action: r2.action });

  // 3.2 doubleheader identity: STABLE across every ingestion order and repeated ingestion
  const day = cutoff - 3 * DAY;
  const mkA = (rid) => completedObs({ providerRecordId: rid, homeTeamId: "ha", homeTeamName: "Gamma", awayTeamId: "hb", awayTeamName: "Delta", scheduledAt: day, completedAt: day + 7200000 });
  const mkB = (rid) => completedObs({ providerRecordId: rid, homeTeamId: "ha", homeTeamName: "Gamma", awayTeamId: "hb", awayTeamName: "Delta", scheduledAt: day + 6 * 3600000, completedAt: day + 6 * 3600000 + 7200000 });
  const mkA2 = (li, rid) => Object.assign({}, mkA("amx"), {
    providerName: "providerB", providerRecordId: rid, homeTeamId: "zz1", awayTeamId: "zz2",
    homeTeamCanonicalId: li.resolveTeamKey("providerA", "ha", "Gamma").canonicalId,
    awayTeamCanonicalId: li.resolveTeamKey("providerA", "hb", "Delta").canonicalId,
    scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95, overtimeHome: 0, overtimeAway: 0 }
  });

  function runPermutation(order) {
    const li = led();
    // deterministic team-creation seed (SCHEDULED, never eligible, identical in every permutation)
    li.ingest(Object.assign({}, BASE, completedObs({ providerRecordId: "seed-dh", homeTeamId: "ha", homeTeamName: "Gamma", awayTeamId: "hb", awayTeamName: "Delta", scheduledAt: day + 3 * DAY, scores: {} }), { status: C.SCHEDULED }));
    const res = {};
    order.forEach(step => { res[step.name] = li.ingest(Object.assign({}, BASE, step.obs(li))); });
    // repeat full ingestion twice more (idempotency across repeats)
    for (let rep = 0; rep < 2; rep++) order.forEach(step => li.ingest(Object.assign({}, BASE, step.obs(li))));
    const tkG = li.resolveTeamKey("providerA", "ha", "Gamma").canonicalId;
    const histIds = ids(li.orderedTeamHistory(tkG, cutoff)).sort();
    return { count: li.recordCount(), gameIds: Object.keys(li.data.games).sort(), histIds };
  }
  const mk = { A: () => mkA("dh1"), B: () => mkB("dh2") };
  const perms = [
    ["A", "B", "A2"], ["A", "A2", "B"], ["B", "A", "A2"], ["B", "A2", "A"], ["A2", "A", "B"], ["A2", "B", "A"]
  ].map(names => names.map(n => ({ name: n, obs: mk[n] ? () => mk[n]() : (li) => mkA2(li, "am2") })));
  const results = perms.map(runPermutation);
  const reference = results[0];
  t("dbl-1: all 6 ingestion permutations of {gameA, doubleheaderB, second-source-of-A} yield the SAME record count", results.every(r => r.count === reference.count), results.map(r => r.count));
  t("dbl-2: all permutations yield the SAME canonical ID set (order-stable identity)", results.every(r => eq(r.gameIds, reference.gameIds)), results.map(r => r.gameIds));
  t("dbl-3: all permutations yield the SAME ordered team history (exact IDs)", results.every(r => eq(r.histIds, reference.histIds)), results.map(r => r.histIds));
  t("dbl-4: doubleheader yields exactly two distinct fixtures (plus the scheduled seed), each exactly once in history", reference.count === 3 && reference.histIds.length === 2 && new Set(reference.histIds).size === 2, reference);
  // cross-check: the second source of game A enriched the SAME game (no third record)
  const li0 = led();
  const iA = obsGame(li0, mkA("dh1"));
  const iA2 = obsGame(li0, mkA2(li0, "am2"));
  const iB = obsGame(li0, mkB("dh2"));
  t("dbl-5: second provider on same fixture joins the SAME canonical game (no duplicate)", iA.canonicalId === iA2.canonicalId && iA2.action === "enriched" && iB.canonicalId !== iA.canonicalId && li0.recordCount() === 2, { a: iA.canonicalId, a2: iA2.canonicalId, b: iB.canonicalId, count: li0.recordCount() });

  // 3.3 conflicting sources: CONFLICTED flag, both claims preserved, excluded from form
  const l3 = led();
  const base = gid(l3, completedObs({ providerRecordId: "ax1", homeTeamId: "xa", homeTeamName: "Xa", awayTeamId: "xb", awayTeamName: "Xb", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  obsGame(l3, Object.assign({}, completedObs({ providerRecordId: "ax2", scores: { finalHome: 999, finalAway: 1 } }), {
    providerName: "providerB", homeTeamId: "zz", homeTeamName: "Xa", awayTeamId: "yy", awayTeamName: "Xb",
    homeTeamCanonicalId: l3.resolveTeamKey("providerA", "xa", "Xa").canonicalId,
    awayTeamCanonicalId: l3.resolveTeamKey("providerA", "xb", "Xb").canonicalId,
    scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000
  }));
  const gConf = l3.getGame(base);
  t("id-4: conflicting sources flag CONFLICTED, both claims preserved", gConf.verification === V.CONFLICTED && gConf.conflicts.length === 1 && gConf.providers.providerA && gConf.providers.providerB, gConf.verification);
  t("id-5: conflicted game excluded from verified form selection (exact ID)", eq(ids(l3.orderedTeamHistory(l3.resolveTeamKey("providerA", "xa", "Xa").canonicalId, cutoff)), []), null);

  // 3.4 ambiguous record with missing start time cannot create a new identity slot
  const l3b = led();
  obsGame(l3b, completedObs({ providerRecordId: "st1", homeTeamId: "s1", homeTeamName: "S1", awayTeamId: "s2", awayTeamName: "S2", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  const noTime = obsGame(l3b, completedObs({ providerRecordId: "st2", homeTeamId: "s3", homeTeamName: "S3", awayTeamId: "s4", awayTeamName: "S4", scores: { finalHome: 80, finalAway: 70 } }));
  t("id-6: record without scheduled start rejected for NEW identity slot (reason reported)", noTime.ok === false && noTime.reason === "scheduled_time_missing", noTime);

  // 3.5 team aliases map correctly without merging unrelated teams
  const l4 = led();
  gid(l4, completedObs({ providerRecordId: "al1", homeTeamId: "70", homeTeamName: "Olympiakos", awayTeamId: "71", awayTeamName: "Panathinaikos", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  const oly = l4.resolveTeamKey("providerA", "70", "Olympiakos").canonicalId;
  const reg = l4.registerTeamAlias(oly, "providerB", "9001", "Olympiacos BC", "director-approved");
  t("alias-1: explicit alias registered", reg.ok, reg);
  t("alias-2: alias resolves to same canonical team", l4.resolveTeamKey("providerB", "9001", "Olympiacos BC").canonicalId === oly, null);
  // conflicting alias: same provider identity already mapped elsewhere -> rejected, mapping unchanged
  const other = "bbteam-fake000000";
  l4.data.teams[other] = { canonicalId: other, primaryName: "Impostor", nameNormalized: "impostor", aliases: {}, createdAt: now };
  const conf1 = l4.registerTeamAlias(other, "providerB", "9001", "Olympiacos BC", "attacker");
  t("alias-3: conflicting alias reassignment REJECTED with explicit reason", conf1.ok === false && conf1.reason === "alias_conflict_mapping_exists" && conf1.mappedTo === oly, conf1);
  t("alias-4: existing mapping unchanged after rejected reassignment", l4.resolveTeamKey("providerB", "9001", "Olympiacos BC").canonicalId === oly, null);
  const before = l4.recordCount();
  gid(l4, Object.assign({}, completedObs({ providerRecordId: "al2", providerName: "providerB", homeTeamId: "9001", homeTeamName: "Olympiacos BC", awayTeamId: "71", awayTeamName: "Panathinaikos", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000 }), { homeTeamCanonicalId: oly }));
  t("alias-5: look-alike-but-unregistered team stays distinct (no name-based merge)",
    l4.resolveTeamKey("providerB", "7777", "Olimpiakos Larios").canonicalId !== oly && l4.recordCount() === before + 1, null);
})();

/* =====================================================================
   SECTION 4 — CORRECTIONS AND VERSIONING
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  const cg = gid(l, completedObs({ providerRecordId: "c1", homeTeamId: "ca", homeTeamName: "Eps", awayTeamId: "cb", awayTeamName: "Zet", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000, scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 } }));
  const recBefore = l.reconstructAsOf({ homeTeamCanonicalId: l.resolveTeamKey("providerA", "ca", "Eps").canonicalId, awayTeamCanonicalId: l.resolveTeamKey("providerA", "cb", "Zet").canonicalId, cutoffMs: cutoff, predictionId: "pred-corr", predictionTimestamp: cutoff });
  const storedKey = l.storeReconstruction(recBefore).key;
  const storedBefore = deep(l.getReconstruction(storedKey));
  const corr = l.applyCorrection(cg, {
    providerName: "providerA", providerRecordId: "c1", competitionId: BASE.competitionId, seasonId: BASE.seasonId,
    homeTeamId: "ca", homeTeamName: "Eps", awayTeamId: "cb", awayTeamName: "Zet",
    scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000, status: C.COMPLETED,
    verification: V.VERIFIED, scores: { finalHome: 101, finalAway: 95, regulationHome: 100, regulationAway: 95, overtimeHome: 1, overtimeAway: 0 }
  }, "provider published corrected final score 100->101 (OT component added)");
  t("corr-1: corrected score creates a NEW version", corr.ok === true && corr.version === 2 && corr.prevVersion === 1, corr);
  t("corr-2: original version remains retrievable and unchanged", l.getGameVersion(cg, 1).record.scores.finalHome === 100 && l.getGame(cg).scores.finalHome === 101, null);
  t("corr-3: correction history records reason and linkage", (() => { const v2 = l.getGameVersion(cg, 2); return v2.reason.indexOf("corrected final score") >= 0 && v2.prevVersion === 1; })(), null);
  t("corr-4: previously stored prediction/reconstruction snapshot unchanged after correction", eq(storedBefore, l.getReconstruction(storedKey)), null);
  const ir = l.integrityReport();
  t("corr-5: version chains intact (no breaks)", ir.versionChainBreaks.length === 0, ir.versionChainBreaks);
  // identity mismatch rejected for cross-game corrections
  const wrong = l.applyCorrection(cg, {
    providerName: "providerA", providerRecordId: "other", competitionId: BASE.competitionId, seasonId: BASE.seasonId,
    homeTeamId: "qx", homeTeamName: "Who", awayTeamId: "qy", awayTeamName: "Whom",
    scheduledAt: cutoff - 9 * DAY, completedAt: cutoff - 9 * DAY + 7200000, status: C.COMPLETED, verification: V.VERIFIED,
    scores: { finalHome: 1, finalAway: 2 }
  }, "wrong game");
  t("corr-6: correction anchored to a different fixture identity is rejected", wrong.ok === false && wrong.reason === "identity_mismatch", wrong);
})();

/* =====================================================================
   SECTION 5 — NO FUTURE LEAKAGE
   ===================================================================== */
(function () {
  const l = led();
  const predCutoff = now - 20 * DAY;
  const preIds = [];
  for (let i = 0; i < 5; i++) {
    const done = predCutoff - (6 - i) * DAY + 7200000;
    preIds.push(gid(l, completedObs({ providerRecordId: "f" + i, homeTeamId: "fa", homeTeamName: "FutA", awayTeamId: "fb", awayTeamName: "FutB", scheduledAt: done - 7200000, completedAt: done })));
  }
  const postIds = [];
  for (let i = 0; i < 4; i++) {
    const done = predCutoff + (i + 1) * DAY + 7200000;
    postIds.push(gid(l, completedObs({ providerRecordId: "post" + i, homeTeamId: "fa", homeTeamName: "FutA", awayTeamId: "fb", awayTeamName: "FutB", scheduledAt: done - 7200000, completedAt: done })));
  }
  const fa = l.resolveTeamKey("providerA", "fa", "FutA").canonicalId;
  const fb = l.resolveTeamKey("providerA", "fb", "FutB").canonicalId;
  const rec = l.reconstructAsOf({ homeTeamCanonicalId: fa, awayTeamCanonicalId: fb, cutoffMs: predCutoff, predictionId: "pred-leak", predictionTimestamp: predCutoff });
  const r = rec.reconstruction;
  const got = r.home.orderedHistory.games.map(g => g.canonicalId);
  t("leak-exact: history contains EXACTLY the five pre-cutoff game IDs, in exact order", eq(got, preIds.slice().reverse()), got);
  t("leak-1: no post-cutoff game ID appears anywhere in the reconstruction", postIds.every(id => JSON.stringify(r).indexOf(id) < 0), null);
  t("leak-2: later-retrieved old-prediction reconstruction labelled COUNTERFACTUAL", r.reconstructionType === "COUNTERFACTUAL_RECONSTRUCTION" && r.counterfactual === true, r.reconstructionType);
  t("leak-3: stored reconstruction keeps prediction timestamp, cutoff and exact per-game IDs+versions", r.predictionTimestamp === predCutoff && r.historicalCutoffMs === predCutoff && r.home.orderedHistory.games.every(g => g.canonicalId && typeof g.version === "number"), null);
  const rec2 = l.reconstructAsOf({ homeTeamCanonicalId: fa, awayTeamCanonicalId: fb, cutoffMs: predCutoff, predictionId: "pred-leak", predictionTimestamp: predCutoff });
  t("leak-4: same cutoff + same data -> identical reconstruction fingerprint and order", r.reconstructionFingerprint === rec2.reconstruction.reconstructionFingerprint && eq(got, rec2.reconstruction.home.orderedHistory.games.map(g => g.canonicalId)), r.reconstructionFingerprint);
  const l6 = led();
  gid(l6, completedObs({ providerRecordId: "pp1", homeTeamId: "pa", homeTeamName: "PreA", awayTeamId: "pb", awayTeamName: "PreB", scheduledAt: predCutoff - DAY, completedAt: predCutoff - DAY + 7200000 }));
  const recPre = l6.reconstructAsOf({ homeTeamCanonicalId: l6.resolveTeamKey("providerA", "pa", "PreA").canonicalId, awayTeamCanonicalId: l6.resolveTeamKey("providerA", "pb", "PreB").canonicalId, cutoffMs: now + DAY, predictionId: "pred-future" });
  t("leak-5: reconstruction for a future cutoff is not labelled counterfactual", recPre.reconstruction.counterfactual === false, recPre.reconstruction.reconstructionType);
})();

/* =====================================================================
   SECTION 6 — SCORE AND VENUE INTEGRITY
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  const ot = gid(l, completedObs({ providerRecordId: "ot1", homeTeamId: "oa", homeTeamName: "OtA", awayTeamId: "ob", awayTeamName: "OtB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 9000000, scores: { finalHome: 112, finalAway: 110, regulationHome: 102, regulationAway: 100, overtimeHome: 10, overtimeAway: 10, periodsHome: [26, 25, 26, 25], periodsAway: [24, 27, 25, 24] } }));
  const og = l.getGame(ot).scores;
  t("score-1: overtime components remain distinguishable from regulation", og.regulationHome === 102 && og.overtimeHome === 10 && og.finalHome === 112 && og.derivedTotalHome === 112 && og.convention.finalIncludesOvertime === true, og);
  t("score-1b: derived totals proven from verified components", og.derivedProven === true && og.derivedMargin === 2, null);

  const mq = gid(l, completedObs({ providerRecordId: "mq1", homeTeamId: "ma", homeTeamName: "MqA", awayTeamId: "mb", awayTeamName: "MqB", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000, scores: { finalHome: 98, finalAway: 91, regulationHome: 98, regulationAway: 91, periodsHome: [25, 24, null, null], periodsAway: [23, 22, null, null] } }));
  const mg = l.getGame(mq).scores;
  t("score-2: missing quarter scores are not manufactured", mg.periodsHome[2] === null && mg.periodsHome[3] === null && mg.quarterScoresVerified === false && mg.periodsComplete === false, mg);

  const nv = gid(l, completedObs({ providerRecordId: "nv1", homeTeamId: "na", homeTeamName: "NvA", awayTeamId: "nb", awayTeamName: "NvB", scheduledAt: cutoff - 3 * DAY, completedAt: cutoff - 3 * DAY + 7200000 }));
  t("venue-1: unknown neutral-site status stays null, never inferred", l.getGame(nv).venue.neutralSite === null, l.getGame(nv).venue);
  const vn = gid(l, Object.assign({}, completedObs({ providerRecordId: "nv2", homeTeamId: "nc", homeTeamName: "NvC", awayTeamId: "nd", awayTeamName: "NvD", scheduledAt: cutoff - 4 * DAY, completedAt: cutoff - 4 * DAY + 7200000 }), { venue: { name: "Unknown Arena", neutralSite: true } }));
  t("venue-2: explicit neutral-site value is preserved", l.getGame(vn).venue.neutralSite === true && l.getGame(vn).venue.known === true, null);

  // venue metadata never affects form output
  const l2 = led();
  const base = { providerRecordId: "vv1", homeTeamId: "va", homeTeamName: "VvA", awayTeamId: "vb", awayTeamName: "VvB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 };
  gid(l2, completedObs(Object.assign({}, base)));
  const tva = l2.resolveTeamKey("providerA", "va", "VvA").canonicalId;
  const h1 = JSON.stringify(l2.orderedTeamHistory(tva, cutoff));
  const withVenue = l2.ingest(Object.assign({}, BASE, completedObs(Object.assign({}, base)), { venue: { name: "Big Stadium", id: "42", neutralSite: false } }));
  t("venue-3: venue-only re-observation never removes or reorders form games", withVenue.ok === true, withVenue.action);
  t("venue-3b: ordered history game IDs identical with venue enrichment present (venue never affects prediction-relevant output)",
    eq(JSON.parse(h1).games.map(g => g.canonicalId), l2.orderedTeamHistory(tva, cutoff).games.map(g => g.canonicalId)), null);
  t("venue-3c: venue enrichment recorded as a versioned correction, original version preserved",
    withVenue.action === "corrected" && l2.getGameVersion(Object.keys(l2.data.games)[0], 1).record.venue.known === false, withVenue.action);

  const uc = gid(l, completedObs({ providerRecordId: "uc1", homeTeamId: "ua", homeTeamName: "UcA", awayTeamId: "ub", awayTeamName: "UcB", scheduledAt: cutoff - 5 * DAY, completedAt: cutoff - 5 * DAY + 7200000, scores: { finalHome: 100, finalAway: 95 } }));
  const ug = l.getGame(uc).scores;
  t("score-3: unknown scoring convention explicitly flagged (null + evidence unknown)", ug.convention.finalIncludesOvertime === null && ug.convention.evidence === "unknown", ug.convention);
  t("score-3b: derived totals null when convention unproven", ug.derivedProven === false && ug.derivedTotalHome === null && ug.derivedMargin === null, { p: ug.derivedProven, t: ug.derivedTotalHome });
})();

/* =====================================================================
   SECTION 7 — RELIABILITY
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  const o = completedObs({ providerRecordId: "ri1", homeTeamId: "ra", homeTeamName: "RiA", awayTeamId: "rb", awayTeamName: "RiB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 });
  const results = [obsGame(l, o), obsGame(l, o), obsGame(l, o)];
  t("rel-1: repeated retrieval is idempotent (1 created, then unchanged; 1 version)", results[0].action === "created" && results[1].action === "unchanged" && results[2].action === "unchanged" && l.getGame(results[0].canonicalId).versions.length === 1, results.map(r => r.action));

  const before = deep(l.data.games);
  const bad = l.ingest({ providerName: "providerA" });
  t("rel-2: failed retrieval reported, existing data untouched", bad.ok === false && !!bad.reason && eq(before, l.data.games), bad.reason);

  const st = L.memoryStorage();
  const l7 = L.createLedger({ storage: st, onWriteFailure: function () {} });
  const sf1 = obsGame(l7, completedObs({ providerRecordId: "sf1", homeTeamId: "sa", homeTeamName: "SfA", awayTeamId: "sb", awayTeamName: "SfB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  const firstCid = sf1.canonicalId;
  const gBefore = deep(l7.getGame(firstCid));
  st.failNextWrite("simulated quota exceeded");
  obsGame(l7, completedObs({ providerRecordId: "sf2", homeTeamId: "sa", homeTeamName: "SfA", awayTeamId: "sb", awayTeamName: "SfB", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000 }));
  const persistenceAtFailure = deep(l7.persistence);
  t("rel-3: storage failure is reported (lastWriteOk=false, failedWrites>0, error captured)", persistenceAtFailure.lastWriteOk === false && persistenceAtFailure.failedWrites >= 1 && persistenceAtFailure.lastWriteError !== null, persistenceAtFailure);
  const gAfterFail = l7.getGame(firstCid);
  t("rel-4a: exact original canonical ID remains retrievable after a failed storage write", gAfterFail !== null && gAfterFail.canonicalId === firstCid, { expected: firstCid, got: gAfterFail ? gAfterFail.canonicalId : null });
  t("rel-4b: version history byte-identical after a failed storage write", eq(gAfterFail.versions, gBefore.versions) && gAfterFail.currentVersion === gBefore.currentVersion, { before: gBefore.versions.length, after: gAfterFail.versions.length });
  t("rel-4c: score contents identical after a failed storage write", eq(gAfterFail.scores, gBefore.scores), null);
  t("rel-4d: the in-memory game created before the failure is deeply unchanged", eq(gAfterFail, gBefore), null);
  st.restoreWrite();
  t("rel-5: persistence recovers after storage failure", obsGame(l7, completedObs({ providerRecordId: "sf3", homeTeamId: "sa", homeTeamName: "SfA", awayTeamId: "sb", awayTeamName: "SfB", scheduledAt: cutoff - 3 * DAY, completedAt: cutoff - 3 * DAY + 7200000 })).ok === true && l7.persistence.lastWriteOk === true, null);
})();

/* =====================================================================
   SECTION 8 — EXISTING-STORE INGESTION (read-only, mapping, QX)
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  const src = { games: {}, teams: { "11": "Omega BC", "12": "Sigma SC" }, quarantinedGames: {} };
  for (let i = 0; i < 6; i++) {
    src.games["sofa" + i] = {
      rp: 4, t: Math.floor((cutoff - (i + 2) * DAY) / 1000), ut: "ut-9", utn: "UT Nine", se: "s9", sy: "2026",
      fr: false, h: "11", a: "12", hr: 80 + i, ar: 75 + i, hp: [20 + i, 20, 20, 20 - i], ap: [19, 18, 19, 19 + i],
      ot: false, rd: 1, fh: 80 + i, fa: 75 + i, rv: true
    };
  }
  src.games["sofaBad"] = { rp: 4, t: Math.floor((cutoff - DAY) / 1000), ut: "ut-9", se: "s9", h: "11", a: "12", hr: null, ar: null, hp: null, ap: null, fh: null, fa: null, rv: false };
  const srcSnapshot = deep(src);
  const map = { "ut-9": "nba" };
  const r = l.ingestFromTeamResults(src, null, { competitionToLeague: map });
  t("src-1: ingestion succeeds (7 records preserved, league key resolved via explicit crosswalk)", r.ok === true && r.created === 7 && Object.keys(r.unmappedCompetitions).length === 0, r);
  t("src-2: source store byte-identical after ingestion (read-only adapter)", eq(srcSnapshot, src), null);
  t("src-3: ingested records keep provider provenance, payload reference and team names", (() => {
    const g = l.getGame(Object.keys(l.data.games)[0]);
    const nameOk = g.homeTeam.nameRaw === "Omega BC" && g.awayTeam.nameRaw === "Sigma SC";
    return nameOk && g.providers["sofascore-team-results-store"].payloadRef.indexOf("BB_TEAM_RESULTS_V1#") === 0 && g.leagueKey === "nba" && g.leagueKeyResolved === true;
  })(), null);
  t("src-4: incomplete-score record preserved but flagged INCOMPLETE and excluded from completed form history", (() => {
    const ir2 = l.integrityReport();
    const tk = l.resolveTeamKey("sofascore-team-results-store", "11", "Omega BC").canonicalId;
    const hist = l.orderedTeamHistory(tk, now);
    return ir2.incomplete === 1 && hist.games.every(x => x.verification !== V.INCOMPLETE);
  })(), null);
  const r2 = l.ingestFromTeamResults(src, null, { competitionToLeague: map });
  t("src-5: second ingestion pass unchanged (idempotent)", r2.created === 0 && r2.unchanged === 7, r2);

  // existing store records carry no completion timestamp: they must NOT enter form windows
  const tk = l.resolveTeamKey("sofascore-team-results-store", "11", "Omega BC").canonicalId;
  t("src-6: store records have no completion timestamp and are excluded from form windows (exact empty history)", eq(ids(l.orderedTeamHistory(tk, now)), []), null);

  // no crosswalk supplied -> competition kept, league NOT misattributed, unattributed counted
  const l9 = led();
  const r9 = l9.ingestFromTeamResults(src, null, {});
  const g9 = l9.getGame(Object.keys(l9.data.games)[0]);
  t("src-7: without a crosswalk, leagueKeyResolved=false and the game is unattributed (never misattributed)", g9.leagueKeyResolved === false && g9.competitionId === "ut-9" && g9.competitionName === "UT Nine" && r9.ok, g9);
  const rep9 = l9.coverageReport([{ id: "nba", label: "NBA" }]);
  t("src-8: unattributed games do not leak into any league's coverage", rep9.leagues.find(x => x.leagueId === "nba").historicalGameCount === 0 && rep9.unattributedGames === 7, { nba: rep9.leagues.find(x => x.leagueId === "nba").historicalGameCount, unattributed: rep9.unattributedGames });

  // BB_QX_STORE_V1 adapter: read-only, OT rows preserved, PROVIDER_OBSERVED
  const qx = { games: {}, teams: { "21": "Alpha Seven", "22": "Beta Eight" } };
  qx.games["qx1"] = { src: "sofascore", ut: "ut-5", utn: "UT Five", se: "s5", sy: "2026", rp: 4, t: Math.floor((cutoff - DAY) / 1000), h: "21", a: "22", hp: [25, 30, 25, 20, 5, 2], ap: [20, 25, 25, 25, 5, 3], fh: 107, fa: 103 };
  qx.games["qx2"] = { src: "espn", ut: "ut-5", se: "s5", rp: 4, t: Math.floor((cutoff - 2 * DAY) / 1000), h: "21", a: "22", hp: [20, 20, 20, 20], ap: [18, 18, 18, 18], fh: 80, fa: 72 };
  qx.games["qxBad"] = { src: "espn", ut: "ut-5", se: "s5", rp: 4, t: Math.floor((cutoff - 3 * DAY) / 1000), h: "21", a: "22", hp: [20, null, 20, 20], ap: [18, 18, 18, 18], fh: 78, fa: 72 };
  const qxSnapshot = deep(qx);
  const rqx = l.ingestFromQxStore(qx, null, { competitionToLeague: { "ut-5": "nba" } });
  t("qx-1: QX ingestion succeeds (2 valid + 1 rejected), source byte-identical", rqx.ok === true && rqx.created === 2 && rqx.rejected.length === 1 && eq(qxSnapshot, qx), rqx);
  const qg = Object.values(l.data.games).find(g => g.providers["qx-sofascore"]);
  t("qx-2: QX record keeps provider provenance, team names, competition and league mapping", !!qg && qg.competitionId === "ut-5" && qg.leagueKey === "nba" && qg.homeTeam.nameRaw === "Alpha Seven" && qg.providers["qx-sofascore"].payloadRef.indexOf("BB_QX_STORE_V1#") === 0, qg && qg.competitionId);
  t("qx-3: QX overtime rows preserved distinctly (6 period rows, OT derived from extra rows)", qg.scores.periodsHome.length === 6 && qg.scores.overtimeHome === 7 && qg.scores.overtimeAway === 8 && qg.scores.regulationHome === 100 && qg.scores.derivedTotalHome === 107, qg.scores);
  t("qx-4: raw QX records are PROVIDER_OBSERVED -> never enter VERIFIED-only form windows", qg.verification === V.PROVIDER_OBSERVED && eq(ids(l.orderedTeamHistory(l.resolveTeamKey("qx-sofascore", "21", "Alpha Seven").canonicalId, now)), []), null);
  const rqx2 = l.ingestFromQxStore(qx, null, { competitionToLeague: { "ut-5": "nba" } });
  t("qx-5: second QX ingestion pass unchanged (idempotent)", rqx2.created === 0 && rqx2.unchanged === 2, rqx2);
})();

/* =====================================================================
   SECTION 9 — FINGERPRINT LABELLING (non-cryptographic, explicit)
   ===================================================================== */
(function () {
  t("fp-1: paired FNV-1a digests are labelled non-cryptographic (FINGERPRINT_NOTE)", /non-cryptographic/.test(L.constants.FINGERPRINT_NOTE) && /NOT a cryptographic hash/.test(L.constants.FINGERPRINT_NOTE) && /NOT tamper-evident/.test(L.constants.FINGERPRINT_NOTE), L.constants.FINGERPRINT_NOTE);
  t("fp-2: every fingerprint value carries the explicit fnv1a32p prefix", /^fnv1a32p-/.test(L.fingerprintOf({ a: 1 })), L.fingerprintOf({ a: 1 }));
  const l = led();
  const cutoff = now - 5 * DAY;
  const g1 = gid(l, completedObs({ providerRecordId: "fp1", homeTeamId: "f1", homeTeamName: "F1", awayTeamId: "f2", awayTeamName: "F2", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  const v = l.getGameVersion(g1);
  t("fp-3: version records store recordFingerprint (not checksum) with explicit type", !!v.recordFingerprint && v.recordFingerprint.indexOf("fnv1a32p-") === 0 && v.fingerprintType === "fnv1a32p" && !("recordChecksum" in v), Object.keys(v));
  const rec = l.reconstructAsOf({ homeTeamCanonicalId: l.resolveTeamKey("providerA", "f1", "F1").canonicalId, awayTeamCanonicalId: l.resolveTeamKey("providerA", "f2", "F2").canonicalId, cutoffMs: cutoff, predictionId: "fp-pred" });
  t("fp-4: reconstructions use reconstructionFingerprint with explicit type", !!rec.reconstruction.reconstructionFingerprint && rec.reconstruction.reconstructionFingerprint.indexOf("fnv1a32p-") === 0 && rec.reconstruction.fingerprintType === "fnv1a32p", null);
  t("fp-5: integrity report states the non-cryptographic fingerprint type", /non-cryptographic/.test(l.integrityReport().fingerprintType), null);
  t("fp-6: shipped block makes no cryptographic-integrity claim", !/sha-?256|cryptographically secure|tamper-proof/i.test(blockSource.replace(/NOT tamper-evident|NOT a cryptographic hash/g, "")), null);
})();

/* =====================================================================
   SECTION 10 — COVERAGE REPORT (305-league registry)
   ===================================================================== */
(function () {
  const registrySrc = fs.readFileSync(path.join(ROOT, "tests", "fixtures", "league-registry.json"), "utf8");
  const registry = JSON.parse(registrySrc);
  t("cov-0: registry holds exactly 305 unique leagues", Array.isArray(registry) && registry.length === 305 && new Set(registry.map(r => r.id)).size === 305, registry.length);
  const l = led();
  const cutoff = now - 5 * DAY;
  for (let i = 0; i < 22; i++) {
    obsGame(l, Object.assign({}, completedObs({ providerRecordId: "covA" + i, homeTeamId: "k1", homeTeamName: "K1", awayTeamId: "k2", awayTeamName: "K2", scheduledAt: cutoff - (i + 2) * DAY, completedAt: cutoff - (i + 2) * DAY + 7200000 }), { leagueKey: "nba" }));
  }
  for (let i = 0; i < 3; i++) {
    obsGame(l, Object.assign({}, completedObs({ providerRecordId: "covB" + i, homeTeamId: "k3", homeTeamName: "K3", awayTeamId: "k4", awayTeamName: "K4", scheduledAt: cutoff - (i + 2) * DAY, completedAt: cutoff - (i + 2) * DAY + 7200000 }), { leagueKey: "turkey_bsl" }));
  }
  const rep = l.coverageReport(registry);
  t("cov-1: report covers all 305 registry leagues", rep.leagues.length === 305, rep.leagues.length);
  t("cov-2: league with >=20 verified eligible games reported COVERED", rep.leagues.find(x => x.leagueId === "nba").coverage === "COVERED" && rep.leagues.find(x => x.leagueId === "nba").verifiedGameCount === 22, null);
  t("cov-3: league with <20 verified games reported INSUFFICIENT_DEPTH, never COVERED", rep.leagues.find(x => x.leagueId === "turkey_bsl").coverage === "INSUFFICIENT_DEPTH", null);
  t("cov-4: leagues without evidence reported NO_DATA (honest emptiness)", rep.leagues.filter(x => x.coverage === "NO_DATA").length === 303, null);
  t("cov-5: summary counts add up to 305", rep.summary.NO_DATA + rep.summary.NO_VERIFIED_DATA + rep.summary.INSUFFICIENT_DEPTH + rep.summary.COVERED === 305, rep.summary);
  t("cov-6: report note forbids registry-membership-as-coverage claims and misattribution", /Registry membership alone never implies coverage/.test(rep.note) && /never misattributed/.test(rep.note), null);
  fs.writeFileSync(path.join(ROOT, "docs", "engine-overhaul", "STEP-3-COVERAGE-REPORT.json"), JSON.stringify(rep, null, 2));
})();

/* =====================================================================
   SECTION 11 — STEP 2 FREEZE AND SERVING-STATE PRESERVATION (source + store)
   ===================================================================== */
(function () {
  t("freeze-1: OF-1 gate still present with ENABLED = true", /var ENABLED = true;/.test(html) && /BB_ENGINE_OVERHAUL_FREEZE/.test(html), null);
  t("freeze-2: gate brand and version intact", html.indexOf('"OVERHAUL-FREEZE-GATE"') >= 0 && html.indexOf('"OF-1"') >= 0, null);
  const guardCount = (html.match(/_frzG\d+/g) || []).length;
  t("freeze-3: all freeze guard sites still present in source", guardCount >= 25, guardCount);
  t("freeze-4: Step 3 ledger block never writes guarded stores (BB_TEAM_RESULTS_V1/BB_QX_STORE_V1 only read)",
    !/setItem\(\s*["']BB_TEAM_RESULTS_V1|setItem\(\s*["']BB_QX_STORE_V1|deleteItem\(\s*["']BB_TEAM_RESULTS_V1/.test(blockSource), null);
  t("freeze-5: ledger storage key is new and namespaced", blockSource.indexOf("BB_HIST_LEDGER_V1") >= 0, null);
  t("serving-1: ledger block contains no prediction/market/settlement/weight writes",
    !/BBAL|OMEGA|setTunableParam|recordMarketECE|promoteConfigToLock|applyTunerProposal/.test(blockSource), null);
})();

/* =====================================================================
   SECTION 12 — BROWSER WIRING BLOCK (source-level integrity)
   ===================================================================== */
(function () {
  const WB = "/* === BB-HIST-LEDGER-WIRING BEGIN === */";
  const WE = "/* === BB-HIST-LEDGER-WIRING END === */";
  const wa = html.indexOf(WB), wb = html.indexOf(WE);
  t("wire-1: wiring block present after ledger block", wa > 0 && wb > wa && a > 0 && wa > b, { a, b, wa, wb });
  if (wa > 0 && wb > wa) {
    const wiring = html.slice(wa, wb + WE.length);
    const m = wiring.match(/var LEAGUE_REGISTRY_PACK = "([^"]+)";/);
    t("wire-2: embedded league registry pack present", !!m, null);
    if (m) {
      const dec = m[1].split(";").map(s => { const i = s.indexOf("|"); return { id: s.slice(0, i), label: s.slice(i + 1) }; });
      const ref = JSON.parse(fs.readFileSync(path.join(ROOT, "tests", "fixtures", "league-registry.json"), "utf8"));
      t("wire-3: embedded registry decodes to exactly the 305 selector leagues (id+label)", dec.length === 305 && JSON.stringify(dec) === JSON.stringify(ref), dec.length);
    }
    t("wire-4: wiring exposes the on-demand APIs", ["__bbHistLedgerReady", "__bbHistLedgerIngestFromStores", "__bbHistLedgerStatus", "__bbHistCoverage", "__bbHistReconstruct", "__bbHistRegisterAlias"].every(n => wiring.indexOf(n) >= 0), null);
    t("wire-5: wiring writes only the new store (no guarded store writes, read-only sources)",
      wiring.indexOf("BB_HIST_LEDGER_V1") >= 0 && !/setItem\(\s*["']BB_(TEAM_RESULTS|QX_STORE|CROSSCHECK|OMEGA|LOCKED|LEARNED)/.test(wiring), null);
    t("wire-6: wiring is on-demand only (no network calls, no timers, no boot ingestion)",
      !/fetch\(|XMLHttpRequest|setInterval\(|setTimeout\(/.test(wiring), null);
    t("wire-7: wiring ingests both existing stores (QX preservation gap closed)", wiring.indexOf("BB_QX_STORE_V1") >= 0 && wiring.indexOf("ingestFromQxStore") >= 0 && wiring.indexOf("BB_TEAM_RESULTS_V1") >= 0, null);
    t("wire-8: wiring reports league-mapping honesty (unmapped competitions never misattributed)", wiring.indexOf("leagueKeyResolved") >= 0 || wiring.indexOf("unmappedCompetitions") >= 0, null);
  }
})();


/* =====================================================================
   SECTION 9 — RESCHEDULE IDENTITY (director rev 3, item 2)
   ===================================================================== */
(function () {
  const cutoff = now - 5 * DAY;
  // Anchor a UTC noon so "same UTC date" and "next UTC date" are exact.
  const d0 = new Date(cutoff - 40 * DAY);
  const noon = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate(), 12, 0, 0);
  const sameDayLate = noon + 10 * 3600000;       // 22:00 UTC, same date, > 5h window
  const nextDay = noon + 26 * 3600000;           // 14:00 UTC next day
  const mkObs = (scheduledAt, retrievedAt) => completedObs({
    providerRecordId: "rs-1", homeTeamId: "r1", homeTeamName: "ResA", awayTeamId: "r2", awayTeamName: "ResB",
    scheduledAt, completedAt: scheduledAt + 2 * 3600000, retrievedAt
  });

  // 9.1 same-provider event rescheduled WITHIN the same UTC date but beyond the 5h window
  const l9 = led();
  obsGame(l9, mkObs(noon, cutoff - 40 * DAY));
  const r = obsGame(l9, mkObs(sameDayLate, cutoff - 40 * DAY + 3600000));
  t("res-1: same provider event rescheduled beyond the 5h window is a CORRECTION, not a second game",
    r.ok && r.action === "corrected" && l9.recordCount() === 1, { action: r.action, count: l9.recordCount() });
  t("res-2: rescheduled game keeps its original canonical ID and adopts the new schedule",
    r.canonicalId === l9.data.games[Object.keys(l9.data.games)[0]].canonicalId &&
    l9.getGame(r.canonicalId).scheduledAt === sameDayLate, { scheduledAt: l9.getGame(r.canonicalId).scheduledAt });
  t("res-3: reschedule produces an append-only version chain (2 versions, original retrievable)",
    l9.getGame(r.canonicalId).versions.length === 2 &&
    l9.getGame(r.canonicalId).versions[0].reason === "initial-source:providerA" &&
    l9.getGame(r.canonicalId).versions[1].reason === "provider_record_changed", null);

  // 9.2 rescheduled ACROSS a UTC date boundary
  const l10 = led();
  obsGame(l10, mkObs(noon, cutoff - 40 * DAY));
  const r2 = obsGame(l10, mkObs(nextDay, cutoff - 40 * DAY + 3600000));
  t("res-4: same provider event rescheduled across a UTC date boundary stays one game",
    r2.ok && r2.action === "corrected" && l10.recordCount() === 1 && l10.getGame(r2.canonicalId).scheduledAt === nextDay, null);

  // 9.3 repeated ingestion after each reschedule is idempotent
  const l11 = led();
  const c11 = obsGame(l11, mkObs(noon, cutoff - 40 * DAY)).canonicalId;
  const vBefore11 = l11.getGame(c11).versions.length;
  obsGame(l11, mkObs(noon, cutoff - 40 * DAY)); // repeat original
  const rep1 = obsGame(l11, mkObs(noon, cutoff - 40 * DAY));
  const vAfter11 = l11.getGame(c11).versions.length;
  t("res-5: repeated ingestion of the original schedule is unchanged and adds no version",
    rep1.action === "unchanged" && vAfter11 === vBefore11, rep1);
  const c11b = obsGame(l11, mkObs(sameDayLate, cutoff - 40 * DAY + 3600000)).canonicalId;
  const vBefore11b = l11.getGame(c11b).versions.length;
  const rep2 = obsGame(l11, mkObs(sameDayLate, cutoff - 40 * DAY + 3600000));
  t("res-6: repeated ingestion after the reschedule is unchanged and adds no version",
    rep2.action === "unchanged" && l11.getGame(c11b).versions.length === vBefore11b && l11.recordCount() === 1, rep2);

  // 9.4 two genuine doubleheader games with different provider event IDs stay distinct
  const mkDH = (rid, start) => completedObs({
    providerRecordId: rid, homeTeamId: "dh1", homeTeamName: "DhOne", awayTeamId: "dh2", awayTeamName: "DhTwo",
    scheduledAt: start, completedAt: start + 2 * 3600000
  });
  const dhOrders = [["x", "y"], ["y", "x"]];
  const dhResults = dhOrders.map(([first, second]) => {
    const li = led();
    const fx = obsGame(li, mkDH("dh-x", noon));
    const fy = obsGame(li, mkDH("dh-y", noon + 6 * 3600000));
    const pair = first === "x" ? [fx, fy] : [fy, fx];
    return { pair, count: li.recordCount() };
  });
  t("res-7: two genuine doubleheaders with different provider event IDs remain distinct (both orders)",
    dhResults.every(x => x.count === 2 && x.pair[0].canonicalId !== x.pair[1].canonicalId), dhResults.map(x => x.count));
  const dhIds0 = dhResults[0].pair.map(p => p.canonicalId).sort();
  const dhIds1 = dhResults[1].pair.map(p => p.canonicalId).sort();
  t("res-8: doubleheader canonical IDs are order-stable", eq(dhIds0, dhIds1), [dhIds0, dhIds1]);

  // 9.5 ingestion-order permutations of {original, rescheduled} produce the same resolved record
  function runReschedPermutation(order) {
    const li = led();
    const T1 = cutoff - 40 * DAY, T2 = T1 + 3600000;
    const steps = { orig: () => mkObs(noon, T1), resched: () => mkObs(sameDayLate, T2) };
    order.forEach(name => obsGame(li, steps[name]()));
    for (let rep = 0; rep < 2; rep++) order.forEach(name => obsGame(li, steps[name]()));
    const cids = Object.keys(li.data.games);
    const g = li.data.games[cids[0]];
    return {
      count: cids.length, scheduledAt: g.scheduledAt, completedAt: g.completedAt,
      versions: g.versions.map(v => v.reason), scores: deep(g.scores),
      baseKey: g.canonicalKeyString.split("#")[0], cid: g.canonicalId, verification: g.verification
    };
  }
  const rp = [["orig", "resched"], ["resched", "orig"]].map(runReschedPermutation);
  const ref = rp[0];
  t("res-9: both ingestion orders yield exactly one canonical game per provider event",
    rp.every(x => x.count === 1), rp.map(x => x.count));
  t("res-10: both ingestion orders resolve the SAME final schedule (reschedule survives order)",
    rp.every(x => x.scheduledAt === ref.scheduledAt && x.completedAt === ref.completedAt), rp.map(x => x.scheduledAt));
  t("res-11: both ingestion orders yield the SAME version-reason history",
    rp.every(x => eq(x.versions, ref.versions)), rp.map(x => x.versions));
  t("res-12: both ingestion orders yield the SAME scores and verification",
    rp.every(x => eq(x.scores, ref.scores) && x.verification === ref.verification), null);
  t("res-13: both ingestion orders yield the SAME fixture base identity",
    rp.every(x => x.baseKey === ref.baseKey), rp.map(x => x.baseKey));
  // 9.6 provider-ID reuse across seasons must NOT join (competition/season scoping)
  const l12 = led();
  obsGame(l12, mkObs(noon, cutoff - 40 * DAY));
  const reused = obsGame(l12, Object.assign(mkObs(nextDay, cutoff - 40 * DAY + 3600000), { seasonId: "season-2027" }));
  t("res-14: provider ID reused in a different season creates a separate scoped game (no false join)",
    reused.ok && reused.action === "created" && l12.recordCount() === 2, { action: reused.action, count: l12.recordCount() });
})();

/* =====================================================================
   SECTION 10 — SCORE COMPLETENESS AND INTERNAL CONSISTENCY (director rev 3, item 3)
   ===================================================================== */
(function () {
  const cutoff = now - 5 * DAY;
  const base = (o) => completedObs(Object.assign({
    providerRecordId: "sc-x", homeTeamId: "s1", homeTeamName: "ScOne", awayTeamId: "s2", awayTeamName: "ScTwo",
    scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000
  }, o));

  // 10.1 one-sided score: one team's score alone is never eligible
  const lA = led();
  const oneSided = gid(lA, base({ scores: { finalHome: 100, finalAway: null } }));
  const gA2 = lA.getGame(oneSided);
  const elA = L.eligibilityOf(gA2, cutoff);
  t("sc-1: one-sided score is stored but INCOMPLETE (never VERIFIED)",
    gA2.verification === V.INCOMPLETE, gA2.verification);
  t("sc-2: one-sided score eligibility reason is score_basis:insufficient",
    elA.eligible === false && elA.reason === "score_basis:insufficient", elA);
  t("sc-3: one-sided score excluded from the team's history by exact ID",
    !ids(lA.orderedTeamHistory(lA.resolveTeamKey("providerA", "s1", "ScOne").canonicalId, cutoff)).includes(oneSided), null);

  // 10.2 finals contradicting their own components (100/90 vs 95+10 / 85+10)
  const lB = led();
  const inconsistent = gid(lB, base({
    scores: { finalHome: 100, finalAway: 90, regulationHome: 95, regulationAway: 85, overtimeHome: 10, overtimeAway: 10 }
  }));
  const gB2 = lB.getGame(inconsistent);
  const elB = L.eligibilityOf(gB2, cutoff);
  t("sc-4: finals contradicting component sums are flagged inconsistent and never derived-proven",
    gB2.scores.reconciliation.status === "inconsistent" && gB2.scores.derivedProven === false, gB2.scores.reconciliation);
  t("sc-5: inconsistent component set eligibility reason is score_basis:inconsistent",
    elB.eligible === false && elB.reason === "score_basis:inconsistent", elB);
  t("sc-6: inconsistent component set excluded from history by exact ID",
    !ids(lB.orderedTeamHistory(lB.resolveTeamKey("providerA", "s1", "ScOne").canonicalId, cutoff)).includes(inconsistent), null);

  // 10.3 two providers disagree on OVERTIME scores -> recorded conflict, both claims preserved
  const lC = led();
  const cC = gid(lC, base({ providerRecordId: "ot-a", scores: { finalHome: 105, finalAway: 100, regulationHome: 95, regulationAway: 92, overtimeHome: 10, overtimeAway: 8 } }));
  const rC = obsGame(lC, Object.assign(base({ providerRecordId: "ot-b", scores: { finalHome: 105, finalAway: 100, regulationHome: 95, regulationAway: 92, overtimeHome: 12, overtimeAway: 6 } }), { providerName: "providerB", homeTeamCanonicalId: lC.resolveTeamKey("providerA", "s1", "ScOne").canonicalId, awayTeamCanonicalId: lC.resolveTeamKey("providerA", "s2", "ScTwo").canonicalId }));
  const gC2 = lC.getGame(cC);
  t("sc-7: provider disagreement on overtime scores is recorded as a conflict",
    rC.action === "conflict_recorded" && gC2.conflicts.length === 1 && gC2.conflicts[0].type === "overtime_score_disagreement", rC);
  t("sc-8: both overtime claims are preserved, neither silently overwrites the other",
    gC2.providers.providerA.scores.overtimeHome === 10 && gC2.providers.providerB.scores.overtimeHome === 12 &&
    gC2.verification === V.CONFLICTED, { a: gC2.providers.providerA.scores.overtimeHome, b: gC2.providers.providerB.scores.overtimeHome });

  // 10.4 two providers disagree on PERIOD ROWS -> recorded conflict
  const lD = led();
  const cD = gid(lD, base({ providerRecordId: "pr-a", scores: { finalHome: 100, finalAway: 95, periodsHome: [25, 25, 25, 25], periodsAway: [24, 24, 24, 23] } }));
  const rD = obsGame(lD, Object.assign(base({ providerRecordId: "pr-b", scores: { finalHome: 100, finalAway: 95, periodsHome: [26, 25, 24, 25], periodsAway: [24, 24, 24, 23] } }), { providerName: "providerB", homeTeamCanonicalId: lD.resolveTeamKey("providerA", "s1", "ScOne").canonicalId, awayTeamCanonicalId: lD.resolveTeamKey("providerA", "s2", "ScTwo").canonicalId }));
  const gD2 = lD.getGame(cD);
  t("sc-9: provider disagreement on period rows is recorded as a conflict",
    rD.action === "conflict_recorded" && gD2.conflicts[0].type === "period_row_disagreement", rD);
  t("sc-10: both period-row claims are preserved",
    eq(gD2.providers.providerA.scores.periodsHome, [25, 25, 25, 25]) && eq(gD2.providers.providerB.scores.periodsHome, [26, 25, 24, 25]), null);

  // 10.5 incomplete period rows: stored honestly, never completed by manufacture
  const lE = led();
  const incompleteRows = gid(lE, base({ providerRecordId: "pr-c", scores: { finalHome: 100, finalAway: 95, periodsHome: [25, 25, null, null], periodsAway: [24, 24, null, null] } }));
  const gE2 = lE.getGame(incompleteRows);
  t("sc-11: incomplete period rows keep nulls and are NOT marked quarterScoresVerified",
    eq(gE2.scores.periodsHome, [25, 25, null, null]) && gE2.scores.quarterScoresVerified === false && gE2.scores.periodsComplete === false, gE2.scores);
  t("sc-12: incomplete period rows do not make the record inconsistent (finals basis stands)",
    gE2.scores.reconciliation.status === "reconciled" && L.eligibilityOf(gE2, cutoff).eligible === true, gE2.scores.reconciliation);

  // 10.6 valid regulation-only game is fully eligible with a reconciled basis
  const lF = led();
  const regOnly = gid(lF, base({ providerRecordId: "ro-1", scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 } }));
  const gF2 = lF.getGame(regOnly);
  t("sc-13: valid regulation-only game reconciles and is eligible",
    gF2.scores.reconciliation.status === "reconciled" && L.eligibilityOf(gF2, cutoff).eligible === true, gF2.scores.reconciliation);

  // 10.7 finals-only basis is eligible with convention uncertainty preserved
  const lG = led();
  const finalsOnly = gid(lG, base({ providerRecordId: "fo-1", scores: { finalHome: 101, finalAway: 97 } }));
  const gG2 = lG.getGame(finalsOnly);
  t("sc-14: complete finals pair without components is an eligible finals-only basis",
    gG2.scores.reconciliation.status === "finals-only" && L.eligibilityOf(gG2, cutoff).eligible === true, gG2.scores.reconciliation);
  t("sc-15: scoring convention stays explicitly unknown for a finals-only basis",
    gG2.scores.convention.finalIncludesOvertime === null && gG2.scores.convention.evidence === "unknown", gG2.scores.convention);
})();

/* =====================================================================
   SECTION 11 — AUDITABLE SCORE-CONFLICT RESOLUTION (director rev 3, item 4)
   ===================================================================== */
(function () {
  const cutoff = now - 5 * DAY;
  const base = (o) => completedObs(Object.assign({
    providerRecordId: "cf-x", homeTeamId: "c1", homeTeamName: "CfOne", awayTeamId: "c2", awayTeamName: "CfTwo",
    scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000
  }, o));
  const otherProvider = (li, o) => Object.assign(base(o), {
    providerName: "providerB",
    homeTeamCanonicalId: li.resolveTeamKey("providerA", "c1", "CfOne").canonicalId,
    awayTeamCanonicalId: li.resolveTeamKey("providerA", "c2", "CfTwo").canonicalId
  });

  // 11.1 a conflict is created with a stable id and stays open
  const lH = led();
  const cH = gid(lH, base({ providerRecordId: "cf-a", scores: { finalHome: 100, finalAway: 95 } }));
  obsGame(lH, otherProvider(lH, { providerRecordId: "cf-b", scores: { finalHome: 101, finalAway: 95 } }));
  const gH = lH.getGame(cH);
  t("cr-1: score conflict is created with an id and remains open",
    gH.conflicts.length === 1 && typeof gH.conflicts[0].id === "string" && gH.conflicts[0].id.indexOf("cf-") === 0 &&
    gH.conflicts[0].resolved === false && gH.verification === V.CONFLICTED, gH.conflicts);

  // 11.2 a provider correcting its OWN record re-evaluates: claims now agree -> automatic resolution
  const lI = led();
  const cI = gid(lI, base({ providerRecordId: "cf-a", scores: { finalHome: 100, finalAway: 95 } }));
  obsGame(lI, otherProvider(lI, { providerRecordId: "cf-b", scores: { finalHome: 101, finalAway: 95 } }));
  obsGame(lI, Object.assign(base({ providerRecordId: "cf-a", scores: { finalHome: 101, finalAway: 95 } }), { retrievedAt: cutoff - 2 * DAY + 600000 }));
  const gI = lI.getGame(cI);
  t("cr-2: provider correcting its own record closes the conflict automatically when claims now agree",
    gI.conflicts.length === 1 && gI.conflicts[0].resolved === true &&
    gI.conflicts[0].resolvedBy === "automatic-claims-agreement" && gI.verification === V.VERIFIED, gI.conflicts[0]);

  // 11.3 a correction that does NOT reconcile claims leaves the conflict open
  const lJ = led();
  const cJ = gid(lJ, base({ providerRecordId: "cf-a", scores: { finalHome: 100, finalAway: 95 } }));
  obsGame(lJ, otherProvider(lJ, { providerRecordId: "cf-b", scores: { finalHome: 101, finalAway: 95 } }));
  obsGame(lJ, Object.assign(base({ providerRecordId: "cf-a", scores: { finalHome: 102, finalAway: 95 } }), { retrievedAt: cutoff - 2 * DAY + 600000 }));
  const gJ = lJ.getGame(cJ);
  t("cr-3: conflict stays open while provider claims still disagree (never auto-VERIFIED)",
    gJ.conflicts[0].resolved === false && gJ.verification === V.CONFLICTED, gJ.verification);

  // 11.4 resolution path rejections (auditable rule enforcement)
  const lK = led();
  const cK = gid(lK, Object.assign(base({ providerRecordId: "cf-a", scores: { finalHome: 100, finalAway: 95 } }), { verification: V.PROVIDER_OBSERVED }));
  obsGame(lK, otherProvider(lK, { providerRecordId: "cf-b", scores: { finalHome: 101, finalAway: 95 } }));
  t("cr-4: unsupported rule is rejected",
    lK.resolveScoreConflict(cK, { rule: "trust-the-latest", resolvedBy: "director", reason: "r", evidence: { providerName: "providerB", providerRecordId: "cf-b" } }).reason === "unsupported_rule:trust-the-latest", null);
  t("cr-5: missing resolvedBy is rejected",
    lK.resolveScoreConflict(cK, { rule: "authoritative-provider-correction", reason: "r", evidence: { providerName: "providerB", providerRecordId: "cf-b" } }).reason === "resolved_by_required", null);
  t("cr-6: missing reason is rejected",
    lK.resolveScoreConflict(cK, { rule: "authoritative-provider-correction", resolvedBy: "director", evidence: { providerName: "providerB", providerRecordId: "cf-b" } }).reason === "reason_required", null);
  t("cr-7: evidence claim that does not exist is rejected",
    lK.resolveScoreConflict(cK, { rule: "authoritative-provider-correction", resolvedBy: "director", reason: "r", evidence: { providerName: "providerC", providerRecordId: "nope" } }).reason === "evidence_claim_not_found", null);
  t("cr-8: NON-VERIFIED evidence claim is rejected as authoritative",
    lK.resolveScoreConflict(cK, { rule: "authoritative-provider-correction", resolvedBy: "director", reason: "r", evidence: { providerName: "providerA", providerRecordId: "cf-a" } }).reason === "evidence_claim_not_verified", null);
  const gK = lK.getGame(cK);
  t("cr-9: rejected resolutions leave the conflict open and the game untouched",
    gK.conflicts[0].resolved === false && gK.verification === V.CONFLICTED && gK.scores.finalHome === 100, gK.verification);

  // 11.5 successful resolution under the defined rule: claims preserved, versioned, auditable
  const lL = led();
  const cL = gid(lL, base({ providerRecordId: "cf-a", scores: { finalHome: 100, finalAway: 95 } }));
  obsGame(lL, otherProvider(lL, { providerRecordId: "cf-b", scores: { finalHome: 101, finalAway: 95 } }));
  const gBeforeL = deep(lL.getGame(cL));
  const resL = lL.resolveScoreConflict(cL, {
    rule: "authoritative-provider-correction", resolvedBy: "director-rev3-review",
    reason: "providerB is the authoritative box-score source for this competition",
    evidence: { providerName: "providerB", providerRecordId: "cf-b" }
  });
  const gL = lL.getGame(cL);
  t("cr-10: resolution under the defined rule succeeds with a new version",
    resL.ok && resL.action === "conflict_resolved" && resL.version === gL.currentVersion && resL.version > gBeforeL.currentVersion, resL);
  t("cr-11: resolved game adopts the authoritative claim's score basis",
    gL.scores.finalHome === 101 && gL.verification === V.VERIFIED, gL.scores);
  t("cr-12: ALL prior provider claims are preserved in the resolved version (superseded, not deleted)",
    gL.providers.providerA.verification === V.VERIFIED && gL.providers.providerA.scores.finalHome === 100 && gL.providers.providerA.superseded === true &&
    gL.providers.providerB.scores.finalHome === 101 && gL.providers.providerB.superseded === undefined, gL.providers.providerA.scores);
  t("cr-13: resolution records who, why, when, rule and evidence",
    gL.conflicts[0].resolvedBy === "director-rev3-review" && gL.conflicts[0].resolutionRule === "authoritative-provider-correction" &&
    typeof gL.conflicts[0].resolutionReason === "string" && typeof gL.conflicts[0].resolvedAt === "number" &&
    eq(gL.conflicts[0].resolutionEvidence, { providerName: "providerB", providerRecordId: "cf-b" }), gL.conflicts[0]);
  t("cr-14: full prior version history remains retrievable after resolution",
    gL.versions.length === gBeforeL.versions.length + 1 &&
    gL.versions[0].reason === gBeforeL.versions[0].reason &&
    gL.versions[gBeforeL.versions.length - 1].recordFingerprint === gBeforeL.versions[gBeforeL.versions.length - 1].recordFingerprint, null);
  t("cr-15: resolution itself is a named correction version",
    gL.versions[gL.versions.length - 1].reason === "score-conflict-resolved:authoritative-provider-correction", gL.versions[gL.versions.length - 1].reason);
  t("cr-16: resolving with no open conflict is rejected",
    lL.resolveScoreConflict(cL, { rule: "authoritative-provider-correction", resolvedBy: "director", reason: "r", evidence: { providerName: "providerB", providerRecordId: "cf-b" } }).reason === "no_open_conflict", null);
})();

/* ---------------------------------------------------------------- summary */
console.log("==============================================================");
console.log("STEP 3 (rev 3) LEDGER TEST SUITE — shipped block extracted from index.html");
console.log("==============================================================");
console.log("PASSED: " + passed);
console.log("FAILED: " + failed);
if (failed > 0) {
  failures.forEach(f => console.log("  FAIL: " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail) : "")));
  process.exit(1);
}
console.log("ALL TESTS PASSED");
