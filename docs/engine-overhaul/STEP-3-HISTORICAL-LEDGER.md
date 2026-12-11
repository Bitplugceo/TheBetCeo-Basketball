# STEP 3 — CANONICAL HISTORICAL BASKETBALL DATA LEDGER (REV 5)

Status: IMPLEMENTED — DIRECTOR REV 5 CORRECTIONS APPLIED · Ledger schema `bb-hist-ledger-v1` · PR #13 (draft)

- Repository: `Bitplugceo/TheBetCeo-Basketball`, PR #13, branch `vibe/step3-hist-ledger-ca392e`.
- Starting HEAD SHA (Step 2 tip): `b8cceec823ccbe53cff3a51051967575c07fb744`.
- Rev 1 commit (preserved): `3e1f9237d4e4055b679daeefccef3a0c0b19aadf`.
- Rev 2 commit (preserved): `b52188f5ee8950f95f8d266e8ce6db89aebcbd95`.
- Rev 3 commit (preserved): `56d6d014c8324a2e374aa4e1f42248dde614e4da`.
- Rev 4 commit (preserved): `2d485fd718cf4fe12b733eb037b3325198cedd39`.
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

## 0b. Director rev-3 findings — resolution summary

| # | Requirement | Resolution |
|---|---|---|
| 1 | Documentation counts wrong | Fixed: `git diff --numstat b8cceec..b52188f` = 6 files, **7,243 insertions(+), 0 deletions(−)** (the rev-2 report's "7,283" was a mis-added total — its own per-file rows sum to 7,243). See §8. |
| 2 | Provider-record identity must survive rescheduling | Fixed: before creating a new canonical game, `findProviderRecordOwner` resolves the incoming `(providerName, providerRecordId)` against existing claims, scoped by competitionId+seasonId (provider-ID reuse across seasons is safe, test `res-14`). A rescheduled same-provider event — same UTC date beyond the 5 h window (`res-1`…`res-3`) or across a UTC date boundary (`res-4`) — is versioned as a correction on its existing game, never forked. Repeated ingestion after each reschedule is `unchanged` with no new version (`res-5`, `res-6`). A retrieval-time guard prevents an older re-delivered observation from dragging a rescheduled fixture's schedule backwards (test `res-9`…`res-13` permutation stability). Genuine doubleheaders with different provider event IDs stay distinct in every order (`res-7`, `res-8`). |
| 3 | Complete, internally consistent scores required | Fixed: eligibility now requires reconciliation status `reconciled` or `finals-only` — a truthy `scoresPresent` flag alone is never sufficient. One-sided scores are `score_basis:insufficient` (`sc-1`…`sc-3`); finals contradicting regulation+OT sums are `score_basis:inconsistent`, never `derivedProven` (`sc-4`…`sc-6`); provider disagreements on overtime (`sc-7`, `sc-8`) and period rows (`sc-9`, `sc-10`) are recorded as conflicts with both claims preserved. Incomplete period rows keep their nulls and are never manufactured (`sc-11`, `sc-12`). Valid regulation-only games reconcile (`sc-13`); finals-only bases stay eligible with the scoring convention explicitly unknown (`sc-14`, `sc-15`). Creation-time verification is derived, so an inconsistent/insufficient score set can never be stored VERIFIED. |
| 4 | Auditable score-conflict resolution path | Fixed: every conflict carries a stable `cf-` id (`cr-1`). `resolveScoreConflict(canonicalId, {rule, resolvedBy, reason, evidence})` accepts only rule `authoritative-provider-correction` with a VERIFIED evidence claim; unsupported rule, missing authority/reason, unknown evidence, non-VERIFIED evidence and no-open-conflict are all rejected (`cr-4`…`cr-9`). Resolution supersedes (never deletes) other claims, records who/why/when/rule/evidence, appends a named version and recomputes verification (`cr-10`…`cr-16`). A provider correcting its own record triggers automatic re-evaluation: the conflict closes only when all claims now agree, and never while any claim still disagrees (`cr-2`, `cr-3`). |
| 5 | Weak rel-4 reliability assertion | Fixed: replaced the count-based alternative with exact assertions — the original canonical ID remains retrievable (`rel-4a`), version history byte-identical (`rel-4b`), score contents identical (`rel-4c`), and the whole in-memory game deeply unchanged (`rel-4d`) after a failed storage write; the persistence-failure report itself stays separate (`rel-3`). |
| 6 | DeepSource: JavaScript / DeepSource: Secrets failures | Genuine JS issues fixed (removed dead expressions `retrievedAt: o.retrievedAt ? undefined : undefined` and `const gA = l ? null : null` in the test harness; removed unused `data` parameters from `pushVersion`/`mergeEnrichment`; documented the intentional best-effort no-op catch). Secrets: all 7,243 added lines scanned — no credentials, tokens or keys; the only opaque 40-hex strings are Git commit SHAs quoted in this report (classic Secrets false-positive trigger). The check was NOT suppressed; exact findings require the DeepSource dashboard (owner-gated). A reproducible CI run was added: `.github/workflows/step3-tests.yml` executes `node tests/run-step3-tests.js` on every push/PR (the repo's existing workflows are deploy/ops-only, which is why no Actions run fired for this PR). |
| 7 | Test the exact shipped code | The suite extracts the `BB-HIST-LEDGER-V1` block from the shipped `index.html` and runs it in a `vm` sandbox: **196 tests, 196 passed, 0 failed** (rev 3: 157, rev 2: 109). |

## 0c. Director rev-4 findings — resolution summary

| # | Requirement | Resolution |
|---|---|---|
| 1 | Team alias identity stable across name changes | Fixed: a provider team ID is now the identity anchor — keys for teams with a provider ID no longer contain the name (`bbt\|provider\|id:<id>`), so a rename keeps ONE canonical team, with the rename recorded in an append-only `nameHistory` (`ren-1`, `ren-2`). Existing rev1/rev2 ledger records keyed `bbt\|provider\|id\|name` are ADOPTED onto the stable id key without changing the canonical team and without deleting the legacy mapping (`ren-3`). Same name under different provider IDs stays distinct (`ren-4`); alias reassignment to another canonical team remains hard-rejected (`ren-5`, `ren-6`). |
| 2 | Canonical game ID invariant across rescheduling and ingestion order | Fixed: provider-event ownership is resolved BEFORE schedule-slot matching, so a rescheduled event can never be absorbed into an unrelated game occupying its new time bucket (`own-1`, `own-2`). The canonical anchor is the EARLIEST scheduled start ever reported for the event — a pure function of the observation set — and a game whose current slot anchor is later moves to that min-start slot ID, leaving an alias so every earlier reference still resolves (`maybeReanchor`). Cross-date reschedule permutations now resolve to the SAME canonical ID in both ingestion orders (`own-3`–`own-5`, `res-13`); alias resolution works through `getGame`/`getGameVersion`/`applyCorrection`/`resolveScoreConflict` (`own-7`). Reanchoring into an occupied slot is blocked and flagged, never merged or lost (`own-11`). |
| 3 | Stale / unknown-timestamp observations cannot overwrite newer data | Fixed: retrieval timestamps are never fabricated (unknown stays `null` — previously unknown became "now", making such observations look newest). Every overwrite is gated by a freshness check against the claim it would replace: `stale` (provably older) and `unorderable` (missing timestamps) observations overwrite NO score, status, venue, schedule, claim or metadata — they are preserved in append-only claim history with an explicit freshness label and one labelled version (`stale-1`–`stale-7`). A genuinely fresher correction still applies (`stale-8`) and stale data cannot fabricate conflicts or flip verification (`stale-9`). Second-source enrichment is now fill-only — it can complete missing values but never overwrite held values. |
| 4 | Score reconciliation with partial/conflicting period arrays | Fixed: a provider PERIOD-ROW disagreement no longer invalidates a valid full-time score — it is recorded as a `period_row_disagreement` conflict with both claims preserved, sets `periodDataConflicted`, and full-time verification/eligibility stand (`sc-9`, `sc-10`, `per-4`). New `periodEligibilityOf` distinguishes period-market eligibility (complete, unconflicted, reconciling rows) from full-time eligibility: incomplete rows → `period_rows_incomplete` (`per-1`, `per-2`), conflicted rows → `period_data_conflicted` (`per-4`), clean complete rows eligible (`per-3`). A valid full-time score is never invalidated merely because period data is incomplete. |
| 5 | Complete provider claim history in immutable snapshots | Fixed: every distinct observation received for a game is appended once to `providerClaimHistory` (deduplicated by content fingerprint) with freshness labels, scores, venue, status and schedule (`hist-1`, `hist-2`). Version snapshots now embed the complete provider claims, the claim history as of that version, and the conflicts — all deep-frozen (`hist-3`, `hist-4`). |
| 6 | Integrity reports must recompute and detect mismatches | Fixed: `integrityReport` now RECOMPUTES every version snapshot digest from its stored record and reports mismatches (`fp-8` tamper detection), and additionally detects silent current-state divergence from the latest snapshot (`fp-9`); per-claim `retrievalCount` bumps on idempotent re-retrieval are metadata, not divergence, and are excluded. Clean ledgers report zero mismatches/divergences (`fp-7`). |
| 7 | res-8 must genuinely reverse ingestion order | Fixed: the doubleheader test now ingests x→y and y→x in two separate ledgers and compares the resulting ID sets; previously both ledgers ingested in the same order and only the output array was relabelled. |
| 8 | Regression tests for every defect | Added sections 12–15 (34 new tests): ownership-first + order-invariant cross-date rescheduling (`own-1`–`own-11`), team renames/legacy adoption (`ren-1`–`ren-6`), stale/unknown-timestamp handling (`stale-1`–`stale-9`), claim history/snapshot immutability/tampered fingerprints (`hist-1`–`hist-4`, `fp-7`–`fp-9`) and period-vs-full-time eligibility (`per-1`–`per-4`). |
| 9 | Documentation and real test count | This section; the suite now runs **196 tests, 196 passed, 0 failed** against the exact shipped `index.html` block (rev 3: 157). |


## 0d. Director rev-5 findings — resolution summary

| # | Requirement | Resolution |
|---|---|---|
| 1 | Freshness: missing timestamp on EITHER side is UNORDERABLE; authorized manual override | Fixed: `freshnessVsClaim` now returns `unorderable` when the prior claim's OR the observation's retrieval timestamp is missing — such an observation can never overwrite anything (tests `fresh-1`–`fresh-3`; both-known stale/fresh in `fresh-4`, `stale-1`). The ONLY override path is the public `applyCorrection` API, which passes `authorizedOverride` into `applyCorrectionVersion`: an override of an unorderable comparison still applies, and is recorded in the version reason (`…:manual-authorized-freshness-override`) and in the claim history (`note: "manual-authorized-override"` with the actual freshness) (`fresh-6`–`fresh-8`). A fresh manual correction carries no override label (`fresh-10`); unknown games are rejected (`fresh-9`). Stale/unorderable observations never affect canonical identity or schedule anchoring: the reanchor calls were REMOVED from both stale ingest branches, `applyCorrectionVersion` only reanchors on provably fresh claims, and `maybeReanchor` itself now excludes claim-history entries whose freshness is not `fresh` (`own-11` rewritten, `own-6` rewritten). The verified-reobservation upgrade path is freshness-gated too. |
| 2 | Score reconciliation: one-sided components never "reconciled"; full-time results preserved | Fixed: `normalizeScores` separates CONTRADICTIONS (components that cannot coexist with the finals → `inconsistent`) from INCOMPLETENESS. One-sided finals / regulation / overtime / period-row components produce the new basis `components_incomplete`: never labelled `reconciled`, never `derivedProven`, but a valid complete full-time pair stays full-time ELIGIBLE (tests `scb-1`–`scb-5`). `eligibilityOf` accepts `reconciled | finals-only | components_incomplete`; `insufficient` / `inconsistent` stay ineligible. |
| 3 | Period reconciliation: complete rows must mathematically reconcile | Fixed: complete period rows are checked against three bases — the finals, the regulation scores (regulation-only rows, e.g. 2-period or 4-period competitions), or regulation + overtime. Rows matching none are a contradiction (`inconsistent`, full-time ineligible, `pb-4`). New stored field `periodRowsReconciled` (carried through both merge paths); `periodEligibilityOf` now requires it, not merely complete arrays (`period_rows_unreconciled`, `pb-6`–`pb-8`). Two-period rows summing to finals (`pb-1`), 4-period + explicit OT row summing to finals (`pb-2`) and regulation rows + separate OT components (`pb-3`) are all period-eligible. |
| 4 | Conflict resolution: reject VERIFIED claims with insufficient/inconsistent basis; no auto-resolution while period claims disagree | Fixed: `resolveScoreConflict` validates the evidence claim's ACTUAL reconciliation status and rejects `insufficient` / `inconsistent` bases with `evidence_claim_score_basis_invalid` (`crn-2`, `crn-3`), leaving the conflict open and the game untouched (`crn-4`). `claimsAgree` now includes period rows, so automatic resolution cannot fire while providers still disagree on period data even when full-time scores match (`crn-5`, `crn-6`); when all claims agree including rows, the conflict auto-resolves and `periodDataConflicted` clears (`crn-7`). A defined-rule resolution keeps both original claims and records who/why/what (`crn-8`). |
| 5 | Audit integrity: audit metadata in snapshots; fail-safe legacy adoption; claim metadata | Fixed: version snapshots now embed `duplicateFlags`, `reanchors`, `reanchorBlocked` and `exclusions`; because the snapshot digest covers the whole record, integrity recomputation detects tampering with any of them (`aud-1`–`aud-4`, `pb-8`). `ensureTeam` legacy-key adoption now collects EVERY legacy mapping for a provider team ID and FAILS SAFELY when they disagree on the canonical team — the observation is rejected (`team_identity_conflict:legacy_alias_mapping`), no team is created, no merge happens (`aud-5`, `aud-6`). Claim-history entries now carry competition, season, league and normalized/raw team identity metadata, frozen in snapshots too (`aud-7`, `aud-8`). |
| 6 | Regression tests for every defect | Added/rewritten sections 12 (rev-5 semantics), 16–20: freshness matrix + authorized override (`fresh-1`–`fresh-10`), one-sided components (`scb-1`–`scb-5`), period bases (`pb-1`–`pb-8`), conflict hardening (`crn-1`–`crn-8`), audit integrity (`aud-1`–`aud-8`), fresh-reanchor positive/block paths (`own-12`–`own-14`), and rewritten order-stability tests (`own-3`, `own-5`, `own-6`, `own-11`, `res-13`). |
| 7 | Documentation and real test count | This section; the suite now runs **238 tests, 238 passed, 0 failed** against the exact shipped `index.html` block (rev 4: 196, rev 3: 157, rev 2: 109). |

### Rev-5 test-fixture corrections found by the stricter reconciliation

The new exact period-basis reconciliation exposed a REAL defect in the rev-4 test fixture for the
`BB_TEAM_RESULTS_V1` adapter (section 8): its home period rows summed to 80 regardless of the
game index while the finals were `80+i`, i.e. the fixture data itself was internally inconsistent
and rev 4's weaker "rows exceed finals" check never noticed. The fixture was corrected
(`hp: [20+i, 20, 20, 20]`), and `src-4` now passes with the honest basis. This is direct evidence
that the rev-5 reconciliation catches inconsistencies the previous check missed.

### Rev-5 semantics note: canonical IDs under stale redelivery

Under rev 5 a stale (or unorderable) later observation NEVER reanchors a game. Therefore two
ingestion orders of the same {original, rescheduled} pair resolve to one game each with the same
final schedule, scores and verification, but each order keeps the canonical ID of the slot its
FRESH claims anchor to (`own-3`, `res-13` rewritten to assert per-order stability under repeated
re-ingestion instead of cross-order ID equality). A FRESH correction to an earlier start still
reanchors with an alias (`own-12`, `own-13`), and a fresh reanchor into an occupied slot is still
blocked and flagged, never merged (`own-14`).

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

Whole-PR figures are quoted from GitHub's comparison (== `git diff --numstat b8cceec..b52188f`).
NOTE: the rev-2 report printed "7,283" as the total — an addition error; its own per-file rows
sum to 7,243, which matches GitHub. Corrected figures:

Whole PR vs starting HEAD `b8cceec823ccbe53cff3a51051967575c07fb744` (at rev 2, `b52188f`):

| File | Insertions | Deletions |
|---|---|---|
| `index.html` | 1,314 | 0 |
| `tests/run-step3-tests.js` (new) | 531 | 0 |
| `tests/fixtures/league-registry.json` (new) | 1,222 | 0 |
| `tests/fixtures/step3-fixtures.json` (new) | 10 | 0 |
| `docs/engine-overhaul/STEP-3-HISTORICAL-LEDGER.md` (new) | 222 | 0 |
| `docs/engine-overhaul/STEP-3-COVERAGE-REPORT.json` (new) | 3,984 | 0 |
| **Total** | **7,243** | **0** |

Rev-2 delta vs rev-1 commit `3e1f9237d4e4055b679daeefccef3a0c0b19aadf`:
4 files changed, 772 insertions(+), 526 deletions(−).

Rev-3 delta vs rev-2 commit `b52188f5ee8950f95f8d266e8ce6db89aebcbd95`:
see the PR description for the exact per-file figures (index.html module block, test harness,
this report, new CI workflow, regenerated coverage report).

Rev-4 delta vs rev-3 commit `56d6d014c8324a2e374aa4e1f42248dde614e4da`: see the PR description.

Rev-5 delta vs rev-4 commit `2d485fd718cf4fe12b733eb037b3325198cedd39` (`git diff --numstat`):

| File | Insertions | Deletions |
|---|---|---|
| `index.html` | 142 | 56 |
| `tests/run-step3-tests.js` | 351 | 21 |
| `docs/engine-overhaul/STEP-3-HISTORICAL-LEDGER.md` | 51 | 5 |
| `docs/engine-overhaul/STEP-3-COVERAGE-REPORT.json` | 1 | 1 |
| **Total** | **545** | **83** |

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

**STEP 3 PARTIAL — REV 5 CORRECTIONS APPLIED, awaiting director re-review.** All rev-5 findings
fixed with regression tests (238/238 executed against the exact shipped block); the Step 2 freeze
(`OF-1`) and prediction-serving state are unchanged (`index.html` remains purely additive vs the
Step 2 tree; zero deleted lines vs baseline); PR #13 kept in draft. Not claimed PASS — independent
director review of the corrected implementation is required. No Step 4 work was started.

## 11. Rev 6 — director audit-correction round (Step 3, active)

Scope: corrections only, on `main`, per the director's Step 3 Rev 6 directive. Step 2 is
DEFERRED / NOT ACCEPTED (its files untouched); Step 4 NOT STARTED (no refetch, no L20
saved-prediction repair job). No prediction, serving, market, odds, settlement,
venue-prediction, freeze-gate or backup code was modified; existing raw stores
(`BB_TEAM_RESULTS_V1`, `BB_QX_STORE_V1`) were never written.

### Defects fixed (A–H)

- **A — Canonical fixture identity invariance.** `maybeReanchor` now computes the
  min-start anchor over the ENTIRE preserved claim set (fresh, stale, unorderable claims
  and stored provider claims). The anchor is a pure function of the observation set, so
  all 18 meaningful ingestion permutations of {original, rescheduled, stale,
  cross-provider} converge to ONE canonical identity (tests `perm-0..9`). Stale claims
  contribute to identity ONLY — never to schedule, scores, status, completion or
  verification. Documented deterministic fail-safe: a cross-provider observation beyond
  the 5-hour merge window is indistinguishable from a genuine doubleheader and is never
  merged (`perm-10`); the occupied-min-start-slot block remains (own-11).
- **B — Completion-time integrity.** New `detectCompletionConflict` /
  `reevaluateCompletionState` / `resolveCompletionConflict` (rule
  `authoritative-provider-correction`, requires a VERIFIED claim with a known
  completion). Cross-provider disagreement over KNOWN values is an explicit, typed,
  id'd conflict; both claims preserved; no silent first/earliest/latest pick. An open
  conflict makes the game ineligible (`completion_time_conflicted`) even with VERIFIED
  scores. Documented rule: a disagreement requires two differing KNOWN values — an
  unknown claim neither conflicts nor vetoes a known completion, and never manufactures
  one (`ct-1..18`, incl. before/at/after-cutoff boundaries, same-provider fresh
  correction, claims-coming-to-agree auto-resolution).
- **C — Partial period-row enrichment.** `mergePeriodRows` merges index-by-index only
  when row counts are equal (same period representation); fills nulls only; never
  overwrites non-null values; differing non-null values keep both claims and record a
  conflict; regulation-only vs regulation+OT arrays (different row counts) never merge;
  the merged basis is re-derived through `normalizeScores` so `periodsComplete`,
  `periodRowsReconciled`, reconciliation and period-market eligibility are recomputed
  (`pe-1..6`). Nothing manufactured.
- **D — Encapsulation.** `api.data` removed; `snapshot()` deep-clone accessor,
  `reconstructionCount()`, and a test-only `__testOnlyData` hatch gated by
  `opts.__testOnlyExposeInternals === true` (never set by production wiring). Mutating
  read-API results or snapshots cannot mutate the ledger (`enc-1..7`).
- **E — IndexedDB mirror.** Every durable mutation path (ingest, both store adapters,
  alias registration, corrections, score- and completion-conflict resolution, duplicate
  flag/resolve, reconstruction store) mirrors `{schemaVersion, mirroredAt, state}` to
  IndexedDB via the wiring; `persistence.mirror` reports writes/failedWrites/lastError;
  startup precedence: LocalStorage primary; recovery from the mirror only when
  LocalStorage is empty (legacy flat mirror format still readable); schema-mismatched
  mirrors detected as stale and never loaded (`mir-1..7`, Node fake-IndexedDB only).
- **F — Duplicate resolution.** `resolveDuplicateFlag` validates the counterpart flag
  BEFORE any mutation; `distinct-fixtures` releases both records;
  `same-fixture-exclude-other` keeps the selected record eligible and excludes the other
  via an active, versioned exclusion entry; both records carry decision, operator, time,
  reason and counterpart link; unresolved flags keep both records out of history; a
  failed resolution leaves BOTH ineligible (`dup-0..14`).
- **G — Raw observation preservation.** Every provider claim carries `rawScores` (deep
  copy including invalid/unparseable values); both store adapters embed the COMPLETE raw
  source record (`payload`) beside the stable `payloadRef`; normalization, corrections
  and merges never alter the raw snapshot (`raw-1..8`); source stores remain read-only.
- **H — Reconstruction revisions.** `storeReconstruction` is idempotent for identical
  fingerprints; a changed underlying history stores a NEW revision with
  `priorRevisions` lineage; `getReconstructionRevision` / `listReconstructionRevisions`
  retrieve every prior revision with exact game IDs and version lineage; the prediction
  snapshot is never overwritten (`rec-1..9`).

### Additional defect fixed during self-review

- Provider-claim aliasing: `newCanonicalGame` and `providerClaim` previously shared the
  same `obs.scores` / `obs.venue` object references with the canonical game, so later
  merges/enrichments mutated preserved claims in place. Both now deep-clone; claims are
  immutable evidence (caught by `pe-2` / `raw-4`, fixed with negative coverage).

### Tests and verification

- `node tests/run-step3-tests.js`: **319 passed / 0 failed** against the exact shipped
  block extracted from `index.html` (rev 5 baseline was 238; +81 rev 6 tests: perm-0..10,
  ct-1..18, pe-1..6, enc-1..7, dup-0..14, raw-1..8, rec-1..9, mir-1..7, plus rewired
  res-13/own-3/5/6/11 to rev 6 semantics).
- `node tests/run-step2-tests.js`: **77 passed / 0 failed**, Step 2 files untouched.
- `git diff --check`: clean.
- FNV fingerprints remain labelled non-cryptographic identity/change-detection
  fingerprints; no cryptographic-integrity claims added.

### Storage / IndexedDB behavior and limitations

- Primary store remains LocalStorage (`BB_HIST_LEDGER_V1`); the IndexedDB record is a
  best-effort mirror written AFTER each successful mutation, non-blocking, with failures
  surfaced in `persistence.mirror` (never reported as durable success).
- Startup: LocalStorage primary when readable; otherwise recover the latest mirrored
  state (including reconstructions) from IndexedDB; legacy flat mirror format readable;
  schema-mismatched mirror → `staleMirrorDetected`, never loaded.
- **NOT VERIFIED:** real-browser IndexedDB behaviour (quota, private mode, concurrent
  tabs). `mir-*` tests run against a fake IndexedDB in Node.

### Unresolved gaps (unchanged or newly explicit)

1. No completion timestamps in existing stores (by-design eligibility gap; Part B3
   below investigates every source and proposes rules — owner authorization required).
2. Competition→league crosswalk: tooling + coverage report DELIVERED (Part B1 below);
   the real ledger-side counts require the owner-browser run.
3. Team alias tables: candidate detector DELIVERED (Part B2 below); explicit merges
   still require documented evidence via the alias API.
4. Live provider backfill intentionally out of Step 3 scope.
5. Beyond-merge-window cross-provider matches split as a documented fail-safe; review
   workflow for such pairs is Step 4/5 scope.

**Status: STEP 3 COMPLETE — director acceptance received 2026-12-11 ("no more
reviews"). Honest limitations carried forward into Step 4: real-browser IndexedDB
behaviour NOT VERIFIED (Node fake-IDB tests only); no completion timestamps in existing
stores; no competition→league crosswalk; team alias tables need real provider data.**

---

## Close-out order Part B — delivered 2026-12-11 (shipped block `BB-HIST-CLOSEOUT-V1`)

New shipped block in `index.html` (read-only; no network; no production-store writes):

- **B1 Competition crosswalk** — `__bbHistCrosswalkBuild(ledgerApi, registryLeagues)`
  and `__bbHistCrosswalkFromRegistryText(registryJsonText, ledgerApi)`. A mapping
  requires a provider-competition-ID match AND a name match (competition name or token)
  against the Step 2 master registry; registry reject tokens block; collisions and
  mismatches are UNMAPPED with machine-readable reasons — never guessed. Coverage
  report: `docs/engine-overhaul/STEP-3-CROSSWALK-REPORT.json` (registry side real:
  306 leagues; ledger side must be produced by the owner-browser run below).
- **B2 Team alias candidates** — `__bbHistAliasCandidates(ledgerApi)` detects
  identical normalized names across different canonical teams and (defensively) a
  shared provider team ID across canonical teams. Output is CANDIDATE-only with an
  honest `fuzzy-name-only` evidence basis; nothing is ever auto-merged; explicit
  registration stays with the existing alias API.
- **B4 Storage self-test (real browser)** — two-phase console command using only its
  own dedicated key/database (`BB_HIST_SELFTEST_V1`, `BB_HIST_SELFTEST_DB_V1`):
  1. Open the live app, press F12 → Console, run:
     `__bbHistStorageSelfTest({ phase: "write" })`
  2. Reload the page (F5).
  3. Run: `__bbHistStorageSelfTest({ phase: "verify" })`
  It reports PASS/FAIL for: localStorage survival across reload, IndexedDB copy,
  simulated localStorage loss, recovery from IndexedDB; then cleans up its own records.
  **Real-browser result: NOT VERIFIED — owner must run the two commands above.**

Registry-side finding (CONFIRMED, from the real registry): 3 SofaScore competition-ID
collisions exist inside the registry itself; the crosswalk refuses to map any
competition whose ID is one of them (recorded in the coverage report).

## Close-out order Part B3 — completion-timestamp investigation (delivered 2026-12-11)

Director's order: investigate exactly what each provider in the codebase supplies;
report findings; if no genuine completion timestamp is available, propose a documented
rule for establishing eligibility, show its trade-offs, and **STOP for owner
authorization before implementing**. No rule has been implemented. Everything below is
code inspection of the shipped `index.html` blocks — CONFIRMED by direct read.

### What each source actually supplies

| Source (storage key) | Start time | Completion time | Evidence (shipped code) |
|---|---|---|---|
| Team-results store (`BB_TEAM_RESULTS_V1`) | `rec.t` — unix **seconds**, scheduled start | **None.** Ledger adapter hard-sets `completedAt: null` | `observationFromTeamResultsRecord` in `BB-HIST-LEDGER-V1` |
| Quarter store (`BB_QX_STORE_V1`, all `qx-*` namespaces) | `rec.t` — unix **seconds**, scheduled start | **None.** Adapter hard-sets `completedAt: null` | `observationFromQxRecord` in `BB-HIST-LEDGER-V1` |
| SofaScore paste flow | `startTimestamp` (unix seconds) kept by `ssSofaNormalizeEvent` | **None.** No `changeTimestamp` / `endTimestamp` / `finishedTimestamp` / `completionTimestamp` field is read anywhere in `index.html` (grep-verified); the normalizer preserves unknown raw fields but no consumer derives a completion time | `ssSofaNormalizeEvent`; repo-wide grep for the four field names returns nothing |
| Saved-prediction stores (`BB_AUTOPARLAY_V1`, learner ledger) | `eventDate` / capture time | n/a (predictions, not results) | Step 4 repair source registry |

**Consequence (CONFIRMED):** no genuine actual-completion timestamp exists anywhere in
the current data. Under the shipped eligibility rule (`completedAt` must be known and
strictly before the cutoff), every game ingested from the existing stores is **ineligible
for as-of history**, so production reconstructions built only from these stores have
empty L5/L10/L15/L20 windows. The stores' data is preserved; it is the eligibility gate
that excludes it.

### Implemented (director-authorized A+C) — eligibility rule for games without an actual completion timestamp

**Implementation status: IMPLEMENTED under explicit director authorization ("Go", close-out
B3 decision, this revision). The earlier stop-for-authorization state is superseded.**

**Option A — Scheduled start + bounded game-duration window.** A COMPLETED game whose
provider record contains final scores is eligible from `scheduledAt + BOUND` where BOUND
is a fixed ceiling (e.g. 3.5 h ≈ longest realistic basketball game incl. multiple OT +
delays), and never eligible before the scheduled start.
- Pros: recovers essentially all existing history; simple; deterministic.
- Cons: a postponed/re-scheduled game under its OLD start time could become "eligible"
  before it is actually played if a stale scores-bearing record existed (mitigated but
  not eliminated by requiring final scores); BOUND is an assumption, not evidence.

**Option B — Same-UTC-date rule.** Eligible only when the cutoff is on a strictly later
UTC calendar date than the scheduled start (plus final scores present).
- Pros: very conservative; a game cannot enter a reconstruction made the same day.
- Cons: loses same-day recency (hurts L10 quality for back-to-back predictions);
  still assumes scores present ⇒ game finished.

**Option C — Strict status quo + forward capture.** Keep `completedAt` unknown ⇒
ineligible. From now on, when the app observes a provider record transition to
`finished` (or a user paste marked finished), record the observation retrieval time as
completion *evidence* (labelled as such, never fabricated), making future games
genuinely eligible while all legacy history stays ineligible.
- Pros: zero leakage risk; evidence-based.
- Cons: all existing ~stored history remains unusable for L10/L15/L20 until re-captured
  with the new evidence path; the L20 saved-prediction repair goal is defeated for
  legacy snapshots.

**Decision (director): Option A + Option C combined, implemented in this revision.**
A+C recovers legacy history AND improves future integrity.

### What was implemented (this revision)

- `COMPLETION_BOUND_MS = 3.5 h` (ledger constant, exposed via `api.constants`): documented
  ASSUMPTION, never provider evidence. Comment-labelled in the shipped block.
- **Part A (legacy recovery):** in `eligibilityOf`, when `completedAt` is unknown but the
  game is COMPLETED with a valid score basis and a KNOWN `scheduledAt`, the game is
  eligible from `scheduledAt + COMPLETION_BOUND_MS` (strictly earlier than the cutoff),
  proof `"scheduled-start-plus-bound"`. Never eligible before the scheduled start; a game
  with unknown scheduled start stays ineligible (`scheduled_start_unknown`); a game whose
  bound window has not passed stays ineligible (`within_completion_bound_window`).
  `completedAt` is NEVER written; history rows carry `orderBasis:
  "scheduled-plus-bound-estimate"` and `orderMs = scheduledAt + COMPLETION_BOUND_MS`.
- **Part C (forward capture):** `recordCompletionEvidence()` — a fresh observation of a
  provider record in a finished state (creation, cross-provider enrichment, or correction)
  with a KNOWN retrieval time and no actual completion timestamp stores
  `completionEvidence` + append-only `completionEvidenceLog` (earliest observation kept as
  canonical; every entry labelled "NOT an actual completion timestamp"). Eligibility proof
  `"observed-finished-before-cutoff"` applies strictly after the observed time. Stale or
  unorderable observations never create or extend evidence (documented limitation). The
  VERIFIED-only gate is unchanged: PROVIDER_OBSERVED backfill games record evidence but
  stay out of form windows.
- **Precedence:** actual completion timestamp > observed-finished evidence >
  scheduled-start-plus-bound. Evidence at/after the cutoff vetoes nothing: the bound rule
  still applies on its own preconditions. The six-hour estimate remains removed; the
  unknown-`completedAt` ineligibility path remains for games without final scores.
- **Tests:** new section "DIRECTOR-AUTHORIZED A+C RULE" (ce-1..ce-14: evidence recording,
  precedence discriminator, strict boundaries, no-leakage reconstructions, snapshot
  integrity) plus reworked eligibility boundaries (elig-bound-recent/exact, elig-no-sched,
  elig-no-scores, ct-15/ct-15b, src-6 legacy recovery). Changed expectations are listed in
  the delivery report.
- **Limitations (honest):** BOUND is an assumption — a postponed game whose OLD scheduled
  slot carries final scores could be treated as finished before it actually was; this is
  the authorized trade-off of Option A. Ordering for bound-eligible games uses the
  documented estimate, so same-day ordering against known-completion games can be
  imprecise. Forward evidence only accrues from observations made after this revision;
  historical store data relies on the bound rule.
