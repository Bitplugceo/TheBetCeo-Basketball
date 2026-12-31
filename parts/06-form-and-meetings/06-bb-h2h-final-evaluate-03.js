/* PART of index.html. */
function bbH2HFinalObservations(mk, needMargin, needTotal) {
var meetings = null;
try {
meetings = bbH2HFinalMeetings(true);
} catch (_m) {
meetings = null;
}
var totalKey = mk === "w_ou" ? "ft" : mk, obs = [], skipped = 0;
if (meetings && meetings.length) {
meetings.forEach(function(m) {
if (obs.length >= BB_H2H_FINAL.window) return;
var e = m.row, o = {
id: String(e.id),
ts: m.ts,
total: NaN,
margin: NaN,
value: NaN
};
if (needTotal) o.total = bbH2HFinalRowValue(e, totalKey);
if (needMargin) {
var ft = bbH2HFinalFT(e);
o.margin = ft ? ft.a - ft.b : NaN;
}
o.value = needTotal ? o.total : o.margin;
var ok = (!needTotal || Number.isFinite(o.total)) && (!needMargin || Number.isFinite(o.margin));
if (ok) obs.push(o); else skipped++;
});
meetings = meetings.slice(0, obs.length + skipped);
var dated = { obs: obs, inWindow: meetings.length, skipped: skipped, source: "dated H2H meetings" };
if (obs.length >= BB_H2H_FINAL.minMeetings) return dated;
obs = []; skipped = 0;
}
var man = null;
try {
man = bbH2HFinalManual(mk === "w_ou" ? "ft" : mk);
} catch (_mm) {
man = null;
}
if (man && man.length) {
man.forEach(function(o) {
o.value = needTotal ? o.total : o.margin;
if ((!needTotal || Number.isFinite(o.total)) && (!needMargin || Number.isFinite(o.margin))) obs.push(o); else skipped++;
});
if (!dated || obs.length > dated.obs.length) return {
obs: obs,
inWindow: man.length,
skipped: skipped,
source: "manual H2H boxes"
};
}
if (dated) return dated;
return {
obs: [],
inWindow: 0,
skipped: 0,
source: "none"
};
}
function bbH2HFinalPickTeam(p) {
var txt = String(p.pick || p.displayPick || "").trim().toUpperCase();
if (/^TEAM A\b/.test(txt)) return "A";
if (/^TEAM B\b/.test(txt)) return "B";
if (/^(HOME|AWAY)\b/.test(txt)) {
var roleA = "";
try {
roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "";
} catch (_s) {}
if (roleA !== "home" && roleA !== "away") return "";
return /^HOME\b/.test(txt) === (roleA === "home") ? "A" : "B";
}
return "";
}
var BB_H2H_FINAL_TOTAL_MARKETS = [ "ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1", "q2", "q3", "q4", "hq", "lq", "q1_team_a", "q1_team_b" ];
var BB_H2H_FINAL_MARGIN_MARKETS = [ "winner", "handicap" ];
