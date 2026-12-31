/* PART of index.html. */
function bbFormFinalCheck(p) {
const mk = String(p.marketKey || "").toLowerCase().trim(), line = Number(bbStrictFinite(p.displayLineUsed) ? p.displayLineUsed : p.line);
if (mk === "winner" || mk === "handicap") {
const team = bbH2HFinalPickTeam(p);
return team ? bbLast5MarginFormCheck(team, mk === "handicap" ? line : 0) : engineRule.form(null, 0, "");
}
const dir = /\b(OVER|UNDER)\b/i.exec(String(p.pick || p.displayPick || ""));
const tot = bbLast5FormCheck(mk, line, dir ? dir[1] : p.wouDir);
if (mk !== "w_ou") return tot;
const wt = bbH2HFinalPickTeam(p), win = wt ? bbLast5MarginFormCheck(wt, 0) : engineRule.form(null, 0, "");
return Object.assign({}, tot, { status: tot.status === "FAIL" || win.status === "FAIL" ? "FAIL" : tot.status === "PASS" && win.status === "PASS" ? "PASS" : "UNAVAILABLE", text: "total: " + tot.text + "; winner: " + win.text, winner: win });
}
function bbH2HFinalGate(picks, league) {
if (!Array.isArray(picks) || BB_H2H_FINAL.enabled === false || !engineRule.hard()) return picks;
picks.forEach(function(p) {
try {
if (!p || typeof p !== "object" || !p.marketKey) return;
var cur = String(p.pick == null ? "" : p.pick).trim();
if (!cur || cur === "NO PLAY" || cur === "—" || cur === "NaN") return;
var lineChecked = String(p.displayLineUsed != null ? p.displayLineUsed : p.line);
if (p.h2hFinalGate && p.h2hFinalGate.pickChecked === cur && p.h2hFinalGate.lineChecked === lineChecked) return;
var q = p.lastFive && p.lastFive.rule === "MEETINGS_AND_FORM" && p.lastFive.form && p.lastFive.form.status === "PASS" && p.lastFive.h2h ? p.lastFive.h2h : null;
if (q && q.status === "PASS") {
p.h2hFinalGate = { rule: "MEETINGS_AND_FORM", status: "PASS", vetoApplied: true, sharedWithQualification: true, hits: q.hits, used: q.used, required: q.requiredHits, pushes: q.pushes, decided: q.decided, pickChecked: cur, lineChecked: lineChecked, summary: "H2H supports " + q.hits + " of " + (q.decided != null ? q.decided : q.used) + " decided meetings (need " + q.requiredHits + ")" };
return;
}
var r = bbH2HFinalEvaluate(p), form = bbFormFinalCheck(p);
const notAgreed = engineRule.agree(r, form);
if (notAgreed === "form") r.formStatus = form.status;
const alone = !notAgreed && r.status !== "PASS";
r.status = notAgreed ? "FAIL" : "PASS";
r.form = form;
r.pickChecked = cur;
r.lineChecked = lineChecked;
p.h2hFinalGate = r;
if (r.status === "PASS") {
r.summary = alone ? "Fewer than two meetings that decide: the last five games decide alone (" + form.text + ")" : "H2H supports " + r.hits + " of " + r.decided + " decided meetings (need " + r.required + " of " + r.decided + "; " + r.pushes + " push(es) excluded)";
return;
}
var why = r.reason === "H2H_PROVIDER_INCOMPLETE" ? "H2H QUALIFICATION: H2H_PROVIDER_INCOMPLETE — the list of past meetings is not complete." : r.formStatus ? "RECENT FORM: FORM_FAIL — the last five games do not back this pick: " + form.text + "." : "H2H QUALIFICATION: H2H_SUPPORT_FAIL — only " + r.hits + " of " + r.decided + " decided same-market meetings support this pick; " + r.required + " of " + r.decided + " required (" + r.pushes + " push(es) excluded).";
r.summary = why;
forcePickNoPlayWithNote(p, why);
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.isLock = false;
p.lockRestricted = true;
try {
if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, null);
} catch (_g) {}
p.note = why;
} catch (e) {
p.h2hFinalGate = {
rule: "SCALED_SAME_MARKET_H2H_FINAL_GATE",
status: "FAIL",
vetoApplied: true,
reason: "H2H_CHECK_ERROR",
error: String(e && e.message || e)
};
forcePickNoPlayWithNote(p, "H2H QUALIFICATION: H2H_CHECK_ERROR — the meetings and the recent form could not be checked.");
}
});
return picks;
}
window.bbH2HFinalGate = bbH2HFinalGate;
window.bbH2HFinalEvaluate = bbH2HFinalEvaluate;
