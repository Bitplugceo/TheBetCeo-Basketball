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

---

## R1 enablement — evidence-based verification of backfilled games (2026-12-11)

### The gap this closes

Games ingested by the backfill (`BB-HIST-BACKFILL-V1`) arrive as
`verification: "PROVIDER_OBSERVED"` with `completedAt: null` (no fabricated
completion timestamps). The ledger's eligibility gate only admits VERIFIED games,
so refetched last-20 data could never reach L5/L10/L15/L20 — making Step 4's core
deliverable (the saved-prediction repair) impossible on backfilled data. This
section adds an explicit, auditable, evidence-based verification path. It is NOT
fabrication: the game's own reconciled provider evidence is what justifies the
upgrade, every upgrade is versioned and audited, and any later change re-derives
the status.

### New ledger capability (`BB-HIST-LEDGER-V1`, additive)

- **`ledger.verifyFromEvidence(canonicalId, opts)`** — upgrades a
  `PROVIDER_OBSERVED` game to `VERIFIED` under the rule
  `"internally-consistent-provider-evidence"`. Rejects (with explicit reasons,
  nothing mutated): unsupported rule names, missing `verifiedBy`/`reason`,
  non-COMPLETED status, non-PROVIDER_OBSERVED games (including already-VERIFIED),
  completion-time conflicts, open score conflicts, unresolved duplicate flags,
  active exclusions, non-`reconciled` score basis (e.g. finals-only),
  `periodDataConflicted`, and missing final scores.
- On success it records an immutable audit object on the game:
  `evidenceVerification = { at, rule, verifiedBy, reason, supersededBy: null,
  checks: { scoreBasis, derivedProven, finalsPresent, periodRowsComplete,
  periodRowsReconciled, quartersVerified, providers, claimFingerprints } }`, sets
  `verification: "VERIFIED"`, and pushes an append-only version
  `"evidence-verification:<verifiedBy>"`. The game keeps `completedAt: null` and
  stays eligible through the documented precedence rule
  (`observed-finished-before-cutoff` proof from its own finished-observation
  evidence — never from a fabricated timestamp).
- **Supersede-on-change**: if an evidence-verified game's scores later change
  (any correction/enrichment), the verification is automatically marked
  `supersededBy` and re-derived from provider claims (back to PROVIDER_OBSERVED).
  A stale verification can never silently survive new data.
- `snapshotGame` includes `evidenceVerification` so reconstructions and exports
  carry the full audit lineage.

### New shipped block `BB-HIST-EVIDENCE-V1`

`__bbHistEvidenceRun(ledgerApi, opts)` / `root.BBHistEvidence.run`: a bulk pass
over the ledger snapshot that upgrades every qualifying
PROVIDER_OBSERVED + COMPLETED game through `ledger.verifyFromEvidence` (never by
touching internal state). Supports `dryRun` (counts candidates, mutates nothing)
and reports `{ scanned, candidates, upgraded, failed, skippedByReason,
upgradedIds, failures }`. Block hygiene: no network access, no direct store keys
(tested).

### Backfill `maxPage` option (`BB-HIST-BACKFILL-V1`, additive)

`opts.maxPage` (clamped to `MAX_PAGE..20`) raises the per-team page ceiling so a
team can backfill its full last-20 window in one pass; the shipped default
(pages 0..3) is unchanged for compatibility.

### Updated owner-side real-run sequence

1. `__bbHistRepairWireSourcesWithLearnerDb()` — register saved-prediction sources.
2. `__bbHistBackfillRun({ ledger, teams, maxPage: 20, pagesPerTeam: 21 })` — refetch
   the last-20 games per team (resumable, rate-limited, raw responses preserved).
3. `__bbHistEvidenceRun(ledgerApi)` — evidence-verify all qualifying backfilled
   games (dry-run first: `__bbHistEvidenceRun(ledgerApi, { dryRun: true })`).
4. `__bbHistRepairRun({})` — rebuild every saved prediction's L5/L10/L15/L20
   snapshots from the now-eligible history.
5. `__bbHistRepair2Verify()` then `__bbHistRepairExportReport()` — verify and export.
   **Real-network/real-run counts remain NOT VERIFIED until the owner exports the
   report.**

### Test results (this revision)

- `tests/run-step4-tests.js`: **66 passed / 0 failed** (was 47). New section
  ev-1..ev-19, all additive — **no existing test expectation was changed**.
  Covers: pre-verification ineligibility; every rejection reason; the successful
  upgrade with full audit object; eligibility after upgrade; repeat-upgrade
  rejection; supersede on later score change; dry run; bulk pass with honest skip
  reporting; window entry; missing-API honesty; block hygiene (no network, no
  direct store keys); END-TO-END R1 (24 backfilled games without completion
  timestamps → evidence pass → repair job → full L20/L15/L10/L5 windows,
  honestly CORRECTED status, real window averages); and the `maxPage` fake-fetch
  ceiling test.
- Two test-harness defects fixed while adding the section (implementation
  unchanged): the e2e sandbox now persists localStorage writes (the repair job
  reads records back through its documented storage path), and the e2e awaits the
  async `__bbHistRepairRun`. One comment in `index.html` reworded so the EVIDENCE
  block contains no literal `XMLHttpRequest` string (hygiene check).
- Full suite run: Step 2 **77/77**, Part D **17/17**, Step 3 **340/340**, Step 4
  **66/66**, Part B close-out **44/44**, Part C close-out **59/59**.

### Remaining NOT VERIFIED (unchanged in kind)

Production-browser execution; real-network backfill; real-browser IndexedDB
behaviour; real-run counts (awaiting the owner's export file). Step 4 remains
**DELIVERED — AWAITING OWNER ACCEPTANCE**; Steps 5–23 not started.

---

## Data-tools pipeline block — one-tap execution for a console-less owner (2026-12-11)

The owner runs the app on iOS and has no JavaScript console, so the multi-command
console sequence above is unusable for them. New shipped block
`BB-HIST-PIPELINE-V1` (appended after `BB-HIST-EVIDENCE-V1`):

- **`__bbHistPipelineRun(opts)` / `root.BBHistPipeline.run`** — one call runs the
  full Step 4 sequence against the shipped public APIs: wire sources →
  `__bbHistLedgerReady` → backfill (teams derived from the ledger's own
  SofaScore team aliases, id-deduped; skippable via `skipBackfill`, overridable
  via `opts.teams`) → `BBHistEvidence.run` (dry-run supported) →
  `__bbHistRepairRun({})` → `__bbHistRepair2Verify` → optional export. Every
  step's result is reported honestly (including `api_unavailable` and failures —
  a failing step never blocks the remaining steps from being attempted), the
  whole entry is persisted to the block's own log key `BB_HIST_PIPELINE_V1`
  (last 50 runs), and `opts.onStep` streams progress.
- **`__bbHistDeleteSofascoreManual(opts)`** — bulk-deletes tracked predictions
  whose `inputSource` is exactly `sofascore` (the SofaScore manual JSON import
  path, case-insensitive, active + archived pools, already-deleted picks
  excluded). The removed picks are backed up first (full clones under
  `BB_HIST_PIPELINE_V1.sofascoreBackups`, last 20 batches), deletion goes
  through the tracker's own machinery (signature keys, delete queue, stats,
  durable save, re-render) — never raw store edits. Requires explicit
  confirmation (`opts.confirmFn` or the app's delete-confirm overlay). Picks
  with any other inputSource are never touched.
- **UI** — injects a small 🧰 badge into the tracker header; tapping it opens a
  compact overlay panel (iOS-friendly) with status, a run log, and three
  buttons: Run repair pipeline, Export repair report, Delete SofaScore manual
  predictions.
- Block hygiene (tested): no network access in the block itself (backfill does
  its own fetching inside `BB-HIST-BACKFILL-V1`); the only store key it writes
  is its own `BB_HIST_PIPELINE_V1`; production stores are touched exclusively
  through the shipped blocks' public APIs and the tracker's own save path.

### Fully automatic execution + live progress (director order, 2026-12-11)

The director ordered zero-tap operation: the pipeline must start by itself when the
page opens, the SofaScore manual-JSON predictions must be deleted by the system (not
via a button), and a progress bar must show repaired vs remaining on top of the
learner page.

- **Auto-delete**: on every page open, SofaScore-manual predictions
  (`inputSource === "sofascore"`) are deleted automatically BEFORE the pipeline runs
  (full-clone backup kept first under `BB_HIST_PIPELINE_V1.sofascoreBackups`).
- **Auto-start**: `autoRun(false)` runs on page load (throttled: at most once per
  30 minutes; `lastAutoRunAt` in the block's log key), running the full pipeline —
  wire → backfill → evidence → repair → verify. `__bbHistPipelineAutoRun(true)`
  forces a run.
- **Progress bar**: a slim fixed bar pinned to the top of the screen (visible over
  every page including the learner page) shows the current step and, during the
  repair phase, "Repairing predictions… X / Y (Z to go)". The repair job gained an
  `onProgress(done, total, record)` callback (timer-free, per-prediction); the
  pipeline drives the repair in chunks of 10 predictions, yielding between chunks so
  the bar actually repaints on a phone. Records and fingerprints are identical to a
  single run (append-only, idempotent) — tested.
- **Background operation honesty**: iOS Safari suspends web pages when closed — no
  web page can keep working while the app is not open. The pipeline is fully
  resumable and re-runs automatically on every visit, so work accumulates across
  visits, but a true 24/7 background run would require the Cloudflare Worker to
  fetch providers on a schedule. That is a separate architecture change and has NOT
  been built in this revision.
- New repair2 read-only API: `__bbHistRepairCollectedRows()` returns exactly the
  rows the repair job would collect (deduped by predictionId, per-source counts);
  it writes nothing.

### REAL RUN #1 (owner's browser, 2026-12-11T10:40Z) — root cause found and fixed

The owner exported the first real run: **3,280 predictions processed
(learner-idb 3,280 wired; tracker 0; 14 duplicates deduped), cutoff provenance
3,084 ORIGINAL + 196 INFERRED_FROM_CAPTURE, 0 cutoff failures — and ALL 3,280
UNRECOVERABLE** (3,239 `home:identity_unresolved;away:identity_unresolved`,
41 `team_identity_missing`).

Root cause (evidence in the export's ledger coverage section): the browser ledger
was **completely empty** — 0 games, 0 teams across all 305 leagues — because
nothing ever called the wiring block's `__bbHistLedgerIngestFromStores()` at
startup. With no teams, every identity failed and the backfill (which derives
SofaScore team ids from ledger aliases) honestly skipped.

Fix: the pipeline's ledger step now ingests the production stores (read-only
adapters) immediately after opening the ledger and before anything consumes it,
recording the ingest report (scanned/created/rejected, game count) in the run
log. Regression tests pl-22 (ingest before consumption) and pl-23 (backfill
teams derived after ingestion) added. Expected next real run: identities
resolve against the store data, backfill fetches last-20 per team, evidence
pass verifies, and windows populate.

### Test results (this revision)

- `tests/run-pipeline-tests.js`: **24 passed / 0 failed** (auto-run ordering +
  throttling + force, chunked repair progress 10/10/5, honest failed-chunk
  reporting, explicit-predictions single-call path, SofaScore auto-delete, block
  hygiene; CI workflow `.github/workflows/pipeline-tests.yml`).
- `tests/run-step4-tests.js`: **67 passed / 0 failed** (new `rj-2a-p` onProgress
  test, additive).
- Full suite run: Step 2 **77/77**, Part D **17/17**, Step 3 **340/340**, Step 4
  **66/66**, Part B close-out **44/44**, Part C close-out **59/59**, pipeline
  **15/15**.

## R2 durable backup (Step 6 pulled forward, director order 2026-12-11)

The ledger snapshot and the Step 4 repair records are now backed up to durable R2
storage automatically — they no longer live only in the phone:

- **Worker endpoint** `POST/GET /hist-sync/v1/{ledger|repair|status}` (new-worker.js):
  every POST stores a timestamped version plus a `latest.json` pointer under
  `hist/<user>/<kind>/` in the R2 `BRAIN_BUCKET`; at most 5 versions per user/kind are
  retained; GET serves the newest version. Auth uses the existing `X-Engine-User` key.
  Deploys automatically via the existing deploy-worker workflow.
- **App block `BB-HIST-R2SYNC-V1`** (index.html): `__bbHistR2Push(opts)` pushes both
  kinds; each kind only when its content fingerprint changed since the last successful
  push (fingerprint computed over content only — timestamps excluded so unchanged data
  is genuinely skipped), `force: true` overrides. `__bbHistR2Status()` and
  `__bbHistR2Pull(kind)` read the backup back. Failures are reported honestly per kind
  (`worker_base_url_unavailable`, `user_key_unavailable`, `network_error`, `http_*`).
- **Automatic**: after every successful pipeline run (including the auto-run on page
  open) the pipeline calls `__bbHistR2Push({ ledger })` and records `entry.r2Push`;
  failures are logged (`kind: "r2-push"`) and never block the pipeline result.

Recovery rule (tightened, director order 2026-12-11): **R2 is authoritative; the phone
is a fast cache.** If the phone's ledger/repair stores are empty, unreadable or corrupt
(cleared data, new device), the R2 backup is restored verbatim into their dedicated
keys (`__bbHistR2Restore`, run automatically as the pipeline's FIRST step, before the
ledger initializes). A VALID local store is always kept — it is the working copy and is
pushed back up. Backup pushes are immediate: after every pipeline run AND after every
completed repair run (wrapped `__bbHistRepairRun`, fire-and-forget, never alters the
run's own result). The ledger backup body is the FULL ledger snapshot (schemaVersion,
games, teams, reconstructions, meta) so a restore is byte-faithful; the repair backup
is the full repair state (records, runs, report). An invalid or corrupt backup body is
refused, never written. Failures are reported honestly per kind and recorded in
`BB_HIST_R2SYNC_V1` (`lastRestore`, `lastPush`).

NOT VERIFIED in the agent environment: a live push against the deployed Worker. The
owner-side check is simply opening the app — the top progress bar completes and the
tracker log shows a successful `r2-push` entry; `__bbHistR2Status()` (console) or the
Worker's `GET /hist-sync/v1/status` confirms versions accumulating in R2.

Tests: `tests/run-r2sync-tests.js` (31 tests, extracts the exact shipped block) covers
push/skip/force, honest failure reporting, failed-push fingerprint handling,
status/pull round-trip, restore (empty/corrupt/valid-local/invalid-backup/no-worker),
immediate push after a completed repair run, LS-key isolation and block hygiene; CI
workflow `r2sync-tests.yml`.

## SofaScore learner-batch purge + storage budget (director order 2026-12-11)

**Purge (director confirmed "yes purge them"):** the learner captured training batches
for the SofaScore-manual predictions that were already deleted; those batches are now
purged too, automatically on every page open (before the pick sweep), locally
(IndexedDB + fallback store) and in the R2 vault — through the learner's own deletion
machinery (`__bbALBridge.deleteBatches`, which queues the vault delete). Matching is
evidence-based only: a batch is removed only on (a) an exact `inputSource: "sofascore"`
stamp (every newly captured batch now carries `inputSource` from the same fetch-meta
that stamps tracker picks — forward protection), (b) an exact event id
(`batch.eventId`/`rawEventId` vs the backed-up deleted picks), or (c) an unordered
normalized team-name pair plus the same UTC event day. A dateless SofaScore identity
contributes NO pair key (the same teams meet repeatedly; a pair-only match would purge
batches it cannot pin to the pick). Batches matching nothing are never touched. Exposed
as `__bbHistPurgeSofascoreBatches()`; results are logged (`kind:
"sofascore-batch-purge"`).

**Storage budget:** a new pipeline `storage` step (after restore, before wire) measures
every localStorage key against a 3.5MB budget, reports the top consumers and the
hist-engine keys' sizes, and trims ONLY safe, R2-backed bookkeeping bulk: the pipeline
log (runs to 8, SofaScore backups to 4) and repair-run bookkeeping (runs to 2; records
and report untouched). The ledger and repair working copies are never trimmed here —
they are durable in R2 and their sizes are reported so over-budget growth is visible.
The big local consumers (tracker picks, learner batches) are R2/tk3-synced and are
deliberately NOT deleted silently.

Tests: pipeline suite extended 26 → 32 (pl-26..pl-31): purge matching by event id /
raw event id / pair+date / inputSource stamp, no invented matches, purge logging, no
identities → no deletions, storage audit measurement/trims, ledger-and-records
untouched.
