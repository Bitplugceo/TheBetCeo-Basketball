/* PART of index.html. */
if (!done) return;
const _bbStRaw = bbCoerceSeasonType(ev?.seasonType?.type ?? ev?.season?.type);
const _bbSt = _bbStRaw != null ? _bbStRaw : bbCoerceSeasonType(_jobST);
if (_bbCurST != null && _bbSt != null && _bbSt !== Number(_bbCurST)) return;
const competitors = comp?.competitors || [];
if (competitors.length < 2) return;
if (!_h2hPair(competitors)) return;
const rawDate = ev?.date || comp?.date || "";
const gameTs = rawDate ? Date.parse(rawDate) : NaN;
if (!_h2hDateOk(gameTs)) return;
candidateMap.set(String(ev.id), {
id: String(ev.id),
date: rawDate,
seasonType: Number.isFinite(_bbSt) ? _bbSt : null,
leagueId: ev?.league?.id || ev?.league?.slug || "",
seasonId: ev?.season?.id || ev?.season?.year || "",
tournamentId: ev?.tournament?.id || ev?.tournament?.slug || comp?.tournament?.id || comp?.tournament?.slug || "",
payloadSeasonType: _bbStRaw
});
});
});
if (!candidateMap.size) return _h2hFlag([]);
let refs = [ ...candidateMap.values() ].sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
let _h2hAsOf = "", _h2hAsOfTs = 0;
try {
_h2hAsOf = typeof resolvePredictionAsOf === "function" && resolvePredictionAsOf(null, null) || "";
if (!_h2hAsOf && typeof getCurrentFixtureMeta === "function") {
const _fmH = getCurrentFixtureMeta();
_h2hAsOf = _fmH && (_fmH.eventDate || _fmH.predictionDate || _fmH.asOf || _fmH.date) || "";
}
_h2hAsOfTs = _h2hAsOf ? Date.parse(_h2hAsOf) || 0 : 0;
if (_h2hAsOf && typeof filterEventsAsOf === "function") {
refs = filterEventsAsOf(refs, _h2hAsOf);
}
} catch (_eAsOfH2H) {
engineDebug("fetchH2HCore as-of filter failed; no meeting is taken", _eAsOfH2H);
if (_h2hAsOf) { _h2hHealth.summaryFailed++; return _h2hFlag([]); }
}
/* a report that came in but can not be used is a missing meeting (three times; then it is passed over) */
const _h2hLost = ref => { if (bbStillMissing("h2h:" + ref.id)) _h2hHealth.summaryFailed++; return null; };
const _h2hUsable = g => g && g.regulationScoreVerified === true && Number.isInteger(g.scoreA) && Number.isInteger(g.scoreB) && g.scoreA > 0 && g.scoreB > 0;
const _h2hRead = async ref => {
try {
const key = `${base}:sum:${ref.id}`;
let data = null;
for (let _attempt = 0; _attempt < 3; _attempt++) {
try {
data = await (_summaryCache.has(key) ? _summaryCache.get(key) : (() => {
const p = proxyFetch(`${base}/summary?event=${ref.id}`).catch(err => {
_summaryCache.delete(key);
throw err;
});
cacheSet(_summaryCache, key, p);
return p;
})());
break;
} catch (_eSum) {
if (_h2hAbortedNow() || _attempt >= 2) {
if (!_h2hDefinitiveFeedError(_eSum)) _h2hHealth.summaryFailed++;
throw _eSum;
}
try {
_summaryCache.delete(key);
} catch (_eDel) {}
await new Promise(r => setTimeout(r, 350 * (_attempt + 1)));
}
}
const hc = data?.header?.competitions?.[0];
if (!hc) return _h2hLost(ref);
const done = !bbEspnNotPlayed(hc?.status) && !!(hc?.status?.type?.completed || hc?.status?.type?.name === "STATUS_FINAL" || hc?.status?.type?.state === "post");
if (!done) return null;
const gameDate = hc?.date || ref.date || "";
const gameTs = gameDate ? Date.parse(gameDate) : NaN;
if (!_h2hDateOk(gameTs) || _h2hAsOfTs > 0 && gameTs >= _h2hAsOfTs) return null;
const competitors = hc?.competitors || [];
const _pair = _h2hPair(competitors);
if (!_pair) return _h2hLost(ref);
const cA = _pair[0], cB = _pair[1];
const lA = Array.isArray(cA?.linescores) ? cA.linescores : [];
const lB = Array.isArray(cB?.linescores) ? cB.linescores : [];
const _rpH2H = _verifiedRegP;
if (_rpH2H !== 2 && _rpH2H !== 4) return null;
const _regValsA = lA.slice(0, _rpH2H).map(readVal);
const _regValsB = lB.slice(0, _rpH2H).map(readVal);
const sA = readVal(cA?.score), sB = readVal(cB?.score);
const _statusPeriodH2H = Number(hc?.status?.period || hc?.status?.periodNumber || 0);
const _statusTextH2H = [ hc?.status?.type?.name, hc?.status?.type?.description, hc?.status?.type?.detail, hc?.status?.displayClock, hc?.status?.type?.shortDetail ].filter(Boolean).join(" ");
const _statusOtH2H = _statusPeriodH2H > _rpH2H || /\b(?:OT|OVERTIME|AFTER EXTRA TIME|AFTER OVERTIME|AOT|AET)\b/i.test(_statusTextH2H);
const _regLinesValidH2H = _regValsA.length === _rpH2H && _regValsB.length === _rpH2H && _regValsA.every(v => Number.isInteger(v) && v >= 0) && _regValsB.every(v => Number.isInteger(v) && v >= 0);
let regA = NaN, regB = NaN, _ftOnlyH2H = false;
if (_regLinesValidH2H) {
regA = _regValsA.reduce((a, v) => a + v, 0);
regB = _regValsB.reduce((a, v) => a + v, 0);
if (!Number.isInteger(sA) || !Number.isInteger(sB) || sA <= 0 || sB <= 0 || regA <= 0 || regB <= 0 || regA > sA || regB > sB) return _h2hLost(ref);
} else {
if (!Number.isInteger(sA) || !Number.isInteger(sB) || sA <= 0 || sB <= 0) return _h2hLost(ref);
if (_statusPeriodH2H !== _rpH2H || _statusOtH2H) return _h2hLost(ref);
regA = sA;
regB = sB;
_ftOnlyH2H = true;
