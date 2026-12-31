/* PART of index.html. */
function buildRecordFromEval(evalResults = []) {
const base = {
wins: 0,
losses: 0,
pushes: 0,
net: 0,
decided: 0,
scoring: "win-loss"
};
(Array.isArray(evalResults) ? evalResults : []).forEach(r => {
if (!r || r.isNoPlay) return;
if (r.win) base.wins++; else if (r.loss) base.losses++; else if (r.push) base.pushes++;
if (r.win || r.loss) {
base.decided += 1;
base.net += r.win ? 1 : -1;
}
});
return base;
}
function _seededRandom(seed) {
let s = seed >>> 0;
return function() {
s = s * 1664525 + 1013904223 >>> 0;
return s / 4294967296;
};
}
function seededShuffle(arr, seed) {
const rnd = _seededRandom(seed);
const out = arr.slice();
for (let i = out.length - 1; i > 0; i--) {
const j = Math.floor(rnd() * (i + 1));
[out[i], out[j]] = [ out[j], out[i] ];
}
return out;
}
class EngineInvariantError extends Error {
constructor(message = "Engine invariant failed") {
super(message);
this.name = "EngineInvariantError";
}
}
function assertInvariant(condition, label, context) {
if (condition) return true;
const _label = label != null && label !== "" ? String(label) : "unnamed_invariant";
window.__engineInvariantFailed = true;
window.__engineInvariantFailure = {
label: _label,
context: context,
ts: (new Date).toISOString()
};
try {
engineDebug("INVARIANT FAILED: " + _label, context || {});
} catch (e) {
console.error("[BB Engine] engineDebug failed while reporting invariant", _label, e);
}
throw new EngineInvariantError(_label || "Engine invariant failed");
}
function computeRMSE(evalResults) {
const valid = (evalResults || []).filter(r => r && !r.isNoPlay && bbStrictFinite(r.proj) && bbStrictFinite(r.actual) && bbStrictFinite(r.lineVal) && r.lineVal !== 0);
if (!valid.length) return null;
const sq = valid.reduce((s, r) => s + Math.pow((r.proj - r.actual) / r.lineVal, 2), 0);
return Math.sqrt(sq / valid.length);
}
