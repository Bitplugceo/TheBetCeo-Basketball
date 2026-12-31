/* PART of index.html. */
function normalizeLeagueKey(league) {
const raw = String(league == null ? "" : league).trim().toLowerCase();
if (!raw) return "";
/* Design: a league's name is worked out once and then remembered. */
const memo = normalizeLeagueKey.memo || (normalizeLeagueKey.memo = new Map), known = memo.get(raw);
if (known !== undefined) return known;
if (memo.size > 5e3) memo.clear();
const work = () => {
const _k = raw.replace(/[łßøđæœı]/g, c => ({ "ł": "l", "ß": "ss", "ø": "o", "đ": "d", "æ": "ae", "œ": "oe", "ı": "i" })[c]).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
return Object.prototype.hasOwnProperty.call(BB_DEDUPED_LEAGUE_ALIASES, _k) ? BB_DEDUPED_LEAGUE_ALIASES[_k] : _k;
};
const out = work();
memo.set(raw, out);
return out;
}
const LEAGUE_FETCH_RULES = {
usa_college_basketball_crown: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
usa_college_basketball_invitational: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
usa_college_insider_tournament: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
usa_national_invitation_tournament: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
usa_ncaa_division_i_national_championship: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
usa_ncaa_division_iii_national_championship: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
usa_the_basketball_classic: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
nba: {
recentSeasons: 2,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 4
},
wnba: {
recentSeasons: 2,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 4
},
usa_nba_preseason: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
wnba_pre: {
recentSeasons: 2,
scheduleTypes: [ "1" ],
h2hScheduleTypes: [ "1" ],
regulationPeriods: 4
},
ncaa: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 2
},
ncaaw: {
recentSeasons: 3,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 4
},
nba_gl: {
recentSeasons: 2,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 4
},
