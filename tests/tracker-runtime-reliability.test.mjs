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
/* the real functions, with made-up answers */
const cut = (n) => { const i = html.search(new RegExp("(async )?function " + n + "\\(")); for (let e = html.indexOf("}", i); e > 0; e = html.indexOf("}", e + 1)) { const t = html.slice(i, e + 1); try { new Function("return (" + t + ")"); return t; } catch (_e) {} } throw new Error(n); };
const load = (names, env, pre) => new Function(...Object.keys(env), (pre || "") + "\n" + names.map(cut).join("\n") + "\nreturn { " + names.join(", ") + " };")(...Object.values(env));
{ let open = 0, most = 0, asked = 0, bad = ""; const opts = [], env = { bbTk3Budget: (ids) => ids.map((x) => [x]), BB_TK3_BUNDLE_BYTES: 1, g_bbTk3Stats: { chunkRequests: 0, chunkIdsFetched: 0 }, BB_TK3_BASE: "b", getTrackerHeaders: () => ({}), fetchTrackerJson: async (u, o) => { asked++; opts.push(o.cache); open++; most = Math.max(most, open); await new Promise((r) => setTimeout(r, 3)); open--; const id = u.split("=")[1]; return { res: { ok: true, status: 200 }, data: { chunks: { [id]: id === bad ? "no list" : [id] } } }; } };
  const C = load(["bbTk3FetchChunks"], env), ids = ["a", "b", "c", "d", "e", "f", "g"]; const got = await C.bbTk3FetchChunks(ids, { chunks: {} });
  ok("seven parts are read, never more than three at a time, never from the browser's copy", Object.keys(got).sort().join("") === "abcdefg" && most === 3 && asked === 7 && opts.every((x) => x === "no-store"));
  bad = "b"; asked = 0; let err = ""; await C.bbTk3FetchChunks(ids, { chunks: {} }).catch((e) => { err = e.message; }); ok("one broken part refuses the whole reading and stops the rest", /missing from response: b/.test(err) && asked < 7); }
console.log("Tracker runtime reliability tests: " + pass + " passed, " + fail + " failed");
if (fail) process.exit(1);
