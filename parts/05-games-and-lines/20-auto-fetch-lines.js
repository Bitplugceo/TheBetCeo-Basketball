/* PART of index.html. */
/* whose lines these are, how old they are and how many of them another bookmaker shows too */
function bbLinesNote(lead, ageMin, confirm) {
var c = confirm || {}, seen = Number(c.same || 0) + Number(c.near || 0);
return lead + " lines (" + (ageMin < 1 ? "read now" : ageMin + " min old") + (ageMin > 15 ? ": lines may have moved, check the booking code" : "") + (Number(c.boxes) > 0 ? ", " + seen + " of " + c.boxes + " confirmed" : "") + ")";
}
/* LOCKED INPUT bbAutoFetchLines: owner order, do not change. */
function bbAutoFetchLines() {
try {
if (typeof bbSportyLookup !== "function" || typeof bbSportyParseEvent !== "function") return Promise.resolve({
ok: false,
reason: "unavailable"
});
const fs = document.getElementById("fixtureSelect");
const opt = fs && fs.selectedIndex >= 0 ? fs.options[fs.selectedIndex] : null;
if (!opt || !opt.value) return Promise.resolve({
ok: false,
reason: "no fixture"
});
const gen = window.__bbMatchGen || 0, fixtureVal = String(fs.value), league = String(document.getElementById("leagueSelect")?.value || "");
const engA = String(document.getElementById("teamAName")?.value || "").trim(), engB = String(document.getElementById("teamBName")?.value || "").trim();
if (!engA || !engB) return Promise.resolve({
ok: false,
reason: "no teams"
});
const startMs = typeof bbFixtureStartMs === "function" ? bbFixtureStartMs() || null : null;
const srId = String(opt.dataset && opt.dataset.srMatchId || "");
const sportyId = String(opt.dataset && opt.dataset.sportyEventId || "");
let timedOut = false;
const stale = () => timedOut || (window.__bbMatchGen || 0) !== gen || String(document.getElementById("fixtureSelect")?.value || "") !== fixtureVal || String(document.getElementById("leagueSelect")?.value || "") !== league;
const cloudbetId = String(opt.dataset && opt.dataset.cloudbetEventId || "");
const label = engA + " vs " + engB;
bbAutoLinesStatus("Reading market lines…");
const work = (async () => {
const t0 = Date.now();
const r = await bbAutoResolveSportyEvent({
engA: engA,
engB: engB,
startMs: startMs,
league: league,
srId: srId,
sportyId: sportyId,
cloudbetId: cloudbetId
});
if (stale()) return {
ok: false,
stale: true
};
if (!r || !r.ok || !r.data) {
const why = String(r && r.reason || "no market lines returned").slice(0, 160);
bbAutoLinesStatus("Market lines not auto-filled: " + why + " — enter them manually.", "warn");
try {
engineDebug("auto market lines: none", {
match: label,
league: league,
reason: why
});
} catch (_d) {}
return {
ok: false,
reason: why
};
}
let ap = bbAutoApplyEvent(r, league, engA, engB);
if (ap.skipped.indexOf("STALE_OR_EXPIRED_QUOTE") >= 0 && !stale()) {
try {
const _evIdS = String(r.eventId || r.event && r.event.eventId || "");
if (_evIdS) {
const resS = await bbSportyFetchEvent({
eventId: _evIdS,
homeTeamName: "",
awayTeamName: "",
estimateStartTime: null
}, "auto-fresh-quote|" + _evIdS, {
fresh: true
});
const dS = resS && resS.data;
if (dS && !stale()) {
const okS = bbGameSides(engA, engB, startMs, dS.homeTeamName, dS.awayTeamName, dS.estimateStartTime);
if (okS) ap = bbAutoApplyEvent({
data: dS,
stale: resS.stale === true,
eventId: _evIdS,
swapped: okS === "reverse"
}, league, engA, engB);
}
}
} catch (_eS) {}
}
if (ap.skipped.indexOf("STALE_OR_EXPIRED_QUOTE") >= 0) {
const staleMsg = "the line quote is stale, expired or has no time stamp";
bbAutoLinesStatus("Market lines not auto-filled: " + staleMsg + " — enter them manually.", "warn");
return {
ok: false,
reason: staleMsg,
staleQuote: true
};
}
const filled = ap.filled.slice(), kept = ap.kept.slice();
if (filled.length) bbAutoLinesShowTag();
try {
engineDebug("auto market lines: applied", {
match: label,
league: league,
via: r.how || "",
ms: Date.now() - t0,
marketCount: ap.inventory.count,
filled: ap.filled,
kept: ap.kept,
skipped: ap.skipped,
missing: ap.missing,
swapped: !!r.swapped
});
} catch (_d) {}
let notInFeed = bbAutoNotInFeed(ap.missing, ap.inventory);
const evId = String(r.eventId || r.event && r.event.eventId || "");
const tried = window.__bbAutoFreshTried = window.__bbAutoFreshTried || {};
const worthRetry = notInFeed.some(function(id) {
return id === "h1Market" || id === "hcpMarket";
}) && !(tried[evId] && Date.now() - tried[evId] < 6e5);
const topUp = async () => {
for (let attempt = 0; attempt < 1 && worthRetry && evId && !stale(); attempt++) {
tried[evId] = Date.now();
let res2 = null;
try {
res2 = await bbSportyFetchEvent({
eventId: evId,
homeTeamName: "",
awayTeamName: "",
estimateStartTime: null
}, "auto-fresh|" + evId, {
fresh: true
});
} catch (e2) {
try {
engineDebug("auto market lines: fresh retry failed", {
match: label,
error: String(e2 && e2.message || e2).slice(0, 160)
});
} catch (_d) {}
break;
}
const d2 = res2 && res2.data;
if (!d2 || stale()) break;
const ok2 = bbGameSides(engA, engB, startMs, d2.homeTeamName, d2.awayTeamName, d2.estimateStartTime);
if (!ok2) break;
const ap2 = bbAutoApplyEvent({
data: d2,
stale: res2.stale === true,
eventId: evId,
swapped: ok2 === "reverse"
}, league, engA, engB);
if (ap2.skipped.indexOf("STALE_OR_EXPIRED_QUOTE") >= 0) break;
ap2.filled.forEach(function(id) {
if (filled.indexOf(id) < 0) filled.push(id);
});
if (ap2.filled.length) bbAutoLinesShowTag();
ap = ap2;
notInFeed = bbAutoNotInFeed(ap2.missing, ap2.inventory);
try {
engineDebug("auto market lines: fresh retry " + (attempt + 1), {
match: label,
marketCount: ap2.inventory.count,
newlyFilled: ap2.filled,
stillMissing: ap2.missing
});
} catch (_d) {}
const _left = ap2.missing.filter(function(id) { const el = document.getElementById(id); return el && !String(el.value || "").trim(); });
bbAutoLinesStatus(_left.length ? "No line offered for: " + bbAutoMissingLabels(_left).join(", ") : "", _left.length ? "warn" : "");
}
};
if (stale()) return {
ok: false,
stale: true
};
try {
const diag = bbAutoParseDiag(ap.missing, r.data.markets, bbAutoInventory(r.data.markets));
if (ap.missing.length) engineDebug("auto market lines: still empty", {
match: label,
league: league,
missing: ap.missing,
notInFeed: notInFeed,
presentButUnread: diag
});
} catch (_d) {}
if (!filled.length && !kept.length) {
const none = "the line feed has this match but no open lines on it right now (" + ap.inventory.count + " markets)";
bbAutoLinesStatus("Market lines not auto-filled: " + none + " — enter them manually.", "warn");
return {
ok: false,
reason: none,
missing: ap.missing
};
}
/* Design: No "suspended market" note; paused lines simply fill. */
const _snapNote = ap.snapAgeMin != null ? bbLinesNote(ap.lead, ap.snapAgeMin, ap.confirm) : "";
bbAutoLinesStatus([ _snapNote, ap.missing.length ? "No line offered for: " + bbAutoMissingLabels(ap.missing).join(", ") : "" ].filter(Boolean).join(" · "), ap.missing.length ? "warn" : "");
/* Design: the result is returned now; one extra read for a missing half-time total or handicap runs beside it and never holds anything. */
if (worthRetry && evId) topUp().catch(function() {});
return {
ok: true,
filled: filled,
kept: kept,
skipped: ap.skipped,
missing: ap.missing
};
})();
let timer = 0;
const timeout = new Promise(res => {
timer = setTimeout(() => res({
ok: false,
reason: "timeout"
}), BB_AUTO_LINES_TIMEOUT_MS);
});
return Promise.race([ work, timeout ]).then(out => {
clearTimeout(timer);
if (out && out.reason === "timeout" && !stale()) bbAutoLinesStatus("Market lines timed out — enter them manually.", "warn");
if (out && out.reason === "timeout") timedOut = true;
return out;
}, err => {
clearTimeout(timer);
try {
if (!stale()) bbAutoLinesStatus("Market lines unavailable — enter them manually.", "warn");
engineDebug("auto market lines: failed", {
match: label,
error: String(err && err.message || err).slice(0, 200)
});
} catch (_d) {}
return {
ok: false,
reason: "error"
};
});
} catch (e) {
return Promise.resolve({
ok: false,
reason: "error"
});
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT onFixtureSelect: owner order, do not change. */
function onFixtureSelect() {
const select = document.getElementById("fixtureSelect");
const opt = select && select.options[select.selectedIndex];
if (!opt || !opt.value) {
bbWipeMatchState("select-match placeholder");
return;
}
pickFixture(opt.dataset.home || "", opt.dataset.homeId || "", opt.dataset.away || "", opt.dataset.awayId || "", opt.dataset.eventDate || "");
try {
bbPackTouch(opt);
} catch (_bpt) {}
}
/* END LOCKED INPUT */
function pickFixture(homeName, homeId, awayName, awayId, eventDate) {
/* Design: a bookmaker's team number is not a number of the results source: only a Sportradar number is kept, else the team is found by its name. */
const fxOpt = getSelectedFixtureOption();
if (fxOpt && fxOpt.dataset.source === "books") {
const own = v => bbResolveHistoryProvider(document.getElementById("leagueSelect").value).provider === "sportradar" ? (/^sr:competitor:(\d+)$/.exec(String(v || "")) || [])[1] || "" : "";
homeId = fxOpt.dataset.homeId = own(homeId);
awayId = fxOpt.dataset.awayId = own(awayId);
}
bbWipeMatchState("match change");
closeDrop("dropA");
closeDrop("dropB");
resetResultsTable();
const _prevDash = document.getElementById("syndicateDashboard");
if (_prevDash) _prevDash.remove();
acknowledgeGlobalEngineAlert();
setFetchAuditIssues([]);
AppState.context.data = defaultMassacreFetchContext();
AppState.injuries.A = defaultInjuryMeta();
AppState.injuries.B = defaultInjuryMeta();
g_fetchMeta = defaultFetchMeta();
clearSideFields("A");
clearSideFields("B");
clearH2HFields();
const _pFlds = [ "ftMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "hqMarket", "lqMarket", "q1Market", "q2Market", "q3Market", "q4Market" ];
_pFlds.forEach(id => {
const el = document.getElementById(id);
if (el) el.value = "";
});
document.getElementById("teamAName").value = homeName;
document.getElementById("teamBName").value = awayName;
/* Design: the market lines are asked for beside the statistics and are often there first. The boxes were emptied just now for this match, so a fetch of statistics that starts
   later for the same match (the saved ones did not come) does not empty them once more. */
window.__bbMarketLineKey = [ document.getElementById("leagueSelect").value, String(homeName || "").trim(), String(awayName || "").trim(), fxOpt ? String(fxOpt.value || "") : "" ].join("|");
window.bbRelabelH2H();
selectedTeamIds.A = String(homeId || "");
selectedTeamIds.B = String(awayId || "");
validateFetchSection();
accordionOpen("espnSection");
bbVisibleWipe(true);
bbAfterBlank(() => {
setStatusHTML('<span class="spinner"></span>Match selected. Fetching stats...', "loading");
const _fastP = window.bbFastRepredict && typeof window.bbFastRepredict.tryApplyForSelectedFixture === "function" ? window.bbFastRepredict.tryApplyForSelectedFixture() : null;
if (_fastP && window.__bbShadowRun !== true) setStatusHTML('<span class="spinner"></span>Opening the prediction…', "loading");
const _inputsP = _fastP || withErrorBoundary(fetchESPN, "fetchESPN_pickFixture")();
const _linesP = _fastP && _fastP.lines || bbAutoFetchLines(), _gen = Number(window.__bbMatchGen || 0);
window.__bbFixtureFetchP = Promise.all([ _inputsP, _linesP ]).then(r => r[0]);
window.__bbFixtureFetchP.then(() => bbShowPredicted(_gen)).catch(() => {});
});
}
function bbSettleFetchAlerts() {
try {
var deferred = window.__bbDeferredAlerts || [];
window.__bbDeferredAlerts = [];
var ok = [ "aFTScored", "aFTAllowed", "bFTScored", "bFTAllowed" ].every(function(id) {
var e = document.getElementById(id);
return !!(e && String(e.value || "").trim());
});
/* Design: a good load takes back only the alarms about loading. One about the storage or a crash stays until it is tapped away. */
var OTHER = /storage failure|storage blocked|local storage failed|model safety stop|\[archive\]|crashed:/i, own = deferred.filter(function(l) { return OTHER.test(l); });
if (own.length) triggerGlobalEngineAlert(own[own.length - 1], true); else if (!ok && deferred.length) triggerGlobalEngineAlert(deferred[deferred.length - 1], true); else if (ok && !OTHER.test(String(AppState.ui.alertLastLine || ""))) AppState.ui.alertNeedsReview = false;
applyGlobalEngineAlertState();
} catch (_e) {}
}
