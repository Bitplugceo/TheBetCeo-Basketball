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
     BB_EVIDENCE_DRY  optional — "1" computes the report without uploading it.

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

/* A record stops changing once every market in it has a result, or 7 days after its game. */
function isFinal(s, now) {
  const ms = Array.isArray(s.markets) ? s.markets : [];
  const settled = m => m && (m.actualValue != null || /^(WIN|LOSS|PUSH|VOID)$/i.test(String(m.result || "")));
  const done = ms.length > 0 && ms.every(settled);
  const t = Number(s.eventDateMs) || Number(s.capturedAtMs) || 0;
  return done || (t > 0 && now - t > 7 * 86400e3);
}
async function loadBase(base, user) {
  const empty = { batches: {}, final: {}, loaded: false };
  const res = await fetch(base + "/evidence/v1/base", { headers: Object.assign({ "X-Engine-User": user }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}) });
  if (res.status === 404) { console.log("No learnt base saved yet: this run reads every record once and saves it."); return empty; }
  if (!res.ok) throw new Error("reading the learnt base failed: HTTP " + res.status + " (not continuing, so the saved base is never overwritten by a partial one)");
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8"));
  return { batches: j.batches || {}, final: j.final || {}, loaded: true };
}
async function main() {
  const user = engineUser();
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(user)) {
    console.log("Evidence job not configured: no engine user key (TRACKER_FIXED_USER_KEY in index.html is empty and no BB_ENGINE_USER secret is set). Nothing was run.");
    return 0;
  }
  const base = workerBase();
  const lockTok = await workerLockToken(base);
  LOCK_TOKEN = lockTok ? lockTok.token : "";
  const list = await getJson(base + "/learn-sync/v1/batches?list=1", user);
  const ids = Array.isArray(list.ids) ? list.ids : [];
  console.log("Saved learner batches listed: " + ids.length + (list.truncated ? " (listing truncated by the Worker cap)" : ""));
  /* BB-EVIDENCE-BASE-V1: everything already learnt from is kept in one saved file; only records that are new or not
     settled yet are downloaded. A record the owner deleted (tombstone) leaves the base too. */
  const saved = await loadBase(base, user);
  const tombs = new Set(Array.isArray(list.tombs) ? list.tombs.map(String) : []);
  let dropped = 0;
  Object.keys(saved.batches).forEach(id => { if (tombs.has(id)) { delete saved.batches[id]; delete saved.final[id]; dropped++; } });
  const want = ids.filter(id => !saved.final[id]);
  console.log("Learnt base: " + Object.keys(saved.batches).length + " records saved earlier (" + Object.keys(saved.final).length + " settled for good)" + (dropped ? ", " + dropped + " deleted by the owner removed" : "") + "; downloading " + want.length + " new or unsettled.");
  let fetched = 0;
  for (let i = 0; i < want.length; i += PAGE) {
    const page = want.slice(i, i + PAGE);
    const body = await getJson(base + "/learn-sync/v1/batches?ids=" + page.map(encodeURIComponent).join(","), user);
    (body.rows || []).forEach(r => {
      const b = r && r.batch ? r.batch : r;
      const s = BBEvidence.slimBatch(b);
      if (!s || !s.id) return;
      saved.batches[s.id] = s; fetched++;
      if (isFinal(s, Date.now())) saved.final[s.id] = 1;
    });
  }
  const slim = Object.values(saved.batches);
  console.log("Batches downloaded this run: " + fetched + " · learning from " + slim.length + " records in total");
  const rows = BBEvidence.flatten(slim);
  /* BB-EVIDENCE-PROMOTION-V1: continue the live promotion state machine from where the last
     run left it (CANARY monitoring, CHAMPION monitoring, rollbacks). */
  let promotions = null;
  try {
    const pr = await getJson(base + "/evidence/v1/promotions", user);
    promotions = pr && pr.promotions && pr.promotions.entries ? pr.promotions : null;
  } catch (e) {
    console.log("Promotion registry unavailable (" + (e && e.message || e) + "); live promotions will NOT be advanced this run.");
    promotions = undefined;
  }
  const report = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined });
  report.source = { runner: "github-actions/evidence-job", batchesListed: ids.length, batchesUsed: slim.length, downloadedThisRun: fetched, fromSavedBase: slim.length - fetched, listingTruncated: !!list.truncated };
  const text = JSON.stringify(report);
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
  if (process.env.BB_EVIDENCE_DRY === "1") { console.log("Dry run: report not uploaded."); return 0; }
  const res = await fetch(base + "/evidence/v1/report", { method: "POST", headers: Object.assign({ "X-Engine-User": user, "Content-Type": "application/json" }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}), body: text });
  const out = await res.json().catch(() => null);
  if (!res.ok || !out || out.ok !== true) throw new Error("upload failed: HTTP " + res.status + " " + (out && out.error || ""));
  console.log("Report stored in R2 (" + out.bytes + " bytes, history " + out.historyKey + ").");
  if (fetched || dropped || !saved.loaded) {
    const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ v: 1, savedAt: Date.now(), engine: report.engine || null, batches: saved.batches, final: saved.final })));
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
module.exports = { thresholdMap, leagueThresholdTable, engineUser, isFinal };
