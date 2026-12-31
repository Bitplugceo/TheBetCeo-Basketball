/* PART of index.html. */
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

