/* PART of index.html. Inside installBBOmega, piece 9 of 19. */
const compOf = b => {
if (b && String(b.league || "").toLowerCase().includes("ncaa") && b.competitionId) return String(b.competitionId).trim();
const f = b && b.fixtureMeta || {}, c = f.competition || f.comp || f.tournament || f.uniqueTournament || {};
const v = f.competitionId || f.competitionID || f.competition_id || f.tournamentId || f.uniqueTournamentId || c.id || c.uid || c.competitionId || b && b.competitionId;
return v == null ? "" : String(v).trim();
};
async function runCoreLab() {
const out = {
leagues: {},
leagueProgress: {}
};
const lgOf = b => norm(b && b.league) || "unknown";
const raw = allRowsRaw().filter(({b: b, m: m}) => Object.prototype.hasOwnProperty.call(SID, String(m.marketKey || "").toLowerCase()) && fin(m.actualValue) && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && m.settledAt && Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")));
const latest = latestPerEventMarket(raw);
const settledByMkt = new Map;
const settledAdd = (mkt, scope, id) => {
const mkKey = String(mkt || "").toLowerCase();
if (!Object.prototype.hasOwnProperty.call(SID, mkKey) || !scope) return;
const byScope = settledByMkt.get(mkKey) || new Map;
settledByMkt.set(mkKey, byScope);
const set = byScope.get(scope) || new Set;
byScope.set(scope, set);
if (id) {
set.add(id);
const all = byScope.get("__all") || new Set;
byScope.set("__all", all);
all.add(id);
}
};
allRowsRaw().forEach(({b: b, m: m}) => {
if (!b || !m) return;
if (!/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return;
const dateMs = Number(b.eventDateMs);
if (!Number.isFinite(dateMs) || dateMs <= 0) return;
const id = b.eventIdVerified && b.eventId ? String(b.eventId) : norm(b.league) + "|" + norm(b.homeTeam) + "|" + norm(b.awayTeam) + "|" + new Date(dateMs).toISOString().slice(0, 10);
settledAdd(m.marketKey, lgOf(b) + "|COMP:" + compOf(b), id);
});
try {
const _tst = typeof bbALGetLegacyTrackerState === "function" ? bbALGetLegacyTrackerState() : null;
[ "activePicks", "archivedPicks" ].forEach(k => {
const list = _tst && Array.isArray(_tst[k]) ? _tst[k] : [];
list.forEach(p => {
if (!p || !/^(win|loss|push)$/i.test(String(p.resultStatus || ""))) return;
const mk = typeof bbALLegacyMarketKey === "function" ? bbALLegacyMarketKey(p.marketKey) : String(p.marketKey || "").toLowerCase();
const dateMs = Date.parse(String(p.eventDate || "")) || 0;
if (!dateMs) return;
const lg = norm(p.league) || "unknown";
const eid = String(p.eventId || "").trim();
const id = eid && !/^manual-/i.test(eid) ? eid : lg + "|" + norm(p.homeTeam) + "|" + norm(p.awayTeam) + "|" + new Date(dateMs).toISOString().slice(0, 10);
settledAdd(mk, lg, id);
});
});
} catch (_sgTrk) {}
const settledCountFor = (mkt, scope) => {
const byScope = settledByMkt.get(String(mkt || "").toLowerCase());
if (!byScope) return 0;
if (scope == null) return byScope.has("__all") ? byScope.get("__all").size : 0;
return (byScope.get(scope) || new Set).size;
};
const minGamesFor = () => 120;
const fitScope = async (rows, scopeKey, mkt, gateN) => {
const N = rows.length, minGames = minGamesFor(mkt);
const settledN = Number.isFinite(Number(gateN)) ? Number(gateN) : N;
const qxN = rows.filter(r => r.s && r.s.src === "qx-store").length;
const srcTxt = qxN ? " " + qxN + " of these use score series rebuilt from the verified game store (strictly pre-game results only)." : "";
const res = {
n: settledN,
fitN: N,
status: "GATHERING",
note: "Need " + minGames + "+ settled games; have " + settledN + " settled (" + N + " with full replay inputs)." + srcTxt
};
if (N >= 40) {
const cut = Math.floor(N * .6), grid = [];
const h2hRows = rows.filter(r => Math.min(r.s.aH.length, r.s.bH.length) >= 3).length, hcGrid = h2hRows >= 60 ? [ .35, .27, .42, .2, .5, .6, .1 ] : [ .35 ];
[ 1, 0.85, 0.7 ].forEach(rho => [ .5, .4, .6, .3, .7 ].forEach(wo => hcGrid.forEach(hc => grid.push({
wo: wo,
hc: hc,
rho: rho
}))));
res.h2hRows = h2hRows;
res.combos = grid.length + 1;
const _holdRows = rows.slice(cut);
const _holdCaps = _holdRows.map(r => Number(r.cap)).filter(Number.isFinite);
const _minHoldCap = _holdCaps.length ? Math.min(..._holdCaps) : Infinity;
const _trainRows = rows.slice(0, cut).filter(r => Number.isFinite(r.settledAtMs) && r.settledAtMs < _minHoldCap);
if (_trainRows.length < 10) return res;
/* the same as err, in short pieces */
const errSoon = async (th, arr) => {
const e = [];
for (const r of arr) {
if ((e.length & 15) === 0) await breath();
const v = coreProj(r.s, th.wo, th.hc, th.rho, r.mkt);
e.push(Number.isFinite(v) ? Math.abs(r.actual - v) : NaN);
}
return e;
};
const err = (th, arr) => {
const e = [];
arr.forEach(r => {
const v = coreProj(r.s, th.wo, th.hc, th.rho, r.mkt);
e.push(Number.isFinite(v) ? Math.abs(r.actual - v) : NaN);
});
return e;
};
const both = (one, two, arr) => { const x = err(one, arr), y = err(two, arr); return x.map((v, i) => [ v, y[i] ]).filter(p => p.every(Number.isFinite)); };
const applied = S.core.applied[scopeKey] || {};
const appRho = Number.isFinite(Number(applied.recency)) && Number(applied.recency) > 0 ? Number(applied.recency) : 1;
const def = {
wo: Number.isFinite(Number(applied.offense)) ? Number(applied.offense) : .5,
hc: Number.isFinite(Number(applied.h2h)) ? Number(applied.h2h) : .35,
rho: appRho
};
const _defErr = await errSoon(def, _trainRows), trainDef = mean(_defErr.filter(Number.isFinite));
let best = {
th: def,
mae: trainDef
};
let lead = 1e-9;
for (const th of grid) {
const _thErr = await errSoon(th, _trainRows), pairs = _defErr.map((v, i) => [ v, _thErr[i] ]).filter(p => p.every(Number.isFinite)), m = mean(pairs.map(p => p[1])), gain = mean(pairs.map(p => p[0] - p[1]));
if (!pairs.length || !(gain > lead)) continue;
lead = gain + 1e-9;
best = {
th: th,
mae: m
};
}
await breath();
const held = both(def, best.th, _holdRows), eD = held.map(p => p[0]), diffs = held.map(p => p[0] - p[1]);
S.core.looks = S.core.looks && typeof S.core.looks === "object" ? S.core.looks : {};
const ci = bootCI(diffs, 800, best.th.wo === def.wo && best.th.hc === def.hc && best.th.rho === def.rho ? .05 : bbOmegaLookAlpha(S.core.looks, scopeKey));
const engMae = mean(_holdRows.map(r => r.eng)), repMae = mean(eD);
res.replica = {
defaultMae: +repMae.toFixed(2),
engineMae: +engMae.toFixed(2),
fidelity: +(repMae / Math.max(.01, engMae)).toFixed(2)
};
if (qxN) res.note += srcTxt;
res.best = best.th;
res.gain = {
mean: +ci.mean.toFixed(3),
low: +ci.low.toFixed(3),
high: +ci.high.toFixed(3)
};
const isDefault = best.th.wo === def.wo && best.th.hc === def.hc && best.th.rho === def.rho;
if (isDefault) {
res.status = "KEEP";
res.note = "Current baseline was already best of the tested offense/defense, H2H and recency settings.";
} else if (N >= minGames && _holdRows.length >= 48 && settledN >= minGames && ci.low > 0 && ci.mean >= .15 && res.replica.fidelity <= 1.15) {
res.status = "PROVEN";
res.note = "Beats the current blend on unseen later games by " + ci.mean.toFixed(2) + " pts MAE (95% range " + ci.low.toFixed(2) + " to " + ci.high.toFixed(2) + ").";
} else if (ci.mean > 0) {
res.status = "PROMISING";
res.note = "Better on later games by " + ci.mean.toFixed(2) + " pts but not yet proven (95% range " + ci.low.toFixed(2) + " to " + ci.high.toFixed(2) + "; " + N + " games).";
} else {
res.status = "KEEP";
res.note = "Alternatives did not hold up on unseen later games — settings kept.";
}
}
return res;
};
for (const mkt of Object.keys(SID)) {
const rows = [];
for (const r of latest) {
if (r.m.marketKey !== mkt) continue;
await breath();
const s = extractSeries(r.b, mkt, r.m);
if (!s || s.aS.length < 3 || s.bS.length < 3 || s.aA.length < 3 || s.bA.length < 3) continue;
const p0 = fin(r.m.projection) ? Number(r.m.projection) : num(r.m.baseProjection);
if (p0 != null) rows.push({
t: r.b.eventDateMs,
s: s,
src: s.src || "captured",
mkt: mkt,
actual: Number(r.m.actualValue),
eng: Math.abs(Number(r.m.actualValue) - p0),
cap: r.b.capturedAtMs,
settledAtMs: Date.parse(r.m.settledAt),
lg: lgOf(r.b),
batch: r.b
});
}
rows.sort((a, b) => a.t - b.t);
out[mkt] = await fitScope(rows, mkt, mkt, settledCountFor(mkt, null));
const byComp = {};
rows.forEach(r => {
const comp = compOf(r.batch);
const key = r.lg + "|COMP:" + comp;
(byComp[key] = byComp[key] || []).push(r);
});
const _settledByScope = settledByMkt.get(mkt) || new Map;
const _scopeKeys = new Set([ ...Object.keys(byComp), ...Array.from(_settledByScope.keys()).filter(k => k !== "__all") ]);
out.leagueProgress[mkt] = Array.from(_scopeKeys).map(key => ({
scope: key,
n: settledCountFor(mkt, key)
})).sort((a, b) => b.n - a.n);
for (const scope of Object.keys(byComp).filter(key => settledCountFor(mkt, key) >= minGamesFor(mkt)).sort((a, b) => settledCountFor(mkt, b) - settledCountFor(mkt, a))) {
out.leagues[scope + "|" + mkt] = Object.assign(await fitScope(byComp[scope], scope + "|" + mkt, mkt), {
scope: scope,
mkt: mkt
});
}
await sleep0();
}
const tested = Object.keys(out.leagues).map(k => ({
key: k,
row: out.leagues[k]
})).filter(x => x.row && Number(x.row.n) >= minGamesFor(x.row.mkt) && x.row.gain && Number.isFinite(Number(x.row.gain.mean)));
tested.forEach(x => {
const g = x.row.gain, se = Math.max(1e-9, (Number(g.high) - Number(g.low)) / 3.92), z = Number(g.mean) / se;
x.p = g.low > 0 ? Math.max(1e-12, Math.min(1, Math.exp(-.717 * z - .416 * z * z))) : 1;
});
tested.sort((a, b) => a.p - b.p);
let runningQ = 1;
for (let i = tested.length - 1; i >= 0; i--) {
const q = Math.min(1, tested[i].p * tested.length / (i + 1));
runningQ = Math.min(runningQ, q);
tested[i].row.qValue = runningQ;
if (tested[i].row.status === "PROVEN" && runningQ > .05) {
tested[i].row.status = "PROMISING_FDR";
tested[i].row.note += " Multiple-scope correction did not clear q≤0.05; kept in shadow.";
}
}
S.core.last = Object.assign({
at: nowMs()
}, out);
const entries = Object.keys(out.leagues).map(k => [ k, out.leagues[k], out.leagues[k].mkt, out.leagues[k].scope ]);
for (const [key, r, mkt, lg] of entries) {
var _frzG8 = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzCoreBlocked = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
if (!r || r.status !== "PROVEN" || S.level < 3 || probationActive() || S.core.canary) continue;
if (_frzCoreBlocked) {
if (_frzG8 && _frzG8.blocked) _frzG8.blocked("OMEGA", "core settings promotion for " + key);
continue;
}
const wo = clamp(r.best.wo, .3, .7), hc = clamp(r.best.hc, .1, .6);
const scopeParts = String(lg || "").split("|COMP:"), scopeLeague = scopeParts[0] || "", scopeComp = scopeParts[1] || "";
const prev = S.core.applied[key] || {
offense: .5,
h2h: .35,
recency: 1
};
const sameWoHc = Math.abs(prev.offense - wo) < 1e-9 && Math.abs(prev.h2h - hc) < 1e-9;
const sameRho = Math.abs(Number(prev.recency || 1) - Number(r.best.rho || 1)) < 1e-9;
if (sameWoHc && sameRho) continue;
if (sameWoHc && !sameRho) {
log("CORE DISCOVERY (not applied): " + key.toUpperCase() + " \u2014 better recency found (recency=" + Number(r.best.rho || 1) + ") but live engine call sites do not consume recency yet; recorded in the core lab only.");
continue;
}
const base = latest.filter(x => x.m.marketKey === mkt && x.m.result && lgOf(x.b) === scopeLeague && compOf(x.b) === scopeComp).map(x => ({
t: x.b.eventDateMs,
e: Math.abs(Number(x.m.actualValue) - (fin(x.m.projection) ? Number(x.m.projection) : Number(x.m.baseProjection)))
})).filter(x => Number.isFinite(x.e)).sort((a, b) => a.t - b.t).slice(-40);
if (base.length < 15) {
log("CORE SETTINGS NOT PROMOTED (" + key.toUpperCase() + "): insufficient pre-change baseline for a reliable forward canary.");
continue;
}
S.core.applied[key] = {
offense: wo,
h2h: hc,
recency: Number(r.best.rho || 1),
at: nowMs(),
evidence: Object.assign({}, r.gain, {
qValue: r.qValue
}),
prev: prev
};
S.core.canary = {
mkt: key,
at: nowMs(),
baseMae: base.length >= 15 ? mean(base.map(x => x.e)) : null,
n: base.length
};
S.core.history.unshift({
at: nowMs(),
mkt: key,
from: prev,
to: {
offense: wo,
h2h: hc,
recency: Number(r.best.rho || 1),
window: String(r.best.window || "last10")
},
why: r.note
});
log("CORE TEST PASSED, RESEARCH ONLY (" + key.toUpperCase() + "): offense=" + wo + ", H2H=" + hc + ", window=" + String(r.best.window || "last10") + ". Canary watching the next 25 settled events.");
}
save();
return out;
}
