/* PART of index.html. */
function getLeagueScoreBase(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
if (bbStrictFinite(LEAGUE_BASES[lk])) return LEAGUE_BASES[lk];
const learned = bbHistoricalCutoffActive() ? null : getLearnedLeagueStats(lk);
if (learned && bbStrictFinite(learned.mean)) return Number(learned.mean) * 2;
return LEAGUE_BASES.unknown;
}
const LEAGUE_CONFIG_MAP = {
NBA: {
sanityMin: 160,
sanityMax: 250
},
NCAA: {
sanityMin: 120,
sanityMax: 200
},
NCAAW: {
sanityMin: 100,
sanityMax: 175
},
WNBA: {
sanityMin: 130,
sanityMax: 200
},
WNBA_PRE: {
sanityMin: 125,
sanityMax: 200
},
NBA_GL: {
sanityMin: 155,
sanityMax: 245
},
NBA_SUMMER: {
sanityMin: 130,
sanityMax: 210
},
EUROLEAGUE: {
sanityMin: 130,
sanityMax: 200
},
EUROCUP: {
sanityMin: 125,
sanityMax: 195
},
CHAMPIONS_LEAGUE: {
sanityMin: 120,
sanityMax: 195
},
ACB: {
sanityMin: 130,
sanityMax: 200
},
LBA: {
sanityMin: 125,
sanityMax: 195
},
BBL: {
sanityMin: 130,
sanityMax: 205
},
TURKEY_BSL: {
sanityMin: 130,
sanityMax: 205
},
AUSNBL: {
sanityMin: 130,
sanityMax: 210
}
};
const BB_DEDUPED_LEAGUE_ALIASES = {
belarus_championship: "belarus_premier",
international_world_cup_qualification_asia_oceania: "fiba_wc_q_asia"
};
function removeLegacyVolatilityLimitOverrides() {
let changed = false;
Object.keys(g_tunableParamLeagueOverrides || {}).forEach(leagueKey => {
const row = g_tunableParamLeagueOverrides[leagueKey];
if (!row || typeof row !== "object") return;
if (Object.prototype.hasOwnProperty.call(row, "volatilityLimit")) {
delete row.volatilityLimit;
changed = true;
}
if (!Object.keys(row).length) delete g_tunableParamLeagueOverrides[leagueKey];
});
if (changed) saveTunableParamLeagueOverrides();
}
loadTunableParamLeagueOverrides();
removeLegacyVolatilityLimitOverrides();
pruneUnverifiedLeagueOverrideDrift();
initLeagueOverridesFromDefaults();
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
nba_summer: {
recentSeasons: 1,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 4
},
euroleague: {
recentSeasons: 6,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
eurocup: {
recentSeasons: 6,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
champions_league: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
turkey_bsl: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
acb: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
bbl: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
ausnbl: {
recentSeasons: 2,
scheduleTypes: [ "2", "3" ],
h2hScheduleTypes: [ "2", "3" ],
regulationPeriods: 4
},
lba: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
bleague: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
united_league: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
proa: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
bcl: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
aba: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
isl: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
cebl: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
},
korea_kbl: {
recentSeasons: 2,
scheduleTypes: [ "1", "2", "3" ],
h2hScheduleTypes: [ "1", "2", "3" ],
regulationPeriods: 4
}
};
