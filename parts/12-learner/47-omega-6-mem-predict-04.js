/* PART of index.html. Inside installBBOmega, piece 6 of 19. */
class Walk {
constructor() {
this.segs = new Map;
this.n = 0;
this.w = 0;
}
add(r) {
this.n++;
this.w += r.win;
segKeys(r, r.side).forEach(k => {
const s = this.segs.get(k) || [ 0, 0 ];
s[0]++;
s[1] += r.win;
this.segs.set(k, s);
});
}
p0() {
return this.n >= 20 ? clamp(this.w / this.n, .45, .6) : .5;
}
post(key) {
const s = this.segs.get(key);
if (!s) return null;
const p0 = this.p0(), s0 = 10, a = p0 * s0 + s[1], b = (1 - p0) * s0 + (s[0] - s[1]);
return {
n: s[0],
w: s[1],
post: betaCdf(MIN_WIN, a, b)
};
}
best(r, side) {
let best = null;
segKeys(r, side).forEach(k => {
const p = this.post(k);
if (p && p.n >= 4 && (!best || p.post > best.post)) best = Object.assign({
key: k
}, p);
});
return best;
}
}
const KS = [ 4, 8, 16 ], HALVES = [ 5, 10, 20 ], WMS = [ 0, .2, .35, .5 ], EVKS = [ 4, 10 ], TRAPS = [ 0, .88, .94, .98 ];
function thetaGrid() {
const out = [];
WMS.forEach(wm => {
const cis = wm === 0 ? [ 4 ] : KS.flatMap((_, ki) => HALVES.map((__, hi) => ki * 3 + hi));
const evks = wm === 0 ? [ EVKS[0] ] : EVKS;
cis.forEach(ci => evks.forEach(evK => TRAPS.forEach(trapP => out.push({
ci: ci,
wm: wm,
evK: evK,
trapP: trapP
}))));
});
return out;
}
