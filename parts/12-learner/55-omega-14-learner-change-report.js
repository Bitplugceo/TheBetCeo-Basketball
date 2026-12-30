/* PART of index.html. Inside installBBOmega, piece 14 of 19. */
function hardcodePack() {
const lines = [];
lines.push("policy: " + JSON.stringify({
status: S.cfg.status,
wm: S.cfg.wm,
evK: S.cfg.evK,
k: S.cfg.k,
half: S.cfg.half,
trapP: S.cfg.trapP
}));
lines.push("core (applied): " + JSON.stringify(S.core.applied));
lines.push("core lab all markets: " + JSON.stringify(S.core.last ? Object.keys(S.core.last).filter(mk => Object.prototype.hasOwnProperty.call(SID, mk)).reduce((o, mk) => {
const r = S.core.last[mk];
o[mk] = {
status: r && r.status,
best: r && r.best,
n: r && r.n
};
return o;
}, {}) : null));
lines.push("aliases learned: " + JSON.stringify(S.alias));
lines.push("eras: " + JSON.stringify(S.eras.map(e => ({
id: e.id,
at: new Date(e.at).toISOString(),
diffs: e.diffs.slice(0, 10)
}))));
lines.push("findings:");
S.findings.forEach(f => lines.push(" - [" + f.sev + "] " + f.title + (f.fix ? "  FIX: " + f.fix : "")));
return lines.join("\n");
}
function bbLearnerChangeReport() {
const L = [];
const bar = "==================================================";
const sec2 = t => { L.push("", bar, t, bar); };
L.push("LEARNER CHANGE REPORT \u2014 everything the learner changed, and why");
L.push("Generated: " + new Date().toISOString());
try {
sec2("[1] LEARNED POLICY (research only: D13 keeps it off live picks; status " + String(S.cfg && S.cfg.status || "OFF") + ")");
L.push("status: " + (S.cfg && S.cfg.status));
L.push("memory weight (wm): " + (S.cfg && S.cfg.wm) + " \u2014 share of the gap between the memory model and the engine projection that would be blended in");
L.push("evidence k (evK): " + (S.cfg && S.cfg.evK) + " \u2014 how much data a market needs before the learner trusts it");
L.push("kernel (k): " + (S.cfg && S.cfg.k) + " \u2014 memory blend factor");
L.push("half-life (half): " + (S.cfg && S.cfg.half));
L.push("trap probability (trapP): " + (S.cfg && S.cfg.trapP) + " \u2014 would-veto trap rule");

L.push("probation: " + (S.probation ? "learned corrections at " + Math.round(S.probation.scale * 100) + "% until " + S.probation.needed + " new results" : "none (full strength)"));
} catch (_e1) { L.push("(policy section unavailable: " + _e1 + ")"); }
try {
sec2("[2] PER-LEAGUE SETTINGS IN USE (live \u2014 the NBA != Germany BBL layer; each value says whether the learner changed it)");
const ov = typeof g_tunableParamLeagueOverrides === "object" && g_tunableParamLeagueOverrides ? g_tunableParamLeagueOverrides : {};
const lgKeys = Object.keys(ov).sort();
if (!lgKeys.length) L.push("(no per-league overrides yet \u2014 all leagues still use the code defaults)");
lgKeys.forEach(lg => {
L.push("");
L.push("LEAGUE: " + lg);
const params = ov[lg];
Object.keys(params).sort().forEach(pk => {
const e = params[pk];
let v = e && e.value;
if (Array.isArray(v)) v = "[" + v.join(", ") + "]";
let note = "";
let dflt = null; try { const T = typeof LEAGUE_EDGE_POINT_THRESHOLDS === "object" && LEAGUE_EDGE_POINT_THRESHOLDS ? LEAGUE_EDGE_POINT_THRESHOLDS[lg] : null; const map = { edgeFTPointThreshold: "ft", edgeH1PointThreshold: "h1", edgeTeamPointThreshold: "team" }; if (T && map[pk] && Number.isFinite(Number(T[map[pk]]))) dflt = Number(T[map[pk]]); } catch (_d) { dflt = null; }
const same = dflt != null && Number(v) === dflt;
L.push("  " + pk + " = " + v + (same ? "  (same as code default \u2014 not changed by the learner)" : dflt != null ? "  (LEARNED: code default " + dflt + ")" : "") + (e && e.lastVerifiedAt ? "  (last verified " + String(e.lastVerifiedAt).slice(0, 10) + ")" : "") + note);
});
});
} catch (_e2) { L.push("(per-league section unavailable: " + _e2 + ")"); }
try {
sec2("[3] FULL CHANGE HISTORY \u2014 every automatic change, with the reason");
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
L.push("  " + k + " \u2192 offense " + a.offense + " \u00b7 H2H " + a.h2h + " \u00b7 last 10 games");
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
function blendDelta(p, league, meta, projCur, sample) {
const mk = String(p && p.marketKey || "").toLowerCase();
if (!SUP.has(mk)) return null;
const line = num(p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line);
if (line == null || !fin(projCur)) return null;
const _cm = histCompetition({
fixtureMeta: meta || {}
}).id;
const mem = memPredict({
mk: mk,
teamA: sample.teamAName,
teamB: sample.teamBName,
roleA: sample.roleA,
t: metaTime(meta),
competitionId: _cm
}, S.cfg.k, S.cfg.half);
if (!mem) return {
delta: 0,
note: "no memory opinion (teams not in fact base)"
};
const armed = false , wmEff = S.cfg.wm * mem.ev / (mem.ev + S.cfg.evK);
const delta = armed ? clamp(wmEff * (mem.mean - Number(projCur)), -1.2 * mem.sd, 1.2 * mem.sd) : 0;
return {
delta: +delta.toFixed(3),
memMean: +mem.mean.toFixed(2),
memSd: +mem.sd.toFixed(2),
pOver: +pOverFrom(mem, line).toFixed(3),
ev: +mem.ev.toFixed(1),
nA: mem.nA,
nB: mem.nB,
nPair: mem.nPair,
wmEff: +wmEff.toFixed(3),
armed: armed
};
}
function postGate(picks, league, meta) {
if (!Array.isArray(picks)) return;
const W = liveWalk(), armed = false ;
picks.forEach(p => {
try {
if (!p || !p.marketKey) return;
const mk = String(p.marketKey).toLowerCase();
if (!SUP.has(mk)) return;
const txt = String(p.pick || "").toUpperCase();
const side = txt.startsWith("OVER") ? "OVER" : txt.startsWith("UNDER") ? "UNDER" : "";
if (!side) return;
const smp = BR().buildSample ? BR().buildSample(p, league, meta || null) : {
teamAName: p.teamAName,
teamBName: p.teamBName
};
const r = {
teamA: smp.teamAName,
teamB: smp.teamBName,
league: league,
competitionId: histCompetition({
fixtureMeta: meta || {}
}).id,
mk: mk
}, tp = W.best(r, side);
const wouldTrap = S.cfg.trapP > 0 && tp && tp.n >= 4 && tp.post >= S.cfg.trapP;
const why = wouldTrap ? "segment " + tp.key.replace(/\|/g, " · ") + " has lost " + (tp.n - tp.w) + " of " + tp.n + " (" + Math.round(tp.post * 100) + "% posterior loss probability)" : "";
p.omega = Object.assign({}, p.omega || {}, {
trap: {
post: tp ? +tp.post.toFixed(3) : null,
key: tp ? tp.key : null,
n: tp ? tp.n : 0,
teamColdForm: "NOT_COMPUTED_FROM_MARKET_OUTCOMES",
wouldVeto: !!why,
armed: armed
}
});
if (armed && why) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "OMEGA trap — " + why); else {
p.pick = p.displayPick = p.bufferedPickText = "NO PLAY";
p.isLock = false;
p.lockRestricted = true;
p.noPlayReason = "OMEGA trap — " + why;
}
bbSetFinalConfidenceGrade(p, null);
p.noPlay = true;
p.omegaVeto = why;
}
} catch (_e) {}
});
}
function onCapture(batch) {
const e = S.eras[S.eras.length - 1] || {};
let inj = null;
try {
const f = g => g && Array.isArray(g.notes) ? g.notes.slice(0, 12).map(x => String(typeof x === "string" ? x : x && (x.text || x.name || JSON.stringify(x)) || "").slice(0, 140)) : [];
inj = {
A: typeof g_injA !== "undefined" ? f(g_injA) : [],
B: typeof g_injB !== "undefined" ? f(g_injB) : []
};
} catch (_e) {}
return {
v: 1,
ver: VERSION,
era: e.id || null,
dna: e.sig ? String(e.sig).slice(0, 8) : null,
cfgHash: S.lastCfgHash ? S.lastCfgHash.slice(0, 8) : null,
probation: !!S.probation,
policy: {
status: S.cfg.status,
wm: S.cfg.wm,
trapP: S.cfg.trapP
},
core: S.core.applied,
series: captureSeries(),
form: window.__bbEvRunForm || null,
rate: window.__bbEvRunRate || null,
injuryNotes: inj
};
}
function noteError(msg, where) {
try {
const k = cyrb53(JSON.stringify([ String(msg).slice(0, 120), String(where || "").slice(0, 140) ]));
const o = S.errors[k] || (S.errors[k] = {
n: 0,
msg: String(msg).slice(0, 200),
where: String(where || "").slice(0, 140),
first: nowMs()
});
o.n++;
o.last = nowMs();
const ks = Object.keys(S.errors);
if (ks.length > 40) {
const at = x => Number(S.errors[x] && S.errors[x].last) || 0;
ks.sort((a, b) => at(a) - at(b)).slice(0, ks.length - 40).forEach(x => delete S.errors[x]);
}
save();
} catch (_e) {}
}
window.addEventListener("error", e => {
if (e && e.message && !/ResizeObserver|Script error\.?$/i.test(e.message)) noteError(e.message, (e.filename || "").split("/").pop() + ":" + (e.lineno || "?"));
});
window.addEventListener("unhandledrejection", e => {
const r = e && e.reason;
if (r && r.testStop) return;
noteError("Unhandled promise: " + String(r && r.message || r), "");
});
let jobBusy = false;
function jobSig() {
const e = S.eras[S.eras.length - 1];
return VERSION + "|" + Math.floor(settledAnyCount() / 100) + "|" + (e ? e.sig : "") + "|" + (loadFacts().key || "");
}
