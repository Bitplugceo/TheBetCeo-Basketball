# STEP 3 — CANONICAL HISTORICAL BASKETBALL DATA LEDGER

Status: IMPLEMENTED (foundation, on-demand ingestion) · Ledger schema `bb-hist-ledger-v1` · Committed on `main`

- Repository: `Bitplugceo/TheBetCeo-Basketball`, branch `main`.
- Starting HEAD SHA: `b8cceec823ccbe53cff3a51051967575c07fb744`.
- Step 2 preservation point intact: freeze gate `OF-1` (`index.html`, `ENABLED = true`), tag
  `pre-engine-overhaul-step-1-20261210T083932Z` untouched, all Step 2 artifacts unchanged.
- Scope: Step 3 only. No Step 4 work was started.

---

## 1. Historical source inventory (what exists, what is missing, what is reused)

| Source | Location (verified from source) | Shape | Reused in Step 3 | Limitations |
|---|---|---|---|---|
| `BB_TEAM_RESULTS_V1` | LocalStorage + `BB_DURABLE_V1`/`ls` big store; helpers `bbStoreLoad`/`bbStoreSave` (~index.html:4916–5125) | `{games:{<providerEventId>:{rp,t,ut,utn,se,sy,fr,h,a,hr,ar,hp,ap,ot,rd,fh,fa,rv}}, teams:{id:name}, quarantinedGames}` | YES — read-only ingestion adapter (`ingestFromTeamResults`) | `t` is the scheduled start (unix seconds), NOT an actual completion timestamp; no venue; no per-provider versioning; dedupe was implicit (by provider event id); conflicting duplicates moved to `quarantinedGames`; store is trimmed/capped (6k–12k games) |
| `BB_QX_STORE_V1` | LocalStorage + `BB_DURABLE_V1`/`ls` (~index.html:9701) | Quarter-score index keyed by fixture | Read target documented; adapter not wired in this step (same record family as above) | Same completion-timestamp gap |
| `bb-durable-ledger` / `bb-durable-ls` / `bbal-batches` / `omega-kv` / `autoparlay-kv` / `bbengine-trackerstore` | IndexedDB archives enumerated by the Step 2 export block (~index.html:109610) | Raw durable stores | Not modified; not read by the ledger in this step | BBAL batch rows contain L10 snapshot arrays, no L15/L20, and are per-batch captures, not a canonical ledger |
| Prediction snapshots | `bb_engine_tracker_state_*` (`activePicks`/`archivedPicks`, `snapshot` objects) + BBAL batch histories | Per-pick captures | Linked via the new reconstruction API (`__bbHistReconstruct`); never mutated | Historical predictions do not store a replayable ordered canonical history — that gap is what Step 3 fixes |
| 305-league registry | `select#leagueSelect` options (306 `<option>` minus placeholder) | `value` = league key, label = "Country - League" | YES — extracted verbatim into the ledger registry (tests/fixtures/league-registry.json, embedded in the wiring block) | Selector membership alone says nothing about historical coverage |
| Freeze gate `OF-1` | `index.html` head script (~1450–1530) | 25 guard sites + immutable gate | Untouched; Step 3 adds a new data-collection store only (consistent with Step 2's preserved data collection) | — |

Missing before Step 3 (now provided): canonical cross-provider game identity, immutable
provenance/versioning, actual-completion-timestamp modelling, strict as-of cutoffs, nested
L5/L10/L15/L20 derivation from one ordered history, counterfactual labelling, per-league
honest coverage accounting, deduplication with conflict preservation.

## 2. Canonical ledger schema (`bb-hist-ledger-v1`)

Implemented in the `BB-HIST-LEDGER-V1` script block at the end of `index.html`
(marker comments make the block extractable and testable verbatim).

**Canonical game record** (`data.games[canonicalId]`):

- A. Identity: `canonicalId` (`bbg-<16hex>`, deterministic FNV-1a over the fixture key string), `canonicalKeyString`, `competitionId`, `leagueKey`, `seasonId`, `seasonLabel`, `homeTeam`/`awayTeam` `{canonicalId, providerId, nameRaw, nameNormalized}`.
- B. Status: `status` ∈ `SCHEDULED | IN_PROGRESS | COMPLETED | POSTPONED | CANCELLED | ABANDONED | UNKNOWN`; `scheduledAt`, `completedAt`, `completionKnown`.
- C. Scores (`scores`): `finalHome/finalAway` (provider final), `regulationHome/regulationAway`, `overtimeHome/overtimeAway` (only when supplied), `periodsHome/periodsAway` (nulls preserved where the provider gave nothing), `periodsComplete`, `quarterScoresVerified`, `derivedTotalHome/derivedTotalAway/derivedMargin/derivedProven` (computed ONLY from proven component sets), `convention` `{finalIncludesOvertime: true|false|null, evidence}`. Missing quarters are never manufactured; a bare final score leaves `convention = {null, "unknown"}` and `derivedProven = false`.
- D. Venue (`venue`): `{known, name, id, neutralSite}` — `neutralSite` is stored only when a provider explicitly states it; unknown stays `null` and is never inferred. Venue is metadata only: no read path feeds it to any prediction input.
- Provenance/versioning: `providers[<name>]` `{providerName, providerRecordId, retrievedAt, retrievalCount, status, verification, scores, completedAt, scheduledAt, venue, payload | payloadRef, observationChecksum}`; `versions[]` `{version, at, reason, prevVersion, sourceObsChecksum, providers, recordChecksum, record(deep snapshot)}`; `currentVersion`; `conflicts[]`; `duplicateFlags[]`; `exclusions[]`.

**Verification states**: `VERIFIED`, `PROVIDER_OBSERVED`, `CONFLICTED`, `INCOMPLETE`, `UNKNOWN`.
An unverified record is never silently upgraded; upgrades happen only as new linked versions
with a recorded reason (e.g. a VERIFIED re-observation of the same provider record).

**Team identity**: canonical teams (`bbteam-<16hex>`) are created per (provider, providerTeamId,
normalized name) on first sight; merging happens ONLY through explicitly registered aliases
(`registerTeamAlias`, with `registeredBy` attribution). Look-alike names are never auto-merged.

## 3. Storage locations and migration

- New dedicated store ONLY: localStorage key `BB_HIST_LEDGER_V1` (primary, synchronous),
  mirrored best-effort to IndexedDB database `BB_HIST_LEDGER_V1` / store `ledger` (restored
  from on first use when LocalStorage is empty).
- No migration of existing stores: `BB_TEAM_RESULTS_V1`, `BB_QX_STORE_V1`, `BB_DURABLE_V1`,
  `BB_AUTONOMOUS_LEARNER_DB_V1`, `BB_OMEGA_*`, tracker stores are only ever READ. The
  ingestion adapter is invoked on demand (`window.__bbHistLedgerIngestFromStores()`), never at
  boot: zero impact on app start time and no background retrieval loops.
- Writes are idempotent: content checksums (`retrievedAt`/`payload` excluded) make repeated
  retrieval of unchanged fixtures a no-op (`action: "unchanged"`). Storage failures are
  reported (`persistence.lastWriteOk/failedWrites/lastWriteError` + `console.warn`) and never
  erase existing data.
- Rollback: the ledger is additive; removing the two new blocks (plus tests/docs) returns the
  app byte-for-byte to Step 2 state.

## 4. Provider-to-canonical identity mapping

- Game: `competitionId | seasonId | homeCanonicalTeam | awayCanonicalTeam | UTC date` →
  deterministic fixture key. Two verified starts in the same identity slot more than
  `MERGE_WINDOW_MS` (5 h) apart are distinct fixtures (doubleheaders) — occurrence numbers
  (`#2`, `#3`, …) are derived deterministically from the stored set by start-time order, so
  re-ingestion always maps to the same canonical game.
- Teams: per-provider keys with explicit alias edges (Section 2).
- `BB_TEAM_RESULTS_V1` mapping: provider `sofascore-team-results-store`, record id = store game
  id, `competitionId = rec.ut`, `seasonId = rec.se`, `scheduledAt = rec.t * 1000`,
  regulation `hr/ar`, periods `hp/ap` (nulls preserved), finals `fh/fa`,
  `verification = rv === true ? VERIFIED : PROVIDER_OBSERVED` (INCOMPLETE when no scores),
  `completedAt = null` (the store does not carry completion timestamps — preserved as unknown,
  see §5), `payloadRef = "BB_TEAM_RESULTS_V1#<id>"`.

## 5. As-of reconstruction (strict cutoff) and the completion-timestamp rule

`reconstructAsOf({homeTeamCanonicalId, awayTeamCanonicalId, cutoffMs, predictionId, predictionTimestamp})`:

1. Strict eligibility per game (`eligibilityOf`): explicit `COMPLETED`; verification `VERIFIED`
   or `PROVIDER_OBSERVED` (never `CONFLICTED`/`INCOMPLETE`/`UNKNOWN`); no unresolved duplicate
   flag; and completion provably before the cutoff:
   - known actual `completedAt < cutoffMs` (proof `actual-completion-timestamp`; a game completed exactly AT the cutoff is excluded);
   - else, a completed game whose `scheduledAt + MAX_GAME_DURATION_MS (6 h)` is still before the
     cutoff is eligible with proof `completed-start-plus-duration-bound` — a conservative
     provable bound, never stored as a completion time; anything more recent than that is NOT
     eligible because its completion before the cutoff cannot be proven.
2. One ordered history per team (newest first; ties broken by canonicalId for determinism).
3. Nested windows from the SAME history: `L5 ⊂ L10 ⊂ L15 ⊂ L20` (`deriveWindows`); fewer than
   20 eligible games yields honest actual counts (`windowCounts`, `availableCount`, explanatory
   note); nothing fabricated.
4. Output stores per game: canonicalId, exact version + version checksum, verification, both
   timestamps, eligibility proof. Whole-reconstruction `reconstructionChecksum` (deterministic).
5. Counterfactual labelling: any reconstruction performed after the prediction cutoff is
   `reconstructionType: "COUNTERFACTUAL_RECONSTRUCTION"` with `counterfactual: true`; it is
   stored under its own key in `data.reconstructions` and never merged into, or presented as,
   what the engine possessed at prediction time. Stored prediction snapshots are never mutated
   (proven by corr-4/leak tests).

Known data gap (honest): the existing `BB_TEAM_RESULTS_V1` store has no completion timestamps,
so its games are eligible under the provable 6-hour bound only. Step 4+ ingestion should capture
real completion timestamps so future records use the strict `actual-completion-timestamp` proof.

## 6. Deduplication and correction design

- Same provider record re-observed with identical content → no-op (`unchanged`); with changed
  content → new linked version (`provider_record_changed`), original preserved.
- Second provider, compatible scores → enrichment version; verification may rise only via
  recorded versions.
- Second provider, disagreeing scores → `CONFLICTED`, both claims preserved, conflict recorded
  with detail, game excluded from verified form selection until resolved. Nothing is silently
  chosen.
- Explicit cross-fixture duplicate review: `flagPotentialDuplicate` / `resolveDuplicateFlag`
  (resolutions: `distinct-fixtures` or `same-fixture-exclude-other`), both originals retained.
- Corrections: `applyCorrection(canonicalId, obs, reason)` appends a deep-copied version linked
  to `prevVersion`; version snapshots are frozen at capture time (deep copy), so earlier
  versions and stored prediction/reconstruction snapshots are bit-identical after any later
  correction (proven by tests corr-2/corr-4 and the snapshot-freeze fix).

## 7. League coverage report (305 leagues)

- `coverageReport(registry)` iterates the 305-key registry extracted verbatim from
  `select#leagueSelect` and reports per league: game counts, verified eligible counts,
  incomplete/conflicted counts, team counts, teams with verified depth ≥ 20, providers, last
  retrieval, recorded gaps, and a coverage class of `NO_DATA | NO_VERIFIED_DATA |
  INSUFFICIENT_DEPTH | COVERED`.
- COVERED requires stored proof of at least one team with 20 verified eligible completed games.
  Registry membership alone never implies coverage.
- Machine-readable full report: `docs/engine-overhaul/STEP-3-COVERAGE-REPORT.json`. The
  committed file is the fixture-generated demonstration run of the test suite (sandbox has no
  owner data): 1 COVERED + 1 INSUFFICIENT_DEPTH + 303 NO_DATA — i.e. **no real league is claimed
  covered**. The production report is produced owner-side by `window.__bbHistCoverage()` after
  `window.__bbHistLedgerIngestFromStores()` runs against the real stores.
- In-sandbox reality: the repo contains no owner historical data, so the honest current
  statement is that 0 of 305 leagues have verified historical coverage proven from repository
  data. Claiming otherwise would be fabrication.

## 8. Automated tests (executed)

Harness: `tests/run-step3-tests.js` — extracts the `BB-HIST-LEDGER-V1` block from the shipped
`index.html` (so it tests the exact published code), runs it in a `vm` sandbox, and executes the
required matrix. Fixtures: `tests/fixtures/step3-fixtures.json`, `tests/fixtures/league-registry.json`.

Executed result (this working tree):

```
$ node tests/run-step3-tests.js
PASSED: 78
FAILED: 0
ALL TESTS PASSED
```

Coverage of the required matrix: eligibility (7 cases + proof labelling), window construction
(L5/L10/L15/L20 newest-first, nested sameness, short-history honesty, no double counting),
identity/corrections (duplicate→one fixture, doubleheaders distinct, conflict flagged + both
claims kept + excluded from form, alias mapping without unrelated merges, correction→new version,
original retrievable, stored snapshots unchanged, version chains intact), no future leakage
(post-cutoff exclusion, COUNTERFACTUAL label, exact IDs+versions retained, deterministic
checksum, future-cutoff not counterfactual), score/venue integrity (OT vs regulation preserved,
missing quarters not manufactured, neutral-site never inferred, venue does not affect form,
unknown convention flagged), reliability (idempotent re-retrieval, failed retrieval harmless,
storage-failure reporting + survival + recovery, source store byte-identical after ingestion,
read-only adapters), coverage (305-leaguereport, honest classes), and Step 2 preservation
checks (gate present with `ENABLED = true`, 25 guard sites intact, no guarded-store writes from
the new code, new store namespaced, no prediction/market/settlement writes).

Note: Node vm tests cover the ledger logic end-to-end; real-browser IndexedDB mirroring must be
confirmed owner-side (`window.__bbHistLedgerStatus()` reports `indexedDbAvailable`).

## 9. Data-integrity report (from the executed run)

- `integrityReport()` over the test corpus: 0 version-chain breaks, checksummed version
  snapshots, conflicts/duplicates/incomplete counted honestly.
- Ingestion of a `BB_TEAM_RESULTS_V1`-shaped store: source object byte-identical after
  ingestion (read-only proven); 7/7 records preserved; the scoreless record classified
  `INCOMPLETE` and excluded from completed form history; second pass fully idempotent.
- Excluded engine areas — diff audit vs `b8cceec`: **1 file changed (`index.html`), purely
  additive (1,094 added lines, 0 deletions), single hunk at end of file (`@@ -110732,5
  +110732,1149 @@`). Zero hunks touch prediction calculations, BBAL/OMEGA settings, model
  weights, markets, settlement, lines, league selection, venue logic or the freeze gate.**
  New files: `tests/`, `docs/engine-overhaul/STEP-3-*`. No historical record was deleted or
  rewritten; no backup snapshot was merged; the freeze remains active.

## 10. Unresolved provider / historical-data gaps

1. No actual completion timestamps exist in current stores → eligible history relies on the
   documented 6-hour provable bound; Step 4+ should capture real completion times.
2. `BB_QX_STORE_V1` ingestion adapter is specified but not wired in this step (its record
   family matches the team-results adapter; wiring it touches the live quarter-score path, so
   it was left for a separately authorized step).
3. Team aliases require explicit registration; existing stores carry only numeric provider ids
   (names live separately in `teams`), so cross-provider alias merging is NOT performed
   automatically — correct-by-design, but owner/provider data is needed to build alias tables.
4. Live provider retrieval (SofaScore/Cloudbet backfill) is NOT introduced in Step 3 (no new
   network paths, per scope); the ledger ingests from existing stores. Historical depth
   therefore equals whatever the stores already hold.
5. Real-browser IndexedDB mirroring and owner-side coverage report remain to be executed
   (`__bbHistLedgerStatus`, `__bbHistCoverage`).

## 11. Changed files

- `index.html` — appended `<script id="bbHistLedgerStep3">` block (ledger module + wiring) before `</body>`. Additive only.
- `tests/run-step3-tests.js` — new test harness.
- `tests/fixtures/step3-fixtures.json`, `tests/fixtures/league-registry.json` — fixtures (registry = the 305 selector leagues verbatim).
- `docs/engine-overhaul/STEP-3-HISTORICAL-LEDGER.md` — this document.
- `docs/engine-overhaul/STEP-3-COVERAGE-REPORT.json` — machine-readable 305-league coverage report (fixture-generated demonstration run).

## 12. Final status

**STEP 3 PARTIAL** — the canonical ledger, versioning, deduplication, as-of reconstruction,
nested L5/L10/L15/L20 derivation, coverage reporting and all 78 automated tests are complete
and passing; the Step 2 freeze and prediction-serving state are untouched. PARTIAL rather than
PASS because (a) the sandbox holds no owner historical data, so real-league coverage cannot be
proven from here (all 305 honestly report NO_DATA in the demonstration report), and (b) items
§10.2–§10.5 (QX adapter wiring, alias tables from real provider data, live backfill decision,
owner-side browser verification) require either owner-side execution or a separate director
authorization. No Step 4 work was started.
