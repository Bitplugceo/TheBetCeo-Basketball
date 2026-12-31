/* PART of index.html. */
const _noAuto = !!window.__bbParlaySuppressAutoload;
bbAfterBlank(() => {
if (_noAuto || window.__bbParlaySuppressAutoload) return;
loadFixtures(window.__bbFixtureDay === 1 ? 1 : 0);
}, () => (document.getElementById("leagueSelect")?.value || "") === leagueVal);
} else {
try {
window.__bbLabelLeague = bbLabelCapture();
} catch (_e) {}
}
bbApplyNcaaMen2HRestrictions(leagueVal);
validateFetchSection();
try {
setTimeout(bbWarmStatsFeeds, 0);
} catch (_e) {}
}
