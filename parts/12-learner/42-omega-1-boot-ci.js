/* PART of index.html. Inside installBBOmega, piece 1 of 19. */
(function installBBOmega() {
"use strict";
if (window.bbOmega) return;
const VERSION = "OMEGA-1.2-LEDGER-FACTS";
const LS_KEY = "BB_OMEGA_STATE_V1", KV_DB = "BB_OMEGA_DB_V1", KV_STORE = "kv";
const MIN_WIN = window.BB_MIN_WIN_RATE, MS_H = 36e5;
const SUP = new Set([ "ft", "h1", "h2", "q1", "q2", "q3", "q4", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b" ]);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = v => bbStrictFinite(v);
const num = v => fin(v) ? Number(v) : null;
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
function sdOf(a) {
if (a.length < 2) return 0;
const m = mean(a);
return Math.sqrt(a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1));
}
function erf(x) {
const s = x < 0 ? -1 : 1;
x = Math.abs(x);
const t = 1 / (1 + .3275911 * x);
const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x);
return s * y;
}
const normCdf = z => .5 * (1 + erf(z / Math.SQRT2));
function lgamma(x) {
const c = [ 76.18009172947146, -86.50532032941678, 24.01409824083091, -1.231739572450155, .001208650973866179, -5395239384953e-18 ];
let y = x, t = x + 5.5;
t -= (x + .5) * Math.log(t);
let s = 1.000000000190015;
for (let j = 0; j < 6; j++) s += c[j] / ++y;
return -t + Math.log(2.5066282746310007 * s / x);
}
function betacf(x, a, b) {
const MAXIT = 200, EPS = 3e-9, FPMIN = 1e-30;
let qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap;
if (Math.abs(d) < FPMIN) d = FPMIN;
d = 1 / d;
let h = d;
for (let m = 1; m <= MAXIT; m++) {
const m2 = 2 * m;
let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
d = 1 + aa * d;
if (Math.abs(d) < FPMIN) d = FPMIN;
c = 1 + aa / c;
if (Math.abs(c) < FPMIN) c = FPMIN;
d = 1 / d;
h *= d * c;
aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
d = 1 + aa * d;
if (Math.abs(d) < FPMIN) d = FPMIN;
c = 1 + aa / c;
if (Math.abs(c) < FPMIN) c = FPMIN;
d = 1 / d;
const del = d * c;
h *= del;
if (Math.abs(del - 1) < EPS) break;
}
return h;
}
function betaCdf(x, a, b) {
if (x <= 0) return 0;
if (x >= 1) return 1;
const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
return x < (a + 1) / (a + b + 2) ? bt * betacf(x, a, b) / a : 1 - bt * betacf(1 - x, b, a) / b;
}
function cyrb53(str, seed) {
let h1 = 3735928559 ^ (seed || 0), h2 = 1103547991 ^ (seed || 0);
for (let i = 0; i < str.length; i++) {
const ch = str.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761);
h2 = Math.imul(h2 ^ ch, 1597334677);
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function bbOmegaLookAlpha(store, scope) {
const had = Number(store[scope]), k = (Number.isFinite(had) && had > 0 ? Math.floor(had) : 0) + 1;
store[scope] = k;
return .05 * 6 / (Math.PI * Math.PI * k * k); /* all looks together: 0.05 */
}
function bootCI(diffs, nBoot, alpha) {
if (!diffs.length) return {
mean: 0,
low: 0,
high: 0,
n: 0
};
const m = mean(diffs);
let seed = 987654 + diffs.length * 17;
const rnd = () => {
seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
return seed / 4294967296;
};
const a = Number(alpha) > 0 && Number(alpha) < 1 ? Number(alpha) : .05;
