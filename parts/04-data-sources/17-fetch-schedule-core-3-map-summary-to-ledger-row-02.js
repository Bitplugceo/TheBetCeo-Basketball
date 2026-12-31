/* PART of index.html. Inside fetchScheduleCore, piece 3 of 6. */
const _seasonBackfill = {
sid: null,
extra: [],
attempted: 0,
errors: 0,
skipped: ""
};
if (_bbSeasonScope != null) _seasonBackfill.skipped = "season_type_scoped_pool"; else if (qSummaryErrors !== 0 || Number(_diag.failed) > 0 || Number(_diag.unverifiedCompetition) > 0) _seasonBackfill.skipped = "earlier_errors_or_excluded_events"; else {
try {
let _newestRef = null, _newestMs = -Infinity;
chosen.forEach(function(g) {
const t = Date.parse(String(g && g.date || ""));
if (Number.isFinite(t) && t > _newestMs) {
_newestMs = t;
_newestRef = g;
}
});
const _sid = _newestRef ? String(_newestRef.seasonId || "").trim() : "";
_seasonBackfill.sid = _sid || null;
const _inSeason = g => String(g && g.seasonId || "").trim() === _sid;
if (!_sid) _seasonBackfill.skipped = "active_season_unknown"; else if (chosen.filter(_inSeason).length !== _summaryPool.filter(_inSeason).length) _seasonBackfill.skipped = "season_exceeds_summary_pool"; else {
const _examinedIds = new Set(_summaryDiagnostics.map(e => String(e.eventId || "")));
const _pending = _summaryPool.filter(r => _inSeason(r) && !_examinedIds.has(String(r.id)));
for (let _bi = 0; _bi < _pending.length; _bi += 20) {
if (window.__abortSignal && window.__abortSignal.aborted) {
_seasonBackfill.skipped = "aborted";
break;
}
const _bBatch = _pending.slice(_bi, _bi + 20);
const _bOut = await Promise.all(_bBatch.map(_summarizeRef));
_bBatch.forEach((r, i) => {
_seasonBackfill.attempted++;
_seasonBackfill.extra.push({
ref: r,
game: _bOut[i] || null
});
});
}
}
} catch (_eBackfill) {
_seasonBackfill.skipped = "backfill_error";
}
_seasonBackfill.errors = Math.max(_seasonBackfill.skipped === "backfill_error" ? 1 : 0, qSummaryErrors - _errorsBefore);
qSummaryErrors = _errorsBefore;
if (_seasonBackfill.skipped) _seasonBackfill.extra = [];
}
const _newestFirst = (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime();
const _validSummaryById = new Map;
_allSummaries.concat(_seasonBackfill.extra.map(x => x && x.game).filter(Boolean)).forEach(game => {
if (!game) return;
const eventId = String(game.eventId || "").trim();
if (eventId && !_validSummaryById.has(eventId)) _validSummaryById.set(eventId, game);
});
const _bbTargetSeason = String(getCurrentSeasonYear(leagueKey));
const _bbSeasonResolution = "league_calendar";
const _bbStrictL5 = bbStrictL5Window(chosen.map(r => ({
eventId: String(r.id),
ts: Date.parse(String(r.date || "")),
seasonId: String(r.seasonId || "")
})), _bbTargetSeason);
const _bbRefById = new Map(chosen.map(r => [String(r.id), r]));
const _bbUnexaminedWindow = _bbStrictL5.window.filter(r => !_validSummaryById.has(String(r.eventId)));
if (_bbUnexaminedWindow.length) {
try {
const _bbTopUp = await Promise.all(_bbUnexaminedWindow.map(r => _summarizeRef(_bbRefById.get(String(r.eventId)) || {
id: r.eventId,
date: null
})));
_bbTopUp.forEach(g => {
if (g && g.eventId && !_validSummaryById.has(String(g.eventId))) _validSummaryById.set(String(g.eventId), g);
});
} catch (_eTopUp) {}
}
const _validSummaries = Array.from(_validSummaryById.values());
const summaries = _bbStrictL5.window.map(r => _validSummaryById.get(String(r.eventId))).filter(Boolean);
const advancedSummaries = _validSummaries.filter(s => _isCompleteGame(s) && s.advanced && [ s.advanced.ortg, s.advanced.drtg, s.advanced.pace ].every(v => bbStrictFinite(v) && Number(v) > 0)).sort(_newestFirst).slice(0, 20);
const _bbOldestSelMs = summaries.reduce((m, g) => {
const t = Date.parse(String(g && g.date || ""));
return Number.isFinite(t) && t < m ? t : m;
}, Infinity);
const _bbSkippedNewer = _summaryDiagnostics.filter(e => !e.complete && Number.isFinite(_bbOldestSelMs) && Date.parse(String(e.date || "")) > _bbOldestSelMs).map(e => ({
eventId: e.eventId,
date: e.date,
reason: e.reason
}));
_diag.skippedNewer = _bbSkippedNewer;
