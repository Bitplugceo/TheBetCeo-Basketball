/* PART of index.html. */
let g_bbArchiveTrackerFails = 0;
let g_bbArchiveTrackerNextAt = 0;
function bbArchiveScheduleTrackerBackup() {
  if (bbArchiveIsPhone()) return;
  if (g_bbArchiveTrackerTimer) return;
  const wait = Math.max(12000, g_bbArchiveTrackerNextAt - Date.now());
  g_bbArchiveTrackerTimer = setTimeout(() => {
    g_bbArchiveTrackerTimer = null;
    bbArchivePushTrackerState(false).then(r => {
      if (r.ok) {
        g_bbArchiveTrackerFails = 0;
        g_bbArchiveTrackerNextAt = 0;
        return;
      }
      g_bbArchiveTrackerFails++;
      const backoff = Math.min(30 * 60000, 60000 * Math.pow(2, g_bbArchiveTrackerFails - 1));
      g_bbArchiveTrackerNextAt = Date.now() + backoff;
      bbArchiveLog("warning: tracker R2 backup did not finish — next try in " + Math.round(backoff / 60000) + " min (picks are safe on this device and in cloud sync)", { reason: r.reason });
      bbArchiveScheduleTrackerBackup();
    }).catch(() => {});
  }, wait);
}
async function bbArchiveBackupLedger(force) {
  if (!force && bbArchiveIsPhone()) return { ok: true, skipped: true, reason: "server_keeps_it" };
  if (g_bbArchiveLedgerInFlight) return { ok: false, reason: "in_flight" };
  let games = null;
  try {
    if (typeof bbStoreLoad === "function") games = bbStoreLoad(); else games = JSON.parse(localStorage.getItem("BB_TEAM_RESULTS_V1") || "{}");
  } catch (_e) {
    games = null;
  }
  if (games && typeof games === "object" && games.games && typeof games.games === "object" && !Array.isArray(games.games) && Object.keys(games).length <= 4) games = games.games;
  if (!games || typeof games !== "object" || !Object.keys(games).length) return { ok: true, skipped: true, reason: "no_ledger" };
  g_bbArchiveLedgerInFlight = true;
  try {
    const fp = await bbArchiveChecksum({ schema: BB_ARCHIVE_SCHEMA_LEDGER, source: "BB_TEAM_RESULTS_V1", games: games });
    if (!force) {
      const status = await bbArchivePull("status");
      const lt = status.ok && status.status && status.status.ledger && status.status.ledger.latest;
      if (lt && String(lt.fingerprint || "") === fp) return { ok: true, skipped: true, reason: "server_unchanged" };
    }
    const bins = [];
    let cur = {}, size = 0;
    Object.keys(games).sort().forEach(k => {
      const n = JSON.stringify(games[k]).length + k.length + 8;
      if (size + n > BB_ARCHIVE_LEDGER_PART_BYTES && Object.keys(cur).length) { bins.push(cur); cur = {}; size = 0; }
      cur[k] = games[k];
      size += n;
    });
    bins.push(cur);
    if (bins.length > BB_ARCHIVE_LEDGER_MAX_PARTS) {
      try { if (typeof triggerGlobalEngineAlert === "function") triggerGlobalEngineAlert("[archive] ledger needs more than " + BB_ARCHIVE_LEDGER_MAX_PARTS + " parts — backup refused"); } catch (_a) {}
      return { ok: false, reason: "too_many_parts" };
    }
    const runId = "L" + Date.now().toString(36) + "-" + fp.slice(7, 15);
    const sums = [];
    const savedAt = new Date().toISOString();
    for (let seq = 0; seq < bins.length; seq++) {
      const part = { chunkSchema: "bb-hist-ledger-chunks-v1", runId: runId, seq: seq, total: bins.length, savedAt: savedAt, fingerprint: fp, games: bins[seq] };
      if (seq === 0) part.head = { schema: BB_ARCHIVE_SCHEMA_LEDGER, source: "BB_TEAM_RESULTS_V1", gameCount: Object.keys(games).length };
      const p = await bbArchivePush("ledger-chunk", part);
      if (!p.ok) { bbArchiveLog("ledger part upload failed — previous pointer stays valid", { seq: seq, reason: p.reason }); return { ok: false, reason: "part_" + seq + "_" + p.reason }; }
      sums.push(p.checksum);
    }
    const merged = {};
    for (let seq = 0; seq < bins.length; seq++) {
      const r = await bbArchivePull("ledger-chunk?run=" + runId + "&seq=" + seq);
      if (!r.ok || !r.body || await bbArchiveChecksum(r.body) !== sums[seq] || (r.sha256 && r.sha256 !== bbArchiveHexOf(sums[seq]))) return { ok: false, reason: "readback_part_" + seq };
      Object.assign(merged, r.body.games);
    }
    const back = await bbArchiveChecksum({ schema: BB_ARCHIVE_SCHEMA_LEDGER, source: "BB_TEAM_RESULTS_V1", games: merged });
    if (back !== fp) return { ok: false, reason: "reassembly_fingerprint_mismatch" };
    const ptr = await bbArchivePull("ledger");
    if (!ptr.ok || !ptr.pointer || ptr.pointer.runId !== runId || Number(ptr.pointer.total) !== bins.length || String(ptr.pointer.fingerprint || "") !== fp)
      return { ok: false, reason: "pointer_not_updated" };
    return { ok: true, runId: runId, parts: bins.length, fingerprint: fp, checksum: fp };
  } finally {
    g_bbArchiveLedgerInFlight = false;
  }
}
function bbArchiveBoot() {
  if (!bbArchiveUser()) return;
  bbArchiveVerifyPendingPicks().catch(() => {});
  bbArchiveBackupLedger(false).catch(() => {});
  bbArchiveBackupConfigs(false).catch(() => {});
}
function bbArchiveResolveConfig(league, marketKey) {
  const lg = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
  const mk = String(marketKey || "ft").toLowerCase().trim();
  let keys = [];
  try { keys = Object.keys(typeof TUNABLE_PARAM_REGISTRY === "object" && TUNABLE_PARAM_REGISTRY || {}).sort(); } catch (_eK) {}
  const params = {};
  keys.forEach(k => {
    let v = null;
    try { v = typeof TUNABLE_PARAM_REGISTRY === "object" && TUNABLE_PARAM_REGISTRY && !TUNABLE_PARAM_REGISTRY[k] ? null : typeof getParam === "function" ? getParam(k, lg, mk) : null; } catch (_e) {}
    params[k] = v === undefined ? null : v;
  });
  let vol = null;
  try { const g = Number(getMarketVolLimit(lg, mk)); vol = Number.isFinite(g) && g > 0 ? g : null; } catch (_eV) {}
  let live = null;
  try { live = typeof getLiveConfigFingerprint === "function" ? String(getLiveConfigFingerprint(lg, mk) || "") : null; } catch (_eL) {}
  return { league: lg, market: mk, params: params, volatilityLimit: vol, liveFingerprint: live };
}
function bbArchiveBuildConfigSnapshot() {
  const tunables = {};
  try {
    const reg = typeof TUNABLE_PARAM_REGISTRY === "object" ? TUNABLE_PARAM_REGISTRY : {};
    Object.keys(reg).sort().forEach(k => {
      const e = reg[k];
      if (!e || typeof e !== "object") return;
      let resolved = e.value;
      try { if (typeof getParam === "function") { const r = getParam(k, "default", "ft"); if (r !== undefined && r !== null) resolved = r; } } catch (_eP) {}
      tunables[k] = { value: resolved === undefined ? null : resolved, min: e.min === undefined ? null : e.min, max: e.max === undefined ? null : e.max, learned: e.learned === true, appliesTo: Array.isArray(e.appliesTo) ? e.appliesTo.slice() : null };
    });
  } catch (_eReg) {}
  let overrides = null;
  try { overrides = JSON.parse(localStorage.getItem("BB_TUNABLE_PARAM_REGISTRY_V1") || "null"); } catch (_eOv) { overrides = null; }
  const fps = {};
  try { if (typeof getLiveConfigFingerprint === "function") fps.default_ft = String(getLiveConfigFingerprint("default", "ft") || ""); } catch (_eFp) {}
  return { schema: BB_ARCHIVE_SCHEMA_CONFIGS, tunables: tunables, overrides: overrides && typeof overrides === "object" ? overrides : null, configFingerprints: fps };
}
function bbArchiveStableConfigsBody(body) {
  return { schema: body.schema, tunables: body.tunables, overrides: body.overrides, configFingerprints: body.configFingerprints };
}
async function bbArchiveBackupConfigs(force) {
  if (!bbArchiveUser()) return { ok: false, reason: "no_user" };
  const body = bbArchiveBuildConfigSnapshot();
  const fp = await bbArchiveFingerprint(bbArchiveStableConfigsBody(body));
  if (!force) {
    let storedFp = "";
    try { storedFp = String(localStorage.getItem(BB_ARCHIVE_CONFIGS_FP_KEY) || ""); } catch (_e) {}
    if (storedFp === fp) return { ok: true, skipped: true, reason: "unchanged" };
    const status = await bbArchivePull("status");
    const srvFp = status.ok && status.status && status.status.configs && status.status.configs.latest ? String(status.status.configs.latest.fingerprint || "") : "";
    if (srvFp && srvFp === fp) {
      try { localStorage.setItem(BB_ARCHIVE_CONFIGS_FP_KEY, fp); } catch (_e) {}
      return { ok: true, skipped: true, reason: "server_unchanged" };
    }
  }
  const push = await bbArchivePush("configs", Object.assign({}, body, { savedAt: new Date().toISOString(), fingerprint: fp }));
  if (push.ok) {
    try { localStorage.setItem(BB_ARCHIVE_CONFIGS_FP_KEY, fp); } catch (_e) {}
  }
  return push;
}

setTimeout(function () { try { bbArchiveBoot(); } catch (_eBoot) {} }, 8000);
setInterval(function () { try { if (document.hidden) return; if (bbArchiveUser()) { window.__bbArchiveLastTick = Date.now(); bbArchiveVerifyPendingPicks().catch(() => {}); bbArchiveBackupConfigs(false).catch(() => {}); bbArchiveBackupLedger(false).catch(() => {}); } } catch (_eTick) {} }, 600000);
document.addEventListener("visibilitychange", function () { try { if (document.hidden || !bbArchiveUser()) return; var _now = Date.now(); if (window.__bbArchiveLastTick && _now - window.__bbArchiveLastTick < 600000) return; window.__bbArchiveLastTick = _now; bbArchiveVerifyPendingPicks().catch(() => {}); bbArchiveBackupConfigs(false).catch(() => {}); bbArchiveBackupLedger(false).catch(() => {}); } catch (_eVis) {} });

function loadTrackedPicks() {
return Array.isArray(AppState.tracker.state.activePicks) ? AppState.tracker.state.activePicks : [];
}
function saveTrackedPicks(picksArray) {
AppState.tracker.state.activePicks = picksArray;
AppState.tracker.state.updatedAt = (new Date).toISOString();
bbArchiveScheduleTrackerBackup();
return saveTrackerStateToLocal();
}
async function addTrackedPicks(newPicks) {
if (!Array.isArray(newPicks) || !newPicks.length) {
renderTrackedPicks();
return false;
}
const current = loadTrackedPicks();
const archived = Array.isArray(g_trackerState.archivedPicks) ? g_trackerState.archivedPicks : [];
let changed = false;
const accepted = [];
newPicks.forEach(raw => {
const p = {
...ensureTrackedPickKeys(raw)
};
if (p.diagnostics) {
p.godsEyeMemory = {
netA: p.diagnostics.netA,
netB: p.diagnostics.netB,
aVol: p.diagnostics.aVol,
bVol: p.diagnostics.bVol,
edgePct: p.edgePct,
edgePctUnit: p.edgePctUnit || "percent",
grade: p.confidenceGrade,
sampleTier: p.diagnostics.ftSampleTier || p.diagnostics.sampleTier || null,
trap: p.diagnostics.trap || false,
hasH2H: p.diagnostics.ftHasH2H || false,
volatilityRatio: bbStrictFinite(p.volatilityRatio) ? Number(p.volatilityRatio) : bbStrictFinite(p.volatilityDiagnostic?.ratio) ? Number(p.volatilityDiagnostic.ratio) : null,
marketVolatilityRatio: bbStrictFinite(p.volatilityRatio) ? Number(p.volatilityRatio) : bbStrictFinite(p.volatilityDiagnostic?.ratio) ? Number(p.volatilityDiagnostic.ratio) : null,
possProjection: p.diagnostics.possProjection ?? null,
anchorPull: p.diagnostics.anchorPull ?? null,
league: p.league || null,
marketKey: p.marketKey || null,
winProbability: p.winProbability ?? null
};
delete p.diagnostics;
delete p.massacre;
delete p.trackerFeedback;
delete p.teamMemory;
}
if (!p.signature) p.signature = makeTrackedSignature(p);
bbArchiveFlagPreview(p);
if (p.isShadow) {
engineDebug("addTrackedPicks: shadow pick not saved (no-play or unmatched event)", {
market: p.marketKey,
eventId: p.eventId || null,
pick: p.originalPredictionText || p.predictionText || p.pick || null
});
return;
}
const prisonKey = makeTrackerActiveMergeKey(p);
const _sameSlot = x => {
const eid = String(p.eventId || ""), xe = String(x && x.eventId || "");
return !!eid && !/^manual/i.test(eid) && eid === xe && String(x.marketKey || "") === String(p.marketKey || "") && String(x.side || "").toLowerCase() === String(p.side || "").toLowerCase() && trackedLineSegment(x) === trackedLineSegment(p);
};
let exactIdx = current.findIndex(x => makeTrackerActiveMergeKey(x) === prisonKey);
if (exactIdx === -1) exactIdx = current.findIndex(_sameSlot);
if (exactIdx !== -1) {
const existing = current[exactIdx];
if ([ "win", "loss", "push" ].includes(String(existing.resultStatus || "").toLowerCase())) {
engineDebug("addTrackedPicks: settled pick holds slot, new pick not saved", {
market: p.marketKey,
eventId: p.eventId,
existing: existing.resultStatus
});
return;
}
const resolved = resolveTrackedPick(existing, p);
current[exactIdx] = ensureTrackedPickKeys(resolved);
accepted.push(current[exactIdx]);
changed = changed || current[exactIdx] !== existing;
return;
}
/* Design: one pick per game and market. The pick made first stays with its line; a later run at another line adds no second row (the learner keeps every prediction). */
if (window.bbOnePick && !/^manual/i.test(String(p.eventId || "")) && window.bbOnePick.firstPick([ p.eventId ], p.marketKey)) {
engineDebug("addTrackedPicks: the pick published first stays for this game and market", {
market: p.marketKey,
eventId: p.eventId,
line: p.line
});
return;
}
let archivedIdx = archived.findIndex(x => makeTrackerActiveMergeKey(x) === prisonKey);
if (archivedIdx === -1) archivedIdx = archived.findIndex(_sameSlot);
if (archivedIdx !== -1) {
engineDebug("addTrackedPicks: new pick matches an already-archived pick, save blocked to avoid duplicate", {
market: p.marketKey,
eventId: p.eventId,
line: p.line,
archivedResult: archived[archivedIdx]?.resultStatus || null,
archivedSettledAt: archived[archivedIdx]?.settledAt || null
});
return;
}
/* made at or after the start of the game: no prediction any more */
const _made = new Date(p.createdAt).getTime(), _go = new Date(p.eventDate).getTime();
if (_made > 0 && _go > 0 && _made >= _go) return;
if (!(_made > 0) || !(_go > 0) && !(String(p.eventDate || "").trim() === "" && (!p.eventId || /^manual/i.test(String(p.eventId))))) {
engineDebug("addTrackedPicks: start time not known, not kept", { market: p.marketKey, eventId: p.eventId });
return;
}
current.unshift(p);
accepted.push(p);
changed = true;
});
let persistencePromise = null;
if (changed) persistencePromise = saveTrackedPicks(current);
renderTrackedPicks();
if (persistencePromise) await persistencePromise;
bbArchiveOnPicksChanged(accepted);
return changed;
}
function h2hGameTimeMs(g) {
if (!g) return 0;
const raw = g.ts != null && g.ts !== "" ? g.ts : g.date != null && g.date !== "" ? g.date : g.eventDate || 0;
if (typeof raw === "number" || typeof raw === "string" && /^\s*\d+(?:\.\d+)?\s*$/.test(raw)) {
const n = Number(raw);
if (!Number.isFinite(n) || n <= 0) return 0;
return n < 1e11 ? n * 1e3 : n;
}
const t = Date.parse(raw);
return Number.isFinite(t) && t > 0 ? t : 0;
}
function bbFirstScore() {
const v = Array.from(arguments).find(x => x != null && x !== "");
return bbStrictFinite(v) ? Number(v) : NaN;
}
function h2hGameTotalPts(g) {
if (!g) return NaN;
const a = bbFirstScore(g.scoreA, g.aFT, g.myFT);
const b = bbFirstScore(g.scoreB, g.bFT, g.oppFT);
return a >= 0 && b >= 0 && a + b > 0 ? a + b : NaN;
}
