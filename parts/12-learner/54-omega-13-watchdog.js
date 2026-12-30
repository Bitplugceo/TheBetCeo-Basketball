/* PART of index.html. Inside installBBOmega, piece 13 of 19. */
async function bbRenderWaitingGames(force) {
const body = document.getElementById("waitingGamesBody");
if (!body) return;
/* a saved list is looked for once after the page has loaded */
if (!bbWaitingGamesEnabled && !bbWaitingGamesCache && !bbWaitingGamesLoadTried) {
bbWaitingGamesLoadTried = true;
const saved = await bbWaitingGamesLoad();
if (saved && saved.games.length && !bbWaitingGamesCache) {
bbWaitingGamesEnabled = true;
bbWaitingGamesCache = saved;
}
}
if (!bbWaitingGamesEnabled) {
if (bbWaitingGamesRowsKey !== "off") {
bbWaitingGamesRowsKey = "off";
bbWaitingGamesRowsHtml = "";
body.innerHTML = "";
}
return;
}
if (!bbWaitingGamesCache) bbWaitingGamesCache = await bbWaitingGamesLoad();
if (!bbWaitingGamesCache) {
try {
const snap = bbWaitingGamesCapture();
if (snap && snap.games.length) {
await bbWaitingGamesSave(snap);
bbWaitingGamesCache = snap;
}
} catch (_cE) {}
}
if (!bbWaitingGamesCache || !Array.isArray(bbWaitingGamesCache.games) || !bbWaitingGamesCache.games.length) {
if (bbWaitingGamesRowsKey !== "empty") {
bbWaitingGamesRowsKey = "empty";
bbWaitingGamesRowsHtml = "";
body.innerHTML = "";
}
return;
}
const live = new Map;
try {
const st = AL();
(st && Array.isArray(st.batches) ? st.batches : []).forEach(b => {
if (!b || !b.eventId) return;
const k = norm(b.league) + ":" + String(b.eventId);
const mkts = Array.isArray(b.markets) ? b.markets : [];
const prev = live.get(k);
const entry = prev || { raw: [] };
mkts.forEach(m => {
if (!m) return;
const nm = {
k: String(m && m.marketKey || ""),
ln: m && m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null,
av: m && m.actualValue != null && Number.isFinite(Number(m.actualValue)) ? Number(m.actualValue) : null,
r: m && m.result ? String(m.result) : ""
};
const idx = entry.raw.findIndex(x => x && x.k === nm.k && x.ln === nm.ln);
if (idx < 0) entry.raw.push(nm);
else {
const cur = entry.raw[idx];
const curRank = (cur.r ? 2 : 0) + (cur.av != null ? 1 : 0);
const nmRank = (nm.r ? 2 : 0) + (nm.av != null ? 1 : 0);
if (nmRank > curRank) entry.raw[idx] = nm;
}
});
if (!prev) live.set(k, entry);
});
} catch (_lE) {}
const games = bbWaitingGamesCache.games;
let records = 0, pending = 0, resolved = 0;
const gameRows = [];
games.forEach(g => {
const lv = live.get(String(g.l || norm(g.l)) + ":" + String(g.i));
const recs = [];
let hasPending = false;
(g.m || []).forEach(m => {
if (!m) return;
records++;
const lm = lv && Array.isArray(lv.raw) ? (lv.raw.find(x => x && x.k === m.k && x.ln === m.ln && x.r) || lv.raw.find(x => x && x.k === m.k && x.ln === m.ln) || null) : null;
const res = lm && lm.r ? String(lm.r) : (m.r || "");
const av = lm && lm.av != null ? lm.av : m.av;
if (res) resolved++;
else {
pending++;
hasPending = true;
}
const statusCls = !res ? "track-pending" : res === "WIN" ? "track-win" : res === "LOSS" ? "track-loss" : res === "PUSH" ? "track-push" : "track-pending";
let statusHtml = '<div style="font-weight:900; font-size:10px;">' + esc(res ? res.toUpperCase() : "PENDING") + '</div>';
if (res && av != null) {
statusHtml += '<div class="tracker-status-score" style="font-size:9px; font-weight:800; line-height:1.15; margin-top:2px; color:inherit; opacity:0.95;">' + esc(String(av)) + '</div>';
}
const _npPk = /^NO\s*PLAY$/i.test(String(m.pk || ""));
const _showPk = _npPk && m.op ? m.op : String(m.pk || "NaN").replace(/^[—–-]+$/, "NaN");
const _pkMain = typeof formatTotalsPickWithLine === "function" ? formatTotalsPickWithLine(_showPk, m.k, m.ln) : _showPk;
let _pickCell;
if (_npPk && m.op) {
const _pkWas = typeof formatTotalsPickWithLine === "function" ? formatTotalsPickWithLine(m.op, m.k, m.ln) : m.op;
_pickCell = '<span style="font-weight:800;">NO PLAY</span> <span style="opacity:0.65;font-size:9px;">was ' + esc(_pkWas) + '</span>';
} else {
_pickCell = esc(_pkMain);
}
const _gradeCell = typeof bbNormalizeGradeLabel === "function" ? bbNormalizeGradeLabel(m.g || "NaN") : (m.g || "NaN");
recs.push({
isPend: !res,
html: '<tr>' +
'<td>' + esc(formatTrackedDate(Number(g.t) || 0)) + '</td>' +
'<td style="font-weight:800; text-transform:uppercase; font-size:10px;">' + (g.l || g.n ? esc(String(typeof bbTrackerLeagueLabel === "function" && g.l ? bbTrackerLeagueLabel(g.l) : (g.n || g.l)).toUpperCase()) : '<span style="text-transform:none">NaN</span>') + '</td>' +
'<td style="font-weight:900; text-transform:uppercase;">' + esc(String(g.a || "A") + " vs " + String(g.b || "B")) + '</td>' +
'<td style="font-weight:800;">' + esc(bbWaitingGamesMarketLabel(m.k)) + '</td>' +
'<td>' + esc(typeof formatPickLine === "function" ? formatPickLine({ line: m.ln }) : (m.ln != null ? String(m.ln) : "NaN")) + '</td>' +
'<td style="white-space: nowrap; font-size: 11px;">' + _pickCell + '</td>' +
'<td class="conf-none">' + esc(_gradeCell) + '</td>' +
'<td class="' + statusCls + '"><div class="tracker-status-stack">' + statusHtml + '</div></td>' +
'</tr>'
});
});
gameRows.push({
t: Number(g.t) || 0,
hasPending: hasPending,
recs: recs
});
});
gameRows.sort((a, b) => (b.hasPending - a.hasPending) || (a.t - b.t));
const rows = [];
gameRows.forEach(gr => {
gr.recs.filter(r => r.isPend).forEach(r => rows.push(r.html));
gr.recs.filter(r => !r.isPend).forEach(r => rows.push(r.html));
});
const headKey = (bbWaitingGamesCache.at || 0) + ":" + records + ":" + pending + ":" + resolved + ":" + cyrb53(rows.join(""));
if (force !== true && headKey === bbWaitingGamesRowsKey && bbWaitingGamesRowsHtml) return;
bbWaitingGamesRowsKey = headKey;
const sep = '<tr><td colspan="8" style="padding:8px 10px;text-align:left;">' +
'<span style="color:#d4af37;font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.6px;">\u23f3 Waiting for result \u2014 ' + records + ' record(s) \u00b7 ' + pending + ' pending \u00b7 ' + resolved + ' settled \u00b7 ' + games.length + ' game(s)</span>' +
'<span style="font-size:9px;color:#888;margin-left:8px;">one-time frozen snapshot of the stagnant backlog \u00b7 captured ' + esc(new Date(Number(bbWaitingGamesCache.at) || Date.now()).toLocaleString()) + ' \u00b7 new games are never added automatically \u00b7 rows stay listed after settlement until you clear them \u00b7 settled by the browser settler + the 24/7 Worker, never by hand</span>' +
'<button type="button" onclick="bbWaitingGamesRecapture().then(t => alert(t))" style="font-size:9px;padding:2px 8px;margin-left:8px;">Update snapshot</button>' +
'<button type="button" onclick="if (confirm(\'Remove the waiting records from this table? Ledger data is not touched.\')) bbWaitingGamesClear().then(t => alert(t))" style="font-size:9px;padding:2px 8px;margin-left:4px;">Clear list</button>' +
'</td></tr>';
bbWaitingGamesRowsHtml = sep + rows.join("");
body.innerHTML = bbWaitingGamesRowsHtml;
};
window.bbRenderWaitingGames = bbRenderWaitingGames;
let lastStoreGuard = 0;
function storageGuard(force) {
if (!force && nowMs() - lastStoreGuard < 10 * 6e4) return;
lastStoreGuard = nowMs();
try {
if (typeof window.bbLsChars === "function" && window.bbLsChars() * 2 > 3.6 * 1048576) {
const freed = window.bbFreeStorage();
log("Storage steward freed " + (freed * 2 / 1048576).toFixed(2) + " MB of browser storage.");
save();
}
} catch (_e) {}
}
function changepoints(rows) {
const out = {}, by = {};
rows.forEach(r => {
(by[r.mk] = by[r.mk] || []).push(r);
});
Object.keys(by).forEach(mk => {
const a = by[mk].map(r => ({
t: r.t,
e: r.actual - r.p0
}));
const n = a.length;
if (n < 40) return;
const pre = [ 0 ], sq = [ 0 ];
a.forEach(x => {
pre.push(pre[pre.length - 1] + x.e);
sq.push(sq[sq.length - 1] + x.e * x.e);
});
let best = null;
for (let k = 15; k <= n - 15; k++) {
const n1 = k, n2 = n - k, m1 = pre[k] / n1, m2 = (pre[n] - pre[k]) / n2, v1 = sq[k] / n1 - m1 * m1, v2 = (sq[n] - sq[k]) / n2 - m2 * m2, se = Math.sqrt(Math.max(.25, v1) / n1 + Math.max(.25, v2) / n2), t = (m2 - m1) / se;
if (!best || Math.abs(t) > Math.abs(best.t)) best = {
k: k,
t: t,
d: m2 - m1
};
}
if (best && Math.abs(best.t) >= 3.5 && Math.abs(best.d) >= .5) out[mk] = {
at: a[best.k].t,
shift: +best.d.toFixed(2),
t: +best.t.toFixed(1),
n: n
};
});
return out;
}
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
const cps = changepoints(rows);
S.changepoints = cps;
Object.keys(cps).forEach(mk => add("MED", "shift-" + mk, mk.toUpperCase() + " projections changed behaviour around " + new Date(cps[mk].at).toLocaleDateString() + " (bias moved " + cps[mk].shift + " pts)", "Statistically significant (t=" + cps[mk].t + ") — usually an engine change or a data-source change.", "Compare the engine before and after that date; the lab scores older and newer rows the same."));
await breath();
try {
const lf = typeof bbLossForensics === "function" ? bbLossForensics(rows) : null;
if (lf && lf.summary) {
S.lossForensics = lf.summary;
lf.findings.forEach(f => add(f.sev, f.id, f.title, f.detail, f.fix));
}
} catch (_eLf) {}
await breath();
try {
const pc = typeof bbPeriodCollapse === "function" ? bbPeriodCollapse(rows) : null;
if (pc && pc.summary) {
S.periodCollapse = pc.summary;
pc.findings.forEach(f => add(f.sev, f.id, f.title, f.detail, f.fix));
}
} catch (_ePc) {}
await breath();
try {
const mp = typeof bbMatchupProfiles === "function" ? bbMatchupProfiles(rows) : null;
if (mp && mp.summary) {
S.matchupProfiles = mp.summary;
mp.findings.forEach(f => add(f.sev, f.id, f.title, f.detail, f.fix));
}
} catch (_eMp) {}
await breath();
try {
const em = typeof bbEdgeMining === "function" ? bbEdgeMining(rows) : null;
if (em && em.summary) {
S.edgeMining = em.summary;
em.findings.forEach(f => add(f.sev, f.id, f.title, f.detail, f.fix));
}
} catch (_eEm) {}
await breath();
try {
const rf = typeof bbRestFatigue === "function" ? bbRestFatigue(rows) : null;
if (rf && rf.summary) {
S.restFatigue = rf.summary;
rf.findings.forEach(f => add(f.sev, f.id, f.title, f.detail, f.fix));
}
} catch (_eRf) {}
await breath();
try {
const sf = typeof bbStartFinishTendency === "function" ? bbStartFinishTendency(rows) : null;
if (sf && sf.summary) {
S.startFinish = sf.summary;
sf.findings.forEach(f => add(f.sev, f.id, f.title, f.detail, f.fix));
}
} catch (_eSf) {}
const lab = S.lab.last;
if (lab && lab.rows >= 20) {
if (lab.memCoverage < .4) {
const un = Object.keys(S.unresolved).sort((a, b) => S.unresolved[b] - S.unresolved[a]).slice(0, 8);
const fg = lab.factGames || 0;
add("HIGH", "names", "Memory recognised only " + Math.round(lab.memCoverage * 100) + "% of settled games", (fg < 300 ? "The team-results store holds only " + fg + " games" + (S.storageMb > 3.6 ? " (browser storage was full, so saves were failing; now cleaned)" : "") + ". " : "") + (un.length ? "Unmatched team names: " + un.join(", ") : "Teams have too few prior games in the store."), "Keep predicting: each run now saves team history reliably and the matcher now ignores sponsor/club words (BK, SK, Rapyd, Prague/Praha). Coverage refreshes on the next backtest.");
}
}
try {
const measure = () => {
let u = 0;
for (let i = 0; i < localStorage.length; i++) {
const k = localStorage.key(i);
u += (k.length + String(localStorage.getItem(k) || "").length) * 2;
}
return u;
};
let used = measure(), freedMb = 0;
if (used > 3.6 * 1048576 && typeof window.bbFreeStorage === "function") {
const before = used;
window.bbFreeStorage();
used = measure();
freedMb = (before - used) / 1048576;
log("Storage steward freed " + freedMb.toFixed(2) + " MB (" + (before / 1048576).toFixed(1) + " → " + (used / 1048576).toFixed(1) + " MB).");
}
S.storageMb = +(used / 1048576).toFixed(2);
if (used > 4.3 * 1048576) add("HIGH", "storage", "Browser storage is " + (used / 1048576).toFixed(1) + " MB of ~5 MB", "Automatic cleanup could not free enough; something else on this site is holding a lot of data.", "Export a backup (Learner → Export), then clear this site's other stored data in browser settings."); else if (freedMb > .05) add("INFO", "storage", "Storage auto-cleaned: freed " + freedMb.toFixed(1) + " MB (now " + (used / 1048576).toFixed(1) + " MB)", "Only caches and old log tails were trimmed; the learner ledger is untouched.", "");
} catch (_e) {}
if (st && st.dbStatus && !/persistent/i.test(st.dbStatus)) add("HIGH", "db", "Learner database is not persistent (" + st.dbStatus + ")", st.fallbackWarning || "", "Export a backup now; private browsing or storage pressure can wipe this.");
Object.keys(S.errors).sort((a, b) => S.errors[b].n - S.errors[a].n).slice(0, 5).forEach(k => add(S.errors[k].n >= 5 ? "HIGH" : "LOW", "err", "Runtime error ×" + S.errors[k].n + ": " + S.errors[k].msg.slice(0, 110), S.errors[k].where || "", "Locate by the message/line above and harden that call."));
if (S.probation) add("INFO", "probation", "Engine code changed — learned corrections on probation", (S.eras[S.eras.length - 1].diffs || []).slice(0, 8).join(", "), "");
let fwdVeto = [ 0, 0 ], mAbsE = [], mAbsM = [];
all.forEach(({b: b, m: m}) => {
if (!/^(WIN|LOSS)$/i.test(String(m.result || "")) && !fin(m.actualValue)) return;
const o = m.features && m.features.omega;
if (!o) return;
if (o.trap && o.trap.wouldVeto && String(m.decision) === "PLAY" && /^(WIN|LOSS)$/i.test(m.result)) {
fwdVeto[0]++;
if (/^WIN$/i.test(m.result)) fwdVeto[1]++;
}
if (o.blend && fin(o.blend.memMean) && fin(m.actualValue) && fin(m.baseProjection)) {
mAbsE.push(Math.abs(Number(m.actualValue) - Number(m.baseProjection)));
mAbsM.push(Math.abs(Number(m.actualValue) - Number(o.blend.memMean)));
}
});
S.forward = {
vetoN: fwdVeto[0],
vetoWins: fwdVeto[1],
memN: mAbsE.length,
engineMae: mAbsE.length ? +mean(mAbsE).toFixed(2) : null,
memoryMae: mAbsM.length ? +mean(mAbsM).toFixed(2) : null
};
S.findings = F;
save();
return F;
}
