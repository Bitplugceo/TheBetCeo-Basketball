/* PART of index.html. Inside installBBAutonomousLearner, piece 23 of 26. */
function bboEstimate(prev, tg, mode) {
const hl = BBO.HALF_LIFE_DAYS * 864e5, K = BBO.PRIOR_K, lv = {
g: [ 0, 0 ],
f: [ 0, 0 ],
gr: [ 0, 0 ],
l: [ 0, 0 ],
c: [ 0, 0 ]
};
let cn = 0, cw = 0;
prev.forEach(r => {
if (r.t >= tg.t) return;
const w = Math.pow(.5, Math.max(0, tg.t - r.t) / hl), x = r.win ? w : 0, add = a => {
a[0] += x;
a[1] += w;
};
add(lv.g);
if (r.fam !== tg.fam) return;
add(lv.f);
if (r.grp !== tg.grp) return;
add(lv.gr);
if (r.league !== tg.league) return;
add(lv.l);
if (r.mk !== tg.mk) return;
add(lv.c);
cn++;
if (r.win) cw++;
});
let p = lv.g[1] ? lv.g[0] / lv.g[1] : .5;
[ "f", "gr", "l", "c" ].forEach(k => {
p = (lv[k][0] + K * p) / (lv[k][1] + K);
});
const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1)), be = window.BB_MIN_WIN_RATE;
return {
p: p,
ne: lv.c[1],
n: cn,
w: cw,
sd: sd,
pGood: 1 - bboCdf((be - p) / sd),
pBad: bboCdf((be - p) / sd),
clearsLow: p - .84 * sd > be
};
}
function bboSnapshotEstimator(rows, targetTime, mode) {
const maps = {
g: new Map,
f: new Map,
gr: new Map,
l: new Map,
c: new Map
};
const key = parts => JSON.stringify(parts);
const add = (map, k, r, w) => {
let a = map.get(k);
if (!a) {
a = [ 0, 0, 0, 0 ];
map.set(k, a);
}
if (r.win) {
a[0] += w;
a[3]++;
}
a[1] += w;
a[2]++;
};
const hl = BBO.HALF_LIFE_DAYS * 864e5;
(Array.isArray(rows) ? rows : []).forEach(r => {
if (!(Number(r.t) < targetTime)) return;
const w = Math.pow(.5, Math.max(0, targetTime - Number(r.t)) / hl);
add(maps.g, "*", r, w);
add(maps.f, key([ r.fam ]), r, w);
add(maps.gr, key([ r.fam, r.grp ]), r, w);
add(maps.l, key([ r.fam, r.grp, r.league ]), r, w);
add(maps.c, key([ r.fam, r.grp, r.league, r.mk ]), r, w);
});
const zero = [ 0, 0, 0, 0 ], be = window.BB_MIN_WIN_RATE, K = BBO.PRIOR_K;
return function(tg) {
const get = (map, k) => map.get(k) || zero;
const lv = {
g: get(maps.g, "*"),
f: get(maps.f, key([ tg.fam ])),
gr: get(maps.gr, key([ tg.fam, tg.grp ])),
l: get(maps.l, key([ tg.fam, tg.grp, tg.league ])),
c: get(maps.c, key([ tg.fam, tg.grp, tg.league, tg.mk ]))
};
let p = lv.g[1] ? lv.g[0] / lv.g[1] : .5;
[ "f", "gr", "l", "c" ].forEach(k => {
p = (lv[k][0] + K * p) / (lv[k][1] + K);
});
