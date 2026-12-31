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
