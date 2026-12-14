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
