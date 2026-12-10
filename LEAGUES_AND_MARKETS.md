# LEAGUES_AND_MARKETS.md

Full inventory of every league in the engine dropdown and the market lines assigned to it. Generated from the shipped code, not hand-written: league list from `#leagueSelect`, per-league market eligibility from `getAllowedMarketsForLeague` / `getLeagueMarketEligibility` / `bbSportyFieldAllowedForLeague` (index.html), per-league period format from `BB_LEAGUE_FORMAT_REGISTRY`, Cloudbet feed coverage from the live probe run of `cloudbet-test.yml`.

_Generated: 2026-12-10 (coverage refreshed: 67 Cloudbet competitions with open odds)_

## Totals

- **305 selectable leagues** in 22 A–Z groups; every one has an entry in `BB_LEAGUE_FORMAT_REGISTRY` (0 unregistered).
- Registry composition: 270 leagues on the standard FIBA 4-period format, 35 individually VERIFIED (NBA/WNBA/NCAA families, G League, Summer League, etc.), plus the fails-closed `unknown` catch-all.
- Format classes below: **A** = 4 periods (293 leagues) · **B** = 4 periods, WNBA family, no 1H team totals (3) · **C** = 2 periods (halves), non-NCAA (7) · **D** = NCAA men (1) · **E** = unknown format, period markets NO PLAY (1).
- **Cloudbet line feed mapped to 58 of 305 leagues** (247 currently manual-only); 67 unique Cloudbet competitions have open odds in the current probe window, 13 of them have no engine league key yet.

## The 16 line fields (same UI fields for every league)

Auto-fill comes from the Cloudbet feed via the Worker (`CB_MARKET_MAP`). SportyBet market IDs are kept only as the engine's internal field identifiers.

| UI field | Engine market key | Line source (Cloudbet submarket) | Internal ID | Availability |
|---|---|---|---|---|
| FT total | `ft` | `totals` (ft) | 225 | All leagues |
| 1H total | `h1` | `total_period_first_half` | 68 | All leagues with verified format |
| 2H total | `h2` | `total_period_second_half` + derived (q3+q4, ft−h1) | `__qx_h2` | All leagues with verified format |
| Team A total | `team_a` | `team_totals` (home, ft) | 227 | All leagues |
| Team B total | `team_b` | `team_totals` (away, ft) | 228 | All leagues |
| 1H Team A | `h1_team_a` | `1st_half_team_total` (home) | 69 | 4-period, non-WNBA |
| 1H Team B | `h1_team_b` | `1st_half_team_total` (away) | 70 | 4-period, non-WNBA |
| Handicap | `handicap` | `handicap` (ft) | 223 | All leagues except NCAA men |
| Q1 total | `q1` | `quarter_totals` (q1) | `__qx_q1` | 4-period, when listed for the match |
| Q2 total | `q2` | `quarter_totals` (q2) | `__qx_q2` | 4-period, when listed for the match |
| Q3 total | `q3` | `quarter_totals` (q3) | `__qx_q3` | 4-period, when listed for the match |
| Q4 total | `q4` | `quarter_totals` (q4) | `__qx_q4` | 4-period, when listed for the match |
| Team A Q1 | `q1_team_a` | — no Cloudbet market | `__qx_q1a` | Manual only, every league |
| Team B Q1 | `q1_team_b` | — no Cloudbet market | `__qx_q1b` | Manual only, every league |
| Highest Qtr | `hq` | — no Cloudbet market | `__qx_hq` | Manual only, every league |
| Lowest Qtr | `lq` | — no Cloudbet market | `__qx_lq` | Manual only, every league |

Notes:

- Integer lines are dropped (only half-point lines kept) so every auto-filled number lands on the half-point mid, matching the SportyBet-band convention (Cloudbet `93` in a 92.5–94.5 band → engine fills the band mid).
- Derived lines carry an `(est)` suffix until a direct line exists.
- Q1–Q4 totals and team totals vary per match: they fill only when the bookmaker lists that market for that game. FT/H1/H2/handicap/team totals are near-universal.
- `w_ou` (win/outright) is a pick-settlement market, not a line field — it has no box in this panel.

## Per-league assignment

Column *Auto-fill fields* lists what the Cloudbet feed fills for that league (`Q1–Q4*` = when listed per match). Every league additionally accepts manual entry in all 16 fields. *Format basis*: `FIBA` = standard 4-period rules assumption, `VERIFIED` = individually confirmed rule source.

### ── A ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `albania_national_championship` | Albania - National Championship | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `albania_superliga` | Albania - Superliga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `angola_league` | Angola - Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `argentina_liga_argentina` | Argentina - Liga Argentina | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `argentina_lnb` | Argentina - LNB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `argentina-lnb` |
| `argentina_super_20` | Argentina - Super 20 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `armenia_a_league` | Armenia - Basketball League A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aus_big_v` | Australia - Big V | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `ausnbl` | Australia - NBL | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `australia-nbl` |
| `australia_nbl1` | Australia - NBL1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aus_nbl1_central` | Australia - NBL1, Central | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aus_nbl1_east` | Australia - NBL1, East | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aus_nbl1_north` | Australia - NBL1, North | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aus_nbl1_south` | Australia - NBL1, South | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aus_nbl1_west` | Australia - NBL1, West | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `australia_nbl1_wildcard` | Australia - NBL1, Wildcard | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `austria_cup` | Austria - Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `austria_super_cup` | Austria - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `austria_superliga` | Austria - Superliga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `austria-bundesliga` |
| `austria_zweite` | Austria - Zweite Liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `azerbaijan_abl` | Azerbaijan - Azerbaijan Basketball League (ABL) | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── B ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `bahrain_premier` | Bahrain - Premier League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `bahrain-premier-league` |
| `belarus_premier` | Belarus - Premier League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `belgium_beker_van_belgie` | Belgium - Beker van Belgie | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `belgium_top` | Belgium - BNXT Belgian League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `belgium-blb` |
| `bolivia_libobasquet` | Bolivia - Libobasquet | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `bih_1st` | Bosnia and Herzegovina - 1st Division | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `brazil_catarinense` | Brazil - Catarinense | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `brazil_copa_super_8` | Brazil - Copa Super 8 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `brazil_nbb` | Brazil - NBB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `brazil-nbb` |
| `brazil_paulista_divisao_especial_a_1` | Brazil - Paulista Divisao Especial A-1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `bulgaria_cup` | Bulgaria - Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `bulgaria_nbl` | Bulgaria - NBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `bulgaria-nbl` |
| `bulgaria_super_cup` | Bulgaria - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── C ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `cebl` | Canada - CEBL | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `canada_nbl` | Canada - NBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `chile_lnb` | Chile - LNB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `chile-liga-nacional` |
| `chile_lnb2` | Chile - LNB 2 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `cba` | China - CBA | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `china-cba` |
| `china_cba_club_cup` | China - CBA Club Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `china_cba_preseason` | China - CBA Preseason | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `china_nbl` | China - NBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `china-nbl` |
| `taipei_tpbl` | Chinese Taipei - P League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `chinese_taipei_sbl` | Chinese Taipei - SBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `chinese-taipei-sbl` |
| `chinese_taipei_t1_league` | Chinese Taipei - T1 League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `colombia_wplay` | Colombia - LBP | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `costarica_lsb` | Costa Rica - LSB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `croatia_croatian_cup` | Croatia - Croatian Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `croatia_premier` | Croatia - Premijer liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `croatia-premijer-liga` |
| `croatia_prva_liga` | Croatia - Prva Liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `cuba_lsb` | Cuba - LSB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `cyprus_div_a` | Cyprus - Division A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `cyprus_super_cup` | Cyprus - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `czechia_1_liga` | Czechia - 1. Liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `czech-republic-1st-league` |
| `czech_republic_cesky_pohar` | Czechia - Cesky Pohar | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `nbl_cz` | Czechia - NBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `czech-republic-nbl` |

### ── D ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `denmark_bliga` | Denmark - Basketligaen | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `denmark-basketligaen` |
| `dr_lnb` | Dominican Republic - LNB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── E ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `ecuador_basquetpro` | Ecuador - LBP | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `egypt_premier` | Egypt - Premier League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `el_salvador_lmb` | El Salvador - Liga Mayor | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `el_salvador_lnb_tercera` | El Salvador - LNB Tercera | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `england_slb` | England - SLB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `england-bbl` |
| `england_slb_cup` | England - SLB Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `england_slb_trophy` | England - SLB Trophy | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `estonia_kml` | Estonia - KML | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── F ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `finland_1_division` | Finland - 1 Division | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `finland-t7384-1-division` |
| `finland_1_division_b` | Finland - 1. Division B | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `finland-t7581-1-division-b` |
| `finland_koris` | Finland - Korisliiga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `finland-korisliigan` |
| `finland_suomen_cup` | Finland - Suomen Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `france_leaders_cup_lnb` | France - Leaders Cup LNB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `france_leaders_cup_lnb_elite_2` | France - Leaders Cup LNB Elite 2 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `prob` | France - LNB Elite 2 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `france-pro-b` |
| `proa` | France - LNB Elite | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `france_match_des_champions` | France - Match des Champions | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `france_nationale_1` | France - Nationale 1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `france-nationale-1` |
| `france_supercoupe` | France - SuperCoupe | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `france_u21_espoirs_elite` | France - U21 Espoirs Elite | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── G ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `georgia_georgia_league_u22` | Georgia - Georgia League U22 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `georgia_super` | Georgia - Superleague | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `georgia-superleague` |
| `bbl` | Germany - BBL | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `germany-bbl` |
| `germany_bbl_pokal_26_27` | Germany - BBL Pokal | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `germany_champions_cup` | Germany - Champions Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `germany_proa` | Germany - Pro A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `germany-pro-a` |
| `germany_pro_b` | Germany - Pro B | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `germany-pro-b` |
| `bcl` | Greece - Basketball League | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `greece-a1` |
| `greece_elite_league` | Greece - Elite League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `greece-a2` |
| `greece_greece_cup` | Greece - Greece Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `greece_super_cup` | Greece - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `guatemala_national` | Guatemala - Liga Nacional | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── H ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `hongkong_a1` | Hong Kong - HKA1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `hong-kong-t77ff-division-1` |
| `hungary_magyar_kupa` | Hungary - Magyar Kupa | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `hungary_nb1` | Hungary - NB I. A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `hungary-nb-i` |

### ── I ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `iceland_1st` | Iceland - First Division | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `iceland-tbac0-iceland-1st-division` |
| `iceland_urvalsdeild` | Iceland - Urvalsdeild | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `iceland-urvalsdeild` |
| `india_inbl` | India - INBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `indonesia_ibl` | Indonesia - IBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `indonesia_ibl_all_indonesian` | Indonesia - IBL All Indonesian | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_aba_liga_2` | International - ABA Liga 2 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aba_pre` | International - ABA Liga Preseason | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_alpe_adria_cup` | International - Alpe Adria Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_ac` | International - AmeriCup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_asean_basketball_league` | International - ASEAN Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_asia_cup_qualification` | International - Asia Cup Qualification | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_asia_preq` | International - Asia Cup, Pre-Qualification | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_asian_games` | International - Asian Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `bal` | International - Basketball Africa League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_balkan_league` | International - Balkan League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_baltic_basketball_league` | International - Baltic Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_basketball_supercup` | International - Basketball Supercup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `bnxt` | International - BNXT League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `belgium-blb` |
| `international_champions_league_americas` | International - Champions League Americas | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `international-champions-league-americas` |
| `international_champions_league_asia_east` | International - Champions League Asia - East | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `club_friendly` | International - Club Friendly Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_commonwealth_games` | International - Commonwealth Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_czech_slovak_cup` | International - Czech-Slovak Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_estonian_latvian_league` | International - Estonian-Latvian League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_eb` | International - EuroBasket | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_eb_q` | International - EuroBasket, Qualification | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_eurochallenge` | International - Eurochallenge | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `eurocup` | International - Eurocup | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `international-eurocup` |
| `euroleague` | International - Euroleague | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `international-euroleague` |
| `international_euroleague_supercup_2026` | International - Euroleague SuperCup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_european_north_basketball_league` | International - European North Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_afrobasket` | International - FIBA AfroBasket | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_afrobasket_qualification` | International - FIBA AfroBasket, Qualification | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_afrocan` | International - Fiba Afrocan | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_americas_league` | International - FIBA Americas League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_americup_qualifiers` | International - FIBA Americup, Qualifiers | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_asia_champions_cup` | International - FIBA Asia Champions Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_asia_cup` | International - FIBA Asia Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `champions_league` | International - FIBA Champions League | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_europe_cup` | International - FIBA Europe Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `international-europe-cup` |
| `fiba_intercontinental_cup` | International - FIBA Intercontinental Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_oceania_championship` | International - FIBA Oceania Championship | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_fiba_s_american_ch_sh` | International - FIBA S. American Ch.sh. | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `intl_friendly` | International - International Friendly Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `aba` | International - Liga ABA | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_liga_aba_super_cup` | International - Liga ABA Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_liga_sudamericana` | International - Liga Sudamericana | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_olympic_games_qf` | International - Olympic Games, QF | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_olympic_tournament` | International - Olympic Tournament | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_pan_american_games` | International - Pan American Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_sea_games` | International - SEA Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_the_asian_tournament` | International - The Asian Tournament | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u17_world_cup` | International - U17 World Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u18_ec_div_a` | International - U18 EC Div. A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u18_ec_div_b` | International - U18 EC Div. B | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u18_european_challengers` | International - U18 European Challengers | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u18_fiba_americup` | International - U18 FIBA Americup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u18_fiba_asia_cup` | International - U18 FIBA Asia Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u18_next_generation_tournament` | International - U18 Next Generation Tournament | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u19_world_championship` | International - U19 World Championship | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u20_central_american_and_caribbean_games` | International - U20 Central American and Caribbean Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_u20eb_a` | International - U20 EuroBasket, Div. A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_u20eb_b` | International - U20 Eurobasket, Div. B | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u20_european_challengers` | International - U20 European Challengers | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u20_international_friendly_games` | International - U20 International Friendly Games | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_u22_torneo_interligas` | International - U22 Torneo Interligas | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_united_cup` | International - United Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `united_league` | International - United League | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_united_league_super_cup` | International - United League Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_united_youth_league` | International - United Youth League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_wasl_final_8` | International - WASL Final 8 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_wasl_gulf_league` | International - WASL Gulf League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_wasl_west_asia` | International - WASL West Asia | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `international_william_jones_cup` | International - William Jones Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_wc` | International - World Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_wc_q_africa` | International - World Cup Qualification, Africa | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_wc_q_americas` | International - World Cup Qualification, Americas | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_wc_q_asia` | International - World Cup Qualification, Asia | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `fiba_wc_q_europe` | International - World Cup Qualification, Europe | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `iran_super_league` | Iran - Super League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `ireland_super_league` | Ireland - Super League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `israel_league_cup` | Israel - League Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `israel_national_league` | Israel - National League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `israel-national-league` |
| `isl` | Israel - Super League | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `israel_supercup` | Israel - Supercup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `italy_final_eight` | Italy - Final Eight | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `lba` | Italy - Serie A | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `italy-serie-a` |
| `italy_a2` | Italy - Serie A2 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `italy-serie-a2` |
| `italy_serie_a2_lnp_cup` | Italy - Serie A2, LNP Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `italy_serb` | Italy - Serie B | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `italy_supercoppa` | Italy - Supercoppa | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `italy_supercoppa_lnp` | Italy - Supercoppa LNP | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `italy_supercoppa_lnp_serie_b` | Italy - Supercoppa LNP Serie B | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── J ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `japan_b_league_one` | Japan - B League One | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `japan-b-league` |
| `bleague` | Japan - B League Premier | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `jordan_premier` | Jordan - Premier League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── K ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `kazakhstan_champ` | Kazakhstan - Basketball Championship | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `kazakhstan_kazakhstan_cup` | Kazakhstan - Kazakhstan Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `kazakhstan_national_league` | Kazakhstan - National League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `kosovo_superleague` | Kosovo - Basketball Superleague | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `kuwait_div1` | Kuwait - Division I | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── L ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `latvia_lbl` | Latvia - LBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `latvia_nbl` | Latvia - NBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `lebanon_1st` | Lebanon - First Division | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `lebanon-first-division` |
| `lithuania_king_mindaugas_cup` | Lithuania - King Mindaugas Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `lkl` | Lithuania - LKL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `lithuania_nkl` | Lithuania - NKL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `luxembourg_total` | Luxembourg - Total League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── M ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `mali_coupe_de_mali` | Mali - Coupe de Mali | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `malta_div1` | Malta - Division 1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `malta_shield_trophy` | Malta - Shield Trophy | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `mexico_cibacopa` | Mexico - CIBACOPA | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `mexico_lnbp` | Mexico - LNBP | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `moldova_div1` | Moldova - National Division | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `mongolia_league` | Mongolia - The League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `montenegro_i_b_mckl` | Montenegro - I B MCKL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `montenegro_montenegro_cup` | Montenegro - Montenegro Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `montenegro_liga` | Montenegro - Prva A Liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `morocco_n1` | Morocco - Nationale 1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── N ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `netherlands_basketball_cup` | Netherlands - Basketball Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `netherlands_basketball_netherlands_super_cup` | Netherlands - Basketball.Netherlands.Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `netherlands_bnxt_dutch_league` | Netherlands - BNXT Dutch League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `belgium-blb` |
| `nznbl` | New Zealand - NBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `nicaragua_lsb` | Nicaragua - LSB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `nigeria_premier` | Nigeria - NBBF Premier League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `north_macedonia_super_cup` | North Macedonia - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `macedonia_superleague` | North Macedonia - Super League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `norway_blno` | Norway - BLNO | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `norway-blno` |

### ── P ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `panama_lpb` | Panama - LPB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `paraguay_lnb` | Paraguay - LNB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `peru_lnb` | Peru - LNB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `phil_mpbl` | Philippines - MPBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `philippines_pba_on_tour` | Philippines - PBA on Tour | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `pba` | Philippines - PBA, Commissioner Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `poland_1liga` | Poland - 1. Liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `poland_cup` | Poland - Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `plk` | Poland - PLK | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `poland-plk` |
| `portugal_lpb` | Portugal - LPB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `portugal_proliga` | Portugal - Proliga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `portugal_super_cup` | Portugal - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `portugal_taca` | Portugal - Taca da Liga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `portugal_taca_de_portugal` | Portugal - Taca de Portugal | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `puerto_rico_bsn` | Puerto Rico - BSN | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── Q ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `qatar_league` | Qatar - QBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── R ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `korea_kbl` | Republic of Korea - KBL | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `south-korea-kbl` |
| `republic_of_korea_kbl_cup` | Republic of Korea - KBL Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `romania_cupa_romaniei` | Romania - Cupa Romaniei | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `romania_liga_i` | Romania - Liga I | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `romania_ln` | Romania - Liga Nationala | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `romania-liga-nationala` |
| `romania_supercupa` | Romania - Supercupa | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `russia_russian_cup` | Russia - Russian Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `russia_super` | Russia - Super League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `rwanda` | Rwanda - Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── S ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `saudi_league` | Saudi Arabia - Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `senegal_n1` | Senegal - Nationale 1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `serbia_2_mls` | Serbia - 2. MLS | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `serbia-2-mls` |
| `serbia_cup` | Serbia - Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `serbia_kls` | Serbia - KLS | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `singapore_nbl` | Singapore - NBL Division 1 | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `slovakia_cup` | Slovakia - Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `slovakia_sbl` | Slovakia - Extraliga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `slovenia_1a` | Slovenia - 1. A SKL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `slovenia-1-a-skl` |
| `slovenia_pokal` | Slovenia - Pokal | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `slovenia_superpokal` | Slovenia - Superpokal | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `safrica_bnl` | South Africa - BNL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `spain_copa_del_rey_2026` | Spain - Copa del Rey | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `acb` | Spain - Liga ACB | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `spain-liga-acb` |
| `spain_primera` | Spain - Primera FEB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `spain-leb-oro` |
| `spain_segunda` | Spain - Segunda FEB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `spain_supercopa` | Spain - Supercopa | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `sweden_sbl` | Sweden - SBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `sweden-ligan` |
| `sweden_superettan` | Sweden - Superettan | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `switzerland_nlb` | Switzerland - NLB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `swiss_sbl` | Switzerland - SB League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `switzerland_swiss_cup` | Switzerland - Swiss Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── T ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `thailand_tbl` | Thailand - TBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `tunisia_champ` | Tunisia - Pro A | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `turkiye_federation_cup` | Turkiye - Federation Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `turkiye_super_cup` | Turkiye - Super Cup | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `turkey_bsl` | Turkiye - Super Lig | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `turkey-tbcaa-turkey-basketball-super-lig` |
| `turkey_tb2l` | Turkiye - TB2L | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `turkey_tbl` | Turkiye - TBL | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `turkiye_turkiye_kupasi` | Turkiye - Türkiye Kupasi | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── U ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `ukraine_acbu_superleague` | Ukraine - ACBU Superleague | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `ukraine_fbu_superleague` | Ukraine - FBU Superleague | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `ukraine_superleague` | Ukraine - Superleague | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `uae_national_league` | United Arab Emirates - National Basketball League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `uruguay_liga_de_ascenso` | Uruguay - Liga de Ascenso | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `uruguay_lub` | Uruguay - LUB | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `uruguay-lub` |
| `usa_college_basketball_crown` | USA - College Basketball Crown | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `usa_college_basketball_invitational` | USA - College Basketball Invitational | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `usa_college_insider_tournament` | USA - College Insider Tournament | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `usa_national_invitation_tournament` | USA - National Invitation Tournament | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `nba` | USA - NBA | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `usa-nba` |
| `usa_nba_cup_2026` | USA - NBA Cup | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `usa-t91d7-nba-in-season-tournament` |
| `nba_gl` | USA - NBA G League | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `usa_nba_g_league_tip_off_tournament` | USA - NBA G League Tip-Off Tournament | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `usa_nba_preseason` | USA - NBA Preseason | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `nba_summer` | USA - NBA Summer League | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `usa_ncaa_division_i_national_championship` | USA - NCAA Division I, National Championship | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `usa_ncaa_division_i_national_championship_women` | USA - NCAA Division I, National Championship Women | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `usa-t6b95-ncaa-division-i-national-championship-women` |
| `usa_ncaa_division_iii_national_championship` | USA - NCAA Division III National Championship | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `ncaaw` | USA - NCAA Women, Regular Season | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `ncaa` | USA - NCAA, Regular Season | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB | `usa-ncaa` |
| `usa_the_basketball_classic` | USA - The Basketball Classic | 2 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP | `—` |
| `wnba` | USA - WNBA | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP · Q1–Q4* | `usa-wnba` |
| `usa_wnba_commissioners_cup` | USA - WNBA Commissioner’s Cup | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP · Q1–Q4* | `—` |
| `wnba_pre` | USA - WNBA Preseason | 4 periods | VERIFIED | FT · H1 · H2 · TeamA · TeamB · HCP · Q1–Q4* | `—` |
| `uzbekistan_super` | Uzbekistan - Super League | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── V ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `venezuela_sl` | Venezuela - SuperLiga | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |
| `vietnam_vba` | Vietnam - VBA | 4 periods | FIBA | FT · H1 · H2 · TeamA · TeamB · H1-TeamA · H1-TeamB · HCP · Q1–Q4* | `—` |

### ── Other ──────────────────

| Engine key | Label | Format | Basis | Auto-fill fields | Cloudbet competition |
|---|---|---|---|---|---|
| `unknown` | Other / Mixed League | unknown | UNKNOWN | FT · TeamA · TeamB · HCP | `—` |

## Cloudbet competitions with no engine league key

Live on Cloudbet with open odds but not selectable in the engine (women's competitions other than WNBA/NCAA-W, development/lower divisions). Lines for these cannot be picked up until keys are added:

- `argentina-tbd67-argentina-ldd`
- `australia-t6c95-nbl1-women-south`
- `brazil-t73f6-u20-campeonato-paulista`
- `brazil-t853f-paulista-women`
- `czech-republic-zbl`
- `israel-t8db9-wbl-women`
- `italy-a1-women`
- `japan-t8882-w-league`
- `lithuania-ta19e-moteru-lyga-division-a-women`
- `portugal-campeonato-nacional-2-divisao`
- `puerto-rico-t73ca-bsnf-women`
- `switzerland-t738b-sb-league-women`
- `turkey-super-lig-women`

## Coverage caveats

- Cloudbet column reflects competitions with live events inside the probe's 4-UTC-day window (now−1d … now+2d). A `—` means no live event in that window, not proof of absence from Cloudbet; seasonal competitions appear when their season starts.
- BNXT: Cloudbet runs one combined `belgium-blb` competition; the engine's three BNXT entries (`belgium_top`, `bnxt`, `netherlands_bnxt_dutch_league`) all resolve to it.
- Name drift handled by the mapping: England SLB ↔ Cloudbet `BBL`; Spain Primera FEB ↔ Cloudbet `LEB Oro`; France LNB Elite 2 ↔ Cloudbet `Pro B`; Greece Basketball League ↔ Cloudbet `A1`; NCAA-W tournament ↔ Cloudbet's dedicated NCAA Women's Division I Tournament comp.
- NCAA men (`ncaa`) is additionally gated by `bbSportyFieldAllowedForLeague`: handicap and all quarter markets stay NO PLAY/manual even though the UI boxes exist.
- `unknown` (Other / Mixed League) fails closed: no verified period format, so all period markets are NO PLAY and only FT/team totals/handicap auto-fill.

