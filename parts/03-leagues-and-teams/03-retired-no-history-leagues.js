/* PART of index.html. */
/* Design: Competitions without a history provider are removed for good; their saved rows are kept but they cannot be
   selected. */
var BB_RETIRED_NO_HISTORY_LEAGUES = Object.freeze(["albania_national_championship", "albania_superliga", "angola_league", "armenia_a_league", "azerbaijan_abl", "bahrain_premier", "bal", "club_friendly", "cuba_lsb", "ecuador_basquetpro", "egypt_premier", "el_salvador_liga_mayor_de_baloncesto_femenino", "el_salvador_lnb_tercera", "fiba_asia_preq", "georgia_georgia_league_u22", "guatemala_national", "hongkong_a1", "iceland_1st", "india_inbl", "international_fiba_afrobasket_qualification", "international_olympic_games_qf", "international_u20_international_friendly_games", "international_united_youth_league", "intl_friendly", "ireland_super_league", "italy_supercoppa_lnp_serie_b", "kosovo_superleague", "kuwait_div1", "luxembourg_total", "mali_coupe_de_mali", "malta_div1", "malta_shield_trophy", "mexico_cibacopa", "moldova_div1", "mongolia_league", "morocco_n1", "nicaragua_lsb", "nigeria_premier", "panama_lpb", "peru_lnb", "romania_liga_i", "russia_russian_cup", "rwanda", "saudi_league", "senegal_n1", "singapore_nbl", "slovenia_1a", "uae_national_league", "unknown", "uzbekistan_super"]);
function bbIsRetiredNoHistoryLeague(league) {
  var raw = String(league == null ? "" : league).trim().toLowerCase();
  var key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(raw) : raw;
  return BB_RETIRED_NO_HISTORY_LEAGUES.indexOf(key) >= 0;
}
