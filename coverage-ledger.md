# Coverage Ledger — full engine audit 2026-12-03 (Prompt.md protocol, MODE A)

## Inventory (0.6, measured)
- index.html: 57,649 lines, 40 script blocks, 13 style blocks, ~2,270 top-level/indented functions, 137 AUDIT-LOCKED markers, 597 empty/swallow catches, 131 innerHTML sites, 51 distinct localStorage keys, 211 addEventListener vs 11 removeEventListener, 23 setInterval, 0 eval/new Function, 0 TODO/FIXME.
- bb-fetch.js: 9,588 lines, 247 top-level functions, 31 AUDIT-LOCKED markers, 158 empty/swallow catches, 32 innerHTML sites, 1 setInterval.
- sw.js: 189 lines, CACHE_NAME bb-engine-v64, fully read this session — no issues raised (install/activate gating, navigation/script/shell handlers, timeouts cleared on both paths).
- Duplicate element IDs (U1 sweep): `trackerSummaryCounts` (index.html:28318, 28751 — render-then-populate singleton pattern, only one instance in DOM at a time: not a bug), `apReverseRandPartial` (47378, 47396 — mutually exclusive render branches: not a bug), `apLeagueRetry` (44576, 44617 — same pattern: not a bug).
- Layers active: L-NET, L-PARSE, L-STORE, L-CALC, L-UI, L-CSS(present, low risk), L-SW, L-SEC, L-ASYNC, L-BUILD, L-G, L-A.

## Mechanical sweeps (5.0) — raw hit counts
- empty/swallow catches: index 597, bb-fetch 158 (judged: G3 family → Issues 1, 9; the remainder are UI-taste guards on non-persisting paths — reviewed, no harmful gap recorded for this pass)
- innerHTML: index 131, bb-fetch 32 (X2 sweep: all interpolations pass through per-scope `esc()`/`escapeHtml()` or `textContent`; no unescaped team/name interpolation found — reviewed, no harmful gap)
- eval/new Function/setTimeout(string): 0/0/0
- fetch(: index 9, bb-fetch 10 (all with timeout/abort except sw.js handlers which have NAV_TIMEOUT)
- addEventListener/removeEventListener: 211/11 (app-lifetime document/window listeners by design; delegation used for dynamic nodes — reviewed, no harmful gap)
- setInterval: index 23, bb-fetch 1 (app-lifetime tickers; the boot-poll intervals at 53438 and 57093 are cleared or one-shot — reviewed, no harmful gap)
- Bearer: 2 (index.html:50928, 51046 — token from memory `bbCloudTokenMemory`, URL user-configured in localStorage; header added only when non-empty per AUDIT-LOCKED #129)
- hard-coded worker URLs: 1 occurrence in index.html (single source of truth)
- duplicate function definitions (G1): none detected at top level for the audited hot paths

## State-store matrix (4.12) — 51 localStorage keys enumerated
Writers/readers extracted via grep for all `localStorage.get/setItem("<key>"` sites. Notable: BB_TEAM_RESULTS_V1, BB_QX_STORE_V1 (durable mirrored, merge-on-hydrate at index.html:315-330), BB_SPORTY_MATCHES (bb-fetch writer, index readers), BB_CLOUD_* (sync family), learning family (BB_LEARNED_CONSTANTS, BB_PLATT_CALIB, BB_MARKET_ECE, ...). Orphan check: no key with writer-but-no-reader or reader-but-no-writer found in this pass. Divergence risk of the durable/localStorage mirror is mitigated by mergeStores on both hydrate and flush paths; the remaining persistence-proof gap is Issue 8.

## Coverage status (honest accounting)
- READ+TRACED this session: sw.js (full), bb-fetch.js regions 20-300 (proxy/stale-token/list/lookup/womens), 133-300, 1650-1830 (primer), 2180-2196, 2843-2960 (H2H core), 6405-6422 (played ledger), 7389/7958 (SR_LEAGUES), 8320-8560 (Euro loader); index.html regions 240-330 (bbDurable), 1495-1555 (710 windows), 2534-2615 (store save), 36495-36535 (why-pick wiring), 3833-3870 (name-in/line request), 4142-4212 (tokens/TTLs), 4321-4390 (run/lines), 44510-44560 (all-leagues), 50900-51050 (cloud), 53425-53460 (omega boot/self-test), 54680-54745 (staking), 55095-55625 (cross-check research module).
- Swept whole-file via mechanical patterns above.
- NOT yet line-by-line read (remaining ~44k lines of index.html incl. simulation, parley builders, NCAA paths, learner internals): carried to the next pass on "continue" per 0.3/0.4. No silent region was implicitly declared clean; 4.11 re-sweep obligation applies to the next pass.
- Executed proofs: E-01 (women's label harness, 6 failures), E-02 (sameTeam harness, 3 failures) — commands and outputs in evidence-log.md.

## Findings produced this pass
Issues 1-10 in all-issues.md (merged where one root cause: Issue 1 covers 3 sites; Issue 8 covers 2 stores).
