/* PART of index.html. Inside installBBAutonomousLearner, piece 13 of 26. */
function bbALSettleFromCompetition(eventId, competition, gameFinal) {
try {
const final = !!(gameFinal || typeof bbIsCompetitionFinalStatus === "function" && bbIsCompetitionFinalStatus(competition));
if (!eventId || !competition) return false;
let _notPlayed = false;
try {
if (typeof bbEspnNotPlayed === "function" && bbEspnNotPlayed(competition.status)) _notPlayed = true;
} catch (_e) {}
const _settleStatus = String(competition.status && (competition.status.type && (competition.status.type.name || competition.status.type.description) || competition.status.name || competition.status.description) || competition.status || "").toLowerCase();
if (bbNotPlayedKind(competition.status) || bbNotPlayedKind({ name: _settleStatus })) _notPlayed = true;
const eid = String(eventId);
const sourceCompetitionId = function() {
try {
return String(typeof bbTrackedCompetitionIdentity === "function" ? bbTrackedCompetitionIdentity(competition) : competition.competitionId || competition.tournamentId || competition.league && competition.league.id || "").trim();
} catch (_e) {
return "";
}
}();
const matching = g_bbAL.batches.filter(b => {
if (String(b.eventId || "") !== eid || !b.markets) return false;
if (!bbALFeedIdentityOk(b, competition, sourceCompetitionId)) return false;
return b.markets.some(m => _notPlayed ? !m.result : final ? !m.forecastErrorFinalVerified || bbALRecheckable(m) : !m.result);
});
try {
g_bbAL.batches.forEach(b => {
if (!b || String(b.eventId || "") !== eid || !Array.isArray(b.markets) || matching.indexOf(b) >= 0) return;
const _bComp = String(bbALBatchCompetitionId(b) || "");
const _sbReason = !_bComp ? "competition_id_unverifiable" : sourceCompetitionId ? "competition_id_mismatch" : "team_identity_unverifiable";
let _sc = false;
b.markets.forEach(m => {
if (m && !m.result && !m.settlementNote && bbALMarkSettleBlock(m, _sbReason)) _sc = true;
});
if (_sc) bbALSaveBatch(b);
});
} catch (_sbE) {}
if (!matching.length) return false;
if (_notPlayed) {
const voided = [];
matching.forEach(batch => {
if (!bbALExplicitVoid(competition, batch)) return;
let ch = false;
batch.markets.forEach(m => {
if (!m || m.result) return;
m.result = "VOID";
m.actualValue = null;
m.settledAt = bbALNowIso();
m.settlementNote = "Event cancelled, abandoned, forfeited or postponed past 48h; market voided, not graded.";
ch = true;
});
if (!ch) return;
batch.settledMarketCount = batch.markets.filter(m => !!m.result).length;
batch.trainingEligibleCount = batch.markets.filter(m => bbALRecordPregameEligible(batch, m) && m.actualValue != null).length;
batch.status = batch.markets.every(m => !!m.result) ? "SETTLED" : "PARTLY SETTLED / NEEDS DATA";
voided.push(batch);
});
if (!voided.length) return false;
bbALInvalidateCaches(true);
voided.forEach(b => bbALSaveBatch(b));
g_bbAL.lastNotice = "Voided " + voided.length + " saved prediction run(s) for event " + eid + " (event not played).";
bbALSaveMeta();
bbALNotify();
return true;
}
const changed = [];
matching.forEach(batch => {
const scores = bbALCompetitionScores(batch, competition);
if (!scores) {
let _ns = false;
batch.markets.forEach(m => {
if (m && !m.result && !m.settlementNote && bbALMarkSettleBlock(m, "no_scores_in_feed")) _ns = true;
});
if (_ns) bbALSaveBatch(batch);
return;
}
if (final && scores.regulationVerified && /^(?:home|away)$/.test(scores.roleA)) {
const aHome = scores.roleA === "home";
batch.finalPeriods = { a: (aHome ? scores.linesHome : scores.linesAway).slice(), b: (aHome ? scores.linesAway : scores.linesHome).slice() };
}
let batchChanged = false;
scores.eventId = batch.eventId;
batch.markets.forEach(m => {
const _again = final && bbALRecheckable(m) ? { result: m.result, actualValue: m.actualValue, actualMargin: m.actualMargin, settledAt: m.settledAt, settlementNote: m.settlementNote, forecastErrorFinalSource: m.forecastErrorFinalSource } : null;
if (m.forecastErrorFinalVerified && !_again) return;
if (!final && m.result) return;
const _sealedMarket = bbALFrozenSnapshotMarket(batch, m), _noCopy = !_sealedMarket && !batch.originalPredictionSnapshot && final && (m.line != null || String(m.marketKey || "").toLowerCase() === "winner");
/* Design: an imported pick never had a frozen copy, so it is graded from its own line and side; it is never used for training. A record whose copy was changed stays refused. */
const _frozenMarket = _sealedMarket || (_noCopy ? m : null);
if (!_frozenMarket) {
if (bbALMarkSettleBlock(m, "snapshot_or_integrity_gate")) batchChanged = true;
return;
}
if (m.line != null && _frozenMarket.line != null && Math.abs(Number(m.line) - Number(_frozenMarket.line)) > 1e-9) return;
if (m.line == null && _frozenMarket.line != null) m.line = Number(_frozenMarket.line);
let actual = final ? bbALActualForMarket(m, scores, competition) : bbALEarlyActual(m, batch, competition, false);
if (final && (actual == null || !Number.isFinite(Number(actual)))) actual = bbALEarlyActual(m, batch, competition, true);
if (!final && (actual == null || !Number.isFinite(Number(actual)))) return;
if (actual == null || !Number.isFinite(Number(actual))) {
if (m.result) return;
const unsupportedNote = "Final event found; this market needs unsupported period data or a manual market value.";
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
function bbALQxStoreMatches(league, eventId) {
try {
if (typeof bbQxStoreLoad !== "function") return [];
const store = bbQxStoreLoad();
if (!store || !store.games) return [];
const lg = String(league || "").trim().toLowerCase(), eid = String(eventId || "").trim();
if (!lg || !eid || !/^\d+$/.test(eid)) return [];
const suffix = ":" + lg + ":" + eid;
const out = [];
/* the keys of the store by their last part, the number of the game */
let _by = bbALQxStoreMatches.by;
if (!_by || _by.of !== store.games || _by.ver !== window.__bbQxVer) {
_by = bbALQxStoreMatches.by = { of: store.games, ver: window.__bbQxVer, map: new Map };
Object.keys(store.games).forEach(k => { const id = k.slice(k.lastIndexOf(":") + 1); if (!_by.map.has(id)) _by.map.set(id, []); _by.map.get(id).push(k); });
}
(_by.map.get(eid) || []).forEach(k => {
if (!k.endsWith(suffix)) return;
const g = store.games[k];
if (!g || g.rv !== true) return;
const gut = String(g.utn != null ? g.utn : "").trim().toLowerCase();
if (gut && gut !== lg) return;
out.push({
key: k,
game: g
});
});
return out;
} catch (_e) {
return [];
}
}
function bbALQxSyntheticCompetition(league, matches) {
try {
if (!matches || !matches.length) return null;
const _fin = v => v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isFinite(Number(v));
let pick = null;
for (let i = 0; i < matches.length; i++) {
const g = matches[i] && matches[i].game;
if (!g || !_fin(g.hr) || !_fin(g.ar) || Number(g.hr) < 0 || Number(g.ar) < 0) return null;
if (!pick) pick = {
key: matches[i].key,
game: g,
hr: Number(g.hr),
ar: Number(g.ar)
}; else {
if (Number(g.hr) !== pick.hr || Number(g.ar) !== pick.ar) return null;
const parts = x => [ x.hp, x.ap ].every(l => Array.isArray(l) && l.length) ? JSON.stringify([ x.hp.map(Number), x.ap.map(Number) ]) : "";
if (parts(g) && parts(pick.game) && parts(g) !== parts(pick.game)) return null;
if (parts(g) && !parts(pick.game)) { pick.key = matches[i].key; pick.game = g; }
}
}
if (!pick) return null;
const g = pick.game;
const store = typeof bbQxStoreLoad === "function" ? bbQxStoreLoad() : null;
const nm = id => String(store && store.teams && (store.teams[id] != null ? store.teams[id] : "") || "");
return {
competitionId: g.competitionId != null && String(g.competitionId) !== "" ? String(g.competitionId) : null,
league: String(league || ""),
qxKey: pick.key,
eventMs: Number(g.t) > 0 ? Number(g.t) * 1e3 : null,
status: {
type: {
completed: true,
state: "post",
name: "STATUS_FINAL",
description: "Final"
}
},
competitors: [ {
id: String(g.h || ""),
homeAway: "home",
name: nm(g.hKey) || nm(g.h),
score: pick.hr,
linescores: Array.isArray(g.hp) ? g.hp.map(Number) : []
}, {
id: String(g.a || ""),
homeAway: "away",
name: nm(g.aKey) || nm(g.a),
score: pick.ar,
linescores: Array.isArray(g.ap) ? g.ap.map(Number) : []
} ]
};
} catch (_e) {
return null;
}
}
function bbALVenueBackfillFromQxStore() {
try {
const st = g_bbAL;
if (!st || !Array.isArray(st.batches) || !st.batches.length) return 0;
const changed = [];
st.batches.forEach(b => {
if (!b || !b.eventId || !b.league) return;
const cur = String(b.roleA || "").toLowerCase();
if (cur === "home" || cur === "away") return;
const comp = bbALQxSyntheticCompetition(b.league, bbALQxStoreMatches(b.league, b.eventId));
if (!comp || comp.eventMs == null) return;
if (Number.isFinite(Number(b.eventDateMs)) && Math.abs(Number(b.eventDateMs) - comp.eventMs) >= 48 * 36e5) return;
const home = String(comp.competitors && comp.competitors[0] && comp.competitors[0].name || "").trim();
const away = String(comp.competitors && comp.competitors[1] && comp.competitors[1].name || "").trim();
if (!home || !away || home === away) return;
const fA = b.fixtureMeta || {};
const _sides = bbGameSides(b.teamAName || fA.teamAName || fA.homeTeamName || b.homeTeam || "", b.teamBName || fA.teamBName || fA.awayTeamName || b.awayTeam || "", 0, home, away, 0);
const roleA = _sides === "direct" ? "home" : _sides === "reverse" ? "away" : "";
if (!roleA) return;
b.roleA = roleA;
b.venueRoleSource = "qx-store";
changed.push(b);
});
if (!changed.length) return 0;
changed.forEach(b => bbALSaveBatch(b));
g_bbAL.lastNotice = "Venue roles backfilled for " + changed.length + " saved prediction run(s) from the verified game store (home/away only; no market data touched).";
bbALSaveMeta();
bbALNotify();
return changed.length;
} catch (_e) {
return 0;
}
}
