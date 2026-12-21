#!/usr/bin/env node
/* BB-EVIDENCE-JOB-V1 — the 24/7 server-side run of the unified Evidence Engine.

   Runs on a schedule (.github/workflows/evidence-engine.yml), independent of whether the app
   is open. It:
     1. lists every saved learner batch in R2 through the Worker (/learn-sync/v1/batches),
     2. downloads them in pages of 40 (the Worker's per-request cap) and slims them,
     3. runs shared/bb-evidence-engine.js (the SAME file the app inlines) over them,
     4. stores the report through the Worker at /evidence/v1/report (R2: evidence/v1/<user>/),
        where the app's Evidence Centre reads it.

   It advances the live promotion registry (VALIDATED -> CANARY -> CHAMPION, with rollback)
   that every device applies; nothing else here changes a live setting.

   Environment:
     BB_ENGINE_USER   optional secret — overrides the engine user key; without it the key
                      pinned in index.html is used.
     BB_ENGINE_PIN    the PIN secret; the job exchanges it for a Worker token (BB-PIN-LOCK-V3).
     BB_WORKER_URL    optional — defaults to the BB_WORKER_BASE_URL constant in index.html.
     BB_EVIDENCE_OUT  optional — local path for a copy of the report (workflow artifact).
     BB_EVIDENCE_DRY  optional — "1" = READ-ONLY validation run (BB-LEARNER-COMPLETION-V3): reads the saved records and
                      the live registry, runs the complete learner (gates, experiments, promotion and monitoring
                      calculations), prints what it WOULD change, and proves nothing was written: every request other
                      than a read (and the PIN unlock that issues the read token) is refused before it leaves, the
                      registry object read is checked to be unchanged after the run, and the stored registry is
                      read again at the end and compared with the one read at the start.
                      NOTE: BB_EVIDENCE_VERIFY=1 is NOT a dry run: it uploads the report and advances the registry.

   Exit codes: 0 success or "not configured" (missing secret is reported, not failed);
   1 on any fetch/compute/upload failure so the scheduled run shows red. */
"use strict";
const fs = require("fs");
const zlib = require("zlib");
const path = require("path");
const BBEvidence = require(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"));
const { workerLockToken } = require(path.join(__dirname, "worker-lock.js"));
let LOCK_TOKEN = "";

const root = path.join(__dirname, "..");
const PAGE = 40;

function workerBase() {
  if (process.env.BB_WORKER_URL) return String(process.env.BB_WORKER_URL).replace(/\/+$/, "");
  const src = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const m = src.match(/var BB_WORKER_BASE_URL = "([^"]+)"/);
  if (!m) throw new Error("BB_WORKER_BASE_URL not found in index.html");
  return m[1].replace(/\/+$/, "");
}

/* The engine user key every device uses: the tracker key pinned in index.html
   (TRACKER_FIXED_USER_KEY). It ships to every browser, so it is not a secret; the optional
   BB_ENGINE_USER repository secret overrides it. */
function engineUser() {
  if (process.env.BB_ENGINE_USER) return String(process.env.BB_ENGINE_USER).trim();
  try {
    const src = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const m = src.match(/const TRACKER_FIXED_USER_KEY = "([^"]*)"/);
    return m ? m[1].trim() : "";
  } catch (_e) { return ""; }
}

/* The league edge-threshold table the live engine starts from (protected floors). Read from
   index.html so the report can show "current vs evidence" per league × market. */
function leagueThresholdTable() {
  const src = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const start = src.indexOf("const LEAGUE_EDGE_POINT_THRESHOLDS = {");
  if (start < 0) return null;
  let i = src.indexOf("{", start), depth = 0;
  for (let j = i; j < src.length; j++) {
    const c = src[j];
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) { try { return new Function("return " + src.slice(i, j + 1))(); } catch (_e) { return null; } } }
  }
  return null;
}
function thresholdMap(table, rows) {
  const out = {};
  if (!table) return out;
  const col = mk => mk === "ft" ? "ft" : mk === "h1" ? "h1" : mk === "h2" ? "h2" : mk === "team_a" || mk === "team_b" ? "team" : /^h1_team_/.test(mk) ? "h1t" : /^q[1-4]$/.test(mk) ? "q" : /^q1_team_/.test(mk) ? "q1t" : null;
  rows.forEach(r => {
    const k = r.league + "|" + r.market;
    if (k in out) return;
    const c = col(r.market), row = table[r.league] || table.default || {};
    const v = c ? Number(row[c]) : NaN;
    out[k] = Number.isFinite(v) && v > 0 ? v : null;
  });
  return out;
}

async function getJson(url, user) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: Object.assign({ "X-Engine-User": user, Accept: "application/json" }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}) });
    if (res.status === 429 || res.status >= 500) { await new Promise(r => setTimeout(r, 1500 * (attempt + 1))); continue; }
    const body = await res.json().catch(() => null);
    if (!res.ok || !body || body.ok === false) throw new Error("GET " + url.split("?")[0] + " failed: HTTP " + res.status + " " + (body && body.error || ""));
    return body;
  }
  throw new Error("GET " + url.split("?")[0] + " failed after retries");
}

/* BB-EVIDENCE-BASE-V2: the saved base keeps, for each record, when the stored copy it learnt from was written.
   A record is downloaded again exactly when it is new or was written again since (a later result, a repair). */
async function loadBase(base, user) {
  const empty = { batches: {}, up: {}, loaded: false };
  const res = await fetch(base + "/evidence/v1/base", { headers: Object.assign({ "X-Engine-User": user }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}) });
  if (res.status === 404) { console.log("No learnt base saved yet: this run reads every record once and saves it."); return empty; }
  if (!res.ok) throw new Error("reading the learnt base failed: HTTP " + res.status + " (not continuing, so the saved base is never overwritten by a partial one)");
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8"));
  return { batches: j.batches || {}, up: j.up || {}, loaded: true };
}
/* Which listed records must be downloaded: new ones, ones written again since the base read them, and any whose write
   time is unknown (a base saved before V2, or a listing without times): those are re-read rather than trusted. */
/* BB-LEARNER-REPAIR-V2: what the worker answered for the stored registry.
   - no registry yet (promotions: null)       -> a first run may create one (base "none")
   - a structurally valid v1/v2 registry      -> advanced; its updatedAtMs is the compare-and-swap base
   - anything else (corrupt, unknown version) -> NOT advanced and NOT overwritten (promotions undefined) */
function readRegistry(pr) {
  if (!pr || pr.ok !== true) return { promotions: undefined, registryBase: null, registryProblem: "answer malformed" };
  if (pr.promotions == null) return { promotions: null, registryBase: null, registryProblem: null };
  const chk = BBEvidence.validateRegistry(pr.promotions);
  if (!chk.ok) return { promotions: undefined, registryBase: null, registryProblem: "failed validation (" + chk.errors.slice(0, 3).join("; ") + ")" };
  const up = Number(pr.promotions.updatedAtMs);
  return { promotions: pr.promotions, registryBase: up > 0 ? String(Math.floor(up)) : "none", registryProblem: null };
}
function needsDownload(ids, listUp, saved) {
  /* BB-EVIDENCE-POOLED-V1: a copy saved in an older slim shape (before markets kept baseThreshold) is re-read once */
  return ids.filter(id => !saved.batches[id] || saved.batches[id].slimV !== BBEvidence.SLIM_VERSION || !(saved.up[id] > 0) || !(listUp[id] > 0) || listUp[id] !== saved.up[id]);
}
/* The records in the order the engine has always read them (by id, the storage listing order). */
function ordered(batches) { return Object.keys(batches).sort().map(id => batches[id]); }
/* BB-LEARNER-COMPLETION-V3: in a dry run no request may write. Only GET (and the PIN unlock, which issues a read token and
   writes nothing the learner owns) may leave; anything else throws before it is sent. */
const realFetch = globalThis.fetch;
const sent = [];
function guardedFetch(url, init) {
  const DRY = process.env.BB_EVIDENCE_DRY === "1";
  const method = String(init && init.method || "GET").toUpperCase(), u = String(url);
  if (DRY && method !== "GET" && !/\/lock\/v1\/unlock$/.test(u)) throw new Error("dry run: refused to send " + method + " " + u.replace(/\?.*$/, ""));
  sent.push(method + " " + u.replace(/^https?:\/\/[^/]+/, "").replace(/\?.*$/, ""));
  return realFetch(url, init);
}
/* What a dry run reports: the full learner's decisions, without acting on any of them. */
function dryRunSummary(report, promotionsIn, rows) {
  const out = { engine: report.engine, records: report.source && report.source.batchesUsed, coverage: report.coverage.totals, experiments: report.summary, validated: [], promising: [], wouldChange: report.promotionChanges || [], live: [], windows: {}, pooling: { used: 0, notUsed: 0 } };
  report.experiments.forEach(e => {
    if (e.status === "VALIDATED") out.validated.push({ id: e.experimentId, scope: e.scope, kind: e.kind, events: e.events, candidate: e.candidate || e.chosenThreshold || e.chosenW, note: e.promotionNote || null });
    if (e.status === "PROMISING") out.promising.push({ scope: e.scope, kind: e.kind, events: e.events, why: (e.reasons || []).slice(-1)[0] });
    if (e.windowEvidence) { out.windows.last10Events = (out.windows.last10Events || 0) + e.windowEvidence.last10Events; out.windows.last5OnlyEvents = (out.windows.last5OnlyEvents || 0) + e.windowEvidence.last5OnlyEvents; }
    if (e.kind === "projection" && e.candidateCfg) out.windows[e.scope] = "Last-" + e.candidateCfg.window;
    if (e.pooling && e.pooling.used) out.pooling.used++; else if (e.pooling) out.pooling.notUsed++;
    if (e.pooling && e.pooling.used === false) {
      const why = e.pooling.reason || ("parent " + (e.pooling.parentEvents || 0) + " games < " + BBEvidence.POOLING.minParentEvents + " from " + (e.pooling.parentLeagues || 0) + " compatible leagues");
      (out.pooling.notUsedWhy || (out.pooling.notUsedWhy = [])).push(e.scope + " " + e.kind + ": " + why);
      Object.keys(e.pooling.excludedLeagues || {}).forEach(lg => { const r = String(e.pooling.excludedLeagues[lg]).replace(/\(.*\)/, "").trim(); out.pooling.exclusions = out.pooling.exclusions || {}; out.pooling.exclusions[r] = (out.pooling.exclusions[r] || 0) + 1; });
    }
  });
  const reg = report.promotions;
  if (reg) Object.keys(reg.entries).forEach(k => {
    const e = reg.entries[k];
    if (e.challenger || e.champion) out.live.push({ key: k, state: e.state, champion: e.champion ? { version: e.champion.version, setting: e.champion.cfg || e.champion.value } : null,
      challenger: e.challenger ? { version: e.challenger.version, setting: e.challenger.cfg || e.challenger.value, monitor: e.challenger.monitor && { verdict: e.challenger.monitor.verdict, n: e.challenger.monitor.n, mean: e.challenger.monitor.mean, harm: e.challenger.monitor.harm, looksUsed: e.challenger.monitor.looksUsed } } : null,
      championMonitor: e.championMonitor ? { verdict: e.championMonitor.verdict, n: e.championMonitor.n, harm: e.championMonitor.harm } : null });
  });
  out.registryEntriesIn = promotionsIn && promotionsIn.entries ? Object.keys(promotionsIn.entries).length : 0;
  return out;
}
async function main() {
  const DRY = process.env.BB_EVIDENCE_DRY === "1";
  globalThis.fetch = guardedFetch; /* every request of this job goes through the dry-run guard */
  const user = engineUser();
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(user)) {
    console.log("Evidence job not configured: no engine user key (TRACKER_FIXED_USER_KEY in index.html is empty and no BB_ENGINE_USER secret is set). Nothing was run.");
    return 0;
  }
  const base = workerBase();
  const lockTok = await workerLockToken(base);
  LOCK_TOKEN = lockTok ? lockTok.token : "";
  const list = await getJson(base + "/learn-sync/v1/batches?list=1&meta=1", user);
  const ids = Array.isArray(list.ids) ? list.ids : [];
  const listUp = list.up && typeof list.up === "object" ? list.up : {};
  console.log("Saved learner batches listed: " + ids.length + (list.truncated ? " (listing truncated by the Worker cap)" : ""));
  /* Everything already learnt from is kept in one saved file. A record the owner deleted (tombstone) leaves it too. */
  const saved = await loadBase(base, user);
  const tombs = new Set(Array.isArray(list.tombs) ? list.tombs.map(String) : []);
  let dropped = 0;
  Object.keys(saved.batches).forEach(id => { if (tombs.has(id)) { delete saved.batches[id]; delete saved.up[id]; dropped++; } });
  const want = needsDownload(ids, listUp, saved);
  console.log("Learnt base: " + Object.keys(saved.batches).length + " records saved earlier" + (dropped ? ", " + dropped + " deleted by the owner removed" : "") + "; downloading " + want.length + " new or changed.");
  let fetched = 0;
  const fetchSlim = async (list_, onSlim) => {
    for (let i = 0; i < list_.length; i += PAGE) {
      const page = list_.slice(i, i + PAGE);
      const body = await getJson(base + "/learn-sync/v1/batches?ids=" + page.map(encodeURIComponent).join(","), user);
      (body.rows || []).forEach(r => { const b = r && r.batch ? r.batch : r; const s = BBEvidence.slimBatch(b); if (s && s.id) onSlim(s); });
    }
  };
  await fetchSlim(want, s => { saved.batches[s.id] = s; if (listUp[s.id] > 0) saved.up[s.id] = listUp[s.id]; else delete saved.up[s.id]; fetched++; });
  const slim = ordered(saved.batches);
  console.log("Batches downloaded this run: " + fetched + " · learning from " + slim.length + " records in total (" + (slim.length - ids.length > 0 ? (slim.length - ids.length) + " kept only in the base" : "all still stored") + ")");
  /* BB_EVIDENCE_VERIFY=1: proof that learning from the saved base gives exactly what learning from a fresh full download
     gives. Every listed record is downloaded again and compared, then the engine runs on both and the reports compared. */
  if (process.env.BB_EVIDENCE_VERIFY === "1") {
    const fresh = {};
    await fetchSlim(ids, s => { fresh[s.id] = s; });
    let same = 0, differ = 0, missingInBase = 0; const ex = [];
    Object.keys(fresh).forEach(id => {
      if (!saved.batches[id]) { missingInBase++; return; }
      if (JSON.stringify(saved.batches[id]) === JSON.stringify(fresh[id])) same++; else { differ++; if (ex.length < 5) ex.push(id); }
    });
    console.log("VERIFY records: " + same + " identical, " + differ + " different" + (ex.length ? " (e.g. " + ex.join(", ") + ")" : "") + ", " + missingInBase + " missing from the base");
    const nowMs = Date.now(), thr = thresholdMap(leagueThresholdTable(), BBEvidence.flatten(ordered(fresh)));
    const strip = r => { const c = JSON.parse(JSON.stringify(r)); delete c.generatedAtMs; delete c.runtimeMs; delete c.source; return JSON.stringify(c); };
    const onlyListed = {}; Object.keys(fresh).forEach(id => { if (saved.batches[id]) onlyListed[id] = saved.batches[id]; });
    const a = strip(BBEvidence.runAll(ordered(fresh), { currentThreshold: thr, promotions: null, advancePromotions: false, nowMs }));
    const b = strip(BBEvidence.runAll(ordered(onlyListed), { currentThreshold: thr, promotions: null, advancePromotions: false, nowMs }));
    console.log("VERIFY report from the saved base vs a fresh full download: " + (a === b ? "IDENTICAL" : "DIFFERENT") + " (" + a.length + " vs " + b.length + " bytes)");
    if (differ || missingInBase || a !== b) throw new Error("verification failed: the saved base does not match a fresh download; the base is not saved this run");
  }
  const rows = BBEvidence.flatten(slim);
  /* BB-EVIDENCE-PROMOTION-V1: continue the live promotion state machine from where the last
     run left it (CANARY monitoring, CHAMPION monitoring, rollbacks). */
  let promotions = null, registryBase = null, registryProblem = null;
  try {
    const pr = await getJson(base + "/evidence/v1/promotions", user);
    ({ promotions, registryBase, registryProblem } = readRegistry(pr));
  } catch (e) {
    registryProblem = "unavailable (" + (e && e.message || e) + ")";
    promotions = undefined;
  }
  if (registryProblem) console.log("Promotion registry " + registryProblem + "; live promotions will NOT be advanced and the stored registry is left exactly as it is.");
  const regBefore = JSON.stringify(promotions === undefined ? null : promotions);
  const report = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined });
  if (JSON.stringify(promotions === undefined ? null : promotions) !== regBefore) throw new Error("the learner mutated the registry object it was given; nothing is stored");
  report.source = { runner: "github-actions/evidence-job", commit: process.env.GITHUB_SHA || null, batchesListed: ids.length, batchesUsed: slim.length, downloadedThisRun: fetched, fromSavedBase: slim.length - fetched, listingTruncated: !!list.truncated, registryBase: registryBase, registryProblem: registryProblem };
  let text = JSON.stringify(report);
  const c = report.coverage.totals;
  console.log("Coverage: " + c.rows + " market rows, " + c.uniqueEvents + " unique games, " + c.settledEvents + " settled games, " + c.verifiedSettledEvents + " fully VERIFIED settled games.");
  console.log("Experiments: " + JSON.stringify(report.summary.byStatus));
  if (report.reconstructedInputs) console.log("Rebuilt (reconstructed) games in R2: " + JSON.stringify(report.reconstructedInputs));
  const rv = b => b && (b.reconstructionVersion || (b.reconstruction && b.reconstruction.version)) || "";
  const v3 = slim.filter(b => b && b.reconstructed === true && rv(b) === "BB-L10-RECONSTRUCT-V4").length;
  console.log("Rebuilt records usable (V4, regulation-only, windows cut in milliseconds): " + v3 + " · older rebuilds ignored (V1-V3): " + slim.filter(b => b && b.reconstructed === true && rv(b) !== "BB-L10-RECONSTRUCT-V4").length);
  const live = report.promotions ? Object.values(report.promotions.entries).filter(e => e.state === "CANARY" || e.state === "CHAMPION") : [];
  console.log("Live promotions: " + live.length + (live.length ? " (" + live.map(e => e.key + "=" + e.state).join(", ") + ")" : ""));
  (report.promotionChanges || []).forEach(c => console.log("Promotion change: " + c.key + " " + c.from + " -> " + c.to + ": " + c.why));
  console.log("Report size: " + text.length + " bytes; compute " + report.runtimeMs + " ms");
  if (process.env.BB_EVIDENCE_OUT) fs.writeFileSync(process.env.BB_EVIDENCE_OUT, JSON.stringify(report, null, 2));
  if (DRY) {
    const sum = dryRunSummary(report, promotions, rows);
    /* the same evidence twice: the learner must give the same decisions (no hidden state, no new look spent) */
    const again = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined, nowMs: report.generatedAtMs });
    const strip = r => { const c = JSON.parse(JSON.stringify(r)); delete c.generatedAtMs; delete c.runtimeMs; delete c.source; if (c.promotions) delete c.promotions.updatedAtMs; return JSON.stringify(c); };
    const first = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined, nowMs: report.generatedAtMs });
    sum.deterministic = strip(first) === strip(again);
    let after = null;
    try { after = (await getJson(base + "/evidence/v1/promotions", user)).promotions; } catch (e) { after = { error: String(e && e.message || e) }; }
    sum.storedRegistryUnchanged = JSON.stringify(after) === regBefore;
    sum.requestsSent = sent.reduce((a, x) => { a[x] = (a[x] || 0) + 1; return a; }, {});
    sum.writesSent = sent.filter(x => !/^GET /.test(x) && !/\/lock\/v1\/unlock$/.test(x)).length;
    console.log("DRY RUN SUMMARY " + JSON.stringify(sum));
    console.log("Dry run: nothing was written (writes sent: " + sum.writesSent + "; stored registry unchanged: " + sum.storedRegistryUnchanged + "; same evidence gives the same decisions: " + sum.deterministic + ").");
    if (sum.writesSent !== 0 || !sum.storedRegistryUnchanged || !sum.deterministic) throw new Error("dry-run validation failed");
    return 0;
  }
  /* BB-LEARNER-REPAIR-V2: compare-and-swap on the registry this run read; a registry this run must not touch is not sent */
  if (promotions === undefined) { const r2 = JSON.parse(text); r2.promotions = null; text = JSON.stringify(r2); }
  const res = await fetch(base + "/evidence/v1/report", { method: "POST", headers: Object.assign({ "X-Engine-User": user, "Content-Type": "application/json", "X-Registry-Base": registryBase == null ? "none" : registryBase }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}), body: text });
  const out = await res.json().catch(() => null);
  if (!res.ok || !out || out.ok !== true) throw new Error("upload failed: HTTP " + res.status + " " + (out && out.error || ""));
  console.log("Report stored in R2 (" + out.bytes + " bytes, history " + out.historyKey + ").");
  if (fetched || dropped || !saved.loaded) {
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ v: 2, savedAt: Date.now(), engine: report.engine || null, batches: saved.batches, up: saved.up })));
    const br = await fetch(base + "/evidence/v1/base", { method: "POST", headers: Object.assign({ "X-Engine-User": user, "Content-Type": "application/gzip" }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}), body: gz });
    const bo = await br.json().catch(() => null);
    if (!br.ok || !bo || bo.ok !== true) throw new Error("saving the learnt base failed: HTTP " + br.status + " " + (bo && bo.error || ""));
    console.log("Learnt base saved (" + slim.length + " records, " + (gz.length / 1e6).toFixed(1) + " MB compressed).");
  } else console.log("Learnt base unchanged: nothing new to save.");
  return 0;
}

if (require.main === module) {
  main().then(code => process.exit(code || 0)).catch(e => { console.error("Evidence job failed: " + (e && e.message || e)); process.exit(1); });
}
module.exports = { thresholdMap, leagueThresholdTable, engineUser, needsDownload, ordered, readRegistry, dryRunSummary, guardedFetch };
