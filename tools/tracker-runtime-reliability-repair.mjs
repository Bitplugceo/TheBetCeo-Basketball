import fs from "node:fs";

const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-TRACKER-RUNTIME-RELIABILITY-V1";
if (page.includes(marker)) {
  console.log("Tracker runtime reliability repair already applied.");
  process.exit(0);
}

function replaceExactly(oldText, newText, label) {
  const count = page.split(oldText).length - 1;
  if (count !== 1) throw new Error(label + ": expected exactly one occurrence, found " + count);
  page = page.replace(oldText, newText);
}
function replaceSpan(startText, endText, replacement, label) {
  const start = page.indexOf(startText);
  const end = start < 0 ? -1 : page.indexOf(endText, start);
  if (start < 0 || end < 0 || end <= start) throw new Error(label + ": source span not found");
  page = page.slice(0, start) + replacement + page.slice(end);
}

/* A. The raid shares the current hydration instead of forcing a second concurrent full download.
   Tracker v3 can have multiple changed chunks; the read stage is allowed a realistic 90-second
   ceiling. A real failure remains visible, and the save hold still waits for every write task. */
replaceExactly(
  'await runStage("pull latest server state", async () => {\nif (typeof hydrateTrackedPicks === "function") await hydrateTrackedPicks(true);\n}, 2e4);',
  'await runStage("pull latest server state", async () => {\nif (typeof hydrateTrackedPicks === "function") await hydrateTrackedPicks(false);\n}, 9e4);',
  "raid server-state hydration"
);

/* B. Download changed tracker chunks with bounded concurrency. Keep strict per-bundle shape
   validation and only return a complete set; one failed bundle rejects the whole hydrate. */
const chunkStart = "async function bbTk3FetchChunks(ids, manifest) {";
const chunkEnd = "\nvar bbTk3Serial = Promise.resolve();";
const chunkFn = [
  "async function bbTk3FetchChunks(ids, manifest) {",
  "const got = {};",
  "const bundles = bbTk3Budget(ids, id => manifest.chunks[id] && manifest.chunks[id].b || 1, BB_TK3_BUNDLE_BYTES);",
  "const maxConcurrent = Math.min(3, bundles.length);",
  "let nextBundle = 0, firstError = null;",
  "const workers = Array.from({ length: maxConcurrent }, async () => {",
  "while (!firstError) {",
  "const index = nextBundle++;",
  "if (index >= bundles.length) return;",
  "const b = bundles[index];",
  "try {",
  "g_bbTk3Stats.chunkRequests++;",
  "const result = await fetchTrackerJson(BB_TK3_BASE + \"/chunks?ids=\" + encodeURIComponent(b.join(\",\")), {",
  "method: \"GET\",",
  "mode: \"cors\",",
  "credentials: \"omit\",",
  "cache: \"no-store\",",
  "headers: getTrackerHeaders(false)",
  "});",
  "if (!result.res.ok || !result.data || !result.data.chunks) throw new Error(\"chunk download failed (HTTP \" + result.res.status + \")\");",
  "b.forEach(id => {",
  "if (!Array.isArray(result.data.chunks[id])) throw new Error(\"tracker chunk missing from response: \" + id);",
  "got[id] = result.data.chunks[id];",
  "});",
  "g_bbTk3Stats.chunkIdsFetched += b.length;",
  "} catch (e) {",
  "if (!firstError) firstError = e;",
  "return;",
  "}",
  "}",
  "});",
  "await Promise.all(workers);",
  "if (firstError) throw firstError;",
  "return got;",
  "}"
].join("\n");
replaceSpan(chunkStart, chunkEnd, chunkFn, "bounded tracker chunk download");

/* C. A tracker network blip is retried by the existing durable retry scheduler. Do not raise
   an engine warning for the first two consecutive transient failures; after that, surface it
   once and continue retrying. A successful upload resets the failure count in existing code. */
replaceExactly(
  'bbSetTrackerSyncError(isNetworkError ? bbTrackerSyncErrorLabel(err) : "upload failed: " + String(err?.message || err).slice(0, 80));\nif (isNetworkError) bbScheduleSyncRetry();',
  'if (isNetworkError) {\nbbScheduleSyncRetry();\nif (g_trackerSaveFailureCount >= 3) bbSetTrackerSyncError(bbTrackerSyncErrorLabel(err));\nelse trackerDebug("transient tracker network failure — local state preserved and retry scheduled", { consecutiveFailures: g_trackerSaveFailureCount, error: String(err?.message || err).slice(0, 100) });\n} else bbSetTrackerSyncError("upload failed: " + String(err?.message || err).slice(0, 80));',
  "tracker transient failure handling"
);

/* D. The archive record endpoint is immutable. An HTTP 200 that contains no valid JSON,
   no success flag, or the wrong record identity is NOT a successful read-back. These cases
   are retried with cache bypass; checksum and exact-id checks remain mandatory. */
const pullStart = "async function bbArchivePull(sub) {";
const pullEnd = "\n/* The one envelope writer";
const pullFn = [
  "async function bbArchivePull(sub) {",
  "  const user = bbArchiveUser();",
  '  if (!user) return { ok: false, reason: "no_user" };',
  '  if (sub === "status") {',
  '    const _memo = window.__bbArchivePullMemo && window.__bbArchivePullMemo["status|" + user];',
  "    if (_memo && Date.now() - _memo.at < 60000) return _memo.val;",
  "  }",
  '  const parts = String(sub || "").split("/");',
  '  const recordRead = parts[0] === "records";',
  '  const exactRecordRead = recordRead && parts.length === 3;',
  "  const expectedKind = exactRecordRead ? parts[1] : null;",
  "  const expectedRecordId = exactRecordRead ? parts[2] : null;",
  '  let lastError = "", lastDiagnostic = null, lastStatus = null;',
  "  for (let attempt = 0; attempt < 4; attempt++) {",
  "    try {",
  "      const requestUrl = bbArchiveUrl(sub) + (String(bbArchiveUrl(sub)).indexOf(\"?\") >= 0 ? \"&\" : \"?\") + \"_bbRead=\" + Date.now() + \"-\" + attempt;",
  '      const res = await bbArchiveFetch(requestUrl, { method: "GET", cache: "no-store", headers: { "X-Engine-User": user, "Cache-Control": "no-cache" } }, 20000);',
  "      lastStatus = res.status;",
  "      const responseText = await res.text();",
  "      let data = null, parseFailed = false;",
  "      try { data = responseText ? JSON.parse(responseText) : null; } catch (_parseError) { parseFailed = true; }",
  "      const responseKeys = data && typeof data === \"object\" ? Object.keys(data).slice(0, 12) : [];",
  "      lastDiagnostic = { contentType: res.headers.get(\"content-type\") || \"\", bytes: responseText.length, keys: responseKeys };",
  "      const validRecord = !exactRecordRead || !!(data && data.recordId === expectedRecordId && data.kind === expectedKind && data.body && typeof data.body === \"object\" && !Array.isArray(data.body));",
  "      if (res.ok && data && data.ok === true && validRecord) {",
  "        const _out = { ok: true, body: data.body || null, savedAt: data.savedAt || null, status: data.status || null,",
  "          r2: data.r2 || null, recordId: data.recordId || null, sha256: data.sha256 || null, items: data.items || null,",
  "          pointer: data.chunked === true ? { runId: data.runId || null, total: data.total, fingerprint: data.fingerprint || null, parts: data.parts || null } : null };",
  '        if (sub === "status") (window.__bbArchivePullMemo = window.__bbArchivePullMemo || {})["status|" + user] = { at: Date.now(), val: _out };',
  "        return _out;",
  "      }",
  "      if (res.ok && recordRead) {",
  '        lastError = parseFailed ? "invalid_json_http_200" : !data ? "empty_payload_http_200" : data.ok !== true ? String(data.error || "unexpected_payload_http_200") : "incomplete_record_http_200";',
  "        if (exactRecordRead) lastDiagnostic = Object.assign({}, lastDiagnostic, { recordIdMatch: !!(data && data.recordId === expectedRecordId), kindMatch: !!(data && data.kind === expectedKind), bodyPresent: !!(data && data.body && typeof data.body === \"object\") });",
  "      } else {",
  '        lastError = data && data.error ? String(data.error) : parseFailed ? "invalid_json_http_" + res.status : "http_" + res.status;',
  "      }",
  "      const retryable = recordRead && res.ok || res.status === 429 || res.status >= 500 || (recordRead && res.status === 404);",
  "      if (!retryable || attempt === 3) return { ok: false, reason: lastError, status: res.status, retryable: retryable, diagnostic: lastDiagnostic };",
  "    } catch (e) {",
  "      lastError = String(e && e.message || e);",
  "      lastDiagnostic = { exception: String(e && e.name || \"Error\") };",
  "      if (attempt === 3) return { ok: false, reason: lastError, status: lastStatus, retryable: true, diagnostic: lastDiagnostic };",
  "    }",
  "    await new Promise(function (resolve) { setTimeout(resolve, 300 * Math.pow(2, attempt)); });",
  "  }",
  "  return { ok: false, reason: lastError || \"transient_read_failed\", status: lastStatus, retryable: true, diagnostic: lastDiagnostic };",
  "}"
].join("\n");
replaceSpan(pullStart, pullEnd, pullFn, "archive exact-id read-back retry");

/* Keep the failure diagnostic on the individual queued record so the archive log explains
   whether HTTP 200 was empty, malformed, incomplete, or returned the wrong immutable ID. */
replaceExactly(
  'if (!pull.ok) return { ok: false, sig: sig, reason: "readback_" + pull.reason };',
  'if (!pull.ok) return { ok: false, sig: sig, reason: "readback_" + pull.reason, status: pull.status || null, diagnostic: pull.diagnostic || null };',
  "archive read-back diagnostic propagation"
);
replaceExactly(
  '{ reason: f.reason, failed: failRes.length, pending: batch.length }',
  '{ reason: f.reason, status: f.status || null, diagnostic: f.diagnostic || null, failed: failRes.length, pending: batch.length }',
  "archive read-back queue log diagnostic"
);

/* Version marker is placed only after every exact replacement succeeds. */
const insertBefore = "</body>";
if (!page.includes(insertBefore)) throw new Error("HTML closing body tag not found.");
page = page.replace(insertBefore, "\n<!-- " + marker + " -->\n" + insertBefore);
fs.writeFileSync(file, page, "utf8");
console.log("Applied tracker hydration, bounded chunk download, retry-throttling and strict archive read-back reliability repairs.");
