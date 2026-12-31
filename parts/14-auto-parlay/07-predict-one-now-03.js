/* PART of index.html. Inside , piece 6 of 15. */
async function predictOneNow(g) {
var off = keyToOffset(g.dayKey);
if (!isFinite(off) || off < 0) {
g.status = "gone";
g.err = "Match day already passed";
g.at = Date.now();
return;
}
var kickoffAtStartGate = kickoffGate(g);
if (!kickoffAtStartGate.ok) {
g.status = kickoffAtStartGate.reason === "fixture has started" ? "gone" : "error";
g.err = "Pre-match kickoff check failed: " + kickoffAtStartGate.reason;
g.at = Date.now();
return;
}
var _saved = apSavedPredictionFor(g);
if (_saved) {
g.src = _saved.src;
if (_saved.batchId) { g.shadowBatchId = _saved.batchId; g.shadowCapturedAtMs = _saved.capturedAtMs; }
await apFinishGame(g, _saved.picks, _saved.meta);
return;
}
g.src = "";
if (!hasFixture(g.league, g.value)) {
var _reloads = 1;
await ensureFixtures(g.league, off, true);
if (!hasFixture(g.league, g.value) && ctx.want) { await ensureFixtures(g.league, off, true); _reloads++; }
if (!hasFixture(g.league, g.value)) {
if (!ctx.want) return;
g.status = "gone";
g.err = "Not in the league match list after " + _reloads + " reload" + (_reloads === 1 ? "" : "s");
g.at = Date.now();
return;
}
}
var fs = $("fixtureSelect");
fs.value = g.value;
if (fs.value !== g.value) {
g.status = "gone";
g.err = "Match could not be selected in the fixture list";
g.at = Date.now();
return;
}
var busy = await waitFor(function() {
return !root.__engineRunInProgress;
}, 9e4, 250);
if (!busy) {
setErr(g, "Engine busy");
return;
}
if (!sameSelection(g)) {
setErr(g, "Fixture selection changed mid-run");
return;
}
root.__bbFixtureFetchP = null;
root.__lastRunFinalPicks = null;
root.__lastRunFixtureMeta = null;
fs.dispatchEvent(new Event("change", {
bubbles: true
}));
var started = await waitFor(function() {
return !!root.__bbFixtureFetchP;
}, 6e3, 20);
var fp = started ? root.__bbFixtureFetchP : null;
if (!fp) {
setErr(g, "Fetch did not start");
return;
}
var fr = await withTimeout(fp, 3e4);
if (fr === "__timeout__") {
setErr(g, "Fetch timed out");
return;
}
if (!ctx.want) {
return;
}
var aOk = $("aFTScored") && String($("aFTScored").value || "").trim(), bOk = $("bFTScored") && String($("bFTScored").value || "").trim();
if (!aOk || !bOk) {
var st = $("fetchStatus");
g.status = "nodata";
g.err = (st && st.textContent ? st.textContent.trim() : "No recent stats found").slice(0, 160);
g.at = Date.now();
return;
}
if (!sameSelection(g)) {
setErr(g, "Interrupted: the main screen was changed during the run. Tap Predict to retry.");
return;
}
