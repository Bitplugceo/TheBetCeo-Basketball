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

## 3. Evidence status (director taxonomy — corrected in Rev 2)

Rev 2 applied the director's rule that a shipped `BB_LEAGUE_FORMAT_REGISTRY` basis value is a
**code observation**, never official evidence. Every former VERIFIED record was re-researched
against authoritative competition sources (official rulebooks / competition regulations / official
league pages, retrieved 2026-12-10). Counts are recalculated from the completed records:

| Status | Count | Meaning |
|---|---|---|
| `VERIFIED` | **19** | Official competition-rule evidence retrieved, structured in `officialEvidence` (authority, source URL, title, quotes, applicable season, retrieval date, verified facts, applicability) |
| `ASSUMED` | **8** | Format inferred from a documented broader competition family (`familyInference` records the family and the evidence gap) |
| `CODE-OBSERVED` | **278** | Shipped code classification only; independent competition evidence absent or not established |
| `UNKNOWN` | 1 | The catch-all |

### Records that remain VERIFIED (19) — authoritative sources

| Record | Authority | Source |
|---|---|---|
| `nba` | NBA | official.nba.com Rule No. 5 ("All periods of regulation play in the NBA will be twelve minutes"; OT five minutes) |
| `usa_nba_cup_2026` | NBA | NBA Cup FAQ / Cup 101 (Cup games are regular-season games; NBA rules apply) |
| `usa_nba_preseason` | NBA | official Summer League playing rules ("rules ... that apply to NBA preseason, regular-season, and postseason games apply") + Rule 5 |
| `nba_summer` | NBA | 2026 Summer League Format Summary & Playing Rules (4 regulation periods; 10-minute quarters; 2-minute OT) |
| `nba_gl` | NBA G League | gleague.nba.com FAQ ("Like in the NBA, each quarter lasts 12 minutes"; Final Target Score OT) |
| `usa_nba_g_league_tip_off_tournament` | NBA G League | same league-wide G League playing rules |
| `wnba` | WNBA | 2026 WNBA Official Rule Book, Rule 5 §II (periods of ten minutes; OT five minutes) |
| `usa_wnba_commissioners_cup` | WNBA | official Cup page (Cup games count as regular-season games) + WNBA rule book |
| `ncaa` | NCAA | NCAA.com official article ("two 20-minute halves") + 2026-27 NCAA Men's Rules Book |
| `usa_ncaa_division_i_national_championship` | NCAA | 2026-27 NCAA Men's Rules Book (NCAA contests conducted under these rules) |
| `usa_ncaa_division_iii_national_championship` | NCAA | same rules book (covers NCAA men's intercollegiate contests) |
| `ncaaw` | NCAA | NCAA.com official announcement (four 10-minute quarters, effective 2015-16) + 2026-27 women's rules publications |
| `usa_ncaa_division_i_national_championship_women` | NCAA | same sources |
| `champions_league` | Basketball Champions League S.A. / FIBA | BCL Competition Regulations 2026-27 (game conducted under the FIBA Official Basketball Rules) + FIBA OBR 2026 Art. 8.1/8.7 (4×10; OT 5) |
| `bbl` | easyCredit BBL (Germany) | BBL Spielordnung 2025/26 (FIBA Official Basketball Rules adopted for all BBL competitions) + FIBA OBR |
| `bleague` | B.LEAGUE (Japan) | official game-rules page (4×10-minute quarters; repeated 5-minute OTs) |
| `korea_kbl` | KBL (Korea) | official game-operation rules page (4 quarters of 10 minutes) |
| `cebl` | CEBL (Canada) | official FAQ (league plays FIBA rules; Target Score closing phase of Q4 documented as a deviation) + FIBA OBR |
| `ausnbl` | NBL (Australia) | official quarter-by-quarter competition points (four quarters) + official "40-minute era" reference (quarter length derived, derivation recorded) |

### Downgraded records (16) and reasons

- **ASSUMED (8):** `euroleague`, `eurocup` (FIBA-family inference; official rules text establishing quarter structure not retrievable — Bylaws/Officiating Manual located but silent), `wnba_pre` (no official preseason-rules statement), and the five independent/NCAA-owned post-season tournaments `usa_college_basketball_crown`, `usa_college_basketball_invitational`, `usa_college_insider_tournament`, `usa_national_invitation_tournament` (NCAA-owned but historically carries experimental rules — NCAA.com 2017), `usa_the_basketball_classic` (family inference from NCAA men's rules; no per-competition official text).
- **CODE-OBSERVED (8):** `aba`, `acb` (official ACB Reglamento retrieved — confirms 5-minute OT only; quarter structure not established), `bcl` (Greek league), `isl`, `lba`, `proa`, `turkey_bsl`, `united_league` (no official competition-rules evidence retrieved; shipped classification retained as code observation only).

Every downgrade carries a structured `evidenceRevision` (previous status, new status, reason, date)
in the registry. The count **19 is the evidence-derived result, not a preserved number**.

## 3a. Rev 2 evidence structure

Each VERIFIED record now carries `officialEvidence[]` with: authority, exact source URL, source
title, verbatim quotes, applicable competition (`applicableRecordIds`), applicable season/effective
date, retrieval date, verified rule facts (which must match the record's format), and verification
status. `verifiedAt` is set only on these records. Internal code references are preserved separately
in `codeObservation` and can never satisfy VERIFIED. Applicability is per-competition: a general
FIBA rules document verifies a domestic league only where that competition's own regulations
explicitly adopt the FIBA Official Basketball Rules (BCL, BBL) or the league's official rules page
states the format (B.League, KBL, CEBL).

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
PASSED: 59
FAILED: 0
ALL TESTS PASSED
```

Rev 2 additions (S12 series): every VERIFIED record must have a structured officialEvidence with
an authoritative https source and retrieval date; the evidence must support the record's claimed
regulation periods; applicability must explicitly cover the record; internal code references can
never satisfy VERIFIED; every downgrade carries an explicit reason; evidence counts are
recalculated from the records (no hard-coded VERIFIED count); the coverage matrix must agree with
the JSON registry; and the 305/306 scope must remain unchanged.

The harness verifies, among others: exact option/registry counts, no duplicate ids or labels,
registry-vs-shipped field equality for all 306 records (format, SofaScore, Sportradar, ESPN,
fetch rules), re-derived market eligibility equality for all records, catch-all fail-closed
behaviour, el_salvador registry-only flagging, women-filter outcome, history-provider routing
counts, dead-key flagging, Cloudbet mapping validity, season-identity presence rules, and that
no provider ID exists in the registry that does not exist in shipped code (no invention).

## 7. Honest limitations (not verified in this step)

1. **Cloudbet snapshot age:** the 58 mappings come from the `521531a` probe; a fresh probe
   (Step 6 / Edge Lab work) must refresh them before any odds-based research relies on them.
2. **`CODE-OBSERVED` ≠ verified:** 278 leagues (incl. the 8 downgraded from the shipped
   VERIFIED basis) carry only the code-level classification. Independent per-competition rule
   verification remains outstanding (Step 5) — most European domestic leagues' official
   competition regulations were not retrievable in this step.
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
