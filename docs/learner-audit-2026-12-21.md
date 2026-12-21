# Basketball learner audit — 21 Dec 2026 (Operation Godfather, learner repair)

Baseline: repo `Bitplugceo/TheBetCeo-Basketball`, branch `main`, commit `66ebb7d0`, clean tree.
Baseline tests: 18 files, 215 checks, all passing (run with the network blocked).
Live data read for this audit (read-only, through the owner's worker): the evidence report generated
2026-12-21 05:42 UTC and the promotion registry and learnt base of the same run (4,668 records, 12,377 market rows,
1,951 games, 1,066 settled games).

Evidence labels used below: **CODE** = read in the source; **DATA** = measured on the live records above;
**TEST** = proven by an automated test in this repo; **SIM** = measured by a seeded simulation; **NOT VERIFIED**.

## 1. Learner map

| # | Learner (where) | What it learns | Class | Reaches live picks? |
|---|---|---|---|---|
| 1 | Evidence engine `shared/bb-evidence-engine.js` (inline copy in `index.html`, byte-identical) run every 6 h by `tools/evidence-job.js` | projection blend (window, offence weight, H2H cap, recency) per league x market and pooled per market; edge threshold per league x market; pooled threshold multiplier per market; advanced-stats blend weight per market | **LIVE** (only through the promotion registry) | Yes: `bbEvPromotions.preSim` (projection, advanced) and `postSim` (threshold, multiplier) read `promotions.json` |
| 2 | Edge Lab auto-pause (`bbEdgeLabModule`, `replayScope`) | pauses a league x market, a market across leagues, or a whole league after a losing run; reopens on recovery | **SAFETY, LIVE** (owner lock #249) | Yes: `applyGate` turns picks into NO PLAY (gateClass AUTO_PAUSE) |
| 3 | Buffer line (`bbApplyBufferLines`) | not a learner: a fixed policy (up to 3 ladder steps, price ≥ 1.55) | **LIVE policy** | Yes; its provenance must reach the learner (section 3, B5) |
| 4 | BBAL auto learner (threshold multipliers, projection models) | per-scope multipliers and bias models | **RESEARCH** (lock #254, D13) | No (`biasOn = false`, multipliers reported only) |
| 5 | GOD supervisor (`installBBGODSupervisor`, MIN_EVENTS 240) | scoped threshold multipliers with holdout + canary | **RESEARCH** (lock #254) | No (`scopedThreshold` returns null) |
| 6 | OMEGA (calibration, core weights, memory blend, trap veto) | calibration and weights | **SHADOW / RESEARCH** (locks #253, #254) | No |
| 7 | Priority-8 competition thresholds | per-competition thresholds | **RESEARCH** (lock #254) | No |
| 8 | Priority-10 ledger calibration | projection corrections | **RESEARCH** (lock #239) | No |
| 9 | Brain veto (`bbBr`), shadow-veto lab | veto of picks | **SHADOW** | No (recorded, scored by `shadowVetoLab`) |
| 10 | Calibration lab, NO PLAY lab, forensics, residuals, team memory | diagnostics | **REPORTING** | No |
| 11 | League trust (Edge Lab `lg` scope) | whole-league pause | **SAFETY, LIVE** (part of #2) | Yes |

Duplicate / conflicting learners: three threshold learners exist (evidence engine, GOD, BBAL) and two minimums (150 in
the evidence engine, 240 in GOD). Only the evidence engine is live; the others are research by owner decision (lock
#254) and stay so. The conflicting minimums are resolved in section 4 (B9).

Value trace (CODE): projection promotion → `preSimProjection` → candidate `bbEvCorrection` (± 12 pts cap) → market
simulation → pick; advanced → `preSimAdvanced` → `bbAdvCorrection`; threshold → `postSim` blocks a play below the
promoted threshold or revives a NO PLAY whose only blocker was the threshold. Every touched pick stores the setting,
arm and explanation (`bbEvLiveCfg`, `bbEvArm`, `bbEvThreshold`, `bbAdv*`), and the capture keeps them, so replay
subtracts the setting that was live.

Live promotion state at audit time (DATA): one entry, `projection:ALL|h1` CANARY since 2026-12-20 21:42 UTC
(Last-10, offence 0.4, H2H cap 0.5, recency 0), fresh-game monitor 5 of 40 games. No champion exists anywhere.

## 2. Hard-gate classification (DATA)

12,377 rows: VERIFIED 3,522 · PARTIAL 7,797 · QUARANTINED 999 · UNREPAIRABLE 59.
PARTIAL reasons include `event_identity_unverified` (104 rows) and `competition_id_missing` (1,689 rows): both are
identity gates (HARD_GATES `identity_verified`), yet every experiment accepted PARTIAL rows.

## 3. Issues found (verified against code; severity: CRITICAL / HIGH / MEDIUM / LOW)

| ID | Severity | Issue | Evidence |
|---|---|---|---|
| B1 | CRITICAL | PARTIAL rows bypass the identity / competition hard gate: experiments filter only QUARANTINED and UNREPAIRABLE. The live h1 canary was validated on 780 games of which 21 lacked a competition id and 2 an identity check. Promotion minimums count rows of any status, not verified independent events. | CODE `projectionExperiment`, `thresholdExperiment`, `advancedExperiment` filters; DATA |
| B2 | CRITICAL | Threshold experiments never compare with the incumbent: the best training threshold is accepted when its own ROI is positive, even when it equals the current threshold (4.5 → 4.5 reported live for `nba|h2`) or is no better than it. A VALIDATED "same as current" threshold would go to CANARY. | CODE `thresholdExperiment`, `advancePromotions`; DATA |
| B3 | CRITICAL | Canary passes on absence of harm: `canaryMonitor` returns PASS when the fresh-game mean difference is ≤ 0, so a neutral candidate becomes CHAMPION after 40 games. | CODE `canaryMonitor` |
| B4 | CRITICAL | Champion rollback deletes instead of restoring: a challenger replacing a champion overwrites the entry; if it then fails, the entry is ROLLED_BACK and `livePromotionFor` returns null, so the scope falls back to the default, not the previous champion. Champion history is not versioned (no version, no fingerprint). | CODE `advancePromotions`, `livePromotionFor` |
| B5 | HIGH | Buffer provenance is lost: `bbApplyBufferLines` keeps midLine/midPick/midEdge on the pick, but the capture does not store them, and the learner receives the moved line and the moved edge as if they were the decision's. Threshold learning on rows captured since 19 Dec 08:17 UTC mixes two policies. | CODE capture feature list, `slimFeatures` |
| B6 | HIGH | Threshold population is wrong: it includes NO PLAY rows blocked by data/safety gates (69), form/H2H qualification (329) and unknown reasons (291), which a threshold change can never revive. | CODE `thresholdExperiment`; DATA gateClass counts |
| B7 | HIGH | Repeated testing is uncontrolled: the full search re-runs every 6 h on growing data, each scope tested anew; Holm covers only the 3-candidate shortlist inside one scope, nothing covers the ~2,200 experiments per run or the repeated looks over time. Canary monitoring also re-tests every run without correction. | CODE `runAll`, `canaryMonitor` |
| B8 | HIGH | Auto-pause reopens losing scopes: recovery needs 12 of the last 20 shadow picks (or simply 28 days), so a 45% scope reopens on average 1.5–1.7 times in 200 picks; the 28-day probation reopens even when the shadow record proves it still loses. | SIM (section 5) |
| B9 | MEDIUM | Minimum conflict: TIERS.promotion (240) is declared but never used; VALIDATED at 150 goes straight to live canary, while GOD requires 240. | CODE |
| B10 | MEDIUM | Registry not protected: a registry read that parses but has no `entries` is treated as "none" and a fresh registry overwrites it; no archive of previous registries; no compare-and-swap; the report is written before the registry. | CODE `evidence-job.js`, worker `bbEvidenceRoute` |
| B11 | MEDIUM | No minimum practical improvement: any significant improvement, however small, validates. | CODE |
| B12 | MEDIUM | No EXPIRED state: an inconclusive canary can run forever. | CODE |
| B13 | MEDIUM | Dashboard shows only CANARY / CHAMPION / rolled back; no version, fingerprint, previous champion, verified events or rollback history; the Learning tab says "150 settled games" and "40 fresh games confirm it", which no longer describes the rule. | CODE |
| B14 | LOW | No test keeps the inline engine identical to `shared/bb-evidence-engine.js` (identical today, by hand). | CODE |
| B15 | LOW | Experiment reports carry no experiment id, data fingerprint or config fingerprint. | CODE |
| B16 | LOW | Last-15 / Last-20 windows cannot be tested: captured series hold at most 10 games. Reported as INSUFFICIENT_EVIDENCE, not invented. | CODE `slimBatch`, page `parseSeries` |

Not defects (checked): event split is by whole events, chronological (CODE `chronoSplit`); paired per-event
differences are used for projection and advanced experiments (CODE); the canary arm is a deterministic hash of the
event key (CODE `canaryArm`); research learners cannot change live picks (CODE, locks #239/#253/#254); advanced inputs
are missing-not-zero (`advReplay` returns NaN when absent).

Conflict with audit locks (documented before changing): B8 changes the reopen rule described in lock #249 ("reopens
… after the cooldown"). The simulation shows a safety defect (losing scopes reopen without evidence), so the
cooldown reopen is kept only when there is no shadow evidence; the pause trigger itself (owner rule: ≤ 7 wins in the
last 20, or below break-even) is unchanged, and auto-pause stays LIVE as #249 orders.

## 4. Repair plan (in the brief's order)

1. Gates (B1): row-level `gateOk` (no QUARANTINED/UNREPAIRABLE, identity and competition verified) enforced inside
   every experiment; minimums count verified independent events; exclusions reported per reason.
2. Incumbent comparison (B2, B11): every experiment compares the candidate with the actual incumbent (champion, else
   default) on paired per-event differences; the incumbent is never a candidate; a minimum practical improvement is
   required; zero difference never validates.
3. Canary (B3, B12): CHAMPION requires significant improvement on post-promotion events at one of four planned looks
   (40, 80, 150, 300 fresh events, each at one-sided 0.05/4), plus the practical threshold; harm (checked every 10
   events) rolls back; inconclusive keeps collecting until 300 events or 60 days, then EXPIRED. (The first draft spent
   alpha on every 10-event look; the seeded simulation in section 6 showed it almost never passed a real gain, so it
   was replaced before release.)
4. Champion preservation (B4): registry v2 keeps `champion`, `challenger`, versioned `championHistory`, `rejected`;
   failed challengers never touch the champion; a champion rollback restores the exact previous champion (config,
   scope, version, fingerprint) or the default; reasons are recorded; v1 registries migrate without loss.
5. Threshold eligibility (B6): only PLAY, THRESHOLD_BLOCK and AUTO_PAUSE rows; NO PLAY types reported separately.
6. Buffer provenance (B5): capture original and adjusted line/edge/pick/price, steps, policy version, time; threshold
   learning uses the decision (main-line) values; rows after the buffer release without provenance are excluded from
   decision experiments.
7. Repeated testing (B7): Holm across all scopes of one kind in a run, plus per-hypothesis alpha spending across runs
   (a hypothesis is re-tested only after 20% / 30 new verified events).
8. Auto-pause (B8): sequential (CUSUM/SPRT) reopen on independent shadow picks; no evidence-free reopen.
9. Minimums (B9): RESEARCH ≥ 60, VALIDATED ≥ 150, CANARY (live exposure) ≥ 240 verified events.
10. Persistence (B10): refuse corrupt registries, archive before overwrite, compare-and-swap, registry first.
11. Dashboard (B13), parity test (B14), report ids and fingerprints (B15).

## 5. Repairs made (commit of 21 Dec 2026)

B1 `gateOk` in every experiment, exclusions per reason · B2/B11 incumbent comparison with paired per-event gains and
`MIN_PRACTICAL`; the incumbent is never a candidate · B3/B12 canary PASS only on proven improvement at looks
40/80/150/300 (one-sided 0.05/4 each), harm rollback every 10 events, EXPIRED after 300 events or 60 days · B4
registry v2 (champion, challenger, versioned history, exact restore, v1 migration) · B5 buffer provenance captured
(`bbBuf*`), thresholds learnt and applied on the main-line edge · B6 threshold population = PLAY / THRESHOLD_BLOCK /
AUTO_PAUSE · B7 Holm per run + per-hypothesis look ledger with alpha spending · B8 CUSUM reopen, cooldown reopen only
without shadow evidence · B9 canary needs 240 gate-verified events · B10 worker compare-and-swap, archive, no dropped
entries; job never overwrites an invalid registry · B13 dashboard shows champion/challenger/previous/history · B14
parity test · B15 experiment id, hypothesis id, data fingerprint · B16 report states L15/L20 INSUFFICIENT_EVIDENCE.

## 6. Simulations (SIM, seeded)

Auto-pause, `tools/autopause-sim.js` on the page's own code, 2,000 runs x 200 picks, break-even 0.556:

| true win rate | picks played before → after | reopens before → after |
|---|---|---|
| 0.40 | 71 → 30 | 1.59 → 0.03 |
| 0.45 | 98 → 44 | 1.73 → 0.14 |
| 0.50 | 132 → 77 | 1.55 → 0.38 |
| 0.556 | 167 → 134 | 1.03 → 0.57 |
| 0.60 | 184 → 168 | 0.60 → 0.42 |
| 0.65 | 195 → 191 | 0.23 → 0.20 |

Pause trigger unchanged (same pause rate and first-pause pick in both). Cost: a 60% scope holds back about 16 more
picks per 200.

Promotion path, `tools/learner-sim.js` (CI runs a small seeded version, `tests/bb-learner-sim.test.mjs`): no false
champion in any non-improving scenario (neutral, slightly worse, much worse, noise, identity-unverified signal,
train-win/forward-fail). Power is low by design: a moderate real gain (48% → 62%) is almost never promoted on 3,000
games; a large one (40% → 66%) on 8,000 games is validated in all small-sample runs and reaches champion in roughly
half to three quarters. The strict "candidate must itself be profitable" ROI gate (kept, not weakened) is the main
cause. Full run, 100 seeds per scenario (share validated / share that became champion):

| scenario | 3,000 games | 8,000 games |
|---|---|---|
| genuine (48% → 62%) | 0.07 / 0.01 | 0.65 / 0.18 |
| genuine strong (40% → 66%) | 0.73 / 0.46 | 1.00 / 0.66 |
| neutral, slightly worse, much worse, noise, identity-unverified, train-win/forward-fail | 0 / 0 | 0 / 0 (neutral, slightly worse) |
| neutral re-tested 10 times as data grows | validated at any look: 0 | – |

False promotion: 0 of 100 in every non-improving scenario. Missed improvement is high for moderate gains (99% at
3,000 games, 82% at 8,000).

## 7. Not done / not verified

Partial pooling inside the search (only champion fallback exists) · L15/L20 (data holds 10 games) · live deploy and
first v2 job run after this commit: NOT VERIFIED yet.
