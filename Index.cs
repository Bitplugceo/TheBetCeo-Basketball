# Basketball Engine — 15-Issue Post-Fix Recheck

**Review date:** 1 December 2026  
**Sources reviewed:** `index.html(1).txt`, `bb-fetch(1).js`, `sw(2).js`, `manifest.json(2).txt`  
**Review type:** source inspection plus JavaScript syntax checks. No live browser, backend Worker, provider API, IndexedDB fault-injection, or end-to-end regression run was performed.

## Executive verdict

**No — the 15-item backlog is not fully fixed.** The new files contain meaningful changes, but the evidence does not support closing all 15.

| Result | Count | Meaning |
|---|---:|---|
| Source fix appears present; runtime acceptance still pending | 1 | Issue 80 |
| Partially fixed; specific acceptance conditions still fail | 12 | Issues 16, 24, 25, 35, 40, 43, 50, 61, 69, 89, 99, 115 |
| Cannot verify from supplied files | 1 | Issue 5 — deployed Worker/backend was not supplied |
| Not fixed in supplied source | 1 | Issue 101 |
| **Total** | **15** | |

A source-level change is not a 100% completion certificate. None of these 15 has been accepted by live runtime regression evidence in this review.

## Issue-by-issue findings

### Issue 5 — Server-side security and exposed client credential
**Status: NOT VERIFIABLE — backend/deployment evidence missing.**

The newly uploaded browser files do not show the prior shared secret as a hard-coded browser credential, which is positive. But the files do not include the Cloudflare Worker/backend implementation or deployed configuration. The client source cannot establish whether unauthenticated requests, token replay, burst requests, oversized bodies, cross-origin requests, and per-user quota abuse are rejected server-side. The cloud token is still accepted from a browser prompt elsewhere (see Issue 50), so the existence of a token prompt is not proof of secure server enforcement.

**To close:** provide/review the Worker source and run deployed unauthorized, authorized, replay, burst, cross-origin, request-size, and secret-rotation tests. Rotate/revoke any credential previously shipped to clients.

### Issue 16 — Atomic learner-backup import
**Status: PARTIAL.**

The parser now stages parsed batches in memory until the stream reaches a valid closing point (`bbALStreamBatches` and `bbALImportFile`, around `index.html` lines 48960–49040). That addresses the prior risk of immediately importing a parsed prefix before discovering a truncated tail.

However, after parsing, the importer calls `bbALMergeIncoming` one batch at a time. That function invokes `bbALSaveBatch`/`bbALPutBatch` separately for each batch. Each batch is persisted in its own IndexedDB transaction; there is no single import transaction or durable import journal/final commit marker. A failure during the commit loop can therefore leave a committed prefix. The catch message says “nothing was imported” even though an error during the commit phase could happen after earlier batches were saved.

**To close:** stage into a temporary store and commit in one transaction, or use an import journal with a final visibility/commit marker. On any commit failure, the uncommitted import must remain invisible and retry must be idempotent. Test truncated files and a forced failure halfway through commit.

### Issue 24 — One market-aware manual settlement validator
**Status: PARTIAL.**

A shared `bbValidateManualSettlementScore` is now present (around lines 28992–29074), and the normal manual settlement and full re-settle entry points call it before applying the result. Handicap and Winner & Total score-based derivation have been added.

There are still winner-market bypasses: for a HOME/AWAY alias, if `pick.side` is not a resolvable `home` or `away`, the validator returns `{ok:true}`. The score-pair winner path likewise returns `{ok:true}` for an unresolvable side. This contradicts the acceptance condition to reject winner aliases/scores when the selected side cannot be verified. The non-pair winner alias path also does not reject an unresolved side for win/loss.

**To close:** reject an unresolved winner side in both alias and score-pair branches; retain the current handicap/WOU derivation. Test contradictory win/loss/push outcomes for all market aliases and both settlement entry points.

### Issue 25 — Stage-10 replay uses actual result-availability time
**Status: PARTIAL — estimated timestamps still affect eligibility.**

The new fields distinguish provider settlement time from an estimate (`providerSettledAtMs`, `availabilityEstimateMs`, `availabilitySource`, `availabilityEstimated`, and `availabilityConfidence`, around lines 54880–54894). That is useful provenance.

But when the provider timestamp is absent, the code still assigns `dateMs + 10800000` to `settledAtMs`, then filters the strict replay candidates on `r.settledAtMs < cutoff` (around line 54899). The estimate is therefore still used to decide whether the row was available before the prediction cutoff. Labelling the estimate “conservative proxy” does not make it an observed result-availability time.

**To close:** exclude estimated rows from strict point-in-time replay, or explicitly place them in a separately labelled non-proof sample. Only an observed provider/archived availability timestamp should satisfy strict availability eligibility.

### Issue 35 — Preserve unsettled picks across tracker retention
**Status: PARTIAL — core retention is improved, but the archive cap can still evict pending records.**

`normalizeAndRetainTrackerState` is now a pure returned-state helper and keeps unsettled picks in active state rather than counting them against the settled-active cap (around lines 25223–25245). The direct overflow paths also archive their overflow, and the settlement sweep includes both active and archived picks (around lines 30309 onward). This is substantial progress.

The remaining defect is that `bbTrackerRetainArchive` applies `TRACKER_ARCHIVED_LIMIT` to all archived entries without protecting unsettled ones (around lines 19506–19530; archive cap is 3,000). Once the archive is full, pending overflow entries can be removed by age/order selection just like settled records. The lifetime ledger is not a substitute for retaining an unsettled pick that has no final result. Thus the “never discard pending/unsettled” condition is not universally met.

**To close:** make archive retention exempt pending records from the archive cap, or store pending overflow in a separate uncapped settlement queue. Test 501 pending records and a full archive plus additional pending overflow through normalize, merge, restore, flush, settlement sweep and cloud round-trip.

### Issue 40 — Default strict 3-of-5 H2H gate
**Status: PARTIAL — default is Hard, but fewer than two meetings still bypass qualification.**

The toggle initializes to Hard by default (`bbInitStrictQualificationToggle`, around lines 1235–1268), and the final gate runs after prediction generation (around line 40031). Samples of 2–4 are marked insufficient and vetoed.

But `bb710H2HQualification` returns `SUPPORT_ONLY` when fewer than two valid meetings exist (around lines 1988–1995). The final evaluator also returns `SUPPORT_ONLY` below `BB_H2H_FINAL.minMeetings`, which is 2 (around lines 2082–2086 and 2235). `bbH2HFinalGate` does not veto `SUPPORT_ONLY`; it lets the prediction run normally. The requirement is that fewer than five valid same-market meetings must not qualify, including zero or one.

**To close:** treat 0–4 valid same-market meetings as `INSUFFICIENT` under the default strict mode; only five valid meetings can produce a 3-of-5 PASS/FAIL. Preserve the explicit Normal-mode override only if it remains visible and recorded with the pick. Test 0, 1, 2, 3, 4 and 5 meeting cases, including pushes.

### Issue 43 — Diagnostics on every unresolved settlement-side exit
**Status: PARTIAL.**

The diagnostic helper and several market branches now record unresolved identity reasons. Team totals and H1 team totals call `bbReportSideUnresolved`; winner, handicap and WOU have explicit diagnostic calls.

Some early pending returns still bypass diagnostics when Team-A identity is missing: handicap at approximately line 30169, Q1 team totals at line 30213, and WOU at line 30229 combine `_teamASide` absence with other early-return conditions. In those cases the function can return `pending` without recording the unresolved-side reason. Missing scores should remain ordinary pending states; missing team identity must be separately diagnosed.

**To close:** split the compound conditions and call the unresolved-side diagnostic only for the identity-missing case before returning pending. Audit every side-dependent market branch and assert one diagnostic event per unresolved signature/market.

### Issue 50 — Cloud credential storage and timeout design
**Status: PARTIAL — localStorage migration done, but browser-readable bearer token remains.**

The code migrates the legacy `BB_CLOUD_TOKEN` out of localStorage into sessionStorage and removes the localStorage entry (around lines 48944–48947). The cloud request uses AbortController and a 20-second timeout (around lines 49043–49070).

However, the token remains a long-lived JavaScript-readable bearer credential in sessionStorage, and the setup UI still prompts for the APP_TOKEN secret (around line 49155). Any same-origin script executing in the page can read sessionStorage. The more durable design in the backlog was an HttpOnly session cookie or short-lived, narrowly scoped in-memory credential, with server-side validation/rotation. The Worker source is also absent, so server-side token scope cannot be established.

**To close:** avoid persisting a reusable bearer secret in Web Storage; use an HttpOnly cookie or short-lived memory-only scoped token, rotate the old credential, and verify revocation/expiry on the deployed Worker.

### Issue 61 — Restore waits for durable import completion
**Status: PARTIAL.**

The multi-file restore path now awaits the promise returned by learner import, checks imported IDs, flushes dirty state and ledger data, and avoids reload when the durable learner store reports failure (around lines 455–499). This is an improvement over a blind fixed delay.

The full-backup restore path still calls `writeBigIdb(k)` and `writeBigLs(k)` without awaiting either result (around line 515), then continues to learner import/flush and reload logic. `writeBigIdb` is asynchronous and can fail/fallback; the restore does not verify that every big-store write committed before claiming restore completion. The generic drain also relies on a count comparison rather than verifying exact persisted IDs for the big stores.

**To close:** make big-store restore return/await an explicit per-key durable commit result; verify the restored keys and record counts against the source before reload. A failed durable commit must stop the success path.

### Issue 69 — True cancellation and stale-write fencing
**Status: PARTIAL — timeout aborts the controller, but stages are not reliably cancellable/fenced.**

`runStage` now creates an AbortController, passes a stage context, aborts after timeout and waits for the task or a second timeout (around lines 20839–20930). Some stages check `ownsRaid()` before mutation.

The “force-settle + live sync” stage does not accept/check the stage context, and calls refresh/poll operations that are not shown to consume the stage signal. `withRaidTimeout` itself is only a Promise timeout; it does not cancel the underlying task. After the second wait also expires, the orchestration can proceed/release the save hold while a non-cancellable task may still be running. This does not guarantee late writes are fenced.

**To close:** pass a generation token/signal into every mutating descendant, check ownership immediately before every write, and do not release the save hold while an old generation can still write. Use a timeout result that remains pending until cancellation is confirmed or stale writes are impossible. Test a deliberately delayed stage that resolves after timeout.

### Issue 80 — Decisive-probability Brier and ECE
**Status: SOURCE FIX APPEARS PRESENT — runtime regression still required.**

The accuracy log now persists `decWinProb` and `probabilityBasis: "decisive"`, derives conditional probability from win probability divided by one minus push probability when needed, and sets Brier contribution to null for pushes (around lines 30665–30686). Global and per-league Brier/ECE filters require a decisive probability and exclude rows with null Brier contributions (around lines 30698–30780). ECE bins use `decWinProb` consistently.

I found no remaining use of the unconditional win probability in these specific Brier/ECE calculations. This is the strongest source-level correction among the 15.

**To close:** execute the numerical acceptance test: unconditional win probability 0.40 and push probability 0.20 must produce decisive win probability 0.50; confirm win and loss contribute to Brier/ECE, push contributes to neither, and the same result appears globally and per league.

### Issue 89 — Propagate provider partial availability to consumers
**Status: PARTIAL.**

Sportradar fixture loading now distinguishes failed feeds and reports an incomplete list instead of always reporting no upcoming matches (around lines 7732–7748). ESPN fixture loading checks whether the target-day request failed before saying the day is empty (around lines 8146–8227). ESPN H2H and Sportradar history also attach `bbIncomplete` metadata.

But the H2H consumer stores `AppState.context.data.h2hIncomplete` (around `bb-fetch.js` lines 2645–2686), and the uploaded HTML does not consume that marker anywhere. The H2H data can therefore continue into prediction/qualification logic without the incomplete-source state being surfaced or handled as a degraded sample. The provider marker is not yet consistently propagated through all consumers.

**To close:** carry incomplete/failed-source metadata with the H2H values into each downstream consumer; prevent partial samples from being represented as complete; render a clear degraded-data status and fail closed wherever complete coverage is required. Test all-failed, partial-season, and clean-empty responses separately.

### Issue 99 — Sportradar history depth based on valid data need
**Status: PARTIAL.**

The fixed one-season/three-season style fetch has been replaced by discovered season IDs and a configurable multi-season scan (`srSeasonIds` / `srSeasonMatches`, around lines 7360–7416). Recent-form callers request ten rows with up to four seasons (around lines 7612–7622), and the code can mark a capped/failed fetch incomplete.

However, the stopping condition counts normalized rows across the entire season, not the requested number of valid games for the target team. More importantly, when `preferredSeasonId` is supplied, `selectedIds` is reduced to `[preferred]`, so it does not continue into older seasons to reach the requested depth. In that case the coverage-limited flag may also remain false because the loop did not reach `maxSeasonRequests`. The target-team history can still be short without a reliable incomplete marker.

**To close:** accumulate validated games for the specific team and required market/period until the requested depth is met, continuing across discovered seasons even when a preferred season is supplied. Return explicit incomplete metadata whenever the target depth is not reached.

### Issue 101 — Service-worker offline/cold-miss behavior
**Status: NOT FIXED.**

The new worker still returns a fake JavaScript comment body with HTTP 503 when `bb-fetch.js` is neither cached nor reachable (`handleScript`, lines 150–166). This is the pseudo-engine script response the issue required removing. A 503 status does not solve the placeholder-response problem.

The install handler also suppresses individual `cache.add` failures, writes a degraded marker, and the activate handler merely returns early when that marker exists (lines 11–35). It does not fail installation or prevent the incomplete worker from entering the activated lifecycle. The script request can still be intercepted by the incomplete worker.

**To close:** do not answer an unavailable script request with JavaScript placeholder content. Return a clear failed response that the page handles through an explicit script-load error/offline UI. Make required precache failure reject installation (or keep the prior worker in control); do not mark an incomplete worker healthy. Test cold-offline install, warm-offline launch, required-script fetch failure, update failure and recovery.

### Issue 115 — UTF-8 keepalive sizing and lossless deletion queue
**Status: PARTIAL.**

The legacy exit path now serializes and measures UTF-8 bytes with `TextEncoder` and a 60,000-byte budget (around `index.html` lines 25369–25386). The v3 delta path, however, is used first when v3 mode is active (`bb-fetch.js` lines 664 onward). In that path, the exit body is still measured with `JSON.stringify(body).length`, which counts UTF-16 code units rather than UTF-8 bytes (around lines 702–714). It trims picks but does not trim or batch the full deletion array to fit the actual request budget. Exit mode sends only the first pick batch while attaching the deletion list to that first body. Non-acknowledged deletion keys remain in the local delete queue, which is good, but the oversized-request and bounded-batch requirements are not satisfied.

**To close:** apply `TextEncoder` sizing to the complete serialized v3 request, including all JSON overhead and deletes. Batch deletes under the same budget, and only remove keys from the durable queue after server acknowledgement. Test multibyte data, a very large deletion queue, partial acknowledgements and forced exit-request failure/reload.

## Validation performed

- `node --check` passed for the uploaded `bb-fetch(1).js`.
- `node --check` passed for the uploaded `sw(2).js`.
- All 37 inline JavaScript blocks extracted from `index.html(1).txt` passed `node --check`.
- `manifest.json(2).txt` parsed as valid JSON and contains one icon entry.

These are syntax/JSON checks only. They do not prove browser behavior, Worker security, provider completeness, IndexedDB crash consistency, service-worker lifecycle behavior, or prediction/settlement correctness.

## Release gate for 15/15 acceptance

Do not mark the backlog complete until each residual change above is implemented and the associated test is actually run with captured output. At minimum, the final run needs: full issue-specific regression tests; IndexedDB transaction/failure injection; exact tracker-ID retention and cloud round-trip tests; late-write cancellation tests; provider partial/empty/failure tests; live deployed Worker security tests; service-worker cold/warm offline tests; UTF-8 keepalive/delete-queue tests; and the Issue 80 calibration numerical test. Record the tested file versions/build identifier so the evidence applies to the exact files being released.
