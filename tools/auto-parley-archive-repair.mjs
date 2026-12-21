import fs from "node:fs";

const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-AUTO-PARLEY-COMPLETE-AND-ARCHIVE-IDB-V1";
if (page.includes(marker)) {
  console.log("Auto Parley/full-registry/archive IndexedDB repair already applied.");
  process.exit(0);
}
function replaceExactly(oldText, newText, label) {
  const count = page.split(oldText).length - 1;
  if (count !== 1) throw new Error(label + ": expected exactly one occurrence, found " + count);
  page = page.replace(oldText, newText);
}
const lines = (...x) => x.join("\n");

/* A. The main-page selector is the full static registry. The day filter belongs only to Auto Parley. */
const dayStart = page.indexOf("(function bbDayLeaguesInstall() {");
const dayEnd = page.indexOf("\n(function bbViewportFill()", dayStart);
if (dayStart < 0 || dayEnd < 0) throw new Error("Cannot find main-page day-league filter block.");
const newDayBlock = [
  "(function bbDayLeaguesInstall() {",
  "  /* BB-AUTO-PARLEY-COMPLETE-AND-ARCHIVE-IDB-V1: main-page league picker always shows the full registry.",
  "     Day-specific filtering is deliberately owned by Auto Parley's separate league picker only. */",
  "  if (typeof document === \"undefined\") return;",
  "  function select() { return document.getElementById(\"leagueSelect\"); }",
  "  function showAll(s) {",
  "    if (!s || !s.options) return 0;",
  "    var n = 0;",
  "    Array.prototype.forEach.call(s.options, function (o) {",
  "      if (!o || !o.value) return;",
  "      o.hidden = false; o.disabled = false;",
  "      if (o.dataset && o.dataset.bbDayHidden === \"1\") delete o.dataset.bbDayHidden;",
  "      n++;",
  "    });",
  "    Array.prototype.forEach.call(s.querySelectorAll(\"optgroup\"), function (g) { g.hidden = false; });",
  "    try { if (window.bbLeaguePicker && typeof window.bbLeaguePicker.refresh === \"function\") window.bbLeaguePicker.refresh(); } catch (_e) {}",
  "    return n;",
  "  }",
  "  var last = null;",
  "  function apply() {",
  "    var s = select();",
  "    if (!s) return null;",
  "    var n = showAll(s);",
  "    last = { mode: \"full-registry\", shown: n, leagues: n, day: window.__bbFixtureDay === 1 ? 1 : 0, at: Date.now() };",
  "    return last;",
  "  }",
  "  window.bbDayLeagues = { apply: apply, state: function () { return last; } };",
  "  function init() { apply(); }",
  "  if (document.readyState === \"loading\") document.addEventListener(\"DOMContentLoaded\", init); else init();",
  "})();"
].join("\n");
page = page.slice(0, dayStart) + newDayBlock + page.slice(dayEnd);

/* B. Auto Parley should not require an ESPN/Sportradar historical provider to list Cloudbet fixtures.
      Keep the user's women-league exclusions, including the WNBA and NCAA Women exceptions. */
const oldLeagueOptions = lines(
  "function leagueOptions() {",
  'var sel = $("leagueSelect");',
  "if (!sel) return [];",
  "var out = [];",
  "Array.prototype.forEach.call(sel.options, function(o) {",
  'if (!o.value || o.value === "unknown") return;',
  'if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(o.value, o.textContent)) return;',
  "var ok = true;",
  "try {",
  'ok = typeof isAutoFetchLeague === "function" ? isAutoFetchLeague(o.value) : true;',
  "} catch (e) {",
  "ok = true;",
  "}",
  "if (ok) out.push({",
  "v: o.value,",
  "t: String(o.textContent || o.value).trim()",
  "});",
  "});",
  "return out;",
  "}"
);
const newLeagueOptions = lines(
  "function leagueOptions() {",
  'var sel = $("leagueSelect");',
  "if (!sel) return [];",
  "var out = [];",
  "Array.prototype.forEach.call(sel.options, function(o) {",
  'if (!o.value || o.value === "unknown") return;',
  'if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(o.value, o.textContent)) return;',
  "/* Cloudbet supplies fixtures for competitions that have no separate historical/stats provider.",
  "   Do not use isAutoFetchLeague() as an Auto Parley fixture-eligibility filter. */",
  "out.push({ v: o.value, t: String(o.textContent || o.value).trim() });",
  "});",
  "return out;",
  "}"
);
replaceExactly(oldLeagueOptions, newLeagueOptions, "Auto Parley league source eligibility");

/* Map by exact provider name first, then by a unique Cloudbet competition-key suffix.
   This covers keys such as basketball-usa-ncaa -> ncaa, basketball-international-euroleague -> euroleague,
   and basketball-international-fiba-champions-league -> champions_league without guessing on ties. */
const mapHelper = [
  "function bbMatchCloudbetTournamentToLeague(tournament, options) {",
  "  var t = tournament || {}, opts = Array.isArray(options) ? options : [];",
  "  var named = matchSportyTournamentToLeague({ name: t.name || t.tournamentName || \"\", category: t.category || t.categoryName || t.country || \"\", sport: { name: \"Basketball\" } }, opts);",
  "  if (named) return named;",
  "  var rawId = String(t.id || t.__tid || t.key || t.competitionKey || \"\").toLowerCase();",
  "  if (!rawId) return null;",
  "  var slug = rawId.replace(/^basketball[-_:]?/, \"\").replace(/[^a-z0-9]+/g, \"\");",
  "  if (!slug) return null;",
  "  var candidates = opts.map(function (o) {",
  "    var key = String(o && o.v || \"\").toLowerCase().replace(/[^a-z0-9]+/g, \"\");",
  "    return { v: o && o.v, key: key };",
  "  }).filter(function (o) { return o.key.length >= 3 && slug.endsWith(o.key); });",
  "  if (!candidates.length) return null;",
  "  candidates.sort(function (a, b) { return b.key.length - a.key.length || String(a.v).localeCompare(String(b.v)); });",
  "  var longest = candidates[0].key.length;",
  "  var best = candidates.filter(function (o) { return o.key.length === longest; });",
  "  var unique = Array.from(new Set(best.map(function (o) { return String(o.v); })));",
  "  return unique.length === 1 ? unique[0] : null;",
  "}"
].join("\n");
const leagueFnAt = page.indexOf("function bbAllLeaguesForDay(dayKey) {");
if (leagueFnAt < 0) throw new Error("bbAllLeaguesForDay not found.");
page = page.slice(0, leagueFnAt) + mapHelper + "\n" + page.slice(leagueFnAt);
replaceExactly(
  "key = matchSportyTournamentToLeague(g, opts);",
  "key = bbMatchCloudbetTournamentToLeague(g, opts);",
  "Auto Parley Cloudbet competition-key mapping"
);
replaceExactly(
  'const leagueKey = matchSportyTournamentToLeague({ name: String(e.__tn || e.tournamentName || e.competitionName || ""), category: { name: String(e.__tcat || e.categoryName || e.country || "") }, sport: { name: "Basketball" } }, options);',
  'const leagueKey = bbMatchCloudbetTournamentToLeague({ id: e.__tid, name: String(e.__tn || e.tournamentName || e.competitionName || ""), category: { name: String(e.__tcat || e.categoryName || e.country || "") }, sport: { name: "Basketball" } }, options);',
  "selected-league Cloudbet competition-key mapping"
);

/* Show unmapped Cloudbet competitions in the Auto Parley picker so missing league aliases are visible. */
replaceExactly(
  'if (day.failedPages.length) extra += \'<div class="apMuted" style="padding:10px 8px">Some Cloudbet fixture pages failed to load. List may be incomplete. <button type="button" id="apLeagueRetry">Retry</button></div>\';',
  'if (day.unmatched.length) { var _unmapped = day.unmatched.slice(0, 8).map(function (x) { return String(x.name || "Unknown competition") + " (" + (Number(x.count) || 0) + ")"; }).join(", "); extra += \'<div class="apMuted" style="padding:10px 8px">Cloudbet competitions not mapped to your league registry: \' + esc(_unmapped) + (day.unmatched.length > 8 ? " +" + (day.unmatched.length - 8) + " more" : "") + \'</div>\'; }\nif (day.failedPages.length) extra += \'<div class="apMuted" style="padding:10px 8px">Some Cloudbet fixture pages failed to load. List may be incomplete. <button type="button" id="apLeagueRetry">Retry</button></div>\';',
  "unmapped Cloudbet competition diagnostics"
);

/* C. The date dropdown must stack over the status row, never underneath it. */
replaceExactly(
  "#apDayWrap{position:relative;display:inline-block}",
  "#apToolbar{position:relative;z-index:50;overflow:visible}\n#apDayWrap{position:relative;z-index:51;display:inline-block}",
  "date toolbar stacking context"
);
replaceExactly(
  "display:none;position:absolute;top:calc(100% + 4px);left:0;z-index:20;",
  "display:none;position:absolute;top:calc(100% + 4px);left:0;z-index:52;",
  "date menu stacking order"
);
replaceExactly(
  "#apStatusRow{display:flex;align-items:center;gap:7px;position:relative;flex-shrink:0}",
  "#apStatusRow{display:flex;align-items:center;gap:7px;position:relative;z-index:1;flex-shrink:0}",
  "status row stacking order"
);

/* D. Move the pending-snapshot queue off localStorage and into the existing IndexedDB key-value store.
      Migrate any existing localStorage queue before removing it, so pending records are preserved. */
const oldQueueFns = lines(
  "function bbArchiveLoadQueue() {",
  "  try {",
  "    const raw = localStorage.getItem(BB_ARCHIVE_QUEUE_KEY);",
  "    const v = raw ? JSON.parse(raw) : null;",
  "    if (v && typeof v === \"object\" && v.records && typeof v.records === \"object\") {",
  "      if (!Array.isArray(v.overflow)) v.overflow = [];",
  "      return v;",
  "    }",
  "  } catch (_e) {}",
  "  return { records: {}, overflow: [] };",
  "}",
  "function bbArchiveSaveQueue(q) {",
  "  try {",
  "    const text = JSON.stringify(q);",
  "    let prevLen = Infinity;",
  "    try { const prev = localStorage.getItem(BB_ARCHIVE_QUEUE_KEY); prevLen = prev == null ? Infinity : prev.length; } catch (_eP) {}",
  "    if (text.length > BB_ARCHIVE_MAX_QUEUE_BYTES && !(text.length <= prevLen)) {",
  '      bbArchiveLog("PENDING-SNAPSHOT STORE AT CAPACITY — save refused so nothing is silently truncated", { bytes: text.length, cap: BB_ARCHIVE_MAX_QUEUE_BYTES });',
  '      try { bbArchiveAlertThrottled("store_full", "[archive] pending-snapshot store full (" + text.length + " bytes) — flush blocked; open the app online so the queue can drain to R2"); } catch (_eA) {}',
  "      return false;",
  "    }",
  "    localStorage.setItem(BB_ARCHIVE_QUEUE_KEY, text);",
  "    return true;",
  "  } catch (_eQuota) {",
  '    bbArchiveLog("PENDING-SNAPSHOT store write failed (storage quota?) — nothing was saved", { error: String(_eQuota && _eQuota.message || _eQuota) });',
  '    try { if (typeof triggerGlobalEngineAlert === "function") triggerGlobalEngineAlert("[archive] pending-snapshot store write failed — unverified snapshots are NOT saved; check device storage"); } catch (_eA) {}',
  "    return false;",
  "  }",
  "}"
);
const newQueueFns = [
  "let BB_ARCHIVE_QUEUE_MEM = null;",
  "let BB_ARCHIVE_QUEUE_READY = null;",
  "let BB_ARCHIVE_QUEUE_WRITE = Promise.resolve();",
  "function bbArchiveEmptyQueue() { return { records: {}, overflow: [] }; }",
  "function bbArchiveParseQueue(v) {",
  "  if (!v || typeof v !== \"object\" || !v.records || typeof v.records !== \"object\" || Array.isArray(v.records)) return null;",
  "  if (!Array.isArray(v.overflow)) v.overflow = [];",
  "  return v;",
  "}",
  "function bbArchiveQueueMerge(base, extra) {",
  "  const out = bbArchiveParseQueue(base) || bbArchiveEmptyQueue();",
  "  const add = bbArchiveParseQueue(extra);",
  "  if (!add) return out;",
  "  const has = new Set(Object.keys(out.records).concat(out.overflow.map(function (r) { return String(r && r.signature || \"\"); })));",
  "  Object.keys(add.records).forEach(function (sig) { if (!has.has(String(sig))) { out.records[sig] = add.records[sig]; has.add(String(sig)); } });",
  "  add.overflow.forEach(function (r) { const sig = String(r && r.signature || \"\"); if (sig && !has.has(sig)) { out.overflow.push(r); has.add(sig); } });",
  "  return out;",
  "}",
  "async function bbArchiveEnsureQueueReady() {",
  "  if (BB_ARCHIVE_QUEUE_MEM) return BB_ARCHIVE_QUEUE_MEM;",
  "  if (BB_ARCHIVE_QUEUE_READY) return BB_ARCHIVE_QUEUE_READY;",
  "  BB_ARCHIVE_QUEUE_READY = (async function () {",
  "    let idbQueue = null, legacyQueue = null, idbError = null;",
  "    try { idbQueue = bbArchiveParseQueue(await _bbIdbTx(\"readonly\", function (store) { return store.get(BB_ARCHIVE_QUEUE_KEY); }, 8000)); }",
  "    catch (e) { idbError = e; }",
  "    try { const raw = localStorage.getItem(BB_ARCHIVE_QUEUE_KEY); legacyQueue = raw ? bbArchiveParseQueue(JSON.parse(raw)) : null; } catch (_e) {}",
  "    if (idbQueue) BB_ARCHIVE_QUEUE_MEM = bbArchiveQueueMerge(idbQueue, legacyQueue);",
  "    else BB_ARCHIVE_QUEUE_MEM = legacyQueue || bbArchiveEmptyQueue();",
  "    if (legacyQueue) {",
  "      try {",
  "        await _bbIdbTx(\"readwrite\", function (store) { store.put(BB_ARCHIVE_QUEUE_MEM, BB_ARCHIVE_QUEUE_KEY); return null; }, 10000);",
  "        try { localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY); } catch (_removeLegacy) {}",
  '        bbArchiveLog("pending-snapshot queue migrated to IndexedDB", { records: Object.keys(BB_ARCHIVE_QUEUE_MEM.records).length, overflow: BB_ARCHIVE_QUEUE_MEM.overflow.length });',
  "      } catch (e) {",
  '        bbArchiveLog("pending-snapshot legacy queue kept for migration retry; IndexedDB is unavailable", { error: String(e && e.message || e), previousReadError: idbError && String(idbError.message || idbError) });',
  "      }",
  "    } else if (idbError) {",
  '      bbArchiveLog("pending-snapshot queue IndexedDB read failed; new queue remains in memory until persistence is available", { error: String(idbError && idbError.message || idbError) });',
  "    }",
  "    return BB_ARCHIVE_QUEUE_MEM;",
  "  })().catch(function (e) {",
  "    BB_ARCHIVE_QUEUE_READY = null;",
  "    if (!BB_ARCHIVE_QUEUE_MEM) BB_ARCHIVE_QUEUE_MEM = bbArchiveEmptyQueue();",
  '    bbArchiveLog("pending-snapshot queue initialization failed; keeping an in-memory queue for this session", { error: String(e && e.message || e) });',
  "    return BB_ARCHIVE_QUEUE_MEM;",
  "  });",
  "  return BB_ARCHIVE_QUEUE_READY;",
  "}",
  "function bbArchiveLoadQueue() {",
  "  if (!BB_ARCHIVE_QUEUE_MEM) BB_ARCHIVE_QUEUE_MEM = bbArchiveEmptyQueue();",
  "  return BB_ARCHIVE_QUEUE_MEM;",
  "}",
  "async function bbArchiveSaveQueue(q) {",
  "  const next = bbArchiveParseQueue(q) || bbArchiveEmptyQueue();",
  "  BB_ARCHIVE_QUEUE_MEM = next;",
  "  const snapshot = JSON.parse(JSON.stringify(next));",
  "  BB_ARCHIVE_QUEUE_WRITE = BB_ARCHIVE_QUEUE_WRITE.catch(function () {}).then(function () {",
  "    return _bbIdbTx(\"readwrite\", function (store) { store.put(snapshot, BB_ARCHIVE_QUEUE_KEY); return null; }, 10000);",
  "  });",
  "  try {",
  "    await BB_ARCHIVE_QUEUE_WRITE;",
  "    try { localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY); } catch (_removeLegacy) {}",
  "    return true;",
  "  } catch (e) {",
  '    bbArchiveLog("PENDING-SNAPSHOT IndexedDB queue write failed — queue retained in memory for retry", { error: String(e && e.message || e), records: Object.keys(next.records).length, overflow: next.overflow.length });',
  '    try { bbArchiveAlertThrottled("queue_idb_write", "[archive] pending-snapshot IndexedDB write failed — records are retained in memory for this session and will retry; keep the app open until online sync completes"); } catch (_alert) {}',
  "    return false;",
  "  }",
  "}"
].join("\n");
replaceExactly(oldQueueFns, newQueueFns, "pending-snapshot queue IndexedDB migration");

/* Make every queue access await migration/hydration and every save await its IndexedDB write. */
replaceExactly(
  "function bbArchiveQueueRecord(record) {\n  if (!record || !record.signature) return false;\n  const q = bbArchiveLoadQueue();\n  if (!bbArchiveQueueInsert(q, record)) return false;\n  return bbArchiveSaveQueue(q);\n}",
  "async function bbArchiveQueueRecord(record) {\n  if (!record || !record.signature) return false;\n  await bbArchiveEnsureQueueReady();\n  const q = bbArchiveLoadQueue();\n  if (!bbArchiveQueueInsert(q, record)) return false;\n  return await bbArchiveSaveQueue(q);\n}",
  "queue record awaits IndexedDB"
);
replaceExactly(
  "async function bbArchiveFlushSamples() {\n  if (g_bbArchiveFlushInFlight) return { ok: false, reason: \"in_flight\" };\n  let q = bbArchiveLoadQueue();",
  "async function bbArchiveFlushSamples() {\n  if (g_bbArchiveFlushInFlight) return { ok: false, reason: \"in_flight\" };\n  await bbArchiveEnsureQueueReady();\n  let q = bbArchiveLoadQueue();",
  "flush hydrates pending queue"
);
replaceExactly(
  "async function bbArchiveVerifyPendingPicks() {\n  if (!bbArchiveUser()) return { ok: false, reason: \"no_user\" };\n  const st = typeof g_trackerState !== \"undefined\" ? g_trackerState : null;",
  "async function bbArchiveVerifyPendingPicks() {\n  if (!bbArchiveUser()) return { ok: false, reason: \"no_user\" };\n  await bbArchiveEnsureQueueReady();\n  const st = typeof g_trackerState !== \"undefined\" ? g_trackerState : null;",
  "verify pending picks hydrates queue"
);
replaceExactly(
  "async function bbArchiveOnPicksChanged(newPicks) {\n  try {\n    if (!bbArchiveUser()) return;\n    const q = bbArchiveLoadQueue();",
  "async function bbArchiveOnPicksChanged(newPicks) {\n  try {\n    if (!bbArchiveUser()) return;\n    await bbArchiveEnsureQueueReady();\n    const q = bbArchiveLoadQueue();",
  "new picks hydrates queue"
);
const flushSaveLine = "        bbArchiveSaveQueue(q);";
const flushSaveCount = page.split(flushSaveLine).length - 1;
if (flushSaveCount !== 2) throw new Error("flush queue saves: expected 2 occurrences, found " + flushSaveCount);
page = page.replaceAll(flushSaveLine, "        await bbArchiveSaveQueue(q);");
replaceExactly(
  "  if (added && !bbArchiveSaveQueue(q)) added = 0;",
  "  if (added && !(await bbArchiveSaveQueue(q))) added = 0;",
  "backlog queue awaits save"
);
replaceExactly(
  "      if (bbArchiveSaveQueue(q)) await bbArchiveFlushSamples();",
  "      if (await bbArchiveSaveQueue(q)) await bbArchiveFlushSamples();",
  "new pick queue awaits save"
);

/* Read-back can transiently fail on mobile networks / R2 load errors. Retry the exact immutable ID. */
const oldPull = lines(
  "async function bbArchivePull(sub) {",
  "  const user = bbArchiveUser();",
  '  if (!user) return { ok: false, reason: "no_user" };',
  '  if (sub === "status") {',
  '    const _memo = window.__bbArchivePullMemo && window.__bbArchivePullMemo["status|" + user];',
  "    if (_memo && Date.now() - _memo.at < 60000) return _memo.val;",
  "  }",
  "  try {",
  '    const res = await bbArchiveFetch(bbArchiveUrl(sub), { method: "GET", headers: { "X-Engine-User": user } });',
  "    const data = await res.json().catch(() => null);",
  '    if (!res.ok || !data || data.ok !== true) return { ok: false, reason: data && data.error || "http_" + res.status };',
  "    const _out = { ok: true, body: data.body || null, savedAt: data.savedAt || null, status: data.status || null,",
  "      r2: data.r2 || null, recordId: data.recordId || null, sha256: data.sha256 || null, items: data.items || null,",
  "      pointer: data.chunked === true ? { runId: data.runId || null, total: data.total, fingerprint: data.fingerprint || null, parts: data.parts || null } : null };",
  '    if (sub === "status") (window.__bbArchivePullMemo = window.__bbArchivePullMemo || {})["status|" + user] = { at: Date.now(), val: _out };',
  "    return _out;",
  "  } catch (e) {",
  "    return { ok: false, reason: String(e && e.message || e) };",
  "  }",
  "}"
);
const newPull = [
  "async function bbArchivePull(sub) {",
  "  const user = bbArchiveUser();",
  '  if (!user) return { ok: false, reason: "no_user" };',
  '  if (sub === "status") {',
  '    const _memo = window.__bbArchivePullMemo && window.__bbArchivePullMemo["status|" + user];',
  "    if (_memo && Date.now() - _memo.at < 60000) return _memo.val;",
  "  }",
  "  const recordRead = String(sub || \"\").indexOf(\"records/\") === 0;",
  "  let lastError = \"\";",
  "  for (let attempt = 0; attempt < 4; attempt++) {",
  "    try {",
  '      const res = await bbArchiveFetch(bbArchiveUrl(sub), { method: "GET", headers: { "X-Engine-User": user } }, 20000);',
  "      const data = await res.json().catch(() => null);",
  "      if (res.ok && data && data.ok === true) {",
  "        const _out = { ok: true, body: data.body || null, savedAt: data.savedAt || null, status: data.status || null,",
  "          r2: data.r2 || null, recordId: data.recordId || null, sha256: data.sha256 || null, items: data.items || null,",
  "          pointer: data.chunked === true ? { runId: data.runId || null, total: data.total, fingerprint: data.fingerprint || null, parts: data.parts || null } : null };",
  '        if (sub === "status") (window.__bbArchivePullMemo = window.__bbArchivePullMemo || {})["status|" + user] = { at: Date.now(), val: _out };',
  "        return _out;",
  "      }",
  '      lastError = data && data.error || "http_" + res.status;',
  "      const retryable = res.status === 429 || res.status >= 500 || (recordRead && res.status === 404);",
  "      if (!retryable || attempt === 3) return { ok: false, reason: lastError, status: res.status, retryable: retryable };",
  "    } catch (e) {",
  "      lastError = String(e && e.message || e);",
  "      if (attempt === 3) return { ok: false, reason: lastError, retryable: true };",
  "    }",
  "    await new Promise(function (resolve) { setTimeout(resolve, 300 * Math.pow(2, attempt)); });",
  "  }",
  "  return { ok: false, reason: lastError || \"transient_read_failed\", retryable: true };",
  "}"
].join("\n");
replaceExactly(oldPull, newPull, "archive R2 read-back retry");

/* Keep the main page full-registry selector testable and preserve the WNBA/NCAAW keys. */
if (!page.includes('id="leagueSelect"')) throw new Error("Main league selector missing.");
if ((page.match(/<option value=/g) || []).length < 250) throw new Error("Full static league registry not found.");
page = page.replace("</body>", "\n<!-- " + marker + " -->\n</body>");

fs.writeFileSync(file, page, "utf8");
console.log("Applied full-registry main selector, Cloudbet league mapping, Auto Parley menu stacking and IndexedDB archive queue repair.");
