"use strict";
/* no request may wait without end */
const fetch = (url, opt) => globalThis.fetch(url, Object.assign({ signal: AbortSignal.timeout(120000) }, opt));
const fs = require("fs");
const zlib = require("zlib");
const path = require("path");
const BBEvidence = require(path.join(__dirname, "..", "shared", "bb-evidence-engine.js"));
const { workerLockToken } = require(path.join(__dirname, "worker-lock.js"));
const PACK = require(path.join(__dirname, "record-pack.js"));
let LOCK_TOKEN = "";

const root = path.join(__dirname, "..");
const PAGE = 100;
const RETRY_MS = Number(process.env.BB_EVIDENCE_RETRY_MS) || 2500;

function workerBase() {
  if (process.env.BB_WORKER_URL) return String(process.env.BB_WORKER_URL).replace(/\/+$/, "");
  const src = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const m = src.match(/var BB_WORKER_BASE_URL = "([^"]+)"/);
  if (!m) throw new Error("BB_WORKER_BASE_URL not found in index.html");
  return m[1].replace(/\/+$/, "");
}

function engineUser() {
  if (process.env.BB_ENGINE_USER) return String(process.env.BB_ENGINE_USER).trim();
  try {
    const src = fs.readFileSync(path.join(root, "index.html"), "utf8");
    const m = src.match(/const TRACKER_FIXED_USER_KEY = "([^"]*)"/);
    return m ? m[1].trim() : "";
  } catch (_e) { return ""; }
}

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

async function getJson(url, user, tries) {
  let last = "";
  for (let attempt = 0; attempt < (tries || 8); attempt++) {
    if (attempt) await new Promise(r => setTimeout(r, RETRY_MS * attempt));
    let res; try { res = await fetch(url, { headers: Object.assign({ "X-Engine-User": user, Accept: "application/json" }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}) }); } catch (_e) { last = "no answer"; continue; }
    if (res.status === 429 || res.status >= 500) { last = "HTTP " + res.status; continue; }
    const body = await res.json().catch(() => null);
    if (!body && res.ok) { last = "answer cut off"; continue; }
    if (!res.ok || !body || body.ok === false) throw new Error("GET " + url.split("?")[0] + " failed: HTTP " + res.status + " " + (body && body.error || ""));
    return body;
  }
  const e = new Error("GET " + url.split("?")[0] + " failed after retries (" + last + ")"); e.busy = true; throw e;
}

/* Design: Every record is listed, part by part, so the list never ends before the records do. */
async function listRecords(base, user) {
  const out = { ids: [], up: {}, tombs: [] };
  for (let cursor = "", part = 0; part < 200; part++) {
    const j = await getJson(base + "/learn-sync/v1/batches?list=part&meta=1" + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""), user);
    (Array.isArray(j.ids) ? j.ids : []).forEach(id => out.ids.push(id));
    Object.assign(out.up, j.up && typeof j.up === "object" ? j.up : {});
    if (Array.isArray(j.tombs)) out.tombs = j.tombs.map(String);
    if (!j.next) return out;
    cursor = String(j.next);
  }
  throw new Error("the list of records does not end");
}
/* Design: A page the server cannot answer is asked for again in halves, so one record that is too heavy never stops the
   others. Five single records in a row without an answer mean the server is down, and the run ends there. */
async function readRecords(base, user, ids, onRow) {
  const out = { unread: [], missing: [] }; let inARow = 0;
  const read = async page => {
    try {
      const body = await getJson(base + "/learn-sync/v1/batches?ids=" + page.map(encodeURIComponent).join(","), user, page.length > 1 ? 3 : 5);
      const rows = body.rows || [], came = new Set(rows.map(r => { const b = r && r.batch ? r.batch : r; return String(b && b.id); }));
      rows.forEach(onRow); inARow = 0; page.forEach(id => { if (!came.has(String(id))) out.missing.push(id); });
    } catch (e) {
      if (!e.busy) throw e;
      if (page.length === 1) { out.unread.push(page[0]); if (++inARow >= 5) throw e; return; }
      const half = Math.ceil(page.length / 2);
      await read(page.slice(0, half)); await read(page.slice(half));
    }
  };
  for (let i = 0; i < ids.length; i += PAGE) await read(ids.slice(i, i + PAGE));
  return out;
}
async function sendGz(base, user, name, gz) {
  const res = await fetch(base + "/evidence/v1/" + name, { method: "POST", headers: Object.assign({ "X-Engine-User": user, "Content-Type": "application/gzip" }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}), body: gz });
  const j = await res.json().catch(() => null);
  if (!res.ok || !j || j.ok !== true) throw new Error("saving the learnt " + name + " failed: HTTP " + res.status + " " + (j && j.error || ""));
}
async function saveBase(base, user, saved, engine) {
  const gz = zlib.gzipSync(Buffer.from(JSON.stringify({ v: 2, savedAt: Date.now(), engine: engine || null, batches: saved.batches, up: saved.up })));
  await sendGz(base, user, "base", gz);
  console.log("Learnt base saved (" + Object.keys(saved.batches).length + " records, " + (gz.length / 1e6).toFixed(1) + " MB compressed).");
}
async function loadPack(base, user) {
  try {
    const res = await fetch(base + "/evidence/v1/pack", { headers: Object.assign({ "X-Engine-User": user }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}) });
    if (res.status === 404) return PACK.empty();
    if (!res.ok) throw new Error("HTTP " + res.status);
    const gz = Buffer.from(await res.arrayBuffer());
    try { return PACK.read(gz); } catch (_e) { console.log("The file of finished records is damaged; it is built again from the records."); return PACK.empty(); }
  } catch (e) { console.log("The file of finished records could not be read (" + (e && e.message || e) + "); it is left as it is this run."); return null; }
}
/* Design: What the pages load is renewed last, so nothing here can stop the learner. */
async function renewPack(base, user, pack, ids, listUp) {
  let why = "";
  PACK.keepOnly(pack, ids);
  try { await readRecords(base, user, PACK.wants(pack, ids, listUp), r => { const b = r && r.batch ? r.batch : r; if (b) PACK.add(pack, b, listUp[b.id], Date.now()); }); } catch (e) { why = "; the rest follows next run (" + (e && e.message || e) + ")"; }
  if (!pack.changed) { console.log("File of finished records unchanged."); return; }
  const gz = PACK.write(pack, Date.now());
  try { await sendGz(base, user, "pack", gz); } catch (e) { console.log("The file of finished records could not be saved (" + (e && e.message || e) + "); the old one stays."); return; }
  console.log("File of finished records saved (" + pack.lines.size + " finished, " + Object.keys(pack.open).length + " still open, " + (gz.length / 1e6).toFixed(1) + " MB compressed)" + why + ".");
}

async function loadBase(base, user) {
  const empty = { batches: {}, up: {}, loaded: false };
  const res = await fetch(base + "/evidence/v1/base", { headers: Object.assign({ "X-Engine-User": user }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}) });
  if (res.status === 404) { console.log("No learnt base saved yet: this run reads every record once and saves it."); return empty; }
  if (!res.ok) throw new Error("reading the learnt base failed: HTTP " + res.status + " (not continuing, so the saved base is never overwritten by a partial one)");
  const j = JSON.parse(zlib.gunzipSync(Buffer.from(await res.arrayBuffer())).toString("utf8"));
  return { batches: j.batches || {}, up: j.up || {}, loaded: true };
}
function readRegistry(pr) {
  if (!pr || pr.ok !== true) return { promotions: undefined, registryBase: null, registryProblem: "answer malformed" };
  if (pr.promotions == null) return { promotions: null, registryBase: null, registryProblem: null };
  const chk = BBEvidence.validateRegistry(pr.promotions);
  if (!chk.ok) return { promotions: undefined, registryBase: null, registryProblem: "failed validation (" + chk.errors.slice(0, 3).join("; ") + ")" };
  const up = Number(pr.promotions.updatedAtMs);
  return { promotions: pr.promotions, registryBase: up > 0 ? String(Math.floor(up)) : "none", registryProblem: null };
}
function needsDownload(ids, listUp, saved) {
  return ids.filter(id => !saved.batches[id] || saved.batches[id].slimV !== BBEvidence.SLIM_VERSION || !(saved.up[id] > 0) || !(listUp[id] > 0) || listUp[id] !== saved.up[id]);
}
function ordered(batches) { return Object.keys(batches).sort().map(id => batches[id]); }
/* Design: The stored record of an old pick is deleted after 120 days, but the tracker keeps the pick with its score. A result
   without its number is looked up there once, by the record id the app gave it (same hash as bbALHash in index.html). */
const TRACKED = "BBAL-LEGACY-TRACKER-";
const pickRecordId = p => { const k = p && (p.pickId || p.signature || p.id || p.trackerKey); return k ? TRACKED + BBEvidence.hash32(String(k)).toString(36) : null; };
const withoutNumber = m => !!(m && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")) && m.actualValue == null && !m.actualValueWhy);
function numbersMissing(batches) { return Object.keys(batches).filter(id => id.startsWith(TRACKED) && (batches[id].markets || []).some(withoutNumber)); }
function fillFromTracker(batches, picks) {
  const byId = new Map(); picks.forEach(p => { const id = pickRecordId(p); if (id) byId.set(id, p); });
  const out = { asked: 0, filled: 0, refused: 0, notFound: 0 };
  numbersMissing(batches).forEach(id => batches[id].markets.filter(withoutNumber).forEach(m => {
    out.asked++;
    const got = BBEvidence.pickActual(byId.get(id), m);
    delete m.actualFrom; delete m.actualValueWhy; /* always written last, so a fresh download compares equal */
    if (got && got.value != null) { m.actualValue = got.value; m.actualFrom = "tracker"; out.filled++; }
    else if (got) { m.actualValueWhy = got.why; out.refused++; }
    else { m.actualValueWhy = "no_score_saved"; out.notFound++; }
  }));
  return out;
}
async function trackerPicks(base, user) {
  const j = await getJson(base + "/cloud-sync", user), st = j.state || {};
  return [].concat(st.activePicks || [], st.archivedPicks || []).filter(p => p && typeof p === "object");
}
const realFetch = globalThis.fetch;
const sent = [];
function guardedFetch(url, init) {
  const DRY = process.env.BB_EVIDENCE_DRY === "1";
  const method = String(init && init.method || "GET").toUpperCase(), u = String(url);
  if (DRY && method !== "GET" && !/\/lock\/v1\/unlock$/.test(u)) throw new Error("dry run: refused to send " + method + " " + u.replace(/\?.*$/, ""));
  sent.push(method + " " + u.replace(/^https?:\/\/[^/]+/, "").replace(/\?.*$/, ""));
  return realFetch(url, init);
}
/* Design: The result of the past seasons is read straight from the storage and uses none of the Worker's requests. Without it no new formula setting starts. */
async function pastSeasons(env) {
  if (!String(env.CF_TOKEN || "").trim() || !String(env.CF_ACC || "").trim()) return { past: null, why: "this run has no key to the storage" };
  try {
    const { openStore } = await import("./r2-store.mjs"), past = await openStore(env).json("bb-seasons/v1/backtest.json.gz");
    return past && past.v === 1 ? { past, why: "" } : { past: null, why: past ? "its form is unknown" : "none is stored yet" };
  } catch (e) { return { past: null, why: String(e && e.message || e) }; }
}
/* Design: The ratings of the saved predictions as they stood when each was made (tools/ratings-job.mjs). Without them the ratings are not judged in this run and keep their last state. */
async function ratedGames(env) {
  if (!String(env.CF_TOKEN || "").trim() || !String(env.CF_ACC || "").trim()) return null;
  try { const { openStore } = await import("./r2-store.mjs"), r = await openStore(env).json("bb-seasons/v1/rated.json.gz"); return r && r.v === 1 && r.games ? r : null; } catch (_e) { return null; }
}
function dryRunSummary(report, promotionsIn, rows) {
  const out = { engine: report.engine, records: report.source && report.source.batchesUsed, coverage: report.coverage.totals, experiments: report.summary, validated: [], promising: [], wouldChange: report.promotionChanges || [], live: [], windows: {}, pooling: { used: 0, notUsed: 0 } };
  report.experiments.forEach(e => {
    if (e.status === "VALIDATED") out.validated.push({ id: e.experimentId, scope: e.scope, kind: e.kind, events: e.events, candidate: e.candidate ?? e.chosenThreshold ?? e.chosenW, note: e.promotionNote || null });
    if (e.status === "PROMISING") out.promising.push({ scope: e.scope, kind: e.kind, events: e.events, why: (e.reasons || []).slice(-1)[0], past: e.past ? e.past.why : undefined });
    if (e.windowEvidence) { out.windows.last5Events = (out.windows.last5Events || 0) + e.windowEvidence.last5Events; out.windows.last5OnlyEvents = (out.windows.last5OnlyEvents || 0) + e.windowEvidence.last5OnlyEvents; }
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
  globalThis.fetch = guardedFetch;
  const user = engineUser();
  if (!/^[a-zA-Z0-9_-]{8,120}$/.test(user)) {
    console.log("Evidence job not configured: no engine user key (TRACKER_FIXED_USER_KEY in index.html is empty and no BB_ENGINE_USER secret is set). Nothing was run.");
    return 0;
  }
  const base = workerBase();
  const lockTok = await workerLockToken(base);
  LOCK_TOKEN = lockTok ? lockTok.token : "";
  const list = await listRecords(base, user), ids = list.ids, listUp = list.up;
  console.log("Saved learner batches listed: " + ids.length);
  /* Design: What was already learnt is kept in one file; a deleted record leaves it too. */
  const saved = await loadBase(base, user);
  const tombs = new Set(list.tombs);
  let dropped = 0;
  Object.keys(saved.batches).forEach(id => { if (tombs.has(id)) { delete saved.batches[id]; delete saved.up[id]; dropped++; } });
  const want = needsDownload(ids, listUp, saved);
  console.log("Learnt base: " + Object.keys(saved.batches).length + " records saved earlier" + (dropped ? ", " + dropped + " deleted by the owner removed" : "") + "; downloading " + want.length + " new or changed.");
  let fetched = 0;
  const pack = DRY ? null : await loadPack(base, user);
  const fetchSlim = (list_, onSlim) => readRecords(base, user, list_, r => {
    const b = r && r.batch ? r.batch : r, s = BBEvidence.slimBatch(b);
    if (!s || !s.id) return;
    onSlim(s);
    if (pack) PACK.add(pack, b, listUp[s.id], Date.now());
  });
  try {
    const got = await fetchSlim(want, s => { saved.batches[s.id] = s; if (listUp[s.id] > 0) saved.up[s.id] = listUp[s.id]; else delete saved.up[s.id]; fetched++; });
    if (got.missing.length) console.log("Listed but not sent by the server: " + got.missing.length + " records.");
    if (got.unread.length) console.log("Without an answer: " + got.unread.length + " records; they are asked for again next run.");
  } catch (e) {
    /* Design: What was read before the server stopped answering is kept, so the next run reads only the rest. */
    if (e.busy && fetched && !DRY) { await saveBase(base, user, saved, BBEvidence.VERSION); console.log("The server stopped answering after " + fetched + " of " + want.length + " records; the next run reads the rest."); }
    throw e;
  }
  let tracker = null, looked = null;
  if (numbersMissing(saved.batches).length) {
    try { tracker = await trackerPicks(base, user); } catch (e) { console.log("The tracker could not be read (" + (e && e.message || e) + "); results without a number are looked up again next run."); }
    if (tracker && tracker.length) { looked = fillFromTracker(saved.batches, tracker); console.log("Results without a number looked up in the tracker (" + tracker.length + " picks): " + looked.filled + " found, " + looked.refused + " refused, " + looked.notFound + " have no score saved."); }
  }
  const slim = ordered(saved.batches);
  console.log("Batches downloaded this run: " + fetched + " · learning from " + slim.length + " records in total (" + (slim.length - ids.length > 0 ? (slim.length - ids.length) + " kept only in the base" : "all still stored") + ")");
  if (process.env.BB_EVIDENCE_VERIFY === "1") {
    const fresh = {};
    await fetchSlim(ids, s => { fresh[s.id] = s; });
    if (numbersMissing(fresh).length) fillFromTracker(fresh, tracker || (tracker = await trackerPicks(base, user)));
    let same = 0, differ = 0, missingInBase = 0; const ex = [];
    Object.keys(fresh).forEach(id => {
      if (!saved.batches[id]) { missingInBase++; return; }
      if (JSON.stringify(saved.batches[id]) === JSON.stringify(fresh[id])) same++; else { differ++; if (ex.length < 5) ex.push(id); }
    });
    console.log("VERIFY records: " + same + " identical, " + differ + " different" + (ex.length ? " (e.g. " + ex.join(", ") + ")" : "") + ", " + missingInBase + " missing from the base");
    const nowMs = Date.now(), thr = thresholdMap(leagueThresholdTable(), BBEvidence.flatten(ordered(fresh)));
    const strip = r => { const c = JSON.parse(JSON.stringify(r)); delete c.generatedAtMs; delete c.runtimeMs; delete c.source; return JSON.stringify(c); };
    const extra = Object.keys(saved.batches).filter(id => !fresh[id]).length;
    const onlyListed = {}; Object.keys(fresh).forEach(id => { if (saved.batches[id]) onlyListed[id] = saved.batches[id]; });
    const a = strip(BBEvidence.runAll(ordered(fresh), { currentThreshold: thr, promotions: null, advancePromotions: false, nowMs }));
    const b = strip(BBEvidence.runAll(ordered(onlyListed), { currentThreshold: thr, promotions: null, advancePromotions: false, nowMs }));
    console.log("VERIFY report from the saved base vs a fresh full download: " + (a === b ? "IDENTICAL" : "DIFFERENT") + " (" + a.length + " vs " + b.length + " bytes; " + extra + " records kept only in the base are not in this comparison and still learn)");
    if (differ || missingInBase || a !== b) throw new Error("verification failed: the saved base does not match a fresh download; the base is not saved this run");
  }
  const rows = BBEvidence.flatten(slim);
  let promotions = null, registryBase = null, registryProblem = null;
  try {
    const pr = await getJson(base + "/evidence/v1/promotions", user);
    ({ promotions, registryBase, registryProblem } = readRegistry(pr));
  } catch (e) {
    registryProblem = "unavailable (" + (e && e.message || e) + ")";
    promotions = undefined;
  }
  if (registryProblem) console.log("Promotion registry " + registryProblem + "; live promotions will NOT be advanced and the stored registry is left exactly as it is.");
  const { past, why: noPast } = await pastSeasons(process.env);
  console.log("Past seasons: " + (past ? past.games + " games of " + past.leagues + " competitions, played again on " + new Date(past.at).toISOString().slice(0, 10) + " with formula " + past.formula + (past.formula === BBEvidence.FORMULA_ID ? "." : "; the live one is " + BBEvidence.FORMULA_ID + ", so no new formula setting starts in this run.") : "no result (" + noPast + "); no new formula setting starts in this run."));
  const rated = await ratedGames(process.env);
  const regBefore = JSON.stringify(promotions === undefined ? null : promotions);
  const report = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined, past, rated });
  if (JSON.stringify(promotions === undefined ? null : promotions) !== regBefore) throw new Error("the learner mutated the registry object it was given; nothing is stored");
  report.source = { runner: "github-actions/evidence-job", commit: process.env.GITHUB_SHA || null, batchesListed: ids.length, batchesUsed: slim.length, downloadedThisRun: fetched, fromSavedBase: slim.length - fetched, listingTruncated: false, registryBase: registryBase, registryProblem: registryProblem };
  let text = JSON.stringify(report);
  const c = report.coverage.totals;
  console.log("Coverage: " + c.rows + " market rows, " + c.uniqueEvents + " unique games, " + c.settledEvents + " settled games, " + c.verifiedSettledEvents + " fully VERIFIED settled games.");
  if (c.results) console.log("Results with their number: " + c.results.withNumber + " of " + c.results.graded + (c.results.graded ? " (" + (100 * c.results.withNumber / c.results.graded).toFixed(1) + "%)" : "") + ", " + c.results.readBack + " of them read back from the saved score.");
  const f = report.formula;
  if (f) {
    console.log("One formula (" + f.id + "): the same number in " + f.same + " of " + f.games + " games saved with their inputs" + (f.games ? " (" + (100 * f.rate).toFixed(1) + "%; not the same: " + f.notSame.formula + " by the formula, " + f.notSame.picks + " by a pick)" : "") + ". Older games put together from their lists: typical gap " + f.rebuilt.old.typicalMiss + " points in " + f.rebuilt.old.games + " games until 16 Dec, " + f.rebuilt.live.typicalMiss + " in " + f.rebuilt.live.games + " since.");
    console.log("Points added by the simulation: " + f.simulationShift.games + " games, miss changed by " + f.simulationShift.missChange + " a game (95%: " + f.simulationShift.ci.join(" to ") + "). Versions: " + JSON.stringify(f.versions));
  }
  const rt = report.ratings, pc = x => x == null ? "NaN" : (100 * x).toFixed(1) + "%", ex = report.exam;
  if (ex) {
    const l = (n, b) => console.log("  " + n + ": " + b.picks + " picks of " + b.games + " games, said " + pc(b.said) + ", came " + pc(b.came) + " (gap " + pc(b.gap) + " +-" + pc(b.gapSe) + "); error score " + b.score + ", bookmaker's own chance " + b.fairScore + "; 100 brought back " + b.back + " +-" + b.backSe + " on " + b.priced + " picks with a price; " + b.lines + " lines missed by: bookmaker " + b.line + ", our number " + b.number + ", pulled to the line " + b.pulled);
    console.log("EXAM " + ex.v + ", what the page said against what came:"); l("last night", ex.night); l("last " + ex.rule.days + " days", ex.month); l("before that", ex.before); Object.keys(ex.markets).forEach(k => { if (ex.markets[k].picks) l(k, ex.markets[k]); });
    console.log("  Said and came in steps: " + ex.bins.map(b => pc(b.said) + " -> " + pc(b.came) + " (" + b.n + ")").join(" | "));
    ex.alarms.forEach(a => console.log("::warning::EXAM ALARM " + a.kind + " " + a.market + ": " + a.why));
  }
  if (report.exam && report.exam.own && report.exam.own.picks) { const o = report.exam.own; console.log("EXAM of the honest chance alone: " + o.picks + " picks of " + o.games + " games, said " + pc(o.said) + ", came " + pc(o.came) + " (+-" + pc(o.gapSe) + "); 100 brought back " + o.back + " +-" + o.backSe + " on " + o.priced + " with a price"); }
  const ce = report.centre;
  if (ce) {
    const k = (n, x) => x.n && console.log("  " + n + ": " + x.n + " lines of " + x.games + " games, said " + pc(x.called) + ", came " + pc(x.won) + " (gap " + pc(x.gap) + " +-" + pc(x.gapSe) + "); error score " + x.score + ", bookmaker's own chance " + x.fairScore + " (" + x.vsFair + " +-" + x.vsFairSe + "); the chance shown until now said " + pc(x.oldCalled) + ", error score " + x.oldScore + " (" + x.vsOld + " +-" + x.vsOldSe + "). Steps: " + x.bins.map(b => pc(b.called) + " -> " + pc(b.won) + " (" + b.n + ")").join(" | "));
    console.log("CENTRE " + ce.v + (ce.hold ? " ON HOLD: " + ce.hold : "") + ", the better number pulled to the line, judged with what was known the day before:"); k("since " + new Date(ce.sinceMs).toISOString().slice(0, 16), ce.test); k("before", ce.before);
    console.log("  Results inside the 80% range: " + pc(ce.inRange) + ". Mix (share of the ratings: miss): " + JSON.stringify(ce.mix)); console.log("  By market (lines; miss of line, last five, ratings, better number, pulled): " + Object.keys(ce.miss).map(m => { const x = ce.miss[m]; return m + " " + [x.n, x.line, x.own, x.ratings, x.number, x.pulled].join(" "); }).join(" | "));
    console.log("  Share proven (+-): " + Object.keys(ce.params.trust).filter(m => !/\|/.test(m)).map(m => m + " " + ce.params.trust[m] + (ce.params.se[m] ? " +-" + ce.params.se[m] : "")).join(", ")); console.log("  Spread: " + JSON.stringify(Object.fromEntries(Object.entries(ce.params.spread).filter(e => !/\|/.test(e[0]))))); console.log("  Tenths (lines, low, said, high, came): " + ce.tenths.map(t => t.join(" ")).join(" | "));
  }
  if (!rt) console.log("Team ratings: none could be read in this run, so they were not judged.");
  else {
    const said = (name, x) => x.n ? name + ": " + x.n + " lines of " + x.games + " games, error score " + x.score + " (bookmaker's own chance " + x.fairScore + ", " + x.vsFair + " +-" + x.vsFairSe + "; against the live formula's honest chance on " + x.formulaN + " of them " + x.vsFormula + " +-" + x.vsFormulaSe + "). Picks from a chance of " + x.picks.filter(b => b.n).map(b => b.bar + ": " + pc(b.won) + " of " + b.n + " won, called " + pc(b.called)).join("; ") : name + ": none yet";
    console.log("Team ratings " + rt.v + " (" + rt.state + " since " + new Date(rt.sinceMs).toISOString().slice(0, 16) + "): " + rt.games + " saved games rated" + (rt.sameGameTwice ? ", " + rt.sameGameTwice + " lines of games saved under two names left out" : "") + (rt.missAll ? "; on " + rt.missAll.n + " finished lines the bookmaker's line missed by " + rt.missAll.line + ", the app's own number by " + rt.missAll.app + ", the ratings by " + rt.missAll.ratings + "; " + rt.share.part + " +-" + rt.share.se + " of their difference to the line came true" : "") + ".");
    console.log("  " + said("New games", rt.test)); console.log("  " + said("Older games", rt.before)); console.log("  Trust: " + JSON.stringify(Object.fromEntries(Object.entries(rt.params.trust).filter(e => !/\|/.test(e[0])))) + (rt.needs.length ? ". Still missing: " + rt.needs.join("; ") : "") + ".");
    console.log("  The app's own rating beside this one: " + (rt.app && rt.app.games ? rt.app.games + " games, typical gap " + rt.app.typical + " points, within one point in " + pc(rt.app.near) : "no game saved with one yet") + "." + (rt.app && rt.app.lastDay ? " Of the last day's " + rt.app.lastDay + " new games that could be rated, " + rt.app.lastDayOwn + " carry it." : ""));
    if (rt.app && rt.app.lastDay >= 10 && rt.app.lastDayOwn < rt.app.lastDay / 2) console.log("::warning::The app saved its own team rating with only " + rt.app.lastDayOwn + " of " + rt.app.lastDay + " new games: look at /evidence/v1/ratings and bbTeamRatings.");
    console.log("  On the right side of the line, by market (lines, won; picks from " + pc(rt.rule.play) + " on, won): " + Object.keys(rt.markets || {}).sort().map(k => { const m = rt.markets[k]; return k + " " + m.n + " " + pc(m.won) + "; " + m.picks + (m.picks ? " " + pc(m.picksWon) : ""); }).join(" | "));
    console.log("  By market (lines, line, app, ratings): " + Object.keys(rt.miss).sort().map(k => k + " " + [rt.miss[k].n, rt.miss[k].line, rt.miss[k].app, rt.miss[k].ratings].join(" ")).join(" | "));
  }
  console.log("Experiments: " + JSON.stringify(report.summary.byStatus));
  if (report.reconstructedInputs) console.log("Rebuilt (reconstructed) games in R2: " + JSON.stringify(report.reconstructedInputs));
  const rv = b => b && (b.reconstructionVersion || (b.reconstruction && b.reconstruction.version)) || "";
  const v3 = slim.filter(b => b && b.reconstructed === true && rv(b) === "BB-L5-RECONSTRUCT-V4").length;
  console.log("Rebuilt records usable (V4, regulation-only, windows cut in milliseconds): " + v3 + " · older rebuilds ignored (V1-V3): " + slim.filter(b => b && b.reconstructed === true && rv(b) !== "BB-L5-RECONSTRUCT-V4").length);
  const live = report.promotions ? Object.values(report.promotions.entries).filter(e => e.state === "CANARY" || e.state === "CHAMPION") : [];
  console.log("Live promotions: " + live.length + (live.length ? " (" + live.map(e => e.key + "=" + e.state).join(", ") + ")" : ""));
  report.experiments.filter(e => e.past && (e.status === "VALIDATED" || e.status === "PROMISING")).forEach(e => console.log("Held against the past seasons: " + e.scope + " " + e.candidate + " (" + e.status + "): " + e.past.why + (e.past.ok ? "." : " - not enough to go live.")));
  (report.promotionChanges || []).forEach(c => console.log("Promotion change: " + c.key + " " + c.from + " -> " + c.to + ": " + c.why));
  console.log("Report size: " + text.length + " bytes; compute " + report.runtimeMs + " ms");
  if (process.env.BB_EVIDENCE_OUT) fs.writeFileSync(process.env.BB_EVIDENCE_OUT, JSON.stringify(report, null, 2));
  if (DRY) {
    const sum = dryRunSummary(report, promotions, rows);
    const again = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined, past, rated, nowMs: report.generatedAtMs });
    const strip = r => { const c = JSON.parse(JSON.stringify(r)); delete c.generatedAtMs; delete c.runtimeMs; delete c.source; if (c.promotions) delete c.promotions.updatedAtMs; return JSON.stringify(c); };
    const first = BBEvidence.runAll(slim, { currentThreshold: thresholdMap(leagueThresholdTable(), rows), promotions: promotions || null, advancePromotions: promotions !== undefined, past, rated, nowMs: report.generatedAtMs });
    sum.deterministic = strip(first) === strip(again);
    let after = null;
    try { after = (await getJson(base + "/evidence/v1/promotions", user)).promotions; } catch (e) { after = { error: String(e && e.message || e) }; }
    sum.storedRegistryUnchanged = JSON.stringify(after) === regBefore;
    sum.requestsSent = sent.reduce((a, x) => { a[x] = (a[x] || 0) + 1; return a; }, {});
    sum.writesSent = sent.filter(x => !/^GET /.test(x) && !/\/lock\/v1\/unlock$/.test(x)).length;
    console.log("DRY RUN SUMMARY " + JSON.stringify(sum));
    const labOut = require(path.join(__dirname, "honest-lab.js")).lab(rows, report.generatedAtMs);
    Object.keys(labOut).forEach(k => console.log("HONEST LAB " + k + " " + JSON.stringify(labOut[k])));
    console.log("Dry run: nothing was written (writes sent: " + sum.writesSent + "; stored registry unchanged: " + sum.storedRegistryUnchanged + "; same evidence gives the same decisions: " + sum.deterministic + ").");
    if (sum.writesSent !== 0 || !sum.storedRegistryUnchanged || !sum.deterministic) throw new Error("dry-run validation failed");
    return 0;
  }
  if (promotions === undefined) { const r2 = JSON.parse(text); r2.promotions = null; text = JSON.stringify(r2); }
  const res = await fetch(base + "/evidence/v1/report", { method: "POST", headers: Object.assign({ "X-Engine-User": user, "Content-Type": "application/json", "X-Registry-Base": registryBase == null ? "none" : registryBase }, LOCK_TOKEN ? { "X-Engine-Proxy-Token": LOCK_TOKEN } : {}), body: text });
  const out = await res.json().catch(() => null);
  if (!res.ok || !out || out.ok !== true) throw new Error("upload failed: HTTP " + res.status + " " + (out && out.error || ""));
  console.log("Report stored in R2 (" + out.bytes + " bytes, history " + out.historyKey + ").");
  if (fetched || dropped || looked || !saved.loaded) {
    await saveBase(base, user, saved, report.engine);
  } else console.log("Learnt base unchanged: nothing new to save.");
  if (pack) await renewPack(base, user, pack, ids, listUp);
  return 0;
}

if (require.main === module) {
  main().then(code => process.exit(code || 0)).catch(e => { console.error("Evidence job failed: " + (e && e.message || e)); process.exit(1); });
}
module.exports = { thresholdMap, leagueThresholdTable, engineUser, workerBase, needsDownload, readRecords, listRecords, ordered, readRegistry, dryRunSummary, guardedFetch, pickRecordId, numbersMissing, fillFromTracker, pastSeasons, ratedGames };
