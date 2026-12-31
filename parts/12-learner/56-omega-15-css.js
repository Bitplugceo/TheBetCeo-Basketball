/* PART of index.html. Inside installBBOmega, piece 15 of 19. */
async function runJob(force) {
if (jobBusy || !alReady()) return;
if (!window.bbHeavy.acquire("omega")) return;
jobBusy = true;
try {
try {
if (window.bbDurable && window.bbDurable.ready) await window.bbDurable.ready();
} catch (_durableReadyError) {}
/* Design: while the app is busy with something else the stored games are not read and only an empty stand-in comes back. A test over it said "0 games in memory"
   although hundreds were stored. So the test waits for the real games, and is tried again later when they do not come. */
for (let k = 0; loadFacts(true).deferred; k++) { if (k >= 40) return; await new Promise(f => setTimeout(f, 500)); }
const sig = jobSig();
if (!force && S.lab.lastSig === sig && !(S.job && S.job.running)) return;
S.job = {
running: true,
startedAt: nowMs(),
phase: "prepare",
i: 0,
total: 0,
sig: sig
};
saveNow();
refreshUi();
storageGuard(true);
S.unresolved = {};
loadFacts(true);
await breath();
const rows = labRows();
await breath();
S.job.total = rows.length;
const res = await runLab(rows, () => {
refreshUi(true);
});
applyLabResult(res);
S.job.phase = "core";
await runCoreLab();
S.job.phase = "audit";
await watchdog(rows);
await breath();
coreCanary();
tunerAutopilot();
S.lab.lastSig = sig;
S.job = {
running: false,
completedAt: nowMs(),
sig: sig
};
setTimeout(() => {
catchUpSettle(false);
}, 1500);
await kvSet("memtab", null);
log("Backtest complete over " + rows.length + " settled rows · policy " + S.cfg.status + " · " + S.findings.length + " finding(s).");
saveNow();
} catch (e) {
if (e && e.testStop) {
S.job.running = true;
saveNow();
return;
}
S.job = {
running: false,
error: String(e && e.message || e)
};
log("Backtest error: " + S.job.error);
noteError("OMEGA job: " + S.job.error, "omega");
saveNow();
} finally {
jobBusy = false;
window.bbHeavy.release("omega");
refreshUi();
}
}
let histLastCheckAt = 0;
