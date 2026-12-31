/* PART of index.html. Inside installBBAutonomousLearner, piece 23 of 26. */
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
