/* PART of index.html. Inside installBBOmega, piece 4 of 19. */
const AL = () => {
try {
return window.bbALGetState ? window.bbALGetState() : null;
} catch (_e) {
return null;
}
};
const BR = () => window.__bbALBridge || {};
function alReady() {
const st = AL();
return !!(st && Array.isArray(st.batches) && st.dbStatus && st.dbStatus !== "opening");
}
function cfgSnapshot() {
const o = {};
try {
const reg = typeof TUNABLE_PARAM_REGISTRY === "object" ? TUNABLE_PARAM_REGISTRY : {};
Object.keys(reg).sort().forEach(k => {
o[k] = JSON.stringify(reg[k] && reg[k].value);
});
} catch (_e) {}
try {
const ov = typeof g_tunableParamLeagueOverrides === "object" ? g_tunableParamLeagueOverrides : null;
if (ov) o.__leagueOverrides = JSON.stringify(ov);
} catch (_e) {}
return o;
}
/* Design: an era is one version of the formula, as in the other engines. Before, every change anywhere in the page started a new one and halved the learned corrections. */
function checkEra() {
const id = window.BBEvidence && window.BBEvidence.FORMULA_ID;
if (!id) return false;
const last = S.eras[S.eras.length - 1];
if (last && last.sig === id) return false;
const first = !last || !!last.fns; /* an era of before had no formula version */
S.eraNo = (Number(S.eraNo) || S.eras.length) + 1;
S.eras.push({ id: "E" + S.eraNo, sig: id, at: nowMs(), fns: null, diffs: last ? [ (last.fns ? "an engine without a version number" : "formula " + last.sig) + " became formula " + id ] : [] });
S.eras = S.eras.slice(-8);
S.probation = first ? null : { eraId: "E" + S.eraNo, since: nowMs(), settledAtStart: AL() ? settledPlayCount() : 0, needed: 25, scale: .5 };
S.lab.lastSig = "";
log((last ? "NEW FORMULA " : "First formula recorded: ") + id + ". The record keeps every pick." + (S.probation ? " Learned corrections count half until 25 new results are in." : ""));
save();
return true;
}
function checkCfg() {
const cur = cfgSnapshot(), sig = cyrb53(JSON.stringify(cur));
if (S.lastCfgHash && S.lastCfgHash === sig) return false;
const prev = S._cfgPrev || null;
if (S.lastCfgHash) {
const diffs = [];
if (prev) Object.keys(Object.assign({}, prev, cur)).forEach(k => {
if (prev[k] !== cur[k]) diffs.push(k + ": " + String(prev[k]).slice(0, 30) + " → " + String(cur[k]).slice(0, 30));
});
S.cfgChanges.unshift({
at: nowMs(),
diffs: diffs.slice(0, 12)
});
log("Engine settings changed (" + diffs.length + "): " + diffs.slice(0, 3).join(" | "));
}
S.lastCfgHash = sig;
S._cfgPrev = cur;
save();
return true;
}
function probationActive() {
const p = S.probation;
if (!p) return false;
const now = settledPlayCount(p.since);
if (now - 0 >= p.needed) {
log("Probation over: " + now + " new-era results recorded; learned corrections back at full strength.");
S.probation = null;
save();
return false;
}
return true;
}
function corrScale() {
try {
return S.level >= 2 && probationActive() ? S.probation.scale : 1;
} catch (_e) {
return 1;
}
}
function allRowsRaw() {
const st = AL();
const out = [];
if (!st) return out;
st.batches.forEach(b => {
if (!b || !Array.isArray(b.markets)) return;
b.markets.forEach(m => {
if (m) out.push({
b: b,
m: m
});
});
});
return out;
}
