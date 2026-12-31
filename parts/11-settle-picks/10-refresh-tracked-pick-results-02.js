/* PART of index.html. */
/* Design: a game the league's own list did not show is saved under Sportradar's number, and its score is asked for there */
if (!competition && /^\d{7,9}$/.test(String(entry.eventId))) competition = await fetchSportradarCompetitionForEvent(entry.league, entry.eventId);
} catch (_eInc) {
competition = null;
}
const data = competition ? {
header: {
competitions: [ competition ]
},
_incrowd: true
} : null;
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, data ];
}
if (entry.source === "kbl") {
let competition = null;
try {
if (typeof fetchKblCompetitionForEvent === "function") {
competition = await fetchKblCompetitionForEvent(entry.league, entry.eventId);
}
if (!competition && /^\d{7,9}$/.test(String(entry.eventId))) competition = await fetchSportradarCompetitionForEvent(entry.league, entry.eventId);
} catch (_eKbl) {
competition = null;
}
const data = competition ? {
header: {
competitions: [ competition ]
},
_kbl: true
} : null;
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, data ];
}
const url = `${entry.base}/summary?event=${entry.askId || entry.eventId}&_=${Date.now()}`;
const _sumKey = entry.base + "/summary?event=" + (entry.askId || entry.eventId), _sumHit = _bbSummaryOnce.get(_sumKey);
if (_sumHit && (_sumHit.p || Date.now() - _sumHit.at < 1e4)) return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, _sumHit.p ? await _sumHit.p : _sumHit.data ];
let data = null;
let _rdNetErr = false;
const _rdDirect = async () => {
const _directCtrl = new AbortController;
const _directTimer = setTimeout(() => _directCtrl.abort(), 5e3);
try {
const res = await fetch(url, {
cache: "no-store",
mode: "cors",
signal: _directCtrl.signal
});
if (res.ok) return await res.json();
if (res.status >= 500) _rdNetErr = true;
throw new Error("Direct fetch failed");
} catch (e) {
if (e && e.name === "TypeError") _rdNetErr = true;
throw e;
} finally {
clearTimeout(_directTimer);
}
};
const _sumWork = (async () => {
try {
return await _rdDirect();
} catch (err) {
let d = await proxyFetch(url, 4e3).catch(() => null);
if (d == null && _rdNetErr) {
await new Promise(r => setTimeout(r, 300));
d = await _rdDirect().catch(() => null);
}
return d;
}
})();
_bbSummaryOnce.set(_sumKey, { p: _sumWork, at: Date.now() });
data = await _sumWork;
if (data && data.header && data.header.competitions && data.header.competitions[0]) _bbSummaryOnce.set(_sumKey, { data: data, at: Date.now() }); else if ((_bbSummaryOnce.get(_sumKey) || {}).p === _sumWork) _bbSummaryOnce.delete(_sumKey);
return [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(entry.league || "") : String(entry.league || "").toLowerCase().trim()}:${entry.eventId}`, data ];
})));
if (stageCtx && stageCtx.signal && stageCtx.signal.aborted) return;
const eventMap = new Map(eventResults);
{
const _anyAnswer = eventResults.some(r => r && r[1]?.header?.competitions?.[0]);
eventResults.forEach(r => {
if (!r) return;
const c = r[1]?.header?.competitions?.[0];
if (c) BB_RESULT_SEEN.set(r[0], { at: Date.now() }); else if (_anyAnswer && !(BB_RESULT_SEEN.get(r[0])?.at > 0)) BB_RESULT_SEEN.set(r[0], { at: 0 });
});
}
/* Design: the same final corrects the pick and the learner's record of the game. */
new Map(earlyPicks.map(p => [ `${typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()}:${p.eventId}`, String(p.eventId) ])).forEach((id, key) => {
const c = eventMap.get(key)?.header?.competitions?.[0];
if (c && bbIsCompetitionFinalStatus(c) && window.settlePendingPicksFromCompetition(id, c, true)) changed = true;
});
const _liveByKey = new Map;
[ ...g_trackerState.archivedPicks || [], ...g_trackerState.activePicks || [] ].forEach(lp => {
if (!lp) return;
const k = makeTrackerActiveMergeKey(lp);
if (k) _liveByKey.set(k, lp);
});
const _seenLive = new Set;
