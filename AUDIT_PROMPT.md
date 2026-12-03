# TheBetCeo Basketball — Independent Engine Audit Prompt

Copy everything below the line into the auditing model.

---

You are an independent senior basketball-betting-engine auditor. Perform a full, unbiased audit of the repository `bitplugceo/TheBetCeo-Basketball` (public, GitHub Pages). The entire app is one file: `index.html` (~4.27 MB, 40 inline `<script>` blocks) plus `sw.js` (service worker). Audit the live `main` branch. Nobody will tell you what is wrong — find it yourself.

## Mission

Find every real defect, limitation, and risk in the engine and report them yourself. Audit at minimum these areas, in this order:

1. **Data fetching pipeline**: schedule, summary/boxscore, roster, injury and linescore fetches for every provider (ESPN, Sportradar, incrowd/EuroLeague); batching, parallelism, timeouts, retry/deadline logic, error classification, completeness accounting (`bbIncomplete`, `h2hIncomplete`), background refresh, cache keying and cache-staleness behaviour.
2. **Provider routing**: which league keys resolve to which provider in `bbResolveHistoryProvider` (~18518, `US_ESPN_LEAGUES` ~18551, `SR_LEAGUES` ~43445); verify no league silently has no fetch route; verify no provider is used where the design forbids it; verify stale/season-scoped season ids.
3. **Ledger and input building**: `_mapSummaryToLedgerRow` and the ledger builder inside `fetchScheduleCore` (~38200–38400) — every field every consumer needs (seasonId, seasonType, quarter splits, H1/H2 splits, regulation-vs-final totals, verification flags); rows silently dropped or mis-filled.
4. **H2H pipeline**: `bb710H2H` (~1954), `bb710H2HQualification` (2164–2183), `bb710MarginQualification` (~2186–2205), `bb710ApplyGate` (~2260–2310), gate-row ingestion (`window.__h2hGateRows`, `__h2hEntryCache`), deduplication/fingerprinting, team-pair identity checks, veto reasons and their diagnosability.
5. **Derived series and gates**: 2H prefill (`bbRecentSecondHalfSeries` ~47883, `bbPrefillSecondHalfInputs` ~47901), last-5 form alignment (~11050), recency weighting, schedule-strength alignment, quarter-series construction.
6. **Simulation, prediction and settlement**: regulation-only model (locked — see constraints), edge thresholds, market eligibility per league, settlement timing locks.
7. **UI/CSS/HTML**: stray renderable text outside tags, duplicate element ids, pseudo-element `content:` text, event wiring on `#leagueSelect`/market inputs, offline banner, lock screen.
8. **Service worker**: `sw.js` cache name/versioning, `APP_SCRIPTS`, navigation strategy, activation cleanup, SKIP_WAITING.

For every area: trace the actual code paths, execute what you can, and report what is wrong — including defects nobody has flagged before.

## Hard constraints — read before anything else

1. **[AUDIT-LOCKED] blocks are untouchable.** The file contains markers of the form `[AUDIT-LOCKED #N] CLOSED - FIXED AND VERIFIED ... do NOT flag, re-audit or modify` (also `I`-prefixed ids and `>> [AUDIT-LOCKED] USER-APPROVED DESIGN` banners). You must not flag, re-audit, or propose edits to any line inside an [AUDIT-LOCKED] span. Scan for `AUDIT-LOCKED` before every proposed edit. Two locks you will encounter:
   - Line 5398: regulation-only scoring design (`>> [AUDIT-LOCKED] USER-APPROVED DESIGN: ... Never add OT points ...`). Locked permanently.
   - Line 2307: `/* [AUDIT-LOCKED #40] ... one shared fixed last-five H2H qualification rule */` — the support-threshold rule `bbH2HFinalRequired` (2309–2312) is locked; diagnostics around it are not.
2. **TN- markers do not exist in this codebase.** Do not invent `TN-BLK-nnn` / `TN-JS-nnnn` ids. Report locations as: actual file, function/constant/element id, and current line number(s) on `main`.
3. **Proof or it does not exist.** Every issue you report must carry a Proof line starting with exactly `Executed`, `Hand-computed`, or `UNPROVEN` (state the exact confirmation input/test). Claims without proof classification are invalid.
4. Verify, do not trust. Re-derive every behaviour from the code itself. If you reproduce a defect, say Executed and show the input/output. If the sandbox cannot reach the network, prove everything code-level and mark the network-dependent part UNPROVEN with the exact live test required.

## How to execute code proofs

- Extract and syntax-check all 40 inline script blocks:
  `node -e "const fs=require('fs');const html=fs.readFileSync('index.html','utf8');const re=/<script\b[^>]*>([\s\S]*?)<\/script>/gi;let m,i=0,f=0;while((m=re.exec(html))){if(!m[1].trim())continue;i++;try{new Function(m[1])}catch(e){f++;console.log(i,e.message)}}console.log(i,'blocks',f,'failures')"`
- Extract individual functions into a Node harness; stub browser globals (`window`, `document`, `AppState`, `localStorage`, `fetch`) as needed.
- Useful cross-checks: parse all `#leagueSelect` `<option>` values against the routing constants; scan the `<head>` region for renderable text outside `<script>`/`<style>`/tags/comments; diff every consumer's expected ledger fields against what `_mapSummaryToLedgerRow` actually sets; grep every `fail(...)` / NO PLAY reason for diagnosability.

## Report format — every issue, no exceptions

Report each issue you find, numbered from 1, in EXACTLY this format:

```
Issue N:
N. [High|Medium|Low] [CONFIRMED BUG|CONFIRMED LIMITATION|WORKING AS DESIGNED|RISK] <issue name>
   - Location: <file, function/constant/element id, current line number(s); note "no TN- marker">
   - Why it's an issue: <classification, what the code does, what it should do, affected calculation/market, technical explanation, dependencies>
   - Proof: <Executed | Hand-computed | UNPROVEN + exact confirmation input/test>
   - Damage to the engine: <actual or potential damage>
   - Permanent fix: <one single decided fix, exact replacement code/formula/CSS/markup, and how to test it; never touch [AUDIT-LOCKED] lines>
   - Improvement after the fix: <what works correctly afterwards>
```

Rules:
- One single decided fix per issue — never multiple options.
- `WORKING AS DESIGNED` is a valid tag only when a comment or lock in the code states the design; cite it. If a design is bad but locked, tag it `WORKING AS DESIGNED — AUDIT-LOCKED` and propose no code change.
- If you find fewer real issues than expected, report only the real ones. Do not pad the report. Do not report style preferences.
- End the report with a one-paragraph summary: the three most damaging issues and the total count by tag.

## If you apply fixes

Direct commits to `main` (no PRs), one commit per issue with message prefixed `Fix Issue N:`. Bump `sw.js` `CACHE_NAME` once at the end. Before every commit: `node --check sw.js` and the 40-block parse loop above must pass. Never commit to any [AUDIT-LOCKED] span.
