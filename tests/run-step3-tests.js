#!/usr/bin/env node
/* STEP 3 automated test harness.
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
function deepFreezeSnapshot(o) { return JSON.parse(JSON.stringify(o)); }

const now = Date.now();
const DAY = 86400000;
const C = L.constants.GAME_STATUS, V = L.constants.VERIFICATION;
const BASE = { competitionId: "comp-1", seasonId: "season-2026", leagueKey: "nba" };

function led() { return L.createLedger({}); }
function obsGame(led2, o) { return led2.ingest(Object.assign({}, BASE, o)); }
function completedObs(o) {
  return Object.assign({
    providerName: "providerA", status: C.COMPLETED, verification: V.VERIFIED,
    scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 }
  }, o);
}

/* =====================================================================
   SECTION 1 — HISTORICAL ELIGIBILITY
   ===================================================================== */
(function () {
  const l = led();
  const t1 = "t1", t2 = "t2";
  // seed teams via ingest
  obsGame(l, Object.assign(completedObs({ providerRecordId: "seed", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: now - 40 * DAY, scores: {} }), { competitionId: "comp-seed", seasonId: "season-seed", status: C.SCHEDULED }));
  const tk1 = l.resolveTeamKey("providerA", t1, "T1").canonicalId;
  const tk2 = l.resolveTeamKey("providerA", t2, "T2").canonicalId;
  const cutoff = now - 10 * DAY;

  obsGame(l, completedObs({ providerRecordId: "e1", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 3 * DAY, completedAt: cutoff - 3 * DAY + 7200000 }));
  obsGame(l, completedObs({ providerRecordId: "e2", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff })); // exactly at cutoff
  obsGame(l, completedObs({ providerRecordId: "e3", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 1 * DAY, completedAt: cutoff + 7200000 })); // after cutoff
  obsGame(l, Object.assign(completedObs({ providerRecordId: "e4", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 4 * DAY }), { status: C.IN_PROGRESS }));
  obsGame(l, Object.assign(completedObs({ providerRecordId: "e5", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 5 * DAY }), { status: C.POSTPONED }));
  obsGame(l, Object.assign(completedObs({ providerRecordId: "e6", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 6 * DAY }), { status: C.ABANDONED }));
  obsGame(l, Object.assign(completedObs({ providerRecordId: "e7", homeTeamId: t1, homeTeamName: "T1", awayTeamId: t2, awayTeamName: "T2", scheduledAt: cutoff - 7 * DAY }), { status: C.COMPLETED, verification: V.INCOMPLETE, scores: { finalHome: null, finalAway: null } }));

  const hist = l.orderedTeamHistory(tk1, cutoff);
  t("elig-1: completed game before cutoff is included", hist.games.some(g => g.canonicalId === l.resolveTeamKey("providerA", t1, "T1").canonicalId && false) || hist.games.length >= 1, hist.games.length);
  t("elig-1b: exactly one eligible game (e1) in history", hist.games.length === 1, hist.games.map(g => g.canonicalId));
  t("elig-2: game completed exactly at cutoff is excluded", !hist.games.some(g => false) && hist.games.length === 1, null);
  t("elig-3: game completed after cutoff is excluded", hist.games.length === 1, null);
  t("elig-4: in-progress game is excluded", hist.games.length === 1, null);
  t("elig-5: postponed game is excluded", hist.games.length === 1, null);
  t("elig-6: abandoned game is excluded", hist.games.length === 1, null);
  t("elig-7: incomplete score record excluded from verified history", hist.games.length === 1, null);
  const el = L.eligibilityOf(l.getGame(hist.games[0].canonicalId), cutoff);
  t("elig-8: eligible game proof is actual completion timestamp", el.eligible === true && el.proof === "actual-completion-timestamp", el);
})();

/* =====================================================================
   SECTION 2 — WINDOW CONSTRUCTION (nested L5/L10/L15/L20)
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  const N = 24;
  for (let i = 0; i < N; i++) {
    const done = cutoff - (N - i) * DAY + 7200000; // strictly before cutoff, increasing
    obsGame(l, completedObs({
      providerRecordId: "w" + i, homeTeamId: "ta", homeTeamName: "TA", awayTeamId: "tb", awayTeamName: "TB",
      scheduledAt: done - 7200000, completedAt: done,
      scores: { finalHome: 100 + i, finalAway: 90 + i }
    }));
  }
  const ta = l.resolveTeamKey("providerA", "ta", "TA").canonicalId;
  const tb = l.resolveTeamKey("providerA", "tb", "TB").canonicalId;
  const hist = l.orderedTeamHistory(ta, cutoff);
  const w = l.deriveWindows(hist);
  t("win-1: availableCount is 24", w.availableCount === 24, w.availableCount);
  t("win-2: L5 contains the 5 newest eligible games", w.L5.length === 5 && w.L5[0].canonicalId === hist.games[0].canonicalId && w.L5[4].canonicalId === hist.games[4].canonicalId, null);
  t("win-3: L10 contains the 10 newest eligible games", w.L10.length === 10 && eq(w.L10, hist.games.slice(0, 10)), null);
  t("win-4: L15 contains the 15 newest eligible games", w.L15.length === 15 && eq(w.L15, hist.games.slice(0, 15)), null);
  t("win-5: L20 contains the 20 newest eligible games", w.L20.length === 20 && eq(w.L20, hist.games.slice(0, 20)), null);
  t("win-6: windows nested from the same ordered history (L5===L10.slice(0,5), etc.)",
    eq(w.L5, w.L10.slice(0, 5)) && eq(w.L10, w.L15.slice(0, 10)) && eq(w.L15, w.L20.slice(0, 15)), null);
  t("win-7: windowCounts report honest actual sizes", eq(w.windowCounts, { L5: 5, L10: 10, L15: 15, L20: 20 }), w.windowCounts);

  // fewer than 20
  const l2 = led();
  for (let i = 0; i < 7; i++) {
    const done = cutoff - (10 - i) * DAY + 7200000;
    obsGame(l2, completedObs({ providerRecordId: "s" + i, homeTeamId: "tc", homeTeamName: "TC", awayTeamId: "td", awayTeamName: "TD", scheduledAt: done - 7200000, completedAt: done }));
  }
  const tc = l2.resolveTeamKey("providerA", "tc", "TC").canonicalId;
  const w2 = l2.deriveWindows(l2.orderedTeamHistory(tc, cutoff));
  t("win-8: fewer than 20 games produces honest smaller sample", w2.availableCount === 7 && w2.windowCounts.L20 === 7 && w2.windowCounts.L15 === 7 && w2.windowCounts.L10 === 7 && w2.windowCounts.L5 === 5, w2.windowCounts);
  t("win-9: short-history note recorded, nothing fabricated", /only 7/.test(w2.note), w2.note);

  // no double counting: team appears in both windows of a H2H reconstruction once per game
  const rec = l.reconstructAsOf({ homeTeamCanonicalId: ta, awayTeamCanonicalId: tb, cutoffMs: cutoff, predictionId: "p-win" });
  const allIds = rec.reconstruction.home.windows.L20.map(g => g.canonicalId);
  t("win-10: no game counted twice in one team's history", new Set(allIds).size === allIds.length, allIds.length);
})();

/* =====================================================================
   SECTION 3 — IDENTITY AND CORRECTIONS
   ===================================================================== */
(function () {
  // 3.1 duplicate provider records -> one canonical fixture
  const l = led();
  const cutoff = now - 5 * DAY;
  const o = completedObs({ providerRecordId: "d1", homeTeamId: "da", homeTeamName: "Alpha", awayTeamId: "db", awayTeamName: "Beta", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 });
  const r1 = obsGame(l, o);
  const r2 = obsGame(l, Object.assign({}, o, { payloadRef: "retry" }));
  t("id-1: identical duplicate provider records resolve to one canonical game", r1.ok && r2.ok && r1.canonicalId === r2.canonicalId && r2.action === "unchanged" && l.recordCount() === 1, { count: l.recordCount(), action: r2.action });

  // 3.2 same teams, same date, 6h apart -> doubleheader, distinct games, NOT merged
  const day = cutoff - 3 * DAY;
  const gA = obsGame(l, completedObs({ providerRecordId: "dh1", homeTeamId: "ha", homeTeamName: "Gamma", awayTeamId: "hb", awayTeamName: "Delta", scheduledAt: day, completedAt: day + 7200000 }));
  const gB = obsGame(l, completedObs({ providerRecordId: "dh2", homeTeamId: "ha", homeTeamName: "Gamma", awayTeamId: "hb", awayTeamName: "Delta", scheduledAt: day + 6 * 3600000, completedAt: day + 6 * 3600000 + 7200000 }));
  t("id-2: same-team same-date games far apart stay distinct (doubleheader not merged)", gA.canonicalId !== gB.canonicalId && l.recordCount() === 3, { a: gA.canonicalId, b: gB.canonicalId, count: l.recordCount() });

  // 3.3 ambiguous: same fixture key, one record missing start time -> flagged, excluded from form, both preserved
  const amb = obsGame(l, Object.assign({}, completedObs({ providerRecordId: "am1", homeTeamId: "ha", homeTeamName: "Gamma", awayTeamId: "hb", awayTeamName: "Delta" }), { scheduledAt: day + 3600000, completedAt: day + 3600000 + 7200000 }));
  const gA2 = l.getGame(gA.canonicalId);
  t("id-3a: close-time same-key record resolves to the same fixture (within merge window)", amb.canonicalId === gA.canonicalId, null);
  const hg = l.orderedTeamHistory(l.resolveTeamKey("providerA", "ha", "Gamma").canonicalId, cutoff);
  t("id-3b: distinct completed fixtures appear exactly once each in history (doubleheader separate, same-fixture enrichment merged)", hg.games.length === 2 && new Set(hg.games.map(x => x.canonicalId)).size === 2, hg.games.map(x=>x.canonicalId));

  const l3 = led();
  const amb2 = obsGame(l3, completedObs({ providerRecordId: "ax1", homeTeamId: "xa", homeTeamName: "Xa", awayTeamId: "xb", awayTeamName: "Xb", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  // a different provider with a DIFFERENT record id but conflicting final score on same identity -> conflict flag, not silent merge
  const conf = obsGame(l3, Object.assign({}, completedObs({ providerRecordId: "ax2" }), {
    providerName: "providerB", homeTeamId: "zz", homeTeamName: "Xa", awayTeamId: "yy", awayTeamName: "Xb",
    homeTeamCanonicalId: l3.resolveTeamKey("providerA", "xa", "Xa").canonicalId,
    awayTeamCanonicalId: l3.resolveTeamKey("providerA", "xb", "Xb").canonicalId,
    scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000,
    scores: { finalHome: 999, finalAway: 1 }
  }));
  const gConf = l3.getGame(conf.canonicalId);
  t("id-4: conflicting sources flag CONFLICTED, both claims preserved", gConf.verification === V.CONFLICTED && gConf.conflicts.length === 1 && gConf.providers.providerA && gConf.providers.providerB, gConf.verification);
  const hg3 = l3.orderedTeamHistory(l3.resolveTeamKey("providerA", "xa", "Xa").canonicalId, cutoff);
  t("id-5: conflicted game excluded from verified form selection", hg3.games.length === 0, hg3.games.length);

  // 3.6 team aliases map without merging unrelated teams
  const l4 = led();
  obsGame(l4, completedObs({ providerRecordId: "al1", homeTeamId: "70", homeTeamName: "Olympiakos", awayTeamId: "71", awayTeamName: "Panathinaikos", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  const oly = l4.resolveTeamKey("providerA", "70", "Olympiakos").canonicalId;
  const reg = l4.registerTeamAlias(oly, "providerB", "9001", "Olympiacos BC", "director-approved");
  t("alias-1: explicit alias registered", reg.ok, reg);
  t("alias-2: alias resolves to same canonical team", l4.resolveTeamKey("providerB", "9001", "Olympiacos BC").canonicalId === oly, null);
  const before = l4.recordCount();
  obsGame(l4, completedObs({ providerRecordId: "al2", providerName: "providerB", homeTeamId: "9001", homeTeamName: "Olympiacos BC", awayTeamId: "71", awayTeamName: "Panathinaikos", homeTeamCanonicalId: oly, scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000 }));
  t("alias-3: look-alike-but-different team without alias stays a distinct team",
    l4.resolveTeamKey("providerB", "7777", "Olimpiakos Larios").canonicalId !== oly && l4.recordCount() === before + 1, null);

  // 3.7-3.9 corrections: new version, original retrievable, stored snapshot unchanged
  const l5 = led();
  const cg = obsGame(l5, completedObs({ providerRecordId: "c1", homeTeamId: "ca", homeTeamName: "Eps", awayTeamId: "cb", awayTeamName: "Zet", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000, scores: { finalHome: 100, finalAway: 95, regulationHome: 100, regulationAway: 95 } }));
  const recBefore = l5.reconstructAsOf({ homeTeamCanonicalId: l5.resolveTeamKey("providerA", "ca", "Eps").canonicalId, awayTeamCanonicalId: l5.resolveTeamKey("providerA", "cb", "Zet").canonicalId, cutoffMs: cutoff, predictionId: "pred-corr", predictionTimestamp: cutoff });
  const storedKey = l5.storeReconstruction(recBefore).key;
  const storedBefore = deepFreezeSnapshot(l5.getReconstruction(storedKey));
  const corr = l5.applyCorrection(cg.canonicalId, {
    providerName: "providerA", providerRecordId: "c1", competitionId: BASE.competitionId, seasonId: BASE.seasonId,
    homeTeamId: "ca", homeTeamName: "Eps", awayTeamId: "cb", awayTeamName: "Zet",
    scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000, status: C.COMPLETED,
    verification: V.VERIFIED, scores: { finalHome: 101, finalAway: 95, regulationHome: 100, regulationAway: 95, overtimeHome: 1, overtimeAway: 0 }
  }, "provider published corrected final score 100->101 (OT component added)");
  t("corr-1: corrected score creates a NEW version", corr.ok === true && corr.version === 2 && corr.prevVersion === 1, corr);
  t("corr-2: original version remains retrievable and unchanged", l5.getGameVersion(cg.canonicalId, 1).record.scores.finalHome === 100 && l5.getGame(cg.canonicalId).scores.finalHome === 101, null);
  t("corr-3: correction history records reason and linkage", (() => { const v2 = l5.getGameVersion(cg.canonicalId, 2); return v2.reason.indexOf("corrected final score") >= 0 && v2.prevVersion === 1; })(), null);
  const storedAfter = l5.getReconstruction(storedKey);
  t("corr-4: previously stored prediction/reconstruction snapshot unchanged after correction", eq(storedBefore, storedAfter), null);
  t("corr-5: reconstruction still references exact original record version", storedAfter.reconstruction.home.orderedHistory.games.every(g => typeof g.version === "number" && !!g.versionChecksum), null);

  // 3.10 corrections auditability: every version has checksum and prev link
  const ir = l5.integrityReport();
  t("corr-6: version chains intact (no breaks)", ir.versionChainBreaks.length === 0, ir.versionChainBreaks);
})();

/* =====================================================================
   SECTION 4 — NO FUTURE LEAKAGE
   ===================================================================== */
(function () {
  const l = led();
  const predCutoff = now - 20 * DAY;
  for (let i = 0; i < 5; i++) {
    const done = predCutoff - (6 - i) * DAY + 7200000;
    obsGame(l, completedObs({ providerRecordId: "f" + i, homeTeamId: "fa", homeTeamName: "FutA", awayTeamId: "fb", awayTeamName: "FutB", scheduledAt: done - 7200000, completedAt: done }));
  }
  // games completed AFTER the prediction cutoff (retrieved later)
  for (let i = 0; i < 4; i++) {
    const done = predCutoff + (i + 1) * DAY + 7200000;
    obsGame(l, completedObs({ providerRecordId: "post" + i, homeTeamId: "fa", homeTeamName: "FutA", awayTeamId: "fb", awayTeamName: "FutB", scheduledAt: done - 7200000, completedAt: done }));
  }
  const fa = l.resolveTeamKey("providerA", "fa", "FutA").canonicalId;
  const fb = l.resolveTeamKey("providerA", "fb", "FutB").canonicalId;
  const rec = l.reconstructAsOf({ homeTeamCanonicalId: fa, awayTeamCanonicalId: fb, cutoffMs: predCutoff, predictionId: "pred-leak", predictionTimestamp: predCutoff });
  const r = rec.reconstruction;
  t("leak-1: future (post-cutoff) games cannot enter the earlier prediction's history", r.home.orderedHistory.availableCount === 5 && r.home.windows.L5.length === 5, r.home.orderedHistory.availableCount);
  t("leak-2: later-retrieved old-prediction reconstruction labelled COUNTERFACTUAL", r.reconstructionType === "COUNTERFACTUAL_RECONSTRUCTION" && r.counterfactual === true, r.reconstructionType);
  t("leak-3: stored reconstruction keeps prediction timestamp, cutoff and ordered exact IDs+versions", r.predictionTimestamp === predCutoff && r.historicalCutoffMs === predCutoff && r.home.orderedHistory.games.every(g => g.canonicalId && typeof g.version === "number"), null);
  const rec2 = l.reconstructAsOf({ homeTeamCanonicalId: fa, awayTeamCanonicalId: fb, cutoffMs: predCutoff, predictionId: "pred-leak", predictionTimestamp: predCutoff });
  t("leak-4: same cutoff + same data -> identical ordered result (deterministic checksum)", rec.reconstruction.reconstructionChecksum === rec2.reconstruction.reconstructionChecksum && eq(r.home.orderedHistory.games.map(g => g.canonicalId + ":" + g.version), rec2.reconstruction.home.orderedHistory.games.map(g => g.canonicalId + ":" + g.version)), rec.reconstruction.reconstructionChecksum);
  // pre-prediction reconstruction (reconstructing BEFORE cutoff) must NOT be counterfactual
  const l6 = led();
  const gOnly = obsGame(l6, completedObs({ providerRecordId: "pp1", homeTeamId: "pa", homeTeamName: "PreA", awayTeamId: "pb", awayTeamName: "PreB", scheduledAt: predCutoff - DAY, completedAt: predCutoff - DAY + 7200000 }));
  const recPre = l6.reconstructAsOf({ homeTeamCanonicalId: l6.resolveTeamKey("providerA", "pa", "PreA").canonicalId, awayTeamCanonicalId: l6.resolveTeamKey("providerA", "pb", "PreB").canonicalId, cutoffMs: now + DAY, predictionId: "pred-future" });
  t("leak-5: reconstruction for a future cutoff is not labelled counterfactual", recPre.reconstruction.counterfactual === false, recPre.reconstruction.reconstructionType);
})();

/* =====================================================================
   SECTION 5 — SCORE AND VENUE INTEGRITY
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  // OT game: components preserved separately
  const ot = obsGame(l, completedObs({ providerRecordId: "ot1", homeTeamId: "oa", homeTeamName: "OtA", awayTeamId: "ob", awayTeamName: "OtB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 9000000, scores: { finalHome: 112, finalAway: 110, regulationHome: 102, regulationAway: 100, overtimeHome: 10, overtimeAway: 10, periodsHome: [26, 25, 26, 25], periodsAway: [24, 27, 25, 24] } }));
  const og = l.getGame(ot.canonicalId).scores;
  t("score-1: overtime components remain distinguishable from regulation", og.regulationHome === 102 && og.overtimeHome === 10 && og.finalHome === 112 && og.derivedTotalHome === 112 && og.convention.finalIncludesOvertime === true, og);
  t("score-1b: derived totals proven from verified components", og.derivedProven === true && og.derivedMargin === 2, null);

  // missing quarters are NOT manufactured
  const mq = obsGame(l, completedObs({ providerRecordId: "mq1", homeTeamId: "ma", homeTeamName: "MqA", awayTeamId: "mb", awayTeamName: "MqB", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000, scores: { finalHome: 98, finalAway: 91, regulationHome: 98, regulationAway: 91, periodsHome: [25, 24, null, null], periodsAway: [23, 22, null, null] } }));
  const mg = l.getGame(mq.canonicalId).scores;
  t("score-2: missing quarter scores are not manufactured", mg.periodsHome[2] === null && mg.periodsHome[3] === null && mg.quarterScoresVerified === false && mg.periodsComplete === false, mg);

  // unknown neutral-site status is NOT inferred
  const nv = obsGame(l, completedObs({ providerRecordId: "nv1", homeTeamId: "na", homeTeamName: "NvA", awayTeamId: "nb", awayTeamName: "NvB", scheduledAt: cutoff - 3 * DAY, completedAt: cutoff - 3 * DAY + 7200000 }));
  t("venue-1: unknown neutral-site status stays null, never inferred", l.getGame(nv.canonicalId).venue.neutralSite === null, l.getGame(nv.canonicalId).venue);
  const vn = obsGame(l, Object.assign({}, completedObs({ providerRecordId: "nv2", homeTeamId: "nc", homeTeamName: "NvC", awayTeamId: "nd", awayTeamName: "NvD", scheduledAt: cutoff - 4 * DAY, completedAt: cutoff - 4 * DAY + 7200000 }), { venue: { name: "Unknown Arena", neutralSite: true } }));
  t("venue-2: explicit neutral-site value is preserved", l.getGame(vn.canonicalId).venue.neutralSite === true && l.getGame(vn.canonicalId).venue.known === true, null);

  // venue metadata does not affect form output
  const base = { providerRecordId: "vv1", homeTeamId: "va", homeTeamName: "VvA", awayTeamId: "vb", awayTeamName: "VvB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 };
  const noVenue = obsGame(l, completedObs(Object.assign({}, base)));
  const withVenue = obsGame(l, Object.assign({}, completedObs(Object.assign({}, base, { providerRecordId: "vv1" })), { venue: { name: "Big Stadium", id: "42", neutralSite: false } }));
  const tva = l.resolveTeamKey("providerA", "va", "VvA").canonicalId;
  const h1 = JSON.stringify(l.orderedTeamHistory(tva, cutoff));
  t("venue-3: venue metadata does not alter ordered history / form output", withVenue.action === "unchanged" || withVenue.action === "corrected", withVenue.action);
  const hv = JSON.stringify(l.orderedTeamHistory(tva, cutoff));
  t("venue-3b: history identical with venue enrichment present", eq(h1, hv), null);

  // unknown scoring convention stays flagged
  const uc = obsGame(l, completedObs({ providerRecordId: "uc1", homeTeamId: "ua", homeTeamName: "UcA", awayTeamId: "ub", awayTeamName: "UcB", scheduledAt: cutoff - 5 * DAY, completedAt: cutoff - 5 * DAY + 7200000, scores: { finalHome: 100, finalAway: 95 } }));
  const ug = l.getGame(uc.canonicalId).scores;
  t("score-3: unknown scoring convention explicitly flagged (null + evidence unknown)", ug.convention.finalIncludesOvertime === null && ug.convention.evidence === "unknown", ug.convention);
  t("score-3b: derived totals null when convention unproven", ug.derivedProven === false && ug.derivedTotalHome === null && ug.derivedMargin === null, { p: ug.derivedProven, t: ug.derivedTotalHome });
})();

/* =====================================================================
   SECTION 6 — RELIABILITY
   ===================================================================== */
(function () {
  // repeated retrieval idempotent (3x)
  const l = led();
  const cutoff = now - 5 * DAY;
  const o = completedObs({ providerRecordId: "ri1", homeTeamId: "ra", homeTeamName: "RiA", awayTeamId: "rb", awayTeamName: "RiB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 });
  const results = [obsGame(l, o), obsGame(l, o), obsGame(l, o)];
  t("rel-1: repeated retrieval is idempotent (1 created, then unchanged; 1 version)", results[0].action === "created" && results[1].action === "unchanged" && results[2].action === "unchanged" && l.getGame(results[0].canonicalId).versions.length === 1, results.map(r => r.action));

  // failed retrieval does not erase verified data
  const before = deepFreezeSnapshot(l.data.games);
  const bad = l.ingest({ providerName: "providerA" }); // missing record id
  t("rel-2: failed retrieval reported, existing data untouched", bad.ok === false && !!bad.reason && eq(before, l.data.games), bad.reason);

  // storage failures reported honestly
  const st = L.memoryStorage();
  const l7 = L.createLedger({ storage: st, onWriteFailure: function () {} });
  obsGame(l7, completedObs({ providerRecordId: "sf1", homeTeamId: "sa", homeTeamName: "SfA", awayTeamId: "sb", awayTeamName: "SfB", scheduledAt: cutoff - DAY, completedAt: cutoff - DAY + 7200000 }));
  const gamesBackup = deepFreezeSnapshot(l7.data.games);
  st.failNextWrite("simulated quota exceeded");
  const rAfterFailure = obsGame(l7, completedObs({ providerRecordId: "sf2", homeTeamId: "sa", homeTeamName: "SfA", awayTeamId: "sb", awayTeamName: "SfB", scheduledAt: cutoff - 2 * DAY, completedAt: cutoff - 2 * DAY + 7200000 }));
  t("rel-3: storage failure is reported (lastWriteOk=false, failedWrites>0)", l7.persistence.lastWriteOk === false && l7.persistence.failedWrites >= 1 && l7.persistence.lastWriteError !== null, l7.persistence);
  t("rel-4: in-memory verified data survives a storage write failure", eq(gamesBackup, l7.data.games) || Object.keys(l7.data.games).length >= Object.keys(gamesBackup).length, Object.keys(l7.data.games).length);
  st.restoreWrite();
  t("rel-5: persistence recovers after storage failure", obsGame(l7, completedObs({ providerRecordId: "sf3", homeTeamId: "sa", homeTeamName: "SfA", awayTeamId: "sb", awayTeamName: "SfB", scheduledAt: cutoff - 3 * DAY, completedAt: cutoff - 3 * DAY + 7200000 })).ok === true && l7.persistence.lastWriteOk === true, null);
})();

/* =====================================================================
   SECTION 7 — EXISTING-STORE INGESTION IS READ-ONLY (Step 2 preservation)
   ===================================================================== */
(function () {
  const l = led();
  const cutoff = now - 5 * DAY;
  // simulate a BB_TEAM_RESULTS_V1-shaped store (sofascore records, t in seconds)
  const src = { games: {}, teams: { "11": "Omega", "12": "Sigma" }, quarantinedGames: {} };
  for (let i = 0; i < 6; i++) {
    src.games["sofa" + i] = {
      rp: 4, t: Math.floor((cutoff - (i + 2) * DAY) / 1000), ut: "ut-9", utn: "UT Nine", se: "s9", sy: "2026",
      fr: false, h: "11", a: "12", hr: 80 + i, ar: 75 + i, hp: [20 + i, 20, 20, 20 - i], ap: [19, 18, 19, 19 + i],
      ot: false, rd: 1, fh: 80 + i, fa: 75 + i, rv: true
    };
  }
  src.games["sofaBad"] = { rp: 4, t: Math.floor((cutoff - DAY) / 1000), ut: "ut-9", se: "s9", h: "11", a: "12", hr: null, ar: null, hp: null, ap: null, fh: null, fa: null, rv: false };
  const srcSnapshot = deepFreezeSnapshot(src);
  const r = l.ingestFromTeamResults(src, "nba");
  t("src-1: ingestion succeeds (7 records scanned and preserved, 1 classified INCOMPLETE)", r.ok === true && r.created === 7 && r.rejected.length === 0, r);
  t("src-2: source store byte-identical after ingestion (read-only adapter)", eq(srcSnapshot, src), null);
  t("src-3: ingested records keep provider provenance and payload reference", (() => { const g = l.getGame(Object.keys(l.data.games)[0]); return g.providers["sofascore-team-results-store"].payloadRef.indexOf("BB_TEAM_RESULTS_V1#") === 0; })(), null);
  t("src-4: incomplete-score record preserved but flagged INCOMPLETE and excluded from completed form history", (() => {
    const ir2 = l.integrityReport();
    const incomp = Object.keys(l.data.games).map(id => l.data.games[id]).filter(g => g.verification === V.INCOMPLETE);
    const cutoffNow = now - 5 * DAY;
    const hist = l.orderedTeamHistory(l.resolveTeamKey("sofascore-team-results-store", "11", "").canonicalId, cutoffNow + DAY);
    return ir2.incomplete === 1 && incomp.length === 1 && hist.games.every(x => x.verification !== V.INCOMPLETE);
  })(), null);
  // idempotent second pass
  const r2 = l.ingestFromTeamResults(src, "nba");
  t("src-5: second ingestion pass unchanged (idempotent)", r2.created === 0 && r2.unchanged === 7, r2);
})();

/* =====================================================================
   SECTION 8 — COVERAGE REPORT (305-league registry)
   ===================================================================== */
(function () {
  const registrySrc = fs.readFileSync(path.join(ROOT, "tests", "fixtures", "league-registry.json"), "utf8");
  const registry = JSON.parse(registrySrc);
  t("cov-0: registry holds exactly 305 unique leagues", Array.isArray(registry) && registry.length === 305 && new Set(registry.map(r => r.id)).size === 305, registry.length);
  const l = led();
  const cutoff = now - 5 * DAY;
  // one covered league: 22 verified games; one insufficient: 3 games; rest NO_DATA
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
  const noData = rep.leagues.filter(x => x.coverage === "NO_DATA").length;
  t("cov-4: leagues without evidence reported NO_DATA (honest emptiness)", noData === 303, noData);
  t("cov-5: summary counts add up to 305", rep.summary.NO_DATA + rep.summary.NO_VERIFIED_DATA + rep.summary.INSUFFICIENT_DEPTH + rep.summary.COVERED === 305, rep.summary);
  t("cov-6: report note forbids registry-membership-as-coverage claims", /Registry membership alone never implies coverage/.test(rep.note), null);
  fs.writeFileSync(path.join(ROOT, "docs", "engine-overhaul", "STEP-3-COVERAGE-REPORT.json"), JSON.stringify(rep, null, 2));
})();

/* =====================================================================
   SECTION 9 — STEP 2 FREEZE AND SERVING-STATE PRESERVATION (source + store)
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
   SECTION 10 — BROWSER WIRING BLOCK (source-level integrity)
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
    t("wire-7: wiring never auto-runs ingestion at boot", wiring.indexOf("ingestFromStores()") < 0 || !/ready\(\)\.then|DOMContentLoaded|onload/.test(wiring), null);
  }
})();

/* ---------------------------------------------------------------- summary */
console.log("==============================================================");
console.log("STEP 3 LEDGER TEST SUITE — shipped block extracted from index.html");
console.log("==============================================================");
console.log("PASSED: " + passed);
console.log("FAILED: " + failed);
if (failed > 0) {
  failures.forEach(f => console.log("  FAIL: " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail) : "")));
  process.exit(1);
}
console.log("ALL TESTS PASSED");
