/* PART of index.html. Inside installBBOmega, piece 10 of 19. */
function tunerAutopilot() {
if (S.level < 2 || probationActive()) return;
const settled = settledPlayCount();
if (S.tunerAuto.lastSettled > settled) S.tunerAuto.lastSettled = settled; /* old records were deleted */
if (settled - S.tunerAuto.lastSettled < 20) return;
const scopes = new Set;
try {
allRowsRaw().forEach(({b: b}) => {
const lg = String(b && b.league || "").trim();
if (lg) scopes.add(lg);
});
} catch (_e) {}
try {
const F = loadFacts();
(F.games || []).forEach(g => {
if (g.ut) scopes.add(String(g.ut));
});
} catch (_e) {}
let changed = 0, checked = 0;
for (const lg of scopes) {
if (checked >= 250) break;
checked++;
try {
const st = typeof getTunerProposalStatus === "function" ? getTunerProposalStatus(lg || null) : null;
if (st !== "PROPOSAL_READY" || typeof applyTunerProposal !== "function") continue;
const r = applyTunerProposal(lg || null);
S.tunerAuto.count++;
changed += r && r.ok ? 1 : 0;
S.tunerAuto.last = {
at: nowMs(),
league: lg || "global",
ok: !!(r && r.ok),
reason: r && r.reason || null
};
log("Tuner autopilot inspected " + (lg || "global") + (r && r.ok ? " and applied its validated proposal." : "; proposal was not applied: " + (r && r.reason || "not approved")));
} catch (e) {
log("Tuner autopilot error for " + (lg || "global") + ": " + String(e && e.message || e));
}
}
S.tunerAuto.lastSettled = settled;
S.tunerAuto.lastScanAt = nowMs();
S.tunerAuto.lastScanScopes = checked;
S.tunerAuto.lastScanChanges = changed;
save();
}
const sigm = x => 1 / (1 + Math.exp(-x)), logit = p => Math.log(p / (1 - p));
function eceOf(list) {
const bins = {};
list.forEach(x => {
const k = Math.min(4, Math.floor((x.p - .5) * 10));
(bins[k] = bins[k] || []).push(x);
});
let e = 0;
Object.values(bins).forEach(l => {
e += l.length / list.length * Math.abs(mean(l.map(x => x.p)) - mean(l.map(x => x.w)));
});
return e;
}
function logLoss(list, f) {
let s = 0;
list.forEach(x => {
const q = clamp(f(x.p), .02, .98);
s -= x.w ? Math.log(q) : Math.log(1 - q);
});
return s / Math.max(1, list.length);
}
async function fitPlattLite(list) {
let best = {
a: 1,
b: 0,
loss: Infinity
};
/* what stays the same for every a and b is worked out once */
const rows = list.map(x => [ x.p, logit(clamp(x.p, .02, .98)), x.w ]);
for (let a = .2; a <= 1.0001; a += .02) for (let b = -.8; b <= .2001; b += .02) {
await breath();
let sum = 0;
for (let i = 0; i < rows.length; i++) {
const q = clamp(Math.min(rows[i][0], sigm(a * rows[i][1] + b)), .02, .98);
sum -= rows[i][2] ? Math.log(q) : Math.log(1 - q);
}
const l = sum / Math.max(1, rows.length) + .02 * ((a - 1) * (a - 1) + b * b);
if (l < best.loss) best = {
a: +a.toFixed(2),
b: +b.toFixed(2),
loss: l
};
}
return best;
}
const calApply = (fit, p) => Math.min(p, sigm(fit.a * logit(clamp(p, .02, .98)) + fit.b));
