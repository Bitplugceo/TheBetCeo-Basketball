/* PART of index.html. Inside installBBAutonomousLearner, piece 24 of 26. */
function bboBacktest(rows) {
const o = {
base: {
n: 0,
w: 0
},
shadow: {
n: 0,
w: 0
},
down: {
n: 0,
w: 0
},
up: {
n: 0,
w: 0
}
};
if (!Array.isArray(rows) || !rows.length) return o;
const hl = BBO.HALF_LIFE_DAYS * 864e5, K = BBO.PRIOR_K, maps = {
g: new Map,
f: new Map,
gr: new Map,
l: new Map,
c: new Map
};
const key = parts => JSON.stringify(parts);
const sorted = rows.every((r, i) => Number.isFinite(Number(r.t)) && (i === 0 || Number(rows[i - 1].t) <= Number(r.t)));
if (!sorted) {
const prev = [];
rows.forEach(r => {
const v = bboVerdict(bboEstimate(prev, r), r.play), hit = r.win ? 1 : 0;
if (r.play) {
o.base.n++;
o.base.w += hit;
}
if (v === "DOWNGRADE") {
o.down.n++;
o.down.w += hit;
} else if (r.play) {
o.shadow.n++;
o.shadow.w += hit;
}
if (v === "PROMOTE") {
o.up.n++;
o.up.w += hit;
o.shadow.n++;
o.shadow.w += hit;
}
prev.push(r);
});
return o;
}
const touch = (map, k, t) => {
let a = map.get(k);
if (!a) {
a = {
s: 0,
z: 0,
n: 0,
wins: 0,
t: t
};
map.set(k, a);
return a;
}
if (t > a.t) {
const decay = Math.pow(.5, (t - a.t) / hl);
a.s *= decay;
a.z *= decay;
a.t = t;
}
return a;
};
const add = (map, k, r, t) => {
const a = touch(map, k, t);
a.z += 1;
if (r.win) {
a.s += 1;
a.wins++;
}
a.n++;
};
const stat = a => [ a.s, a.z, a.n, a.wins ];
let i = 0;
while (i < rows.length) {
const t = Number(rows[i].t);
let j = i + 1;
while (j < rows.length && Number(rows[j].t) === t) j++;
for (let q = i; q < j; q++) {
const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
const lv = {
g: stat(touch(maps.g, "*", t)),
f: stat(touch(maps.f, key([ fam ]), t)),
gr: stat(touch(maps.gr, key([ fam, grp ]), t)),
l: stat(touch(maps.l, key([ fam, grp, league ]), t)),
c: stat(touch(maps.c, key([ fam, grp, league, mk ]), t))
};
let p = lv.g[1] ? lv.g[0] / lv.g[1] : .5;
[ "f", "gr", "l", "c" ].forEach(k => {
p = (lv[k][0] + K * p) / (lv[k][1] + K);
});
const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = window.BB_MIN_WIN_RATE;
const e = {
p: p,
ne: lv.c[1],
n: lv.c[2],
w: lv.c[3],
sd: sd,
pGood: 1 - bboCdf((be - p) / sd),
pBad: bboCdf((be - p) / sd),
clearsLow: p - .84 * sd > be
};
const v = bboVerdict(e, r.play), hit = r.win ? 1 : 0;
if (r.play) {
o.base.n++;
o.base.w += hit;
}
if (v === "DOWNGRADE") {
o.down.n++;
o.down.w += hit;
} else if (r.play) {
o.shadow.n++;
o.shadow.w += hit;
}
if (v === "PROMOTE") {
o.up.n++;
o.up.w += hit;
o.shadow.n++;
o.shadow.w += hit;
}
}
for (let q = i; q < j; q++) {
const r = rows[q], fam = r.fam, grp = r.grp, league = r.league, mk = r.mk;
add(maps.g, "*", r, t);
add(maps.f, key([ fam ]), r, t);
add(maps.gr, key([ fam, grp ]), r, t);
add(maps.l, key([ fam, grp, league ]), r, t);
add(maps.c, key([ fam, grp, league, mk ]), r, t);
}
i = j;
}
return o;
}
function bboCells(rows) {
const m = new Map;
rows.forEach(r => {
const k = JSON.stringify([ r.league, r.mk ]), c = m.get(k) || {
league: r.league,
mk: r.mk,
fam: r.fam,
grp: r.grp,
n: 0,
w: 0
};
c.n++;
if (r.win) c.w++;
m.set(k, c);
});
return Array.from(m.values());
}
function bboBinomP(w, n, p) {
const lf = [ 0 ];
for (let i = 1; i <= n; i++) lf[i] = lf[i - 1] + Math.log(i);
let s = 0;
for (let k = w; k <= n; k++) s += Math.exp(lf[n] - lf[k] - lf[n - k] + k * Math.log(p) + (n - k) * Math.log(1 - p));
return Math.min(1, s);
}
function bboFdr(cells) {
const ps = cells.filter(c => c.n >= BBO.MIN_CELL).map(c => bboBinomP(c.w, c.n, window.BB_MIN_WIN_RATE)).sort((a, b) => a - b);
let pass = 0;
ps.forEach((p, i) => {
if (p <= BBO.FDR_Q * (i + 1) / ps.length) pass = i + 1;
});
return {
tested: ps.length,
pass: pass
};
}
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
function bboLedgerRead() {
try {
return JSON.parse(localStorage.getItem("bbOverseerLedger") || "[]");
} catch (_e) {
return [];
}
}
function bboLedgerOk(led) {
for (let i = 0; i < led.length; i++) {
if (!led[i] || i && led[i].prev !== led[i - 1].hash || led[i].hash !== bboHash(led[i].prev + JSON.stringify(led[i].ev) + led[i].id)) return false;
}
return true;
}
function bboLedgerCycle() {
if (g_bbAL.mode === "OFF") return;
const rows = bboRows(), bt = bboBacktest(rows), cells = bboCells(rows), fd = bboFdr(cells), led = bboLedgerRead();
const ev = {
rows: rows.length,
cells: cells.length,
fdrPass: fd.pass,
fdrTested: fd.tested,
base: bt.base,
shadow: bt.shadow,
down: bt.down,
up: bt.up,
authority: "SHADOW_ONLY"
};
if (led.length && JSON.stringify(led[led.length - 1].ev) === JSON.stringify(ev)) return;
const prev = led.length ? led[led.length - 1].hash : "GENESIS", ent = {
id: "BBO-" + Date.now().toString(36),
at: bbALNowIso(),
type: "CYCLE",
ev: ev,
prev: prev
};
ent.hash = bboHash(prev + JSON.stringify(ev) + ent.id);
led.push(ent);
try {
localStorage.setItem("bbOverseerLedger", JSON.stringify(led.slice(-300)));
} catch (_e) {}
}
