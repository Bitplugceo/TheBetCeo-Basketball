/* PART of index.html. */
function bbWinnerThresholdFloor(league) {
return _bbLeagueFtEdge(league);
}
function bbHandicapThresholdFloor(league) {
return Math.ceil(_bbLeagueFtEdge(league) * 1.25 * 2) / 2 + 2;
}
function bbMarginFloorFor(league, marketKey) {
var mk = String(marketKey || "").toLowerCase();
if (mk === "winner") return bbWinnerThresholdFloor(league);
return mk === "handicap" ? bbHandicapThresholdFloor(league) : NaN;
}
function bbMarginMarketThreshold(league, marketKey) {
const observed = bbObservedLeagueMarginThreshold(league);
const floor = bbMarginFloorFor(league, marketKey);
if (!Number.isFinite(floor) || floor <= 0) return NaN;
return Number.isFinite(observed) && observed > 0 ? Math.max(observed, floor) : floor;
}
function _bbRawLeagueEdgePointThreshold(league, marketKey) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
const mk = String(marketKey || "ft").toLowerCase();
if (mk === "winner") return bbObservedLeagueMarginThreshold(league);
if (mk === "hq" || mk === "lq") return bbQxThreshold(league);
if (/^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk)) return bbSingleQuarterThreshold(league, mk);
if (mk === "h1_team_a" || mk === "h1_team_b") {
const _t = Number((LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default).h1t);
return Number.isFinite(_t) && _t > 0 ? _t : 3.5;
}
const key = mk === "team_a" || mk === "team_b" ? "team" : mk === "h1_team_a" || mk === "h1_team_b" ? "h1team" : mk === "h1" ? "h1" : mk === "h2" ? "h2" : mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) ? "qext" : mk === "ft" ? "ft" : "ft";
const paramKey = key === "ft" ? "edgeFTPointThreshold" : key === "h1" ? "edgeH1PointThreshold" : key === "team" ? "edgeTeamPointThreshold" : null;
const row = LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default;
const value = Number(row && row[key]);
if (Number.isFinite(value) && value > 0) return value;
const _defVal = Number((LEAGUE_EDGE_POINT_THRESHOLDS.default || {})[key]);
if (Number.isFinite(_defVal) && _defVal > 0) return _defVal;
const reg = paramKey && TUNABLE_PARAM_REGISTRY[paramKey];
return reg && Number(reg.value) > 0 ? Number(reg.value) : 5;
}
function getLeagueEdgePointThreshold(league, marketKey) {
const _mk = String(marketKey || "").toLowerCase();
if ([ "winner", "handicap" ].includes(_mk)) return bbMarginMarketThreshold(league, _mk);
if (_mk === "hq" || _mk === "lq") return bbQxThreshold(league);
if (/^q[1-4]$/.test(_mk) || /^q1_team_[ab]$/.test(_mk)) return bbSingleQuarterThreshold(league, _mk);
if (_mk === "h1_team_a" || _mk === "h1_team_b") {
const _lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "default").toLowerCase();
const _r = LEAGUE_EDGE_POINT_THRESHOLDS[_lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default;
const _v = Number(_r && _r.h1t);
if (Number.isFinite(_v) && _v > 0) return _v;
}
const _base = getLeagueEdgePointThreshold_BASE(league, marketKey);
return _base;
}
function getLeagueEdgePointThreshold_BASE(league, marketKey) {
if ([ "winner", "handicap" ].includes(String(marketKey || "ft").toLowerCase())) {
const _mt = bbMarginMarketThreshold(league, marketKey);
return Number.isFinite(_mt) && _mt > 0 ? _mt : bbMarginFloorFor(league, marketKey);
}
const mk = String(marketKey || "ft").toLowerCase();
if (mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk) || mk === "h1_team_a" || mk === "h1_team_b") return _bbRawLeagueEdgePointThreshold(league, mk);
const bucket = mk === "team_a" || mk === "team_b" ? "team" : mk === "h1_team_a" || mk === "h1_team_b" ? "h1" : [ "h1", "h2", "winner" ].includes(mk) ? mk : "ft";
const paramKey = bucket === "ft" ? "edgeFTPointThreshold" : bucket === "h1" ? "edgeH1PointThreshold" : bucket === "team" ? "edgeTeamPointThreshold" : null;
const tuned = paramKey ? bbVerifiedLeagueParam(paramKey, league) : NaN;
const floor = Number(bbProtectedEdgeFloor(league, bucket));
if (Number.isFinite(tuned) && tuned > 0) return Math.max(floor, tuned);
const raw = Number(_bbRawLeagueEdgePointThreshold(league, marketKey));
return Math.max(Number.isFinite(floor) && floor > 0 ? floor : 5, Number.isFinite(raw) && raw > 0 ? raw : 5);
}
let LEAGUE_BASES = {
unknown: 160,
argentina_liga_argentina: 158,
argentina_super_20: 175.5,
australia_nbl1: 174.5,
australia_nbl1_wildcard: 162,
austria_cup: 158.5,
austria_super_cup: 156,
belgium_beker_van_belgie: 163,
brazil_catarinense: 149,
brazil_copa_super_8: 171,
brazil_paulista_divisao_especial_a_1: 155,
bulgaria_cup: 171,
bulgaria_super_cup: 158,
canada_nbl: 212.5,
china_cba_club_cup: 181.5,
china_cba_preseason: 169.5,
chinese_taipei_sbl: 152,
chinese_taipei_t1_league: 196,
croatia_croatian_cup: 163.5,
croatia_prva_liga: 160.5,
cyprus_super_cup: 154,
czech_republic_cesky_pohar: 168,
czechia_1_liga: 162,
england_slb_cup: 170,
england_slb_trophy: 169.5,
finland_1_division: 163,
finland_1_division_b: 171.5,
finland_suomen_cup: 166.5,
france_leaders_cup_lnb: 170,
france_leaders_cup_lnb_elite_2: 170.5,
france_match_des_champions: 162,
france_nationale_1: 159.5,
france_supercoupe: 164,
france_u21_espoirs_elite: 160,
germany_bbl_pokal_26_27: 166.5,
germany_champions_cup: 168,
germany_pro_b: 159.5,
greece_elite_league: 157,
greece_greece_cup: 156.5,
greece_super_cup: 158,
hungary_magyar_kupa: 156,
indonesia_ibl_all_indonesian: 134.5,
international_aba_liga_2: 160.5,
international_alpe_adria_cup: 176.5,
international_asean_basketball_league: 164.5,
international_asia_cup_qualification: 153.5,
international_asian_games: 152,
international_balkan_league: 160.5,
international_baltic_basketball_league: 155,
international_basketball_supercup: 172,
international_champions_league_americas: 169,
international_champions_league_asia_east: 177,
international_commonwealth_games: 152,
international_czech_slovak_cup: 170,
international_estonian_latvian_league: 169,
international_eurochallenge: 157.5,
international_euroleague_supercup_2026: 158,
international_european_north_basketball_league: 169,
international_fiba_afrobasket: 148,
international_fiba_afrocan: 130,
international_fiba_americas_league: 165.5,
international_fiba_americup_qualifiers: 152.5,
international_fiba_asia_cup: 161,
international_fiba_europe_cup: 163,
international_fiba_s_american_ch_sh: 143.5,
international_liga_aba_super_cup: 156.5,
international_liga_sudamericana: 152.5,
international_olympic_tournament: 172,
international_pan_american_games: 150,
international_sea_games: 150.5,
international_the_asian_tournament: 177.5,
international_u17_world_cup: 166,
international_u18_ec_div_a: 147.5,
international_u18_ec_div_b: 147.5,
international_u18_european_challengers: 144,
international_u18_fiba_americup: 156,
international_u18_fiba_asia_cup: 148.5,
international_u18_next_generation_tournament: 175,
international_u19_world_championship: 156.5,
international_u20_central_american_and_caribbean_games: 153,
international_u20_european_challengers: 143,
international_u22_torneo_interligas: 149,
international_united_cup: 169,
international_united_league_super_cup: 164,
international_wasl_final_8: 175,
international_wasl_gulf_league: 168,
international_wasl_west_asia: 168.5,
international_william_jones_cup: 159,
israel_league_cup: 165,
israel_national_league: 171,
israel_supercup: 166,
italy_final_eight: 170.5,
italy_serie_a2_lnp_cup: 161.5,
italy_supercoppa: 169.5,
italy_supercoppa_lnp: 167,
japan_b_league_one: 164.5,
kazakhstan_kazakhstan_cup: 148.5,
kazakhstan_national_league: 159.5,
latvia_nbl: 169,
lithuania_king_mindaugas_cup: 172,
lithuania_nkl: 169.5,
montenegro_i_b_mckl: 151.5,
montenegro_montenegro_cup: 166,
netherlands_basketball_cup: 166,
netherlands_basketball_netherlands_super_cup: 156,
netherlands_bnxt_dutch_league: 160,
north_macedonia_super_cup: 152,
philippines_pba_on_tour: 195,
poland_cup: 168,
portugal_super_cup: 160,
republic_of_korea_kbl_cup: 170,
romania_cupa_romaniei: 167.5,
romania_supercupa: 156,
serbia_2_mls: 166,
serbia_cup: 167.5,
slovakia_cup: 169.5,
slovenia_pokal: 171,
slovenia_superpokal: 156,
spain_copa_del_rey_2026: 176.5,
spain_supercopa: 181,
sweden_superettan: 165.5,
switzerland_nlb: 150,
switzerland_swiss_cup: 163.5,
turkiye_federation_cup: 145,
turkiye_super_cup: 168,
turkiye_turkiye_kupasi: 169,
ukraine_acbu_superleague: 159,
ukraine_fbu_superleague: 151,
uruguay_liga_de_ascenso: 156.5,
usa_college_basketball_crown: 156.5,
usa_college_basketball_invitational: 153.5,
usa_college_insider_tournament: 146.5,
usa_national_invitation_tournament: 151,
usa_nba_cup_2026: 233.5,
usa_nba_g_league_tip_off_tournament: 234,
usa_nba_preseason: 229,
usa_ncaa_division_i_national_championship: 149.5,
usa_ncaa_division_i_national_championship_women: 136.5,
usa_ncaa_division_iii_national_championship: 146,
usa_the_basketball_classic: 147,
usa_wnba_commissioners_cup: 168,
nba: 230,
ncaa: 149.5,
nba_gl: 228,
ncaaw: 130.5,
wnba: 174,
wnba_pre: 158,
nba_summer: 181,
cebl: 182.5,
pba: 194.5,
phil_mpbl: 168.5,
cba: 178.5,
china_nbl: 182.5,
taipei_tpbl: 191.5,
bleague: 163,
korea_kbl: 157,
indonesia_ibl: 160.5,
ausnbl: 183.5,
aus_nbl1_east: 167,
aus_nbl1_north: 187.5,
aus_nbl1_south: 183.5,
aus_nbl1_west: 187.5,
aus_nbl1_central: 176.5,
aus_big_v: 181.5,
nznbl: 180.5,
puerto_rico_bsn: 183.5,
mexico_lnbp: 170,
argentina_lnb: 161,
brazil_nbb: 161,
chile_lnb: 160.5,
chile_lnb2: 148.5,
uruguay_lub: 171,
venezuela_sl: 160.5,
el_salvador_lmb: 158.5,
euroleague: 172,
eurocup: 170.5,
champions_league: 167,
acb: 177,
lba: 170.5,
bbl: 168.5,
turkey_bsl: 167.5,
proa: 172.5,
bcl: 167.5,
isl: 171.5,
aba: 169,
bnxt: 168,
united_league: 162.5,
spain_primera: 162,
spain_segunda: 157.5,
italy_a2: 157,
italy_serb: 154.5,
germany_proa: 168,
prob: 165,
turkey_tbl: 161.5,
turkey_tb2l: 149,
lkl: 173,
plk: 170.5,
poland_1liga: 165.5,
england_slb: 171.5,
serbia_kls: 173,
croatia_premier: 162.5,
bih_1st: 163.5,
austria_superliga: 167,
austria_zweite: 158.5,
belgium_top: 162.5,
bulgaria_nbl: 170.5,
cyprus_div_a: 163.5,
nbl_cz: 170.5,
denmark_bliga: 173.5,
estonia_kml: 164,
finland_koris: 171.5,
georgia_super: 167.5,
hungary_nb1: 171,
iceland_urvalsdeild: 187,
latvia_lbl: 177.5,
lebanon_1st: 176.5,
portugal_lpb: 169.5,
portugal_proliga: 153.5,
romania_ln: 171.5,
sweden_sbl: 175.5,
swiss_sbl: 167.5,
fiba_wc: 169,
fiba_eb: 163.5,
fiba_u20eb_a: 147.5,
fiba_u20eb_b: 146,
fiba_ac: 155,
fiba_wc_q_africa: 145,
fiba_wc_q_americas: 159.5,
fiba_wc_q_asia: 154.5,
fiba_wc_q_europe: 161.5,
fiba_eb_q: 151.5,
aba_pre: 163.5,
belarus_premier: 156.5,
colombia_wplay: 157.5,
dr_lnb: 178,
fiba_intercontinental_cup: 182,
iran_super_league: 157,
jordan_premier: 160,
macedonia_superleague: 165,
montenegro_liga: 169.5,
norway_blno: 172,
paraguay_lnb: 156,
russia_super: 157,
slovakia_sbl: 166,
ukraine_superleague: 153,
bolivia_libobasquet: 159,
costarica_lsb: 156,
qatar_league: 176,
safrica_bnl: 132.5,
thailand_tbl: 181.5,
tunisia_champ: 131.5,
vietnam_vba: 170.5};
