/* PART of index.html. Inside installBBOmega, piece 8 of 19. */
function extractSeries(b, mk, m) {
const sound = l => Array.isArray(l) && l.length >= 3 && l.every(v => Number.isFinite(v) && v >= 0);
let s = null;
try {
if (b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk]) {
const st0 = b.omegaCtx.series[mk];
const fourOk0 = st0 && [ "aS", "aA", "bS", "bA" ].every(k => sound(st0[k]));
const mismatch0 = m && m.repairedInputs && m.repairedInputs.status === "MISMATCH_CORRECTED";
if (fourOk0 && !mismatch0) s = Object.assign({}, st0, bbMeetPairs(st0), {
src: "captured"
});
}
} catch (_e) {}
if (!s) try {
if (m && m.repairedInputs && Number(m.repairedInputs.version) >= 1 && m.repairedInputs.complete === true && m.repairedInputs.source === "facts_store" && ((m.repairedInputs.period || "ft") === "ft" && [ "ft", "team_a", "team_b", "winner", "handicap" ].indexOf(mk) >= 0 || m.repairedInputs.period === "h1" && [ "h1", "h1_team_a", "h1_team_b" ].indexOf(mk) >= 0)) {
const ri = m.repairedInputs, tA = ri.teamA || {}, tB = ri.teamB || {};
const ok = v => Array.isArray(v) && v.length >= 3 && v.every(x => Number(x) > 0);
if (ok(tA.scored) && ok(tA.allowed) && ok(tB.scored) && ok(tB.allowed)) s = {
aS: tA.scored.filter(Number.isFinite),
aA: tA.allowed.filter(Number.isFinite),
bS: tB.scored.filter(Number.isFinite),
bA: tB.allowed.filter(Number.isFinite),
aH: [],
bH: [],
src: "repaired"
};
}
} catch (_eR) {}
if (!s) try {
const vi = b.sourceSnapshots && b.sourceSnapshots.visibleModelInputs;
if (Array.isArray(vi)) {
const by = {};
vi.forEach(x => {
if (x && x.id) by[x.id] = x.value;
});
const sp = {};
Object.keys(SID[mk]).forEach(k => {
sp[k] = SID[mk][k] ? wholeSeries(by[SID[mk][k]]) : [];
});
sp.src = "inputs";
s = sp;
}
} catch (_e) {}
const full = s && [ "aS", "aA", "bS", "bA" ].every(k => sound(s[k]));
if (full) return s;
try {
const q = bbOmegaQxSeriesFor(b, mk);
if (q) return q;
} catch (_eQ) {}
return s || null;
}
var _bbCoreProjMemo = typeof WeakMap === "function" ? new WeakMap : null;
/* the earlier meetings of a series where both scores are real */
function bbMeetPairs(s) {
const a = Array.isArray(s && s.aH) ? s.aH : [], b = Array.isArray(s && s.bH) ? s.bH : [], ok = a.map((v, i) => [ v, b[i] ]).filter(p => p.every(v => Number.isFinite(v) && v >= 0));
return { aH: ok.map(p => p[0]), bH: ok.map(p => p[1]) };
}
