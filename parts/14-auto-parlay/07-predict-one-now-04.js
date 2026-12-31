/* PART of index.html. Inside , piece 6 of 15. */
/* Design: a game whose lines did not come is asked for them twice more. Without any line it is not predicted: it says "no lines", never "no play", and its ready prediction stands again. */
for (var _lt = 0; _lt < 2 && !apHasLines() && ctx.want && sameSelection(g); _lt++) {
await sleep(_lt ? 2500 : 600);
try { await withTimeout(bbAutoFetchLines(), 14e3); } catch (_eLn) {}
}
if (!ctx.want) return;
if (sameSelection(g) && !apHasLines()) {
g.status = "noline";
g.err = AP_NO_LINES;
g.at = Date.now();
g.best = null;
g.alts = [];
g.projections = [];
return;
}
try {
if (typeof bbEnsureH2HLoaded === "function") await withTimeout(bbEnsureH2HLoaded(), 12e3);
} catch (_eH2h) {}
if (!ctx.want) {
return;
}
if (!sameSelection(g)) {
setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry.");
return;
}
var startedMeanwhile = function() {
var gate = kickoffGate(g);
if (gate.ok) return false;
g.status = gate.reason === "fixture has started" ? "gone" : "error";
g.err = "Pre-match kickoff check failed: " + gate.reason;
g.at = Date.now();
return true;
};
if (startedMeanwhile()) return;
root.__bbAutoParlayRun = true;
var rr;
try {
rr = await withTimeout(runEngine(), 3e4);
} finally {
root.__bbAutoParlayRun = false;
}
if (rr === "__timeout__") {
setErr(g, "Run timed out");
return;
}
if (!sameSelection(g)) {
setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry.");
return;
}
var picks = root.__lastRunFinalPicks, meta = root.__lastRunFixtureMeta || {};
var normTeam = function(v) {
return String(v || "").toLowerCase().replace(/[øæœßłđðþı]/gi, (c) => ({ "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d", "þ": "th", "ı": "i" })[c.toLowerCase()]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
};
var metaHome = String(meta.homeTeam || meta.homeTeamName || "").trim(), metaAway = String(meta.awayTeam || meta.awayTeamName || "").trim();
var comparableEventIds = !!(meta.eventId && g.value);
if (comparableEventIds && String(meta.eventId) !== String(g.value) || !comparableEventIds && g.home && g.away && metaHome && metaAway && (normTeam(g.home) !== normTeam(metaHome) || normTeam(g.away) !== normTeam(metaAway))) {
setErr(g, "Fixture identity mismatch: selected " + g.home + " vs " + g.away + ", engine returned " + (metaHome || "?") + " vs " + (metaAway || "?") + ". Leg was not saved.");
return;
}
if (!Array.isArray(picks) || !picks.length) {
var rt = $("results"), txt = rt && rt.textContent ? rt.textContent.replace(/\s+/g, " ").trim().slice(0, 160) : "";
g.status = "nodata";
g.err = txt || "Engine returned no result";
g.at = Date.now();
g.projections = [];
return;
}
if (startedMeanwhile()) return;
await apFinishGame(g, apKeepReady(g, picks), meta);
}
