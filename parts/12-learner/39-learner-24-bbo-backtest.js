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
