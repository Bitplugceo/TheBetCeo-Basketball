/* PART of index.html. */
/* LOCKED INPUT srRegisteredUtidForSeason: owner order, do not change. */
function srRegisteredUtidForSeason(league, seasonId) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const sid = String(seasonId == null ? "" : seasonId).trim();
if (!key || !sid || typeof SR_LEAGUES !== "object" || !SR_LEAGUES[key]) return "";
const spec = SR_LEAGUES[key], sids = Array.isArray(spec.sids) ? spec.sids.map(String) : [];
const uts = Array.isArray(spec.ut) ? Array.from(new Set(spec.ut.map(String))) : [];
if (!sids.includes(sid)) return "";
if (uts.length !== 1) return "";
const ut = uts[0], utOwners = [], seasonOwners = [];
Object.keys(SR_LEAGUES).forEach(function(k) {
const v = SR_LEAGUES[k] || {};
if ((v.ut || []).some(x => String(x) === ut)) utOwners.push(k);
if ((v.sids || []).some(x => String(x) === sid)) seasonOwners.push(k);
});
if (utOwners.length !== 1 || utOwners[0] !== key || seasonOwners.length !== 1 || seasonOwners[0] !== key) return "";
return ut;
}
/* END LOCKED INPUT */
/* LOCKED INPUT srMatchStatusText: owner order, do not change. */
function srMatchStatusText(m) {
const vals = [];
const add = v => {
if (v == null) return;
if (typeof v === "string" || typeof v === "number") vals.push(String(v)); else if (typeof v === "object") [ v.name, v.description, v.short_name, v.shortName, v.value, v.status, v.type ].forEach(add);
};
add(m && m.status);
add(m && m.match_status);
add(m && m.matchStatus);
add(m && m.matchstatus);
add(m && m.status_name);
return vals.join(" ").toLowerCase().replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}
/* END LOCKED INPUT */
/* LOCKED INPUT srIsCompletedMatchPayload: owner order, do not change. */
function srIsCompletedMatchPayload(m) {
if (!m || m.canceled === true || m.cancelled === true || m.postponed === true || m.abandoned === true || m.interrupted === true || m.walkover === true || m.forfeit === true || m.retired === true) return false;
const text = srMatchStatusText(m);
if (/\b(cancelled|canceled|postponed|abandoned|interrupted|delayed|walkover|forfeit|retired|suspended|live|started|in progress|not started|scheduled|created|scout abandoned|quarter|half|halftime|half time|pause|break|period)\b/.test(text)) return false;
const _sid = m.status && typeof m.status === "object" ? m.status._id : null;
if (_sid !== null && _sid !== undefined && _sid !== "" && [ 100, 110, 120 ].indexOf(Number(_sid)) !== -1) return true;
if (!text) {
const res = m.result || {};
const per = m.periods || {};
const h = Number(res.home), a = Number(res.away);
if (!(Number.isFinite(h) && Number.isFinite(a) && h > 0 && a > 0 && Number.isInteger(h) && Number.isInteger(a))) return false;
const _winner = res.winner;
if (_winner === "home" || _winner === "away" || _winner === 1 || _winner === 2) {
if (m.timeinfo && m.timeinfo.running === true) return false;
/* the named winner has the higher score, and the game is old enough to be over */
const homeWon = _winner === "home" || _winner === 1, began = Number(m.time && m.time.uts) * 1e3;
if (!(homeWon ? h > a : a > h)) return false;
return !(Number.isFinite(began) && began > 0 && Date.now() - began < 3 * 3600 * 1e3);
}
const sumSide = side => {
let s = 0, n = 0;
for (let i = 1; i <= 8; i++) {
const v = per["p" + i] && per["p" + i][side];
if (v == null || String(v).trim() === "") break;
const nV = Number(v);
if (!Number.isInteger(nV) || nV < 0) return null; /* only whole points prove a final score */
s += nV;
n++;
}
return n >= 2 ? s : null;
};
const sh = sumSide("home"), sa = sumSide("away");
if (!(sh === h && sa === a)) return false;
if (m.timeinfo && m.timeinfo.running === true) return false;
const _startMs = Number(m.time && m.time.uts) * 1e3;
if (Number.isFinite(_startMs) && _startMs > 0 && Date.now() - _startMs < 3 * 3600 * 1e3) return false;
let _nP = 0;
for (let i = 1; i <= 8; i++) {
const v = per["p" + i] && per["p" + i].home;
if (v == null || String(v).trim() === "") break;
_nP++;
}
let _regPn = null;
try {
_regPn = srRegPeriodsForUtid(m._utid);
} catch (_eRp2) {
_regPn = null;
}
if ((_regPn === 2 || _regPn === 4) && _nP < _regPn) return false;
return true;
}
/* "no result" and "not final" say the opposite */
if (/\b(no|not|never)\b[^.]*\b(ended|closed|complete|completed|finished|final|result)\b/.test(text)) return false;
return /\b(ended|closed|complete|completed|finished|final|result|after extra time|after overtime|after ot|aet|aot|match after penalties)\b/.test(text);
}
/* END LOCKED INPUT */
function bbFixtureVenueMeta(source) {
const src = source && typeof source === "object" ? source : {};
const venue = src.venue || src.venueInfo || src.venue_info || src.stadium || src.arena || (src.location && typeof src.location === "object" ? src.location : null);
const valueText = function(v) {
if (v == null) return "";
if (typeof v === "string" || typeof v === "number") return String(v).trim();
if (typeof v === "object") return String(v.fullName || v.name || v.title || v.label || v.value || "").trim();
return "";
};
const venueObject = venue && typeof venue === "object" ? venue : {};
const address = venueObject.address && typeof venueObject.address === "object" ? venueObject.address : {};
const cityValue = venueObject.city != null ? venueObject.city : src.venueCity != null ? src.venueCity : address.city;
const countryValue = venueObject.country != null ? venueObject.country : src.venueCountry != null ? src.venueCountry : address.country;
const rawNeutral = src.neutralSite ?? src.neutral_site ?? src.neutralGround ?? src.neutralground ?? src.neutral ?? venueObject.neutralSite ?? venueObject.neutral_site ?? venueObject.neutralGround ?? venueObject.neutralground ?? null;
const neutralText = String(rawNeutral == null ? "" : rawNeutral).trim().toLowerCase();
const neutralSite = rawNeutral === true || rawNeutral === 1 || neutralText === "true" || neutralText === "1" ? true : rawNeutral === false || rawNeutral === 0 || neutralText === "false" || neutralText === "0" ? false : null;
return {
venueId: String(venueObject.id || venueObject._id || venueObject.uid || src.venueId || src.venueID || "").trim(),
venueName: valueText(venueObject.fullName || venueObject.name || venueObject.title || src.venueName || (typeof venue === "string" ? venue : "")),
venueCity: valueText(cityValue),
venueCountry: valueText(countryValue),
neutralSite: neutralSite
};
}
function bbApplyFixtureVenueMeta(option, source) {
if (!option || !option.dataset) return null;
const meta = bbFixtureVenueMeta(source);
try {
if (!meta.venueName && typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote("venue", "No venue in fixture data: " + String(option.textContent || option.value || "").slice(0, 120), "", false);
} catch (_vmE) {}
if (meta.venueId) option.dataset.venueId = meta.venueId;
if (meta.venueName) {
option.dataset.venue = meta.venueName;
option.dataset.venueName = meta.venueName;
}
if (meta.venueCity) option.dataset.venueCity = meta.venueCity;
if (meta.venueCountry) option.dataset.venueCountry = meta.venueCountry;
if (meta.neutralSite !== null) option.dataset.neutralSite = String(meta.neutralSite);
return meta;
}
/* LOCKED INPUT srNormalizeMatch: owner order, do not change. */
function srNormalizeMatch(m, league, requestedSeasonId) {
if (!m || !m.teams || !m.teams.home || !m.teams.away) return null;
const res = m.result || {}, per = m.periods || {};
const seasonIdRaw = m._seasonid ?? m.seasonId ?? m.season_id ?? requestedSeasonId ?? null;
const seasonId = seasonIdRaw == null || String(seasonIdRaw).trim() === "" ? null : String(seasonIdRaw).trim();
const explicitUtid = m._utid ?? m.utid ?? m.uniqueTournamentId ?? m.unique_tournament_id ?? null;
const registeredUtid = explicitUtid == null || String(explicitUtid).trim() === "" ? srRegisteredUtidForSeason(league, seasonId) : String(explicitUtid).trim();
const eventUtid = registeredUtid == null || String(registeredUtid).trim() === "" ? null : String(registeredUtid).trim();
const payload = eventUtid == null ? m : Object.assign({}, m, {
_utid: eventUtid
});
const _regP = eventUtid == null ? null : srRegPeriodsForUtid(eventUtid);
const homeScore = res.home ?? (m.home && m.home.score) ?? null;
const awayScore = res.away ?? (m.away && m.away.score) ?? null;
const _otKnown = /\b(after extra time|after overtime|after ot|aet|aot)\b/.test(srMatchStatusText(payload)) || String(res.period || "") === "ot";
const q = side => {
const o = {};
if (_regP !== 2 && _regP !== 4) return null;
const vals = [];
for (let i = 1; i <= 8; i++) {
const x = per["p" + i] && per["p" + i][side];
if (x == null || String(x).trim() === "") break;
const n = Number(x);
if (!Number.isSafeInteger(n) || n < 0) return null;
vals.push(n);
}
if (vals.length < _regP) return null;
for (let i = 0; i < _regP; i++) o["q" + (i + 1)] = vals[i];
const extra = vals.slice(_regP), finRaw = side === "home" ? homeScore : awayScore;
if (extra.length) {
/* without a final score the overtime can not be checked, the four quarters stay */
if (finRaw == null || String(finRaw).trim() === "") return o;
const fin = Number(finRaw);
if (!Number.isSafeInteger(fin) || vals.reduce((a, b) => a + b, 0) !== fin) return null;
extra.forEach((x, i) => {
o["ot" + (i + 1)] = x;
});
} else {
const otRaw = per.ot && per.ot[side];
if (otRaw != null && String(otRaw).trim() !== "") {
const fin = Number(side === "home" ? homeScore : awayScore);
if (Number.isSafeInteger(fin)) {
const gap = fin - vals.reduce((a, b) => a + b, 0);
if (Number.isInteger(gap) && gap > 0 && (Number(otRaw) === fin || Number(otRaw) === gap)) o.ot1 = gap;
}
}
/* quarters that do not make the final score are wrong, unless there was an overtime */
if (!o.ot1 && !_otKnown && finRaw != null && String(finRaw).trim() !== "" && vals.reduce((a, b) => a + b, 0) !== Number(finRaw)) return null;
}
return o;
};
const _homePeriods = q("home");
const _awayPeriods = q("away");
const _statusOvertime = /\b(after extra time|after overtime|after ot|aet|aot)\b/.test(srMatchStatusText(payload));
const _resultOvertime = String(res.period || "") === "ot";
const _periodOvertime = !![ _homePeriods, _awayPeriods ].some(x => x && Object.keys(x).some(k => /^ot\d+$/.test(k)));
const _venueMeta = bbFixtureVenueMeta(m);
const played = srIsCompletedMatchPayload(payload) && bbStrictFinite(homeScore) && bbStrictFinite(awayScore) && Number.isInteger(Number(homeScore)) && Number.isInteger(Number(awayScore)) && Number(homeScore) > 0 && Number(awayScore) > 0;
const _utsN = Number(m.time && m.time.uts), uts = _utsN > 0 && Number.isFinite(new Date(_utsN * 1e3).getTime()) ? _utsN : NaN; /* 0 is no start time */
const id = m._id ?? m.id ?? m.eventId ?? m.matchId;
if (id == null || String(id).trim() === "") return null;
return {
id: String(id),
srMatchId: String(id),
utid: eventUtid,
seasonId: seasonId,
date: Number.isFinite(uts) ? new Date(uts * 1e3).toISOString() : m.date || m.startTime || m.start_time || "",
status: played ? "result" : "not-completed",
isStarted: played ? 1 : 0,
isEnded: played ? 1 : 0,
overtime: _statusOvertime || _resultOvertime || _periodOvertime,
venueId: _venueMeta.venueId || null,
venue: _venueMeta.venueName || null,
venueName: _venueMeta.venueName || null,
venueCity: _venueMeta.venueCity || null,
venueCountry: _venueMeta.venueCountry || null,
neutralSite: _venueMeta.neutralSite,
home: {
code: String(m.teams.home.uid || m.teams.home._id || m.teams.home.id || ""),
name: m.teams.home.mediumname || m.teams.home.name || "Home",
shortName: m.teams.home.name || "",
score: played ? Number(homeScore) : null,
quarters: _homePeriods,
regPeriods: _regP === 2 ? 2 : undefined
},
away: {
code: String(m.teams.away.uid || m.teams.away._id || m.teams.away.id || ""),
name: m.teams.away.mediumname || m.teams.away.name || "Away",
shortName: m.teams.away.name || "",
score: played ? Number(awayScore) : null,
quarters: _awayPeriods,
regPeriods: _regP === 2 ? 2 : undefined
}
};
}
/* END LOCKED INPUT */
/* LOCKED INPUT srSeasonIds: owner order, do not change. */
async function srSeasonIds(league) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const spec = SR_LEAGUES[key];
if (!spec) return [];
/* Design: Sportradar has no address that lists a league's seasons, so none is asked; the seasons in the list are used. */
return spec.sids.slice();
}
/* END LOCKED INPUT */
