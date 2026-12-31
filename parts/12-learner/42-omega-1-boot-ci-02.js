/* PART of index.html. Inside installBBOmega, piece 1 of 19. */
const B = nBoot || 600, out = [];
for (let j = 0; j < B; j++) {
let s = 0;
for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rnd() * diffs.length)];
out.push(s / diffs.length);
}
out.sort((a, b) => a - b);
return {
mean: m,
low: out[Math.min(B - 1, Math.floor(B * a / 2))],
high: out[Math.min(B - 1, Math.floor(B * (1 - a / 2)))],
n: diffs.length
};
}
function wilson(w, n, z) {
if (!n) return [ 0, 1 ];
const p = w / n, d = 1 + z * z / n, c = p + z * z / (2 * n), s = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
return [ (c - s) / d, (c + s) / d ];
}
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({
"&": "&amp;",
"<": "&lt;",
">": "&gt;",
'"': "&quot;",
"'": "&#39;"
}[c]));
const sleep0 = () => new Promise(r => setTimeout(r, 0));
const nowMs = () => Date.now();
function norm(v) {
try {
const b = window.__bbALBridge;
if (b && b.norm) return b.norm(v);
} catch (_e) {}
return String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}
function gradeSide(side, line, actual) {
if (!fin(line) || !fin(actual)) return null;
const L = Number(line), A = Number(actual);
if (Math.abs(A - L) < 1e-9) return "PUSH";
const over = A > L;
return side === "OVER" === over ? "WIN" : "LOSS";
}
const scoreFor = res => bbLineScore(res) || 0;
const defaults = () => ({
v: 1,
level: 3,
firstBootAt: nowMs(),
eras: [],
probation: null,
lastCfgHash: "",
cfgChanges: [],
cfg: {
status: "OFF",
wm: 0,
evK: 6,
k: 8,
half: 10,
trapP: 0,
provenAt: null,
holdout: null,
train: null,
ablation: null,
note: "No proven edge yet — gathering evidence."
},
core: {
applied: {},
proposals: {},
canary: null,
history: [],
last: null
},
lab: {
last: null,
lastRunAt: null,
lastSig: "",
history: []
},
job: {
running: false
},
findings: [],
log: [],
errors: {},
tunerAuto: {
count: 0,
lastSettled: 0,
last: null
},
changepoints: {},
alias: {},
unresolved: {},
repairs: 0,
forward: null,
settle: {
at: 0,
tries: {},
settled: 0
},
calibFit: null
});
