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
