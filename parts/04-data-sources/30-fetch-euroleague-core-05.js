/* PART of index.html. */
} catch (e) {
logDebug("fetchEuroleagueCore failed", e);
const _failLabel = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league).label : "EuroLeague";
setStatusText("❌ " + _failLabel + " fetch failed: " + (e?.message || String(e)), "err");
}
}
/* END LOCKED INPUT */
