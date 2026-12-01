# BB Engine — Corrected 134-Issue Post-Fix Status and Permanent Completion Plan

**Review date:** 1 December 2026  
**Fixed upload reviewed:** `FIXED HTML.txt`, `Fixed bb fetch.js`, `manifest.json.txt`, `sw.js`  
**Original baseline:** `BB.zip` (`BB.txt`) and `bb-fetch.zip` (`bb-fetch.js`)  
**Purpose:** Make the 116 source-level passes explicit, identify the 15 primary remaining implementation issues, separately track the regression and missing-asset dependency, and state what is required to close every issue permanently.

> **Important accuracy note:** “116 fixed” means the corresponding correction is present in the supplied source and the specific original defect was not found in the inspected path. It does **not** mean 100% runtime behavior has been proven. The browser end-to-end matrix, provider integration tests, IndexedDB fault injection and live Worker/backend checks have not been executed. The 116 are source-review PASS, pending their listed acceptance tests.

## 1. Correct count — no hidden issues

The previous report's arithmetic was correct but its “15 remaining” phrasing was not explicit enough. The 134 issue IDs divide into these disjoint groups:

| Group | Count | Meaning |
|---|---:|---|
| **Source-review PASS** | **116** | Fix is present in the uploaded source; runtime acceptance tests still required. |
| **Primary implementation backlog** | **15** | Fourteen partial fixes plus Issue 69, which remains not fixed. |
| **Additional implementation regression** | **1** | Issue 18: a new mismatch in the training/live lookup keys must be corrected. |
| **Asset package / verification gap** | **1** | Issue 102: manifest/SW reference icons, but the binary icon files were not uploaded. |
| **Closed by agreed design** | **1** | Issue 121: retain regulation-only analytical modelling; do not add a universal OT allowance. |
| **Total** | **134** | Every issue number 1–134 appears exactly once. |

**Therefore:** the 15 primary remaining items are Issues 5, 16, 24, 25, 35, 40, 43, 50, 61, 69, 80, 89, 99, 101 and 115. There are also two separately tracked blockers: the Issue 18 regression and Issue 102 assets. In total, **17 issue records are not yet accepted** (15 + 1 regression + 1 asset gap). Issue 121 is closed by design.

## 2. The 116 source-review passes — explicit issue register

Every number below has an individual “FIXED IN SOURCE — runtime regression proof outstanding” verdict and its own source evidence and acceptance test in the detailed issue-by-issue section later in this report. This register is here so that no part of the 116 is implied or omitted.

| Issue | Original finding | Current classification |
|---:|---|---|
| 1 | Handicap edge mixes home and Team A perspectives | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 2 | Winner leg of Winner & Total is stamped from the wrong perspective | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 3 | Simulation margin re-centering uses incompatible margin perspectives | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 4 | Trap-gate sample statistics API is incomplete | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 6 | OMEGA Core Lab holdout can include outcomes unavailable at prediction capture | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 7 | Winner & Total settlement treats any total push as a combined-market push | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 8 | NCAA fuzzy team matching admits prefix-school lookalikes | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 9 | Finished Euro/KBL games without scores can become synthetic 0–0 finals | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 10 | NCAA verified second-half derivation converts null/blank scores to zero | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 11 | P8 handicap calibration uses totals-style subtraction | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 12 | Accuracy log re-appends all settled picks whenever any pick changes | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 13 | H2H series use OT-inclusive scores despite regulation-only analytics contract | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 14 | Tuner selectors destructure Object.entries keys as candidate data | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 15 | Trap application checks both teams for team-total picks | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 17 | Period recent-form components carry full-game values | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 19 | Learner hydration reports success after metadata/cursor reads fail | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 20 | OMEGA coreCanary references a function-local competition extractor | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 21 | Continuous handicap samples erase integer-line push probability | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 22 | Competition-scoped H2H series coerce missing values to zero | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 23 | Edge Lab Kelly sizing uses unconditional rather than decisive win probability | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 26 | As-of replay filters fail open and some H2H builders omit the cutoff | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 27 | Tracker v3 caches omitted chunks as empty at the current revision | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 28 | NCAA season bundle caches partial data despite member-request errors | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 29 | Sporty-sourced EuroLeague fixtures lack the metadata the verifier reads | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 30 | NCAA history maps full-time scores into paint-scoring fields | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 31 | Tracker render allow-list omits handicap and Winner & Total | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 32 | Handicap pick text omits the signed line | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 33 | Tracker normalization result is overwritten by the raw merged object | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 34 | Edge Lab calls `bbSportyLookup` with shifted arguments | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 36 | GOD’S EYE interpolates unescaped tracker fields into HTML | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 37 | H2 is missing from the period-market eligibility gate | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 38 | Winner & Total uses the handicap threshold for its winner leg | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 39 | Winner & Total combines dependent marginal probabilities as independent | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 41 | Margin push probability changes depending on verified forecast-error ledger availability | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 42 | OOS tuner filters by `Date.parse(createdAt)` while sorting by another time fallback | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 44 | `reportSoftFailure` tries to remove a badge that is never created | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 45 | Applying a market-specific tuner proposal writes a league-wide override | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 46 | Proposal fingerprint and staleness check always use the FT fingerprint | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 47 | God-autonomy passes the market key into the `verifiedAt` argument | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 48 | Winner-threshold drift-pruner reads a nonexistent `winner` field | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 49 | Two Finnish competition keys share SofaScore tournament ID 25878 | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 51 | Winless team’s 0% rate is lost through truthiness defaults | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 52 | Reverse Intelligence renders `recent undefined/10` | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 53 | NBA threshold row says tier A although its numeric values resemble another tier | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 54 | Failed `openDb()` promise is cached for the rest of the session | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 55 | Learner database initialization promise survives error/close and falsely reports success | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 56 | Period-score parsing converts null/blank values to legitimate zeroes | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 57 | Failed localStorage fallback write removes the previous saved copy | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 58 | BIG-store flush does not await queued writes but save paths report IndexedDB persistence | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 59 | Concurrent tabs overwrite full BIG-store history snapshots | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 60 | Signal model may fall back to all-time learning when an historical cutoff cannot be resolved | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 62 | Concurrent margin-gate jobs can pass the busy check and reacquire the same heavy lock | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 63 | OMEGA KV checkpoints lack reliable cross-backend write/read fallback | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 64 | Missing tracker snapshots are cached as empty packs at the current revision | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 65 | Storage cleanup removes OMEGA KV fallback checkpoints | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 66 | SofaScore pasted events enter the shared store before league/gender validation | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 67 | Later duplicate `applyTunerProposalFromUI` treats failure objects as success | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 68 | Retrospective analysis always exits through the defined learner-scheduler stub | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 70 | Second-half input series are cleared before reading and manual validity is hard-coded false | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 71 | OMEGA lab rows omit `cap` required by walk-forward prior-play filtering | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 72 | Aggregate-cache signature can miss same-length edits to stored content | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 73 | PWA `saveNow` reports success and clears dirty state even when both stores fail | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 74 | ESPN missing live scores become zero and partial updates erase the other side | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 75 | Learner threshold trainer asks for family buckets the mapper never returns | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 76 | SofaScore canonical filter requires quarter splits for FT/H1/H2 histories too | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 77 | Reverse Intelligence deletes saved booking codes after transient lookup errors | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 78 | Edge Lab accepts impossible default decimal odds for Kelly sizing | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 79 | Two-period H2H path ignores direct provider H2 scores | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 81 | ESPN season lookback uses `Math.min` where a lower-bound clamp is intended | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 82 | NCAA opponent synthetic IDs may diverge across canonical and raw name variants | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 83 | Tracker v3 fetch/push can concurrently mutate and replace the shared cache | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 84 | Provider cores clear shared fixture fields before checking whether their run is stale | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 85 | Duplicate keys in EuroLeague context object overwrite selected 5-game arrays | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 86 | Auto-fetch event resolver can return a previous day’s final before today’s scheduled game | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 87 | Shared tracker competition resolver has no Sportradar dispatch branch | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 88 | Team ID lookup accepts ambiguous substrings and inherited object properties | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 90 | Empty team catalogs/Euro clubs can be cached as valid results | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 91 | SportyBet line fetch mishandles ambiguous event results and capped lists | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 92 | SportyBet list writers race and event cache is unbounded | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 93 | Slate preloading can ingest previous-league fixtures under a new league key | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 94 | Proxy fetch can throw “direct skipped” instead of the worker failure | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 95 | Fetch timeout ends at response headers, not after body parsing | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 96 | Live fetch leaks abort listeners and continues after cancellation | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 97 | DataCloneError retry loses the original timeout/signal | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 98 | NCAA global request queue can continue after its fixture run is stale | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 100 | Durable restore can reload repeatedly when storage remains unavailable | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 103 | Handicap refresh interval invokes refresh work every 1.5 seconds while visible | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 104 | Charset declaration appears late in the document head | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 105 | `bbActualForPick` is unused and has stale winner/market handling | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 106 | Advanced pace projection is computed but not served by FT projection | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 107 | `bbSetClosing` is internally unused and duplicates CLV sign logic | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 108 | Unused registries and learned-recency persistence helpers remain in the source | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 109 | Engine Health subtitle says “last 50” while metrics use 100 log entries | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 110 | Run-path tuning decoder omits `recp<N>` profile keys | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 111 | Season boundary tables are duplicated in two functions | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 112 | Second-half projection declares but never assigns derived series | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 113 | Grade default odds is null and used in a break-even divisor; price-collapse constant is unused | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 114 | Failed NCAA halves lookup seeds a shared boxscore cache | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 116 | Failed durable-mirror transactions restore queues but do not re-arm retry timers | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 117 | `syncLedger` treats equal record counts as proof that mirror and local contents match | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 118 | Storage remove/clear wrappers delete overflow copies before native operation succeeds | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 119 | Tuner rollback restores parameters but not persisted apply-history metadata | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 120 | Forced tracker hydration can overlap a prior run and stale completion clears the newer promise | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 122 | Learner transaction errors do not use the localStorage fallback queue | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 123 | Learner fallback flush clears queued batches before the localStorage write commits | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 124 | PWA restore can overwrite user input entered before async restore completes | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 125 | Team-name normalization strips ampersand before converting it to “and” | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 126 | Contextual pace code can coerce missing rest/schedule inputs to zero | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 127 | Data-quality badge builders return before their implementation blocks | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 128 | Worker base URL literal is duplicated across files and global names | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 129 | Cloud request builder can create an empty Bearer header | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 130 | Team dropdown can render suggestions for an input value that has since changed | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 131 | One failed worker capability probe discards the last known-good capability data | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 132 | Empty standings response is cached for six hours | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 133 | KBL team-code expression can stringify undefined; EuroLeague boxscore job key may remain held after throw | PASS — correction present in uploaded source; per-issue runtime gate remains |
| 134 | Duplicate object keys and an unused KBL header constant | PASS — correction present in uploaded source; per-issue runtime gate remains |


### What PASS means and what it does not mean

- The code correction is present in the reviewed fixed upload and no surviving version of the specific original defect was found in the inspected path.
- Each of these 116 still needs its stated regression test to run. A source diff or syntax check is not a behavior test.
- A PASS can be upgraded to **RUNTIME VERIFIED** only when the test output, fixture/input, environment and resulting assertions are recorded.
- If a regression test fails, the issue moves back to PARTIAL/REGRESSION; the count of 116 must then be reduced. Do not keep the 116 label merely because a patch exists.

## 3. The 15 primary remaining issues — permanent completion instructions

The following 15 are the main implementation backlog. Each entry explains the residual defect, the permanent code-level approach, and the exact acceptance gate. These are not generic suggestions; they define the conditions for changing the issue to FIXED.

### Issue 5 — remove exposed client credential and prove server-side protection

**Why it is still open:** The client bundle no longer contains the old shared secret, but the Worker/backend implementation and deployment policy were not supplied. A client-only change cannot prove that the server rejects abuse.

**Permanent implementation plan:**
- Rotate/revoke the old value first; assume it is compromised because it was previously shipped to browsers.
- Remove any client-secret requirement from the browser protocol. Treat every browser-supplied header/token as public or user-scoped, never as a trusted shared secret.
- Implement server-side enforcement in the Worker: authenticate a user/session where required; rate-limit by authenticated principal and IP; enforce per-route quotas, request-size limits and origin policy; add abuse logging and a clear 429 response. Origin/CORS checks alone are not authentication.
- If a service credential is needed, keep it only in Worker environment secrets and call privileged upstreams from the Worker. Do not return it to the browser.

**Acceptance tests required before closure:**
- [ ] Search the built HTML/JS and source maps for the old token and all aliases; expect zero hits.
- [ ] Test unauthenticated, authenticated, replayed, burst and cross-origin requests against the deployed Worker; verify server-side quotas and that the secret is never returned.
- [ ] Verify normal authorized browser calls still work and that rotating the Worker secret does not require a client release.

### Issue 16 — make learner backup import atomic

**Why it is still open:** The parser detects truncation, but its per-batch callback persists batches before the entire JSON stream is proven complete. A malformed tail can therefore leave a partial import.

**Permanent implementation plan:**
- Change streaming parse callbacks to append validated batches to a temporary staging collection only. Do not call bbALMergeIncoming, bbALPutBatch, localStorage fallback writes or mirrorBatch while bytes are still being parsed.
- At EOF, require the batches header, a closed top-level array/object, balanced nesting, no open string/escape, no trailing partial token, and valid schema for every batch. Validate IDs and duplicate semantics before commit.
- Commit only after full validation. Prefer a single IndexedDB readwrite transaction for all batch upserts and metadata; if the batch volume requires chunked commits, use a durable import journal with importId and a final commit marker, and hide/untrain uncommitted imports.
- On parse/validation/transaction failure, abort the transaction or mark the journal aborted and ensure the staged prefix is not visible to training, calibration or the tracker. Make retry idempotent by stable batch ID.

**Acceptance tests required before closure:**
- [ ] Truncate a valid backup at the beginning, middle and final bytes; all cases must import zero rows and leave prior ledger/meta unchanged.
- [ ] Test a valid large backup: success alert appears only after committed transaction/journal finalization.
- [ ] Test duplicate batch IDs and a transaction failure mid-import; retry must not duplicate or expose a prefix.

### Issue 24 — use one market-aware manual settlement validator on every entry point

**Why it is still open:** The shared validator is called more consistently and checks push statuses, but handicap and Winner & Total are still not derived and compared with the supplied final score/status.

**Permanent implementation plan:**
- Make one pure validator accept pick, raw final score/result, requested status and settlement scope; return {ok, derivedStatus, reason}. It must never return success merely because status is push or because a market is absent from a set.
- For handicap, derive Team-A actual margin from fixture identity, then compute cover = actualTeamAMargin + storedTeamALine. Map sign/zero to the selected side and push only on exact zero within the engine's score tolerance.
- For Winner & Total, evaluate winner and total legs independently. If total pushes, the combined result is push only when winner leg wins; if winner leg loses, the combined result is loss. If winner identity cannot be resolved, reject rather than accept.
- Route ordinary manual settlement, full re-settle, import/manual correction and any UI shortcut through the same validator before mutating the pick. Only after validation should the save/analytics path run.

**Acceptance tests required before closure:**
- [ ] For each supported market, submit correct win/loss/push and contradictory status cases; contradictions must be rejected.
- [ ] Test handicap A-home/A-away with positive/negative lines and a true push.
- [ ] Test WOU winner win/loss crossed with total win/push; ordinary and full re-settle must return identical outcomes.
- [ ] Test HOME/AWAY aliases on winner picks and reject aliases where the market cannot derive them.

### Issue 25 — make Stage-10 replay use actual result-availability time

**Why it is still open:** The code now uses provider result timestamps when present and fails closed for an unknown cutoff, but `eventStart + 3h` is used as an unlabelled stand-in. That is an estimate, not proof that a score existed at that instant.

**Permanent implementation plan:**
- Carry separate fields: eventStartMs, providerSettledAtMs/resultAvailableAtMs, availabilityEstimateMs, availabilitySource and availabilityConfidence. Never overwrite event start with settlement availability.
- Prefer an authoritative provider completion/result timestamp or an archived observation timestamp. If neither exists, either exclude the row from strict point-in-time replay or use a deliberately conservative, competition-aware maximum-duration plus provider-delay estimate and label it estimated.
- Filter historical training/replay by `availableAtMs < predictionCutoffMs`; never use event start alone. If the prediction cutoff is missing, fail closed and record an integrity failure.
- Do not call estimates exact settlement times. Keep estimated rows out of claims of leak-free proof unless the policy explicitly accepts them as conservative proxies.

**Acceptance tests required before closure:**
- [ ] Game starts before cutoff but finalizes after cutoff: exclude.
- [ ] Provider settled timestamp before cutoff: include.
- [ ] Missing result timestamp: strict replay excludes or marks estimated and follows explicit policy.
- [ ] Unresolvable cutoff: empty/flagged sample, never fail open.

### Issue 35 — centralize active-pick retention without losing pending picks

**Why it is still open:** An overflow helper exists, but callers can build an earlier local archive, append overflow to live state, then overwrite the archive from the stale local copy. Some paths can still lose records.

**Permanent implementation plan:**
- Create one pure `normalizeAndRetainTrackerState(state)` function returning the final object; do not mutate `AppState` inside a helper and later overwrite it with an older local array.
- Apply the retention policy once, after merge and before persistence, at every entry point: add/settle, normalize, merge, restore, flush and cloud hydration.
- Never discard a pending/unsettled pick because of a display cap. Either keep pending records in active state beyond the soft cap, or move overflow to a pending archive that is still included in settlement sweeps, manual settlement and learning eligibility.
- Apply archive limits only to eligible settled/terminal records; preserve stable IDs and deduplicate across active/archive. Save and cloud-push exactly the returned normalized state.

**Acceptance tests required before closure:**
- [ ] Seed 501 pending picks; trigger every trim path; all 501 must remain settlement-reachable.
- [ ] Seed settled overflow; confirm only retention-eligible records are archived/trimmed according to policy.
- [ ] Run flush, normalize, restore, merge and cloud round-trip; IDs/statuses must be identical with no lost or resurrected picks.

### Issue 40 — activate the agreed strict 3-of-5 H2H rule by default

**Why it is still open:** The three-of-five computation is present, but the normal default path disables strict qualification. The implementation therefore does not enforce the agreed behavior in ordinary runs.

**Permanent implementation plan:**
- Use a five-meeting H2H window. Until five valid, competition-correct meetings exist, return INSUFFICIENT/NOT QUALIFIED; do not silently fall back to `ceil(n/2)` or pass a smaller sample.
- With five valid meetings, require at least three directional hits. A push is not a hit. Define explicitly whether the five-count includes a push as a meeting (recommended: yes, as a valid meeting but not a hit), and apply the same rule in 710, final H2H and support-share paths.
- Make the strict gate the default in the actual prediction path if this is the accepted product requirement. A user preference may weaken/disable it only if the UI clearly shows the mode and records it with each pick.
- Use one shared helper/constants for required count, hit definition and insufficient sample behavior; do not leave `h2hRequiredHits` dead.

**Acceptance tests required before closure:**
- [ ] No five meetings: INSUFFICIENT, never majority-pass.
- [ ] Five meetings with 2 hits: FAIL; with 3 hits: PASS.
- [ ] Five meetings including a push: push does not add a hit; verify denominator policy.
- [ ] Test all H2H consumers and default/hard/soft settings; default must match the accepted contract.

### Issue 43 — instrument every unresolved settlement-side exit

**Why it is still open:** Diagnostics exist on some market branches, but the winner branch can still return pending without going through the reporting helper.

**Permanent implementation plan:**
- Create a single `markSettlementSideUnresolved(pick, market, fixtureMeta, reason)` helper and call it before every pending return caused by unknown/ambiguous Team-A identity, including winner, handicap, team totals and combined markets.
- Record a stable diagnostic code, eventId, market, team names/IDs, provider, timestamp and attempt count. Emit a one-time user-visible warning per pick/reason, but allow later retries after metadata correction.
- Do not guess a side and do not settle or train the pick until identity resolves. Clear/resolve the diagnostic when a later settlement succeeds.
- Add a health counter for unresolved pending picks so they do not silently disappear from the settlement pipeline.

**Acceptance tests required before closure:**
- [ ] Force missing IDs and name mismatch in each market; one diagnostic per unchanged failure state.
- [ ] Fix the team mapping and rerun; pick settles exactly once and diagnostic clears.
- [ ] Verify unresolved records stay excluded from calibration and are visible in tracker health.

### Issue 50 — finish cloud timeout and credential redesign

**Why it is still open:** The request now has a timeout and avoids an empty Authorization header, but a long-lived cloud bearer token remains in localStorage. The server implementation is not included in the upload.

**Permanent implementation plan:**
- Make the timeout cover the full operation including response-body read/JSON parse, not just receipt of headers; abort the fetch and clear timers/listeners in finally.
- Stop storing a long-lived bearer credential in localStorage. Prefer a same-origin Secure, HttpOnly, SameSite session cookie; otherwise exchange a user-authenticated session for a short-lived, narrowly scoped access token held in memory only.
- Keep privileged upstream credentials exclusively in Worker environment secrets. Validate every request server-side, scope access by user, rotate/revoke old tokens, rate-limit and audit.
- Treat the prior localStorage token as potentially compromised: revoke/rotate it and clear legacy storage during migration.

**Acceptance tests required before closure:**
- [ ] Stall response headers and body independently; both must reject within the bound.
- [ ] Inspect localStorage/sessionStorage after login and verify no long-lived secret is present.
- [ ] Test unauthorized user, expired token, wrong scope, revoked token and valid user sync against the deployed Worker.

### Issue 61 — make restore completion wait for every durable import

**Why it is still open:** The main import path awaits batch writes, but the multi-file/full-backup controller can proceed after a fixed polling timeout or reload despite an incomplete drain.

**Permanent implementation plan:**
- Return a Promise from every import/merge function and propagate it through all restore callers, including full-backup restore and multi-file workflows.
- Replace count-only polling and fixed 120-second assumptions with explicit per-import acknowledgements: parsed, validated, queued, committed, failed. A count equality check is not a commit proof.
- Do not advance to the next restore file or reload until every import promise is resolved successfully and the durable backend confirms transaction completion. If timed out, show failure and keep the staged import recoverable; do not announce success.
- Make restore resumable/idempotent using importId and batch IDs; avoid duplicate writes on retry.

**Acceptance tests required before closure:**
- [ ] Delay the final IndexedDB transaction; success UI/reload must wait.
- [ ] Force a transaction error; restore must fail visibly and must not reload.
- [ ] Restore multiple files with >120 seconds total duration; completion occurs only after all commits.

### Issue 69 — replace cosmetic timeout with cooperative cancellation and write fencing

**Why it is still open:** The underlying stage still runs after the wrapper's timeout race rejects; stage ordering/save-hold can advance while late work writes shared state.

**Permanent implementation plan:**
- Give each stage an AbortController and monotonically increasing generation/owner token. Pass both into every async operation and provider call that supports cancellation.
- After every await and immediately before every shared-state write (tracker, archive, learner, durable queue, UI state), verify the signal is not aborted and the stage generation still owns the state. A stale stage must exit without writing.
- On timeout, abort the stage. Do not release the save hold or start dependent stages until cancellation is acknowledged or the stage has settled. For non-cancellable work, keep the hold and quarantine its result until it completes; do not treat Promise.race as cancellation.
- Use a `finally` owner check so only the owning generation releases the lock/hold. Add diagnostics for stages that fail to stop within the cancellation grace period.

**Acceptance tests required before closure:**
- [ ] Force a slow settlement stage to exceed timeout; verify its late completion cannot write.
- [ ] Start a newer stage; stale earlier generation must not overwrite its state.
- [ ] Verify save hold is retained until cancellation/settlement acknowledgement and then released exactly once.

### Issue 80 — use decisive probability consistently in Brier and ECE

**Why it is still open:** Brier contribution now uses decisive conditional probability and omits pushes, but ECE still stores unconditional win probability against decisive win/loss labels.

**Permanent implementation plan:**
- Compute one canonical `pDecisive = pWin / (1 - pPush)` when valid; prefer persisted `decisiveWinProbability` only after validating it is consistent with win/push masses.
- Store that same decisive probability in every global and per-league calibration/ECE log entry. Do not bin unconditional probability against a binary decisive label.
- Exclude pushes from binary Brier/ECE. If a three-outcome calibration is desired, implement a separate coherent multiclass metric with win/push/loss probabilities and labels; do not map push to 0.5 in a binary log.
- Recompute/migrate historical calibration entries or version the metric so old and new probability bases are never mixed.

**Acceptance tests required before closure:**
- [ ] Reproduce winProbability=.40, pushProbability=.20: decisive p=.50; binary Brier win/loss contribution uses .50.
- [ ] Verify global and league ECE bins store .50, not .40.
- [ ] Push rows excluded from binary metrics; zero-push legacy rows unchanged; push=1 excluded safely.

### Issue 89 — propagate partial provider availability to every consumer

**Why it is still open:** ESPN target-day failure is surfaced, but Sportradar's partial-season marker is not consistently consumed by downstream UI/history selectors.

**Permanent implementation plan:**
- Return a structured result from provider loaders: events, complete, failedDays/failedSeasons, attemptedWindow and source diagnostics. Preserve successful partial events but mark the result incomplete.
- When the target ESPN day request fails, never present the result as a genuinely empty slate. Show partial results with a visible incomplete warning or fail that day's loader with a retry action.
- Propagate Sportradar `bbIncomplete` and failed-season metadata through all schedule, H2H, team-form and selector consumers. Do not cache a partial bundle as complete.
- Distinguish an empty successful response from a failed request. Only the first may display “No upcoming matches”.

**Acceptance tests required before closure:**
- [ ] Target day 503 with neighboring day success must show incomplete/error, not empty-day success.
- [ ] All target feeds successful but zero matches should display a genuine empty slate.
- [ ] One Sportradar season failing must visibly mark every affected downstream result incomplete.

### Issue 99 — load Sportradar history to the requested depth, not a fixed three-season slice

**Why it is still open:** Season discovery is dynamic, but `slice(0,3)` remains and can stop before the required history depth is met.

**Permanent implementation plan:**
- Use discovered season IDs ordered newest to oldest, merge known fallbacks, deduplicate, and query each season only once.
- Load successive seasons until the requested number of valid games/meetings per team is reached or the provider's seasons are exhausted. The stop condition should be based on validated usable rows, not simply three IDs.
- If the provider global endpoint has a hard three-season limit, use its supported per-season historical endpoint for older seasons. Document rate limits and paginate safely.
- If an intentional product coverage cap is retained, expose `coverageLimited` and the actual seasons searched; never present it as complete worldwide history.

**Acceptance tests required before closure:**
- [ ] Fixture requiring four or more seasons must continue past season three.
- [ ] Provider season discovery failure must fall back to configured IDs with a partial marker.
- [ ] Verify no duplicate games across seasons and no stale season ids.

### Issue 101 — replace cold-miss 504 JavaScript stub with a controlled offline experience

**Why it is still open:** The fetch script is precached when possible and read from cache first, but install swallows failed app-script precache and a cold miss still returns a 504 JS stub.

**Permanent implementation plan:**
- Make the provider script an explicit required app-shell resource for a successful install, or record a degraded install state without claiming the full app is offline-ready. Do not silently swallow a failed required precache.
- When the script is absent and the network is unavailable, return a controlled script-load failure and have the document's script `onerror`/global error handler render a clear offline/degraded panel with retry. Do not execute an empty pseudo-engine as though functions are available.
- Keep a navigation fallback page for first offline visits, but acknowledge that a cold first visit with no cached HTML/JS cannot run the full application. A cached bootstrap/offline shell is required for useful offline UX.
- Version cache names and verify old cache cleanup only after the new required resources are safely installed.

**Acceptance tests required before closure:**
- [ ] Warm-cache offline: app loads fully from cache.
- [ ] Cached HTML but missing provider JS: clear offline panel appears; no cascading undefined-function errors.
- [ ] Cold offline first visit: navigation shows the dedicated offline page; no false claim of app readiness.
- [ ] Failed required precache must not activate an incomplete worker as healthy.

### Issue 115 — size exit keepalive requests by UTF-8 bytes and preserve every deletion

**Why it is still open:** The code trims pick and line-memory data using JS string length but does not size or safely split the delete list; this can still exceed the keepalive budget or lose deletes.

**Permanent implementation plan:**
- Serialize the complete request body first, then measure `new TextEncoder().encode(json).byteLength`, including picks, deletes, line memory and all JSON overhead. Keep a conservative budget below browser limits (for example 60 KiB).
- Trim nonessential line memory first, then split picks into smaller accepted batches. Do not silently discard deletion operations; keep unacknowledged deletes in a durable queue and send in multiple bounded requests or on next startup/background sync.
- Remove delete IDs from the durable queue only after the server acknowledges them. Use idempotency keys and stable request IDs so retries do not duplicate side effects.
- If the browser keepalive budget prevents all work at page exit, preserve the unsent remainder locally and retry on next active session; never treat a dropped request as success.

**Acceptance tests required before closure:**
- [ ] Build maximum delete list plus multibyte names; every serialized POST is <60 KiB by TextEncoder.
- [ ] Server acknowledges part of the queue; only acknowledged IDs are removed locally.
- [ ] Simulate exit request failure; unsent deletes/picks survive reload and retry idempotently.


## 4. Separate blocker A — Issue 18 implementation regression

**Status:** REGRESSION — do not call the competition-scoped learner fix complete.

**Observed mismatch:** `bbALTeamKeys`/live correction use keys containing `competitionId|normalizedTeamName`, but the training aggregation still writes `teamEffects` under bare normalized team names. The effect lookup therefore cannot find the trained scoped effects. This avoids cross-competition contamination only by making team effects disappear from live correction.

**Permanent correction:**
1. In `bbALFitBias` and every team-effect training aggregation, obtain the keys from the same canonical helper used by inference: `const [keyA, keyB] = bbALTeamKeys(row)` (or an equivalent shared key builder).
2. Accumulate residual sum/count and write `model.teamEffects[keyA]` / `model.teamEffects[keyB]` under exactly those scoped keys. Do not hand-build a separate unscoped key at training time.
3. Carry `competitionId` through snapshot → training-row mapper → fitted model → live sample. Where `competitionId` is absent, use one explicit, documented league fallback namespace. Do not let missing competition IDs collapse every league into a global bare-team key.
4. Validate model schema/version; invalidate or migrate legacy unscoped team-effect models so old keys are not accidentally applied to the scoped reader.
5. Preserve global/league fallback bias and min-sample shrinkage for sparse competitions, but never borrow a team-specific effect from a different competition.

**Acceptance tests:**
- [ ] Same team name (“Lions”) in COMP-A and COMP-B: +3 residual in COMP-A must not alter COMP-B projection or edge.
- [ ] Positive control: same team in COMP-A receives its learned effect after the model is reloaded.
- [ ] Missing competitionId uses the documented league fallback and never the bare global name.
- [ ] Legacy model migration/invalidation does not crash training or change unrelated global/league bias.
- [ ] Train → persist → reload → apply path produces identical scoped keys at every stage.

## 5. Separate blocker B — Issue 102 icon assets

**Status:** NOT VERIFIED — the fixed upload contains `manifest.json.txt` and `sw.js` but no binary image assets. The manifest references `icon-192.png`, `icon-512.png`, `icon-192-maskable.png`, and `icon-512-maskable.png`. The service worker also precaches `apple-touch-icon.png` and `favicon-32.png`.

**Permanent completion choices:**
- **Option 1 (complete PWA icons):** add all six image files at the exact deployed paths; create square 192×192, 512×512, 192×192 maskable, 512×512 maskable, Apple touch (normally 180×180 or the project’s chosen supported size), and 32×32 favicon assets. Ensure safe-area padding for maskable icons. Keep manifest and service-worker paths consistent.
- **Option 2 (remove unsupported references):** remove any icon path that is not supplied/deployed from both manifest and service-worker precache. Do not leave dangling paths.

**Acceptance tests:**
- [ ] Every manifest `src` returns HTTP 200 from the deployed app origin.
- [ ] Content-Type is `image/png` for PNG assets and actual decoded dimensions match declared `sizes`.
- [ ] Maskable assets pass a maskable safe-area inspection and render under Android launcher masks.
- [ ] Every service-worker precache URL exists; installation has no swallowed 404 for required app-shell resources.
- [ ] PWA installability and installed icons are checked on at least one Chromium desktop and Android device/emulator.

## 6. Issue 121 — closed by design, not a missing implementation

**Disposition:** Preserve the agreed regulation-only analytical model. Do not introduce a universal overtime allowance. When the provider/market settlement wording is uninformative, record settlement scope as `unknown`/unverified rather than claiming that the external book settles regulation-only. Only add a per-provider, per-market OT bridge when authoritative market rules are verified.

**Acceptance tests:**
- [ ] Known regulation-only market: modelling and settlement basis remain aligned.
- [ ] Known OT-inclusive market: external settlement scope is recorded explicitly; any model bridge is separately configured and tested.
- [ ] Uninformative market description: scope remains unknown and scope-sensitive training/settlement does not silently use a guessed value.

## 7. How to prove the 116 source passes permanently

The 116 are not to be re-audited from scratch. Run the per-issue acceptance tests already recorded under each Issue 1–134 entry and attach their results to a machine-readable test ledger. Closeout requires all of the following:

1. **Deterministic unit tests:** numerical functions, signs, boundary conditions, missing values, aliases, market lines, pushes, sample windows and thresholds. Use fixed random seeds for simulation tests.
2. **Cross-path integration tests:** generation → simulation → probability → pick text → tracker storage → manual/automatic settlement → learner/calibration. For Team-A margin markets, run both Team-A-home and Team-A-away with `view.flip` true and false.
3. **Provider contract tests:** use captured fixtures for ESPN, NCAA, EuroLeague, KBL, Sportradar, SofaScore and SportyBet. Include empty, partial, 429, 5xx, malformed and stale responses.
4. **Persistence fault injection:** IndexedDB blocked/open failure, transaction abort, localStorage quota, multi-tab concurrent writes, reload during import, partial sync, and recovery from fallback copies.
5. **PWA/browser tests:** cold/warm offline, service worker upgrade, cache miss, script load failure, manifest and icons, early typing during restore, and mobile viewport performance.
6. **Security tests:** source bundle secret scan, XSS payload rendering in every innerHTML sink, cloud token/session storage inspection, auth expiry/revocation, server-side rate limiting and request-size limits.
7. **No-regression gate:** run the entire suite against the fixed build and compare output/settlement snapshots against approved known-good fixtures. Changes to one issue must not silently shift unrelated markets.
8. **Evidence record:** for every issue record test ID, command/browser, input fixture hash, expected result, actual result, pass/fail, build hash and date. Only passing evidence changes a source PASS into RUNTIME VERIFIED.

### Required end-state

- 116 source-pass cases: each runtime acceptance test passes.
- 15 primary backlog issues: all implemented and tests pass.
- Issue 18: team-effect training and live keys match; cross-competition isolation and same-competition positive control pass.
- Issue 102: all referenced icon assets are supplied and deployed, or all dangling references are removed.
- Issue 121: retained as a documented design disposition.
- Full suite passes with no newly introduced regressions.

Only then can the report truthfully state **134/134 accepted** (including Issue 121 as an accepted design closure), and only if Issue 18 and Issue 102 are also closed with evidence. “100% permanently” means this tested, versioned acceptance gate continues to run on future changes; no static review can guarantee that future edits will never reintroduce defects.

---

# Detailed post-fix verification and full original issue record

The following report preserves the previous full issue-by-issue assessments, source evidence and regression tests, followed by the agreed full original findings and their original proposed fixes. The new status register above is the controlling summary where older executive-summary language is less explicit.

# Individual post-fix findings — Issues 1–134

The complete original findings and proposed fixes are preserved in the final section of this same document. The entries below assess the uploaded fixed implementation against those original findings and the agreed acceptance requirements.

## Issue 1 — Handicap edge mixes home and Team A perspectives

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbMmMargin` now expresses margin as `projAFT - projBFT`; handicap edge is formed as A-margin plus A-line; `getMarginPick(p.edge, ...)` continues to gate on the combined edge. Provider orientation remains at `view.flip` and line/side adapters, with no second `roleA` transform.  
**Required acceptance test:** Run A-home/A-away cases with `view.flip` true and false through market generation, P10, sim-sync, probability, stored tracker pick and settlement.

## Issue 2 — Winner leg of Winner & Total is stamped from the wrong perspective

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The WOU winner leg receives the now Team-A-space margin and calls the `winner` threshold policy; the Team-A/Team-B outcome and price-cell mapping are aligned in the market adapter.  
**Required acceptance test:** Run winner+total co-simulation and settle both fixture orientations; ensure `wm.a`/`wm.b`, pick text and winner side are identical to the modeled event.

## Issue 3 — Simulation margin re-centering uses incompatible margin perspectives

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The simulation builder uses Team-A-minus-Team-B `rawMarginMean`; the run path now converts the home-perspective requested target into Team-A space before calculating the half-shift. The previous `_roleShift` patch is not present.  
**Required acceptance test:** Numerically assert Team-A sample mean minus Team-B sample mean equals the converted target for A-home and A-away fixtures; also check per-team projection overwrite.

## Issue 4 — Trap-gate sample statistics API is incomplete

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbSampleStats` exposes the API consumed by `applyBBMarketGate` (`share`, `min`, `max`, `med`, `sd`) and computes the sample statistics rather than returning only `n/mean/values`.  
**Required acceptance test:** Run trap battery cases for T1/T2/T3/T4/T7/RF/H2H/T10 and assert both BLOCK side effects and clear/thin-sample behavior.

## Issue 5 — Obfuscated client-side shared secret is shipped in page source

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The client-side `CLIENT_RATE_GATE_TOKEN` / `WORKER_SHARED_SECRET` definitions have been removed from the supplied HTML and fetch script. The worker implementation and deployment configuration were not supplied, so the server-side rate-limit/auth enforcement cannot be verified.  
**Required acceptance test:** Provide the deployed worker source/config or a test endpoint; prove unauthenticated and replayed requests are rate-limited server-side. Do not reintroduce a client secret.

## Issue 6 — OMEGA Core Lab holdout can include outcomes unavailable at prediction capture

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** OMEGA Lab rows carry settlement-time data and the training subset is filtered against the earliest holdout capture (`settledAtMs < _minHoldCap`) before fitting.  
**Required acceptance test:** Run a synthetic early-event/late-settlement case and verify the late-settled row is excluded from global and competition subscopes.

## Issue 7 — Winner & Total settlement treats any total push as a combined-market push

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The Winner & Total settlement path now evaluates the winner leg before applying the total-push rule; a losing winner leg remains a loss when the total pushes.  
**Required acceptance test:** Execute all four combinations: winner win/loss × total win/push, in both tracker settlement and learner ledger.

## Issue 8 — NCAA fuzzy team matching admits prefix-school lookalikes

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NCAA history matching is exact-first and permits fuzzy fallback only when there is no exact match and a unique fuzzy candidate; synthetic alias IDs are also seeded for resolved names.  
**Required acceptance test:** Replay a bundle containing Kansas/Kansas State and an alias-only provider case; assert only the requested school is selected and reciprocal H2H IDs match.

## Issue 9 — Finished Euro/KBL games without scores can become synthetic 0–0 finals

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** EuroLeague and KBL converters no longer substitute literal `"0"` for missing final scores; played/completed status now requires both scores to be valid.  
**Required acceptance test:** Feed result-status records with null/blank/zero/real scores; verify incomplete rows never enter history or settlement.

## Issue 10 — NCAA verified second-half derivation converts null/blank scores to zero

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbNCAADeriveVerifiedSecondHalf` now uses strict score parsing so null, blank and boolean inputs are not coerced into valid zero points.  
**Required acceptance test:** Run null/blank/boolean rejection and numeric-string acceptance fixtures, including OT and reconciliation cases.

## Issue 11 — P8 handicap calibration uses totals-style subtraction

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** P8 edge extraction now handles handicap with the `projection + line` convention before the generic totals `projection - line` calculation.  
**Required acceptance test:** Run the supplied handicap example and a totals control through the real P8 pipeline and verify offsets and thresholds.

## Issue 12 — Accuracy log re-appends all settled picks whenever any pick changes

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The accuracy log now draws from picks changed in the current settlement pass and uses per-pick dedup/upsert logic rather than re-appending every settled active pick.  
**Required acceptance test:** Seed 50 existing settled picks and settle one new pick; verify log growth is exactly one and metrics count unique results.

## Issue 13 — H2H series use OT-inclusive scores despite regulation-only analytics contract

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The H2H analytics prefer regulation scores and guard OT-inclusive full-score fallback; NCAA rows no longer automatically claim regulation verification for OT games.  
**Required acceptance test:** Test OT and non-OT meetings for ESPN, NCAA, EuroLeague and KBL; compare all H2H and 710 series to regulation-only values.

## Issue 14 — Tuner selectors destructure Object.entries keys as candidate data

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Both tuner selection filters destructure `Object.entries` as `[key, data]` and read counts/observations/net delta from the value object.  
**Required acceptance test:** Seed qualifying constant and grid-score maps, then run actual proposal creation, application and persistence.

## Issue 15 — Trap application checks both teams for team-total picks

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Trap application scopes team-total trap keys to the same team used by trap generation, instead of checking both teams indiscriminately.  
**Required acceptance test:** Seed an opponent-only trap and an own-team trap; verify only the own-team key blocks the pick.

## Issue 16 — Learner backup import accepts truncated JSON as complete

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The stream parser now rejects EOF before a complete batches array/header, but `bbALImportFile` calls `bbALMergeIncoming` from each `onBatch` callback. Those batches are persisted as they are parsed. If a later chunk reveals truncation, the import fails after the valid prefix has already been merged and saved.  
**Required acceptance test:** Stage parsed batches in a temporary collection or use an import journal/transaction; merge and persist only after the parser has validated the closing array and full structure. Test truncation near EOF and prove zero prefix writes.

## Issue 17 — Period recent-form components carry full-game values

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Recent-form component mapping now sources `marketOwn`/`marketOpp` from matching H1/Q period fields for period markets rather than always using full-time points.  
**Required acceptance test:** Test FT, H1, Q1 and Q1-team totals from one known boxscore and assert each projection uses period-scale values.

## Issue 18 — Learner team and matchup residuals are not competition-scoped

**Post-fix verdict:** **REGRESSION — competition-scoped team effects are trained under unscoped keys**  
**Source evidence:** `bbALTeamKeys` now returns competition-scoped keys (`competitionId|normalizedName`), and live correction looks up those scoped keys. But `bbALFitBias` still aggregates `teamAgg` with bare `bbALNormalizeName(teamAName/teamBName)` and stores `model.teamEffects[name]` under those bare keys. The lookup therefore misses the trained team effects; competition leakage is prevented by disabling team-effect contributions rather than by correctly scoping training. Pair/matchup keys are scoped.  
**Required acceptance test:** Change `bbALFitBias` aggregation to obtain `[a,b] = bbALTeamKeys(r)` and accumulate/store team effects under those scoped keys. Add cross-competition collision tests and a same-competition positive-control proving team effects still apply.

## Issue 19 — Learner hydration reports success after metadata/cursor reads fail

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Learner hydration distinguishes metadata/cursor read errors, preserves the existing in-memory state, marks degraded status and avoids persisting defaults as though the read succeeded.  
**Required acceptance test:** Inject meta-store and cursor failures independently; verify init resolves degraded/false and no default metadata overwrites stored values.

## Issue 20 — OMEGA coreCanary references a function-local competition extractor

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The competition extractor used by `coreCanary` is now in shared scope rather than being local only to `runCoreLab`.  
**Required acceptance test:** Run a scoped canary with matching rows and assert the whole job reaches completion and clears the canary.

## Issue 21 — Continuous handicap samples erase integer-line push probability

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Margin summary discretizes handicap samples at the settlement grid before exact push counting; totals summaries remain unaffected.  
**Required acceptance test:** Compare integer and half-point lines with and without a verified forecast-error ledger; assert stable push mass and unchanged totals.

## Issue 22 — Competition-scoped H2H series coerce missing values to zero

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Competition-scoped H2H arrays validate raw score and period values before numeric conversion, preventing null/blank-to-zero observations.  
**Required acceptance test:** Test null, empty string, numeric strings and genuine zero scores independently for FT/H1/H2/quarter series.

## Issue 23 — Edge Lab Kelly sizing uses unconditional rather than decisive win probability

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Edge Lab Kelly uses stored/derived decisive-conditional win probability when push mass exists, rather than comparing an unconditional probability with a decisive grade rate.  
**Required acceptance test:** Run the 0.50/0.10/2.00 reference case, zero-push and push=1 cases, then validate stake caps and displayed grade comparison.

## Issue 24 — Manual settlement validation is bypassed for push and full re-settle paths

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The shared validator is now called from the full re-settle path and handles `push` as a status requiring validation. However, its `isPairScoreMarket` set still omits `handicap` and `w_ou`, and the final score/line consistency calculation only runs for `side === over/under`. A manual push or contradictory win/loss for these margin/joint markets can therefore still be accepted without deriving the graded event.  
**Required acceptance test:** Add explicit validation for handicap (actual Team-A margin plus stored line, with line-side semantics) and WOU (winner leg plus total leg; push one leg but still grade the other). Reject when score cannot establish the selected outcome. Test normal and full re-settle entry points.

## Issue 25 — Stage-10 history cutoff uses event start and fails open

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** Stage-10 history now derives `settledAtMs` from provider result timestamps when available and fails closed if cutoff is unresolved. Otherwise it substitutes `eventStart + 3h`, but the candidate does not record whether that time is actual or estimated; the 3-hour fallback is not exposed as a conservative assumption/integrity flag.  
**Required acceptance test:** Add `settledAtSource: provider|estimated_start_plus_3h`, an explicit estimated flag and conservative policy for intraday cutoff; require a real settlement timestamp where exact point-in-time replay is claimed.

## Issue 26 — As-of replay filters fail open and some H2H builders omit the cutoff

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The as-of failure paths now fail closed rather than retaining an unfiltered list; the relevant provider schedule/H2H builders call the cutoff filter and clear results on exceptions.  
**Required acceptance test:** Force `filterEventsAsOf` to throw in each provider path; assert no post-cutoff rows survive. Test actual replay with event-time and settlement-time boundaries.

## Issue 27 — Tracker v3 caches omitted chunks as empty at the current revision

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tracker v3 chunk fetch rejects a requested chunk omitted or malformed in the response, preventing an empty array from being cached under the current manifest revision. Fetch/push serialization is also present.  
**Required acceptance test:** Stub an omitted chunk and verify the prior cache remains intact and a later fetch retries it; then test mixed partial success.

## Issue 28 — NCAA season bundle caches partial data despite member-request errors

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NCAA bundle records partial failures, avoids caching partial bundles, and exposes incompleteness to downstream history integrity.  
**Required acceptance test:** Fail one season request while other seasons succeed; verify cache bypass and visibly degraded `inputIntegrity` at every consumer.

## Issue 29 — Sporty-sourced EuroLeague fixtures lack the metadata the verifier reads

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Sporty-sourced Euro fixtures now write the feed provider, competition code and season metadata consumed by the scope verifier.  
**Required acceptance test:** Load a real Sporty Euro fixture and assert fixture meta, feed scope and H2H verification all agree with the same competition.

## Issue 30 — NCAA history maps full-time scores into paint-scoring fields

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NCAA history no longer writes full-game scored/allowed totals into paint-point fields; those fields are empty where no paint data is available.  
**Required acceptance test:** Fetch NCAA and ESPN rows and verify common schema meaning, including no cross-provider paint aggregation contamination.

## Issue 31 — Tracker render allow-list omits handicap and Winner & Total

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The tracked-pick retained-market allow-list now includes `handicap` and `w_ou`, so those persisted picks can pass the render filter.  
**Required acceptance test:** Render active and archived picks for all supported markets; verify manual-settlement controls and summary counts include these two markets.

## Issue 32 — Handicap pick text omits the signed line

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The main handicap generator includes a side-correct signed line in the pick text; display formatting can render the selected team with its actual handicap.  
**Required acceptance test:** Check both Team-A and Team-B selections, output table, tracker, GOD’S EYE and learner-corrected picks; settle each result.

## Issue 33 — Tracker normalization result is overwritten by the raw merged object

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tracker flush and backup restore now assign the return value of `normalizeTrackerState` instead of invoking it and then overwriting the normalized state with the raw merge.  
**Required acceptance test:** Exercise repairable, deleted, overflow and archive-retention cases through flush, import and hydration, and inspect persisted/cloud payload.

## Issue 34 — Edge Lab calls `bbSportyLookup` with shifted arguments

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The CLV capture caller now supplies `null` for the unused away parameter, kickoff time in the third slot, and pick league in lookup options.  
**Required acceptance test:** Mock same matchup across multiple dates and verify lookup is constrained to the intended event and selected league.

## Issue 35 — Active-pick limit can drop unsettled records without archiving

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The new overflow archival helper is called before trimming, but the manual settlement and repair paths build `archived` as a copied/filtered array, call `bbArchiveActiveOverflow` against the live state, then compute retention from that earlier local array and overwrite `archivedPicks`. The newly archived overflow can be discarded by this later assignment.  
**Required acceptance test:** Pass an explicit mutable state/archive array into the helper and use its returned archive as the input to retention; repeat at every trim site. Test 501 pending picks via manual settlement and repair, then save/reload and verify the oldest pending pick remains archived.

## Issue 36 — GOD’S EYE interpolates unescaped tracker fields into HTML

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** GOD’S EYE row interpolation now escapes `actualScore`, `confidenceGrade` and `sampleTier` at the HTML sink.  
**Required acceptance test:** Run a DOM test with hostile HTML in each field from manual entry, cloud sync and backup import; assert literal text and no execution.

## Issue 37 — H2 is missing from the period-market eligibility gate

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The period-market eligibility predicate includes `h2` alongside the other period markets.  
**Required acceptance test:** Test an unverified league format for every period market; ensure h2 cannot bypass the eligibility gate.

## Issue 38 — Winner & Total uses the handicap threshold for its winner leg

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** WOU winner selection now calls the `winner` threshold policy instead of the stricter handicap threshold.  
**Required acceptance test:** Test margins just below/at/above winner threshold and prove handicap threshold remains unchanged for handicap picks.

## Issue 39 — Winner & Total combines dependent marginal probabilities as independent

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The WOU probability now comes from paired, co-sampled winner/total outcomes when unified simulation samples are available; the no-simulation path does not silently fall back to an independent product as a playable prediction.  
**Required acceptance test:** Recompute paired joint probability externally from sample indices; test correlation edge cases, pushes, missing samples, price and EV consistency.

## Issue 40 — H2H “3 of 5” label/configuration disagrees with the implemented hit count

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The qualification function now requires three supporting hits in a complete five-meeting window and treats fewer than five as insufficient. However, `bbStrictQualificationDisabled()` returns true when there is no stored hard-mode preference; normal mode is the default and skips the veto. The three-of-five behavior is therefore implemented but is not active in the default prediction path.  
**Required acceptance test:** Either make strict 3-of-5 qualification the default as the agreed disposition specified, or explicitly revise the decision to keep it optional and label the issue as a product-policy exception. Test default, hard and persisted modes.

## Issue 41 — Margin push probability changes depending on verified forecast-error ledger availability

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Handicap margin samples are rounded consistently for exact integer-line push counting independent of forecast-error ledger availability.  
**Required acceptance test:** Run identical seeded simulation with/without verified error ledger; compare W/P/L and conditional probability; ensure half-point lines remain push-free.

## Issue 42 — OOS tuner filters by `Date.parse(createdAt)` while sorting by another time fallback

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** OOS cutoff filtering now uses the same `getTrackedPickTimeMs` timestamp resolver as the chronological sort.  
**Required acceptance test:** Test imported legacy timestamps, numeric epochs, missing createdAt with eventDate and post-cutoff rows; assert no silent time-based shrinkage.

## Issue 43 — Unresolvable team side leaves settlement pending without a diagnostic

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** An unresolved-side diagnostic helper is now used on the margin/team-total branches. The winner branch still returns `pending` when neither team identity nor a usable side can be resolved without calling the helper, so some of the original silent-pending path remains.  
**Required acceptance test:** Call the same one-time reporting helper on every unresolved winner/handicap/team-market branch; add a diagnostic counter and prove that corrected team names allow later settlement.

## Issue 44 — `reportSoftFailure` tries to remove a badge that is never created

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `reportSoftFailure` now creates/updates a visible badge and increments its displayed warning count rather than removing a badge that was never created.  
**Required acceptance test:** Browser-test first and repeated failures, badge dismissal/reappearance, and ensure the counter does not create duplicate DOM elements.

## Issue 45 — Applying a market-specific tuner proposal writes a league-wide override

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tuner proposal application writes league/market scoped overrides into `marketOverrides` and preserves sibling market overrides.  
**Required acceptance test:** Apply H1 proposal with an existing FT override; check FT, H1 and global readback before/after reload.

## Issue 46 — Proposal fingerprint and staleness check always use the FT fingerprint

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Proposal creation and staleness checks now fingerprint the proposal’s own market (with the `multi` special case).  
**Required acceptance test:** Change FT-only and H1-only parameters independently and verify only the corresponding proposal becomes stale.

## Issue 47 — God-autonomy passes the market key into the `verifiedAt` argument

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The god-autonomy API now passes `verifiedAt` and `market` to the correct positional arguments of `setTunableParam`.  
**Required acceptance test:** Call public API for H1 and FT; verify separate reads and ISO timestamp persists after reload.

## Issue 48 — Winner-threshold drift-pruner reads a nonexistent `winner` field

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The `edgeWinnerPointThreshold` drift-prune source now uses the `ft` field that drives the winner threshold.  
**Required acceptance test:** Seed stale and valid overrides and run pruning across multiple leagues.

## Issue 49 — Two Finnish competition keys share SofaScore tournament ID 25878

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The shared ID collision is removed: Finland Division A has no hard-coded 25878 id and explicitly rejects Division B; Division B alone maps to 25878. The current SofaScore tournament page identifies 25878 as “1. Division B”.  
**Required acceptance test:** Test fixture events from both Finland divisions through ID and token resolution. Division A should resolve by verified distinct tournament ID once identified; do not invent an A ID. External evidence: https://www.sofascore.com/basketball/tournament/finland/1-division-b/25878.

## Issue 50 — Cloud fetch has no bounded timeout; bearer token is stored client-side

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** `bbCloudReq` now has an AbortController timeout and omits Authorization when the token is empty. However, `BB_CLOUD_TOKEN` is still stored in localStorage and remains accessible to any script running in the same origin; no backend token exchange or stronger credential storage is included in these uploads.  
**Required acceptance test:** Treat this as two sub-requirements: retain timeout; redesign authentication so a long-lived bearer secret is not exposed to arbitrary page scripts (short-lived scoped token or server-side session). Test XSS threat model and cloud sync behavior.

## Issue 51 — Winless team’s 0% rate is lost through truthiness defaults

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Weak-team review uses finite-number checks, so a legitimate 0% win rate is not replaced by falsy defaults.  
**Required acceptance test:** Render 0%, null, missing and 30% win-rate teams; ensure 0% ranks first and still triggers review.

## Issue 52 — Reverse Intelligence renders `recent undefined/10`

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Fresh-scan candidate `recentForm` now carries a calculated support field consumed by the renderer.  
**Required acceptance test:** Run fresh-scan and audited candidate rows; assert a numeric 0–10 display and no `undefined/10`.

## Issue 53 — NBA threshold row says tier A although its numeric values resemble another tier

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NBA and NBA Cup threshold rows now use tier `E`, consistent with their ft/sdFT values and sibling tier bands.  
**Required acceptance test:** Run the full 442-row tier monotonicity self-test and check every consumer reading `.tier`.

## Issue 54 — Failed `openDb()` promise is cached for the rest of the session

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The durable IndexedDB open failure/blocked/timeout paths clear the cached `dbP`, allowing a later open retry.  
**Required acceptance test:** Inject blocked, error, timeout and late-success cases; confirm a second call opens cleanly without leaked handles.

## Issue 55 — Learner database initialization promise survives error/close and falsely reports success

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Learner IndexedDB init now clears the cached init promise after errors, blocked opens and `onversionchange`; it also adds bounded retry behavior.  
**Required acceptance test:** Simulate multi-tab version upgrade and first-open failure; verify the next init creates a fresh connection and status is accurate.

## Issue 56 — Period-score parsing converts null/blank values to legitimate zeroes

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Period-score ingestion now checks raw presence before converting values, preventing blank/null period entries from becoming zero.  
**Required acceptance test:** Run all ingestion paths with absent, null, blank, `0` and numeric string period scores.

## Issue 57 — Failed localStorage fallback write removes the previous saved copy

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** A failed localStorage fallback write now records an error and preserves the prior successful snapshot instead of removing the old key.  
**Required acceptance test:** Force quota failure with an existing key and reload with IndexedDB disabled; verify old snapshot remains readable.

## Issue 58 — BIG-store flush does not await queued writes but save paths report IndexedDB persistence

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Exported durable flush now includes the BIG history stores and the save callers wait for actual flush completion before claiming IndexedDB persistence.  
**Required acceptance test:** Force delayed/failed BIG-store transactions; verify `persisted` is true only after committed writes and fallback is retained on failure.

## Issue 59 — Concurrent tabs overwrite full BIG-store history snapshots

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** BIG-store writes now perform a read/merge/put in a readwrite transaction rather than replacing the store with an unmerged tab snapshot.  
**Required acceptance test:** Run two IndexedDB transactions from separate tabs with disjoint game sets and tombstone/deletion cases; verify no lost games or resurrection.

## Issue 60 — Signal model may fall back to all-time learning when an historical cutoff cannot be resolved

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Signal parameter selection now uses an empty learned parameter set when no as-of cutoff can be resolved, rather than using the latest all-time fit.  
**Required acceptance test:** Test replay with missing cutoff and ordinary live fixture with valid future timestamp; ensure live result remains unchanged.

## Issue 61 — Learner imports report completion before batch writes commit

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** `bbALMergeIncoming` and the single-file import now await batch saves before showing success. The multi-file restore path still stops polling after 120 seconds, can advance while an import promise remains incomplete, and the final reload chain does not abort on `drainMainLedger` returning false.  
**Required acceptance test:** Propagate import failure/timeout to the restore controller; do not advance to the next part or reload until every import promise and durable commit succeeds. Test slow IndexedDB and >120-second imports.

## Issue 62 — Concurrent margin-gate jobs can pass the busy check and reacquire the same heavy lock

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The heavy-operation lock now prevents same-name re-entry and the margin-gate path rechecks its busy flag after awaited initialization.  
**Required acceptance test:** Start timer and manual runs concurrently during slow init; prove one owner at a time and no premature busy reset.

## Issue 63 — OMEGA KV checkpoints lack reliable cross-backend write/read fallback

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** OMEGA KV read/write now has IndexedDB/localStorage fallback and migration logic; checkpoint callers inspect failure results rather than ignoring them.  
**Required acceptance test:** Inject DB open, transaction and localStorage failure; confirm newest value survives and caller reports the failed checkpoint.

## Issue 64 — Missing tracker snapshots are cached as empty packs at the current revision

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tracker snapshot fetch caches only dates explicitly present in the server response and valid pack objects.  
**Required acceptance test:** Return one-of-two dates, then rerun; assert omitted date is requested again while valid date is cached.

## Issue 65 — Storage cleanup removes OMEGA KV fallback checkpoints

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Storage cleanup no longer deletes `BB_OMEGA_KV_` fallback checkpoint keys.  
**Required acceptance test:** Seed protected checkpoint and reclaimable cache keys; call cleanup and verify only cache keys disappear.

## Issue 66 — SofaScore pasted events enter the shared store before league/gender validation

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** SofaScore paste data is ingested only after selected-league/gender/competition validation accepts the event list.  
**Required acceptance test:** Paste a wrong-gender and wrong-competition payload; compare store before/after. Verify matching accepted events ingest once.

## Issue 67 — Later duplicate `applyTunerProposalFromUI` treats failure objects as success

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The later truthiness-only duplicate apply handler has been removed/reconciled; the surviving UI handler inspects `{ok, reason}` before rendering success.  
**Required acceptance test:** Force a failed promotion and verify an error is visible and no success-state update is shown.

## Issue 68 — Retrospective analysis always exits through the defined learner-scheduler stub

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `runRetrospectiveAnalysis` no longer returns simply because the disabled learner scheduler stub exists; it awaits scheduler and continues with retrospective logic.  
**Required acceptance test:** Run settlement with learner disabled and enabled; assert snapshot scoring path executes in both modes.

## Issue 69 — `withRaidTimeout` releases the save hold while timed-out work continues mutating shared state

**Post-fix verdict:** **NOT FIXED — timeout still leaves the underlying stage running**  
**Source evidence:** `withRaidTimeout` is still a `Promise.race`-style timer wrapper that rejects after the budget but does not abort or generation-fence the underlying stage. `runStage` catches timeout and proceeds, so the timed-out stage can continue to mutate tracker/shared state after the save hold/stage ordering moves on.  
**Required acceptance test:** Use cooperative AbortSignal or per-stage generation tokens and add checks before every state write; do not release the save hold until work has settled or cancellation is acknowledged. Test forced slow settlement and late write suppression.

## Issue 70 — Second-half input series are cleared before reading and manual validity is hard-coded false

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Second-half projection reads manual input series before any reset and derives the manual-valid flags from validated values; derived H2 arrays are now wired into the unresolved-ID fallback.  
**Required acceptance test:** Enter valid manual series and run projection twice; verify values persist and reset control alone clears them.

## Issue 71 — OMEGA lab rows omit `cap` required by walk-forward prior-play filtering

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** OMEGA lab rows now contain `cap` from the capture timestamp used by the prior-play walk-forward condition.  
**Required acceptance test:** Use chronologically staged rows and verify the prior play set contains only records settled before each capture.

## Issue 72 — Aggregate-cache signature can miss same-length edits to stored content

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Aggregate cache signatures now hash full canonical store content rather than relying only on length/tail/counts; the state signature includes content.  
**Required acceptance test:** Change a middle score without altering tail/length and verify aggregate/P10 cache invalidates; test hash cost under repeated reads.

## Issue 73 — PWA `saveNow` reports success and clears dirty state even when both stores fail

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** PWA `saveNow` now waits for durable backend outcomes and only clears dirty state after at least one backend confirms persistence; fallback state is reduced.  
**Required acceptance test:** Inject both backend failures and a single-backend success; verify failed state remains dirty and retries.

## Issue 74 — ESPN missing live scores become zero and partial updates erase the other side

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Live score parsing distinguishes missing/blank from actual zero and partial updates preserve the other side’s last known score.  
**Required acceptance test:** Simulate pregame missing score, actual 0 and one-side-only update; assert display and settlement state are correct.

## Issue 75 — Learner threshold trainer asks for family buckets the mapper never returns

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbALBucket` maps child market keys to the family buckets requested by the threshold trainer, aligning training and application vocabularies.  
**Required acceptance test:** Seed each child market family and verify training event extraction and live application consume the produced multiplier.

## Issue 76 — SofaScore canonical filter requires quarter splits for FT/H1/H2 histories too

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** SofaScore FT/H1/H2 canonical histories now use independent eligibility predicates instead of requiring valid quarters for all periods.  
**Required acceptance test:** Feed FT+halves/no-quarter, valid-quarter and invalid-FT rows; check only the appropriate series include each game.

## Issue 77 — Reverse Intelligence deletes saved booking codes after transient lookup errors

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Reverse Intelligence no longer removes saved booking codes merely because lookups return errors; explicit definitive invalidation is separated from transient failures.  
**Required acceptance test:** Timeout one code and return definitive 404 for another; only the definitive invalid code may be removed.

## Issue 78 — Edge Lab accepts impossible default decimal odds for Kelly sizing

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Edge Lab validates persisted/default odds against the permitted range at load and save, so Kelly’s divisor cannot use impossible prices.  
**Required acceptance test:** Load malformed default odds and test fallback; verify 1.9 persistence and captured-price boundary behavior.

## Issue 79 — Two-period H2H path ignores direct provider H2 scores

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Two-period H2H now reads provider-supplied `h2A/h2B` values directly and does not infer them from FT-H1.  
**Required acceptance test:** Test two-period direct H2, 4-period quarter derivation and absent H2 source separately.

## Issue 80 — Engine Health Brier score mixes unconditional probability with decisive outcomes

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** Brier contributions now use decisive-conditional probability and exclude push rows. The ECE ledger still records `winProb` from unconditional `p.winProbability`; global and per-league ECE bins use that field against decisive win/loss labels.  
**Required acceptance test:** Store the same decisive `_dec` value in the ECE entry and use it for both global and per-league calibration. Exclude push rows from ECE or model them with an explicitly coherent three-outcome metric. Test exact 0.40/0.20 example.

## Issue 81 — ESPN season lookback uses `Math.min` where a lower-bound clamp is intended

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** ESPN lookback and prime ranges use `Math.max` for the lower-year bound rather than `Math.min`.  
**Required acceptance test:** Test current season 2027/lookback 2 and 10; verify identical request and priming spans.

## Issue 82 — NCAA opponent synthetic IDs may diverge across canonical and raw name variants

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NCAA synthetic alias ID seeding now maps canonical and known name variants to the same synthetic team identity.  
**Required acceptance test:** Use canonical/variant spellings in reciprocal history rows and verify H2H resolver returns the real shared meeting.

## Issue 83 — Tracker v3 fetch/push can concurrently mutate and replace the shared cache

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tracker v3 fetch and push are serialized through a shared promise chain, with per-batch cache persistence.  
**Required acceptance test:** Run concurrent fetch/push and simulate mid-push failure; verify no cache object clobber and every accepted batch persists.

## Issue 84 — Provider cores clear shared fixture fields before checking whether their run is stale

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Provider cores check request generation after their final await and before resetting shared DOM/context fields.  
**Required acceptance test:** Overlap runs for each provider and assert stale generation never clears winning run fields.

## Issue 85 — Duplicate keys in EuroLeague context object overwrite selected 5-game arrays

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Duplicate context literal keys were removed so the intended `*Dates5` and FT arrays are not shadowed by later entries.  
**Required acceptance test:** Parse the object literal and verify each key appears once; test team with fewer than five valid H1 games.

## Issue 86 — Auto-fetch event resolver can return a previous day’s final before today’s scheduled game

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Auto event resolver now ranks all matches by actionable state (`pre`, then `in`, then `post`) and proximity rather than returning first day match.  
**Required acceptance test:** Use consecutive-day series with yesterday final and today pregame/live event; assert correct target event is chosen.

## Issue 87 — Shared tracker competition resolver has no Sportradar dispatch branch

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbTmFetchCompetition` now has a Sportradar dispatch branch rather than falling through to an empty ESPN slug.  
**Required acceptance test:** Resolve a tracked Sportradar event through the actual helper with provider event/competition IDs; check other provider routes unchanged.

## Issue 88 — Team ID lookup accepts ambiguous substrings and inherited object properties

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Team ID map lookup uses own-property checks and refuses ambiguous reverse-fragment matches instead of selecting the longest key or inherited prototype property.  
**Required acceptance test:** Test exact keys, unambiguous fragment, ambiguous `new`, and `constructor`.

## Issue 89 — ESPN loader can show “No upcoming matches” after the target-day request fails

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The ESPN target-day failure is now surfaced or labeled as an incomplete slate. Sportradar season failures mark the returned array with `bbIncomplete`, but downstream consumer paths do not consistently read/display that marker; partial seasons can still be presented without a visible completeness warning.  
**Required acceptance test:** Propagate `bbIncomplete`/`bbFailedSeasons` into every consuming fixture/history selector and block claims of complete coverage; test one failed season with other seasons successful.

## Issue 90 — Empty team catalogs/Euro clubs can be cached as valid results

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Empty/failed team catalog and empty Euro club results are no longer retained as long-lived cache entries; catalog keys are normalized.  
**Required acceptance test:** Return empty once then populated; confirm retry and normalized-key cache reuse.

## Issue 91 — SportyBet line fetch mishandles ambiguous event results and capped lists

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Sporty line lookup handles the ambiguous match object before `.event` access, passes match options and checks page completeness.  
**Required acceptance test:** Exercise ambiguous, capped, single exact and incomplete page lists; verify differentiated status rather than generic fetch error.

## Issue 92 — SportyBet list writers race and event cache is unbounded

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Sporty list writers now use a shared quality comparator so complete entries outrank capped entries; the event cache is bounded and force refresh does not erase the last good list before success.  
**Required acceptance test:** Race full/fast refresh and failing forced refresh; verify complete cache survives and LRU evicts beyond cap.

## Issue 93 — Slate preloading can ingest previous-league fixtures under a new league key

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** League switch now clears slate fixture IDs and resets the timer/cache state before setting a new league key.  
**Required acceptance test:** Switch NBA→Euro and reverse while timer runs; assert no old fixture ID is ingested under new league.

## Issue 94 — Proxy fetch can throw “direct skipped” instead of the worker failure

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Proxy-fetch error reporting prioritizes the worker failure and includes direct-attempt context rather than throwing a stale “direct skipped” reason as primary.  
**Required acceptance test:** Force CORS skip plus worker 500; assert the worker message is primary.

## Issue 95 — Fetch timeout ends at response headers, not after body parsing

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbFetchT` keeps its timeout alive while `response.json()`/`response.text()` consumes the body, not just until headers arrive.  
**Required acceptance test:** Stub headers-success/body-never-resolves; assert timeout rejects and caller releases in-flight slot.

## Issue 96 — Live fetch leaks abort listeners and continues after cancellation

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Live fetch now honors pre-aborted signals, removes abort listeners in cleanup and skips proxy fallback after caller cancellation.  
**Required acceptance test:** Run repeated polls on one signal and abort before/during request; assert no listener accumulation or proxy fallback.

## Issue 97 — DataCloneError retry loses the original timeout/signal

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The DataCloneError retry path now uses its own timeout/AbortController rather than an unbounded retry without a signal.  
**Required acceptance test:** Force DataCloneError then stalled retry; verify bounded rejection and sync can recover.

## Issue 98 — NCAA global request queue can continue after its fixture run is stale

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NCAA request queue accepts a `runValid` predicate and rechecks it before and after pacing delay; history loop stops enqueueing when fixture run is stale.  
**Required acceptance test:** Start a large fetch, change match generation mid-run and verify stale queued tasks reject/skip before hitting provider.

## Issue 99 — Sportradar seasons are hard-coded and the loader reads at most two IDs

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** Season IDs are now discovered dynamically and merged with configured fallback IDs, fixing the hard-coded-current-season issue. But `srSeasonMatches` still chooses `allIds.slice(0, 3)` when no preferred season is supplied; it does not load until the required history window is satisfied if that requires more than three seasons.  
**Required acceptance test:** Implement a history-depth/valid-row stop condition, continuing through discovered season IDs until coverage is adequate or exhausted; report partial history explicitly. Test more than three seasons required.

## Issue 100 — Durable restore can reload repeatedly when storage remains unavailable

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The automatic restore reload is guarded by a `sessionStorage` one-shot marker and a same-document fallback flag, so repeated reloads are suppressed when session storage works.  
**Required acceptance test:** Browser-test localStorage quota failure with sessionStorage available; also test sessionStorage blocked and ensure the app degrades without reload loop.

## Issue 101 — Service worker returns a 504 JavaScript stub when the provider script is unavailable

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The service worker now includes `bb-fetch.js` in the app-shell precache and `handleScript` checks cache before network. But install deliberately swallows every failed `cache.add`, and a cold offline script miss still returns HTTP 504 JavaScript, causing script-load failure rather than a usable offline/degraded app state.  
**Required acceptance test:** Make script precache a required install condition or provide a deterministic cached 200 JS bootstrap that displays a controlled offline state; test cold and warm offline installs.

## Issue 102 — Service worker precaches missing icons and manifest lacks standard PWA icons

**Post-fix verdict:** **NOT VERIFIED — referenced icon assets were not included in the uploaded files**  
**Source evidence:** The updated manifest references four PNG icons (192/512 regular and maskable) and the service worker precaches `apple-touch-icon.png` and `favicon-32.png` too. The upload contains no image files or deployment asset manifest, so existence, dimensions, content type and deployed URLs cannot be verified.  
**Required acceptance test:** Provide the icon assets or a repository ZIP containing them, then verify all manifest/SW paths resolve with correct dimensions and MIME types; remove stale precache paths.

## Issue 103 — Handicap refresh interval invokes refresh work every 1.5 seconds while visible

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Handicap field polling interval has been reduced from 1.5 seconds to 5 seconds.  
**Required acceptance test:** Profile a visible mobile session and verify market lines still refresh promptly when changed.

## Issue 104 — Charset declaration appears late in the document head

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** UTF-8 charset declaration is now at the beginning of the document head, before script/style content.  
**Required acceptance test:** Serve without charset header and verify non-ASCII team names and scripts decode correctly.

## Issue 105 — `bbActualForPick` is unused and has stale winner/market handling

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The unused `bbActualForPick` helper is removed, avoiding a stale divergent actual-value mapper.  
**Required acceptance test:** Search all supplied source files for references and run settlement/calibration smoke tests.

## Issue 106 — Advanced pace projection is computed but not served by FT projection

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The unused advanced pace-adjusted projection calculation is no longer performed as though served; the score-input projection remains authoritative and challenger metadata is explicit.  
**Required acceptance test:** Compare FT projections/edges/picks before and after for advanced-eligible and ineligible fixtures.

## Issue 107 — `bbSetClosing` is internally unused and duplicates CLV sign logic

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The dead duplicate `bbSetClosing` CLV writer has been removed, leaving the maintained CLV path.  
**Required acceptance test:** Search for dead references and test closing-line capture/sign orientation.

## Issue 108 — Unused registries and learned-recency persistence helpers remain in the source

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Dead lock/config/recency persistence declarations and unused helper pair have been removed; the intentionally hard-disabled repair stub is also removed or disconnected.  
**Required acceptance test:** Run startup, config panel, tuning, calibration and settlement smoke tests; confirm no references remain.

## Issue 109 — Engine Health subtitle says “last 50” while metrics use 100 log entries

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The Engine Health subtitle now labels the 100-line diagnostic window that the snapshot actually uses.  
**Required acceptance test:** Render with >100 debug entries and verify count window and subtitle.

## Issue 110 — Run-path tuning decoder omits `recp<N>` profile keys

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The verified-tuning decoder now delegates to the canonical grid-key decoder, including indexed recency profile keys.  
**Required acceptance test:** Seed multi-profile `recpN` verified config and assert run-time applied weights are exact.

## Issue 111 — Season boundary tables are duplicated in two functions

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Season start month and single-year league tables now have a single shared definition used by both date/season functions.  
**Required acceptance test:** Run season-boundary fixtures across all listed leagues and compare previous outputs.

## Issue 112 — Second-half projection declares but never assigns derived series

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** `bbComputeSecondHalfProjection` now assigns the derived H2 arrays and uses them in the unresolved-team-ID fallback rather than declaring dead variables.  
**Required acceptance test:** Strip team IDs with valid fetched FT/H1 series and verify derived H2 path; test both-period and four-period leagues.

## Issue 113 — Grade default odds is null and used in a break-even divisor; price-collapse constant is unused

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** The grade odds input now has an explicit numeric default and a guarded divisor; the unused price-collapse constant is removed.  
**Required acceptance test:** Run grade self-tests at default, above and below boundary odds; verify output remains within intended caps.

## Issue 114 — Failed NCAA halves lookup seeds a shared boxscore cache

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** NCAA half-result cache stores only complete successful half data; shared boxscore cache is seeded only with a valid object payload.  
**Required acceptance test:** Inject null/malformed payload and one failed endpoint; verify no poisoned shared cache entry and later retry succeeds.

## Issue 115 — Exit-time tracker POST can exceed keepalive body budget after extras are added

**Post-fix verdict:** **PARTIALLY FIXED — a material part of the original requirement remains**  
**Source evidence:** The exit body now drops line memory and trims pick entries until `JSON.stringify(body).length` is below the target. It does not shrink the `deletes` list, and uses JavaScript character count rather than encoded byte length; deletes or multibyte data can still push the keepalive body above the browser budget.  
**Required acceptance test:** Measure UTF-8 bytes with `TextEncoder`; trim optional line memory, picks, then deletes according to safe replay semantics until total payload is <60 KB. Test maximum delete set and multibyte content.

## Issue 116 — Failed durable-mirror transactions restore queues but do not re-arm retry timers

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Durable dirty and ledger queue failures now restore the queued entries and re-arm retry timers with backoff.  
**Required acceptance test:** Force IndexedDB transaction failure without subsequent writes; verify retries occur and drain the queue after recovery.

## Issue 117 — `syncLedger` treats equal record counts as proof that mirror and local contents match

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Equal-count mirror/local ledger states now compare IDs, union missing rows and update the mirror rather than assuming equal counts mean equal content.  
**Required acceptance test:** Seed same count/different IDs; test tombstones/deletions to ensure a union does not resurrect intentionally deleted batches.

## Issue 118 — Storage remove/clear wrappers delete overflow copies before native operation succeeds

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Storage wrapper now performs native `removeItem`/`clear` before deleting overflow copies, so a native exception cannot discard the newer in-memory value.  
**Required acceptance test:** Force native remove/clear to throw while overflow exists; verify newer value remains readable.

## Issue 119 — Tuner rollback restores parameters but not persisted apply-history metadata

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tuner rollback restores persisted applied-history and last-applied metadata in addition to parameter registry values.  
**Required acceptance test:** Force a late proposal write failure and verify both parameter state and audit trail return to exact prior values/absence.

## Issue 120 — Forced tracker hydration can overlap a prior run and stale completion clears the newer promise

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Tracker hydration now uses generation/owner checks before clearing the shared promise or writing state from a run that has been superseded.  
**Required acceptance test:** Overlap forced and normal hydration and verify old run cannot clear newer slot or overwrite newer snapshot.

## Issue 121 — SportyBet settlement scope defaults to regulation-only for uninformative descriptions

**Post-fix verdict:** **CLOSED BY DESIGN — preserve regulation-only model; do not add a universal OT allowance**  
**Source evidence:** The engine keeps its documented regulation-only modelling contract. When SportyBet market settlement scope is not known from the market description/source, it now records `unknown` rather than claiming `regulation_only`; it does not add a universal OT allowance. This is the agreed design disposition, not an unimplemented universal fix.  
**Required acceptance test:** For each supported provider/market, document settlement scope with authoritative rules and only add an explicit per-market model/settlement bridge where verified. Do not alter the regulation-only baseline globally.

## Issue 122 — Learner transaction errors do not use the localStorage fallback queue

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Learner IndexedDB transaction failures now enqueue an idempotent fallback write rather than relying solely on the separate durable mirror.  
**Required acceptance test:** Force abort/error and assert queue receives exactly one batch; verify later flush and mirror dedup.

## Issue 123 — Learner fallback flush clears queued batches before the localStorage write commits

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Learner fallback flush retains/restores queued batches and resolver state on localStorage write failure rather than clearing before a confirmed write.  
**Required acceptance test:** Force quota exception and retry; ensure each resolver settles once and data remains queued until commit.

## Issue 124 — PWA restore can overwrite user input entered before async restore completes

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** PWA interaction listeners are installed before asynchronous workspace restore and restore honors the user-interacted guard.  
**Required acceptance test:** Delay IndexedDB restore, type into form immediately, and assert typed values survive; no-input restore must still hydrate.

## Issue 125 — Team-name normalization strips ampersand before converting it to “and”

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Team-name normalization replaces ampersands with “and” before punctuation stripping, so `&`/`and` variants converge.  
**Required acceptance test:** Test “North & South”, “North and South” and “A&M” alias behavior in team identity and fixture matching.

## Issue 126 — Contextual pace code can coerce missing rest/schedule inputs to zero

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Contextual rest/schedule inputs are validated as raw finite values before numeric coercion, preventing null/blank-to-zero verification bypass.  
**Required acceptance test:** Test null/blank/boolean with verification flag versus true numeric zero; ensure only real zero is honored.

## Issue 127 — Data-quality badge builders return before their implementation blocks

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Data-quality chip builders no longer unconditionally return empty before their implementations; the functions can produce the documented chip.  
**Required acceptance test:** Run H/M/L data-quality fixture and DOM render test; verify error fallback still returns safe empty output.

## Issue 128 — Worker base URL literal is duplicated across files and global names

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Worker base URL is centralized behind one base accessor/constant; duplicate literal endpoint copies were removed in supplied scripts.  
**Required acceptance test:** Grep both files for endpoint literal and change test config to prove every consumer uses same base.

## Issue 129 — Cloud request builder can create an empty Bearer header

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Cloud request builder omits Authorization entirely when the token is empty rather than sending `Bearer `.  
**Required acceptance test:** Test empty and populated token headers; ensure all normal cloud entry points still guard unset credentials.

## Issue 130 — Team dropdown can render suggestions for an input value that has since changed

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Team dropdown checks that the input value still equals the query captured before awaiting catalog fetch before rendering suggestions.  
**Required acceptance test:** Slow the catalog response, clear/change input and verify no stale dropdown is displayed.

## Issue 131 — One failed worker capability probe discards the last known-good capability data

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Worker capability probing now retains last known good capabilities after a single failed probe and only drops them after repeated failure.  
**Required acceptance test:** Inject one and two sequential probe failures and then success; verify age and failure counter behavior.

## Issue 132 — Empty standings response is cached for six hours

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Standings fetch initializes the cache object defensively and avoids caching an empty standings table.  
**Required acceptance test:** Return empty table once then populated data; verify a subsequent request fetches again.

## Issue 133 — KBL team-code expression can stringify undefined; EuroLeague boxscore job key may remain held after throw

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** KBL conditional expression now parenthesizes the selected team code before fallback, preventing literal `undefined`; EuroLeague boxscore job key cleanup is in `finally`.  
**Required acceptance test:** Test missing home/away team code and force boxscore apply throw; ensure job can be retried.

## Issue 134 — Duplicate object keys and an unused KBL header constant

**Post-fix verdict:** **FIXED IN SOURCE — runtime regression proof outstanding**  
**Source evidence:** Duplicate `competitionId`/`seasonId` properties and unused KBL header constant were removed, leaving one explicit expression per field.  
**Required acceptance test:** Run schedule fetch tests for ESPN and KBL; assert returned gameRefs match previous live behavior.

---

# Final acceptance position

The code review does **not** justify saying “everything is 100% fixed.” The defensible current statement is:

- **116 issues** have a corresponding apparent source correction at static source-review level.
- **14 issues** remain partially fixed.
- **1 issue** has a new regression (Issue 18).
- **1 issue** remains not fixed (Issue 69).
- **1 issue** cannot be verified without the referenced icon assets (Issue 102).
- **1 issue** is closed by design rather than by adding a code change (Issue 121).

For clarity, the accounting is **116 source-level fixes + 14 partial + 1 regression + 1 not fixed + 1 asset-verification gap + 1 design closure = 134**. The 17 not-yet-accepted issues are the 14 partials, the regression, the unfixed timeout and the unverified assets. Issue 121 is closed by design. No end-to-end runtime acceptance has been executed.

## Minimum work remaining

1. Correct the Issue 18 scoped team-effect training keys and add cross-competition positive/negative tests.
2. Replace the Issue 69 timeout-only race with cooperative cancellation or generation fencing before state writes.
3. Make Issue 16 import atomic/staged so malformed/truncated input cannot commit a prefix.
4. Extend Issue 24 manual validation to handicap and WOU semantics.
5. Fix all Issue 35 trim paths so archived overflow is retained from the same mutable archive snapshot used for retention.
6. Use decisive probability consistently for both Brier and ECE in Issue 80.
7. Propagate Sportradar incomplete markers (Issue 89), remove the three-season hard cap or explicitly define it as a product limit (Issue 99), and make the PWA script cold-offline failure controlled (Issue 101).
8. Make Issue 115 keepalive sizing byte-accurate and include deletes.
9. Complete server/backend verification for Issues 5 and 50; supply and verify all icons for Issue 102.
10. Decide whether strict 3-of-5 H2H veto must be enabled by default (Issue 40) or whether the agreed policy is being changed.

## Release recommendation

**Do not declare 134/134 fixed yet.** Resolve the regression and not-fixed issue first, close the partial findings, supply the missing icon assets/backend evidence, and then run the full regression matrix. The current upload is syntactically valid, but syntax validity is not proof of correct basketball calculations, data integrity or settlement behavior.

---

# Original agreed disposition (preserved verbatim below)

# BB Basketball Engine — Final agreed disposition of Issues 1–134

**Purpose:** This is the final technical decision record for the 134 submitted findings. It preserves every original finding and its original proposed fix verbatim in each issue's Section A, then records the final independent verdict and the recommended disposition in Sections B and C. The document settles the disagreements that can be settled from source evidence and clearly records the few items that still require a missing source file, a provider identifier, or an explicit product/configuration owner decision.

**What “final” means here:** every numbered issue has a disposition and an implementation instruction. It does **not** mean that all 134 are confirmed active production bugs, that all external providers have been queried exhaustively, or that the application has passed a live browser integration test.

## Source baseline and verification limits

| Source | Exact supplied file | SHA-256 |
|---|---|---|
| `BB.zip` | `BB.txt` (the uploaded `index.html` source snapshot) | `d9b0f835cd832259f28d744e897f2961503bfa13cb513c51c9abfe22cad3eda0` |
| `bb-fetch.zip` | `bb-fetch.js` | `f18ff6d629ae10b9badc3a414ffcad51e074f4c328f9624e61d725070fe4d7f9` |

The uploaded archives contain only `BB.txt` and `bb-fetch.js`. They do not contain `sw.js`, `manifest.json`, the icon assets, the worker backend, or a runnable browser test harness. Browser/worker/service-worker claims are therefore distinguished from facts directly verified in the supplied snapshots. The separate model reported that it checked a later remote repository checkout for `sw.js` and `manifest.json`; that is useful corroboration, but the repository URL and full commit identity were not supplied here, so those two source files are not part of this independently reproducible baseline.

This is a static source review. A code snippet, arithmetic derivation, or Node-extracted helper check is called an executed test only where the supplied record establishes that it was actually executed. All other tests below are proposed regression gates, not claimed test results. No engine source code has been changed by this document.

## Locked technical contracts

### 1. Canonical margin coordinate: Team A minus Team B

The canonical internal signed margin for winner and handicap work is:

```js
const aMargin = Number(projAFT) - Number(projBFT);
```

The positive direction means Team A; the negative direction means Team B. This same coordinate must be used by handicap and winner pick generation, P10 margin candidates, simulation `marginMean`, simulation margin samples, simulation synchronization, replay/tuner calculations, learner records, and settlement actuals.

`computeMarginProjection()` is a boundary helper that returns a **physical home-team-perspective** margin: A−B when Team A is home, and B−A when Team A is away. Convert its result exactly once when entering the canonical Team-A calculation path:

```js
const roleA = getFixtureSideRole("A");
const marginTargetA = roleA === "home" ? marginTargetHome
  : roleA === "away" ? -marginTargetHome
  : NaN;
```

If the caller can calculate `projAFT - projBFT` directly, prefer that and do not route through a home-space conversion at all.

### 2. Meaning of `getMarginPick()` and `view.flip` in the margin-market module

In the handicap/WOU module, after the edge has been normalized to Team-A space, `getMarginPick()` returning `HOME` is the module's internal **Team A** token and `AWAY` is its internal **Team B** token. The role lookup inside `getMarginPick()` is a validity gate that refuses an unknown fixture orientation; it does not perform a second sign conversion.

`bbMmHandicapPick` maps that internal token to `TEAM A` / `TEAM B`; `p.side` is an internal A/B side token (`home` means Team A, `away` means Team B); `selectedSideEdgeForProbability()` signs the edge for that selected internal side. `view.flip` is the provider-orientation adapter for SportyBet line/outcome sides and `wm.a`/`wm.b` are already mapped to engine Team A/Team B. **Do not apply another `roleA` conversion after the edge is already in Team-A space. Do not convert the A-space simulation edge back to physical home-space before the sim-sync `getMarginPick()` consistency check.** Either conversion would double-flip the Team-A-away case.

### 3. Market-specific margin quantities and threshold policy

| Decision | Canonical input | Required market policy |
|---|---|---|
| FT Handicap | `aMargin + lineA` | Handicap threshold; gate on the combined cover edge. |
| Winner leg of Winner & Total | `aMargin` | Winner threshold, not handicap threshold. |
| P10 handicap candidate | A-space margin projection; `edge = projection + lineA` | Accept a negative signed margin; do not apply the non-negative scoring-projection guard. |
| P10 winner candidate | A-space margin projection | Accept negative values; no total line subtraction. |
| FT/period scoring totals | Scoring projection | Keep `projection - line` and non-negative score validation. |
| Settlement handicap actual | `teamAMargin + marketLine` | Existing Team-A settlement convention remains authoritative. |

The current handicap generator already calls `getMarginPick(p.edge, league, "handicap")` after setting `p.edge`; it already gates on the combined edge. The repair is to calculate that edge in the correct coordinate system, not to change the gate quantity. The WOU winner leg currently uses the home-space `mg.margin` and the handicap threshold; it must use `aMargin` and the winner threshold.

### 4. Simulation recentering and P10

`bbBuildUnifiedFullMarketSimulation()` defines `rawMarginMean = aMean - bMean`, which is Team-A-minus-Team-B. Its `marginMean` option must also be Team-A-minus-Team-B before the builder computes `marginShift = marginTarget - rawMarginMean`. Once that is true, the normal symmetric mean adjustment (`aMean += shift/2`, `bMean -= shift/2`) is correct. **Do not use the previously proposed `_roleShift` multiplier. It is withdrawn.**

P10 needs three coordinated changes: (1) allow negative projections when `isMargin === true`; (2) construct `_p10MarginBase` in Team-A space, directly as `projAFT - projBFT` under the current regulation-only analytical contract; and (3) use `projection + line` for handicap, not the generic totals formula `projection - line`.

The current engine's analytical score/simulation contract is regulation-only: `bbOtAllowance()` currently returns zero and the simulation metadata describes regulation-only model samples separately from official external settlement. Do not add non-zero overtime points to P10 or the analytical projection merely to fix the coordinate mismatch. Overtime-inclusive official settlement, when the bookmaker's exact market rules require it, is a separate settlement-scope concern. The model's regulation-only policy remains unchanged by this audit.

`bbUnifiedSimSyncMarginPickProjection()` must consume the simulation's A-space target directly, set `p.edge = targetA + lineA`, and compare it with the existing internal `p.side` using `getMarginPick()` in that same A/B coordinate. No home-space conversion is inserted in that consistency check.

### 5. Winner & Total joint probability

The WOU generator initially computes an independent product as an initialization/fallback. The source also contains `bbUnifiedSimJointWou()`, which pairs the same simulation indices from `sim.samples.margin` and `sim.samples.ft`, applies the winner and total conditions to each same-game sample, and returns joint win/push/loss masses. On a successful unified simulation, `bbApplyUnifiedSimulationToPick()` overwrites the initial independent probability with that co-sampled joint result. Thus the claim that the independence product necessarily survives a successful simulation is not correct. The remaining weakness is the fallback: if a simulation is absent or fails, the independent product may remain on the pick. That fallback must be explicitly marked and must not be treated as a verified same-game joint probability. Prefer NO PLAY/unavailable when the product is not permitted by policy.

### 6. Integer handicap push lattice — Issues 21 and 41 are one fix

Basketball final score margins lie on an integer-point lattice. Keep raw latent simulation samples intact for any continuous diagnostic/co-sampling consumer, but quantize the handicap margin only once at the settlement-facing handicap summary boundary before comparing to the line. An integer line can then receive push mass; a half-point line cannot push. Do not add a second rounding pass in the shared forecast-error calibration helper. This resolves the ledger-dependent rounding discrepancy without contaminating WOU's paired raw samples or unrelated totals.

### 7. H2H contract — Issue 40

The accepted engine requirement is **three hits in the last five valid H2H meetings when five meetings exist**. Do not dynamically lower the requirement to `ceil(n/2)` for two, three, or four meetings. When fewer than five valid meetings exist, report `INSUFFICIENT` rather than pretending that one of two or two of four is the documented three-of-five test. A push is not a hit. The qualification label, `BB_710` settings, 710 qualification, final H2H requirement, and support-share reporting must use the same last-five rule. The strict gate's enable/force state remains a separate activation question; the rule mismatch must not be described as blocking every pick when the strict gate is disabled.

### 8. Provider and storage integrity decisions

- **Issue 25:** use a real `settledAt`/result-available timestamp when the provider supplies one. A `+3h` estimate is only a labelled conservative proxy, not verified availability time. An unresolved historical cutoff fails closed.
- **Issue 49:** the live SofaScore unique-tournament record for ID `25878` identifies it as Finland **1. Division B**. Therefore the `finland_1_division_b` mapping is supported; the duplicate `finland_1_division` mapping is the erroneous collision. The correct ID for `finland_1_division` has not been established here and must not be guessed. See [SofaScore unique-tournament API: 25878](https://www.sofascore.com/api/v1/unique-tournament/25878), accessed 2026-11-30.
- **Issue 99:** Sportradar documents a Global Basketball Seasons endpoint, but says that global endpoint returns at most three seasons per competition. Its FAQ recommends the Competition Seasons endpoint to find a season ID for historical queries. Provider-driven discovery is therefore a real available design, subject to API access/coverage; it is not unlimited history by itself. Keep the hard-coded list as a fallback and load only as many seasons as the engine's stated history requirement needs. See [Global Basketball Seasons](https://developer.sportradar.com/basketball/reference/global-basketball-seasons) and [Global Basketball FAQ](https://developer.sportradar.com/basketball/reference/global-basketball-faq), accessed 2026-11-30.
- **Issue 121:** preserve the regulation-only analytical model. Do **not** add a universal overtime allowance or claim a universal UNDER bias. But do not stamp an uninformative provider market description as `regulation_only`: keep `marketSettlementScope = "unknown"` / unverified unless the exact market rule is identified. `bbALActualForMarket()` treats unknown scope as unavailable for scope-sensitive markets, which is safer than recording the wrong actual and training on it.
- **Issue 53:** the NBA tier/value mismatch is a detectable table inconsistency, but source code does not establish whether the tier label or the numeric thresholds are the intended policy. Preserve current values until the configuration owner confirms intent; add a validator/diagnostic, not an automatic mutation.
- **Issues 101–102:** the second model reports that it verified the service-worker stub, precache list and missing PNGs in a remote repository checkout. The two archives attached to this review do not contain `sw.js`, `manifest.json`, or the icon directory, so this review cannot independently reproduce that checkout result. Keep the reported remote verification as corroboration and verify it against the exact deployed commit before modifying those assets.

## Final implementation tiers

The following partition contains all 134 issue numbers exactly once. The tier is an implementation/dependency grouping, not a severity count and not a claim that every issue is a confirmed production bug.

| Tier | Workstream | Issue numbers | Count |
|---|---|---|---:|
| 0 | Coordinate / probability contract — implement as one coordinated change | 1, 2, 3, 11, 21, 23, 38, 39, 41, 80 | 10 |
| 1 | Integrity and settlement | 4, 7, 13, 15, 24, 40, 43, 121 | 8 |
| 2 | Security | 5, 36, 50, 129 | 4 |
| 3 | Learning and tuner | 6, 12, 14, 16, 17, 18, 19, 20, 42, 45, 46, 47, 48, 61, 67, 68, 71, 75, 110, 119 | 20 |
| 4 | Persistence and races | 27, 28, 35, 54, 55, 57, 58, 59, 62, 63, 64, 65, 69, 72, 73, 83, 84, 92, 100, 116, 117, 118, 120, 122, 123, 133 | 26 |
| 5 | Provider and network ingestion | 8, 9, 10, 22, 25, 26, 29, 30, 49, 51, 56, 60, 66, 74, 76, 79, 81, 82, 85, 86, 87, 88, 89, 90, 91, 93, 94, 95, 96, 97, 98, 99, 114, 115 | 34 |
| 6 | UI, dead code and hygiene | 31, 32, 33, 34, 37, 44, 52, 53, 70, 77, 78, 101, 102, 103, 104, 105, 106, 107, 108, 109, 111, 112, 113, 124, 125, 126, 127, 128, 130, 131, 132, 134 | 32 |
| | **Total** | **1–134, exactly once** | **134** |

## Final implementation order

1. **Tier 0, one PR:** normalize Team-A margin coordinates; repair P10 signed-margin acceptance and `+ line`; align recentering, sim-sync, tuner/replay and settlement; apply the single integer-handicap push transform; use decisive-conditional probabilities for Kelly/Brier; retain successful WOU co-sampling and harden its failure fallback.
2. **Tier 2 security:** remove the public client secret, encode untrusted HTML fields, bound cloud requests, and make low-level auth headers conditional. These can be isolated after review of affected deployment/configuration.
3. **Tier 1 integrity/settlement:** fix trap-gate API failures, WOU push grading, manual-settlement validation, H2H score semantics, team-scoped trap keys and unresolved settlement diagnostics; set unknown settlement scope to unknown.
4. **Tier 4 persistence primitives before their callers:** retryable DB opens, commit-aware flush, safe local fallbacks, serialized cache writes and tombstone-aware reconciliation. Do not implement blind union merges that resurrect deleted records.
5. **Tier 3 learning/tuner:** repair time leakage, duplicate learning rows, sample/family mapping, lexical scope errors, key destructuring, scoped overrides/fingerprints and rollback metadata. Only train from verified, deduplicated, correctly settled records.
6. **Tier 5 provider ingestion/network:** score completeness, as-of fail-closed behavior, competition identity and catalog correctness, cancellation/timeout semantics, season discovery and fixture resolution. Provider-specific behavior must be tested against live payload fixtures.
7. **Tier 6 UI/dead code/hygiene:** restore correct labels/rendering/input lifecycle, remove proven dead code, unify duplicate tables/keys, and address PWA/service-worker assets once the exact deployed files are checked.

## Final regression gate for the coordinate contract

| # | Fixture / condition | Expected result |
|---:|---|---|
| 1 | Team A home; A=104, B=99; Team-A line −3.5 | A-margin +5; handicap edge +1.5; Team A selected. |
| 2 | Team A away; A=95, B=100; Team-A line +3 | A-margin −5; handicap edge −2; Team B selected. |
| 3 | Team A away; A=105, B=100 | Winner leg selects Team A and uses `wm.a`. |
| 4 | Team A away; A=95, B=100 | Winner leg selects Team B and uses `wm.b`. |
| 5 | Negative Team-A margin in P10 | Margin candidate accepted. |
| 6 | Negative scoring projection in P10 | Scoring candidate rejected. |
| 7 | Handicap P10 edge | Uses `margin + line`; total P10 edge remains `projection - line`. |
| 8 | Simulation re-centering, Team A home | `meanTeamA - meanTeamB` reaches the A-space target. |
| 9 | Simulation re-centering, Team A away | Target is negated once at the home-to-A boundary; simulated A-margin reaches that A-space target. |
| 10 | Sim-sync consistency check | Uses A-space target/edge directly; no second `roleA` conversion. |
| 11 | `view.flip` false and true | Team A/B identity, outcome ID, price cell and settlement remain invariant after provider mapping. |
| 12 | Integer and half-point handicap lines, with and without forecast-error ledger | Identical integer-grid push behavior; integer lines can push; half-point lines cannot. |
| 13 | WOU with successful simulation | Final WOU probability equals same-index co-sampled joint win/push/loss. |
| 14 | WOU simulation absent/failed | Independent-product fallback is never presented as a verified joint estimate; unavailable/NO PLAY or an explicitly allowed fallback policy is applied. |

The entire regression gate must run through pick generation → P10 → unified simulation → probability/EV/grade → tracker payload → settlement. A unit-level helper test alone does not close a cross-path issue.

---

## Issue-by-issue verification

For each numbered issue below, Section A preserves the original submitted text and original proposed fix. Section B is the final verdict. Section C is the recommended disposition. Where the final agreement supersedes an earlier tentative statement, Sections B/C below control.

## Issue 1 — Handicap edge mixes home and Team A perspectives

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] Handicap pick edge mixes home-perspective margin with team-A-perspective line; pick generation and settlement grade opposite conditions

- Location: index.html (no section markers exist in this upload), bbMmHandicapPick, line 53704: `p.line = hm.line; p.proj = mg.margin; p.marginProjection = mg.margin; p.edge = mg.margin + hm.line; p.rawEdge = p.edge;`; margin source bbMmMargin line 53694 `var m = computeMarginProjection(fc.projAFT, fc.projBFT);` feeding computeMarginProjection lines 34210-34211 `if (roleA === "home") return Number(teamAProj) - Number(teamBProj); if (roleA === "away") return Number(teamBProj) - Number(teamAProj);`; line convention bbMmHandicapMain line 53618 `line: view.flip ? -c.line : c.line` (team-A-perspective, confirmed by test fixture at line 42165 pick "TEAM A -3.5" with line -3.5); sim-sync path bbUnifiedSimSyncMarginPickProjection line 5775 `p.edge=settlementMargin+line;p.rawEdge=target+line;`; pre-sim P10 path lines 39734-39735 `if(bbStrictFinite(line)){o.line=Number(line);o.edge=Number(proj)-Number(line);}` and 39747 `_p10Push("handicap",_p10MarginBase,_simHandicapLine,true)` where 39716 shows `_simHandicapLine = Number(_sh.line)` (same team-A line); settlement ground truth lines 30786-30787 `const teamAMargin = isTeamAHome ? sHome - sAway : sAway - sHome; const coverMargin = teamAMargin + marketLine;`; side stamping lines 53709-53711 `var side = dec.pick === "HOME" ? "home" : "away"; p.pick = side === "home" ? "TEAM A" : "TEAM B"`.
   - Why it's an issue: `computeMarginProjection` returns a HOME-perspective margin (proven by execution: with roleA="away" it returns B−A), but `hm.line` is stored from team A's perspective, and settlement computes `coverMargin = teamAMargin + marketLine` in team-A perspective. So `p.edge = mg.margin + hm.line` adds a team-A line to a home-perspective margin. Whenever team A is the away team (a fully supported state: getFixtureSideRole at 35208 maps team A to "away" and settlement detects `_teamASide` independently), the correct team-A cover edge is `-(B−A) + line`, but the code produces `(B−A) + line` — the margin term has the wrong sign, so the pick side is generated from a mirrored condition and then graded by settlement against the true condition. Additionally the two generation paths contradict each other: the sim-sync path uses `settlementMargin + line` while the P10 pre-sim path uses `proj − line`; for the same fixture the pre-sim and post-sim edges differ by `2*line`, so at least one path is inverted relative to settlement even when team A is home. The tuner replay (`evaluatePickWithParams`, 15659) inherits the same mirrored edges, so learning data is poisoned too.
   - Proof: Executed. Harness (real extracted functions, node): `computeMarginProjection(100,95)` → +5 with roleA="home", −5 with roleA="away" (home-perspective confirmed). A-away scenario projA=95, projB=100, line(A)=+3: `bbMmHandicapPick` edge = margin(5) + 3 = 8 → pick "TEAM A"; correct team-A cover edge = (95−100)+3 = −2 → TEAM B; settlement computes coverMargin = (95−100)+3 = −2 → "Team B covers". Generation and settlement disagree. A-home sanity case: margin 5, line −3.5 → edge 1.5 = settlement coverMargin 1.5 (only consistent case). Model-vs-settlement win-event check: homeMargin=4, L=+3 → model win event true, settlement win event false.
   - Damage to the engine: Every handicap pick for a fixture where team A is away (roughly half of all games, since team A is whichever team the user entered first) is generated from a sign-flipped edge: wrong side picked, win probability computed for the wrong side (`bbSignalOutcomeProbabilities(selectedSideEdgeForProbability(p.edge, side), ...)` at 53713), wrong confidence grade, wrong stake, and a guaranteed long-run loss pattern that settlement then grades as losses. The P10/sim-path contradiction additionally corrupts picks for A-home fixtures by ±2*|line|. Learning/calibration (tuner, ECE) trains on the mirrored edges, so calibrated thresholds adapt to a broken objective.
   - Permanent fix: Make the handicap edge team-A-perspective everywhere. In bbMmHandicapPick (line 53704) replace `p.edge = mg.margin + hm.line;` with the A-perspective margin plus line: `var aMargin = Number(fc.projAFT) - Number(fc.projBFT); p.proj = aMargin; p.marginProjection = aMargin; p.edge = aMargin + hm.line;` (keep `p.rawEdge = p.edge;`). In bbUnifiedSimSyncMarginPickProjection (line 5775) convert the home-perspective `settlementMargin` to A-perspective before use: `var roleA=(typeof getFixtureSideRole==="function")?getFixtureSideRole("A"):""; var aSettleMargin = roleA==="away" ? -settlementMargin : settlementMargin; p.edge=aSettleMargin+line;p.rawEdge=(roleA==="away"?-target:target)+line;`. In the P10 path (line 39734) make margin-market edges use plus: `if(bbStrictFinite(line)){o.line=Number(line);o.edge=isMargin? (Number(proj)+Number(line)) : (Number(proj)-Number(line));}` (the `isMargin` flag is already in scope at 39733). Test: extract the three functions with the existing harness, run the A-away case projA=95, projB=100, line +3 → all three paths must yield edge −2 and pick "TEAM B"; run the A-home case margin 5, line −3.5 → edge 1.5 matching settlement coverMargin 1.5; then settle a stored A-away handicap pick and confirm resultStatus matches the pick direction.
   - Improvement after the fix: Handicap generation, simulation sync, pre-sim calibration and settlement all evaluate the identical team-A cover condition for every fixture orientation; win probabilities, confidence grades, stakes and tuner training data are computed for the side actually picked, and the two generation paths stop contradicting each other.

### B. My independent verification and assessment

**Verdict: CONFIRMED. Original diagnosis: CORRECT. Original proposed fix: CORRECT IN PRINCIPLE; COORDINATE IT WITH ISSUE 3 AND FIX THE P10 SIGNED-MARGIN GUARD.**

`computeMarginProjection` is home-perspective, while `bbMmHandicapMain` produces a Team-A-oriented line and settlement uses `teamAMargin + marketLine` (BB.txt, approximately lines 34201–34210, 53617–53625 and 30783–30808). The canonical handicap edge must therefore be `aMargin + lineA`, where `aMargin = projAFT - projBFT`.

The second model is right about the side-token contract in this module. `getMarginPick` is sign-based: positive returns `HOME`, negative returns `AWAY`, after checking that Team A's venue role is known (approximately lines 34212–34241). In this margin-market pipeline those tokens are engine-side Team A/Team B aliases, not an instruction to reinterpret the sign as the physical venue side. `bbMmHandicapPick` stamps HOME as TEAM A and AWAY as TEAM B; `selectedSideEdgeForProbability` flips for `away`/Team B (approximately lines 34254–34257); `providerHandicapSide` uses `view.flip` to translate the engine side to the provider's side. `bbMmView` validates direct/reversed team ordering, and the WOU outcome groups are likewise mapped back into engine A/B order by `view.flip` (approximately lines 53603–53615 and 53644–53661). Once the edge is in Team-A space, adding a second `roleA` sign conversion before `getMarginPick` would be a double conversion.

The original A-space edge correction is therefore correct in principle. The integration point that must change together is Issue 3: make `marginMean`, `winner_margin` and `handicap_margin` Team-A-space. Once the simulation target is A-space, `bbUnifiedSimSyncMarginPickProjection` should consume it directly; the original proposed home-to-A conversion inside sim-sync must not be applied a second time.

There is one additional P10 defect the original proposal misses. `_p10Push` currently rejects every negative `proj` before checking `isMargin` (approximately line 39727). A negative signed margin is valid, so this guard must reject negative values only for non-margin markets.

### C. My own recommended fix

**Use Team-A space as the canonical handicap representation across generation, P10 and simulation.** In `bbMmHandicapPick`, require a valid Team A/Team B fixture identity, then derive:

```js
var aMargin = Number(fc.projAFT) - Number(fc.projBFT);
p.proj = aMargin;
p.marginProjection = aMargin;
p.edge = aMargin + Number(hm.line);
p.rawEdge = p.edge;
var dec = getMarginPick(p.edge, league, "handicap");
```

Retain the module's engine-side mapping: `dec.pick === "HOME"` means Team A and `dec.pick === "AWAY"` means Team B. Keep `side` as that engine-side token for `selectedSideEdgeForProbability`, `p.side`, `providerHandicapSide` and the `wm.a`/`wm.b` convention. Do not add a second role-based sign conversion here; `view.flip` is the provider-orientation adapter.

Make every connected path agree:

1. **P10 margin base:** use `projAFT - projBFT` under the current regulation-only analytical contract (do not add OT points). For a margin candidate use `edge = projection + line`; totals continue to use `projection - line`.
2. **P10 signed values:** change the `_p10Push` guard to allow negative `proj` when `isMargin === true`, e.g. `if (!marketAllowedForLeague(mk) || !bbStrictFinite(proj) || (!isMargin && Number(proj) < 0)) return null;`.
3. **Simulation:** per Issue 3, pass an A-space `marginMean` into the builder. Its `rawMarginMean = aMean - bMean` and margin samples then share the same sign convention.
4. **Simulation sync:** use `targetA` directly and set `p.edge = targetA + lineA`; recheck with `getMarginPick(p.edge, ...)` in the same engine A/B orientation. Do not convert the already-A-space simulation target a second time.
5. **Provider orientation:** preserve `view.flip` and verify both direct and reversed provider fixtures so Team A's handicap side and price remain attached to Team A.
6. **Replay/tuner/settlement:** stored margin projections and actual margins must be Team-A-space, with handicap edge `projection + line`.

**Regression cases:** Team A home A=100/B=95, lineA=-3.5 → edge +1.5 → HOME/Team A. Team A away A=95/B=100, lineA=+3 → edge -2 → AWAY/Team B. Team A away A=105/B=100, lineA=+3 → edge +8 → HOME/Team A. Assert probability, provider side, output label, simulation recheck and settlement match for both `view.flip` values. Include negative A-space P10 margins and confirm those candidates are retained; unknown fixture role must remain NO PLAY.

## Issue 2 — Winner leg of Winner & Total is stamped from the wrong perspective

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] Winner leg of Winner & Total picks is stamped "TEAM A"/"TEAM B" from a home-perspective margin, so it is graded against the wrong team when team A is away

- Location: index.html, bbMmWouPick, line 53735 `var wDec = getMarginPick(mg.margin, league, "handicap");` with `mg.margin` from bbMmMargin line 53694 (`computeMarginProjection`, home-perspective), side resolution line 53739 `var side = wDec.pick === "HOME" ? "home" : "away", dir = /^UNDER/i.test(String(tPick)) ? "under" : "over";` and stamping line 53745 `p.pick = (side === "home" ? "TEAM A" : "TEAM B") + " & " + dir.toUpperCase(); p.side = side; p.wouDir = dir;`; settlement grades the text literally: line 30790 `const _isA = (t) => /^(TEAM\s*A|HOME)\b/.test(t), _isB = (t) => /^(TEAM\s*B|AWAY)\b/.test(t);` followed by the w_ou branch requiring team A's actual win for "TEAM A" picks.
   - Why it's an issue: `wDec.pick === "HOME"` means "the HOME team wins by the projected margin" because `mg.margin` is home-perspective. But line 53745 renders that home-team pick as the literal text "TEAM A", and settlement (30790+) matches "TEAM A" against team A regardless of whether team A is home or away. When team A is away, a positive projected home margin selects the home team (= team B), yet the pick is labelled "TEAM A & OVER/UNDER" — the exact mirror of the modelled event. The sibling analytics-ledger path handles this correctly (lines 47723 and 47882 map "HOME" through roleA: `roleA === "home" ? "TEAM_A" : roleA === "away" ? "TEAM_B"`), which per the sibling-disagreement rule proves the settlement-facing rendering is the wrong side.
   - Proof: Executed. Harness: `computeMarginProjection(100,95)` with roleA="away" → −5 (home-perspective). Fixture A=away, projA=95, projB=100: `mg.margin = 5` → `getMarginPick(5,...)` → "HOME" → `side="home"` → `p.pick = "TEAM A & OVER"`. But the model actually selected the home team, which is team B; settlement's `_isA("TEAM A & OVER")` then requires team A (= the away side here) to win. Modelled event and graded event are opposite.
   - Damage to the engine: Every Winner & Total pick in an A-away fixture is graded against the team the model did not pick: model winners settle as losses and vice versa. The pick text displayed to the user also names the wrong team, so stakes are placed on the wrong selection. Confidence grade, EV (`p.evPerUnit = joint * (mine - 1) - (1 - joint)` at 53753) and the win probability are all computed for the wrong side; learning/calibration trains on mirror-graded records.
   - Permanent fix: Decide the winner leg in team-A space and stamp it consistently. In bbMmWouPick derive the team-A margin and pick A/B directly: `var roleA=(typeof getFixtureSideRole==="function")?getFixtureSideRole("A"):""; var aMargin = Number(fc.projAFT) - Number(fc.projBFT); var pickA = aMargin > 0;` gate with `var wDec = getMarginPick(aMargin, league, "winner");` (the winner market key, matching the standalone winner threshold policy), then set `p.pick = (pickA ? "TEAM A" : "TEAM B") + " & " + dir.toUpperCase();` and compute `cw = bbMmComponent(aMargin, pickA ? "TEAM_A" : "TEAM_B", league, "winner", null)`. Test: A-away fixture projA=95, projB=100 → pick must be "TEAM B & …"; settle a fixture ending 95-100 and confirm resultStatus "win" when the total leg also wins; A-home fixture must be unchanged.
   - Improvement after the fix: The w_ou winner leg names and is graded against the same team the margin model selected, for both fixture orientations, matching the analytics-ledger mapping; settlement, display and learning agree.

### B. My independent verification and assessment

**Verdict: CONFIRMED. Original diagnosis: CORRECT. SECOND MODEL'S MAIN OBJECTION: CORRECT; ITS A-SPACE CORRECTION IS VALID WHEN THE ENTIRE WOU PATH RETAINS THE ENGINE TEAM-A/TEAM-B ORIENTATION.**

The current `mg.margin` is home-team-perspective, but the WOU path stamps the returned `HOME` token directly as `TEAM A` and `AWAY` as `TEAM B`. That is wrong when Team A is away, because `getMarginPick` is deciding from a home-perspective margin. The second model is right that, after changing the input to `aMargin = projAFT - projBFT`, positive maps to the engine's Team A side (`HOME` token in this module) and negative maps to Team B (`AWAY` token).

The exact source supports that contract across this module. `selectedSideEdgeForProbability` treats `home` as the positive engine side and flips for `away`/Team B (approximately lines 34254–34257). `bbMmWouMain` creates `a`/`b` outcome groups by mapping provider home/away outcomes back to engine Team A/Team B using `view.flip` (approximately lines 53644–53661). The WOU price lookup then uses `wm.a` for the HOME/Team-A token and `wm.b` for the AWAY/Team-B token. Therefore the previous assessment that every HOME token must be converted to physical venue home was incorrect for this market module. Fixture role is checked to reject unknown orientation; `view.flip` translates the engine-side selection to the provider side.

The original proposed correction—derive `aMargin`, apply the `winner` threshold, choose Team A/B from the A-space sign, and compute `cw` with `TEAM_A`/`TEAM_B`—is the right direction. It must also keep `p.winnerMargin`, `side`, the `wm.a`/`wm.b` price cell and diagnostic text aligned to the same A/B identity. The winner-threshold correction is also required (Issue 38).

### C. My own recommended fix

**Adopt the Team-A-space winner calculation and keep the existing engine-oriented A/B outcome mapping.** The central shape is:

```js
var roleA = getFixtureSideRole("A");
if (roleA !== "home" && roleA !== "away") {
  return bbMmFinish(bbMmNoPlay(p, "Team A home/away role is unknown."));
}
var aMargin = Number(fc.projAFT) - Number(fc.projBFT);
var wDec = getMarginPick(aMargin, league, "winner");
if (wDec.pick === "NO PLAY") {
  return bbMmFinish(bbMmNoPlay(p, wDec.reason));
}
var pickA = aMargin > 0;
var side = pickA ? "home" : "away"; // engine-side token: Team A or Team B
var cw = bbMmComponent(aMargin, pickA ? "TEAM_A" : "TEAM_B", league, "winner", null);
var ct = bbMmComponent(tEdge, dir, league, "ft", L);
```

Stamp `p.pick` as TEAM A or TEAM B from `pickA`; keep `side` consistent with the engine-side token; select `mine` and `ids` from `pickA ? wm.a : wm.b`; and store `p.winnerMargin = aMargin`. Keep `view.flip` as the provider-orientation transform—do not add an additional role-based sign conversion after the margin is already Team-A-space. Preserve the NO PLAY result for ties/insufficient margin and leave the total leg unchanged.

**Regression tests:** A=95/B=100 with Team A away must select TEAM B, use `wm.b`, calculate Team-B probability and settle as a win when Team B wins and the total leg wins. A=105/B=100 with Team A away must select TEAM A, use `wm.a` and Team-A probability. Repeat both cases with `view.flip` true and false; assert the selected provider outcome ID belongs to the named team. Confirm the winner threshold, not the handicap threshold, is used.

## Issue 3 — Simulation margin re-centering uses incompatible margin perspectives

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] Simulation margin re-centering shifts team means in the wrong direction when team A is away, and the shifted means overwrite ftCalc.projAFT/projBFT

- Location: index.html, bbBuildUnifiedFullMarketSimulation, lines 4723-4724: `var marginShift=Number.isFinite(marginTarget)?marginTarget-rawMarginMean:0;` / `if (Number.isFinite(marginTarget)) { aMean += marginShift/2; bMean -= marginShift/2; }`; meta line 4948 `meanTeamA:_bbSimMean(samples.team_a),meanTeamB:_bbSimMean(samples.team_b),...rawMarginMean:rawMarginMean,marginTarget:...`; propagation into the run flow at lines 39839-39844: `if (_simAligned && _simAligned.ok === true && ...) { const _simDeltaA = Number(_simAligned.meta.meanTeamA) - Number(ftCalc.projAFT); ... ftCalc.projAFT = Number(_simAligned.meta.meanTeamA); ftCalc.projBFT = Number(_simAligned.meta.meanTeamB); }`.
   - Why it's an issue: `rawMarginMean` and `marginTarget` are home-perspective margins (the target derives from `computeMarginProjection`, home-perspective per the handicap edge sign defect). Increasing `aMean` by shift/2 raises the home-perspective margin only when team A is home (home margin = A−B). When team A is away the home margin is B−A, so `aMean += shift/2; bMean -= shift/2` moves the simulated home margin to `raw − shift` instead of `raw + shift` — exactly away from the target, doubling the margin error to `2*raw − target`. The samples.team_a/team_b drawn from those shifted means are then wrong per-team projections, and lines 39839-39844 overwrite `ftCalc.projAFT/projBFT` with them, silently corrupting team totals, quarter splits, and `bbMmMargin` for every subsequent pick of the run.
   - Proof: Hand-computed with the quoted expressions: team A away, base means A=95, B=100 → rawMarginMean (home-persp) = B−A = 5; marginTarget = −2 → marginShift = −7 → aMean = 95 + (−3.5) = 91.5, bMean = 100 − (−3.5) = 103.5 → simulated home margin = 103.5 − 91.5 = +12, while the target was −2. The recenter moved the margin from +5 to +12, the opposite of the intended correction. For team A home the same code yields raw + shift (correct), which is why A-home fixtures behave.
   - Damage to the engine: For A-away fixtures the simulation enforces the wrong margin (doubled error), so handicap/winner market samples, `meanTeamA/meanTeamB`, and the post-sim projection overwrite are all corrupted; team totals and quarter splits built from the overwritten `ftCalc.projAFT/projBFT` inherit the error; the corrupted margins then feed the mirrored-edge handicap logic of the handicap edge sign defect, compounding it.
   - Permanent fix: Make the shift side-aware at lines 4723-4724 so the recenter always moves the home-perspective margin toward `marginTarget`: `if (Number.isFinite(marginTarget)) { var _roleShift=(typeof getFixtureSideRole==="function"&&getFixtureSideRole("A")==="away")?-1:1; aMean += _roleShift*marginShift/2; bMean -= _roleShift*marginShift/2; }`. With this, the A-away case above becomes aMean=98.5, bMean=96.5 → home margin −2 = target, and `meanTeamA` again corresponds to team A, making the overwrite at 39844 safe. Test: re-run the harness scenario (A=away, raw 5, target −2) and assert the simulated home-margin mean equals −2; assert `ftCalc.projAFT` after the overwrite equals the corrected team-A mean; assert A-home fixtures produce samples identical to before the change.
   - Improvement after the fix: The simulation hits the requested margin target for both fixture orientations, per-team sample means remain the projections of the actual teams, and the post-sim projection overwrite propagates correct values instead of corrupted ones.

### B. My independent verification and assessment

**Final verdict: CONFIRMED. ORIGINAL COORDINATE-MISMATCH DIAGNOSIS: CORRECT. ORIGINAL `_roleShift` FIX: WRONG AND WITHDRAWN.**

`bbBuildUnifiedFullMarketSimulation()` computes `rawMarginMean = aMean - bMean`, which is Team-A-minus-Team-B. The run caller supplies `marginMean` using `computeMarginProjection()`, which is home-team-perspective. For Team A away, `projAFT=95` and `projBFT=100`, the raw mean is −5 while the current target is +5. The current shift therefore moves the simulation to A−B=+5 instead of −5. The source-level mismatch and downstream overwrite of `ftCalc.projAFT/projBFT` are confirmed.

The earlier role-sign multiplier is mathematically wrong. Multiplying the shift by a role sign does not align the target with `rawMarginMean`. Convert the target into Team-A space first, then compute the ordinary symmetric shift. The P10 source also has a separate defect: `_p10Push` rejects negative projections before checking `isMargin`, and it applies the totals `projection - line` formula to margin markets. These must be fixed in the same coordinate-contract change (also Issue 1).

### C. My own recommended fix

**Canonicalize the target before it enters the simulation builder; do not change the builder's already-correct symmetric shift.** At the run boundary, either calculate Team-A margin directly or convert the home-space value exactly once:

```js
const roleA = getFixtureSideRole("A");
const marginTargetHome = computeMarginProjection(
  Number(ftCalc.projAFT),
  Number(ftCalc.projBFT)
);
const marginTargetA = roleA === "home" ? marginTargetHome
  : roleA === "away" ? -marginTargetHome
  : NaN;
```

Prefer to construct the P10 regulation-only margin base directly in A-space:

```js
const _p10MarginBase = Number(ftCalc.projAFT) - Number(ftCalc.projBFT);
```

Do not add `_p10OTTeamA - _p10OTTeamB` to this analytical projection under the current engine contract: the analytical model is regulation-only and `bbOtAllowance()` currently returns zero. If the contract is intentionally changed in the future, that requires a separate explicit design decision and tests; it is not part of this repair.

The P10 candidate helper must accept negative signed margins and use the correct formula by market family:

```js
if (!marketAllowedForLeague(mk) || !bbStrictFinite(proj) ||
    (!isMargin && Number(proj) < 0)) return null;

if (bbStrictFinite(line)) {
  o.line = Number(line);
  o.edge = isMargin ? Number(proj) + Number(line)
                    : Number(proj) - Number(line);
}
```

Pass `marginMean: marginTargetA + _p10MarginApplied` to the simulation builder. Inside the builder keep:

```js
var marginTarget = Number(opts.marginMean); // A minus B
var rawMarginMean = aMean - bMean;           // A minus B
var marginShift = Number.isFinite(marginTarget)
  ? marginTarget - rawMarginMean : 0;
if (Number.isFinite(marginTarget)) {
  aMean += marginShift / 2;
  bMean -= marginShift / 2;
}
```

`bbUnifiedSimSyncMarginPickProjection()` must consume the simulation's A-space margin target directly, set `p.edge = targetA + lineA`, and call `getMarginPick(p.edge, ...)` without converting back to physical home-space. In this module, `HOME`/`AWAY` and `p.side` are internal Team A/Team B aliases once the edge is in A-space; a further `roleA` conversion would double-flip Team A when away.

**Regression tests:** Team A home A=100/B=95 → target A=+5 and final simulated A−B=+5. Team A away A=95/B=100 → home-boundary target +5 converts once to A target −5 and final simulated A−B=−5. Team A away with home-space target −2 converts to A target +2. Include a nonzero `_p10MarginApplied`; assert P10 accepts negative A-margins and computes handicap edge with `+ line`; assert `meanTeamA`/`meanTeamB` remain attached to their respective teams. Repeat simulation sync with Team A home/away and `view.flip` true/false; no home-space conversion is permitted after canonicalization.
---

## Issue 4 — Trap-gate sample statistics API is incomplete

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] Trap-gate sample stats object lacks share/min/max/med/sd — entire trap battery crashes per pick and is silently skipped

- Location: index.html, bbSampleStats line 24257 (`return {n:values.length,mean:...,values:values};`) vs its only consumer applyBBMarketGate lines 24554-24579 (`const S = bbSampleStats(_smp);` ... `S.share((x) => ...)`, `S.min`, `S.max`, `S.med`, `S.sd`); live call path run engine line 40697 `applyBBMarketGate(finalPicksForDisplay, rawMarketInputs, league, ...)`.
   - Why it's an issue: bbSampleStats returns only { n, mean, values }. applyBBMarketGate calls S.share(...) (line 24560), reads S.min (24561), S.max (24562), S.share again (24569-24570), and S.med/S.sd (24579). None exist on the returned object, so as soon as a pick has a usable trap sample (n >= 5) and a finite positive line — the standard case, since samples come from the last-5 game series — line 24560 throws `TypeError: S.share is not a function`. The per-pick `catch (_ge)` at line 24680 swallows it, sets marketIntegrity = { status: "UNVERIFIED", signals: [GATE_ERROR] } and continues, so T1 (never-scored-below/above), T2 (hit-rate < 45%), T3 (bait ranges), T4 (SD disagreement), T7 (line move), RF, H2H and T10 signals plus the whole `status === "BLOCK"` handling (forcePickNoPlayWithNote + bbShadowLog, lines 24670-24679) are skipped. Even without the throw, S.min/S.max (undefined >= L → false) could never fire T1. The gate only "works" when the sample is empty or thin (n < 5) — i.e. exactly when there is nothing to check.
   - Proof: Executed (node): bbSampleStats([10,20,30,40,50,60]) → keys ['n','mean','values']; `S.share((x)=>x<15?1:0)` throws `TypeError: S.share is not a function`; S.min/S.max/S.med/S.sd all undefined. bbSampleStats is defined once (24257) with no other definition in index.html or bb-fetch.js; its only caller is 24554. applyBBMarketGate is called at 40697 in the live run pipeline on finalPicksForDisplay.
   - Damage to the engine: the entire trap/integrity veto battery (T1/T2/T3/T4 BLOCK paths) is dead in the normal path: picks the engine intends to hard-block as traps (hit-rate < 45%, bait lines, > 1.5 SD disagreements) are displayed as playable picks with an "UNVERIFIED / trap gate error" badge instead of NO PLAY. All recent-form, H2H and line-move signal annotations are also lost for those picks.
   - Permanent fix: give bbSampleStats the API its consumer uses. Replace the function body at 24257 with:
     ```js
     function bbSampleStats(arr) {
       const values = Array.isArray(arr) ? arr.filter(bbStrictFinite).map(Number).slice(0, 5) : [];
       const n = values.length;
       const mean = n ? values.reduce((a, b) => a + b, 0) / n : NaN;
       const sorted = values.slice().sort((a, b) => a - b);
       const share = (fn) => (n ? values.reduce((s, x) => s + (Number(fn(x)) || 0), 0) / n : NaN);
       return {
         n, mean, values,
         min: n ? sorted[0] : NaN,
         max: n ? sorted[n - 1] : NaN,
         med: n ? (n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2) : NaN,
         sd: n > 1 ? Math.sqrt(values.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (n - 1)) : NaN,
         share};
     }
     ```
     Test: feed a fixture whose ft sample is 5 games all above the line (e.g. [110,112,108,115,109]) with an OVER 100 pick and verify marketIntegrity.status stays CLEAR, then repeat with an UNDER 105 pick and verify a T1/T2 BLOCK forces the pick to NO PLAY with a "TRAP BLOCK" note and a BB_SHADOW_BLOCKED entry is logged; verify a pick with an empty sample still gets the T8 INFO signal without any GATE_ERROR badge.
   - Improvement after the fix: T1/T2/T3/T4/T7/RF/H2H/T10 integrity signals and trap BLOCKs actually evaluate on every pick; blocked picks are correctly forced to NO PLAY and shadow-logged, so the displayed picks match the engine's intended veto policy.

### B. My independent verification and assessment

**Verdict: CONFIRMED. Proposed fix: MOSTLY CORRECT, WITH EDGE-CASE GUARDS NEEDED.**

`bbSampleStats` returns only `n`, `mean`, and `values`, but `applyBBMarketGate` calls `share` and reads `min`, `max`, `med`, and `sd`. The consumer's per-pick error handling can turn the resulting exception into an UNVERIFIED/GATE_ERROR result rather than executing the intended trap checks. The defect is in the actual producer/consumer contract, not merely a theoretical type concern.

### C. My own recommended fix

**My recommended correction:** The supplied replacement restores the fields the consumer expects. Before adopting it, define whether sample truncation to five is intentional (the current function and consumer may have different window expectations), ensure `share` rejects non-functions or treats predicate errors safely, and use sample/population standard deviation consistently with the gate thresholds. **Corrected approach:** implement and document the complete API, preserve the intended sample window explicitly, and add tests that verify each T-signal and BLOCK path—not only absence of an exception. Verify an empty/thin sample separately.

---

## Issue 5 — Obfuscated client-side shared secret is shipped in page source

### A. Original issue and original fix (as submitted)

1. [Critical] [SECURITY RISK] Obfuscated worker shared secret embedded in client code (and never used)

- Location: index.html, lines 10392-10408: `const CLIENT_RATE_GATE_TOKEN = (function () { const a = ["be59","7e9a","06e1","0b53","c5c6","910a","656c","3287","7db6","88bb","1345","75ef"]; return a.join(""); })(); const WORKER_SHARED_SECRET = CLIENT_RATE_GATE_TOKEN;`
   - Why it's an issue: A 48-hex-char secret shipped to every visitor (obfuscation is trivially reversible) and the resulting `WORKER_SHARED_SECRET` has zero references anywhere in index.html or bb-fetch.js — it is both exposed and dead. Anyone can extract it and impersonate the client against the worker's rate gate.
   - Proof: Executed: grep shows the only references are the definition and the alias; the concatenated value is recoverable in seconds from page source.
   - Damage to the engine: The worker's rate-limit gate (whatever consumes this secret server-side) is keyed by a public value; attackers can bypass client-side throttling and abuse the worker (cost, blocking).
   - Permanent fix: Delete lines 10392-10408 (unused), and enforce rate limiting server-side by IP/origin without any client-held secret; if a shared secret is truly required, it must never ship in client code. Test: page source contains no concatenated secret; worker rate-limits unauthenticated abuse.
   - Improvement after the fix: No secret material in client code; the worker's protection no longer depends on a publicly recoverable token.

### B. My independent verification and assessment

**Verdict: CONFIRMED EXPOSURE; SERVER-SIDE IMPACT NOT ESTABLISHED. PROPOSED FIX: SOUND.**

The token is constructed from literal fragments in `BB.txt`, aliased to `WORKER_SHARED_SECRET`, and the supplied source search indicates no client-side consumer beyond its definition/alias. Obfuscation does not make a browser-delivered value secret. The uploaded archives do not include the worker implementation, so the claim that an attacker can impersonate a client against a particular server-side rate gate cannot be verified from these files.

### C. My own recommended fix

**Corrected approach:** remove the unused client token and alias. Enforce rate limits and abuse controls at the worker/server, using trusted server-side signals and real authentication where required. Do not describe this as a proven rate-limit bypass until the worker's verification logic has been inspected. Test that the deployed HTML no longer contains the token and independently test the worker's unauthenticated rate limits.

---

## Issue 6 — OMEGA Core Lab holdout can include outcomes unavailable at prediction capture

### A. Original issue and original fix (as submitted)

1. [Critical] [INCORRECT FORMULA] OMEGA Core Lab trains on settlements that did not exist at holdout capture time - time leak inflates the evidence that promotes live parameters

- Location: index.html, runCoreLab, lines 51427-51449: the raw row filter requires `m.settledAt` parseable but never compares it to any capture time; rows are sorted by event start `t` (line 51463) and `fitScope` trains on `err(def, 0, cut)` / `err(th, 0, cut)` - the first 60% by event-start order - with zero settlement-time restriction; each row's own `cap` (capturedAtMs) IS retained at 51463 but never used to bound training data.
   - Why it's an issue: TIME LEAK. A training row settled AFTER a holdout prediction's `cap` still influences the configuration chosen for that holdout, because the split is by event-start order only. The lab's PROVEN gate requires `ci.low > 0 && ci.mean >= 0.15` on diffs computed from these leaked rows, and `res.best` is promoted into `S.core.applied`, so live core projections are tuned on information that did not exist when the holdout predictions were made. The same leak applies to the per-competition sub-scopes built in the byComp loop right after (51465+), since they share `fitScope`.
   - Proof: Executed (code path): rows sorted by `t` (event start); `fitScope` slices the first 60% with no `settledAt` bound; a row with event start before the cutoff but settled 2 days later is admitted. Any such row biases the holdout error toward the promoted configuration.
   - Damage to the engine: The lab's validation evidence is systematically inflated; configurations that only look good with future knowledge get promoted into `S.core.applied` and change live projections and edges for every fixture. This corrupts the learning layer exactly the way a leaked feature corrupts a model, but invisibly.
   - Permanent fix: Parse `settledAtMs` onto every lab row; inside `fitScope` restrict the training slice to rows with `settledAtMs < min(holdout caps)`; return the GATHERING state when too few rows satisfy the restriction. This matches the engine's own leak rule used by `bbSignalLearnedAt`. Test: build a lab run where one early-starting row settles after a holdout cap; assert that row is excluded from the training slice and that the promoted result changes accordingly; assert the byComp scopes inherit the same restriction.
   - Improvement after the fix: The Core Lab's holdout evaluation uses only information available before each holdout prediction, so promotions into live parameters are backed by leak-free evidence.

### B. My independent verification and assessment

**Verdict: CONFIRMED TIME-LEAK RISK. PROPOSED FIX: RIGHT DIRECTION, BUT NEEDS WALK-FORWARD PRECISION.**

`runCoreLab` sorts rows by event time and builds a fit slice from the early portion, while retaining each row's capture time without using it to restrict training relative to each holdout prediction. An early-starting event can settle after a later prediction's capture time and still influence the configuration evaluated on that holdout. The same split logic is reused by competition scopes.

### C. My own recommended fix

**My recommended correction:** A single `settledAtMs < min(holdout caps)` cutoff is a conservative improvement, but it may not correctly model each holdout's information set if capture times vary within the holdout group. **Corrected approach:** use chronological walk-forward evaluation: for each holdout row, train only on rows whose outcome became available before that row's `capturedAtMs`; use settlement time, not event start, for availability. Apply the same rule within each competition. Return insufficient-data/GATHERING where the leak-free sample is too small. Test with a row that starts earlier but settles after the holdout capture.

---

## Issue 7 — Winner & Total settlement treats any total push as a combined-market push

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] w_ou settlement records a push for the combined selection on a total push even when the winner leg loses

- Location: index.html, tracker settlement, lines 30852-30853: `const _wTotal = sHome + sAway; if (Math.abs(_wTotal - marketLine) < 1e-9) { pick.actualScore = "Push (...)"; pick.engineResultStatus = "push"; return "push"; }` - the total-push early return fires BEFORE the winner leg is evaluated; the same defect exists in the learner ledger at line 48255 (`bbALScoreWinnerTotal`: `if (Math.abs(total - line) < 1e-9) return "PUSH";` before the winner check).
   - Why it's an issue: For a combined Winner & Total selection the correct rule (push leg removed, bet resolves on the remaining leg) is: winner-leg win + total push = PUSH; winner-leg loss + total push = LOSS. The engine's own simulator implements exactly that at lines 4651-4653 (`bbUnifiedSimJointWou`: `if (winner && total===line) push++; else if (winner && ...) win++; else loss++;`). Both settlement sites contradict the simulator (sibling disagreement), grading "winner loses + total push" as a refund.
   - Proof: Hand-computed code path: team A loses by 15 with the total exactly on the line -> `_wTotal - marketLine` is 0 -> early return "push" before any winner evaluation; `bbUnifiedSimJointWou` for the same outcome increments `loss`. Two sibling paths give different results for the same event.
   - Damage to the engine: Real losses are recorded as pushes in normal settlement: ROI, W/L/P counts, Brier/ECE labels and the learner's training data are all corrupted every time an on-the-line total coincides with a losing winner leg - a routine occurrence on integer lines.
   - Permanent fix: At both sites, evaluate the winner leg first and only then apply the push rule: winner win + total push -> "push"; winner loss + total push -> "loss"; winner win/loss + total non-push -> win/loss as now. Keep `bbUnifiedSimJointWou` unchanged (already correct). Test: settle an A-away fixture with final 100-115 and line equal to 215 (winner leg loses, total pushes) and assert resultStatus "loss" in both the tracker and `bbALScoreWinnerTotal`; a winner win with the same total must still settle "push".
   - Improvement after the fix: Settlement, simulator and ledger agree on the combined-market rule; losses are no longer laundered into refunds.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE.**

The tracker settlement path returns PUSH on a total-line equality before evaluating the winner leg. The learner ledger has the same ordering. The unified joint simulator, by contrast, evaluates whether the winner leg won before classifying a total push. For a combined selection, a pushed total removes that leg: the winner leg still decides the bet. A losing winner leg plus a pushed total is therefore a loss, not a refund.

### C. My own recommended fix

**Corrected approach:** centralize the WOU settlement rule in one shared evaluator used by tracker, learner ledger, and simulation. Evaluate winner first; winner loss remains LOSS, winner win plus total push is PUSH, otherwise require both legs to win. Also define how a tie/no-result winner leg is handled. The supplied test cases are directionally correct; add both Team A home/away and winner-tie cases.

---

## Issue 8 — NCAA fuzzy team matching admits prefix-school lookalikes

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] NCAA history matching accepts prefix-school lookalikes - Kansas State rows pass the isTarget test for Kansas (token score 74 >= 70)

- Location: bb-fetch.js, bbNCAATokenScore lines 3340-3350 and its consumer isTarget in bbNCAAFetchHistory line 3598: isTarget accepts a row when `bbNCAATokenScore(...) >= 70`; executed scores: `bbNCAATokenScore("kansas","kansas state") = 74`, michigan|michigan state = 74, oklahoma|oklahoma state = 74, texas|texas tech = 74, miami|miami (oh) = 74.
   - Why it's an issue: The fuzzy token score treats "X State"/"X Tech" schools as matches for "X" above the 70 acceptance threshold, so a history fetch for Kansas (or Michigan, Oklahoma, Texas, Miami) admits rows of the differently-named school sharing the prefix. The engine then computes H2H/form from games the target school never played.
   - Proof: Executed (node, functions extracted verbatim): `bbNCAATokenScore("kansas","kansas state")` -> 74; the isTarget predicate at 3598 accepts >= 70, so a Kansas State row passes for Kansas; the UCLA control row is correctly rejected, proving the threshold is the only gate.
   - Damage to the engine: Wrong H2H pools and wrong recent-form series for an entire class of American colleges whose names share a prefix (State/Tech/A&M variants); every projection and gate decision fed by those series is computed from another school's games - wrong results in a normal path.
   - Permanent fix: Make isTarget exact-first: only fall back to the token-score fuzzy match when no candidate row matches an exact normalized alias. At 3598-3600 use: `const exactTeams = rows.filter(t => bbNCAATeamNames(t).some(n => targetNames.has(n))); const useExact = exactTeams.length > 0; const isTarget = t => bbNCAATeamNames(t).some(n => targetNames.has(n) || (!useExact && (bbNCAATokenScore(resolved.canonicalName, n) >= 70 || bbNCAATokenScore(teamName, n) >= 70)));` and apply the same exact-first guard to the division-hit gate at 3421 (best.score >= 70) by requiring a 100-score candidate before accepting a 70-99 score. Test: a bundle with Kansas v UCLA, Kansas State v Baylor, Kansas v Kansas State must keep only the true Kansas rows for a Kansas query; a provider that lists only "Miami Hurricanes" must still resolve through the fallback.
   - Improvement after the fix: NCAA history rows belong to the requested school and only to it; lookalike schools stop contaminating H2H and form data while genuine alias spellings still resolve.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: PARTIAL; EXACT-FIRST ALONE IS NOT ENOUGH.**

The NCAA token scorer can award a score above the acceptance threshold to distinct schools sharing a leading token (for example, a base name and its “State” or “Tech” variant). The consumer accepts scores at or above 70. That lets non-identical schools into a target history pool if the candidate set includes both. This is a material identity-integrity risk for recent-form and H2H construction.

### C. My own recommended fix

**My recommended correction:** The proposed exact-first guard prevents fuzzy fallback only when an exact row exists in the same candidate set. It still admits lookalikes when the exact row is absent. **Corrected approach:** use provider team IDs or a curated alias map first; permit fuzzy matching only when the best candidate is unique and has no competing prefix/suffix variant; require higher confidence for division resolution. Apply the same identity policy to the division-hit gate. Test Kansas/Kansas State, Michigan/Michigan State, and legitimate provider aliases where exact spelling is unavailable.

---

## Issue 9 — Finished Euro/KBL games without scores can become synthetic 0–0 finals

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] Finished games without scores are converted to 0-0 finals and settled

- Location: bb-fetch.js, euroleagueGameIsPlayed lines 3879-3883 (returns true for status result/played/closed/final without checking scores), incrowdGameToEspnCompetition lines 4012/4040/4049: `score: homeScore != null ? String(homeScore) : "0"`, and the KBL twin kblGameToEspnCompetition lines 5693/5721/5730 with the same "0" fallbacks.
   - Why it's an issue: A game marked played/closed whose score feed is missing or empty is converted into a synthetic 0-0 final (`"0"` literals) instead of being withheld as incomplete. Downstream, the engine treats 0-0 as a legitimate finished result: it enters history, settles bets, and feeds quarter/total models.
   - Proof: Hand-computed code path: fixture with `status:"result"`, homeScore null -> euroleagueGameIsPlayed true -> incrowdGameToEspnCompetition emits `completed:true, score:"0"`; settlement of any total over 0.5 then grades a loss against a game whose real score is unknown.
   - Damage to the engine: Fabricated 0-0 finals corrupt team history, H2H series, pace and average-score inputs, and settle real tracked picks against a score that never happened - data corruption and wrong settlement in one step.
   - Permanent fix: Require two valid positive scores before a game is treated as a finished result: in both converters, set `played = played && Number.isFinite(homeScoreN) && Number.isFinite(awayScoreN) && homeScoreN >= 0 && awayScoreN >= 0` (basketball finals cannot be scoreless), and emit `""` instead of "0" when the score is missing so the record stays explicitly scoreless; allow a finite standingsScore only as a real score source. Apply to incrowdGameToEspnCompetition AND kblGameToEspnCompetition. Test: a result-status fixture with null scores must come out not-completed with empty scores; a fixture with real scores must be unchanged; settle a tracked pick against the fixed converter and confirm no 0-0 final is produced.
   - Improvement after the fix: No game without a real final score can enter history or settlement; incomplete feeds surface as missing data instead of fabricated 0-0 results.

### B. My independent verification and assessment

**Verdict: CONFIRMED RISK. PROPOSED FIX: NEEDS A BETTER SCORE-SOURCE CONTRACT.**

The played-state predicate can trust a terminal status independently of score presence, while the EuroLeague/KBL converters substitute the string `"0"` for missing scores. This can produce a completed event whose numeric score is fabricated. A downstream history or settlement path may then treat it as a genuine final.

### C. My own recommended fix

**My recommended correction:** Requiring finite non-negative score values is correct, but “positive scores” is too strict as a universal parser rule and the proposed `standingsScore` exception needs an explicit provenance contract. Basketball can have a team with zero points in exceptional/incomplete feeds; it must not be rejected merely because the numeric score is zero. **Corrected approach:** require both sides to be genuinely present, parseable, and valid; distinguish missing from a legitimate numeric zero; set `completed` only when the provider's final state and score pair are both verified. Never manufacture `"0"`. Test missing, blank, numeric-string, genuine-zero, and real-final cases.

---

## Issue 10 — NCAA verified second-half derivation converts null/blank scores to zero

### A. Original issue and original fix (as submitted)

1. [Critical] [CONFIRMED BUG] NCAA verified-second-half derivation coerces null/blank period scores to 0 via `.map(Number)` and emits a "verified" half

- Location: bb-fetch.js, bbNCAADeriveVerifiedSecondHalf, line 3150: `const h1 = [...].map(Number); const h2 = [...].map(Number);` with inputs `(game, h1Scores, leagueKey, ftScore, oppFtScore, h2Scores, h2OppScores, ...)`.
   - Why it's an issue: `Number(null) === 0` and `Number("") === 0`, so a missing first-half or second-half score becomes a genuine zero instead of NaN. The function then "derives" H2 = FT - H1 from a fabricated H1 (or fabricates H2 directly), stamps the result verified, and the derived half enters period models as real data. Executed: `bbNCAADeriveVerifiedSecondHalf({overtime:false}, null, "ncaa", 78, 70, null, null, false)` returns `{"h2m":78,"h2o":70}` labelled verified-regulation-final-minus-first-half.
   - Proof: Executed (node, function extracted verbatim): the null-input case above returns a verified 78-70 half; `(78,70,40,35)` correctly returns 38/35, proving only the null-coercion path is wrong.
   - Damage to the engine: A game with unknown halves contributes a fabricated "H2 = whole game" observation to second-half projections and form series - systematically inflated period scoring that shifts h2/hq/lq edges and picks.
   - Permanent fix: Replace `.map(Number)` at 3150 with a strict converter that maps null/undefined/""/boolean to NaN: `const toNum = (v) => (v == null || typeof v === "boolean" || String(v).trim() === "") ? NaN : Number(v);` and use it for both arrays; `Number.isSafeInteger(NaN)` is false, so the function returns its not-derived-invalid-score-inputs failure as designed. Test: re-run the null-input case (must fail derivation); the (78,70,40,35) case must still return 38/35; string scores "40" must still work.
   - Improvement after the fix: Verified second-half derivations exist only when every input score is genuinely present; missing data surfaces as missing data instead of fabricated halves.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`bbNCAADeriveVerifiedSecondHalf` applies `Number` to period score inputs before checking them. In JavaScript, `Number(null)` and `Number("")` are zero, so missing values can satisfy integer/non-negative checks and produce a “verified” second-half result from fabricated inputs.

### C. My own recommended fix

**Corrected approach:** reject null, undefined, empty/whitespace strings, and booleans before numeric conversion; then accept valid numeric values and numeric strings if that is the provider contract. Keep the regulation/overtime checks intact. Test null and blank first-half values must fail derivation; numeric strings still work; fully valid H1/FT reconciliation remains unchanged.

---

## Issue 11 — P8 handicap calibration uses totals-style subtraction

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] P8 handicap calibration computes offset with the totals sign convention: |projection − line| instead of |margin + line|

- Location: index.html, script "bb-priority-8-competition-threshold-calibration", _bbP8Edge (lines 53910-53924; offending lines 53914 and 53919); feed: bbMmHandicapPick line 53704 (`p.line = hm.line; p.proj = mg.margin; p.marginProjection = mg.margin; p.edge = mg.margin + hm.line;`) and AL settlement line 48276 (`const judgedMargin = mk === "handicap" ? Number(actualValue) + (line == null ? 0 : line) : Number(actualValue);`).
   - Why it's an issue: For a handicap pick, `projection` is the MARGIN projection (line 53704 stores `p.proj = mg.margin`), and the true handicap edge is `margin + line` — the same convention the settlement uses (`judgedMargin = actual + line`, 48276) and that bbMmHandicapPick itself stores (`p.edge = mg.margin + hm.line`, 53704). But _bbP8Edge's first branch, `if (Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection - line);` (53914), is the totals convention (edge = projection − line) and takes precedence over the correct stored edge at 53915. Every tracked handicap row therefore gets offset = |margin − line| instead of |margin + line|. The margin-fallback branch has the same wrong sign: `if (market === "handicap" && Number.isFinite(line)) return Math.abs(margin - line);` (53919).
   - Proof: Executed (node): extracted _bbP8Edge verbatim (53910-53924) with a _bbP8Value stub; input the exact pick object stored by bbMmHandicapPick/ensureTrackedPickKeys `{marketKey:"handicap", projection:2.0, proj:2.0, edge:-1.5, line:-3.5, lineAtPick:-3.5}` (margin +2.0 on a −3.5 handicap → true edge −1.5, matching p.edge) → _bbP8Edge returned 5.5 instead of 1.5. With the projection/line branch suppressed, the stored-edge path returned the correct 1.5.
   - Damage to the engine: Every handicap row entering P8's offset classification carries a corrupted edge (offset = edge − base at 53950 is computed from the wrong edge), so P8's per-competition/family calibration trains on wrong data and _bbP8Resolve can raise the live handicap threshold by the wrong amount (or fail to raise it) — wrong live filtering of handicap picks across every competition P8 covers, with no error.
   - Permanent fix: in _bbP8Edge, special-case handicap to use the margin+line convention before the generic branch. Replace 53914 with `if (market === "handicap" && Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection + line);` and place after it the unchanged generic branch `if (Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection - line);`; change 53919's `return Math.abs(margin - line);` to `return Math.abs(margin + line);`. Totals-family rows (ft/h1/team_*) keep the generic |projection − line| branch and are unaffected. Test: the pick above must return 1.5; a totals pick {projection:148, line:142.5} must still return 5.5; run bbPriority8SelfTest and confirm all checks pass with handicap fixtures graded against `margin + line`.
   - Improvement after the fix: P8's handicap offset classification matches the settlement convention (margin + line), so its calibration trains on the real pick edges and the live handicap threshold overlay raises by the calibrated amount instead of a corrupted one.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT ONLY AFTER ISSUE 1'S PERSPECTIVE CONTRACT IS FIXED.**

`_bbP8Edge` applies `abs(projection - line)` before considering the stored edge. For the handicap representation in this source, the intended cover expression is a margin plus the Team-A line, consistent with the learner settlement code. The fallback margin branch also uses the wrong sign. This causes the P8 offset classifier to use a different edge than the settlement-facing market.

### C. My own recommended fix

**Corrected approach:** give handicap its own branch using the canonical Team-A convention and only then use the generic projection-minus-line formula for totals. Do not blindly use `abs(projection + line)` until Issue 1 guarantees that `projection` and `line` are both Team-A-oriented. Add a home/away pair of test picks and compare P8's edge to the settled cover calculation.

---

## Issue 12 — Accuracy log re-appends all settled picks whenever any pick changes

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] bb_engine_accuracy_log re-appends EVERY settled pick on every refresh that changed anything, corrupting Brier/ECE calibration metrics with duplicates

- Location: index.html, no section marker; refreshTrackedPickResults accuracy-log block, line 31255 (source array) inside `if (changed || archivedChanged)` (31241); consumers at 31292-31330 (BB_CALIBRATION_METRICS) and 31320+ (BB_CALIBRATION_METRICS_BY_LEAGUE); retrain cadence consumer at 31401-31409.
   - Why it's an issue: double-counting. The block runs whenever ANY pick changed, then line 31255 `(g_trackerState.activePicks || [])` iterates ALL settled picks with proj+actualScore and pushes each into _log again — with no per-pick dedup key in the filter (31256-31263) or the push (31271-31285). Settling 1 new pick re-logs the other 99 already-settled picks too. BB_CALIBRATION_METRICS is computed from `_bEntries.slice(-100)` (31294), so the "recent 100" window is filled by N copies of the same old picks batch-appended in one refresh, and BB_CALIBRATION_METRICS_BY_LEAGUE (31320-31383) aggregates the same duplicated entries. One settled pick per refresh grows the log by the full settled population per refresh, so the window contains each historical result roughly (refreshes since its settle) times, weighted by batching, not by when the result happened.
   - Proof: Hand-computed code path: state has 50 settled picks (all with proj+actualScore), log already has 50 entries. User settles 1 new pick -> changedPicks has length 1 (pushed at 31136), changed=true -> the filter at 31255-31263 selects all 51 settled picks -> _log grows 50 -> 101 entries: the 50 old results now appear twice each, the new result once. `_bEntries.slice(-100)` = the last 100 = duplicates of old results, i.e. the new pick's contribution is 1/100 of the window instead of 1/51, and every old result is double-weighted. Expected: exactly one entry per settled result. Executed (node): confirmed the filter at 31256-31263 contains only status/score-null checks and no id/signature/settledAt dedup condition, so it returns the full settled population on every invocation.
   - Damage to the engine: the Brier score and ECE shown in the engine-health dashboard are wrong (duplicate-weighted toward whatever picks were active during burst refreshes); per-league calibration is wrong by the same mechanism; the retrain-cadence switch at 31404 (`_perf.score < 60 -> _retrainEvery = 10`) is driven by BB_ENGINE_PERFORMANCE derived from these same corrupted metrics, so learning cadence changes for the wrong reason. This is a live-path wrong-number defect on the primary calibration output.
   - Permanent fix: log only the picks that actually changed in this refresh instead of the whole settled population. Replace line 31255 `(g_trackerState.activePicks || [])` with `(changedPicks || [])` (changedPicks is populated at 31136/31207 with exactly the picks whose state changed in this run and is already passed to forceTrackerSaveNow at 31244). The existing filter (win/loss/push + scores present) still guards against pending picks pushed for non-settlement changes. Test: seed 50 settled picks and a log of 50 entries, run refreshTrackedPickResults with 1 newly settled pick, assert _log length is 51 (not 101); assert BB_CALIBRATION_METRICS.n equals the number of distinct results in the window and each pick appears at most once unless it was genuinely re-settled.
   - Improvement after the fix: each settled result enters the accuracy log exactly once at the moment it settles; Brier/ECE and per-league calibration reflect the true recent-100 results, and the retrain cadence reacts to real model performance.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: INCOMPLETE WITHOUT UPSERT/RE-SETTLEMENT HANDLING.**

The accuracy-log append block is reached when any pick changes, but iterates the full active-pick population and selects all already settled rows. It does not deduplicate by stable pick identity. Thus an ordinary refresh can append previously recorded outcomes again, distort the recent-N window, and duplicate league-specific calibration observations.

### C. My own recommended fix

**My recommended correction:** Using only `changedPicks` is a good first correction, provided that list contains all newly settled/actually corrected outcomes and excludes unrelated mutations. **Corrected approach:** upsert one log record per stable tracked-pick ID (or deterministic immutable signature), update the existing record when a settlement is legitimately corrected, and append only when a previously unsettled pick first settles. Then derive Brier/ECE from unique records. Test repeated refresh with 50 existing results and one new result; the log should contain 51 unique picks, not 101 entries.

---

## Issue 13 — H2H series use OT-inclusive scores despite regulation-only analytics contract

### A. Original issue and original fix (as submitted)

1. [High] [CONTRACT VIOLATION] H2H margin series use overtime-inclusive full scores, violating the engine's own regulation-only contract

- Location: index.html, bb710H2HMargins, lines 1861-1863: `var full = bbStrictFinite(e.aFull) && bbStrictFinite(e.bFull) && Number(e.aFull) >= 0 && Number(e.bFull) >= 0; ... var a = full ? Number(e.aFull) : (bbStrictFinite(e.aFT) ? Number(e.aFT) : NaN); var b = full ? Number(e.bFull) : (bbStrictFinite(e.bFT) ? Number(e.bFT) : NaN);` then `out.push({ ts: latest[i].ts, m: a - b });`; same preference in bb710MarginSeries lines 1760-1762 `if (hasFullA && hasFullB) v = mk === "team_a" ? Number(e.aFull) : mk === "team_b" ? Number(e.bFull) : Number(e.aFull) + Number(e.bFull);`; writer of the field at line 1664 `aFull: n(A ? g.fullScoreA : g.fullScoreB), bFull: n(A ? g.fullScoreB : g.fullScoreA),`; contract at lines 10386-10387 `otPolicy: "Strip verified overtime points from every engine-side analytical score. Preserve external live clocks, displayed official scores, market lines and official settlement results."`.
   - Why it's an issue: `aFull`/`bFull` are full-game scores including overtime (`g.fullScoreA`), while `aFT`/`bFT` are the regulation scores the contract mandates for engine-side analytics. The series builders prefer the OT-inclusive values whenever present, so every overtime meeting contributes a margin inflated by OT points. These margins feed `bb710MarginQualification` (line 1928), the H2H veto inside `bb710EvaluateMargin` (line 1884), and the team_a/team_b 710 series — gate inputs, not display values.
   - Proof: Hand-computed code path: writer 1664 stores `fullScoreA` (OT-inclusive) into `e.aFull`; 1861-1863 select `e.aFull` over `e.aFT` whenever both are finite; `m: a - b` pushes the OT-inclusive margin into the qualification series. Example: regulation 100-95 with 5 points of OT for the home side gives series margin 10 instead of 5 — a +5 distortion that can flip a threshold decision at any boundary inside `bb710MarginQualification`.
   - Damage to the engine: The 710 H2H qualification/veto gate is evaluated on inflated margins for OT games, so picks pass or fail the gate on points never played under the market's regulation semantics; team_a/team_b diagnostics and threshold decisions derived from the series are biased, and the engine contradicts its own published semantics contract, making results non-reproducible against the documented model. The same full-score preference exists in bbH2HFinalFT (lines 2003-2007), so the final-margin H2H series carries the identical OT distortion.
   - Permanent fix: Prefer regulation scores and never use full scores for OT games: in bb710H2HMargins replace lines 1861-1863 with `var a = bbStrictFinite(e.aFT) ? Number(e.aFT) : ((e.ot !== true && e.overtime !== true && full) ? Number(e.aFull) : NaN); var b = bbStrictFinite(e.bFT) ? Number(e.bFT) : ((e.ot !== true && e.overtime !== true && full) ? Number(e.bFull) : NaN);` and in bb710MarginSeries (1760-1762) apply the same OT guard so `v` falls back to NaN instead of the full scores when the meeting went to overtime and regulation values are absent. Test: feed a meeting with aFT=100,bFT=95,aFull=105,bFull=100,ot=true and assert the pushed margin is 5; feed a non-OT meeting without aFT but with aFull and assert the fallback still works; run the existing `window.__h2hGateRows` fixture (line 32181, aFull:NaN) and confirm unchanged output. In bbNCAAFetchHistory set `regulationScoreVerified:true` only when `bbNCAAOvertimeStatus(game.raw, null, leagueKey) === false` AND h1+h2 reconciles to myFT with no OT absorption; otherwise emit `regulationScoreVerified:false` and exclude the row from regulation-only series.
   - Location (also): index.html, bbH2HFinalFT, lines 2003-2007 - same OT-inclusive full-score preference as bb710H2HMargins/bb710MarginSeries.
   - Location (also): bb-fetch.js, bbNCAAFetchHistory, lines 3665-3667 and 3710-3711: `regulationScore:g.myFT, opponentRegulationScore:g.oppFT, regulationScoreVerified:true` - NCAA schedule finals (OT-inclusive) are labelled regulationScore and flagged verified, while ESPN rows are regulation-only (stripOTFromScores) and Euro/KBL FT arrays are OT-inclusive, so the FT basis silently differs per provider.
   - Improvement after the fix: All 710 series and H2H gate decisions use regulation-only margins, matching MARKET_SEMANTICS and the simulation meta; OT meetings no longer distort qualification outcomes.

### B. My independent verification and assessment

**Verdict: CONFIRMED CONTRACT VIOLATION. PROPOSED FIX: PARTIAL.**

The market semantics contract says verified overtime points are stripped for engine-side analytical scores. The H2H writer stores `fullScoreA/fullScoreB` in `aFull/bFull`; `bb710H2HMargins`, `bb710MarginSeries`, and `bbH2HFinalFT` prefer those full scores over regulation fields. NCAA history also labels schedule final totals as regulation scores without demonstrating that OT was removed. OT games can therefore enter regulation-only H2H calculations on a different scoring basis from ESPN rows.

### C. My own recommended fix

**Corrected approach:** use explicitly verified regulation scores only. Use full scores only when the event is verified not to have gone to overtime; if an OT game lacks a regulation score, exclude it from regulation-only calculations rather than infer or relabel the final. Fix all series builders and provider normalization consistently. Test OT and non-OT games for NCAA, ESPN, Euro, and KBL, including missing regulation splits.

---

## Issue 14 — Tuner selectors destructure Object.entries keys as candidate data

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Tuner selection filters read count/observations off string keys - selectBestConstantValue and selectBestConfig always return null

- Location: index.html, selectBestConstantValue, line 14857: `.filter(([ d]) => (d.count || 0) >= minSamples)`; and selectBestConfig, line 15380: `.filter(([ d]) => (d.observations || d.count || 0) >= TUNER_REQUIRED_SAMPLE && (d.netDelta || 0) > 0)` — Object.entries yields [key, data] pairs; both filters destructure only the KEY into `d`.
   - Why it's an issue: `d` is the candidate value's STRING key (e.g. "0.25"), so `d.count` / `d.observations` / `d.netDelta` are undefined and every entry fails the filter. Consequences: (1) selectBestConstantValue always returns null, so calibrateEngineConstants (14871, called on the settlement path at 31421) can never propose INJURY_OPPONENT_BOOST_FACTOR — the significance gate at 14946-14957 is unreachable; (2) selectBestConfig always returns null, so refreshConfigGridEvaluationState (15190, called from runRetrospectiveAnalysis at 16297) always reports NO_CHANGE ("No candidate currently improves the existing configuration") — the entire configuration-grid tuner is dead and the Configs panel shows a false NO_CHANGE status whenever candidate data exists; grid proposals (and hence window.applyGridProposalFromUI) can never be produced. The sibling maps destructure correctly `([key, d])`, proving the intended shape. Status detail: silent failure of both tuning-selection paths; one root cause, two sites — merged per self-review rule 7.5.
   - Proof: Hand-computed: scores = {"0.25": {netDelta: 40, count: 200}}; Object.entries → [["0.25", {...}]]; filter receives d="0.25"; "0.25".count === undefined → 0 >= 60 false → qualified=[] → null. Executed: node -e 'const s={"0.25":{netDelta:40,count:200,observations:200}}; console.log(Object.entries(s).filter(([d])=>(d.count||0)>=60).length)' → 0.
   - Damage to the engine: both learning loops are dead: the engine-constant never adapts from settled evidence, and the grid tuner can never surface a proposal even when candidate data shows a positive net delta; accumulated candidate scores are additionally wiped every calibration run (resetConstantCandidateScores at 14872) while never producing a proposal.
   - Permanent fix: line 14857 → `.filter(([v, d]) => ((d && d.count) || 0) >= minSamples)`; line 15380 → `.filter(([key, d]) => ((d && (d.observations || d.count)) || 0) >= TUNER_REQUIRED_SAMPLE && ((d && d.netDelta) || 0) > 0)`. Test: seed localStorage BB_CONST_CANDIDATE_INJURY_OPPONENT_BOOST_FACTOR = {"0.25":{netDelta:40,count:200}} and assert selectBestConstantValue returns {value:0.25,...}; seed BB_CANDIDATE_SCORES_nba_ft with a qualifying entry and assert selectBestConfig returns it and refreshConfigGridEvaluationState reaches PROPOSAL_READY; then run calibrateEngineConstants with ≥75 settled injury picks and assert a BB_CONST_PROPOSAL_ record appears when the significance gate passes.
   - Improvement after the fix: both the injury-boost constant and the configuration-grid tuner learn from settled results and surface proposals in the Configs panel as designed (and the per-market proposal apply path becomes reachable, so the applyTunerProposal market-scoping fix must land too).

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

Both `selectBestConstantValue` and `selectBestConfig` filter `Object.entries(...)` using a one-variable destructuring form that binds the key string, then try to read `count`, `observations`, or `netDelta` from that string. Candidates therefore fail qualification even where the corresponding value object contains strong evidence. This disables the relevant tuner-selection paths rather than merely changing ranking.

### C. My own recommended fix

**Corrected approach:** destructure `[key, data]` (or `[value, data]`) and apply numeric/finite guards to `data` fields. Add tests for one eligible candidate, insufficient samples, non-positive net delta, malformed entries, and the downstream proposal-ready state. The suggested two-site change is appropriate; preserve the value/key shape expected by each function's return object.

---

## Issue 15 — Trap application checks both teams for team-total picks

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Trap-gate application tests BOTH teams' trap keys for team-total picks, so an opposing team's historical trap vetoes an unrelated pick

- Location: index.html, generation line 50546: `const teams = BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c];` (correctly scoped) vs application bbBrApply line 50613: `const hit = [a, c].map((t) => "Team|" + t + "|" + mk + "|" + side)...find((k) => k && traps.has(k));` (unscoped).
   - Why it's an issue: Trap keys are stored per-market with ONLY the market's own team (a `team_a` trap is `Team|<side-A team>|team_a|SIDE`). Generation scopes the candidate team, but application tests both teams, so a historical validated trap for Beta (as side A of an old game, team_a OVER) vetoes Alpha's unrelated team_a OVER pick vs Beta via `forcePickNoPlayWithNote` (line 50617). Generation and application disagree; the scoped sibling proves the unscoped path is the defect.
   - Proof: Hand-computed: pick `team_a` OVER for Alpha vs Beta; stored trap `Team|beta|team_a|OVER` from a Beta-as-side-A game; the `find` at 50613 matches on the second key and blocks the pick.
   - Damage to the engine: Live picks are flipped to NO PLAY by traps that never involved the picked team - suppressed picks, distorted pick volume and a veto layer that punishes the wrong fixture.
   - Permanent fix: In bbBrApply use the identical scoping as generation: `const teams = BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c]; const hit = teams.map((t) => "Team|" + t + "|" + mk + "|" + side).find((k) => k && traps.has(k));`. Test: seed a `Team|beta|team_a|OVER` trap and assert an Alpha-vs-Beta team_a pick is NOT blocked while a genuine `Team|alpha|team_a|OVER` trap still blocks it.
   - Improvement after the fix: The trap veto applies only to the team actually involved in the pick, matching the generation contract.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The trap-key creation path scopes team-total market keys to the actual team represented by the market. The application path instead constructs candidate keys for both fixture teams and blocks on the first match. A trap recorded for the opposing team's `team_a`/`team_b` market can therefore veto a pick about the other team. The generation/application mismatch is the defect.

### C. My own recommended fix

**Corrected approach:** centralize the market-to-team mapping and use the same helper at trap creation and application. For `team_a`, inspect only Team A; for `team_b`, only Team B; keep non-team-total markets' intended fixture-wide scope. Test that a Beta trap does not block Alpha's team-total pick, while Alpha's corresponding trap still does.

---

## Issue 16 — Learner backup import accepts truncated JSON as complete

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Learner backup import accepts a truncated JSON file as a complete import

- Location: index.html, bbALImportFile stream parser, lines 49704-49729: the only loop exit is `while (pos < size && !done)`; `done` is set exclusively by a depth-0 `]` (line 49720). At EOF the function returns without checking `done`, `depth`, `inStr` or leftover `partial`; the "Import done ..." alert (49773) fires unconditionally. A file whose header never contains `"batches":[` also exits silently.
   - Why it's an issue: A file truncated mid-array imports its complete prefix and reports success - "Import done: 0 new runs" or a partial ledger presented as a full restore. A garbage file with no batches header yields the same success alert.
   - Proof: Hand-computed: cut a valid backup at 50% mid-array; parsing ends at EOF with `done === false`; no error path exists, so the prefix is merged and the success alert fires.
   - Damage to the engine: A silent partial restore feeds calibration and training with an incomplete ledger, and the user has no way to know the import failed.
   - Permanent fix: After the loop add `if (!done || depth !== 0 || inStr || partial !== "") throw new Error("Learner backup is truncated or incomplete.");` and treat a stream that never reached the batches header (`phase !== 1`) as the same error. Test: import a 50%-truncated backup and assert a thrown error with no merge; import a valid backup and assert unchanged success; import a file without a batches header and assert the same error.
   - Improvement after the fix: Only structurally complete backups are accepted, so partial restores can no longer silently degrade the training ledger.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: INSUFFICIENT IF PREFIX BATCHES WERE ALREADY MERGED.**

The stream parser marks completion only after reaching the closing batches-array bracket, but the EOF path does not reject an unfinished string/array or missing header before the success alert. A truncated file can therefore be treated as successful after parsing a prefix. The missing-header case is also not rejected clearly.

### C. My own recommended fix

**My recommended correction:** The proposed EOF validation is necessary, but not sufficient if the parser has already merged good-looking prefix batches into live state before discovering truncation. **Corrected approach:** parse into a temporary import staging area; validate the entire stream, header/schema, balanced JSON structure, required fields and terminal state; only then commit the staged merge. Alternatively, apply a reversible transaction/journal. Never display success until durable writes complete. Test truncated-at-mid-array, malformed header, malformed trailing record, valid empty backup, and valid full backup; failed imports must leave live state unchanged.

---

## Issue 17 — Period recent-form components carry full-game values

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] H1/Q1 recent-form components carry full-game scored/allowed values, so period team-total gates and projections compare full-game scores against period lines

- Location: index.html, line 1444: `.map(r => ({...,value:value(r,side),marketOwn:r.myFT,marketOpp:r.oppFT}))` - `marketOwn/marketOpp` are ALWAYS full-game values for every market key including h1/q1; consumed at lines 1517-1521 (`bb710BuildRecentFormComponents`: `scored: Number(r.marketOwn), allowed: Number(r.marketOpp), metric: Number(r.value)`).
   - Why it's an issue: For h1_team_a/q1_team_a the recent-form machinery compares FULL-GAME scores against a PERIOD line. Downstream damage at two live consumers: (a) `bb710EvaluateRecentForm` (1578-1596) runs `summarize("TEAM_A_OFFENCE", data.A.scored, line)` on full-game values; (b) `apRICollectCandidate` (45884-45892) computes `recentProjection = (aSc + bAl)/2` from those series - a Q1 team-total "recent projection" becomes ~95 (full-game mean) instead of ~24.5.
   - Proof: Hand-computed: full-game scored mean 100, allowed mean 90 -> Q1 team-total projection (100+90)/2 = 95, versus the correct period mean ~24.5 - skewed by the full/period ratio; the gate at `summarize(...)` then tests the wrong distribution against the period line.
   - Damage to the engine: Period team-total picks are gated, vetoed and projected from systematically inflated values in a live path; Reverse-Intelligence candidates inherit the same inflated projections.
   - Permanent fix: Make the mapper period-aware: for period markets populate `marketOwn/marketOpp` from the matching period fields (h1/oh1, qN/oppQN - the same fields `value()` already reads at 1438-1441), covering the `qN_team_[ab]` alias forms via the existing `tq` normalization; full-game markets keep r.myFT/r.oppFT. Test: feed a record set with h1 values and assert `bb710BuildRecentFormComponents("h1_team_a", ...)` yields period-scale scored/allowed and the Q1 projection falls to ~24-25; assert full-game markets are unchanged.
   - Improvement after the fix: Period team-total gating, vetoing and projections use period-scale scoring, so lines are evaluated against the right distribution.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; COVER ALL PERIOD ALIASES.**

The record mapper stores `marketOwn`/`marketOpp` from full-game `myFT`/`oppFT` for every market. `bb710BuildRecentFormComponents` then exposes these values as scored/allowed, including for H1/Q1 team-total forms. The recent-form gate and Reverse-Intelligence candidate collector consume those values against period lines, so the scale is wrong by roughly the number of periods.

### C. My own recommended fix

**Corrected approach:** select scored/allowed values by the normalized period market: H1 fields for H1 team totals, the correct Q1–Q4 fields for quarter team totals, and FT fields only for full-game markets. Cover both Team A/B and aliases (including `qN_team_*` and any provider-specific naming). Do not just patch Q1 and H1. Test period-scale means and confirm full-game series do not change.

---

## Issue 18 — Learner team and matchup residuals are not competition-scoped

### A. Original issue and original fix (as submitted)

1. [High] [DESIGN FLAW] Validated learner shares team and matchup residual corrections across competitions with identical team names

- Location: index.html, bbALTeamKeys lines 48791-48793: `return [bbALNormalizeName(sample.teamAName), bbALNormalizeName(sample.teamBName)];` - name-only, no competition scope; training aggregates by bare name (teamAgg 48827-48828) and stores `model.teamEffects[name]` (48839); bbALPairKey (48794-48800) reuses the same unscoped keys; the training-row mapper bbALFitBiasWithValidation (48875-48885) copies `league` but DROPS `competitionId` (zero hits for competitionId in the 48700-49050 block) although the snapshot captures it at 47304.
   - Why it's an issue: Two different teams with the same normalized name in different competitions share one residual effect. The live correction path (48997-49010) applies the name-only delta to `p.proj` and `p.edge`, so a cross-competition residual directly changes projections and edges. `leagueBiases` exists but does not scope teamEffects.
   - Proof: Hand-computed: "Lions" in COMP-A accumulates a +3 team effect; "Lions" in COMP-B gets proj 100 -> 106.333 and edge 5 -> 11.333 from COMP-A's residual.
   - Damage to the engine: Every competition with name-colliding teams receives another competition's residual corrections - wrong projections and edges in the live path, and the effects compound as more cross-competition records accumulate under one key.
   - Permanent fix: Scope every team/matchup key by competition: carry `competitionId` into the training rows and live samples, build keys as `competitionId + "|" + normalized name` (falling back to league scope when competitionId is absent), and invalidate legacy unscoped models on load. Re-tune or keep the min-sample shrinkage so a LOW-sample competition still receives the global/league correction. Test: two competitions with identically-named teams; assert a residual learned in COMP-A does not move COMP-B projections, and that a low-sample competition still receives the global bias fallback.
   - Improvement after the fix: Residual corrections apply only within the competition they were learned in; name collisions stop leaking adjustments across competitions.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, WITH MODEL-MIGRATION REQUIREMENTS.**

`bbALTeamKeys` normalizes team names without competition identity; training aggregates residuals by those keys, while the mapper retains league but drops `competitionId`. The live correction path applies those unscoped effects to projections/edges. Same-name clubs in distinct competitions can consequently share learned residuals.

### C. My own recommended fix

**Corrected approach:** include a canonical competition identifier in team and pair keys from both training rows and live picks. When no competition ID exists, use an explicit league-level fallback namespace rather than an empty/global collision. Keep a global prior with shrinkage for sparse competitions; do not simply disable all fallback learning. Version the model schema and invalidate or safely migrate old unscoped `teamEffects`/pair effects. Test identical team names across two competitions and a low-sample competition using the global prior.

---

## Issue 19 — Learner hydration reports success after metadata/cursor reads fail

### A. Original issue and original fix (as submitted)

1. [High] [SILENT FAILURE] Learner hydration treats metadata/cursor read errors as success and overwrites calibration metadata with defaults

- Location: index.html, learner hydration, lines 47524-47567: `mr.onerror = function () { metaDone = true; done(); };` and `br.onerror = function () { batchesDone = true; done(); };` - error flags are indistinguishable from success; `done()` then assigns `g_bbAL.batches` (possibly partial), sets `dbStatus = "IndexedDB persistent"` and calls `bbALSaveMeta()`, which writes CURRENT (default) metadata over stored metadata when the meta read failed; the init promise resolves true.
   - Why it's an issue: A cursor failing mid-iteration yields a partial ledger used for training; a metadata read failure overwrites stored calibration metadata with defaults; both are reported as a healthy persistent store.
   - Proof: Hand-computed: meta store open succeeds, read request errors -> `metaDone = true` -> `done()` -> `bbALSaveMeta()` persists default meta and status reports "IndexedDB persistent" with no warning.
   - Damage to the engine: Training proceeds on a silently truncated ledger and stored calibration metadata is destroyed; the corruption is untraceable because the store reports success.
   - Permanent fix: Track a separate `readFailed` flag set in both onerror handlers; when set, preserve the existing in-memory state, skip `bbALSaveMeta()`, set dbStatus to a degraded message and resolve false with a warning (per-batch durable mirroring via `mirrorBatch` still allows partial recovery through syncLedger). Test: force a meta read error; assert init resolves false, stored metadata is unchanged, and dbStatus reports the read failure; a clean read must behave exactly as before.
   - Improvement after the fix: Read failures are surfaced as failures; stored metadata and the training ledger survive degraded reads.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, BUT PRESERVE PARTIAL RECOVERY EXPLICITLY.**

The metadata and batch cursor error handlers mark their respective reads “done” and call the same completion path as successful reads. That path can publish partial in-memory state, mark the DB persistent and save default/current metadata over stored metadata. This collapses read failure and successful empty data into the same state.

### C. My own recommended fix

**Corrected approach:** track read failure independently from completion; do not call metadata-save-on-hydrate after a failed metadata read; do not claim full persistence for partial batch reads. Preserve the last known-good in-memory metadata and expose a degraded status. If mirrored batches can be recovered, make that a separate, explicit recovery attempt rather than silently labelling the partial cursor result healthy. Test metadata failure, cursor failure after several rows, mirror recovery, and clean hydration.

---

## Issue 20 — OMEGA coreCanary references a function-local competition extractor

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] OMEGA coreCanary references compOf outside its lexical scope, so every scoped-canary backtest job aborts and can never complete

- Location: index.html, runCoreLab declares `const compOf` at line 51428 inside its own scope; coreCanary (lines 51493-51507) is a SIBLING function in the same OMEGA closure and evaluates `compOf(b) === _scopeComp` (51497) when a canary is active (51495 `const c = S.core.canary; if (!c) return;`) and a scope league is set.
   - Why it's an issue: `compOf` is not in coreCanary's lexical scope; the ReferenceError propagates because coreCanary has no try/catch. runJob calls `watchdog(rows); coreCanary(); tunerAutopilot();` inside its try (51769), so the throw jumps to the catch at 51771: `S.job = { running: false, error: ... }`, skipping `S.lab.lastSig = sig`, completion bookkeeping, `setTimeout(catchUpSettle, 1500)` and tunerAutopilot. The `S.core.canary = null` reset at 51507 is never reached, so every subsequent tick/job re-throws while a matching row exists.
   - Proof: Hand-computed: canary active + scope league set + any row passing the earlier predicates -> evaluation of an undeclared identifier -> ReferenceError -> job marked failed; canary object remains set -> permanent failure loop.
   - Damage to the engine: A backtest job that promotes a config with a scoped canary can never complete; the OMEGA backtesting/tuning pipeline is dead in that state with only a generic error.
   - Permanent fix: Hoist the competition extractor to the shared OMEGA closure scope and use it in both runCoreLab and coreCanary (same expression, no behaviour change in either function). Test: activate a scoped canary with matching rows; assert coreCanary evaluates without throwing, the job completes, `S.core.canary` is reset, and tunerAutopilot runs.
   - Improvement after the fix: Scoped canaries validate instead of crashing the whole backtest job.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`compOf` is declared inside `runCoreLab`, but the sibling `coreCanary` function references it. A local binding is not visible to a sibling function, so a scoped canary that reaches this branch can throw `ReferenceError`. The exception propagates into the job handler and prevents normal completion/reset bookkeeping.

### C. My own recommended fix

**Corrected approach:** define one competition-extractor helper in the shared OMEGA closure and have both functions call it. Avoid relying on an accidental global of the same name. Test unscoped and scoped canary, including a matching row, no matching row, canary reset, job completion bookkeeping and `tunerAutopilot` continuation.

---

## Issue 21 — Continuous handicap samples erase integer-line push probability

### A. Original issue and original fix (as submitted)

1. [High] [INCORRECT FORMULA] Unrounded handicap-margin simulation samples erase integer-line push probability

- Location: index.html, bbUnifiedSimMarginSummary lines 4635-4637: `var vals=(Array.isArray(margins)?margins:[]).map(function(x){return Number(x)+Number(line);}); return bbUnifiedSimSummary(vals,0);` with bbUnifiedSimSummary (4605-4613) counting a push ONLY on exact equality (`else pu++`); samples are continuous (line 4867: `samples.handicap_margin.push((...)+bbUnifiedSimNormal(rng)*handicapP.sd)`).
   - Why it's an issue: A continuous normal draw lands on an exact integer with probability ~0, so whole-number handicap lines get push = 0 even though basketball margins are integer-valued and settlement grades PUSH at `Math.abs(judgedMargin) < 1e-9` (bbALScoreResult 48274-48279). Inconsistency confirmed inside the engine: bbUnifiedCalibrateForecastErrorSamples (4622-4624) DOES `x=Math.round(x)` - but only when a verified forecast-error ledger exists, so push mass appears and disappears depending on whether a calibration record qualifies.
   - Proof: Executed (production functions extracted verbatim): 6,000 margin samples (mean 3, sd 10.5, continuous normal) through the actual bbUnifiedSimMarginSummary -> push = 0, decisiveN = 6000; the same samples with pre-rounding -> push = 0.0373, decisiveN = 5776. Half-point line -3.5 -> push stays 0 in both.
   - Damage to the engine: Integer-line handicap picks get a false zero push probability, overstating decisiveN and conditional win probability; push probability feeds EV, parlay leg valuation and stake sizing, so bets that should refund are graded win/loss in the model.
   - Permanent fix: Round ONLY inside bbUnifiedSimMarginSummary: `bbStrictFinite(x) ? Math.round(Number(x)) + Number(line) : NaN` - never in the shared bbUnifiedSimSummary and never for total markets (team/ft totals are integer-rounded elsewhere in the builder); keep half-point lines push-free; raw handicap_margin samples stay continuous for other consumers. Test: re-run the 6,000-sample harness with a whole-number line and assert push > 0 and decisiveN < 6000; a -3.5 line must still yield push = 0; totals summaries unchanged.
   - Improvement after the fix: Push probability for integer lines reflects the true point mass at the line; EV, stakes and calibration stop overstating decisive outcomes.

### B. My independent verification and assessment

**Final verdict: CONFIRMED. INTEGER-LINE PUSH MASS IS LOST WHEN THE SETTLEMENT-FACING MARGIN SAMPLE IS CONTINUOUS. THIS IS THE SAME ROOT CAUSE AS ISSUE 41.**

`bbUnifiedSimMarginSummary()` adds the handicap line and delegates push counting to `bbUnifiedSimSummary()`, which only counts an exact zero as a push. Handicap margin samples are continuous unless they pass through the forecast-error calibration branch that currently rounds them. Consequently, the same base fixture can have different integer-line push probability depending on whether a qualifying forecast-error ledger exists. This is a model/settlement-grid mismatch. The fix belongs at one explicit settlement-facing summary boundary, not as separate rounding changes in multiple helpers.

### C. My own recommended fix

Apply one integer-margin settlement transform inside `bbUnifiedSimMarginSummary()` before comparing to zero. Round the margin sample to the nearest integer point, then add the line. Keep the original raw sample arrays unchanged for the other simulation consumers and for WOU co-sampling. This produces integer-lattice outcomes for whole-number handicap lines; a half-point line remains push-free because integer margins plus a half-point line cannot equal zero. Do not add another rounding transform to the shared forecast-error calibration helper.

**Regression tests:** for identical seeded base samples, an integer line has the same non-zero push mass with and without a forecast-error ledger; a half-point line has zero push mass; raw samples remain unchanged; total-market distributions are unchanged; and the summary's win/push/loss counts agree with settlement's integer margin rule.
---

## Issue 22 — Competition-scoped H2H series coerce missing values to zero

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Competition-scoped H2H series converts missing FT/H1 scores and quarters into valid zero observations

- Location: index.html, lines 37287-37320: `const _scoreAForH2 = Number(g.scoreA), _scoreBForH2 = Number(g.scoreB); const _h1AForH2 = Number(g.h1A), _h1BForH2 = Number(g.h1B); const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(Number) : [];` coerce FIRST; the later gate validates the CONVERTED value (`const _okA = bbStrictFinite(vA) && vA >= 0;`), so `Number(null)=0` passes as a real zero-scoring game. FT and H1 branches read the RAW fields (valueA = g.scoreA / g.h1A), so fabricated zeros flow straight into rawA/rawB; H2 is protected only by the four-quarter sum reconciliation, which a missing Q3 can pass when the remaining quarters happen to sum to the FT score.
   - Why it's an issue: Missing scores become legitimate 0-point observations inside the competition-verified H2H series; `__bbH2HScopeVerified` (selectAutoH2HWindow 31812) verifies competition scope, not score completeness - the two flags are conflated. Live consumers at 36468 (FT), 36781/36840-36849 (H1) and 37534-37547 (H2) blend these arrays into projections with a positive H2H weight.
   - Proof: Hand-computed: rows A:[null,null,null] vs B:[90,90,90] with competitionVerified:true -> fabricated A zeros produce a projected 50 -> 48.264 shift instead of the rows being excluded.
   - Damage to the engine: A single team with missing-score H2H rows is modelled as a heavy under-scorer; H2H-weighted projections, edges and picks shift toward fabricated zeros in a normal path.
   - Permanent fix: Validate each raw value with bbStrictFinite BEFORE conversion: gate on `bbStrictFinite(g.scoreA) && Number(g.scoreA) >= 0` etc., and build the qA/qB maps through strict-finite-to-NaN (`v == null || !bbStrictFinite(v) ? NaN : Number(v)`), validating raw values not converted ones; bbStrictFinite (588-593) accepts numeric strings and rejects booleans/null, so genuine zeros and "90" stay valid. Test: rows with null scores must be excluded from all three series while rows with real 0 values or numeric strings remain; re-run the projection case above and assert the fabricated shift disappears.
   - Improvement after the fix: Competition-scoped H2H series contain only genuinely recorded scores; missing data is excluded instead of simulated as zeros.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The H2H path converts raw FT/H1/quarter fields with `Number(...)` before validating. Null or blank values can become zero and then pass non-negative finite checks. Since the series are marked competition-verified, this can make a missing score look like a verified zero observation and shift H2H-weighted projections.

### C. My own recommended fix

**Corrected approach:** validate the raw value before conversion using the source's strict finite/presence helper; accept numeric strings and genuine zero, reject null, undefined, blank, booleans and malformed strings. Quarter arrays must preserve missing values as invalid, and reconciliation must require all necessary raw quarters. Test all three series (FT/H1/H2), including a missing Q3 that could otherwise be masked by a coincidental sum.

---

## Issue 23 — Edge Lab Kelly sizing uses unconditional rather than decisive win probability

### A. Original issue and original fix (as submitted)

1. [High] [INCORRECT FORMULA] Edge Lab Kelly sizing compares unconditional win probability with a push-excluded grade rate, understating stakes on integer lines

- Location: index.html, estimate lines 53369-53370 use `model = num(p.winProbability)` (the unconditional outcome mass), while gradeRates->tally builds `t.dec = t.w + t.l` (52709), a push-EXCLUDED denominator, and kellyStake (53379-53382) computes `f = (b * e.p - (1 - e.p)) / b` treating e.p as decisive-conditional. The engine already stores the correct quantity: `p.decisiveWinProbability = bbConditionalWinProbability(p.winProbability, p.pushProbability)` (40643, persisted 38141-38143); the module even uses bbConditionalWinProbability in its own strength() helper (43172) but not here.
   - Why it's an issue: The Kelly formula needs the decisive-conditional win probability; feeding the unconditional value (which includes push mass) understates p by exactly the push mass, and the model-vs-grade comparison mixes two incompatible denominators.
   - Proof: Executed (production functions extracted): pick winProbability=0.50, pushProbability=0.10, odds 2.00, grade B with 18W/12L decisive history -> estimate returned p=0.50 (comparing 0.50 unconditional against pg=0.5619 decisive), kellyStake returned f=0, stake 0. Correct conditional p=0.5556 -> f=0.1111, stake 111.11 (before caps).
   - Damage to the engine: Kelly fractions are systematically understated on integer lines and can zero out a positive-edge bet entirely; the grade-comparison leg of the estimate is likewise biased.
   - Permanent fix: In estimate prefer the stored decisive probability: `model = num(p.decisiveWinProbability) != null ? num(p.decisiveWinProbability) : (num(p.winProbability) != null && num(p.pushProbability) != null && num(p.pushProbability) < 1 ? num(p.winProbability)/(1-num(p.pushProbability)) : num(p.winProbability));` keep the min(model, grade) rule and the decisive kellyStake unchanged. Test: the 0.50/0.10/2.00 case must yield p=0.5556 and f=0.1111; a pick with zero push must be unchanged; push=1 must fall back safely.
   - Improvement after the fix: Edge Lab stake sizing uses the decisive-conditional probability the rest of the engine already computes and persists.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH A ZERO-DECISIVE-MASS GUARD.**

The Edge Lab path selects `p.winProbability`, while its comparison grade rate and Kelly computation are based on decisive wins/losses (pushes excluded). The engine already carries `decisiveWinProbability` and has a helper that computes conditional win probability elsewhere. The two quantities are not comparable when push mass is positive.

### C. My own recommended fix

**Corrected approach:** prefer the stored decisive probability; otherwise derive `winProbability / (1 - pushProbability)` only when both values are valid and `pushProbability < 1`. When all mass is push or no decisive probability can be derived, mark the Kelly estimate unavailable/zero; do not fall back to unconditional probability as though it were conditional. Test 0.50 win / 0.10 push / decimal odds 2.00, zero push, all-push and invalid probabilities.

---

## Issue 24 — Manual settlement validation is bypassed for push and full re-settle paths

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Manual settlement validation is bypassed twice: arbitrary scores accepted whenever status is Push, and the full re-settle handler never calls the shared validator

- Location: index.html, bbValidateManualSettlementScore, lines 29648-29652: `if (!["win","loss"].includes(finalStatus)) return { ok: true };` - every non-win/loss status (including "push") is accepted before the score is parsed, the market identified, or the derived result compared to the line. Second site: the ordinary path calls the shared validator at 29705-29707, but the full re-settle handler settleTrackedPickManualFull (29712-29805) NEVER calls it (grep: the only call site is 29707); its bespoke check at 29763 (`_scoreStr.match(/(-?\d+(?:\.?\d+)?)\s*[-:]\s*(-?\d+(?:\.?\d+)?)/)`) runs only for numeric scorelines - for a HOME/AWAY alias the match is null, `actualForMarket` returns NaN for winner markets by design (15629), and the typed result is committed unvalidated, while the shared validator (29663-29669) rejects exactly that (`implied !== finalStatus`).
   - Why it's an issue: Two bypasses of the same guard: (1) a user can store Push on a 110-100 FT game with an Over 200 line (actual WIN) because push statuses skip all validation; (2) a contradictory HOME/AWAY result on the re-settle path is committed without the winner-alias check.
   - Proof: Hand-computed code paths: status "push" + score 110-100 + Over 200 -> validator returns ok before any comparison; full re-settle with status "loss" and score "HOME" on a home-side winner pick -> `_hm` null, actualForMarket NaN, commit proceeds - while the same input through the ordinary path is rejected.
   - Damage to the engine: Corrupt W/L/P counts, ROI and calibration labels in the tracker ledger; the two entry points disagree, so "correcting" a settlement can inject results the validator exists to block.
   - Permanent fix: In bbValidateManualSettlementScore validate all three statuses against score+line (push requires the derived result to equal the line; reject when `actualForMarket()` cannot derive a result instead of defaulting to ok), and in settleTrackedPickManualFull insert the same shared-validator call mirroring 29707 after finalStatus is parsed and before applyManualSettlementToTrackedPick. Test: push + contradictory score must be rejected; full re-settle with score "HOME" on a winner pick must be rejected; legitimate numeric settlements on both paths unchanged.
   - Improvement after the fix: Every manual settlement entry point enforces the same score/status consistency contract.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; USE ONE RESULT EVALUATOR.**

The shared validator returns success for any status other than win/loss before comparing the entered score with the market. The full re-settle handler does not call the validator at all; its scoreline parsing does not cover winner aliases such as HOME/AWAY, so contradictory values may be committed. The two entry points therefore enforce different rules.

### C. My own recommended fix

**Corrected approach:** route ordinary and full re-settlement through one validator that parses the market, score/result representation and line, derives the implied result, and compares all W/L/P statuses. Reject when the market outcome cannot be derived. For composite WOU markets, validate the winner and total legs separately and then apply the push-removal rule (Issue 7). Test contradictory push score, invalid HOME/AWAY alias, valid numeric score, handicap sign and WOU total-push cases.

---

## Issue 25 — Stage-10 history cutoff uses event start and fails open

### A. Original issue and original fix (as submitted)

1. [High] [DATA INTEGRITY RISK] Stage-10 canonical history filters only by event-start time and fails open when the cutoff is unresolvable - intraday settlement leak

- Location: index.html, line 55475: `const date=first.date || first.timestamp || first.startTime || null; const dateMs=msOf(date); if(!Number.isFinite(dateMs)||dateMs<=0)return;` - chronology is event start ONLY; the candidate record (55522-55530: `overtime:merged.overtime===true, timestamp:dateMs`) carries no settledAt field. Line 55533-55535: `const eligible=Number.isFinite(cutoff)?candidates.filter(r=>r.timestamp<cutoff):candidates;` - fail-open when the cutoff is unresolvable.
   - Why it's an issue: A game STARTING before the cutoff but FINISHING after it is admitted with its final score. In basketball that window is ~2-2.5 h (same-day games), so a historical prediction with an intraday cutoff leaks results of games still live at cutoff time; with no resolvable cutoff ALL completed records are admitted regardless of time.
   - Proof: Hand-computed: cutoff 19:00; a game that tipped at 17:00 and finished at 19:30 has timestamp 17:00 < cutoff -> admitted with its final score although the result did not exist at 19:00.
   - Damage to the engine: Stage-10 canonical history leaks same-day settlements into historical predictions, biasing replay/verification evidence that calibrates live behaviour.
   - Permanent fix: Add `settledAtMs: dateMs + leagueGameAvailabilityMs` (event start + regulation duration + buffer, e.g. +3 h) to the canonicalized row and filter `r.settledAtMs < cutoff`; fail CLOSED (empty sample recorded as an integrity failure) when the cutoff is unresolvable. Do NOT require provider `resultAvailableAt/settledAt/completedAt` fields - the stage-10 source rows do not carry them, so that gate would discard nearly all records. Test: a game starting before the cutoff and finishing after must be excluded; a game fully before the cutoff must be included; an unresolvable cutoff must produce an empty, flagged sample.
   - Improvement after the fix: Canonical history contains only results available before each prediction's cutoff, and a missing cutoff can no longer silently admit everything.

### B. My independent verification and assessment

**Verdict: PARTLY CONFIRMED. PROPOSED FIX: ESTIMATED +3-HOUR RULE IS NOT PROOF OF SETTLEMENT TIME.**

The canonical row records event start as its timestamp, and candidate filtering admits all rows when the cutoff cannot be parsed. A game that started before a historical prediction cutoff but finished afterward can leak its final score into the replay. The fail-open branch is independently unsafe.

### C. My own recommended fix

**My recommended correction:** Adding a fixed three-hour offset is a conservative heuristic, not a verified settlement timestamp; game durations vary, and a provider's result availability can be later. **Corrected approach:** use an authoritative `settledAt`/result-available timestamp whenever supplied. If absent, derive a clearly labelled conservative availability bound from league schedule rules plus a safety buffer, and do not treat it as verified settlement time. If cutoff cannot be resolved, fail closed and record an integrity failure. Test late-ending games and unresolved cutoff. The exact buffer must be justified, not assumed.

---

## Issue 26 — As-of replay filters fail open and some H2H builders omit the cutoff

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] As-of replay cutoff fails open in three catch blocks, and three H2H builders apply no cutoff at all

- Location: bb-fetch.js, line 1965-1968: `const cut = filterEventsAsOf(uniqueAll, _schedAsOf); unique = cut;` inside try -> `catch (_eAsOfSched) {}` - if filterEventsAsOf (index.html:35280) throws, `unique` keeps the UNFILTERED list (the assignment never completes). Same pattern `catch (_eAsOfH2H) {}` at 2692 and `catch (_eAsOf) {}` at 5978; grep for asOf across bb-fetch.js shows exactly these three sites, so the EuroLeague/KBL/Sportradar H2H builders genuinely apply NO cutoff.
   - Why it's an issue: The replay/as-of contract (history must not contain post-cutoff results) is silently dropped on an internal error, and three providers never apply it at all - leaked future results enter schedule and H2H data during replay verification.
   - Proof: Hand-computed: filterEventsAsOf throws -> the catch swallows -> `unique` still holds the unfiltered array -> downstream H2H/form built with post-cutoff games included.
   - Damage to the engine: Replay-mode verification (the engine's own self-audit path) can be validated against data that did not exist at the cutoff, producing misleading calibration evidence; live mode is unaffected (no asOf set).
   - Permanent fix: Fail closed in all three catches: `} catch (_eAsOfSched) { unique = []; }` (and the same for _eAsOfH2H/_eAsOf) - withholding history on internal error is the safe side; and apply the same as-of filter the schedule/H2H cores use inside the three H2H builders, guarded on `typeof resolvePredictionAsOf === "function"`. Test: stub filterEventsAsOf to throw and assert the filtered list is empty (not unfiltered); run an H2H build with an asOf cutoff set and assert post-cutoff games are excluded.
   - Improvement after the fix: The as-of contract holds for every provider path and cannot be silently bypassed by an internal error.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT DIRECTION; PROPAGATE AN EXPLICIT DEGRADED STATE.**

The catch blocks swallow errors around `filterEventsAsOf`; when the assignment throws, the pre-filter list remains in place. The supplied source also shows provider H2H builders where an as-of filter is absent, allowing post-cutoff history in replay mode.

### C. My own recommended fix

**Corrected approach:** apply one shared as-of filtering helper to all providers whenever a replay cutoff exists. On filter failure, return an empty/withheld history and an integrity/degraded marker—not the unfiltered data. Do not empty ordinary live histories when no as-of cutoff is requested. Test each provider path with a post-cutoff fixture and a deliberately throwing filter implementation.

---

## Issue 27 — Tracker v3 caches omitted chunks as empty at the current revision

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Tracker v3 chunk download caches a server-omitted chunk as an empty pick list with the current manifest revision - picks vanish until the next server revision

- Location: bb-fetch.js, bbTk3FetchChunks lines 536-546: line 543 `b.forEach((id) => { got[id] = Array.isArray(data.chunks[id]) ? data.chunks[id] : []; });` converts an omitted/null/non-array chunk into `[]`; bbTk3FetchServerState line 568 then writes `cache.chunks[id] = { rev: manifest.chunks[id].rev, picks: got[id] }` - the rev MATCHES the manifest, so the `need` filter (556: `!cache.chunks[id] || cache.chunks[id].rev !== manifest.chunks[id].rev`) never refetches it.
   - Why it's an issue: A transient partial chunk response permanently removes those picks from the merged tracker state until the server bumps the revision - silent, durable pick loss on the client.
   - Proof: Hand-computed: server response omits chunk id "c7" -> got["c7"] = [] -> cache entry {rev: current, picks: []} -> the need check sees a matching rev and never requests c7 again; merged tracker state loses every pick in c7.
   - Damage to the engine: Users' tracked picks (and their settlements/learning records) disappear from the tracker after one partial response; hydration merges the emptied state and can push it back to the server.
   - Permanent fix: Throw when any requested id is missing from `data.chunks`: inside the forEach, `if (!Array.isArray(data.chunks[id])) throw new Error("tracker chunk missing: " + id);` - callers already handle failure (PushDelta marks rev -1; FetchServerState propagates and keeps the previous cache). Test: stub a response omitting one requested chunk and assert bbTk3FetchServerState fails while the previous cache survives; a complete response must behave as before.
   - Improvement after the fix: Partial responses can no longer poison the chunk cache or erase tracked picks.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`bbTk3FetchChunks` substitutes `[]` when a requested chunk is absent or malformed in the response. The server-state routine then stores that empty result using the manifest's current chunk revision. The cache freshness check sees matching revisions and does not fetch the omitted chunk again, causing silent pick disappearance until the revision changes.

### C. My own recommended fix

**Corrected approach:** require every requested chunk ID to be present and an array before mutating/persisting the cache. Validate the entire response atomically; if any chunk is missing or invalid, fail the fetch and retain the previous cache. Test one omitted chunk, null chunk, valid empty array (if allowed by contract), and fully complete response.

---

## Issue 28 — NCAA season bundle caches partial data despite member-request errors

### A. Original issue and original fix (as submitted)

1. [High] [SILENT FAILURE] NCAA season bundle caches 20 minutes even when member requests failed, and errors[] is never inspected

- Location: bb-fetch.js, bbNCAALoadBundle lines 3362-3399: per-request failures are pushed to `errors[]` (3388-3390); only `!total && options.allowEmpty !== true` throws (3394); the cache write at 3398 happens regardless of errors; consumers (bbNCAAMatchDivision 3400+, bbNCAAFetchHistory) never read bundle.errors.
   - Why it's an issue: A 429 on 2 of 3 season requests yields a "good" bundle for 20 minutes built from one season - partial data presented as complete, and the failure record is written but never read.
   - Proof: Hand-computed: seasons [2024, 2023, 2022]; 2023 and 2022 requests fail -> errors has 2 entries, total = 2024's games -> cache write proceeds -> every consumer for the next 20 min sees a one-season bundle with no integrity marker.
   - Damage to the engine: NCAA history, division matching and H2H pools are silently built from a fraction of the intended seasons after transient failures; the missing data is undetectable downstream.
   - Permanent fix: Mark the bundle `partial: errors.length > 0`, skip the cache write when errors.length > 0, and have bbNCAAFetchHistory treat `bundle.partial` as a completeness failure in its inputIntegrity accounting. Test: stub one of three season requests to fail; assert no cache write, `partial === true`, and the history path reports degraded input; an all-success bundle must cache as before.
   - Improvement after the fix: Partial NCAA bundles are never cached as complete and downstream consumers know when the bundle is incomplete.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH COMPLETENESS POLICY.**

The bundle accumulates request failures in `errors[]`, but only throws when the total game count is zero. A partially fulfilled bundle is cached for 20 minutes, and consumers do not inspect the error list. One successful season can therefore masquerade as complete multi-season history.

### C. My own recommended fix

**Corrected approach:** mark partial bundles explicitly and do not store them in the cache used for complete responses. Either avoid caching partial results or use a distinct short-lived partial-cache key with error metadata. Propagate completeness into NCAA history integrity accounting and division matching. Test one-of-three and two-of-three failures, all-success, and all-failed outcomes.

---

## Issue 29 — Sporty-sourced EuroLeague fixtures lack the metadata the verifier reads

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Sporty-sourced EuroLeague fixtures can never pass the feed-scope verification they are graded against

- Location: bb-fetch.js, bbLoadEuroFixturesFromSporty line 7780 writes only `option.dataset.incrowdFeedCompetitionCode = wantedCode;` - that key is read by NOTHING (0 grep hits anywhere). bbEuroBuildTargetFixtureMeta (5229-5255) builds its probe from `ds.feedProvider / ds.feedCompetitionCode / ds.feedSeasonCode` (5243), which are never written for Sporty options -> bbH2HVerifyIncrowdEuroFeedScope always receives empty strings -> feedScopeVerified false for every Sporty-sourced Euro fixture. Also homeId/awayId are hard-set "" (7774) and the call site passes sourceOptions [] (7850), so source matching (7779-7790) can never fill them.
   - Why it's an issue: The verifier's contract keys are simply never produced by this writer, so every Sporty-sourced Euro fixture fails feed-scope verification for a data-plumbing reason, not a data reason; the written key is dead.
   - Proof: Hand-computed: fixture option from bbLoadEuroFixturesFromSporty -> dataset lacks feedProvider/feedCompetitionCode/feedSeasonCode -> bbEuroBuildTargetFixtureMeta probes "" -> verification false; `incrowdFeedCompetitionCode` has zero readers.
   - Damage to the engine: EuroLeague H2H evidence is downgraded or withheld for all Sporty-sourced fixtures; picks carry an unverified-scope status they do not deserve, distorting pick quality and volume.
   - Permanent fix: Also write `option.dataset.feedProvider = "incrowd-euro"; option.dataset.feedCompetitionCode = wantedCode; option.dataset.feedSeasonCode = getEuroleagueSeasonCodes(league).primary;` and populate homeId/awayId from the matched source event where available. Test: load Euro fixtures from the Sporty path and assert bbEuroBuildTargetFixtureMeta resolves the scope keys and bbH2HVerifyIncrowdEuroFeedScope returns true for a correctly-scoped fixture.
   - Improvement after the fix: Sporty-sourced EuroLeague fixtures carry the same verifiable feed-scope metadata as native ones.

### B. My independent verification and assessment

**Verdict: CONFIRMED DATA-PLUMBING MISMATCH. PROPOSED FIX: PARTIAL.**

The Sporty loader writes an `incrowdFeedCompetitionCode` dataset property, but the target-fixture metadata builder reads `feedProvider`, `feedCompetitionCode`, and `feedSeasonCode`. The written property therefore cannot satisfy that reader. The source-matching call also receives an empty source-options list, so home/away IDs may remain blank.

### C. My own recommended fix

**Corrected approach:** make the producer and consumer share one documented metadata schema; set provider, competition and season values from the actual matched event. Populate team IDs only where the source event is genuinely identified—do not infer them from names alone. Test a Sporty-loaded Euro fixture through metadata construction and feed-scope verification, and test a wrong competition code remains unverified.

---

## Issue 30 — NCAA history maps full-time scores into paint-scoring fields

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] NCAA history emits total points as paintScored/paintAllowed

- Location: bb-fetch.js, line 3720: `paintScored:scored, paintAllowed:allowed` inside bbNCAAFetchHistory, where scored/allowed are the FULL-TIME points arrays (3663: `scored = selected.map(g => g.myFT)`). The ESPN path defines these keys as real paint points from the boxscore matchup (2380: `if (Number.isFinite(game.matchup.paintScored)) paintScoredArr.push(...)` -> 2503).
   - Why it's an issue: The same schema key carries two incompatible meanings: ~75-80 total points per game for NCAA rows versus ~30-34 real paint points for ESPN rows. Any consumer reading paintScored/paintAllowed receives total points for NCAA data.
   - Proof: Hand-computed: NCAA scored array = myFT values (e.g. 78, 81, 74); a consumer expecting paint points reads 78 as "paint points scored" - 2.4x the plausible ~32.
   - Damage to the engine: Paint-based analytics built from NCAA data are wildly wrong (mislabelled data in a live schema), and any cross-provider aggregation mixes incompatible definitions.
   - Permanent fix: Clear the keys in the unlocked fetchNcaaSchedule wrapper right after the history resolves - `r.paintScored = []; r.paintAllowed = [];` - matching the EuroLeague/KBL siblings which emit [] for these keys (lock-respecting: no locked line is edited). Test: run a NCAA history fetch and assert paintScored/paintAllowed are empty arrays while ESPN rows still carry real paint values.
   - Improvement after the fix: The paintScored/paintAllowed schema has one meaning everywhere; no consumer can ingest total points as paint points.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The NCAA history output assigns its full-time `scored` and `allowed` arrays to `paintScored` and `paintAllowed`. The ESPN path populates those keys from real paint-point boxscore statistics. One schema field therefore has incompatible meanings across providers, and consumers can interpret NCAA total points as paint points.

### C. My own recommended fix

**Corrected approach:** use empty/unavailable paint arrays for NCAA until real paint data are obtained. Do not repurpose total scoring fields as a proxy. Preserve genuine ESPN paint values. Test the provider-normalized schema for NCAA, ESPN, EuroLeague and KBL, and assert that unavailable data remains unavailable rather than populated with a different statistic.

---

## Issue 31 — Tracker render allow-list omits handicap and Winner & Total

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Tracked picks table permanently hides handicap and Winner & Total picks - isRetainedMarketKey omits both markets

- Location: index.html, isRetainedMarketKey, lines 27727-27729: `return new Set(["ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4"]).has(String(marketKey || "").toLowerCase());`; applied to both render sources in renderTrackedPicks at 27744-27748 (`.filter((p) => isRetainedMarketKey(p?.marketKey))` over activePicks and over archivedPicks); the engine's market allow-list, getAllowedMarketsForLeague lines 38283-38292, builds its sets as `new Set(["ft", "team_a", "team_b", "handicap", "w_ou"])` (plus period markets) for NCAA and every other league; tracked picks for those markets are created in buildResultRows via buildTrackedPickPayload (38345-38352), payload `line: trackedLine` at 38102-38103.
   - Why it's an issue: The engine creates and stores tracked picks for the handicap and w_ou (Winner & Total) markets - getAllowedMarketsForLeague includes both, so buildResultRows converts those rows into tracker payloads with marketKey "handicap"/"w_ou" and they persist in AppState.tracker.state.activePicks/archivedPicks. But every render path in renderTrackedPicks filters those arrays through isRetainedMarketKey, whose set does not contain "handicap" or "w_ou". The two sibling allow-lists disagree, and the stricter one silently discards the records at display time: the picks exist in storage and are processed by the settlement and learning sweeps, but they can never appear in the tracked-picks table.
   - Proof: Hand-computed code path: run a fixture with a SportyBet handicap line -> bbMmHandicapPick (53698) returns a pick with marketKey "handicap" -> getAllowedMarketsForLeague(league).has("handicap") is true (38286) -> buildTrackedPickPayload stores it -> open the tracked-picks table -> renderTrackedPicks filters activePicks with isRetainedMarketKey -> `new Set([...]).has("handicap")` is false -> the pick never reaches displayPicks and no row renders. Identical path for w_ou. UNPROVEN in-browser only for the visual confirmation; the set membership test is deterministic from the quoted code.
   - Damage to the engine: Every handicap and Winner & Total pick saved by the tracker is invisible in the tracked-picks table: pending handicap picks cannot be seen or manually settled (the W/L/P settle buttons live in that table's rows), the table falsely reports the picks as not saved while settlement still grades them, and the summary/analytics built from the same render path undercount these markets.
   - Permanent fix: Add the two missing margin markets to the retained set - line 27728 becomes `return new Set(["ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4", "handicap", "w_ou"]).has(String(marketKey || "").toLowerCase());`. ("winner" is intentionally not added: getAllowedMarketsForLeague never includes it, so no winner picks are ever created.) Once visible, the Line column (27928, formatPickLine at 25212-25232) shows the stored line for these picks because bbResolveMarketLineForDisplay (38301-38318) already accepts negative handicap lines (`n > 0 || mk === "handicap"` at 38315). Test: track a fixture that produces a handicap pick and a w_ou pick, open the tracked-picks table, assert both rows render with their line values, and assert the tracker summary counts include them.
   - Improvement after the fix: Handicap and Winner & Total picks appear in the tracker like every other market, can be reviewed and manually settled, and are counted in the tracker summary and analytics.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, subject to market-key normalization.**

`isRetainedMarketKey` in `BB.txt` (27726–27728) explicitly allows the ordinary totals and period keys but not `handicap` or `w_ou`. The tracked-picks renderer filters both active and archived rows through this predicate. Elsewhere the market eligibility/pick-building path supports these two markets, so the records can be stored and settled while being filtered out of the table.

### C. My own recommended fix

**Corrected fix:** add the canonical `handicap` and `w_ou` keys to the retained set. Do not add `winner` merely because Winner & Total has a winner leg; the stored compound market is `w_ou`. Keep the key set in one shared market registry if feasible so generation, settlement, analytics and rendering cannot drift again. Test both active and archived picks for both keys, and verify counts, line rendering and manual-settlement controls.

---

## Issue 32 — Handicap pick text omits the signed line

### A. Original issue and original fix (as submitted)

1. [High] [CONFIRMED BUG] Handicap pick text is generated without the line - the output table, tracker and GOD'S EYE show only the team name instead of "Boston Celtics +14.5"

- Location: index.html, bbMmHandicapPick line 53710: `p.pick = side === "home" ? "TEAM A" : "TEAM B"; p.side = side;` - built bare although the graded line is already known one line up (`p.line = hm.line; ... p.edge = mg.margin + hm.line;` at 53707); display chain: formatMarginPickForDisplay lines 29383-29384 (`if (upper.startsWith("TEAM A")) return text.replace(/^TEAM A/i, homeTeamName || "Team A");`) swaps in the team name but has no line to append for this market; formatTotalsPickWithLine line 29391 `var supported = /^(ft|h1|h2|q[1-4]|hq|lq|team_a|team_b|h1_team_[ab]|q1_team_[ab])$/;` excludes "handicap", so the one formatter whose job is appending the line is a no-op for this market; render sites: output table Pick cell built at 38405-38413 and written at 38507 `predSpan.textContent = displayPickText;`, tracked-picks table Pick cell 27929, GOD'S EYE row 29081. The sibling generator bbALBuildPickForEdge lines 48953-48956 builds the same market WITH the signed line (`return edge >= 0 ? "TEAM A " + (line > 0 ? "+" : "") + line : "TEAM B " + (line > 0 ? "-" : "+") + Math.abs(line);`), proving the main generator's bare text is the defective side.
   - Why it's an issue: For the handicap market the engine grades the pick against the bookmaker line (p.edge = mg.margin + hm.line), but the pick text never carries that line: the main generator emits bare "TEAM A"/"TEAM B", the display formatter replaces the prefix with the team name and drops nothing else (there is nothing else), and the line-appending formatter does not support the market. Every displayed handicap pick therefore reads "Boston Celtics" while the line that defines the bet exists only in the separate Line column of one table - and in the output table, whose columns are Pick | Projection | Edge | Model Grade | Prediction, the line is displayed nowhere at all. Totals picks read "Over 220.5"; handicap picks read a bare team name. The two pick-text generators for the same market also disagree ("TEAM A" vs "TEAM A +4.5").
   - Proof: Hand-computed: hm.line = +14.5, margin edge selects HOME -> p.pick = "TEAM A" (53710); formatMarginPickForDisplay("TEAM A", "handicap", "Boston Celtics", "LA Lakers", 14.5) -> text.replace(/^TEAM A/i, "Boston Celtics") -> "Boston Celtics" (no suffix exists to keep); formatTotalsPickWithLine("Boston Celtics", "handicap", 14.5) -> supported.test("handicap") is false -> returns "Boston Celtics" unchanged; output table Pick cell shows "Boston Celtics". UNPROVEN in-browser only for the on-screen rendering; the string transformations are deterministic from the quoted code.
   - Damage to the engine: The line defines the stake: "Boston Celtics +14.5" and "Boston Celtics -14.5" are opposite bets, and the engine displays both as "Boston Celtics". A user reading the output table or the tracked-picks Pick column cannot know which handicap was taken, cannot verify the graded line against the bookmaker's offer, and stored tracked picks keep the line only in a numeric field the Pick column never surfaces; a pick exported, screenshotted or settled from the displayed text alone is ambiguous.
   - Permanent fix: Build the pick text with the signed line in bbMmHandicapPick and let the existing display chain carry it - line 53710 becomes `p.pick = (side === "home" ? "TEAM A" : "TEAM B") + " " + (side === "home" ? (hm.line > 0 ? "+" : "") + hm.line : (hm.line > 0 ? "-" : "+") + Math.abs(hm.line)); p.side = side;` - Team A carries hm.line as-is, Team B carries the negated line, exactly the convention bbALBuildPickForEdge already uses. formatMarginPickForDisplay then yields "Boston Celtics +14.5" / "LA Lakers -14.5" at every render site with no other change. All side/line consumers already tolerate a trailing signed number: getPickSideFromText (29353-29363) and bbALInferSide (47871-47889) match prefixes, bb710EvaluateMargin line 1873 matches `/^TEAM A\b/`, the manual-settlement name parser at 30794 strips a trailing signed number, and settlement reads p.line (1874), not the text. Test: run a fixture with hm.line = +14.5 and a HOME-side margin pick, assert the output Pick cell reads "Boston Celtics +14.5"; force an AWAY-side pick and assert it reads the away team name with the negated line; settle it manually and assert W/L/P still resolves the team; run a learner-corrected direction flip and assert the replacement text from bbALBuildPickForEdge renders with the same shape.
   - Improvement after the fix: Every handicap pick displays the exact line it is graded against in the output table, the tracked-picks table and GOD'S EYE, consistent with totals picks and with the learner path's pick text; stored picks, manual settlement and exports are unambiguous.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: PARTLY CORRECT; direction must be grounded in the engine’s handicap convention.**

`bbMmHandicapPick` stores a numeric line and edge, but line 53709 emits only `TEAM A` or `TEAM B`. The display formatter substitutes a team name; the totals formatter does not include `handicap` in its supported-market pattern. Thus the main output can show only a team name even though the line defines which bet is being selected. The other learner-side generator formats a signed line, confirming an inconsistent presentation contract.

### C. My own recommended fix

**Correction:** define one canonical formatter that takes the selected team identity and the exact signed line in the same convention used by settlement. Do not blindly apply the proposed Team-B sign inversion until Issue 1’s Team-A/home mapping is corrected and verified; otherwise the text may show the wrong sign for the selected team. Render the same formatted string in the output table, tracker, GOD’S EYE and exports. Tests: cover both fixture orientations, both handicap sides, positive and negative lines, and confirm displayed text, stored `p.line`, and settlement all describe the same wager.

---

## Issue 33 — Tracker normalization result is overwritten by the raw merged object

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] normalizeTrackerState's repairs and normalization discarded — state overwritten with the pre-normalization merged object

- Location: index.html, _flushTrackerSaveUnsafe lines 26147-26149 (`const merged = mergeTrackerStates(...); normalizeTrackerState(merged); AppState.tracker.state = merged;`) and restoreFrom backup import line 53535 (`normalizeTrackerState(merged); AppState.tracker.state = merged;`).
   - Why it's an issue: normalizeTrackerState (25948) never mutates its argument; it builds a NEW normalized state object (picks are copied via ensureTrackedPickKeys at 25952-25953, repaired by bbRestoreWronglyRepairedPicks 26034 / bbRepairImplausibleSettledPicks 26036 / repairMisclassifiedNoPlayTrackedPicks 26038 with mutateLive:true, filtered of deleted picks, sliced to TRACKED_PICKS_LIMIT, archive-retained via bbTrackerRetainArchive, and stats rebuilt) and assigns it to AppState.tracker.state. The very next line then overwrites AppState.tracker.state with the un-normalized `merged` object, discarding every repair, the active-picks limit and the archive-retention pass. The sibling call sites (hydrate 27042, run-path 39308, 26537) do NOT overwrite the state afterwards — they keep the normalized object — proving the overwrite at these two sites is not the intended pattern. The redundant `try { rebuildTrackerStats(); }` at 26150 only fixes the stats numbers, not the discarded pick repairs/limits.
   - Proof: Hand-computed code path: in _flushTrackerSaveUnsafe, merged's pick objects are never touched by the repair functions (they operate on the copies inside the normalized object created at 25952 and reconciled at 25959), so after `AppState.tracker.state = merged` no repaired resultStatus, no removed implausible settled record, no TRACKED_PICKS_LIMIT slice and no bbTrackerRetainArchive trim is present in the state that is then persisted (26151 saveTrackerStateToLocal) and pushed back to the server. Test: seed AppState.tracker.state with a settled pick whose actualScore is "0-0" (implausible per bbStoredScoreImplausible), flush a save against a stubbed server echoing pushed.state, and observe the pick is still settled in the saved/pushed payload instead of reset to pending.
   - Damage to the engine: settlement-repair passes (implausible-score reset, mis-tagged NO PLAY repair, wrongly-repaired restore) silently never take effect on the routine flush-save path and on backup restore; corrupted records are re-persisted locally and re-uploaded to the cloud, and the active-picks/archive limits are bypassed on those paths.
   - Permanent fix: keep the normalized state instead of the raw merge. At 26148-26149 replace with `AppState.tracker.state = normalizeTrackerState(merged);` (drop the following standalone `AppState.tracker.state = merged;`), and at 53535 replace `normalizeTrackerState(merged); AppState.tracker.state = merged;` with `AppState.tracker.state = normalizeTrackerState(merged);`. Test: repeat the implausible-score flush test above and assert the pick is reset to pending locally and in the pushed payload; restore a backup containing a mis-tagged NO PLAY pick and assert it is repaired after import.
   - Improvement after the fix: settlement repairs, per-user pick limits and archive retention apply on the flush and restore paths exactly as they already do on the hydrate and run paths; repaired records stop being re-uploaded in their broken form.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`normalizeTrackerState` constructs/assigns a normalized state; it is not merely an in-place validator. `_flushTrackerSaveUnsafe` calls `normalizeTrackerState(merged)` and then assigns the original `merged` object back to `AppState.tracker.state`, undoing the normalized assignment. The same pattern is reported in the backup-restore path. A subsequent statistics rebuild cannot restore repaired pick objects, deleted-record filtering, active limits or archive retention.

### C. My own recommended fix

**Corrected fix:** use `AppState.tracker.state = normalizeTrackerState(merged)` at each affected site, provided the function’s return value is the normalized state (as the supplied implementation indicates); remove the subsequent raw-object assignment. Test an implausible settled score, misclassified NO PLAY row, deleted signature, active-limit overflow and archive retention through both cloud flush and backup restore. Verify the persisted/pushed object—not just the in-memory view—is normalized.

---

## Issue 34 — Edge Lab calls `bbSportyLookup` with shifted arguments

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] bbSportyLookup called with shifted arguments in edge-lab CLV capture - options object lands in the startMs slot

- Location: index.html, loadEvent, line 52897 (edge-lab CLV capture module)
   - Why it's an issue: `await bbSportyLookup([[p.homeTeam, p.awayTeam]], ko, { league: p.league, forceRefresh: false })` — signature is `(home, away, startMs, lookupOpts)`. `ko` lands in the ignored `away` slot and the opts OBJECT lands in `startMs` (truthy). Consequences inside bbSportyLookup/bbSportyMatchEvent: (1) `lookupOpts` = {} → `_selectedLeague` falls back to the CURRENT `leagueSelect` UI value, not `p.league` — wrong league boost for background capture of picks in any other league; (2) `all = startMs ? _lst.events.slice() : _lst.events.filter(bbTodayTomorrow)` — truthy object disables the today/tomorrow filter, searching ALL pages of events; (3) in bbSportyMatchEvent, `dt = Math.abs(t - startMs)` = NaN so `dt > 2*3600000` never rejects — the ±2h window is fully disabled (while `need` drops to 0.5), and the time-proximity bonus never applies. Only the strict team-name match remains. Same-matchup fixtures on other days (routine in basketball) then score identically to the correct event → ambiguity/skipped capture, or a wrong-day event wins via league boost/memory bonus. Status detail: verified against signature bb-fetch.js:189 and all sibling call sites index.html:4010, 4088, 43830.
   - Proof: Hand-computed. Call bbSportyLookup([[H,A]], 1730000000000, {league:"nba"}) → inside: pairs=[[H,A]], away ignored, startMs = {league:...} (truthy object), lookupOpts undefined→{}. `all` = full slice (no bbTodayTomorrow). bbSportyMatchEvent with startMs = object: dt = NaN; NaN > 7200000 is false → an event 3 days away passes the "±2h" gate. Sibling call sites (4010, 4088, 43830) all pass (pairs, null, startMs, opts) — this is the only deviating caller. Fix test: mock _lst with the same fixture listed 3 days out; current code matches it, fixed code does not.
   - Damage to the engine: Auto CLV capture (runs every few minutes pre-tip via captureClosing) can silently skip captures or persist closingLine/clv/closingNoVigProb taken from a DIFFERENT day's fixture into tracked picks via scheduleTrackerSave() — corrupted CLV analytics presented as beat-the-close evidence.
   - Permanent fix: line 52897 → `var r2 = await bbSportyLookup([[p.homeTeam, p.awayTeam]], null, ko, { league: p.league, forceRefresh: false });`
   - Improvement after the fix: non-eventId picks resolve with the pick's own league hint, today/tomorrow scope, and a real ±2h kickoff window; wrong-day events can no longer be captured as closing lines.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, assuming `ko` is the captured kickoff timestamp.**

The fetcher signature is `(home, away, startMs, lookupOpts)`. The Edge Lab invocation supplies `(pairs, ko, options)`, placing the options object in the time slot and omitting the fourth argument. The function consequently sees no league hint and a truthy nonnumeric `startMs`; the time-distance calculation becomes `NaN`, disabling the intended kickoff-window rejection. Sibling callers use the four-argument shape.

### C. My own recommended fix

**Corrected fix:** call `bbSportyLookup([[p.homeTeam, p.awayTeam]], null, ko, { league: p.league, forceRefresh: false })`. Verify the actual captured timestamp field is the event kickoff rather than a capture timestamp. Test a same-team fixture three days away, a correct event within the allowed window, and two same-name events on different dates; the wrong-date candidate must not be captured as closing-line evidence.

---

## Issue 35 — Active-pick limit can drop unsettled records without archiving

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] Active-picks trim silently destroys the oldest unsettled picks with no archive

- Location: index.html, no section marker; trim sites sharing one root cause: applyManualSettlementToTrackedPick 29860-29862 (`active.unshift(updatedPick); AppState.tracker.state.activePicks = active.slice(0, TRACKED_PICKS_LIMIT);`), normalizeTrackerState 25952, post-settle trim 26233, mergeTrackerStates 27358 and 27436; constant at 19258 `const TRACKED_PICKS_LIMIT = BB_CONFIG.limits.activePicks;` (500).
   - Why it's an issue: S1 trim limits dropping the wrong records. activePicks is ordered newest-first (29860 `active.unshift(updatedPick);`), so `slice(0, TRACKED_PICKS_LIMIT)` keeps the newest 500 and silently discards the OLDEST picks from the array. Unlike archivedPicks (which gets bbTrackerRetainArchive retention at 29863-29865 and a lifetimeLedger), the dropped active picks are written nowhere: they are unsettled picks that vanish from the tracker, from stats, from review signals and from cloud sync on the next save. There is no warning, no archive, no count of dropped records.
   - Proof: Hand-computed code path: accumulate 501 pending picks (newest first via unshift); the next add/settle triggers slice(0, 500) -> the pick at index 500 (the oldest pending pick, still awaiting settlement) is removed from activePicks; saveTrackerStateToLocal persists the 500-pick state; nothing else references the removed object. rebuildTrackerStats (recomputed from activePicks) now undercounts the numbers derived from that pick.
   - Damage to the engine: a user with more than 500 active (unsettled) picks permanently loses the oldest ones — no settlement, no stats contribution, no review signal — and the loss is invisible because the trim happens inside a save/settle path with no notification.
   - Permanent fix: archive-then-trim, matching the existing archived-picks pattern, at the primary trim site 29862: `const _droppedActive = active.slice(TRACKED_PICKS_LIMIT); AppState.tracker.state.activePicks = active.slice(0, TRACKED_PICKS_LIMIT); if (_droppedActive.length) { AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).concat(_droppedActive.map((p) => Object.assign({}, p, { archivedReason: "active_limit" }))); }` (the sibling sites 25952/26233/27358/27436 operate on already-trimmed arrays that normalizeTrackerState re-slices, so no further change is required there). Test: seed 501 pending picks, trigger a manual settlement, assert activePicks.length === 500 and the oldest pick is present in archivedPicks with archivedReason "active_limit".
   - Improvement after the fix: exceeding the active cap no longer deletes user records; the oldest picks are preserved in the archive where the existing retention machinery already governs their lifetime.

### B. My independent verification and assessment

**Verdict: CONFIRMED DATA-RETENTION RISK. PROPOSED FIX: INCOMPLETE.**

The normal insertion path unshifts the updated pick and slices active picks to `TRACKED_PICKS_LIMIT`. Once the cap is exceeded, older records fall out of the active array. Unlike the archived-pick path, the dropped records are not automatically preserved by the cited trim operation. If they are still unsettled, they are lost from settlement and later analytics.

### C. My own recommended fix

**Corrected fix:** before trimming, identify exactly which records are being removed and preserve them in an overflow/archive channel with stable IDs, timestamps and explicit reason. But do not append them blindly to `archivedPicks` without reviewing the archive’s retention/deletion contract: archive retention may immediately discard them or treat them as already settled. Prefer a dedicated overflow queue or an archive category that explicitly retains pending records. Apply the same policy to every trim site, not only manual settlement. Test 501+ pending picks, deleted-signature protection, restore, sync, archive pruning and eventual settlement of an overflowed pick.

---

## Issue 36 — GOD’S EYE interpolates unescaped tracker fields into HTML

### A. Original issue and original fix (as submitted)

1. [Medium] [SECURITY RISK] GOD'S EYE settled-picks row interpolates `p.actualScore` and `p.confidenceGrade` into innerHTML unescaped (stored XSS via manual settle / shared-key cloud sync)

- Location: index.html, no section marker; GOD'S EYE post-mortem table row template, lines 29084 and 29087; safe sibling pattern at 27914.
   - Why it's an issue: X2 injection. Line 29084 `${p.actualScore ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${p.actualScore}</span>` : ""}` and line 29087 `<strong>Grade:</strong> <span style="color:var(--text)">${p.confidenceGrade}</span>` insert raw strings into an innerHTML template, while every adjacent field on the same row (fixtureLabel 29078, marketName 29079, predictionText 29081, engineStatus 29083) is wrapped in safeText — proving the row's contract is escape-then-interpolate and these two fields were missed. p.actualScore is user-typed free text (manual settle prompt via settleTrackedPickManualFull / promptManualSettleValue) and picks are synced through the shared cloud key TRACKED_PICKS_FIXED_USER_KEY (the shared cloud tracker namespace), so a value typed on one device renders as markup on every device pulling the same key. p.confidenceGrade flows back from imported backups/cloud state.
   - Proof: Hand-computed code path: settle a pick manually with actualScore `<img src=x onerror=alert(1)>` -> bbValidateManualSettlementScore accepts it as a score string, applyManualSettlementToTrackedPick stores it on the pick, and the GOD'S EYE row builds `<br><span ...>Score: <img src=x onerror=alert(1)></span>` and the accumulated HTML is assigned to container.innerHTML -> the handler executes. The refuted sibling candidate (`decodeURIComponent('${_geSig}')` at 29082) stays refuted: normalizeTeamName strips `'` so the signature cannot break out.
   - Damage to the engine: persistent stored XSS in the tracker panel triggered by merely viewing settled picks; an attacker sharing the cloud key (or a malicious backup import) gets script execution in the app origin, which can rewrite picks, settlements and cloud-synced data.
      - A third field on the same row is equally unescaped: line 29090 `${p.sampleTier ? String(p.sampleTier).toUpperCase() : "—"}`, and the backup-import path reaches the same sink: restoreFrom (lines 53527-53540) -> mergeTrackerStates -> normalizeTrackerState -> ensureTrackedPickKeys (lines 25252-25253 `const next = { ...pick };`) preserves arbitrary attacker-supplied properties from an imported JSON backup verbatim before renderTrackedPicks renders the row.
   - Permanent fix: escape all three fields the same way as their siblings. Line 29084 -> `${p.actualScore ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${safeText(String(p.actualScore))}</span>` : ""}` line 29087 -> `<strong>Grade:</strong> <span style="color:var(--text)">${safeText(String(p.confidenceGrade))}</span>`, and line 29090 -> `${p.sampleTier ? safeText(String(p.sampleTier).toUpperCase()) : "—"}`. Test: settle a pick with actualScore `<img src=x onerror=window.__xss=1>`, open GOD'S EYE, assert the score renders as visible text and window.__xss is undefined; assert normal scores like "108-101" render unchanged.
   - Improvement after the fix: the entire GOD'S EYE row is output-encoded; a hostile score or grade string from any device or backup displays as text instead of executing in the app origin.

### B. My independent verification and assessment

**Verdict: CONFIRMED SECURITY DEFECT. PROPOSED FIX: CORRECT IN PRINCIPLE; ESCAPE AT THE SINK.**

The settled-pick row template interpolates `actualScore`, `confidenceGrade` and `sampleTier` into `innerHTML` without applying the escaping used for adjacent fields. These values can be influenced by manual input, imported backup data or synchronized tracker state. The sink is therefore an HTML-injection path; the risk does not depend on the field being a normal score today.

### C. My own recommended fix

**Corrected fix:** HTML-escape every untrusted value at the point of insertion, including all three named fields, and audit the entire template for any other raw interpolation. Prefer DOM creation plus `textContent` for dynamic text rather than building an HTML string. Escaping via `safeText(String(value))` is acceptable only if `safeText` is verified to escape `&`, `<`, `>`, quotes and apostrophes for HTML text context. Test with `<img src=x onerror=...>`, quotes, ampersands and ordinary `108-101` values from manual settlement and imported backups. Assert markup is rendered as text and no event handler executes.

---

## Issue 37 — H2 is missing from the period-market eligibility gate

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] h2 is missing from the period-market eligibility gate in getPick

- Location: index.html, getPick, line 34025: `if (/^(?:h1|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/.test(mk)) { const _periodElig = getLeagueMarketEligibility(league, mk); if (!_periodElig.playable) { ctx.noPlayReason = _periodElig.reason || "Period-dependent market is NO PLAY until the league format is verified."; return "NO PLAY"; } }`.
   - Why it's an issue: The regex gates period-dependent markets on verified league format before any edge is computed, but the alternation lists h1, h1_team_a/b, hq, lq, q1-q4, q1_team_a/b and omits `h2` — the second-half market, which the engine generates and prices everywhere else (P10 pre-sim candidate at line 39739 `_p10Push("h2",h2Calc&&h2Calc.ok?h2Calc.total:NaN,finalLines.h2Line,false)`, `compute1HProjection` sibling, h2 handled by `getLeagueMarketEligibility`). For a league whose second-half format is unverified, h1 is blocked but h2 is priced anyway from an unverified format assumption — the exact case the gate exists to prevent.
   - Proof: Hand-computed on the quoted regex literal: `/^(?:h1|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/.test("h2")` → false (no `h2` alternative), while `.test("h1")` → true; the sibling h2 pipeline exists (line 39739), so the untested market reaches pricing.
   - Damage to the engine: In leagues where the second-half length/format is unverified, the engine emits h2 picks with edges derived from an assumed format while h1 picks for the identical fixture are correctly withheld — inconsistent protection and potentially wrong numbers in a live path.
   - Permanent fix: Add h2 to the gate: replace line 34025's regex with `/^(?:h1|h2|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/`. Test: call `getPick(5, 100, "unknownLeague", "h2", {})` and assert "NO PLAY" with the format-verification reason; call with a verified league and assert normal pricing; re-run the h1 path to confirm unchanged behaviour.
   - Improvement after the fix: The eligibility gate covers every period market the engine can price, so h2 picks are withheld exactly when h1/q1 picks are withheld for the same unverified-format reason.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The `getPick` format-eligibility regular expression includes `h1`, quarter and period-team keys but omits `h2`, while H2 is generated elsewhere and has a corresponding league eligibility rule. An unverified league format can therefore block H1 but allow H2 through the early gate.

### C. My own recommended fix

**Corrected fix:** add `h2` to the regex or, preferably, replace the handwritten regex with the shared market-period classification table used by `getLeagueMarketEligibility`. Test unverified and verified formats for H1, H2, Q1–Q4, half-team totals and quarter-team totals. Confirm all period markets share the same format-verification policy.

---

## Issue 38 — Winner & Total uses the handicap threshold for its winner leg

### A. Original issue and original fix (as submitted)

1. [Medium] [DESIGN FLAW] Winner leg of Winner & Total is gated by the handicap point threshold instead of the winner threshold

- Location: index.html, bbMmWouPick, line 53735: `var wDec = getMarginPick(mg.margin, league, "handicap");`; thresholds at lines 17032-17033: `function bbWinnerThresholdFloor(league) { return _bbLeagueFtEdge(league); }` / `function bbHandicapThresholdFloor(league) { return Math.ceil(_bbLeagueFtEdge(league) * 1.25 * 2) / 2 + 2; }` (NBA: winner 6, handicap 9.5).
   - Why it's an issue: The winner leg decides "which team wins the game", a market whose sibling path is gated by the winner threshold floor. Calling `getMarginPick` with market key "handicap" applies the handicap floor — 1.58x stricter for NBA (9.5 vs 6) — to a decision that is not a handicap decision. Sibling paths disagree, so per C1 one is wrong; the handicap gating here is the wrong side.
   - Proof: Hand-computed: `_bbLeagueFtEdge("nba") = 6` → winner floor 6, handicap floor `Math.ceil(6*1.25*2)/2 + 2 = 9.5`. A projected margin of 7 wins the winner leg under the winner market but is rejected ("NO PLAY") inside w_ou, so w_ou is unavailable in exactly the margin band where the standalone winner pick fires.
   - Damage to the engine: Winner & Total picks are silently suppressed for moderate projected margins (6-9.4 points in NBA) that the engine's own winner-market policy accepts; the joint market's availability is governed by the wrong market's risk policy, distorting pick volume and the w_ou record sample used for calibration.
   - Permanent fix: Gate the winner leg with its own market: replace line 53735 with `var wDec = getMarginPick(mg.margin, league, "winner");`. Test: projected margin 7 in NBA → wDec.pick is "HOME"/"AWAY" (not NO PLAY) and w_ou proceeds; margin 5 → NO PLAY; confirm `p.effectiveThreshold` now equals the winner threshold (6) and the handicap market path is unaffected.
   - Improvement after the fix: Each leg of the joint pick is gated by its own market's documented threshold policy, restoring w_ou availability for margins the winner policy already accepts and aligning threshold reporting with the actual decision.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT AFTER SIDE-ORIENTATION REPAIR.**

The WOU generator calls `getMarginPick(..., "handicap")` for a winner decision. The winner and handicap threshold floors are separate functions and can differ materially. This applies a handicap selection threshold to a winner leg, suppressing outcomes that the standalone winner market would accept.

### C. My own recommended fix

**Corrected fix:** use the `winner` market policy for the winner leg, while preserving the separate total-leg eligibility and total probability. This change does not independently repair Issue 2’s HOME/AWAY versus Team-A/Team-B mapping; both must be corrected together. Test margins below, at and above both market thresholds in home/away Team-A orientations. The WOU result must match the standalone winner decision for the same fixture and winner policy.

---

## Issue 39 — Winner & Total combines dependent marginal probabilities as independent

### A. Original issue and original fix (as submitted)

1. [Medium] [DESIGN FLAW] Winner & Total joint probability multiplies independent marginals for two strongly correlated legs of the same game

- Location: index.html, bbMmWouPick, line 53744: `var joint = cw.win * (ct.push < 1 ? ct.win / (1 - ct.push) : 0);` with the acknowledgement at line 53745 `p.probabilitySource = "winner leg x total leg (independent)";` and 53763 `"... Joint probability ... (legs treated as independent)."`; the engine itself models team-scoring correlation as `BB_TEAM_SCORING_CORRELATION = 0.36` in the total variance at ~line 36455 and computes the joint by co-sampling in `bbUnifiedSimJointWou`, line 4641.
   - Why it's an issue: The two legs — team wins and total goes over — are positively correlated in basketball (a team scoring heavily raises both its win probability and the total; the engine itself models team-scoring correlation ... and computes the joint by co-sampling). Multiplying marginal probabilities systematically underestimates the joint for same-direction legs, and `bbUnifiedSimSyncMarginPickProjection` (5759) updates only `p.edge/proj`, not `p.winProbability`, so the independence product survives even when the unified simulation has run.
   - Proof: Hand-computed: model margin +12, total edge +8 (same direction). Marginals: P(win) 0.80, P(over, push-removed) 0.70 → product 0.56. Conditional on a 12-point win, the total is far more likely over (big winning margins accompany high-scoring games); the engine's own co-sampled joint would sit clearly above 0.56. The quoted line is the only joint computation on this path.
   - Damage to the engine: Understated `winProbability` understates `edgeVsMarket` and `evPerUnit` (line 53753), can demote confidence grades via `bbSetFinalConfidenceGrade`, and feeds the calibration/learning layer biased probabilities; ECE computed against w_ou records bakes in the independence bias.
   - Permanent fix: When unified-sim samples exist, compute the joint from the co-sampled distribution instead of the product: in bbMmWouPick, before line 53744, if `ctx.sim && ctx.sim.samples && Array.isArray(ctx.sim.samples.margin) && Array.isArray(ctx.sim.samples.ft)` compute `joint = ctx.sim.samples.filter pair fraction where (side==="home" ? marginSample > 0 : marginSample < 0) && (dir === "over" ? ftSample > L : ftSample < L)` divided by valid pair count, falling back to the existing product only when samples are unavailable, and set `p.probabilitySource = "winner leg x total leg (co-sampled)"` accordingly. Test: for a fixture with a stored sim, assert `joint` equals the externally recomputed co-sampled fraction, is strictly greater than the product for same-direction legs, and that the product fallback still applies with no sim; verify grades and EV recompute consistently.
   - Improvement after the fix: w_ou probabilities reflect the actual dependence between the winner and total legs (already simulated by the engine), producing correct EV, grades and calibration instead of a systematic underestimate.

### B. My independent verification and assessment

**Final verdict: PARTLY CONFIRMED; THE ORIGINAL IMPACT CLAIM IS OVERSTATED. THE SUCCESSFUL-SIMULATION PATH ALREADY USES A CO-SAMPLED JOINT DISTRIBUTION.**

`bbMmWouPick()` initially forms an independent-product probability and labels it as such. However, the same source contains `bbUnifiedSimJointWou()`, which pairs `sim.samples.margin[i]` with `sim.samples.ft[i]` and classifies the winner and total legs from the same simulated game. `bbApplyUnifiedSimulationToPick()` calls that function for `w_ou` and replaces the initial win/push/loss probabilities when the unified simulation succeeds. Therefore, the assertion that the independence product survives a successful unified simulation is contradicted by the source.

The residual concern is the no-simulation/failure path: `bbApplyUnifiedSimulationToPick()` returns early when `sim.ok !== true`, so the independent initialization can remain. The claim that the independent product always underestimates the joint is also too broad; the direction and size of dependence are scenario-dependent. Issue 7 remains a separate settlement defect because tracker/ledger push grading currently returns before checking the winner leg.

### C. My own recommended fix

**Do not add a second co-sampling implementation. Preserve and test `bbUnifiedSimJointWou()` as the canonical joint estimator.** Verify that it always receives same-index `margin` and `ft` arrays from the same successful simulation, that `side` is the internal Team-A/Team-B side, and that over/under direction matches the selected total leg. On successful simulation, keep its exact joint win/push/loss masses and downstream EV/grade update.

On simulation absence or failure, do not silently treat the independent product as a validated same-game joint probability. Either force `w_ou` to unavailable/NO PLAY when co-sampling is mandatory, or retain the independent product only under an explicit, visibly labelled fallback policy with its probability source and calibration excluded from the co-sampled cohort. Do not claim it is always an underestimate.

**Regression tests:** independently enumerate the same-index samples for Team A/Team B × Over/Under and compare exact win/push/loss proportions with `bbUnifiedSimJointWou()`. Assert that a successful sim overwrites the initial product. Assert that a failed/absent sim cannot leave an unlabelled independent value presented as the final verified probability. Include a total-line push with winner-leg win and winner-leg loss; settlement must agree with the simulator after Issue 7 is fixed.
---

## Issue 40 — H2H “3 of 5” label/configuration disagrees with the implemented hit count

### A. Original issue and original fix (as submitted)

1. [Medium] [DESIGN FLAW] The "3 of 5" H2H gate actually requires only ceil(n/2) hits counted over all meetings including pushes

- Location: index.html, bb710H2HRequiredHits, lines 1217-1221: `function bb710H2HRequiredHits(validMeetingCount) { const n = Math.floor(Number(validMeetingCount)); if (!Number.isFinite(n) || n < BB_710.h2hMinMeetings || n > BB_710.h2hWindow) return NaN; return Math.ceil(n / 2); }`; configured intent at line 1166 `var BB_710 = { ... h2hWindow: 5, h2hMinMeetings: 2, h2hRequiredHits: 3, h2hMinShare: 0.6, ... }`; fail label at line 1884 `if(hq.status==="FAIL")fails.push("H2H_3_OF_5_FAIL");`.
   - Why it's an issue: The gate's name, its fail label, and `BB_710.h2hRequiredHits: 3` all document a "3 of 5" requirement, but the code requires `ceil(n/2)` of the available n meetings, and the hit count is taken over all meetings in the window, pushes included (denominator logic of `bb710H2HQualification`, line 1909). With only 2 meetings the requirement collapses to 1 hit: a team with one dominant win and one push passes a gate documented as a 3-of-5 standard. `BB_710.h2hRequiredHits` is never read by this path, so the configured constant is dead. The same ceil(n/2)-over-all-meetings counting is repeated in bbH2HFinalRequired (lines 2002-2006) and supportShare (line 2167), so the documented 3-of-5 standard is not enforced anywhere in the H2H machinery.
   - Proof: Executed. Harness on the extracted function: `bb710H2HRequiredHits` for n=2..5 → [1, 2, 2, 3]; n=2 returns 1 < 3. With meetings [hit, push] the qualification passes (1 hit of 2 ≥ ceil(2/2)=1) while the label claims a 3-of-5 standard.
   - Damage to the engine: The H2H veto — a documented protection layer — is far weaker than documented for fixtures with few meetings, exactly the common case early in a season or for rarely matched pairs; picks survive the gate on 1 decisive result out of 2. Users reading the fail label "H2H_3_OF_5_FAIL" are told a stricter rule was applied than the one enforced.
   - Permanent fix: Enforce the documented constant over decisive meetings: in bb710H2HQualification count hits over decisive (non-push) meetings and require `Math.max(BB_710.h2hRequiredHits, Math.ceil(decisiveCount / 2))`, failing the gate when decisiveCount < BB_710.h2hMinMeetings; keep the label but report the actual requirement in the fail info so it stays truthful. Test: meetings [hit, push] → FAIL; [hit, hit] → FAIL (2 < 3); [hit, hit, hit] → PASS; [loss, loss, hit, hit, hit] → PASS with 3 of 5; confirm previously-passing 2-meeting fixtures now fail and that `h2hMinShare: 0.6` is either applied or removed.
- Location (also): index.html, bbH2HFinalRequired lines 2002-2006 and supportShare line 2167 - same weaker-than-documented hit counting.
   - Improvement after the fix: The H2H gate enforces exactly what the UI, the label and the constant promise; early-season fixtures no longer pass a veto designed for a 5-meeting sample on a single result.

### B. My independent verification and assessment

**Final verdict: CONFIRMED CONTRACT MISMATCH; THE POLICY IS SETTLED BY THE USER'S PREVIOUS REQUIREMENT. LIVE VETO IMPACT REMAINS CONDITIONAL ON STRICT-GATE ACTIVATION.**

The source returns `ceil(n/2)` for the available meeting count, while the configuration/label specifies `h2hRequiredHits: 3` and the label says `H2H_3_OF_5_FAIL`. The helper therefore weakens the rule for smaller samples (for example, one hit of two can satisfy the current dynamic threshold). The strict H2H gate has an enable/force condition, so the defect must not be described as vetoing every live pick when the strict gate is disabled.

The intended requirement is not an open policy question: the user previously specified that when five H2H meetings exist, the threshold is three hits out of five. The dynamic majority rule conflicts with that requirement. A two-, three-, or four-meeting sample must not be advertised as having satisfied the documented 3-of-5 test.

### C. My own recommended fix

**Implement one shared fixed last-five H2H qualification rule.** Use the five most recent valid meetings. Require at least three directional hits among those five; a push is not a hit and does not reduce the required hit count. If fewer than five valid meetings exist, return `INSUFFICIENT` rather than lowering the required number to `ceil(n/2)` or reporting a pass. Keep any strict-gate activation policy separate from the calculation result.

Make `bb710H2HQualification`, `bbH2HFinalRequired` and `supportShare` call the same helper. Keep `h2hMinShare=0.6` only if it is explicitly documented as equivalent to 3/5 for a five-meeting sample; do not let it replace the fixed minimum. Update failure/status text to report `hits/5`, and report `INSUFFICIENT` when the five-meeting sample is not available.

**Regression tests:** two meetings with one hit → INSUFFICIENT, not PASS; four meetings with two hits → INSUFFICIENT, not PASS; five meetings with two hits → FAIL; five with three hits → PASS; five with a push and only two other hits → FAIL. Run with the strict gate disabled and forced-enabled to distinguish calculation correctness from live gate activation.
---

## Issue 41 — Margin push probability changes depending on verified forecast-error ledger availability

### A. Original issue and original fix (as submitted)

1. [Medium] [DESIGN FLAW] Push probability for identical inputs depends on whether a verified forecast-error ledger exists

- Location: index.html, bbUnifiedCalibrateForecastErrorSamples, lines 4614-4619: `function bbUnifiedCalibrateForecastErrorSamples(values, param, nonNegative) { var arr=Array.isArray(values)?values.map(Number).filter(Number.isFinite):[]; if(!arr.length) return []; if(!param || param.source!=="verified forecast-error ledger" || !bbStrictFinite(param.forecastErrorSD) || Number(param.forecastErrorSD)<=0) return arr.slice(); if(arr.length<2) return arr.slice();` with the integer rounding (`Math.round`) applied only inside the ledger branch (lines 4620+).
   - Why it's an issue: Handicap and winner_margin simulation samples are continuous draws. Settlement of whole-number lines is a push exactly when the margin equals the line, which for continuous samples has probability ~0 but for integer-rounded samples carries a real point mass. Because rounding is applied only when a verified forecast-error ledger exists, the SAME fixture on the SAME line yields win/push/loss ≈ (0.50/0.00/0.50) without a ledger and ≈ (0.46/0.08/0.46) with one. `bbUnifiedSimMarginSummary` (4636) and `bbApplyUnifiedSimulationToPick` (4993-5120) consume these probabilities to set `winProbability`, `pushProbability` and stakes, and `pushProbability` feeds `getConfidenceGrade` — so grades and stakes differ solely based on ledger availability, not on the fixture.
   - Proof: Hand-computed: without rounding, P(continuous margin == integer L) = 0, so push = 0 and the push mass is absorbed into win/loss; with `Math.round` applied per sample, P(margin == L) = P(rounded sample == L) > 0 (e.g. sigma 10, line at the mean → P(|N−L| < 0.5) ≈ 0.04). The branch condition quoted above is the only difference between the two executions.
   - Damage to the engine: Enabling/disabling the ledger (learned data that can appear, be invalidated, or reset) silently changes the win/push/loss split, confidence grades and settlement expectations for whole-number lines; ECE records computed in one state no longer match the other, and a pick can flip from "no push possible" to "several percent push" overnight.
   - Permanent fix: Discretize margin-type samples to the settlement grid unconditionally, independent of the ledger: in bbUnifiedCalibrateForecastErrorSamples insert immediately after the emptiness check `if(!nonNegative){arr=arr.map(function(x){return Math.round(x);});}` (handicap/winner_margin arrays are the nonNegative=false case), keeping the ledger's variance calibration afterwards. Test: run `bbBuildUnifiedFullMarketSimulation` for a fixture with a whole-number handicap line with and without a stored ledger and assert identical push probability for the same base samples; assert .5 lines still produce push 0.
   - Improvement after the fix: Win/push/loss splits for whole-number lines are a property of the fixture and line only; ECE calibration and grades remain stable across ledger availability changes.

### B. My independent verification and assessment

**Final verdict: CONFIRMED; DUPLICATES THE INTEGER-MARGIN ROOT CAUSE IN ISSUE 21. THE PROPOSED GLOBAL CALIBRATION-HELPER ROUNDING IS THE WRONG LAYER.**

The calibration helper rounds only when a verified forecast-error ledger is present. Without that ledger, continuous samples flow through unchanged. This explains why integer-line push probability changes with ledger availability. But rounding all margin arrays in `bbUnifiedCalibrateForecastErrorSamples()` is broader than necessary and could alter other consumers of the calibrated arrays, including shared winner/WOU behavior.

### C. My own recommended fix

Resolve Issue 41 together with Issue 21 using one market-specific transformation in `bbUnifiedSimMarginSummary()` for the handicap settlement distribution. Leave `bbUnifiedCalibrateForecastErrorSamples()` responsible for calibration only; do not use it as the score-lattice adapter. Raw continuous samples used for same-game co-sampling remain unchanged. Integer margins may push on integer lines; half-point lines cannot push.

**Regression tests:** same seed/base sample distribution with and without a forecast-error ledger must produce identical handicap push probability on an integer line; a half-point line must produce zero push; WOU same-index `samples.margin` and `samples.ft` stay unrounded; totals summaries remain identical.
---

## Issue 42 — OOS tuner filters by `Date.parse(createdAt)` while sorting by another time fallback

### A. Original issue and original fix (as submitted)

1. [Medium] [LIKELY BUG] Out-of-sample tuner filter parses createdAt with Date.parse and silently drops picks whose timestamp it cannot parse, inconsistent with the sort's time source

- Location: index.html, runCoordinateAscentTuner, lines 15952 and 15958: `settled = settledUniverse.filter((p) => Date.parse(p.createdAt) < _oosCutoffTs);` (league-specific and global cutoff branches), versus the sort at line 15927 `.sort((a, b) => getTrackedPickTimeMs(a) - getTrackedPickTimeMs(b));` where `getTrackedPickTimeMs` uses the fallback chain `[pick.eventDate, pick.createdAt, pick.settledAt]` (line 27546) via `safeParseDate`.
   - Why it's an issue: `Date.parse` on a non-ISO or numeric-epoch value returns NaN, and `NaN < cutoffTs` is false, so the pick is excluded from training without any diagnostic — while the same pick sorts correctly via its eventDate/settledAt fallbacks. The two code paths use different time sources for the same ordering decision, so a pick can be sorted into position and then filtered out. If the excluded picks push the count below `minRequired` (line 15963 `const minRequired = targetLeague ? 250 : 125;`), the tuner silently skips retraining.
   - Proof: Executed (NaN semantics, node): `Date.parse(1700000000000)` → NaN and `NaN < 1` → false. All current writers store ISO strings (`createdAt: new Date().toISOString()` at 13514, 15167, 25320; seeds at 32204 are `"2026-01-01T00:00:00Z"`), so the defect requires imported/legacy/migrated records with numeric-epoch or missing createdAt — hence LIKELY; confirm by running `runCoordinateAscentTuner` over the tracker with one pick whose createdAt is deleted (it sorts via eventDate but is excluded by both filter branches).
   - Damage to the engine: Silent, unlogged shrinkage of the tuner's out-of-sample training set; a handful of legacy records can push a league below `minRequired` and disable retraining with no error, or bias parameters by dropping exactly the oldest records.
   - Permanent fix: Use the same time source as the sort in both filter branches: replace lines 15952/15958 with `settled = settledUniverse.filter((p) => { const _pt = getTrackedPickTimeMs(p); return Number.isFinite(_pt) && _pt < _oosCutoffTs; });`. Test: build `allPicks` with one pick lacking createdAt but carrying eventDate before the cutoff and assert it is included; one pick with numeric-epoch createdAt and valid eventDate → included; one pick after the cutoff → excluded; assert `settled.length` equals `settledUniverse.length` minus post-cutoff picks.
   - Improvement after the fix: The OOS split and the chronological sort agree on every record's time; no pick is silently dropped for a timestamp that is parseable elsewhere, and the tuner's dataset size is predictable.

### B. My independent verification and assessment

**Verdict: LIKELY / LEGACY-DATA BUG. PROPOSED FIX: NOT SAFE AS WRITTEN.**

The sort uses `getTrackedPickTimeMs`, whereas the OOS filter parses only `createdAt`. Numeric epoch values and missing/unparseable `createdAt` can therefore be sorted using another field and then excluded by the filter. The supplied source indicates current writers usually store ISO `createdAt`, so reachability is primarily legacy/imported records.

### C. My own recommended fix

**Corrected fix:** introduce a dedicated prediction-time resolver for chronological training—prefer an immutable prediction/capture timestamp, not settlement time. Use exactly that resolver both for sorting and for the OOS cutoff. Do not automatically use `settledAt` as a fallback for prediction chronology: it describes when the outcome became known and can cause leakage or reorder the sample. Quarantine records without defensible prediction timestamps and report their count. Test ISO, numeric-epoch, missing `createdAt` with valid capture metadata, and post-cutoff settlements.

---

## Issue 43 — Unresolvable team side leaves settlement pending without a diagnostic

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] Settlement returns "pending" forever when team A's side cannot be determined, with no diagnostic and exclusion from learning

- Location: index.html, settlement engine, lines 30798-30802: `if (!choseTeamA && !choseTeamB) { const _sd = String(pick.side || "").toLowerCase(); if (_sd === "home") choseTeamA = true; else if (_sd === "away") choseTeamB = true; } if (choseTeamA === choseTeamB) return "pending";` and line 30818 `} else if (market === "team_a") { if (!_teamASide) return "pending";`.
   - Why it's an issue: `_teamASide` is resolved by matching team IDs or names against the fixture meta. When a feed renames a team or a record lacks meta, neither the ID nor the name nor the side fallback matches and settlement returns "pending" — forever, on every re-settlement pass, with no counter, no `reportSoftFailure` call (the reporting hook used elsewhere, e.g. line 34099), and no user-visible marker. `isPickEligibleForLearning` (line 20028) then also excludes the never-settled pick, so the record silently vanishes from both settlement and learning.
   - Proof: Hand-computed code path: name-drift scenario — pick stores `teamAName: "LA Lakers"`, settled feed returns `homeTeam: "Los Angeles Lakers"` with no matching IDs: the name branch (30800-30802) requires a positive `bbScNameMatch` on exactly one side, the `_sd` fallback only covers literal "home"/"away" sides, so `choseTeamA === choseTeamB` (both false) → `return "pending"` on every pass; no state is written and no error is raised.
   - Damage to the engine: Affected picks never settle, never update tracker record counts, and are silently excluded from calibration and tuning; the operator gets no signal that settlement is stuck, so the blind spot persists indefinitely and skews performance statistics toward fixtures whose names still match.
   - Permanent fix: Record a one-time diagnostic on the unresolved path: replace line 30802's `if (choseTeamA === choseTeamB) return "pending";` with `if (choseTeamA === choseTeamB) { if (!pick.__sideUnresolvedReported) { pick.__sideUnresolvedReported = true; if (typeof reportSoftFailure === "function") reportSoftFailure("settlement-side-unresolved", { eventId: pick.eventId, market: market, teamAName: pick.teamAName, homeTeam: pick.homeTeam, awayTeam: pick.awayTeam }); } return "pending"; }` (the flag is a transient in-memory marker, not a stored-format change; apply the same guard at line 30818). Test: settle a pick with deliberately mismatched team names and no IDs; assert reportSoftFailure fires exactly once across two settlement passes, resultStatus remains "pending", and a corrected name on a later pass settles normally.
   - Improvement after the fix: Unresolvable settlements become visible, countable failures instead of silent eternal pending; operators can fix name mappings, and the excluded-from-learning population is measurable.

### B. My independent verification and assessment

**Verdict: CONFIRMED OBSERVABILITY GAP; PENDING IS THE SAFE SETTLEMENT RESULT. PROPOSED FIX: PARTLY CORRECT.**

When neither fixture identity nor the explicit home/away fallback resolves which side is Team A, settlement returns `pending`. That avoids fabricating a winner/side and is safer than assigning a result. But the source path does not surface a distinct reason or counter for this unresolved state, so repeated pending outcomes can go unnoticed and remain ineligible for learning.

### C. My own recommended fix

**Corrected fix:** record a rate-limited diagnostic with pick/event ID, market, team names/IDs and provider, and expose a specific unresolved-side status in tracker diagnostics. Do not force settlement or silently convert the pick to a loss. A transient property on the pick is not ideal as the only dedup guard because it can be lost or serialized; use a bounded diagnostic key set or state transition. Test one report across repeated passes, successful later resolution after alias correction, and no false report for ordinary pending games.

---

## Issue 44 — `reportSoftFailure` tries to remove a badge that is never created

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] reportSoftFailure removes the soft-failure badge element that is never created, so soft failures are invisible

- Location: index.html, reportSoftFailure, lines 10299-10305: `console.warn("[BB SoftFailure]", scope || "unknown", msg, err); var badge = document.getElementById("bbSoftFailBadge"); if (badge) badge.remove();` — "bbSoftFailBadge" has exactly one reference in the codebase (this lookup); the element is never created; `window.__BB_SOFT_FAIL_COUNT` is incremented but never read.
   - Why it's an issue: Every soft failure (network degradation, save failures, settlement anomalies) is reported to console only, and the UI hook that should surface them removes a nonexistent badge. Users see nothing.
   - Proof: Executed: grep shows no creation site for id "bbSoftFailBadge" and no reader of __BB_SOFT_FAIL_COUNT.
   - Damage to the engine: Dozens of swallowed but counted failures (save failures, sync errors) never reach the user; degraded operation goes unnoticed.
   - Permanent fix: Create the badge on first failure: after `console.warn`, add `try { var b = document.getElementById("bbSoftFailBadge"); if (!b) { b = document.createElement("div"); b.id = "bbSoftFailBadge"; b.title = "Engine soft failures"; document.body.appendChild(b); } b.textContent = String(window.__BB_SOFT_FAIL_COUNT) + " warnings"; b.style.display = "block"; } catch (_e) {}` (replacing the remove). Test: call reportSoftFailure twice; badge appears and shows 2; console.warn retained.
   - Improvement after the fix: Soft failures are visible and countable in the UI instead of being silently discarded.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: ACCEPTABLE START, BUT NEEDS UI-LIFECYCLE WORK.**

The function writes to the console and queries `bbSoftFailBadge`, then removes it if found. The identifier has no creation site in the supplied source, and the incremented global count has no consumer. As written, soft failures are not visible in the interface.

### C. My own recommended fix

**Corrected fix:** create and update a single accessible status element (preferably an existing diagnostics component) rather than inserting an ad hoc div on every call. Show a count plus recent error categories; provide an explicit clear/dismiss action and avoid exposing secrets or raw user data. Keep console logging. Test two failures, dismissal, reappearance, and a page where `document.body` is not yet available.

---

## Issue 45 — Applying a market-specific tuner proposal writes a league-wide override

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] applyTunerProposal writes per-market grid proposals league-scoped - cross-market parameter contamination

- Location: index.html, applyTunerProposal, write loop lines 13694-13703 (esp. 13699-13701: `g_tunableParamLeagueOverrides[scopeLeague][p.key] = { value: ..., lastVerifiedAt: appliedAt };` with no marketOverrides), reached from window.applyGridProposalFromUI (13800-13826) and refreshConfigGridEvaluationState-created per-market grid proposals (15190-15310, promotion keys h2hFactor/recencyWeights/injuryMult at 15262-15268).
   - Why it's an issue: grid proposals are created and stored PER MARKET (getGridProposalStorageKey appends marketKey; confirm dialog says "league / MARKET"), and the registry API supports market-scoped overrides (setTunableParam writes entry.marketOverrides at 13277-13280; getTunableParam reads them at 13187-13209). But applyTunerProposal ignores proposal.marketKey when writing: for league-scoped proposals it writes a league-wide override `{ value, lastVerifiedAt }` under key [leagueKey][paramKey], which applies to EVERY market (ft included) and also REPLACES any existing marketOverrides object stored under that param, deleting previously tuned per-market values. Applying an h1 proposal silently changes ft projections too. Readback at 13711 (`getTunableParam(p.key, scopeLeague, proposal.marketKey)`) passes because getTunableParam falls back to the league-wide value, so the atomic apply check cannot detect it. Status detail: trigger path is currently starved because grid proposals cannot be created until the tuning-trigger defects at 14857/15380 are fixed; the defect below fires the moment a per-market proposal exists, including manually seeded ones.
   - Proof: Hand-computed. applyGridProposalFromUI("nba","h1") → applyTunerProposal("nba", proposal, key). In the write loop scopeLeague="nba", so `g_tunableParamLeagueOverrides["nba"]["h2hFactor"] = { value: 1.2, lastVerifiedAt: ... }` — no marketOverrides. Subsequent getTunableParam("h2hFactor","nba","ft"): _LOCK_BUCKET["ft"]="ft", no locked config → leagueEntry.value=1.2 → ft now uses the h1-tuned factor. The marketKey "h1" is used only for storage keys, confirm text, appliedRecord, and readback.
   - Damage to the engine: cross-market parameter contamination — an h1 (or any non-ft) grid proposal overwrites the ft model's h2hFactor/recencyWeights/injuryMult for the whole league, changing FT projections, edges and picks; previously tuned per-market overrides are destroyed (silent data loss of tuned state). Coordinate-ascent proposals (16130-16153) use marketKey "multi" and are unaffected; the per-market trigger is window.applyGridProposalFromUI and any proposal seeded into BB_TUNER_GRID_PROPOSAL_<league>_<market>.
   - Permanent fix: inside the write loop, when proposal.marketKey is set and !== "multi", write market-scoped: `const mk = String(proposal.marketKey).toLowerCase(); let entry = g_tunableParamLeagueOverrides[scopeLeague][p.key] || {}; if (!entry.marketOverrides) entry.marketOverrides = {}; entry.marketOverrides[mk] = { value: Array.isArray(p.value) ? p.value.slice() : p.value, lastVerifiedAt: appliedAt }; g_tunableParamLeagueOverrides[scopeLeague][p.key] = entry;` (mirrors setTunableParam 13273-13280); for global proposals with marketKey, write TUNABLE_PARAM_REGISTRY[p.key].marketOverrides the same way. Keep the readback as is (it already resolves market overrides). Test: create an h1 grid proposal with promotions {h2hFactor: 1.2}; apply; assert getTunableParam("h2hFactor","nba","ft") unchanged and getTunableParam("h2hFactor","nba","h1") = 1.2; assert a pre-existing ft marketOverride for h2hFactor survives.
   - Improvement after the fix: per-market grid tuning tunes only its own market and can no longer corrupt FT projections or wipe sibling market overrides.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; USE THE EXISTING API.**

`applyTunerProposal` writes `g_tunableParamLeagueOverrides[league][key] = { value, lastVerifiedAt }` when scoped to a league, ignoring `proposal.marketKey`. The configuration registry already supports nested `marketOverrides`. A proposal intended for H1 can consequently affect FT and other markets and overwrite existing market-level settings.

### C. My own recommended fix

**Corrected fix:** route each promotion through the canonical setter with both scope and market arguments (the supplied `setTunableParam` signature includes `verifiedAt` before `market`), or preserve the existing entry and update only `entry.marketOverrides[marketKey]`. Preserve sibling market overrides. Treat `multi` explicitly as a multi-market/global proposal, not as a literal market key. Test an H1 proposal while an FT override already exists; H1 changes, FT stays unchanged, and the pre-existing FT override survives rollback and reload.

---

## Issue 46 — Proposal fingerprint and staleness check always use the FT fingerprint

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Proposal fingerprints and staleness checks always use the FT-market fingerprint regardless of marketKey

- Location: index.html, markTunerProposalFreshness line 13367 (`const currentFingerprint = getConfigFingerprintSafe(league);`) and createTunerProposalRecord line 13536 (`baseConfigVersion: getConfigFingerprintSafe(league)`); getConfigFingerprintSafe defaults marketKey "ft" (13335-13342).
   - Why it's an issue: every proposal's base-config fingerprint and every staleness check use the FT-market fingerprint regardless of proposal.marketKey. Per-market grid proposals (marketKey "h1" etc., created at 15287-15293) are stamped with the ft fingerprint, and markTunerProposalFreshness compares their baseConfigVersion against the ft fingerprint at apply time. A change confined to h1 parameters never marks an h1 proposal STALE (it is applied over an unknown, possibly changed h1 base), and a change confined to ft falsely marks every h1 proposal STALE.
   - Proof: Hand-computed: getConfigFingerprintSafe(league) → getLiveConfigFingerprint(league, "ft") (default param). createTunerProposalRecord({league:"nba", marketKey:"h1", ...}).baseConfigVersion = ft fingerprint. Later, markTunerProposalFreshness compares that stored value with the CURRENT ft fingerprint only; no h1 fingerprint is ever computed.
   - Damage to the engine: the stale-proposal gate — the protection against applying a proposal computed against an outdated base configuration — does not check the market the proposal actually tunes; a stale h1 proposal can be applied on top of a changed h1 config, invalidating its evaluation evidence.
   - Permanent fix: pass the proposal's market into the fingerprint: in createTunerProposalRecord use `baseConfigVersion: getConfigFingerprintSafe(league, marketKey === "multi" ? "ft" : marketKey)` and in markTunerProposalFreshness use `const currentFingerprint = getConfigFingerprintSafe(league, proposal.marketKey === "multi" ? "ft" : proposal.marketKey);`. Test: create an h1 proposal, change only an ft parameter (fingerprint changes) and assert the h1 proposal is NOT marked STALE; change an h1 parameter and assert it IS marked STALE.
   - Improvement after the fix: staleness detection reflects the market each proposal actually tunes.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH A `multi` POLICY.**

`createTunerProposalRecord` and `markTunerProposalFreshness` call `getConfigFingerprintSafe(league)` without passing the proposal’s market; the helper defaults to FT. A change isolated to H1 is therefore not reflected in the H1 proposal’s base fingerprint, and a change to FT can stale a proposal for an unrelated market.

### C. My own recommended fix

**Corrected fix:** fingerprint the proposal’s actual market at creation and freshness-check time. Define `multi` consistently (for example, a composite fingerprint of all markets the proposal can modify); mapping `multi` to FT is safe only if that proposal truly modifies FT alone. Test an H1-only change, an FT-only change and a multi-market proposal.

---

## Issue 47 — God-autonomy passes the market key into the `verifiedAt` argument

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] godProposeAndMaybePromote passes the market key into setTunableParam verifiedAt slot

- Location: index.html, godProposeAndMaybePromote line 1087: `setTunableParam(p.param, p.to, p.league, p.market);` — setTunableParam signature (13143) is `(key, newValue, scopeLeague, verifiedAt, market)`.
   - Why it's an issue: the market key string (e.g. "ft"/"h1") is passed into the `verifiedAt` slot and the 5th `market` argument is never supplied. Consequences when window.bbGodAutonomy.propose({param, to, league, market, stats}) is invoked with a market: (1) `stamp = verifiedAt || new Date().toISOString()` (13161) stores lastVerifiedAt = "ft" — a non-ISO string that also defeats pruneUnverifiedLeagueOverrideDrift's unverified stamp heuristic (13029: `if (!entry || entry.lastVerifiedAt) return;` treats "ft" as verified); (2) marketKey = "" (13162) so the value is written league-wide instead of market-scoped, silently overriding every market. Status detail: latent — public debug API, no internal caller.
   - Proof: Hand-computed: setTunableParam("h2hFactor", 1.2, "nba", "ft") → verifiedAt="ft", market=undefined → stamp="ft", marketKey="" → `g_tunableParamLeagueOverrides["nba"]["h2hFactor"] = { value: 1.2, lastVerifiedAt: "ft" }`.
   - Damage to the engine: any tool/script using the exported god-autonomy propose API corrupts the override store's provenance and loses market scoping; persisted non-ISO stamps also flow into the configs panel rendering.
   - Permanent fix: line 1087 → `setTunableParam(p.param, p.to, p.league, undefined, p.market);` (and, if a stamp is desired, `setTunableParam(p.param, p.to, p.league, new Date().toISOString(), p.market);`). Test: call window.bbGodAutonomy.propose({param:"h2hFactor", to:1.2, league:"nba", market:"h1"}) and assert lastVerifiedAt is an ISO string and getTunableParam("h2hFactor","nba","h1") returns 1.2 while ("...","ft") is unchanged.
   - Improvement after the fix: the god-autonomy API respects market scoping and records valid ISO verification stamps.

### B. My independent verification and assessment

**Verdict: CONFIRMED LATENT API BUG. PROPOSED FIX: CORRECT.**

The call to `setTunableParam` supplies four arguments in the order `(key, value, league, market)`, but the function signature places `verifiedAt` fourth and `market` fifth. A market string such as `h1` is therefore persisted as the verification timestamp, while the override is written at league scope instead of market scope. The internal runtime may not currently call this debug/API path, so the defect is latent unless the exposed proposal API is used.

### C. My own recommended fix

**Corrected fix:** pass an ISO verification timestamp (or `undefined`) in argument four and `p.market` in argument five. Prefer a wrapper object to positional arguments for future API calls. Test that H1 readback returns the new value, FT readback is unchanged, the timestamp parses as a date, and an existing market override survives.

---

## Issue 48 — Winner-threshold drift-pruner reads a nonexistent `winner` field

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] pruneUnverifiedLeagueOverrideDrift edgeWinnerPointThreshold source is always undefined - winner overrides never pruned

- Location: index.html, pruneUnverifiedLeagueOverrideDrift, line 13029: `edgeWinnerPointThreshold: (lk) => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.winner` — no row of LEAGUE_EDGE_POINT_THRESHOLDS (16421-16864) defines a `winner` field (rows have ft/h1/h2/team/h1t/qx/q/q1t/strong/tier/sdFT only).
   - Why it's an issue: the prune source for edgeWinnerPointThreshold always evaluates to undefined, so `bbStrictFinite(expectedStaticValue)` (13032) is false and the function returns before ever pruning that parameter. Any stale or wrong league override for edgeWinnerPointThreshold (a registry parameter that exists at 12481+ and is tuned/applied by the tuner machinery) persists forever even when it diverges from the static source, while its five sibling parameters are pruned. Status detail: missing field — silent failure of drift pruning for one parameter.
   - Proof: Executed (python): `body.count("winner:")` over the parsed table body → 0 occurrences; the table has a `default` row but no winner field, so `LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.winner` is undefined for every league.
   - Damage to the engine: stale edgeWinnerPointThreshold league overrides are never auto-removed, silently shifting winner-market edge thresholds away from the intended static registry values.
   - Permanent fix: point the prune source at the field the winner floor actually derives from — `edgeWinnerPointThreshold: (lk) => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.ft` (bbWinnerThresholdFloor at 17026-17031 returns the row's ft for winner) — or add an explicit `winner` field to every row. The decided fix: `(lk) => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.ft`. Test: seed g_tunableParamLeagueOverrides[lk].edgeWinnerPointThreshold = { value: 99, lastVerifiedAt: null } for a league whose ft is 6.0, run pruneUnverifiedLeagueOverrideDrift, and assert the entry is deleted; assert ft/h1/team rows are still pruned identically before/after.
   - Improvement after the fix: drift pruning covers all six edge-threshold parameters uniformly.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT FOR THE CURRENT THRESHOLD MODEL.**

The pruner’s static source for `edgeWinnerPointThreshold` reads `LEAGUE_EDGE_POINT_THRESHOLDS[league].winner`, but the supplied threshold table has no `winner` member. The winner threshold floor derives from the table’s `ft` value, so the pruner receives an undefined expected value and skips the comparison/deletion path.

### C. My own recommended fix

**Corrected fix:** use the same authoritative function/source used by the winner-threshold calculation (currently the league `ft` threshold), rather than duplicating a field assumption. Test each league with a stale unverified winner override, and verify verified/manual overrides remain protected. If a dedicated winner field is introduced later, update both the calculation and pruner from one schema.

---

## Issue 49 — Two Finnish competition keys share SofaScore tournament ID 25878

### A. Original issue and original fix (as submitted)

1. [Medium] [LIKELY BUG] finland_1_division and finland_1_division_b map to the same SofaScore competition ID 25878

- Location: index.html, SOFA_LEAGUE_MATCH, lines 11292-11293: `finland_1_division: { ids: [25878], tokens: ["1 division"], country: ["finland"], reject: ["women"] }` and `finland_1_division_b: { ids: [25878], tokens: ["1. division b"], country: ["finland"], reject: ["women"] }`
   - Why it's an issue: two distinct league keys — Division I and Division I B, which have DIFFERENT engine parameters (pace 163.0 vs 171.5 at 17151-17152; separate threshold/eligibility rows at 16545-16546, 17595-17596, 18601-18602) — resolve to the same SofaScore unique-tournament ID 25878. getSofaUniqueTournamentIdForLeague (11028-11034) returns "25878" for both, and ssResolveCompetition's id path (10899-10909) accepts any event with tid 25878 for either key. A SofaScore duplicate-ID sweep found only intentional rename/alias pairs elsewhere (estonia/latvia 11479, ukraine 2162, greece_w 9543, serbia_w 29654, slovenia_w 29553, belgium_top/bnxt 18558, england_slb_w/gb_super_league_w 26814); two different TIERS sharing one ID has no alias explanation. One of the two entries points at the wrong competition. Status detail: external ID check blocked by SofaScore anti-bot; internal inconsistency proven.
   - Proof: UNPROVEN externally. Exact check: GET https://www.sofascore.com/api/v1/unique-tournament/25878 and compare its name/slug against "1 division" vs "1. division b"; the entry whose token mismatches is wrong. Internal proof (Executed): python duplicate-id sweep over SOFA_LEAGUE_MATCH shows 25878 is the only ID mapped by two non-alias keys; ssNormLeagueText("1. division b") = "1 division b" contains compact token "1division" of the div-A token, so name-matching also cross-matches the tiers.
   - Damage to the engine: league-scoped SofaScore fetching and competition lock for one of the two Finnish tiers silently uses the other tier's competition: wrong H2H game pools, wrong pace parameter (163.0 vs 171.5), wrong tier thresholds — wrong projections for every fixture in the affected tier.
   - Permanent fix: verify the real SofaScore ID of Finnish Division I B at the URL above and set finland_1_division_b ids to it (or, if 25878 is genuinely the B tier, fix finland_1_division). Test: getSofaUniqueTournamentIdForLeague must return different IDs for the two keys; paste a div-B SofaScore game list and confirm ssResolveCompetition("finland_1_division_b", ...) locks with source "league-id" to the div-B tournament.
   - Improvement after the fix: each Finnish tier resolves to its own competition, games pool and pace parameters stop cross-contaminating.

### B. My independent verification and assessment

**Final verdict: DUPLICATE-ID COLLISION CONFIRMED; THE SECOND MODEL'S PROVIDER CHECK RESOLVES WHICH EXISTING ENTRY IS WRONG, BUT THE CORRECT A-TIER ID IS STILL UNKNOWN.**

The supplied table maps both `finland_1_division` and `finland_1_division_b` to `25878`. The live SofaScore unique-tournament API record for `25878` identifies the tournament as **1. Division B**, Finland basketball. This supports retaining `25878` on the B key and establishes that the A key must not also use it. The exact correct tournament ID for Finland 1. Division A has not been established by the available source evidence, so it must not be guessed.

Provider evidence: [SofaScore unique-tournament API record for 25878](https://www.sofascore.com/api/v1/unique-tournament/25878) returns `name: "1. Division B"` and `slug: "1-division-b"` (accessed 2026-11-30). This closes the earlier question about whether 25878 was the A or B tier, but not the lookup of A's replacement ID.

### C. My own recommended fix

Keep `finland_1_division_b: { ids: [25878], ... }`. Remove 25878 from `finland_1_division` and leave that key unresolved/disabled until the actual A-tier unique-tournament ID is retrieved from SofaScore's authoritative metadata endpoint or a valid A-tier fixture response. Do not copy a third-party ID or infer the A ID from an adjacent tournament.

Add a validation test that rejects duplicate unique-tournament IDs across distinct competition keys unless the pair is explicitly declared as a provider alias. Tighten textual resolution so the generic A token (`1 division`) cannot accept the B competition (`1. division b`) as a loose substring match. Test that the B key resolves by ID to 1. Division B and the A key only locks when its verified A ID/name agrees.
---

## Issue 50 — Cloud fetch has no bounded timeout; bearer token is stored client-side

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] Cloud backup requests have no timeout, and the cloud token lives in localStorage

- Location: index.html, bbCloudReq, line 49785: `const r = await fetch(CLD.url + path, { method, headers: Object.assign({ Authorization: "Bearer " + CLD.tok }, ...), body, cache: "no-store" });` — no AbortController/timeout (sibling fetches all use one, e.g. bb-fetch.js fetchTrackerJson line 499); `BB_CLOUD_TOKEN` persisted in localStorage (line ~2616 area) and attached to every backup/pull request.
   - Why it's an issue: A hung connection stalls bbCloudSync/backup flows indefinitely (the 120000 ms sync interval at line 49869 keeps stacking blocked calls), and a stored bearer token is readable by any script that runs on the page.
   - Proof: Executed (code inspection of the quoted call: no signal option, no timer; grep shows AbortController used at all other fetch sites).
   - Damage to the engine: Backup/pull can hang forever, delaying or blocking learner persistence; token theft compromises the user's cloud backup.
   - Permanent fix: Add a timeout: `const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 20000); try { const r = await fetch(CLD.url + path, { ..., signal: ctrl.signal }); ... } finally { clearTimeout(tm); }`. Test: point CLD.url at a non-responding server and confirm bbCloudSync rejects after ~20s instead of hanging; verify normal sync still succeeds.
   - Improvement after the fix: Cloud backup cannot wedge the learning pipeline, matching the timeout discipline of every other request path.

### B. My independent verification and assessment

**Verdict: PARTLY CONFIRMED. TIMEOUT DEFECT CONFIRMED; TOKEN EXPOSURE IS AN ARCHITECTURAL RISK, NOT A CODE-PROOF OF COMPROMISE. PROPOSED FIX: PARTLY CORRECT.**

`bbCloudReq` calls `fetch` without an abort signal or time limit. A request that never completes can hold the caller indefinitely. The cloud token is read from localStorage and placed in an Authorization header, making it accessible to any script executing in the same origin; that is a meaningful credential-exposure risk, but the code alone does not prove an attacker has accessed it or that the worker accepts the token as a rate-limit secret.

### C. My own recommended fix

**Corrected fix:** implement an end-to-end timeout that remains active through response-body consumption (not just until headers arrive), propagate cancellation to the caller, and ensure sync jobs do not overlap indefinitely. For credentials, prefer short-lived, narrowly scoped tokens issued by a trusted server; do not rely on hiding a long-lived bearer secret in client storage. Test a stalled-header response and a stalled-body response, plus normal GET/PUT and expired-token behaviour.

---

## Issue 51 — Winless team’s 0% rate is lost through truthiness defaults

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Weak-team review signal can never fire for a winless team (`|| 999` / `|| 100` coerce valid 0%)

- Location: index.html, no section marker; renderTrackerAnalytics team-review block, lines 28515-28529; basis in finalizeDerivedBucket lines 20518 and 20535.
   - Why it's an issue: G5 truthiness-default on a value that legitimately reaches 0. Line 20518 `const rawWinRate = decisive ? Number(((wins / decisive) * 100).toFixed(2)) : null;` and line 20535 `bucket.winRate = rawWinRate;` mean a bucket with decisive picks and 0 wins stores winRate = 0 (a real number, not null). The review signal then reads line 28517 `(a, b) => Number(a.winRate || 999) - Number(b.winRate || 999),` so a 0% team is sorted as 999 (lowest priority) instead of first, and line 28529 `if (weakTeam && Number(weakTeam.winRate || 100) <= 45) {` re-coerces the valid 0 to 100, so the `<= 45` weak-team flag can never be true for a winless team. The correctly-worst team is pushed to the back of the sort and then fails the threshold test. The strong-team sibling (28520 `(a, b) => Number(b.winRate || -1)`, 28522 `Number(strongTeam.winRate || 0) >= 70`) is not harmed because 0 cannot satisfy `>= 70` anyway.
   - Proof: Hand-computed code path: teamRows come from tracker derived buckets via finalizeDerivedBucket (20535). Seed one bucket with settled=2, wins=0, losses=2, decisive=2 -> winRate = Number((0/2*100).toFixed(2)) = 0. In renderTrackerAnalytics: eligibleTeams filter passes (Number(row.settled||0) >= 2); weakTeam sort key = Number(0 || 999) = 999; weak check = Number(0 || 100) = 100; 100 <= 45 is false -> no "Weak team signal" review row is emitted even though the team has lost every tracked pick. A 30%-winRate team DOES fire, proving 0 is the only suppressed value. Executed (node): `Number(0 || 999) === 999` and `Number(0 || 100) === 100`.
   - Damage to the engine: the tracker's review engine silently hides its most actionable losing signal (a winless team) from the GOD'S EYE / review panel; the user keeps betting a pattern the engine has recorded as 0-for-N.
   - Permanent fix: replace the two falsy-defaults with explicit finite checks. Line 28517 -> `(a, b) => (Number.isFinite(Number(a.winRate)) ? Number(a.winRate) : 999) - (Number.isFinite(Number(b.winRate)) ? Number(b.winRate) : 999),` and line 28529 -> `if (weakTeam && Number.isFinite(Number(weakTeam.winRate)) && Number(weakTeam.winRate) <= 45) {`. Do not touch the strongTeam lines (their `|| 0`/`|| -1` defaults are harmless for the >= 70 test). Test: seed a derived bucket with 2 settled losses, open the tracker analytics, and assert the "Weak team signal" review row appears with win rate 0.0%.
   - Improvement after the fix: the review panel ranks a winless team first and reports it at its true 0% win rate instead of silently omitting the signal.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The review selector uses `a.winRate || 999` for sorting and `weakTeam.winRate || 100` for its threshold. A valid numeric zero is falsy, so a 0%-win-rate team is sorted as if it had an unknown rate and then tested as 100%. It cannot trigger the weak-team note. The underlying derived bucket can legitimately produce `winRate = 0` when there are settled losses and no wins.

### C. My own recommended fix

**Corrected fix:** use explicit finite/null checks. Treat `0` as a known rate and use the fallback only for absent or invalid values. Test 0%, 30%, 45%, missing/null and 70% values, ensuring the weak and strong rules remain distinct.

---

## Issue 52 — Reverse Intelligence renders `recent undefined/10`

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Reverse-Intelligence fresh-scan rows render "recent undefined/10" — recentForm has no support field

- Location: index.html, Auto Parlay Reverse Intelligence module (no section marker): apRIRender non-audit branch line 46167 ('recent ' + c.recentForm.support + '/10') vs apRICollectCandidate recentForm construction lines 45920-45921; fresh-scan source runReverseIntelligence collect path (~46725).
   - Why it's an issue: The render template line 46167 builds `...' · recent ' + c.recentForm.support + '/10 · H2H ' + apRIEscape(c.h2h.status) + ...` for candidates where `c.audit` is falsy, but the recentForm object built in apRICollectCandidate at 45920-45921 is `{ method: form.method || "UNWEIGHTED_LAST5_ONLY", gateApplied: false, horizons: [5], checks: form.checks || [], componentLines: form.componentLines || null }` — it contains no `support` property. Grep confirms `recentForm.support` is never assigned anywhere (the only `support` symbols at 1893, 1935 and the locals at 24220/24247 belong to unrelated modules), and the per-check objects produced by bb710EvaluateRecentForm carry `hits`/`used`, not `support`. Candidates that arrive via the audited path (c.audit set) take the other template branch and are unaffected; every candidate produced directly by apRICollectCandidate during a fresh scan reaches apRIRender without c.audit, so its row always displays "recent undefined/10".
   - Proof: Executed (node): reconstructing the exact object from 45920-45921 and the exact string expression from 46167 produced `FRESH-SCAN ROW: Projection H 52 · edge +3.1 · recent undefined/10 · H2H ok` and `has support: false`. With the fix below the same input produced `... · recent 8/10 · H2H ok`.
   - Damage to the engine: every Reverse-Intelligence fresh-scan row in the live UI displays a broken "recent undefined/10" evidence figure — the displayed value is wrong (the /10 support score the label promises is never shown), and because apRIRender output is inserted via innerHTML the literal string "undefined" is user-visible on the main booking-decision panel.
   - Permanent fix: compute the support score in apRICollectCandidate and store it on recentForm. Replace lines 45920-45921 with `recentForm: { method: form.method || "UNWEIGHTED_LAST5_ONLY", gateApplied: false, horizons: [5], checks: form.checks || [], componentLines: form.componentLines || null, support: (function () { var _ch = form.checks || [], _h = 0, _u = 0; _ch.forEach(function (k) { _h += (Number(k.hits) || 0); _u += (Number(k.used) || 0); }); return _u > 0 ? Math.round(10 * _h / _u) : 0; })() },` leaving line 46167 untouched. Test: run runReverseIntelligence on a fixture list with valid recent form and assert each rendered row contains `recent <number>/10` where number equals round(10 * sum(checks.hits)/sum(checks.used)), and that no row contains the substring "undefined/10"; also assert audited-path rows (c.audit set) render unchanged.
   - Improvement after the fix: the recent-form support score shown on every Reverse-Intelligence candidate row is the real 0–10 value derived from the same form checks the candidate was built from, instead of a permanent "undefined".

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: PARTLY CORRECT; SUPPORT SCORING NEEDS A DEFINED DENOMINATOR.**

The fresh-scan render reads `c.recentForm.support`, but the object constructed in `apRICollectCandidate` has no `support` field. The template therefore displays the string `undefined` for fresh rows. The submitted code evidence supports the missing-property diagnosis.

### C. My own recommended fix

**Corrected fix:** either remove the `/10` label until a support score is defined, or calculate and store it at construction time. If using checks’ `hits` and `used`, define whether score is a weighted hit rate (`sum(hits)/sum(used)`) or an unweighted average across checks; those are not interchangeable. Clamp to 0–10, define the empty-sample value, and label the result as a support index rather than an empirical probability. Test fresh and audited paths, empty checks, and no `undefined` text.

---

## Issue 53 — NBA threshold row says tier A although its numeric values resemble another tier

### A. Original issue and original fix (as submitted)

1. [Medium] [LIKELY BUG] NBA threshold row is tiered A while its thresholds and sdFT match tier-E siblings - label-value contradiction

- Location: index.html, LEAGUE_EDGE_POINT_THRESHOLDS, nba row line 16731 and usa_nba_cup_2026 row (~16732?): `nba: { ft: 6.0, ..., strong: { ft: 9.5, ... }, tier: "A", sdFT: 17.5 }`
   - Why it's an issue: the tier field contradicts every sibling row. Tier bands across the table are monotone with thresholds and sdFT: A=none, B rows ft 4.5/sdFT 13.0, C rows ft 5.0/sdFT 14.5-15.0, D rows ft 5.5/sdFT 16.0, E rows ft 6.5/sdFT 18.0. The nba and usa_nba_cup_2026 rows carry tier "A" while their ft threshold (6.0) and sdFT (17.5) sit between the E-band values — the only 2 of 442 rows whose tier letter does not match their threshold band. The tier feeds bbRetuneRule (16939-16956): tier "A" selects the `rules[group].A` slot while other high-variance leagues (aba_pre, sdFT 18.0) get "other". Today BB_BACKTEST_RETUNE.rules are all 1.0 so the multiplier is inert, but any future non-neutral A/other split would silently apply the elite-tier multiplier to NBA while its numbers say it behaves like an E-band league (or vice versa: the tier letter is a copy-paste remnant). Status detail: inert today; label-vs-value contradiction proven.
   - Proof: Executed (python sweep over all 442 parsed rows): the only tier/threshold contradictions are nba and usa_nba_cup_2026; tier distribution A:2, B:45, C:147, D:207, E:41; all other rows satisfy tier-band ↔ ft-threshold monotonicity.
   - Damage to the engine: none today; latent misclassification of the two most-used leagues (NBA) the moment backtest-retune rules become non-neutral, and misleading tier display in any panel reading row.tier.
   - Permanent fix: set tier to the band matching the numbers in both rows — with ft 6.0/sdFT 17.5 the consistent band is the E-adjacent class; if NBA is intended to keep tighter thresholds, lower ft/h1/h2/team to the A-band values instead. Decide one: either `tier: "E"` at 16731-16732 or thresholds matching "A". Test: re-run the tier/threshold monotonicity sweep; assert 0 contradictions; assert bbRetuneRule("nba","ft").slot === intended.
   - Improvement after the fix: tier classification is internally consistent, and future retune-rule changes cannot silently misapply an elite-tier multiplier to the NBA rows.

### B. My independent verification and assessment

**Verdict: LIKELY CONFIGURATION INCONSISTENCY; NOT A CONFIRMED RUNTIME BUG. PROPOSED FIX: DO NOT CHANGE THE TIER WITHOUT A POLICY SOURCE.**

The supplied table’s NBA tier label and its numeric threshold/volatility values look inconsistent with the pattern in other rows. The tier is currently inert for the cited retune rules while those rules are neutral. A table-wide numerical pattern is evidence of a possible copy/paste error, not proof that NBA is intended to share a particular tier with other leagues; NBA could intentionally have a special designation.

### C. My own recommended fix

**Corrected fix:** document the tier schema and its thresholds as explicit policy. Compare the NBA and NBA Cup rows with the source/configuration owner’s intended classification before changing either label or numeric values. Add a table validator that flags mismatches but does not auto-correct them. Test all 442 rows and verify the actual retune-rule slot selected for NBA. Until intent is established, record as **needs policy confirmation**.

---

## Issue 54 — Failed `openDb()` promise is cached for the rest of the session

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] IndexedDB blocked-open/error/timeout permanently poisons the durable-store promise for the whole session

- Location: index.html, openDb() lines 69-87: `if (dbP) return dbP;` (70); onerror (85) and onblocked (86) call `fin(null)` WITHOUT clearing dbP; the 7 s timeout (78) likewise; onsuccess only clears dbP inside onversionchange (83). The PWA workspace has an independent copy of the same pattern (~54737 region).
   - Why it's an issue: After any blocked/error/timeout open, every later openDb()/tx() gets the cached null promise for the whole session even though a fresh open would likely succeed - a transient event becomes a permanent outage.
   - Proof: Hand-computed: open fires onblocked (another tab holds an old version) -> fin(null), dbP still set (resolving null) -> all subsequent writes skip IndexedDB until reload.
   - Damage to the engine: Durable history writes silently fall back (or vanish) for the entire session after one transient open failure; user data written in that window never reaches IndexedDB.
   - Permanent fix: Set `dbP = null` in onerror, onblocked and the timeout path before `fin(null)` so the next call retries the open; apply the same reset to the PWA workspace copy for parity. Test: force onerror; assert a subsequent openDb() attempts a fresh open and succeeds; normal open/close flows unchanged.
   - Improvement after the fix: A failed IndexedDB open is retryable instead of poisoning the session.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: MOSTLY CORRECT; HANDLE LATE SUCCESS.**

The main durable-store `openDb()` returns the cached `dbP` whenever it is non-null. Error, blocked and timeout paths resolve the promise with `null` but do not clear the cache. Later calls therefore reuse a failed result even if the underlying temporary condition has cleared. The PWA workspace contains a related open lifecycle.

### C. My own recommended fix

**Corrected fix:** clear the cached promise on error, blocked and timeout only if it is still the promise owned by that attempt. Also handle a late `onsuccess` after timeout: close the late database unless it is accepted as the current handle. Do not clear a newer attempt’s promise from an older callback. Apply the same owner/generation pattern to the PWA database. Test failure then successful retry, blocked open, timeout followed by late success, and concurrent callers sharing one successful attempt.

---

## Issue 55 — Learner database initialization promise survives error/close and falsely reports success

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] Learner DB init promise stays cached after close/open failure - later calls report success while the DB handle is null

- Location: index.html, bbALInit lines 47474-47575: `if (bbALInitPromise) return bbALInitPromise;` (47475); req.onerror (47507-47518) resolves false WITHOUT clearing bbALInitPromise; no onblocked handler, no open timeout; onversionchange (47522) closes the db, sets `bbALDB = null`, dbStatus = "closed", but leaves bbALInitPromise resolved true.
   - Why it's an issue: After an upgrade in another tab (onversionchange) or a first-open error, every later bbALInit() call reports success while bbALDB is null, so writes fall to the fallback queue while callers believe IndexedDB is active; the learner never reopens for the session.
   - Proof: Hand-computed: another tab upgrades the DB -> onversionchange closes here -> bbALInit() returns the cached resolved-true promise -> bbALPutBatch sees bbALDB null -> fallback queue, no error.
   - Damage to the engine: Learner persistence silently degrades for the whole session after a routine multi-tab upgrade, and the reported store status is wrong.
   - Permanent fix: Clear bbALInitPromise in req.onerror and in onversionchange; add an onblocked handler and a bounded open timeout that clear the promise and close late results. Test: trigger onversionchange; assert the next bbALInit() performs a fresh open; force req.onerror and assert the promise is cleared and a retry is possible.
   - Improvement after the fix: The learner recovers from transient DB unavailability instead of staying closed all session.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; ADD GENERATION OWNERSHIP.**

`bbALInit` caches `bbALInitPromise`. The initial error path resolves false without clearing it, and the `onversionchange` handler closes the handle and sets `bbALDB` null without invalidating a previously resolved-true promise. Subsequent initializations can therefore return the cached promise despite there being no usable DB handle.

### C. My own recommended fix

**Corrected fix:** invalidate the promise on open failure, blocked/timeout, and version change; close late handles from timed-out attempts; ensure only the current attempt can populate `bbALDB` or update `dbStatus`. Use a bounded retry and visibly indicate degraded persistence. Test first-open error then retry, cross-tab version change then reopen, blocked open and a late success callback.

---

## Issue 56 — Period-score parsing converts null/blank values to legitimate zeroes

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Coerce-then-validate on period scores fabricates zero-point quarters and halves in three ingestion paths

- Location: index.html, bbStoreIngest `per` lambda line 2428 with bbRegScore presence filter 2298-2332 (`v == null || String(v).trim() === ""` treated as absent; sum check only when `presentPeriods === periods`); bbFirstHalfFromScore lines 595-609: `const p1 = Number(sc.period1), p2 = Number(sc.period2);` then `if (!Number.isInteger(p1) || p1 < 0 || ...) return NaN;` - `Number(null)=0`, `Number("")=0` pass; reach path: extractH2HFromPastedEvents (12365-12421) gates validity only on Number.isFinite of the converted halves while ssSofaNormalizeScore (10497-10513) preserves null/blank period values.
   - Why it's an issue: Explicit `null`/`""` period values are coerced to 0 and accepted as genuine zero-point quarters: `per({period1:null,period2:25,period3:25,period4:50})` -> `[0,25,25,50]` (absent keys correctly stay null), and `bbFirstHalfFromScore({period1:null, period2:30})` -> firstHalf = 30. bbRegScore's sum check cannot fire because not all periods are "present" under its own convention.
   - Proof: Executed (node): the two cases above; a record with period1=null and normaltime = Q2+Q3+Q4 passes ingestion and stores a fabricated zero quarter; the pasted-H2H importer produces a valid-looking H1 from a null second quarter.
   - Damage to the engine: Fabricated zero quarters/halves enter the quarter store, team form and H2H series, deflating period averages and shifting period-market edges whenever a feed leaves a period field null instead of absent.
   - Permanent fix: Guard every period coercion with the engine's own presence test before converting: `raw == null || String(raw).trim() === "" ? null : Number(raw)` in the `per` lambda (2428), and in bbFirstHalfFromScore return NaN when `sc.period1 == null || String(sc.period1).trim() === ""` (and period2 for 4-period leagues) before Number(). Test: `per({period1:null,...})` must store null (not 0); `bbFirstHalfFromScore({period1:null, period2:30})` must return NaN; absent-key and real-zero behaviour unchanged; the source regression assertion at 42192 passes.
   - Improvement after the fix: Missing period scores surface as missing data; fabricated zero periods and halves disappear from every ingestion path.

### B. My independent verification and assessment

**Verdict: CONFIRMED IN THE CITED INGESTION AND HALF-DERIVATION PATHS. PROPOSED FIX: CORRECT WITH STRICT PRESENCE VALIDATION.**

The source converts period fields with `Number(...)` before checking whether the values were present. JavaScript converts both `null` and an empty string to zero, so explicit missing periods can be stored and used as real zero-point periods. `bbFirstHalfFromScore` similarly treats missing fields as zero. This differs from the surrounding period-presence logic that considers null/blank absent.

### C. My own recommended fix

**Corrected fix:** validate raw values before conversion: null, undefined and trimmed-empty string must become missing (`null`/`NaN` according to the API); numeric strings and a genuine numeric zero remain valid. Require the expected period count and reconciliation before deriving a half from periods. Audit all other period-score `map(Number)` paths, including H2H and pasted events. Test null, empty string, absent property, `"0"`, numeric zero, boolean false and valid numeric strings.

---

## Issue 57 — Failed localStorage fallback write removes the previous saved copy

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] A failed localStorage fallback write deletes the previous durable history copy

- Location: index.html, writeBigLs lines 179-183: `try { lsSet(k, c); } catch (_e) { try { origRem.call(ls, k); } catch (_f) {} }` - on lsSet failure (quota) the catch deletes the EXISTING key. Reachability: writeBigIdb (171-178) calls writeBigLs on `!ok`; the bigLsTimer path (167-169) calls it for every BIG key when `!st.idbOk`.
   - Why it's an issue: Quota failure means the NEW value could not be stored; deleting the OLD stored copy destroys the last durable snapshot for no benefit (the failed write already threw; bigMem retains the value in-page only). After reload with an IDB failure, `getBig()` (185-188) reads bigMem first, then ls - the data is gone.
   - Proof: Hand-computed: quota exceeded -> lsSet throws -> origRem removes the old snapshot -> reload with IDB unavailable -> ls read misses -> history lost.
   - Damage to the engine: The safety fallback designed to survive IndexedDB failure itself destroys the last durable copy exactly when storage is failing.
   - Permanent fix: Never delete on a failed replacement: replace the catch body with `st.error = "ls_write_failed";` (record the failure, keep the old value). Test: force lsSet to throw; assert the previous localStorage snapshot is still readable after the failed write; normal writes unchanged.
   - Improvement after the fix: The localStorage fallback preserves the newest successful durable copy under quota pressure instead of erasing it.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`writeBigLs` calls the storage setter; if it fails, its catch invokes the original `removeItem` on the same key. A quota/security failure therefore deletes the previous saved snapshot even though the replacement was not stored. The in-memory value is not durable across reload.

### C. My own recommended fix

**Corrected fix:** never delete the old key as a response to a failed replacement. Preserve it, record a write-failure diagnostic and let the caller know the fallback did not commit. Test a successful old snapshot followed by a forced setter failure and reload-style read; the original snapshot must remain.

---

## Issue 58 — BIG-store flush does not await queued writes but save paths report IndexedDB persistence

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] History savers report "IndexedDB" persistence before the queued write commits, and the exported flush() never flushes the BIG stores

- Location: index.html, four sites sharing one root cause (`setBig`+`idbOk` used as a commit receipt): exported flush line 487 `flush: function () { return Promise.all([flushDirty(), flushLedger()]); }` - no `writeBigIdb()` for BB_TEAM_RESULTS_V1/BB_QX_STORE_V1; histStoreWriteRaw 50813-50819 does `setBig(...)` (which only schedules a 1200 ms delayed write via scheduleBigWrites 162-169), then `await window.bbDurable.flush()` and returns "IndexedDB" unconditionally; bbQxStoreSave 5205-5216 (`durableOk = window.bbDurable.setBig(...)`, `durableReady = ds.idbOk`, early return with `backend = "IndexedDB"; persisted = true;`); bbStoreSave 2278-2284 (identical pattern).
   - Why it's an issue: "persisted = true" is reported with zero transactions awaited. Mitigations exist (visibilitychange/pagehide handlers flush BIG keys at 482-483; hydrate drains bigPending through mergeStores at 224-231; setBig stores the value in bigMem synchronously so in-session reads never miss), so the loss window is a crash/kill within ~1.2 s of the write or an abnormal exit before pagehide - but the reported status is still a lie, and the honest string ("IndexedDB pending - localStorage", 5218) exists in the fallback path proving the authors knew queued is not committed.
   - Proof: Hand-computed: bbQxStoreSave -> setBig queues (true) + idbOk true -> early return persisted=true -> crash at t+0.5 s -> nothing written to IndexedDB, report said it was.
   - Damage to the engine: Recent history writes can be lost on crash/kill while the UI and logs claim IndexedDB persistence; users trust a durability that does not yet exist.
   - Permanent fix: One decided change: make flush() drain the BIG stores (`Promise.all([flushDirty(), flushLedger(), writeBigIdb("BB_TEAM_RESULTS_V1"), writeBigIdb("BB_QX_STORE_V1")])`), and in histStoreWriteRaw/bbQxStoreSave/bbStoreSave only set `backend = "IndexedDB"; persisted = true;` after a real `writeBigIdb` completion; keep the existing localStorage fallback path for the queued state. Test: call histStoreWriteRaw then flush() and assert the IndexedDB records exist before flush resolves; kill the page immediately after a save without pagehide and confirm the localStorage fallback copy exists.
   - Improvement after the fix: Persistence claims are backed by committed writes; the crash window shrinks to the localStorage fallback.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT DIRECTION, NEEDS COMMIT-STATUS SEMANTICS.**

`setBig` schedules a delayed BIG-store write. The exported `flush()` covers dirty and learner-ledger queues but not the named BIG stores. The cited history/QX savers can interpret a successful enqueue or `idbOk` state as a completed persistence operation even though the BIG write has not committed. A crash in the queue window can lose the newest copy.

### C. My own recommended fix

**Corrected fix:** make `flush()` await every pending BIG-store write and resolve only after its IndexedDB transaction commits or a defined fallback has committed. The saver should report `IndexedDB committed`, `localStorage fallback committed`, `pending` or `failed` accurately; do not set `persisted = true` merely because `setBig` accepted an in-memory value. Test flush immediately after save, transaction abort, page close before flush, and fallback durability.

---

## Issue 59 — Concurrent tabs overwrite full BIG-store history snapshots

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] Concurrent tabs last-write-wins full history snapshots into IndexedDB, silently dropping the loser's games

- Location: index.html, writeBigIdb lines 171-178: a single full-key `put({ v: v, t: now() }, k)` - no read, no merge. Two tabs holding different snapshots of BB_TEAM_RESULTS_V1/BB_QX_STORE_V1 race; the loser's games silently vanish from durable history. Contrast: hydrate() DOES merge (`mergeStores([parse(big[k]), parse(lsGet(k)), parse(bigPending[k])])`, line 225), proving merge-on-write was the intended pattern.
   - Why it's an issue: The `storage` event listener only sees localStorage writes, not another tab's IndexedDB writes, so nothing reconciles the two snapshots; last write wins and erases the other tab's accumulated games.
   - Proof: Hand-computed: tab A ingests game X, tab B ingests game Y; B's put lands last -> durable store contains B's snapshot only; game X is gone from durable history after reload.
   - Damage to the engine: Multi-tab sessions (common when cross-checking fixtures) permanently lose history records; learning data silently shrinks.
   - Permanent fix: Inside writeBigIdb do get + mergeStores + put in ONE readwrite transaction (IndexedDB transaction semantics keep the get->put atomic against the other tab's transaction); mergeStores' existing union-by-ID behaviour is correct for append-mostly games. Test: simulate two writers with disjoint game sets; assert the final store contains both; a same-ID conflict resolves to the newer `t`.
   - Improvement after the fix: Concurrent tabs merge their history instead of erasing each other.

### B. My independent verification and assessment

**Verdict: CONFIRMED LOST-UPDATE RISK. PROPOSED FIX: NEEDS DELETION/TOMBSTONE HANDLING.**

The BIG-store writer persists a full snapshot using `put` without first merging the current durable value. Two tabs can each hold different additions; the last committed snapshot can replace the other tab’s records. The read/hydration path already merges several copies, but that does not serialize concurrent writes.

### C. My own recommended fix

**Corrected fix:** perform read/merge/write inside one IndexedDB readwrite transaction and use the store’s stable record identity. Include deletion tombstones or revision vectors so a simple union does not resurrect intentionally deleted/expired rows. Test concurrent disjoint additions, same-ID updates, explicit deletion, transaction abort and cross-tab writes.

---

## Issue 60 — Signal model may fall back to all-time learning when an historical cutoff cannot be resolved

### A. Original issue and original fix (as submitted)

1. [Medium] [LIKELY BUG] Signal model parameters fail open to the all-time fit when no prediction cutoff resolves

- Location: index.html, lines 737-745: `if (Number.isFinite(_cutoffMs)) learned = bbSignalLearnedAt(_cutoffMs); else if (_replay) learned = {};` - with no cutoff and no replay, the latest all-time fit (`bbSignalLearned()`) is kept. `bbResolvePredictionCutoffMs` (35262-35277) returns null only when neither `resolvePredictionAsOf`/context nor fixture meta yields a parseable time (all 9 meta fields checked).
   - Why it's an issue: For a genuinely future event the latest fit is exactly what `bbSignalLearnedAt(eventTime)` would select (no settled outcome can postdate a future event), so the live path does not leak; but a historical prediction whose event time is absent from context AND all meta fields is evaluated with the latest all-time fit - a leak path for replay/historical evaluation that depends on missing data.
   - Proof: Hand-computed code path: replay record with no parseable event time -> `_cutoffMs` NaN -> `_replay` false -> latest all-time fit applied to a historical prediction - parameters learned from results after that prediction influence its evaluation.
   - Damage to the engine: Historical evaluations of records with missing event times are biased by later-learned parameters; the live path is unaffected.
   - Permanent fix: Fail closed when no cutoff resolves: `learned = Number.isFinite(_cutoffMs) ? bbSignalLearnedAt(_cutoffMs) : {};` - this cannot regress the live path (identical selection when a cutoff exists). Test: run the signal path with an unresolvable cutoff in replay mode and assert an empty (all-time-free) parameter set is used; run with a normal future fixture and assert identical parameters to before the change.
   - Improvement after the fix: No prediction is ever evaluated with parameters that require future information to select.

### B. My independent verification and assessment

**Verdict: CONDITIONAL / LIKELY REPLAY-LEAK PATH. PROPOSED FIX: TOO BROAD IF APPLIED TO ALL LIVE CALLS.**

When a cutoff is available, the signal path uses learned parameters as of that cutoff. If the cutoff is absent, the code only clears learned parameters when `_replay` is truthy; otherwise the most recent all-time fit can remain in use. This can leak future-trained parameters into a historical evaluation whose replay flag and timestamps are both missing. It does not establish a leak for normal future live fixtures.

### C. My own recommended fix

**Corrected fix:** historical/replay evaluations with an unresolved prediction timestamp must fail closed or use an empty learned parameter set and record an integrity warning. Keep the normal live path’s latest fit when the fixture is genuinely future-dated and the as-of resolver has not been requested. Better still, make evaluation mode explicit rather than inferring it from missing timestamps. Test live future fixture, historical fixture with cutoff, replay with missing cutoff, and ordinary run with no replay context.

---

## Issue 61 — Learner imports report completion before batch writes commit

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] Imports and restores announce completion before the batch writes commit

- Location: index.html, bbALMergeIncoming 49733-49744: synchronous; calls `sv(inc)` (= bbALPutBatch/bbALSaveBatch) without returning/awaiting its promise - the result is discarded in both the new-batch and merged branches; bbALImportFile 49761-49775: the stream callback calls it without awaiting a save, then `alert(bbALAfterMerge(...))` fires after parsing ends; full-backup restore 435-441 invokes `window.bbALImportFile({ files: [blob], value: "" })` without await and returns an already-resolved promise.
   - Why it's an issue: Completion is announced (alert/reload) while IndexedDB writes are still in flight. The multi-file path polls ID-presence-in-memory and runs `drainMainLedger(120000)` (which compares COUNTS, not IDs) before reload - so the final reload can still beat the last commit.
   - Proof: Hand-computed: import 200 batches; parse ends -> alert fires; the last bbALPutBatch transaction commits 50 ms later; a reload triggered by the user at alert time loses the tail batches from IndexedDB (memory copy dies with the page).
   - Damage to the engine: Imported calibration/training data can be silently lost on the reload the import itself advises, leaving a partial ledger with no error.
   - Permanent fix: Make bbALMergeIncoming async and await every `sv()`; in bbALImportFile await the merge before the completion alert; assign the import promise to `p` in the full-backup restore and return it so the reload waits. The signature change is contained (grep-verified: the only call sites are inside bbALImportFile's awaited callback). Test: import a large backup and assert the completion alert fires only after all batch writes resolve; simulate a slow IDB write and confirm the reload waits.
   - Improvement after the fix: Import completion means durable completion.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, WITH ALL CALLERS MADE ASYNC-AWARE.**

`bbALMergeIncoming` invokes the batch-save function but does not return/await the returned promise. The stream importer can consequently display completion while IndexedDB writes are still pending. The full-backup restore path also calls the importer without awaiting its completion. A user-triggered reload at the success alert can interrupt the outstanding writes.

### C. My own recommended fix

**Corrected fix:** make merge/import/restore propagate one promise that settles only after every batch write has committed or a durable fallback is confirmed. Await it before success alerts or reload. Do not use in-memory batch counts as a substitute for transaction completion. Test a delayed final transaction, a mid-import failure, duplicate batch IDs and a complete restore followed immediately by reload.

---

## Issue 62 — Concurrent margin-gate jobs can pass the busy check and reacquire the same heavy lock

### A. Original issue and original fix (as submitted)

1. [Medium] [PERFORMANCE RISK] Concurrent margin-gate runs bypass the busy guard across async init, and the heavy lock provides no same-name mutual exclusion

- Location: index.html, lines 49417-49423: busy check -> `await bbALInit()` -> `await bbDurable.ready()` -> `bbHeavy.acquire("al-margin")` -> `bbALMarginBusy = true` - the check-then-act gap spans two awaits. bbHeavy (line 9): `acquire: function (name) { ... if (owner && owner !== name && t - at < 120000) return false; owner = name; ... }` - a second acquire by the SAME name always succeeds. Bonus defect: in the acquire-failure branch (49421) `bbALMarginBusy = false;` clears a flag that was never set true.
   - Why it's an issue: Two callers released from init together both acquire, both run the full lab, both save `g_bbAL.marginGateLab`, and either finally clears the shared bbALMarginBusy while the other still runs.
   - Proof: Hand-computed: timer path (bbALScheduleMarginGateLab 49483) and a manual invocation both pass the busy check, await init, then both acquire (same name -> always allowed) -> duplicate full lab runs and a prematurely cleared busy flag.
   - Damage to the engine: Duplicate expensive lab runs (main-thread blocking, doubled compute), last-writer-wins on the saved lab, and inconsistent busy-state reporting.
   - Permanent fix: Re-check `bbALMarginBusy` synchronously with the acquire after all awaits (single check-then-set with no await between), and remove the stray `bbALMarginBusy = false;` from the acquire-failure branch. Test: invoke the margin gate twice concurrently during a slow init; assert exactly one full lab run and one busy flag lifecycle.
   - Improvement after the fix: The margin-gate lab runs exclusively; its busy state is truthful.

### B. My independent verification and assessment

**Verdict: CONFIRMED RACE. PROPOSED FIX: NEEDS A REAL MUTEX/OWNER TOKEN.**

The function checks `bbALMarginBusy`, awaits initialization/readiness and then sets the flag. Two callers can both pass the first check before either sets it. The heavy lock also rejects a different owner name but accepts a second acquire under the same owner name. Concurrent jobs can therefore execute the same expensive analysis and race to save the result.

### C. My own recommended fix

**Corrected fix:** make lock acquisition atomic and owner-specific. Re-check after awaits, but do not rely only on a boolean because two callers can still interleave around other async boundaries. Use a promise mutex or unique owner token and release only the caller’s token. Remove the `bbALMarginBusy = false` assignment from a failed-acquire branch if that invocation never acquired ownership. Test manual plus scheduled starts during a delayed init and ensure exactly one job enters the critical section.

---

## Issue 63 — OMEGA KV checkpoints lack reliable cross-backend write/read fallback

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] OMEGA KV checkpoint writes have no cross-backend fallback, callers ignore the failure, and the read side never consults the recovery copy once IndexedDB opens

- Location: index.html, kvOpen/kvSet/kvGet lines 50768-50769: kvOpen caches `kvReady` permanently (an error/blocked open caches null forever; onblocked resolving null converts "temporarily blocked" into "permanently fallback"); kvSet no-db path swallows localStorage failure (`catch (_e) {} return;`) and the IDB path resolves false on tx error WITHOUT attempting the localStorage fallback (`tx.onerror = () => res(false); catch -> res(false)`); kvGet with an open database returns null on IDB miss/error and never reads the `BB_OMEGA_KV_<key>` fallback copy. Every caller (`await kvSet(...)` at 50961, 50972, 50978, 51352, 51353, 51356, 51771 - grep-verified) inspects nothing.
   - Why it's an issue: One KV design gap with three failure halves: writes can silently fail with no fallback attempted, callers ignore the returned false, and a checkpoint saved during an outage (via the !db fallback branch) becomes permanently invisible once the DB later opens.
   - Proof: Hand-computed: IDB open, tx fails -> kvSet resolves false, no localStorage write -> caller continues; checkpoint lost. Reverse: DB closed at write time -> localStorage copy written; DB opens later -> kvGet returns null on the IDB miss and never reads that copy.
   - Damage to the engine: `verifiedHistoricalRecoveryV3` and `memtab` backtest checkpoints can be silently lost or orphaned; long recovery jobs restart from zero after reload.
   - Permanent fix: Replace kvSet with: try IDB first, fall back to localStorage on ANY IDB failure, return true only when a backend retained the value; replace kvGet to consult the localStorage fallback on IDB miss/error and migrate it to IDB on MISS only (never overwrite a newer IDB record; keep the fallback copy until the migration write commits); make the runLab checkpoint caller honour the boolean (log + count failures). Test: force a tx error and assert the localStorage fallback is written and kvSet returns true; save during a closed DB, open the DB, and assert kvGet recovers and migrates the fallback copy; a newer IDB record must never be overwritten by the fallback.
   - Improvement after the fix: OMEGA checkpoints survive backend transitions in both directions and failures are observable.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT CONCEPT, NEEDS VERSION/COMMIT RULES.**

The KV writer can return false when IndexedDB fails without attempting localStorage fallback; the no-DB localStorage branch swallows its own failure; callers do not inspect the result. When IndexedDB is open but a key is absent, the reader does not necessarily consult a localStorage copy written during an earlier outage. The open promise also retains a failed/blocked result. This creates both lost checkpoints and orphaned fallback copies.

### C. My own recommended fix

**Corrected fix:** make open retryable; on write failure, attempt the fallback and return a truthful committed/degraded status; on IDB miss/error, inspect fallback and migrate only after checking that no newer IDB value exists. Keep the fallback until the migration transaction commits. Callers must log/count failed saves and pause or mark the run degraded rather than silently continuing as if checkpointed. Test IDB write failure, no-DB write, later DB recovery, newer-IDB-versus-older-fallback conflict and localStorage quota failure.

---

## Issue 64 — Missing tracker snapshots are cached as empty packs at the current revision

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] Missing tracker snapshot dates are cached as empty packs stamped with the current manifest revision and never re-fetched

- Location: index.html, bbTk3LoadMissingSnapshots line 26461: `b.forEach((d) => { packs[d] = data.snaps[d] || {}; cacheRec.days[d] = { rev: m.snaps[d].rev, text: JSON.stringify(packs[d]) }; cacheDirty = true; });` - a date omitted from `data.snaps` is cached as `{}` stamped with the CURRENT manifest revision; the cache-check at 26450-26453 accepts any entry whose `rev === m.snaps[d].rev` with string text, so the poisoned pack is served on every subsequent run.
   - Why it's an issue: The guard `if (!res.ok || !data || !data.snaps) break;` only protects a fully missing snaps object; a partial `{snaps:{otherDay:...}}` response poisons every other requested date until the server bumps the revision.
   - Proof: Hand-computed: request days [d1,d2]; server returns snaps:{d1:...} only -> packs[d2] = {} cached with d2's current rev -> every later run serves the empty pack for d2 without refetching.
   - Damage to the engine: Snapshot evidence (audit/replay context attached to restored picks) is permanently missing for the affected dates while appearing present in the cache.
   - Permanent fix: Cache only dates explicitly present in the response: inside the forEach use `if (!Object.prototype.hasOwnProperty.call(data.snaps, d)) return;` and skip non-object packs. Test: stub a partial snaps response; assert the missing date is NOT cached and is retried on the next run; present dates cache as before.
   - Improvement after the fix: Missing snapshots are re-fetched instead of being cached as empty.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, WITH RESPONSE VALIDATION.**

The fetch loop substitutes `{}` when a requested snapshot date is omitted from the response and records it with the manifest’s current revision. The subsequent cache check considers that entry fresh and never asks for it again. A partial server response can thus poison otherwise retryable snapshot dates.

### C. My own recommended fix

**Corrected fix:** cache only requested dates explicitly present in the response and only when the payload has the expected object/schema shape. Do not mark omitted dates complete. Validate the entire response before committing cache mutations, or commit only individually validated dates. Test omitted date, null date, malformed object, valid empty snapshot (if allowed by schema), and retry after the manifest revision is unchanged.

---

## Issue 65 — Storage cleanup removes OMEGA KV fallback checkpoints

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] The storage-freedom cleanup deletes OMEGA KV fallback checkpoints - the only copy when IndexedDB is unavailable

- Location: index.html, bbFreeStorage line 2246: `keys.forEach(function (k) { if (k && (k.indexOf("BB_OMEGA_KV_") === 0 || k === "engineVolCache_v1" || k.indexOf("snapshot_") === 0)) { try { localStorage.removeItem(k); } ... } });` vs the durable wrapper's SKIP_PREFIX at line 53 ` ["BB_OMEGA_KV_", "snapshot_", "BB_DUR_"]` - the durable layer deliberately excludes the prefix from mirroring, and kvSet's !db fallback (50769) uses exactly that prefix, including `BB_OMEGA_KV_verifiedHistoricalRecoveryV3` and `BB_OMEGA_KV_memtab`.
   - Why it's an issue: When the KV DB is unavailable, the localStorage fallback copy is the ONLY copy - and cleanup destroys it. Reachability: bbStoreSave calls `bbFreeStorage({ skipTeamStore: true })` on quota-failure retries (2287) and the automatic storage steward invokes it under pressure (51672-51675) - quota pressure is exactly when checkpoints matter most.
   - Proof: Hand-computed: KV DB closed -> checkpoint written to localStorage -> storage pressure -> bbFreeStorage removes BB_OMEGA_KV_* -> recovery checkpoint gone.
   - Damage to the engine: Long recovery/backtest progress is destroyed under storage pressure; the checkpoint system's own durability design is defeated by the cleanup pass.
   - Permanent fix: Remove `BB_OMEGA_KV_` from the deletion condition at 2246 (the prefix keys are checkpoints, not reclaimable cache; the durable wrapper already treats the prefix as protected). Test: seed a BB_OMEGA_KV_ checkpoint, run bbFreeStorage, assert the key survives; reclaimable keys are still removed.
   - Improvement after the fix: Storage cleanup can no longer destroy the KV fallback checkpoints.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`bbFreeStorage` includes the `BB_OMEGA_KV_` prefix in its removal condition, while the durable storage wrapper deliberately excludes that prefix from ordinary mirroring and the KV layer uses those keys as fallback checkpoints when IndexedDB is unavailable. Under quota pressure the cleanup path can therefore delete the only available checkpoint copy.

### C. My own recommended fix

**Corrected fix:** protect recovery/checkpoint namespaces from generic cache cleanup. Remove `BB_OMEGA_KV_` from the reclaimable-key condition and classify data by durability/eviction policy, not just key prefix. Test that OMEGA checkpoints survive cleanup while known disposable caches are still removed.

---

## Issue 66 — SofaScore pasted events enter the shared store before league/gender validation

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] SofaScore paste ingestion writes records into the shared history store BEFORE league/gender validation runs

- Location: index.html, lines 12103-12104: `let events = ssExtractPastedEvents(parsed); try { bbStoreIngest(events, "paste " + side); } catch (_bbSI) {}` - ingestion precedes `ssFilterEventsToSelectedLeague` (12118) and the gender/competition checks (12135+); the empty catch hides any ingestion failure; the later re-assignment `events = applied.events` (12110) shows the pre-validation array can even be the WRONG array (search-paste path).
   - Why it's an issue: A rejected paste still mutates the shared history store. Mitigation found on verification: ingested records carry their own competition id (`ut`, 2432) and consumers filter by the active namespace (`__bbQxActiveNamespace`, 2460) or league/season on read, so foreign records are mostly inert - the residual risks are unfiltered consumers, store bloat, and the integrity violation of rejected data being silently written.
   - Proof: Hand-computed: paste a women's-competition result set while a men's league is selected -> records ingested -> validation rejects the paste for the UI, but the store now holds the foreign records.
   - Damage to the engine: Rejected pastes silently write data into shared history; over time rejected-competition records bloat the store and any consumer that does not filter by namespace sees contaminated rows.
   - Permanent fix: Move `bbStoreIngest` after all validation and ingest only the accepted array: apply ssFilterEventsToSelectedLeague and the gender/competition checks first, then `bbStoreIngest(applied.events, "paste " + side)`; remove the empty catch (let failures surface). Test: paste a mismatched-competition result set and assert the store is unchanged; a matching paste must ingest exactly the accepted records.
   - Improvement after the fix: Only validated records reach the shared store, and ingestion failures are visible.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, BUT KEEP ACCEPTED/REJECTED COUNTS.**

The paste path calls `bbStoreIngest(events, ...)` before selected-league filtering and competition/gender validation. A later filtered/reassigned event list does not undo that earlier write. An empty catch also hides ingestion errors. Namespace and competition filtering reduce downstream contamination, but they do not make pre-validation ingestion correct; rejected events still consume storage and may reach less-restricted readers.

### C. My own recommended fix

**Corrected fix:** parse, normalize, validate competition/gender and selected-league scope, then ingest only `applied.events`. Surface ingestion failures or return an explicit degraded result; do not swallow them. Preserve an audit count of rejected rows without persisting them as canonical history. Test mismatched gender, wrong competition ID, mixed-validity paste and valid matching paste.

---

## Issue 67 — Later duplicate `applyTunerProposalFromUI` treats failure objects as success

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] The later duplicate applyTunerProposalFromUI definition treats failure objects as success

- Location: index.html, first definition lines 13773-13798 (correct): `const result = applyTunerProposal(league); if (!result.ok) { engineDebug(...); alert("Apply failed: " + result.reason); return; }` vs the overriding duplicate lines 13868-13881: `if (applyTunerProposal(league)) { if (typeof renderConfigsPanel === "function") renderConfigsPanel(); }` - `applyTunerProposal` returns `{ok:true,...}` OR `{ok:false,reason}` (13725-13727, 13645-13650); both are truthy, so failure renders as success and the error path is dead; the override also drops the `getStoredTunerProposalRaw` guard.
   - Why it's an issue: Classic duplicate-definition override (later wins): the surviving handler loses the error contract of the earlier one, so a failed parameter promotion silently looks applied.
   - Proof: Hand-computed: proposal with a failing precondition -> applyTunerProposal returns {ok:false,...} -> truthy -> renderConfigsPanel() runs and the user sees the panel as if applied.
   - Damage to the engine: Failed parameter promotions are invisible; the configs panel state and the actual parameter state diverge while the user believes the apply succeeded.
   - Permanent fix: Delete the later duplicate (13868-13881) so the earlier result-inspecting handler (13773-13798) is the only definition. Test: force a failing proposal; assert the "Apply failed" alert fires and no re-render masks the failure; a valid proposal must apply and render as before.
   - Improvement after the fix: One handler with the original error contract; failed applies are reported as failures.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The earlier handler checks `result.ok` and surfaces an error. A later duplicate definition overrides it and tests the truthiness of `applyTunerProposal(...)`. The function returns an object on both success and failure; even `{ ok: false }` is truthy. The later handler therefore takes its success/render branch after a failed application and omits the prior proposal-state guard.

### C. My own recommended fix

**Corrected fix:** retain a single exported handler with explicit `result.ok` handling and the stored-proposal/staleness guard. Remove the overriding definition or make it delegate to the canonical handler. Test a stale proposal, invalid parameter, storage failure and successful application; failures must not be reported as success.

---

## Issue 68 — Retrospective analysis always exits through the defined learner-scheduler stub

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] runRetrospectiveAnalysis always exits through the always-defined disabled-learner stub - the entire retrospective scoring path never executes

- Location: index.html, line 16155-16156: `async function runRetrospectiveAnalysis(pick) { if (typeof bbLrScheduleRefresh === "function") { bbLrScheduleRefresh(); return; }` and lines 20100-20103: `function bbLrScheduleRefresh() { ... clearTimeout ...; g_bbLrTimer = null; return null; }` - the disabled-learner stub is ALWAYS defined, so the typeof guard is always true and the function returns before reading `pick.snapshot`.
   - Why it's an issue: The stub's existence defeats the guard. Reachability: live callers at 29918 and 30902 (`await runRetrospectiveAnalysis(...)`) - settlement-time paths. The entire retrospective body (including its `updateCandidateScore` caller) never executes.
   - Proof: Hand-computed: settle any pick -> runRetrospectiveAnalysis -> typeof check true -> stub called -> return; no snapshot processing, no candidate score update.
   - Damage to the engine: A whole scoring path is silently skipped on every settlement while appearing wired in; candidate scores never receive retrospective updates, weakening the tuner's evidence.
   - Permanent fix: Await the scheduler result and continue when the learner is disabled: replace the early return with `if (typeof bbLrScheduleRefresh === "function") { await bbLrScheduleRefresh(); }` (the stub returns null, so `await` proceeds immediately) and let the function body run. Test: settle a pick with the learner stub present; assert the retrospective body executes and updateCandidateScore is reached; with the full learner active, assert the scheduler path is used and the body still completes.
   - Improvement after the fix: Retrospective analysis actually runs at settlement time regardless of learner mode.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE.**

`runRetrospectiveAnalysis` returns whenever `bbLrScheduleRefresh` is a function. The disabled-learner stub is always defined, so the body that reads the pick snapshot and updates candidate scores is bypassed even when the stub simply returns null. Settlement callers reach this function.

### C. My own recommended fix

**Corrected fix:** invoke/schedule the refresh without returning from retrospective analysis. Await the scheduler if it returns a promise, then execute the retrospective body. Ensure the disabled stub remains a harmless no-op and that an active scheduler does not create a duplicate body execution. Test with the stub, active learner and scheduler rejection.

---

## Issue 69 — `withRaidTimeout` releases the save hold while timed-out work continues mutating shared state

### A. Original issue and original fix (as submitted)

1. [Medium] [DESIGN FLAW] withRaidTimeout lets the timed-out operation keep mutating shared state after the save hold is released

- Location: index.html, lines 21588-21595: the wrapper races a timer against the promise and never aborts the underlying work - on timeout `fn()` keeps running; lines 21663-21671: runStage catches the rejection, logs, and proceeds; the finally at 21698-21701 releases `g_bbRdSaveHold` while timed-out stages (e.g. refreshTrackedPickResults, which settles picks and writes tracker state) may still be in flight - a late settlement can land after the save hold is gone and after later stages (archive sweep) have run.
   - Why it's an issue: The timeout is cosmetic for the operation itself: shared state keeps mutating outside the stage's lifecycle window, producing inconsistent buckets/queues.
   - Proof: Hand-computed: refreshTrackedPickResults exceeds its budget -> runStage logs a timeout -> hold released -> the still-running settlement writes tracker state mid-archive-sweep.
   - Damage to the engine: Stage-ordered invariants (save hold, archive ordering) break under slow stages; settlement writes can interleave with sweeps.
   - Permanent fix: Give the wrapper an AbortController + post-await generation checks before every shared-state write inside the wrapped stages, and release `g_bbRdSaveHold` only after the stage settles or its cancellation is acknowledged. Test: force a stage timeout during a slow settlement; assert the late write is suppressed by the generation check and the hold is released only after acknowledgement.
   - Improvement after the fix: Timed-out stages can no longer mutate shared state outside the stage lifecycle.

### B. My independent verification and assessment

**Verdict: CONFIRMED DESIGN/RACE RISK. PROPOSED FIX: INCOMPLETE IF IT ONLY ADDS AN ABORT CONTROLLER.**

The timeout wrapper races a timer against the operation but does not cancel or await the underlying promise. The stage runner can log a timeout and continue; the surrounding `finally` can release the save hold while the original task is still running. Stages that settle picks or mutate tracker state can therefore write after the stage sequence has advanced.

### C. My own recommended fix

**Corrected fix:** make wrapped stages cooperatively cancellable and insert generation/abort checks immediately before every shared-state mutation and durable write. A generic AbortController does not stop a function that ignores its signal. Do not release a lock/hold until cancellation has been acknowledged or the task has settled; if a hard wall-clock return is required, fence the old task with a generation token so its late commits are rejected. Test a deliberately delayed settlement with timeout and verify no late write lands after a newer stage.

---

## Issue 70 — Second-half input series are cleared before reading and manual validity is hard-coded false

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] The second-half projection clears the manual input series before reading them, and the manual validity flags are hard-coded false

- Location: index.html, lines 37465-37469: `bbClearSecondHalfInputSeries();` runs BEFORE `bbReadH2InputSeries("a2HScored")` etc., so the reads always get ""; line 37470 hard-codes `var manualAValid = false, manualBValid = false;`, so the manual branch at 37499-37500 can never execute.
   - Why it's an issue: The manual second-half input route is dead (flags never true) and destructive (user-entered series are erased on every calculation run).
   - Proof: Hand-computed: enter H2 series for both sides, run the projection -> fields emptied, manual flags false -> result `team_ids_unresolved` when ids are missing; the manual branch is unreachable.
   - Damage to the engine: Users cannot supply manual second-half data at all, and their input is silently destroyed by the very function meant to consume it.
   - Permanent fix: Read and validate the series FIRST, derive `manualAValid/manualBValid` from the validated series, and clear the inputs only on an explicit reset action (not inside the projection). Test: enter valid series, run the projection, and assert the manual branch executes with the entered values and the inputs are not wiped; the reset control must still clear them.
   - Improvement after the fix: Manual second-half input is a functioning route and survives calculation runs.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The projection path calls `bbClearSecondHalfInputSeries()` before reading the inputs. It then hard-codes both manual validity flags to false, making the manual-input branch unreachable. This both destroys the user’s data and prevents the route from consuming it.

### C. My own recommended fix

**Corrected fix:** read and validate both manual series first, set their validity from the validated data and keep them intact during calculation. Clear only in an explicit reset/clear action. Test valid A/B series, one-sided incomplete data, invalid values, no IDs, repeated calculation and explicit reset.

---

## Issue 71 — OMEGA lab rows omit `cap` required by walk-forward prior-play filtering

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] OMEGA lab rows lack the `cap` field, so the walk-forward prior-play set is always empty and the lab evaluates without its trap context

- Location: index.html, labRows() lines 51080-51083: the row object has `b, m, mk, t, line, p0, thr, actual, played, baseRes, odds, teamA, teamB, roleA, league, competitionId` - enumerated, NO `cap`; consumer line 51335: `while (j < PR.length && PR[j].settledAt < rows[i].cap) { W.add(PR[j]); j++; }` - `rows[i].cap` is undefined -> every comparison false -> `W` never receives a play -> `W.best(...)`/`W.streak(...)` are always null/empty for all rows.
   - Why it's an issue: The lab's trap-suppression and prior-play analysis runs without any prior-play context, so its tuning conclusions do not represent the sequential policy the live engine follows.
   - Proof: Hand-computed: every row's cap undefined -> the while condition never true -> W empty -> all prior-play features null for every row.
   - Damage to the engine: Lab-derived parameters are tuned against an idealised (trap-free) history, so promoted configurations behave differently live where prior plays suppress picks.
   - Permanent fix: Add `cap: Number(b.capturedAtMs)` to the row object in labRows() (the source filter already guarantees `fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs`). Test: run the lab and assert W receives prior plays for rows with settled history before their cap; prior-play features are non-null and the promoted config reflects the sequential policy.
   - Improvement after the fix: The walk-forward lab evaluates rows with their real prior-play context.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IF `capturedAtMs` IS THE ROW’S PREDICTION CAPTURE TIME.**

`labRows()` emits rows without a `cap` property, while the walk-forward loop compares each prior record’s `settledAt` with `rows[i].cap`. With `cap` undefined, the comparison is false and the prior-play set remains empty. The source filter already refers to `capturedAtMs`, which is the plausible field to propagate.

### C. My own recommended fix

**Corrected fix:** include a finite capture-time field under the exact name the walk-forward loop consumes, but verify that it is the historical prediction’s capture time, not an event time or settlement time. Reject/report rows without it. Test sequential prior-play inclusion, same-time ordering and no future-settlement leakage.

---

## Issue 72 — Aggregate-cache signature can miss same-length edits to stored content

### A. Original issue and original fix (as submitted)

1. [Medium] [PERFORMANCE RISK] Aggregate cache signatures miss in-place content changes, serving stale facts and a stale P10 index

- Location: index.html, line 51111: `key = raw.length + ":" + raw.slice(-40) + "|Q:" + ... + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;` and 51114: `if (FB && !force && FB.key === key) { FB.checkedAt = Date.now(); return FB; }` - a same-length mid-file score edit (99->98) with unchanged tail/counts/latest timestamps produces an identical key. Same for `stateSignature` (54435-5441: batches.length/latestCapture/latestSettle/lastTrainingAt only).
   - Why it's an issue: Provider score corrections re-ingest with the same digit counts and shape, so the cache key is unchanged and the stale aggregate is served indefinitely (the 5 s TTL re-check compares the same key).
   - Proof: Hand-computed: ledger row score 99 -> 98, same length, same tail 40 chars, same counts -> identical key -> cached FB returned on every load until reload.
   - Damage to the engine: Corrected scores never reach the OMEGA facts cache or the P10 index without a reload; downstream projections use the pre-correction values.
   - Permanent fix: Compute a cyrb53 hash over the full canonical content for the signature, keeping the existing 5 s throttle, and cache the hash per store revision so the full stringify does not run on every post-TTL load. Test: edit a mid-file score without changing length/tail; assert the signature changes and the cache refreshes; assert the 5 s throttle still suppresses redundant work.
   - Improvement after the fix: Score corrections invalidate the aggregates; stale cache serving on same-shape edits is gone.

### B. My independent verification and assessment

**Verdict: CONFIRMED CACHE-INVALIDATION WEAKNESS. PROPOSED FIX: CORRECT WITH REVISION-AWARE HASHING.**

The aggregate signature uses length, a tail slice and limited ledger counts/latest timestamps. An in-place score correction in the middle of the serialized content can leave all those components unchanged, causing the cached aggregate to be reused. The P10/state signature similarly relies on coarse counts/timestamps.

### C. My own recommended fix

**Corrected fix:** include a deterministic hash of canonical content or an incrementing store revision that changes on every accepted mutation. Cache the hash by immutable revision to avoid re-stringifying the entire ledger on every 5-second check. Ensure every correction/update path increments the revision, not only append operations. Test an in-place middle-record score change with unchanged length/tail/counts and verify refresh.

---

## Issue 73 — PWA `saveNow` reports success and clears dirty state even when both stores fail

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] PWA workspace saveNow clears the dirty flag and reports success even when both persistence backends fail

- Location: index.html, lines 54927-54946: `dirty = false; firstDirtyAt = 0;` executes BEFORE any persistence attempt; the localStorage write is wrapped with a lite-state retry that is itself swallowed (`catch (_lsFull) { try { localStorage.setItem(LS_KEY, safeStringify(liteState(state))); } catch (_lsLiteFull) {} }`); `persistIdb(state)` is fire-and-forget (`function persistIdb(state) { idbPut(state).catch(function () {}); }` at 54926); then `lastStateText = compare; return true;` runs unconditionally. Also `liteState` (54922-54924) includes `results` and `runtime`, so it is NOT a size-reduced fallback.
   - Why it's an issue: With both backends failing, the save reports true, the dirty flag is cleared, and the unchanged-fingerprint guard (`if (compare === lastStateText) return true;`) suppresses all retries of the identical state - data loss presented as success.
   - Proof: Hand-computed: quota exceeded on LS + IDB failure -> dirty=false, return true -> no retry ever scheduled -> workspace changes lost on reload.
   - Damage to the engine: The PWA workspace silently loses user edits under dual-backend failure while reporting every save as successful.
   - Permanent fix: Persist first and clear dirty/lastStateText only after a backend confirms: attempt the IDB write awaited and checked, keep the existing full-then-lite localStorage ordering, and set `dirty=false; lastStateText=compare; return true;` only when at least one backend succeeded; make persistIdb report success. Test: force both backends to fail; assert saveNow returns false, the dirty flag survives, and a retry is attempted; a working backend must behave exactly as before.
   - Improvement after the fix: Workspace saves are honest; failed persistence keeps the dirty state so writes are retried.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

`saveNow()` clears `dirty` before attempting persistence. The localStorage fallback failure is swallowed; IndexedDB persistence is fire-and-forget and catches its own error; `lastStateText` is then set and the method returns true. If both backends fail, the unchanged-fingerprint guard can suppress a later retry. The `liteState` projection also retains results/runtime, so it is not materially smaller for those parts.

### C. My own recommended fix

**Corrected fix:** await and check IndexedDB completion, attempt a genuinely reduced localStorage fallback, and update `dirty`, `lastStateText` and the success result only after at least one backend confirms a commit. Keep dirty state on dual failure and schedule retry/backoff. Test localStorage quota failure + IDB abort, IDB-only success, fallback-only success and unchanged-state retry.

---

## Issue 74 — ESPN missing live scores become zero and partial updates erase the other side

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Missing ESPN live scores are coerced to 0 and partial clock-frozen updates erase the other side's known score

- Location: index.html, lines 26905-26906: `const _pHomeScore = _pHome ? parseFloat(_pHome.score) || 0 : null;` (and the away twin) - a present competitor with undefined/null/"" score becomes 0; the full-replace branch (26910-26926) writes it into `g_liveGameStatus` and the renderer's finite check passes -> a fabricated "0 : 0" displays; lines 26933-26940: the clock-frozen update branch replaces BOTH sides whenever `_pHomeScore !== null`, so an away-competitor-missing update assigns `existing.awayScore = null`, erasing a known away score; the same `parseFloat(...) || 0` pattern at 31170-31171 in refreshTrackedPickResults.
   - Why it's an issue: Absent live scores are indistinguishable from real zeros, and partial updates destroy the opposite side's data. Settlement helpers read `g_liveGameStatus` scores, so fabricated 0s can feed premature settlement checks.
   - Proof: Hand-computed: update carries home competitor with score "" -> _pHomeScore = 0 -> displayed "0 : 0" for a not-started game; a clock-frozen update with only the home competitor -> awayScore overwritten null.
   - Damage to the engine: Displayed live scores are wrong for not-started/partially-updated games, and erased sides corrupt settlement helper inputs.
   - Permanent fix: Use a presence-aware helper (`bbParseTrackedLiveScore`: return null for missing/blank, the number otherwise) and preserve the existing side on partial updates (assign a side only when its competitor/score is present); genuine 0 stays 0. Test: a partial update must keep the absent side's previous score; a not-started game must display no score (not 0 : 0); a real 0 must still display.
   - Improvement after the fix: Live score display and settlement inputs distinguish "no score yet" from "score is 0".

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The live parser uses `parseFloat(score) || 0`, collapsing missing/blank values to zero. The clock-frozen update path can also assign a missing opponent score over a previously known value. The same coercion exists in the tracker refresh path. As a result, the live state can show an artificial 0–0 or lose one side’s current score.

### C. My own recommended fix

**Corrected fix:** use a strict presence-aware parser: null/undefined/blank/invalid means unavailable; genuine numeric zero remains zero. In partial updates, update only sides actually present with valid scores and preserve the previous value for an omitted side. Do not let missing live data count as a completed final for settlement. Test blank, null, numeric string zero, one-side-only update, and a genuine two-side score.

---

## Issue 75 — Learner threshold trainer asks for family buckets the mapper never returns

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] The threshold trainer requests family buckets that the bucket mapper never produces - team-total, 1H-team-total, quarter and qext thresholds never learn

- Location: index.html, bbALBucket lines 47141-47144: `return BB_AL_MARKETS.has(mk) ? mk : null` - exact child keys only (47013-47018: ft, h1, h2, team_a, team_b, h1_team_a, h1_team_b, q1-q4, q1_team_a, q1_team_b, hq, lq, winner, handicap); the trainer's request at 49543: `thresholdBuckets = ["ft","h1","team","h1team","winner","quarter","qext"]` - the four family names can never equal a bbALBucket result, so bbALGetThresholdEvents (48688-48693: `bbALBucket(m.marketKey) === bucket`) collects 0 events for team/h1team/quarter/qext forever. The runtime APPLICATION path groups child keys into exactly those family names (52597: `/^h1_team_/.test(mk)?"h1team"`, `/^team_/? "team"`, `/^q[1-4]$/ "quarter"`, `/^q1_team_/ "qext"`).
   - Why it's an issue: The trainer and the applier use different bucket vocabularies; the applier's family grouping proves the families are the intended contract, and the trainer's mapping is the defect (sibling disagreement). Four threshold families are permanently starved of training events.
   - Proof: Hand-computed: `bbALBucket("team_a")` = "team_a" (never "team"); the requested bucket "team" collects zero events; the applier expects family "team" multipliers that were never trained.
   - Damage to the engine: Team-total, 1H-team-total, quarter and qext threshold calibration never runs; those markets run on untrained thresholds while the system believes they are learned.
   - Permanent fix: In bbALBucket map child keys to their families using the same regexes as the application path (team_*, h1_team_*, q1-4, q1_team_* -> quarter/qext), and average legacy child-key multipliers in bbALActiveMultiplier. Test: seed events for team_a and team_b; assert bbALGetThresholdEvents("team") returns them; assert the applier consumes the trained family multipliers.
   - Improvement after the fix: Trainer and applier share one bucket vocabulary; all seven threshold families actually train.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; APPLY THE SAME MAPPING TO TRAINING AND CONSUMPTION.**

`bbALBucket` returns only exact child-market names when the key is in `BB_AL_MARKETS`. The trainer requests family buckets such as `team`, `h1team`, `quarter` and `qext`; equality against the child keys cannot return events for those names. The live application path separately groups child market keys into those family names, so the trainer and applier use different vocabularies.

### C. My own recommended fix

**Corrected fix:** define a single canonical `bbALBucket` mapping from each child market to the exact family used by the applier. Update event collection, active multiplier lookup and compatibility with legacy per-child values together. Preserve distinctions where the model intentionally has separate team A/B multipliers. Test one sample per child market and prove each family receives the intended events and the applied multiplier is the one trained.

---

## Issue 76 — SofaScore canonical filter requires quarter splits for FT/H1/H2 histories too

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] SofaScore canonical-game filter discards valid FT/H1/H2 games when quarter splits are missing

- Location: index.html, lines 10683-10701: `_sofaCompleteSameGame` requires valid halves AND, for 4-period leagues, four quarters reconciling to the regulation totals; 10702-10706: `const _sofaCanonicalGames = games.filter(_sofaCompleteSameGame).slice(0,5); const ftRows = _sofaCanonicalGames; const h1Rows = _sofaCanonicalGames; const h2Rows = _sofaCanonicalGames;` - one maximal filter gates every market history.
   - Why it's an issue: A game with verified FT and H1/H2 but absent quarters (h1Valid true, qValid false -> q fields null, 10667-10670) is excluded from FT/H1/H2 histories too, despite those values being independently validated at 10648-10655. This is the opposite failure of zero-fabrication: over-restriction.
   - Proof: Hand-computed: game with FT 100-95, H1 52-48, quarters null -> fails the quarter requirement -> excluded from ftRows/h1Rows/h2Rows although its FT and halves are fully valid.
   - Damage to the engine: SofaScore sample sizes shrink (the slice(0,5) then takes fewer valid games), weakening H2H/form evidence for every SofaScore-fed league; the loss is invisible because exclusion is silent.
   - Permanent fix: Replace the single maximal filter with per-market eligibility predicates: ftRows filtered by FT validity, halfRows by half validity, qRows by the strict quarter rule; keep slice(0,5) per series. Test: a game with valid FT/H1/H2 but no quarters must appear in ftRows/h1Rows/h2Rows and not in qRows; a game with invalid FT must appear nowhere.
   - Improvement after the fix: Each market history uses every game valid for that market instead of the strictest common denominator.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

A single `_sofaCompleteSameGame` filter requires valid FT, halves and—on four-period competitions—four quarters reconciling to FT. That one array is then reused for FT, H1, H2 and quarter histories. A game with independently verified FT/halves but missing quarter detail is excluded from every market’s sample, even though only quarter markets require that detail.

### C. My own recommended fix

**Corrected fix:** build per-market eligibility arrays: FT from valid FT; half series from valid reconciled halves; quarter series from valid quarter totals and reconciliation. Apply each market’s own sample limit after filtering. Preserve competition/regulation validity checks. Test valid FT/H1/H2 with missing Qs, valid quarters, invalid FT and 2-period leagues.

---

## Issue 77 — Reverse Intelligence deletes saved booking codes after transient lookup errors

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] Reverse Intelligence deletes saved booking codes after transient lookup failures

- Location: index.html, revFetchCodes (46326-46331) collapses every bbSportyGetBookingCode failure to {code,error}; bbSportyGetBookingCode (46523-46536) throws on TRANSPORT failures too ("Could not read the SportyBet booking code: ..." for timeouts/5xx after its tries:3 retry) - only its message text distinguishes a definitive 404/invalid code; both refresh paths then delete on ANY error: revRefreshTotals 46356-46358 (`var failed = {}; got.forEach(function (g) { if (g.error) failed[g.code] = 1; }); if (Object.keys(failed).length) { revLoaded = revLoaded.filter(function (c) { return !failed[c]; }); revLoadedSave(); }`) and revShuffleBook 46435-46437 repeats it verbatim.
   - Why it's an issue: A transient worker outage persists the EMPTIED list (revLoadedSave), permanently destroying user-saved booking codes for a network hiccup.
   - Proof: Hand-computed: two saved codes; one lookup times out -> failed{code2} -> revLoaded keeps only code1 -> revLoadedSave persists the loss.
   - Damage to the engine: User-saved booking codes are irreversibly deleted by transient failures; the persistence makes a temporary outage permanent data loss.
   - Permanent fix: Never auto-delete on error - keep the codes, exclude errored responses from revCollect (already the case at 46344 `if (g.error) { notes.push(...); return; }`), and remove a code only via explicit user controls or a DEFINITIVE invalid/expired response (message matching 404/invalid/expired), never on transport failures. Test: stub a timeout on one code lookup and assert no code is removed and the emptied list is never persisted; a definitive invalid-code response must still be removable.
   - Improvement after the fix: Transient outages degrade gracefully; saved codes survive until they are definitively invalid or explicitly removed.

### B. My independent verification and assessment

**Verdict: CONFIRMED DATA-LOSS RISK. PROPOSED FIX: CORRECT; USE STRUCTURED ERROR TYPES.**

The lookup helper returns an error object for transport failures as well as invalid-code responses. Both refresh paths then remove every code with an error and persist the shortened saved list. A timeout/5xx can therefore delete a valid saved code permanently.

### C. My own recommended fix

**Corrected fix:** keep codes on transport, timeout, rate-limit and server errors. Remove a code only on a structured definitive invalid/expired result or explicit user action. Do not rely on parsing human-readable message text for 404/invalid/expired; make the lookup return a typed reason. Test timeout, 5xx, 429, malformed response, definitive 404 and a valid code.

---

## Issue 78 — Edge Lab accepts impossible default decimal odds for Kelly sizing

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Edge Lab accepts impossible fallback decimal odds into the Kelly divisor

- Location: index.html, loadS (53157-53160) accepts any finite stored number (`num(o[k]) != null ? Number(o[k]) : DEF[k]`); afterStake (53422-53428) saves any `v[k] > 0` (so defaultOdds 0.5 persists); estimate (53375-53376) assigns the fallback WITHOUT the domain check it applies to captured/closing prices: `if (cl > 1.01 && cl < 15) { odds = cl; src = "closing price"; } else odds = s.defaultOdds;`; kellyStake then divides by `b = odds - 1`.
   - Why it's an issue: A stored defaultOdds of 0.5 gives b = -0.5, flipping the Kelly sign; the module validates captured prices against the 1.01-15 domain but never validates its own fallback.
   - Proof: Executed (production functions extracted): with defaultOdds 0.5, estimate returned odds=0.5, kellyStake returned f=1.5 (an impossible >100% fraction - negative divisor flips the sign) and stake=1000, the entire bankroll, capped only by maxPct. With the sane default 1.9 the same pick prices normally.
   - Damage to the engine: A single bad stored setting converts the stake calculator into a bankroll-dumping recommendation; the sign flip inverts the edge test.
   - Permanent fix: Validate the fallback against the same 1.01-15 domain at load time and in afterStake: `num(o[k]) != null && num(o[k]) > 1.01 && num(o[k]) < 15 ? Number(o[k]) : DEF[k]`, and reject afterStake values outside the domain (keep DEF.defaultOdds = 1.9). Test: set defaultOdds 0.5 and reload - assert it falls back to 1.9 and kellyStake yields a sane fraction; a stored 1.9 must persist; captured odds inside the domain unchanged.
   - Improvement after the fix: The Kelly divisor always uses a physically possible price; stake recommendations cannot invert or exceed sane bounds through stored settings.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT, WITH VALIDATION AT BOTH INPUT BOUNDARIES.**

The stored `defaultOdds` accepts any finite positive value, and the fallback path assigns it without the domain validation applied to captured/closing odds. Kelly then uses `b = odds - 1`; values below 1 create a negative divisor and can invert the fraction, yielding an impossible stake.

### C. My own recommended fix

**Corrected fix:** validate the setting when loading and saving, not just when calculating. Require decimal odds strictly greater than 1 and within the module’s documented maximum; otherwise restore the default and show a validation warning. Also guard the Kelly routine against invalid odds independently, since imported/corrupt state may bypass the UI. Test 0.5, 1.0, 1.01 boundary, 1.9, 15 and nonnumeric persisted values.

---

## Issue 79 — Two-period H2H path ignores direct provider H2 scores

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Second-half H2H projection ignores provider-supplied H2 scores for two-period competitions, violating its own stated contract

- Location: index.html, lines 37291-37297: `_h2AForH2`/`_h2BForH2` are initialised NaN and only computed inside `if (_regPeriodsH2H === 4 && ...)` - for a two-period competition (getLeagueRegulationPeriods("USA_COLLEGE_BASKETBALL_CROWN") === 2, asserted at 32423) the h2 branch (37302-37310) always yields NaN and the row is dropped, even when the row carries direct `g.h2A`/`g.h2B`. The sibling bb710GateRowsFromGames (1655-1659) DOES consume direct H2 (`var directH2A = n(A ? g.h2A : g.h2B)` as the fallback when quarters are invalid) and the self-test at 32422 asserts "two-period H2H rows preserve provider-supplied H2 scores without inferring FT minus H1".
   - Why it's an issue: The projection path violates the stated two-period contract that the sibling gate implements; live consumer bbComputeSecondHalfProjection (37534-37547) can never reach its H2H minimum for two-period competitions and silently omits the H2H adjustment.
   - Proof: Hand-computed: three valid direct-H2 rows (h2A/h2B present) -> h2 arrays empty -> competitionVerified false -> H2H adjustment omitted; with a direct-score branch the rows yield A:[40,39,38].
   - Damage to the engine: Two-period competitions lose their H2H evidence entirely on this path - the adjustment is silently skipped and second-half projections run unadjusted.
   - Permanent fix: Add a strict direct-score branch BEFORE the four-period quarter branch: `if (bbStrictFinite(g.h2A) && bbStrictFinite(g.h2B) && Number(g.h2A) >= 0 && Number(g.h2B) >= 0 && Number.isSafeInteger(Number(g.h2A)) && Number.isSafeInteger(Number(g.h2B))) { _h2AForH2 = Number(g.h2A); _h2BForH2 = Number(g.h2B); }` - never infer FT-H1 (OT contamination); bbStrictFinite rejects booleans and accepts numeric strings, matching the sibling gate. Test: feed two-period rows with direct H2 and assert the arrays populate and the projection consumes them; four-period rows must behave exactly as before; rows without h2A/h2B must not infer from FT-H1.
   - Improvement after the fix: Two-period competitions preserve provider-supplied H2 scores as their own self-tests demand.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH STRICT RAW-VALUE VALIDATION.**

The second-half H2H series derives `_h2AForH2` and `_h2BForH2` only inside a four-period branch. Two-period competitions with direct `h2A`/`h2B` values therefore produce no H2 observations, despite the sibling H2H gate path accepting direct provider values. The two-period self-test described in the finding supports the intended contract that H2 should be supplied directly, not inferred as FT minus H1.

### C. My own recommended fix

**Corrected fix:** for two-period competitions, accept direct provider H2 fields only when both raw values are present, finite, nonnegative and valid integer scores. Keep the four-period quarter-based path for four-period leagues. Do not infer missing H2 from FT-H1 where overtime/regulation semantics could contaminate the result. Test direct H2 values, nulls, numeric strings, four-period fixtures and no-inference behaviour.

---

## Issue 80 — Engine Health Brier score mixes unconditional probability with decisive outcomes

### A. Original issue and original fix (as submitted)

1. [Medium] [INCORRECT FORMULA] Engine Health Brier score compares unconditional win probability with decisive outcomes

- Location: index.html, lines 31267-31281: `const _outcome = _result === "win" ? 1 : _result === "loss" ? 0 : 0.5; const _wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null; ... brierContrib: _wp !== null ? Math.pow(_wp - _outcome, 2) : null` - the outcome recorded for win/loss rows is decisive-conditional, but `_wp` is the raw unconditional winProbability that includes push mass; the stored `decisiveWinProbability` (computed at 40643, persisted 38141-38143) is ignored. The sibling reference implementation calculateCalibrationMetrics (15453-15476) conditions first (`conditionalWin = pWin/(pWin+pLoss)`). Push rows also enter the aggregation with a synthetic 0.5 target (`_outcome ... : 0.5`).
   - Why it's an issue: The Brier contribution mixes an unconditional probability with a decisive outcome - two incompatible quantities; the sibling implementation proves the intended formula.
   - Proof: Executed (reproduced with the extracted expressions): winProbability=0.40, pushProbability=0.20 -> logged brier mean over a win+loss = (0.36+0.16)/2 = 0.26; correct decisive-conditional (0.40/0.80 = 0.50) gives 0.25 - and the direction of the error flips with the result.
   - Damage to the engine: Brier is 40% of the displayed engine-performance score; the metric is systematically distorted on integer-line picks and pushes, misdriving the retrain-cadence switch.
   - Permanent fix: Score the decisive-conditional probability: `_decisive = bbStrictFinite(p.decisiveWinProbability) ? Number(p.decisiveWinProbability) : (bbStrictFinite(p.winProbability) && bbStrictFinite(p.pushProbability) && p.pushProbability >= 0 && p.pushProbability < 1 ? Number(p.winProbability)/(1-Number(p.pushProbability)) : null)`; null brierContrib for push rows and rows with no derivable decisive probability. Test: the 0.40/0.20 win+loss case must yield mean 0.25; push rows must contribute nothing; legacy rows back-filled by the 38141-38143 reconstruction must be scored correctly.
   - Improvement after the fix: The dashboard Brier score measures decisive prediction quality with the same conditioning as the reference calibration implementation.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT; OVERLAPS EDGE-LAB PROBABILITY CONDITIONING IN ISSUE 23.**

The accuracy log scores win/loss outcomes against `p.winProbability`, even though win/loss labels exclude pushes and the engine persists a `decisiveWinProbability`. It also assigns push rows an artificial 0.5 outcome and includes them in the same Brier calculation. The separate calibration helper conditions on non-push outcomes, showing a different convention.

### C. My own recommended fix

**Corrected fix:** define the calibration target population explicitly. For a decisive win/loss Brier score, use `P(win | decisive) = winProbability / (1 - pushProbability)` or the persisted decisive value, and exclude push rows from the decisive Brier denominator. If a separate three-outcome score is wanted, implement a proper multiclass score for win/push/loss rather than mapping a push to 0.5 in a binary score. Test win, loss, push and legacy rows without a stored decisive probability. Keep Issue 12’s duplicate logging fix separate: correct probabilities still cannot rescue a duplicated sample.

---

## Issue 81 — ESPN season lookback uses `Math.min` where a lower-bound clamp is intended

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] ESPN H2H lookback windows use Math.min against the 2022 floor, widening the window instead of clamping it

- Location: bb-fetch.js, line 2605: `const minSeason = Math.min(currentSeason - lookbackYears, 2022);` - with Math.min the 2022 floor can only WIDEN the window: lookback 2 in 2027 scans 6 seasons, and a lookback >= currentSeason-2022 violates the 2022 hard floor entirely; the same inverted pattern at 1582 `lowS = Math.min(season - lookback, first)` in bbPrimeFromWorker.
   - Why it's an issue: The intended semantics are "no earlier than 2022 / the first available season" - a lower bound, which requires Math.max. Math.min turns the clamp into a floor-removal: the window grows and can reach seasons older than the hard floor.
   - Proof: Hand-computed: currentSeason 2027, lookback 2 -> Math.min(2025, 2022) = 2022 -> seasons 2022-2025 (6 seasons) instead of the intended 2025-2027 (3); with lookback 10 -> Math.min(2017, 2022) = 2017, breaching the 2022 floor.
   - Damage to the engine: ESPN H2H history is built from up to twice the intended seasons (and beyond the hard floor), mixing older-season form into recent-form gates; bbPrimeFromWorker likewise primes the wrong season span.
   - Permanent fix: `const minSeason = Math.max(currentSeason - lookbackYears, 2022);` at 2605 and `lowS = Math.max(season - lookback, first);` at 1582. Test: with currentSeason 2027 and lookback 2 assert minSeason 2025; with lookback 10 assert minSeason 2022 (floor respected); the primed season list matches the live request span.
   - Improvement after the fix: Lookback windows and priming cover exactly the intended seasons, bounded by the 2022 floor.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IF THE 2022 DATE FLOOR IS THE INTENDED CONTRACT.**

The cited code computes the minimum season with `Math.min(currentSeason - lookbackYears, 2022)`. That chooses the earlier of the requested start and 2022, widening the requested lookback and allowing a start older than 2022 when the requested window is longer. The worker-priming helper uses the analogous inverted `Math.min(season - lookback, first)` expression.

### C. My own recommended fix

**Corrected fix:** use `Math.max` for a minimum permitted season, provided `2022`/`first` truly represents the oldest supported season. Centralize the lower-bound calculation so priming and live fetch use the same inclusive/exclusive season semantics. Test current season 2027 with lookback 2 and 10, first available season newer than 2022, and a one-season league.

---

## Issue 82 — NCAA opponent synthetic IDs may diverge across canonical and raw name variants

### A. Original issue and original fix (as submitted)

1. [Medium] [LIKELY BUG] NCAA opponent identity derives IDs from raw schedule name fields, so name-variant drift silently drops reciprocal H2H rows

- Location: bb-fetch.js, bbNCAAFetchHistory lines 3627-3628: `opponentName = bbNCAANormalizeName(opp.school || opp.schoolName || ...)`, `opponentId = bbNCAASyntheticTeamId(ctx.sport, division, opponentName)` - built from the RAW schedule name field, while team A/B ids are synthetic ids of the RESOLVED canonicalName; fetchNcaaH2H (3734-3789) requires exact equality `String(ra.opponentId) === bId` and `String(rb.opponentId) === aId` (3762, 3764).
   - Why it's an issue: When an opponent's schedule name variant differs from the canonical name used at resolve time, the two synthetic FNV ids differ and the row pair silently fails the reciprocal check - the H2H candidate is dropped even though both rows describe the same meeting.
   - Proof: Hand-computed: resolve yields canonicalName "Miami (FL) Hurricanes" but schedule rows name the opponent "Miami Hurricanes" -> two different FNV ids -> neither reciprocal equality holds -> candidate dropped.
   - Damage to the engine: Legitimate NCAA H2H meetings silently disappear whenever name variants disagree, shrinking or emptying H2H evidence for common rivalry/alias pairs.
   - Permanent fix: Seed `window.__bbNcaaSyntheticIds` with every name variant of a resolved team inside bbNCAAResolvePair right after idA/idB are computed, so all variants of one team map to one synthetic id before any history fetch. Test: resolve a pair with known name variants; assert all variants produce the same synthetic id and a history fetch containing both spellings yields the reciprocal H2H row.
   - Improvement after the fix: NCAA H2H matching survives name-variant drift instead of dropping real meetings.

### B. My independent verification and assessment

**Verdict: LIKELY IDENTITY BUG; NEEDS A REPRODUCIBLE ALIAS FIXTURE. PROPOSED FIX: INCOMPLETE WITHOUT CANONICALIZATION CONTRACT.**

The history mapper creates the opponent’s synthetic ID from a normalized raw schedule name, while the resolved target side may use a canonical name. The H2H builder then requires exact reciprocal opponent-ID equality. If two spellings of the same school map to different FNV IDs, the reciprocal match is dropped. The source structure supports this failure mode, but the finding does not establish that the example variants survive the resolver’s current alias normalization. The issue remains **likely** until a raw fixture/schedule bundle demonstrates a real reciprocal mismatch.

### C. My own recommended fix

**Corrected fix:** introduce one canonical NCAA team identity resolver for both target and opponent rows: provider team ID first, exact normalized aliases second, fuzzy fallback only when unambiguous. Do not seed a global alias map with only the two selected teams unless it is scoped by sport, division and season and checked for collisions. Test alternate spellings, same-prefix schools, same names across divisions and reciprocal rows from two providers.

---

## Issue 83 — Tracker v3 fetch/push can concurrently mutate and replace the shared cache

### A. Original issue and original fix (as submitted)

1. [Medium] [DATA INTEGRITY RISK] Tracker v3 cache is mutated concurrently by fetch and push with no lock and is persisted only after the last batch

- Location: bb-fetch.js, bbTk3FetchServerState (549-582): mutates the cache object across awaits (delete removed 560, chunk writes 568) then `g_bbTk3Cache = cache` (572); bbTk3PushDelta (593-698): takes `cache = g_bbTk3Cache` (595) and mutates it in place per batch (bbTk3ApplyAccepted 689, delete filters 692-693, rev updates 696-698), persisting only `await bbTk3CacheWrite(cache)` at 698.
   - Why it's an issue: If FetchServerState re-reads the cache from bbTk3CacheRead (a different object) while a push is in flight, line 572 clobbers the push's accepted picks with the older object; a mid-push failure/crash also loses all accepted-but-unpersisted batch mutations (the server has them, and a later refetch heals - but until then local state diverges).
   - Proof: Hand-computed: push in flight applies accepted picks to the live cache object; a concurrent fetch swaps g_bbTk3Cache to a fresh pre-push object; the push's final rev writes land on the orphaned object -> accepted picks absent from the persisted cache.
   - Damage to the engine: Under concurrent hydration/push the local cache can lose accepted picks or revs, causing redundant refetches, duplicate pushes, or state flapping until the next full refetch.
   - Permanent fix: Serialise both entry points through a single promise chain (`bbTk3Serial` wrapping FetchServerState and PushDelta) and persist per batch instead of only after the last one. Test: run a fetch and a push concurrently; assert serialized execution (no interleaved cache mutation) and that each accepted batch is persisted; kill mid-push and assert the completed batches are in the persisted cache.
   - Improvement after the fix: Tracker v3 cache state is single-writer and crash-consistent per batch.

### B. My independent verification and assessment

**Verdict: CONFIRMED CONCURRENCY RISK. PROPOSED FIX: CORRECT IN PRINCIPLE; PERSIST PER COMMITTED UNIT.**

The fetch path holds a cache object across network awaits and later assigns it to the global cache. The push path mutates the current global cache across its own awaits and persists after its batch loop. If these operations overlap, the fetch can replace newer push mutations; a push failure before its final persist can also leave accepted server state absent from the durable local cache.

### C. My own recommended fix

**Corrected fix:** serialize fetch and push through one per-cache promise mutex. Persist accepted chunks/revisions after each acknowledged batch or use an atomic generation-checked commit. Test fetch-vs-push overlap, two pushes, partial failure after one accepted batch and manifest revision changes. Preserve the previous known-good cache if a fetch is partial.

---

## Issue 84 — Provider cores clear shared fixture fields before checking whether their run is stale

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] The four provider cores reset shared DOM state BEFORE the stale-request test, so a losing run wipes a winning run's data

- Location: bb-fetch.js: fetchEuroleagueCore resets lines 5370-5374 then tests stale at 5376; fetchKblCore resets 6500-6503 (after `await enrichKblGamesWithDetails` 6456) then tests stale 6505; fetchSportradarCore resets 6727-6731 then tests stale 6733; fetchESPNCore resets 8528-8532 with the stale test after.
   - Why it's an issue: A run that lost the race (user switched fixture, `__espnCoreFetchGen` bumped) still wipes injuries, side fields and H2H fields that the winning run may have already filled - the stale check comes too late to protect shared state.
   - Proof: Hand-computed: run A wins the race and fills injury/H2H fields; run B (stale) reaches its reset block first-in-code -> clears the shared fields -> B's stale test then returns, leaving the shared state wiped.
   - Damage to the engine: A slow background run erases fresh fixture data from the winning run - blank injuries/H2H on the displayed fixture with no error.
   - Permanent fix: Move the stale test to immediately after the LAST await, BEFORE the resets, in all four cores. Test: force two overlapping runs with a bumped generation; assert the stale run returns before touching the shared fields and the winning run's data survives.
   - Improvement after the fix: Losing runs can no longer destroy state filled by the winning run.

### B. My independent verification and assessment

**Verdict: CONFIRMED ORDERING DEFECT AT THE CITED CORES. PROPOSED FIX: CORRECT WITH CHECKS AT EVERY COMMIT BOUNDARY.**

The cited EuroLeague, KBL, Sportradar and ESPN core paths reset shared fixture/side/H2H state before the stale-generation check. A losing run can erase fields written by the current run, then return as stale after the damage has already happened.

### C. My own recommended fix

**Corrected fix:** after the final awaited enrichment step and before any shared-state reset/write, verify the run generation and cancellation token. Re-check before each later async commit. Prefer building results locally and committing atomically only if the generation is still current. Test overlapping runs where the stale run completes last.

---

## Issue 85 — Duplicate keys in EuroLeague context object overwrite selected 5-game arrays

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Euro context-override literal duplicates h1ScoredDates5/ftScored5 keys - the always-filled arrays are discarded for conditionally-filled ones

- Location: bb-fetch.js, fetchEuroleagueCore AppState.context.data.A.overall literal: line 5421 `h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [],` then line 5424 `h1ScoredDates5: aStats.h1ScoredDates || [],` - LAST DUPLICATE KEY WINS, so the always-filled h1ScoredDates5 from buildEuroleagueTeamStats (4871: h1Chosen5.map) is discarded in favour of the conditionally-filled h1ScoredDates (4843, pushed only for rows that survived the H1 filter). Same for h1AllowedDates5 (5422 vs 5425); the literal also duplicates ftScored5/ftAllowed5/ftScoredDates5/ftAllowedDates5 (5415-5418, last wins). The B side has the same pattern.
   - Why it's an issue: The object literal's duplicate keys silently discard the intended (always-filled, correctly-sized) 5-game arrays for fallback arrays that are empty when fewer than 5 H1 games exist - context data silently degrades.
   - Proof: Hand-computed: team with 3 qualifying H1 games -> aStats.h1ScoredDates5 has 3 entries from h1Chosen5; the literal's last h1ScoredDates5 = aStats.h1ScoredDates (possibly fewer/empty) -> consumers read the degraded array.
   - Damage to the engine: EuroLeague context date arrays (used for form/recency evidence) are silently replaced by worse-conditioned duplicates whenever the H1 filter drops rows.
   - Permanent fix: Delete the later duplicate keys (5424-5425 and the B-side twins), keeping the `aStats.h1ScoredDates5 || aStats.h1ScoredDates || []` forms; keep ONE decided form for the ft* duplicates (the 5415-5418 versions). Test: load a Euro core with a team having <5 H1 games and assert the context arrays equal the h1Chosen5-derived values; compare the context literal keys before/after to confirm each key appears once.
   - Improvement after the fix: The context override carries exactly the arrays its builder produced; duplicate-key shadowing is gone.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT AFTER COMPARING EACH DUPLICATE’S INTENDED SOURCE.**

The supplied object literal repeats keys such as `h1ScoredDates5` and `h1AllowedDates5`; JavaScript retains only the last value. The first occurrence uses the selected `*Dates5` arrays, while later occurrences use differently populated arrays that can be shorter or empty. Similar duplicate FT-related keys and corresponding B-side fields are reported.

### C. My own recommended fix

**Corrected fix:** retain one key per property, choosing the array that matches the associated selected score series and sample boundaries. Do not mechanically delete every later duplicate without verifying whether its FT expression was an intentional correction. Add a static duplicate-key check. Test fewer than five qualifying H1 games and a complete five-game sample for both teams.

---

## Issue 86 — Auto-fetch event resolver can return a previous day’s final before today’s scheduled game

### A. Original issue and original fix (as submitted)

1. [Medium] [LIKELY BUG] resolveAutoFetchEventMeta returns the first matching event across three days with no state preference - consecutive-day meetings resolve yesterday's final as the target

- Location: bb-fetch.js, lines 8380-8424: `queryDates = [-1, 0, +1]` (8383); the first event containing both team ids is returned (8392-8393) with NO status/state check and no preference among days.
   - Why it's an issue: Consecutive-day meetings (series, tournaments) resolve yesterday's FINAL as the target event; the wrong eventId/eventDate feeds fixtureMeta and the as-of cutoffs (filterEventsAsOf consumes eventDate), excluding the actual upcoming game from history and tracking picks against the wrong event.
   - Proof: Hand-computed: teams play game 1 yesterday (final) and game 2 today; the day-1 scan finds the finished game first -> returned as the target -> today's game is treated as history.
   - Damage to the engine: Wrong event identity for back-to-back fixtures: history cutoffs exclude the real game and picks attach to a completed event - wrong records in a live path.
   - Permanent fix: Collect ALL matching events, store `state: comp?.status?.type?.state`; rank state "pre" first, then "in", then "post"; within the same rank prefer the smallest |eventDate - now|; return the best match, null only if nothing matches (preserves same-day live resolution while never picking yesterday's final over today's scheduled game). Test: a two-day series must resolve the pre/in event over yesterday's post event; a same-day live game must still resolve; no matches must return null.
   - Improvement after the fix: Event resolution prefers the actionable game over completed ones for consecutive-day meetings.

### B. My independent verification and assessment

**Verdict: LIKELY FIXTURE-IDENTITY BUG. PROPOSED FIX: GOOD DIRECTION, NEEDS STATE AND TIMEZONE TESTS.**

The resolver scans dates `[-1, 0, +1]` and returns the first event containing both team IDs. It does not rank candidates by status or kickoff proximity. For back-to-back meetings, the first match may be yesterday’s completed event even where today’s fixture is upcoming. Exact occurrence depends on provider date partitioning and candidate order.

### C. My own recommended fix

**Corrected fix:** collect all candidates, normalize provider states (`pre`, `in`, `post`/completed), prefer a scheduled/live target over a completed match, then rank by proximity to the target kickoff. Do not use only `Date.now()` when a prediction already has a target time. Test consecutive-day games, same-day live/pregame, timezone boundaries, doubleheaders and no match.

---

## Issue 87 — Shared tracker competition resolver has no Sportradar dispatch branch

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] bbTmFetchCompetition has no Sportradar branch - tracked Sportradar picks can never resolve their competition through this helper

- Location: bb-fetch.js, lines 810-823: only Incrowd-Euro and KBL branches; everything else falls to getTrackedLeagueApiBase (757-763), which returns "" for euro/eurocup/korea_kbl and an ESPN slug base otherwise - Sportradar leagues have no slug -> "" -> return null. fetchSportradarCompetitionForEvent (6972) is never dispatched. Sole consumer: index.html:36255 `const fetcher = o.fetchCompetition || bbTmFetchCompetition;`.
   - Why it's an issue: The dispatcher simply omits a whole provider: tracked Sportradar picks cannot resolve a competition through this helper and stay pending unless a caller passes its own fetcher - deterministic, not just likely.
   - Proof: Hand-computed: tracked pick in a Sportradar league -> bbTmFetchCompetition -> no branch matches -> getTrackedLeagueApiBase returns "" -> null -> the consumer's resolution fails.
   - Damage to the engine: Sportradar-sourced tracked picks stay unresolved/pending through the standard competition-resolution path.
   - Permanent fix: Insert a Sportradar branch before the ESPN fallback (after the KBL branch): when the league maps to a Sportradar competition, dispatch `fetchSportradarCompetitionForEvent(...)` with the event's provider ids. Test: a tracked Sportradar pick must resolve its competition through the helper; Euro/KBL/ESPN paths unchanged.
   - Improvement after the fix: All four providers are dispatchable from the shared competition resolver.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT SUBJECT TO EVENT-ID MAPPING.**

`bbTmFetchCompetition` has explicit Incrowd-EuroLeague and KBL branches, then falls through to the ESPN base resolver. The supplied Sportradar leagues do not resolve through that fallback, and the dedicated Sportradar competition fetcher is not dispatched by this helper. A tracked Sportradar event can therefore fail standard competition resolution unless a caller supplies a custom fetcher.

### C. My own recommended fix

**Corrected fix:** add a provider-aware Sportradar branch using the stored event/provider competition identifiers, and call `fetchSportradarCompetitionForEvent` only when the mapping is validated. Test one supported Sportradar league through the standard tracker caller, absent event ID, wrong league ID and unsupported competition.

---

## Issue 88 — Team ID lookup accepts ambiguous substrings and inherited object properties

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] lookupTeamId reverse substring matching resolves ambiguous names arbitrarily and reads the prototype chain

- Location: bb-fetch.js, lookupTeamId lines 944-983: reverse containment 963-971 (`key.includes(n)` for n.length >= 3, longest key wins, NO ambiguity refusal) and prototype-chain lookups `NBA_TEAM_MAP[n] !== undefined` (946).
   - Why it's an issue: A typed fragment contained in several keys resolves to whichever key is longest, not to the intended team; and an unguarded map access means a typed "constructor" returns Object.prototype.constructor (a function) as a team id.
   - Proof: Hand-computed: typed "new" is contained in both "new york knicks" and "new orleans pelicans" -> longest key wins -> pelicans, arbitrarily; typed "constructor" -> a function is returned as an id.
   - Damage to the engine: Ambiguous name fragments silently resolve to the wrong team (wrong fixture resolution), and prototype names resolve to non-ids.
   - Permanent fix: Guard the map access with `Object.prototype.hasOwnProperty.call(NBA_TEAM_MAP, n)`, collect ALL containment hits, and return null on ambiguity (more than one distinct team id) instead of the longest key. Test: "new" must return null; "constructor" must return null; exact keys and unambiguous fragments resolve as before.
   - Improvement after the fix: Team-id lookup refuses ambiguity and can no longer return inherited properties.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

Reverse substring search can resolve a fragment contained in several team names by choosing the longest match rather than declaring ambiguity. Direct access through `NBA_TEAM_MAP[n] !== undefined` also observes inherited prototype properties; a key such as `constructor` can return a function instead of a team ID.

### C. My own recommended fix

**Corrected fix:** use `Object.prototype.hasOwnProperty.call` for direct membership. Gather distinct IDs from all substring candidates and return a match only if exactly one ID remains. Test `new`, `constructor`, exact names, unique fragments and ambiguous fragments.

---

## Issue 89 — ESPN loader can show “No upcoming matches” after the target-day request fails

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Fixture loaders report "No upcoming matches" when only the target-day feed failed, and partial season failures are silent

- Location: bb-fetch.js, loadFixturesESPN (7882+): allSettled over [day-1, day, day+1]; only fulfilled collected; `if (!payloads.length) throw` fires only when ALL three fail - a 503 on the target day with healthy neighbours yields zero events after the date filter (7943) -> empty select, no error. srSeasonMatches (7156-7170): per-season catch -> srDiagNote only, partial seasons silently missing.
   - Why it's an issue: A failed target-day request is indistinguishable from a genuinely empty day; the user sees "No upcoming matches" for a day that has games. Sportradar loaders likewise swallow individual season failures.
   - Proof: Hand-computed: day-1 and day+1 return healthy but empty-for-that-filter payloads; day returns 503 -> payloads.length 0 only for fulfilled ones -> after the date filter no events -> empty select rendered.
   - Damage to the engine: Transient target-day failures display as "no games", suppressing the day's entire slate - wrong displayed state in a normal path.
   - Permanent fix: Throw when the target-day request (index 1 of queryDates) rejected, and rethrow the primary-season error in the Sportradar loader after collecting partial results. Test: stub a 503 on the target day; assert the loader throws instead of rendering an empty select; a genuinely empty target day with healthy neighbours must still render empty.
   - Improvement after the fix: Feed failures surface as failures; only real empty days show "no upcoming matches".

### B. My independent verification and assessment

**Verdict: PARTLY CONFIRMED. TARGET-DAY SILENT FAILURE CONFIRMED; SPORTRADAR PARTIAL-SEASON CLAIM NEEDS A COMPLETENESS CONTRACT.**

The ESPN loader uses all-settled requests for adjacent dates and throws only when no payload succeeds. If the target-day request fails while adjacent-day requests succeed but contain no events after date filtering, the UI can end with an empty slate and no indication that the important request failed. The Sportradar loader catches per-season failures and notes diagnostics but may still return partial results without a completeness marker.

### C. My own recommended fix

**Corrected fix:** preserve adjacent-day events but attach an explicit degraded/incomplete status when the primary request failed; do not call the day definitively empty. For Sportradar, report failed seasons and mark the returned data partial; throw only if the remaining sample is insufficient for the consumer. Test primary-day 503, genuinely empty day, all dates failing and one-of-many season failure.

---

## Issue 90 — Empty team catalogs/Euro clubs can be cached as valid results

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] Team catalogs cache empty/failed resolutions for the session (and Euro clubs for 60 minutes)

- Location: bb-fetch.js, fetchLeagueTeamCatalog (824+): `cacheSet(_teamCatalogCache, league, promise)` caches the promise; the .catch deletes on REJECTION, but a promise that RESOLVES to [] (empty/unknown payload) stays cached for the session; the cache key uses `league` not the normalised `lk`; fetchEuroleagueClubs (4589-4613): `_euroleagueSeasonCache.set(cacheKey, { ts: Date.now(), clubs });` unconditional - empty clubs cached 60 min (4612).
   - Why it's an issue: One transient empty response poisons the catalog for the session (or an hour): team dropdowns and name resolution keep serving the empty catalog even after the provider recovers.
   - Proof: Hand-computed: catalog request hits a momentarily empty payload -> resolves [] -> cached under `league` -> every later lookup (different key casing included, since the key is not normalised) returns [] without a fetch.
   - Damage to the engine: Team search/autocomplete and name-to-id resolution stay broken for the session after one transient empty response; key-normalisation misses add a second divergence.
   - Permanent fix: Normalise the cache key (`lk`), evict entries whose resolved value is an empty array, and skip caching empty club lists in fetchEuroleagueClubs. Test: stub one empty catalog response; assert a subsequent request re-fetches and repopulates; a non-empty catalog must stay cached; key casing must hit the same entry.
   - Improvement after the fix: Empty provider responses are retried instead of cached; catalog keys are consistent.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH NORMALIZED KEYS AND RETRY POLICY.**

`fetchLeagueTeamCatalog` evicts rejected promises but caches a resolved empty array. Its key also uses the raw league string. `fetchEuroleagueClubs` stores an empty clubs array for 60 minutes. A transient empty response can suppress retries and case variants can create duplicate cache entries.

### C. My own recommended fix

**Corrected fix:** normalize cache keys; validate response shape; do not treat an empty result as authoritative unless the provider explicitly reports a valid empty catalog. Evict transient empties or use a short negative-cache TTL with error metadata. Test temporary empty then populated response, key casing, genuine empty and malformed response.

---

## Issue 91 — SportyBet line fetch mishandles ambiguous event results and capped lists

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] bbFetchSportyLines crashes on ambiguous matches and silently ignores capped lists

- Location: bb-fetch.js, bbFetchSportyLines lines 1-52: `match = bbSportyMatchEvent(_lst2.events, home, away, startMs)` (28) is called with NO opts object (bbSportyLookup passes { srMatchId, league }); bbSportyMatchEvent (index.html:2917) can return `{ ambiguous: true, top: [...] }` with NO .event -> line 30 `if (!match)` passes -> line 31 `match.event.homeTeamName` THROWS -> caught -> "SportyBet fetch failed (Cannot read properties of undefined)". Also `bbSportyGetList(base, 5)` caps at 5 pages while bbSportyLookup uses BB_SP_LOOKUP_PAGES and reports incomplete lists - here a capped list just yields "Skipped, not listed".
   - Why it's an issue: The ambiguous-match contract shape is not handled (the generic catch masks it as a transport failure), and page-capped lists silently degrade to "not listed" without the completeness warning the sibling path provides.
   - Proof: Hand-computed: two listed events for the same fixture -> bbSportyMatchEvent returns {ambiguous:true, top:[...]} -> match truthy -> `.event` undefined -> TypeError -> generic error message blaming the fetch.
   - Damage to the engine: Ambiguous fixtures report a misleading transport error instead of "ambiguous match", and genuinely listed lines are reported as unlisted when the list was page-capped - wrong statuses in the line-fetch path.
   - Permanent fix: Handle the ambiguous shape explicitly (`if (match && match.ambiguous) return { skipped: "ambiguous match" };` before touching .event), pass the same options object bbSportyLookup uses, and check list completeness (use BB_SP_LOOKUP_PAGES and surface a capped/incomplete marker like the sibling path). Test: an ambiguous fixture must produce the "ambiguous match" status, not a fetch error; a capped list must be reported as incomplete; a clean single match unchanged.
   - Improvement after the fix: Ambiguity and list-capping are reported truthfully instead of crashing into a generic error.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; SHARE THE MATCHER CONTRACT.**

The line fetch calls `bbSportyMatchEvent` without the same options used by the canonical lookup path and assumes a truthy result contains `.event`. The matcher can return `{ ambiguous: true, top: [...] }` without `.event`; the consumer then throws and reports a generic fetch failure. The local list path also caps page retrieval without surfacing the completeness marker used elsewhere.

### C. My own recommended fix

**Corrected fix:** handle the matcher’s full result union explicitly: no match, unique event and ambiguous result. Pass the same supported options as the canonical lookup path, and propagate whether the event list is complete or capped. Test ambiguous duplicates, unique match, no match, capped list and provider failure.

---

## Issue 92 — SportyBet list writers race and event cache is unbounded

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Two unsynchronised SportyBet list writers and an unbounded event cache race each other and destroy good lists on refresh

- Location: bb-fetch.js: bbSportyGetList (76-117) and bbSportyGetListFast (124-199) both assign `_bbSpListCache = {...}` (117, 182) guarded by DIFFERENT in-flight vars (_bbSpListInflight vs _bbSpFastInflight) with different completeness semantics (complete vs capped:true) - a capped fast result can overwrite a complete 8-page list; `if (force) _bbSpListCache = null;` (78) destroys the last good list BEFORE the refresh, and a failed refresh restores nothing; `_bbSpEventCache` is written at 39/214/222 with NO eviction (unbounded for a long session).
   - Why it's an issue: One shared cache with two independent writers and different completeness guarantees: a fast capped list can replace a complete list; a forced refresh that fails leaves NO list at all; the event cache grows without bound.
   - Proof: Hand-computed: complete 8-page list cached -> fast path runs, returns capped 5-page result -> cache overwritten by the capped list -> consumers see fewer events as "complete"; force + failed refresh -> cache null.
   - Damage to the engine: Line lookups miss listed events (worse completeness than available), a failed refresh blanks the slate, and long sessions accumulate memory.
   - Permanent fix: Route both writers through single bbSpListStore/bbSpEventStore helpers that keep the BETTER entry (complete beats capped, newer beats older), never null the list before a successful replacement, and bound the event cache (~400 entries LRU). Test: a capped fast result must not replace a complete list; a failed forced refresh must keep the previous list; the event cache must evict beyond the cap.
   - Improvement after the fix: One consistent list cache with monotonic quality and bounded memory.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

Two list retrieval functions write the same cache using different in-flight guards and different completeness semantics. A capped fast result can overwrite a complete result. Forced refresh clears the known-good list before the replacement succeeds. The event cache has no eviction policy.

### C. My own recommended fix

**Corrected fix:** route writes through one quality-aware cache commit helper. A complete list must not be replaced by a capped one; keep the previous list during refresh and replace it only after a valid response. Add bounded LRU/TTL eviction to the event cache. Test complete-then-capped overlap, failed forced refresh, newer complete response and event-cache growth.

---

## Issue 93 — Slate preloading can ingest previous-league fixtures under a new league key

### A. Original issue and original fix (as submitted)

1. [Medium] [CONFIRMED BUG] Slate preloading posts the previous league's fixtures under the new league key

- Location: bb-fetch.js: bbPreloadSlate (1754-1766) returns EARLY at `if (!lk) return;` leaving `__bbSlate.fx` from the previous league; bbSlateSporty (1800-1809) sets `__bbSlate.lk = lk` for EVERY league (no eligibility check) without touching fx; bbSlateTimer (1811-1825) fires every 90 s: `cur === lk` now matches, `caps.packs && __bbSlate.fx.length` uses the OLD league's fixture ids -> bbSlateFetch(newLk, oldFx) -> bbPackIngest stores under newLk-prefixed keys.
   - Why it's an issue: League switch leaves the fixture list stale; the timer then ingests the old league's fixtures under the new league's keys - cross-league data contamination in the pack store.
   - Proof: Hand-computed: switch NBA -> EuroLeague; timer fires; fx still holds NBA ids; bbSlateFetch("euro", nbaFx) -> packs keyed euro-* contain NBA fixture payloads.
   - Damage to the engine: Pack data for the new league contains the previous league's fixtures, polluting pack-based lookups for that league until overwritten.
   - Permanent fix: Clear `__bbSlate.fx` and stop the timer whenever `lk` changes (reset both in bbPreloadSlate's early-return path and in bbSlateSporty before setting the new key). Test: switch leagues and assert __bbSlate.fx is empty and no pack ingest occurs until the new league's fixtures load.
   - Improvement after the fix: Slate packs always belong to the league whose key they are stored under.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH A GENERATION/LEAGUE FENCE.**

When the preloader receives an unsupported/empty league, it returns without clearing the previously populated fixture list. The Sporty preload path can set the shared league key for every league without verifying that its fixture list belongs to that league. The periodic timer can then use old fixture IDs while storing under the new league’s prefix.

### C. My own recommended fix

**Corrected fix:** when league identity changes, atomically fence fixture IDs, pack data and timer ownership until the new league’s fixture list has loaded and been validated. Store the league key alongside each fixture list and verify equality before fetch/ingest. Test NBA-to-Euro switch, unsupported league, slow previous response and timer tick during transition.

---

## Issue 94 — Proxy fetch can throw “direct skipped” instead of the worker failure

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] proxyFetch discards the real worker error when the direct attempt was previously skipped

- Location: bb-fetch.js, _bbRdProxyFetchNet, final line ~466: `throw directErr || workerErr;` - when direct was CORS-blocked earlier (directErr = "direct skipped ...") and the worker also failed, the real worker error is discarded and a meaningless "direct skipped" string is thrown.
   - Why it's an issue: The error that actually matters (why the worker/proxy failed) is replaced by a status message about an attempt that was never made - error masking that misdirects diagnosis. (Two sibling sub-claims about signal propagation and pack TTL were checked and are correct behaviour by design: the shared global signal is intentional, and bbPackNetGet's 120 s TTL explicitly skips /teams/schedule URLs and as-of replay mode.)
   - Proof: Hand-computed: direct skipped (CORS policy) -> worker returns 500 -> throw directErr = "direct skipped..." -> caller logs a CORS message for a worker failure.
   - Damage to the engine: Failures of the primary worker path are misreported as direct-attempt issues; debugging and status reporting point at the wrong cause.
   - Permanent fix: Combine the errors: `throw new Error("proxy fetch failed: " + (workerErr && workerErr.message ? workerErr.message : String(workerErr)) + (directErr ? " (direct: " + directErr + ")" : ""));` so the primary cause leads. Test: force a worker failure with direct skipped; assert the thrown message names the worker error first; a worker success must be unaffected.
   - Improvement after the fix: Failure messages identify the real cause of the failed fetch chain.

### B. My independent verification and assessment

**Verdict: CONFIRMED ERROR-MASKING BUG. PROPOSED FIX: CORRECT.**

The final throw prefers `directErr` over `workerErr`. When the direct request was not attempted and `directErr` is only a status message, a real worker 500/timeout is hidden and debugging is directed at the wrong path.

### C. My own recommended fix

**Corrected fix:** make the worker failure primary when the worker request was attempted; attach the direct attempt’s skipped/failed status as secondary context. Preserve the original Error object/cause and status. Test direct skipped + worker 500, direct CORS failure + worker failure, direct success and worker success.

---

## Issue 95 — Fetch timeout ends at response headers, not after body parsing

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] Request timeouts stop at response headers - a stalled response body hangs the caller forever and keeps in-flight locks set

- Location: bb-fetch.js, bbFetchT (62-68): the abort timer is cleared in .finally when fetch RESOLVES (i.e. at response headers); bbSportyJson (70) then does `await res.json()` with NO timer - a server that sends headers and stalls the body leaves bbSportyJson/bbWorkerRequest hanging forever, keeping in-flight locks set.
   - Why it's an issue: The timeout protects only the header phase; the body phase is unbounded, so the "timeout discipline" of the fetch layer does not actually bound request duration.
   - Proof: Hand-computed: server sends 200 headers then never completes the body -> fetch resolves -> timer cleared -> res.json() awaits indefinitely -> the in-flight lock set before the call is never released.
   - Damage to the engine: One stalled response permanently occupies the in-flight slot and the caller's continuation, blocking retries and dependent work until reload.
   - Permanent fix: Move body reading inside the timeout: rewrite bbFetchT to race the body read (`res.clone().text()` consumed by the caller via the buffered text, or read inside the raced promise) against the same timer, chaining the outer signal, and clear the timer only after the body settles. Test: stub a response with headers and a never-resolving body; assert the call rejects at the timeout and the in-flight lock is released; normal fast responses unchanged.
   - Improvement after the fix: Request duration is bounded end-to-end; stalled bodies can no longer wedge the fetch layer.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT OBJECTIVE; BODY READ MUST SHARE THE DEADLINE.**

The timeout is cleared when `fetch()` resolves with response headers. Callers then perform `res.json()` separately. A server can send headers and never finish the body, leaving the body reader and caller-held in-flight lock pending without the timeout.

### C. My own recommended fix

**Corrected fix:** keep the deadline active through body consumption. Prefer a helper that performs fetch and body parsing within the timed operation, propagating cancellation to the fetch and stream reader. If the API must return a `Response`, expose a timed body-reader wrapper and do not clear the deadline until the body settles. Test headers-then-stalled-body, malformed JSON, slow valid body and abort cleanup.

---

## Issue 96 — Live fetch leaks abort listeners and continues after cancellation

### A. Original issue and original fix (as submitted)

1. [Medium] [PERFORMANCE RISK] bbLiveFetchJson leaks abort listeners, ignores pre-aborted signals, and issues proxy requests after cancellation

- Location: bb-fetch.js, bbLiveFetchJson (718-733): `signal.addEventListener("abort", () => ctrl.abort(), { once: true })` - removed only when FIRED, so a session-long poll signal accumulates one closure per poll that never fires; no pre-abort check before starting; the catch falls back to proxyFetch even when the caller aborted.
   - Why it's an issue: Three lifecycle defects in the live-poll fetch path: listener accumulation on a long-lived signal, wasted work on an already-cancelled poll, and a proxy request issued after the caller cancelled.
   - Proof: Hand-computed: N polls on one signal -> N abort closures retained; abort() called before the fetch -> fetch still starts; a network error after cancel -> proxyFetch runs despite signal.aborted.
   - Damage to the engine: Memory growth on long polling sessions and wasted post-cancel requests against the worker/proxy.
   - Permanent fix: Check `signal.aborted` before starting; use a named handler removed in a finally; skip the proxy fallback when `signal.aborted` is true. Test: run 50 polls on one signal and assert only the active handler exists; abort before the call and assert no fetch; a post-cancel network error must not trigger proxyFetch.
   - Improvement after the fix: The live-poll fetch respects cancellation fully and retains no per-poll listeners.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The helper adds an anonymous abort listener and removes no listener if the signal never fires. Reusing a long-lived signal across polls can accumulate closures. It does not short-circuit when the signal is already aborted, and its catch path may issue a proxy fallback after cancellation.

### C. My own recommended fix

**Corrected fix:** pre-check `signal.aborted`; use a named listener; remove it in `finally`; and do not initiate fallback work after cancellation. Distinguish cancellation from network errors. Test repeated successful polls on one long-lived signal, pre-aborted call, abort during direct fetch and abort before proxy fallback.

---

## Issue 97 — DataCloneError retry loses the original timeout/signal

### A. Original issue and original fix (as submitted)

1. [Medium] [SILENT FAILURE] fetchTrackerJson's clone-error retry has no signal or timeout and can hang the sync path forever

- Location: bb-fetch.js, lines 498-532: the DataCloneError retry (515-520) re-fetches WITHOUT a signal - the armed timer aborts only the FIRST controller, so the retry can hang indefinitely (the finally clears the timer only after it settles).
   - Why it's an issue: The retry path loses the timeout discipline of the first attempt: the timer aborts controller 1 only, so if the cloned retry fetch stalls, nothing ever aborts it.
   - Proof: Hand-computed: first fetch throws DataCloneError -> retry without controller -> server stalls -> no timer applies -> await hangs forever; the sync await never resolves or rejects.
   - Damage to the engine: A rare retry can hang the tracker sync path forever, leaving the hydrate/backup flow stuck with no error surfaced.
   - Permanent fix: Give the retry its own AbortController and timer (or reuse the same controller/signal). Test: force a DataCloneError then a stalled response; assert the retry rejects at the timeout instead of hanging.
   - Improvement after the fix: The retry path is bounded by the same timeout discipline as the primary path, so a stalled retry surfaces as an error instead of a permanent hang.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The clone-error retry creates a second fetch without the signal armed for the first attempt. The original timer controls only the first controller, so a stalled retry can wait indefinitely.

### C. My own recommended fix

**Corrected fix:** tie each attempt to one overall deadline, with a fresh controller per retry or a still-valid shared signal. Do not reset the budget without limit. Test DataCloneError followed by stalled body, second-attempt success and repeated DataCloneError.

---

## Issue 98 — NCAA global request queue can continue after its fixture run is stale

### A. Original issue and original fix (as submitted)

1. [Medium] [PERFORMANCE RISK] The NCAA request queue is global, paced, and uncancellable - up to ~1000 serialised requests keep running after the triggering run goes stale

- Location: bb-fetch.js, bbNCAARequest (2809-2820): one global BB_NCAA_REQUEST_QUEUE, 430 ms pacing, tasks chained with `.catch(() => null)`; no cancellation when the triggering run goes stale; bbNCAAFetchHistory queues `periodCandidates = games.slice(0, 500)` (3649) x up to 2 endpoints each -> worst case ~1000 serialised requests (~7 min).
   - Why it's an issue: A worst-case history fetch enqueues seven minutes of serialised requests that continue after the user switched fixtures; the loop's early break (5 valid markets) does not trigger when halves never validate.
   - Proof: Hand-computed: 500 games x 2 endpoints -> 1000 queued tasks at 430 ms -> ~430 s of queue occupancy affecting every subsequent NCAA request in the session.
   - Damage to the engine: Stale runs monopolise the shared NCAA queue, delaying the current fixture's requests by minutes (PERFORMANCE RISK in a shared resource).
   - Permanent fix: Add a cancellation check inside the loop (skip queueing when `window.__abortSignal.aborted` or the run's generation is stale) and cap periodCandidates lower for the enrichment pass. Test: start a large history fetch, switch fixtures mid-run, and assert the queue drains the stale tasks without enqueueing more; the 5-valid-markets break still applies.
   - Improvement after the fix: NCAA background fetching stops with its triggering run instead of occupying the shared queue.

### B. My independent verification and assessment

**Verdict: CONFIRMED PERFORMANCE RISK; MAXIMUM DURATION IS A BOUND, NOT A TYPICAL RUN. PROPOSED FIX: CORRECT WITH PER-RUN CANCELLATION.**

The NCAA request queue is global, serial and paced. The history builder can enqueue up to two requests per candidate; a stale fixture run does not necessarily cancel work already queued. At the maximum cited count, the queue can occupy several minutes and delay the new fixture’s data retrieval.

### C. My own recommended fix

**Corrected fix:** attach a run-generation/cancellation token to each queued task and check it immediately before issuing the request. Stop adding candidates when the run becomes stale, and use a bounded candidate budget tied to missing-data needs. Avoid cancelling unrelated requests from the current run. Test fixture switch mid-enqueue, stale tasks skipped, current fixture not starved and valid enrichment still possible.

---

## Issue 99 — Sportradar seasons are hard-coded and the loader reads at most two IDs

### A. Original issue and original fix (as submitted)

1. [Medium] [DESIGN FLAW] Sportradar season ids are hard-coded and the loader reads only the first two, so new seasons require a file edit

- Location: bb-fetch.js, SR_LEAGUES (6890): every league's `sids` are literal season ids; srSeasonIds returns them verbatim (7151-7155); srSeasonMatches loads only `allIds.slice(0, 2)` (7163).
   - Why it's an issue: A new season appears only after editing the file and prepending its id, and even then only two seasons are ever loaded - a static configuration where the contract calls for provider-driven seasons.
   - Proof: Hand-computed: add a 2027 season on the provider -> sids unchanged -> 2027 never requested; add the id -> slice(0,2) loads 2027 and 2026 only.
   - Damage to the engine: Sportradar leagues silently lose the current season until a manual edit, and older seasons beyond two are never available for H2H/history.
   - Permanent fix: Query the provider's season list for each league and fall back to the hard-coded sids on failure; load seasons until the history window is satisfied instead of a fixed slice(0,2). Test: with a stubbed season list the loader requests the listed seasons; on list failure the hard-coded sids are used; more than two seasons load when the window requires them.
   - Improvement after the fix: Sportradar season coverage follows the provider instead of the file.

### B. My independent verification and assessment

**Final verdict: SOURCE BEHAVIOUR CONFIRMED; PROVIDER-DRIVEN SEASON DISCOVERY IS AVAILABLE, BUT THE REQUIRED HISTORY DEPTH MUST BE CONFIGURED.**

The source keeps literal season IDs in `SR_LEAGUES`, returns them through the helper, and `srSeasonMatches()` loads only `allIds.slice(0, 2)`. Therefore a new season is not discovered automatically and only two configured IDs are loaded.

The earlier caveat “if a reliable endpoint exists” can now be narrowed: Sportradar documents a Global Basketball Seasons endpoint and states that the global list returns at most three seasons per competition, including the current/new season. Its Global Basketball FAQ says to use the Competition Seasons endpoint to locate a `season_id` for historical queries. This establishes a provider-supported discovery route, subject to API access level and the competition's actual coverage. It does not prove that unlimited historical seasons are available from the global endpoint.

Sources: [Sportradar Global Basketball Seasons](https://developer.sportradar.com/basketball/reference/global-basketball-seasons) and [Sportradar Global Basketball FAQ](https://developer.sportradar.com/basketball/reference/global-basketball-faq), accessed 2026-11-30.

### C. My own recommended fix

Add provider-driven season discovery using the supported seasons metadata endpoints, subject to the configured API access level. For each competition, obtain available season IDs, sort them chronologically, then request only the seasons needed to satisfy the engine's declared history sample/window. Keep the current static `sids` as a fallback when discovery fails or the provider plan does not expose a needed season. Do not assume the global endpoint alone supplies unlimited history; use the competition-specific season list for historical season IDs where supported.

Keep an explicit cap/history-depth policy so the loader does not fetch every historical season without reason. Surface partial season-fetch failures and do not cache an incomplete bundle as complete. **Regression tests:** provider discovery returns a newly created season and selects it; historical season metadata supplies older season IDs when needed; discovery failure falls back to static IDs; an unavailable season is reported as partial; and the loader requests only the number of seasons needed by the configured history requirement.
---

## Issue 100 — Durable restore can reload repeatedly when storage remains unavailable

### A. Original issue and original fix (as submitted)

1. [Low] [DATA INTEGRITY RISK] bbDurable restore triggers a page reload that can loop every 2 minutes under persistent storage failure

- Location: index.html, hydrate(), lines ~285-292: `if (restored.length) { var last = ...sessionStorage "BB_DUR_RELOAD"...; if (now() - last > 120000) { ... setTimeout(function () { try { location.reload(); } catch (_e) {} }, 150); } }` — if localStorage.setItem keeps throwing (persistent quota/policy), each reload re-restores from IndexedDB and reloads again once per 120 s indefinitely.
   - Why it's an issue: The reload loop guard is a 2-minute window, not a one-shot flag; a permanent localStorage failure produces endless reload cycles with the app never usable.
   - Proof: Hand-computed path: quota failure -> lsSet throws -> overflow[k] = rec.v (restore still counted in `restored`) -> reload; after 120 s the same state repeats.
   - Damage to the engine: On affected browsers (private mode with quota 0 in some old engines, corrupt profile), the app becomes a reload loop.
   - Permanent fix: Make it one-shot per storage lifetime: after the first reload, set a permanent marker (localStorage "BB_DUR_RELOADED_ONCE" = "1") and skip further auto-reloads if it is already set (clear it on a successful lsSet). Test: simulate lsSet always throwing; assert exactly one automatic reload occurs.
   - Improvement after the fix: Restore-once semantics; no reload loops under persistent storage failure.

### B. My independent verification and assessment

**Verdict: CONFIRMED RECURRENT-RELOAD RISK. PROPOSED FIX: NOT ROBUST IF IT RELIES ONLY ON localStorage.**

The restore path uses a two-minute timestamp guard. If the same storage failure persists, the next reload can restore the same data and schedule another reload after the guard expires. If localStorage is the failing component, a localStorage marker cannot reliably stop the cycle.

### C. My own recommended fix

**Corrected fix:** use a session-scoped one-shot guard in `sessionStorage`, and if that also fails, disable automatic restore reload for that session. Better still, after a restore attempt, do not reload merely because overflow data remains; surface a degraded-storage warning and continue in fallback/read-only mode. Test localStorage always throwing, sessionStorage throwing, one successful reload and normal restore.

---

## Issue 101 — Service worker returns a 504 JavaScript stub when the provider script is unavailable

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Service worker serves a 504-status JavaScript stub when bb-fetch.js cannot be fetched

- Location: sw.js, handleScript, last lines: `return new Response("/* offline: script unavailable */", { status: 504, statusText: "Offline", headers: { "Content-Type": "text/javascript" } });`
   - Why it's an issue: A non-ok SW-provided response fails script loading, so the page renders but the entire provider layer is missing; the engine then fails with cascading undefined-function errors instead of a clear offline state (the crafted offline HTML page exists for navigations but not for the script).
   - Proof: Hand-computed: fetch event for /bb-fetch.js with no network and no cache (first run) reaches this return; browsers treat !ok SW responses as load failures.
   - Damage to the engine: On first-offline loads the app appears broken with console errors rather than the designed offline page.
   - Permanent fix: Cache bb-fetch.js successfully at install (it is in APP_SCRIPTS; ensure cache.add succeeds — see the icon-precache defect) and return `caches.match(req.url)` before attempting network, or return the stub with `status: 200` so a controlled error message is at least loadable. Test: offline with cold cache → navigation shows the offline page; warm cache → app loads fully from cache.
   - Improvement after the fix: Offline behavior degrades gracefully instead of cascading.

### B. My independent verification and assessment

**Final verdict: REPORTED AS CONFIRMED BY THE SECOND MODEL'S REMOTE REPOSITORY CHECK; NOT INDEPENDENTLY REPRODUCIBLE FROM THE TWO ATTACHED ARCHIVES.**

The second model reports that it inspected `sw.js` in its later repository checkout and found `handleScript` returning a 504 JavaScript response when no valid cached/network script is available. That is consistent with the submitted finding. However, our supplied `BB.zip` and `bb-fetch.zip` contain only `BB.txt` and `bb-fetch.js`; `sw.js` is absent. Therefore the reported remote result is corroboration from the other review, not a direct source check in this audit baseline. The effect on browser boot also needs a cold-cache browser test.

### C. My own recommended fix

Before patching, compare the deployed `sw.js` at the exact target commit. If the reported 504 fallback is present, prefer returning a cached valid script or presenting an explicit offline/unavailable state that prevents partial engine boot. Do not simply change 504 to 200 while returning a no-op JavaScript stub; that can make script loading appear successful while leaving provider functions undefined.

**Regression tests:** cold-cache offline navigation; warm-cache offline load; no-cache provider script failure; ensure the application presents a coherent offline state rather than an apparently active but incomplete engine.
---

## Issue 102 — Service worker precaches missing icons and manifest lacks standard PWA icons

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Service worker precaches icon files that do not exist; manifest has no 192/512 PNG icons

- Location: sw.js, line 3: `const APP_SHELL = ["./manifest.json", "./apple-touch-icon.png", "./icon-192.png", "./favicon-32.png"].concat(APP_SCRIPTS);` — the repo contains none of these PNGs (only A7358954-...JPG); manifest.json icons array contains a single 1024x1024 image/jpeg entry with purpose "any".
   - Why it's an issue: Three cache.add calls always fail (silently caught); PWA install prompts degrade without 192/512 icons; maskable icon missing.
   - Proof: Executed: `ls` of the repo shows no PNG files; sw.js requests them at install.
   - Damage to the engine: Reduced installability and broken icon references on some platforms; offline shell has no icons.
   - Permanent fix: Add icon-192.png/icon-512.png (and favicon-32.png), list them in manifest.json with "purpose": "any maskable", and precache exactly the files that exist. Test: Lighthouse PWA installability passes; install succeeds with correct icons.
   - Improvement after the fix: Clean install experience; no failing precache requests.

### B. My independent verification and assessment

**Final verdict: REPORTED AS CONFIRMED BY THE SECOND MODEL'S REMOTE REPOSITORY CHECK; NOT INDEPENDENTLY REPRODUCIBLE FROM THE TWO ATTACHED ARCHIVES.**

The second model reports that its repository checkout contained a service-worker precache list referencing `apple-touch-icon.png`, `icon-192.png` and `favicon-32.png`, while those PNGs were absent and the manifest contained only a 1024px JPEG icon. That is specific corroboration. The attached archives do not include `sw.js`, `manifest.json`, or the project asset directory, so this review cannot independently verify that those files are absent from the full deployed repository. The issue is therefore accepted as a remote-checkout finding but still requires the exact deployment tree for reproducibility.

### C. My own recommended fix

At the exact deployed commit, inventory every `APP_SHELL` and manifest asset. Either add valid 192px and 512px PNG icons (and any required touch/favicon assets) or remove references to assets that are not shipped. Ensure the manifest describes actual image MIME types/dimensions and includes `any`/`maskable` purpose only when the image supports it. Test installability, icon rendering, service-worker installation and offline cache population on the supported browsers. Do not generate or commit speculative icon assets without the expected brand artwork.
---

## Issue 103 — Handicap refresh interval invokes refresh work every 1.5 seconds while visible

### A. Original issue and original fix (as submitted)

1. [Low] [PERFORMANCE RISK] Handicap field refresh timer re-runs bbMmView/bbMmHandicapMain every 1.5 s while the tab is visible

- Location: index.html, line 53780: `try { setInterval(function () { if (!document.hidden && typeof bbRefreshHandicapField === "function") bbRefreshHandicapField(); }, 1500); } catch (_hcpTimer) {}`
   - Why it's an issue: The timer does carry a `document.hidden` guard (verified in source), so hidden tabs are not polled; the residual concern is that while the tab is visible `bbRefreshHandicapField` fires unconditionally every 1500 ms, re-parsing the SportyBet ladder and re-running bbMmView/bbMmHandicapMain on each tick even when neither the fixture nor the lines changed.
   - Proof: Executed (read of the quoted line): the callback is guarded by `!document.hidden` and otherwise fires at a fixed 1500 ms period with no change detection.
   - Damage to the engine: No wrong results; constant main-thread wakeups on mobile (CPU/battery cost) during every visible session.
   - Permanent fix: Raise the interval to 5000 ms or trigger the refresh on fixture-change/lines-loaded events instead of polling. Test: verify the handicap input still updates when lines load or change; CPU profile shows no 1.5 s wakeups.
   - Improvement after the fix: Identical UX with far fewer wakeups and no repeated re-parsing of unchanged ladders.

### B. My independent verification and assessment

**Verdict: INTERVAL CONFIRMED; PERFORMANCE IMPACT PARTLY ESTABLISHED. PROPOSED FIX: REASONABLE BUT SHOULD BE MEASURED.**

The timer calls `bbRefreshHandicapField` every 1,500 ms whenever the document is visible. Each call obtains `bbMmView()` and `bbMmHandicapMain(view)` before comparing the resulting line with the current input value; the equality check avoids a redundant DOM assignment but does not avoid the repeated view/ladder calculation. The source proves frequent polling and repeated parsing, but not a measured CPU/battery cost.

### C. My own recommended fix

**Corrected fix:** cache a signature of fixture identity and SportyBet market data, and skip `bbMmView`/`bbMmHandicapMain` when it has not changed. Prefer line-loaded/fixture-change events with a slower safety poll. A 5-second interval is a reasonable fallback but should be evaluated against line freshness. Test new line arrival, line change, fixture switch and visible/hidden state; profile actual main-thread cost.

---

## Issue 104 — Charset declaration appears late in the document head

### A. Original issue and original fix (as submitted)

1. [Low] [DESIGN FLAW] <meta charset="UTF-8"> declared ~500 lines into the document

- Location: index.html, line ~503: `<meta charset="UTF-8" />` appears after two large script blocks and hundreds of lines of CSS (bytes 0-~20k decoded with the default charset if no HTTP header present).
   - Why it's an issue: If the page is served without a charset HTTP header (not the case on GitHub Pages, which sends UTF-8), the leading script/CSS bytes decode as windows-1252 and the late charset switch re-parses; non-ASCII content in early lines could corrupt.
   - Proof: Hand-computed: charset meta position verified by grep (first 500 lines contain no charset declaration).
   - Damage to the engine: Latent; only when hosted somewhere that omits the header.
   - Permanent fix: Move `<meta charset="UTF-8">` to line 2, immediately after <!DOCTYPE html><html>. Test: view-source shows charset first; accented team names render correctly when served without charset header.
   - Improvement after the fix: Encoding is correct regardless of host headers.

### B. My independent verification and assessment

**Verdict: CONFIRMED DESIGN/ROBUSTNESS ISSUE; HOST-DEPENDENT. PROPOSED FIX: CORRECT.**

The UTF-8 charset declaration appears hundreds of lines after document start, following substantial script/style content. If no UTF-8 HTTP header or BOM is sent, a late declaration may be outside the browser’s early encoding prescan window and can lead to incorrect decoding/reparse behaviour. A host that already sends the correct header mitigates the issue but does not make the document well-structured.

### C. My own recommended fix

**Corrected fix:** place `<meta charset="UTF-8">` immediately after the opening `<head>` and before scripts/styles. Verify the deployed response header remains UTF-8. Test accented/Unicode team names with and without an explicit response charset in a controlled local server.

---

## Issue 105 — `bbActualForPick` is unused and has stale winner/market handling

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] bbActualForPick is dead code whose winner branch can never fire and whose market coverage is stale

- Location: index.html, bbActualForPick, lines 864-877: `function bbActualForPick(p) { try { { const _qm = ...; if (_qm === "hq" || _qm === "lq" || /^q[1-4]$/.test(_qm) || /^q1_team_[ab]$/.test(_qm)) { ... } } const _rawScore = String(p && p.actualScore == null ? "" : p.actualScore).trim(); if (!/^\d+\s*-\s*\d+$/.test(_rawScore)) return null; ... if (mk === "winner") return a - b; } catch (_e) {} return null; }`.
   - Why it's an issue: The function has zero callers (grep across index.html and bb-fetch.js), and it is wrong if ever adopted: its `winner` branch requires `actualScore` to match `/^\d+\s*-\s*\d+$/`, but settlement stores winner results as the text "Home"/"Away"/"Tie" (settlement winner branch, ~30820-30830), so it would return null for every winner pick; it also has no `handicap`, `h2`, `w_ou`, or team-h2 handling, diverging from the maintained `actualForMarket` (15629) and `bbALLegacyActualValue` (47649).
   - Proof: Executed: `grep -n "bbActualForPick" index.html bb-fetch.js` → one hit (the definition only); harness execution `bbActualForPick({marketKey:"winner", actualScore:"Home"})` → null (the regex rejects the stored format).
   - Damage to the engine: None at runtime today; it is a latent trap — any future caller wiring learning to it would silently null out every winner record and half the markets.
   - Permanent fix: Delete the function (lines 864-877); the live paths already use `actualForMarket` (15629) and `bbALLegacyActualValue` (47649). Test: after deletion, run the engine smoke path (generate picks for a fixture, settle them, run `calculateCalibrationMetrics`) and assert no reference error and identical calibration output; `grep -n "bbActualForPick"` must return nothing.
   - Improvement after the fix: The codebase has a single maintained actual-value mapping instead of a stale divergent copy that future changes could accidentally wire in.

### B. My independent verification and assessment

**Verdict: DEAD INTERNALLY IN THE SUPPLIED FILES; LATENT CONTRACT DEFECT CONFIRMED. PROPOSED FIX: DELETE ONLY AFTER GLOBAL-CONSUMER CHECK.**

The function has no call sites in the supplied source. Its scoreline guard rejects text results such as `Home` before the winner branch, and the function does not cover the full market set supported by the maintained `actualForMarket` and learner legacy mapper. The immediate runtime impact is therefore zero within the inspected files, but wiring it later would produce null/incorrect actuals.

### C. My own recommended fix

**Corrected fix:** remove it if no HTML inline handler, external script, browser integration or consumer outside the two uploaded files references it. Otherwise make it a thin delegate to the maintained canonical actual-value function. Test all market families, including winner, handicap, WOU, H2, quarters and team markets. A source-only grep is not proof that no external integration uses a globally visible function.

---

## Issue 106 — Advanced pace projection is computed but not served by FT projection

### A. Original issue and original fix (as submitted)

1. [Low] [DESIGN FLAW] Advanced pace-adjusted projection is computed then discarded in computeFTProjection, with a contradictory provenance flag

- Location: index.html, computeFTProjection, lines 36427-36431: `if (_advancedEligibilityFT.eligible) { _advancedProjectionFT = bbP2ApplyThinSampleGate(bbComputePaceAdjustedMatchupProjection(_advancedEligibilityFT.series.A, _advancedEligibilityFT.series.B, getLeagueRegulationMinutes(league), _ctxRoot, "ft")); if (_advancedProjectionFT.eligible) { _advancedStatsUsedFT = false; } }` and the debug record at lines 36433-36435 `advancedStatsUsed: _advancedStatsUsedFT, source: _advancedStatsUsedFT ? "verified_boxscore_possessions" : "score_input_fallback",`.
   - Why it's an issue: The pace/possession projection (`bbComputePaceAdjustedMatchupProjection`) is computed whenever advanced stats are eligible, but the inner branch assigns `_advancedStatsUsedFT = false` and the projected values are never blended into `aS`/`bS` (which come from `_scoreBenchmark50_50`), so the computation is discarded while the debug log reports `score_input_fallback` with a full set of advanced-diagnostic fields attached. The only surviving use is the meta label `CHALLENGER_ONLY_NOT_SERVED`.
   - Proof: Hand-computed code path: when `_advancedEligibilityFT.eligible` is true and `_advancedProjectionFT.eligible` true → `_advancedStatsUsedFT` set false; no later read of `_advancedProjectionFT`'s projected means affects `aS`/`bS`/`projAFT` (the only downstream read is `_multiHorizonFT.advanced` for labels at ~36437). The full matchup projection is therefore pure wasted computation per pick.
   - Damage to the engine: Wasted main-thread computation on every FT projection for eligible fixtures, and a provenance trail (debug + meta) that contradicts the model actually used — a maintenance hazard making it look like verified boxscore possessions feed the projection when they never do.
   - Permanent fix: Skip the discarded computation and keep only the cheap eligibility label: replace the block with `if (_advancedEligibilityFT.eligible) { _advancedProjectionFT = { eligible: true, multiHorizon: null, reason: "CHALLENGER_ONLY_NOT_SERVED" }; _advancedStatsUsedFT = false; }` (the decided fix keeps the currently served score-input behaviour). Test: run `computeFTProjection` for an advanced-eligible fixture before and after the change and assert identical `projAFT`/`projBFT`/`ftEdge` and identical pick output; assert the debug record's advanced fields degrade gracefully (nulls) and no exception is thrown for fixtures that were eligible.
   - Improvement after the fix: FT projections no longer run an unused pace/possession model per pick, and the engine's provenance labels match what actually produced the numbers.

### B. My independent verification and assessment

**Verdict: CONFIRMED UNUSED COMPUTATION / PROVENANCE CONFUSION; NOT A WRONG-OUTPUT DEFECT TODAY. PROPOSED FIX: CORRECT IF CHALLENGER-ONLY STATUS IS PRESERVED.**

The eligible advanced-stat branch calls the pace-adjusted matchup projection, then explicitly keeps `_advancedStatsUsedFT` false. The calculated projection does not replace/blend the served `aS`/`bS` values; downstream references are diagnostic/challenger metadata. The source therefore performs work whose result is not used for the served FT forecast and labels the output as score-input fallback.

### C. My own recommended fix

**Corrected fix:** either remove the expensive projection calculation while keeping a lightweight eligibility/challenger diagnostic, or deliberately integrate it only after validation and a defined blending policy. Do not report advanced stats as served when they are not. Test that removing the unused calculation leaves FT projections/edges/picks byte-for-byte unchanged and preserves diagnostic meaning.

---

## Issue 107 — `bbSetClosing` is internally unused and duplicates CLV sign logic

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] bbSetClosing is dead code duplicating computeClv CLV sign logic with a different side-matching convention

- Location: index.html, bbSetClosing, lines 4133-4148
   - Why it's an issue: `function bbSetClosing(pickIdOrSignature, closingLine)` has zero callers in index.html, bb-fetch.js, sw.js, and no inline handler references. It duplicates the CLV sign logic of computeClv (index.html:25240) with a different side-matching scheme (`startsWith("over")` vs computeClv's exact equality), so if ever wired up it forms a divergent sibling path that can drift from computeClv's convention. (Note: its sign convention itself was checked and matches computeClv — the defect is duplication + dead code, not a sign flip.) Status detail: dead code.
   - Proof: Executed `grep -n "bbSetClosing" index.html bb-fetch.js sw.js` → only line 4133 (definition). Unreachable from any live path.
   - Damage to the engine: none today; latent risk of a second, divergent CLV writer being adopted later.
   - Permanent fix: delete bbSetClosing (lines 4133-4148) or replace its clv assignment with `pick.clv = typeof computeClv === "function" ? computeClv(String(pick.side || pick.pick || ""), lineAtPick, closing) : null;` so a future caller cannot reintroduce a divergent convention.
   - Improvement after the fix: single CLV convention (computeClv) with no duplicate logic to drift.

### B. My independent verification and assessment

**Verdict: DEAD INTERNAL CODE; LATENT DUPLICATION RISK. PROPOSED FIX: DELEGATE RATHER THAN DELETE IF API COMPATIBILITY MATTERS.**

The function has no call sites in the supplied files and duplicates CLV assignment logic from `computeClv` with a different side-matching convention. Its current sign calculation is not shown to be wrong, but the duplicate can drift if a future caller adopts it.

### C. My own recommended fix

**Corrected fix:** delete only after checking external/global consumers, or retain a compatibility wrapper that delegates to `computeClv` and uses one market-side parser. Test over/under, team side, exact side names and unsupported side values. There is no immediate live-path defect established.

---

## Issue 108 — Unused registries and learned-recency persistence helpers remain in the source

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Dead registries and dead learned-recency persistence pair (BB_LOCK_REGISTRY, MODEL_CONFIG, saveLearnedRecencyWeights/getLearnedRecencyWeights)

- Location: index.html, BB_LOCK_REGISTRY line 8626; MODEL_CONFIG lines 12471-12472; saveLearnedRecencyWeights lines 16321-16347; getLearnedRecencyWeights lines 16350-16353; and bbRepairWrong1HSettlements (line 25906, hard-disabled with a bare `if (true) return 0;` yet still invoked at line 25961)
   - Why it's an issue: `const BB_LOCK_REGISTRY = Object.freeze(["LOCK-1",...,"LOCK-6",...])` (8626) has exactly one occurrence in the entire codebase — its definition; no reader. `const MODEL_CONFIG = { };` (12471-12472) is an empty object with zero references. `saveLearnedRecencyWeights` (16321) has zero callers, and its storage keys `learned_recency_weights_<scope>[_<silo>]` (16338-16340) are written by nothing else and read by nothing; its sibling getter `getLearnedRecencyWeights` (16350-16353) has zero callers and ignores its arguments entirely (`void league; void marketSilo; return Array(5).fill(1);`) — a stub that would return flat weights even if wired up. Sibling MODEL_TUNING (12473) is NOT dead (typeof probe at 21431, probe map at 50989) and is excluded. Status detail: dead code.
   - Proof: Executed: `grep -n "BB_LOCK_REGISTRY" index.html bb-fetch.js sw.js` → 1 hit (definition); `grep -n "MODEL_CONFIG"` → 1 hit (definition); `grep -n "saveLearnedRecencyWeights\|getLearnedRecencyWeights\|learned_recency_weights" index.html bb-fetch.js` → only the definitions and their internal strings; no caller, no reader of the storage keys.
   - Damage to the engine: none at runtime; dead registries and a dead recency-weights persistence pair mislead future maintenance (BB_LOCK_REGISTRY implies a lock inventory the engine does not enforce; the learned-recency pair implies a learning feedback that does not exist).
   - Permanent fix: delete lines 8626+ (the whole BB_LOCK_REGISTRY const), 12471-12472, and 16321-16353 (both functions). Test: engine smoke path (load, generate picks, settle, run calibration) with no reference error; greps return nothing.
   - Improvement after the fix: no phantom lock inventory, empty config shell, or fake learning API.

### B. My independent verification and assessment

**Verdict: DEAD/INERT CODE CONFIRMED IN THE SUPPLIED SOURCE; CLEANUP RISK LOW. PROPOSED FIX: CONDITIONAL.**

`BB_LOCK_REGISTRY` and the empty `MODEL_CONFIG` have no readers in the uploaded files. The learned-recency save helper has no internal callers; its getter is a stub that returns equal weights and ignores its arguments. The 1H settlement repair helper also contains an unconditional early return, so its remaining body is unreachable from the cited call.

### C. My own recommended fix

**Corrected fix:** remove genuinely dead definitions only after checking whether the global names are part of a public debug/console integration or are referenced by omitted scripts. Do not delete `MODEL_TUNING`, which has live references. For the disabled 1H repair helper, either remove its call and dead body or implement it with tests; leave no misleading no-op API that appears active. Test startup, pick generation, settlement, calibration and any documented debug API.

---

## Issue 109 — Engine Health subtitle says “last 50” while metrics use 100 log entries

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Engine-health subtitle says "last 50 log lines" but the snapshot counts the last 100

- Location: index.html, no section marker; getEngineHealthSnapshot line 27974 `const recentDebugLines = (g_engineDebugLog || []).slice(0, 100);` vs renderHealthDashboardPanel subtitle line 28056 `<div class="tracker-summary-sub">${snap.warnCount} warnings (last 50 log lines)</div>`.
   - Why it's an issue: displayed value contradicts the computed value. warnCount and errorCount are computed over 100 entries (27975-27976) but labelled as 50.
   - Proof: Hand-computed: g_engineDebugLog is unshift-ordered newest-first with limit 180; with 120 logged lines, slice(0,100) yields 100 lines; if 3 of lines 51-100 are warnings, the subtitle prints "3 warnings (last 50 log lines)" while those 3 came from outside the claimed 50-window.
   - Damage to the engine: cosmetic/label mismatch only — the warning count is computed over more data than the label claims, so the user misjudges the window the diagnostics cover.
   - Permanent fix: change line 28056 to `<div class="tracker-summary-sub">${snap.warnCount} warnings (last 100 log lines)</div>`. Test: render the health dashboard with >100 debug lines and confirm the subtitle matches getEngineHealthSnapshot's slice size.
   - Improvement after the fix: the dashboard label matches the actual diagnostic window.

### B. My independent verification and assessment

**Verdict: CONFIRMED COSMETIC MISMATCH. PROPOSED FIX: CORRECT.**

The snapshot takes `slice(0, 100)` and computes warnings/errors from that set, while the dashboard subtitle says “last 50 log lines.” The displayed count is therefore labelled with the wrong sample window.

### C. My own recommended fix

**Corrected fix:** update the subtitle to “last 100 log lines,” or change the snapshot window to 50 if that is the intended UI contract. Keep count and label driven by a single named constant. Test with more than 100 log entries and warnings positioned between entries 51 and 100.

---

## Issue 110 — Run-path tuning decoder omits `recp<N>` profile keys

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Run-path tuning-key decoder is a drifted duplicate missing the recp<N> index branch

- Location: index.html, bbRunEngineImpl / buildConfigFromVerifiedKey (lines 39476-39489) vs decodeTuningGridConfigKey (lines 15051-15066) and getCandidateScoreKey (lines 14983-14996); nearest context: verified-tunings branch of bbRunEngineImpl.
   - Why it's an issue: Two decoders for the same tuning config key format exist. The grid-tuner decoder handles both recency encodings: line 15060-15063 decode `recp<N>` into `recencyProfiles[N]`, while the run-path copy at 39476-39489 only matches `recstd`/`recagg`/`recflat` (all collapsing to `recencyProfiles[0]`) and has no `pN` branch. The key is produced by getCandidateScoreKey (14990-14996): `h2h${h2hFactor}_rec${recencyId}_edge1_inj${injuryMult}` with recencyId = "std" for profile index 0 or "p"+idx otherwise — so a verified key like `h2h1.2_recp2_edge1_inj1.1` is decoded correctly by the tuner but silently falls back to the default recency profile by the run path. Currently inert because TUNING_GRID.recencyProfiles contains exactly one profile `[[1,1,1,1,1]]` (line 14252-14254), so only `recstd` keys exist; the defect fires the moment a multi-profile grid is restored. This is proven drift between intentional duplicates (the second table-copy defect of this file, see the duplicated season-table defect).
   - Proof: Hand-computed code path: getCandidateScoreKey(14983-14996) with recencyProfiles=[[.5,1,2,1,1],[1,1,1,1,1]] and a winning candidate at profile index 2 emits key `..._recp2_...`; decodeTuningGridConfigKey(15051-15066) returns recencyWeights=[.5,1,2,1,1]; buildConfigFromVerifiedKey(39476-39489) has no p2 case, its recType extraction fails all three literals, and recencyWeights falls back to recencyProfiles[0]=[1,1,1,1,1] — the verified recency weighting is silently not applied to the run.
   - Damage to the engine: Latent: if recency-profile grids are re-enabled, every verified multi-profile tuning is applied with the wrong recency weights at run time while the tuner believes the config is verified — silently wrong projections for every pick run under that league, with no error.
   - Permanent fix: delete the local recType/decode logic in buildConfigFromVerifiedKey (39476-39489) and delegate: `function buildConfigFromVerifiedKey(key) { var c = decodeTuningGridConfigKey(key); if (!c) return null; return { h2hFactor: c.h2hFactor, recencyWeights: c.recencyWeights, injuryMult: c.injuryMult }; }` (adapted to the exact return shape consumed at 39491+). Test: promote a verified key with a `recp1` form through the verified-tunings store, run the engine, and confirm via engine debug log that recencyWeights equals recencyProfiles[1], not [1,1,1,1,1].
   - Improvement after the fix: a single decoder owns the key grammar; verified tunings survive future grid changes intact instead of silently degrading to defaults.

### B. My independent verification and assessment

**Verdict: CONFIRMED DRIFT BETWEEN DUPLICATE DECODERS; LATENT WHILE ONLY ONE PROFILE EXISTS. PROPOSED FIX: CORRECT.**

The tuner decoder handles `recp<N>` keys and maps them to the indexed recency profile. The separate run-path decoder handles the standard aggregate/flat forms but not the indexed profile grammar. A promoted indexed profile can therefore be decoded by the tuner but fall back to the default profile when the engine applies it. Today’s single-profile configuration limits immediate reachability.

### C. My own recommended fix

**Corrected fix:** remove the duplicate parser from the run path and delegate to `decodeTuningGridConfigKey`, adapting its return shape. If a second implementation must remain, share a tested parser rather than copy its regular expressions. Test `recp1`, `recp2`, standard `recstd`, malformed indices and current one-profile configuration.

---

## Issue 111 — Season boundary tables are duplicated in two functions

### A. Original issue and original fix (as submitted)

1. [Low] [DESIGN FLAW] Season tables and singleYearLeagues lists are duplicated verbatim in two functions

- Location: index.html, getCurrentSeasonYear (LEAGUE_SEASON_START_MONTH copy at 34975, singleYearLeagues copy at 35030) and getSeasonYearForDateAndLeague (LEAGUE_SEASON_START_MONTH copy at 36994, singleYearLeagues copy at 37021).
   - Why it's an issue: Both functions embed their own full copy of LEAGUE_SEASON_START_MONTH (41 entries) and singleYearLeagues (157 entries). Executed comparison confirmed all four copies are byte-identical today. Duplicated lookup tables with no single owner are exactly the pattern that already drifted in the tuning-key decoder defect (buildConfigFromVerifiedKey vs decodeTuningGridConfigKey): a future one-sided edit makes fetch-time season selection (getSeasonYearForDateAndLeague, used by providers) disagree with per-date season attribution (getCurrentSeasonYear), producing requests for the wrong season and mislabelled historical data with no error.
   - Proof: Executed: extracted both LEAGUE_SEASON_START_MONTH objects (34975/36994) and both singleYearLeagues arrays (35030/37021) and compared — identical (41 and 157 entries respectively).
   - Damage to the engine: None today; a maintenance-time divergence would silently split season attribution between fetch and prediction paths.
   - Permanent fix: hoist one shared pair to file scope near the other league tables (e.g. `var BB_SEASON_START_MONTH = {...}; var BB_SINGLE_YEAR_LEAGUES = [...];`) and have both functions reference them; delete the four embedded copies. No behavioural change (copies are identical). Test: run getCurrentSeasonYear and getSeasonYearForDateAndLeague over the existing season-boundary self-tests and confirm identical outputs before/after.
   - Improvement after the fix: one table, one edit point; season logic can no longer drift between the two consumers.

### B. My independent verification and assessment

**Verdict: DUPLICATION CONFIRMED; NO CURRENT VALUE DIVERGENCE. PROPOSED FIX: CORRECT.**

The two copies of `LEAGUE_SEASON_START_MONTH` and `singleYearLeagues` are currently identical according to the supplied comparison, but are maintained separately. A future one-sided edit can make fetch-time season selection and date attribution disagree.

### C. My own recommended fix

**Corrected fix:** move each table to one shared immutable constant and use it in both functions. Preserve the current values exactly during extraction. Test all existing season-boundary cases, including year-crossing leagues and single-year leagues. This is preventive maintenance, not a present wrong-season result.

---

## Issue 112 — Second-half projection declares but never assigns derived series

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Dead derived-H2 fallback: derA/derB are never assigned, so the team_ids_unresolved path always fails

- Location: index.html, bbComputeSecondHalfProjection (derA/derB declaration 37472, unresolved-ids gate 37475, dead fallback branches 37490-37491, never-firing source label 37569).
   - Why it's an issue: The function declares `var derA = null, derB = null, derivedUsed = false;` (37472) but nothing in the function ever assigns derA or derB. Consequently: (a) the gate at 37475 `if (derA && derB) ids = null; else return fail("team_ids_unresolved");` always takes the fail branch when team IDs are unresolved — the intended "derive H2 from fetched period components and continue without IDs" path is unreachable; (b) the fallback branches at 37490-37491 `if (!manualAValid && aRows.length < 5 && Array.isArray(derA)) ...` are dead code; (c) `derivedUsed` is permanently false, so the diagnostic label at 37569 `source: derivedUsed ? "fetched exact Q3+Q4 period components" : ...` can never report the derived path. The helpers that were evidently meant to feed derA/derB (bbNCAASecondHalfSeriesForSide 37404, bbRecentSecondHalfSeries 37443) are never wired in.
   - Proof: Executed grep: `\bderA\b` occurrences in the function are only the declaration (37472), the gate (37475) and the dead branches (37490-37491) — no assignment site exists.
   - Damage to the engine: Second-half projections hard-fail with "team_ids_unresolved" whenever provider team IDs are missing, even for NCAA games where the derived H2 = FT − H1 series is fully available; the dead fallback that was built for exactly that case never runs.
   - Permanent fix: wire the fallback: after the ids gate, replace 37475's else-fail with `ids = null;` and before the manual-series validation insert `if (!Array.isArray(derA) && typeof bbNCAASecondHalfSeriesForSide === "function") { derA = bbNCAASecondHalfSeriesForSide(...side A inputs...); derB = bbNCAASecondHalfSeriesForSide(...side B inputs...); derivedUsed = !!(Array.isArray(derA) && derA.length && Array.isArray(derB) && derB.length); }` (exact argument shapes taken from bbNCAASecondHalfSeriesForSide's signature at 37404), keeping the 37490-37491 consumption branches as-is. Test: run a second-half projection with team IDs stripped but valid FT and H1 series; confirm it no longer fails and source reports the derived path.
   - Improvement after the fix: NCAA/recent second-half projections survive missing team IDs instead of aborting; the diagnostic source label becomes truthful.

### B. My independent verification and assessment

**Verdict: CONFIRMED DEAD FALLBACK / MISSING IMPLEMENTATION. PROPOSED FIX: INCOMPLETE AS WRITTEN.**

Within the cited `bbComputeSecondHalfProjection` function, `derA` and `derB` are initialized to null and are only read later; no assignment path populates them. As a result, the ID-unresolved branch cannot use the intended derived series, and the later array fallback and source label cannot activate.

### C. My own recommended fix

**Corrected fix:** wire the helper only after verifying its full signature, side orientation, score semantics and as-of constraints. The placeholder arguments in the submitted patch are not executable and cannot be accepted as a permanent fix. Build the derived series from the documented provider-side inputs, preserve A/B ordering, exclude unverified or overtime-contaminated derivations, and keep the function’s no-ID behaviour explicit. Test valid NCAA FT/H1 source data with IDs removed, direct provider H2, invalid/missing halves and four-period vs two-period competitions.

---

## Issue 113 — Grade default odds is null and used in a break-even divisor; price-collapse constant is unused

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] BB_GRADE_DEFAULT_ODDS is never assigned (null) yet used as a live divisor; BB_PRICE_COLLAPSE_FLOOR is dead

- Location: index.html, grade/ECE machinery: BB_PRICE_COLLAPSE_FLOOR (34368), BB_GRADE_DEFAULT_ODDS = null (34369), sole live use in _bbGetConfidenceGradeRaw break-even computation (34443).
   - Why it's an issue: Line 34369 declares `BB_GRADE_DEFAULT_ODDS = null` and no code ever assigns it (verified: the symbol has exactly three occurrences — 34368, 34369, 34443). Line 34443 computes `const breakEven = Math.min(0.65, Math.max(0.45, 1 / BB_GRADE_DEFAULT_ODDS));` — with a null divisor, `1 / null` is Infinity, so Math.max clamps it and breakEven is permanently 0.65. The current behaviour is deterministic but relies on an accidental Infinity clamp of an undefined-config value; any future assignment of a non-numeric config (e.g. a string default or 0) silently breaks or inverts the grade cap. BB_PRICE_COLLAPSE_FLOOR (34368) has zero references — the price-collapse hook it was written for was never built.
   - Proof: Hand-computed: 1 / null = Infinity in JS; Math.max(0.45, Infinity) = Infinity; Math.min(0.65, Infinity) = 0.65. So breakEven ≡ 0.65 for every input since the variable was introduced.
   - Damage to the engine: The break-even threshold cannot ever be tuned by configuration (the declared hook is a null); grade caps at price-collapse are computed from an accident rather than an intent, and the dead floor constant signals an unfinished control that readers will assume is active.
   - Permanent fix: replace 34369 with an explicit numeric default and guard the divisor: `var BB_GRADE_DEFAULT_ODDS = 1.5385;` and at 34443 `var _gdOdds = Number(BB_GRADE_DEFAULT_ODDS); const breakEven = Math.min(0.65, Math.max(0.45, (_gdOdds > 1 ? 1 / _gdOdds : 0.65)));`; delete the unused BB_PRICE_COLLAPSE_FLOOR (34368). Test: run the grade self-tests with BB_GRADE_DEFAULT_ODDS = 1.5385 and confirm identical grades to the current behaviour (0.65 break-even), then set 1.2 and confirm breakEven = 0.8333 → clamped to 0.65, and 2.5 → 0.45 floor respected.
   - Improvement after the fix: the break-even input is a real, guardable number; removing the dead constant eliminates the illusion of an active price-collapse control.

### B. My independent verification and assessment

**Verdict: CONFIRMED CONFIGURATION/DEAD-CONSTANT ISSUE; CURRENT OUTPUT IS DETERMINISTIC. PROPOSED FIX: NEEDS NUMERIC-PRECISION AND SEMANTIC CLARITY.**

`BB_GRADE_DEFAULT_ODDS` is initialized to null and has no later assignment in the supplied source. JavaScript converts `1 / null` to `Infinity`, and the subsequent clamp makes the break-even value 0.65. Thus current grades are not random or undefined, but the code relies on accidental coercion rather than an explicit policy value. `BB_PRICE_COLLAPSE_FLOOR` has no reader.

### C. My own recommended fix

**Corrected fix:** choose an explicit documented policy constant or remove the apparent configurability if 0.65 is intended to be fixed. If representing 0.65 through reciprocal odds, use sufficient precision and test the exact desired threshold; do not claim the proposed `1.5385` is byte-identical to the current result. Remove the dead price-collapse constant only if no external/global reader depends on it. Test grade boundaries and invalid configuration values.

---

## Issue 114 — Failed NCAA halves lookup seeds a shared boxscore cache

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] bbNCAAGetHalves can seed the shared boxscore cache with a boxscore-only bundle from a failed lookup

- Location: bb-fetch.js, bbNCAAGetHalves (3257-3331): the final `cache[cacheKey] = { mineName, oppName, out }` (3330) caches failures too, BUT the read path (3270-3284) only returns the cached value when `cachedOut.h1m != null && cachedOut.h2m != null` - a cached null/partial result falls through and the fetch loop runs again, so the "cached forever" mechanism does not exist. The real residue is the boxscoreCache seed at 3311: `boxscoreCache[id] = Promise.resolve({ payloads: [{ endpoint: "boxscore", payload }], errors: [] })` can seed the shared cache with a boxscore-only or even null-payload bundle; bbNCAAGetTeamBoxscore then skips the team-stats endpoint once (3198-3203) and markFailure deletes the entry with a 5 s cooldown - self-healing, Low.
   - Why it's an issue: The seed does not validate the payload before adopting it, so one malformed boxscore response can degrade a single subsequent team-stats lookup (recovered by the 5 s cooldown).
   - Proof: Hand-computed: payload null -> boxscoreCache[id] resolves with a null payload entry -> the next bbNCAAGetTeamBoxscore call skips the endpoint once -> markFailure clears it after cooldown.
   - Damage to the engine: A transient extra failed lookup per malformed response; no persistent wrong data.
   - Permanent fix: At 3330 cache only successes (`if (out.h1m != null && out.h2m != null) cache[cacheKey] = {...}`) and seed boxscoreCache only when `payload && typeof payload === "object"`. Test: a failed halves lookup must not create a cache entry; a null boxscore payload must not seed the shared cache.
   - Improvement after the fix: Failure results and malformed payloads stop entering shared caches at all.

### B. My independent verification and assessment

**Verdict: ORIGINAL “FAILED HALVES CACHED FOREVER” CLAIM IS REFUTED; A NARROW CACHE-SEED RISK IS CONFIRMED. PROPOSED FIX: PARTLY CORRECT.**

The halves cache read path returns a cached result only when both H1 and H2 are present; a cached null/partial result therefore falls through and is fetched again. The reported permanent failure caching does not follow. However, the failure path can seed the shared boxscore cache with a bundle built from a boxscore payload without validating that payload; a later team-stats lookup can skip a necessary request once before the failure/cooldown path removes it.

### C. My own recommended fix

**Corrected fix:** cache a halves result only when both required halves validate. Seed the shared boxscore cache only with a non-null object payload satisfying the boxscore bundle contract. Test no halves cache on failure, valid halves cache hit, null/malformed boxscore response and retry after the short cooldown. Keep the severity low; this is not evidence of permanent data poisoning.

---

## Issue 115 — Exit-time tracker POST can exceed keepalive body budget after extras are added

### A. Original issue and original fix (as submitted)

1. [Low] [PERFORMANCE RISK] The exit-time tracker push can exceed the browser's keepalive budget when the delete list and line memory push the body past 64 KB

- Location: index.html: the exit delete queue is bounded at 26481 (`localStorage.setItem(key, JSON.stringify(q.slice(-500)))`), and exit batches cap picks at 58*1024 bytes (646) - but `body.deletes` + lineMemory + headers are added ON TOP of that cap, so a worst-case exit POST can cross the browser's 64 KB keepalive budget and be silently dropped. (The unbounded-delete-list half of the original claim is already fixed by the slice(-500) cap.)
   - Why it's an issue: The 58 KB pick cap is computed without the other body parts, so the total can exceed the budget on exit when deletes/line memory are large.
   - Proof: Hand-computed: 58 KB picks + 500 deletes (~10 KB) + lineMemory (~4 KB) + headers -> > 64 KB -> keepalive request silently dropped by the browser.
   - Damage to the engine: Exit-time sync silently loses a final batch under worst-case sizing; the next session recovers via normal sync, so impact is marginal.
   - Permanent fix: Compute the body size AFTER adding deletes and lineMemory; drop lineMemory first, then picks, until the total is under 60 KB. Test: seed a worst-case exit state; assert the serialised body is under 60 KB and the deletes are trimmed last.
   - Improvement after the fix: Exit-time sync fits the keepalive budget in the worst case.

### B. My independent verification and assessment

**Verdict: PLAUSIBLE BOUNDARY RISK; EXACT OVERFLOW DEPENDS ON SERIALIZED BODY SIZE. PROPOSED FIX: CORRECT.**

The pick portion is capped below the browser’s keepalive body budget, but deletes, line-memory data and JSON overhead are appended afterward. The delete queue itself is bounded, so the original claim of an unbounded deletion list is not supported. A worst-case combined payload can nevertheless exceed the keepalive limit and be dropped.

### C. My own recommended fix

**Corrected fix:** serialize the complete exit request and measure its UTF-8 byte size after all fields are included. Reduce optional line memory first, then trim/split pick batches while preserving delete acknowledgements and a consistent manifest. Target a conservative size below the browser limit rather than exactly 64 KiB. Test maximum deletes, maximum line memory, multibyte team names and worst-case pick objects.

---

## Issue 116 — Failed durable-mirror transactions restore queues but do not re-arm retry timers

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Failed durable-mirror transactions restore their queues but never re-arm the retry timer

- Location: index.html: note() 103-107 arms dirtyTimer (1500 ms) whose callback NULLS dirtyTimer then calls flushDirty(); flushDirty() 109-115 on tx failure restores dirty[k]=1 but never re-arms; flushLedger() 269-275: ledgerTimer=null at entry; the failure branch restores ledgerQ/metaQ without re-arming ledgerTimer.
   - Why it's an issue: If the page goes idle (no further note() calls) the restored queue is never retried; if the page closes before any later write, the queue dies with the tab. Overflow-only values (Storage.setItem catch -> overflow[] at 121-123) are exposed to the same window.
   - Proof: Hand-computed: flushDirty fails at t=0 -> dirty[k]=1, no timer -> no further writes -> page closed at t+60 s -> the queued write is lost.
   - Damage to the engine: Small bounded data-loss window for queued ledger/dirty writes after a transaction failure; bounded because any later note() re-arms the timer.
   - Permanent fix: Re-arm the timer in both failure branches with capped backoff: after restoring the queue, `if (!dirtyTimer) dirtyTimer = setTimeout(flushDirty, Math.min(30000, 1500 * ++dirtyRetries));` (and the ledger twin), resetting the retry counter on success. Test: force a tx failure with no subsequent writes; assert a retry fires within the backoff window and the queue drains; success resets the backoff.
   - Improvement after the fix: Failed queue flushes are retried automatically instead of waiting for unrelated writes.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH BOUNDED BACKOFF AND SINGLE FLUSH OWNERSHIP.**

The timer callback nulls its timer handle before flushing. On transaction failure, the queue is restored but the failure branch does not schedule another attempt. If no subsequent write calls `note()`/re-arms the timer, the queued data remains pending until the page closes or another write occurs.

### C. My own recommended fix

**Corrected fix:** after restoring the failed queue, schedule a capped retry with exponential/backoff and jitter; ensure only one retry timer exists. Reset the failure counter after a successful commit. Do not recurse synchronously on persistent failure. Test failure with no new writes, repeated failure, eventual success and pagehide flush.

---

## Issue 117 — `syncLedger` treats equal record counts as proof that mirror and local contents match

### A. Original issue and original fix (as submitted)

1. [Low] [DATA INTEGRITY RISK] syncLedger skips reconciliation whenever local and mirror record counts are equal

- Location: index.html, lines 288-319: the only two branches are `if (mirrorN > local.length)` (restore from mirror) and `if (local.length > mirrorN)` (push to mirror); equal counts fall through with zero ID comparison.
   - Why it's an issue: Divergence with equal counts (a restore that swapped batch content without changing count; a partial delete+add pair) leaves the mirror permanently stale, and a later local loss recovers the WRONG rows.
   - Proof: Hand-computed: local = [A,B,C], mirror = [A,B,D] (counts equal) -> no branch runs -> mirror stays divergent forever; a local crash recovers D instead of C.
   - Damage to the engine: The durable mirror - the recovery source for ledger data - can silently hold a different population than local state.
   - Permanent fix: Always read the mirror rows on startup and reconcile by ID union, writing back the merged set (a full cursor read instead of count(); acceptable - it is already done whenever mirrorN > local.length). Test: seed equal counts with different IDs; assert startup reconciliation merges them and writes back the union; the fast paths for clear inequality remain.
   - Improvement after the fix: The mirror is reconciled by content, not by count, so recovery restores the right records.

### B. My independent verification and assessment

**Verdict: CONFIRMED RECONCILIATION GAP. PROPOSED FIX: NEEDS TOMBSTONE/DELETION SEMANTICS.**

The sync logic compares local and mirror counts and has no equal-count ID comparison. Two sets with equal counts but different batch IDs therefore fall through without reconciling. The mirror can retain a different population from the main ledger.

### C. My own recommended fix

**Corrected fix:** reconcile by record IDs, revision and deletion tombstones, not count alone. A naïve union-by-ID can resurrect intentionally removed/expired batches; a correct algorithm must know which side has newer deletions or retention decisions. Test equal count/different IDs, one-side update, explicit deletion, duplicate ID with newer revision and local recovery after interruption.

---

## Issue 118 — Storage remove/clear wrappers delete overflow copies before native operation succeeds

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Storage removeItem/clear wrappers discard the overflow copy BEFORE the native operation, so a native throw leaves stale durable data

- Location: index.html, lines 128-137: `removeItem` does `delete overflow[key];` BEFORE `origRem.apply(...)`; `clear` does `overflow = {}` BEFORE `origClear.apply(...)`. If the native call throws (SecurityError/private-mode restrictions), the newer overflow copy is already destroyed while the older durable value survives and remains readable via getItem (125-127).
   - Why it's an issue: The wrapper exists to give overflow priority, but its ordering means a failed native op leaves the older value visible while the newer copy is gone - the exact divergence the wrapper was built to prevent.
   - Proof: Hand-computed: overflow holds v2, localStorage holds v1 -> removeItem deletes overflow, then origRem throws -> getItem returns v1 (stale) with v2 lost.
   - Damage to the engine: Rare (native removeItem/clear throwing), but the fix is trivially safe and removes a real stale-read window.
   - Permanent fix: Run the native operation first and mutate the overflow map only on success: in removeItem, `origRem.apply(this, args); delete overflow[key];` in a try/finally where overflow deletion happens after the native call succeeds; same ordering for clear. Test: force origRem to throw; assert the overflow copy survives and getItem still returns it; normal removals unchanged.
   - Improvement after the fix: Overflow and durable layers stay consistent even when native operations fail.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The `removeItem` wrapper deletes the overflow entry before calling the original storage method; `clear` empties the overflow object before native clear. If the native operation throws, the newer overflow copy is already gone while the older stored copy may remain visible. That violates the wrapper’s stated priority behaviour.

### C. My own recommended fix

**Corrected fix:** perform the native operation first and update the overflow layer only after success. If the native operation fails, preserve overflow and propagate/record the error. For `clear`, avoid mutating the overflow map until the native clear commits. Test forced native `removeItem`/`clear` throws and normal success; `getItem` must never return the older value after a failed removal when a newer overflow copy exists.

---

## Issue 119 — Tuner rollback restores parameters but not persisted apply-history metadata

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Tuner rollback restores parameters but leaves the persisted applied-history and last-applied metadata claiming a rolled-back application

- Location: index.html, rollback() lines 13683-13698: restores only `TUNABLE_PARAM_REGISTRY` + `g_tunableParamLeagueOverrides` (then re-saves them); lines 13718-13721: `recordTunerAppliedHistory(appliedRecord)` and `persistTunerLastApplied(...)` write localStorage BEFORE the proposal write at 13730+, which can throw (quota) -> the catch path runs rollback -> history/last-applied keys keep claiming an application that was rolled back.
   - Why it's an issue: The audit trail records an application that did not survive; canary/audit screens act on false history.
   - Proof: Hand-computed: apply -> history/last-applied persisted -> proposal write throws -> rollback restores params but not the two localStorage records -> panels show the rolled-back config as applied.
   - Damage to the engine: Misleading audit metadata; no direct pick damage, but automated and human review screens trust a false record.
   - Permanent fix: Snapshot the two raw localStorage values before the try and restore them inside rollback, including restoring ABSENCE when they did not exist before. Test: force a proposal-write failure after history persist; assert history/last-applied are restored to their pre-apply state (or absence); a successful apply must persist them as before.
   - Improvement after the fix: Rollback is complete - parameters and their audit trail agree.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT IN PRINCIPLE; ROLLBACK STORAGE FAILURE MUST BE SURFACED.**

The apply path writes history/last-applied metadata before all later proposal persistence operations have completed. Its rollback restores the tunable registry and league overrides but not those metadata keys. If a later write throws, the parameter values are rolled back while the audit trail can continue to claim the application occurred.

### C. My own recommended fix

**Corrected fix:** snapshot the raw prior values (including absence) of all metadata keys before the apply transaction. On rollback, restore those exact values as well as the parameters. If rollback storage itself fails, report a distinct inconsistent/rollback-failed status rather than silently claiming full rollback. Prefer writing a single versioned apply record only after every parameter/proposal write succeeds. Test failure at every persistence step and success path.

---

## Issue 120 — Forced tracker hydration can overlap a prior run and stale completion clears the newer promise

### A. Original issue and original fix (as submitted)

1. [Low] [PERFORMANCE RISK] Forced tracker hydration overlaps the in-flight run and an older finishing run clears the newer run's shared promise

- Location: index.html, lines 26966-26972: the force path races the in-flight promise with a 25 s cap, then UNCONDITIONALLY overwrites `g_trackerHydratePromise` with a new run while the old one may still execute; lines 27101-27104: the run's `finally { archiveExpiredTrackedPicks(); renderTrackedPicks(); g_trackerHydratePromise = null; }` clears the shared slot unconditionally - an OLD finishing run nulls the slot owned by a NEWER in-flight run, letting a third caller start a third overlapping hydration; two overlapping runs also both write `g_trackerState` (merge + save at 27073-27090) in completion order, so a stale load can overwrite a newer snapshot.
   - Why it's an issue: Ownership of the shared hydration slot is unmanaged: unbounded overlapping runs and stale-completion clobbers.
   - Proof: Hand-computed: run A (slow) in flight; force starts B (slot overwritten); A finishes -> nulls the slot while B still runs -> caller C starts a third run; A's late completion writes g_trackerState after B's, overwriting newer data.
   - Damage to the engine: Overlapping hydrations duplicate network/state work and can regress the tracker state to an older snapshot (bounded by the 25 s race window).
   - Permanent fix: Generation/owner-specific slot clearing (`if (g_trackerHydratePromise === myPromise) g_trackerHydratePromise = null;`) and a stale-generation write guard that skips g_trackerState writes from superseded runs. Test: overlap two hydrations; assert the older run cannot clear the newer's slot and cannot overwrite newer state; sequential behaviour unchanged.
   - Improvement after the fix: Hydration runs are properly owned; stale completions can no longer clobber fresh state.

### B. My independent verification and assessment

**Verdict: CONFIRMED CONCURRENCY/OWNERSHIP BUG. PROPOSED FIX: CORRECT WITH GENERATION-GUARDED COMMITS.**

The force path can replace `g_trackerHydratePromise` while an earlier run remains active. The older run’s `finally` unconditionally nulls the shared slot, even when that slot belongs to a newer run. Both runs can also write tracker state when they complete in reverse order.

### C. My own recommended fix

**Corrected fix:** assign each hydration a unique generation/token; only its owner can clear the shared promise, and only the latest generation may merge/commit `g_trackerState`. If old results are still useful, merge them with revision-aware rules rather than last-completion-wins. Test two forced overlapping hydrations, a third caller after the old run finishes, and server/local snapshots with divergent timestamps.

---

## Issue 121 — SportyBet settlement scope defaults to regulation-only for uninformative descriptions

### A. Original issue and original fix (as submitted)

1. [Low] [DESIGN FLAW] SportyBet settlement scope defaults to "regulation_only" for uninformative market descriptions, a potential systematic UNDER-side bias on totals

- Location: index.html, bbSportyStampSettlementScope (3048-3049): defaults an uninformative market description to `scope || "regulation_only"` with source label `sportybet_general_rule_default_regulation_only`.
   - Why it's an issue: The engine's regulation-only model scope (bbOtAllowance returns 0 for every market and margin, asserted by the self-test at 42079 - a deliberate, test-asserted contract, correctly disclosed in sim metadata as `fullGameSettlementScope:"REGULATION_MODEL_FOR_ALL_MARKET_LINES; EXTERNAL_SETTLEMENT_USES_OFFICIAL_MARKET_RULES"` with `pointsAddedToSamples:false`) is honest about being a default here - but if SportyBet settles basketball FT totals OT-inclusive, the regulation-only model carries a small systematic UNDER-side bias (~1.5-3 pts on totals).
   - Proof: Hand-computed: regulation model of a game that goes to OT (final 108-104, regulation 100-100) prices totals ~2-4 points lower than the OT-inclusive settlement basis whenever the market settles OT-inclusive.
   - Damage to the engine: A small systematic UNDER bias on totals markets for providers that settle OT-inclusive; no incorrect records - a modelling scope decision that defaults silently.
   - Permanent fix: Implement real per-league OT allowances inside `bbOtAllowance` (the plumbing already exists end-to-end: `_configuredOt*` diagnostic inputs, the `overtimeTeamAAllowance` caller parameters at 39827) keyed by each provider's documented settlement rule, so the model scope matches the settlement scope per league. Test: for a league documented OT-inclusive, assert bbOtAllowance returns the configured allowance and totals projections shift by ~the allowance; regulation-only leagues unchanged; the 42079 self-test updated to the per-league policy.
   - Improvement after the fix: Model scope matches each provider's actual settlement scope, removing the systematic UNDER bias where it applies.

### B. My independent verification and assessment

**Final verdict: THE UNIVERSAL UNDER-BIAS CLAIM IS NOT PROVEN. THE MODEL'S REGULATION-ONLY CONTRACT IS INTENTIONAL. HOWEVER, THE UNKNOWN-SETTLEMENT-SCOPE DEFAULT IS A REAL DATA-INTEGRITY DEFECT.**

The model's regulation-only analytics contract must remain unchanged. This audit does not establish that every relevant SportyBet full-game line is overtime-inclusive, and it does not justify adding a universal overtime allowance or changing analytical projections to full-game overtime scores.

A narrower defect is confirmed in `bbSportyStampSettlementScope()`: when a matched market description does not explicitly resolve to `overtime_included` or `regulation_only`, the helper stamps `regulation_only` and labels it `sportybet_general_rule_default_regulation_only`. That value is later consumed by `bbALActualForMarket()`. For scope-sensitive markets, `bbALActualForMarket()` accepts only `regulation_only` or `overtime_included`; it selects regulation actuals for the former and full-game actuals for the latter. Thus an unknown rule is converted into a definite regulation-only settlement label and can cause the learner to record the wrong actual when the bookmaker's market rule is different. The bias claim is not established; the unsafe fallback is.

### C. My own recommended fix

**Preserve regulation-only analytical projections but fail closed on unknown external settlement scope.** Change the default stamping so an uninformative/ambiguous market description remains `unknown` (or `scope_unverified`) with a source such as `sportybet_market_scope_unresolved`. Only stamp `regulation_only` or `overtime_included` when explicit market metadata or an approved provider × competition × market rule identifies it. Do not add overtime points to the simulation or P10 model as part of this fix.

`bbALActualForMarket()` already returns `null` for scope-sensitive markets whose scope is neither regulation-only nor overtime-included; retain that safe behavior. Make the UI/tracker show an unverified settlement-scope marker rather than silently training on a presumed rule.

**Regression tests:** explicit “including overtime” text stamps overtime-included; explicit “excluding overtime”/regulation text stamps regulation-only; an uninformative or contradictory description stamps unknown; `bbALActualForMarket()` returns null for unknown scope; known regulation-only rows use regulation actuals; known overtime-inclusive rows use official full-game actuals. No model-side OT allowance is changed.
---

## Issue 122 — Learner transaction errors do not use the localStorage fallback queue

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Learner IndexedDB transaction failures bypass the localStorage fallback queue

- Location: index.html, lines 47326-47337: `tx.onerror`/`tx.onabort` -> `fin(false)` with only a warning; the localStorage fallback queue is reachable ONLY when `bbALDB` is falsy - a present-but-failing DB never uses it.
   - Why it's an issue: The fallback exists for exactly this failure class but is gated on the wrong condition. Mitigation found on verification: line 47316 `try { if (window.bbDurable) window.bbDurable.mirrorBatch(batch); } catch (_dm) {}` mirrors EVERY batch into the separate BB_DURABLE_V1 ledger store before the IDB path, and syncLedger restores mirror-only batches at startup - so the batch is usually recoverable; the residual risk is a failing mirror too (different database) or equal-count divergence.
   - Proof: Hand-computed: bbALDB set, tx aborts -> fin(false), no queueing -> batch only in the mirror; recovery depends solely on the mirror path.
   - Damage to the engine: Transient learner transaction failures degrade to single-copy (mirror) persistence instead of the designed two-level fallback.
   - Permanent fix: Route failed tx batches into the fallback queue with an idempotent `fin(false)` (queueing must not run twice for one batch). Test: force a tx abort; assert the batch lands in the fallback queue exactly once and is flushed later; bbALDB-null behaviour unchanged.
   - Improvement after the fix: Transaction failures still reach the designed fallback instead of relying on the mirror alone.

### B. My independent verification and assessment

**Verdict: CONFIRMED FALLBACK-PATH GAP; PRACTICAL LOSS RISK IS MITIGATED WHEN THE SEPARATE DURABLE MIRROR SUCCEEDS. PROPOSED FIX: CORRECT WITH IDEMPOTENCE.**

The fallback queue is chosen when `bbALDB` is unavailable. A transaction abort with a present DB resolves false and does not add the batch to that fallback queue. However, the source mirrors the batch to the separate durable layer before the learner DB write; if that mirror succeeds, the batch is still recoverable. The reported issue is therefore a degraded redundancy path, not proof of immediate data loss in every failure.

### C. My own recommended fix

**Corrected fix:** on transaction error/abort, enqueue the batch in the fallback queue exactly once using a stable batch ID, while retaining the durable-mirror copy. Make `fin(false)` idempotent so transaction error and abort events cannot duplicate queue entries. Surface whether primary DB and mirror both failed. Test transaction abort, duplicate failure callbacks, queue flush, mirror recovery and both stores failing.

---

## Issue 123 — Learner fallback flush clears queued batches before the localStorage write commits

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] The learner fallback flush clears the queued batches BEFORE the localStorage write is confirmed and never restores them on failure

- Location: index.html, lines 47201-47220: `bbALFallbackBatchWriteQueue.clear()` and `bbALFallbackBatchWriteResolvers.splice(0)` happen BEFORE `localStorage.setItem`; the catch only warns + resolves false and never restores the queue - a failed flush empties the in-memory recovery queue; the pagehide path (50506) uses this same function.
   - Why it's an issue: The flush destroys its own retry payload before knowing the write succeeded.
   - Proof: Hand-computed: quota exceeded -> queue cleared, setItem throws -> warn + false -> batches gone from memory (recoverable only via the mirror).
   - Damage to the engine: A failed flush turns a recoverable queue into nothing but the mirror copy.
   - Permanent fix: Restore failed batches into the queue with bounded retry and a resolve-once guarantee: capture the arrays first, clear only on setItem success, and on failure re-assign them to the queue/resolvers. Test: force setItem to throw; assert the queue still holds the batches and a later flush succeeds; a successful flush clears exactly once.
   - Improvement after the fix: Failed fallback flushes keep their payload for retry.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The fallback flush clears the in-memory batch queue/resolvers before attempting `localStorage.setItem`. If that write throws, the catch logs and resolves false but does not restore the queue. The caller loses its in-memory retry payload, relying solely on the separate durable mirror if available.

### C. My own recommended fix

**Corrected fix:** snapshot the batch/resolver arrays; write the serialized data first; clear the queue only after successful write. On failure, restore the batches and settle each resolver once with failure while retaining the payload for retry. Add bounded retry/backoff and a size cap that preserves data rather than silently trimming. Test quota failure, later success, pagehide flush and duplicate transaction completion.

---

## Issue 124 — PWA restore can overwrite user input entered before async restore completes

### A. Original issue and original fix (as submitted)

1. [Low] [PERFORMANCE RISK] PWA startup restore can overwrite input typed during the async restore window

- Location: index.html, lines 55147-55152: `boot()` runs `loadLatestState().then(...)` and installs the `markUserInteraction` listeners (pointerdown/keydown/touchstart) only INSIDE the callback, AFTER `restoreNow(state)`; restoreNow (55111-55135) applies all controls/sections/results with NO `userInteracted` guard.
   - Why it's an issue: Input typed between page load and the async restore completing is overwritten - the interaction guard is installed after it is needed.
   - Proof: Hand-computed: boot -> restore starts (idbGet, typically single-digit ms but real on slow devices with large state) -> user types in a control -> restore completes -> restoreNow overwrites the control.
   - Damage to the engine: On slow devices with large saved workspaces, early user input can be silently replaced by the restored state.
   - Permanent fix: Install the interaction listeners BEFORE starting the async load and skip restore when `userInteracted` is already true. Test: set the listeners, type during the restore window, and assert the typed value survives; a restore with no interaction applies fully.
   - Improvement after the fix: User input always wins over the startup restore.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT.**

The interaction listeners are installed inside the asynchronous state-load callback after `restoreNow(state)` runs. Input entered while the load is pending therefore has no guard, and the eventual restore can overwrite it.

### C. My own recommended fix

**Corrected fix:** install interaction listeners synchronously before starting the asynchronous load. Track per-control dirty/user-edited state if partial restore is desirable; otherwise skip the restore when any user interaction occurred. Do not rely only on a global pointerdown if programmatic/accessibility input can occur. Test delayed restore with typing, tapping, keyboard navigation, and a no-interaction startup.

---

## Issue 125 — Team-name normalization strips ampersand before converting it to “and”

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] normalizeTeamName strips `&` before the `& -> " and "` replacement can run, making the rule dead

- Location: index.html, lines 23641-23651: the chain is `.replace(/\ba&m\b/g, "a and m")` then `.replace(/[.''()<>&"]/g, "")` then `.replace(/\bsaint\b/g, "st")` then `.replace(/&/g, " and ")`. The character class removes every `&`, so the later `.replace(/&/g, " and ")` is dead code: "North & South" -> "north south" but "North and South" -> "north and south".
   - Why it's an issue: Exact-match callers (fixture selection, team identity) fail on the &/and spelling difference, although the special-case `\ba&m\b` ordered FIRST (and surviving) proves the intent was &-to-and equivalence.
   - Proof: Hand-computed on the chain: input "A & B" -> after the strip class "a b" -> the final &-replace has nothing to match; input "A and B" -> "a and b". Two spellings of the same name normalize differently.
   - Damage to the engine: Team names differing only by "&" vs "and" fail exact matching, splitting identities in fixture selection.
   - Permanent fix: Reorder the chain: the a&m special case first, then `.replace(/&/g, " and ")`, THEN the punctuation-strip class (without needing & in it, though keeping it is harmless once the replacement ran first). Test: "North & South" and "North and South" must normalize identically; "A&M" must still map via its special case.
   - Improvement after the fix: &- and and-spelled team names unify to one normalized identity.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH ORDERED NORMALIZATION TESTS.**

The chain removes `&` in a punctuation character class before the later `.replace(/&/g, " and ")` can run. Thus `North & South` normalizes differently from `North and South`; the earlier `A&M` special-case runs before the strip and is an exception.

### C. My own recommended fix

**Corrected fix:** normalize ampersand to the intended word separator before the punctuation-removal step, then collapse whitespace. Keep the special A&M handling only if its canonical output is defined and consistent with real provider aliases. Test `North & South`, `North and South`, `A&M`, `A & M`, multiple ampersands, punctuation and accents.

---

## Issue 126 — Contextual pace code can coerce missing rest/schedule inputs to zero

### A. Original issue and original fix (as submitted)

1. [Low] [LIKELY BUG] Contextual pace adjustments coerce missing verified rest/schedule inputs to zero - latent until a producer sets the verification flags

- Location: index.html, lines 32950-32958: `const restA = Number(root.A && root.A.restDays)` coerces BEFORE validation, and `Number(null)/Number("")/Number(false)` are all 0, so a verification flag paired with a missing value yields a fabricated rest differential flowing into expectedPossessions at 33288 (`baseExpectedPossessions + Number(contextualAdjustments.total || 0)`).
   - Why it's an issue: LATENT: reachability is refuted for the current code - `restDaysVerified` appears ONLY at 32951 and `scheduleStrengthPaceIndexVerified` ONLY at 32958 (the guards themselves); bb-fetch.js produces `restDays` (5460, 5495, 6581, 6809, 8688, 8719) but NEVER sets either flag, so the adjustments are always skipped today. The defect activates only when a future producer or imported context data sets a verification flag without a valid value.
   - Proof: Hand-computed: `{restDays: null, restDaysVerified: true}` -> Number(null)=0 -> a fabricated 0-rest-days input passes the verified gate.
   - Damage to the engine: None today; a wrong-rest-days fabrication in any future integration path that sets the flags without valid values.
   - Permanent fix: Validate the raw values with strict-finite BEFORE coercion, keeping genuine 0 valid: `const _rawRest = root.A && root.A.restDays; const restA = (bbStrictFinite(_rawRest) ? Number(_rawRest) : 0);` (and the schedule-strength twin). Test: a verified flag with a null value must not fabricate a differential; `{restDays: 0, restDaysVerified: true}` must still be honoured as genuine 0.
   - Improvement after the fix: the guard family cannot be bypassed by missing values in any future producer.

### B. My independent verification and assessment

**Verdict: LATENT BUG PATTERN CONFIRMED; CURRENT REACHABILITY NOT ESTABLISHED. PROPOSED FIX: CORRECT.**

The pace adjustment converts raw rest/schedule fields with `Number(...)` before checking the corresponding verification flag. Null and blank values convert to zero. The supplied code does not show ordinary producers setting the verification flags, so this does not establish a current live effect; it becomes reachable if imported/future context sets a flag without a valid value.

### C. My own recommended fix

**Corrected fix:** validate raw values as finite and present before coercion, retaining genuine numeric zero as valid. A verified flag with an absent field must be rejected/degraded, not treated as zero rest days or zero schedule index. Test verified null/blank, numeric zero, numeric string and valid nonzero value.

---

## Issue 127 — Data-quality badge builders return before their implementation blocks

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Data-quality badge builders are hard-wired to return empty via kill-switch returns preceding their try blocks

- Location: index.html, line 53266: `window.bbDqChipHtml = function (p) { return ""; try { ... } catch (e) { return ""; } };` and 53268-53270: `window.bbDqChipEl = function (info) { return null; try { ... } catch (e) { return null; } };` - the kill-switch returns precede the try, so the implementations are unreachable; consumers (27929, 38525) render no badge.
   - Why it's an issue: The quality page documents DQ H/M/L badges and the call sites still invoke the APIs, but the result is hard-wired empty - a promised, invoked feature that always returns nothing. The `return ""; try {` shape reads as a deliberate kill-switch; if the disable is intentional, the defect is the promised UI copy plus the dead invocations.
   - Proof: Executed (grep): the return statements precede the try blocks; zero reachable badge-rendering code; both consumers receive ""/null.
   - Damage to the engine: Data-quality badges are silently absent while the interface promises them - misleading displayed state (no badges look like "no data-quality info").
   - Permanent fix: If the badges are meant to be live, remove the two kill-switch returns and keep the implementations; if the disable is deliberate, stop calling the dead APIs and remove the UI copy promising badges - one decided form, no half state. Test (live form): feed a pick with DQ info; assert the H/M/L chip renders; force a throw inside the builder and assert the catch returns ""/null gracefully.
   - Improvement after the fix: The data-quality feature is either functioning or honestly removed - no silent empty contract.

### B. My independent verification and assessment

**Verdict: CONFIRMED DISABLED IMPLEMENTATIONS; WHETHER THIS IS A DEFECT DEPENDS ON PRODUCT INTENT. PROPOSED FIX: CHOOSE ONE CONSISTENT STATE.**

Both badge functions contain an immediate return (`""`/`null`) before their try/implementation block. Consumers still call them, so the badges cannot appear. This is either an intentional kill switch that left stale consumers/UI copy or an accidentally disabled feature; the source cannot establish which was intended.

### C. My own recommended fix

**Corrected fix:** if data-quality badges are meant to ship, remove the early returns and retain safe error handling; if the disable is intentional, remove/adjust the dead calls and any UI promise that badges will be shown. Test valid high/medium/low data, absent quality data and thrown builder errors. Do not silently show no badge as though data quality were good.

---

## Issue 128 — Worker base URL literal is duplicated across files and global names

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Worker base URL is hard-coded 9+ times under two global names - any endpoint change must edit every copy

- Location: the literal "https://thebetceo-engine.ridwantunde636.workers.dev" is repeated 9+ times: bb-fetch.js lines 3, 191, 222, 7599, 7645; index.html 10390 (WORKER_URL), 43639, 44053, 44622; two global names for one thing (WORKER_URL -> WORKER_BASE_URL derived at 12440).
   - Why it's an issue: A single configuration value scattered across two files and two names; any base-URL change must find and edit every copy, and a missed copy silently splits traffic between endpoints (drift risk).
   - Proof: Executed (grep): 9 occurrences of the literal across the two files; two names (WORKER_URL, WORKER_BASE_URL) for the same value.
   - Damage to the engine: No wrong results today; a missed edit during an endpoint change silently routes part of the traffic to a stale host.
   - Permanent fix: Route every fallback through ONE accessor (`bbWorkerBase()` returning the single constant; WORKER_BASE_URL derived from it) and delete the other literals - fixes stay in the same classic-script/global style. Test: grep confirms a single definition; change the constant and assert every consumer (worker requests, probes, packs) uses the new base.
   - Improvement after the fix: One edit point for the worker endpoint; no possibility of split-endpoint drift.

### B. My independent verification and assessment

**Verdict: DUPLICATED CONFIGURATION CONFIRMED; NO CURRENT ENDPOINT SPLIT PROVEN. PROPOSED FIX: CORRECT WITH LOAD-ORDER CONSIDERATION.**

The same worker URL appears at multiple call sites in both source files and is represented through more than one variable name in the application. This creates maintenance drift risk, although the current literals are the same endpoint.

### C. My own recommended fix

**Corrected fix:** place one base-URL constant in a script/config location loaded before all consumers, expose a single accessor compatible with the classic-script loading order, and have `bb-fetch.js` and `BB.txt` consume it. Avoid defining an accessor only in a later script if the fetch module uses the URL before that script executes. Test by changing the one source value and verifying all worker, probe, pack and line requests use it; static grep should find only one literal definition.

---

## Issue 129 — Cloud request builder can create an empty Bearer header

### A. Original issue and original fix (as submitted)

1. [Low] [SECURITY RISK] An empty cloud token still sends an "Authorization: Bearer " header with no value

- Location: index.html: CLD.tok coalesces to "" (49691: `localStorage.getItem("BB_CLOUD_TOKEN") || ""`), and bbCloudReq (49785) always builds `Authorization: "Bearer " + CLD.tok` - so with no token the header "Bearer " (empty) is sent. Every request path that reaches 49785/49892 IS guarded by `!CLD.tok` checks (49817, 49827, 49868, bbRLEligible 49880), so the empty header is unreachable through the normal flows - hence Low hygiene only. (The original headline "Bearer undefined" was checked and is wrong for this revision: no code path produces the string "undefined" in the header. The token being sent to two origins by configuration is by design.)
   - Why it's an issue: The guard-by-caller pattern leaves the low-level builder itself willing to send an empty bearer header if a future call path forgets the guard.
   - Proof: Hand-computed: CLD.tok = "" -> header string "Bearer " -> an anomalous header on any future unguarded path.
   - Damage to the engine: None through current paths; latent malformed-header behaviour for future callers.
   - Permanent fix: In bbCloudReq build the headers conditionally: `const headers = CLD.tok ? Object.assign({ Authorization: "Bearer " + CLD.tok }, base) : base;`. Test: call bbCloudReq with an empty token and assert no Authorization header is present; with a token the header is unchanged.
   - Improvement after the fix: The request builder itself never emits an empty credential header.

### B. My independent verification and assessment

**Verdict: LATENT HARDENING ISSUE; NORMAL CALLERS GUARD AGAINST EMPTY TOKEN. PROPOSED FIX: CORRECT.**

`CLD.tok` defaults to an empty string and the low-level request builder always constructs `Authorization: Bearer ` plus that value. The ordinary caller paths cited in the finding check for a token first, so the empty header is not shown to be sent in the current standard flow. The builder itself nevertheless has an unsafe implicit precondition.

### C. My own recommended fix

**Corrected fix:** add the Authorization header only when the token is nonempty; otherwise omit it and let the endpoint return the intended unauthenticated response. Keep caller guards as a convenience, not as the only security boundary. Test empty, whitespace-only and valid token values.

---

## Issue 130 — Team dropdown can render suggestions for an input value that has since changed

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] The team dropdown fills stale suggestions over a cleared input while the catalog request is in flight

- Location: bb-fetch.js, onTeamInput (987-1046): after `await fetchLeagueTeamCatalog` the code checks ONLY `currentSignal.aborted` (1024) and never re-reads the input - clearing the field while the catalog request is in flight still fills `drop.innerHTML` and sets display:block (1036-1043): stale suggestions over an empty input. (The empty-query half of the original claim was checked and is already handled: `if (!val) { closeDrop(dropId); return; }` at 1009-1011.)
   - Why it's an issue: The input value can change during the awaited fetch; only the abort signal is re-checked, not the text the user actually sees in the field.
   - Proof: Hand-computed: type "lak", request fires, clear the field, response arrives -> currentSignal not aborted -> dropdown fills with Lakers suggestions over an empty input.
   - Damage to the engine: A stale dropdown under a cleared/changed input invites selecting a team the user already removed - wrong input in a UI path.
   - Permanent fix: After the await, bail when the input changed: `if (input.value.trim() !== val) return;` before rendering the dropdown. Test: start a slow catalog request, clear the input, and assert no dropdown appears when the response lands; a matching unchanged input must still render.
   - Improvement after the fix: Suggestions always correspond to the input's current text.

### B. My independent verification and assessment

**Verdict: CONFIRMED. PROPOSED FIX: CORRECT WITH REQUEST GENERATION.**

After awaiting `fetchLeagueTeamCatalog`, `onTeamInput` checks cancellation but does not compare the current input value with the value that initiated the request. If the user clears or changes the input while the request is pending and the original signal is not aborted, the old response can populate the dropdown.

### C. My own recommended fix

**Corrected fix:** after the await, verify the input still exists, its trimmed value still equals the request query, and its request generation is current. Close or discard stale results. Test type-then-clear, type A then type B before response, same query repeated and a successful unchanged query.

---

## Issue 131 — One failed worker capability probe discards the last known-good capability data

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] One failed worker health probe wipes the known-good capabilities, going dark for up to 60-300 seconds

- Location: bb-fetch.js, bbProbeWorker (1611-1624): ANY failed probe (2.5 s timeout, 5xx, blip) sets `__bbCaps.caps = null` - the previous good capabilities are discarded; features depending on caps (packs/slate) go dark for up to 60 s (300 s when caps were known).
   - Why it's an issue: A single network blip destroys cached, previously-verified capabilities instead of keeping them with an age bound. (The "priming covers fewer seasons" half of the original claim was checked and is not confirmed: the current bbPrimeFromWorker (1578-1600) primes the same season set the live path requests.)
   - Proof: Hand-computed: caps known and healthy -> one 2.5 s timeout -> caps null -> packs/slate disabled until the next successful probe (60-300 s).
   - Damage to the engine: Transient probe failures disable pack/slate features unnecessarily; users lose functionality for minutes after one blip.
   - Permanent fix: Keep the last good caps with a max-age and only null them after repeated failures (e.g. two consecutive probes): `if (!ok) { __bbCaps.failures = (__bbCaps.failures || 0) + 1; if (__bbCaps.failures >= 2) __bbCaps.caps = null; } else { __bbCaps.failures = 0; }`. Test: one failed probe must keep the previous caps; two consecutive failures must clear them; a success resets the counter.
   - Improvement after the fix: Capabilities tolerate single-probe blips and only drop out on sustained failure.

### B. My independent verification and assessment

**Verdict: CONFIRMED STATE TRANSITION; USER IMPACT IS CONDITIONAL. PROPOSED FIX: REASONABLE WITH MAX-AGE.**

The failed probe clears `__bbCaps.caps` even when a prior successful capability record exists. A transient timeout can therefore disable features that had been known to work until a later probe succeeds. The supplied code confirms the state transition; the precise 60/300-second outage depends on the surrounding probe schedule/cache TTL.

### C. My own recommended fix

**Corrected fix:** preserve the last known-good capability result with a freshness timestamp; distinguish “last probe failed” from “capabilities unknown.” Expire it after a documented maximum age or sustained failures, rather than after one transient failure. Reset the failure count on success. Test a single timeout, repeated failures beyond max age and recovery success.

---

## Issue 132 — Empty standings response is cached for six hours

### A. Original issue and original fix (as submitted)

1. [Low] [SILENT FAILURE] Empty standings tables are cached for 6 hours and the global cache object is read unguarded

- Location: bb-fetch.js, fetchLeagueStandings (768-806): an empty table ({} - no entries parsed) is cached `window._espnStandingsCache[lk] = { data: table, ts }` for 6 h (795) with no emptiness check; the read at 773 (`window._espnStandingsCache[lk]`) is outside the try - initialised in index.html:29479 before any user-triggered call, so it is only a load-order hazard.
   - Why it's an issue: One transient empty standings response poisons the cache for 6 h; the unguarded global read breaks if load order ever changes.
   - Proof: Hand-computed: standings request hits a moment when no rows parse -> {} cached 6 h -> standings panels show empty for the league for 6 hours.
   - Damage to the engine: Displayed standings stay empty for hours after one bad response; the global-read hazard is latent only.
   - Permanent fix: Guard the read (`window._espnStandingsCache = window._espnStandingsCache || {};` at function top) and skip caching when `!Object.keys(table).length`. Test: an empty standings response must not be cached and a later request must re-fetch; a populated table caches as before.
   - Improvement after the fix: Empty standings responses are retried instead of cached, and the cache object access is order-safe.

### B. My independent verification and assessment

**Verdict: CONFIRMED EMPTY-CACHE RISK; UNGUARDED GLOBAL READ IS A LOAD-ORDER HAZARD ONLY. PROPOSED FIX: CORRECT.**

`fetchLeagueStandings` stores the parsed table for six hours without checking that it contains rows. A transient response that parses to an empty object can therefore serve empty standings for the TTL. The global cache object is initialized earlier in the supplied app source, so the direct read is not shown to fail in the current normal load order.

### C. My own recommended fix

**Corrected fix:** initialize the cache object defensively in the function and do not cache an empty/malformed table as a successful result. If a competition legitimately has no standings, represent that as a validated provider response with a shorter/explicit negative-cache TTL. Test temporary empty then populated response, genuine no-standings league and repeated fetches.

---

## Issue 133 — KBL team-code expression can stringify undefined; EuroLeague boxscore job key may remain held after throw

### A. Original issue and original fix (as submitted)

1. [Low] [CONFIRMED BUG] Missing KBL team codes render as the literal string "undefined", and the EuroLeague boxscore pump leaks its job key when the apply step throws

- Location: bb-fetch.js, two small confirmed defects: (1) line 5611: `String(isHome ? g?.tcodeH : g?.tcodeA || "")` parses as `isHome ? tcodeH : (tcodeA || "")` - a missing tcodeH yields the literal string "undefined" as the team code; (2) the EuroLeague boxscore pump (4381-4388): `state.keys.delete(job.key)` (4387) is skipped when bbEuroFetchGameBoxscore/bbEuroApplyHistoryBoxscore THROWS - the leaked key blocks re-enqueue (the `state.keys.has(key)` guard at 4378) for the session.
   - Why it's an issue: Two independent small defects in sibling code: a precedence bug producing "undefined" team codes, and a missing finally that permanently blocks one boxscore job per throw.
   - Proof: Hand-computed: (1) g.tcodeH undefined, isHome true -> "undefined" displayed as the code; (2) apply throws -> delete skipped -> the key stays in state.keys -> that game's boxscore is never retried this session.
   - Damage to the engine: Wrong team-code display on KBL rows and a permanently-stalled EuroLeague boxscore refresh slot per thrown apply.
   - Permanent fix: (1) line 5611 -> `String((isHome ? g?.tcodeH : g?.tcodeA) || "")`; (2) wrap the apply/delete in try/finally so `state.keys.delete(job.key)` always runs. Test: a KBL row with missing tcodeH must render an empty code; force the apply to throw and assert the key is removed and the job re-enqueues on the next tick.
   - Improvement after the fix: Team codes are never the string "undefined" and the boxscore pump self-heals after throws.

### B. My independent verification and assessment

**Verdict: KBL PRECEDENCE BUG CONFIRMED. EUROLEAGUE JOB-KEY CLEANUP GAP CONFIRMED. PROPOSED FIX: CORRECT.**

The KBL ternary expression applies `|| ""` only to the away-side branch, so an absent home code can become the literal string `"undefined"` after `String(...)`. In the EuroLeague boxscore pump, deletion of the job key occurs after awaited fetch/apply work; if that work throws before deletion, the key can remain in the set and block re-enqueue for that game.

### C. My own recommended fix

**Corrected fix:** parenthesize the ternary before the fallback: `String((isHome ? g?.tcodeH : g?.tcodeA) || "")`. Put the key release in a `finally` block, while retaining error diagnostics and ensuring the key is not released before the owned operation truly ends. Test absent home/away codes, successful fetch, fetch throw, apply throw and re-enqueue on the next tick.

---

## Issue 134 — Duplicate object keys and an unused KBL header constant

### A. Original issue and original fix (as submitted)

1. [Low] [DESIGN FLAW] fetchScheduleCore's gameRefs literal contains duplicate competitionId/seasonId keys (last wins, first dead) and KBL_API_HEADERS is defined but never used

- Location: bb-fetch.js, fetchScheduleCore gameRefs literal: duplicate `competitionId` (1925 _exactCompetitionId vs 1933 bbEspnCompetitionIdentity - last wins, first dead) and duplicate `seasonId` (1926 `||`-chain vs 1934 `??`-chain - last wins); KBL_API_HEADERS (5564-5569) defined and never used (grep count 1 = the definition only). (The "_requiredLineCount = 0" claim was checked and not reproduced: 2012 assigns _verifiedRegP; that variant is not in this file.)
   - Why it's an issue: Duplicate object keys silently discard one computation of each field (whoever wrote both intended only one to win, but the surviving expression is a silent choice), and a dead header constant implies an auth contract that does not exist.
   - Proof: Executed (grep): two competitionId/seasonId keys in one literal; KBL_API_HEADERS has exactly one occurrence.
   - Damage to the engine: None today (both surviving expressions are valid); latent drift hazard whenever either expression changes without the other being removed - the same pattern that already produced real drift in the duplicated decoder defect.
   - Permanent fix: Keep ONE decided form: keep the `??` versions at 1933-1934 and delete the 1925-1926 pair; delete KBL_API_HEADERS. Test: grep shows single occurrences; a schedule fetch must resolve competitionId/seasonId identically to the current surviving expressions.
   - Improvement after the fix: The gameRefs literal has one owner per field and no dead auth constant.

### B. My independent verification and assessment

**Verdict: DUPLICATE KEYS AND DEAD CONSTANT CONFIRMED; NO WRONG CURRENT OUTPUT PROVEN. PROPOSED FIX: REASONABLE CLEANUP.**

The `gameRefs` object literal contains repeated `competitionId` and `seasonId` keys; JavaScript keeps the later definitions and silently discards the earlier expressions. `KBL_API_HEADERS` has no reader in the supplied source. The surviving expressions may currently be valid, so this establishes ambiguity/maintenance risk rather than a wrong schedule result.

### C. My own recommended fix

**Corrected fix:** retain one authoritative expression for each object property after comparing current resolved values for every provider; remove the duplicate definitions and unused header constant only after checking for external/global consumers. Add a test asserting competition/season identity for ESPN, EuroLeague and KBL schedule fixtures and a lint/static test against duplicate object keys.

---

# Cross-issue conclusions and safe implementation order

The findings should not be fixed as 134 independent edits. Several are different symptoms of one shared contract or persistence problem. The following groupings are important because applying only one member can leave the engine internally inconsistent.

## A. Handicap, winner and combined-market perspective contract

**Related issues:** 1, 2, 3, 11, 21, 23, 38, 39, 41 and 80.

First define the coordinate systems once:

- Team A margin: `projAFT - projBFT`.
- Home margin: home projection minus away projection.
- The conversion between them depends on the fixture’s Team-A role.
- Handicap line, pick identity and settlement must all use the same stated side convention.
- Simulation margin samples, pre-simulation corrections, post-simulation synchronization, P8 calibration, tuner replay and settlement must share that convention.

Then fix the winner leg’s Team-A/Team-B mapping and winner threshold (Issues 2 and 38). Use paired same-game samples for Winner & Total where possible (Issue 39), not a product that assumes independence. Apply the integer margin/settlement grid exactly once for push mass (Issues 21 and 41); do not round totals or corrupt latent continuous samples. Finally make Kelly and calibration use a consistent decisive or three-outcome probability definition (Issues 23 and 80). Do not apply any one of these patches before the common contract is documented and regression-tested in both Team-A-home and Team-A-away fixtures.

## B. Historical-time, settlement-time and replay integrity

**Related issues:** 6, 13, 25, 26, 42, 60 and 71.

The engine must distinguish at least four timestamps: event start, prediction capture, event completion/settlement availability, and data retrieval time. A historical prediction can use only results and learned parameters whose outcomes were available before that prediction’s capture timestamp. Event start plus an assumed three hours is a fallback estimate, not proof of actual settlement time. Replay filters must fail closed when a requested cutoff cannot be evaluated, while ordinary live runs must not be emptied merely because no replay cutoff was requested.

Implement one explicit as-of policy and use it across provider history, canonical history, lab splits, learner selection and OOS tuner. Carry timestamp provenance and an integrity status when exact settlement availability is unavailable. For walk-forward rows, compare `settledAt` against each holdout’s capture time; do not use event start as a substitute. Do not reuse `settledAt` as the prediction timestamp for sorting training records.

## C. Data absence must never become a numeric zero

**Related issues:** 9, 10, 22, 56, 74 and 79 (and in narrower forms 17, 30 and 126).

Use a shared strict parser for scores/periods. Missing, null, blank, malformed and boolean values must remain missing; numeric zero and numeric strings must remain legitimate values where the market/schema permits them. A completed status without actual scores is not a final score. A missing quarter is not a zero-point quarter. A missing live score is not 0–0. Direct provider H2 data for a two-period competition must be kept distinct from inferred FT-minus-H1 data.

The parser should return a structured value (`value`, `present`, `valid`, `source`) or a clearly documented null/NaN convention. Each consumer should validate the raw score before conversion and then apply competition-specific period reconciliation. Never mark an inferred half as verified unless all source inputs and overtime semantics are verified.

## D. Tracker and learner persistence must be commit-aware

**Related issues:** 12, 16, 19, 27, 28, 33, 35, 50, 54, 55, 57, 58, 59, 61, 63, 64, 65, 69, 73, 77, 83, 100 and 116–124.

Separate “accepted in memory,” “queued,” “mirrored,” and “durably committed.” A save/import/sync operation must not tell the user it succeeded until at least one durable copy is confirmed. Failed transactions must preserve the queue and re-arm retries; a partial server response must not be cached as complete; failed imports must not merge a prefix and then claim full restore. Multi-tab storage requires revisions/tombstones so merges do not resurrect intentional deletions. A timed-out stage must not commit late writes after a newer stage begins.

Fix the common persistence primitives first (database-open retry ownership, BIG-store flush, KV fallback/read migration, durable mirror retries and cache serialization). Then fix the individual callers. Otherwise, individual caller fixes will still depend on unreliable shared primitives.

## E. Market eligibility, data schemas and analytics contracts

**Related issues:** 4, 15, 17, 29, 30, 31, 32, 37, 40, 44, 51, 52, 66, 75, 76, 85 and 127.

Centralize market metadata so the same canonical market key and family are used by generation, threshold trainer, simulation, display, tracker retention, settlement and learning. Period markets need period-scale data; paint fields must only contain paint data; team-total trap keys must only use the actual selected team; market eligibility must include H2; and the UI must not silently hide or mislabel valid stored picks. Provider data should be validated before shared-store ingestion and per-market histories should use their own completeness requirements.

## F. Tuner/configuration integrity and code duplication

**Related issues:** 14, 20, 45, 46, 47, 48, 53, 67, 68, 85, 108, 110, 111, 113, 119, 127, 128 and 134.

Fix candidate selection and the core canary failure before relying on tuner outputs. Then ensure proposal apply writes to the correct market, fingerprints the same market that was evaluated, and rolls back both parameters and history metadata. Unify duplicated decoders/tables/object fields. Treat static tier mismatches as review flags until the intended policy is known; do not auto-correct numeric configuration based only on correlation across table rows.

## G. Provider identity and request/cache lifecycle

**Related issues:** 8, 29, 34, 49, 82, 84, 86–98, 99, 103, 107, 114, 128, 130–134.

Use provider IDs where available, exact aliases before fuzzy identity, and ambiguity rejection for team/event matching. Make stale request generations unable to mutate shared state. Keep last-known-good caches during refresh, do not let capped/partial data overwrite complete data, and give every fetch/body read a bounded deadline and cancellation path. Distinguish a genuinely empty provider response from a failed or incomplete request.

## Recommended implementation order

This is a dependency order, not an assertion that every listed item has equal severity:

1. **Define and test core semantics first:** Team-A/home margin coordinates; score-presence parser; market/settlement result evaluator; prediction-capture and settlement-availability timestamps.
2. **Repair source-of-truth data paths:** fixture/team identity; score ingestion and period derivation; provider as-of filtering; NCAA bundle completeness; Sporty/SofaScore/ESPN/Sportradar metadata and response integrity.
3. **Repair shared persistence primitives:** IndexedDB open retries; commit-aware BIG/KV saves; learner fallback queues; tracker cache serialization; import completion; deletion/tombstone model.
4. **Repair downstream consumers:** handicap/WOU decisions, probabilities, push handling, calibration, trap gates, P8, Kelly, per-market thresholds and tracker rendering.
5. **Repair tuning and replay:** selector destructuring, canary scope, capture-time walk-forward, per-market apply/fingerprint/rollback, and OOS sample timestamps.
6. **Complete lower-severity hardening and cleanup:** DOM escaping, request listener/timeouts, cache bounds, visible soft failures, dead duplicate code, labels, charset, icons and polling efficiency.

## Findings that remain conditional or cannot be externally verified from these uploads

- **Issue 49:** duplicate SofaScore ID is an internal fact; which Finnish mapping is wrong needs an authoritative provider ID/slug for both competitions.
- **Issue 53:** NBA tier label may be an intentional special designation; requires the intended tier policy.
- **Issue 82:** plausible synthetic-ID alias mismatch; still needs an actual raw NCAA fixture demonstrating a reciprocal match rejected after current normalization.
- **Issue 86:** plausible back-to-back fixture misselection; needs a live fixture set or deterministic provider fixture proving the resolver returns the prior final.
- **Issue 99:** hard-coded/two-season Sportradar behaviour is source-confirmed, but whether it violates the required coverage depth is a product requirement.
- **Issue 101:** `sw.js` was not supplied; the service-worker fallback cannot be checked.
- **Issue 102:** `sw.js`, `manifest.json` and image assets were not supplied; project-wide asset absence/installability cannot be checked.
- **Issue 103:** 1.5-second visible polling and repeated view/ladder parsing are source-confirmed; actual CPU/battery impact needs profiling.
- **Issue 121:** the regulation-only fallback is source-confirmed; whether a particular SportyBet market settles overtime-inclusive requires the exact official market rule for the selected competition/market variant.
- **Issue 126:** the coercion hazard exists; current runtime reachability is not shown because verified contextual producers are absent from the supplied files.

## Verification limits and final disposition

This audit is against the two uploaded source snapshots only: `BB.txt` and `bb-fetch.js`. The full deployed project, service worker, manifest, images, worker backend, external provider payloads, browser console, IndexedDB state and runtime fixtures were not included. The audit therefore verifies source structure, expressions, call paths and deterministic JavaScript semantics, but does **not** claim that a full browser/runtime regression suite was executed. Test cases in this report are proposed acceptance tests, not completed test results. No source code was modified.

The list has been checked for numbering and contains one report section for each Issue 1 through Issue 134. Findings marked confirmed are supported by the supplied source; partly confirmed, likely, latent and not-verifiable findings are deliberately kept separate. Proposed fixes have been independently challenged, and several are marked incomplete or unsafe as originally written. The corrected approaches above should be turned into patches only in the dependency order described, with regression tests passing before each shared contract is locked.

---

## Final decision register — closed items and explicit residual dependencies

This register prevents the phrase “all agreed” from being mistaken for “every underlying external fact has been independently reproduced.”

| Item | Final agreed disposition | What remains before code is changed |
|---|---|---|
| Issues 1–3 | One Team-A coordinate contract; original `_roleShift` proposal withdrawn; P10 negative-margin and plus-line corrections included. | Implement together and pass the regression gate. |
| Issues 11, 21, 23, 38, 39, 41, 80 | Coordinate/probability dependents. Issues 21/41 share one integer-handicap summary transform; Issue 39 reuses existing successful-simulation co-sampling and hardens failure fallback. | Implement only after the coordinate contract; test win/push/loss and decisive probability. |
| Issue 40 | Three hits in the last five valid H2H meetings; fewer than five = INSUFFICIENT, never a dynamic majority pass. | Implement one shared helper; separately honor strict-gate activation. |
| Issue 49 | ID 25878 is Finland 1. Division B; the A mapping is the duplicate/wrong entry. | Retrieve the actual A-tier unique-tournament ID; do not guess. |
| Issue 53 | Detectable NBA tier/value inconsistency, but intended tier cannot be inferred from source. | Keep values unchanged until the configuration owner defines tier semantics; diagnostic only. |
| Issue 60 | Historical/replay with missing cutoff fails closed; normal future live path retains latest valid fit. | Make evaluation mode explicit and test both modes. |
| Issue 99 | Provider-driven season discovery is supported by Sportradar metadata endpoints; global endpoint has a three-season ceiling. | Implement with access-aware fallback and a declared history-depth policy. |
| Issue 101 | Second model reports remote repository confirmation of the 504 script fallback; not in the attached source snapshots. | Inspect exact deployed `sw.js` and run cold/warm-cache browser tests. |
| Issue 102 | Second model reports remote repository confirmation of missing precache PNG assets; not in the attached source snapshots. | Inspect exact deployed manifest and asset directory before patching. |
| Issue 114 | Original “cached forever” claim is refuted by its own code-path caveat; retain only the narrow, low-impact unvalidated boxscore-cache seed finding. | Apply only the narrow guard if desired; do not describe it as a persistent halves-cache outage. |
| Issue 121 | Regulation-only model remains locked. Unknown market settlement scope must remain unknown; no universal OT allowance or universal UNDER-bias claim. | Change the scope default to unknown and keep unknown-scope actuals out of learner scoring. |

### No-go rules for the implementation stage

1. Do not implement Issue 1, 2 or 3 as isolated patches. They are one signed-margin contract.
2. Do not add a second `roleA` conversion after a margin/edge is Team-A-space. In particular, do not convert sim-sync's A-space edge to home-space before its `getMarginPick()` consistency check.
3. Do not implement non-zero overtime additions in analytical projections as part of Issue 3 or Issue 121. The engine's current analytical contract is regulation-only; external settlement-scope metadata is handled separately.
4. Do not add a second WOU co-sampling implementation. Reuse `bbUnifiedSimJointWou()` and fix the failed-simulation fallback.
5. Do not round shared raw margin samples globally. Quantize once in the settlement-facing handicap summary; keep WOU paired samples intact.
6. Do not make blind union-on-write changes to persistence stores without tombstones/deletion semantics; otherwise deleted rows can be resurrected.
7. Do not mark a browser, worker, or provider test as passed when only static inspection or hand arithmetic was performed.

**Final status:** all 134 findings have a written final disposition; the internal coordinate dispute is closed; the implementation tiers cover every issue exactly once. The external A-tier SofaScore ID, intended NBA tier policy, and exact deployed service-worker/manifest snapshot remain explicit evidence/owner dependencies—not hidden assumptions. No engine code or repository branch has been modified by this audit.

