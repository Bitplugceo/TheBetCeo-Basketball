/* PART of index.html. */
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
