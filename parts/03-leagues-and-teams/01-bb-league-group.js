/* PART of index.html. */
function bbSignalProbability(edge, league, marketKey, line = null, selectedSide = "") {
const outcome = bbSignalOutcomeProbabilities(edge, league, marketKey, line, selectedSide);
if (!outcome || !Number.isFinite(outcome.win)) return null;
const pWin = Number(outcome.win), pLoss = Number(outcome.loss);
const decisive = pWin + pLoss;
let p = Math.min(.999, Math.max(.001, pWin));
if (bbStrictFinite(decisive) && decisive > 0 && bbStrictFinite(pLoss) && pLoss >= 0) {
const cond = pWin / decisive;
p = Math.min(.999, Math.max(.001, bbApplyMarketCalibrationBin(cond, league, marketKey) * decisive));
}
return p;
}
/* clears saved lists of older versions that nothing reads any more */
function bbClearOldLearnerLists() {
try {
localStorage.removeItem("BB_SIGNAL_MODEL_LEARNED_VERSIONS_V1");
/* Design: lists that older versions kept and nothing reads any more. */
Object.keys(localStorage).forEach(k => { if (/^(BB_CANDIDATE_SCORES_|BB_TUNER_GRID_PROPOSAL_|BB_RETRO_SETTLE_COUNT$|BB_CONFIDENCE_MODEL_PROPOSED|BB_PHASE2_PROPOSAL|BB_LIVE_SNAPSHOTS$|snapshot_)/.test(k)) localStorage.removeItem(k); });
} catch (_oldVersions) {}
}
const BB_LEAGUE_GROUP = {
nba: "G1",
nba_gl: "G1",
austria_cup: "G10",
austria_super_cup: "G10",
belgium_beker_van_belgie: "G10",
brazil_copa_super_8: "G10",
bulgaria_cup: "G10",
bulgaria_super_cup: "G10",
china_cba_club_cup: "G10",
croatia_croatian_cup: "G10",
cyprus_super_cup: "G10",
england_slb_cup: "G10",
england_slb_trophy: "G10",
finland_suomen_cup: "G10",
france_leaders_cup_lnb: "G10",
france_leaders_cup_lnb_elite_2: "G10",
france_match_des_champions: "G10",
france_supercoupe: "G10",
germany_bbl_pokal_26_27: "G10",
germany_champions_cup: "G10",
greece_greece_cup: "G10",
greece_super_cup: "G10",
hungary_magyar_kupa: "G10",
international_alpe_adria_cup: "G10",
international_basketball_supercup: "G10",
international_czech_slovak_cup: "G10",
international_euroleague_supercup_2026: "G10",
fiba_intercontinental_cup: "G10",
international_liga_aba_super_cup: "G10",
international_william_jones_cup: "G10",
israel_league_cup: "G10",
israel_supercup: "G10",
italy_serie_a2_lnp_cup: "G10",
italy_supercoppa: "G10",
italy_supercoppa_lnp: "G10",
kazakhstan_kazakhstan_cup: "G10",
lithuania_king_mindaugas_cup: "G10",
montenegro_montenegro_cup: "G10",
netherlands_basketball_cup: "G10",
netherlands_basketball_netherlands_super_cup: "G10",
north_macedonia_super_cup: "G10",
pba: "G2",
poland_cup: "G10",
portugal_super_cup: "G10",
republic_of_korea_kbl_cup: "G10",
romania_supercupa: "G10",
romania_cupa_romaniei: "G10",
czech_republic_cesky_pohar: "G10",
international_united_league_super_cup: "G10",
italy_final_eight: "G10",
usa_wnba_commissioners_cup: "G10",
serbia_cup: "G10",
slovakia_cup: "G10",
slovenia_pokal: "G10",
slovenia_superpokal: "G10",
spain_copa_del_rey_2026: "G10",
spain_supercopa: "G10",
switzerland_swiss_cup: "G10",
turkiye_federation_cup: "G10",
turkiye_super_cup: "G10",
turkiye_turkiye_kupasi: "G10",
usa_nba_cup_2026: "G10",
china_cba_preseason: "G11",
aba_pre: "G11"};
function bbOtAllowance(league, marketKey, margin) {
return 0;
}
const BB_H2H_FROM_ISO = "2024-01-01";
const BB_H2H_WINDOW = 10;
const BB_H2H_MIN_MEETINGS = 2;
const BB_H2H_SUPPORT_SHARE = .6;
