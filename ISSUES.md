# TheBetCeo Basketball — Issues & Fetch Status Tracker

Last updated: 2026-12-03 (after commit `9b4d050`; fetching-pipeline fixes on `vibe/fix-fetching-pipeline-59c7a6`)
Scope: full engine audit of fetching, H2H pipeline, provider routing, and input completeness.

Status legend: 🔴 OPEN (unfixed) · 🟡 BY DESIGN (works as coded, flagged) · ✅ FIXED (commit referenced)

---

## 1. Open issues

### 🔴 ISS-01 — H2H qualification veto fires even when meetings "passed" (H2H_SUPPORT_FAIL)
- Symptom: markets vetoed with `H2H_SUPPORT_FAIL — 4 verified same-market meeting(s) do not meet the support threshold (0/4 support; 3 needed)` (e.g. Miami Heat vs Washington Wizards, FT 230.5).
- Cause: the engine requires `requiredHits = min(max(decided − 1, 2), 3)` supporting meetings, and the same H2H series that was divergence-penalized during prediction is still treated as authoritative for the veto. A series can be divergence-penalized (distrusted for the pick) and then also fail support (vetoing the pick) — a catch-22.
- Also: the veto message does not include the pick direction or per-meeting totals, so it is hard to verify which meetings failed and why.
- Impact: ft / team_a / team_b / lq markets go NO PLAY despite inputs being complete.
- Not yet fixed (analysis delivered; fix not yet requested). Options: soften/skip veto when the series was divergence-penalized, and print direction + per-meeting values in the reason.

### 🔴 ISS-02 — 48 UI leagues have NO auto-fetch route (manual entry only)
Verified by cross-checking all 306 `<option>` league keys against `US_ESPN_LEAGUES` and `SR_LEAGUES`. These 47 (+ placeholders) resolve to no provider schedule/summary feed, so auto-fetch cannot load anything for them — every input must be entered manually:

```
albania_national_championship, albania_superliga, angola_league, armenia_a_league,
azerbaijan_abl, bahrain_premier, cuba_lsb, ecuador_basquetpro, egypt_premier,
el_salvador_lnb_tercera, georgia_georgia_league_u22, guatemala_national, hongkong_a1,
iceland_1st, india_inbl, bal, fiba_asia_preq,
international_fiba_afrobasket_qualification, international_olympic_games_qf,
international_u20_international_friendly_games, international_united_youth_league,
ireland_super_league, italy_supercoppa_lnp_serie_b, kosovo_superleague, kuwait_div1,
luxembourg_total, mali_coupe_de_mali, malta_div1, malta_shield_trophy, mexico_cibacopa,
moldova_div1, mongolia_league, morocco_n1, nicaragua_lsb, nigeria_premier, panama_lpb,
peru_lnb, romania_liga_i, russia_russian_cup, rwanda, saudi_league, senegal_n1,
singapore_nbl, slovenia_1a, uae_national_league, uzbekistan_super
```
(`' + i + '` and `unknown` are build/dynamic placeholders, not real leagues; `intl_friendly` / `club_friendly` are intentionally fetch-free.)

### 🔴 ISS-03 — Sportradar season IDs go stale for season-named cup competitions
- Competitions whose `sids` point at a specific season (e.g. `germany_bbl_pokal_26_27`, `spain_copa_del_rey_2026`, `international_euroleague_supercup_2026`) 404 once that season's feed is retired. Those schedules then can't fetch at all until the season id is updated in `SR_LEAGUES`.
- Since `f69302e` a single definitive 404 no longer vetoes ALL markets (`h2hIncomplete` no longer set by 4xx), but the affected rows still won't load.

### 🟡 ISS-04 — Regulation-only scoring ("losing points" on complete box scores)
- The engine sums regulation quarters only (`_regSumM`); overtime points are stripped consistently everywhere.
- Verified with a complete box (112 = 29+28+26+29, 99 = 27+20+26+26): the totals pass all gates intact — nothing is being lost; OT removal is deliberate so every market is regulation-comparable.
- Any change here would alter prediction math — requires an explicit decision before touching.

### 🟡 ISS-05 — Last-5 form inputs require fully aligned games
- A game only enters the form (FT/1H/4Q) series when FT + 1H + all 4 quarters come from the same game record. Games missing any piece drop out of the last-5 window and shrink the form input.
- Deliberate anti-mixing design; flagged, untouched.

### 🟡 ISS-06 — EuroLeague politeness window is at its most aggressive setting
- The incrowd background boxscore pump now runs at 650 ms/request (`680fcf2`), down from 6.5 s. If incrowd starts returning HTTP 429s, this knob is the first thing to loosen (queue already backs off failed games for 30 min).

### ✅ ISS-07 — Fixture gate removed every fixture that SportyBet did not verify (league-wide empty dropdowns)
- `bbVerifyFixtureList` ran for every non-Euro league (ESPN + all Sportradar + KBL) and dropped any fixture that was not confirmed on SportyBet, including all fixtures when SportyBet was unreachable/rate-limited. Leagues SportyBet does not cover (most of the 255 Sportradar leagues) always ended at "No upcoming matches".
- Fixed: unverified fixtures are now kept (marked `sportyVerified="0"` with a reason in `dataset.verificationNote`); only locally-invalid fixtures are dropped. Verified fixtures are listed first and the placeholder notes how many are unverified.

### ✅ ISS-08 — Prediction-history wipe on as-of filter error (schedule + H2H)
- `fetchScheduleCore` and `fetchH2HCore` had `catch { unique = []; }` / `catch { refs = []; }` around the as-of cutoff block: any error there discarded the entire history sample (all last-5 inputs / all H2H meetings) instead of falling back to the unfiltered set.
- Fixed: schedule falls back to the full ref list; H2H keeps its candidates and logs the error.

### ✅ ISS-09 — EuroLeague stats builder returned nothing when no prediction cutoff could be resolved
- `buildEuroleagueTeamStats` only filled `unique` inside `if (Number.isFinite(cutoffMs))`, so a missing fixture kickoff (no as-of) produced an empty pool and `null` stats → "No recent games found" → zero inputs. The ESPN path treats a missing as-of as "no filter".
- Fixed: when no cutoff resolves, the played-games pool (minus the excluded fixture) is used, mirroring the ESPN behaviour.

### ✅ ISS-10 — Venue metadata was never populated, so the home-court/venue adjustment could never activate
- No fixture loader wrote `dataset.venue`/`venueId`/`neutralSite`, so `getCurrentFixtureMeta()` always returned null venue fields and `bbHomeCourtSideAdjustment` always failed closed with `venue_or_neutral_status_unverified_fail_closed`.
- Fixed (ESPN fixtures): `loadFixturesESPN` now writes venue id/name/city/state/country from `competitions[0].venue` and `neutralSite` from `competitions[0].neutralSite` (default `false` for normal home/away games). Sportradar/incrowd fixtures still fail closed until their feeds expose venue identity.

---

## 2. Fixed this session

| # | Issue | Root cause | Fix | Commit |
|---|-------|-----------|-----|--------|
| 1 | 2H auto-fill: "4 required series need manual entry" + slow retry pass every fetch | Commit `62fcab8` added a strict seasonId match in `bbPrefillSecondHalfInputs`, but ESPN ledger rows from `_mapSummaryToLedgerRow` never set `seasonId`, so every row was filtered out (same broken gate in `bbRecentSecondHalfSeries`) | Carry `seasonId`/`seasonType` on ESPN ledger rows; relax both season gates to fall through when either side has no seasonId; SW precache unblocked after `bb-fetch.js` inlining (`APP_SCRIPTS = []`) | `c4ddac7` |
| 2 | EuroLeague (incrowd) took ~1 min and never loaded 100% | Dead old-season feeds retried for ~75 s and blocked the load; any failed season flagged `h2hIncomplete` → every market NO PLAY; market lines wiped on same-fixture re-fetch; background boxscores never rebuilt inputs | Fail-fast + 12 s deadline on old seasons; `h2hIncomplete` scoped to gate-relevant seasons (≥2023); debounced background input refresh; `__bbMarketLineKey` preserves market lines | `bc95886` |
| 3 | H2H not fetching 100% completely | One definitive HTTP 404 on a schedule/summary feed flagged `bbIncomplete` → `H2H_PROVIDER_INCOMPLETE` NO PLAY on all markets; FT-only meetings (no valid regulation linescore) were dropped even when official status confirmed regulation | Definitive 4xx errors no longer count against H2H health; FT-only meetings kept when official status confirms regulation (period = regulation, no OT) | `f69302e` |
| 4 | Fetching/loading slow (~x10 requested) | ESPN history summaries fetched 5 per sequential round; euro boxscore pump idled 6.5 s between requests | ESPN summaries fetch in batches of 40; euro politeness 6.5 s → 0.65 s; both teams' schedules, rosters+injuries, H2H 20 summaries, euro season feeds, and fixtures already run in parallel (verified, no change needed) | `680fcf2` |
| 5 | Stray letters "H" and "X" rendered at the top of the header | Two stray text lines sat in `index.html` **before** `<!DOCTYPE html>`; browsers hoist stray text above the page, so they rendered as "HX" over the header | Removed the two lines; file now starts exactly at `<!DOCTYPE html>` | `f919833` |

---

## 3. Provider routing — audited, verified clean (no changes needed)

- **NBA / WNBA / NCAA / G-League / Summer League (+ preseasons)**: strictly ESPN via `bbResolveHistoryProvider` — `US_ESPN_LEAGUES` is checked **first**, before any `SR_LEAGUES` lookup. All call sites verified (fetch entry, fixtures, live polling, event tracker, competition lookup, generic-SR-fallback check explicitly excludes ESPN leagues). `SR_LEAGUES["nba"]` is only a reverse-lookup map (regulation-period inference, UT-owner maps), never a fetch route for NBA.
- **All other leagues**: Sportradar.
- **SofaScore**: zero fetch calls — `SOFA_API_BASE` only builds "open in browser" link hrefs. Nothing auto-fetches from sofascore.com.
- **EuroLeague / EuroCup (incrowd)**: use only `feeds.incrowdsports.com` (`provider/euroleague-feeds/v2`); no cross-provider fallback.

## 4. League inventory

- 306 league options in the UI.
- 8 routed to **ESPN** (`nba`, `usa_nba_preseason`, `wnba`, `wnba_pre`, `ncaa`, `ncaaw`, `nba_gl`, `nba_summer`).
- 255 routed to **Sportradar** (`SR_LEAGUES`).
- 2 routed to **incrowd** (`euroleague`, `eurocup`).
- 2 friendlies (`intl_friendly`, `club_friendly`) — intentionally manual.
- 47 real leagues with **no fetch route** (see ISS-02) + 2 dynamic placeholders.

## 5. Watchlist / re-audit triggers

- incrowd HTTP 429s → loosen `bbEuroScheduleHistoryBoxscores` politeness from 650 ms (ISS-06).
- Any cup competition 404ing at season rollover → update its `sids` in `SR_LEAGUES` (ISS-03).
- Repeated `H2H_SUPPORT_FAIL` vetoes on complete inputs → revisit ISS-01 veto policy.
- Form inputs coming up short on real games → check alignment drop-outs (ISS-05) before assuming a fetch bug.
