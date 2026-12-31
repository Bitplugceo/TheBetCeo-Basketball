/* PART of index.html. Inside installBBOmega, piece 14 of 19. */
let hist = [];
try { hist = JSON.parse(localStorage.getItem("BB_TUNER_APPLY_HISTORY_V2") || "[]"); } catch (_h) { hist = []; }
if (!Array.isArray(hist) || !hist.length) L.push("(no tuner apply history yet \u2014 nothing has been auto-applied so far)");
hist.slice(-50).reverse().forEach((r, i) => {
L.push("");
L.push("[#" + (hist.length - i) + "] " + (r.appliedAt || "?") + " \u00b7 scope " + (r.scope || "?") + (r.league ? " " + r.league : "") + " \u00b7 market " + (r.marketKey || "multi") + " \u00b7 sample " + (r.sampleCount != null ? r.sampleCount : "?") + "/" + (r.requiredSample != null ? r.requiredSample : "?"));
(r.parameters || []).forEach(pp => {
let pv = pp.previousValue, nv = pp.newValue;
if (Array.isArray(pv)) pv = "[" + pv.join(", ") + "]";
if (Array.isArray(nv)) nv = "[" + nv.join(", ") + "]";
L.push("    " + pp.key + ": " + pv + "  \u2192  " + nv);
});
if (r.reason) L.push("    WHY: " + r.reason);
if (r.provenance) L.push("    SOURCE: " + r.provenance);
if (r.proposalId) L.push("    proposal: " + r.proposalId);
});
} catch (_e3) { L.push("(change history section unavailable: " + _e3 + ")"); }
try {
sec2("[4] ENGINE SETTINGS TIMELINE (auto-detected config shifts)");
if (Array.isArray(S.eras) && S.eras.length) {
const er = S.eras[S.eras.length - 1];
L.push("Current era: " + er.id + " \u00b7 since " + new Date(er.at).toISOString());
(er.diffs || []).slice(0, 10).forEach(d => L.push("  diff: " + d));
} else L.push("(no eras recorded)");
if (Array.isArray(S.cfgChanges) && S.cfgChanges.length) {
S.cfgChanges.slice(0, 15).forEach(c => {
L.push("");
L.push("  change at " + new Date(c.at).toISOString() + ":");
(c.diffs || []).forEach(d => L.push("    " + d));
});
} else L.push("(no settings shifts recorded yet)");
} catch (_e4) { L.push("(timeline section unavailable: " + _e4 + ")"); }
try {
sec2("[5] SCOPED CORE SETTINGS THAT PASSED THE TEST (research, not used by live picks)");
const app = S.core && S.core.applied ? S.core.applied : {};
const keys = Object.keys(app);
if (!keys.length) L.push("(nothing promoted to applied yet)");
keys.forEach(k => {
const a = app[k];
L.push("  " + k + " \u2192 offense " + a.offense + " \u00b7 H2H " + a.h2h + " \u00b7 last 5 games");
});
} catch (_e5) { L.push("(applied settings section unavailable: " + _e5 + ")"); }
try {
sec2("[6] WATCHDOG FINDINGS & SUGGESTED ACTIONS");
if (!S.findings.length) L.push("(no open findings)");
S.findings.forEach(f => L.push("  [" + f.sev + "] " + f.title + (f.detail ? " \u2014 " + f.detail : "") + (f.fix ? "\n     SUGGESTED: " + f.fix : "")));
} catch (_e6) { L.push("(findings section unavailable: " + _e6 + ")"); }
try {
sec2("[7] WHERE THE LEARNED VALUES LIVE");
L.push("The values in [2] are used by the app; the values in [5] are research. All are kept with the learner's data. Nothing has to be copied into the code.");
} catch (_e7) { L.push("(hardcode section unavailable: " + _e7 + ")"); }
L.push("");
L.push("END OF REPORT \u2014 generated automatically by the learner.");
return L.join("\n");
}
let LIVE = null;
function liveWalk() {
const t = nowMs();
if (LIVE && t - LIVE.at < 2e4) return LIVE.W;
const W = new Walk;
playRows().forEach(r => W.add(r));
LIVE = {
at: t,
W: W
};
return W;
}
function metaTime(meta) {
const v = meta && (meta.eventDate || meta.startTimestamp || meta.eventTimestamp);
let t = null;
if (typeof v === "number" && Number.isFinite(v)) t = v < 1e12 ? v * 1e3 : v; else if (v) {
const p = Date.parse(String(v));
if (Number.isFinite(p)) t = p;
}
return t != null ? t : nowMs() + MS_H;
}
