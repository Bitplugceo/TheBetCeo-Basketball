# PHASE 1 — CLOSED RECORD (old plan Steps 1–5)

Archived verbatim from the MASTER-CHECKLIST by director order 2026-12-12
("Commit those phase 1 stuffs to main and delete them from the steps — we're done
with them"). All Phase 1 work is committed to main. This file is the permanent
audit record; the MASTER-CHECKLIST now carries only the re-rendered active roadmap.

Director amendment context: the original 23-step plan was written while saved games
existed for backtesting. Old Steps 7 and 9 were deleted (the engine already predicts
with its approved method); old Steps 8, 10, 11, 12, 16 were merged with the concepts
of old Steps 18, 19, 21 and the chronological backtest (old 23) into the new LAST
active step (learner and backtest upgrade — forward evaluation). See
MASTER-CHECKLIST.md "DIRECTOR AMENDMENT — ROADMAP RE-RENDER".

---

## CLOSED STEPS — IMMUTABLE RECORD (old plan, Steps 1–5)

### Step 1 — Freeze the current engine and protect everything that works
Save main engine + worker source, league/market inventory, prediction and learning
configurations, historical score and quarter-score records, model configurations, active
thresholds, market calculations and settlement rules; preserve the unified simulation;
freeze automatic model/threshold promotion.
**Deliverable:** protected baseline and rollback package.
**Status:** ✅ COMPLETE — recoverable tag `pre-engine-overhaul-step-1-20261210T083932Z`,
freeze gate `OF-1` (`index.html`, `ENABLED = true`), export block shipped; confirmed
intact at every Step 3 revision (0 deleted lines vs baseline). Visible badge/panel
retired by owner directive 2026-12-12; freeze logic, protections and self-test active.

### Step 2 — Establish the exact 305 leagues as the master league list
Official competition identity, internal league ID, provider competition ID, aliases,
country/classification, season identity, competition format + verification status
(VERIFIED / CODE-OBSERVED / ASSUMED / UNKNOWN), supported markets, historical sources.
The non-selectable 306th registry entry is documented, not silently selectable.
**Deliverable:** master league registry and league coverage matrix.
**Status:** 🔶 IN PROGRESS — ⏸️ DEFERRED / NOT ACCEPTED by the director's explicit
sequencing override (Step 3 Rev 6 directive): Step 2 work is paused, must be resumed
later, and is not complete. The Rev 4
evidence corrections were committed to `main` (commits through the Rev 4 correction
round), but the director has NOT accepted Step 2. It is NOT complete. The registry,
evidence, tests and coverage files are frozen untouched while Step 3 proceeds.
Full master-registry investigation to date: shipped `#leagueSelect` audited at 304 real
competitions + 1 `unknown` catch-all + 1 placeholder; 306 internal registry entries
reconciled; registry-only `el_salvador_liga_mayor_de_baloncesto_femenino` documented;
270-vs-269 STANDARD_FIBA discrepancy resolved; master registry
(`STEP-2-MASTER-REGISTRY.json`), coverage matrix, report and test suite delivered.
The earlier "✅ COMPLETE" note was premature: the 305-row
`tests/fixtures/league-registry.json` in PR #13 counts the catch-all as selectable —
it is not 305 real leagues.
**CLOSED 2026-12-12:** 🟢 OWNER ACCEPTED by director order; the historical-provider
retirement (50 no-provider records) is committed and enforced (`s14` suite).

### Step 3 — Build the master historical basketball data ledger
One canonical, append-only, versioned game record: fixture identity (canonical +
provider IDs), competition/season, teams (canonical + raw + normalized), schedule +
actual completion time, status lifecycle, score components (finals, regulation, OT,
period rows — never manufactured), venue as metadata only, provenance, verification
state, correction history. Strict as-of reconstruction with nested L5/L10/L15/L20 from
one ordered history; counterfactual labelling; deduplication and identity integrity;
idempotent safe writes.
**Deliverable:** canonical historical match ledger.
**Status:** ✅ COMPLETE — director acceptance received ("no more reviews, complete
Step 3, then move to Step 4"), 2026-12-11. Rev 6 audit-correction round delivered on
`main` (commits `39c9bbf`, `fff43ea`): all eight director findings (A canonical identity
invariance, B completion-time conflict integrity, C partial period-row enrichment,
D encapsulation, E IndexedDB mirror + startup recovery, F duplicate resolution,
G raw observation preservation, H reconstruction revision history) implemented with
negative regression tests. 319/319 Step 3 ledger tests + 77/77 Step 2 registry tests,
local and CI. Close-out B3 carried limitation resolved by director-authorized A+C rule
(committed after acceptance): COMPLETED games with valid scores and a known scheduled
start are eligible from scheduled start + 3.5h (labelled scheduled-start-plus-bound
proof), and fresh finished observations record labelled completion EVIDENCE — no
completion timestamp is ever fabricated; see STEP-3-HISTORICAL-LEDGER.md "Implemented
(director-authorized A+C)". Suite now 340/340.

### Step 4 — Retrieve, repair and verify the historical records
Retrieve available history for all supplied leagues; check duplicates, missing games,
team-name/ID mismatches, competition assignment, season boundaries; verify final and
quarter scores separately; identify OT games, missing regulation/OT separation,
suspicious dates, provider corrections; preserve originals with correction reason.
Data statuses: VERIFIED / CORRECTED / UNVERIFIED / UNRECOVERABLE.
**Included requirement R1 (prediction-history repair job), implemented
(`BB-HIST-REPAIR-V1`) and superseded in practice by the strict verified L20 pipeline.**
**Deliverable:** verified and repairable historical database with coverage reports.
**Status:** 🟢 OWNER ACCEPTED (director order 2026-12-12) with RECORDED CAVEAT: the
live iPhone (Type D) verification of the strict L20 fetch/persist/read-back pipeline
remains NOT RUN and unclaimed. Code-level record: strict verified L20 retrieval
(current-season-only, exact competition, newest-first, fail-closed), BBLast20
persistence with write/read-back verification, uppercase team-ID gate binding, provider
equivalence (ESPN, Incrowd, KBL, Sportradar), KBL real season/competition identities,
five-game bottleneck removal, IndexedDB migration repair, IDB harness determinism fix
(commit `a170687`; Military Raid button restored `b94ae5f`). Suites green: strict-L20
25, last20 27, l20-core 28, godfather e2e 77, IDB 21+21, tracker 8+31, maintenance 57.
Pre-existing `run-closeout2-tests.js` failure recorded (obsolete markers, owner-ordered
Step-4 retirement commit `1f75060`).

### Step 5 — Establish the actual market and settlement rules for every league
Full-game, half, quarter and derived markets; per-league/season verification of period
structure, OT scope per market, half/quarter availability; bookmaker-offered ≠
model-validated (shadow forecasts only when required data exists). Explicit per-market
OT scope: regulation-only vs regulation+OT; never mixed.
**Deliverable:** league-season-market eligibility and settlement registry.
**Status:** 🟡 DELIVERED — AWAITING OWNER ACCEPTANCE (`BB-SETTLEMENT-REGISTRY-V1`
shipped in `index.html`: 17-market catalog, fail-closed `bbSettlementRuleForMarket`,
model OT scope REGULATION_ONLY for every market, official scope UNVERIFIED until
verified overrides exist; generated registry `STEP-5-SETTLEMENT-REGISTRY.json`,
256 leagues × 17 markets = 4,352 rules; `tests/run-step5-tests.js` 28/28 + dedicated
CI workflow; commit `f10f189`).

---
