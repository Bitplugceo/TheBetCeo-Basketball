# Fetching Pipeline — Critical Audit Prompt (self-contained, file-attached)

Give the auditor model exactly two files: `index.html` (the entire client, ~4.5 MB, 44 inline scripts) and `new-worker.js` (the Cloudflare Worker). No repository access is needed or assumed. Copy everything below the line into that model along with the two files.

---

You are a senior data-pipeline auditor. Attached to this message are the two complete source files of a basketball prediction PWA:

1. **`index.html`** — the entire client application (all logic lives in 44 inline scripts inside this single file). This contains the fetching pipeline you are auditing.
2. **`new-worker.js`** — the Cloudflare Worker (`thebetceo-engine`) that acts as CORS proxy + in-flight cache (`proxyFetch` → `_bbRdProxyFetchNet` routes through it), sync backend (`/cloud-sync`, `/cloud-sync/v3/*`, `/hist-sync/v1/*`), and R2 store (`thebetceobrain`).

These are the ONLY inputs you have. Do not assume anything outside these files. Do not try to fetch the web. Where a claim in this brief cannot be verified against the attached code, mark it UNVERIFIED and say what to check.

Your job is to critically audit the fetching pipeline and find REAL errors: logic bugs, silent fallbacks, race conditions, stale-cache hazards, season-boundary mistakes, timezone bugs, and any path where wrong data can reach the prediction model. Do NOT praise the design. Assume errors exist and hunt for them. Every finding must cite the function name, the script block index or line area, and a short exact code quote.

## Architecture in one paragraph

A static PWA (GitHub Pages) runs entirely client-side from `index.html`. It predicts basketball game outcomes from per-team recent-form windows (L10 strict), halves, quarters, head-to-head history, and league-format metadata, for many leagues: NBA, WNBA family, NCAA (men's and women's), G-League, Euroleague/Eurocup (Incrowd feeds), KBL (Korean league), Sportradar-covered leagues, and others. The Cloudflare Worker proxies third-party API calls (ESPN `site.api.espn.com`, Incrowd `feeds.incrowdsports.com`, Euroleague `api-live.euroleague.net`, KBL `api.kbl.or.kr`, Sportradar) and persists tracker/archive data in R2. The same `index.html` also maintains a tracker (tracked picks, settlements, ledger), a gate system (minimum settled-sample sizes before a league/market model is allowed), and an archive with immutable records.

## The fetching pipeline, as built (verify every claim against the attached files)

### 1. Team resolution (entry: `fetchESPNCore` in `index.html`)
- Team IDs resolve in priority order: `selectedTeamIds` → local catalog `lookupTeamId(name, league)` → remote `searchTeamFromAPI(espnBase, name, league)`. Each candidate must pass `validateTeamId(id, league)`.
- Fail-closed rules: both team names required (no `"undefined"` strings), the league must have an ESPN slug via `getEspnLeagueSlug` (otherwise manual-entry only), and Team A ≠ Team B.
- Concurrency guard: every core fetch bumps `window.__espnCoreFetchGen`; a stale generation, an aborted `window.__abortSignal`, a changed `leagueSelect`/team-name input, or changed selected team IDs invalidates all in-flight writes (`_espnFetchStillValid` closure).

### 2. Fixture (event) resolution (`resolveAutoFetchEventMeta`)
- ESPN scoreboards for local dates −1, 0, +1 via `Promise.allSettled` (a failed day is tolerated, not fatal).
- An event qualifies only if BOTH resolved team IDs appear among its competitors.
- Candidate ranking: state rank (pre=0, in=1, post=2), then proximity of start time to the fixture tipoff (`fixtureMeta.startTime/tipoff/gameDateTime/commenceTime/eventDate/predictionDate`, fallback `Date.now()`).
- Captured meta includes `eventId`, `eventDate`, home/away IDs, `seasonId`, coerced `seasonType`, and the competition identity string.

### 3. Competition identity — the "same competitions" rule
- ESPN identity string: `bbEspnCompetitionIdentity(ev, comp, leagueKey, meta)` → `espn:<slug>:competition:<tournament|no-tournament>:stage:<seasonType|unknown>`.
- Provider row identity: `competitionId` may come as `r.competitionId / competitionID / competition_id / tournamentId / uniqueTournamentId`; Sportradar rows use `sportradar:ut:<ut>`; Euroleague/Incrowd rows use `feed:incrowd-euro:E|U` and REQUIRE `feedScopeVerified === true` plus matching `feedScopeProvider`, `feedScopeKey`, `feedCompetitionCode`, and a season code matching `^<code>\d{4}$`; KBL rows use `kbl:domestic-regular` with `feedScopeVerified`, namespace `kbl|korea_kbl`, and season category in {R, P, PO, PS}.
- Row-in-pool rule `bbQxSameComp(row, current)`: for object cursors, the row's competitionId must equal the current one exactly, and coerced season types must match when both are present. For scalar cursors, the row must have `sty` and it must equal the cursor numerically. A missing id on either side fails.
- Records must pass `bbQxRegOnlyRecord` (regular-shape check): regulation period count must be 2 or 4 (from the record, else inferred from `getLeagueRegulationPeriods(league)`, else derived from the hp/ap array shapes); per-period arrays must be complete non-negative integers; regulation sums must be > 0; overtime is separated via finals `fh/fa` (or `hr/ar`) with invariant `final − regulationSum ≥ 0`; extra-period rows are trusted only when both sides have equal-length arrays beyond the regulation count.

### 4. Strict L10 window — the "last 10" rule (`bbStrictL10FromProviderRows` → `bbStrictL10Window`)
- Pool = rows with a non-empty `eventId` and finite `ts`, deduped by eventId, sorted newest first.
- Season targeting priority: the fixture meta `seasonId` if it exists in the provider season set (`resolution: "fixture_meta_season_id"`), else the seasonId of the newest row (`"provider_active_season"` or `"provider_active_season_fixture_id_not_in_provider_space"`), else unknown.
- The strict window is CURRENT SEASON ONLY: if ≥ 10 current-season games exist, take the newest 10 (`status: "CURRENT_SEASON_ONLY"`). The window is NEVER backfilled with previous-season games. With fewer than 10, status becomes `CURRENT_SEASON_INCOMPLETE` or `NO_CURRENT_SEASON_GAMES` and no substitute is offered.
- `bbPersistProviderL10Window` then requires, for the WHOLE window: FT verified on all 10 (`regulationVerified === true`), integer 1H/2H on all 10, and — for 4-period leagues — Q1–Q4 arrays on all 10 that sum EXACTLY to the regulation totals. An unknown regulation period format fails closed. A newer incomplete game is kept in place, never swapped for an older complete one. Any gap aborts persistence (`BBLast10` store write + read-back via `bbPersistL10WindowESPN`).

### 5. Model-input completeness gate — `bbApplyL10CompletenessGate`
- Two independent layers: (a) UI comma-list counts — exactly 10 finite values per required field (`FTScored/FTAllowed/1HScored/1HAllowed/2HScored/2HAllowed`, plus Q1–Q4 when the league is 4-period). Field presence/visibility never decides this; the league's regulation period format does, and an unknown format fails closed. (b) Provider-verified state `window.__bbL10Verified` — per team: 10 unique canonical game IDs, exact competition identity, exact eligible season, a successful store read-back, and age ≤ 24 h (older → "re-run Fetch Stats").

### 6. Recent-form blending
- `bbLastWindowMode(league, market)`: `last10_recency_blend` when `bbRecencyBlendLambdaFor(league, market) > 0`, else `last10_equal_per_game`.
- `bbCombineRecentWindows(clean, weights, league, market)`: explicit weights if provided, else recency-lambda weighting over a 10-game window.
- Additional windows: L5 rows (`h2GameRows5`, `q1GameRows5`…), L20 slices (`h1Scored.slice(0, 20)`), and an `inputIntegrity` object requiring overall/half alignment (equal lengths across scored/allowed/game-rows, ≥ 5 games).

### 7. Head-to-head — `bbFetchH2HWithRetry` / `fetchH2HCore` / `fetchNcaaH2H`
- Constants: `BB_H2H_WINDOW = 10`, `BB_H2H_MIN_MEETINGS = 2`, `BB_H2H_SUPPORT_SHARE = 0.6`, `BB_H2H_TIME_DECAY_HALF_LIFE_DAYS = 730`, `BB_H2H_FROM_ISO = "2024-01-01"`.
- Up to 3 attempts; success = clean array with ≥ 5 games. Between attempts the H2H caches are purged (`bbPurgeH2HCaches`) and backoff is 500 ms × attempt. Failed attempts yield an array flagged `bbIncomplete` (non-enumerable property) and an engine error note ("H2H incomplete after retries: got N game(s)"). Abort signals return immediately.

### 8. Transport, caching, TTLs — `proxyFetch` / `_bbRdProxyFetchNet`
- In-memory URL-keyed cache with per-shape TTLs: injuries 3 min; ESPN scoreboard & summary, Incrowd/Euroleague games, KBL today/detail 10 s; KBL text-cast 8 s; team schedules 60 s; everything else 15 min. Stale entries are deleted; there is a separate eviction cap.
- Direct-fetch classification by host regex (DirectESPN / DirectEuroleague / DirectEurocup / DirectKBL); non-ESPN providers still route through the Worker proxy path.
- Blocked URL patterns: any URL containing `/undefined` or `/null/` throws instead of fetching. Default timeout 12 s.
- Other TTLs: `BB_SCHED_CACHE_TTL_MS` = 60 s, `BB_STATS_WARM_TTL_MS` = 10 min, `BB_LIVE_SNAPSHOT_TTL_MS` = 14 days, and the NCAA schedule cache is a plain object on `window`.

### 9. Where fetched data lands
- Picks capture their input windows AT CREATION (`bbArchiveCaptureWindowIdentities`); mismatched team IDs or missing windows mark the pick `reproducible: false`. Each pick stores the full resolved per-league/per-market parameters, not just a 32-bit hash.
- Tracking/settlement matches picks to competitions via `bbCompetitionMatchesTrackedPick`: league key must match; tracked competition identity must match; home/away ID pair matches direct or reversed; else strict name match on both sides exclusively; else loose name match. All paths fail closed.
- Gates: 120 settled games per league/market (`BB_AL_MIN_THRESHOLD_EVENTS`), ≥ 12 new settled games to refit (`BB_AL_MIN_NEW_SETTLED`); `bbALSettledGateIndex` counts every settled game (ledger + tracker union, deduped), not only provenance-perfect ones.

## What to audit (hunt here first)

1. **Season boundaries**: is "current season only" correct at every call site? Season rollover day, fixture seasonId absent from the provider set, newest-row-season fallback wrong for preseason / Summer League / playoffs / in-season tournaments?
2. **Same-competition rule**: can a row with `competitionId == null` slip through `bbQxSameComp`? Can ESPN rows (identity string) and provider rows (numeric id) disagree about the same competition? Is `no-tournament` too loose or too strict?
3. **OT integrity**: verify `final = regulation + extra, gap ≥ 0` end-to-end. Can OT points pollute regulation totals or quarter arrays anywhere?
4. **Window off-by-ones and dedup**: L10 vs L5 vs L20 slices — can the same eventId be counted twice? Is tie-breaking on equal `ts` deterministic?
5. **Fail-open vs fail-closed**: find every silent fallback (catch blocks, `.catch(() => null)`, default values) and decide whether each should fail closed instead.
6. **Cache staleness**: which TTLs can serve wrong data around live events (scoreboard 10 s vs schedule 60 s vs default 15 min)? Is the 14-day live-snapshot TTL ever read for anything time-sensitive? Does eviction bound memory?
7. **Race conditions**: the generation guard — can a second fetch still write while the first is still awaiting? Partial-failure handling in `Promise.allSettled` calls.
8. **H2H math**: support share 0.6, decay 730 days, min 2 meetings, 2024-01-01 cutoff — does the blending actually implement these and reject short/old samples? Is the ≥ 5-games retry threshold consistent with `BB_H2H_MIN_MEETINGS`?
9. **Provider drift**: ESPN payload shape assumptions (`events[].competitions[0]`, `season.type`), Incrowd `feedScope*` flags, KBL category enum — where would a provider change silently yield an empty pool instead of a visible error?
10. **Team matching**: strict vs loose name matching — false positives (e.g. "Lakers" vs "Lakers LA", men's vs women's teams with similar names) or false negatives? Is the ID-first rule correct when IDs and names disagree?
11. **Timezones**: `getLocalDateKey(-1/0/+1)` vs ESPN's UTC dates vs fixture tipoff parsing — any ±1-day fixture mismatch?
12. **Settlement edges**: `BB_SETTLE_MIN_FT_TOTAL = 45`, 48 h postpone-void, and any period-format mismatch between pick-time and settle-time league config.
13. **Worker side**: in `new-worker.js`, the proxy/cache behavior the client depends on (caching, timeouts, size limits, sync endpoints `/cloud-sync`, `/cloud-sync/v3/*`, `/hist-sync/v1/*`) — can it return stale or truncated data that the client then treats as fresh truth?

## Rules for your output

- Severity-rank every finding: CRITICAL (wrong data reaches the model or a pick), HIGH (silent degradation), MEDIUM (fragility), LOW (hygiene).
- For each finding give: function name + file (`index.html` or `new-worker.js`), a short exact code quote, why it is wrong, a concrete failure scenario, and a minimal fix.
- Verify every claim against the attached files before asserting it. If you cannot verify, mark it UNVERIFIED and say what to check.
- If any claim in the brief above does not match the attached code, report that mismatch as a finding too — the brief may be stale.
- Do not propose redesigns. Find the errors in the pipeline as it is.
- End your report with three sections: (a) the 5 findings that most affect prediction accuracy, (b) a list of checks that PASS after your audit, (c) for each error found, a precise new assertion (given as a test sketch against these files) that would fail today and pass after the fix.
