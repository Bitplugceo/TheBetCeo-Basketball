/* PART of index.html. */
/* LOCKED INPUT bbEspnScoreboardUrl: owner order, do not change. */
function bbEspnScoreboardUrl(base, dateStr, league) {
var urlBase = String(base || "").replace(/\/$/, "");
var key = "";
try {
key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase();
} catch (_e) {
key = String(league || "").toLowerCase();
}
var isNcaaMen = key === "ncaa" || /\/mens-college-basketball(?:\/|$)/i.test(urlBase);
var qs = [];
if (dateStr) qs.push("dates=" + encodeURIComponent(String(dateStr)));
if (isNcaaMen || key === "ncaaw" || /\/womens-college-basketball(?:\/|$)/i.test(urlBase)) qs.push("groups=50");
qs.push("limit=500");
return urlBase + "/scoreboard?" + qs.join("&");
}
/* END LOCKED INPUT */
/* LOCKED INPUT loadFixturesESPN: owner order, do not change. */
async function loadFixturesESPN(league, offset, myToken, absoluteDateKey) {
const sel = document.getElementById("fixtureSelect");
const leagueSlug = getEspnLeagueSlug(league);
if (!leagueSlug) {
if (myToken !== _fixtureLoadToken) return;
engineDebug("loadFixturesESPN: no ESPN slug for league", {
league: league
});
return;
}
const base = "https://site.api.espn.com/apis/site/v2/sports/basketball/" + leagueSlug;
const targetLocalKey = absoluteDateKey || getLocalDateKey(offset);
const queryDates = [ bbShiftDateKey(targetLocalKey, -1), targetLocalKey, bbShiftDateKey(targetLocalKey, 1) ].filter(Boolean);
try {
if (myToken !== _fixtureLoadToken) return;
const payloadResults = await Promise.allSettled(queryDates.map(dateStr => {
const cacheKey = "fixtures:" + league + ":" + dateStr;
if (_fixtureCache.has(cacheKey)) return _fixtureCache.get(cacheKey);
const p = proxyFetch(bbEspnScoreboardUrl(base, dateStr, league)).catch(err => {
_fixtureCache.delete(cacheKey);
if (String(err?.message || "").includes("HTTP 400")) return {
events: []
};
throw err;
});
cacheSet(_fixtureCache, cacheKey, p);
return p;
}));
const payloads = payloadResults.filter(r => r.status === "fulfilled").map(r => r.value);
if (!payloads.length) throw new Error("All fixture feeds failed");
const _targetDayFailed = payloadResults.length > 1 && payloadResults[1] && payloadResults[1].status === "rejected";
if (myToken !== _fixtureLoadToken) return;
const seen = new Set;
const merged = [];
payloads.forEach(data => {
const _lgST = data?.leagues?.[0]?.season?.type?.type;
(data?.events || []).forEach(ev => {
if (!ev?.id || seen.has(ev.id)) return;
seen.add(ev.id);
if (_lgST != null && ev.__bbLeagueSeasonType == null) {
try {
ev.__bbLeagueSeasonType = _lgST;
} catch (_eLs) {}
}
merged.push(ev);
});
});
const _isMainLeague = typeof isUsEspnLeague === "function" ? isUsEspnLeague(league) : [ "nba", "wnba", "wnba_pre", "ncaa", "ncaaw", "nba_gl", "nba_summer" ].includes(league);
if (!merged.length && !_isMainLeague) {
try {
const _fbData = await proxyFetch(bbEspnScoreboardUrl(base, "", league)).catch(() => null);
if (_fbData?.events) {
_fbData.events.forEach(ev => {
if (!ev?.id || seen.has(ev.id)) return;
seen.add(ev.id);
merged.push(ev);
});
}
} catch (_fbErr) {
engineDebug("event merge fallback failed", {
error: _fbErr?.message || String(_fbErr)
});
}
}
const events = merged.filter(ev => {
const comp = ev?.competitions?.[0];
if (!comp || (comp.competitors || []).length < 2) return false;
const eventTime = new Date(ev.date);
if (isNaN(eventTime.getTime()) || eventTime.getTime() <= Date.now()) return false;
if (getLocalDateKeyFromISO(ev.date) !== targetLocalKey) return false;
{
const _normalizedSeasonLeague = normalizeLeagueKey(league);
const _st = Number(ev?.season?.type ?? ev?.__bbLeagueSeasonType);
if (Number.isFinite(_st)) {
if ((_normalizedSeasonLeague === "usa_nba_preseason" || _normalizedSeasonLeague === "wnba_pre") && _st !== 1) return false;
if ((_normalizedSeasonLeague === "nba" || _normalizedSeasonLeague === "wnba") && _st === 1) return false;
}
}
const state = String(comp?.status?.type?.state || "").toLowerCase();
const statusName = String(comp?.status?.type?.name || "").toUpperCase();
const isPreGame = state === "pre" || statusName === "STATUS_SCHEDULED" || statusName === "STATUS_PRE";
return isPreGame;
}).sort((a, b) => new Date(a.date) - new Date(b.date));
if (myToken !== _fixtureLoadToken) return;
if (!events.length) {
if (_targetDayFailed) throw new Error("The target-day fixture feed failed to load; the day cannot be confirmed empty. Retry the fetch.");
sel.innerHTML = '<option value="">No upcoming matches</option>';
return;
}
sel.innerHTML = '<option value="">— Select match —</option>';
if (_targetDayFailed) {
const _noteOpt = document.createElement("option");
_noteOpt.disabled = true;
_noteOpt.textContent = "⚠ Target-day feed failed — list may be incomplete";
sel.appendChild(_noteOpt);
try {
if (typeof engineDebug === "function") engineDebug("Fixture list degraded: target-day feed failed; rendering surviving events only", {
league: league
});
} catch (_dgE) {}
}
events.forEach(ev => {
const comp = ev.competitions[0];
const competitors = comp.competitors || [];
const _saidHome = competitors.find(c => c && c.homeAway === "home"), _saidAway = competitors.find(c => c && c.homeAway === "away" && c !== _saidHome);
const home = _saidHome || competitors.find(c => c && c !== _saidAway);
const away = _saidAway || competitors.find(c => c && c !== home);
if (home && away && (home === away || home.team?.id && String(home.team.id) === String(away.team?.id))) return;
const homeName = home?.team?.displayName || "Home";
const awayName = away?.team?.displayName || "Away";
const homeId = home?.team?.id || "";
const awayId = away?.team?.id || "";
const tipoff = formatFixtureTime(ev.date);
const opt = document.createElement("option");
opt.value = String(ev.id || "");
opt.textContent = tipoff + " — " + homeName + " vs " + awayName;
opt.dataset.home = homeName;
opt.dataset.away = awayName;
opt.dataset.source = "espn";
opt.dataset.sourceProvider = "espn";
opt.dataset.homeId = homeId;
opt.dataset.awayId = awayId;
const _fxVenue = comp?.venue || null;
opt.dataset.venueId = String(_fxVenue?.id || "");
opt.dataset.venue = String(_fxVenue?.fullName || "");
opt.dataset.venueName = String(_fxVenue?.fullName || "");
opt.dataset.venueCity = String(_fxVenue?.address?.city || "");
opt.dataset.venueState = String(_fxVenue?.address?.state || "");
opt.dataset.venueCountry = String(_fxVenue?.address?.country || "");
opt.dataset.neutralSite = comp && typeof comp.neutralSite === "boolean" ? String(comp.neutralSite) : ""; /* not told = not known, never "at home" */
const _fixtureTs = extractSourceEventTimestamp(ev);
if (_fixtureTs.value) {
opt.dataset.eventDate = _fixtureTs.value;
opt.dataset.eventTimestamp = String(ev.startTimestamp ?? ev.timestamp ?? "");
} else {
opt.dataset.eventDate = "";
}
const _fixST = bbCoerceSeasonType(ev?.season?.type ?? ev?.seasonType?.type ?? comp?.season?.type ?? ev?.__bbLeagueSeasonType);
const _fixSeasonId = ev?.season?.id ?? ev?.season?.year ?? comp?.season?.id ?? comp?.season?.year ?? null;
const _fixTournamentId = ev?.tournament?.id ?? ev?.tournament?.slug ?? ev?.competition?.id ?? ev?.competition?.slug ?? null;
const _fixCompetitionId = typeof bbEspnCompetitionIdentity === "function" ? bbEspnCompetitionIdentity(ev, comp, league, {
season: _fixSeasonId,
stype: _fixST
}) : "";
opt.dataset.seasonType = _fixST != null ? String(_fixST) : "";
opt.dataset.seasonId = _fixSeasonId != null ? String(_fixSeasonId) : "";
opt.dataset.tournamentId = _fixTournamentId != null ? String(_fixTournamentId) : "";
opt.dataset.competitionId = _fixCompetitionId || "";
sel.appendChild(opt);
});
} catch (e) {
if (myToken !== _fixtureLoadToken) return;
logDebug("loadFixturesESPN failed", e);
sel.innerHTML = '<option value="">' + bbFixtureFailMsg(e) + "</option>";
}
}
/* END LOCKED INPUT */
const BB_LABEL_FORM_SEL = "input,select,textarea,button,option,canvas";
function bbLabelEligible(el) {
if (!el || el.nodeType !== 1 || el.matches(BB_LABEL_FORM_SEL + ",script,style")) return false;
if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,.team-drop,.dropdown-list,#bbLeaguePickBtn")) return false;
return !el.querySelector(BB_LABEL_FORM_SEL);
}
function bbLabelCapture() {
const root = document.querySelector(".wrapper");
if (!root) return null;
const map = new Map;
root.querySelectorAll("*").forEach(el => {
if (!bbLabelEligible(el)) return;
if (el.parentElement && map.has(el.parentElement)) return;
map.set(el, {
html: el.innerHTML,
cls: el.getAttribute("class"),
style: el.getAttribute("style"),
title: el.getAttribute("title"),
hidden: el.hidden
});
});
const all = new Set(root.querySelectorAll("*"));
return {
map: map,
all: all
};
}
