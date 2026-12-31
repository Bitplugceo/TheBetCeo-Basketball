/* PART of index.html. Inside installBBOmega, piece 9 of 19. */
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
window: String(r.best.window || "last5")
},
why: r.note
});
log("CORE TEST PASSED, RESEARCH ONLY (" + key.toUpperCase() + "): offense=" + wo + ", H2H=" + hc + ", window=" + String(r.best.window || "last5") + ". Canary watching the next 25 settled events.");
}
save();
return out;
}
