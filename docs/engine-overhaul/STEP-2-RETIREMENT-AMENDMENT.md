# Step 2 — Permanent no-history-provider league retirement

**Directive date:** 2026-12-11  
**Status:** implemented and deployed — commit `021000e3df31b9f311e16c0df5144649711516a2` on `main`, CI green, GitHub Pages deployed 2026-12-11.

The owner directed that every league/entry whose baseline Step 2 `historyProvider.provider` is `none` be permanently removed from the active engine. This amendment is additive: the original Step 2 master registry and coverage matrix remain unchanged as historical audit evidence.

## Counts

- 50 baseline no-history-provider entries retired.
- 48 selectable real competitions removed from `#leagueSelect`.
- The `Other / Mixed League` catch-all was removed from the selector.
- One already-hidden registry-only competition was retired.
- 256 selectable real competitions remain, each with a configured history-provider route: 244 Sportradar, 9 ESPN, 2 Incrowd, 1 KBL.

## Runtime consequences

- Removed entries are absent from the active league selector, league format/fetch configuration maps, SofaScore competition mappings, and the historical ledger's active league registry pack.
- A runtime retirement guard rejects them even when an old value is supplied programmatically.
- Saved predictions and prior historical records are **not deleted**. During Step 4, a saved prediction for a retired league is recorded as `EXCLUDED` with reason `league_retired_no_history_provider`; it is not fetched or reconstructed.
- The internal unknown-format fallback remains fail-closed in generic logic but is not a selectable competition, provider route, or active ledger-registry entry.

## Verification rule

The original Step 2 registry remains a 306-record baseline. The active engine must equal that baseline after subtracting exactly the 50 retired IDs. The new regression suite verifies selector absence, provider-route coverage, no active mapping resurrection, history-pipeline exclusion, and unchanged preservation of stored data.

The complete 50-ID list and baseline classifications are in `STEP-2-RETIREMENT-AMENDMENT.json`.
