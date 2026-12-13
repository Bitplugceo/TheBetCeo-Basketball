# Step 1 Gap Report — durable R2 research archive + Decision 7 prediction snapshots

Produced 2026-12-12 (Operation Godfather repair directive, section E). This report
reconciles what MASTER-CHECKLIST.md previously claimed, what
STEP-4-HISTORICAL-REPAIR.md records, and what the current shipped source actually
contains. Every claim below was checked against the source in this repository at the
time of writing. Active Step 1 remains **IN PROGRESS**; nothing in this report
declares it complete, and no later step was started.

## 0. The contradiction, reconciled

| Source | Claim | Factual status |
|---|---|---|
| MASTER-CHECKLIST.md (before correction) | "hist ledger + repair snapshots auto-push to R2 … via `BB-HIST-R2SYNC-V1` + Worker `/hist-sync/v1/` (21/21 r2sync tests)" | **Not substantiated.** No `BB-HIST-R2SYNC-V1` block exists in `index.html`; no `__bbHistR2Push` writer exists; no r2sync test file exists in `tests/`. The claim was withdrawn from the checklist in this repair. |
| STEP-4-HISTORICAL-REPAIR.md | The Step 4 blocks — including `R2SYNC` — and their test suites/workflows were **removed by owner decision 2026-12-12**; Step 4 was abandoned, not completed | **Confirmed.** The retirement record is accurate. The section describing `BB-HIST-R2SYNC-V1` (line ~492) is explicitly historical text "as delivered before retirement". |
| `index.html` (current) | Cloud import reports "the R2 sync block is not loaded in this build" (line 37200); zero references to `/hist-sync` anywhere in the file | **Confirmed.** No browser-side R2 writer exists in the shipped build. |
| `new-worker.js` | Server-side `/hist-sync/v1/` endpoints exist (ledger, repair, picks, samples + ledger-chunk + picks-ingest) | **Confirmed.** Server-side foundation only. |

## 1. Browser-side R2 writers in the current shipped build

**None.**

- `BB-HIST-R2SYNC-V1` / `__bbHistR2Push` / `__bbHistR2Status` / `__bbHistR2Pull`: removed with the Step 4 retirement (owner decision 2026-12-12). `grep` over `index.html` returns zero hits for the block, the writer, and the endpoint path.
- The only remaining reference is the honest failure message at `index.html:37200` ("Cloud import unavailable: the R2 sync block is not loaded in this build."), which is correct behaviour, not a defect.
- What still exists browser-side is **device-local only** (see §10).

## 2. Server-side R2 endpoints (exist, unused by the shipped app)

`new-worker.js`, R2 binding `BRAIN_BUCKET` → bucket `thebetceobrain` (`wrangler.toml`):

- `POST/GET /hist-sync/v1/{ledger|repair|picks|samples}` — timestamped version per PUT plus a `latest.json` pointer under `hist/<user>/<kind>/`; newest version served on GET; at most `HIST_KEEP_VERSIONS = 5` versions retained per user/kind; `HIST_MAX_BYTES = 24 MiB`; optional gzip bodies.
- `POST /hist-sync/v1/ledger-chunk` — chunked ledger backups.
- `POST /hist-sync/v1/picks-ingest` — one-time repair-file import.
- Worker cron triggers exist (`*/5 * * * *`), but they do not orchestrate an archive migration.

**Nothing in the shipped `index.html` calls any of these endpoints.** They are a
server-side foundation without a client.

## 3. Archive categories actually written to R2 by the shipped system

**None from the application.** Server-staged settlement payloads under R2 `settle/`
are read by the settlement flow (per STEP-1-BASELINE.md §9.1), but the engine writes
no research-archive category to R2.

## 4. Archive categories with NO implemented writer

All of the Active Step 1 categories currently have no browser-side writer:

- Raw fixtures/scores; verified scores; quarter + regulation/OT period records
- Historical bookmaker lines and genuine odds
- Model calculations and experiment configurations
- Backtest results, settlements, threshold-experiment records
- Champion/challenger configs; approval and rollback history
- Decision 7 complete reproducible per-prediction snapshots in R2

## 5. Were actual R2 object contents and counts verified?

**No.** No verification of the R2 bucket's actual objects, counts or readability was
performed in this environment (requires deployed-Worker credentials; out of scope for
this repair). Any statement about live R2 contents remains **NOT VERIFIED**.

## 6. Does the client read back archived data and check integrity?

**No.** The retired `__bbHistR2Status`/`__bbHistR2Pull` read-back helpers are gone
with the R2SYNC block. No read-back or checksum verification path exists in the
current build.

## 7. Does an accepted-prediction gate wait for a stored, read-back, checksum-verified snapshot?

**No.** There is no such gate. Per the checklist requirement (Decision 7), an
accepted prediction should store its complete reproducible input snapshot in R2 and
have it read back and checksum-verified **before** being treated as accepted;
otherwise it remains an unpersisted preview. The current build has neither the
storage nor the gate. This requirement is **outstanding**.

## 8. Per-prediction retention: original input snapshot, exact ordered 20-game identities, formula version, configuration, market snapshot

Per STEP-1-BASELINE.md §9.1–9.2 (still accurate for the current build):

- **Present:** original timestamp, fixture/team/league/season identity, configuration fingerprints (`configFingerprint`, `dataSnapshotId`, `paramRegistryValues`), prediction text, bookmaker line/price, settlement provenance.
- **GAP:** the saved input snapshot retains **last-5 form series (with dates) and ≤12 H2H games — not the exact ordered 20 game records**. The main form series store values+dates, not per-game event IDs (IDs retained only for H2H). Exact historical reproduction of a pick's L20 window from stored data is therefore **not possible**; only a later-retrieved reconstruction from the device-local game index (`BB_QX_STORE_V1`/`BB_TEAM_RESULTS_V1`) is feasible, subject to index trimming and device locality, and must be labelled as a reconstruction.
- The Last-20 repair (PR #17 / this repair) makes the **live** window 20 games; it does **not** retro-fit stored prediction snapshots to retain 20 ordered identities. That remains a Step 1 deliverable.

## 9. Append-only versioning, correction lineage, retries, idempotency, durable orchestration

- **Server-side (partial):** the `/hist-sync/v1/` design is append-friendly (timestamped versions + latest pointer, capped retention) and the chunked-ledger endpoint exists. This is infrastructure, not a running archive.
- **Not implemented:** durable scheduled orchestration with queues, retries and idempotency for the **full archive migration**; append-only correction lineage for archive records; the Decision 7 acceptance gate (§7).
- **Browser-side:** the Step 3 ledger (`BB-HIST-LEDGER-V1`) has an op-ledger/merge design device-locally, but it is not pushed anywhere durable in this build.

## 10. Which old records are device-local, transient, trimmed or not recoverable

From STEP-1-BASELINE.md §9.1 (verified categories, unchanged by this repair):

- **Device-local only:** tracker state (`bb_engine_tracker_state_*`, mirrored to `/cloud-sync/v3`), durable mirror (`BB_DURABLE_V1`), game index (`BB_TEAM_RESULTS_V1`, trimmed oldest-first, not cloud-synced), OMEGA state (`BB_OMEGA_STATE_V1`, `BB_OMEGA_DB_V1`), BBAL learner DB (`BB_AUTONOMOUS_LEARNER_DB_V1`), tk3 cache, Step 3 ledger stores.
- **Transient:** `snapshot_*` localStorage keys (cleared on load; not an archive).
- **Permanently deleted by the Step 4 retirement purge** (`bbStep4RetirePurge`, flag `bb_step4_retired_v1`): every `BB_HIST*` store, all saved tracker picks, `BB_HIST_LEDGER_V1`, `BB_HIST_REPAIR_QUEUE_V1`, `BB_AUTONOMOUS_LEARNER_DB_V1` IndexedDB databases — on devices that loaded the retired build. Those records are **not recoverable** from the device; whether an R2 copy ever existed is NOT VERIFIED (§5).
- The application-owned historical/prediction/learner baseline is zero-data; the research steps that assumed a backtest archive were re-scoped by the 2026-12-12 roadmap re-render.

## Bottom line

Active Step 1 has a **Worker/R2 foundation and a zero-data application baseline** —
it does **not** have a completed durable research archive. The mandatory remaining
work is: (a) a browser-side writer (or server-side orchestrator) that actually
archives all categories in §4; (b) read-back + checksum verification before
acceptance (§6–7); (c) per-prediction snapshots that retain the exact ordered 20-game
identities (§8); (d) append-only lineage, retries, idempotency and durable
orchestration for the full archive (§9); (e) live verification of actual R2 contents
and recovery (§5). Until then, no prediction may be treated as Decision 7-accepted
for archive purposes, and Step 2 must not start.

## 11. Resolution status — 2026-12-12 (BB-ARCHIVE-V1 shipped)

Mandatory work (a)–(c) and the retry/idempotency part of (d) are now shipped in
`index.html` (block `BB-ARCHIVE-V1`) and test-verified by
`tests/run-archive-tests.js` (31/31):

- **(a) Browser-side writer:** `bbArchivePush`/`bbArchivePull` against the existing
  `/hist-sync/v1/` endpoints (`samples`, `picks`, `ledger` kinds), user-scoped via the
  `X-Engine-User` tracker key, canonical-JSON bodies, gzip over 60 KB, transient-only
  retries (502/503/504/429, 3 attempts), fail-closed on `maintenance_*` and 4xx.
- **(b) Read-back + checksum verification (Decision 7):** queued pick snapshots
  (`bb-archive-pick-v1`, queue cap 400) are pushed as `samples`, pulled back, and
  canonical-checksum-compared before `archive.status` moves `preview` → `r2_verified`;
  mismatch/no_backup keeps the queue and retries (boot + 10-minute interval).
- **(c) Per-prediction snapshots with exact ordered game identities:** every accepted
  non-shadow pick embeds its full config snapshot plus `windowIdentities` — the exact
  ordered L5/L10 overall rows, venue rows and H2H gate rows (eventId, date,
  competitionId, seasonId, venue side, scores) actually used at prediction time.
- **(d, partial) Retries/idempotency:** tracker (`picks` kind) and device game-index
  (`ledger` kind) backups fingerprint-skip unchanged content; fingerprints cover stable
  content only (wall-clock fields excluded). Full append-only lineage and durable
  server-side orchestration for the remaining archive categories remain open.

**Still open:** archiving for the remaining §4 categories (raw fixtures, historical
lines/odds, experiment configs, backtest results, champion/challenger configs,
approval/rollback history) and live verification of actual `thebetceobrain` contents
(§5). Step 2 must not start on the strength of this alone.

## 12. Update — 2026-12-13 (second review reconciliation, BB-ARCHIVE-V2)

A director-commissioned independent review accepted the writer and Decision 7 gate but
raised four blockers. Their status now:

1. **Archive completeness.** The tunable/experiment configuration snapshot is now
   archived (new `configs` hist-sync kind: resolved `TUNABLE_PARAM_REGISTRY` values with
   bounds + learned flags, device overrides, live config fingerprints;
   `bb-archive-configs-v1`, fingerprint-idempotent, boot + 10-minute schedule). The
   prediction/odds evidence per pick (market, line, capture context, window identities)
   is inside every `bb-archive-pick-v1` record. Raw backtest results, champion/challenger
   configs and approval/rollback history still have NO writer because those subsystems do
   not exist yet — they are Step 2+ deliverables and cannot be archived before they
   produce data. This is recorded as the honest remaining gap, not as completed work.
2. **Simulated tests are not live proof.** The sandbox has no network access, so the
   engine itself now carries the runtime evidence path: `bbArchiveLiveRoundTripProbe()`,
   surfaced as the **"R2 Round-Trip" button on the AFDB debug page**. One tap pushes a
   uniquely-tagged probe through the REAL Worker into R2, reads it back, checksum-matches
   it, and re-reads it a second time; every step logs to AFDB. The director should run it
   once after deploy — its SUCCESS/FAILED line is the live verification evidence for §5.
3. **Silent 400-record drop.** Fixed. Beyond 400 pending snapshots the oldest move to an
   800-record overflow reserve; the flush drains oldest-first in verified chunks of 100
   (each chunk push → read-back → checksum → clear, which also bounds bodies far below
   the Worker's 24 MiB limit). Nothing is ever silently discarded: at capacity the queue
   refuses and alerts loudly instead, and a failed/quota-blocked queue save is now an
   explicit alert, not a swallowed exception.
4. **Contradictory checklist wording.** The Active Roadmap status table row for Step 1
   now matches reality (writer shipped, remaining gaps named).

**On the review's "critical finding" (bb710 five-game caps):** verified against the
shipped source — `bb710RegulationRows` (`Math.min(5, …)`), `bb710FtSeries`
(`h2h.slice(0, 5)`), `bb710Parse` (`.slice(0, 5)`) and `apRICollectCandidate` all belong
to the **710 protected-edge veto/form gate** (audit-locked, `BB_710.recentWindow/h2hWindow
= 5`, director-ratified same-market veto policy) and the **AP Reverse Intel diagnostic
panel**. Neither is the prediction input path: `bbBuildUnifiedFullMarketSimulation`
receives already-computed projections (`opts.teamAFT/teamBFT`) whose inputs are the L10
recency blend, H2H ≤ 10 (`BB_H2H_WINDOW`) and shrunk venue evidence — all shipped. The
snapshot's window identities capture the full `overallGameRows5` array (legacy name; up
to 20 rows), so the exact 5 rows any gate consumed are a recoverable subset of the
archived evidence. No live-engine code was changed for this finding.
