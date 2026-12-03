# TheBetCeo Basketball — Engine Audit Prompt

Copy everything below the line into the auditing model.

---

You are an independent senior basketball-betting-engine auditor. Audit the repository `bitplugceo/TheBetCeo-Basketball` (public, GitHub Pages). The entire app is one file: `index.html` (~4.27 MB, 40 inline `<script>` blocks) plus `sw.js` (service worker). Audit the live `main` branch.

## Hard constraints — read before anything else

1. **[AUDIT-LOCKED] blocks are untouchable.** The file contains markers of the form `[AUDIT-LOCKED #N] CLOSED - FIXED AND VERIFIED ... do NOT flag, re-audit or modify`. You must not propose edits to any line inside an [AUDIT-LOCKED] span. Two locks are critical to this audit:
   - Line 5398: `>> [AUDIT-LOCKED] USER-APPROVED DESIGN: The basketball prediction model is regulation-only ... Never add OT points ... Do not re-audit, reinterpret, or change it unless the user explicitly authorises a change.` — the regulation-only scoring design is permanently locked.
   - Line 2307: `/* [AUDIT-LOCKED #40] ... Fix: Implement one shared fixed last-five H2H qualification rule. */` — the H2H support-threshold rule (`bbH2HFinalRequired`, lines 2309–2312: `Math.min(n - 1, 3)` over `Math.min(max(decided−1,2),3)` semantics, window 5, minMeetings 2) is locked. The threshold POLICY may not be changed; message/diagnostics code around it may be.
2. **TN- markers do not exist in this codebase.** Do not invent `TN-BLK-nnn` / `TN-JS-nnnn` ids. Report locations as: actual file, function/constant/element id, and current line number(s) on `main`.
3. Verify, do not trust. Every claim below marked **Executed** was produced by running extracted code in Node. Re-derive each proof yourself; if you cannot reproduce one, say so and mark it UNPROVEN with the exact test required.
4. Standing workflow if you apply fixes: commit DIRECTLY to `main` (no PRs). Bump `sw.js` `CACHE_NAME` (currently `bb-engine-v67_stray_hx_fix_20261203`) on any app change. Verify with `node --check sw.js` and a parse loop over all 40 inline script blocks (`new Function(code)` per block).
5. Issues are numbered 1–6. Audit them in order and report each in EXACTLY this format:

```
Issue N:
N. [High|Medium|Low] [CONFIRMED BUG|CONFIRMED LIMITATION|WORKING AS DESIGNED|RISK] <issue name>
   - Location: <file, function/constant/element id, current line number(s); note "no TN- marker">
   - Why it's an issue: <classification, what the code does, what it should do, affected calculation/market, technical explanation, dependencies>
   - Proof: <Executed | Hand-computed | UNPROVEN + exact confirmation input/test>
   - Damage to the engine: <actual or potential damage>
   - Permanent fix: <one single decided fix, exact replacement code, and how to test it; never touch [AUDIT-LOCKED] lines>
   - Improvement after the fix: <what works correctly afterwards>
```

## How to execute code proofs

- Extract each inline script block and syntax-check it:
  `node -e "const fs=require('fs');const html=fs.readFileSync('index.html','utf8');const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m,i=0,f=0;while((m=re.exec(html))){if(!m[1].trim())continue;i++;try{new Function(m[1])}catch(e){f++;console.log(i,e.message)}}console.log(i,'blocks',f,'failures')"`
- For behaviour proofs, extract the specific functions (`bb710H2HQualification` 2164–2183, `bb710MarginQualification` ~2186–2205, `bb710H2H` 1954–2113, `bbH2HFinalRequired` 2309–2312) into a Node harness and stub `window`, `AppState`, `bb710Count`, `bb710Value`, `bb710CutoffMs`.
- League-route cross-check (reproduce the 47-league list): parse all `<option>` values of `#leagueSelect`, then filter out keys present in `US_ESPN_LEAGUES` (18551), `SR_LEAGUES` (43445), and `euroleague`/`eurocup`/`intl_friendly`/`club_friendly`.

## The issue list to audit

### Issue 1:
1. [High] [CONFIRMED BUG] H2H_SUPPORT_FAIL veto message hides pick direction, line, and per-meeting values, making vetoes unverifiable
   - Location: `index.html` — fail sites inside `bb710ApplyGate` at lines 2276 (margin/handicap path) and 2300 (totals path); data source returns `bb710H2HQualification` (2164–2183) and `bb710MarginQualification` (~2186–2205). No TN- marker.
   - Why it's an issue: [CONFIRMED BUG]. When the H2H gate vetoes, the emitted reason is `"<used> verified same-market meeting(s) do not meet the support threshold (<hits>/<used> support; <requiredHits> needed; <pushes> push(es) excluded; support is measured over decided meetings only)."` It omits the pick direction, the market line, and the per-meeting values, so a veto like `0/4 support; 3 needed` cannot be checked against the actual meetings. The series values exist in scope (the `values`/`margins` arrays inside the qualification functions) but are discarded — only aggregate counts survive into the returned object. What it should do: print direction, line, and each decided meeting value (newest-first) in the veto reason. Affected markets: ft, team_a, team_b, lq, and every market gated by `H2H_SUPPORT_FAIL`. Dependency: must not alter the locked threshold rule (`bbH2HFinalRequired`, AUDIT-LOCKED #40) — this is a reporting fix only.
   - Proof: Executed. Node reproduction of the Miami Heat vs Washington Wizards fixture (line 230.5, form projection 218.8 → pick UNDER): all 4 H2H meetings went OVER the line → hits 0, decided 4, `requiredHits = min(4−1,3) = 3` → `status:"FAIL"` → veto `H2H_SUPPORT_FAIL` on ft, team_a, lq with the message above containing no meeting values. Confirmed no code path after the fail sites adds them.
   - Damage to the engine: vetoes are unfalsifiable for the operator; a correct series can be mistaken for a data failure, and real data bugs (e.g. wrong-team rows) are indistinguishable from legitimate 0/4 sweeps. Every H2H-vetoed market on every fixture is affected.
   - Permanent fix (single, decided — reporting only, no policy change): (a) In `bb710H2HQualification` line 2181 return, add `values: values,` to the returned object. (b) In `bb710MarginQualification` line ~2204 return, add `values: margins,`. (c) Replace the reason string at BOTH fail sites (2276 and 2300) so the message becomes, e.g. for 2300: `if (h2h.status === "FAIL") return fail("H2H_SUPPORT_FAIL", (h2h.used === 0 ? "H2H : Team A 0/5 Team B 0/5" : h2h.used + " verified same-market meeting(s) do not meet the support threshold (" + h2h.hits + "/" + h2h.used + " support; " + h2h.requiredHits + " needed; " + h2h.pushes + " push(es) excluded; support is measured over decided meetings only).") + " Pick " + direction + " vs line " + Number(p.line) + "; decided meeting values newest-first: [" + (Array.isArray(h2h.values) ? h2h.values.join(", ") : "n/a") + "].", { form: p.formWindowDiagnostics, h2h: h2h });` (for the margin site use the in-scope `team` variable instead of `direction`). Test: Node harness with 4 stub meetings all over the line → assert the fail reason contains `Pick UNDER vs line 230.5` and the four values in newest-first order; then run the 40-block parse check and bump SW cache.
   - Improvement after the fix: every H2H veto becomes self-evidencing — the operator sees exactly which meetings decided the veto and can catch wrong-team/wrong-market row ingestion on sight.

### Issue 2:
2. [High] [CONFIRMED LIMITATION] 47 UI leagues have no auto-fetch route and silently degrade to manual entry
   - Location: `index.html` — league picker `<select id="leagueSelect">` (line 9120, 306 options); routing constants `US_ESPN_LEAGUES` (18551), `SR_LEAGUES` (43445); router `bbResolveHistoryProvider` (18518). No TN- marker.
   - Why it's an issue: [CONFIRMED LIMITATION]. The router resolves a history provider only for keys in `US_ESPN_LEAGUES` (8 keys) or `SR_LEAGUES` (255 keys), plus `euroleague`/`eurocup` (incrowd). 47 selectable league keys match neither, so auto-fetch has no schedule/summary feed: every input for those leagues must be typed by hand, and users get no signal why. What it should do: either map each league to a provider feed or visibly mark it manual-only in the UI.
   - Proof: Executed. Cross-check of all 306 `<option>` values against both constants produced exactly 47 unmatched real leagues: albania_national_championship, albania_superliga, angola_league, armenia_a_league, azerbaijan_abl, bahrain_premier, cuba_lsb, ecuador_basquetpro, egypt_premier, el_salvador_lnb_tercera, georgia_georgia_league_u22, guatemala_national, hongkong_a1, iceland_1st, india_inbl, bal, fiba_asia_preq, international_fiba_afrobasket_qualification, international_olympic_games_qf, international_u20_international_friendly_games, international_united_youth_league, ireland_super_league, italy_supercoppa_lnp_serie_b, kosovo_superleague, kuwait_div1, luxembourg_total, mali_coupe_de_mali, malta_div1, malta_shield_trophy, mexico_cibacopa, moldova_div1, mongolia_league, morocco_n1, nicaragua_lsb, nigeria_premier, panama_lpb, peru_lnb, romania_liga_i, russia_russian_cup, rwanda, saudi_league, senegal_n1, singapore_nbl, slovenia_1a, uae_national_league, uzbekistan_super. (`' + i + '` and `unknown` are dynamic placeholders; the two friendly keys are intentionally manual.)
   - Damage to the engine: for 47 leagues the engine's core promise (auto-fetch all inputs 100%) silently fails; users assume a bug on every fixture in those leagues.
   - Permanent fix (single, decided): add the verified Sportradar season ids (`ut`/`sids`) for each of the 47 leagues to `SR_LEAGUES` where a feed exists, and for any league with no feed, tag its `<option>` in `#leagueSelect` (line 9120) as manual-only (e.g. append ` — manual entry`) so the UI states the limitation. No [AUDIT-LOCKED] lines are involved. Test: re-run the route cross-check — unmatched real-league list must be empty or every remaining league must be visibly tagged manual-only.
   - Improvement after the fix: every selectable league either auto-fetches or explicitly declares itself manual; no silent gaps.

### Issue 3:
3. [Medium] [CONFIRMED LIMITATION] Stale Sportradar season ids for season-named cup competitions 404 at season rollover
   - Location: `index.html` — `SR_LEAGUES` constant, line 43445, entries keyed by season-specific slugs (e.g. `germany_bbl_pokal_26_27`, `spain_copa_del_rey_2026`, `international_euroleague_supercup_2026`, `usa_nba_cup_2026`, `spain_copa_del_rey_2026`). No TN- marker.
   - Why it's an issue: [CONFIRMED LIMITATION]. These `sids` point at one specific season's feed. When the competition's next edition starts (or the old feed is retired), the schedule/summary URLs built from them return HTTP 404 and that competition stops fetching until the ids are hand-updated. Since commit `f69302e` a definitive 4xx no longer flags `h2hIncomplete` (so markets are no longer mass-vetoed `H2H_PROVIDER_INCOMPLETE`), but the affected rows still never load.
   - Proof: Hand-computed from the season-scoped slugs and the URL-building code paths; the 404s themselves are UNPROVEN in this environment (sandbox network blocked). Confirmation test required: request one schedule URL for a retired-edition competition (e.g. the 2026 supercup feed) and observe HTTP 404, then confirm its rows never enter `window.__h2hGateRows`.
   - Damage to the engine: complete fetch failure for those competitions each season rollover, discovered only when users report missing data.
   - Permanent fix (single, decided): introduce a season-rollover check that, on a definitive HTTP 404 for a season-scoped `sids` entry, surfaces a one-line console/banner diagnostic naming the league key and the dead sid (`[bb] SR season feed 404: <leagueKey> sid <n> — update SR_LEAGUES`) instead of failing silently, and update the affected `sids` entries to the current editions. No [AUDIT-LOCKED] lines involved. Test: stub a 404 for one league key in a Node harness of the schedule fetcher and assert the diagnostic fires and the league is reported; verify the updated sids return HTTP 200 schedule JSON.
   - Improvement after the fix: rollover breakage becomes a visible, actionable one-line diagnostic and affected competitions fetch again.

### Issue 4:
4. [Low] [WORKING AS DESIGNED — AUDIT-LOCKED] Regulation-only scoring strips overtime points ("losing points" reports)
   - Location: `index.html` — `_regSumM` / `_regSumO` computation at 38296–38313 inside the ledger builder (`ms = _regSumM` at 38313); design lock at line 5398.
   - Why it's an issue: it is NOT a defect. The model is user-approved regulation-only: OT points are stripped consistently from every series, simulation sample, and gate input so all markets are regulation-comparable. Complete box scores (e.g. 112 = 29+28+26+29, 99 = 27+20+26+26) pass through intact; nothing is lost unless the game went to OT.
   - Proof: Executed. Node simulation of the ledger gate with the 112/99 regulation box passed all gates with totals intact; the `_regSumM <= 0 || _regSumM > _finalM` guard at 38298 correctly rejects only malformed rows.
   - Damage to the engine: none in the engine; the only damage is user confusion when an OT game's ledger total differs from the official box score.
   - Permanent fix: NONE PERMITTED. Line 5398 explicitly forbids reinterpretation or change without explicit user authorisation. Do not propose code changes; at most propose a UI note on OT games stating that engine totals are regulation-only.
   - Improvement after the fix: n/a (locked by user-approved design).

### Issue 5:
5. [Medium] [WORKING AS DESIGNED] Last-5 form inputs require fully aligned games; partially boxed games drop out of the window
   - Location: `index.html` — input-integrity alignment check at 11050–11051 (`aligned = ids.length === ftRows.length && ... && overallRows.every(r => r.regulationScoreVerified && ...)`), consuming ledger rows built in `fetchScheduleCore` (~38280–38330). No TN- marker.
   - Why it's an issue: [WORKING AS DESIGNED] by intent but worth an explicit decision. A game enters the form (FT/1H/4Q) series only when FT + 1H + all four quarters come from the same game record. Games missing any piece are excluded, so a streak of partially boxed games shrinks the last-5 input below 5 even though each piece exists somewhere.
   - Proof: Executed. Harness feeding 5 games where one game lacks a verified Q4 row produced `completeOverall = 4` and `aligned = false`, dropping the game from the form series.
   - Damage to the engine: smaller form samples than the data actually allows; projections computed on fewer than 5 games carry wider variance, and users perceive "fetch not 100%".
   - Permanent fix (single, decided — only if the user authorises relaxing the anti-mixing rule): keep alignment mandatory for the same-game identity check but allow a game into the form series when FT and all four regulation quarters verify from the same row while only the 1H split is missing, deriving the missing 1H as Q1+Q2 of that same row. Implementation: relax the `aligned` predicate at 11050 to accept `r.myH1 == null && r.q1 != null && r.q2 != null` rows by setting `myH1 = q1 + q2` (and the opponent equivalent) during ledger build instead of excluding the row. Do NOT touch the adjacent [AUDIT-LOCKED I28] alignment lock at 18387 (schedule-strength weights) — that lock governs a different consumer. Test: harness with one 1H-missing game → assert `aligned === true`, `completeOverall === 5`, and `myH1 === q1+q2` for that row; run the 40-block parse check.
   - Improvement after the fix: form inputs use the full last-5 window whenever FT+4Q exist, eliminating the most common cause of "inputs not 100% loaded" without mixing data across games.

### Issue 6:
6. [Medium] [RISK] EuroLeague incrowd politeness window is at its most aggressive setting (650 ms)
   - Location: `index.html` — `bbEuroScheduleHistoryBoxscores` (40771–40808); the 650 ms wait (`Math.max(0, 650 - (Date.now() - state.lastRequestAt))`) and the reported `minimumRequestIntervalMs: 650` at line 40808. No TN- marker.
   - Why it's an issue: [RISK]. Commit `680fcf2` cut the background boxscore pump's inter-request delay from 6.5 s to 650 ms (10×) to meet the load-speed requirement. A full uncached EuroLeague season history means hundreds of back-to-back requests to `feeds.incrowdsports.com` with no adaptive backoff on success. If incrowd enforces rate limits, this produces HTTP 429s mid-load, failing boxscores and re-queueing games for 30 minutes.
   - Proof: Hand-computed: at 650 ms/request, ~300 boxscores ≈ 3.25 minutes of continuous request pressure. The 429 behaviour itself is UNPROVEN here (sandbox network blocked). Confirmation test: load an uncached EuroLeague season on the live site and watch the network tab for HTTP 429 from feeds.incrowdsports.com.
   - Damage to the engine: potential mid-load 429 storms → failed boxscores → inputs and H2H silently incomplete for 30-minute backoff windows; this would directly contradict the "everything loads 100%" requirement.
   - Permanent fix (single, decided): add 429-aware adaptive pacing to the pump in `bbEuroScheduleHistoryBoxscores`: on any HTTP 429 response, raise the effective politeness interval to 3000 ms for the remainder of the run (and keep the existing 30-minute game backoff); keep 650 ms as the default. Exact behaviour: store `state.politenessMs = 650` at pump start; in the response handler, `if (res.status === 429) state.politenessMs = 3000;`; use `state.politenessMs` in the existing wait expression. No [AUDIT-LOCKED] lines involved. Test: stub three 429 responses in a Node harness of the pump → assert the interval used for subsequent waits is 3000 ms and the run completes with all games queued/attached; run the 40-block parse check and bump SW cache.
   - Improvement after the fix: the 10× speed is retained for normal loads, and incrowd throttling degrades gracefully instead of failing boxscores.

## Reporting requirements

- For each issue output the exact format above. If your audit refutes an issue, keep the numbering, change the tag to `[REFUTED]`, and show your Executed refutation.
- Never propose edits to [AUDIT-LOCKED] spans (list of locks above; scan for `AUDIT-LOCKED` before every proposed edit).
- Every Proof line must start with `Executed`, `Hand-computed`, or `UNPROVEN` — no exceptions.
- If you apply fixes: direct commits to `main`, one commit per issue, SW `CACHE_NAME` bumped once at the end, all 40 inline blocks parse-checked, and each commit message prefixed `Fix Issue N:`.
