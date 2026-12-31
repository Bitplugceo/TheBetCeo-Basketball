/* PART of index.html. */
croatia_premier: 40,
bih_1st: 40,
austria_superliga: 40,
austria_zweite: 40,
belgium_top: 40,
bulgaria_nbl: 40,
cyprus_div_a: 40,
nbl_cz: 40,
denmark_bliga: 40,
estonia_kml: 40,
finland_koris: 40,
georgia_super: 40,
hungary_nb1: 40,
iceland_urvalsdeild: 40,
latvia_lbl: 40,
lebanon_1st: 40,
portugal_lpb: 40,
portugal_proliga: 40,
romania_ln: 40,
sweden_sbl: 40,
swiss_sbl: 40,
fiba_wc: 40,
fiba_eb: 40,
fiba_u20eb_a: 40,
fiba_u20eb_b: 40,
fiba_ac: 40,
fiba_wc_q_africa: 40,
fiba_wc_q_americas: 40,
fiba_wc_q_asia: 40,
fiba_wc_q_europe: 40,
fiba_eb_q: 40,
aba_pre: 40,
belarus_premier: 40,
colombia_wplay: 40,
dr_lnb: 40,
fiba_intercontinental_cup: 40,
iran_super_league: 40,
jordan_premier: 40,
macedonia_superleague: 40,
montenegro_liga: 40,
norway_blno: 40,
paraguay_lnb: 40,
russia_super: 40,
slovakia_sbl: 40,
ukraine_superleague: 40,
bolivia_libobasquet: 40,
costarica_lsb: 40,
qatar_league: 40,
safrica_bnl: 40,
thailand_tbl: 40,
tunisia_champ: 40,
vietnam_vba: 40,
default: null
};
function getLeagueRegulationMinutes(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
const minutes = LEAGUE_REGULATION_MINUTES[lk];
return minutes === 40 || minutes === 48 ? minutes : NaN;
}
/* Design: Recent games weigh more; bbResolveRecencyWeights is the only place that sets the weights. */
function bbResolveRecencyWeights(candidate, league, marketSilo = "ft") {
const shaped = Array.isArray(candidate) && (candidate.length === 5 || candidate.length === BB_LIVE_FORM_WINDOW) && candidate.every(x => bbStrictFinite(x) && Number(x) >= 0) && candidate.reduce((a, b) => a + Number(b), 0) > 0 ? candidate.map(Number) : null;
if (shaped) { while (shaped.length < BB_LIVE_FORM_WINDOW) shaped.push(shaped[shaped.length - 1]); return shaped; }
const decay = typeof getTunableParam === "function" ? getTunableParam("recencyDecay", league, marketSilo) : null;
if (!bbStrictFinite(decay) || Number(decay) <= 0 || Number(decay) >= 1) return Array(BB_LIVE_FORM_WINDOW).fill(1);
const d = Number(decay);
return Array.from({ length: BB_LIVE_FORM_WINDOW }, (_, i) => Math.pow(d, i));
}
const LEAGUE_VOL_LIMITS = {
nba: 12 * BB_TOTAL_SD_FACTOR,
ncaa: 15 * BB_TOTAL_SD_FACTOR,
ncaaw: 15 * BB_TOTAL_SD_FACTOR,
wnba: 13 * BB_TOTAL_SD_FACTOR,
wnba_pre: 14 * BB_TOTAL_SD_FACTOR,
nba_gl: 13 * BB_TOTAL_SD_FACTOR,
nba_summer: 15 * BB_TOTAL_SD_FACTOR,
euroleague: 10 * BB_TOTAL_SD_FACTOR,
eurocup: 11 * BB_TOTAL_SD_FACTOR,
champions_league: 11 * BB_TOTAL_SD_FACTOR,
acb: 11 * BB_TOTAL_SD_FACTOR,
lba: 11 * BB_TOTAL_SD_FACTOR,
bbl: 12 * BB_TOTAL_SD_FACTOR,
turkey_bsl: 12 * BB_TOTAL_SD_FACTOR,
ausnbl: 12 * BB_TOTAL_SD_FACTOR,
bleague: 11 * BB_TOTAL_SD_FACTOR,
united_league: 12 * BB_TOTAL_SD_FACTOR,
proa: 11 * BB_TOTAL_SD_FACTOR,
default: 12 * BB_TOTAL_SD_FACTOR
};
