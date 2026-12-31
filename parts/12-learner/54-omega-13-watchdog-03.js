/* PART of index.html. Inside installBBOmega, piece 13 of 19. */
async function watchdog(rows) {
const F = [];
const add = (sev, id, title, detail, fix) => F.push({
sev: sev,
id: id,
title: title,
detail: detail,
fix: fix || ""
});
const st = AL(), all = allRowsRaw();
let mism = 0, fixed = 0;
const touched = new Set;
all.forEach(({b: b, m: m}) => {
const sd = String(m.side || "").toUpperCase();
if (sd !== "OVER" && sd !== "UNDER" || !/^(ft|h1|h2|q[1-4]|hq|lq|team_[ab]|h1_team_[ab]|q1_team_[ab])$/.test(String(m.marketKey || "").toLowerCase()) || !fin(m.line) || !fin(m.actualValue) || !/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""))) return;
const exp = gradeSide(sd, m.line, m.actualValue);
if (exp && exp !== String(m.result).toUpperCase()) {
mism++;
if (S.level >= 2) {
m.resultBeforeOmegaRepair = m.result;
m.result = exp;
m.omegaRepairedAt = (new Date).toISOString();
fixed++;
touched.add(b);
}
}
});
if (fixed) {
try {
touched.forEach(b => BR().saveBatch(b));
BR().invalidate(true);
BR().saveMeta();
} catch (_e) {}
S.repairs += fixed;
log("Auto-repaired " + fixed + " mis-graded results (originals kept in resultBeforeOmegaRepair).");
}
if (mism) add(fixed ? "MED" : "HIGH", "grading", mism + " results disagreed with their own line and actual value" + (fixed ? " — auto-repaired" : ""), "Re-graded OVER/UNDER from stored line vs actual.", "Check settlement parsing for the affected market (see resultBeforeOmegaRepair on each row).");
let contra = 0;
all.forEach(({m: m}) => {
const sd = String(m.side || "").toUpperCase();
if (String(m.decision) === "PLAY" && (sd === "OVER" || sd === "UNDER") && fin(m.edge) && Number(m.edge) !== 0 && Number(m.edge) > 0 !== (sd === "OVER") && !m.appliedCorrection && !m.originalPick) contra++;
});
if (contra) add("MED", "edge-side", contra + " played picks have an edge pointing the opposite way to their side", "Either the side label or the edge sign was stored wrongly.", "Trace where side is derived for those markets.");
let cap = 0, post = 0;
all.forEach(({b: b}) => {
if (b.source) return;
cap++;
if (b.eventDateMs != null && b.capturedAtMs >= b.eventDateMs) post++;
});
if (cap >= 10 && post / cap > .25) add("HIGH", "late-capture", Math.round(100 * post / cap) + "% of live predictions were saved after kickoff", "Those rows are excluded from learning (they could leak the result).", "Run predictions before tip-off, or confirm the fixture start time is being read.");
let stuck = 0, stale = 0;
const lim = nowMs() - 2 * 24 * MS_H;
(st ? st.batches : []).forEach(b => {
if (b && b.eventDateMs && b.eventDateMs < lim && /^PENDING|NEEDS DATA/.test(String(b.status || "")) && (Array.isArray(b.markets) ? b.markets : []).some(m => m && !m.result && !m.settlementNote)) {
if (b.omegaStale) stale++; else stuck++;
}
});
if (stuck) add("MED", "pending", stuck + " saved runs are still unsettled 2+ days after their game", "The settlement feed has not reached them yet; the server tries each game again by itself" + (S.settle && S.settle.settled ? " (" + S.settle.settled + " settled so far)." : "."), "Nothing has to be done. Until a verified result arrives, these records remain pending and are excluded from learning; no outcome is inferred.");
if (stale) add("INFO", "pending-stale", stale + " old runs have no result in the feed after repeated tries", "Archived from the pending count (kept in the ledger, excluded from learning).", "These records remain in the ledger but are excluded from training until a verified settlement is available. The learner never invents a result.");
await breath();
const cal = calibRows(all).map(x => ({
p: x.p,
w: x.w
}));
if (cal.length >= 60) {
const ece = eceOf(cal), gap = mean(cal.map(x => x.p)) - mean(cal.map(x => x.w));
var _frzG11 = window.BB_ENGINE_OVERHAUL_FREEZE;
var _frzCalBlocked = !((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})());
if (_frzCalBlocked) {
if (_frzG11 && _frzG11.blocked) _frzG11.blocked("OMEGA", "calibration refit");
} else {
S.calibFit = await refitCalibration(calibRows(all));
}
const cf = S.calibFit || { active: false, note: "" };
S.calib = {
n: cal.length,
ece: +ece.toFixed(3),
gap: +gap.toFixed(3)
};
if (ece > .07) {
if (cf.active && S.level >= 2) {
const holdOk = cf.holdN >= 20 ? cf.holdCalEce <= .07 : cf.calEce <= .07;
add(holdOk ? "INFO" : "MED", "calibration", holdOk ? "Win probabilities would be corrected (raw error " + (ece * 100).toFixed(1) + " pts → " + ((cf.holdN >= 20 ? cf.holdCalEce : cf.calEce) * 100).toFixed(1) + " pts)" : "Win probabilities still " + ((cf.holdN >= 20 ? cf.holdCalEce : cf.calEce) * 100).toFixed(1) + " pts off after the correction", "Research only: win chances would be shrunk (a=" + cf.a + ", b=" + cf.b + ") from " + cal.length + " settled plays; live picks and grades do not use it. " + cf.note, holdOk ? "" : "Keep logging results; the shrink refits automatically every run.");
} else add(gap > 0 ? "HIGH" : "MED", "calibration", "Stated win probabilities are off by " + (ece * 100).toFixed(1) + " points on average" + (gap > .03 ? " (over-confident)" : ""), "Across " + cal.length + " settled plays. " + (cf.note || ""), S.level < 2 ? "Raise the autopilot level to 2+ so the shrink can be applied." : "Let the calibration refit run; consider tightening grade cut-offs.");
}
}
await breath();
