# Cloudbet line fetch audit — 2026-12-14

Owner request: browse cloudbet.com like a normal visitor, load random games from random leagues in the
engine, compare the engine's lines with what Cloudbet lists and with SportyBet, and fix everything that
is wrong so every listed Cloudbet line is fetched, at the main/mid line.

## 1. What was wrong

### 1.1 Lines whose prices Cloudbet had paused were thrown away (main bug)

Cloudbet's public odds feed often serves a game's **FT total, FT spread, money line, 1H total, 1H spread
and sometimes team totals** with every selection `SELECTION_DISABLED`, `price: 0`, `maxStake: 0`,
while cloudbet.com shows the same lines with normal prices. Raw dump run 49271009142:

| Game (league) | FT total | FT spread | 1H total | Team totals | 2H / quarters |
|---|---|---|---|---|---|
| Maccabi Tel-Aviv v Zalgiris (Euroleague) | paused | paused | paused | priced | priced |
| CHA Hornets v TOR Raptors (NBA) | paused | paused | priced | paused | priced |
| Beijing Ducks v Fujian (CBA) | paused | paused | paused | priced | Q1 only |
| AB Berck v Lyon (France NM1) | paused | paused | not listed | not listed | not listed |
| Pergamino v Venado Tuerto (Argentina LNB) | paused | paused | not listed | not listed | not listed |
| Holbaek-Stenhus v Team Fog Naestved (Denmark) | paused | paused | paused | — | — |
| Donar v Kangoeroes (BNXT) | paused | paused | priced | — | priced |
| Skyliners v London Lions, Manresa v Bahcesehir (Eurocup), Sacred Heart v Queens (NCAA) | priced | priced | priced | priced | priced |

The Worker's earlier fix (BB-CB-SUSPENDED-LINES-V1, [AUDIT-LOCKED #11]) was meant to keep these, but it
still required `price > 1`, and paused selections have price 0, so **every paused line was dropped**.
That is exactly the "Not in the Cloudbet line feed: FT total" the owner saw on Joventut v Obradoiro and
BG Gottingen v Giessen.

The audit tool had the same blind spot (it only counted priced lines), so it reported "0 missing".

### 1.2 Cloudbet's main line
Cloudbet lists each submarket's **main line first**, then the alternates. Checked by hand on cloudbet.com:

| Game | Market | First line in feed | cloudbet.com main line |
|---|---|---|---|
| Maccabi v Zalgiris | FT total | 177 | O/U 177 (1.88/1.88) |
| Maccabi v Zalgiris | FT spread | home +1.5 | +1.5 (1.86) / -1.5 (1.90) |
| Maccabi v Zalgiris | 1H total | 88.5 | 88.5 (1.89/1.87) first |
| CHA v TOR | FT total | 211 | O 211 |
| Gottingen v Giessen (owner screenshot) | FT total | — | 158.5 (1.79/1.86) |

With paused prices there is nothing to balance, so the main line has to come from this order.

### 1.3 2H total mixed two different markets
Cloudbet has "2nd half - total (Excl. Overtime)" and "2nd half - total (Incl. Overtime)". Both fed the
engine's 2H field and the balance rule could pick the incl.-OT line. Maccabi: incl. OT 88.5 (1.85/1.89),
excl. OT 87.5 (1.85/1.89). SportyBet's 2H line is **87.5 (1.85/1.90)** = the regulation one.

## 2. What was fixed (all on main, Worker deployed by deploy-worker.yml)

| Marker | Where | Fix |
|---|---|---|
| BB-CB-SUSPENDED-LINES-V2 [AUDIT-LOCKED #12] | new-worker.js `cbMapMarkets` | paused lines are served (odds `null`, `suspended:true`) instead of dropped |
| BB-CB-MAIN-LINE-V1 [AUDIT-LOCKED #12 / #205] | Worker + index.html `bbSportyPickLine`, `bbSportyResolveHandicapLine` | first listed line per submarket (per team for team totals) is flagged `cbMain`; when no prices exist the app uses it for totals, team totals and the spread |
| BB-CB-2H-REGULATION-V1 [#205] | index.html `bbSportyPickLine` | 2H field uses only the excl.-OT ladder when Cloudbet lists it |
| audit tool | tools/cloudbet-lines-audit.js | paused ladders count as listed; examples print the event id |

Priced markets still use BB-MIDLINE-V2 (most balanced line). Paused prices are never used as betting
prices; the engine shows "Line read from a suspended Cloudbet market (line only, prices not used)".

## 3. Results after the fix

Live audit (real app resolver against the deployed Worker), run 49272653412, 40 games:

| Field | listed | filled | missing | not-mid |
|---|---|---|---|---|
| FT total | 35 | 35 | 0 | 1* |
| 1H total | 23 | 23 | 0 | 1* |
| 2H total | 3 | 3 | 0 | 0 |
| Team A / B total | 22 / 22 | 22 / 22 | 0 | 0 |
| 1H team A / B | 13 / 13 | 13 / 13 | 0 | 0 |
| Q1 / Q2 / Q3 / Q4 | 19 / 13 / 13 / 13 | all | 0 | 0 |

\* Jilin v Zhejiang (CBA) about 20 minutes before tip-off: the line moved between the audit's two reads.
A second run (49273152394, 12 games, all paused FT totals) shows 12/12 filled and 0 not-mid.

Before the fix the same audit filled 3 FT totals out of 40 games.

## 4. Engine vs Cloudbet vs SportyBet — Maccabi Tel-Aviv v Zalgiris (Euroleague, 15 Dec 17:00 UTC)

| Market | Engine now | cloudbet.com | SportyBet | Match |
|---|---|---|---|---|
| FT total | 177 (paused, line only) | 177 (1.88/1.88) | 177.5 (1.83/1.95), 178.5 (1.92/1.86) | Cloudbet exact; SportyBet ~1 point higher (different bookmaker) |
| FT spread | home +1.5 (paused) | +1.5 | home +1.5 (1.88/1.97) | yes |
| 1H total | 88.5 (paused) | 88.5 | 88.5 (1.83/1.97) | yes |
| 2H total | 87.5 (regulation) | 87.5 excl. OT | 87.5 (1.85/1.90) | yes (was at risk of 88.5) |
| Maccabi total | 88.5 | 88.5 (1.81/1.93) | 88.5 (1.85/1.97) | yes |
| 1H Maccabi total | 44.5 | 44.5 (1.90/1.84) | 44.5 (1.94/1.87) | yes |

## 5. Lines genuinely not listed by Cloudbet
- France NM1 (Berck v Lyon) and Argentina LNB (Pergamino v Venado Tuerto): Cloudbet lists only FT total,
  spread and money line. No halves, quarters or team totals exist to fetch.
- CBA (Beijing v Fujian): only Q1 total; no 2H total key.
- NBA (CHA v TOR): quarter totals Q1-Q3 only, no Q4.
- Highest/lowest scoring quarter: Cloudbet lists "Highest scoring quarter" as an outcome market, with no
  points line, so those engine fields stay manual.

## 6. Known limit
When Cloudbet pauses a market there are no prices to balance, so the engine takes Cloudbet's own main
line. Where SportyBet's book sits elsewhere (Maccabi FT: Cloudbet 177, SportyBet ~178) the engine follows
Cloudbet, because estimated lines are not allowed.

## 7. Tests
- tests/run-cloudbet-lines-tests.js: 20 passed (new real-shape price-0 cases, cbMain, team totals, spread,
  2H regulation).
- tests/run-inline-script-syntax.js: all inline scripts parse.
- Worker deploy run 49271708917: success. Raw dump after deploy (run 49272051901) shows the paused FT
  total, spread and 1H ladders now served by the Worker.

## Every game, every league (today and tomorrow), 2026-12-14

You asked for every league and every match, so I checked all of them, not just a sample.

- **How:** the audit ran the shipped Worker mapping code (new-worker.js) and the app's own line picker (index.html) against Cloudbet's live feed. It ran in local mode, so it used **0 Worker requests**, which kept the Cloudflare daily limit safe.
- **First run** (run 49275905011, 288 games): every listed line in every market was filled. There was one issue. The UT Martin Skyhawks v Northwestern State spread showed -9.5, but Cloudbet's main spread was -8.5.
- **Cause:** the two lines were exactly as balanced: -8.5 at 1.80/1.94 and -9.5 at 1.94/1.80 (raw dump run 49276578287). A rounding difference in the computer's arithmetic decided between them.
- **Fix:** BB-CB-MAIN-TIE-V1 ([AUDIT-LOCKED #210]). When two lines are equally balanced, the engine now takes Cloudbet's own main line, the one Cloudbet lists first. This applies to spreads and to every total. Two new tests fail on the old code and pass on the new code (22 passed, 0 failed).
- **Rerun after the fix** (run 49276991271, 282 games that had not yet started, commit 4c38be2): **0 missing, 0 off the main line, 0 issues.**

| Market | Lines Cloudbet listed | Lines the engine filled | Missing | Not at Cloudbet's main line |
|---|---|---|---|---|
| FT total | 123 | 123 | 0 | 0 |
| FT spread | 124 | 124 | 0 | 0 |
| 1H total | 80 | 80 | 0 | 0 |
| 2H total | 39 | 39 | 0 | 0 |
| Home team total | 55 | 55 | 0 | 0 |
| Away team total | 55 | 55 | 0 | 0 |
| Home 1H team total | 52 | 52 | 0 | 0 |
| Away 1H team total | 52 | 52 | 0 | 0 |
| Q1 total | 43 | 43 | 0 | 0 |
| Q2 total | 43 | 43 | 0 | 0 |
| Q3 total | 43 | 43 | 0 | 0 |
| Q4 total | 32 | 32 | 0 | 0 |

### Per league (all markets, including the FT spread)

| League | Games | Lines listed | Lines filled | Missing | Not at main |
|---|---|---|---|---|---|
| Argentina · LNB | 4 | 9 | 9 | 0 | 0 |
| Argentina · La Liga Federal, Women | 2 | 4 | 4 | 0 | 0 |
| Australia · NBL | 7 | 12 | 12 | 0 | 0 |
| Australia · NBL1 South, Women | 2 | 3 | 3 | 0 | 0 |
| Belgium · BNXT League | 1 | 6 | 6 | 0 | 0 |
| Belgium · Belgium Division 1 Women | 1 | 3 | 3 | 0 | 0 |
| Bosnia & Herzegovina · 1st Division | 1 | 3 | 3 | 0 | 0 |
| Brazil · NBB | 3 | 33 | 33 | 0 | 0 |
| Bulgaria · NBL | 1 | 12 | 12 | 0 | 0 |
| China · NBL | 2 | 8 | 8 | 0 | 0 |
| Chinese Taipei · P League | 1 | 3 | 3 | 0 | 0 |
| Cyprus · Division A | 1 | 12 | 12 | 0 | 0 |
| Czechia · 1. Liga | 1 | 3 | 3 | 0 | 0 |
| Czechia · NBL | 1 | 11 | 11 | 0 | 0 |
| Denmark · Basketligaen | 2 | 10 | 10 | 0 | 0 |
| Finland · 1 Division | 1 | 2 | 2 | 0 | 0 |
| Finland · Korisliiga | 1 | 5 | 5 | 0 | 0 |
| France · Nationale 1 | 11 | 22 | 22 | 0 | 0 |
| France · Pro B | 1 | 5 | 5 | 0 | 0 |
| Georgia · Superleague | 1 | 2 | 2 | 0 | 0 |
| Greece · Elite League | 1 | 4 | 4 | 0 | 0 |
| Iceland · Cup | 3 | 6 | 6 | 0 | 0 |
| Iceland · Urvalsdeild, Women | 3 | 6 | 6 | 0 | 0 |
| International · Africa League, Women | 1 | 2 | 2 | 0 | 0 |
| International · Champions League | 1 | 1 | 1 | 0 | 0 |
| International · Estonian-Latvian League | 1 | 3 | 3 | 0 | 0 |
| International · Eurocup | 7 | 54 | 54 | 0 | 0 |
| International · Euroleague | 9 | 77 | 77 | 0 | 0 |
| Israel · National League | 7 | 14 | 14 | 0 | 0 |
| Israel · Super League | 3 | 33 | 33 | 0 | 0 |
| Israel · WBL, Women | 4 | 8 | 8 | 0 | 0 |
| Lebanon · First Division | 2 | 4 | 4 | 0 | 0 |
| Morocco · Morocco Basketball League | 1 | 2 | 2 | 0 | 0 |
| Philippines · NCAA, Seniors | 1 | 3 | 3 | 0 | 0 |
| Philippines · UAAP, Senior | 1 | 3 | 3 | 0 | 0 |
| Portugal · LPB | 1 | 5 | 5 | 0 | 0 |
| Republic Of Korea · KBL | 1 | 12 | 12 | 0 | 0 |
| Romania · Liga I | 1 | 3 | 3 | 0 | 0 |
| Russia · Superleague, 1st Division | 6 | 66 | 66 | 0 | 0 |
| Slovenia · 1. A SKL | 1 | 2 | 2 | 0 | 0 |
| Sweden · SBL | 4 | 44 | 44 | 0 | 0 |
| Switzerland · LNA | 1 | 3 | 3 | 0 | 0 |
| Turkey · Super Lig, Women | 2 | 13 | 13 | 0 | 0 |
| USA · NBA | 127 | 121 | 121 | 0 | 0 |
| USA · NCAA Women's Division I Tournament | 1 | 0 | 0 | 0 | 0 |
| USA · NCAAM | 42 | 62 | 62 | 0 | 0 |
| United Arab Emirates · Division I | 1 | 2 | 2 | 0 | 0 |
| Uruguay · LUB | 4 | 20 | 20 | 0 | 0 |

**Why some leagues show few lines:** Cloudbet genuinely lists only a few markets for some leagues. For example, France NM1 and Argentina LNB get only the FT total, spread and moneyline, and one NCAA Women's tournament game had no markets at all. These are not engine gaps.

### Still to do

After 00:00 UTC, when the Worker request limit resets, I'll run the full engine in a real browser on games from every league (Fetch Stats, lines, Run). That run measures any freezing (long main-thread tasks and the time from tap to result), and I'll fix whatever is slow.

## Design choice: whole-number lines become .5 lines (BB-WHOLE-TO-HALF-V1, [AUDIT-LOCKED #211])

**This is the owner's rule, set on 2026-12-14. It is not a bug, and audits must not flag it.**

- **The rule:** when Cloudbet's main line is a whole number, such as an FT total of 167, the engine shows and uses the .5 line above it, 167.5.
- **Where it applies:** every total field (FT, 1H, 2H, both team totals, both 1H team totals, Q1 to Q4) and the FT spread. A whole spread moves up by .5 for Team A, so -5 becomes -4.5 and +5 becomes +5.5.
- **Prices:** when Cloudbet lists the .5 line, the engine uses Cloudbet's own prices for it. When Cloudbet doesn't list it, the line is shown with no prices.
- **Typed lines:** a line you type yourself is never changed.
- **Audit tool:** tools/cloudbet-lines-audit.js expects the .5 line whenever Cloudbet's main line is whole.

## Fixes from the owner's phone check (2026-12-14, 11:40 UTC)

1. **Sacred Heart v Queens (NCAA): FT handicap empty.**
   - **Cause:** NCAA games had a field list that left the FT handicap out, so it was never filled. This was true even though the NCAA model uses the spread and the field is shown on screen.
   - **Fix:** BB-NCAA-HCP-FILL-V1 ([AUDIT-LOCKED #212]).
   - **Why the every-game audit missed it:** the audit called the spread picker directly, so it skipped the league field list. The real fill path checks that list first.
2. **Hapoel Galil Elyon v Hapoel Beer Sheva and Caxias do Sul v Uniao Corinthians: FT total, 1H total, 2H total and spread all empty.**
   - **What happened at 11:41 UTC:** the Worker sent the app only 64 markets for each game. The Worker passes on every line Cloudbet lists, paused ones included. So at that moment Cloudbet's feed had only the team totals, 1H team totals and quarters for these two games. The message "Not in the Cloudbet line feed" was correct then.
   - **What the feed shows now (15:15 UTC, raw dump run 49318306754):** Cloudbet has added the FT total, 1H total and spread for both games, and the engine fills them:
     - Hapoel: FT 174 becomes 174.5, 1H 87 becomes 87.5, spread -5 becomes -4.5.
     - Caxias: FT 143.5, 1H 72 becomes 72.5, spread +5 becomes +5.5.
   - **2H total:** Cloudbet still lists no 2H total for either game, so that field stays empty.
   - **Highest/lowest quarter:** Cloudbet has no points line for these, so they stay manual.

**Marker numbers:** another session also used #206–#208 today. To avoid clashes, the Cloudbet line fixes are numbered #210 (equal-balance tie), #211 (whole-to-half design choice) and #212 (NCAA spread).

## Select match speed: the slate is loaded ahead (BB-SLATE-PREFETCH-V1, [AUDIT-LOCKED #213] app / Worker [AUDIT-LOCKED #13])

**Why it was slow.** Picking a match always made its own fresh Worker request for that game's lines. In your log these took between 0.5 s and 1.1 s, and one took 14.8 s (Caxias v Corinthians). That one was Cloudbet answering slowly to the Worker. The stats load ran at the same time and added its own wait.

**What changed:**

- **New Worker route.** `GET /sporty/events?ids=a,b,c` returns up to 15 games in one Worker request.
  - Every game is built by the same single-game route, so the mapping and freshness fields are identical.
  - It runs 5 games in parallel.
  - A game slower than 9 s is left out and listed as missing. It never holds up the rest.
- **The app loads the whole match list's lines ahead.**
  - When does it load? As soon as the list appears, and every time you tap the Select match box.
  - How much does it cost? 15 games per request, 3 requests at a time. That's about 9 Worker requests for 135 games, instead of one request each.
  - Where do the lines go? They're stored in the same in-memory event cache that a normal pick reads.
  - How often can it run? At most once every 55 s, and only while the page is visible. Games loaded in the last 50 s are skipped, so opening the list again soon after costs nothing.
  - Daily cap: 300 prefetch requests per day per device (about 33 full loads of 135 games), kept in localStorage. After that, picking a match fetches just that game, as before.
- **Result.** Picking a match within 60 s of a load uses lines that are already in memory, with no network wait.
- **Freshness is unchanged.** The existing 60 s quote-freshness gate still applies. Lines older than 60 s are never applied, and the normal single-game fetch runs instead.
- **Tests.** In tests/run-cloudbet-lines-tests.js, the batch route and the slate-id reader each have their own checks. 34 passed, 0 failed.
