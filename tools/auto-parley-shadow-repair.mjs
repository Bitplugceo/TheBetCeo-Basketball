import fs from "node:fs";
const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-AP-SHADOW-REUSE-95K-V1";
if (page.includes(marker)) { console.log("Auto Parley shadow repair already applied."); process.exit(0); }
function replaceExactly(oldText, newText, label) {
  const n = page.split(oldText).length - 1;
  if (n !== 1) throw new Error(label + ": expected exactly one occurrence, found " + n);
  page = page.replace(oldText, newText);
}
const lines = (...x) => x.join("\n");

/* Remove the unmapped-competition paragraph from the visible picker; keep a quiet debug warning. */
const unmatchedNote = /if \(day\.unmatched\.length\) \{ var _unmapped = day\.unmatched\.slice\(0, 8\)[\s\S]*?\}\nif \(day\.failedPages\.length\)/g;
const unmatchedMatches = [...page.matchAll(unmatchedNote)];
if (unmatchedMatches.length !== 1) throw new Error("unmapped-competition note: expected one block, found " + unmatchedMatches.length);
page = page.replace(unmatchedNote,
  'if (day.unmatched.length) { try { bbApLog("WARN", "Cloudbet competitions are not mapped to the engine league registry", { count: day.unmatched.length }); } catch (_unmappedLog) {} }\nif (day.failedPages.length)');

/* Fixed viewport menu. Moving it to body escapes the toolbar's stacking/clipping context. */
replaceExactly(
  lines("#apDayMenu{",
    "display:none;position:absolute;top:calc(100% + 4px);left:0;z-index:52;",
    "background:#1e1e1e;border:1px solid #444;border-radius:10px;",
    "min-width:120px;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.45);",
    "}"),
  lines("#apDayMenu{",
    "display:none;position:fixed;top:0;left:0;z-index:2147483000;",
    "background:#1e1e1e;border:1px solid #444;border-radius:10px;",
    "min-width:120px;max-width:calc(100vw - 16px);max-height:calc(100vh - 16px);",
    "overflow-y:auto;overscroll-behavior:contain;box-shadow:0 8px 24px rgba(0,0,0,.45);",
    "}"),
  "fixed viewport day menu CSS"
);

const oldDayHandlers = lines(
  '$("apDayBtn").addEventListener("click", function(e) {',
  "e.stopPropagation();",
  'var menu = $("apDayMenu");',
  'menu.classList.toggle("open");',
  "});",
  '$("apDayMenu").addEventListener("click", function(e) {',
  'var b = e.target && e.target.closest && e.target.closest("button");',
  "if (!b) return;",
  "setDay(Number(b.dataset.d) === 1 ? 1 : 0);",
  '$("apDayMenu").classList.remove("open");',
  "});",
  'document.addEventListener("click", function() {',
  'var menu = $("apDayMenu");',
  'if (menu) menu.classList.remove("open");',
  "});"
);
const newDayHandlers = lines(
  "function positionApDayMenu() {",
  '  var menu = $("apDayMenu"), btn = $("apDayBtn");',
  '  if (!menu || !btn || !menu.classList.contains("open")) return;',
  "  var r = btn.getBoundingClientRect(), vw = Math.max(320, window.innerWidth || 320), vh = Math.max(320, window.innerHeight || 320);",
  '  menu.style.position = "fixed"; menu.style.right = "auto"; menu.style.bottom = "auto"; menu.style.transform = "none";',
  '  menu.style.width = Math.max(120, Math.round(r.width)) + "px";',
  '  menu.style.maxWidth = Math.max(120, vw - 16) + "px";',
  '  menu.style.maxHeight = Math.max(100, vh - 16) + "px";',
  '  menu.style.left = "8px"; menu.style.top = "8px";',
  "  var mr = menu.getBoundingClientRect(), mw = Math.min(mr.width || 120, vw - 16), mh = Math.min(mr.height || 90, vh - 16);",
  "  var left = Math.max(8, Math.min(r.left, vw - mw - 8));",
  "  var top = r.bottom + 4;",
  "  if (top + mh > vh - 8) top = r.top - mh - 4;",
  "  top = Math.max(8, Math.min(top, vh - mh - 8));",
  '  menu.style.left = Math.round(left) + "px"; menu.style.top = Math.round(top) + "px";',
  "}",
  "function closeApDayMenu() {",
  '  var menu = $("apDayMenu");',
  '  if (menu) menu.classList.remove("open");',
  "}",
  "function openApDayMenu() {",
  '  var menu = $("apDayMenu");',
  "  if (!menu) return;",
  "  if (menu.parentNode !== document.body) document.body.appendChild(menu);",
  '  menu.classList.add("open");',
  "  positionApDayMenu();",
  "}",
  '$("apDayBtn").addEventListener("click", function(e) {',
  "  e.stopPropagation();",
  '  var menu = $("apDayMenu");',
  '  if (menu && menu.classList.contains("open")) closeApDayMenu(); else openApDayMenu();',
  "});",
  '$("apDayMenu").addEventListener("click", function(e) {',
  "  e.stopPropagation();",
  '  var b = e.target && e.target.closest && e.target.closest("button");',
  "  if (!b) return;",
  "  setDay(Number(b.dataset.d) === 1 ? 1 : 0);",
  "  closeApDayMenu();",
  "});",
  'document.addEventListener("click", function(e) {',
  '  var menu = $("apDayMenu"), btn = $("apDayBtn");',
  '  if (!menu || !menu.classList.contains("open")) return;',
  "  if (menu.contains(e.target) || btn && (btn === e.target || btn.contains(e.target))) return;",
  "  closeApDayMenu();",
  "});",
  'window.addEventListener("resize", positionApDayMenu, { passive: true });',
  'window.addEventListener("scroll", positionApDayMenu, true);'
);
replaceExactly(oldDayHandlers, newDayHandlers, "fixed-position date menu interaction");

/* Only exact, recent, fully verified learner shadow records can be used as cache entries. */
const shadowHelper = lines(
  "function apShadowNormalizeName(v) {",
  '  return String(v == null ? "" : v).toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().replace(/\\s+/g, " ");',
  "}",
  "function apShadowNormalizeId(v) {",
  '  return String(v == null ? "" : v).trim().replace(/^sr:match:/i, "").toLowerCase();',
  "}",
  "async function apEnsureShadowVaultReady() {",
  "  var st = window.__bbALState;",
  "  if (!st || !Array.isArray(st.batches)) return false;",
  "  if (st.vault && st.vault.lastRestoreAt) return true;",
  "  try {",
  '    if (typeof window.bbALVaultRestore === "function") await withTimeout(window.bbALVaultRestore(false), 15000);',
  "  } catch (_restoreErr) {}",
  "  if (st.vault && st.vault.lastRestoreAt) return true;",
  "  try { return await waitFor(function () { var v = window.__bbALState && window.__bbALState.vault; return !!(v && v.lastRestoreAt); }, 8000, 250); }",
  "  catch (_waitErr) { return false; }",
  "}",
  "function apShadowSlatePicksFor(g) {",
  "  if (!g) return null;",
  "  var st = window.__bbALState, rows = st && Array.isArray(st.batches) ? st.batches : [];",
  "  if (!rows.length) return null;",
  "  var now = Date.now(), ko = Number(startMs(g)), maxAge = 36 * 36e5;",
  "  if (!(Number.isFinite(ko) && ko > now)) return null;",
  '  var league = String(g.league || "").toLowerCase();',
  '  try { if (typeof normalizeLeagueKey === "function") league = String(normalizeLeagueKey(league) || league).toLowerCase(); } catch (_normLeague) {}',
  "  var gid = apShadowNormalizeId(g.value || g.eventId || g.srMatchId);",
  '  var gh = apShadowNormalizeName(g.home), ga = apShadowNormalizeName(g.away);',
  "  var best = null;",
  "  rows.forEach(function (b) {",
  "    if (!b || b.shadowSlate !== true || !b.fastInputs || b.fastInputs.verified !== true) return;",
  '    if (String(b.originalPredictionIntegrity || "") !== "VERIFIED" || !window.__bbALBridge || typeof window.__bbALBridge.snapshotHashValid !== "function" || !window.__bbALBridge.snapshotHashValid(b.originalPredictionSnapshot)) return;',
  "    if (b.eventDateVerified !== true || b.eventIdentityVerified !== true || b.homeAwayReversedWarning === true) return;",
  '    if (String(b.roleA || "unknown") !== "home" && String(b.roleA || "unknown") !== "away") return;',
  '    var bl = String(b.league || "").toLowerCase();',
  '    try { if (typeof normalizeLeagueKey === "function") bl = String(normalizeLeagueKey(bl) || bl).toLowerCase(); } catch (_normBatchLeague) {}',
  "    if (!league || bl !== league) return;",
  '    var captured = Number(b.capturedAtMs) || Date.parse(String(b.capturedAt || ""));',
  '    var be = Number(b.eventDateMs) || Date.parse(String(b.eventDate || ""));',
  "    if (!(Number.isFinite(captured) && captured > 0 && captured < be && be > now && now - captured >= 0 && now - captured <= maxAge)) return;",
  "    if (Math.abs(be - ko) > 2 * 36e5) return;",
  '    var bh = apShadowNormalizeName(b.homeTeam), ba = apShadowNormalizeName(b.awayTeam);',
  "    if (!gh || !ga || !bh || !ba || gh !== bh || ga !== ba) return;",
  '    var bid = apShadowNormalizeId(b.eventId), sameId = !!(gid && bid && gid === bid);',
  "    if (!sameId && Math.abs(be - ko) > 90 * 60e3) return;",
  "    if (!Array.isArray(b.markets) || !b.markets.length) return;",
  "    if (!best || captured > best.capturedAtMs) best = { batch: b, capturedAtMs: captured, eventMs: be };",
  "  });",
  "  if (!best) return null;",
  "  var batch = best.batch, fm = batch.fixtureMeta && typeof batch.fixtureMeta === \"object\" ? batch.fixtureMeta : {};",
  "  var picks = batch.markets.filter(function (m) { return m && m.marketKey && (m.pick != null || m.projection != null); }).map(function (m) {",
  '    var pick = String(m.pick || "NO PLAY");',
  '    var feat = m.features && typeof m.features === "object" ? m.features : {};',
  "    return {",
  "      marketKey: String(m.marketKey), name: String(m.marketName || m.marketKey).trim(), marketName: String(m.marketName || m.marketKey).trim(),",
  "      pick: pick, displayPick: pick, line: m.line == null ? null : Number(m.line), displayLineUsed: m.line == null ? null : Number(m.line),",
  "      proj: m.projection == null ? null : Number(m.projection), projection: m.projection == null ? null : Number(m.projection),",
  "      edge: m.edge == null ? null : Number(m.edge), rawEdge: m.rawEdge == null ? null : Number(m.rawEdge),",
  "      winProbability: m.winProbability == null ? null : Number(m.winProbability), pushProbability: m.pushProbability == null ? 0 : Number(m.pushProbability),",
  '      confidence: String(m.confidence || "UNRATED"), confidenceDisplay: String(m.confidence || "UNRATED"),',
  "      marketPrice: m.odds == null ? null : Number(m.odds), odds: m.odds == null ? null : Number(m.odds),",
  '      side: m.side || "", noPlayReason: String(m.reason || ""), note: String(m.reason || ""),',
  "      leagueAllowed: m.leagueAllowed !== false, isLock: feat.isLock === true, fullModel: feat.fullModel === false ? false : true,",
  "      projectionOnly: feat.projectionOnly === true, sportyBook: m.sportyBook || null,",
  "      modelVersion: m.modelVersion || batch.modelVersion || null, configFingerprint: m.configFingerprint || \"\"",
  "    };",
  "  });",
  "  if (!picks.length) return null;",
  '  var sportyId = String(fm.sportyEventId || fm.sportyMatchId || fm.srMatchId || fm.sr_match_id || "").trim();',
  "  var meta = Object.assign({}, fm, {",
  '    eventId: String(batch.eventId || g.value || ""), cloudbetEventId: String(g.value || ""),',
  '    homeTeam: String(batch.homeTeam || g.home || ""), awayTeam: String(batch.awayTeam || g.away || ""),',
  "    eventDate: batch.eventDate || new Date(best.eventMs).toISOString(),",
  "    competitionId: batch.competitionId || fm.competitionId || null,",
  "    sportyEventId: sportyId, srMatchId: sportyId",
  "  });",
  '  return { picks: picks, meta: meta, batchId: String(batch.id || ""), capturedAtMs: best.capturedAtMs, ageMs: now - best.capturedAtMs };',
  "}"
);
const pendingAt = page.indexOf("function pendingFor(dk) {");
if (pendingAt < 0) throw new Error("pendingFor insertion point not found");
if (page.includes("function apShadowSlatePicksFor(g)")) throw new Error("shadow reuse helper already exists without marker");
page = page.slice(0, pendingAt) + shadowHelper + "\n" + page.slice(pendingAt);

replaceExactly(lines(
  "if (_tracked) {",
  'g.src = "tracked"; /* AP-REUSE-TRACKED-V1: already predicted, nothing is fetched or re-run */',
  "await apFinishGame(g, _tracked.picks, _tracked.meta);",
  "return;",
  "}",
  'g.src = "";'
), lines(
  "if (_tracked) {",
  'g.src = "tracked"; /* AP-REUSE-TRACKED-V1: already predicted, nothing is fetched or re-run */',
  "await apFinishGame(g, _tracked.picks, _tracked.meta);",
  "return;",
  "}",
  "var _shadowCached = null;",
  "try { _shadowCached = apShadowSlatePicksFor(g); } catch (_shadowReadErr) { _shadowCached = null; }",
  "if (_shadowCached) {",
  'g.src = "shadow";',
  "g.shadowBatchId = _shadowCached.batchId;",
  "g.shadowCapturedAtMs = _shadowCached.capturedAtMs;",
  'bbApLog("INFO", "verified precomputed shadow prediction reused — full stats fetch and engine run skipped", {',
  'league: g.league || "", home: g.home || "", away: g.away || "", batchId: _shadowCached.batchId,',
  "ageMinutes: Math.round(_shadowCached.ageMs / 60000), markets: _shadowCached.picks.length",
  "});",
  "await apFinishGame(g, _shadowCached.picks, _shadowCached.meta);",
  "return;",
  "}",
  'g.src = "";'
), "reuse shadow predictions before full engine run");

replaceExactly(lines(
  "acquireWake();",
  "apIntentSet();",
  "try {",
  "for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {"
), lines(
  "acquireWake();",
  "apIntentSet();",
  "try {",
  "var _shadowVaultReady = await apEnsureShadowVaultReady();",
  'if (!_shadowVaultReady) bbApLog("WARN", "learner shadow vault not yet available; missing fixtures will use the normal prediction path", {});',
  "for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {"
), "restore shadow vault before Auto Parley scans");

replaceExactly(lines(
  "matchSportyTournamentToLeague: matchSportyTournamentToLeague,",
  "bbAllLeaguesForDay: bbAllLeaguesForDay,"
), lines(
  "matchSportyTournamentToLeague: matchSportyTournamentToLeague,",
  "shadowSlatePicksFor: apShadowSlatePicksFor,",
  "bbAllLeaguesForDay: bbAllLeaguesForDay,"
), "expose shadow cache matcher for verification");

replaceExactly("window.__bbALBridge = {\npurgeUnsettled: bbALPurgeUnsettled,\ndeleteBatches: bbALDeleteBatches,", "window.__bbALBridge = {\nsnapshotHashValid: bbALSnapshotHashValid,\npurgeUnsettled: bbALPurgeUnsettled,\ndeleteBatches: bbALDeleteBatches,", "expose read-only learner snapshot validator");
/* The owner-locked once-per-game background capture rule is preserved. */

page = page.replace("</body>", "\n<!-- " + marker + " -->\n</body>");
fs.writeFileSync(file, page, "utf8");
console.log("Applied unmapped-note removal, fixed date menu, shadow-cache reuse and six-hour refresh.");
