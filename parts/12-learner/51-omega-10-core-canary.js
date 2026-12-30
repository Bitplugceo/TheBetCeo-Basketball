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
const served = Object.assign({ offense: .5, h2h: .35, recency: 1, window: "last10" }, S.core.applied[key]);
const h = S.core.history.find(x => x && x.mkt === key);
const prior = h && h.from ? Object.assign({
offense: .5,
h2h: .35,
recency: 1,
window: "last10"
}, h.from, {
at: nowMs(),
rolledBack: true
}) : null;
if (prior && (prior.offense !== .5 || prior.h2h !== .35 || prior.recency !== 1 || prior.window !== "last10")) S.core.applied[key] = prior; else delete S.core.applied[key];
S.core.history.unshift({
at: nowMs(),
mkt: key,
from: served,
to: prior ? { offense: prior.offense, h2h: prior.h2h, recency: prior.recency, window: prior.window } : {
offense: .5,
h2h: .35,
recency: 1,
window: "last10"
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
function tunerAutopilot() {
if (S.level < 2 || probationActive()) return;
const settled = settledPlayCount();
if (S.tunerAuto.lastSettled > settled) S.tunerAuto.lastSettled = settled; /* old records were deleted */
if (settled - S.tunerAuto.lastSettled < 20) return;
const scopes = new Set;
try {
allRowsRaw().forEach(({b: b}) => {
const lg = String(b && b.league || "").trim();
if (lg) scopes.add(lg);
});
} catch (_e) {}
try {
const F = loadFacts();
(F.games || []).forEach(g => {
if (g.ut) scopes.add(String(g.ut));
});
} catch (_e) {}
let changed = 0, checked = 0;
for (const lg of scopes) {
if (checked >= 250) break;
checked++;
try {
const st = typeof getTunerProposalStatus === "function" ? getTunerProposalStatus(lg || null) : null;
if (st !== "PROPOSAL_READY" || typeof applyTunerProposal !== "function") continue;
const r = applyTunerProposal(lg || null);
S.tunerAuto.count++;
changed += r && r.ok ? 1 : 0;
S.tunerAuto.last = {
at: nowMs(),
league: lg || "global",
ok: !!(r && r.ok),
reason: r && r.reason || null
};
log("Tuner autopilot inspected " + (lg || "global") + (r && r.ok ? " and applied its validated proposal." : "; proposal was not applied: " + (r && r.reason || "not approved")));
} catch (e) {
log("Tuner autopilot error for " + (lg || "global") + ": " + String(e && e.message || e));
}
}
S.tunerAuto.lastSettled = settled;
S.tunerAuto.lastScanAt = nowMs();
S.tunerAuto.lastScanScopes = checked;
S.tunerAuto.lastScanChanges = changed;
save();
}
const sigm = x => 1 / (1 + Math.exp(-x)), logit = p => Math.log(p / (1 - p));
function eceOf(list) {
const bins = {};
list.forEach(x => {
const k = Math.min(4, Math.floor((x.p - .5) * 10));
(bins[k] = bins[k] || []).push(x);
});
let e = 0;
Object.values(bins).forEach(l => {
e += l.length / list.length * Math.abs(mean(l.map(x => x.p)) - mean(l.map(x => x.w)));
});
return e;
}
function logLoss(list, f) {
let s = 0;
list.forEach(x => {
const q = clamp(f(x.p), .02, .98);
s -= x.w ? Math.log(q) : Math.log(1 - q);
});
return s / Math.max(1, list.length);
}
async function fitPlattLite(list) {
let best = {
a: 1,
b: 0,
loss: Infinity
};
/* what stays the same for every a and b is worked out once */
const rows = list.map(x => [ x.p, logit(clamp(x.p, .02, .98)), x.w ]);
for (let a = .2; a <= 1.0001; a += .02) for (let b = -.8; b <= .2001; b += .02) {
await breath();
let sum = 0;
for (let i = 0; i < rows.length; i++) {
const q = clamp(Math.min(rows[i][0], sigm(a * rows[i][1] + b)), .02, .98);
sum -= rows[i][2] ? Math.log(q) : Math.log(1 - q);
}
const l = sum / Math.max(1, rows.length) + .02 * ((a - 1) * (a - 1) + b * b);
if (l < best.loss) best = {
a: +a.toFixed(2),
b: +b.toFixed(2),
loss: l
};
}
return best;
}
const calApply = (fit, p) => Math.min(p, sigm(fit.a * logit(clamp(p, .02, .98)) + fit.b));
function calibRows(all) {
const eligible = (Array.isArray(all) ? all : []).filter(({b: b, m: m}) => {
if (!b || !m || String(m.decision).toUpperCase() !== "PLAY" || !/^(WIN|LOSS)$/i.test(String(m.result || ""))) return false;
if (!fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(Number(b.capturedAtMs) < Number(b.eventDateMs))) return false;
if (!b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning) return false;
if (!b.eventId || !b.eventKey || !histCompetition(b).id) return false;
if (!(fin(m.winProbabilityRaw) || fin(m.winProbability))) return false;
return true;
});
return latestPerEventMarket(eligible).map(({b: b, m: m}) => {
const raw = fin(m.winProbabilityRaw) ? Number(m.winProbabilityRaw) : Number(m.winProbability);
const push = fin(m.pushProbability) ? Number(m.pushProbability) : 0;
const p0 = raw > 1 && raw <= 100 ? raw / 100 : raw, p = p0 / (1 - push);
if (!(p0 > 0 && p0 <= 1 && push >= 0 && push < 1 && p > .5 && p < 1)) return null;
const settledMs = Date.parse(String(m.settledAt || ""));
return {
p: clamp(p, .02, .98),
w: /^WIN$/i.test(m.result) ? 1 : 0,
t: Number(b.eventDateMs),
settledMs: Number.isFinite(settledMs) ? settledMs : NaN,
eventKey: String(b.eventKey),
marketKey: String(m.marketKey || "")
};
}).filter(Boolean).sort((x, y) => x.t - y.t);
}
async function refitCalibration(cal) {
const n = cal.length, fit = {
at: nowMs(),
n: n,
active: false,
a: 1,
b: 0,
rawEce: cal.length ? +eceOf(cal).toFixed(3) : null
};
if (n < 60) {
fit.note = "Need 60+ settled PLAY WIN/LOSS rows with a stored probability; have " + n + ".";
return fit;
}
const byEvent = new Map;
cal.forEach(row => {
if (!row || !row.eventKey || !Number.isFinite(Number(row.t)) || !Number.isFinite(Number(row.settledMs))) return;
const key = String(row.eventKey);
if (!byEvent.has(key)) byEvent.set(key, {
eventKey: key,
eventMs: Number(row.t),
rows: []
});
const group = byEvent.get(key);
group.eventMs = Math.min(group.eventMs, Number(row.t));
group.rows.push(row);
});
const events = Array.from(byEvent.values()).sort((a, b) => a.eventMs - b.eventMs || a.eventKey.localeCompare(b.eventKey));
fit.distinctEvents = events.length;
if (events.length < 2) {
fit.note = "Need at least two distinct verified games to keep event groups on opposite sides of a chronological holdout.";
return fit;
}
const cut = Math.max(1, Math.min(events.length - 1, Math.floor(events.length * .6)));
const holdoutStartMs = events[cut].eventMs;
const train = events.slice(0, cut).flatMap(g => g.rows).filter(r => Number(r.settledMs) < holdoutStartMs);
const hold = events.slice(cut).flatMap(g => g.rows);
fit.trainEvents = cut;
fit.holdoutEvents = events.length - cut;
fit.holdoutStartMs = holdoutStartMs;
fit.trainN = train.length;
fit.holdN = hold.length;
if (train.length < 30 || hold.length < 20) {
fit.note = "Insufficient event-separated holdout: need 30 training rows and 20 later-game rows; have " + train.length + "/" + hold.length + ".";
return fit;
}
const gap = mean(train.map(x => x.p)) - mean(train.map(x => x.w));
fit.gap = +gap.toFixed(3);
if (gap <= .01) {
fit.note = "Not over-confident; no shrink needed.";
return fit;
}
const tf = await fitPlattLite(train);
const holdRaw = eceOf(hold), holdCal = eceOf(hold.map(x => ({
p: calApply(tf, x.p),
w: x.w
})));
const llRaw = logLoss(hold, p => p), llCal = logLoss(hold, p => calApply(tf, p));
fit.holdRawEce = +holdRaw.toFixed(3);
fit.holdCalEce = +holdCal.toFixed(3);
fit.holdRawLogLoss = +llRaw.toFixed(4);
fit.holdCalLogLoss = +llCal.toFixed(4);
fit.active = holdCal < holdRaw && llCal <= llRaw + 1e-6;
if (fit.active) {
const tested = train.concat(hold), full = fitPlattLite(tested);
const last = await full;
fit.a = last.a;
fit.b = last.b;
fit.calEce = +eceOf(tested.map(x => ({
p: calApply(last, x.p),
w: x.w
}))).toFixed(3);
}
fit.note = fit.active ? "Shrink applied after event-grouped chronological holdout: ECE " + (holdRaw * 100).toFixed(1) + " → " + (holdCal * 100).toFixed(1) + " pts; log loss did not worsen." : "Fit did not beat raw probabilities on later whole games — left off.";
return fit;
}
function calibrate(pRaw, push) {
const f = S.calibFit;
if (!f || !f.active || S.level < 2 || !fin(pRaw)) return null;
const ps = fin(push) ? Number(push) : 0, cond = Number(pRaw) / (1 - ps);
if (!(ps >= 0 && ps < 1 && Number(pRaw) > 0 && Number(pRaw) <= 1)) return null;
if (!(cond > .5 && cond < 1)) return null;
const q = calApply(f, cond);
return {
p: +(Math.max(.45, q) * (1 - ps)).toFixed(4),
raw: Number(pRaw)
};
}
let settleBusy = false;
