/* PART of index.html. Inside installBBOmega, piece 14 of 19. */
function onCapture(batch) {
const e = S.eras[S.eras.length - 1] || {};
let inj = null;
try {
const f = g => g && Array.isArray(g.notes) ? g.notes.slice(0, 12).map(x => String(typeof x === "string" ? x : x && (x.text || x.name || JSON.stringify(x)) || "").slice(0, 140)) : [];
inj = {
A: typeof g_injA !== "undefined" ? f(g_injA) : [],
B: typeof g_injB !== "undefined" ? f(g_injB) : []
};
} catch (_e) {}
return {
v: 1,
ver: VERSION,
era: e.id || null,
dna: e.sig ? String(e.sig).slice(0, 8) : null,
cfgHash: S.lastCfgHash ? S.lastCfgHash.slice(0, 8) : null,
probation: !!S.probation,
policy: {
status: S.cfg.status,
wm: S.cfg.wm,
trapP: S.cfg.trapP
},
core: S.core.applied,
series: captureSeries(),
form: window.__bbEvRunForm || null,
rate: window.__bbEvRunRate || null,
injuryNotes: inj
};
}
function noteError(msg, where) {
try {
const k = cyrb53(JSON.stringify([ String(msg).slice(0, 120), String(where || "").slice(0, 140) ]));
const o = S.errors[k] || (S.errors[k] = {
n: 0,
msg: String(msg).slice(0, 200),
where: String(where || "").slice(0, 140),
first: nowMs()
});
o.n++;
o.last = nowMs();
const ks = Object.keys(S.errors);
if (ks.length > 40) {
const at = x => Number(S.errors[x] && S.errors[x].last) || 0;
ks.sort((a, b) => at(a) - at(b)).slice(0, ks.length - 40).forEach(x => delete S.errors[x]);
}
save();
} catch (_e) {}
}
window.addEventListener("error", e => {
if (e && e.message && !/ResizeObserver|Script error\.?$/i.test(e.message)) noteError(e.message, (e.filename || "").split("/").pop() + ":" + (e.lineno || "?"));
});
window.addEventListener("unhandledrejection", e => {
const r = e && e.reason;
if (r && r.testStop) return;
noteError("Unhandled promise: " + String(r && r.message || r), "");
});
let jobBusy = false;
function jobSig() {
const e = S.eras[S.eras.length - 1];
return VERSION + "|" + Math.floor(settledAnyCount() / 100) + "|" + (e ? e.sig : "") + "|" + (loadFacts().key || "");
}
