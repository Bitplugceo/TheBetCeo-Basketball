/* PART of index.html. Inside installBBOmega, piece 13 of 19. */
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
