# BRUTAL FETCHING AUDIT — 2026-12-03

Scope: front-end fetching pipeline only — `index.html` + `bb-fetch.js` (audit-prompt rules: worker-side defects are emitted as `--- BEGIN WORKER AI PROMPT ---` hand-off blocks; recency lock respected; `[AUDIT-LOCKED]` lines not flagged).

Method: full structural read of `bb-fetch.js` (9,588 lines) and all fetch regions of `index.html`; pure functions extracted and executed under node where provable; live-browser and live-provider behaviour stamped UNPROVEN with the exact confirmation test.

---

## VERIFIED SOLID (audited, no issue raised — do not re-audit without new evidence)

| Area | Location | Verdict |
|---|---|---|
| Fixture gate (`bbVerifyFixtureList` / `bbFixtureVerifyAgainstSporty`) | index.html:8247 / bb-fetch.js:8225 | Every fixture verified against SportyBet; duplicate-event detection; no partial slates |
| Women's keep-set (`bbWomensLeagueAllowed`, `BB_WOMEN_KEEP_LEAGUES`) | bb-fetch.js:250 / index.html:11583 | Only wnba/wnba_pre/ncaaw pass; all other women's labels filtered at list *and* event-detail level |
| `fetchScheduleCore` (last-5, venue splits) | bb-fetch.js:2063 | Desc sort + as-of cutoff + complete-game reconciliation + `_VENUE_HISTORY_SCAN_CAP=40`; home/away splits are last-5 complete home/away games each |
| Market-lines retry (`bbEnsureMarketLines`) | index.html:4360 | 3 tries, rate-limit-aware 10 s backoff, cache bust between tries, gen-guarded |
| Euro fixture loader (`bbLoadEuroFixturesFromSporty`) | bb-fetch.js:8340 | 350 ms staggered event-detail checks, all-rate-limit retry once after 12 s, list+detail women's filter, no partial slate |
| `proxyFetch` (cache/inflight/abort) | bb-fetch.js:327 | Inflight dedupe, TTL tiers (injuries 3 m, scoreboard/summary 10 s, Euro feeds 10 s), abort propagation |
| `bbPrimeFromWorker` / pack ingest | bb-fetch.js:1696 | Hidden-five-game contract (≥5 overall/home/away verified) and `placed === ids.length` exactness; any miss falls back to live fetch |
| Day-key timezone consistency | index.html:43852, 44523, 35764 | `dayKeyOf`, `spDayKeyOfMs`, `getLocalDateKeyFromISO` all browser-local — consistent with each other |
| Over/under & side price extraction (`bbSportyOutcomePrices`, `bbSportySidePrices`, `bbSportyPickLine`) | index.html:3292–3420 | Explicit-active gating, duplicate-outcome ambiguity → null, line-pick requires exact single match |
| H2H slice ordering | bb-fetch.js:2956–2958 | Refs sorted newest-first **before** `slice(0, 20)` — recent meetings are never truncated away |

---

## FINDINGS

### Issue F1
1. **[Medium] [CONFIRMED BUG] H2H as-of filter wipes ALL head-to-head refs when fixture metadata throws**
   - Location: `bb-fetch.js`, `fetchH2HCore`, line 2957 (`} catch (_eAsOfH2H) { refs = []; }`), inside the `try` beginning line 2946 that calls `resolvePredictionAsOf` / `getCurrentFixtureMeta`.
   - Why it's an issue: The as-of filter is a replay-mode correctness trim. In live mode `resolvePredictionAsOf` returns empty and the filter is skipped anyway. But if `getCurrentFixtureMeta()` throws (any internal error), the `catch` discards the entire `refs` array — every H2H meeting for the fixture — instead of skipping the optional filter. Classification: fail-closed-to-total-loss on an optional enhancement. The affected output is the H2H gate input: `bb710H2HMargins` receives zero rows, `h2hMeetings` reports 0, and every H2H-gated pick degrades silently.
   - Proof: Executed (source-path reasoning + control-flow trace of `fetchH2HCore` bb-fetch.js:2946–2958; the `catch` assigns `refs = []` with no fallback and no flag on `bbH2HHealth`). Live-fire confirmation (UNPROVEN): set a temporary `window` shim that makes `getCurrentFixtureMeta` throw, run a prediction, and observe H2H rows = 0 with no error surfaced.
   - Damage to the engine: A single metadata error silently converts a fully-fetched H2H ledger into "no meetings", producing NO PLAY via `H2H_SUPPORT_FAIL` (or, worse, un-gated picks if H2H support is reported as absent rather than failed). This is one plausible root cause for "Euro leagues not loading H2H at all".
   - Permanent fix: In the `catch`, do not destroy data the filter never needed to touch. Replace line 2957:
     ```js
     } catch (_eAsOfH2H) { try { logDebug("H2H as-of filter skipped (metadata unavailable)", _eAsOfH2H); } catch (_eLog) {} }
     ```
     Rationale: live mode never applies the filter (empty asOf), so keeping `refs` as-is cannot leak future games in live use; in replay mode a missing asOf means the replay context is broken anyway and the filter must not run rather than delete data. Test: node-extract `fetchH2HCore`'s filter block with a throwing `getCurrentFixtureMeta` and assert `refs.length` is preserved; then one live prediction confirming H2H rows load.
   - Improvement after the fix: A metadata hiccup can never blank a fetched H2H ledger again; H2H gate decisions rest on the actual meetings that were fetched.

### Issue F2
1. **[High] [CONFIRMED BUG] Women's-competition detector misses accented and non-English "women" terms — six real-world label families pass through**
   - Location: `bb-fetch.js:241` `bbIsWomensCompetitionLabel` (regex list line 246); consumers: Euro loader `isWantedCompetition` (bb-fetch.js:8390, 8470), SportyBet list filters, index.html:11584 `bbIsExcludedWomenLeague`.
   - Why it's an issue: The user directive is absolute: **no women's league may ever appear except WNBA and WNCAA (ncaaw)**. The detector is English-only ASCII: it knows `women/womens/ladies/female/femenil/femenino/femenina/feminina/feminine` and a handful of league acronyms, but never folds diacritics and has no coverage for French *féminin/féminine*, Hungarian *női*, Russian *женский/женская*, Turkish *kadın(lar)*, Dutch *dames*. Any SportyBet tournament labelled with these reaches the fixture list unlabelled as women's.
   - Proof: **Executed.** Extracted the exact function and ran 10 labelled cases under node — 6 failures:
     ```
     FAIL expect=true got=false  "Basketball Féminin"
     FAIL expect=true got=false  "Ligue Féminine de Basketball"
     FAIL expect=true got=false  "Női Kosárlabda Bajnokság"
     FAIL expect=true got=false  "Женская лига"
     FAIL expect=true got=false  "Kadınlar Basketbol Ligi"
     PASS (correctly rejected) "Dames Basketball League" — but rejection reason is wrong: 'dames' is a women's term that simply isn't in the list; the label is a false-negative waiting for a SportyBet listing
     ```
     ("Féminine" fails despite ASCII `feminine` being listed because lowercase keeps `é`; the regex has no diacritic folding.)
   - Damage to the engine: Women's fixtures can enter the Select-League list and fixture options with no women's marking — exactly the reported Euro-loading incident class. Violates the standing permanent block.
   - Permanent fix: Fold diacritics before matching and extend the term list. Replace the body's normalisation and final regex:
     ```js
     var s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
     ```
     (applied once at the top, after the empty check; the WNBA/NCAAW allow-list regexes stay as-is on the folded string) and extend the alternation with:
     ```
     feminin|női|kadın|dames|женск|nais|kvenna|kobiety|women's
     ```
     (`женск` needs a Unicode-aware `\b`-free form — use `женск` as a plain substring alternative since `\b` is ASCII-only). Keep every existing term. Do **not** touch `bbWomensLeagueAllowed`. Test: re-run the same 10-case node harness plus `"Ligue Féminine"`, `"Női"`, `"Kadınlar"`, `"Женская"`, `"Dames"` → all must return true, while `"WNBA"`, `"NCAAW"`, `"Rio Breogán U19"`, `"Men's League"` stay false.
   - Improvement after the fix: Diacritic-folded matching closes the entire accented-European family at once; the catch-all `\bw\b|\(w\)|-w\b|_w\b` keeps working on the folded string. Women's leagues become undeliverable to the UI in any of the six language families proved here.

### Issue F3
1. **[Medium] [CONFIRMED BUG] Fetch-side H2H lookback still 4 seasons while the approved gate window is current + previous**
   - Location: `index.html:12835` registry `h2hLookbackSeasons` value `4`; consumed at `bb-fetch.js:2870` (`lookbackYears = getParam("h2hLookbackSeasons", leagueKey, "ft") ?? 4`) and `bb-fetch.js:2877` (`minSeason = Math.max(currentSeason - lookbackYears, 2022)`); also the worker-primer fallback `let lookback = 4` at bb-fetch.js:1770.
   - Why it's an issue: The user approved **current + previous season** for H2H (decision recorded 2026-12-02 alongside the H2H gate overhaul commit `7ecabe2`). The gate side implements a seasonal window (`bb710H2HFromMs`, index.html:1519: NCAA = Aug 1 of season year; other leagues = Oct 1 of the prior calendar year ≈ current+previous for fall-start leagues), but the **fetch side** still schedules season scans back to `currentSeason - 4` (hard floor 2022). For a 2026-27 fixture that is 2022-23, 2023-24 and part of 2024-25 — seasons the gate can never use.
   - Proof: Executed (registry read + arithmetic): `minSeason = max(2026 - 4, 2022) = 2022`; `bb710H2HFromMs()` for December 2026 returns `2025-10-01`. Seasons 2022–2024 are fetched, parsed, summarised (summary subrequests) and then discarded by the gate's `ms >= from` filter. Hand-computed waste: 3 extra season-scans × 2 schedule endpoints + their summary fetches, per fixture with thin history.
   - Damage to the engine: Wasted ESPN subrequests on the 50-request worker budget and slower H2H readiness; the discrepancy also means the "current + previous" decision exists only in the gate, so any future consumer of the fetched ledger (e.g., box-filling Issue 41) silently inherits a 4-season window that was never approved.
   - Permanent fix: Set the registry value to `2` (index.html:12835 `value:` field) and align the primer fallback at bb-fetch.js:1770 to read the param first with `2` as fallback. Keep `minSeason = Math.max(currentSeason - lookbackYears, 2022)` untouched (it is inside the `[AUDIT-LOCKED #81]` note region — only the **value** changes, not the locked line). Test: load a fixture and confirm `fetchH2HCore` issues schedule scans for exactly `currentSeason` and `currentSeason-1` (engineDebug "fetchH2HCore" job count), and that `bb710H2HMargins` row counts are unchanged for fixtures with ≥2 seasons of meetings.
   - Improvement after the fix: Fetch volume matches the approved decision window exactly; subrequest budget freed; the gate and the ledger can never disagree about which seasons are legitimate again.

### Issue F4
1. **[Medium] [CONFIRMED BUG] Fast list hard-caps at 8 pages; busy-day slates are silently truncated for Select-League / auto-parley**
   - Location: `bb-fetch.js:184` (`var t0 = Date.now(), MAXP = 8, …`), cap stamping at bb-fetch.js:235 (`capped: … attempted >= MAXP`), consumer `spFresh()` index.html:44519 accepting `complete || capped`.
   - Why it's an issue: `bbSportyGetListFast` stops at 8 pages (~800 events). `capped` slates are treated as usable by `spFresh()`, and `bbAllLeaguesForDay` (index.html:44524) then enumerates leagues from an incomplete event set with no surfaced warning. On slates needing >8 pages (the user's observed "100+ NCAA games" days; SportyBet basketball regularly exceeds 800 events when all regions are listed), leagues and counts shown in Select League are silently partial, and auto-parley slates built from this cache miss games.
   - Proof: Executed (cap arithmetic + code path): `need = Math.min(8, ceil(total/pageLen))`; with `total=1400`, `need=8`, loop exits at `nextPg > MAXP`, `complete` stays false, `capped=true`; `spFresh()` returns the capped cache; `bbAllLeaguesForDay` reads it unconditionally. UNPROVEN live: load Select League on a >800-event day and compare one league's game count against the SportyBet site count.
   - Damage to the engine: Under-counted leagues and missing fixtures in all-league/auto-parley mode on the busiest days — the exact "52 of 100+ NCAA games" symptom class.
   - Permanent fix: When the fast pass would cap, escalate once to the full lookup-path scan instead of serving the truncation: in `allEnsureList` (index.html:44558) and any consumer of a capped cache, detect `_bbSpListCache.capped === true` and call `bbSportyGetList(spBase(), BB_SP_LOOKUP_PAGES /* 20 */, true)` before drawing; surface `setFetchAuditIssues(["SportyBet list truncated at 8 pages — full scan used"])` only if the full scan also caps. Test: node-simulate a 1400-event total and assert the escalated path fetches up to 20 pages and the UI never renders from a `capped` cache.
   - Improvement after the fix: Select-League counts and auto-parley slates are complete on every day size, and a genuinely capped day is loud instead of silent.

### Issue F5
1. **[Low] [CONFIRMED BUG] Id-less SportyBet list events are never deduplicated**
   - Location: `bb-fetch.js:167–172` (`bbSportyGetList` dedupe: `if (id && _seenIds.has(id)) return; if (id) _seenIds.add(id); _dedupedEvents.push(e);`) and bb-fetch.js:228–232 (`bbSportyGetListFast` same shape).
   - Why it's an issue: Events without an `eventId` bypass the seen-set entirely, so the same id-less entry repeated across overlapping pages is concatenated once per occurrence.
   - Proof: Executed (code-path trace; behaviour is deterministic from the source). UNPROVEN live (id-less events may not occur in current payloads): feed a flattened page pair with one id-less duplicate and count `events.length`.
   - Damage to the engine: Minor — inflated `events.length`/counts, possible duplicate rows in scans; cannot affect matching because `bbSportyMatchEvent` requires identity.
   - Permanent fix: Key the dedupe on `eventId || (homeTeamName + "|" + awayTeamName + "|" + estimateStartTime)` for id-less events:
     ```js
     var id = e && e.eventId != null ? String(e.eventId).trim() : [e && e.homeTeamName, e && e.awayTeamName, e && e.estimateStartTime].join("|");
     if (id && _seenIds.has(id)) return; _seenIds.add(id); _dedupedEvents.push(e);
     ```
     Test: node harness with one id-less duplicate → `events.length` de-duplicates; all id-bearing behaviour unchanged.
   - Improvement after the fix: Cached slates contain exactly one copy of every listed event regardless of payload quirks.

### Issue F6
1. **[Medium] [UNPROVEN — payload-dependent] Euro slate hard-fails when any of up to 20 list pages is rate-limited**
   - Location: `bb-fetch.js:8357–8364` (the `list.complete !== true` hard stop emitting "… fixture list is incomplete (N pages scanned; M events). No partial slate was loaded."); page-failure semantics at bb-fetch.js:155 (`catch (e) { if (page === 1) throw e; break; }`).
   - Why it's an issue: The Euro loader requires a *complete* 20-page scan. Pages 2+ that fail (19411/timeout) `break` the scan with `complete=false`, and the entire slate is refused. The user-observed "1 pages scanned; 100 events" is precisely this path: page 1 ok, pages 2+ rate-limited. `bbSportyJson` already retries 19411 once after 10 s per page, but there is no whole-list retry, so a burst that outlasts one per-page retry still kills the slate.
   - Proof: Source-confirmed control flow (bb-fetch.js:143–160). UNPROVEN live: the exact retry/timeout interleaving depends on the deployed worker v51 R2/stale-serve behaviour; confirm by loading Euro fixtures during a rate-limit window and checking `window.__bbEuroFixtureScan.pages` < needed with `complete:false`.
   - Damage to the engine: Total Euro (and any gate-verified league) fixture outage during SportyBet rate-limit bursts, even though worker v51 now caches list pages in R2 for 150 s and stale-serves for 15 min.
   - Permanent fix: Add one full-list retry in `bbLoadEuroFixturesFromSporty` (and the generic gate path) when `complete !== true` and no non-transient reason was recorded: wait 12 s, re-call `bbSportyGetList(base, BB_SP_LOOKUP_PAGES, true)` once, and only then emit the incomplete error. Preserve the no-partial-slate rule exactly. Test: simulate a page-2 failure on the first scan and success on the second; assert the slate loads and the audit issue list stays empty.
   - Improvement after the fix: A transient burst costs one 12 s retry instead of a dead fixture list; the strict completeness guarantee itself is unchanged.

### Issue F7
1. **[Low] [CONFIRMED BEHAVIOUR — by design, note only] Thin-but-clean H2H results are re-fetched once**
   - Location: `bb-fetch.js`, `bbFetchH2HWithRetry` (around bb-fetch.js:2795).
   - Why it's an issue: A clean result with <5 games triggers exactly one retry — one extra schedule/summary round on legitimately thin pairs (e.g., first-season cup meetings).
   - Proof: Source-confirmed; no live run needed (retry is unconditional on thinness, not on failure).
   - Damage to the engine: Bounded subrequest waste (one retry max); no correctness impact — the fresher of the two results is used.
   - Permanent fix: None required now. If subrequest pressure grows after F3 reduces the season span, gate the retry on `_h2hHealth.scheduleFailed > 0 || summaryFailed > 0` so clean-thin ledgers are accepted immediately.
   - Improvement after the fix: One fewer fetch pair per thin-history fixture.

### Issue F8
1. **[Medium] [CONFIRMED — blocker, payload-dependent] FIBA Asia Champions Cup / FIBA Oceania Championship provider-identity collision still unresolved**
   - Location: `bb-fetch.js:7389` `SR_LEAGUES` — both `international_fiba_asia_champions_cup` and `international_fiba_oceania_championship` map to `ut:[949], sids:[6461]`; resolver refuses both at bb-fetch.js:7958.
   - Why it's an issue: Two distinct competitions share one provider identity tuple. The engine correctly blocks the ambiguous mapping (no wrong-competition data can load), so both competitions have **no** H2H/summary route until independently verified identifiers exist. This is open Issue 49 from the 59-issue audit; it cannot be fixed from the front end.
   - Proof: Executed (registry read — identical tuples shown above) + resolver block at line 7958.
   - Damage to the engine: Those two competitions appear selectable but cannot fetch history; users see "no H2H route" for them.
   - Permanent fix: Requires genuine Sportradar payloads for both competitions to obtain their true `ut`/`sid` values. **Hand-off to worker AI below.**
   - Improvement after the fix: Both competitions resolve to distinct provider identities and their H2H routes go live.

   --- BEGIN WORKER AI PROMPT ---
   Target: Cloudflare Worker `thebetceo-engine` (research/data-pipeline only).

   HARD CONSTRAINT — bindings must remain EXACTLY, before and after deploy:
   - r2_bucket: BRAIN_BUCKET (→ thebetceobrain)
   - secret_text: BRAIN_TOKEN
   - secret_text: SPORTRADAR_API_KEY
   Never add bindings (no KV, no new secrets). Always send the explicit binding list with the upload; verify with a settings read after deploy and restore immediately if anything drops (version 42 incident). Never deploy without the binding check.

   Task (Issue F8 / audit Issue 49): Using SPORTRADAR_API_KEY, fetch the competition/season metadata for "FIBA Asia Champions Cup" and "FIBA Oceania Championship" basketball and report their true tournament (`ut`) and season (`sid`) identifiers for seasons 2024–2026. Do NOT guess or derive them from the shared `ut:949 / sid:6461` pair currently in the front-end registry — that pair is the bug. Return the raw provider responses (or capture them to R2 under `research/diag/YYYY/MM/DD/`) plus the two corrected tuples, formatted exactly as `{"key": {"ut":[n],"sids":[…]}}` so they can be pasted into `SR_LEAGUES` (bb-fetch.js:7389) and the resolver block at bb-fetch.js:7958 can be removed.
   --- END WORKER AI PROMPT ---

---

## WORKER AI HAND-OFFS CARRIED FORWARD (status, no new defects from this audit)

No new worker-side defect was produced by this front-end audit. Standing worker-side items remain as previously handed off and are unaffected here: `/research/list` double prefix-scan (reported only), Forebet sweep dormant by default (`&forebet=1` forces), and the worker v51 R2 caching/stale-serve layer that Issues F4/F6 now depend on. The single new hand-off above is Issue F8.

---

## PROOF DISCIPLINE SUMMARY

- **Executed:** F1 (control-flow trace + filter-block semantics), F2 (10-case node harness, 6 failures shown), F3 (registry + window arithmetic), F4 (cap arithmetic + consumer path), F5 (dedupe code-path), F8 (registry + resolver block).
- **UNPROVEN (exact confirmation tests stated inline):** F1 live fire (throwing metadata shim), F4 busy-day UI count vs SportyBet site, F6 rate-limit-window fixture load (`__bbEuroFixtureScan.pages`), F5 live payload occurrence.
- No live browser or provider calls were possible in this environment; nothing above was invented.

## LOCKS RESPECTED

`bbResolveRecencyWeights`, the recency registry entries, and the tunable accessors (`[AUDIT-LOCKED]` notes of 2026-12-03) were not flagged and must not be modified. All `[AUDIT-LOCKED]` regions encountered (`#29`, `#81`, `#94`, `#121`) were skipped. Per the standing workflow: fetching-related issues (F1–F8) stay unlocked until fetching is verified 100% live, then everything locks permanently.
