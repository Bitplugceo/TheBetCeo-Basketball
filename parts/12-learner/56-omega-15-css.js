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
function tick() {
try {
if (!alReady()) return;
if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
storageGuard(false);
catchUpSettle(false);
if (!histRecoveryBusy && nowMs() - histLastCheckAt > 9e4) {
histLastCheckAt = nowMs();
recoverHistoricalLedger().then(state => {
if (state && Number(state.pendingBeforeRun) > 0) {
FB = null;
loadFacts(true);
S.lab.lastSig = "";
refreshUi(true);
if (!jobBusy) runJob(true);
}
}).catch(() => {});
}
if (S.eras.length === 0) checkEra();
checkCfg();
coreCanary();
const stale = !S.lab.lastRunAt || nowMs() - S.lab.lastRunAt > 6 * MS_H;
if (!jobBusy && (S.job.running || S.lab.lastSig !== jobSig() || stale)) runJob(false); else if (!jobBusy) {
tunerAutopilot();
}
} catch (e) {
noteError("OMEGA tick: " + String(e && e.message || e), "omega");
}
}
const CSS = `\n    .bbom{--ink:#eaf0f8;--muted:#99a8ba;--surface:#101824;--surface2:#151f2e;--stroke:#2a3749;--cyan:#55d6ff;--green:#4bdd9a;--amber:#ffc66d;--red:#ff6d7a;color:var(--ink);font:14px/1.5 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:grid;gap:12px;margin:0 0 12px;background:transparent;box-sizing:border-box;min-width:0}\n    .bbom *{box-sizing:border-box;border-radius:0!important}\n    .bbom .hero{position:relative;overflow:hidden;background:linear-gradient(135deg,#111a28,#172638 55%,#111723);color:var(--ink);border:1px solid #314256;border-top:2px solid var(--cyan);padding:16px 38px 16px 16px;box-shadow:none;min-width:0}\n    .bbom h2{margin:0;font-size:22px;line-height:1.25;color:#f4f8ff;font-weight:900;letter-spacing:-.4px}\n    .bbom .eyebrow{font-size:11px;letter-spacing:.14em;color:var(--cyan);text-transform:uppercase;font-weight:900;margin-bottom:5px}\n    .bbom .hero>.muted{color:var(--muted);font-size:12px;overflow-wrap:anywhere}\n    .bbom .hero p.muted{font-size:13px;line-height:1.55;color:#bdc9d8}\n    .bbom .bar{height:8px;background:#080e16;border:1px solid #39485d;overflow:hidden;margin:9px 0}\n    .bbom .bar i{display:block;height:100%;background:var(--cyan)}\n    .bbom button{background:#1b2939;color:var(--ink);border:1px solid #39485d;padding:9px 12px;font:inherit;font-size:11px;font-weight:850;margin:4px 6px 0 0;cursor:pointer;box-shadow:none;touch-action:manipulation}\n    .bbom button:hover{border-color:var(--cyan)}\n    .bbom button:first-of-type:not(.bbom-info-btn),.bbom .hero button:not(.alt):not(.bbom-info-btn){background:var(--cyan);color:#07121e;border-color:var(--cyan)}\n    .bbom button.alt{background:#1b2939;color:var(--ink);border-color:#39485d}\n    .bbom button.alt:hover{border-color:var(--cyan)}\n    .bbom button:focus-visible,.bbom summary:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}\n    .bbom .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n    .bbom .k{position:relative;min-width:0;background:linear-gradient(150deg,var(--surface2),var(--surface));color:var(--ink);border:1px solid var(--stroke);border-top:2px solid #314256;padding:12px;box-shadow:none;overflow-wrap:anywhere}\n    .bbom .k:nth-child(1),.bbom .k:nth-child(3){border-top-color:var(--cyan)}\n    .bbom .k:nth-child(2){border-top-color:var(--green)}\n    .bbom .k:nth-child(4){border-top-color:var(--amber)}\n    .bbom .k .k-label{display:block;padding-right:24px;color:var(--muted);font-size:10px;text-transform:uppercase;letter-spacing:.08em;line-height:1.4;font-weight:850}\n    .bbom .k b{display:block;margin-top:4px;color:var(--ink);font-size:22px;line-height:1.25;overflow-wrap:anywhere}\n    .bbom .k:nth-child(1) b,.bbom .k:nth-child(3) b{color:var(--cyan)}\n    .bbom .k:nth-child(2) b{color:var(--green)}\n    .bbom .k:nth-child(4) b{color:var(--amber)}\n    .bbom .k .tag{display:inline-block;margin-top:1px}\n    .bbom .sec{position:relative;min-width:0;background:var(--surface);color:var(--ink);border:1px solid var(--stroke);border-top:2px solid #314256;padding:0;box-shadow:none;overflow:hidden}\n    .bbom details.sec[open]{border-top-color:var(--cyan)}\n    .bbom .sec-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;min-width:0;cursor:pointer;list-style:none;padding:12px 40px 12px 12px;background:#131d2a;color:var(--ink);font-weight:850}\n    .bbom .sec-summary::-webkit-details-marker{display:none}\n    .bbom .sec-summary::marker{content:""}\n    .bbom .sec-summary .sec-title{font-size:15px;line-height:1.35;overflow-wrap:anywhere}\n    .bbom .sec-summary .sec-chevron{flex:0 0 auto;color:var(--cyan);font-size:14px;font-weight:900;line-height:1}\n    .bbom details.sec:not([open]) .sec-chevron{transform:rotate(-90deg)}\n    .bbom .sec-body{padding:5px 12px 12px;min-width:0;background:var(--surface)}\n    .bbom .row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:8px 0;border-top:1px solid #243143;font-size:12px;color:#d9e3ef;overflow-wrap:anywhere;min-width:0}\n    .bbom .row>span:first-child{flex:1;min-width:0;overflow-wrap:anywhere}\n    .bbom .row>span:last-child{text-align:right;max-width:58%;min-width:0;overflow-wrap:anywhere}\n    .bbom .muted{color:var(--muted);font-size:12px}\n    .bbom .watchdog-row>span:first-child{padding-right:4px}\n    .bbom .watchdog-row strong{color:#f0f6ff;font-size:12px}\n    .bbom .watchdog-fix{margin-top:5px;color:#a8e8fb;font-size:11px;line-height:1.45;overflow-wrap:anywhere}\n    .bbom .watchdog-fix b{color:var(--cyan)}\n    .bbom .tag{display:inline-block;background:#192536;color:#d9e3ef;border:1px solid #39485d;padding:2px 6px;font-size:10px;font-weight:900;white-space:nowrap;align-self:flex-start}\n    .bbom .tag.ARMED,.bbom .tag.PROVEN{background:#123e48;color:#8feaff;border-color:#28758a}\n    .bbom .tag.PROMISING{background:#3a3020;color:#ffd38f;border-color:#66502d}\n    .bbom .tag.OFF,.bbom .tag.KEEP,.bbom .tag.GATHERING,.bbom .tag.INFO,.bbom .tag.LOW{background:#192536;color:#b7c6d8;border-color:#39485d}\n    .bbom .tag.HIGH{background:#351c25;color:#ffabb1;border-color:#7a3541}\n    .bbom .tag.MED{background:#3a3020;color:#ffd38f;border-color:#66502d}\n    .bbom .bbom-info-btn{position:absolute;z-index:2;top:6px;right:6px;display:flex;align-items:center;justify-content:center;width:18px;height:18px;min-width:18px;padding:0;margin:0;background:#151f2e;color:var(--cyan);border:1px solid #39485d;font-size:10px;line-height:1;box-shadow:none}\n    .bbom .bbom-info-btn:hover{background:#1b2939;border-color:var(--cyan)}\n    .bbom details.bbom-details{position:relative;min-width:0;background:var(--surface);border:1px solid var(--stroke);border-top:2px solid #314256;padding:10px 12px 12px;color:var(--ink);overflow:hidden}\n    .bbom details.bbom-details[open]{border-top-color:var(--cyan)}\n    .bbom details.bbom-details summary{cursor:pointer;color:var(--ink);font-weight:850;padding:6px 28px 6px 0;list-style:none}\n    .bbom details.bbom-details summary::-webkit-details-marker{display:none}\n    .bbom details.bbom-details pre{white-space:pre-wrap;overflow-wrap:anywhere;font-size:11px;color:#b7f0ff;background:#080e16;border:1px solid #34445a;padding:8px}\n    .bbom .bbom-info-overlay{display:none;position:fixed;inset:0;z-index:20000;align-items:center;justify-content:center;padding:12px;background:rgba(3,8,15,.82);box-sizing:border-box}\n    .bbom .bbom-info-overlay.open{display:flex}\n    .bbom .bbom-info-card{position:relative;width:min(620px,100%);max-height:min(82dvh,760px);display:flex;flex-direction:column;overflow:hidden;background:#101824;color:var(--ink);border:1px solid #314256;border-top:2px solid var(--cyan);box-shadow:0 12px 36px rgba(0,0,0,.42)}\n    .bbom .bbom-info-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 14px 10px;border-bottom:1px solid var(--stroke);flex-shrink:0;background:#131d2a}\n    .bbom .bbom-info-head h3{font-size:17px;line-height:1.3;margin:0;color:#f4f8ff;padding-right:4px}\n    .bbom .bbom-info-close{flex:0 0 auto;margin:0;padding:6px 9px;background:#1b2939;color:var(--ink);border:1px solid #39485d;font-size:12px}\n    .bbom .bbom-info-body{padding:12px 16px 16px;overflow:auto;overscroll-behavior:contain;font-size:13px;line-height:1.55;color:#d9e3ef}\n    .bbom .bbom-info-body p{margin:0 0 10px}\n    .bbom .bbom-info-body ul{padding-left:20px;margin:5px 0 12px}\n    .bbom .bbom-info-body li{margin:0 0 6px}\n    .bbom .bbom-info-body strong{color:#f4f8ff}\n    .bbom .bbom-info-note{padding:9px 10px;margin-top:10px;background:#152635;border-left:3px solid var(--cyan);color:#cfe8f3}\n    @media(max-width:420px){.bbom .grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bbom .hero{padding:14px 34px 14px 12px}.bbom h2{font-size:20px}.bbom .k{padding:10px}.bbom .sec-summary{padding:11px 36px 11px 10px}.bbom .sec-summary .sec-title{font-size:14px}.bbom .sec-body{padding:4px 10px 10px}.bbom .row{gap:7px}.bbom .row>span:last-child{max-width:54%}.bbom .bbom-info-overlay{padding:10px}.bbom .bbom-info-card{max-height:86dvh}}\n    #trackerAnalyticsPanel .bbom-info-auto{position:absolute!important;z-index:6;top:6px;right:6px;display:flex;align-items:center;justify-content:center;width:20px;height:20px;min-width:20px;padding:0;margin:0;background:#151f2e;color:#55d6ff;border:1px solid #39485d;font:10px/1 system-ui,-apple-system,sans-serif;box-shadow:none;border-radius:0!important;cursor:pointer}\n    #trackerAnalyticsPanel .bbal-card,#trackerAnalyticsPanel .bbal-stat,#trackerAnalyticsPanel .bbal-hero,#trackerAnalyticsPanel .bbal-notice,#trackerAnalyticsPanel .bbbr .hero,#trackerAnalyticsPanel .bbbr .k,#trackerAnalyticsPanel .bbbr .sec{position:relative}\n    #trackerAnalyticsPanel .bbal-card-head{padding-right:42px!important}\n    #trackerAnalyticsPanel .bbal-stat{padding-right:38px!important}\n    #trackerAnalyticsPanel .bbal-notice{padding-right:36px!important}\n    #trackerAnalyticsPanel .bbbr .sec>h3{padding-right:34px}\n`;
const sectionOpen = Object.create(null);
sectionOpen.liveNow = true;
const pc = v => bbStrictFinite(v) ? (v * 100).toFixed(1) + "%" : "NaN";
