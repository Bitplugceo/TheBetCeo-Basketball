# Step 4 — Retrieve, Repair and Verify the Historical Records (incl. R1)

Status: **IN PROGRESS — repair-job engine delivered (rev 1), direct on `main`.**
Not complete: production-browser execution and network backfill remain open (see
"Unresolved" below). Steps 5–23 NOT STARTED.

## What was delivered

### 1. The prediction-history repair job (director requirement R1)

New shipped block in `index.html`: `/* === BB-HIST-REPAIR-V1 BEGIN/END === */`
(appended after the Step 3 wiring block; the ledger, wiring and all serving code are
byte-unchanged before it).

For EVERY saved prediction, the job re-derives ("refetches") each team's latest **20
eligible completed games strictly before the prediction cutoff** from the verified
historical archive and stores the L20 snapshot. **L5, L10, L15 and L20 all derive from
that ONE ordered history** (nested windows — L5 ⊂ L10 ⊂ L15 ⊂ L20), exactly as the
director required. The chronological chronological backtest (Step 18) can then consume
these repaired snapshots.

How it works:

1. Saved predictions arrive through **registered sources**
   (`window.__bbHistRepairRegisterSource(name, fn)`); any subsystem (tracker, learner
   ledger) can register a provider. A direct `predictions` array is also accepted for
   research runs. The shipped block registers no production source itself — source
   wiring is a browser-side concern and is listed under Unresolved.
2. Team identity is resolved through, in order: provided canonical IDs → provider team
   keys (`ledger.resolveTeamKey`) → **unique normalized-name match** against the teams
   actually present in the ingested ledger history. Ambiguous or unknown names are
   reported `identity_ambiguous` / `identity_unresolved` — never guessed.
3. Each prediction is reconstructed through the **Step 3 ledger's strict as-of
   machinery** (`reconstructAsOf`): only games that are COMPLETED, VERIFIED, with a
   KNOWN actual completion timestamp, before the cutoff, and free of unresolved
   conflicts/exclusions can enter the history. No future-data leakage is possible
   (enforced and tested).
4. Per team and window (L5/L10/L15/L20) the job stores honest aggregates:
   count, countedGames, avgPointsScored, avgPointsAllowed, unverifiedGames,
   correctedGames. Window counts never exceed available verified history; smaller
   windows are reported as smaller. **Nothing is manufactured.**
5. The reconstruction is stored via `ledger.storeReconstruction` — append-only
   revisions with full lineage. An unchanged rerun is idempotent (same fingerprint,
   no new revision); a historical correction produces a NEW revision with the prior
   retained.
6. Repair records persist durably under localStorage key `BB_HIST_REPAIR_V1`
   (schema `bb-hist-repair-v1`), with per-record append-only `revisions[]` and a
   `fingerprint` for idempotency.

### 2. Data statuses (honest, recalculated — never hard-coded)

| Status | Meaning |
|---|---|
| `VERIFIED` | History exists, is complete enough for the window(s) used, and every used game is VERIFIED with no corrections in its version lineage |
| `CORRECTED` | History usable, but at least one used game carries a recorded correction (version > 1) |
| `UNVERIFIED` | History usable, but at least one used game is not VERIFIED (defensive: the ledger's eligibility gate already excludes non-VERIFIED games, tested) |
| `UNRECOVERABLE` | No usable history before the cutoff, unresolved identity, missing/invalid cutoff, or reconstruction failure — always with an explicit `reason` |

Completeness is reported **separately** from trustworthiness: a verified 8-game history
is `VERIFIED` with L10/L15/L20 honestly truncated at 8 and a
`missingDataExplanation`, never padded.

### 3. Coverage reports

`window.__bbHistRepairReport()` / `__bbHistRepairStatus()` return:

- totals and breakdown **by data status** (VERIFIED / CORRECTED / UNVERIFIED /
  UNRECOVERABLE),
- **by league** (`leagueKey`, unattributed records grouped honestly as `UNATTRIBUTED`),
- **by team** (canonical ID, prediction count, best available history depth),
- **by window** (L5/L10/L15/L20 full-support and any-support counts, both teams),
- the ledger's own historical coverage report pass-through.

## Verification

- `node tests/run-step4-tests.js`: **47 passed / 0 failed** — runs against the EXACT
  shipped ledger + wiring + repair blocks extracted from `index.html`. Covers:
  end-to-end repair with full 20+ game history; nested-window derivation and
  scoring/conceding average math; honest truncation; UNRECOVERABLE reasons; identity
  resolution paths and failures; post-cutoff leakage exclusion; idempotency and
  append-only revisions after a historical correction (CORRECTED classification);
  non-VERIFIED exclusion; coverage-report math; durable persistence; malformed inputs
  and failing sources; duplicate prediction IDs; read-only accessors; no-network and
  no-guarded-store-write guarantees.
- `node tests/run-step3-tests.js`: 319/319 (unchanged). `node tests/run-step2-tests.js`:
  77/77 (unchanged). `git diff --check`: clean.
- `docs/engine-overhaul/STEP-4-REPAIR-REPORT.json`: schema/fixtures generated by the
  test run — **NODE FIXTURE DATA, not production data** (labelled as such inside).

## Unresolved (honest gaps)

1. **Production-browser execution NOT VERIFIED** — the repair job and its sources must
   run in the real app (owner-side). Tests use Node sandboxes.
2. **Saved-prediction source wiring** — the shipped block provides the source registry;
   registering the tracker (`BB_AUTOPARLAY_V1`) and learner-ledger sources against real
   prediction stores is the next browser-side wiring task.
3. **Network backfill** — the shipped block performs NO network requests (by design and
   tested): it consumes the durable historical stores already ingested into the ledger.
   Re-pulling SofaScore pages (e.g. `/team/{id}/events/last/0..3`) into the stores
   remains a separate ingestion task, subject to the same verification rules.
4. **Competition→league crosswalk** — still absent; some records stay honestly
   unattributed.
5. Real-browser IndexedDB behaviour for the ledger mirror remains NOT VERIFIED
   (carried over from Step 3).

## Files changed (rev 1)

- `index.html` — new `BB-HIST-REPAIR-V1` block only (no serving/prediction code touched)
- `tests/run-step4-tests.js` — new suite (47 tests)
- `.github/workflows/step4-tests.yml` — new CI workflow
- `docs/engine-overhaul/STEP-4-HISTORICAL-REPAIR.md` — this document
- `docs/engine-overhaul/STEP-4-REPAIR-REPORT.json` — test-generated schema/fixtures
- `docs/engine-overhaul/MASTER-CHECKLIST.md` — Step 4 status

---

## Close-out order Part C — delivered 2026-12-11 (Step 4 completion)

### New shipped blocks in `index.html` (all read-only against production stores)

- **`BB-HIST-VERIFY-V1` (C4)** — `__bbHistVerifyLedger(ledgerApi)`: read-only checks —
  duplicates, team-identity candidates, competition assignment, season boundaries,
  final-vs-period-sum, regulation/OT separation, suspicious dates, provider
  corrections, cross-provider disagreements, and an explicitly HEURISTIC suspected-gap
  detector. Every finding carries its evidence; nothing is auto-corrected.
- **`BB-HIST-REPAIR2-V1` (C1, C8)** — `__bbHistRepairWireSources[WithLearnerDb]()`:
  registers three read-only saved-prediction sources —
  `tracker-autoparlay` (`BB_AUTOPARLAY_V1.S.games`), `learner-idb`
  (`BB_AUTONOMOUS_LEARNER_DB_V1`, store `batches`), `learner-fallback`
  (`BB_AUTONOMOUS_LEARNER_FALLBACK_BATCHES`) — one record per learner batch+market,
  per-store counts, cross-store dedup by predictionId in the repair job.
  `__bbHistRepairExportReport()` (C8) exports report + records + last verification.
- **`BB-HIST-BACKFILL-V1` (C3)** — `__bbHistBackfillRun({ledger, teams, fetchImpl, ...})`:
  resumable (per-team page cursor in `BB_HIST_BACKFILL_V1`), rate-limited (sequential,
  default 1500 ms), idempotent (per-event done-set), raw provider responses preserved
  append-only in `BB_HIST_BACKFILL_RAW_V1`, ingestion ONLY via `ledger.ingest`.
  Covers SofaScore team-events pages 0..3 per team. **Network: NOT VERIFIED in CI
  (sandbox has no network); tests inject a fake fetch. Real-network runs are
  owner-side. Backfilled observations keep `completedAt: null` — no fabricated
  completion timestamps.**

### Changes to the repair job (`BB-HIST-REPAIR-V1`, additive)

- **C2 cutoff provenance**: every record now carries `cutoffSource`
  (`ORIGINAL` | `INFERRED_FROM_CAPTURE` | `UNRECOVERABLE`) + `cutoffSourceReason`.
- **C5 snapshot statuses** — precise, all four reachable (game level: only VERIFIED
  games are eligible, unchanged):
  - `VERIFIED` — reconstruction from eligible VERIFIED games with full L5 support on
    BOTH teams and no corrected (version > 1) games.
  - `CORRECTED` — as VERIFIED but ≥ 1 used game has version > 1 (append-only
    correction lineage present).
  - `UNVERIFIED` — eligible history exists but is insufficient for full L5 support on
    both teams (this is the previously-unreachable status; the old defensive
    definition could never occur because only VERIFIED games are eligible).
  - `UNRECOVERABLE` — zero eligible history, or identity/cutoff failure.
- **C6 counterfactual precision**: each record carries per-side
  `knownAtPrediction` summaries (`true`/`false`/`unknown` per game — was the game in
  the stores before the prediction was made, evidenced by the earliest preserved
  claim retrieval time) and an `asKnownAtTheTime` view computed ONLY from
  known-before games. `COUNTERFACTUAL_RECONSTRUCTION` labelling unchanged.
- **C7 report dimensions**: `bySeason`, `byMarket`, `periodScoreAvailability`,
  `byCutoffSource` added; per-record `seasonId` and `periodAvailability` per side.

### Real run (C8) — owner-side steps

The real stores live in the owner's browser; CI/Node runs use fixtures only. In the
live app console:

1. `__bbHistRepairWireSourcesWithLearnerDb()` — registers all three sources, returns
   per-store counts (this is the C1 report).
2. `__bbHistRepairRun({})` — runs the full repair against the wired sources and the
   live ledger.
3. `__bbHistRepair2Verify()` — runs the C4 verification checks and stores the result.
4. `__bbHistRepairExportReport()` — downloads `bb-hist-repair-export-<date>.json`
   (report + records + verification). Send that file back for the committed
   real-run report. **Real-run counts: NOT VERIFIED — awaiting the owner's export.**
5. Backfill (optional, network): `__bbHistBackfillRun({ teams: [{providerId: "<sofa
   team id>", nameRaw: "<name>"}] })` — resumable; rerun to continue.

### Test results

- `tests/run-closeout2-tests.js`: **59 passed / 0 failed** (new Part C suite + CI
  workflow `.github/workflows/partc-tests.yml`).
- `tests/run-step4-tests.js`: **47 passed / 0 failed** — one expectation updated:
  **rj-5a** now expects `UNVERIFIED` instead of `VERIFIED` for a 1-eligible-game
  ledger (close-out C5: full L5 support is required for VERIFIED; listed per the
  director's changed-expectation rule).
- Step 2 (77), Step 3 (319) and Part B (44) suites: unchanged, all passing.
