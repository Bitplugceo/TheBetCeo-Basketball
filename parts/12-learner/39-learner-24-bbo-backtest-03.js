/* PART of index.html. Inside installBBAutonomousLearner, piece 24 of 26. */
function bboNull(rows, reps) {
let seed = 20261101;
const rnd = () => {
seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
return seed / 4294967296;
};
const byF = {};
rows.forEach((r, i) => {
(byF[r.fam] = byF[r.fam] || []).push(i);
});
let tot = 0;
for (let i = 0; i < reps; i++) {
const wins = rows.map(r => r.win);
Object.keys(byF).forEach(f => {
const ix = byF[f], v = ix.map(j => wins[j]);
for (let j = v.length - 1; j > 0; j--) {
const k = Math.floor(rnd() * (j + 1)), t = v[j];
v[j] = v[k];
v[k] = t;
}
ix.forEach((j, q) => {
wins[j] = v[q];
});
});
tot += bboFdr(bboCells(rows.map((r, j) => Object.assign({}, r, {
win: wins[j]
})))).pass;
}
return reps ? tot / reps : 0;
}
function bboWhy(b, m) {
if (b.eventDateMs == null || b.capturedAtMs == null) return "no kickoff time";
if (b.capturedAtMs >= b.eventDateMs) return "captured after kickoff";
if (BB_AL_SETTLE_ONLY_MARKETS.has(String(m.marketKey).toLowerCase())) return "settle-only market (Winner & Total is graded, not trained)";
if (!bbALSnapshotHashValid(b.originalPredictionSnapshot)) return "no sealed copy of the prediction";
if (!bbALFrozenMarketIntegrity(b, m)) return "market differs from sealed snapshot";
if (typeof bbALBatchCompetitionId === "function" && !bbALBatchCompetitionId(b)) return "no competition number";
if (!BB_AL_MARKETS.has(String(m.marketKey).toLowerCase())) return "market not learnable";
if (m.leagueAllowed !== true) return "market not offered in this league";
if (b.roleA !== "home" && b.roleA !== "away") return "no home/away role";
return "other reason";
}
function bboFunnel() {
const f = {
settled: 0,
pregame: 0,
usable: 0
}, why = {}, latest = new Map;
g_bbAL.batches.forEach(b => (b.markets || []).forEach(m => {
const r = String(m.result || "").toUpperCase();
if (r !== "WIN" && r !== "LOSS" && r !== "PUSH") return;
f.settled++;
if (!bbALRecordPregameEligible(b, m)) {
const w = bboWhy(b, m);
why[w] = (why[w] || 0) + 1;
return;
}
f.pregame++;
if (!bbALGateAllowedForThreshold(m)) {
why["not PLAY/threshold-block with edge"] = (why["not PLAY/threshold-block with edge"] || 0) + 1;
return;
}
f.usable++;
const k = b.eventKey + "|" + m.marketKey, p = latest.get(k);
if (!p || b.capturedAtMs > p.ts) latest.set(k, {
ts: b.capturedAtMs,
ek: b.eventKey,
fam: bbALBucket(m.marketKey)
});
}));
const fam = {};
latest.forEach(v => {
(fam[v.fam] = fam[v.fam] || new Set).add(v.ek);
});
const famN = {};
Object.keys(fam).forEach(k => {
famN[k] = fam[k].size;
});
return {
f: f,
why: why,
uniq: latest.size,
fam: famN
};
}
function bboHash(s) {
let h1 = 3735928559, h2 = 1103547991;
for (let i = 0; i < s.length; i++) {
const c = s.charCodeAt(i);
h1 = Math.imul(h1 ^ c, 2654435761);
h2 = Math.imul(h2 ^ c, 1597334677);
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}
