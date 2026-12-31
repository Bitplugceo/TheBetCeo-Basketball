/* PART of index.html. Inside , piece 3 of 15. */
var TIER_EXPLICIT = {
nba: 3,
usa_nba_cup_2026: 3,
euroleague: 3,
acb: 3,
bbl: 3,
lba: 3,
proa: 3,
turkey_bsl: 3,
bcl: 3,
wnba: 2,
ncaa: 2,
eurocup: 2,
champions_league: 2,
aba: 2,
bnxt: 2,
netherlands_bnxt_dutch_league: 2,
belgium_top: 2,
korea_kbl: 2,
cba: 2,
ausnbl: 2,
nznbl: 2,
bleague: 2,
japan_b_league_one: 2,
taipei_tpbl: 2,
pba: 2,
isl: 2,
lkl: 2,
plk: 2,
russia_super: 2,
brazil_nbb: 2,
argentina_lnb: 2,
mexico_lnbp: 2,
prob: 2,
germany_proa: 2,
spain_primera: 2,
italy_a2: 2,
swiss_sbl: 2,
sweden_sbl: 2,
finland_koris: 2,
portugal_lpb: 2,
nbl_cz: 2,
hungary_nb1: 2,
serbia_kls: 2,
cebl: 2,
united_league: 2,
fiba_eb: 2,
fiba_wc: 2,
international_olympic_tournament: 2,
spain_copa_del_rey_2026: 2,
italy_final_eight: 2,
international_fiba_europe_cup: 2,
international_fiba_asia_cup: 2,
fiba_ac: 2,
fiba_intercontinental_cup: 2,
nba_gl: 1,
ncaaw: 1,
turkey_tbl: 1,
greece_elite_league: 1,
england_slb: 1,
nba_summer: 0,
usa_nba_preseason: 0,
wnba_pre: 0,
aba_pre: 0,
china_cba_preseason: 0
};
var TIER0_RE = /preseason|(^|_)pre($|_)|summer|friendl|(^|_)u(1[5-9]|2[0-2])(?!\d)|youth|espoirs|all_indonesian|wildcard|next_generation|torneo_interligas/;
function leagueTier(lk) {
var s = String(lk || "").toLowerCase().trim();
if (Object.prototype.hasOwnProperty.call(TIER_EXPLICIT, s)) return TIER_EXPLICIT[s];
if (TIER0_RE.test(s)) return 0;
return 1;
}
var CAL = {
K: 30,
MIN_LEVEL_N: 5,
MAX_ADJ: .06,
TIE: .005,
TRUST_N: 40
};
var TIER_PEN = {
3: 0,
2: .005,
1: .015,
0: .03
};
function normLg(v) {
try {
if (typeof normalizeLeagueKey === "function") return normalizeLeagueKey(v);
} catch (e) {}
return String(v || "").toLowerCase().trim();
}
function sideDir(s) {
s = String(s || "").toLowerCase();
return s === "over" || s === "under" || s === "home" || s === "away" ? s : "";
}
