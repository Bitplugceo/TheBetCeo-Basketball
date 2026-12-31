/* PART of index.html. Inside canonicalize, piece 1 of 2. */
const rOpp = String(r.opponentId || "").trim(), rComp = String(r.competitionId || "").trim();
if (rowOpponent && rOpp && rOpp !== rowOpponent) return true;
if (rowCompetition && rComp && rComp !== rowCompetition) return true;
return false;
})) return;
const merged = {};
records.forEach(r => Object.keys(r).forEach(k => {
if (r[k] !== null && r[k] !== undefined && r[k] !== "") merged[k] = r[k];
}));
(providerRows.get(id) || []).forEach(extra => {
if (!extra || String(extra.eventId || extra.id || extra.fixtureId || "") !== id) return;
if (extra.completed !== true) return;
if (!String(extra.teamId || "").trim() || String(extra.teamId).trim() !== rowTeam) return;
if (!String(extra.provider || "").trim() || String(extra.provider).trim() !== provider) return;
if (!Number.isSafeInteger(Number(extra.myFT)) || !Number.isSafeInteger(Number(extra.oppFT)) || Number(extra.myFT) !== myFT || Number(extra.oppFT) !== oppFT) return;
const extraDate = extra.date || extra.timestamp || extra.startTime;
if (extraDate != null && extraDate !== "" && msOf(extraDate) !== dateMs) return;
const extraOpponent = String(extra.opponentId || "").trim(), extraCompetition = String(extra.competitionId || "").trim();
if (rowOpponent && extraOpponent && rowOpponent !== extraOpponent) return;
if (rowCompetition && extraCompetition && rowCompetition !== extraCompetition) return;
Object.keys(extra).forEach(k => {
if ((merged[k] == null || merged[k] === "") && extra[k] != null && extra[k] !== "") merged[k] = extra[k];
});
});
let q = [ merged.q1, merged.q2, merged.q3, merged.q4 ].map(v => v == null || String(v).trim() === "" ? NaN : Number(v));
let oq = [ merged.oppQ1, merged.oppQ2, merged.oppQ3, merged.oppQ4 ].map(v => v == null || String(v).trim() === "" ? NaN : Number(v));
let h1 = merged.h1 == null || String(merged.h1).trim() === "" ? NaN : Number(merged.h1);
let oh1 = merged.oh1 == null || String(merged.oh1).trim() === "" ? NaN : Number(merged.oh1);
let h2 = merged.h2 == null || String(merged.h2).trim() === "" ? NaN : Number(merged.h2);
let oh2 = merged.oh2 == null || String(merged.oh2).trim() === "" ? NaN : Number(merged.oh2);
const regMy = Number(merged.regulationScore), regOpp = Number(merged.opponentRegulationScore);
const explicitVerified = merged.regulationScoreVerified === true && regMy === myFT && regOpp === oppFT;
const halvesReconciled = [ h1, oh1, h2, oh2 ].every(safeInt) && h1 + h2 === myFT && oh1 + oh2 === oppFT;
let qValid = false;
if (periods === 4) {
qValid = q.every(safeInt) && oq.every(safeInt) && q.reduce((a, v) => a + v, 0) === myFT && oq.reduce((a, v) => a + v, 0) === oppFT;
if (qValid) {
const qh1 = q[0] + q[1], oqh1 = oq[0] + oq[1], qh2 = q[2] + q[3], oqh2 = oq[2] + oq[3];
if (!Number.isSafeInteger(h1)) h1 = qh1;
if (!Number.isSafeInteger(oh1)) oh1 = oqh1;
if (!Number.isSafeInteger(h2)) h2 = qh2;
if (!Number.isSafeInteger(oh2)) oh2 = oqh2;
if (h1 !== qh1 || oh1 !== oqh1 || h2 !== qh2 || oh2 !== oqh2 || h1 + h2 !== myFT || oh1 + oh2 !== oppFT) qValid = false;
}
}
const halvesOk = halvesReconciled || qValid && [ h1, oh1, h2, oh2 ].every(safeInt) && h1 + h2 === myFT && oh1 + oh2 === oppFT;
if (!explicitVerified && !halvesOk && !qValid) return;
if (!halvesOk) {
h1 = null;
oh1 = null;
h2 = null;
oh2 = null;
}
if (!qValid) {
q = [ null, null, null, null ];
oq = [ null, null, null, null ];
}
const _settledMs = [ merged.settledAt, merged.resultAvailableAt, merged.completedAt ].map(msOf).find(ms => Number.isFinite(ms) && ms > 0);
const _isHomeVotes = records.map(r => r && r.isHome === true ? true : r && r.isHome === false ? false : null).filter(v => v !== null);
