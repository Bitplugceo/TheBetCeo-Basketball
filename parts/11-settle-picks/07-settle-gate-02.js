/* PART of index.html. */
const _qh = _g(_hh), _qa = _g(_aa);
if (!Number.isFinite(_qh) || !Number.isFinite(_qa) || _qh < 0 || _qa < 0 || _qh + _qa <= 0) return {
ok: false,
reason: "quarter score not yet available"
};
return {
ok: true
};
}
if (final && _periodDependent) {
const _reconcile = bbSettleFinalPeriodsReconcile(pick, competition, sc);
if (!_reconcile.ok) return {
ok: false,
reason: "final period reconciliation failed: " + _reconcile.reason
};
sumFits = true;
}
if (sumFits && !(Number.isSafeInteger(sc.ftH) && Number.isSafeInteger(sc.ftA) && sc.ftH >= 0 && sc.ftA >= 0 && sc.ftH !== sc.ftA)) return { ok: false, reason: "impossible final score " + sc.ftH + "-" + sc.ftA };
if (final && !_periodDependent && (_periods === 2 || _periods === 4)) {
const sides = Array.isArray(competition.competitors) ? competition.competitors : [], full = c => c && Array.isArray(c.linescores) && c.linescores.length >= _periods && c.linescores.slice(0, _periods).every(x => bbStrictFinite(x && typeof x === "object" ? x.value != null ? x.value : x.displayValue : x));
if (sides.length === 2 && sides.every(full)) {
const fits = bbSettleFinalPeriodsReconcile(pick, competition, sc);
if (!fits.ok) return { ok: false, reason: "the final score does not fit the periods: " + fits.reason };
sumFits = true;
}
}
if (_mk === "h2" && (!Number.isFinite(sc.h2H) || !Number.isFinite(sc.h2A))) return {
ok: false,
reason: "second-half scores incomplete"
};
if (h1) {
if (!bbSettleH1Plausible(sc.h1H, sc.h1A)) return {
ok: false,
reason: "implausible 1H score " + sc.h1H + "-" + sc.h1A
};
if (!Number.isInteger(sc.ftH) || !Number.isInteger(sc.ftA) || sc.h1H > sc.ftH || sc.h1A > sc.ftA) return {
ok: false,
reason: "1H score exceeds or cannot be reconciled to same-event FT score"
};
if (final && !sumFits && !bbSettleFtPlausible(sc.ftH, sc.ftA)) return {
ok: false,
reason: "implausible FT score " + sc.ftH + "-" + sc.ftA
};
return {
ok: true
};
}
if (bbQxIsKey(pick.marketKey) && !bbQxQuartersFromCompetition(competition)) return {
ok: false,
reason: "quarter scores incomplete (need all four regulation quarters)"
};
if (!sumFits && !bbSettleFtPlausible(sc.ftH, sc.ftA)) return {
ok: false,
reason: "implausible FT score " + sc.ftH + "-" + sc.ftA
};
return {
ok: true
};
}
function settleTrackedPickFromCompetition(pick, competition, allowPartialSettlement = false) {
/* a pick that was NO PLAY when the game started never counts */
if (pick && pick.nowOff === true) return "pending";
if (!bbCompetitionMatchesTrackedPick(pick, competition)) return "pending";
if (pick && competition && bbSettleExplicitVoid(pick, competition)) {
pick.actualScore = "VOID";
pick.voidReason = String(competition.status && competition.status.type && (competition.status.type.description || competition.status.type.name) || "cancelled");
pick.engineResultStatus = "push";
return "push";
}
const _gate = bbSettleGate(pick, competition, allowPartialSettlement);
if (!_gate.ok) {
try {
/* the quarters are not there yet: no fault, the sources are asked again at the next refresh */
trackerDebug(/missing_or_misaligned_final_period_scores/.test(_gate.reason) ? "waiting for the quarter scores of the source (stays pending)" : "settle refused (stays pending)", {
eventId: pick && pick.eventId,
market: pick && pick.marketKey,
reason: _gate.reason
});
} catch (_d) {}
return "pending";
}
const grade = _settleTrackedPickFromCompetitionCore(pick, competition, allowPartialSettlement);
try {
if (grade && grade !== "pending") {
const sl = bbPeriodScorelineForPick(pick, competition, allowPartialSettlement);
if (sl) {
pick.actualScore = sl.text;
pick.scoreOrientation = sl.orientation;
}
}
} catch (_sc) {}
return grade;
}
function bbScNorm(s) {
return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
