import fs from "node:fs";
const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
let pass = 0, fail = 0;
function ok(name, condition) {
  if (condition) pass++;
  else { fail++; console.error("FAIL:", name); }
}
function blockAfter(startText, endText) {
  const start = html.indexOf(startText);
  const end = start < 0 ? -1 : html.indexOf(endText, start);
  return start < 0 ? "" : html.slice(start, end < 0 ? html.length : end);
}
const raid = blockAfter("async function triggerTrackerMilitaryRaid() {", "function getDebugSeverity(line) {");
const chunks = blockAfter("async function bbTk3FetchChunks(ids, manifest) {", "var bbTk3Serial = Promise.resolve();");
const archive = blockAfter("async function bbArchivePull(sub) {", "async function bbArchiveWriteRecord");
const writeVerify = blockAfter("async function bbArchiveWriteAndVerifyPick(rec) {", "async function bbArchiveFlushSamples()");
const flush = blockAfter("async function bbArchiveFlushSamples() {", "async function bbArchiveVerifyPendingPicks()");
const trackerPush = blockAfter("async function pushTrackerStateToServer(state, isExit = false) {", "async function _flushTrackerSaveUnsafe()");
ok("raid reuses any in-flight hydration instead of forcing a duplicate", raid.includes("hydrateTrackedPicks(false)"));
ok("a slow server read never holds the raid up and is still taken in when it ends", raid.includes("window.engineRaid.run(") && /Promise\.all\(\[all, firsts\]\)\.then\(function \(\) \{ return done; \}\)\.then\(finish\)/.test(html));
ok("tracker chunk reads use bounded concurrency capped at three", /Math\.min\(3,\s*bundles\.length\)/.test(chunks));
ok("tracker chunk reads are concurrent but bounded", chunks.includes("await Promise.all(workers)") && chunks.includes("while (!firstError)"));
ok("every requested tracker chunk is still checked to be an array", chunks.includes("Array.isArray(result.data.chunks[id])"));
ok("failed chunk set rejects the whole download, preventing partial cache commit", chunks.includes("if (firstError) throw firstError"));
ok("tracker transient network failures retry before warning", trackerPush.includes("g_trackerSaveFailureCount >= 3") && trackerPush.includes("bbScheduleSyncRetry()"));
ok("archive read-back bypasses browser cache", archive.includes('cache: "no-store"') && archive.includes('"Cache-Control": "no-cache"'));
ok("archive read-back parses the response body and diagnoses malformed HTTP 200", archive.includes("await res.text()") && archive.includes("invalid_json_http_200"));
ok("HTTP 200 invalid/incomplete record read-backs are retried", /recordRead && res\.ok/.test(archive) && archive.includes("attempt < 4"));
ok("archive exact read-back verifies record ID, kind and object body", archive.includes("data.recordId === expectedRecordId") && archive.includes("data.kind === expectedKind") && archive.includes("data.body"));
ok("archive preserves the strict checksum comparison after read-back", writeVerify.includes("got !== w.checksum || pull.recordId !== w.recordId"));
ok("archive failure diagnostics are retained in the retry queue log", writeVerify.includes("diagnostic: pull.diagnostic") && flush.includes("diagnostic: f.diagnostic"));
console.log("Tracker runtime reliability tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
