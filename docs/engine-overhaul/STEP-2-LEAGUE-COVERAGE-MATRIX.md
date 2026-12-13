# Step 2 — League Coverage Matrix (305 + 1)

Generated from the shipped engine (`index.html`), not hand-written. One row per internal
registry entry (306 total = 305 selectable option entries + 1 registry-only entry).

Legend: **Sel.** Y = selectable in `#leagueSelect`; Country `*` = provider-observed
(`SOFA_LEAGUE_MATCH.country`), otherwise derived from the option label; **Basis** = shipped
`BB_LEAGUE_FORMAT_REGISTRY` classification (a **code observation**, never official evidence);
**Evidence** = Rev-5 record evidence status:

- `VERIFIED` — official competition-rule evidence retrieved and recorded in `officialEvidence` (see the JSON registry for authority, source URL, quotes, season, retrieval date and verified facts);
- `ASSUMED` — format inferred from a broader competition family (`familyInference` records the family and the gap);
- `CODE-OBSERVED` — shipped code classification only; independent evidence absent or the research gap is documented in `researchLog`;
- `UNKNOWN` — not established (the catch-all).

Registries: 305 selectable option entries = 304 real competitions + 1 `unknown` catch-all (not a real
competition, fails closed). Registry-only entry: `el_salvador_liga_mayor_de_baloncesto_femenino`
(in `BB_LEAGUE_FORMAT_REGISTRY` + `SOFA_LEAGUE_MATCH`, absent from `#leagueSelect`).

Cloudbet column from the archived probe snapshot
(`docs/engine-overhaul/LEAGUES-AND-MARKETS.md` @ commit `521531a`, 2026-12-10; 58 mapped leagues).

Evidence counts (recalculated from the records, Rev 5): VERIFIED 72 · ASSUMED 8 · CODE-OBSERVED 225 · UNKNOWN 1.

| Engine key | Sel. | Label | Country (source) | Periods | Basis | Evidence | History provider | SofaScore IDs | SR ut | Cloudbet | Markets |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `aba` | Y | International - Liga ABA | International | 4 | VERIFIED | VERIFIED | sportradar | 235 | 235 | `—` | 17 |
| `aba_pre` | Y | International - ABA Liga Preseason | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 36655 | 49140 | `—` | 17 |
| `acb` | Y | Spain - Liga ACB | spain* | 4 | VERIFIED | VERIFIED | sportradar | 264 | 264 | `spain-liga-acb` | 17 |
| `albania_national_championship` | Y | Albania - National Championship | albania* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `albania_superliga` | Y | Albania - Superliga | albania* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 22624 | — | `—` | 17 |
| `angola_league` | Y | Angola - Basketball League | angola* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 25608 | — | `—` | 17 |
| `argentina_liga_argentina` | Y | Argentina - Liga Argentina | argentina* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 21307 | 34496 | `—` | 17 |
| `argentina_lnb` | Y | Argentina - LNB | argentina* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1680 | 1680 | `argentina-lnb` | 17 |
| `argentina_super_20` | Y | Argentina - Super 20 | argentina* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 10701 | 22350 | `—` | 17 |
| `armenia_a_league` | Y | Armenia - Basketball League A | armenia* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `aus_big_v` | Y | Australia - Big V | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 3084 | 2525 | `—` | 17 |
| `aus_nbl1_central` | Y | Australia - NBL1, Central | australia* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 16739 | 33984 | `—` | 17 |
| `aus_nbl1_east` | Y | Australia - NBL1, East | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 18599,18403 | 36457 | `—` | 17 |
| `aus_nbl1_north` | Y | Australia - NBL1, North | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 16818 | 34098 | `—` | 17 |
| `aus_nbl1_south` | Y | Australia - NBL1, South | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 16776 | 34056 | `—` | 17 |
| `aus_nbl1_west` | Y | Australia - NBL1, West | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 16740 | 33986 | `—` | 17 |
| `ausnbl` | Y | Australia - NBL | australia* | 4 | VERIFIED | VERIFIED | sportradar | 1524 | 1524 | `australia-nbl` | 17 |
| `australia_nbl1` | Y | Australia - NBL1 | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 13487 | 28567 | `—` | 17 |
| `australia_nbl1_wildcard` | Y | Australia - NBL1, Wildcard | australia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 18601 | 36459 | `—` | 17 |
| `austria_cup` | Y | Austria - Cup | austria* | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 1470 | `—` | 17 |
| `austria_super_cup` | Y | Austria - Super Cup | austria* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 1498 | `—` | 17 |
| `austria_superliga` | Y | Austria - Superliga | austria* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 297 | 297 | `austria-bundesliga` | 17 |
| `austria_zweite` | Y | Austria - Zweite Liga | austria* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 20082 | 35466 | `—` | 17 |
| `azerbaijan_abl` | Y | Azerbaijan - Azerbaijan Basketball League (ABL) | azerbaijan* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 24261 | — | `—` | 17 |
| `bahrain_premier` | Y | Bahrain - Premier League | bahrain* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 24412 | — | `bahrain-premier-league` | 17 |
| `bal` | Y | International - Basketball Africa League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 16968 | — | `—` | 17 |
| `bbl` | Y | Germany - BBL | germany* | 4 | VERIFIED | VERIFIED | sportradar | 227 | 227 | `germany-bbl` | 17 |
| `bcl` | Y | Greece - Basketball League | greece* | 4 | VERIFIED | VERIFIED | sportradar | 304 | 304 | `greece-a1` | 17 |
| `belarus_premier` | Y | Belarus - Premier League | belarus* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 26240 | 35815 | `—` | 17 |
| `belgium_beker_van_belgie` | Y | Belgium - Beker van Belgie | belgium* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 2098 | `—` | 17 |
| `belgium_top` | Y | Belgium - BNXT Belgian League | Belgium | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 18558,1492 | 1492,1934 | `belgium-blb` | 17 |
| `bih_1st` | Y | Bosnia and Herzegovina - 1st Division | bosnia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 14306 | 30616 | `—` | 17 |
| `bleague` | Y | Japan - B League Premier | japan* | 4 | VERIFIED | VERIFIED | sportradar | 1502 | 1502 | `—` | 17 |
| `bnxt` | Y | International - BNXT League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 18558 | 36321 | `belgium-blb` | 17 |
| `bolivia_libobasquet` | Y | Bolivia - Libobasquet | bolivia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 13906 | 29170 | `—` | 17 |
| `brazil_catarinense` | Y | Brazil - Catarinense | brazil* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 28885 | 37607 | `—` | 17 |
| `brazil_copa_super_8` | Y | Brazil - Copa Super 8 | brazil* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 19892 | 39035 | `—` | 17 |
| `brazil_nbb` | Y | Brazil - NBB | brazil* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1562 | 1562 | `brazil-nbb` | 17 |
| `brazil_paulista_divisao_especial_a_1` | Y | Brazil - Paulista Divisao Especial A-1 | brazil* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 28266 | 34952 | `—` | 17 |
| `bulgaria_cup` | Y | Bulgaria - Cup | bulgaria* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 36477 | `—` | 17 |
| `bulgaria_nbl` | Y | Bulgaria - NBL | bulgaria* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1920 | 1920 | `bulgaria-nbl` | 17 |
| `bulgaria_super_cup` | Y | Bulgaria - Super Cup | bulgaria* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 38692 | 38041 | `—` | 17 |
| `canada_nbl` | Y | Canada - NBL | canada* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 27108 | `—` | 17 |
| `cba` | Y | China - CBA | china* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1566 | 1566 | `china-cba` | 17 |
| `cebl` | Y | Canada - CEBL | canada* | 4 | VERIFIED | VERIFIED | sportradar | 21995 | 34582 | `—` | 17 |
| `champions_league` | Y | International - FIBA Champions League | International | 4 | VERIFIED | VERIFIED | sportradar | 9357 | 14051 | `—` | 17 |
| `chile_lnb` | Y | Chile - LNB | chile* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 9506 | 14457 | `chile-liga-nacional` | 17 |
| `chile_lnb2` | Y | Chile - LNB 2 | chile* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25873 | 36817 | `—` | 17 |
| `china_cba_club_cup` | Y | China - CBA Club Cup | china* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24102 | 44965 | `—` | 17 |
| `china_cba_preseason` | Y | China - CBA Preseason | china* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 23601 | 33285 | `—` | 17 |
| `china_nbl` | Y | China - NBL | china* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 27568 | 47437 | `china-nbl` | 17 |
| `chinese_taipei_sbl` | Y | Chinese Taipei - SBL | Chinese Taipei | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 31613 | `chinese-taipei-sbl` | 17 |
| `chinese_taipei_t1_league` | Y | Chinese Taipei - T1 League | Chinese Taipei | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 41368 | `—` | 17 |
| `club_friendly` | Y | International - Club Friendly Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 1195 | — | `—` | 17 |
| `colombia_wplay` | Y | Colombia - LBP | colombia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 22376 | 34474 | `—` | 17 |
| `costarica_lsb` | Y | Costa Rica - LSB | costa rica* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25751 | 46431 | `—` | 17 |
| `croatia_croatian_cup` | Y | Croatia - Croatian Cup | croatia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 14963 | `—` | 17 |
| `croatia_premier` | Y | Croatia - Premijer liga | croatia* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 579 | 579 | `croatia-premijer-liga` | 17 |
| `croatia_prva_liga` | Y | Croatia - Prva Liga | croatia* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 28752 | 48345 | `—` | 17 |
| `cuba_lsb` | Y | Cuba - LSB | cuba* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `cyprus_div_a` | Y | Cyprus - Division A | cyprus* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 9557 | 14588 | `—` | 17 |
| `cyprus_super_cup` | Y | Cyprus - Super Cup | cyprus* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29778 | 48937 | `—` | 17 |
| `czech_republic_cesky_pohar` | Y | Czechia - Cesky Pohar | czech* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 38287 | `—` | 17 |
| `czechia_1_liga` | Y | Czechia - 1. Liga | czech* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1482 | 1482 | `czech-republic-1st-league` | 17 |
| `denmark_bliga` | Y | Denmark - Basketligaen | denmark* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 843 | 843 | `denmark-basketligaen` | 17 |
| `dr_lnb` | Y | Dominican Republic - LNB | dominican* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 14089 | 30142 | `—` | 17 |
| `ecuador_basquetpro` | Y | Ecuador - LBP | ecuador* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `egypt_premier` | Y | Egypt - Premier League | egypt* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 32628 | — | `—` | 17 |
| `el_salvador_liga_mayor_de_baloncesto_femenino` | N | (no option) | el salvador* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `el_salvador_lmb` | Y | El Salvador - Liga Mayor | El Salvador | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 17343 | 34472 | `—` | 17 |
| `el_salvador_lnb_tercera` | Y | El Salvador - LNB Tercera | el salvador* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `england_slb` | Y | England - SLB | england* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 23722 | 44375 | `england-bbl` | 17 |
| `england_slb_cup` | Y | England - SLB Cup | england* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24566 | 44377 | `—` | 17 |
| `england_slb_trophy` | Y | England - SLB Trophy | england* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 44379 | `—` | 17 |
| `estonia_kml` | Y | Estonia - KML | estonia* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 973,11479 | 973 | `—` | 17 |
| `eurocup` | Y | International - Eurocup | International | 4 | VERIFIED | ASSUMED | incrowd | 141 | 141 | `international-eurocup` | 17 |
| `euroleague` | Y | International - Euroleague | International | 4 | VERIFIED | ASSUMED | incrowd | 138 | 138 | `international-euroleague` | 17 |
| `fiba_ac` | Y | International - AmeriCup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 681 | 681 | `—` | 17 |
| `fiba_asia_preq` | Y | International - Asia Cup, Pre-Qualification | International | 4 | STANDARD_FIBA | VERIFIED | none | 37114 | — | `—` | 17 |
| `fiba_eb` | Y | International - EuroBasket | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 285 | 285 | `—` | 17 |
| `fiba_eb_q` | Y | International - EuroBasket, Qualification | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 662 | 662 | `—` | 17 |
| `fiba_intercontinental_cup` | Y | International - FIBA Intercontinental Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 1512 | 1512 | `—` | 17 |
| `fiba_u20eb_a` | Y | International - U20 EuroBasket, Div. A | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 893 | 893 | `—` | 17 |
| `fiba_u20eb_b` | Y | International - U20 Eurobasket, Div. B | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 894 | 894 | `—` | 17 |
| `fiba_wc` | Y | International - World Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 441 | 441 | `—` | 17 |
| `fiba_wc_q_africa` | Y | International - World Cup Qualification, Africa | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 10460 | 17304 | `—` | 17 |
| `fiba_wc_q_americas` | Y | International - World Cup Qualification, Americas | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 10461 | 17324 | `—` | 17 |
| `fiba_wc_q_asia` | Y | International - World Cup Qualification, Asia | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 10486 | 17788 | `—` | 17 |
| `fiba_wc_q_europe` | Y | International - World Cup Qualification, Europe | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 10437 | 16882 | `—` | 17 |
| `finland_1_division` | Y | Finland - 1 Division | finland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 35416 | `finland-t7384-1-division` | 17 |
| `finland_1_division_b` | Y | Finland - 1. Division B | finland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25878 | 35679 | `finland-t7581-1-division-b` | 17 |
| `finland_koris` | Y | Finland - Korisliiga | finland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 226 | 226 | `finland-korisliigan` | 17 |
| `finland_suomen_cup` | Y | Finland - Suomen Cup | finland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 37739 | 36059 | `—` | 17 |
| `france_leaders_cup_lnb` | Y | France - Leaders Cup LNB | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 405 | 405 | `—` | 17 |
| `france_leaders_cup_lnb_elite_2` | Y | France - Leaders Cup LNB Elite 2 | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 33153 | `—` | 17 |
| `france_match_des_champions` | Y | France - Match des Champions | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 1155 | `—` | 17 |
| `france_nationale_1` | Y | France - Nationale 1 | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29034 | 48539 | `france-nationale-1` | 17 |
| `france_supercoupe` | Y | France - SuperCoupe | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 27669 | 47476 | `—` | 17 |
| `france_u21_espoirs_elite` | Y | France - U21 Espoirs Elite | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29033 | 39935 | `—` | 17 |
| `georgia_georgia_league_u22` | Y | Georgia - Georgia League U22 | georgia* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `georgia_super` | Y | Georgia - Superleague | georgia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24106 | 44947 | `georgia-superleague` | 17 |
| `germany_bbl_pokal_26_27` | Y | Germany - BBL Pokal | germany* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 359 | 359 | `—` | 17 |
| `germany_champions_cup` | Y | Germany - Champions Cup | germany* | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 575 | `—` | 17 |
| `germany_pro_b` | Y | Germany - Pro B | germany* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 28273 | 48014 | `germany-pro-b` | 17 |
| `germany_proa` | Y | Germany - Pro A | germany* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1165 | 1165 | `germany-pro-a` | 17 |
| `greece_elite_league` | Y | Greece - Elite League | greece* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 10599 | 20154 | `greece-a2` | 17 |
| `greece_greece_cup` | Y | Greece - Greece Cup | greece* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 608 | 608 | `—` | 17 |
| `greece_super_cup` | Y | Greece - Super Cup | greece* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 35266 | `—` | 17 |
| `guatemala_national` | Y | Guatemala - Liga Nacional | guatemala* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `hongkong_a1` | Y | Hong Kong - HKA1 | Hong Kong | 4 | STANDARD_FIBA | VERIFIED | none | 31336 | — | `hong-kong-t77ff-division-1` | 17 |
| `hungary_magyar_kupa` | Y | Hungary - Magyar Kupa | hungary* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 39305 | `—` | 17 |
| `hungary_nb1` | Y | Hungary - NB I. A | hungary* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 10594 | 20132 | `hungary-nb-i` | 17 |
| `iceland_1st` | Y | Iceland - First Division | iceland* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 30073 | — | `iceland-tbac0-iceland-1st-division` | 17 |
| `iceland_urvalsdeild` | Y | Iceland - Urvalsdeild | iceland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 9507 | 14455 | `iceland-urvalsdeild` | 17 |
| `india_inbl` | Y | India - INBL | india* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `indonesia_ibl` | Y | Indonesia - IBL | indonesia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 10155 | 14862 | `—` | 17 |
| `indonesia_ibl_all_indonesian` | Y | Indonesia - IBL All Indonesian | indonesia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 28866 | 48471 | `—` | 17 |
| `international_aba_liga_2` | Y | International - ABA Liga 2 | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 11469 | 26658 | `—` | 17 |
| `international_alpe_adria_cup` | Y | International - Alpe Adria Cup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 2156 | 2370 | `—` | 17 |
| `international_asean_basketball_league` | Y | International - ASEAN Basketball League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1756 | 1756 | `—` | 17 |
| `international_asia_cup_qualification` | Y | International - Asia Cup Qualification | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 14712 | 32001 | `—` | 17 |
| `international_asian_games` | Y | International - Asian Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 10707 | 1918 | `—` | 17 |
| `international_balkan_league` | Y | International - Balkan League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 2003 | `—` | 17 |
| `international_baltic_basketball_league` | Y | International - Baltic Basketball League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 582 | 582 | `—` | 17 |
| `international_basketball_supercup` | Y | International - Basketball Supercup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 941 | `—` | 17 |
| `international_champions_league_americas` | Y | International - Champions League Americas | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 14360 | 30754 | `international-champions-league-americas` | 17 |
| `international_champions_league_asia_east` | Y | International - Champions League Asia - East | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25304 | 46157 | `—` | 17 |
| `international_commonwealth_games` | Y | International - Commonwealth Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11040 | 24217 | `—` | 17 |
| `international_czech_slovak_cup` | Y | International - Czech-Slovak Cup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 21959 | 42203 | `—` | 17 |
| `international_estonian_latvian_league` | Y | International - Estonian-Latvian League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11479 | 26696 | `—` | 17 |
| `international_eurochallenge` | Y | International - Eurochallenge | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 653 | `—` | 17 |
| `international_euroleague_supercup_2026` | Y | International - Euroleague SuperCup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 37127 | 52954 | `—` | 17 |
| `international_european_north_basketball_league` | Y | International - European North Basketball League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 21144 | 41118 | `—` | 17 |
| `international_fiba_afrobasket` | Y | International - FIBA AfroBasket | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 931 | 931 | `—` | 17 |
| `international_fiba_afrobasket_qualification` | Y | International - FIBA AfroBasket, Qualification | International | 4 | STANDARD_FIBA | VERIFIED | none | 22040 | — | `—` | 17 |
| `international_fiba_afrocan` | Y | International - Fiba Afrocan | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 13827 | 29628 | `—` | 17 |
| `international_fiba_americas_league` | Y | International - FIBA Americas League | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 1242 | 1242 | `—` | 17 |
| `international_fiba_americup_qualifiers` | Y | International - FIBA Americup, Qualifiers | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 14711 | 31999 | `—` | 17 |
| `international_fiba_asia_champions_cup` | Y | International - FIBA Asia Champions Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 949 | `—` | 17 |
| `international_fiba_asia_cup` | Y | International - FIBA Asia Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 943 | 943 | `—` | 17 |
| `international_fiba_europe_cup` | Y | International - FIBA Europe Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 2165 | 2388 | `international-europe-cup` | 17 |
| `international_fiba_oceania_championship` | Y | International - FIBA Oceania Championship | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 949 | `—` | 17 |
| `international_fiba_s_american_ch_sh` | Y | International - FIBA S. American Ch.sh. | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 1796 | `—` | 17 |
| `international_liga_aba_super_cup` | Y | International - Liga ABA Super Cup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11468 | 26656 | `—` | 17 |
| `international_liga_sudamericana` | Y | International - Liga Sudamericana | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 1936 | 1936 | `—` | 17 |
| `international_olympic_games_qf` | Y | International - Olympic Games, QF | International | 4 | STANDARD_FIBA | VERIFIED | none | — | — | `—` | 17 |
| `international_olympic_tournament` | Y | International - Olympic Tournament | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 276 | `—` | 17 |
| `international_pan_american_games` | Y | International - Pan American Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 29650 | `—` | 17 |
| `international_sea_games` | Y | International - SEA Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 31309 | `—` | 17 |
| `international_the_asian_tournament` | Y | International - The Asian Tournament | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 31390 | 49334 | `—` | 17 |
| `international_u17_world_cup` | Y | International - U17 World Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 35726 | 52158 | `—` | 17 |
| `international_u18_ec_div_a` | Y | International - U18 EC Div. A | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 895 | `—` | 17 |
| `international_u18_ec_div_b` | Y | International - U18 EC Div. B | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 896 | `—` | 17 |
| `international_u18_european_challengers` | Y | International - U18 European Challengers | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 17102 | 34754 | `—` | 17 |
| `international_u18_fiba_americup` | Y | International - U18 FIBA Americup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 11119 | 24722 | `—` | 17 |
| `international_u18_fiba_asia_cup` | Y | International - U18 FIBA Asia Cup | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 9343 | 14003 | `—` | 17 |
| `international_u18_next_generation_tournament` | Y | International - U18 Next Generation Tournament | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 22416 | 42743 | `—` | 17 |
| `international_u19_world_championship` | Y | International - U19 World Championship | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 887 | 887 | `—` | 17 |
| `international_u20_central_american_and_caribbean_games` | Y | International - U20 Central American and Caribbean Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 36432 | 25739 | `—` | 17 |
| `international_u20_european_challengers` | Y | International - U20 European Challengers | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 17050 | 34742 | `—` | 17 |
| `international_u20_international_friendly_games` | Y | International - U20 International Friendly Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 27251 | — | `—` | 17 |
| `international_u22_torneo_interligas` | Y | International - U22 Torneo Interligas | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 14093 | 44097 | `—` | 17 |
| `international_united_cup` | Y | International - United Cup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 48987 | `—` | 17 |
| `international_united_league_super_cup` | Y | International - United League Super Cup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 17283 | 35262 | `—` | 17 |
| `international_united_youth_league` | Y | International - United Youth League | International | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `international_wasl_final_8` | Y | International - WASL Final 8 | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 22534 | 41776 | `—` | 17 |
| `international_wasl_gulf_league` | Y | International - WASL Gulf League | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 21612 | 41774 | `—` | 17 |
| `international_wasl_west_asia` | Y | International - WASL West Asia | International | 4 | STANDARD_FIBA | VERIFIED | sportradar | 21611 | 41772 | `—` | 17 |
| `international_william_jones_cup` | Y | International - William Jones Cup | International | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 22861 | 29450 | `—` | 17 |
| `intl_friendly` | Y | International - International Friendly Games | International | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 871 | — | `—` | 17 |
| `iran_super_league` | Y | Iran - Super League | iran* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11511 | 26882 | `—` | 17 |
| `ireland_super_league` | Y | Ireland - Super League | ireland* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 38647 | — | `—` | 17 |
| `isl` | Y | Israel - Super League | israel* | 4 | VERIFIED | VERIFIED | sportradar | 1197 | 1197 | `—` | 17 |
| `israel_league_cup` | Y | Israel - League Cup | israel* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 31841 | 1193 | `—` | 17 |
| `israel_national_league` | Y | Israel - National League | israel* | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 26864 | `israel-national-league` | 17 |
| `israel_supercup` | Y | Israel - Supercup | israel* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 37741 | 50808 | `—` | 17 |
| `italy_a2` | Y | Italy - Serie A2 | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1520 | 1520 | `italy-serie-a2` | 17 |
| `italy_final_eight` | Y | Italy - Final Eight | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 877 | 877 | `—` | 17 |
| `italy_serb` | Y | Italy - Serie B | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 14251 | 30574 | `—` | 17 |
| `italy_serie_a2_lnp_cup` | Y | Italy - Serie A2, LNP Cup | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25505 | 15011 | `—` | 17 |
| `italy_supercoppa` | Y | Italy - Supercoppa | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1157 | 1157 | `—` | 17 |
| `italy_supercoppa_lnp` | Y | Italy - Supercoppa LNP | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 14339 | `—` | 17 |
| `italy_supercoppa_lnp_serie_b` | Y | Italy - Supercoppa LNP Serie B | italy* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 29417 | — | `—` | 17 |
| `japan_b_league_one` | Y | Japan - B League One | japan* | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 1516 | `japan-b-league` | 17 |
| `jordan_premier` | Y | Jordan - Premier League | jordan* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 26243 | 46809 | `—` | 17 |
| `kazakhstan_champ` | Y | Kazakhstan - Basketball Championship | kazakhstan* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29868 | 48717 | `—` | 17 |
| `kazakhstan_kazakhstan_cup` | Y | Kazakhstan - Kazakhstan Cup | kazakhstan* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 48719 | `—` | 17 |
| `kazakhstan_national_league` | Y | Kazakhstan - National League | kazakhstan* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 48717 | `—` | 17 |
| `korea_kbl` | Y | Republic of Korea - KBL | korea* | 4 | VERIFIED | VERIFIED | kbl | 1540 | 1540 | `south-korea-kbl` | 17 |
| `kosovo_superleague` | Y | Kosovo - Basketball Superleague | kosovo* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 16731,29657 | — | `—` | 17 |
| `kuwait_div1` | Y | Kuwait - Division I | kuwait* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 25531 | — | `—` | 17 |
| `latvia_lbl` | Y | Latvia - LBL | latvia* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 982,11479 | 982 | `—` | 17 |
| `latvia_nbl` | Y | Latvia - NBL | latvia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 35338 | `—` | 17 |
| `lba` | Y | Italy - Serie A | italy* | 4 | VERIFIED | VERIFIED | sportradar | 262 | 262 | `italy-serie-a` | 17 |
| `lebanon_1st` | Y | Lebanon - First Division | lebanon* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 14250 | 30580 | `lebanon-first-division` | 17 |
| `lithuania_king_mindaugas_cup` | Y | Lithuania - King Mindaugas Cup | lithuania* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11012 | 23877 | `—` | 17 |
| `lithuania_nkl` | Y | Lithuania - NKL | lithuania* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11432 | 26450 | `—` | 17 |
| `lkl` | Y | Lithuania - LKL | lithuania* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 975 | 975 | `—` | 17 |
| `luxembourg_total` | Y | Luxembourg - Total League | luxembourg* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 29343 | — | `—` | 17 |
| `macedonia_superleague` | Y | North Macedonia - Super League | macedonia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24094 | 34476 | `—` | 17 |
| `mali_coupe_de_mali` | Y | Mali - Coupe de Mali | mali* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `malta_div1` | Y | Malta - Division 1 | malta* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `malta_shield_trophy` | Y | Malta - Shield Trophy | malta* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `mexico_cibacopa` | Y | Mexico - CIBACOPA | mexico* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 25416 | — | `—` | 17 |
| `mexico_lnbp` | Y | Mexico - LNBP | mexico* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1472 | 1472 | `—` | 17 |
| `moldova_div1` | Y | Moldova - National Division | moldova* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 30550 | — | `—` | 17 |
| `mongolia_league` | Y | Mongolia - The League | mongolia* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 25147 | — | `—` | 17 |
| `montenegro_i_b_mckl` | Y | Montenegro - I B MCKL | montenegro* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 30547 | 49322 | `—` | 17 |
| `montenegro_liga` | Y | Montenegro - Prva A Liga | montenegro* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24093 | 44945 | `—` | 17 |
| `montenegro_montenegro_cup` | Y | Montenegro - Montenegro Cup | montenegro* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 32373 | 49324 | `—` | 17 |
| `morocco_n1` | Y | Morocco - Nationale 1 | morocco* | 4 | STANDARD_FIBA | VERIFIED | none | 32121 | — | `—` | 17 |
| `nba` | Y | USA - NBA | USA | 4 | VERIFIED | VERIFIED | espn | 132 | 132 | `usa-nba` | 17 |
| `nba_gl` | Y | USA - NBA G League | USA | 4 | VERIFIED | VERIFIED | espn | 1580 | — | `—` | 17 |
| `nba_summer` | Y | USA - NBA Summer League | USA | 4 | VERIFIED | VERIFIED | espn | 10415 | 15822 | `—` | 17 |
| `nbl_cz` | Y | Czechia - NBL | czech* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 250 | 250 | `czech-republic-nbl` | 17 |
| `ncaa` | Y | USA - NCAA, Regular Season | USA | 2 | VERIFIED | VERIFIED | espn | 33651,13434 | 648 | `usa-ncaa` | 7 |
| `ncaaw` | Y | USA - NCAA Women, Regular Season | USA | 4 | VERIFIED | VERIFIED | espn | 33655,16718 | 21384 | `—` | 17 |
| `netherlands_basketball_cup` | Y | Netherlands - Basketball Cup | netherlands* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25146 | 46089 | `—` | 17 |
| `netherlands_basketball_netherlands_super_cup` | Y | Netherlands - Basketball.Netherlands.Super Cup | netherlands* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 48793 | `—` | 17 |
| `netherlands_bnxt_dutch_league` | Y | Netherlands - BNXT Dutch League | netherlands* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 1504 | `belgium-blb` | 17 |
| `nicaragua_lsb` | Y | Nicaragua - LSB | nicaragua* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 23936 | — | `—` | 17 |
| `nigeria_premier` | Y | Nigeria - NBBF Premier League | nigeria* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `north_macedonia_super_cup` | Y | North Macedonia - Super Cup | macedonia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 38037 | `—` | 17 |
| `norway_blno` | Y | Norway - BLNO | norway* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11470 | 26586 | `norway-blno` | 17 |
| `nznbl` | Y | New Zealand - NBL | new zealand* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 13476 | 28543 | `—` | 17 |
| `panama_lpb` | Y | Panama - LPB | panama* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `paraguay_lnb` | Y | Paraguay - LNB | paraguay* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 26299 | 46847 | `—` | 17 |
| `pba` | Y | Philippines - PBA, Commissioner Cup | philippines* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1956,1712,1656 | 1656,1712,1956 | `—` | 17 |
| `peru_lnb` | Y | Peru - LNB | peru* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `phil_mpbl` | Y | Philippines - MPBL | philippines* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 23937 | 46391 | `—` | 17 |
| `philippines_pba_on_tour` | Y | Philippines - PBA on Tour | philippines* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 20589 | 40131 | `—` | 17 |
| `plk` | Y | Poland - PLK | poland* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 263 | 263 | `poland-plk` | 17 |
| `poland_1liga` | Y | Poland - 1. Liga | poland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 11467 | 26662 | `—` | 17 |
| `poland_cup` | Y | Poland - Cup | poland* | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 31979 | `—` | 17 |
| `portugal_lpb` | Y | Portugal - LPB | portugal* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1926 | 1926 | `—` | 17 |
| `portugal_proliga` | Y | Portugal - Proliga | portugal* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 21160 | 41115 | `—` | 17 |
| `portugal_super_cup` | Y | Portugal - Super Cup | portugal* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 14449 | `—` | 17 |
| `portugal_taca` | Y | Portugal - Taca da Liga | portugal* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 21489 | 35647 | `—` | 17 |
| `portugal_taca_de_portugal` | Y | Portugal - Taca de Portugal | portugal* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 35647 | `—` | 17 |
| `proa` | Y | France - LNB Elite | france* | 4 | VERIFIED | CODE-OBSERVED | sportradar | 156 | 156 | `—` | 17 |
| `prob` | Y | France - LNB Elite 2 | france* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1189 | 1189 | `france-pro-b` | 17 |
| `puerto_rico_bsn` | Y | Puerto Rico - BSN | puerto rico* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 17374 | 31943 | `—` | 17 |
| `qatar_league` | Y | Qatar - QBL | qatar* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24299,30401 | 49222 | `—` | 17 |
| `republic_of_korea_kbl_cup` | Y | Republic of Korea - KBL Cup | korea* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 41117 | `—` | 17 |
| `romania_cupa_romaniei` | Y | Romania - Cupa Romaniei | romania* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 35394 | `—` | 17 |
| `romania_liga_i` | Y | Romania - Liga I | romania* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `romania_ln` | Y | Romania - Liga Nationala | romania* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1948 | 1948 | `romania-liga-nationala` | 17 |
| `romania_supercupa` | Y | Romania - Supercupa | romania* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29527 | 37967 | `—` | 17 |
| `russia_russian_cup` | Y | Russia - Russian Cup | russia* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 23864 | — | `—` | 17 |
| `russia_super` | Y | Russia - Super League | russia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29552 | 33321 | `—` | 17 |
| `rwanda` | Y | Rwanda - Basketball League | rwanda* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 24912 | — | `—` | 17 |
| `safrica_bnl` | Y | South Africa - BNL | south africa* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 22798 | 43191 | `—` | 17 |
| `saudi_league` | Y | Saudi Arabia - Basketball League | saudi* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 24301,29937 | — | `—` | 17 |
| `senegal_n1` | Y | Senegal - Nationale 1 | senegal* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `serbia_2_mls` | Y | Serbia - 2. MLS | serbia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29644 | 35494 | `serbia-2-mls` | 17 |
| `serbia_cup` | Y | Serbia - Cup | serbia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 14961 | `—` | 17 |
| `serbia_kls` | Y | Serbia - KLS | serbia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 754 | 754 | `—` | 17 |
| `singapore_nbl` | Y | Singapore - NBL Division 1 | singapore* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | 27960 | — | `—` | 17 |
| `slovakia_cup` | Y | Slovakia - Cup | slovakia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 1636 | `—` | 17 |
| `slovakia_sbl` | Y | Slovakia - Extraliga | slovakia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1410 | 1410 | `—` | 17 |
| `slovenia_1a` | Y | Slovenia - 1. A SKL | slovenia* | 4 | STANDARD_FIBA | VERIFIED | none | 745 | — | `slovenia-1-a-skl` | 17 |
| `slovenia_pokal` | Y | Slovenia - Pokal | slovenia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 2500 | `—` | 17 |
| `slovenia_superpokal` | Y | Slovenia - Superpokal | slovenia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 2314 | `—` | 17 |
| `spain_copa_del_rey_2026` | Y | Spain - Copa del Rey | spain* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 396 | 396 | `—` | 17 |
| `spain_primera` | Y | Spain - Primera FEB | spain* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1514 | 1514 | `spain-leb-oro` | 17 |
| `spain_segunda` | Y | Spain - Segunda FEB | spain* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 24118 | 44949 | `—` | 17 |
| `spain_supercopa` | Y | Spain - Supercopa | spain* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 581 | 581 | `—` | 17 |
| `sweden_sbl` | Y | Sweden - SBL | sweden* | 4 | STANDARD_FIBA | VERIFIED | sportradar | 277 | 277 | `sweden-ligan` | 17 |
| `sweden_superettan` | Y | Sweden - Superettan | sweden* | 4 | STANDARD_FIBA | VERIFIED | sportradar | — | 35330 | `—` | 17 |
| `swiss_sbl` | Y | Switzerland - SB League | Switzerland | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 1938 | 1938 | `—` | 17 |
| `switzerland_nlb` | Y | Switzerland - NLB | switzerland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 29056 | 37973 | `—` | 17 |
| `switzerland_swiss_cup` | Y | Switzerland - Swiss Cup | switzerland* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 25160 | 35641 | `—` | 17 |
| `taipei_tpbl` | Y | Chinese Taipei - P League | Chinese Taipei | 4 | STANDARD_FIBA | VERIFIED | sportradar | 23944 | 35817,44675 | `—` | 17 |
| `thailand_tbl` | Y | Thailand - TBL | thailand* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 13683 | 29184,13683 | `—` | 17 |
| `tunisia_champ` | Y | Tunisia - Pro A | tunisia* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 14574 | 30881 | `—` | 17 |
| `turkey_bsl` | Y | Turkiye - Super Lig | Turkiye | 4 | VERIFIED | VERIFIED | sportradar | 519 | 519 | `turkey-tbcaa-turkey-basketball-super-lig` | 17 |
| `turkey_tb2l` | Y | Turkiye - TB2L | Turkiye | 4 | STANDARD_FIBA | VERIFIED | sportradar | 19844 | 38919 | `—` | 17 |
| `turkey_tbl` | Y | Turkiye - TBL | Turkiye | 4 | STANDARD_FIBA | VERIFIED | sportradar | 19323 | 35430 | `—` | 17 |
| `turkiye_federation_cup` | Y | Turkiye - Federation Cup | Turkiye | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 35344 | `—` | 17 |
| `turkiye_super_cup` | Y | Turkiye - Super Cup | Turkiye | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 1500 | `—` | 17 |
| `turkiye_turkiye_kupasi` | Y | Turkiye - Türkiye Kupasi | Turkiye | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 1179 | `—` | 17 |
| `uae_national_league` | Y | United Arab Emirates - National Basketball League | United Arab Emirates | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `ukraine_acbu_superleague` | Y | Ukraine - ACBU Superleague | ukraine* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 2162 | 2400 | `—` | 17 |
| `ukraine_fbu_superleague` | Y | Ukraine - FBU Superleague | ukraine* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 2162 | 2384 | `—` | 17 |
| `ukraine_superleague` | Y | Ukraine - Superleague | ukraine* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 2162 | 1528 | `—` | 17 |
| `united_league` | Y | International - United League | International | 4 | VERIFIED | VERIFIED | sportradar | 1438 | 1438 | `—` | 17 |
| `unknown` | Y | Other / Mixed League | — | — | — | UNKNOWN | none | — | — | `—` | 5 |
| `uruguay_liga_de_ascenso` | Y | Uruguay - Liga de Ascenso | uruguay* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | — | 29075 | `—` | 17 |
| `uruguay_lub` | Y | Uruguay - LUB | uruguay* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 10587 | 19980 | `uruguay-lub` | 17 |
| `usa_college_basketball_crown` | Y | USA - College Basketball Crown | usa* | 2 | VERIFIED | ASSUMED | sportradar | — | 46585 | `—` | 9 |
| `usa_college_basketball_invitational` | Y | USA - College Basketball Invitational | usa* | 2 | VERIFIED | ASSUMED | sportradar | — | 28372 | `—` | 9 |
| `usa_college_insider_tournament` | Y | USA - College Insider Tournament | usa* | 2 | VERIFIED | ASSUMED | sportradar | — | 28374 | `—` | 9 |
| `usa_national_invitation_tournament` | Y | USA - National Invitation Tournament | usa* | 2 | VERIFIED | ASSUMED | sportradar | — | 24135 | `—` | 9 |
| `usa_nba_cup_2026` | Y | USA - NBA Cup | usa* | 4 | VERIFIED | VERIFIED | sportradar | — | 40401 | `usa-t91d7-nba-in-season-tournament` | 17 |
| `usa_nba_g_league_tip_off_tournament` | Y | USA - NBA G League Tip-Off Tournament | usa* | 4 | VERIFIED | VERIFIED | sportradar | — | 41126 | `—` | 17 |
| `usa_nba_preseason` | Y | USA - NBA Preseason | usa* | 4 | VERIFIED | VERIFIED | espn | 2329 | 2382 | `—` | 17 |
| `usa_ncaa_division_i_national_championship` | Y | USA - NCAA Division I, National Championship | usa* | 2 | VERIFIED | VERIFIED | sportradar | — | 28370 | `—` | 9 |
| `usa_ncaa_division_i_national_championship_women` | Y | USA - NCAA Division I, National Championship Women | usa* | 4 | VERIFIED | VERIFIED | sportradar | — | 33946 | `usa-t6b95-ncaa-division-i-national-championship-women` | 17 |
| `usa_ncaa_division_iii_national_championship` | Y | USA - NCAA Division III National Championship | usa* | 2 | VERIFIED | VERIFIED | sportradar | — | 24129 | `—` | 9 |
| `usa_the_basketball_classic` | Y | USA - The Basketball Classic | usa* | 2 | VERIFIED | ASSUMED | sportradar | — | 36427 | `—` | 9 |
| `usa_wnba_commissioners_cup` | Y | USA - WNBA Commissioner’s Cup | usa* | 4 | VERIFIED | VERIFIED | sportradar | 18949 | 34992 | `—` | 15 |
| `uzbekistan_super` | Y | Uzbekistan - Super League | uzbekistan* | 4 | STANDARD_FIBA | CODE-OBSERVED | none | — | — | `—` | 17 |
| `venezuela_sl` | Y | Venezuela - SuperLiga | venezuela* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 16764 | 34024 | `—` | 17 |
| `vietnam_vba` | Y | Vietnam - VBA | vietnam* | 4 | STANDARD_FIBA | CODE-OBSERVED | sportradar | 20590 | 34618 | `—` | 17 |
| `wnba` | Y | USA - WNBA | USA | 4 | VERIFIED | VERIFIED | espn | 486 | 486 | `usa-wnba` | 15 |
| `wnba_pre` | Y | USA - WNBA Preseason | USA | 4 | VERIFIED | ASSUMED | espn | 9509 | 14458 | `—` | 15 |

## Live key-spelling register (CI unclassified-key gate evidence)

Live CI runs on 2026-12-13 proved the Cloudbet Sports API emits these exact key
spellings, which differ from the catalog-snapshot spellings first registered:

- `basketball.winning_margin` (full game; the registry previously held only `basketball.1st_half_winning_margin`)
- `basketball.team_to_lead_by_points` (registry previously held only `basketball.any_team_to_lead_by_points`)
- `basketball.team_total_maximum_consecutive_points` (registry previously held only `basketball.any_team_total_maximum_consecutive_points`)

All three are registered in `CB_EXPLICITLY_UNSUPPORTED_MARKETS` in `new-worker.js`
(no frontend input exists for them). They are recorded here so the unclassified-key
CI gate (Issue 12) stays green and future catalog refreshes keep both spellings.
