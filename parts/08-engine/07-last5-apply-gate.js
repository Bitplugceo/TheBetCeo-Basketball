/* PART of index.html. */
/* Design: a list of meetings with a gap lets no pick through. A season that failed to load is no gap when it ended before the first day that counts. */
function bbLast5H2HGap() {
const g = AppState && AppState.context && AppState.context.data && AppState.context.data.h2hIncomplete || window.__bbH2HIncomplete || null;
if (!g) return null;
const old = !(g.failedRequests || []).length && Array.isArray(g.failedSeasons) && g.failedSeasons.length > 0 && g.failedSeasons.every(c => {
const y = Number(String(c).replace(/^\D+/, "").slice(0, 4));
return y > 2000 && Date.UTC(y + 1, 7, 1) <= bbLast5H2HFromMs();
});
return old ? null : g;
}
function bbLast5ApplyGate(p, rawMarketInputs) {
if (!p || typeof p !== "object") return false;
const mk = String(p.marketKey || "").toLowerCase().trim();
const pickText = String(p.pick || p.displayPick || p.blockedPick || "").trim();
const directionMatch = /\b(OVER|UNDER)\b/i.exec(pickText);
const direction = directionMatch ? directionMatch[1].toUpperCase() : "";
const marginMarket = [ "winner", "handicap" ].indexOf(mk) >= 0;
const fail = (code, detail, info) => {
p.lastFive = Object.assign({
ok: false,
status: "FAIL",
rule: "MEETINGS_AND_FORM",
code: code,
detail: String(detail || "")
}, info || {});
/* in Normal nothing the meetings or the form say stops a pick, a list that was not read included */
if (!engineRule.hard() && /^(H2H_PROVIDER_INCOMPLETE|CUTOFF_UNAVAILABLE)$/.test(code)) return false;
if (code === "H2H_SUPPORT_FAIL") {
try {
bbLast5ShadowLogVeto(p, mk, info, detail);
} catch (_shadowVetoErr) {}
}
forcePickNoPlayWithNote(p, (code === "FORM_FAIL" ? "RECENT FORM: " : "H2H QUALIFICATION: ") + code + (detail ? " — " + detail : ""));
return true;
};
/* the meetings and the last five games must both stand behind the pick; without two meetings that decide the form decides alone */
const settle = (h2h, form, team, teamLine) => {
const why = engineRule.agree(h2h, form);
p.formWindowDiagnostics = {
market: mk,
direction: direction,
team: team || "",
line: team ? teamLine : Number(p.line),
status: form.status,
gateApplied: engineRule.hard(),
rule: engineRule.id,
form: form
};
p.lastFive = {
ok: !why || !engineRule.hard(),
status: why ? "FAIL" : "PASS",
rule: "MEETINGS_AND_FORM",
hardVetoWouldApply: !!why && !engineRule.hard(),
market: mk,
form: form,
h2h: h2h
};
if (!engineRule.hard()) return false;
if (why === "meetings") return fail("H2H_SUPPORT_FAIL", h2h.used + " verified same-market meeting(s) do not meet the support threshold (" + h2h.hits + "/" + h2h.used + " support; " + h2h.requiredHits + " needed; " + h2h.pushes + " push(es) excluded; support is measured over decided meetings only).", {
form: form,
h2h: h2h
});
if (why) return fail("FORM_FAIL", "the last five games do not back this pick: " + form.text + ".", {
form: form,
h2h: h2h
});
return false;
};
try {
if (!mk) return fail("MARKET_UNRESOLVED", "Prediction market identity is missing; mandatory qualification cannot be performed.");
const incomplete = bbLast5H2HGap();
if (marginMarket) {
const mi = typeof bbLast5EvaluateMargin === "function" ? bbLast5EvaluateMargin(p, mk) : null;
if (!mi || !mi.info || !mi.info.pickTeam) return fail("SIDE_UNRESOLVED", "Winner/handicap pick cannot be mapped to Team A or Team B.");
const team = mi.info.pickTeam, line = Number(mi.info.line || 0);
if (!Number.isFinite(line)) return fail("LINE_INVALID", "Winner/handicap line is invalid.");
if (!Number.isFinite(bbLast5CutoffMs())) return fail("CUTOFF_UNAVAILABLE", "Prediction cutoff is invalid; historical results cannot be trusted.");
if (incomplete) return fail("H2H_PROVIDER_INCOMPLETE", "The historical provider response was incomplete; partial H2H data cannot qualify this prediction.", {
providerCoverage: incomplete
});
const met = bbLast5H2HMargins();
p.reach = mk === "winner" ? null : engineRule.reach(line, function(l, up) { const t = up ? "B" : "A"; return !engineRule.agree(bbLast5MarginQualification(met, l, t, true), bbLast5MarginFormCheck(t, l)); });
return settle(bbLast5MarginQualification(met, line, team, true), bbLast5MarginFormCheck(team, line), team, line);
}
if (!direction) return fail("PICK_DIRECTION_UNRESOLVED", "A total-market prediction must resolve to OVER or UNDER; unresolved pick direction cannot bypass mandatory qualification.");
if (!(bbStrictFinite(p.line) && Number(p.line) > 0)) return fail("LINE_INVALID", "A finite positive executable market line is required.");
if (p.displayLineUsed != null && String(p.displayLineUsed).trim() !== "") {
const displayLine = Number(p.displayLineUsed);
if (!Number.isFinite(displayLine) || Math.abs(displayLine - Number(p.line)) > 1e-7) return fail("LINE_MISMATCH", "The qualification line differs from the line shown to the user.");
}
const league = String(p.league || bbLast5LeagueKey() || "");
const eligibility = getLeagueMarketEligibility(league, mk);
if (!eligibility || eligibility.playable !== true) return fail("MARKET_NOT_ELIGIBLE", String(eligibility && eligibility.reason || "Market is not verified for this league."));
if (!Number.isFinite(bbLast5CutoffMs())) return fail("CUTOFF_UNAVAILABLE", "Prediction cutoff is invalid; historical results cannot be trusted.");
if (incomplete) return fail("H2H_PROVIDER_INCOMPLETE", "The historical provider response was incomplete; partial H2H data cannot qualify this prediction.", {
providerCoverage: incomplete
});
if (mk === "w_ou") {
const team = bbH2HFinalPickTeam(p);
if (!team) return fail("SIDE_UNRESOLVED", "Winner & Total pick cannot be mapped to Team A or Team B.");
const e = bbH2HFinalEvaluate(p), joint = { status: e.status === "PASS" || e.status === "FAIL" ? e.status : "UNAVAILABLE", used: e.used, hits: e.hits, requiredHits: e.required, pushes: e.pushes, decided: e.decided, supportShare: e.supportShare, reason: e.reason };
p.reach = null;
return settle(joint, bbFormFinalCheck(p), team, 0);
}
const met = bbLast5H2H(mk === "w_ou" ? "ft" : mk);
p.reach = engineRule.reach(p.line, function(l, up) { const s = up ? "OVER" : "UNDER"; return !engineRule.agree(bbLast5H2HQualification(met, l, s), bbLast5FormCheck(mk, l, s)); });
return settle(bbLast5H2HQualification(met, Number(p.line), direction), bbLast5FormCheck(mk, Number(p.line), direction));
} catch (e) {
return fail("GATE_EXECUTION_ERROR", String(e && e.message || e || "Unknown error; fail-closed."));
}
}
