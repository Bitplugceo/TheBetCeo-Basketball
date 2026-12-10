# STEP 1 — PRE-OVERHAUL BASELINE AND INVENTORY (BASKETBALL ENGINE)

Status: preservation and discovery only. No engine behaviour was changed in this step.
All line references below were verified against the baseline commit recorded in Section 1.
`index.html` = `index.html` (frontend, 39 script blocks), `new-worker.js` = `new-worker.js` (Cloudflare Worker).

---

## 1. Repository identity and baseline commit

| Item | Value |
|---|---|
| Repository | `Bitplugceo/TheBetCeo-Basketball` (https://github.com/Bitplugceo/TheBetCeo-Basketball) |
| Branch | `main` |
| Baseline HEAD SHA | `718b48803cc10c4a0a4caf59a9996b71abe9e61b` |
| Baseline commit message | `stats: fix 2H scored/allowed prefill dropping verified ledger rows (canonical competition identity + adjacent-season acceptance)` |
| Baseline commit timestamp | 2026-12-10T08:31:13Z |
| Working tree at audit time | Clean (no uncommitted changes) |
| Submodules / Git LFS | None |
| Deployment channel | GitHub Pages (auto-deploys on push to `main`) + Cloudflare Worker `thebetceo-engine` (deployed by `.github/workflows/deploy-worker.yml`) |

**Repository-name discrepancy note:** the Step 1 directive named `Bitplugceo/TheBetCeo-Basketball-v2`. That repository does not exist. The project owner confirmed the target is the existing `Bitplugceo/TheBetCeo-Basketball`. All work in this step was performed there.

**Tracked file inventory (12 files):** `index.html` (109,312 lines), `new-worker.js` (4,485), `sw.js` (240), `wrangler.toml`, `manifest.json` (empty, 0 lines), `.github/workflows/cloudbet-test.yml`, `.github/workflows/deploy-worker.yml`, `.github/workflows/worker-ops.yml`, `.github/ops/pending-op.json` (`{"sub":"repair","body":{"enabled":true}}`), `AUDIT_PROMPT.md`, `LEAGUES_AND_MARKETS.md`, and a stray binary `A7358954-0D25-46A3-BF5E-EE0894AA056F.JPG` (noted for later cleanup; deliberately not deleted in this step).

---

## 2. Backup tag and verification

| Item | Value |
|---|---|
| Tag name | `pre-engine-overhaul-step-1-20261210T083932Z` |
| Type | Annotated |
| Tag object SHA | `41e5d81f259906854400377a20b0c5b0005363d7` |
| Target commit | `718b48803cc10c4a0a4caf59a9996b71abe9e61b` |
| Remote verification | Verified via `git ls-remote --tags origin` — both `refs/tags/pre-engine-overhaul-step-1-20261210T083932Z` and its peeled `^{}` target resolve to the baseline SHA |
| Main-branch history | Intact; no force-push, no rewrite, no destructive commands used |

No prior tags existed in the repository before this one. The tag push (not a branch push) also triggered the Cloudbet coverage CI workflow, which passed (see Section 14).

---

## 3. Working-tree status

- `main` was in sync with `origin/main` at audit start; working tree clean; HEAD `718b488…`.
- The only mutation made in Step 1 before this document was creation and push of the annotated backup tag (Section 2).
- This commit adds only `docs/engine-overhaul/STEP-1-BASELINE.md`.

---

## 4. Source structure and execution entry points

### 4.1 Main prediction engine (`index.html`, browser)

| Concern | Location (line refs at baseline) |
|---|---|
| Engine run entry / orchestration | `bbRunEngineImpl` ~75440; run snapshot `AppState.predictionSnapshot` ~75452; run wrapper with paint clock ~75400 |
| Fixture retrieval | `loadFixtures` ~68607 (provider dispatch: ESPN, Sportradar, Incrowd-Euro, KBL); fixture option binding ~68470, ~68577 |
| Team identification / matching | `bbNameScore` ~5920; `bbStrictTeamNameMatch` ~6053; league boost `bbSportyLeagueBoost` ~6061; canonical competition identity `bbPaceAuditCompetitionIdentity` ~38915 |
| Historical match retrieval (ledger) | ESPN summary pipeline ~59239–59760 (`bbResolveTeamVenueIsHome` ~59312; ledger-row mapper `_mapSummaryToLedgerRow` ~59688); quarter-game canonical ingest ~10086–10130 |
| Form calculations | canonical five-event regulation ledger ~15600–15700; season/venue splits ~15682–15692; same-competition margin series ~3820–3860 |
| Full-game / team-total / handicap / winner projections | projection + market-row pipeline feeding `buildTrackedPickPayload` (~73926) and the results table; threshold machinery `computeEffectivePointThreshold` (referenced ~74131), `getLeagueEdgePointThreshold` (wrapped live at ~102958) |
| First/second-half and quarter calculations | `bbQuarterH1` / `bbQxQ4` helpers; QX store fill ~61760–61820; 2H prefill `bbPrefillSecondHalfInputs` ~73397 (callers 64232, 65966, 70422, 89054) |
| Highest/lowest quarter | QX store + `hqMarket` / `lqMarket` inputs (manual-entry fields; see Section 9) |
| Score simulation / probabilities | market simulation + probability fit surfaced in pick rows (`fullMarketSimulation`, `simulationProbability`, `probabilitySource` fields, payload ~74208+) |
| Edge / eligibility / integrity | edge + gate pipeline producing `gateClass`, `noPlayReason`, `marketIntegrity`; regulation-only integrity layer `installRegulationOnlyIntegrityLayer` ~108425 (`inspectInputs` ~108447, missing-series notice ~108689); Stage-10 canonical history `installBBStage10CanonicalHistory` ~108805 |
| Display/output | results table + `formatMarginPickForDisplay` (used in payload ~74230) |
| Known-issues ledger (in-app) | ~37275 (ISSUE-429-01, ISSUE-LEARN-01/02, ISSUE-REPAIR-01/02/03, ISSUE-WARM-01, ISSUE-RAID-01..05, ISSUE-UI-01) |

### 4.2 Worker and backend (`new-worker.js`)

| Concern | Location |
|---|---|
| Entry points | `worker_v3_default.fetch` / `.scheduled` (~4298–4310); scheduled cron (`*/5`) calls `sbGateCall(env, { op: "ensurealarm" })` |
| API routes | ~4301–4397: `/bb/*`, `/sporty/{list,event,find,health,book,booking,cache-status,warm,live}`, `/diag`, `/cloud-sync/v3/*`, `/learn-sync/v1/*`, `/cloud-sync` (legacy tracker v2) |
| Provider integrations | Cloudbet (`cbFetch` ~2474, `CB_MARKET_MAP` ~2519, `cbDeriveMarkets` ~2643, `cbAggregate` ~2752, `cbListRoute` ~2877, `cbEventRoute` ~2925); SportyBet legacy paths retained behind the `SB_GATE` pacing gate; ESPN used for stats only (frontend) |
| R2 binding | `BRAIN_BUCKET` → bucket `thebetceobrain` (`wrangler.toml`) |
| Durable Object | class `SportyBetGate`, DO name `sportybet-provider` (binding `SB_GATE`); pacing constants ~507–526 (gap floor 9 s, cooldown 60 s default / 900 s max, list-deep 5 consecutive → 4 h cooldown, lease TTL 60 s); warmer queue `warmQ` ~1140–1152; repair config/state 1155–1340; settle engine 1380–1480+; DO getter ~1780 |
| Repair engine (R2-only) | `sbRepListIds` ~1762; `sbRepRepairBatch` ~1701; runs on DO alarm 24/7, zero upstream bookie traffic; writes repaired twins beside sealed originals |
| Learn-sync v1 (R2 API) | ~4046–4296: `LEARN_V1_PREFIX = "learn/"` (~4046); endpoints `meta`, `batches` (list/all/ids/repaired/repairedids), `settle` (get/ack), `repair`, `settlecfg`, `delete`; caps: 200 rows/POST, 1.5 MB/row, list 5000 ids, all 3000 rows |
| Vault namespaces (R2) | `learn/<userKey>/b/` sealed original prediction batches; `learn/<userKey>/r/` repaired twins (never overwrite `b/`); `learn/<userKey>/settle/` staged settlement payloads; `learn/<userKey>/meta.json` learner meta (512 KB cap, rev-stamped) |
| Settlement process | DO settle scan/fetch pipeline ~1380–1480: scans `b/` batches for settle-due candidates, fetches results, stages payloads to `settle/`, client acks (`settleack`) delete after ingestion |
| Repair batch schema enrichment | `m.repairedInputs = { version, at, asOfMs, window, teamA{key,scored,allowed}, teamB{...}, complete, storedComparison{path,delta}, status, source:"worker_game_index" }` ~1740–1755 |

### 4.3 Frontend ↔ Worker sync

- Tracker cloud sync v3: `BB_TK3_BASE = TRACKER_API_URL + "/v3"` ~43546 (`/cloud-sync/v3`); manifest + chunked pick upload (`BB_TK3_DELTA_MAX_PICKS = 30`, bundles 256–400 KB); `bbTk3PushDelta` ~57289; server-state fetch ~57202; per-pick `snapshot` uploaded once per key (`hasSnap`), heavy fields stripped (`BB_TRACKER_HEAVY_FIELDS` ~34917); local chunk cache `bb_tk3:<user>:<kind>` ~43592; delete queue `bb_tk3_delq:<user>` ~43871.
- Learner batch vault sync: batches POSTed to `/learn-sync/v1/batches` (rows keyed `id`, `LEARN_BATCH_ID_RE`); repair enabled via `/learn-sync/v1/repair` → DO `repaircfg`.
- Legacy `/cloud-sync` (v2) still present (`TRACKER_API_URL` ~34759).

---

## 5. Active prediction calculation paths

All of the following are live in the browser at prediction time (verified in source at baseline):

1. Fixture pick → blank hold → stats fetch (ESPN / Sportradar / Incrowd-Euro / KBL) → canonical five-event regulation ledger build (~15600) and quarter ledger (~10086).
2. `bbPrefillSecondHalfInputs` (~73397) fills 2H scored/allowed from the verified ledger (canonical-identity + adjacent-season logic, commit `718b488`).
3. Projection pipeline per market (FT, H1, H2, team totals, H1 team totals, quarters, team quarters, HQ/LQ, winner, handicap) with recency weights, H2H support, injury multipliers, pace/volatility/blowout gates.
4. Live edge thresholds: `window.getLeagueEdgePointThreshold` is wrapped at ~102958–102975 to apply (a) BBAL threshold multipliers and (b) scoped thresholds; `bbMarginMarketThreshold` wrapped ~102945.
5. BBAL GUARD projection corrections applied per market (`g_bbAL.models`, `bbALAppliedCorrection`, `bbALModelVersion` fields in pick payload; margin overrides GUARD-only ~93751).
6. OMEGA facts blend into projections (`pipelineVersion` includes omega + `bbALAppliedCorrection` ~106501, ~106584); OMEGA trap can force no-play (~101200).
7. Integrity layer (`installRegulationOnlyIntegrityLayer` ~108425) + Stage-10 canonical history (~108805) gate the final output.
8. Settled picks feed: `bbAfterPickSettled` (wrapped at ~2573 to also call `godOnSettlement`) → tracker archive → BBAL/OMEGA training triggers (~103130, ~101303).

No calculation path was modified in Step 1.

---

## 6. Worker and backend architecture (summary)

- Single Worker script (`new-worker.js`) with one Durable Object (`SportyBetGate`) providing: upstream pacing/cooldown for SportyBet legacy routes, line-warmer queue (leased through the same gate, self-pausing on 19411), 24/7 repair engine and settlement engine on DO alarms, and repair/settle config ops.
- R2 (`thebetceobrain`) is the only durable server-side store: `learn/<userKey>/b|r|settle/`, `learn/<userKey>/meta.json`, plus aggregate/fixture caches (`sbCachePut`) for Cloudbet list/event data.
- Service binding `BB_ENGINE` → worker `bb-engine` with plain-fetch fallback (`bbFetch` ~6).
- Cron `*/5 * * * *` only arms the DO alarm (`ensurealarm`); all heavy work is alarm-driven inside the DO.
- Tracker pick storage is **frontend-first**: localStorage/IndexedDB → `/cloud-sync/v3` chunks. Learner batch storage is vault-first: `learn/<userKey>/b/`.
- Note: Cloudflare account ID `c5da7775c48475130285f1ebafd15c20` appears in plaintext in `deploy-worker.yml` (already public; hygiene note only — no secrets committed). `CLOUDBET_API_KEY` is a GitHub secret synced to the Worker by the deploy workflow.

---

## 7. Existing learners and their responsibilities

| System | Entry point | Runs where | Reads | Writes | Changes live predictions? | Auto-promotes? | Browser-open required? |
|---|---|---|---|---|---|---|---|
| **OMEGA** (`OMEGA-1.2-LEDGER-FACTS`) | closure ~97281; API `window.bbOmega` ~101999 | Browser | Tracker settled picks, game ledger | `BB_OMEGA_STATE_V1` (LS_KEY, 97282), IndexedDB `BB_OMEGA_DB_V1` store `kv` (97282), per-key `BB_OMEGA_KV_<key>` (durable-mirror skip-prefix 138), recovery checkpoint `BB_OMEGA_HIST_CP_V3` (97604) | Yes — learned blend/core weights feed projections (`coreWeight`, `memPredict`); OMEGA trap can force no-play (~101200) | Learns weights autonomously (autopilot level, boot-forced to 3 at ~103180); `runCoreLab` ~99648 (AUDIT-LOCKED #6 holdout), `coreCanary` ~99863. No config-lock promotion. | Yes (timers) |
| **BBAL / Autonomous Ledger** | module ~89111; `bbALTrainAll` ~94589; `bbALSetMode` ~96051 | Browser | Tracker market rows (pregame-eligible, settled) | IndexedDB `BB_AUTONOMOUS_LEARNER_DB_V1` (89111); meta incl. `mode`, `models` (91308–91310) | **Yes** — GUARD mode auto-applies proven threshold multipliers to `g_bbAL.thresholdMultipliers` (94675–94727) which scale live edge thresholds (102962–102975), and enables proven projection-correction models (`g_bbAL.models`); margin overrides GUARD-only (93751) | **Yes** — auto-apply with forward canary + auto-rollback (94680–94777); constants: `BB_AL_MIN_NEW_SETTLED = 12`, `BB_AL_MIN_THRESHOLD_EVENTS = 120` (89116–89117), multiplier range 0.8–1.2, delta gate ≥ 0.049 | Yes (training timers) |
| **GOD autonomy** | `bbGodAutonomyInstall` ~2408 | Browser | Proposal argument + settlement rows | `BB_GOD_CHANGE_LEDGER_V1`, `BB_GOD_AUTONOMY_STATE_V1` | Only if invoked with a proposal | `godProposeAndMaybePromote` (2456, AUDIT-LOCKED #47) promotes via `promoteConfigToLock` or `setTunableParam` — **but has no automatic caller** (only exposed as `window.bbGodAutonomy.propose`, 2564). `godOnSettlement` (2535) is observation-only. `godBackgroundTick` (2514, 120 s interval) calls `bbALRunAutonomousStep` — **which is not defined anywhere** (2 references, both guarded `typeof` calls → no-op) — and `bbOmega.autonomousStep`, which does not exist on the `bbOmega` API (~101999) → no-op. | Timer runs, but effective work is the OMEGA tick + BBAL scheduling |
| **Coordinate ascent tuner** | `runCoordinateAscentTuner` 23914 (called ~48568) | Browser (on run) | Tracker picks for league | Proposals under `BB_CONST_PROPOSAL_*` keys | No | **No** — persists proposals for human review in the Configs panel; rollback log `BB_TUNER_ROLLBACKS` (~23871) | Triggered by runs |
| **Backtest** | `bbBacktest` 79097, `bbBacktestFromTracker` 79200; self-test ~79831 | Browser | Tracker rows / supplied rows | Read-only analysis (+ market-disable reason "market disabled by backtest retune" ~31321 — a manual/retune path) | Indirect only | No | On demand |
| **Engine Health** | `getEngineHealthSnapshot` 45478 | Browser | Tracker + calibration metrics + storage estimate | Read-only UI | No | No | UI view |
| **Edge Lab** | modal `#bbEdgeLab` (CSS ~13526); alert dedupe key `BB_EL_ALERTED` (104832) | Browser | Tracker rows | Read-only research UI | No | No | UI view |
| **Config lock store ("champions")** | `promoteConfigToLock` 21406 (evidence gate `validateLockEvidence` unless `opts.force`); `promoteSearchReport` 21454; `addToLockShortlist` 21466 | Browser | evalResult evidence | `BB_LOCKED_CONFIG_V1` (~19947); shortlist `BB_LOCK_SHORTLIST_V1` (21236) | **Yes** — locked params override defaults at run time (`hasLockedConfig` 19995, `getLockedParam` 20002, consumed at 75480–75503) | Only via explicit calls; `promoteSearchReport`/`addToLockShortlist` have **no other callers** in the codebase; GOD's propose path is not auto-invoked (above) | n/a |

Also present (not promotion mechanisms): input-repair engine (`bbInputRepair`, ~90500–90640) writing `repairedInputs` layers; DO-side repair twin writer (Section 6); settlement staging engine (Section 6); DO line warmer.

---

## 8. Storage inventory

### 8.1 Browser stores

| Store | Location | Schema (verified) | Writer | Reader | Identity | Timestamps | Corrections | Durability |
|---|---|---|---|---|---|---|---|---|
| Tracker state | localStorage `bb_engine_tracker_state_<userKey>` (prefix 35017; fixed user key `THE_BET_CEO_KEY_H` 35020) | `{vId, sId, activePicks[], archivedPicks[], deletedSignatures[], stats{total,settled,wins,losses,pushes}, updatedAt, lineMemory{}}` (35068+) | `_saveTrackerStateToLocalUnsafe` 35386 (queued/serialized 35449), verified re-read ×3 | `AppState.tracker.state` getter (36720) | pick `pickId` (UUID) / signature; conflict resolution `resolveTrackedPick` 36136 | `updatedAt`, per-pick `createdAt`/`eventDate`/`settledAt` | Deletions reconciled across legacy keys before scoring (ISSUE-RAID-01, 37275) | Device-local; mirrored to `/cloud-sync/v3`; IndexedDB mirror below |
| Durable mirror | IndexedDB `BB_DURABLE_V1`, stores `ls` + `ledger` (132–620) | mirrors localStorage entries + op ledger | durable layer write path | `bbDurable.getBig` (used by `bbStoreLoad` 4829) | key | op ts | ledger replay | Survives localStorage eviction for protected keys; `SKIP_PREFIX = ["BB_OMEGA_KV_", "snapshot_", "BB_DUR_"]` (138) |
| Game index (FT) | localStorage/IDB big store `BB_TEAM_RESULTS_V1` (`BB_STORE_KEY` 4827) | `{games: {id: {h, a, t, ...}}, teams: {id: name}}` (merge 404–424; trim keeps newest by `t` 425–443, 4881) | `bbStoreSave` 4973 + ingest paths | `bbStoreLoad` 4829; `bbFreeStorage`/`trimTeamStore` 4868 trims oldest | game id | `t` | later writes overwrite by id | Device-local; **not** cloud-synced (NOT VERIFIED that any R2 copy exists) |
| Quarter game index | `BB_QX_STORE_V1` (135, 169, 548) | per-game canonical record (see 8.2) | `bbQxStoreSave` (ingest 10086–10130) | QX index readers (`bbQxIndex`, margin series 3820, repair harvest) | key `qx:<provider>:<competitionId>:<seasonId>:<leagueKey>:<gameId>` (10088) | `t` | overwrite by key | Device-local |
| Tracker tk3 cache | IndexedDB-backed `bb_tk3:<user>:<kind>` (43592) + `bb_tk3_delq:<user>` (43871) | `{v:1, user, manifestRev, lmRev, lm, chunks:{id:{rev,picks}}}` | `bbTk3CacheWrite` | `bbTk3FetchServerStateInner` 57202 | chunk id / pick key | manifest rev | tombstones + delete queue | Device-local cache of server state |
| Engine misc IDB | `BBEngineData` (34760) | async storage fallback KV | `readAsyncStorage` fallback | same | key | — | — | Device-local |
| Auto-Parlay IDB | `BB_AUTOPARLAY_DB` store `kv` (81176) | KV | AP module | AP module | key | — | — | Device-local |
| BBAL IDB | `BB_AUTONOMOUS_LEARNER_DB_V1` v1 (89111–89112) | batches, meta, fallback batches/meta | BBAL persist | BBAL train/restore | batch id / meta key | `capturedAtMs`, `eventDateMs`, settledAt | originals sealed; `repairedInputs` layer beside (never over) | Device-local; synced to R2 vault |
| OMEGA IDB | `BB_OMEGA_DB_V1` store `kv` (97282) + per-key `BB_OMEGA_KV_*` localStorage | OMEGA state/facts | OMEGA tick/train | OMEGA projections | key | fact ts | ledger-based | Device-local; durable-mirror protected |
| `snapshot_*` keys | localStorage | transient engine run snapshots | engine run | recovery paths | key | — | — | **Transient** — cleared on load (74398); protected from generic cleanup (138, 4908) but not a permanent archive |
| Line list cache | `BB_SP_LIST_CACHE_V1` (7420) | cached fixture list | list fetch path | list path | — | fetchedAt | overwrite | Device-local |

### 8.2 Canonical game-record schema (quarter ingest, `index.html` ~10086–10128)

```
{
  cs, competitionId, t, sty, ut, utn, rp (2|4 regulation periods), se, sy, fr,
  h, a,                     // home/away team ids (strings)
  hKey, aKey,               // namespace-qualified team keys "<ns>::<id>"
  ns,                       // namespace "<provider>|<competition>" or "sportradar"
  hr, ar,                   // home/away regulation scores (or final if periods invalid)
  hp, ap,                   // home/away period-score arrays (null if invalid)
  rv,                       // regulation periods verified
  pv: { ft, regulation, h1, h2, quarters },
  ot, rd, src (provider), fh, fa, sc,
  feedScopeVerified, feedScopeProvider, feedCompetitionCode, feedSeasonCode, feedScopeKey
}
```

Derived ledger rows additionally carry `isHome: true|false|null` (59504, 59699), `myFT/oppFT`, `h1/oh1/h2/oh2`, `q1–q4`, `oppQ1–oppQ4`, `teamId`, `opponentId`, `seasonId`, `seasonType`, `provider`, `paceAudit` (~59688–59718). **No arena, city, country, or neutral-site field exists anywhere in these records** (see Section 11).

### 8.3 Server-side stores (R2 via `learn-sync/v1`; contents NOT verifiable from this sandbox)

| Store | Key shape | Writer | Reader | Notes |
|---|---|---|---|---|
| Sealed prediction batches | `learn/<userKey>/b/<id>` | POST `/learn-sync/v1/batches` (rows ≤ 1.5 MB, ≤ 200/POST) | `GET /batches?all|list|ids|repaired` | Originals never overwritten by repair |
| Repaired twins | `learn/<userKey>/r/<id>` | DO repair engine (R2-only, alarm-driven) | `GET /batches?repaired|repairedids`; app prefers twins on restore | Never overwrites `b/` |
| Staged settlements | `learn/<userKey>/settle/<eventId>` | DO settle engine | `GET /settle[?ids=]`; deleted via `settleack` after client ingestion | Payload ≤ cap; `{v, at, source, league, eventId, payload}` |
| Learner meta | `learn/<userKey>/meta.json` (≤ 512 KB) | POST `meta` (rev-stamped, stale_meta 409 guard) | GET `meta` | Wraps `{rev, savedAt, meta}` |
| Repair index shards | Durable-Object storage `rep:idx/<league>` (1225–1231) | DO repair scan | `sbRepRecomputeForm` | Provenance of the underlying "worker game index" data: partially verified — shards are rebuilt by repair scanning; full upstream provenance NOT VERIFIED |

Per-batch record fields observed in the repair code (`sbRepRepairBatch` 1701–1760): `league`, `eventId`/`eventKey`, `capturedAtMs`, `eventDateMs`, `teamAId/teamAName`, `teamBId/teamBName`, `markets[] {marketKey, features{form, featureValues, diagnostics, formWindowDiagnostics}, repairedInputs}`.

**R2 object counts and bucket contents were NOT verified** — no R2 credentials or runtime access exist in this sandbox. Only the code-level schema is documented above.

---

## 9. Existing historical match and prediction data capabilities

### 9.1 Tracker pick record (one per market per run) — verified schema

Built by `buildTrackedPickPayload` (73926) → payload literal (74208+), pushed via `addTrackedPicks` (48640):

- **Identity:** `pickId` (crypto UUID, with deterministic fallback), `eventId`, `eventDate`, `league`, `competitionId`, `tournamentId`, `competitionName`, `seasonId`, `seasonType`, `homeTeam/awayTeam/homeId/awayId`, `fixtureLabel`.
- **Prediction:** `marketKey`, `marketName`, `side`, `projection`, `line`, `lineAtPick`, `decisionLine`, `rawLine`, `range*` fields, `predictionText`, `originalPredictionText`, `inputSource`, `edge`, `edgePct`, `winProbability`, `decisiveWinProbability`, `pushProbability`, `lossProbability`, `confidenceGrade`, `isLock`.
- **Price/lines:** `marketPrice`, `oppositePrice`, `noVigProb`, `edgeVsMarket`, `evPerUnit`, `priceFetchedAt` (epoch ms — genuine bookie price quote timestamp), `closingLine`/`clv` (null at creation; CLV machinery in Edge Lab), `latestSeenLine/latestSeenAt/lineMoveProxy`, `lineMemory` bucket at state level.
- **Provenance/config:** `modelVersion`, `pipelineCompatId`, `engineVersion/engineBuild`, `configFingerprint` (`getLiveConfigFingerprint`), `featureSchemaHash`, `dataSnapshotId` (`snap_<cyrb53 hash>` of the snapshot content, 74228–74241), `calibrationProvenance`, `sampleTier`, `projectionOnly`, `hasH2H`, volatility/injury/edge/line buckets, `restDaysA/B`, `startFinishA/B`, `marketIntegrity`, `quarterProjectionProvenance`.
- **Snapshot (original inputs):** `snapshot` object built at 73945–74060 and stamped `snapshot.capturedAt = nowIso` (74209). Contains: `parsed` input series as entered (FT/1H scored/allowed, H2H series, quarter series via `bbQxSnapshotSeries`), `lines` (all 14 final lines), `fixtureMeta`, injury multipliers + fetch-failure flags, `paramRegistryValues` (every `TUNABLE_PARAM_REGISTRY` value in effect for that league/market), `configSnapshot` (recency weights, h2hFactor, injuryMult, injuryOppBoostFactor), `contextData` (slim: last-5 scored/allowed arrays **with dates**, ortg5/drtg5/pace5, up to 12 H2H games with ids), build versions.
- **Settlement:** `resultStatus` (`"pending"` at 36128 → win/loss/push), `settledAt`, `settlementSource` (`"api"` / `"auto-backfill"` / manual — evidence ranking at 36110), `settledVersion`, `actualScore`, `settlementConflict {reviewRequired, reason, results[], evidence[]}` (36120s). Server-staged settlement payloads arrive via R2 `settle/` + client ack.

### 9.2 What this means for the historical last-20 project (documentation only — no backfill implemented)

| Requirement | Current capability | Verdict |
|---|---|---|
| Original prediction timestamp | `snapshot.capturedAt` (ISO) + `createdAt` + `priceFetchedAt` | PRESENT |
| Fixture/team/league/season identity | all present per pick (9.1) | PRESENT |
| Original prediction inputs | `snapshot.parsed` + `snapshot.contextData` | PRESENT — but **only last-5 series (with dates) and ≤12 H2H games are retained**, not last-20 |
| Original historical match IDs | **NOT fully present** — `contextData` keeps ids only for H2H games; the main form series store values+dates, not per-game event ids | GAP |
| Original configuration ID | `configFingerprint` + `dataSnapshotId` + `paramRegistryValues` | PRESENT |
| Original prediction result | `predictionText` + `originalPredictionText` + market/line/side | PRESENT |
| Original bookmaker line | `line` / `lineAtPick` / `rawLine` | PRESENT |
| Genuine bookmaker price | `marketPrice`/`oppositePrice` + `priceFetchedAt`; **note:** worker `(est)` fallback prices can enter the stash (audit Issue 15, unfixed at baseline — damage NOT VERIFIED) | PRESENT with caveat |
| Market quote timestamp | `priceFetchedAt` | PRESENT |
| Historical retrieval timestamp / provenance | `snapshot.capturedAt`; per-series `__bbSeriesSource` provenance in some paths; `inputSource` | PARTIAL |
| Settlement result | `resultStatus` + `settledAt` + `settlementSource` + `actualScore` (+ staged R2 payloads) | PRESENT |
| Team A/B last-20 eligible games strictly before cutoff | **Not stored per pick.** The game index (`BB_QX_STORE_V1` / `BB_TEAM_RESULTS_V1`) retains per-game records with timestamps and competition identity, so a **later-retrieved reconstruction** of last-20-before-cutoff is possible for as long as untrimmed index data exists locally — subject to index trimming (`trimTeamStore` 4868) and device locality. The DO repair engine already rebuilds as-of last-10 from its index (ISSUE-REPAIR-01/03), proving the pattern works for last-10. | PARTIAL — reconstruction feasible; original-game-id fidelity NOT guaranteed |
| Original-snapshot vs later-retrieval distinction | The sealed `snapshot` (inputs at prediction time) is preserved and hashed (`dataSnapshotId`); `repairedInputs` is a separate, versioned layer (`b/` vs `r/` twins). Any last-20 reconstruction would be a **counterfactual layer**, never the original inputs | INFRASTRUCTURE EXISTS; last-20 layer must be built as a separate versioned artifact |
| Immutability / dedup / versioning | `b/` sealed + `r/` versioned twins; pick identity by `pickId`/hash (`bbTk3PickHash`); no canonical cross-prediction game-record ID shared between picks yet (game index keys are per-store) | PARTIAL — a canonical permanent game record with immutable IDs does not exist yet |

### 9.3 Permanent-history requirements gap list (for a later step)

1. No canonical, permanent, device-independent game record exists (game index is browser-local and trimmed). 2. No per-pick storage of the exact ordered 20 match records used. 3. No L5/L10/L15/L20 derivation stored from a single snapshot (repair layer covers L10 only). 4. Venue: home/away team designation **is** currently stored on game records (`h`/`a`, `hKey`/`aKey`, derived tri-state `isHome` — see Section 11), but the provider's designation reliability is not independently verified, there is no explicit neutral-site flag, unknown-vs-neutral status cannot currently be reliably distinguished, and richer venue metadata (arena, city, country) is not stored; the future permanent archive must preserve and extend this venue information, overall last-20 histories must retain venue information for every available game, and separate home/away/neutral subsets may be derived where verified records permit. 5. No explicit "fewer than 20 eligible" status artifact (repair uses `complete`/`insufficient` flags — pattern to reuse). 6. Worker game-index provenance NOT VERIFIED end-to-end.

---

## 10. Historical timestamp and last-20 reconstruction capability

- **Original timestamps exist** for every tracked pick (`snapshot.capturedAt`, `createdAt`, `priceFetchedAt`, `settledAt`) — a cutoff can be established exactly.
- **Old predictions can be reconstructed** (inputs, config, line, price, settlement) from the tracker store + R2 vault, subject to device retention of `snapshot` (heavy snapshot uploaded once per key; `BB_TRACKER_HEAVY_FIELDS` stripped from lean uploads — snapshot availability on restored picks depends on `bbTk3LoadMissingSnapshots` having run; NOT VERIFIED how many historical picks actually retain snapshots server-side).
- **Exact historical reproduction of the *form game list*** is NOT possible from stored data (form series lack per-game event ids, except H2H). Any last-20 rebuild will be a later-retrieved reconstruction governed by the game index + cutoff, and must be labelled as such.
- **A future game entering an earlier snapshot is structurally prevented** in the repair pattern by `capturedAtMs` cutoff + target-event exclusion (`excludeEventId`, `bbEventStrictlyBeforeCutoff` ~3843); the same guards must be reused for last-20.
- UNKNOWN / NOT VERIFIED: actual record counts in R2, share of historical picks with intact snapshots, whether the worker game index covers all leagues and how far back.

---

## 11. Venue data inventory

- **Home/away designation:** yes — game records carry `h`/`a` (home/away team ids) and `hKey`/`aKey`; derived ledger rows carry tri-state `isHome` (true/false/**null** = unknown). Provider home/away resolution: `bbResolveTeamVenueIsHome` (~59312, ESPN); Incrowd/KBL ingest sets `hKey` from feed home/away. Live fixture side-role: `getFixtureSideRole` (~3931).
- **Neutral-site flag:** **NOT STORED.** `isHome: null` conflates "unknown" with "not applicable"; there is no explicit neutral marker anywhere in the schema.
- **Arena / city / country:** **NOT STORED** in any game record, ledger row, or pick payload. The only "venue" data in the codebase is venue-*derived* (home/away splits: `homeGameRows5`/`awayGameRows5` etc., 15687–15692, 59720; venue-role strings ~22962–22995) and the venue-form modulation params (~19649, ~19659).
- **Source of designation:** the upstream feed's home/away ordering (ESPN, Sportradar, Incrowd, KBL, Cloudbet). Reliability of each provider's designation is NOT VERIFIED from source alone (no runtime evidence collected in this step).
- **Inference policy:** the code does not infer venue when the feed lacks it; missing venue is explicitly filtered from error reports ("no venue in fixture data", ~6972).
- **Future venue retention:** fields (`venue`, `city`, `country`, `neutral`, `venueSource`, `isHomeReliable`) would need to be added to the canonical game record; ESPN/Cloudbet feeds expose some venue data at the fixture level (Cloudbet `venue` fields NOT VERIFIED; Incrowd direct access blocked in this sandbox — UNKNOWN). No venue change was made in this step (scope).
- **Future-archive venue requirements (documentation only):** the permanent historical game archive must preserve and extend venue information (existing home/away designation plus richer metadata where providers supply it); overall last-20 histories must retain venue information for every available game; separate home, away and neutral historical subsets may be derived where verified records permit; and retaining venue information does **not** automatically authorise venue adjustments in the champion prediction model — future backtests comparing venue-free and venue-aware candidates will determine its predictive usefulness.

---

## 12. Current configuration and champion inventory

Runtime values live in browser localStorage and CANNOT be read from this sandbox — **active vs default status is therefore NOT VERIFIED at runtime**; the inventory below lists every configuration surface with its code-level default and consumers.

| Config surface | Key / registry | Default source | Readers | Writers | Promotion risk |
|---|---|---|---|---|---|
| Tunable params (~59 documented params, incl. recency profiles, weights, thresholds, venue/home-court, H2H, injury multipliers, market limits) | `TUNABLE_PARAM_REGISTRY` (19240); persisted `BB_LEARNED_CONSTANTS` (21838/21880) | in-code defaults | `getParam`/`getTunableParam` (~20055+) throughout projections | manual UI; `setTunableParam` (20124, AUDIT-LOCKED #45) | manual only |
| League/market champions (locks) | `BB_LOCKED_CONFIG_V1` (19947); shortlist `BB_LOCK_SHORTLIST_V1` (21236) | none (empty by default) | `hasLockedConfig`/`getLockedParam` 19995/20002 → run-time override 75480–75503 | `promoteConfigToLock` 21406 (evidence-gated) / `saveLockedConfig` (manual) | GOD propose path exists but is not auto-invoked (Section 7) |
| Verified recency tunings | `BB_VERIFIED_TUNINGS`, `BB_VERIFIED_TUNINGS_FT`, `BB_VERIFIED_TUNINGS_H1` (read 75517; silo write 75543) | none | runEngine phase-2 setup | coordinate-ascent review flow (manual apply) | proposals are NOT auto-applied |
| BBAL runtime state | `g_bbAL` (mode GUARD default 89149; `thresholdMultipliers`, `models` seeded from `BB_AL_HARDCODED_DEFAULTS`) | hardcoded defaults | live threshold wrapper 102962; projection corrections | BBAL training auto-apply (94680, 94636) | **AUTO** (Section 13) |
| OMEGA state/level | `BB_OMEGA_STATE_V1` + KV keys | in-code | projections/blend | OMEGA tick; `setLevel` (boot-forced to 3, 103180) | AUTO learning of weights |
| Calibration | `BB_MARKET_ECE`, `BB_MARKET_CALIB_BINS`, `BB_PLATT_CALIB`, `BB_CALIBRATION_METRICS(_BY_LEAGUE)`, `BB_CONFIDENCE_MODEL_LIVE/_COEFF(_N)` | none | probability/calibration layer | OMEGA calibrate/refit | AUTO (learned calibration) |
| Tuner artifacts | `BB_CONST_PROPOSAL_*`, `BB_TUNER_ROLLBACKS` (~23871), `BB_TUNER_CANARIES`, `BB_OOS_VALIDATION_RESULTS`, `BB_RETRAIN_CHECKPOINT` (45509) | none | Configs panel | tuner | NOT auto-applied |
| Signal/overseer/Auto-Parley | `BB_SIGNAL_MODEL_LEARNED`, `bbOverseerLedger`, `bbOverseerPowers`, `BB_AP_REV_N`, `BB_AP_NOTIF_ASKED` | in-code | respective modules | respective modules | module-internal |
| Cloud/sync | `BB_CLOUD_URL/CFG/FULL/DIRTY/RESTORED`, `BB_SETTLE_SERVER_ENABLE_AT_V1` | — | sync layer | sync layer | no |
| Line cache | `BB_SP_LIST_CACHE_V1` (7420) | — | list path | list path | no |

**"Champion" definition check:** the only store that functions as an approved-champion store is `BB_LOCKED_CONFIG_V1` (+ verified-tunings silos). No candidate should be reported as a champion unless present there with `meta.lockedAt` and non-forced evidence (`meta.forced !== true` names it "UNVALIDATED (forced lock)" explicitly, 21426). Actual runtime champion contents: NOT VERIFIED (browser-local).

---

## 13. Automatic promotion mechanisms and freeze status

**Verified auto-promotion paths (live at baseline):**

1. **BBAL GUARD auto-apply** — `bbALTrainAll` (94589) in GUARD mode writes proven threshold multipliers directly into the live state (94680) with canary auto-rollback (94777); those multipliers scale live edge thresholds via the wrapper at 102958–102975. Proven projection models are also enabled live (`g_bbAL.models`, 94636 area).
2. **OMEGA autonomous learning** — autopilot level forced to 3 at boot (103180); OMEGA continuously learns blend/core weights and calibration consumed by live projections; its trap can force no-play.

**Existing "pause" controls and why they are NOT a safe freeze:**

- `bbALSetMode("OFF")` (96051) exists and is reversible — **but** a hardcoded boot script re-asserts `bbALSetMode("GUARD")` and `bbOmega.setLevel(3)` on every page load (103174–103184), and the 60-second autonomous cycle actively re-asserts `al.mode = "GUARD"` + level 3 if they drift (103103–103110). Setting OFF is therefore not durable without a code change.
- GOD's proposal API (`godProposeAndMaybePromote`) has no automatic caller, so GOD itself does not auto-promote (verified: only definition 2456 + exposure 2564).
- `bbALRunAutonomousStep` is called in two places but **is not defined** — those calls are inert no-ops (verified by search: 2 references total, both guarded).
- The Worker's repair/settle engines and the pending-op `{"sub":"repair","body":{"enabled":true}}` change training **data**, not live config; they do not promote thresholds or configs.

**Verdict:**

> **AUTO_PROMOTION_FREEZE_BLOCKED — SAFE REVERSIBLE CONTROL NOT ESTABLISHED**

Systems that can still change live behaviour automatically at baseline: BBAL GUARD (threshold multipliers + projection corrections), OMEGA (learned weights/calibration/trap). No freeze was applied and no code was changed, per the preservation scope. Establishing a durable freeze in a later step requires neutralizing the re-assert blocks at ~103103–103110 and ~103174–103184 (a code change that must be documented, reversible, and explicitly listed in that step's commit report).

---

## 14. Baseline test results

| # | Check | Command | Result |
|---|---|---|---|
| 1 | Script-block parse (frontend) | `node /tmp/step1_parse_test.js` (vm.Script over all `<script>` blocks) | **PASS — 39/39 blocks, 0 failures** (run against baseline `718b488…`, 2026-12-10) |
| 2 | Worker syntax | `node --check new-worker.js` | **PASS** |
| 3 | Service worker syntax | `node --check sw.js` | **PASS** |
| 4 | Matcher harness A | `node /tmp/mm/test.js` | **PASS — 14/14** |
| 5 | Matcher harness B | `node /tmp/mm/test2.js` | **PASS — 0 fails** |
| 6 | 2H prefill multi-provider harness | `node /tmp/euro/test3.js` | **PASS — ESPN raw, ESPN unbound, KBL canonical, Sportradar all fill 5/5; wrong-competition control correctly rejected** |
| 7 | CI: Cloudbet coverage test (workflow `cloudbet-test.yml`) | run `48506696877` (push of backup tag, 2026-12-10T08:39:36Z) | **SUCCESS** (2m5s) |
| 8 | CI: Pages build & deployment | run `48506924200` | **SUCCESS** |
| 9 | CI: Worker ops | runs `48506925861`, `48506878776` | **SKIPPED** (no matching op/paths — expected) |
| 10 | Build / lint / unit tests | n/a | **DO NOT EXIST** — repository defines no build, lint, or test runner; no package.json scripts; nothing to run |
| 11 | Worker runtime tests (DO/R2/routes in real runtime) | n/a | **NOT RUN** — requires Wrangler deploy credentials/Cloudflare runtime; not available in this sandbox. Worker routes are NOT runnable locally here. |
| 12 | Live worker / Cloudbet / provider probes | n/a | **NOT RUN for this step** — external network access from this sandbox is restricted to `web_fetch`; live-data verification was out of scope for preservation (see Section 17) |
| 13 | R2 bucket contents / record counts | n/a | **NOT RUN / NOT VERIFIABLE** — no R2 credentials in sandbox |

Backtest self-test (79831) and OMEGA `selfTest` exist as in-browser checks but were not executed here (no browser runtime in sandbox) — **NOT RUN**.

---

## 15. Known limitations

1. No build/lint/unit test infrastructure exists; correctness currently rests on in-browser self-tests, ad-hoc harnesses, and the Cloudbet CI workflow.
2. Game index and tracker state are browser-local first; game index is trimmed (`trimTeamStore` 4868) and not cloud-synced — long-horizon reconstruction depends on one device's retention.
3. Form series in pick snapshots lack per-game event ids (H2H excepted) → exact reproduction of the original form game list is impossible; only counterfactual reconstruction is possible.
4. `snapshot_` keys are transient (cleared at 74398) and are not a permanent archive.
5. Worker `(est)` fallback prices can enter the price stash (audit Issue 15, unfixed) — bookie-price fidelity caveat for any CLV/price research.
6. BBAL/OMEGA runtime values, R2 contents, and champion store contents could not be inspected from this environment (browser/cloud runtimes unavailable).
7. `manifest.json` is empty; stray binary JPG at repo root; Cloudflare account ID in plaintext in a workflow (public hygiene note).
8. 4 markets remain manual-only by prior decision (Team A/B Q1, Highest/Lowest Quarter) — not a defect, a documented acceptance.
9. Cloudbet `comp=` filter returns 0 events on `/sporty/list?comp=international-euroleague` (frontend unaffected; carried-over known issue).

---

## 16. Risks before the overhaul

1. **Auto-promotion is live** (Section 13): any Step-2+ experiment measuring prediction quality can be confounded by BBAL/OMEGA changing behaviour mid-experiment. A durable, verified freeze must be established (and its re-assert blocks neutralized) before controlled comparisons.
2. **Behavioural drift between devices/browsers:** learned state is device-local; two browsers can hold different learned weights and champions.
3. **Data loss surface:** `bbFreeStorage` trimming + 10h archive cutoff + transient `snapshot_` cleanup can silently reduce historical depth; the overhaul's permanent-history layer must move canonical data server-side before any destructive migration.
4. **Snapshot availability on old picks:** lean tracker uploads strip snapshots; restored old picks may lack original input snapshots (rate NOT VERIFIED).
5. **AUDIT-LOCKED lines** (e.g. #6, #45, #47, #70, #83, #109, #151) sit inside or adjacent to hot paths (OMEGA holdout, tuner setter, GOD promote, 2H prefill, tk3 mutex, health snapshot, threshold wrapper) — every future edit in those regions must respect the locks.
6. **Price fidelity:** fabricated `(est)` prices (Issue 15) would contaminate closing-line-value research if not filtered before the overhaul's price-based analyses.

---

## 17. Items that require runtime or provider evidence

- Actual contents/counts of R2 (`learn/**`), DO storage (`rep:idx/*`, warm/repair state), and tracker cloud chunks — requires Cloudflare access.
- Live values of all localStorage config/champion keys on the owner's browser — requires the running app.
- Coverage/behaviour of the worker game index (which leagues, how far back) — requires worker runtime logs/R2.
- Venue field availability from ESPN / Cloudbet / Incrowd feeds at fixture level (Incrowd direct access blocked to automated tooling) — requires provider probes.
- Share of historical picks whose `snapshot` survived lean uploads — requires tk3 server query.
- Reliability of each provider's home/away designation — requires paired-feed comparison.

---

## 18. Exact recommended next actions for Step 2

1. **Establish a verified auto-promotion freeze** — neutralize the GUARD/level-3 re-assert blocks (~103103–103110, ~103174–103184) behind an explicit, documented, reversible control; set BBAL mode OFF durably; verify by reading back `g_bbAL.mode` and `S.level` at runtime; list the change explicitly in the Step 2 commit report.
2. **Export and preserve learned state** — capture `BB_LOCKED_CONFIG_V1`, verified-tunings silos, `BB_LEARNED_CONSTANTS`, BBAL meta/changes/canaries, OMEGA state, and calibration keys from the owner's browser into a timestamped, non-secret artifact before any experiment.
3. **Stand up the canonical game record** — define the immutable per-game record (extending the Section 8.2 schema with venue fields, neutral flag, provenance, and version), hosted server-side (R2), with the browser game index demoted to cache.
4. **Design the last-20 snapshot artifact** — versioned, per-pick, referencing immutable game-record IDs, with strict `capturedAt` cutoff + target-event exclusion (reuse the repair guards), explicit `insufficient` status, and a hard separation from the sealed original snapshot.
5. **Filter fabricated prices** — drop `(est)`-suffixed quotes from the price stash (audit Issue 15) before any price/CLV-based step.
6. **Keep Step-1 guarantees** — the backup tag `pre-engine-overhaul-step-1-20261210T083932Z` pins the exact pre-overhaul behaviour; all later steps must diff against it.

---

*End of Step 1 baseline. No Step 2 work was started.*
