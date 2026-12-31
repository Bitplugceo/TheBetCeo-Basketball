/* PART of index.html. Inside installBBOmega, piece 10 of 19. */
function coreCanary() {
const c = S.core.canary;
if (!c) return;
const key = c.mkt;
const parts = String(key).split("|"), mkt = parts.pop(), lg = parts.join("|");
const _scopeParts = lg.split("|COMP:");
const _scopeLeague = _scopeParts[0] || "";
const _scopeComp = _scopeParts[1] || "";
const rows = latestPerEventMarket(allRowsRaw().filter(({b: b, m: m}) => m.marketKey === mkt && (!lg || (norm(b && b.league) || "unknown") === _scopeLeague && compOf(b) === _scopeComp) && fin(m.actualValue) && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && m.settledAt && Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")) && b.capturedAtMs >= c.at)).map(r => Math.abs(Number(r.m.actualValue) - (fin(r.m.projection) ? Number(r.m.projection) : Number(r.m.baseProjection)))).filter(Number.isFinite);
if (rows.length < 25) return;
const mae = mean(rows), se = sdOf(rows) / Math.sqrt(rows.length);
var _frzG9 = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzRB = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
if (c.baseMae != null && mae > c.baseMae + Math.max(.5, 1.5 * se) && _frzRB) {
if (_frzG9 && _frzG9.blocked) _frzG9.blocked("OMEGA", "core canary rollback for " + key);
log("OVERHAUL FREEZE: core canary rollback for " + key.toUpperCase() + " is recommended (forward MAE " + mae.toFixed(2) + " vs " + c.baseMae.toFixed(2) + " before) but was blocked by the overhaul freeze; active settings and canary retained.");
} else if (c.baseMae != null && mae > c.baseMae + Math.max(.5, 1.5 * se)) {
const served = Object.assign({ offense: .5, h2h: .35, recency: 1, window: "last5" }, S.core.applied[key]);
const h = S.core.history.find(x => x && x.mkt === key);
const prior = h && h.from ? Object.assign({
offense: .5,
h2h: .35,
recency: 1,
window: "last5"
}, h.from, {
at: nowMs(),
rolledBack: true
}) : null;
if (prior && (prior.offense !== .5 || prior.h2h !== .35 || prior.recency !== 1 || prior.window !== "last5")) S.core.applied[key] = prior; else delete S.core.applied[key];
S.core.history.unshift({
at: nowMs(),
mkt: key,
from: served,
to: prior ? { offense: prior.offense, h2h: prior.h2h, recency: prior.recency, window: prior.window } : {
offense: .5,
h2h: .35,
recency: 1,
window: "last5"
},
why: "Canary rollback: forward holdout deterioration exceeded the rollback threshold."
});
log("CANARY ROLLBACK (" + key.toUpperCase() + "): accuracy after the change was " + mae.toFixed(2) + " vs " + c.baseMae.toFixed(2) + " before. The earlier test setting is back. Live picks never used it.");
} else if (c.baseMae != null) log("Canary passed (" + key.toUpperCase() + "): " + rows.length + " results, error " + mae.toFixed(2) + " vs " + c.baseMae.toFixed(2) + " before."); else log("Canary evidence incomplete (" + key.toUpperCase() + "): " + rows.length + " forward results, but no valid pre-change baseline was available; this is NOT recorded as a pass.");
if (!(_frzRB && c.baseMae != null && mae > c.baseMae + Math.max(.5, 1.5 * se))) S.core.canary = null;
save();
}
function coreWeight(kind, def, league, mkt, competitionId) {
try {
if (S.level < 3) return def;
const mk = String(mkt || "").toLowerCase(), lg = norm(league || "");
const ap = S.core.applied || {};
let comp = competitionId == null ? "" : String(competitionId);
if (!comp) {
try {
const d = typeof AppState !== "undefined" ? AppState.context?.data : null;
comp = typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(d) : "";
} catch (_eComp) {}
}
const a = lg ? ap[lg + "|COMP:" + comp + "|" + mk] : null;
if (!a) return def;
const v = kind === "offense" ? a.offense : kind === "h2h" ? a.h2h : kind === "recency" ? a.recency : kind === "window" ? a.window : null;
return v == null ? def : typeof v === "number" ? Number.isFinite(v) ? v : def : kind === "window" && typeof v === "string" ? v : def;
} catch (_e) {
return def;
}
}
