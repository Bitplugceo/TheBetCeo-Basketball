#!/usr/bin/env node
/* Tracker export suite — extracts the EXACT shipped BB-TRACKER-EXPORT-V1 block
   from index.html and verifies the "download all saved picks" option:
   full-fidelity snapshot (no field trimming), correct counts, real file download
   via Blob+anchor, honest empty state, honest failure reporting.
   Run: node tests/run-tracker-export-tests.js */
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
const block = extract("/* === BB-TRACKER-EXPORT-V1 BEGIN === */", "/* === BB-TRACKER-EXPORT-V1 END === */");

let passed = 0, failed = 0;
const failures = [];
function t(name, cond, detail) {
  if (cond) passed++;
  else { failed++; failures.push({ name, detail: detail === undefined ? null : detail }); }
}

/* shipped-UI checks */
t("ex-0a: the tracker JSON export button is permanently removed from the header (owner directive), while the export implementation stays shipped",
  !html.includes('id="trackerExportBtn"') && !html.includes('bbTrackerExportAll();\n') && html.includes("function bbTrackerExportAll"), null);
t("ex-0b: the block performs no network access and names no production store keys",
  block.indexOf("fetch(") === -1 && block.indexOf("XMLHttpRequest") === -1 &&
  block.indexOf("localStorage") === -1 &&
  block.indexOf("BB_TEAM_RESULTS_V1") === -1 && block.indexOf("BB_AUTOPARLAY_V1") === -1 &&
  block.indexOf("BB_QX_STORE_V1") === -1, null);

function makeSandbox(state, opts) {
  opts = opts || {};
  const clicks = [];
  const created = [];
  const alerts = [];
  const btns = {};
  if (opts.button) btns.trackerExportBtn = { textContent: "⬇️" };
  const sb = {
    console: { warn() {}, log() {} },
    Date, JSON, Math, Object, Array, Number, String, RegExp, Error, Promise, isFinite, parseInt, parseFloat,
    setTimeout: (fn, ms) => { if (ms === 2000) (sb.__flashRestore = sb.__flashRestore || []).push(fn); return 0; },
    clearTimeout: () => {},
    document: {
      getElementById: id => btns[id] || null,
      createElement: tag => {
        const el = { tag, href: null, download: null };
        created.push(el);
        el.click = () => clicks.push(el);
        return el;
      },
      body: { appendChild() {}, removeChild() {} }
    },
    Blob: class {
      constructor(parts, o) { if (opts.blobThrows) throw new Error("Blob quota exceeded (test)"); this.parts = parts; this.type = o && o.type; }
    },
    URL: {
      createObjectURL: () => "blob:mock",
      revokeObjectURL: () => {}
    },
    alert: msg => alerts.push(String(msg)),
    g_trackerState: state
  };
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(block, sb, { filename: "tracker-export" });
  return { sb, clicks, created, alerts, btns };
}

const PICK = {
  id: "p-1", league: "nba", homeTeam: "Alpha", awayTeam: "Beta",
  marketKey: "ft_total", side: "over", line: 221.5, pick: "OVER 221.5",
  grade: "A", winProbability: 0.62, resultStatus: "win", settledAt: "2026-12-10T22:00:00.000Z",
  closingLine: 222, notes: "manual note", inner: { nested: { a: 1 } }
};

/* ex-1: full-fidelity snapshot — every field of every pick survives verbatim */
{
  const st = { activePicks: [PICK], archivedPicks: [{ ...PICK, id: "p-2", resultStatus: "loss" }], stats: { total: 2, wins: 1 }, deletedSignatures: ["sig-x"] };
  const { sb } = makeSandbox(st);
  const snap = sb.bbTrackerExportBuildSnapshot(st);
  t("ex-1: the export snapshot carries active + archived picks FULL-FIDELITY (every field verbatim, nothing trimmed)",
    snap.schema === "bb-tracker-export-v1" && snap.counts.activePicks === 1 && snap.counts.archivedPicks === 1 &&
    snap.counts.total === 2 && JSON.stringify(snap.activePicks[0]) === JSON.stringify(PICK) &&
    snap.archivedPicks[0].resultStatus === "loss" && snap.archivedPicks[0].inner.nested.a === 1 &&
    snap.stats.total === 2 && snap.deletedSignatures[0] === "sig-x" && !!snap.exportedAt,
    snap.counts);
}

/* ex-2: happy path downloads a real file whose JSON contains the full picks */
{
  const st = { activePicks: [PICK], archivedPicks: [], stats: { total: 1 } };
  const { sb, clicks, created, alerts } = makeSandbox(st, { button: true });
  const res = sb.bbTrackerExportAll();
  const clicked = clicks[0];
  t("ex-2: tapping export downloads a file (anchor click with .json download name) and confirms the counts",
    res && res.ok === true && clicks.length === 1 && clicked && clicked.download &&
    /^betceo-picks-\d{8}-\d{4}\.json$/.test(clicked.download) &&
    alerts.length === 1 && alerts[0].indexOf("1 active + 0 archived") !== -1 &&
    alerts[0].indexOf("full market data") !== -1,
    { res, clicks: clicks.length, download: clicked && clicked.download, alerts });
}

/* ex-3: the downloaded Blob body is the snapshot JSON including pick fields */
{
  const st = { activePicks: [PICK], archivedPicks: [], stats: { total: 1 } };
  const captured = [];
  const { sb, clicks } = makeSandbox(st, { button: true });
  const RealBlob = sb.Blob;
  sb.Blob = class extends RealBlob {
    constructor(parts, o) { super(parts, o); captured.push({ parts, o }); }
  };
  const res = sb.bbTrackerExportAll();
  const text = captured[0] && captured[0].parts && captured[0].parts[0];
  let parsed = null;
  try { parsed = JSON.parse(text); } catch (e) {}
  t("ex-3: the exported file body parses as the export schema and contains the full pick (market, line, pick, grade, settlement)",
    res.ok === true && parsed && parsed.schema === "bb-tracker-export-v1" &&
    parsed.activePicks[0].marketKey === "ft_total" && parsed.activePicks[0].line === 221.5 &&
    parsed.activePicks[0].pick === "OVER 221.5" && parsed.activePicks[0].grade === "A" &&
    parsed.activePicks[0].resultStatus === "win" && parsed.activePicks[0].settledAt === "2026-12-10T22:00:00.000Z",
    parsed && parsed.counts);
}

/* ex-4: empty tracker — honest "nothing to export", no file written */
{
  const st = { activePicks: [], archivedPicks: [] };
  const { sb, clicks, alerts } = makeSandbox(st, { button: true });
  const res = sb.bbTrackerExportAll();
  t("ex-4: an empty tracker reports 'No saved picks to export yet.' and writes NO file",
    res && res.ok === false && res.reason === "empty" && clicks.length === 0 &&
    alerts.length === 1 && /No saved picks to export/.test(alerts[0]), { res, alerts });
}

/* ex-5: download failure is reported honestly, never as success */
{
  const st = { activePicks: [PICK], archivedPicks: [] };
  const { sb, clicks, alerts, btns } = makeSandbox(st, { button: true, blobThrows: true });
  const res = sb.bbTrackerExportAll();
  t("ex-5: a Blob/download failure reports 'Export failed: <real error>' and never a success alert",
    res && res.ok === false && String(res.reason).indexOf("Blob quota exceeded") !== -1 &&
    clicks.length === 0 && alerts.length === 1 && /^Export failed: Blob quota exceeded/.test(alerts[0]) &&
    btns.trackerExportBtn.textContent === "❌",
    { res, alerts, btn: btns.trackerExportBtn && btns.trackerExportBtn.textContent });
}

/* ex-6: missing/undefined tracker state exports nothing rather than crashing */
{
  const { sb, clicks, alerts } = makeSandbox(undefined, { button: true });
  const res = sb.bbTrackerExportAll();
  t("ex-6: an unavailable tracker state is an honest empty export, not a crash",
    res && res.ok === false && res.reason === "empty" && clicks.length === 0, { res });
}

console.log("==============================================================");
console.log("TRACKER EXPORT TEST SUITE — shipped block extracted from index.html");
console.log("==============================================================");
console.log("PASSED: " + passed);
console.log("FAILED: " + failed);
if (failed > 0) {
  failures.forEach(f => console.log("  FAIL: " + f.name + (f.detail !== null ? " :: " + JSON.stringify(f.detail) : "")));
  process.exit(1);
}
console.log("ALL TESTS PASSED");
