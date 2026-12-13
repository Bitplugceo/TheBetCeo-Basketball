# Fetching Pipeline — Critical Audit Prompt

Copy everything below the line into a model you want to audit the fetching pipeline. It is written so the auditor can verify every claim against the actual code (`index.html` + `new-worker.js` in `Bitplugceo/TheBetCeo-Basketball`) instead of trusting the description.

---

You are a senior data-pipeline auditor. Your job is to critically audit the fetching pipeline of a basketball prediction PWA and find real errors — logic bugs, silent fallbacks, race conditions, stale-cache hazards, season-boundary mistakes, wrong data reaching the model. Do NOT praise the design. Assume there are errors and hunt for them. Every finding must cite the function name and the exact code evidence.

## What the system is

A static PWA (GitHub Pages) with all logic in one file: `index.html`. A Cloudflare Worker (`new-worker.js`, name `thebetceo-engine`) serves as CORS proxy/cache (`proxyFetch` → `_bbRdProxyFetchNet`), sync backend (`/cloud-sync`, `/cloud-sync/v3/*`, `/hist-sync/v1/*`), and R2 store (`thebetceobrain`). A git-hooked workflow auto-deploys the Worker on every push to `main` touching `new-worker.js`.

You may read the code at https://github.com/Bitplugceo/TheBetCeo-Basketball (files: `index.html` ~4.5 MB with 44 inline scripts, `new-worker.js`, `tests/*.js`). Where you cannot verify a claim, say so explicitly instead of assuming.

## The fetching pipeline, as built (verify each claim)

### 1. Team resolution (entry: `fetchESPNCore`)
- Team IDs resolve in priority order: `selectedTeamIds` → local catalog `lookupTeamId(name, league)` → remote `searchTeamFromAPI(espnBase, name, league)`. Each candidate must pass `validateTeamId(id, league)`.
- Fail-closed rules: both names required (no `"undefined"`), league must have an ESPN slug via `getEspnLeagueSlug` (otherwise manual-entry only), Team A ≠ Team B.
- Concurrency guard: every fetch bumps `window.__espnCoreFetchGen`; a stale generation, an aborted `window.__abortSignal`, a changed `leagueSelect`/team-name input, or changed selected IDs invalidates all in-flight writes (`_espnFetchStillValid`).

### 2. Fixture (event) resolution (`resolveAutoFetchEventMeta`)
- ESPN scoreboards for local dates −1, 0, +1 via `Promise.allSettled` (failed days tolerated).
- An event qualifies only if BOTH resolved team IDs appear among its competitors.
- Candidate ranking: state rank (pre=0, in=1, post=2) then proximity of start time to the fixture tipoff (`fixtureMeta.startTime/tipoff/...`, fallback `Date.now()`).
- Captured meta includes `eventId`, `eventDate`, home/away IDs, `seasonId`, coerced `seasonType`, and the competition identity string.

### 3. Competition identity (the "same competitions" rule)
- ESPN identity string: `bbEspnCompetitionIdentity(ev, comp, leagueKey, meta)` → `espn:<slug>:competition:<tournament|no-tournament>:stage:<seasonType|unknown>`.
- Provider row identity: `competitionId` may come as `r.competitionId/competitionID/competition_id/tournamentId/uniqueTournamentId`; Sportradar rows use `sportradar:ut:<ut>`; Euroleague/Incrowd rows use `feed:incrowd-euro:E|U` with required `feedScopeVerified === true`, matching `feedScopeProvider`, `feedScopeKey`, `feedCompetitionCode`, and season code pattern `^<code>\d{4}$`; KBL rows use `kbl:domestic-regular` with `feedScopeVerified`, namespace `kbl|korea_kbl`, category in {R,P,PO,PS}.
- Row-in-pool rule `bbQxSameComp(row, current)`: for object cursors the row's competitionId must equal the current one exactly, and coerced season types must match when both present. For scalar cursors: row `sty` required and numerically equal. Missing id on either side fails.
- Records must pass `bbQxRegOnlyRecord` (regular-shape check): regulation period count must be 2 or 4 (from record, else inferred from `getLeagueRegulationPeriods`, else derived from hp/ap array shapes); per-period arrays must be complete, non-negative integers; regulation sums > 0; OT is separated via `fh/fa (hr/ar)` finals with `gap = final − regulation ≥ 0`; extra-period rows only trusted when both sides have equal-length arrays beyond the regulation count.

### 4. Strict L10 window (the "last 10" rule) — `bbStrictL10FromProviderRows` → `bbStrictL10Window`
- Pool = rows with a non-empty `eventId` and finite `ts`, deduped by eventId, sorted newest first.
- Season targeting priority: fixture meta `seasonId` if it exists in the provider season set (`resolution: "fixture_meta_season_id"`), else the seasonId of the newest row (`"provider_active_season"` / `"provider_active_season_fixture_id_not_in_provider_space"`), else unknown.
- The strict window is CURRENT SEASON ONLY: if ≥10 current-season games exist, take the newest 10 (`status: "CURRENT_SEASON_ONLY"`). The window is NEVER backfilled with previous-season games. Fewer than 10 → `CURRENT_SEASON_INCOMPLETE` / `NO_CURRENT_SEASON_GAMES`, no substitute.
- `bbPersistProviderL10Window` then requires, for the whole window: FT verified on all 10 (`regulationVerified`), 1H/2H integers on all 10, and Q1–Q4 four-quarter arrays summing exactly to regulation totals on all 10 for 4-period leagues. Unknown regulation format fails closed. Newer incomplete games are kept, never swapped for older complete ones. Any gap aborts persistence (`BBLast10` store write + read-back via `bbPersistL10WindowESPN`).

### 5. Model-input completeness gate — `bbApplyL10CompletenessGate`
- Two independent layers: (a) UI comma-list counts — exactly 10 finite values per required field (`FTScored/FTAllowed/1HScored/1HAllowed/2HScored/2HAllowed`, plus Q1–Q4 when the league is 4-period; field presence/visibility never decides, the league's period format does; unknown format fails closed); (b) provider-verified state `window.__bbL10Verified` — per-team 10 unique canonical game IDs, exact competition identity, exact eligible season, successful store read-back, age ≤ 24 h (stale → "re-run Fetch Stats").

### 6. Recent-form blending
- `bbLastWindowMode(league, market)`: `last10_recency_blend` when `bbRecencyBlendLambdaFor(league, market) > 0`, else `last10_equal_per_game`. `bbCombineRecentWindows(clean, weights, league, market)` uses explicit weights if provided, else recency-lambda weighting over a 10-game window. Additional windows: L5 rows (`h2GameRows5`, `q1GameRows5`…), L20 slices (`h1Scored.slice(0, 20)`), and `inputIntegrity` requires overall/half alignment (same length across scored/allowed/rows, ≥5 games).

### 7. H2H — `bbFetchH2HWithRetry` / `fetchH2HCore` / `fetchNcaaH2H`
- Constants: `BB_H2H_WINDOW = 10`, `BB_H2H_MIN_MEETINGS = 2`, `BB_H2H_SUPPORT_SHARE = 0.6`, `BB_H2H_TIME_DECAY_HALF_LIFE_DAYS = 730`, `BB_H2H_FROM_ISO = "2024-01-01"`.
- Up to 3 attempts; success = clean array with ≥5 games; between attempts the H2H caches are purged (`bbPurgeH2HCaches`) and backoff is 500 ms × attempt; failed attempts yield an array flagged `bbIncomplete` (non-enumerable) and an engine error note ("H2H incomplete after retries: got N game(s)"). Aborts return immediately.

### 8. Transport, caching, and TTLs — `proxyFetch` / `_bbRdProxyFetchNet`
- In-memory URL-keyed cache with per-shape TTLs: injuries 3 min; ESPN scoreboard & summary, Incrowd/Euroleague games, KBL today/detail 10 s; KBL text-cast 8 s; team schedule 60 s; everything else 15 min. Cache evicted when stale; separate eviction cap.
- Direct-fetch classification by host regex (DirectESPN / DirectEuroleague / DirectEurocup / DirectKBL); non-ESPN providers still go through the Worker proxy path.
- Blocked URL patterns: any URL containing `/undefined` or `/null/` throws instead of fetching. Default timeout 12 s.
- Other TTLs: `BB_SCHED_CACHE_TTL_MS` 60 s, `BB_STATS_WARM_TTL_MS` 10 min, `BB_LIVE_SNAPSHOT_TTL_MS` 14 days, NCAA schedule cache a plain object on `window`.

### 9. Where fetched data lands
- Picks capture their input windows AT CREATION (`bbArchiveCaptureWindowIdentities`); mismatched team IDs or missing windows mark the pick `reproducible: false`. Each pick stores full resolved per-league/per-market parameters, not just a 32-bit hash.
- Tracking/settlement matches picks to competitions via `bbCompetitionMatchesTrackedPick` (league key must match; tracked competition identity must match; home/away ID pair direct or reversed; else strict name match both sides exclusively; else loose name match — all fail-closed).
- Gates: 120 settled games per league/market (`BB_AL_MIN_THRESHOLD_EVENTS`), ≥12 new settled to refit (`BB_AL_MIN_NEW_SETTLED`); `bbALSettledGateIndex` counts every settled game (ledger + tracker union, deduped), not only provenance-perfect ones.

## What to audit (hunt here first)

1. **Season boundaries**: is "current season only" correct at every call site? What happens on season rollover day, or when the fixture's seasonId is absent from the provider set? Is the newest-row-season fallback ever wrong (preseason, Summer League, playoffs)?
2. **Same-competition rule**: can a row with `competitionId == null` slip through `bbQxSameComp`? Can ESPN rows (identity string) and provider rows (numeric id) disagree about the same competition? Is "no-tournament" too loose or too strict?
3. **OT integrity**: verify the `final = regulation + extra, gap ≥ 0` invariant end-to-end. Can OT points pollute regulation totals or quarter arrays?
4. **Window off-by-ones and dedup**: L10 vs L5 vs L20 slices — same eventId counted twice? tie-breaking on equal `ts` deterministic?
5. **Fail-open/fail-closed audit**: find every place the pipeline falls back silently (catch blocks, `.catch(() => null)`, default values) and decide whether it should fail closed.
6. **Cache staleness**: which TTLs can serve wrong data after a live event (scoreboard 10 s vs schedule 60 s vs default 15 min)? Does cache eviction bound memory? Is the 14-day live-snapshot TTL ever read for anything time-sensitive?
7. **Race conditions**: the generation guard — can a second fetch still write while the first is awaiting? `Promise.allSettled` partial failure handling.
8. **H2H math**: support share 0.6, decay 730 days, min 2 meetings, 2024-01-01 cutoff — verify the blending actually implements these and rejects short/old samples; check the ≥5-games retry threshold against `BB_H2H_MIN_MEETINGS`.
9. **Provider drift**: ESPN payload shape assumptions (`events[].competitions[0]`, `season.type`), Incrowd `feedScope*` flags, KBL category enum — where would a provider change silently yield an empty pool instead of an error?
10. **Team matching**: strict vs loose name matching — any false positives (e.g., "Lakers" vs "Lakers LA", women's vs men's teams) or false negatives? ID-first rule correct when IDs disagree with names?
11. **Timezones**: `getLocalDateKey(-1/0/+1)` vs ESPN's UTC dates vs fixture tipoff parsing — any ±1-day fixture mismatch?
12. **Settlement edge**: `BB_SETTLE_MIN_FT_TOTAL = 45`, 48 h postpone-void, period-format mismatch between pick-time and settle-time league config.

## Rules for your output

- Severity-rank every finding: CRITICAL (wrong data reaches the model or a pick), HIGH (silent degradation), MEDIUM (fragility), LOW (hygiene).
- For each finding: function/file, exact code quote (short), why it is wrong, concrete failure scenario, and a minimal fix.
- Verify claims against the repo before asserting them; if you cannot verify, mark it UNVERIFIED and say what to check.
- If you find a claim in my description above that does not match the code, report that mismatch as a finding too.
- Do not propose redesigns; find the errors in the pipeline as it is.
- End with: (a) the 5 findings that most affect prediction accuracy, (b) a list of checks that currently PASS, (c) any test in `tests/` (e.g. `run-last20-tests.js`, `run-strict-l20-tests.js`, `run-l20-core-tests.js`, `run-espn-season-verification-tests.js`, `run-closeout-tests.js`, `run-partd-tests.js`) that should be extended for the errors you found, with the exact new assertion.
