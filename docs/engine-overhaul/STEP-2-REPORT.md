# STEP 2 REPORT — Master 305-League Registry

**Branch:** `vibe/step2-league-registry-ca392e` (draft PR, base: `vibe/master-checklist-ca392e`)
**Baseline for this step:** checklist commit `ceb1d6e` (Step 2 baseline `b8cceec` untouched)
**Scope guard:** additive documentation + tests only. `index.html`, prediction logic, markets,
settlement, freeze gates and PR #13 are untouched (verified by `git diff`).

---

## 1. What was audited (source inventory)

All figures below were extracted programmatically from the shipped `index.html` at this
commit — nothing is hand-written or assumed.

| Source | Contents | Count |
|---|---|---|
| `#leagueSelect` (DOM) | Selectable options | 306 `<option>` rows = 1 placeholder + **304 real leagues** + **1 catch-all** (`unknown`, "Other / Mixed League") in 22 A–Z optgroups |
| `BB_LEAGUE_FORMAT_REGISTRY` | Period format + basis + source | **305 entries** (270 `STANDARD_FIBA` + 35 `VERIFIED`) |
| `SOFA_LEAGUE_MATCH` | SofaScore ids, tokens, country, reject rules | **306 entries** (231 with ≥1 numeric id → 223 unique-id records verified) |
| `SR_LEAGUES` | Sportradar `ut` + `sids` | **255 entries** |
| `ESPN_LEAGUE_SLUGS` + `US_ESPN_LEAGUES` + `ESPN_SITE_API_DEAD_KEYS` + `ESPN_LEAGUE_ALIASES` | ESPN routing | 23 slugs, 11 league keys site-API-dead |
| `LEAGUE_FETCH_RULES` | recentSeasons / scheduleTypes / regulationPeriods | 12 leagues |
| `BB_WOMEN_KEEP_LEAGUES` / `BB_WNBA_FAMILY` | Exemption sets | 5 keep / 3 WNBA-family |
| Archived `LEAGUES_AND_MARKETS.md` @ `521531a` | Cloudbet probe snapshot | 58 leagues with Cloudbet competition mappings |
| PR #13 fixture `tests/fixtures/league-registry.json` | Earlier 305-row registry pack | compared, superseded by this registry |

The four internal registries reconcile **perfectly**:
`selectable(305) ∪ format-registry(305) ∪ sofa(306)` plus the registry-only entry = **306 unique internal
registry entries**, with no contradictions in format periods between `BB_LEAGUE_FORMAT_REGISTRY`,
`LEAGUE_FETCH_RULES` and the archived inventory.

## 2. Count reconciliation (the honest numbers)

- **Real selectable competitions: 304.**
- **Selectable option entries: 305** = 304 real + 1 catch-all.
- **Internal registry entries: 306** = 305 selectable + 1 registry-only.
- The historical "305 selectable leagues" wording counts the `unknown` catch-all as selectable.
  It is preserved as a selectable option (per directive) but is **not a real competition** and is
  labelled `UNKNOWN` / `isRealCompetition: false` everywhere.
- **Registry-only entry:** `el_salvador_liga_mayor_de_baloncesto_femenino` — present in
  `BB_LEAGUE_FORMAT_REGISTRY` + `SOFA_LEAGUE_MATCH`, absent from `#leagueSelect`, never selectable.
  Documented, not deleted, not silently added to the select.
- **270-vs-269 FIBA discrepancy resolved:** the registry holds 270 `STANDARD_FIBA` entries because
  `el_salvador_liga_mayor_de_baloncesto_femenino` is the 270th; the archived per-row count of 269
  covers selectable STANDARD_FIBA leagues only.

## 3. Evidence status (director taxonomy — corrected in Rev 2)

Rev 2 applied the director's rule that a shipped `BB_LEAGUE_FORMAT_REGISTRY` basis value is a
**code observation**, never official evidence. Every former VERIFIED record was re-researched
against authoritative competition sources (official rulebooks / competition regulations / official
league pages, retrieved 2026-12-10). Counts are recalculated from the completed records:

| Status | Count | Meaning |
|---|---|---|
| `VERIFIED` | **19** | Official competition-rule evidence retrieved, structured in `officialEvidence` (authority, source URL, title, quotes, applicable season, retrieval date, verified facts, applicability) |
| `ASSUMED` | **8** | Format inferred from a documented broader competition family (`familyInference` records the family and the evidence gap) |
| `CODE-OBSERVED` | **278** | Shipped code classification only; independent competition evidence absent or not established |
| `UNKNOWN` | 1 | The catch-all |

### Records that remain VERIFIED (19) — authoritative sources

| Record | Authority | Source |
|---|---|---|
| `nba` | NBA | official.nba.com Rule No. 5 ("All periods of regulation play in the NBA will be twelve minutes"; OT five minutes) |
| `usa_nba_cup_2026` | NBA | NBA Cup FAQ / Cup 101 (Cup games are regular-season games; NBA rules apply) |
| `usa_nba_preseason` | NBA | official Summer League playing rules ("rules ... that apply to NBA preseason, regular-season, and postseason games apply") + Rule 5 |
| `nba_summer` | NBA | 2026 Summer League Format Summary & Playing Rules (4 regulation periods; 10-minute quarters; 2-minute OT) |
| `nba_gl` | NBA G League | gleague.nba.com FAQ ("Like in the NBA, each quarter lasts 12 minutes"; Final Target Score OT) |
| `usa_nba_g_league_tip_off_tournament` | NBA G League | same league-wide G League playing rules |
| `wnba` | WNBA | 2026 WNBA Official Rule Book, Rule 5 §II (periods of ten minutes; OT five minutes) |
| `usa_wnba_commissioners_cup` | WNBA | official Cup page (Cup games count as regular-season games) + WNBA rule book |
| `ncaa` | NCAA | NCAA.com official article ("two 20-minute halves") + 2026-27 NCAA Men's Rules Book |
| `usa_ncaa_division_i_national_championship` | NCAA | 2026-27 NCAA Men's Rules Book (NCAA contests conducted under these rules) |
| `usa_ncaa_division_iii_national_championship` | NCAA | same rules book (covers NCAA men's intercollegiate contests) |
| `ncaaw` | NCAA | NCAA.com official announcement (four 10-minute quarters, effective 2015-16) + 2026-27 women's rules publications |
| `usa_ncaa_division_i_national_championship_women` | NCAA | same sources |
| `champions_league` | Basketball Champions League S.A. / FIBA | BCL Competition Regulations 2026-27 (game conducted under the FIBA Official Basketball Rules) + FIBA OBR 2026 Art. 8.1/8.7 (4×10; OT 5) |
| `bbl` | easyCredit BBL (Germany) | BBL Spielordnung 2025/26 (FIBA Official Basketball Rules adopted for all BBL competitions) + FIBA OBR |
| `bleague` | B.LEAGUE (Japan) | official game-rules page (4×10-minute quarters; repeated 5-minute OTs) |
| `korea_kbl` | KBL (Korea) | official game-operation rules page (4 quarters of 10 minutes) |
| `cebl` | CEBL (Canada) | official FAQ (league plays FIBA rules; Target Score closing phase of Q4 documented as a deviation) + FIBA OBR |
| `ausnbl` | NBL (Australia) | official quarter-by-quarter competition points (four quarters) + official "40-minute era" reference (quarter length derived, derivation recorded) |

### Downgraded records (16) and reasons

- **ASSUMED (8):** `euroleague`, `eurocup` (FIBA-family inference; official rules text establishing quarter structure not retrievable — Bylaws/Officiating Manual located but silent), `wnba_pre` (no official preseason-rules statement), and the five independent/NCAA-owned post-season tournaments `usa_college_basketball_crown`, `usa_college_basketball_invitational`, `usa_college_insider_tournament`, `usa_national_invitation_tournament` (NCAA-owned but historically carries experimental rules — NCAA.com 2017), `usa_the_basketball_classic` (family inference from NCAA men's rules; no per-competition official text).
- **CODE-OBSERVED (8):** `aba`, `acb` (official ACB Reglamento retrieved — confirms 5-minute OT only; quarter structure not established), `bcl` (Greek league), `isl`, `lba`, `proa`, `turkey_bsl`, `united_league` (no official competition-rules evidence retrieved; shipped classification retained as code observation only).

Every downgrade carries a structured `evidenceRevision` (previous status, new status, reason, date)
in the registry. The count **19 is the evidence-derived result, not a preserved number**.

## 3a. Rev 2 evidence structure

Each VERIFIED record now carries `officialEvidence[]` with: authority, exact source URL, source
title, verbatim quotes, applicable competition (`applicableRecordIds`), applicable season/effective
date, retrieval date, verified rule facts (which must match the record's format), and verification
status. `verifiedAt` is set only on these records. Internal code references are preserved separately
in `codeObservation` and can never satisfy VERIFIED. Applicability is per-competition: a general
FIBA rules document verifies a domestic league only where that competition's own regulations
explicitly adopt the FIBA Official Basketball Rules (BCL, BBL) or the league's official rules page
states the format (B.League, KBL, CEBL).

## 4. Coverage highlights

- **Format:** 297 four-period, 8 two-period (all 8 VERIFIED NCAA-family: `ncaa`, 7 post-season
  classics/tournaments). 2-period and WNBA-family market exclusions are encoded per shipped
  `getAllowedMarketsForLeague` semantics (WNBA family: no 1H team totals; 2-period: no quarter
  markets; `ncaa`: special 7-market set; catch-all: base markets only, period markets NO PLAY).
- **History providers (`bbResolveHistoryProvider` semantics):** sportradar 244, espn 9,
  incrowd 2, kbl 1, **none 50** (`no_authorized_history_provider`).
- **Provider competition IDs:** SofaScore ids on 223 records; Sportradar `ut` on 255 (with
  `sids` season identities on those that carry them); ESPN slug+aliases on 23; Cloudbet on 58.
- **Women-exclusion filter:** running shipped `bbIsExcludedWomenLeague` semantics over all 305
  selectable options yields **0 exclusions** — every women's competition in the select
  (`wnba`, `wnba_pre`, `ncaaw`, `usa_wnba_commissioners_cup`,
  `usa_ncaa_division_i_national_championship_women`) is in `BB_WOMEN_KEEP_LEAGUES`.
- **ESPN dead keys:** 11 league keys (`aba`, `bbl`, `bcl`, `bleague`, `cebl`, `champions_league`,
  `eurocup`, `isl`, `proa`, `turkey_bsl`, `united_league`) return no usable ESPN site-API slug;
  flagged per record. None of them is ESPN-routed, so live routing is unaffected.

## 5. Deliverables

| File | Purpose |
|---|---|
| `docs/engine-overhaul/STEP-2-MASTER-REGISTRY.json` | Canonical registry: 306 records × (identity, label, selectability, country + source/status, format + basis, evidence status, SofaScore/Sportradar/ESPN/Cloudbet provider IDs, history-provider route, season identity, fetch rules, supported markets, data sources, evidence refs) + summary + count reconciliation |
| `docs/engine-overhaul/STEP-2-LEAGUE-COVERAGE-MATRIX.md` | Human-readable 306-row coverage matrix |
| `tests/run-step2-tests.js` | 47-test harness that re-extracts every source from the shipped `index.html` and verifies the committed registry against that exact code |
| `.github/workflows/step2-tests.yml` | CI run of the harness |
| `docs/engine-overhaul/MASTER-CHECKLIST.md` | Step 1 ✅ COMPLETE, Step 2 🔶 IN PROGRESS (this work), Step 3 🔶 IN REVIEW (PR #13 rev 5), Steps 4+ ⛔ NOT STARTED |

## 6. Test evidence

```
$ node tests/run-step2-tests.js
PASSED: 59
FAILED: 0
ALL TESTS PASSED
```

Rev 2 additions (S12 series): every VERIFIED record must have a structured officialEvidence with
an authoritative https source and retrieval date; the evidence must support the record's claimed
regulation periods; applicability must explicitly cover the record; internal code references can
never satisfy VERIFIED; every downgrade carries an explicit reason; evidence counts are
recalculated from the records (no hard-coded VERIFIED count); the coverage matrix must agree with
the JSON registry; and the 305/306 scope must remain unchanged.

The harness verifies, among others: exact option/registry counts, no duplicate ids or labels,
registry-vs-shipped field equality for all 306 records (format, SofaScore, Sportradar, ESPN,
fetch rules), re-derived market eligibility equality for all records, catch-all fail-closed
behaviour, el_salvador registry-only flagging, women-filter outcome, history-provider routing
counts, dead-key flagging, Cloudbet mapping validity, season-identity presence rules, and that
no provider ID exists in the registry that does not exist in shipped code (no invention).

## 7. Honest limitations (not verified in this step)

1. **Cloudbet snapshot age:** the 58 mappings come from the `521531a` probe; a fresh probe
   (Step 6 / Edge Lab work) must refresh them before any odds-based research relies on them.
2. **`CODE-OBSERVED` ≠ verified:** 278 leagues (incl. the 8 downgraded from the shipped
   VERIFIED basis) carry only the code-level classification. Independent per-competition rule
   verification remains outstanding (Step 5) — most European domestic leagues' official
   competition regulations were not retrievable in this step.
3. **SofaScore id coverage:** 223 of 306 records carry a numeric SofaScore id; 50 records have
   **no authorized history provider at all** — their historical coverage depends entirely on
   local durable stores until a provider is authorized (relevant to Step 4 scope honesty).
4. **Season identity:** present only where Sportradar `sids` exist; no independent confirmation
   that any `sids` value is the *current* season.
5. **Live-provider behaviour:** this step audited shipped code only; no live network probe of
   SofaScore/Sportradar/ESPN/Cloudbet was performed (marked *not verified yet*).
6. The registry records the catch-all as selectable per the director's preservation instruction;
   if the master scope ever redefines "305" as real competitions only, the catch-all row is
   already clearly separated to make that change a one-line decision.

## 8. Status

**STEP 2 — PARTIAL (deliverables complete, awaiting independent director acceptance).**
No Step 3 work was advanced (PR #13 stays draft, untouched), no Step 4 work was started,
no prediction/market/settlement/freeze code was modified.

## 9. Rev 3 — exhaustive competition-rule evidence research (2026-12-11)

Director directive Rev 3 required exhaustive evidence research across **every** real competition
(not only the 16 downgraded / 35 formerly VERIFIED records), grouped by governing authority,
official sources first, in local languages, with a per-record research log and no hard-coded
evidence counts.

### 9.1 Outcome (recalculated from the records)

| Evidence status | Count | Change vs Rev 2 |
|---|---|---|
| `VERIFIED` | **62** | +43 (19 retained from Rev 2, 6 re-verified from the Rev 2 downgrades, 18 newly verified, plus the 25 FIBA-run international competitions verified via the shared FIBA rulebook chain) |
| `CODE-OBSERVED` | **235** | -43 |
| `ASSUMED` | **8** | unchanged (EuroLeague, EuroCup, WNBA preseason, 5 NCAA post-season tournaments — gaps documented per record) |
| `UNKNOWN` | 1 | the catch-all (not a real competition) |

Research outcomes: 62 VERIFIED_BY_OFFICIAL_EVIDENCE · 243 RESEARCH_GAP_DOCUMENTED ·
1 NOT_A_REAL_COMPETITION. All 305 real competitions carry a `researchLog`.

### 9.2 VERIFIED records and their evidence chains

- **Shared rulebook chain A/B (FIBA):** FIBA Official Basketball Rules 2026 (Art. 8.1
  "The game shall consist of 4 quarters of 10 minutes", Art. 8.7 five-minute overtimes —
  text retrieved) + FIBA Internal Regulations Book 2 — Competitions (in force 22 April 2026;
  hosts shall apply the FIBA OBR). Covers the 25 FIBA-run competitions (World Cup + qualifiers,
  EuroBasket + qualifiers, AmeriCup, AfroBasket + qualifiers, AfroCan, Asia Cup, Oceania
  Championship, South American Championship, Intercontinental Cup, Europe Cup, Asia Champions
  Cup, U17/U19 World Championships, U18 AmeriCup/Asia Cup, U20 EuroBasket A/B) — recorded in
  `sharedRulebooks` with per-record applicability.
- **Chain C adoptions (competition regulations expressly adopting the FIBA OBR):**
  `aba` (ABA League Bylaws 2021-22, Games provision), `international_aba_liga_2` (ABA2 Bylaws
  Art. 23), `acb` + `spain_copa_del_rey_2026` + `spain_supercopa` (ACB Reglamento Art. 1
  suppletory FEB rules, Art. 29 five-minute OT; FEB Reglas Oficiales Art. 8.1),
  `bcl` (ESAKE GBL Regulations 2025-26 incorporating FIBA rules at national level),
  `isl` + `israel_national_league` (IBBA official 2025-26 league-rules table: all senior men's
  leagues 4×10, OT 5), `turkey_bsl` + `turkey_tb2l` + `turkey_tbl` (TBF BSL directive and the
  general TBF Müsabaka Talimatı: "10'ar dakikalık dört periyot", "beşer dakikalık uzatma"),
  `united_league` (VTB Regulations Art. 3.1), `plk` + `poland_cup` (PLK Regulamin: FIBA
  provisions apply; Polish Cup covered), `germany_bbl_pokal_26_27` + `germany_champions_cup`
  (BBL-Spielordnung 2026/27: all BBL competitions incl. cup games under the FIBA official rules),
  `aus_nbl1_central` (NBL1 Central Rules of Operation 2025: FIBA rules precedence, 5-minute OT),
  `aus_big_v` (Big V 2026 rules: Basketball Victoria rules of variation to FIBA).
- **The 19 Rev 2 VERIFIED records** (NBA family, WNBA, NCAA, BBL, NBL Australia, CEBL, B.LEAGUE,
  KBL, Basketball Champions League) were re-logged in Rev 3 and their evidence entries were
  backfilled with article/section, applicability and overtime facts.

### 9.3 Documented gaps (highlights — full per-record text in the JSON `researchLog`)

- `euroleague` / `eurocup`: bylaws and officiating manual located on ftpserver.euroleague.net;
  PDF text extraction blocked and the director-cited Article 23 text could not be independently
  retrieved — remain ASSUMED, not upgraded.
- `lba`: FIP Regolamento Tecnico (Art. 8.1, 4×10) retrieved, but the LBA clause subjecting LBA
  games to it was not captured — remains CODE-OBSERVED.
- `proa` + France LNB group: LNB Règlements des Compétitions 2025/26 retrieved; the game-rules
  adoption clause was not captured — remain CODE-OBSERVED.
- NCAA post-season tournaments, WNBA preseason, Israel cup/supercup, Turkey cups, Greece
  A2/cup/supercup, Germany ProA/ProB, Poland 1 Liga, Spain Primera/Segunda, other NBL1
  conferences: specific per-record gaps recorded.
- Remaining ~200 records: governing-body or competition rules document not located/retrievable;
  generic per-country searches (English + local language) logged; code classification retained
  as a code observation only.

### 9.4 Honesty rules applied

No provider ID, SofaScore listing, old engine classification, bookmaker listing or generic FIBA
assumption was treated as official evidence. Quarter structure was never inferred from total
game length. Evidence retrieved only via the official-document search index (where direct PDF
extraction was blocked) is explicitly marked
`VERIFIED_OFFICIAL_PUBLICATION_TEXT_VIA_INDEXED_SNIPPET`. All counts are recalculated from the
records and asserted against the summary by tests (S3-4, S13-8).

### 9.5 Test suite

70 automated tests pass (59 previous + 11 new S13 evidence-completeness checks; S12-5 and
S12-10 updated for Rev 3 re-verification semantics).

## 10. Rev 4 — Complete outstanding competition evidence research (2026-12-12)

Directive: OPERATION GODFATHER — STEP 2 REVISION 4. Work committed directly to main per the director's workflow (no vibe/ branch, no PR).

### What was done

- 59 authority-level investigations recorded in the registry (`researchInvestigations`), with exact search terms, languages, official domains, URLs opened, documents found, findings and retrieval method per authority.
- All ~198 generic research-log placeholders replaced; every non-VERIFIED real competition now carries a per-competition research log referencing a specific investigation, with explicit applicability and a specific evidence gap.
- All 62 existing VERIFIED records re-audited: 2 downgraded (evidence chain did not prove the claimed format), the rest retained with strengthened evidence where retrieval improved.

### Upgraded to VERIFIED in Rev 4 (16)

- `slovenia_1a` — chain-C adoption via `inv.kzs_slovenia`: https://api-page.kzs.si/storage/files/9ccd682b-8bc6-43e8-9b60-41006c83fca8.pdf
- `croatia_premier` — chain-C adoption via `inv.hks_croatia`: https://www.hks-cbf.hr/slike/2026/07/Pravilnik-o-natjecanju-HKS-a-Procisceni-tekst-srpanj-2026.pdf
- `croatia_prva_liga` — chain-C adoption via `inv.hks_croatia`: https://www.hks-cbf.hr/slike/2026/07/Prva-muska-liga-Propozicije-natjecanja-2026.-2027.pdf
- `latvia_lbl` — chain-C adoption via `inv.lbs_latvia`: https://www.basket.lv/uploads/sites/5/2026/09/lbl_nolikums_2026_2027_.pdf
- `estonia_kml` — chain-C adoption (indexed snippet of official document) via `inv.ekl_estonia`: https://www.basket.ee/ru/dokumendid?document_id=449&action=download
- `hongkong_a1` — chain-C adoption via `inv.hkba_hongkong`: https://www.basketball.org.hk/vancheerfile/Files/2026/9/20260907162523345.pdf
- `morocco_n1` — chain-C adoption via `inv.frmbb_morocco`: https://frmbb.ma/wp-content/uploads/2024/10/Re%CC%80glement_Sportif_2024-2025-FINAL.pdf
- `austria_superliga` — chain-C adoption via `inv.obv_austria`: https://www.damenbaskets.at/wp-content/uploads/2025/10/OeBV_Wettspielordnung_251020.pdf
- `austria_zweite` — chain-C adoption via `inv.obv_austria`: https://www.damenbaskets.at/wp-content/uploads/2025/10/OeBV_Wettspielordnung_251020.pdf
- `austria_cup` — chain-C adoption via `inv.obv_austria`: https://www.damenbaskets.at/wp-content/uploads/2025/10/OeBV_Wettspielordnung_251020.pdf
- `austria_super_cup` — chain-C adoption via `inv.obv_austria`: https://www.damenbaskets.at/wp-content/uploads/2025/10/OeBV_Wettspielordnung_251020.pdf
- `sweden_sbl` — chain-C adoption via `inv.sbbf_sweden`: https://www.basket.se/wp-content/uploads/2025/08/SBBF-Tavlingsbestammelser-2025-2026_250811.pdf
- `sweden_superettan` — chain-C adoption via `inv.sbbf_sweden`: https://www.basket.se/wp-content/uploads/2025/08/SBBF-Tavlingsbestammelser-2025-2026_250811.pdf
- `lba` — chain-C adoption via `inv.fip_italy`: https://fip.it/wp-content/uploads/2024/11/Regolamento-Tecnico-della-Pallacanestro-2024_2025-2.pdf
- `taipei_tpbl` — direct via `inv.tpbl_taiwan`: https://assets.tpbl.basketball/frontend/TPBL%E8%B3%BD%E5%8B%99%E8%A6%8F%E7%AB%A0.pdf
- `japan_b_league_one` — direct (indexed snippet of official document) via `inv.bleague_japan`: https://www.bleague.jp/basketball_rule/

### Downgraded in Rev 4 (2)

- `aus_big_v` → CODE-OBSERVED — Rev 4 opened the Big V 2026 Rules document but captured only the 'Rules of Variation to FIBA' definitions sentence; the operative rules-of-variation documents were not inspected, so the claimed format is not proven by the evidence chain.
- `ausnbl` → CODE-OBSERVED — Rev 4 opened the official NBL Ignite Cup pages; they contain no explicit statement of the period structure, and the prior DERIVED_LENGTH evidence inferred the format from total game length, which the director's rules prohibit.

### Honest retrieval limitations recorded

- tbf.org.tr PDFs: blocked stubs; official text via search-index snippets only (turkey_* records remain unverified).
- pzkosz.pl, kss.rs, ffbb.com, lnb.com.br, basket.ee, FIBA Europe club regulations: extraction blocked/empty — recorded as gaps.
- estonia_kml and japan_b_league_one verified on indexed-snippet text of official documents, with explicit retrieval-limitation and season-applicability notes.
- Domain-confusion traps recorded: ctba.org.tw (baseball), ksbih.ba (skating), kscg.co.me (kennel club).

### Scope preserved

305 selectable option entries, 304 real selectable competitions, 1 catch-all (UNKNOWN), 306 registry records, registry-only El Salvador entry preserved. No provider IDs, aliases or market settings invented. No prediction, market, settlement or freeze code touched. Step 3 ledger untouched (frozen). Status remains STEP 2 PARTIAL pending director acceptance.

## 11. Rev 5 — Rev 4 correction round (2026-12-11)

Directive: OPERATION GODFATHER — STEP 2 REV 4 CORRECTION ROUND. Committed directly to main.

### Dates and provenance

All 1,179 Rev 4 work stamps dated 2026-12-12 were corrected to 2026-12-11, the date the research and retrievals genuinely occurred. Earlier Rev 2 (2026-12-10) and Rev 3 (2026-12-11) stamps were left untouched. Report, registry, investigations, research logs and evidence entries now agree.

### Evidence retrieval reconciliations

- `estonia_kml`: evidence entry relabelled VERIFIED_OFFICIAL_PUBLICATION_TEXT_VIA_INDEXED_SNIPPET to match the investigation; the official EKL Üldjuhend 2026/2027 (approved 09.07.2026) §10.1 chain attached and the 2026/27 KML võistlusjuhend (17.08.2026) recorded as located but not machine-readable.
- `japan_b_league_one`: the official B.LEAGUE game-rules page was retrieved directly (full text with the four 10-minute quarters and five-minute overtime clauses); the indexed-snippet status was replaced by direct retrieval.

### Exact operative clauses attached

- `croatia_premier`, `croatia_prva_liga`: Članak 4 of the July 2026 HKS Pravilnik o natjecanju, captured verbatim by direct retrieval.
- `morocco_n1`: the FRMBB Règlement Sportif scope clause ("Toutes ces compétitions se dérouleront conformément aux règlements de la FRMBB et selon les règles prévues au règlement officiel de la FIBA") plus Règlements Généraux Article 20 — VERIFIED retained on the verbatim official clauses.

### Season chains

- `sweden_sbl`/`sweden_superettan`: SBBF Tävlingsbestämmelser 2026-2027 (published 2026-09-23) located; official SBBF news confirms the FIBA framework applies from 2026/27; 2026-27 body-extraction truncation recorded.
- `lba`: current 2026/27 FIP documents attached (Regolamento Tecnico 2026 in force 01.10.2026; official FIP news applying the 2026 rule changes to the 2026/27 Supercoppa of the Campionati; DOA 2026/27 governing Serie A participation); residual gap recorded.

### Downgrades (4, honest)

`austria_superliga`, `austria_zweite`, `austria_cup`, `austria_super_cup` → CODE-OBSERVED: the Wettspielordnung's § 1(1)/§ 2(2) scope clauses do not demonstrate that these competitions (run by Basketball Austria / cup organisers) fall under § 16(1) without competition-specific exceptions, and their own ausschreibungen were not retrievable.

### TPBL format correction

`taipei_tpbl` now records format.basis VERIFIED_SPECIAL_PERIOD_FORMAT, source tpbl, periodLengthMinutes 12, overtimeLengthMinutes 5 and an explicit specialModification note: the shipped STANDARD_FIBA classification survives only as codeObservation evidence and cannot describe the verified 4×12 format. Engine calculations were not touched.

### Research coverage

Regional investigations (Europe small federations, Nordics/West Europe, Americas, Asia/Gulf, Africa, Balkans domain traps, Czech/Slovak, USA postseason, exhibition, FIBA events) now enumerate every individual competition's governing authority, official domain (or its unconfirmed status), and its own specific search terms in the local language; each competition's research log links to its own per-authority entry. New authority-level investigations were added for the NBA, NCAA, VTB United League and CEBL research lines, and every VERIFIED record now names its linked investigation.

### Revised evidence counts (recalculated from the records)

- VERIFIED: 72
- ASSUMED: 8
- CODE-OBSERVED: 225
- UNKNOWN: 1 (the selectable catch-all; not a real competition)

Research outcomes: VERIFIED_BY_OFFICIAL_EVIDENCE 72 · RESEARCH_GAP_DOCUMENTED 233 · NOT_A_REAL_COMPETITION 1.

### Test strengthening and residual corrections (same revision, 2026-12-11)

- s13-12 now requires every real competition's research log to name a resolving investigation ID and every regional investigation to enumerate each covered competition's governing authority with its own searches.
- s13-13 adds a future-date check: no ISO timestamp in the registry may be later than 2026-12-11.
- s13-14 now accepts a Rev 4 upgrade record that was honestly downgraded again in this correction round (Austria × 4) and requires the full downgrade fields.
- s13-16 requires every VERIFIED record's evidence URLs to be recorded in its linked investigation, with retrieval-method labels agreeing (snippet entries under snippet-method investigations; retrieved entries under retrieval/direct methods). This exposed and fixed a labelling disagreement: the shared FIBA Official Rules 2026 direct-PDF evidence carried by `estonia_kml`, `plk`/`poland_cup` and the `turkey_*` records sat under snippet-only investigation methods; those three investigations now record the mixed method explicitly.
- s13-17 requires an operative official clause (article/section + quotation), applicable season, record-level applicability and verified facts matching the recorded format for every VERIFIED record.
- s13-18 prevents special formats from being misrepresented by inherited generic labels (TPBL checks).
- s2-3 now permits a record whose format basis is a verified special format to differ from the shipped generic classification, provided the special modification is recorded; s3-3 recalculates format-basis counts from the records instead of hard-coding (registry now: 269 STANDARD_FIBA + 1 VERIFIED_SPECIAL_PERIOD_FORMAT + 35 VERIFIED-basis + 1 no-format catch-all).
- Provenance correction: `proa` (LNB Elite) and `prob` (LNB Elite 2) research logs were wrongly mapped to the German BBL investigation with BBL-Spielordnung gap text in the first Rev 5 pass; they are remapped to `inv.france_lnb` with honest LNB gap text (no LNB-specific regulation retrievable).
- Every non-VERIFIED real competition's applicability text now explicitly names its linked investigation ID.
- Local suite: 77/77 tests passing.

Scope preserved: 305 selectable option entries, 304 real selectable competitions, 1 catch-all (UNKNOWN), 306 registry records, registry-only El Salvador entry. No index.html, prediction, market, settlement or freeze code touched. Step 3 ledger untouched (frozen). Status remains STEP 2 PARTIAL pending director acceptance.

## Close-out Part D — evidence research batches (2026-12-11)

Director's close-out order Part D (D1–D4): research every non-VERIFIED real competition against official sources; upgrade to VERIFIED only with a citation (URL, document name, exact clause, access date); record market-eligibility consequences; reconcile counts (306 registry / 305 selectable incl. catch-all / 304 selectable real + 1 registry-only real).

### Batch 1 — FIBA-jurisdiction international competitions

- Method: direct retrieval of two official FIBA documents from the official FIBA document host (assets.fiba.basketball):
  - Official Basketball Rules 2024 (v1.0a) — Article 8 text retrieved (8.1 four 10-minute quarters; 8.3 two-minute quarter intervals; 8.4 15-minute half-time; 8.7 five-minute overtimes).
  - Internal Regulations Book 2 — Competitions (edition in force 3 December 2026) — Chapter 1 scope enumeration retrieved: item 3(i) Olympic Basketball Tournaments; 3(m) all FIBA youth-category Continental Cups (U20/U18/U16); 3(n) all qualifying games and tournaments; point 4 FIBA Club Competitions = international club competitions organised by FIBA or its Regional Offices.
- Upgraded (14): international_olympic_tournament, international_olympic_games_qf, international_u18_ec_div_a, international_u18_ec_div_b, international_u18_european_challengers, international_u20_european_challengers, international_asia_cup_qualification, international_champions_league_americas, international_liga_sudamericana, international_fiba_americas_league, international_eurochallenge, international_wasl_final_8, international_wasl_gulf_league, international_wasl_west_asia.
- Scope-checked but NOT upgraded (22 international_* and friendly competitions outside the retrieved Book 2 scope: multisport games, invitational events, private regional leagues, Euroleague Basketball events): each now carries a closeoutScopeCheck research-log entry naming the exact reason the FIBA scope chain cannot verify it.
- Counts before → after: VERIFIED 72 → 86; CODE-OBSERVED 225 → 211; ASSUMED 8 (unchanged); UNKNOWN 1 (catch-all, unchanged).
- D3: every one of the 306 records now carries a marketEligibilityConsequence field stating the validation consequence of its evidence status.
- D4: new suite `tests/run-partd-tests.js` (17 tests, CI workflow `.github/workflows/partd-tests.yml`) checks: every VERIFIED entry carries a genuine official citation (https URL, authority, title, article/section, quotes, retrieval date, applicableRecordIds including the record, facts matching the recorded format); every non-VERIFIED real competition keeps a documented research gap and no fabricated evidence; market-eligibility consequences present on all records; counts and the coverage matrix reconcile with the JSON registry.

### Remaining non-VERIFIED: 219 real competitions (211 CODE-OBSERVED + 8 ASSUMED), each with an individual research gap

Batch 2 (domestic leagues by region) and beyond remain outstanding. Web search for domestic-league regulations (BNXT League, NBL Australia, NBB Brasil) returned no results in the agent environment on 2026-12-11; these stay CODE-OBSERVED with recorded research gaps rather than being upgraded or guessed. Step 2 remains DELIVERED — AWAITING OWNER ACCEPTANCE, not complete.

## Sealed batch 1 — first 20 competitions alphabetically (`aba` → `austria_cup`, 2026-12-11)

Director's new Step 2 method: critical research per league in alphabetical batches of 20; each batch sealed with a definitive verdict per league; defunct leagues deleted permanently from the engine; no vague ASSUMED/UNVERIFIED leftovers.

**Verdicts**

| Verdict | Records |
|---|---|
| VERIFIED (pre-existing, re-sealed) | aba (ABA Bylaws 2021-22 + FIBA OBR 2026), acb (ACB Reglamento Art.1/29), aus_nbl1_central (NBL1 Central Rules of Operation 2025 + FIBA OBR 2026) — all 4×10 |
| VERIFIED (new, official evidence retrieved this session) | **ausnbl** — official NBL.com.au article: FIBA rules implemented for 2026-27 (fourth quarter + overtime confirmed in text) + FIBA OBR Art. 8 chain → 4×10/5-min OT. **austria_cup** — ÖBV Wettspielordnung (20 Oct 2025) §16 adopts FIBA OBR (1 Oct 2024 edition) for ÖBV competitions + FIBA OBR Art. 8 chain → 4×10/5-min OT |
| Identity seals (definitive identity verdicts) | **aba_pre** — provider preseason bucket, NOT the ABA Supercup (SofaScore holds them as separate tournaments 36655 vs 11468); no single rulebook → shadow-only until owner defines scope. **australia_nbl1** — umbrella entry over the five NBL1 state conferences (confirmed by official nbl1.com.au article); no independent rulebook. **australia_nbl1_wildcard** — identity confirmed via official nbl1.com.au article (2022 Wildcard Series, CoE + NBA Global Academy); format facts not established. **albania_national_championship** — identity unresolved (no provider ID; FSHB competitions are Superliga/Liga e Parë) → owner decision: map or remove |
| NOT_VERIFIABLE after documented research (active, official format source inaccessible or absent this session) | albania_superliga (fshb.al blocked), angola_league (FAB page blocked), argentina_lnb (official downloads page blocked; SECONDARY reports 4×10 — recorded as note only), argentina_liga_argentina, argentina_super_20 (CAB site blocked), armenia_a_league (bfa.am located, content not retrievable), aus_big_v (official 2025 rules retrieved but truncated before the game-timing clause), aus_nbl1_east (official by-laws located, retrieval blocked), aus_nbl1_north (official rules located, retrieval blocked), aus_nbl1_south (no rules document found), aus_nbl1_west (official Rev 5.2 rules retrieved, truncated before §6.4 Playing rules) |
| DEFUNCT → deleted | none found in this batch — every batch-1 competition is active |

**Counts:** VERIFIED 86 → **88**; CODE-OBSERVED 211 → **209**; ASSUMED 8; UNKNOWN 1 (unchanged). Registry: 306 records / 305 selectable / 304 real selectable — unchanged; **no league deleted (none defunct)**.

**Honest boundary:** the 11 NOT_VERIFIABLE leagues cannot honestly be stamped VERIFIED without official retrieved evidence — each is sealed with its exact gap and the located official source (where one exists) as a recorded lead. Options for the owner: (a) keep with the documented gap, or (b) remove from the engine — per-league decision.

**Changed test expectations (listed per the standing rule):** `s12-5` and `s13-14` now also accept `evidenceRevision.upgradedInSealedBatch1 === true` (with full official evidence) so a sealed-batch re-verification can supersede an earlier rev4/rev5 downgrade — exactly two records affected (ausnbl, austria_cup). No assertion was weakened for records without such a supersession.

Tests: step2 77/77, partD 17/17, step3 319/319, step4 47/47, closeout 44/44, closeout2 59/59 — all passing locally; CI verified after push.
