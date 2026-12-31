/* PART of index.html. Inside , piece 9 of 15. */
async function runLoop(fresh) {
if (ctx.running) return;
if (_apFill) await _apFill.done;
if (ctx.running) return;
ctx.running = true;
ctx.want = true;
S.run.forgot = 0;
ctx.lastErr = "";
root.__bbAutoParlayRunning = true;
var dk = dayKeyOf(S.cfg.day);
if (fresh) {
S.run.discovered = {};
scopeGames(dk).forEach(function(g) {
var again = [ "error", "nodata", "noline", "gone" ].indexOf(g.status) >= 0;
if (!again && (g.status === "projection" || g.status === "noplay")) again = !!apSavedPredictionFor(g) || apBrokenGame(g) || apNoLineGame(g);
if (!again && g.src === "shadow" && Number(g.shadowCapturedAtMs) < apForgottenAt()) again = true;
if (again) {
g.status = "pending";
g.err = "";
}
});
}
S.run.active = true;
save();
render();
bbApLog("INFO", fresh ? "run started (fresh)" : "run resumed", { day: dk, leagues: S.cfg.leagues.slice(0, 40), leagueCount: S.cfg.leagues.length });
acquireWake();
apIntentSet();
try {
/* Design: Saved predictions fill the table before anything is fetched. */
var _shadowLocalSeeded = 0;
try {
  _shadowLocalSeeded = apSeedShadowGamesForDay(dk);
  if (_shadowLocalSeeded && ctx.want) await apProcessShadowFastQueue(dk);
} catch (_shadowLocalErr) {
  bbApLog("WARN", "local shadow cache unavailable; continuing without blocking", { error: String(_shadowLocalErr && _shadowLocalErr.message || _shadowLocalErr).slice(0, 120) });
}
/* Design: the saved forecasts for the day are asked for beside the fixture lists; neither waits for the other. */
var _shadowRemoteDone = false, _shadowRemoteP = apLoadShadowFastDay(dk).then(function (n) { }, function (_shadowRemoteErr) {
  bbApLog("WARN", "date-indexed shadow lookup unavailable; ordinary discovery continues", { error: String(_shadowRemoteErr && _shadowRemoteErr.message || _shadowRemoteErr).slice(0, 120) });
}).then(function () { _shadowRemoteDone = true; });
var _shadowRemoteUsed = false, _useShadowRemote = async function () {
  if (!_shadowRemoteDone || _shadowRemoteUsed || !ctx.want) return;
  _shadowRemoteUsed = true;
try { if (apSeedShadowGamesForDay(dk)) await apProcessShadowFastQueue(dk); } catch (_remoteUse) { bbApLog("WARN", "downloaded ready predictions could not be applied; the run goes on", { error: String(_remoteUse && _remoteUse.message || _remoteUse).slice(0, 120) }); }
};
for (var i = 0; i < S.cfg.leagues.length && ctx.want; i++) {
var lg = S.cfg.leagues[i], dkey = lg + "|" + dk;
if (typeof bbIsExcludedWomenLeague === "function" && bbIsExcludedWomenLeague(lg)) continue;
if (S.run.discovered[dkey]) continue;
var _tDisc0 = Date.now();
try {
var _found = await discover(lg, dk);
var _boardN = 0;
try {
_boardN = Number(bbAllLeaguesForDay(dk).leagues[lg]) || 0;
} catch (_blE) {}
if (!(Number(_found) > 0) && _boardN > 0) {
var _noGameMsg = "Games not loaded — " + leagueLabel(lg) + " (" + _boardN + " in the list, 0 loaded)";
ctx.lastErr = ctx.lastErr ? ctx.lastErr + "; " + _noGameMsg : _noGameMsg;
bbApLog("ERROR", "selected league produced no games — the list of games shows games but engine discovery found none", { league: lg, boardGames: _boardN, found: Number(_found) || 0, ms: Date.now() - _tDisc0 });
} else {
S.run.discovered[dkey] = 1;
bbApLog("INFO", "league discovered", { league: lg, found: Number(_found) || 0, ms: Date.now() - _tDisc0 });
}
} catch (e) {
S.run.info[dkey] = {
n: 0,
fresh: 0,
err: String(e && e.message || e).slice(0, 100),
at: Date.now()
};
ctx.lastErr = (ctx.lastErr ? ctx.lastErr + "; " : "") + "Games of " + leagueLabel(lg) + " could not be loaded, tap Predict again";
bbApLog("ERROR", "league discovery failed — will retry on next run", { league: lg, error: String(e && e.message || e).slice(0, 120), ms: Date.now() - _tDisc0 });
}
save();
renderProgressOnly();
await _useShadowRemote();
}
if (ctx.want && !_shadowRemoteDone) await withTimeout(_shadowRemoteP, 3e3);
await _useShadowRemote();
if (ctx.want) render();
var queue = Object.freeze(pendingFor(dk).slice()), queueIndex = 0, processedSinceFullRender = 0;
bbApLog("INFO", "fixed sequential queue created", { games: queue.length, order: "fixture discovery/list order" });
for (;;) {
if (!ctx.want) break;
while (queueIndex < queue.length && queue[queueIndex].status !== "pending") queueIndex++;
var position = queueIndex + 1;
var g = queue[queueIndex++];
if (!g) break;
bbApLog("INFO", "game started in sequence", { position: position, total: queue.length, league: g.league || "", home: g.home || "", away: g.away || "" });
