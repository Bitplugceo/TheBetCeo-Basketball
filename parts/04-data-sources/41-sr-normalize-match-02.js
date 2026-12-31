/* PART of index.html. */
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
