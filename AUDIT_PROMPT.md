# AUDIT PROMPT — TheBetCeo Basketball engine (Cloudbet line-fetching pipeline)

You are auditing a live basketball betting-prediction engine. Another model built the current
state; the owner reports "a lot of problems we haven't solved at all". Your job: audit EVERY
issue below, verify each claimed fix, find root causes that were missed, and propose precise
fixes. Do not trust the summaries — re-verify against the code and the live endpoints.

## 1. System architecture (read this first)

- **Frontend**: `index.html` — a single ~4 MB static file (~100k lines) served by GitHub Pages
  at `bitplugceo.github.io` (repo `Bitplugceo/TheBetCeo-Basketball`, branch `main`).
- **Worker**: `new-worker.js` (~4400 lines) deployed on Cloudflare Workers at
  `https://thebetceo-engine.ridwantunde636.workers.dev`. Deployed automatically by
  `.github/workflows/deploy-worker.yml` on push to `main` when `new-worker.js` or
  `wrangler.toml` changes. Auth: GitHub secret `CLOUDBET_API_KEY` (a Cloudbet Feed API JWT,
  read-only).
- **Data provider**: Cloudbet Feed API (`https://sports-api.cloudbet.com/pub/v2/...`) —
  chosen because it does NOT rate-limit market-line fetching (the previous provider,
  SportyBet, 429'd with 4-hour cooldowns; all SportyBet fetching was removed).
- **Probe**: `.github/workflows/cloudbet-test.yml` — on every push touching it, it lists all
  Cloudbet basketball competitions, pulls one live event per league from the worker, extracts
  the real frontend functions from `index.html` by brace-counting (`extractFn`/`extractVar`),
  runs the real parser (`bbAutoApplyEvent`) and the real matcher (`bbSportyMatchEvent`)
  in Node, and reports per-league fills. This is the source of truth for "what works".
- Worker routes (Cloudbet-backed): `/sporty/list?page=N[&comp=...]` (aggregated fixtures,
  flattened `events[]`), `/sporty/event?id=sr:match:N` (mapped markets; debug flags
  `fresh=1`, `rawkeys=1`, `rawsubkeys=1`), plus legacy `/sporty/warm`, `/sporty/cache-status`.

### Critical Cloudbet data conventions (get these wrong and everything looks broken)

- Submarket keys are **multi-period composition strings**, e.g.
  `period=1h&period=q1&period=q2&team=home`. Selections carry **no period of their own**
  (e.g. `"team=home&total=47.5"`). Naively parsing "the period" with last-value-wins gives
  `q2` for a 1st-half market.
- Selection `params` are **strings**, not objects.
- Cloudbet uses **single-number lines** (e.g. `93`); the engine must select the line equal to
  SportyBet's **mid** of a half-point band (e.g. 92.5–94.5 → 93.5). **Integer lines are
  intentionally dropped** in the enabled mapping (`t % 1 === 0` → skip) because an integer
  can never equal a SportyBet mid (.5). Disabled ladders (odds 0 / suspended) are read via a
  `disabledMid()` param scan; derived lines get an `(est)` description suffix.
- `CB_MARKET_MAP` (new-worker.js ~line 2519) maps Cloudbet markets → engine market ids:
  moneyline→219, handicap→223, totals→225, total_period_first_half→68,
  total_period_second_half→90, team_totals→227/228, 1st_half_team_total→69/70,
  quarter_totals→236.
- Cache TTLs (new-worker.js ~2454): list aggregate fresh 5 min, per-comp 3 min, per-fixture
  3 min, per-event 60 s, stale fallback 24 h. Event responses are cached — always probe with
  `fresh=1`.

### Frontend market-lines pipeline (the chain that keeps failing)

Fixture pick handler (~index.html:69729) → on every fixture selection:
1. `fetchESPN()` — stats/inputs (ESPN / Incrowd / KBL / Sportradar by league; unchanged).
2. `bbAutoFetchLines()` (index.html ~69498) — market lines:
   - reads `engA/engB` from the `teamAName`/`teamBName` inputs, `league` from
     `leagueSelect`, `startMs` from `bbFixtureStartMs()`, `srId` from the fixture option's
     `dataset.srMatchId` (⚠ this is an ESPN/Sportradar id, NOT a Cloudbet id),
   - `bbAutoResolveSportyEvent(o)` (~69172):
     a. direct event fetch by id → worker `/sporty/event?id=<srId>` — **always 404s today**
        because the id is from a different id-space; its error becomes `lastReason`,
     b. cached fixture list (`_bbSpListCache`, 5-min TTL, localStorage-backed),
     c. `bbSportyLookup` (~56570) → `bbSportyGetList` (paged list fetch, early-stop,
        8-page cap) → `bbSportyMatchEvent` (~6076) → strict team-name matching
        (`bbStrictTeamNameMatch`, ~6034, requires qualifier parity AND exact normalized
        equality OR score ≥ 0.85 with sponsor-token rules) + ±2h kickoff window,
     d. **fresh-retry** (added recently): if no match on the cached list, one forced-fresh
        list pass before declaring "not listed".
   - on success: `bbAutoApplyEvent(r, league, engA, engB)` fills the UI fields
     (`ftMarket`, `h1Market`, `h2Market`, `teamAMarket/teamBMarket`, `h1TeamAMarket/
     h1TeamBMarket`, `q1Market..q4Market`, `teamAQ1Market/teamBQ1Market`, `hqMarket`,
     `lqMarket`, `hcpMarket`).
   - status line via `bbAutoLinesStatus(...)`; on failure:
     "Market lines not auto-filled: <reason> — enter them manually."

## 2. What is PROVEN working (do not re-litigate; use as baseline)

Probe run 48443195961 (latest, green):
- 53 Cloudbet competitions with events; 52/53 fill `hcpMarket`; Liga ACB fills all 12
  fields with SportyBet-mid parity; resolve check `RESOLVE ok=44 fail=0` (9 women's comps
  skipped — see ISSUE-4).
- Worker list healthy (205+ events), event route maps markets correctly.
- The exact German ProA match the owner reported ("Sbb Baskets Wolmirstedt v Medi Bayreuth")
  resolves with score 1.2 when the event is in the list — verified in a Node harness with the
  real extracted functions.

## 3. THE ISSUE LIST (audit every one; find what we missed)

### ISSUE-1 (TOP PRIORITY — unsolved, has live screenshot evidence)
**Silent total failure: all line fields empty, NO error/status message shown.**
- Evidence: match "10 Dec 2026 2:05 AM — Regatas Corrientes v Atenas Cordoba" (Argentina
  LNB, engine league key presumably `argentina-lnb`), match starting in 6 min, ALL fields
  (FT, H1, H2, team totals, quarters, handicap) empty and **no "not auto-filled" status
  visible anywhere**.
- Contradiction that makes this important: the probe filled this EXACT match earlier
  (run 48439817125: `ftMarket=159, h1Market=79.5, h2Market=79.5, teamAMarket=82.5,
  teamBMarket=75.5, q1Market=40.5, hcpMarket=-6.5`). Data exists and parses.
- Hypotheses to audit (in order of likelihood):
  1. **Status-line race**: `fetchESPN` (stats) and `bbAutoFetchLines` (lines) run in
     parallel on pick; the stats path may overwrite/clear the lines status element, hiding
     whatever the lines path reported. Check `bbAutoLinesStatus` target element vs
     `setStatusHTML` usage, and `resetCardExtrasOnMatchChange` / `bbWipeMatchState`
     clearing.
  2. **Silent early returns in `bbAutoFetchLines`**: `no fixture`, `no teams`,
     `unavailable` — all return before setting any status. Audit whether engA/engB can be
     empty at pick time (input-fill timing vs pick handler ordering).
  3. **Exception swallowed**: `bbAutoResolveSportyEvent`'s final `bbSportyLookup` call is
     NOT wrapped in try/catch; a thrown page-1 list error propagates to the pick handler's
     `Promise.all([_inputsP, _linesP])` — audit where that rejection goes (silent?).
  4. **Superseded/stale paths** returning `{ok:false, superseded:true}` / `{stale:true}`
     with no reason → caller shows "no market lines returned"... verify it actually shows.
  5. **Event-slot pacing**: 2 s serialization between event requests
     (`bbSportyAcquireEventSlot`); rapid fixture switching marks requests superseded.
  6. **Cloudbet suspended/changed markets near kickoff** (match was 6 min from start) —
     pull the event with `fresh=1` and `rawsubkeys=1` and check what the worker returned
     at that time vs. what the frontend did.
- Deliverable: exact root cause + fix + a probe extension that would have caught it.

### ISSUE-2 (recently fixed — verify the fix is correct and complete)
**Stale "Skipped, not listed" for matches that ARE in the feed.**
- Was: lookup scanned a cached list (frontend 5-min + worker 5-min layering) and declared
  "not listed" permanently until re-pick. Fix: fresh-retry in `bbSportyLookup` (only when
  `!lookupOpts.forceRefresh`), plus aggregate window widened 3→4 UTC days
  (`cbAggregate` dates now now-1d..now+2d).
- Audit: Does the fresh retry double list traffic for genuine misses in Auto-Parley runs
  (many matches)? Does `_stop` early-stop still bound it? Is `BB_SP_LIST_MAX_VERIFY_AGE`
  (30 min) still meaningful anywhere? Any path where the stale-return happens BEFORE the
  retry (the `!_lst.complete` early return skips the retry — is that right)?

### ISSUE-3 (architectural — decision needed)
**Id-space mismatch: every fixture pick sends a doomed direct event request.**
- Fixture options carry `data-sr-match-id` from ESPN/Sportradar/KBL/Incrowd loaders;
  the worker expects Cloudbet ids. The direct-id path in `bbAutoResolveSportyEvent`
  404s every time (wasted round-trip + misleading `lastReason` + consumes the 2 s event
  slot). Options: (a) remove the id path, (b) make the worker expose Cloudbet ids on
  fixture options (new fixture source), (c) keep as-is. Also assess: can a Sportradar id
  NUMERICALLY COLLIDE with a live Cloudbet id and fetch the WRONG event? (verify() name
  check should catch it — confirm.)

### ISSUE-4 (product decision)
**Women's competitions are excluded engine-side** (only WNBA/NCAA-W have league keys;
`bbIsExcludedWomenLeague` blocks fixture fetching; `bbWomensLeagueAllowed` whitelist has
5 keys). Cloudbet carries ~9 more women's comps (Italy A1 Women, NBL1 South Women,
Turkey Super Lig Women, WBL Israel, BSNF Puerto Rico, Moteru Lyga, Paulista Women,
SB League Women, ZBL with women's teams). Owner said "every league 100%". Decide:
add engine league keys + allow-list entries for these, or document the exclusion.

### ISSUE-5 (structurally impossible from Cloudbet — needs decision)
`teamAQ1Market`, `teamBQ1Market` (quarter team totals), `hqMarket`, `lqMarket`
(highest/lowest scoring quarter O/U) do not exist anywhere in Cloudbet's basketball
markets (confirmed by raw market-key dumps; `highest_scoring_quarter` is a quarter-picker
with 5 selections and no line). Options: accept 4 permanently-manual fields, or source
them from a second provider. Do NOT propose deriving them — they're not derivable.

### ISSUE-6 (coverage gap)
**Engine dropdown leagues with no Cloudbet competition** can never auto-fill lines
(324 dropdown options vs 53 Cloudbet comps). Produce the definitive two-way gap table:
engine leagues ↔ Cloudbet comp keys (use the probe's "List all basketball competitions"
step). Also note name mismatches (Cloudbet "Pro A" vs engine "Germany - ProA") — matching
is by team names + time so this only matters for the league-boost, but flag any comp the
aggregate includes that NO engine league can reach.

### ISSUE-7 (informational, low)
Unmapped Cloudbet markets seen in raw dumps: `handicap_period_first_half`,
`1st_half_draw_no_bet`, `1x2`, `quarter_handicap`, `quarter_1x2`, `odd_even*`,
`winning_margin`, `halftime_fulltime`, `2nd_half_1x2/2nd_half_handicap`,
`handicap_period_2h_incl_ot`. Engine currently needs none of them. Also compare
`basketball.2nd_half_total` vs `total_period_second_half` as the H2 line source for
SportyBet-mid parity.

### ISSUE-8 (UX/perf — owner has complained twice)
**Latency**: "always taking a little bit time before it loads the matches". Fixture list
load = provider feed (ESPN/Sportradar) + `bbPreloadSlate`; lines = list page fetches
(sequential, up to 8 pages) or direct event (2 s slot). Audit the full first-paint→fields-
filled timeline for a typical pick and identify the dominant cost. Consider: pre-warming
the aggregate list when the league dropdown changes, parallel first-two pages, or
prefetching the event for the visible fixture option.

### ISSUE-9 (freshness policy)
Match near/after kickoff: `bbAutoResolveSportyEvent` refuses when `o.startMs <= now`
("match already started — no pre-match lines"). Cloudbet status `TRADING_LIVE` still passes
the list filter (`/TRADING/`). Verify the engine's behavior for in-play matches is
intentional (owner predicts pre-match only?) and that "starting in 6 min" picks resolve.

### ISSUE-10 (hygiene)
~102 `SportyBet` strings remain in `index.html` (internal identifiers, localStorage keys,
log/measurement strings) — intentionally kept for compatibility. Audit that NONE of the
remaining ones are user-visible (status lines, toasts, labels, alerts). Also `sw.js` (PWA
service worker): verify it cannot serve a STALE `index.html` after deploys — the owner may
have been testing old frontend code for hours after a fix landed. Check cache strategy and
bump/versioning.

### ISSUE-11 (ops)
Cloudbet API key is a JWT with `exp` (probe step 1 decodes and prints days-remaining).
Add a runbook/renewal alert before expiry. Also the deploy workflow re-puts the secret on
every deploy — confirm wrangler secret put is idempotent and the env var name matches the
user's `_CLOUDBET_API_KEY` GitHub secret vs `CLOUDBET_API_KEY` used by workflows.

### ISSUE-12 (probe coverage gaps)
The probe (a) passes the Cloudbet tournament NAME as `league` (not the real engine league
key) — so `bbSportyLeagueBoost` and any league-conditional parsing are under-tested;
(b) doesn't test `bbAutoResolveSportyEvent` end-to-end (id path + fresh retry + superseded
snapshot logic); (c) doesn't test the Auto-Parley loop; (d) runs at one moment in time —
no monitoring of pre-kickoff line appearance (e.g. hourly scheduled run comparing
fixture-time vs first-seen-in-feed time).

## 4. How to verify anything yourself

- Live worker (no auth needed):
  - `GET /sporty/list?page=1[&comp=basketball-germany-pro-a]` — fixtures (add `fresh=1` to
    bypass list cache).
  - `GET /sporty/event?id=sr%3Amatch%3A37629338&fresh=1&rawsubkeys=1` — mapped markets +
    raw submarket keys for the ProA case.
- Frontend-function harness (the probe's technique, reusable locally):
  extract functions from `index.html` by brace-counting (`function NAME(` … balanced),
  constants via `var|const|let NAME =` … `;`, stub `document`/`localStorage`/`window`,
  then run the real `bbSportyMatchEvent` / `bbAutoApplyEvent` against live JSON. Known
  gotchas: params are strings; submarket keys are multi-period; keep last-period-wins in
  mind when asserting.
- Probe: `gh run list --workflow cloudbet-test.yml` in the repo; logs contain per-league
  `LEAGUE | ... | UI filled/missing`, `RESOLVE OK/FAIL/SKIP`, `raw unmapped Cloudbet markets`.
- NOTE: sandbox `curl` to arbitrary hosts may be blocked; use `web_fetch` or run inside
  GitHub Actions (which has network).

## 5. Constraints (hard requirements from the owner)

- Commit directly to `main`. **No PRs.**
- No ESPN for market lines (ESPN may remain for stats only).
- No new dependencies; no code comments in new code; keep unrelated work intact.
- SportyBet is fully removed as a provider; route names `/sporty/*` are kept for
  compatibility only.
- Integer Cloudbet lines must stay dropped (SportyBet-mid parity rule).
- Keep the 2 s event-slot pacing and single-try policies (they were hard-won during the
  SportyBet rate-limit era; Cloudbet doesn't need them but nothing should regress).

## 6. What the audit must produce

1. A verdict per issue above: CONFIRMED-fixed / STILL-BROKEN (with exact mechanism and
   file:line) / CANNOT-HAPPEN (with proof).
2. Root cause + minimal fix for ISSUE-1 (the silent empty-fields case) — this is the
   acceptance test for the whole audit.
3. Any NEW issues found while auditing (there are likely several — the owner insists
   problems remain).
4. A prioritized fix list with effort estimates, respecting the constraints in §5.
5. Probe extensions so every fixed issue has a regression test.
