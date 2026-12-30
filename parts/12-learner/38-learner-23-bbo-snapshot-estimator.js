/* PART of index.html. Inside installBBAutonomousLearner, piece 23 of 26. */
async function bbALForceTrain(options) {
const quiet = !!(options && options.quiet);
try {
const trainingSkipped = g_bbAL.mode === "OFF";
const training = trainingSkipped ? null : await bbALTrainAll(true);
g_bbAL.lastNotice = trainingSkipped ? "Standard learning was skipped because learner mode is OFF." : "Manual validation pass finished.";
bbALSaveMeta();
bbALNotify();
return {
ok: true,
training: training || g_bbAL.lastTrainingSummary || null,
trainingSkipped: trainingSkipped,
learnerMode: g_bbAL.mode
};
} catch (e) {
const message = String(e && e.message || e);
g_bbAL.lastNotice = "Validation pass failed: " + message;
bbALSaveMeta();
bbALNotify();
if (!quiet) alert("Validation pass failed: " + message);
return {
ok: false,
error: message
};
}
}
function bbRenderLearnerPage() {
return bbALRenderPage();
}
function bbLiveChangeCount() {
const api = window.bbEvPromotions;
if (!api || typeof api.liveEntries !== "function") return "changes live in your picks: not known";
const n = typeof api.killed === "function" && api.killed() ? 0 : (api.liveEntries() || []).filter(e => e && (e.state === "CANARY" || e.state === "CHAMPION" || e.champion || e.challenger)).length;
return "changes live in your picks: " + n + " (from the evidence report)";
}
function bbRenderLearnerSection() {
const s = bbALBuildInsights();
return '<div class="bbal"><div class="bbal-card"><div class="bbal-card-head"><div><div class="bbal-card-title">Autonomous Learning Core</div><div class="bbal-card-sub">' + "Source: the learner on this phone, tests only · " + bbLiveChangeCount() + " · " + bbALEscape(g_bbAL.mode) + " · " + s.markets + " markets archived · " + s.settled + " graded/observed · " + s.changes + " changes logged</div></div>" + bbALRenderStatusPill() + '</div><div class="bbal-card-body"><button class="primary" onclick="bbALOpenConfigPage()">Open learning dashboard</button> <button onclick="bbALExport()">Export brain</button></div></div></div>';
}
function bbALOpenConfigPage() {
try {
if (typeof setTrackerModalView === "function") setTrackerModalView("configs"); else if (typeof renderConfigsPanel === "function") renderConfigsPanel();
} catch (_e) {}
}
const bbALOriginalGetLeagueEdgePointThreshold = typeof window.getLeagueEdgePointThreshold === "function" ? window.getLeagueEdgePointThreshold : typeof getLeagueEdgePointThreshold === "function" ? getLeagueEdgePointThreshold : null;
if (bbALOriginalGetLeagueEdgePointThreshold) {
window.getLeagueEdgePointThreshold = function(league, marketKey) {
return Number(bbALOriginalGetLeagueEdgePointThreshold.apply(this, arguments));
};
}
const bbALOriginalApplyBBMarketGate = typeof window.applyBBMarketGate === "function" ? window.applyBBMarketGate : null;
if (bbALOriginalApplyBBMarketGate) {
window.applyBBMarketGate = function(picks, rawInputs, league, parsed) {
try {
bbALApplyProjectionCorrections(picks, league, typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null);
} catch (e) {
try {
if (typeof engineDebug === "function") engineDebug("BBAL: pre-gate correction failed", {
error: String(e && e.message || e)
});
} catch (_e) {}
}
return bbALOriginalApplyBBMarketGate.apply(this, arguments);
};
}
const bbALOriginalBuildResultRows = typeof window.buildResultRows === "function" ? window.buildResultRows : null;
if (bbALOriginalBuildResultRows) {
window.buildResultRows = function(args) {
try {
bbALCapturePredictionBatch(args);
} catch (_e) {}
return bbALOriginalBuildResultRows.apply(this, arguments);
};
}
const bbALOriginalSettlePending = typeof window.settlePendingPicksFromCompetition === "function" ? window.settlePendingPicksFromCompetition : null;
if (bbALOriginalSettlePending) {
window.settlePendingPicksFromCompetition = function(eventId, competition, gameFinal) {
try {
bbALSettleFromCompetition(eventId, competition, !!gameFinal);
} catch (_e) {}
return bbALOriginalSettlePending.apply(this, arguments);
};
}
function bbALSetMode(mode) {
const next = String(mode || "").trim().toUpperCase();
if (![ "GUARD", "LEARN", "OFF" ].includes(next)) return false;
if (g_bbAL.mode === next) return true;
var _frzG7 = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
if (_frzG7 && _frzG7.blocked) _frzG7.blocked("BBAL", "mode change " + g_bbAL.mode + " -> " + next + " blocked");
g_bbAL.lastNotice = "Overhaul freeze active: learner mode change to " + next + " was blocked; mode remains " + g_bbAL.mode + ".";
return false;
}
const previous = g_bbAL.mode;
g_bbAL.mode = next;
g_bbAL.lastNotice = "Autonomous learner mode changed from " + previous + " to " + next + ".";
try {
bbALSaveMeta();
} catch (_e) {}
try {
bbALNotify();
} catch (_e) {}
if (next !== "OFF") {
try {
bbALScheduleTraining();
} catch (_e) {}
}
return true;
}
window.bbRenderLearnerPage = bbRenderLearnerPage;
window.bbRenderLearnerSection = bbRenderLearnerSection;
window.bbALSetMode = bbALSetMode;
window.bbALExport = bbALExport;
window.bbALImportFile = bbALImportFile;
window.bbALForceTrain = bbALForceTrain;
window.bbALOpenConfigPage = bbALOpenConfigPage;
const BBO = {
PRIOR_K: 12,
HALF_LIFE_DAYS: 75,
DOWN_MIN_N: 20,
DOWN_P: .9,
UP_MIN_N: 40,
UP_P: .97,
FDR_Q: .05,
MIN_CELL: 8,
MAX_ROWS: 40
};
function bboCdf(z) {
const t = 1 / (1 + .2316419 * Math.abs(z));
const d = .3989423 * Math.exp(-z * z / 2);
const p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
return z > 0 ? 1 - p : p;
}
function bboGroup(l) {
try {
return typeof BB_LEAGUE_GROUP === "object" && Object.prototype.hasOwnProperty.call(BB_LEAGUE_GROUP, l) && BB_LEAGUE_GROUP[l] || "G?";
} catch (_e) {
return "G?";
}
}
function bboRows() {
const by = new Map;
g_bbAL.batches.forEach(b => (b.markets || []).forEach(m => {
const r = String(m.result || "").toUpperCase();
if (r !== "WIN" && r !== "LOSS" || !m.side) return;
if (m.gateClass !== "PLAY" && m.gateClass !== "THRESHOLD_BLOCK") return;
if (!bbALRecordPregameEligible(b, m)) return;
const mk = String(m.marketKey).toLowerCase(), k = b.eventKey + "|" + mk + "|" + m.side, p = by.get(k);
if (!p || b.capturedAtMs > p.ts) by.set(k, {
league: bboNorm(b.league) || "unknown",
mk: mk,
fam: bbALBucket(mk),
grp: bboGroup(b.league),
win: r === "WIN",
play: m.gateClass === "PLAY",
t: b.eventDateMs,
ts: b.capturedAtMs
});
}));
return Array.from(by.values()).sort((a, b) => a.t - b.t);
}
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
const sd = Math.sqrt(p * (1 - p) / (lv.c[1] + K + 1));
return {
p: p,
ne: lv.c[1],
n: lv.c[2],
w: lv.c[3],
sd: sd,
pGood: 1 - bboCdf((be - p) / sd),
pBad: bboCdf((be - p) / sd),
clearsLow: p - .84 * sd > be
};
};
}
function bboVerdict(e, isPlay) {
if (isPlay && e.ne >= BBO.DOWN_MIN_N && e.pBad >= BBO.DOWN_P) return "DOWNGRADE";
if (!isPlay && e.ne >= BBO.UP_MIN_N && e.pGood >= BBO.UP_P && e.clearsLow) return "PROMOTE";
return isPlay ? "KEEP" : "STAY_OUT";
}
