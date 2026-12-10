# STEP 2 REPORT — Master 305-League Registry

**Branch:** `vibe/step2-league-registry-ca392e` (draft PR, base: `vibe/master-checklist-ca392e`)
**Baseline for this step:** checklist commit `ceb1d6e` (Step 2 baseline `b8cceec` untouched)
**Scope guard:** additive documentation + tests only. `index.html`, prediction logic, markets,
settlement, freeze gates and PR #13 are untouched (verified by `git diff`).

---

## 1. What was audited (source inventory)

All figures below were extracted programmatically from the shipped `index.html` at this
commit — nothing is hand-written or assumed.

| Source | Contents | Count |
|---|---|---|
| `#leagueSelect` (DOM) | Selectable options | 306 `<option>` rows = 1 placeholder + **304 real leagues** + **1 catch-all** (`unknown`, "Other / Mixed League") in 22 A–Z optgroups |
| `BB_LEAGUE_FORMAT_REGISTRY` | Period format + basis + source | **305 entries** (270 `STANDARD_FIBA` + 35 `VERIFIED`) |
| `SOFA_LEAGUE_MATCH` | SofaScore ids, tokens, country, reject rules | **306 entries** (231 with ≥1 numeric id → 223 unique-id records verified) |
| `SR_LEAGUES` | Sportradar `ut` + `sids` | **255 entries** |
| `ESPN_LEAGUE_SLUGS` + `US_ESPN_LEAGUES` + `ESPN_SITE_API_DEAD_KEYS` + `ESPN_LEAGUE_ALIASES` | ESPN routing | 23 slugs, 11 league keys site-API-dead |
| `LEAGUE_FETCH_RULES` | recentSeasons / scheduleTypes / regulationPeriods | 12 leagues |
| `BB_WOMEN_KEEP_LEAGUES` / `BB_WNBA_FAMILY` | Exemption sets | 5 keep / 3 WNBA-family |
| Archived `LEAGUES_AND_MARKETS.md` @ `521531a` | Cloudbet probe snapshot | 58 leagues with Cloudbet competition mappings |
| PR #13 fixture `tests/fixtures/league-registry.json` | Earlier 305-row registry pack | compared, superseded by this registry |

The four internal registries reconcile **perfectly**:
`selectable(305) ∪ format-registry(305) ∪ sofa(306)` plus the registry-only entry = **306 unique internal
registry entries**, with no contradictions in format periods between `BB_LEAGUE_FORMAT_REGISTRY`,
`LEAGUE_FETCH_RULES` and the archived inventory.

## 2. Count reconciliation (the honest numbers)

- **Real selectable competitions: 304.**
- **Selectable option entries: 305** = 304 real + 1 catch-all.
- **Internal registry entries: 306** = 305 selectable + 1 registry-only.
- The historical "305 selectable leagues" wording counts the `unknown` catch-all as selectable.
  It is preserved as a selectable option (per directive) but is **not a real competition** and is
  labelled `UNKNOWN` / `isRealCompetition: false` everywhere.
- **Registry-only entry:** `el_salvador_liga_mayor_de_baloncesto_femenino` — present in
  `BB_LEAGUE_FORMAT_REGISTRY` + `SOFA_LEAGUE_MATCH`, absent from `#leagueSelect`, never selectable.
  Documented, not deleted, not silently added to the select.
- **270-vs-269 FIBA discrepancy resolved:** the registry holds 270 `STANDARD_FIBA` entries because
  `el_salvador_liga_mayor_de_baloncesto_femenino` is the 270th; the archived per-row count of 269
  covers selectable STANDARD_FIBA leagues only.

## 3. Evidence status (director taxonomy)

| Status | Count | Meaning |
|---|---|---|
| `VERIFIED` | 35 | Format basis `VERIFIED` in `BB_LEAGUE_FORMAT_REGISTRY` (ausnbl, fiba, nba, nba_gl, ncaa_men, ncaa_women, wnba sources) |
| `CODE-OBSERVED` | 270 | Format basis `STANDARD_FIBA` — a code-level classification, **not** independent competition verification |
| `UNKNOWN` | 1 | The catch-all |

`verifiedAt` is `null` on every record: no independent human verification has occurred in this
step. `STANDARD_FIBA` is explicitly never presented as independently verified.

## 4. Coverage highlights

- **Format:** 297 four-period, 8 two-period (all 8 VERIFIED NCAA-family: `ncaa`, 7 post-season
  classics/tournaments). 2-period and WNBA-family market exclusions are encoded per shipped
  `getAllowedMarketsForLeague` semantics (WNBA family: no 1H team totals; 2-period: no quarter
  markets; `ncaa`: special 7-market set; catch-all: base markets only, period markets NO PLAY).
- **History providers (`bbResolveHistoryProvider` semantics):** sportradar 244, espn 9,
  incrowd 2, kbl 1, **none 50** (`no_authorized_history_provider`).
- **Provider competition IDs:** SofaScore ids on 223 records; Sportradar `ut` on 255 (with
  `sids` season identities on those that carry them); ESPN slug+aliases on 23; Cloudbet on 58.
- **Women-exclusion filter:** running shipped `bbIsExcludedWomenLeague` semantics over all 305
  selectable options yields **0 exclusions** — every women's competition in the select
  (`wnba`, `wnba_pre`, `ncaaw`, `usa_wnba_commissioners_cup`,
  `usa_ncaa_division_i_national_championship_women`) is in `BB_WOMEN_KEEP_LEAGUES`.
- **ESPN dead keys:** 11 league keys (`aba`, `bbl`, `bcl`, `bleague`, `cebl`, `champions_league`,
  `eurocup`, `isl`, `proa`, `turkey_bsl`, `united_league`) return no usable ESPN site-API slug;
  flagged per record. None of them is ESPN-routed, so live routing is unaffected.

## 5. Deliverables

| File | Purpose |
|---|---|
| `docs/engine-overhaul/STEP-2-MASTER-REGISTRY.json` | Canonical registry: 306 records × (identity, label, selectability, country + source/status, format + basis, evidence status, SofaScore/Sportradar/ESPN/Cloudbet provider IDs, history-provider route, season identity, fetch rules, supported markets, data sources, evidence refs) + summary + count reconciliation |
| `docs/engine-overhaul/STEP-2-LEAGUE-COVERAGE-MATRIX.md` | Human-readable 306-row coverage matrix |
| `tests/run-step2-tests.js` | 47-test harness that re-extracts every source from the shipped `index.html` and verifies the committed registry against that exact code |
| `.github/workflows/step2-tests.yml` | CI run of the harness |
| `docs/engine-overhaul/MASTER-CHECKLIST.md` | Step 1 ✅ COMPLETE, Step 2 🔶 IN PROGRESS (this work), Step 3 🔶 IN REVIEW (PR #13 rev 5), Steps 4+ ⛔ NOT STARTED |

## 6. Test evidence

```
$ node tests/run-step2-tests.js
PASSED: 47
FAILED: 0
ALL TESTS PASSED
```

The harness verifies, among others: exact option/registry counts, no duplicate ids or labels,
registry-vs-shipped field equality for all 306 records (format, SofaScore, Sportradar, ESPN,
fetch rules), re-derived market eligibility equality for all records, catch-all fail-closed
behaviour, el_salvador registry-only flagging, women-filter outcome, history-provider routing
counts, dead-key flagging, Cloudbet mapping validity, season-identity presence rules, and that
no provider ID exists in the registry that does not exist in shipped code (no invention).

## 7. Honest limitations (not verified in this step)

1. **Cloudbet snapshot age:** the 58 mappings come from the `521531a` probe; a fresh probe
   (Step 6 / Edge Lab work) must refresh them before any odds-based research relies on them.
2. **`CODE-OBSERVED` ≠ verified:** 270 leagues carry only the code-level STANDARD_FIBA
   assumption. Independent per-competition rule verification remains outstanding (Step 5).
3. **SofaScore id coverage:** 223 of 306 records carry a numeric SofaScore id; 50 records have
   **no authorized history provider at all** — their historical coverage depends entirely on
   local durable stores until a provider is authorized (relevant to Step 4 scope honesty).
4. **Season identity:** present only where Sportradar `sids` exist; no independent confirmation
   that any `sids` value is the *current* season.
5. **Live-provider behaviour:** this step audited shipped code only; no live network probe of
   SofaScore/Sportradar/ESPN/Cloudbet was performed (marked *not verified yet*).
6. The registry records the catch-all as selectable per the director's preservation instruction;
   if the master scope ever redefines "305" as real competitions only, the catch-all row is
   already clearly separated to make that change a one-line decision.

## 8. Status

**STEP 2 — PARTIAL (deliverables complete, awaiting independent director acceptance).**
No Step 3 work was advanced (PR #13 stays draft, untouched), no Step 4 work was started,
no prediction/market/settlement/freeze code was modified.
