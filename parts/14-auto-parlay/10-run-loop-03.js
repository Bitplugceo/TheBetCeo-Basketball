/* PART of index.html. Inside , piece 9 of 15. */
var turns = "";try {
turns = await predictOne(g);
} catch (e) {
setErr(g, e && e.message || e);
}
if (g.status !== "pending") {
if (g.status === "play") bbApLog("INFO", "pick saved", { league: g.league || "", home: g.home || "", away: g.away || "", pick: g.best && g.best.pick || "", grade: g.best && g.best.grade || "" });
else if (g.status === "noline") bbApLog("WARN", "game finished without lines", { league: g.league || "", home: g.home || "", away: g.away || "", why: String(g.err || "").slice(0, 140) });
else if (g.status === "gone") bbApLog("WARN", "game skipped (started or passed)", { league: g.league || "", home: g.home || "", away: g.away || "", why: String(g.err || "").slice(0, 140) });
else if (g.status === "nodata" || g.status === "projection" || g.status === "noplay") bbApLog("INFO", "game finished with no pick", { league: g.league || "", home: g.home || "", away: g.away || "", status: g.status, why: String(g.err || "").slice(0, 140) });

} else if (ctx.want && turns === "again") queueIndex--;
else if (ctx.want) {
g.status = "error";
g.err = g.err || "Skipped";
}
save();
processedSinceFullRender++;
renderLive();
if (processedSinceFullRender % 5 === 0) {
try {
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
} catch (e) {}
}
}
} finally {
var finished = ctx.want;
ctx.running = false; if (S.run.forgot) S.games = {};
ctx.want = false;
root.__bbAutoParlayRunning = false;
S.run.active = false;
apIntentClear();
save();
releaseWake();
render();
try {
bbApLog("INFO", finished ? "run finished" : "run stopped", counts(dk));
} catch (_apDoneE) {}
if (finished) {
}
/* Design: games the bookmaker's list did not bring are filled from the ready predictions first; only then is the result told. */
apShowReady(true).then(function() {
if (finished && !ctx.running) apNotifyDone();
}).catch(function() {});
}
}
function pauseRun() {
ctx.want = false;
S.run.active = false;
apIntentClear();
save();
render();
}
function counts(dk) {
var c = {
total: 0,
play: 0,
noplay: 0,
nodata: 0,
noline: 0,
error: 0,
pending: 0,
gone: 0,
projection: 0
};
scopeGames(dk).forEach(function(g) {
c.total++;
if (c[g.status] != null) c[g.status]++;
});
c.noplay += c.projection;
return c;
}
var _rlLast = 0, _rlTimer = 0;
function renderLive() {
var gap = 100;
try {
gap = Math.min(700, 100 + Object.keys(S && S.games || {}).length * 2);
} catch (_eGap) {}
function go() {
_rlTimer = 0;
_rlLast = Date.now();
try {
render();
} catch (_eRl) {}
}
var wait = gap - (Date.now() - _rlLast);
if (wait <= 0) {
if (_rlTimer) {
clearTimeout(_rlTimer);
_rlTimer = 0;
}
go();
return;
}
if (!_rlTimer) _rlTimer = setTimeout(go, wait);
}
