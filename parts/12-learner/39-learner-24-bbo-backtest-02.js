/* PART of index.html. Inside installBBAutonomousLearner, piece 24 of 26. */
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
