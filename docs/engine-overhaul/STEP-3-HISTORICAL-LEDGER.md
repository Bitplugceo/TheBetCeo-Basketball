# STEP 3 — CANONICAL HISTORICAL BASKETBALL DATA LEDGER (REV 2)

Status: IMPLEMENTED — DIRECTOR REV 2 CORRECTIONS APPLIED · Ledger schema `bb-hist-ledger-v1` · PR #13 (draft)

- Repository: `Bitplugceo/TheBetCeo-Basketball`, PR #13, branch `vibe/step3-hist-ledger-ca392e`.
- Starting HEAD SHA (Step 2 tip): `b8cceec823ccbe53cff3a51051967575c07fb744`.
- Rev 1 commit (preserved): `3e1f9237d4e4055b679daeefccef3a0c0b19aadf`.
- Step 2 preservation point intact: freeze gate `OF-1` (`index.html`, `ENABLED = true`), tag
  `pre-engine-overhaul-step-1-20261210T083932Z` untouched.
- Scope: Step 3 only. No Step 4 work was started.

## 0. Director rev-2 findings — resolution summary

| # | Finding | Resolution |
|---|---|---|
| 1 | Unverified PROVIDER_OBSERVED records could enter historical windows | CRITICAL — fixed: `VERIFICATIONS_ELIGIBLE = { VERIFIED }`. PROVIDER_OBSERVED records are preserved in the ledger but never enter form windows (test `elig-x7`, `qx-4`, `src-6`). |
| 2 | Six hours after scheduled start was treated as proof of completion | CRITICAL — fixed: the `MAX_GAME_DURATION_MS` bound and the `completed-start-plus-duration-bound` proof are REMOVED entirely. Eligibility now requires a KNOWN actual completion timestamp strictly before the cutoff (`eligibilityOf`). An elapsed schedule slot is never proof of completion (test `elig-x8`, `elig-proof-unknown`, `elig-delayed`). |
| 3 | Doubleheader IDs could change with ingestion order | CRITICAL — fixed: canonical IDs are now content-addressed (`slot key + time bucket`), a pure function of the observation's own scheduled start; proximity join (≤ 5 h) merges boundary-crossing reports of one fixture without ever creating duplicates. Verified across all 6 ingestion permutations of {game A, doubleheader B, cross-provider source of A} × 3 repetitions: identical record sets, IDs and ordered histories (tests `dbl-1`…`dbl-5`). |
| 4 | Existing team aliases could be reassigned to another canonical team | HIGH — fixed: `registerTeamAlias` now hard-rejects when the provider team identity is already mapped to a different canonical team (`alias_conflict_mapping_exists`); the existing mapping is never altered (tests `alias-3`, `alias-4`). |
| 5 | Existing-store ingestion did not map league IDs or team names | HIGH — fixed: team names are read from the source store's own `teams` map; the league key is set ONLY from an explicitly supplied competition→league crosswalk (`opts.competitionToLeague`); without a crosswalk the game keeps its provider competition id/name with `leagueKeyResolved=false` and is counted as `unattributedGames` — never misattributed to a league (tests `src-3`, `src-7`, `src-8`). The `BB_QX_STORE_V1` preservation gap is CLOSED: a read-only QX adapter now mirrors raw QX records (including overtime period rows) into the canonical ledger as `PROVIDER_OBSERVED` (tests `qx-1`…`qx-5`), and the browser wiring ingests both stores (test `wire-7`). |
| 6 | Several eligibility tests effectively tested the same condition | CRITICAL — fixed: section 1 now asserts exact expected canonical-ID sets for every boundary (before/at/after cutoff, in-progress, postponed, abandoned, incomplete, PROVIDER_OBSERVED, unknown completion, suspended, delayed) plus explicit per-boundary reasons and the away-team mirror (tests `elig-exact`, `elig-x1`…`elig-x10`, `elig-proof*`). |
| 7 | FNV fingerprints described too strongly | HIGH — fixed: every stored digest is renamed `*Fingerprint` with prefix `fnv1a32p-` and an explicit type field; `FINGERPRINT_NOTE` states they are non-cryptographic change-detection/identity digests, NOT cryptographic hashes and NOT tamper-evident; the shipped block makes no cryptographic-integrity claim (tests `fp-1`…`fp-6`). |
| 8 | Documentation changed-file/line counts did not match GitHub | MEDIUM — corrected with exact `git diff --numstat` figures (§9). |

## 1. Historical source inventory (unchanged from rev 1, plus QX adapter)

| Source | Location | Reused in Step 3 | Limitations |
|---|---|---|---|
| `BB_TEAM_RESULTS_V1` | LocalStorage + `BB_DURABLE_V1`/`ls` (`bbStoreLoad`/`bbStoreSave`) | Read-only adapter `ingestFromTeamResults` (names from store `teams`; league only via explicit crosswalk) | `t` is scheduled start, NOT completion; no venue; store trimmed/capped |
| `BB_QX_STORE_V1` | LocalStorage + `BB_DURABLE_V1`/`ls` (`bbQxStoreLoad`/`bbQxStoreSave`) | Read-only adapter `ingestFromQxStore` (rev 2): raw records with `hp/ap` period+OT rows, finals, `src/ut/utn`, names from `teams` | No verification flag → ingested PROVIDER_OBSERVED; no completion timestamp |
| `bb-durable-ledger`, `bb-durable-ls`, `bbal-batches`, `omega-kv`, `autoparlay-kv`, `bbengine-trackerstore` | IndexedDB archives (Step 2 export block) | Untouched | BBAL batch rows hold L10 snapshots only |
| Prediction snapshots | `bb_engine_tracker_state_*` + BBAL batches | Linked via `__bbHistReconstruct`; never mutated | — |
| 305-league registry | `select#leagueSelect` (306 options − placeholder) | Extracted verbatim (tests/fixtures/league-registry.json + embedded in wiring) | Membership ≠ coverage |
| Freeze gate `OF-1` | `index.html` head | Untouched | — |

## 2. Canonical ledger schema (`bb-hist-ledger-v1`, rev 2)

Implemented in the `BB-HIST-LEDGER-V1` script block at the end of `index.html` (extractable by
marker comments; the test suite executes that exact shipped code).

- **Identity**: `canonicalId = "bbg-" + fnv1a32p(slotKey + "#" + timeBucket)` where slotKey =
  `competitionId|seasonId|homeCanonicalTeam|awayCanonicalTeam|UTC-date` and timeBucket =
  `floor(scheduledAt / MERGE_WINDOW_MS)`. The ID is a pure function of record content —
  ingestion order can never change it. Same-fixture reports whose provider-reported starts
  cross a bucket boundary are joined by proximity (≤ 5 h, nearest match, deterministic
  tiebreak) instead of creating a second record. Doubleheaders (> 5 h apart) always land in
  different buckets and never join. `occurrenceBucket` and `joinedViaProximity` are recorded
  per game for auditability.
- **Status**: `SCHEDULED | IN_PROGRESS | COMPLETED | POSTPONED | CANCELLED | ABANDONED | UNKNOWN`;
  helper `mapProviderStatus()` maps SofaScore-style status types (suspended/delayed/interrupted →
  IN_PROGRESS — never completed).
- **Scores**: `finalHome/Away`, `regulationHome/Away`, `overtimeHome/Away` (only when supplied),
  `periodsHome/Away` (nulls preserved), `periodsComplete`, `quarterScoresVerified`,
  `derivedTotalHome/Away`, `derivedMargin`, `derivedProven`, `convention {finalIncludesOvertime,
  evidence}`. Nothing is manufactured from a bare final score.
- **Venue**: `{known, name, id, neutralSite}` — `neutralSite` only when explicitly stated
  (unknown stays `null`); metadata only, never read by any prediction path.
- **Provenance/versioning**: `providers[<name>]` claims (record id, retrieval time/count,
  status, verification, scores, venue, payload/payloadRef, `observationFingerprint`) and
  append-only `versions[]` (`version, at, reason, prevVersion, sourceObsFingerprint,
  recordFingerprint, fingerprintType, record<frozen deep snapshot>`).
- **Verification**: `VERIFIED | PROVIDER_OBSERVED | CONFLICTED | INCOMPLETE | UNKNOWN`.
- **Integrity digests**: all fingerprints are paired 32-bit FNV-1a (`fnv1a32p-`), explicitly
  labelled **non-cryptographic change-detection/identity digests — NOT cryptographic hashes,
  NOT tamper-evident integrity** (`FINGERPRINT_NOTE`; `integrityReport().fingerprintType`).

## 3. Storage, migration, reliability (rev-2 additions noted)

- Dedicated new store only: localStorage `BB_HIST_LEDGER_V1` + best-effort IndexedDB mirror
  (database `BB_HIST_LEDGER_V1`, store `ledger`). Existing stores are only READ.
- On-demand ingestion (`window.__bbHistLedgerIngestFromStores()`) now covers BOTH
  `BB_TEAM_RESULTS_V1` and `BB_QX_STORE_V1`; nothing runs at boot; no network calls; no timers.
- Idempotent: content fingerprints exclude retrieval timestamps and payload bodies, so
  unchanged re-retrieval is a no-op; storage failures reported via `persistence` +
  `console.warn`, never destructive.
- A record with no scheduled start cannot create a new identity slot (rejected with
  `scheduled_time_missing`); identity slots cannot silently grow UNKNOWN-DATE duplicates.

## 4. Eligibility and as-of reconstruction (rev 2 — strict)

`eligibilityOf(g, cutoff)` requires ALL of:
1. explicit `status === COMPLETED`;
2. `verification === VERIFIED` (PROVIDER_OBSERVED/CONFLICTED/INCOMPLETE/UNKNOWN never enter form);
3. no unresolved duplicate flag;
4. `scores` present;
5. **a KNOWN actual `completedAt` strictly earlier than the cutoff** (`proof: "actual-completion-timestamp"`). Exactly-at-cutoff → excluded (`completed_at_or_after_cutoff`). Unknown completion → excluded (`completion_timestamp_unknown`) **regardless of schedule age — the six-hour bound is gone**.

Reconstruction (`reconstructAsOf`) builds ONE ordered history per team (newest first by actual
completion; deterministic canonicalId tiebreak), derives nested L5 ⊂ L10 ⊂ L15 ⊂ L20 from that
same history, records per-game exact canonicalId + version + `versionFingerprint`, labels any
post-cutoff reconstruction `COUNTERFACTUAL_RECONSTRUCTION`, and never mutates stored prediction
snapshots.

**Consequence for existing data (honest):** `BB_TEAM_RESULTS_V1` and `BB_QX_STORE_V1` carry no
completion timestamps, so their records are preserved and provenance-tracked in the ledger but
yield EMPTY form windows until completion timestamps are captured by a future authorized step.
Reliability was chosen over volume, per the director.

## 5. League coverage

`coverageReport(registry)` over the 305 selector leagues: `NO_DATA | NO_VERIFIED_DATA |
INSUFFICIENT_DEPTH | COVERED` — COVERED requires stored proof of ≥ 1 team with 20 VERIFIED
completed games with KNOWN completion timestamps. Games without a resolved league mapping are
counted in `unattributedGames` and never attributed to any league. The committed
`STEP-3-COVERAGE-REPORT.json` is the fixture-generated demonstration run of the test suite; the
production report comes from `window.__bbHistCoverage()` owner-side.

## 6. Automated tests (executed against the exact shipped code)

`tests/run-step3-tests.js` extracts the `BB-HIST-LEDGER-V1` block from the shipped `index.html`
and runs it in a `vm` sandbox. Fixtures: `tests/fixtures/step3-fixtures.json`,
`tests/fixtures/league-registry.json`.

```
$ node tests/run-step3-tests.js
==============================================================
STEP 3 (rev 2) LEDGER TEST SUITE — shipped block extracted from index.html
==============================================================
PASSED: 109
FAILED: 0
ALL TESTS PASSED
```

Coverage highlights (rev-2 requirements): exact-ID eligibility boundaries incl. suspended,
delayed and unknown-completion games; delayed-completion inclusion (30 h after start, known
completion); 6 doubleheader ingestion permutations × 3 repeated ingestions with identical
record sets/IDs/histories; alias-conflict rejection with mapping preservation; existing-store
league/team mapping with crosswalk and unattributed counting; QX adapter (read-only, OT rows,
PROVIDER_OBSERVED, idempotent); fingerprint labelling; windows, corrections, leakage,
score/venue integrity, reliability, 305-league coverage, Step 2 freeze and wiring checks.

Limitation: real-browser IndexedDB mirroring must be confirmed owner-side
(`window.__bbHistLedgerStatus()` reports `indexedDbAvailable`).

## 7. Data-integrity report

- `integrityReport()`: version chains intact (0 breaks across all test corpora), conflicted /
  incomplete / provider-observed counted honestly, fingerprint type stated as non-cryptographic.
- Both store adapters proven byte-identical on their sources after ingestion and idempotent on
  the second pass.
- Stored reconstruction snapshots unchanged by later corrections (corr-4).

## 8. Exact changed files and diff figures (corrected — finding 8)

Whole PR vs starting HEAD `b8cceec823ccbe53cff3a51051967575c07fb744` (`git diff --numstat`):

| File | Insertions | Deletions |
|---|---|---|
| `index.html` | 1,314 | 0 |
| `tests/run-step3-tests.js` (new) | 531 | 0 |
| `tests/fixtures/league-registry.json` (new) | 1,222 | 0 |
| `tests/fixtures/step3-fixtures.json` (new) | 10 | 0 |
| `docs/engine-overhaul/STEP-3-HISTORICAL-LEDGER.md` (new) | 222 | 0 |
| `docs/engine-overhaul/STEP-3-COVERAGE-REPORT.json` (new) | 3,984 | 0 |
| **Total** | **7,283** | **0** |

6 files changed, 7,283 insertions(+), 0 deletions(-). Rev-2 delta vs rev-1 commit
`3e1f9237d4e4055b679daeefccef3a0c0b19aadf`: 3 files changed, 602 insertions(+), 316 deletions(−)
(`index.html` 332+/162−, `tests/run-step3-tests.js` 265+/150−, coverage report 5+/4−).

`index.html` remains purely additive vs the Step 2 tree (single appended script block; the
freeze gate, guard sites and all serving code are byte-unchanged). No historical record was
deleted or rewritten; no backup snapshot was merged; the Step 2 freeze remains active; no
prediction, model, market, settlement or venue-prediction code was touched.

## 9. Unresolved provider / historical-data gaps

1. No completion timestamps in existing stores → existing data is preserved but form windows
   stay empty until a future authorized step captures real completion times (by design, rev 2).
2. Competition→league crosswalk for existing-store records is not present in the repo; without
   it games stay `leagueKeyResolved=false` / unattributed (honest). Owner-side wiring can supply
   `window.__bbHistCompetitionToLeague`.
3. Team alias tables need explicit registration from real provider data; never name-inferred.
4. Live provider backfill (SofaScore/Cloudbet) intentionally NOT introduced in Step 3.
5. Owner-side browser verification (IndexedDB mirror, production coverage report) pending.

## 10. Final status

**STEP 3 PARTIAL — REV 2 CORRECTIONS APPLIED, awaiting director re-review.** All eight findings
fixed with regression tests (109/109 executed against the exact shipped block); freeze and
prediction-serving state preserved; PR #13 kept in draft. Not claimed PASS — independent
director review of the corrected implementation is required. No Step 4 work was started.
