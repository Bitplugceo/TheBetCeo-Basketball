/* PART of index.html. Inside installBBAutonomousLearner, piece 13 of 26. */
/* Design: when the source still has no period scores a day after tip-off it never will: the market is closed as void, not left waiting */
if (Number(batch.eventDateMs) > 0 && Date.now() - Number(batch.eventDateMs) > 24 * 36e5) {
m.result = "VOID";
m.actualValue = null;
m.settledAt = bbALNowIso();
m.settlementNote = "The result source has no period scores for this game; market voided, not graded.";
batchChanged = true;
return;
}
if (m.settlementNote !== unsupportedNote) {
m.settlementNote = unsupportedNote;
batchChanged = true;
}
return;
}
const _settleMk = String(m.marketKey || "").toLowerCase();
if (!/^(winner|handicap)$/.test(_settleMk) && !MoreMarkets.has(_settleMk) && (!Number.isFinite(Number(actual)) || Number(actual) < 0)) return;
m.actualValue = Number(actual);
m.settledAt = bbALNowIso();
if (final) {
m.forecastErrorFinalVerified = true;
m.forecastErrorFinalSource = "competition-final-status";
}
let res;
if (_settleMk === "w_ou") {
const _wouScope = String(m.marketSettlementScope || "").toLowerCase();
m.actualMargin = _wouScope === "regulation_only" ? scores.regulationVerified ? scores.regulationTeamAMargin : null : _wouScope === "overtime_included" || m.scopeResolvedBy === "sportybet_incl_overtime" ? scores.teamAMargin : scores.regulationVerified && !scores.overtimeObserved ? scores.regulationTeamAMargin : null;
if (!bbStrictFinite(m.actualMargin)) { if (_again) Object.assign(m, _again); return; }
res = bbALScoreWinnerTotal(_frozenMarket, bbALNum(_frozenMarket.line), Number(actual), Number(m.actualMargin));
} else if (MoreMarkets.has(_settleMk)) { const _r = MoreMarkets.result(_settleMk, String(_frozenMarket.pick || "").trim().toUpperCase(), bbALMoreGame(scores, batch.eventId)); res = _r === undefined ? null : _r === null ? "PUSH" : _r ? "WIN" : "LOSS"; } else res = bbALScoreResult(_frozenMarket, actual);
if (!res && String(m.decision || "PLAY").toUpperCase() !== "NO PLAY" && !m.forecastOnly) {
if (_again) { Object.assign(m, _again); return; }
m.result = m.settledAt = m.settlementNote = null;
m.forecastErrorFinalVerified = false;
m.forecastErrorFinalSource = null;
if (bbALMarkSettleBlock(m, "unparseable_play_row")) batchChanged = true;
return;
}
m.result = res || "OBSERVED";
if (!res) m.settlementNote = "Actual market value recorded; no directional side/line was available to grade."; else m.settlementNote = _noCopy ? "Graded from the stored line and side; this imported record has no frozen copy." : null;
if (_again) {
if (m.result === _again.result && Number(m.actualValue) === Number(_again.actualValue) && (_settleMk !== "w_ou" || Number(m.actualMargin) === Number(_again.actualMargin))) { Object.assign(m, _again); return; }
m.correctedFrom = { result: _again.result, actualValue: _again.actualValue, at: m.settledAt };
m.corrections = (Number(m.corrections) || 0) + 1;
}
batchChanged = true;
});
if (!batchChanged) return;
batch.settledMarketCount = batch.markets.filter(m => !!m.result).length;
batch.trainingEligibleCount = batch.markets.filter(m => bbALRecordPregameEligible(batch, m) && m.actualValue != null).length;
batch.status = batch.markets.every(m => !!m.result) ? "SETTLED" : batch.settledMarketCount ? "PARTLY SETTLED / NEEDS DATA" : "PENDING / NEEDS DATA";
changed.push(batch);
});
if (changed.length) bbALInvalidateCaches(true);
changed.forEach(b => bbALSaveBatch(b));
if (changed.length) {
g_bbAL.lastNotice = "Auto-settled " + changed.length + " saved prediction run(s) for event " + eid + ". NO PLAY markets were graded too.";
bbALSaveMeta();
bbALScheduleTraining();
bbALNotify();
}
return changed.length > 0;
} catch (e) {
try {
if (typeof engineDebug === "function") engineDebug("BBAL: settlement failed", {
error: String(e && e.message || e),
eventId: eventId
});
} catch (_e) {}
return false;
}
}
