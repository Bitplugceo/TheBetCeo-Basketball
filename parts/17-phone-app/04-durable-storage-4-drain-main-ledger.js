/* PART of index.html. Inside bbDurableInstall, piece 4 of 6. */
function trackerNow() {
  var t = null; try { t = g_trackerState; } catch (_e) {}
  var n = function (x) { return x ? (x.activePicks || []).length + (x.archivedPicks || []).length : 0; }, w = window.__bbTrackerHydratedState;
  if (!n(t) && n(w)) t = w;
  return t && typeof t === "object" ? t : null;
}
function trackerWait() { var p = null; try { p = g_trackerHydratePromise; } catch (_e) {} return p ? Promise.race([ Promise.resolve(p).catch(function () {}), new Promise(function (r) { setTimeout(r, 4000); }) ]) : null; }
async function trackerBack(t) {
  if (!t || typeof t !== "object" || !Array.isArray(t.activePicks) && !Array.isArray(t.archivedPicks)) return;
  await trackerWait();
  g_trackerState = mergeTrackerStates(trackerNow() || {}, normalizeTrackerState(t));
  await saveTrackerStateToLocal();
}
function collectLs() {
var out = {};
if (!ls) return out;
for (var i = 0; i < ls.length; i++) {
var k = ls.key(i);
if (k == null || skipKey(k) || BIG[k] || NEVER_IN_FILE.test(k) || OTHER_ENGINE.test(k)) continue;
var v = lsGet(k);
if (v != null) out[k] = v;
}
Object.keys(overflow).forEach(function(k) {
if (!skipKey(k) && !BIG[k] && !NEVER_IN_FILE.test(k) && !OTHER_ENGINE.test(k)) out[k] = overflow[k];
});
return out;
}
function alHash36(s) {
var h = 2166136261;
var t = String(s || "");
for (var i = 0; i < t.length; i++) {
h ^= t.charCodeAt(i);
h = Math.imul(h, 16777619);
}
return (h >>> 0).toString(36);
}
function buildBackup() {
var big = {};
Object.keys(BIG).forEach(function(k) {
var v = getBig(k);
if (v != null) big[k] = v;
});
var led = {
batches: [],
learner: {}
};
try {
var g = window.bbALGetState && window.bbALGetState();
if (g) {
var reg = {}, rows = [];
(Array.isArray(g.batches) ? g.batches : []).forEach(function(b) {
var cs = b && b.configSnapshot;
if (cs && Array.isArray(cs.tunables) && cs.tunables.length) {
var j = JSON.stringify(cs.tunables);
var hk = alHash36(j) + "-" + j.length;
reg[hk] = cs.tunables;
rows.push(Object.assign({}, b, {
configSnapshot: Object.assign({}, cs, {
tunables: undefined,
tunablesHash: hk
})
}));
} else rows.push(b);
});
led.batches = rows;
led.tunableRegistry = reg;
led.runCount = rows.length;
led.learner = {
mode: g.mode,
thresholdMultipliers: g.thresholdMultipliers,
models: g.models,
changes: g.changes,
canaries: g.canaries,
lastTrainingAt: g.lastTrainingAt,
lastTrainingSettledKeys: g.lastTrainingSettledKeys,
lastTrainingSummary: g.lastTrainingSummary
};
}
} catch (_e) {}
return {
format: "BB_FULL_BACKUP_V1",
exportedAt: (new Date).toISOString(),
note: "Backup in one file: saved app data, tracked picks, team-results memory, learner settings, ALL learner runs, the Auto Parlay and the Omega store. Not in it: the unlock and the cloud key, caches, the copy of the screen and the ready predictions. Restore this single file on any device.",
ls: collectLs(),
tracker: trackerNow(),
big: big,
ledger: led
};
}
function setLastBackup() {
st.lastBackup = now();
try {
lsSet("BB_DUR_LAST_BACKUP", String(st.lastBackup));
} catch (_e) {}
tx([ "meta" ], "readwrite", function(t) {
t.objectStore("meta").put(st.lastBackup, "lastBackup");
});
}
