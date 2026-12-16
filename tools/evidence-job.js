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
  const slim = [];
  for (let i = 0; i < ids.length; i += PAGE) {
    const page = ids.slice(i, i + PAGE);
    const body = await getJson(base + "/learn-sync/v1/batches?ids=" + page.map(encodeURIComponent).join(","), user);
    (body.rows || []).forEach(r => {
      const b = r && r.batch ? r.batch : r;
      const s = BBEvidence.slimBatch(b);
      if (s) slim.push(s);
    });
  }
  console.log("Batches downloaded and slimmed: " + slim.length);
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
  report.source = { runner: "github-actions/evidence-job", batchesListed: ids.length, batchesUsed: slim.length, listingTruncated: !!list.truncated };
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
  return 0;
}

if (require.main === module) {
  main().then(code => process.exit(code || 0)).catch(e => { console.error("Evidence job failed: " + (e && e.message || e)); process.exit(1); });
}
module.exports = { thresholdMap, leagueThresholdTable, engineUser };
