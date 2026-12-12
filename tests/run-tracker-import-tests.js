#!/usr/bin/env node
/* Tracker import suite — extracts the EXACT shipped BB-TRACKER-IMPORT-V1 block
   from index.html and verifies the "import repaired picks file" flow:
   schema validation, merge-only semantics (adds + ESPN score corrections,
   never deletes), pre-import backup downloaded before save, honest failure
   reporting, save wired through saveTrackerStateToLocal.
   Run: node tests/run-tracker-import-tests.js */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const repoRoot = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");

function extract(a, b) {
  const i = html.indexOf(a);
  const j = html.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error("marker not found: " + a);
  return html.slice(i, j + b.length);
}
const block = extract("/* === BB-TRACKER-IMPORT-V1 BEGIN === */", "/* === BB-TRACKER-IMPORT-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) passed++;
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

/* shipped-UI checks (owner directive: the Step-4 repair import icons are permanently
   removed from the tracker header; the underlying merge-only functions stay for tests) */
t("im-0a: the tracker header no longer ships the Step-4 import arrow button",
  !html.includes('id="trackerImportBtn"') && !html.includes("bbTrackerImportPickFile();"), null);
t("im-0c: the tracker header no longer ships the Step-4 cloud import button",
  !html.includes('id="trackerImportCloudBtn"') && !html.includes("bbTrackerImportFromCloud();"), null);
t("im-0b: the block performs no network access and names no production store keys",
  block.indexOf("fetch(") === -1 && block.indexOf("XMLHttpRequest") === -1 &&
  block.indexOf("localStorage") === -1 &&
  block.indexOf("BB_TEAM_RESULTS_V1") === -1 && block.indexOf("BB_AUTOPARLAY_V1") === -1 &&
  block.indexOf("BB_QX_STORE_V1") === -1, null);

function makeSandbox(state, opts) {
  opts = opts || {};
  const created = [];
  const alerts = [];
  const log = [];
  const btns = {};
  if (opts.button) btns.trackerImportBtn = { textContent: "\u2b06\ufe0f" };
  const sb = {
    console: { warn() {}, log() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat,
    setTimeout: (fn) => { (sb.__pendingTimers = sb.__pendingTimers || []).push(fn); return 0; },
    clearTimeout: () => {},
    document: {
      getElementById: id => btns[id] || null,
      createElement: tag => {
        const el = { tag, href: null, download: null, style: {}, files: opts.files || null };
        created.push(el);
        el.click = () => { log.push("click:" + tag); if (el._change && opts.fireChange) el._change(); };
        el.addEventListener = (ev, fn) => { if (ev === "change") el._change = fn; };
        el.click = () => { log.push("click:" + tag); if (opts.fireChange && el._change) el._change(); };
        return el;
      },
      body: { appendChild() {}, removeChild() {} }
    },
    Blob: class {
      constructor(parts, o) { this.parts = parts; this.type = o && o.type; }
    },
    URL: { createObjectURL: () => "blob:mock", revokeObjectURL: () => {} },
    FileReader: class {
      readAsText() { const self = this; Promise.resolve().then(() => { if (self.onload) self.onload({ result: opts.fileText || "" }); }); }
    },
    alert: msg => { alerts.push(String(msg)); log.push("alert"); },
    g_trackerState: state,
    __bbHistR2Pull: opts.r2Pull === undefined ? null : opts.r2Pull,
    __bbHistR2PicksRecovery: opts.r2Recovery === undefined ? null : opts.r2Recovery,
    __bbHistR2UserKey: () => "engine-user-key-abc123",
    saveTrackerStateToLocal: opts.saveFails
      ? () => { log.push("save"); return Promise.reject(new Error("Quota Exceeded (test)")); }
      : () => { log.push("save"); return Promise.resolve(true); }
  };
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(block, sb, { filename: "tracker-import" });
  return { sb, created, alerts, log, btns };
}

const BASE_PICK = {
  id: "p-1", league: "nba", homeTeam: "Alpha", awayTeam: "Beta",
  marketKey: "ft_total", side: "over", line: 221.5, pick: "OVER 221.5",
  grade: "A", resultStatus: "win", settledAt: "2026-12-10T22:00:00.000Z", actualScore: "118-110"
};
function doc(schema, activePicks, archivedPicks, extra) {
  return Object.assign({
    schema: schema || "bb-tracker-export-v1-repaired",
    exportedAt: "2026-12-12T10:00:00.000Z",
    counts: { activePicks: (activePicks || []).length, archivedPicks: (archivedPicks || []).length, total: (activePicks || []).length + (archivedPicks || []).length },
    activePicks: activePicks || [],
    archivedPicks: archivedPicks || []
  }, extra || {});
}

(async function run() {
  /* validation */
  {
    const { sb, alerts } = makeSandbox({ activePicks: [BASE_PICK], archivedPicks: [] });
    const r1 = await sb.bbTrackerImportApply("{not json", { skipBackup: true });
    const r2 = await sb.bbTrackerImportApply(JSON.stringify({ schema: "random-v9", activePicks: [], archivedPicks: [] }), { skipBackup: true });
    const r3 = await sb.bbTrackerImportApply(JSON.stringify({ schema: "bb-tracker-export-v1" }), { skipBackup: true });
    t("im-1: invalid JSON is rejected honestly", r1.ok === false && r1.reason === "invalid_json" && alerts.length >= 1, JSON.stringify(r1));
    t("im-2: unsupported schema is rejected", r2.ok === false && /Unsupported schema/.test(r2.reason), JSON.stringify(r2));
    t("im-3: missing pick arrays are rejected", r3.ok === false && /activePicks\/archivedPicks/.test(r3.reason), JSON.stringify(r3));
  }
  {
    const { sb } = makeSandbox({ activePicks: [], archivedPicks: [] });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc("bb-tracker-export-v1", [Object.assign({}, BASE_PICK)], [])), { skipBackup: true });
    t("im-4: plain bb-tracker-export-v1 schema is accepted", r.ok !== false && r.report.added === 1, JSON.stringify(r));
  }

  /* merge semantics */
  {
    const existing = Object.assign({}, BASE_PICK);
    const existing2 = Object.assign({}, BASE_PICK, { id: "p-2", actualScore: "101-99", bbRepair: { status: "verified", source: "espn" } });
    const existing3 = Object.assign({}, BASE_PICK, { id: "p-3", actualScore: "95-90" });
    const repaired = Object.assign({}, BASE_PICK, { bbRepair: { status: "corrected", source: "espn", espnEventId: 401909302, recordedActualScore: "60-33", correctedActualScore: "63-33" } });
    const untouched = Object.assign({}, BASE_PICK, { id: "p-3", actualScore: "95-90", bbRepair: { status: "verified", source: "espn", correctedActualScore: "95-90" } });
    const fresh = Object.assign({}, BASE_PICK, { id: "p-new", bbRepair: { status: "verified", source: "espn" } });
    const noId = { league: "nba", pick: "OVER 220" };
    const { sb, log, alerts } = makeSandbox({ activePicks: [existing, existing2, existing3], archivedPicks: [] });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [repaired, untouched, fresh, noId], [], { deletedSignatures: ["sig-x"] })), {});
    const st = sb.g_trackerState;
    t("im-5: corrected score is applied from bbRepair and provenance kept",
      st.activePicks.find(p => p.id === "p-1").actualScore === "63-33" &&
      st.activePicks.find(p => p.id === "p-1").bbRepair.espnEventId === 401909302 &&
      !!st.activePicks.find(p => p.id === "p-1").bbImportCorrectedAt, JSON.stringify(st.activePicks.find(p => p.id === "p-1")));
    t("im-6: existing row with matching corrected score is unchanged, bbRepair retained",
      st.activePicks.find(p => p.id === "p-2").actualScore === "101-99" &&
      st.activePicks.find(p => p.id === "p-2").bbRepair.status === "verified", null);
    t("im-7: untouched pick (corrected == recorded) is not double-updated",
      st.activePicks.find(p => p.id === "p-3").actualScore === "95-90" &&
      r.report.unchanged >= 1, JSON.stringify(r.report));
    t("im-8: new pick added with bbRepair preserved", st.activePicks.find(p => p.id === "p-new") && st.activePicks.find(p => p.id === "p-new").bbRepair.source === "espn" && r.report.added === 1, JSON.stringify(r.report));
    t("im-9: pick without id is skipped and counted", !st.activePicks.find(p => p.id === undefined || p.id === null) && r.report.skippedInvalid === 1, JSON.stringify(r.report));
    t("im-10: existing picks never deleted (3 originals + 1 new = 4)", st.activePicks.length === 4, String(st.activePicks.length));
    t("im-11: deletedSignatures unioned, never shrunk", st.deletedSignatures.indexOf("sig-x") !== -1, JSON.stringify(st.deletedSignatures));
    t("im-12: pre-import backup downloaded BEFORE save", log.indexOf("click:a") !== -1 && log.indexOf("click:a") < log.indexOf("save"), JSON.stringify(log));
    t("im-13: save wired through saveTrackerStateToLocal exactly once", log.filter(l => l === "save").length === 1, JSON.stringify(log));
    t("im-14: alert summary includes real counts", /added 1/.test(alerts[0]) && /corrected from ESPN 1/.test(alerts[0]) && /never deleted/.test(alerts[0]), alerts[0]);
  }

  /* backup content + buckets */
  {
    let captured = null;
    const { sb } = makeSandbox({ activePicks: [Object.assign({}, BASE_PICK)], archivedPicks: [Object.assign({}, BASE_PICK, { id: "p-arch" })] });
    const origBlob = sb.Blob;
    sb.Blob = class extends origBlob { constructor(parts, o) { super(parts, o); captured = parts; } };
    const archivedIncoming = Object.assign({}, BASE_PICK, { id: "p-fresh-arch", archived: true });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [], [archivedIncoming])), { skipBackup: false });
    const backupDoc = JSON.parse(captured[0]);
    t("im-15: backup snapshot contains the FULL pre-merge state (both buckets)",
      backupDoc.counts.total === 2 && backupDoc.activePicks.length === 1 && backupDoc.archivedPicks.length === 1 && backupDoc.reason === "pre-import backup", backupDoc && JSON.stringify(backupDoc.counts));
    t("im-16: incoming pick flagged archived:true lands in archivedPicks", sb.g_trackerState.archivedPicks.find(p => p.id === "p-fresh-arch") && r.totals.archivedPicks === 2, JSON.stringify(r.totals));
  }

  /* correctedResultStatus guard */
  {
    const bad = Object.assign({}, BASE_PICK, { id: "p-1", bbRepair: { status: "corrected", correctedActualScore: "63-33", correctedResultStatus: "maybe" } });
    const { sb } = makeSandbox({ activePicks: [Object.assign({}, BASE_PICK)], archivedPicks: [] });
    await sb.bbTrackerImportApply(JSON.stringify(doc(null, [bad], [])), { skipBackup: true });
    t("im-17: invalid correctedResultStatus is ignored, score still corrected",
      sb.g_trackerState.activePicks[0].resultStatus === "win" && sb.g_trackerState.activePicks[0].actualScore === "63-33", null);
  }

  /* save failure honesty */
  {
    const { sb, alerts } = makeSandbox({ activePicks: [Object.assign({}, BASE_PICK)], archivedPicks: [] }, { saveFails: true });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [Object.assign({}, BASE_PICK, { id: "p-new" })], [])), { skipBackup: true });
    t("im-18: save failure is reported honestly (ok:false, FAILED TO SAVE)",
      r.ok === false && r.saved === false && /FAILED TO SAVE/.test(alerts[0]), JSON.stringify({ r, alert: alerts[0] }));
  }

  /* cloud import path */
  {
    const { sb, alerts } = makeSandbox({ activePicks: [Object.assign({}, BASE_PICK)], archivedPicks: [] }, { r2Pull: () => Promise.resolve({ ok: false, reason: "no_backup" }) });
    const r = await sb.bbTrackerImportFromCloud({});
    t("im-19: cloud 404 is honest and shows the engine backup key for the agent upload",
      r.ok === false && r.reason === "no_backup" && r.userKey === "engine-user-key-abc123" && /engine backup key/.test(alerts[0]) && /engine-user-key-abc123/.test(alerts[0]), JSON.stringify({ r, alert: alerts[0] }));
  }
  {
    const repairedDoc = doc(null, [Object.assign({}, BASE_PICK, { id: "p-cloud", bbRepair: { status: "corrected", source: "espn", correctedActualScore: "63-33" } })], []);
    const { sb, log } = makeSandbox({ activePicks: [Object.assign({}, BASE_PICK)], archivedPicks: [] }, { r2Pull: () => Promise.resolve({ ok: true, kind: "picks", savedAt: "s", bytes: 10, body: repairedDoc }) });
    const r = await sb.bbTrackerImportFromCloud({ skipBackup: true });
    t("im-20: cloud success pulls the repair file and runs the same merge-only import",
      r.ok !== false && r.report && r.report.added === 1 && sb.g_trackerState.activePicks.length === 2 && log.indexOf("save") !== -1, JSON.stringify({ r, n: sb.g_trackerState.activePicks.length }));
  }
  {
    const { sb, alerts } = makeSandbox({ activePicks: [], archivedPicks: [] }, { r2Pull: null });
    const r = await sb.bbTrackerImportFromCloud({});
    t("im-21: missing R2 sync block is reported honestly", r.ok === false && r.reason === "r2sync_unavailable" && /unavailable/.test(alerts[0]), JSON.stringify(r));
  }

  {
    const repairedDoc = doc(null, [Object.assign({}, BASE_PICK, { id: "p-rec" })], []);
    let recoveryCalls = 0;
    const { sb } = makeSandbox({ activePicks: [Object.assign({}, BASE_PICK)], archivedPicks: [] }, { r2Recovery: () => { recoveryCalls++; return Promise.resolve({ ok: true, kind: "picks", body: repairedDoc }); } });
    const r = await sb.bbTrackerImportFromCloud({ skipBackup: true });
    t("im-22: cloud import prefers the recovery puller (R2 404 -> ingest -> pull)",
      recoveryCalls === 1 && r.ok !== false && r.report.added === 1, JSON.stringify(r));
  }

  /* pickId-keyed rows (the tracker's REAL key — live picks use pickId, not id) */
  {
    const existing = { pickId: "c3482e4d-6d6b-4dde-b636-746ddf7366aa", league: "euroleague", marketKey: "h1_team_b", side: "over", resultStatus: "loss", actualScore: "41-38" };
    const repaired = { pickId: "c3482e4d-6d6b-4dde-b636-746ddf7366aa", league: "euroleague", marketKey: "h1_team_b", side: "over", resultStatus: "loss", actualScore: "41-38", bbRepair: { status: "corrected", source: "espn", espnEventId: 401909302, recordedActualScore: "41-38", correctedActualScore: "44-38" } };
    const { sb, log } = makeSandbox({ activePicks: [], archivedPicks: [existing] });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [], [repaired])), { skipBackup: true });
    const row = sb.g_trackerState.archivedPicks.length ? sb.g_trackerState.archivedPicks[0] : sb.g_trackerState.activePicks[0];
    t("im-23: pickId-keyed existing row is matched and corrected (pickId is the tracker's real key)",
      r.report.updatedCorrected === 1 && r.report.skippedInvalid === 0 && row.actualScore === "44-38" && row.bbRepair.espnEventId === 401909302, JSON.stringify({ r, row }));
    t("im-24: corrected pickId row stays in its original bucket (archived stays archived)", sb.g_trackerState.archivedPicks.length === 1 && sb.g_trackerState.activePicks.length === 0, JSON.stringify({ a: sb.g_trackerState.activePicks.length, ar: sb.g_trackerState.archivedPicks.length }));
  }
  {
    const freshArchived = { pickId: "fresh-arch-pickid", league: "nba", pick: "OVER 220" };
    const { sb } = makeSandbox({ activePicks: [], archivedPicks: [] });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [], [freshArchived])), { skipBackup: true });
    t("im-25: pickId-keyed new pick from the archived array lands in archivedPicks",
      r.report.added === 1 && sb.g_trackerState.archivedPicks.length === 1 && sb.g_trackerState.activePicks.length === 0, JSON.stringify(r));
  }
  {
    const { sb } = makeSandbox({ activePicks: [], archivedPicks: [] });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [{ league: "nba", pick: "OVER 220" }], [])), { skipBackup: true });
    t("im-26: pick with neither pickId nor id is skipped and counted",
      r.report.skippedInvalid === 1 && r.report.added === 0, JSON.stringify(r.report));
  }

  /* slim mode (cloud flow): corrections + one-object summary, NO per-row bloat */
  {
    const existing = { pickId: "c3482e4d", league: "nba", resultStatus: "win", actualScore: "60 - 33" };
    const repaired = { pickId: "c3482e4d", league: "nba", resultStatus: "win", actualScore: "60 - 33", bbRepair: { status: "corrected", source: "espn", recordedActualScore: "60 - 33", correctedActualScore: "63-33" } };
    const unv = { pickId: "unv-1", league: "bbl", bbRepair: { status: "unverified_no_espn_route", source: null } };
    const { sb } = makeSandbox({ activePicks: [existing], archivedPicks: [] });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [repaired, unv], [])), { skipBackup: true, slim: true });
    const row = sb.g_trackerState.activePicks.find(p => p.pickId === "c3482e4d");
    t("im-27: slim mode applies corrections with a tiny marker, no bbRepair bloat, and writes one summary object",
      r.report.updatedCorrected === 1 && row.actualScore === "63-33" && row.bbFixed === "espn" && row.bbRepair === undefined &&
      sb.g_trackerState.bbRepairSummary && sb.g_trackerState.bbRepairSummary.verified === 1 &&
      sb.g_trackerState.bbRepairSummary.unverifiedNoRoute === 1 &&
      sb.g_trackerState.bbRepairSummary.correctionsApplied === 1 &&
      sb.g_trackerState.bbRepairSummary.corrections[0].to === "63-33", JSON.stringify({ r, row, sum: sb.g_trackerState.bbRepairSummary }));
  }
  {
    const existing = { pickId: "c3482e4d", league: "nba", resultStatus: "win", actualScore: "60 - 33" };
    const repaired = { pickId: "c3482e4d", league: "nba", resultStatus: "win", actualScore: "60 - 33", bbRepair: { status: "corrected", source: "espn", correctedActualScore: "63-33" } };
    const { sb, alerts } = makeSandbox({ activePicks: [existing], archivedPicks: [] }, { saveFails: true });
    const r = await sb.bbTrackerImportApply(JSON.stringify(doc(null, [repaired], [])), { skipBackup: true, slim: true });
    t("im-28: failed save rolls the state back in memory and reports FAILED TO SAVE honestly",
      r.ok === false && r.saved === false && sb.g_trackerState.activePicks[0].actualScore === "60 - 33" &&
      sb.g_trackerState.bbRepairSummary === undefined && /FAILED TO SAVE/.test(alerts[0]), JSON.stringify({ r, st: sb.g_trackerState.activePicks[0], alert: alerts[0] }));
  }

  console.log("tracker-import tests: " + passed + " passed, " + failed + " failed");
  if (failed) {
    failures.forEach(f => console.log("FAIL: " + f.name + (f.detail ? "\n  detail: " + f.detail : "")));
    process.exit(1);
  }
})().catch(e => { console.error("suite error", e); process.exit(1); });
