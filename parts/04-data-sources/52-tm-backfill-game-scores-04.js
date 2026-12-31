/* PART of index.html. */
const gs = comp ? bbTmScoreFromCompetition(comp, e.homeId, e.league || e.l) : null;
if (gs) {
const live = o.picks ? e.picks : bbTmRawTrackedPicks().filter(p => p && String(p.eventId) === String(e.eventId) && (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(p.league || "") : String(p.league || "").toLowerCase().trim()) === (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(e.league || "") : String(e.league || "").toLowerCase().trim()));
if (signal.aborted) throw new Error("Team-score backfill aborted before applying score updates.");
live.forEach(p => {
if (String(p.homeId || "") === String(e.homeId)) p.gameScore = {
...gs
};
});
filled++;
delete attempted[e.key];
} else {
attempted[e.key] = now;
}
})));
if (signal.aborted) throw new Error("Team-score backfill aborted before persisting attempt metadata.");
bbTmSave(BB_TM_BACKFILL_KEY, attempted);
if (filled && !o.picks && typeof forceTrackerSaveNow === "function") {
if (signal.aborted) throw new Error("Team-score backfill aborted before the final tracker save.");
try {
await forceTrackerSaveNow([]);
} catch (_s) {}
}
return {
filled: filled,
tried: tried,
skipped: false
};
}();
g_bbTmBackfillPromise = work;
try {
return await work;
} finally {
if (outerSignal) {
try {
outerSignal.removeEventListener("abort", relayAbort);
} catch (_e) {}
}
if (g_bbTmBackfillPromise === work) g_bbTmBackfillPromise = null;
if (g_bbTmBackfillController === controller) g_bbTmBackfillController = null;
g_bbTmBackfillBusy = false;
}
}
function bbTmRawTrackedPicks() {
try {
const st = AppState?.tracker?.state || {};
return [ ...Array.isArray(st.activePicks) ? st.activePicks : [], ...Array.isArray(st.archivedPicks) ? st.archivedPicks : [] ];
} catch (_e) {
return [];
}
}
