/* PART of index.html. */
function _getCanaryHealth(league) {
if (league) return checkModelHealth(league);
return bbComputeModelHealthFromPicks(getLearningTrackedPicks().filter(p => [ "win", "loss" ].includes(bbTrackerPickOutcome(p)) && Number.isFinite(Date.parse(p.createdAt))));
}
function checkTunerCanaries() {
let canaries = {};
try {
canaries = JSON.parse(localStorage.getItem("BB_TUNER_CANARIES") || "{}");
} catch (e) {
engineDebug("checkTunerCanaries failed to load canaries", {
error: e?.message || String(e)
});
return;
}
if (!canaries || typeof canaries !== "object" || Array.isArray(canaries)) canaries = {};
Object.keys(canaries).forEach(scopeKey => {
const c = canaries[scopeKey];
if (!c || typeof c !== "object" || !Array.isArray(c.promotions)) { delete canaries[scopeKey]; return; }
if (c.resolved) return;
try {
const league = c.league || null;
const health = _getCanaryHealth(league);
if (!health) return;
const newSettledSinceApply = Math.max(0, (Number.isFinite(health.pickCount) ? health.pickCount : health.n) - (c.nAtApply || 0));
if (newSettledSinceApply < 8) return;
if (health.status === "degrading") {
/* what could not be stored is tried again with the next check; the trial stays open until then */
let stored = true;
c.promotions.forEach(p => {
const mk = c.marketKey && c.marketKey !== "multi" ? c.marketKey : undefined;
if (p.oldVerifiedAt || !league || !("oldVerifiedAt" in p)) { if (setTunableParam(p.key, p.old, league, p.oldVerifiedAt || (new Date).toISOString(), mk) === false) stored = false; return; }
/* the value came from the page before the trial: the league's own entry goes, so an update of the page counts again */
const lk = normalizeLeagueKey(league), own = (g_tunableParamLeagueOverrides[lk] || {})[p.key];
if (!own) return;
if (mk && own.marketOverrides) delete own.marketOverrides[mk]; else delete g_tunableParamLeagueOverrides[lk][p.key];
if (saveTunableParamLeagueOverrides() === false) stored = false;
});
if (!stored) return;
c.resolved = true;
c.outcome = "rolled_back";
c.resolvedAt = (new Date).toISOString();
engineDebug("Tuner canary auto-rolled-back due to win-rate drift", {
scopeKey: scopeKey,
health: health
});
} else if (newSettledSinceApply >= (c.canaryWindow || 20)) {
c.resolved = true;
c.outcome = "promoted";
c.resolvedAt = (new Date).toISOString();
engineDebug("Tuner canary window closed clean — proposal stays live", {
scopeKey: scopeKey,
health: health
});
}
} catch (e) { engineDebug("Tuner canary check failed", { scopeKey: scopeKey, error: e?.message || String(e) }); }
});
try {
localStorage.setItem("BB_TUNER_CANARIES", JSON.stringify(canaries));
} catch (e) {
engineDebug("Tuner canary save failed", {
error: e?.message || String(e)
});
}
}
