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
const bookGameId = String(opt.dataset && opt.dataset.cloudbetEventId || "");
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
bookGameId: bookGameId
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
/* Owner 2 Jan 2027 catalogue stale refresh: a stale SportyBet catalogue
   forces one fresh event read and re-apply, instead of NO PLAY stale. */
const _catStale = (r.data.markets || []).some(m => m && m.sportyStale === true && m.sportyMarket !== true);
if ((ap.skipped.indexOf("STALE_OR_EXPIRED_QUOTE") >= 0 || _catStale) && !stale()) {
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
