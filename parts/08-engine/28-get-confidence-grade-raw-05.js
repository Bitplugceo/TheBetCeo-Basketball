/* PART of index.html. */
function bbShiftDateKey(key, days) {
const m = String(key || "").match(/^(\d{4})(\d{2})(\d{2})$/);
if (!m) return "";
const d = bbRealDay(m[1], m[2], m[3]);
if (!d) return "";
d.setDate(d.getDate() + (Number(days) || 0));
return getDateKeyLocal(d);
}
function dateStringToLocalKey(dateStr) {
const m = String(dateStr || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
if (!m || !bbRealDay(m[1], m[2], m[3])) return "";
return m[1] + m[2] + m[3];
}
function formatFixtureTime(dateStr) {
if (!dateStr) return "NaN";
try {
return bbFmt12DateTime(dateStr);
} catch (e) {
return "NaN";
}
}
var BB_SEASON_START_MONTH = {
china_cba_preseason: 8,
republic_of_korea_kbl_cup: 9,
usa_college_basketball_crown: 10,
usa_college_basketball_invitational: 10,
usa_college_insider_tournament: 10,
usa_national_invitation_tournament: 10,
usa_nba_cup_2026: 9,
usa_nba_g_league_tip_off_tournament: 10,
usa_nba_preseason: 9,
usa_ncaa_division_i_national_championship: 10,
usa_ncaa_division_i_national_championship_women: 10,
usa_ncaa_division_iii_national_championship: 10,
usa_the_basketball_classic: 10,
nba: 9,
ncaa: 10,
ncaaw: 10,
nba_gl: 10,
euroleague: 8,
eurocup: 8,
champions_league: 8,
acb: 8,
lba: 8,
bbl: 8,
turkey_bsl: 8,
ausnbl: 9,
bleague: 8,
united_league: 9,
proa: 8,
korea_kbl: 9,
cba: 10,
aba: 8,
aba_pre: 8
};
var BB_SINGLE_YEAR_LEAGUES = [ "australia_nbl1", "australia_nbl1_wildcard", "brazil_catarinense", "brazil_paulista_divisao_especial_a_1", "indonesia_ibl_all_indonesian", "international_aba_liga_2", "international_alpe_adria_cup", "international_asean_basketball_league", "international_asia_cup_qualification", "international_asian_games", "international_balkan_league", "international_baltic_basketball_league", "international_basketball_supercup", "international_champions_league_americas", "international_champions_league_asia_east", "international_commonwealth_games", "international_czech_slovak_cup", "international_estonian_latvian_league", "international_eurochallenge", "international_euroleague_supercup_2026", "international_european_north_basketball_league", "international_fiba_afrobasket", "international_fiba_afrocan", "international_fiba_americas_league", "international_fiba_americup_qualifiers", "international_fiba_asia_cup", "international_fiba_europe_cup", "international_fiba_s_american_ch_sh", "international_liga_aba_super_cup", "international_liga_sudamericana", "international_olympic_tournament", "international_pan_american_games", "international_sea_games", "international_the_asian_tournament", "international_u17_world_cup", "international_u18_ec_div_a", "international_u18_ec_div_b", "international_u18_european_challengers", "international_u18_fiba_americup", "international_u18_fiba_asia_cup", "international_u18_next_generation_tournament", "international_u19_world_championship", "international_u20_central_american_and_caribbean_games", "international_u20_european_challengers", "international_u22_torneo_interligas", "international_united_cup", "international_united_league_super_cup", "international_wasl_final_8", "international_wasl_gulf_league", "international_wasl_west_asia", "international_william_jones_cup", "philippines_pba_on_tour", "uruguay_liga_de_ascenso", "usa_wnba_commissioners_cup", "cebl", "pba", "phil_mpbl", "indonesia_ibl", "fiba_wc", "fiba_eb", "fiba_u20eb_a", "fiba_u20eb_b", "fiba_ac", "fiba_wc_q_africa", "fiba_wc_q_americas", "fiba_wc_q_asia", "fiba_wc_q_europe", "fiba_eb_q", "puerto_rico_bsn", "chile_lnb", "chile_lnb2", "el_salvador_lmb", "uruguay_lub", "venezuela_sl", "nznbl", "aus_nbl1_east", "aus_nbl1_north", "aus_nbl1_south", "aus_nbl1_west", "aus_big_v", "nba_summer", "colombia_wplay", "paraguay_lnb", "fiba_intercontinental_cup", "vietnam_vba", "thailand_tbl", "safrica_bnl", "bolivia_libobasquet", "costarica_lsb"];
function getCurrentSeasonYear(league) {
const now = new Date;
const year = now.getUTCFullYear();
const month = now.getUTCMonth();
const l = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
const LEAGUE_SEASON_START_MONTH = BB_SEASON_START_MONTH;
if (Object.prototype.hasOwnProperty.call(LEAGUE_SEASON_START_MONTH, l)) {
const startMonth = LEAGUE_SEASON_START_MONTH[l];
return month >= startMonth ? year + 1 : year;
}
if (l === "wnba" || l === "wnba_pre") return month < 4 ? year - 1 : year;
const singleYearLeagues = BB_SINGLE_YEAR_LEAGUES;
if (singleYearLeagues.includes(l)) return year;
return month < 8 ? year - 1 : year;
}
