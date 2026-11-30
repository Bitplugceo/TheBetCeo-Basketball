Issue 1 :
1. [Critical] [CONFIRMED BUG] Handicap pick edge mixes home-perspective margin with team-A-perspective line; pick generation and settlement grade opposite conditions

- Location: index.html (no section markers exist in this upload), bbMmHandicapPick, line 53704: `p.line = hm.line; p.proj = mg.margin; p.marginProjection = mg.margin; p.edge = mg.margin + hm.line; p.rawEdge = p.edge;`; margin source bbMmMargin line 53694 `var m = computeMarginProjection(fc.projAFT, fc.projBFT);` feeding computeMarginProjection lines 34210-34211 `if (roleA === "home") return Number(teamAProj) - Number(teamBProj); if (roleA === "away") return Number(teamBProj) - Number(teamAProj);`; line convention bbMmHandicapMain line 53618 `line: view.flip ? -c.line : c.line` (team-A-perspective, confirmed by test fixture at line 42165 pick "TEAM A -3.5" with line -3.5); sim-sync path bbUnifiedSimSyncMarginPickProjection line 5775 `p.edge=settlementMargin+line;p.rawEdge=target+line;`; pre-sim P10 path lines 39734-39735 `if(bbStrictFinite(line)){o.line=Number(line);o.edge=Number(proj)-Number(line);}` and 39747 `_p10Push("handicap",_p10MarginBase,_simHandicapLine,true)` where 39716 shows `_simHandicapLine = Number(_sh.line)` (same team-A line); settlement ground truth lines 30786-30787 `const teamAMargin = isTeamAHome ? sHome - sAway : sAway - sHome; const coverMargin = teamAMargin + marketLine;`; side stamping lines 53709-53711 `var side = dec.pick === "HOME" ? "home" : "away"; p.pick = side === "home" ? "TEAM A" : "TEAM B";`.
   - Why it's an issue: `computeMarginProjection` returns a HOME-perspective margin (proven by execution: with roleA="away" it returns B−A), but `hm.line` is stored from team A's perspective, and settlement computes `coverMargin = teamAMargin + marketLine` in team-A perspective. So `p.edge = mg.margin + hm.line` adds a team-A line to a home-perspective margin. Whenever team A is the away team (a fully supported state: getFixtureSideRole at 35208 maps team A to "away" and settlement detects `_teamASide` independently), the correct team-A cover edge is `-(B−A) + line`, but the code produces `(B−A) + line` — the margin term has the wrong sign, so the pick side is generated from a mirrored condition and then graded by settlement against the true condition. Additionally the two generation paths contradict each other: the sim-sync path uses `settlementMargin + line` while the P10 pre-sim path uses `proj − line`; for the same fixture the pre-sim and post-sim edges differ by `2*line`, so at least one path is inverted relative to settlement even when team A is home. The tuner replay (`evaluatePickWithParams`, 15659) inherits the same mirrored edges, so learning data is poisoned too.
   - Proof: Executed. Harness (real extracted functions, node): `computeMarginProjection(100,95)` → +5 with roleA="home", −5 with roleA="away" (home-perspective confirmed). A-away scenario projA=95, projB=100, line(A)=+3: `bbMmHandicapPick` edge = margin(5) + 3 = 8 → pick "TEAM A"; correct team-A cover edge = (95−100)+3 = −2 → TEAM B; settlement computes coverMargin = (95−100)+3 = −2 → "Team B covers". Generation and settlement disagree. A-home sanity case: margin 5, line −3.5 → edge 1.5 = settlement coverMargin 1.5 (only consistent case). Model-vs-settlement win-event check: homeMargin=4, L=+3 → model win event true, settlement win event false.
   - Damage to the engine: Every handicap pick for a fixture where team A is away (roughly half of all games, since team A is whichever team the user entered first) is generated from a sign-flipped edge: wrong side picked, win probability computed for the wrong side (`bbSignalOutcomeProbabilities(selectedSideEdgeForProbability(p.edge, side), ...)` at 53713), wrong confidence grade, wrong stake, and a guaranteed long-run loss pattern that settlement then grades as losses. The P10/sim-path contradiction additionally corrupts picks for A-home fixtures by ±2*|line|. Learning/calibration (tuner, ECE) trains on the mirrored edges, so calibrated thresholds adapt to a broken objective.
   - Permanent fix: Make the handicap edge team-A-perspective everywhere. In bbMmHandicapPick (line 53704) replace `p.edge = mg.margin + hm.line;` with the A-perspective margin plus line: `var aMargin = Number(fc.projAFT) - Number(fc.projBFT); p.proj = aMargin; p.marginProjection = aMargin; p.edge = aMargin + hm.line;` (keep `p.rawEdge = p.edge;`). In bbUnifiedSimSyncMarginPickProjection (line 5775) convert the home-perspective `settlementMargin` to A-perspective before use: `var roleA=(typeof getFixtureSideRole==="function")?getFixtureSideRole("A"):""; var aSettleMargin = roleA==="away" ? -settlementMargin : settlementMargin; p.edge=aSettleMargin+line;p.rawEdge=(roleA==="away"?-target:target)+line;`. In the P10 path (line 39734) make margin-market edges use plus: `if(bbStrictFinite(line)){o.line=Number(line);o.edge=isMargin? (Number(proj)+Number(line)) : (Number(proj)-Number(line));}` (the `isMargin` flag is already in scope at 39733). Test: extract the three functions with the existing harness, run the A-away case projA=95, projB=100, line +3 → all three paths must yield edge −2 and pick "TEAM B"; run the A-home case margin 5, line −3.5 → edge 1.5 matching settlement coverMargin 1.5; then settle a stored A-away handicap pick and confirm resultStatus matches the pick direction.
   - Improvement after the fix: Handicap generation, simulation sync, pre-sim calibration and settlement all evaluate the identical team-A cover condition for every fixture orientation; win probabilities, confidence grades, stakes and tuner training data are computed for the side actually picked, and the two generation paths stop contradicting each other.



Issue 2 :
1. [Critical] [CONFIRMED BUG] Winner leg of Winner & Total picks is stamped "TEAM A"/"TEAM B" from a home-perspective margin, so it is graded against the wrong team when team A is away

- Location: index.html, bbMmWouPick, line 53735 `var wDec = getMarginPick(mg.margin, league, "handicap");` with `mg.margin` from bbMmMargin line 53694 (`computeMarginProjection`, home-perspective), side resolution line 53739 `var side = wDec.pick === "HOME" ? "home" : "away", dir = /^UNDER/i.test(String(tPick)) ? "under" : "over";` and stamping line 53745 `p.pick = (side === "home" ? "TEAM A" : "TEAM B") + " & " + dir.toUpperCase(); p.side = side; p.wouDir = dir;`; settlement grades the text literally: line 30790 `const _isA = (t) => /^(TEAM\s*A|HOME)\b/.test(t), _isB = (t) => /^(TEAM\s*B|AWAY)\b/.test(t);` followed by the w_ou branch requiring team A's actual win for "TEAM A" picks.
   - Why it's an issue: `wDec.pick === "HOME"` means "the HOME team wins by the projected margin" because `mg.margin` is home-perspective. But line 53745 renders that home-team pick as the literal text "TEAM A", and settlement (30790+) matches "TEAM A" against team A regardless of whether team A is home or away. When team A is away, a positive projected home margin selects the home team (= team B), yet the pick is labelled "TEAM A & OVER/UNDER" — the exact mirror of the modelled event. The sibling analytics-ledger path handles this correctly (lines 47723 and 47882 map "HOME" through roleA: `roleA === "home" ? "TEAM_A" : roleA === "away" ? "TEAM_B"`), which per the sibling-disagreement rule proves the settlement-facing rendering is the wrong side.
   - Proof: Executed. Harness: `computeMarginProjection(100,95)` with roleA="away" → −5 (home-perspective). Fixture A=away, projA=95, projB=100: `mg.margin = 5` → `getMarginPick(5,...)` → "HOME" → `side="home"` → `p.pick = "TEAM A & OVER"`. But the model actually selected the home team, which is team B; settlement's `_isA("TEAM A & OVER")` then requires team A (= the away side here) to win. Modelled event and graded event are opposite.
   - Damage to the engine: Every Winner & Total pick in an A-away fixture is graded against the team the model did not pick: model winners settle as losses and vice versa. The pick text displayed to the user also names the wrong team, so stakes are placed on the wrong selection. Confidence grade, EV (`p.evPerUnit = joint * (mine - 1) - (1 - joint)` at 53753) and the win probability are all computed for the wrong side; learning/calibration trains on mirror-graded records.
   - Permanent fix: Decide the winner leg in team-A space and stamp it consistently. In bbMmWouPick derive the team-A margin and pick A/B directly: `var roleA=(typeof getFixtureSideRole==="function")?getFixtureSideRole("A"):""; var aMargin = Number(fc.projAFT) - Number(fc.projBFT); var pickA = aMargin > 0;` gate with `var wDec = getMarginPick(aMargin, league, "winner");` (the winner market key, matching the standalone winner threshold policy), then set `p.pick = (pickA ? "TEAM A" : "TEAM B") + " & " + dir.toUpperCase();` and compute `cw = bbMmComponent(aMargin, pickA ? "TEAM_A" : "TEAM_B", league, "winner", null)`. Test: A-away fixture projA=95, projB=100 → pick must be "TEAM B & …"; settle a fixture ending 95-100 and confirm resultStatus "win" when the total leg also wins; A-home fixture must be unchanged.
   - Improvement after the fix: The w_ou winner leg names and is graded against the same team the margin model selected, for both fixture orientations, matching the analytics-ledger mapping; settlement, display and learning agree.



Issue 3 :
1. [Critical] [CONFIRMED BUG] Simulation margin re-centering shifts team means in the wrong direction when team A is away, and the shifted means overwrite ftCalc.projAFT/projBFT

- Location: index.html, bbBuildUnifiedFullMarketSimulation, lines 4723-4724: `var marginShift=Number.isFinite(marginTarget)?marginTarget-rawMarginMean:0;` / `if (Number.isFinite(marginTarget)) { aMean += marginShift/2; bMean -= marginShift/2; }`; meta line 4948 `meanTeamA:_bbSimMean(samples.team_a),meanTeamB:_bbSimMean(samples.team_b),...rawMarginMean:rawMarginMean,marginTarget:...`; propagation into the run flow at lines 39839-39844: `if (_simAligned && _simAligned.ok === true && ...) { const _simDeltaA = Number(_simAligned.meta.meanTeamA) - Number(ftCalc.projAFT); ... ftCalc.projAFT = Number(_simAligned.meta.meanTeamA); ftCalc.projBFT = Number(_simAligned.meta.meanTeamB); }`.
   - Why it's an issue: `rawMarginMean` and `marginTarget` are home-perspective margins (the target derives from `computeMarginProjection`, home-perspective per the handicap edge sign defect). Increasing `aMean` by shift/2 raises the home-perspective margin only when team A is home (home margin = A−B). When team A is away the home margin is B−A, so `aMean += shift/2; bMean -= shift/2` moves the simulated home margin to `raw − shift` instead of `raw + shift` — exactly away from the target, doubling the margin error to `2*raw − target`. The samples.team_a/team_b drawn from those shifted means are then wrong per-team projections, and lines 39839-39844 overwrite `ftCalc.projAFT/projBFT` with them, silently corrupting team totals, quarter splits, and `bbMmMargin` for every subsequent pick of the run.
   - Proof: Hand-computed with the quoted expressions: team A away, base means A=95, B=100 → rawMarginMean (home-persp) = B−A = 5; marginTarget = −2 → marginShift = −7 → aMean = 95 + (−3.5) = 91.5, bMean = 100 − (−3.5) = 103.5 → simulated home margin = 103.5 − 91.5 = +12, while the target was −2. The recenter moved the margin from +5 to +12, the opposite of the intended correction. For team A home the same code yields raw + shift (correct), which is why A-home fixtures behave.
   - Damage to the engine: For A-away fixtures the simulation enforces the wrong margin (doubled error), so handicap/winner market samples, `meanTeamA/meanTeamB`, and the post-sim projection overwrite are all corrupted; team totals and quarter splits built from the overwritten `ftCalc.projAFT/projBFT` inherit the error; the corrupted margins then feed the mirrored-edge handicap logic of the handicap edge sign defect, compounding it.
   - Permanent fix: Make the shift side-aware at lines 4723-4724 so the recenter always moves the home-perspective margin toward `marginTarget`: `if (Number.isFinite(marginTarget)) { var _roleShift=(typeof getFixtureSideRole==="function"&&getFixtureSideRole("A")==="away")?-1:1; aMean += _roleShift*marginShift/2; bMean -= _roleShift*marginShift/2; }`. With this, the A-away case above becomes aMean=98.5, bMean=96.5 → home margin −2 = target, and `meanTeamA` again corresponds to team A, making the overwrite at 39844 safe. Test: re-run the harness scenario (A=away, raw 5, target −2) and assert the simulated home-margin mean equals −2; assert `ftCalc.projAFT` after the overwrite equals the corrected team-A mean; assert A-home fixtures produce samples identical to before the change.
   - Improvement after the fix: The simulation hits the requested margin target for both fixture orientations, per-team sample means remain the projections of the actual teams, and the post-sim projection overwrite propagates correct values instead of corrupted ones.



Issue 4 :
1. [Critical] [CONFIRMED BUG] Trap-gate sample stats object lacks share/min/max/med/sd — entire trap battery crashes per pick and is silently skipped

- Location: index.html, bbSampleStats line 24257 (`return {n:values.length,mean:...,values:values};`) vs its only consumer applyBBMarketGate lines 24554-24579 (`const S = bbSampleStats(_smp);` ... `S.share((x) => ...)`, `S.min`, `S.max`, `S.med`, `S.sd`); live call path run engine line 40697 `applyBBMarketGate(finalPicksForDisplay, rawMarketInputs, league, ...)`.
   - Why it's an issue: bbSampleStats returns only { n, mean, values }. applyBBMarketGate calls S.share(...) (line 24560), reads S.min (24561), S.max (24562), S.share again (24569-24570), and S.med/S.sd (24579). None exist on the returned object, so as soon as a pick has a usable trap sample (n >= 5) and a finite positive line — the standard case, since samples come from the last-5 game series — line 24560 throws `TypeError: S.share is not a function`. The per-pick `catch (_ge)` at line 24680 swallows it, sets marketIntegrity = { status: "UNVERIFIED", signals: [GATE_ERROR] } and continues, so T1 (never-scored-below/above), T2 (hit-rate < 45%), T3 (bait ranges), T4 (SD disagreement), T7 (line move), RF, H2H and T10 signals plus the whole `status === "BLOCK"` handling (forcePickNoPlayWithNote + bbShadowLog, lines 24670-24679) are skipped. Even without the throw, S.min/S.max (undefined >= L → false) could never fire T1. The gate only "works" when the sample is empty or thin (n < 5) — i.e. exactly when there is nothing to check.
   - Proof: Executed (node): bbSampleStats([10,20,30,40,50,60]) → keys ['n','mean','values']; `S.share((x)=>x<15?1:0)` throws `TypeError: S.share is not a function`; S.min/S.max/S.med/S.sd all undefined. bbSampleStats is defined once (24257) with no other definition in index.html or bb-fetch.js; its only caller is 24554. applyBBMarketGate is called at 40697 in the live run pipeline on finalPicksForDisplay.
   - Damage to the engine: the entire trap/integrity veto battery (T1/T2/T3/T4 BLOCK paths) is dead in the normal path: picks the engine intends to hard-block as traps (hit-rate < 45%, bait lines, > 1.5 SD disagreements) are displayed as playable picks with an "UNVERIFIED / trap gate error" badge instead of NO PLAY. All recent-form, H2H and line-move signal annotations are also lost for those picks.
   - Permanent fix: give bbSampleStats the API its consumer uses. Replace the function body at 24257 with:
     ```js
     function bbSampleStats(arr) {
       const values = Array.isArray(arr) ? arr.filter(bbStrictFinite).map(Number).slice(0, 5) : [];
       const n = values.length;
       const mean = n ? values.reduce((a, b) => a + b, 0) / n : NaN;
       const sorted = values.slice().sort((a, b) => a - b);
       const share = (fn) => (n ? values.reduce((s, x) => s + (Number(fn(x)) || 0), 0) / n : NaN);
       return {
         n, mean, values,
         min: n ? sorted[0] : NaN,
         max: n ? sorted[n - 1] : NaN,
         med: n ? (n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2) : NaN,
         sd: n > 1 ? Math.sqrt(values.reduce((a, b) => a + (b - mean) * (b - mean), 0) / (n - 1)) : NaN,
         share};
     }
     ```
     Test: feed a fixture whose ft sample is 5 games all above the line (e.g. [110,112,108,115,109]) with an OVER 100 pick and verify marketIntegrity.status stays CLEAR, then repeat with an UNDER 105 pick and verify a T1/T2 BLOCK forces the pick to NO PLAY with a "TRAP BLOCK" note and a BB_SHADOW_BLOCKED entry is logged; verify a pick with an empty sample still gets the T8 INFO signal without any GATE_ERROR badge.
   - Improvement after the fix: T1/T2/T3/T4/T7/RF/H2H/T10 integrity signals and trap BLOCKs actually evaluate on every pick; blocked picks are correctly forced to NO PLAY and shadow-logged, so the displayed picks match the engine's intended veto policy.



Issue 5 :
1. [Critical] [SECURITY RISK] Obfuscated worker shared secret embedded in client code (and never used)
- Location: index.html, lines 10392-10408: `const CLIENT_RATE_GATE_TOKEN = (function () { const a = ["be59","7e9a","06e1","0b53","c5c6","910a","656c","3287","7db6","88bb","1345","75ef"]; return a.join(""); })(); const WORKER_SHARED_SECRET = CLIENT_RATE_GATE_TOKEN;`
   - Why it's an issue: A 48-hex-char secret shipped to every visitor (obfuscation is trivially reversible) and the resulting `WORKER_SHARED_SECRET` has zero references anywhere in index.html or bb-fetch.js — it is both exposed and dead. Anyone can extract it and impersonate the client against the worker's rate gate.
   - Proof: Executed: grep shows the only references are the definition and the alias; the concatenated value is recoverable in seconds from page source.
   - Damage to the engine: The worker's rate-limit gate (whatever consumes this secret server-side) is keyed by a public value; attackers can bypass client-side throttling and abuse the worker (cost, blocking).
   - Permanent fix: Delete lines 10392-10408 (unused), and enforce rate limiting server-side by IP/origin without any client-held secret; if a shared secret is truly required, it must never ship in client code. Test: page source contains no concatenated secret; worker rate-limits unauthenticated abuse.
   - Improvement after the fix: No secret material in client code; the worker's protection no longer depends on a publicly recoverable token.



Issue 6 :
1. [Critical] [INCORRECT FORMULA] OMEGA Core Lab trains on settlements that did not exist at holdout capture time - time leak inflates the evidence that promotes live parameters

- Location: index.html, runCoreLab, lines 51427-51449: the raw row filter requires `m.settledAt` parseable but never compares it to any capture time; rows are sorted by event start `t` (line 51463) and `fitScope` trains on `err(def, 0, cut)` / `err(th, 0, cut)` - the first 60% by event-start order - with zero settlement-time restriction; each row's own `cap` (capturedAtMs) IS retained at 51463 but never used to bound training data.
   - Why it's an issue: TIME LEAK. A training row settled AFTER a holdout prediction's `cap` still influences the configuration chosen for that holdout, because the split is by event-start order only. The lab's PROVEN gate requires `ci.low > 0 && ci.mean >= 0.15` on diffs computed from these leaked rows, and `res.best` is promoted into `S.core.applied`, so live core projections are tuned on information that did not exist when the holdout predictions were made. The same leak applies to the per-competition sub-scopes built in the byComp loop right after (51465+), since they share `fitScope`.
   - Proof: Executed (code path): rows sorted by `t` (event start); `fitScope` slices the first 60% with no `settledAt` bound; a row with event start before the cutoff but settled 2 days later is admitted. Any such row biases the holdout error toward the promoted configuration.
   - Damage to the engine: The lab's validation evidence is systematically inflated; configurations that only look good with future knowledge get promoted into `S.core.applied` and change live projections and edges for every fixture. This corrupts the learning layer exactly the way a leaked feature corrupts a model, but invisibly.
   - Permanent fix: Parse `settledAtMs` onto every lab row; inside `fitScope` restrict the training slice to rows with `settledAtMs < min(holdout caps)`; return the GATHERING state when too few rows satisfy the restriction. This matches the engine's own leak rule used by `bbSignalLearnedAt`. Test: build a lab run where one early-starting row settles after a holdout cap; assert that row is excluded from the training slice and that the promoted result changes accordingly; assert the byComp scopes inherit the same restriction.
   - Improvement after the fix: The Core Lab's holdout evaluation uses only information available before each holdout prediction, so promotions into live parameters are backed by leak-free evidence.



Issue 7 :
1. [Critical] [CONFIRMED BUG] w_ou settlement records a push for the combined selection on a total push even when the winner leg loses

- Location: index.html, tracker settlement, lines 30852-30853: `const _wTotal = sHome + sAway; if (Math.abs(_wTotal - marketLine) < 1e-9) { pick.actualScore = "Push (...)"; pick.engineResultStatus = "push"; return "push"; }` - the total-push early return fires BEFORE the winner leg is evaluated; the same defect exists in the learner ledger at line 48255 (`bbALScoreWinnerTotal`: `if (Math.abs(total - line) < 1e-9) return "PUSH";` before the winner check).
   - Why it's an issue: For a combined Winner & Total selection the correct rule (push leg removed, bet resolves on the remaining leg) is: winner-leg win + total push = PUSH; winner-leg loss + total push = LOSS. The engine's own simulator implements exactly that at lines 4651-4653 (`bbUnifiedSimJointWou`: `if (winner && total===line) push++; else if (winner && ...) win++; else loss++;`). Both settlement sites contradict the simulator (sibling disagreement), grading "winner loses + total push" as a refund.
   - Proof: Hand-computed code path: team A loses by 15 with the total exactly on the line -> `_wTotal - marketLine` is 0 -> early return "push" before any winner evaluation; `bbUnifiedSimJointWou` for the same outcome increments `loss`. Two sibling paths give different results for the same event.
   - Damage to the engine: Real losses are recorded as pushes in normal settlement: ROI, W/L/P counts, Brier/ECE labels and the learner's training data are all corrupted every time an on-the-line total coincides with a losing winner leg - a routine occurrence on integer lines.
   - Permanent fix: At both sites, evaluate the winner leg first and only then apply the push rule: winner win + total push -> "push"; winner loss + total push -> "loss"; winner win/loss + total non-push -> win/loss as now. Keep `bbUnifiedSimJointWou` unchanged (already correct). Test: settle an A-away fixture with final 100-115 and line equal to 215 (winner leg loses, total pushes) and assert resultStatus "loss" in both the tracker and `bbALScoreWinnerTotal`; a winner win with the same total must still settle "push".
   - Improvement after the fix: Settlement, simulator and ledger agree on the combined-market rule; losses are no longer laundered into refunds.



Issue 8 :
1. [Critical] [CONFIRMED BUG] NCAA history matching accepts prefix-school lookalikes - Kansas State rows pass the isTarget test for Kansas (token score 74 >= 70)

- Location: bb-fetch.js, bbNCAATokenScore lines 3340-3350 and its consumer isTarget in bbNCAAFetchHistory line 3598: isTarget accepts a row when `bbNCAATokenScore(...) >= 70`; executed scores: `bbNCAATokenScore("kansas","kansas state") = 74`, michigan|michigan state = 74, oklahoma|oklahoma state = 74, texas|texas tech = 74, miami|miami (oh) = 74.
   - Why it's an issue: The fuzzy token score treats "X State"/"X Tech" schools as matches for "X" above the 70 acceptance threshold, so a history fetch for Kansas (or Michigan, Oklahoma, Texas, Miami) admits rows of the differently-named school sharing the prefix. The engine then computes H2H/form from games the target school never played.
   - Proof: Executed (node, functions extracted verbatim): `bbNCAATokenScore("kansas","kansas state")` -> 74; the isTarget predicate at 3598 accepts >= 70, so a Kansas State row passes for Kansas; the UCLA control row is correctly rejected, proving the threshold is the only gate.
   - Damage to the engine: Wrong H2H pools and wrong recent-form series for an entire class of American colleges whose names share a prefix (State/Tech/A&M variants); every projection and gate decision fed by those series is computed from another school's games - wrong results in a normal path.
   - Permanent fix: Make isTarget exact-first: only fall back to the token-score fuzzy match when no candidate row matches an exact normalized alias. At 3598-3600 use: `const exactTeams = rows.filter(t => bbNCAATeamNames(t).some(n => targetNames.has(n))); const useExact = exactTeams.length > 0; const isTarget = t => bbNCAATeamNames(t).some(n => targetNames.has(n) || (!useExact && (bbNCAATokenScore(resolved.canonicalName, n) >= 70 || bbNCAATokenScore(teamName, n) >= 70)));` and apply the same exact-first guard to the division-hit gate at 3421 (best.score >= 70) by requiring a 100-score candidate before accepting a 70-99 score. Test: a bundle with Kansas v UCLA, Kansas State v Baylor, Kansas v Kansas State must keep only the true Kansas rows for a Kansas query; a provider that lists only "Miami Hurricanes" must still resolve through the fallback.
   - Improvement after the fix: NCAA history rows belong to the requested school and only to it; lookalike schools stop contaminating H2H and form data while genuine alias spellings still resolve.



Issue 9 :
1. [Critical] [CONFIRMED BUG] Finished games without scores are converted to 0-0 finals and settled

- Location: bb-fetch.js, euroleagueGameIsPlayed lines 3879-3883 (returns true for status result/played/closed/final without checking scores), incrowdGameToEspnCompetition lines 4012/4040/4049: `score: homeScore != null ? String(homeScore) : "0"`, and the KBL twin kblGameToEspnCompetition lines 5693/5721/5730 with the same `"0"` fallbacks.
   - Why it's an issue: A game marked played/closed whose score feed is missing or empty is converted into a synthetic 0-0 final (`"0"` literals) instead of being withheld as incomplete. Downstream, the engine treats 0-0 as a legitimate finished result: it enters history, settles bets, and feeds quarter/total models.
   - Proof: Hand-computed code path: fixture with `status:"result"`, homeScore null -> euroleagueGameIsPlayed true -> incrowdGameToEspnCompetition emits `completed:true, score:"0"`; settlement of any total over 0.5 then grades a loss against a game whose real score is unknown.
   - Damage to the engine: Fabricated 0-0 finals corrupt team history, H2H series, pace and average-score inputs, and settle real tracked picks against a score that never happened - data corruption and wrong settlement in one step.
   - Permanent fix: Require two valid positive scores before a game is treated as a finished result: in both converters, set `played = played && Number.isFinite(homeScoreN) && Number.isFinite(awayScoreN) && homeScoreN >= 0 && awayScoreN >= 0` (basketball finals cannot be scoreless), and emit `""` instead of `"0"` when the score is missing so the record stays explicitly scoreless; allow a finite standingsScore only as a real score source. Apply to incrowdGameToEspnCompetition AND kblGameToEspnCompetition. Test: a result-status fixture with null scores must come out not-completed with empty scores; a fixture with real scores must be unchanged; settle a tracked pick against the fixed converter and confirm no 0-0 final is produced.
   - Improvement after the fix: No game without a real final score can enter history or settlement; incomplete feeds surface as missing data instead of fabricated 0-0 results.



Issue 10 :
1. [Critical] [CONFIRMED BUG] NCAA verified-second-half derivation coerces null/blank period scores to 0 via `.map(Number)` and emits a "verified" half

- Location: bb-fetch.js, bbNCAADeriveVerifiedSecondHalf, line 3150: `const h1 = [...].map(Number); const h2 = [...].map(Number);` with inputs `(game, h1Scores, leagueKey, ftScore, oppFtScore, h2Scores, h2OppScores, ...)`.
   - Why it's an issue: `Number(null) === 0` and `Number("") === 0`, so a missing first-half or second-half score becomes a genuine zero instead of NaN. The function then "derives" H2 = FT - H1 from a fabricated H1 (or fabricates H2 directly), stamps the result verified, and the derived half enters period models as real data. Executed: `bbNCAADeriveVerifiedSecondHalf({overtime:false}, null, "ncaa", 78, 70, null, null, false)` returns `{"h2m":78,"h2o":70}` labelled verified-regulation-final-minus-first-half.
   - Proof: Executed (node, function extracted verbatim): the null-input case above returns a verified 78-70 half; `(78,70,40,35)` correctly returns 38/35, proving only the null-coercion path is wrong.
   - Damage to the engine: A game with unknown halves contributes a fabricated "H2 = whole game" observation to second-half projections and form series - systematically inflated period scoring that shifts h2/hq/lq edges and picks.
   - Permanent fix: Replace `.map(Number)` at 3150 with a strict converter that maps null/undefined/""/boolean to NaN: `const toNum = (v) => (v == null || typeof v === "boolean" || String(v).trim() === "") ? NaN : Number(v);` and use it for both arrays; `Number.isSafeInteger(NaN)` is false, so the function returns its not-derived-invalid-score-inputs failure as designed. Test: re-run the null-input case (must fail derivation); the (78,70,40,35) case must still return 38/35; string scores "40" must still work.
   - Improvement after the fix: Verified second-half derivations exist only when every input score is genuinely present; missing data surfaces as missing data instead of fabricated halves.



Issue 11 :
1. [High] [CONFIRMED BUG] P8 handicap calibration computes offset with the totals sign convention: |projection − line| instead of |margin + line|

- Location: index.html, script "bb-priority-8-competition-threshold-calibration", _bbP8Edge (lines 53910-53924; offending lines 53914 and 53919); feed: bbMmHandicapPick line 53704 (`p.line = hm.line; p.proj = mg.margin; p.marginProjection = mg.margin; p.edge = mg.margin + hm.line;`) and AL settlement line 48276 (`const judgedMargin = mk === "handicap" ? Number(actualValue) + (line == null ? 0 : line) : Number(actualValue);`).
   - Why it's an issue: For a handicap pick, `projection` is the MARGIN projection (line 53704 stores `p.proj = mg.margin`), and the true handicap edge is `margin + line` — the same convention the settlement uses (`judgedMargin = actual + line`, 48276) and that bbMmHandicapPick itself stores (`p.edge = mg.margin + hm.line`, 53704). But _bbP8Edge's first branch, `if (Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection - line);` (53914), is the totals convention (edge = projection − line) and takes precedence over the correct stored edge at 53915. Every tracked handicap row therefore gets offset = |margin − line| instead of |margin + line|. The margin-fallback branch has the same wrong sign: `if (market === "handicap" && Number.isFinite(line)) return Math.abs(margin - line);` (53919).
   - Proof: Executed (node): extracted _bbP8Edge verbatim (53910-53924) with a _bbP8Value stub; input the exact pick object stored by bbMmHandicapPick/ensureTrackedPickKeys `{marketKey:"handicap", projection:2.0, proj:2.0, edge:-1.5, line:-3.5, lineAtPick:-3.5}` (margin +2.0 on a −3.5 handicap → true edge −1.5, matching p.edge) → _bbP8Edge returned 5.5 instead of 1.5. With the projection/line branch suppressed, the stored-edge path returned the correct 1.5.
   - Damage to the engine: Every handicap row entering P8's offset classification carries a corrupted edge (offset = edge − base at 53950 is computed from the wrong edge), so P8's per-competition/family calibration trains on wrong data and _bbP8Resolve can raise the live handicap threshold by the wrong amount (or fail to raise it) — wrong live filtering of handicap picks across every competition P8 covers, with no error.
   - Permanent fix: in _bbP8Edge, special-case handicap to use the margin+line convention before the generic branch. Replace 53914 with `if (market === "handicap" && Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection + line);` and place after it the unchanged generic branch `if (Number.isFinite(projection) && Number.isFinite(line)) return Math.abs(projection - line);`; change 53919's `return Math.abs(margin - line);` to `return Math.abs(margin + line);`. Totals-family rows (ft/h1/team_*) keep the generic |projection − line| branch and are unaffected. Test: the pick above must return 1.5; a totals pick {projection:148, line:142.5} must still return 5.5; run bbPriority8SelfTest and confirm all checks pass with handicap fixtures graded against `margin + line`.
   - Improvement after the fix: P8's handicap offset classification matches the settlement convention (margin + line), so its calibration trains on the real pick edges and the live handicap threshold overlay raises by the calibrated amount instead of a corrupted one.



Issue 12 :
1. [High] [CONFIRMED BUG] bb_engine_accuracy_log re-appends EVERY settled pick on every refresh that changed anything, corrupting Brier/ECE calibration metrics with duplicates

- Location: index.html, no section marker; refreshTrackedPickResults accuracy-log block, line 31255 (source array) inside `if (changed || archivedChanged)` (31241); consumers at 31292-31330 (BB_CALIBRATION_METRICS) and 31320+ (BB_CALIBRATION_METRICS_BY_LEAGUE); retrain cadence consumer at 31401-31409.
   - Why it's an issue: double-counting. The block runs whenever ANY pick changed, then line 31255 `(g_trackerState.activePicks || [])` iterates ALL settled picks with proj+actualScore and pushes each into _log again — with no per-pick dedup key in the filter (31256-31263) or the push (31271-31285). Settling 1 new pick re-logs the other 99 already-settled picks too. BB_CALIBRATION_METRICS is computed from `_bEntries.slice(-100)` (31294), so the "recent 100" window is filled by N copies of the same old picks batch-appended in one refresh, and BB_CALIBRATION_METRICS_BY_LEAGUE (31320-31383) aggregates the same duplicated entries. One settled pick per refresh grows the log by the full settled population per refresh, so the window contains each historical result roughly (refreshes since its settle) times, weighted by batching, not by when the result happened.
   - Proof: Hand-computed code path: state has 50 settled picks (all with proj+actualScore), log already has 50 entries. User settles 1 new pick -> changedPicks has length 1 (pushed at 31136), changed=true -> the filter at 31255-31263 selects all 51 settled picks -> _log grows 50 -> 101 entries: the 50 old results now appear twice each, the new result once. `_bEntries.slice(-100)` = the last 100 = duplicates of old results, i.e. the new pick's contribution is 1/100 of the window instead of 1/51, and every old result is double-weighted. Expected: exactly one entry per settled result. Executed (node): confirmed the filter at 31256-31263 contains only status/score-null checks and no id/signature/settledAt dedup condition, so it returns the full settled population on every invocation.
   - Damage to the engine: the Brier score and ECE shown in the engine-health dashboard are wrong (duplicate-weighted toward whatever picks were active during burst refreshes); per-league calibration is wrong by the same mechanism; the retrain-cadence switch at 31404 (`_perf.score < 60 -> _retrainEvery = 10`) is driven by BB_ENGINE_PERFORMANCE derived from these same corrupted metrics, so learning cadence changes for the wrong reason. This is a live-path wrong-number defect on the primary calibration output.
   - Permanent fix: log only the picks that actually changed in this refresh instead of the whole settled population. Replace line 31255 `(g_trackerState.activePicks || [])` with `(changedPicks || [])` (changedPicks is populated at 31136/31207 with exactly the picks whose state changed in this run and is already passed to forceTrackerSaveNow at 31244). The existing filter (win/loss/push + scores present) still guards against pending picks pushed for non-settlement changes. Test: seed 50 settled picks and a log of 50 entries, run refreshTrackedPickResults with 1 newly settled pick, assert _log length is 51 (not 101); assert BB_CALIBRATION_METRICS.n equals the number of distinct results in the window and each pick appears at most once unless it was genuinely re-settled.
   - Improvement after the fix: each settled result enters the accuracy log exactly once at the moment it settles; Brier/ECE and per-league calibration reflect the true recent-100 results, and the retrain cadence reacts to real model performance.



Issue 13 :
1. [High] [CONTRACT VIOLATION] H2H margin series use overtime-inclusive full scores, violating the engine's own regulation-only contract

- Location: index.html, bb710H2HMargins, lines 1861-1863: `var full = bbStrictFinite(e.aFull) && bbStrictFinite(e.bFull) && Number(e.aFull) >= 0 && Number(e.bFull) >= 0; ... var a = full ? Number(e.aFull) : (bbStrictFinite(e.aFT) ? Number(e.aFT) : NaN); var b = full ? Number(e.bFull) : (bbStrictFinite(e.bFT) ? Number(e.bFT) : NaN);` then `out.push({ ts: latest[i].ts, m: a - b });`; same preference in bb710MarginSeries lines 1760-1762 `if (hasFullA && hasFullB) v = mk === "team_a" ? Number(e.aFull) : mk === "team_b" ? Number(e.bFull) : Number(e.aFull) + Number(e.bFull);`; writer of the field at line 1664 `aFull: n(A ? g.fullScoreA : g.fullScoreB), bFull: n(A ? g.fullScoreB : g.fullScoreA),`; contract at lines 10386-10387 `otPolicy: "Strip verified overtime points from every engine-side analytical score. Preserve external live clocks, displayed official scores, market lines and official settlement results."`.
   - Why it's an issue: `aFull`/`bFull` are full-game scores including overtime (`g.fullScoreA`), while `aFT`/`bFT` are the regulation scores the contract mandates for engine-side analytics. The series builders prefer the OT-inclusive values whenever present, so every overtime meeting contributes a margin inflated by OT points. These margins feed `bb710MarginQualification` (line 1928), the H2H veto inside `bb710EvaluateMargin` (line 1884), and the team_a/team_b 710 series — gate inputs, not display values.
   - Proof: Hand-computed code path: writer 1664 stores `fullScoreA` (OT-inclusive) into `e.aFull`; 1861-1863 select `e.aFull` over `e.aFT` whenever both are finite; `m: a - b` pushes the OT-inclusive margin into the qualification series. Example: regulation 100-95 with 5 points of OT for the home side gives series margin 10 instead of 5 — a +5 distortion that can flip a threshold decision at any boundary inside `bb710MarginQualification`.
   - Damage to the engine: The 710 H2H qualification/veto gate is evaluated on inflated margins for OT games, so picks pass or fail the gate on points never played under the market's regulation semantics; team_a/team_b diagnostics and threshold decisions derived from the series are biased, and the engine contradicts its own published semantics contract, making results non-reproducible against the documented model. The same full-score preference exists in bbH2HFinalFT (lines 2003-2007), so the final-margin H2H series carries the identical OT distortion.
   - Permanent fix: Prefer regulation scores and never use full scores for OT games: in bb710H2HMargins replace lines 1861-1863 with `var a = bbStrictFinite(e.aFT) ? Number(e.aFT) : ((e.ot !== true && e.overtime !== true && full) ? Number(e.aFull) : NaN); var b = bbStrictFinite(e.bFT) ? Number(e.bFT) : ((e.ot !== true && e.overtime !== true && full) ? Number(e.bFull) : NaN);` and in bb710MarginSeries (1760-1762) apply the same OT guard so `v` falls back to NaN instead of the full scores when the meeting went to overtime and regulation values are absent. Test: feed a meeting with aFT=100,bFT=95,aFull=105,bFull=100,ot=true and assert the pushed margin is 5; feed a non-OT meeting without aFT but with aFull and assert the fallback still works; run the existing `window.__h2hGateRows` fixture (line 32181, aFull:NaN) and confirm unchanged output. In bbNCAAFetchHistory set `regulationScoreVerified:true` only when `bbNCAAOvertimeStatus(game.raw, null, leagueKey) === false` AND h1+h2 reconciles to myFT with no OT absorption; otherwise emit `regulationScoreVerified:false` and exclude the row from regulation-only series.
- Location (also): index.html, bbH2HFinalFT, lines 2003-2007 - same OT-inclusive full-score preference as bb710H2HMargins/bb710MarginSeries.
- Location (also): bb-fetch.js, bbNCAAFetchHistory, lines 3665-3667 and 3710-3711: `regulationScore:g.myFT, opponentRegulationScore:g.oppFT, regulationScoreVerified:true` - NCAA schedule finals (OT-inclusive) are labelled regulationScore and flagged verified, while ESPN rows are regulation-only (stripOTFromScores) and Euro/KBL FT arrays are OT-inclusive, so the FT basis silently differs per provider.
   - Improvement after the fix: All 710 series and H2H gate decisions use regulation-only margins, matching MARKET_SEMANTICS and the simulation meta; OT meetings no longer distort qualification outcomes.



Issue 14 :
1. [High] [CONFIRMED BUG] Tuner selection filters read count/observations off string keys - selectBestConstantValue and selectBestConfig always return null

- Location: index.html, selectBestConstantValue, line 14857: `.filter(([ d]) => (d.count || 0) >= minSamples)`; and selectBestConfig, line 15380: `.filter(([ d]) => (d.observations || d.count || 0) >= TUNER_REQUIRED_SAMPLE && (d.netDelta || 0) > 0)` — Object.entries yields [key, data] pairs; both filters destructure only the KEY into `d`.
   - Why it's an issue: `d` is the candidate value's STRING key (e.g. "0.25"), so `d.count` / `d.observations` / `d.netDelta` are undefined and every entry fails the filter. Consequences: (1) selectBestConstantValue always returns null, so calibrateEngineConstants (14871, called on the settlement path at 31421) can never propose INJURY_OPPONENT_BOOST_FACTOR — the significance gate at 14946-14957 is unreachable; (2) selectBestConfig always returns null, so refreshConfigGridEvaluationState (15190, called from runRetrospectiveAnalysis at 16297) always reports NO_CHANGE ("No candidate currently improves the existing configuration") — the entire configuration-grid tuner is dead and the Configs panel shows a false NO_CHANGE status whenever candidate data exists; grid proposals (and hence window.applyGridProposalFromUI) can never be produced. The sibling maps destructure correctly `([key, d])`, proving the intended shape. Status detail: silent failure of both tuning-selection paths; one root cause, two sites — merged per self-review rule 7.5.
   - Proof: Hand-computed: scores = {"0.25": {netDelta: 40, count: 200}}; Object.entries → [["0.25", {...}]]; filter receives d="0.25"; "0.25".count === undefined → 0 >= 60 false → qualified=[] → null. Executed: node -e 'const s={"0.25":{netDelta:40,count:200,observations:200}}; console.log(Object.entries(s).filter(([d])=>(d.count||0)>=60).length)' → 0.
   - Damage to the engine: both learning loops are dead: the engine-constant never adapts from settled evidence, and the grid tuner can never surface a proposal even when candidate data shows a positive net delta; accumulated candidate scores are additionally wiped every calibration run (resetConstantCandidateScores at 14872) while never producing a proposal.
   - Permanent fix: line 14857 → `.filter(([v, d]) => ((d && d.count) || 0) >= minSamples)`; line 15380 → `.filter(([key, d]) => ((d && (d.observations || d.count)) || 0) >= TUNER_REQUIRED_SAMPLE && ((d && d.netDelta) || 0) > 0)`. Test: seed localStorage BB_CONST_CANDIDATE_INJURY_OPPONENT_BOOST_FACTOR = {"0.25":{netDelta:40,count:200}} and assert selectBestConstantValue returns {value:0.25,...}; seed BB_CANDIDATE_SCORES_nba_ft with a qualifying entry and assert selectBestConfig returns it and refreshConfigGridEvaluationState reaches PROPOSAL_READY; then run calibrateEngineConstants with ≥75 settled injury picks and assert a BB_CONST_PROPOSAL_ record appears when the significance gate passes.
   - Improvement after the fix: both the injury-boost constant and the configuration-grid tuner learn from settled results and surface proposals in the Configs panel as designed (and the per-market proposal apply path becomes reachable, so the applyTunerProposal market-scoping fix must land too).



Issue 15 :
1. [High] [CONFIRMED BUG] Trap-gate application tests BOTH teams' trap keys for team-total picks, so an opposing team's historical trap vetoes an unrelated pick

- Location: index.html, generation line 50546: `const teams = BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c];` (correctly scoped) vs application bbBrApply line 50613: `const hit = [a, c].map((t) => "Team|" + t + "|" + mk + "|" + side)...find((k) => k && traps.has(k));` (unscoped).
   - Why it's an issue: Trap keys are stored per-market with ONLY the market's own team (a `team_a` trap is `Team|<side-A team>|team_a|SIDE`). Generation scopes the candidate team, but application tests both teams, so a historical validated trap for Beta (as side A of an old game, team_a OVER) vetoes Alpha's unrelated team_a OVER pick vs Beta via `forcePickNoPlayWithNote` (line 50617). Generation and application disagree; the scoped sibling proves the unscoped path is the defect.
   - Proof: Hand-computed: pick `team_a` OVER for Alpha vs Beta; stored trap `Team|beta|team_a|OVER` from a Beta-as-side-A game; the `find` at 50613 matches on the second key and blocks the pick.
   - Damage to the engine: Live picks are flipped to NO PLAY by traps that never involved the picked team - suppressed picks, distorted pick volume and a veto layer that punishes the wrong fixture.
   - Permanent fix: In bbBrApply use the identical scoping as generation: `const teams = BB_AL_TEAM_MARKETS.has(mk) ? [mk.endsWith("team_b") ? c : a] : [a, c]; const hit = teams.map((t) => "Team|" + t + "|" + mk + "|" + side).find((k) => k && traps.has(k));`. Test: seed a `Team|beta|team_a|OVER` trap and assert an Alpha-vs-Beta team_a pick is NOT blocked while a genuine `Team|alpha|team_a|OVER` trap still blocks it.
   - Improvement after the fix: The trap veto applies only to the team actually involved in the pick, matching the generation contract.



Issue 16 :
1. [High] [CONFIRMED BUG] Learner backup import accepts a truncated JSON file as a complete import

- Location: index.html, bbALImportFile stream parser, lines 49704-49729: the only loop exit is `while (pos < size && !done)`; `done` is set exclusively by a depth-0 `]` (line 49720). At EOF the function returns without checking `done`, `depth`, `inStr` or leftover `partial`; the "Import done ..." alert (49773) fires unconditionally. A file whose header never contains `"batches":[` also exits silently.
   - Why it's an issue: A file truncated mid-array imports its complete prefix and reports success - "Import done: 0 new runs" or a partial ledger presented as a full restore. A garbage file with no batches header yields the same success alert.
   - Proof: Hand-computed: cut a valid backup at 50% mid-array; parsing ends at EOF with `done === false`; no error path exists, so the prefix is merged and the success alert fires.
   - Damage to the engine: A silent partial restore feeds calibration and training with an incomplete ledger, and the user has no way to know the import failed.
   - Permanent fix: After the loop add `if (!done || depth !== 0 || inStr || partial !== "") throw new Error("Learner backup is truncated or incomplete.");` and treat a stream that never reached the batches header (`phase !== 1`) as the same error. Test: import a 50%-truncated backup and assert a thrown error with no merge; import a valid backup and assert unchanged success; import a file without a batches header and assert the same error.
   - Improvement after the fix: Only structurally complete backups are accepted, so partial restores can no longer silently degrade the training ledger.



Issue 17 :
1. [High] [CONFIRMED BUG] H1/Q1 recent-form components carry full-game scored/allowed values, so period team-total gates and projections compare full-game scores against period lines

- Location: index.html, line 1444: `.map(r => ({...,value:value(r,side),marketOwn:r.myFT,marketOpp:r.oppFT}))` - `marketOwn/marketOpp` are ALWAYS full-game values for every market key including h1/q1; consumed at lines 1517-1521 (`bb710BuildRecentFormComponents`: `scored: Number(r.marketOwn), allowed: Number(r.marketOpp), metric: Number(r.value)`).
   - Why it's an issue: For h1_team_a/q1_team_a the recent-form machinery compares FULL-GAME scores against a PERIOD line. Downstream damage at two live consumers: (a) `bb710EvaluateRecentForm` (1578-1596) runs `summarize("TEAM_A_OFFENCE", data.A.scored, line)` on full-game values; (b) `apRICollectCandidate` (45884-45892) computes `recentProjection = (aSc + bAl)/2` from those series - a Q1 team-total "recent projection" becomes ~95 (full-game mean) instead of ~24.5.
   - Proof: Hand-computed: full-game scored mean 100, allowed mean 90 -> Q1 team-total projection (100+90)/2 = 95, versus the correct period mean ~24.5 - skewed by the full/period ratio; the gate at `summarize(...)` then tests the wrong distribution against the period line.
   - Damage to the engine: Period team-total picks are gated, vetoed and projected from systematically inflated values in a live path; Reverse-Intelligence candidates inherit the same inflated projections.
   - Permanent fix: Make the mapper period-aware: for period markets populate `marketOwn/marketOpp` from the matching period fields (h1/oh1, qN/oppQN - the same fields `value()` already reads at 1438-1441), covering the `qN_team_[ab]` alias forms via the existing `tq` normalization; full-game markets keep r.myFT/r.oppFT. Test: feed a record set with h1 values and assert `bb710BuildRecentFormComponents("h1_team_a", ...)` yields period-scale scored/allowed and the Q1 projection falls to ~24-25; assert full-game markets are unchanged.
   - Improvement after the fix: Period team-total gating, vetoing and projections use period-scale scoring, so lines are evaluated against the right distribution.



Issue 18 :
1. [High] [DESIGN FLAW] Validated learner shares team and matchup residual corrections across competitions with identical team names

- Location: index.html, bbALTeamKeys lines 48791-48793: `return [bbALNormalizeName(sample.teamAName), bbALNormalizeName(sample.teamBName)];` - name-only, no competition scope; training aggregates by bare name (teamAgg 48827-48828) and stores `model.teamEffects[name]` (48839); bbALPairKey (48794-48800) reuses the same unscoped keys; the training-row mapper bbALFitBiasWithValidation (48875-48885) copies `league` but DROPS `competitionId` (zero hits for competitionId in the 48700-49050 block) although the snapshot captures it at 47304.
   - Why it's an issue: Two different teams with the same normalized name in different competitions share one residual effect. The live correction path (48997-49010) applies the name-only delta to `p.proj` and `p.edge`, so a cross-competition residual directly changes projections and edges. `leagueBiases` exists but does not scope teamEffects.
   - Proof: Hand-computed: "Lions" in COMP-A accumulates a +3 team effect; "Lions" in COMP-B gets proj 100 -> 106.333 and edge 5 -> 11.333 from COMP-A's residual.
   - Damage to the engine: Every competition with name-colliding teams receives another competition's residual corrections - wrong projections and edges in the live path, and the effects compound as more cross-competition records accumulate under one key.
   - Permanent fix: Scope every team/matchup key by competition: carry `competitionId` into the training rows and live samples, build keys as `competitionId + "|" + normalized name` (falling back to league scope when competitionId is absent), and invalidate legacy unscoped models on load. Re-tune or keep the min-sample shrinkage so a LOW-sample competition still receives the global/league correction. Test: two competitions with identically-named teams; assert a residual learned in COMP-A does not move COMP-B projections, and that a low-sample competition still receives the global bias fallback.
   - Improvement after the fix: Residual corrections apply only within the competition they were learned in; name collisions stop leaking adjustments across competitions.



Issue 19 :
1. [High] [SILENT FAILURE] Learner hydration treats metadata/cursor read errors as success and overwrites calibration metadata with defaults

- Location: index.html, learner hydration, lines 47524-47567: `mr.onerror = function () { metaDone = true; done(); };` and `br.onerror = function () { batchesDone = true; done(); };` - error flags are indistinguishable from success; `done()` then assigns `g_bbAL.batches` (possibly partial), sets `dbStatus = "IndexedDB persistent"` and calls `bbALSaveMeta()`, which writes CURRENT (default) metadata over stored metadata when the meta read failed; the init promise resolves true.
   - Why it's an issue: A cursor failing mid-iteration yields a partial ledger used for training; a metadata read failure overwrites stored calibration metadata with defaults; both are reported as a healthy persistent store.
   - Proof: Hand-computed: meta store open succeeds, read request errors -> `metaDone = true` -> `done()` -> `bbALSaveMeta()` persists default meta and status reports "IndexedDB persistent" with no warning.
   - Damage to the engine: Training proceeds on a silently truncated ledger and stored calibration metadata is destroyed; the corruption is untraceable because the store reports success.
   - Permanent fix: Track a separate `readFailed` flag set in both onerror handlers; when set, preserve the existing in-memory state, skip `bbALSaveMeta()`, set dbStatus to a degraded message and resolve false with a warning (per-batch durable mirroring via `mirrorBatch` still allows partial recovery through syncLedger). Test: force a meta read error; assert init resolves false, stored metadata is unchanged, and dbStatus reports the read failure; a clean read must behave exactly as before.
   - Improvement after the fix: Read failures are surfaced as failures; stored metadata and the training ledger survive degraded reads.



Issue 20 :
1. [High] [CONFIRMED BUG] OMEGA coreCanary references compOf outside its lexical scope, so every scoped-canary backtest job aborts and can never complete

- Location: index.html, runCoreLab declares `const compOf` at line 51428 inside its own scope; coreCanary (lines 51493-51507) is a SIBLING function in the same OMEGA closure and evaluates `compOf(b) === _scopeComp` (51497) when a canary is active (51495 `const c = S.core.canary; if (!c) return;`) and a scope league is set.
   - Why it's an issue: `compOf` is not in coreCanary's lexical scope; the ReferenceError propagates because coreCanary has no try/catch. runJob calls `watchdog(rows); coreCanary(); tunerAutopilot();` inside its try (51769), so the throw jumps to the catch at 51771: `S.job = { running: false, error: ... }`, skipping `S.lab.lastSig = sig`, completion bookkeeping, `setTimeout(catchUpSettle, 1500)` and tunerAutopilot. The `S.core.canary = null` reset at 51507 is never reached, so every subsequent tick/job re-throws while a matching row exists.
   - Proof: Hand-computed: canary active + scope league set + any row passing the earlier predicates -> evaluation of an undeclared identifier -> ReferenceError -> job marked failed; canary object remains set -> permanent failure loop.
   - Damage to the engine: A backtest job that promotes a config with a scoped canary can never complete; the OMEGA backtesting/tuning pipeline is dead in that state with only a generic error.
   - Permanent fix: Hoist the competition extractor to the shared OMEGA closure scope and use it in both runCoreLab and coreCanary (same expression, no behaviour change in either function). Test: activate a scoped canary with matching rows; assert coreCanary evaluates without throwing, the job completes, `S.core.canary` is reset, and tunerAutopilot runs.
   - Improvement after the fix: Scoped canaries validate instead of crashing the whole backtest job.



Issue 21 :
1. [High] [INCORRECT FORMULA] Unrounded handicap-margin simulation samples erase integer-line push probability

- Location: index.html, bbUnifiedSimMarginSummary lines 4635-4637: `var vals=(Array.isArray(margins)?margins:[]).map(function(x){return Number(x)+Number(line);}); return bbUnifiedSimSummary(vals,0);` with bbUnifiedSimSummary (4605-4613) counting a push ONLY on exact equality (`else pu++`); samples are continuous (line 4867: `samples.handicap_margin.push((...)+bbUnifiedSimNormal(rng)*handicapP.sd)`).
   - Why it's an issue: A continuous normal draw lands on an exact integer with probability ~0, so whole-number handicap lines get push = 0 even though basketball margins are integer-valued and settlement grades PUSH at `Math.abs(judgedMargin) < 1e-9` (bbALScoreResult 48274-48279). Inconsistency confirmed inside the engine: bbUnifiedCalibrateForecastErrorSamples (4622-4624) DOES `x=Math.round(x)` - but only when a verified forecast-error ledger exists, so push mass appears and disappears depending on whether a calibration record qualifies.
   - Proof: Executed (production functions extracted verbatim): 6,000 margin samples (mean 3, sd 10.5, continuous normal) through the actual bbUnifiedSimMarginSummary -> push = 0, decisiveN = 6000; the same samples with pre-rounding -> push = 0.0373, decisiveN = 5776. Half-point line -3.5 -> push stays 0 in both.
   - Damage to the engine: Integer-line handicap picks get a false zero push probability, overstating decisiveN and conditional win probability; push probability feeds EV, parlay leg valuation and stake sizing, so bets that should refund are graded win/loss in the model.
   - Permanent fix: Round ONLY inside bbUnifiedSimMarginSummary: `bbStrictFinite(x) ? Math.round(Number(x)) + Number(line) : NaN` - never in the shared bbUnifiedSimSummary and never for total markets (team/ft totals are integer-rounded elsewhere in the builder); keep half-point lines push-free; raw handicap_margin samples stay continuous for other consumers. Test: re-run the 6,000-sample harness with a whole-number line and assert push > 0 and decisiveN < 6000; a -3.5 line must still yield push = 0; totals summaries unchanged.
   - Improvement after the fix: Push probability for integer lines reflects the true point mass at the line; EV, stakes and calibration stop overstating decisive outcomes.



Issue 22 :
1. [High] [CONFIRMED BUG] Competition-scoped H2H series converts missing FT/H1 scores and quarters into valid zero observations

- Location: index.html, lines 37287-37320: `const _scoreAForH2 = Number(g.scoreA), _scoreBForH2 = Number(g.scoreB); const _h1AForH2 = Number(g.h1A), _h1BForH2 = Number(g.h1B); const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(Number) : [];` coerce FIRST; the later gate validates the CONVERTED value (`const _okA = bbStrictFinite(vA) && vA >= 0;`), so `Number(null)=0` passes as a real zero-scoring game. FT and H1 branches read the RAW fields (valueA = g.scoreA / g.h1A), so fabricated zeros flow straight into rawA/rawB; H2 is protected only by the four-quarter sum reconciliation, which a missing Q3 can pass when the remaining quarters happen to sum to the FT score.
   - Why it's an issue: Missing scores become legitimate 0-point observations inside the competition-verified H2H series; `__bbH2HScopeVerified` (selectAutoH2HWindow 31812) verifies competition scope, not score completeness - the two flags are conflated. Live consumers at 36468 (FT), 36781/36840-36849 (H1) and 37534-37547 (H2) blend these arrays into projections with a positive H2H weight.
   - Proof: Hand-computed: rows A:[null,null,null] vs B:[90,90,90] with competitionVerified:true -> fabricated A zeros produce a projected 50 -> 48.264 shift instead of the rows being excluded.
   - Damage to the engine: A single team with missing-score H2H rows is modelled as a heavy under-scorer; H2H-weighted projections, edges and picks shift toward fabricated zeros in a normal path.
   - Permanent fix: Validate each raw value with bbStrictFinite BEFORE conversion: gate on `bbStrictFinite(g.scoreA) && Number(g.scoreA) >= 0` etc., and build the qA/qB maps through strict-finite-to-NaN (`v == null || !bbStrictFinite(v) ? NaN : Number(v)`), validating raw values not converted ones; bbStrictFinite (588-593) accepts numeric strings and rejects booleans/null, so genuine zeros and "90" stay valid. Test: rows with null scores must be excluded from all three series while rows with real 0 values or numeric strings remain; re-run the projection case above and assert the fabricated shift disappears.
   - Improvement after the fix: Competition-scoped H2H series contain only genuinely recorded scores; missing data is excluded instead of simulated as zeros.



Issue 23 :
1. [High] [INCORRECT FORMULA] Edge Lab Kelly sizing compares unconditional win probability with a push-excluded grade rate, understating stakes on integer lines

- Location: index.html, estimate lines 53369-53370 use `model = num(p.winProbability)` (the unconditional outcome mass), while gradeRates->tally builds `t.dec = t.w + t.l` (52709), a push-EXCLUDED denominator, and kellyStake (53379-53382) computes `f = (b * e.p - (1 - e.p)) / b` treating e.p as decisive-conditional. The engine already stores the correct quantity: `p.decisiveWinProbability = bbConditionalWinProbability(p.winProbability, p.pushProbability)` (40643, persisted 38141-38143); the module even uses bbConditionalWinProbability in its own strength() helper (43172) but not here.
   - Why it's an issue: The Kelly formula needs the decisive-conditional win probability; feeding the unconditional value (which includes push mass) understates p by exactly the push mass, and the model-vs-grade comparison mixes two incompatible denominators.
   - Proof: Executed (production functions extracted): pick winProbability=0.50, pushProbability=0.10, odds 2.00, grade B with 18W/12L decisive history -> estimate returned p=0.50 (comparing 0.50 unconditional against pg=0.5619 decisive), kellyStake returned f=0, stake 0. Correct conditional p=0.5556 -> f=0.1111, stake 111.11 (before caps).
   - Damage to the engine: Kelly fractions are systematically understated on integer lines and can zero out a positive-edge bet entirely; the grade-comparison leg of the estimate is likewise biased.
   - Permanent fix: In estimate prefer the stored decisive probability: `model = num(p.decisiveWinProbability) != null ? num(p.decisiveWinProbability) : (num(p.winProbability) != null && num(p.pushProbability) != null && num(p.pushProbability) < 1 ? num(p.winProbability)/(1-num(p.pushProbability)) : num(p.winProbability));` keep the min(model, grade) rule and the decisive kellyStake unchanged. Test: the 0.50/0.10/2.00 case must yield p=0.5556 and f=0.1111; a pick with zero push must be unchanged; push=1 must fall back safely.
   - Improvement after the fix: Edge Lab stake sizing uses the decisive-conditional probability the rest of the engine already computes and persists.



Issue 24 :
1. [High] [CONFIRMED BUG] Manual settlement validation is bypassed twice: arbitrary scores accepted whenever status is Push, and the full re-settle handler never calls the shared validator

- Location: index.html, bbValidateManualSettlementScore, lines 29648-29652: `if (!["win","loss"].includes(finalStatus)) return { ok: true };` - every non-win/loss status (including "push") is accepted before the score is parsed, the market identified, or the derived result compared to the line. Second site: the ordinary path calls the shared validator at 29705-29707, but the full re-settle handler settleTrackedPickManualFull (29712-29805) NEVER calls it (grep: the only call site is 29707); its bespoke check at 29763 (`_scoreStr.match(/(-?\d+(?:\.?\d+)?)\s*[-:]\s*(-?\d+(?:\.?\d+)?)/)`) runs only for numeric scorelines - for a HOME/AWAY alias the match is null, `actualForMarket` returns NaN for winner markets by design (15629), and the typed result is committed unvalidated, while the shared validator (29663-29669) rejects exactly that (`implied !== finalStatus`).
   - Why it's an issue: Two bypasses of the same guard: (1) a user can store Push on a 110-100 FT game with an Over 200 line (actual WIN) because push statuses skip all validation; (2) a contradictory HOME/AWAY result on the re-settle path is committed without the winner-alias check.
   - Proof: Hand-computed code paths: status "push" + score 110-100 + Over 200 -> validator returns ok before any comparison; full re-settle with status "loss" and score "HOME" on a home-side winner pick -> `_hm` null, actualForMarket NaN, commit proceeds - while the same input through the ordinary path is rejected.
   - Damage to the engine: Corrupt W/L/P counts, ROI and calibration labels in the tracker ledger; the two entry points disagree, so "correcting" a settlement can inject results the validator exists to block.
   - Permanent fix: In bbValidateManualSettlementScore validate all three statuses against score+line (push requires the derived result to equal the line; reject when `actualForMarket()` cannot derive a result instead of defaulting to ok), and in settleTrackedPickManualFull insert the same shared-validator call mirroring 29707 after finalStatus is parsed and before applyManualSettlementToTrackedPick. Test: push + contradictory score must be rejected; full re-settle with score "HOME" on a winner pick must be rejected; legitimate numeric settlements on both paths unchanged.
   - Improvement after the fix: Every manual settlement entry point enforces the same score/status consistency contract.



Issue 25 :
1. [High] [DATA INTEGRITY RISK] Stage-10 canonical history filters only by event-start time and fails open when the cutoff is unresolvable - intraday settlement leak

- Location: index.html, line 55475: `const date=first.date || first.timestamp || first.startTime || null; const dateMs=msOf(date); if(!Number.isFinite(dateMs)||dateMs<=0)return;` - chronology is event start ONLY; the candidate record (55522-55530: `overtime:merged.overtime===true, timestamp:dateMs`) carries no settledAt field. Line 55533-55535: `const eligible=Number.isFinite(cutoff)?candidates.filter(r=>r.timestamp<cutoff):candidates;` - fail-open when the cutoff is unresolvable.
   - Why it's an issue: A game STARTING before the cutoff but FINISHING after it is admitted with its final score. In basketball that window is ~2-2.5 h (same-day games), so a historical prediction with an intraday cutoff leaks results of games still live at cutoff time; with no resolvable cutoff ALL completed records are admitted regardless of time.
   - Proof: Hand-computed: cutoff 19:00; a game that tipped at 17:00 and finished at 19:30 has timestamp 17:00 < cutoff -> admitted with its final score although the result did not exist at 19:00.
   - Damage to the engine: Stage-10 canonical history leaks same-day settlements into historical predictions, biasing replay/verification evidence that calibrates live behaviour.
   - Permanent fix: Add `settledAtMs: dateMs + leagueGameAvailabilityMs` (event start + regulation duration + buffer, e.g. +3 h) to the canonicalized row and filter `r.settledAtMs < cutoff`; fail CLOSED (empty sample recorded as an integrity failure) when the cutoff is unresolvable. Do NOT require provider `resultAvailableAt/settledAt/completedAt` fields - the stage-10 source rows do not carry them, so that gate would discard nearly all records. Test: a game starting before the cutoff and finishing after must be excluded; a game fully before the cutoff must be included; an unresolvable cutoff must produce an empty, flagged sample.
   - Improvement after the fix: Canonical history contains only results available before each prediction's cutoff, and a missing cutoff can no longer silently admit everything.



Issue 26 :
1. [High] [CONFIRMED BUG] As-of replay cutoff fails open in three catch blocks, and three H2H builders apply no cutoff at all

- Location: bb-fetch.js, line 1965-1968: `const cut = filterEventsAsOf(uniqueAll, _schedAsOf); unique = cut;` inside try -> `catch (_eAsOfSched) {}` - if filterEventsAsOf (index.html:35280) throws, `unique` keeps the UNFILTERED list (the assignment never completes). Same pattern `catch (_eAsOfH2H) {}` at 2692 and `catch (_eAsOf) {}` at 5978; grep for asOf across bb-fetch.js shows exactly these three sites, so the EuroLeague/KBL/Sportradar H2H builders genuinely apply NO cutoff.
   - Why it's an issue: The replay/as-of contract (history must not contain post-cutoff results) is silently dropped on an internal error, and three providers never apply it at all - leaked future results enter schedule and H2H data during replay verification.
   - Proof: Hand-computed: filterEventsAsOf throws -> the catch swallows -> `unique` still holds the unfiltered array -> downstream H2H/form built with post-cutoff games included.
   - Damage to the engine: Replay-mode verification (the engine's own self-audit path) can be validated against data that did not exist at the cutoff, producing misleading calibration evidence; live mode is unaffected (no asOf set).
   - Permanent fix: Fail closed in all three catches: `} catch (_eAsOfSched) { unique = []; }` (and the same for _eAsOfH2H/_eAsOf) - withholding history on internal error is the safe side; and apply the same as-of filter the schedule/H2H cores use inside the three H2H builders, guarded on `typeof resolvePredictionAsOf === "function"`. Test: stub filterEventsAsOf to throw and assert the filtered list is empty (not unfiltered); run an H2H build with an asOf cutoff set and assert post-cutoff games are excluded.
   - Improvement after the fix: The as-of contract holds for every provider path and cannot be silently bypassed by an internal error.



Issue 27 :
1. [High] [CONFIRMED BUG] Tracker v3 chunk download caches a server-omitted chunk as an empty pick list with the current manifest revision - picks vanish until the next server revision

- Location: bb-fetch.js, bbTk3FetchChunks lines 536-546: line 543 `b.forEach((id) => { got[id] = Array.isArray(data.chunks[id]) ? data.chunks[id] : []; });` converts an omitted/null/non-array chunk into `[]`; bbTk3FetchServerState line 568 then writes `cache.chunks[id] = { rev: manifest.chunks[id].rev, picks: got[id] }` - the rev MATCHES the manifest, so the `need` filter (556: `!cache.chunks[id] || cache.chunks[id].rev !== manifest.chunks[id].rev`) never refetches it.
   - Why it's an issue: A transient partial chunk response permanently removes those picks from the merged tracker state until the server bumps the revision - silent, durable pick loss on the client.
   - Proof: Hand-computed: server response omits chunk id "c7" -> got["c7"] = [] -> cache entry {rev: current, picks: []} -> the need check sees a matching rev and never requests c7 again; merged tracker state loses every pick in c7.
   - Damage to the engine: Users' tracked picks (and their settlements/learning records) disappear from the tracker after one partial response; hydration merges the emptied state and can push it back to the server.
   - Permanent fix: Throw when any requested id is missing from `data.chunks`: inside the forEach, `if (!Array.isArray(data.chunks[id])) throw new Error("tracker chunk missing: " + id);` - callers already handle failure (PushDelta marks rev -1; FetchServerState propagates and keeps the previous cache). Test: stub a response omitting one requested chunk and assert bbTk3FetchServerState fails while the previous cache survives; a complete response must behave as before.
   - Improvement after the fix: Partial responses can no longer poison the chunk cache or erase tracked picks.



Issue 28 :
1. [High] [SILENT FAILURE] NCAA season bundle caches 20 minutes even when member requests failed, and errors[] is never inspected

- Location: bb-fetch.js, bbNCAALoadBundle lines 3362-3399: per-request failures are pushed to `errors[]` (3388-3390); only `!total && options.allowEmpty !== true` throws (3394); the cache write at 3398 happens regardless of errors; consumers (bbNCAAMatchDivision 3400+, bbNCAAFetchHistory) never read bundle.errors.
   - Why it's an issue: A 429 on 2 of 3 season requests yields a "good" bundle for 20 minutes built from one season - partial data presented as complete, and the failure record is written but never read.
   - Proof: Hand-computed: seasons [2024, 2023, 2022]; 2023 and 2022 requests fail -> errors has 2 entries, total = 2024's games -> cache write proceeds -> every consumer for the next 20 min sees a one-season bundle with no integrity marker.
   - Damage to the engine: NCAA history, division matching and H2H pools are silently built from a fraction of the intended seasons after transient failures; the missing data is undetectable downstream.
   - Permanent fix: Mark the bundle `partial: errors.length > 0`, skip the cache write when errors.length > 0, and have bbNCAAFetchHistory treat `bundle.partial` as a completeness failure in its inputIntegrity accounting. Test: stub one of three season requests to fail; assert no cache write, `partial === true`, and the history path reports degraded input; an all-success bundle must cache as before.
   - Improvement after the fix: Partial NCAA bundles are never cached as complete and downstream consumers know when the bundle is incomplete.



Issue 29 :
1. [High] [CONFIRMED BUG] Sporty-sourced EuroLeague fixtures can never pass the feed-scope verification they are graded against

- Location: bb-fetch.js, bbLoadEuroFixturesFromSporty line 7780 writes only `option.dataset.incrowdFeedCompetitionCode = wantedCode;` - that key is read by NOTHING (0 grep hits anywhere). bbEuroBuildTargetFixtureMeta (5229-5255) builds its probe from `ds.feedProvider / ds.feedCompetitionCode / ds.feedSeasonCode` (5243), which are never written for Sporty options -> bbH2HVerifyIncrowdEuroFeedScope always receives empty strings -> feedScopeVerified false for every Sporty-sourced Euro fixture. Also homeId/awayId are hard-set "" (7774) and the call site passes sourceOptions [] (7850), so source matching (7779-7790) can never fill them.
   - Why it's an issue: The verifier's contract keys are simply never produced by this writer, so every Sporty-sourced Euro fixture fails feed-scope verification for a data-plumbing reason, not a data reason; the written key is dead.
   - Proof: Hand-computed: fixture option from bbLoadEuroFixturesFromSporty -> dataset lacks feedProvider/feedCompetitionCode/feedSeasonCode -> bbEuroBuildTargetFixtureMeta probes "" -> verification false; `incrowdFeedCompetitionCode` has zero readers.
   - Damage to the engine: EuroLeague H2H evidence is downgraded or withheld for all Sporty-sourced fixtures; picks carry an unverified-scope status they do not deserve, distorting pick quality and volume.
   - Permanent fix: Also write `option.dataset.feedProvider = "incrowd-euro"; option.dataset.feedCompetitionCode = wantedCode; option.dataset.feedSeasonCode = getEuroleagueSeasonCodes(league).primary;` and populate homeId/awayId from the matched source event where available. Test: load Euro fixtures from the Sporty path and assert bbEuroBuildTargetFixtureMeta resolves the scope keys and bbH2HVerifyIncrowdEuroFeedScope returns true for a correctly-scoped fixture.
   - Improvement after the fix: Sporty-sourced EuroLeague fixtures carry the same verifiable feed-scope metadata as native ones.



Issue 30 :
1. [High] [CONFIRMED BUG] NCAA history emits total points as paintScored/paintAllowed

- Location: bb-fetch.js, line 3720: `paintScored:scored, paintAllowed:allowed` inside bbNCAAFetchHistory, where scored/allowed are the FULL-TIME points arrays (3663: `scored = selected.map(g => g.myFT)`). The ESPN path defines these keys as real paint points from the boxscore matchup (2380: `if (Number.isFinite(game.matchup.paintScored)) paintScoredArr.push(...)` -> 2503).
   - Why it's an issue: The same schema key carries two incompatible meanings: ~75-80 total points per game for NCAA rows versus ~30-34 real paint points for ESPN rows. Any consumer reading paintScored/paintAllowed receives total points for NCAA data.
   - Proof: Hand-computed: NCAA scored array = myFT values (e.g. 78, 81, 74); a consumer expecting paint points reads 78 as "paint points scored" - 2.4x the plausible ~32.
   - Damage to the engine: Paint-based analytics built from NCAA data are wildly wrong (mislabelled data in a live schema), and any cross-provider aggregation mixes incompatible definitions.
   - Permanent fix: Clear the keys in the unlocked fetchNcaaSchedule wrapper right after the history resolves - `r.paintScored = []; r.paintAllowed = [];` - matching the EuroLeague/KBL siblings which emit [] for these keys (lock-respecting: no locked line is edited). Test: run a NCAA history fetch and assert paintScored/paintAllowed are empty arrays while ESPN rows still carry real paint values.
   - Improvement after the fix: The paintScored/paintAllowed schema has one meaning everywhere; no consumer can ingest total points as paint points.



Issue 31 :
1. [High] [CONFIRMED BUG] Tracked picks table permanently hides handicap and Winner & Total picks - isRetainedMarketKey omits both markets

- Location: index.html, isRetainedMarketKey, lines 27727-27729: `return new Set(["ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4"]).has(String(marketKey || "").toLowerCase());`; applied to both render sources in renderTrackedPicks at 27744-27748 (`.filter((p) => isRetainedMarketKey(p?.marketKey))` over activePicks and over archivedPicks); the engine's market allow-list, getAllowedMarketsForLeague lines 38283-38292, builds its sets as `new Set(["ft", "team_a", "team_b", "handicap", "w_ou"])` (plus period markets) for NCAA and every other league; tracked picks for those markets are created in buildResultRows via buildTrackedPickPayload (38345-38352), payload `line: trackedLine` at 38102-38103.
   - Why it's an issue: The engine creates and stores tracked picks for the handicap and w_ou (Winner & Total) markets - getAllowedMarketsForLeague includes both, so buildResultRows converts those rows into tracker payloads with marketKey "handicap"/"w_ou" and they persist in AppState.tracker.state.activePicks/archivedPicks. But every render path in renderTrackedPicks filters those arrays through isRetainedMarketKey, whose set does not contain "handicap" or "w_ou". The two sibling allow-lists disagree, and the stricter one silently discards the records at display time: the picks exist in storage and are processed by the settlement and learning sweeps, but they can never appear in the tracked-picks table.
   - Proof: Hand-computed code path: run a fixture with a SportyBet handicap line -> bbMmHandicapPick (53698) returns a pick with marketKey "handicap" -> getAllowedMarketsForLeague(league).has("handicap") is true (38286) -> buildTrackedPickPayload stores it -> open the tracked-picks table -> renderTrackedPicks filters activePicks with isRetainedMarketKey -> `new Set([...]).has("handicap")` is false -> the pick never reaches displayPicks and no row renders. Identical path for w_ou. UNPROVEN in-browser only for the visual confirmation; the set membership test is deterministic from the quoted code.
   - Damage to the engine: Every handicap and Winner & Total pick saved by the tracker is invisible in the tracked-picks table: pending handicap picks cannot be seen or manually settled (the W/L/P settle buttons live in that table's rows), the table falsely reports the picks as not saved while settlement still grades them, and the summary/analytics built from the same render path undercount these markets.
   - Permanent fix: Add the two missing margin markets to the retained set - line 27728 becomes `return new Set(["ft", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q1_team_a", "q1_team_b", "q2", "q3", "q4", "handicap", "w_ou"]).has(String(marketKey || "").toLowerCase());`. ("winner" is intentionally not added: getAllowedMarketsForLeague never includes it, so no winner picks are ever created.) Once visible, the Line column (27928, formatPickLine at 25212-25232) shows the stored line for these picks because bbResolveMarketLineForDisplay (38301-38318) already accepts negative handicap lines (`n > 0 || mk === "handicap"` at 38315). Test: track a fixture that produces a handicap pick and a w_ou pick, open the tracked-picks table, assert both rows render with their line values, and assert the tracker summary counts include them.
   - Improvement after the fix: Handicap and Winner & Total picks appear in the tracker like every other market, can be reviewed and manually settled, and are counted in the tracker summary and analytics.
Issue 32 :
1. [High] [CONFIRMED BUG] Handicap pick text is generated without the line - the output table, tracker and GOD'S EYE show only the team name instead of "Boston Celtics +14.5"

- Location: index.html, bbMmHandicapPick line 53710: `p.pick = side === "home" ? "TEAM A" : "TEAM B"; p.side = side;` - built bare although the graded line is already known one line up (`p.line = hm.line; ... p.edge = mg.margin + hm.line;` at 53707); display chain: formatMarginPickForDisplay lines 29383-29384 (`if (upper.startsWith("TEAM A")) return text.replace(/^TEAM A/i, homeTeamName || "Team A");`) swaps in the team name but has no line to append for this market; formatTotalsPickWithLine line 29391 `var supported = /^(ft|h1|h2|q[1-4]|hq|lq|team_a|team_b|h1_team_[ab]|q1_team_[ab])$/;` excludes "handicap", so the one formatter whose job is appending the line is a no-op for this market; render sites: output table Pick cell built at 38405-38413 and written at 38507 `predSpan.textContent = displayPickText;`, tracked-picks table Pick cell 27929, GOD'S EYE row 29081. The sibling generator bbALBuildPickForEdge lines 48953-48956 builds the same market WITH the signed line (`return edge >= 0 ? "TEAM A " + (line > 0 ? "+" : "") + line : "TEAM B " + (line > 0 ? "-" : "+") + Math.abs(line);`), proving the main generator's bare text is the defective side.
   - Why it's an issue: For the handicap market the engine grades the pick against the bookmaker line (p.edge = mg.margin + hm.line), but the pick text never carries that line: the main generator emits bare "TEAM A"/"TEAM B", the display formatter replaces the prefix with the team name and drops nothing else (there is nothing else), and the line-appending formatter does not support the market. Every displayed handicap pick therefore reads "Boston Celtics" while the line that defines the bet exists only in the separate Line column of one table - and in the output table, whose columns are Pick | Projection | Edge | Model Grade | Prediction, the line is displayed nowhere at all. Totals picks read "Over 220.5"; handicap picks read a bare team name. The two pick-text generators for the same market also disagree ("TEAM A" vs "TEAM A +4.5").
   - Proof: Hand-computed: hm.line = +14.5, margin edge selects HOME -> p.pick = "TEAM A" (53710); formatMarginPickForDisplay("TEAM A", "handicap", "Boston Celtics", "LA Lakers", 14.5) -> text.replace(/^TEAM A/i, "Boston Celtics") -> "Boston Celtics" (no suffix exists to keep); formatTotalsPickWithLine("Boston Celtics", "handicap", 14.5) -> supported.test("handicap") is false -> returns "Boston Celtics" unchanged; output table Pick cell shows "Boston Celtics". UNPROVEN in-browser only for the on-screen rendering; the string transformations are deterministic from the quoted code.
   - Damage to the engine: The line defines the stake: "Boston Celtics +14.5" and "Boston Celtics -14.5" are opposite bets, and the engine displays both as "Boston Celtics". A user reading the output table or the tracked-picks Pick column cannot know which handicap was taken, cannot verify the graded line against the bookmaker's offer, and stored tracked picks keep the line only in a numeric field the Pick column never surfaces; a pick exported, screenshotted or settled from the displayed text alone is ambiguous.
   - Permanent fix: Build the pick text with the signed line in bbMmHandicapPick and let the existing display chain carry it - line 53710 becomes `p.pick = (side === "home" ? "TEAM A" : "TEAM B") + " " + (side === "home" ? (hm.line > 0 ? "+" : "") + hm.line : (hm.line > 0 ? "-" : "+") + Math.abs(hm.line)); p.side = side;` - Team A carries hm.line as-is, Team B carries the negated line, exactly the convention bbALBuildPickForEdge already uses. formatMarginPickForDisplay then yields "Boston Celtics +14.5" / "LA Lakers -14.5" at every render site with no other change. All side/line consumers already tolerate a trailing signed number: getPickSideFromText (29353-29363) and bbALInferSide (47871-47889) match prefixes, bb710EvaluateMargin line 1873 matches `/^TEAM A\b/`, the manual-settlement name parser at 30794 strips a trailing signed number, and settlement reads p.line (1874), not the text. Test: run a fixture with hm.line = +14.5 and a HOME-side margin pick, assert the output Pick cell reads "Boston Celtics +14.5"; force an AWAY-side pick and assert it reads the away team name with the negated line; settle it manually and assert W/L/P still resolves the team; run a learner-corrected direction flip and assert the replacement text from bbALBuildPickForEdge renders with the same shape.
   - Improvement after the fix: Every handicap pick displays the exact line it is graded against in the output table, the tracked-picks table and GOD'S EYE, consistent with totals picks and with the learner path's pick text; stored picks, manual settlement and exports are unambiguous.
Issue 33 :
1. [Medium] [CONFIRMED BUG] normalizeTrackerState's repairs and normalization discarded — state overwritten with the pre-normalization merged object

- Location: index.html, _flushTrackerSaveUnsafe lines 26147-26149 (`const merged = mergeTrackerStates(...); normalizeTrackerState(merged); AppState.tracker.state = merged;`) and restoreFrom backup import line 53535 (`normalizeTrackerState(merged); AppState.tracker.state = merged;`).
   - Why it's an issue: normalizeTrackerState (25948) never mutates its argument; it builds a NEW normalized state object (picks are copied via ensureTrackedPickKeys at 25952-25953, repaired by bbRestoreWronglyRepairedPicks 26034 / bbRepairImplausibleSettledPicks 26036 / repairMisclassifiedNoPlayTrackedPicks 26038 with mutateLive:true, filtered of deleted picks, sliced to TRACKED_PICKS_LIMIT, archive-retained via bbTrackerRetainArchive, and stats rebuilt) and assigns it to AppState.tracker.state. The very next line then overwrites AppState.tracker.state with the un-normalized `merged` object, discarding every repair, the active-picks limit and the archive-retention pass. The sibling call sites (hydrate 27042, run-path 39308, 26537) do NOT overwrite the state afterwards — they keep the normalized object — proving the overwrite at these two sites is not the intended pattern. The redundant `try { rebuildTrackerStats(); }` at 26150 only fixes the stats numbers, not the discarded pick repairs/limits.
   - Proof: Hand-computed code path: in _flushTrackerSaveUnsafe, merged's pick objects are never touched by the repair functions (they operate on the copies inside the normalized object created at 25952 and reconciled at 25959), so after `AppState.tracker.state = merged` no repaired resultStatus, no removed implausible settled record, no TRACKED_PICKS_LIMIT slice and no bbTrackerRetainArchive trim is present in the state that is then persisted (26151 saveTrackerStateToLocal) and pushed back to the server. Test: seed AppState.tracker.state with a settled pick whose actualScore is "0-0" (implausible per bbStoredScoreImplausible), flush a save against a stubbed server echoing pushed.state, and observe the pick is still settled in the saved/pushed payload instead of reset to pending.
   - Damage to the engine: settlement-repair passes (implausible-score reset, mis-tagged NO PLAY repair, wrongly-repaired restore) silently never take effect on the routine flush-save path and on backup restore; corrupted records are re-persisted locally and re-uploaded to the cloud, and the active-picks/archive limits are bypassed on those paths.
   - Permanent fix: keep the normalized state instead of the raw merge. At 26148-26149 replace with `AppState.tracker.state = normalizeTrackerState(merged);` (drop the following standalone `AppState.tracker.state = merged;`), and at 53535 replace `normalizeTrackerState(merged); AppState.tracker.state = merged;` with `AppState.tracker.state = normalizeTrackerState(merged);`. Test: repeat the implausible-score flush test above and assert the pick is reset to pending locally and in the pushed payload; restore a backup containing a mis-tagged NO PLAY pick and assert it is repaired after import.
   - Improvement after the fix: settlement repairs, per-user pick limits and archive retention apply on the flush and restore paths exactly as they already do on the hydrate and run paths; repaired records stop being re-uploaded in their broken form.



Issue 34 :
1. [Medium] [CONFIRMED BUG] bbSportyLookup called with shifted arguments in edge-lab CLV capture - options object lands in the startMs slot

- Location: index.html, loadEvent, line 52897 (edge-lab CLV capture module)
   - Why it's an issue: `await bbSportyLookup([[p.homeTeam, p.awayTeam]], ko, { league: p.league, forceRefresh: false })` — signature is `(home, away, startMs, lookupOpts)`. `ko` lands in the ignored `away` slot and the opts OBJECT lands in `startMs` (truthy). Consequences inside bbSportyLookup/bbSportyMatchEvent: (1) `lookupOpts` = {} → `_selectedLeague` falls back to the CURRENT `leagueSelect` UI value, not `p.league` — wrong league boost for background capture of picks in any other league; (2) `all = startMs ? _lst.events.slice() : _lst.events.filter(bbTodayTomorrow)` — truthy object disables the today/tomorrow filter, searching ALL pages of events; (3) in bbSportyMatchEvent, `dt = Math.abs(t - startMs)` = NaN so `dt > 2*3600000` never rejects — the ±2h window is fully disabled (while `need` drops to 0.5), and the time-proximity bonus never applies. Only the strict team-name match remains. Same-matchup fixtures on other days (routine in basketball) then score identically to the correct event → ambiguity/skipped capture, or a wrong-day event wins via league boost/memory bonus. Status detail: verified against signature bb-fetch.js:189 and all sibling call sites index.html:4010, 4088, 43830.
   - Proof: Hand-computed. Call bbSportyLookup([[H,A]], 1730000000000, {league:"nba"}) → inside: pairs=[[H,A]], away ignored, startMs = {league:...} (truthy object), lookupOpts undefined→{}. `all` = full slice (no bbTodayTomorrow). bbSportyMatchEvent with startMs = object: dt = NaN; NaN > 7200000 is false → an event 3 days away passes the "±2h" gate. Sibling call sites (4010, 4088, 43830) all pass (pairs, null, startMs, opts) — this is the only deviating caller. Fix test: mock _lst with the same fixture listed 3 days out; current code matches it, fixed code does not.
   - Damage to the engine: Auto CLV capture (runs every few minutes pre-tip via captureClosing) can silently skip captures or persist closingLine/clv/closingNoVigProb taken from a DIFFERENT day's fixture into tracked picks via scheduleTrackerSave() — corrupted CLV analytics presented as beat-the-close evidence.
   - Permanent fix: line 52897 → `var r2 = await bbSportyLookup([[p.homeTeam, p.awayTeam]], null, ko, { league: p.league, forceRefresh: false });`
   - Improvement after the fix: non-eventId picks resolve with the pick's own league hint, today/tomorrow scope, and a real ±2h kickoff window; wrong-day events can no longer be captured as closing lines.



Issue 35 :
1. [Medium] [DATA INTEGRITY RISK] Active-picks trim silently destroys the oldest unsettled picks with no archive

- Location: index.html, no section marker; trim sites sharing one root cause: applyManualSettlementToTrackedPick 29860-29862 (`active.unshift(updatedPick); AppState.tracker.state.activePicks = active.slice(0, TRACKED_PICKS_LIMIT);`), normalizeTrackerState 25952, post-settle trim 26233, mergeTrackerStates 27358 and 27436; constant at 19258 `const TRACKED_PICKS_LIMIT = BB_CONFIG.limits.activePicks;` (500).
   - Why it's an issue: S1 trim limits dropping the wrong records. activePicks is ordered newest-first (29860 `active.unshift(updatedPick);`), so `slice(0, TRACKED_PICKS_LIMIT)` keeps the newest 500 and silently discards the OLDEST picks from the array. Unlike archivedPicks (which gets bbTrackerRetainArchive retention at 29863-29865 and a lifetimeLedger), the dropped active picks are written nowhere: they are unsettled picks that vanish from the tracker, from stats, from review signals and from cloud sync on the next save. There is no warning, no archive, no count of dropped records.
   - Proof: Hand-computed code path: accumulate 501 pending picks (newest first via unshift); the next add/settle triggers slice(0, 500) -> the pick at index 500 (the oldest pending pick, still awaiting settlement) is removed from activePicks; saveTrackerStateToLocal persists the 500-pick state; nothing else references the removed object. rebuildTrackerStats (recomputed from activePicks) now undercounts the numbers derived from that pick.
   - Damage to the engine: a user with more than 500 active (unsettled) picks permanently loses the oldest ones — no settlement, no stats contribution, no review signal — and the loss is invisible because the trim happens inside a save/settle path with no notification.
   - Permanent fix: archive-then-trim, matching the existing archived-picks pattern, at the primary trim site 29862: `const _droppedActive = active.slice(TRACKED_PICKS_LIMIT); AppState.tracker.state.activePicks = active.slice(0, TRACKED_PICKS_LIMIT); if (_droppedActive.length) { AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).concat(_droppedActive.map((p) => Object.assign({}, p, { archivedReason: "active_limit" }))); }` (the sibling sites 25952/26233/27358/27436 operate on already-trimmed arrays that normalizeTrackerState re-slices, so no further change is required there). Test: seed 501 pending picks, trigger a manual settlement, assert activePicks.length === 500 and the oldest pick is present in archivedPicks with archivedReason "active_limit".
   - Improvement after the fix: exceeding the active cap no longer deletes user records; the oldest picks are preserved in the archive where the existing retention machinery already governs their lifetime.



Issue 36 :
1. [Medium] [SECURITY RISK] GOD'S EYE settled-picks row interpolates `p.actualScore` and `p.confidenceGrade` into innerHTML unescaped (stored XSS via manual settle / shared-key cloud sync)

- Location: index.html, no section marker; GOD'S EYE post-mortem table row template, lines 29084 and 29087; safe sibling pattern at 27914.
   - Why it's an issue: X2 injection. Line 29084 `${p.actualScore ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${p.actualScore}</span>` : ""}` and line 29087 `<strong>Grade:</strong> <span style="color:var(--text)">${p.confidenceGrade}</span>` insert raw strings into an innerHTML template, while every adjacent field on the same row (fixtureLabel 29078, marketName 29079, predictionText 29081, engineStatus 29083) is wrapped in safeText — proving the row's contract is escape-then-interpolate and these two fields were missed. p.actualScore is user-typed free text (manual settle prompt via settleTrackedPickManualFull / promptManualSettleValue) and picks are synced through the shared cloud key TRACKED_PICKS_FIXED_USER_KEY (the shared cloud tracker namespace), so a value typed on one device renders as markup on every device pulling the same key. p.confidenceGrade flows back from imported backups/cloud state.
   - Proof: Hand-computed code path: settle a pick manually with actualScore `<img src=x onerror=alert(1)>` -> bbValidateManualSettlementScore accepts it as a score string, applyManualSettlementToTrackedPick stores it on the pick, the GOD'S EYE row builds `<br><span ...>Score: <img src=x onerror=alert(1)></span>` and the accumulated HTML is assigned to container.innerHTML -> the handler executes. The refuted sibling candidate (`decodeURIComponent('${_geSig}')` at 29082) stays refuted: normalizeTeamName strips `'` so the signature cannot break out.
   - Damage to the engine: persistent stored XSS in the tracker panel triggered by merely viewing settled picks; an attacker sharing the cloud key (or a malicious backup import) gets script execution in the app origin, which can rewrite picks, settlements and cloud-synced data.
      - A third field on the same row is equally unescaped: line 29090 `${p.sampleTier ? String(p.sampleTier).toUpperCase() : "—"}`, and the backup-import path reaches the same sink: restoreFrom (lines 53527-53540) -> mergeTrackerStates -> normalizeTrackerState -> ensureTrackedPickKeys (lines 25252-25253 `const next = { ...pick };`) preserves arbitrary attacker-supplied properties from an imported JSON backup verbatim before renderTrackedPicks renders the row.
   - Permanent fix: escape all three fields the same way as their siblings. Line 29084 -> `${p.actualScore ? `<br><span style="font-size:9px; color:var(--muted);">Score: ${safeText(String(p.actualScore))}</span>` : ""}` line 29087 -> `<strong>Grade:</strong> <span style="color:var(--text)">${safeText(String(p.confidenceGrade))}</span>`, and line 29090 -> `${p.sampleTier ? safeText(String(p.sampleTier).toUpperCase()) : "—"}`. Test: settle a pick with actualScore `<img src=x onerror=window.__xss=1>`, open GOD'S EYE, assert the score renders as visible text and window.__xss is undefined; assert normal scores like "108-101" render unchanged.
   - Improvement after the fix: the entire GOD'S EYE row is output-encoded; a hostile score or grade string from any device or backup displays as text instead of executing in the app origin.



Issue 37 :
1. [Medium] [CONFIRMED BUG] h2 is missing from the period-market eligibility gate in getPick

- Location: index.html, getPick, line 34025: `if (/^(?:h1|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/.test(mk)) { const _periodElig = getLeagueMarketEligibility(league, mk); if (!_periodElig.playable) { ctx.noPlayReason = _periodElig.reason || "Period-dependent market is NO PLAY until the league format is verified."; return "NO PLAY"; } }`.
   - Why it's an issue: The regex gates period-dependent markets on verified league format before any edge is computed, but the alternation lists h1, h1_team_a/b, hq, lq, q1-q4, q1_team_a/b and omits `h2` — the second-half market, which the engine generates and prices everywhere else (P10 pre-sim candidate at line 39739 `_p10Push("h2",h2Calc&&h2Calc.ok?h2Calc.total:NaN,finalLines.h2Line,false)`, `compute1HProjection` sibling, h2 handled by `getLeagueMarketEligibility`). For a league whose second-half format is unverified, h1 is blocked but h2 is priced anyway from an unverified format assumption — the exact case the gate exists to prevent.
   - Proof: Hand-computed on the quoted regex literal: `/^(?:h1|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/.test("h2")` → false (no `h2` alternative), while `.test("h1")` → true; the sibling h2 pipeline exists (line 39739), so the untested market reaches pricing.
   - Damage to the engine: In leagues where the second-half length/format is unverified, the engine emits h2 picks with edges derived from an assumed format while h1 picks for the identical fixture are correctly withheld — inconsistent protection and potentially wrong numbers in a live path.
   - Permanent fix: Add h2 to the gate: replace line 34025's regex with `/^(?:h1|h2|h1_team_[ab]|hq|lq|q[1-4]|q1_team_[ab])$/`. Test: call `getPick(5, 100, "unknownLeague", "h2", {})` and assert "NO PLAY" with the format-verification reason; call with a verified league and assert normal pricing; re-run the h1 path to confirm unchanged behaviour.
   - Improvement after the fix: The eligibility gate covers every period market the engine can price, so h2 picks are withheld exactly when h1/q1 picks are withheld for the same unverified-format reason.



Issue 38 :
1. [Medium] [DESIGN FLAW] Winner leg of Winner & Total is gated by the handicap point threshold instead of the winner threshold

- Location: index.html, bbMmWouPick, line 53735: `var wDec = getMarginPick(mg.margin, league, "handicap");`; thresholds at lines 17032-17033: `function bbWinnerThresholdFloor(league) { return _bbLeagueFtEdge(league); }` / `function bbHandicapThresholdFloor(league) { return Math.ceil(_bbLeagueFtEdge(league) * 1.25 * 2) / 2 + 2; }` (NBA: winner 6, handicap 9.5).
   - Why it's an issue: The winner leg decides "which team wins the game", a market whose sibling path is gated by the winner threshold floor. Calling `getMarginPick` with market key "handicap" applies the handicap floor — 1.58x stricter for NBA (9.5 vs 6) — to a decision that is not a handicap decision. Sibling paths disagree, so per C1 one is wrong; the handicap gating here is the wrong side.
   - Proof: Hand-computed: `_bbLeagueFtEdge("nba") = 6` → winner floor 6, handicap floor `Math.ceil(6*1.25*2)/2 + 2 = 9.5`. A projected margin of 7 wins the winner leg under the winner market but is rejected ("NO PLAY") inside w_ou, so w_ou is unavailable in exactly the margin band where the standalone winner pick fires.
   - Damage to the engine: Winner & Total picks are silently suppressed for moderate projected margins (6-9.4 points in NBA) that the engine's own winner-market policy accepts; the joint market's availability is governed by the wrong market's risk policy, distorting pick volume and the w_ou record sample used for calibration.
   - Permanent fix: Gate the winner leg with its own market: replace line 53735 with `var wDec = getMarginPick(mg.margin, league, "winner");`. Test: projected margin 7 in NBA → wDec.pick is "HOME"/"AWAY" (not NO PLAY) and w_ou proceeds; margin 5 → NO PLAY; confirm `p.effectiveThreshold` now equals the winner threshold (6) and the handicap market path is unaffected.
   - Improvement after the fix: Each leg of the joint pick is gated by its own market's documented threshold policy, restoring w_ou availability for margins the winner policy already accepts and aligning threshold reporting with the actual decision.



Issue 39 :
1. [Medium] [DESIGN FLAW] Winner & Total joint probability multiplies independent marginals for two strongly correlated legs of the same game

- Location: index.html, bbMmWouPick, line 53744: `var joint = cw.win * (ct.push < 1 ? ct.win / (1 - ct.push) : 0);` with the acknowledgement at line 53745 `p.probabilitySource = "winner leg x total leg (independent)";` and 53763 `"... Joint probability ... (legs treated as independent)."`.
   - Why it's an issue: The two legs — team wins and total goes over — are positively correlated in basketball (a team scoring heavily raises both its win probability and the total; the engine itself models team-scoring correlation as `BB_TEAM_SCORING_CORRELATION = 0.36` in the total variance at ~line 36455 and computes the joint by co-sampling in `bbUnifiedSimJointWou`, line 4641). Multiplying marginal probabilities systematically underestimates the joint for same-direction legs, and `bbUnifiedSimSyncMarginPickProjection` (5759) updates only `p.edge/proj`, not `p.winProbability`, so the independence product survives even when the unified simulation has run.
   - Proof: Hand-computed: model margin +12, total edge +8 (same direction). Marginals: P(win) 0.80, P(over, push-removed) 0.70 → product 0.56. Conditional on a 12-point win, the total is far more likely over (big winning margins accompany high-scoring games); the engine's own co-sampled joint would sit clearly above 0.56. The quoted line is the only joint computation on this path.
   - Damage to the engine: Understated `winProbability` understates `edgeVsMarket` and `evPerUnit` (line 53753), can demote confidence grades via `bbSetFinalConfidenceGrade`, and feeds the calibration/learning layer biased probabilities; ECE computed against w_ou records bakes in the independence bias.
   - Permanent fix: When unified-sim samples exist, compute the joint from the co-sampled distribution instead of the product: in bbMmWouPick, before line 53744, if `ctx.sim && ctx.sim.samples && Array.isArray(ctx.sim.samples.margin) && Array.isArray(ctx.sim.samples.ft)` compute `joint = ctx.sim.samples.filter pair fraction where (side==="home" ? marginSample > 0 : marginSample < 0) && (dir === "over" ? ftSample > L : ftSample < L)` divided by valid pair count, falling back to the existing product only when samples are unavailable, and set `p.probabilitySource = "winner leg x total leg (co-sampled)"` accordingly. Test: for a fixture with a stored sim, assert `joint` equals the externally recomputed co-sampled fraction, is strictly greater than the product for same-direction legs, and that the product fallback still applies with no sim; verify grades and EV recompute consistently.
   - Improvement after the fix: w_ou probabilities reflect the actual dependence between the winner and total legs (already simulated by the engine), producing correct EV, grades and calibration instead of a systematic underestimate.



Issue 40 :
1. [Medium] [DESIGN FLAW] The "3 of 5" H2H gate actually requires only ceil(n/2) hits counted over all meetings including pushes

- Location: index.html, bb710H2HRequiredHits, lines 1217-1221: `function bb710H2HRequiredHits(validMeetingCount) { const n = Math.floor(Number(validMeetingCount)); if (!Number.isFinite(n) || n < BB_710.h2hMinMeetings || n > BB_710.h2hWindow) return NaN; return Math.ceil(n / 2); }`; configured intent at line 1166 `var BB_710 = { ... h2hWindow: 5, h2hMinMeetings: 2, h2hRequiredHits: 3, h2hMinShare: 0.6, ... }`; fail label at line 1884 `if(hq.status==="FAIL")fails.push("H2H_3_OF_5_FAIL");`.
   - Why it's an issue: The gate's name, its fail label, and `BB_710.h2hRequiredHits: 3` all document a "3 of 5" requirement, but the code requires `ceil(n/2)` of the available n meetings, and the hit count is taken over all meetings in the window, pushes included (denominator logic of `bb710H2HQualification`, line 1909). With only 2 meetings the requirement collapses to 1 hit: a team with one dominant win and one push passes a gate documented as "3 of 5". `BB_710.h2hRequiredHits` is never read by this path, so the configured constant is dead. The same ceil(n/2)-over-all-meetings counting is repeated in bbH2HFinalRequired (lines 2002-2006) and supportShare (line 2167), so the documented 3-of-5 standard is not enforced anywhere in the H2H machinery.
   - Proof: Executed. Harness on the extracted function: `bb710H2HRequiredHits` for n=2..5 → [1, 2, 2, 3]; n=2 returns 1 < 3. With meetings [hit, push] the qualification passes (1 hit of 2 ≥ ceil(2/2)=1) while the label claims a 3-of-5 standard.
   - Damage to the engine: The H2H veto — a documented protection layer — is far weaker than documented for fixtures with few meetings, exactly the common case early in a season or for rarely matched pairs; picks survive the gate on 1 decisive result out of 2. Users reading the fail label "H2H_3_OF_5_FAIL" are told a stricter rule was applied than the one enforced.
   - Permanent fix: Enforce the documented constant over decisive meetings: in bb710H2HQualification count hits over decisive (non-push) meetings and require `Math.max(BB_710.h2hRequiredHits, Math.ceil(decisiveCount / 2))`, failing the gate when decisiveCount < BB_710.h2hMinMeetings; keep the label but report the actual requirement in the fail info so it stays truthful. Test: meetings [hit, push] → FAIL; [hit, hit] → FAIL (2 < 3); [hit, hit, hit] → PASS; [loss, loss, hit, hit, hit] → PASS with 3 of 5; confirm previously-passing 2-meeting fixtures now fail and that `h2hMinShare: 0.6` is either applied or removed.
- Location (also): index.html, bbH2HFinalRequired lines 2002-2006 and supportShare line 2167 - same weaker-than-documented hit counting.
   - Improvement after the fix: The H2H gate enforces exactly what the UI, the label and the constant promise; early-season fixtures no longer pass a veto designed for a 5-meeting sample on a single result.



Issue 41 :
1. [Medium] [DESIGN FLAW] Push probability for identical inputs depends on whether a verified forecast-error ledger exists

- Location: index.html, bbUnifiedCalibrateForecastErrorSamples, lines 4614-4619: `function bbUnifiedCalibrateForecastErrorSamples(values, param, nonNegative) { var arr=Array.isArray(values)?values.map(Number).filter(Number.isFinite):[]; if(!arr.length) return []; if(!param || param.source!=="verified forecast-error ledger" || !bbStrictFinite(param.forecastErrorSD) || Number(param.forecastErrorSD)<=0) return arr.slice(); if(arr.length<2) return arr.slice();` with the integer rounding (`Math.round`) applied only inside the ledger branch (lines 4620+).
   - Why it's an issue: Handicap and winner_margin simulation samples are continuous draws. Settlement of whole-number lines is a push exactly when the margin equals the line, which for continuous samples has probability ~0 but for integer-rounded samples carries a real point mass. Because rounding is applied only when a verified forecast-error ledger exists, the SAME fixture on the SAME line yields win/push/loss ≈ (0.50/0.00/0.50) without a ledger and ≈ (0.46/0.08/0.46) with one. `bbUnifiedSimMarginSummary` (4636) and `bbApplyUnifiedSimulationToPick` (4993-5120) consume these probabilities to set `winProbability`, `pushProbability` and stakes, and `pushProbability` feeds `getConfidenceGrade` — so grades and stakes differ solely based on ledger availability, not on the fixture.
   - Proof: Hand-computed: without rounding, P(continuous margin == integer L) = 0, so push = 0 and the push mass is absorbed into win/loss; with `Math.round` applied per sample, P(margin == L) = P(rounded sample == L) > 0 (e.g. sigma 10, line at the mean → P(|N−L| < 0.5) ≈ 0.04). The branch condition quoted above is the only difference between the two executions.
   - Damage to the engine: Enabling/disabling the ledger (learned data that can appear, be invalidated, or reset) silently changes the win/push/loss split, confidence grades and settlement expectations for whole-number lines; ECE records computed in one state no longer match the other, and a pick can flip from "no push possible" to "several percent push" overnight.
   - Permanent fix: Discretize margin-type samples to the settlement grid unconditionally, independent of the ledger: in bbUnifiedCalibrateForecastErrorSamples insert immediately after the emptiness check `if(!nonNegative){arr=arr.map(function(x){return Math.round(x);});}` (handicap/winner_margin arrays are the nonNegative=false case), keeping the ledger's variance calibration afterwards. Test: run `bbBuildUnifiedFullMarketSimulation` for a fixture with a whole-number handicap line with and without a stored ledger and assert identical push probability for the same base samples; assert .5 lines still produce push 0.
   - Improvement after the fix: Win/push/loss splits for whole-number lines are a property of the fixture and line only; ECE calibration and grades remain stable across ledger availability changes.



Issue 42 :
1. [Medium] [LIKELY BUG] Out-of-sample tuner filter parses createdAt with Date.parse and silently drops picks whose timestamp it cannot parse, inconsistent with the sort's time source

- Location: index.html, runCoordinateAscentTuner, lines 15952 and 15958: `settled = settledUniverse.filter((p) => Date.parse(p.createdAt) < _oosCutoffTs);` (league-specific and global cutoff branches), versus the sort at line 15927 `.sort((a, b) => getTrackedPickTimeMs(a) - getTrackedPickTimeMs(b));` where `getTrackedPickTimeMs` uses the fallback chain `[pick.eventDate, pick.createdAt, pick.settledAt]` (line 27546) via `safeParseDate`.
   - Why it's an issue: `Date.parse` on a non-ISO or numeric-epoch value returns NaN, and `NaN < cutoffTs` is false, so the pick is excluded from training without any diagnostic — while the same pick sorts correctly via its eventDate/settledAt fallbacks. The two code paths use different time sources for the same ordering decision, so a pick can be sorted into position and then filtered out. If the excluded picks push the count below `minRequired` (line 15963 `const minRequired = targetLeague ? 250 : 125;`), the tuner silently skips retraining.
   - Proof: Executed (NaN semantics, node): `Date.parse(1700000000000)` → NaN and `NaN < 1` → false. All current writers store ISO strings (`createdAt: new Date().toISOString()` at 13514, 15167, 25320; seeds at 32204 are `"2026-01-01T00:00:00Z"`), so the defect requires imported/legacy/migrated records with numeric-epoch or missing createdAt — hence LIKELY; confirm by running `runCoordinateAscentTuner` over the tracker with one pick whose createdAt is deleted (it sorts via eventDate but is excluded by both filter branches).
   - Damage to the engine: Silent, unlogged shrinkage of the tuner's out-of-sample training set; a handful of legacy records can push a league below `minRequired` and disable retraining with no error, or bias parameters by dropping exactly the oldest records.
   - Permanent fix: Use the same time source as the sort in both filter branches: replace lines 15952/15958 with `settled = settledUniverse.filter((p) => { const _pt = getTrackedPickTimeMs(p); return Number.isFinite(_pt) && _pt < _oosCutoffTs; });`. Test: build `allPicks` with one pick lacking createdAt but carrying eventDate before the cutoff and assert it is included; one pick with numeric-epoch createdAt and valid eventDate → included; one pick after the cutoff → excluded; assert `settled.length` equals `settledUniverse.length` minus post-cutoff picks.
   - Improvement after the fix: The OOS split and the chronological sort agree on every record's time; no pick is silently dropped for a timestamp that is parseable elsewhere, and the tuner's dataset size is predictable.



Issue 43 :
1. [Medium] [SILENT FAILURE] Settlement returns "pending" forever when team A's side cannot be determined, with no diagnostic and exclusion from learning

- Location: index.html, settlement engine, lines 30798-30802: `if (!choseTeamA && !choseTeamB) { const _sd = String(pick.side || "").toLowerCase(); if (_sd === "home") choseTeamA = true; else if (_sd === "away") choseTeamB = true; } if (choseTeamA === choseTeamB) return "pending";` and line 30818 `} else if (market === "team_a") { if (!_teamASide) return "pending";` in the team-market branch.
   - Why it's an issue: `_teamASide` is resolved by matching team IDs or names against the fixture meta. When a feed renames a team or a record lacks meta, neither the ID nor the name nor the side fallback matches and settlement returns "pending" — forever, on every re-settlement pass, with no counter, no `reportSoftFailure` call (the reporting hook used elsewhere, e.g. line 34099), and no user-visible marker. `isPickEligibleForLearning` (line 20028) then also excludes the never-settled pick, so the record silently vanishes from both settlement and learning.
   - Proof: Hand-computed code path: name-drift scenario — pick stores `teamAName: "LA Lakers"`, settled feed returns `homeTeam: "Los Angeles Lakers"` with no matching IDs: the name branch (30800-30802) requires a positive `bbScNameMatch` on exactly one side, the `_sd` fallback only covers literal "home"/"away" sides, so `choseTeamA === choseTeamB` (both false) → `return "pending"` on every pass; no state is written and no error is raised.
   - Damage to the engine: Affected picks never settle, never update tracker record counts, and are silently excluded from calibration and tuning; the operator gets no signal that settlement is stuck, so the blind spot persists indefinitely and skews performance statistics toward fixtures whose names still match.
   - Permanent fix: Record a one-time diagnostic on the unresolved path: replace line 30802's `if (choseTeamA === choseTeamB) return "pending";` with `if (choseTeamA === choseTeamB) { if (!pick.__sideUnresolvedReported) { pick.__sideUnresolvedReported = true; if (typeof reportSoftFailure === "function") reportSoftFailure("settlement-side-unresolved", { eventId: pick.eventId, market: market, teamAName: pick.teamAName, homeTeam: pick.homeTeam, awayTeam: pick.awayTeam }); } return "pending"; }` (the flag is a transient in-memory marker, not a stored-format change; apply the same guard at line 30818). Test: settle a pick with deliberately mismatched team names and no IDs; assert reportSoftFailure fires exactly once across two settlement passes, resultStatus remains "pending", and a corrected name on a later pass settles normally.
   - Improvement after the fix: Unresolvable settlements become visible, countable failures instead of silent eternal pending; operators can fix name mappings, and the excluded-from-learning population is measurable.



Issue 44 :
1. [Medium] [SILENT FAILURE] reportSoftFailure removes the soft-failure badge element that is never created, so soft failures are invisible
- Location: index.html, reportSoftFailure, lines 10299-10305: `console.warn("[BB SoftFailure]", scope || "unknown", msg, err); var badge = document.getElementById("bbSoftFailBadge"); if (badge) badge.remove();` — "bbSoftFailBadge" has exactly one reference in the codebase (this lookup); the element is never created; `window.__BB_SOFT_FAIL_COUNT` is incremented but never read.
   - Why it's an issue: Every soft failure (network degradation, save failures, settlement anomalies) is reported to console only, and the UI hook that should surface them removes a nonexistent badge. Users see nothing.
   - Proof: Executed: grep shows no creation site for id "bbSoftFailBadge" and no reader of __BB_SOFT_FAIL_COUNT.
   - Damage to the engine: Dozens of swallowed but counted failures (save failures, sync errors) never reach the user; degraded operation goes unnoticed.
   - Permanent fix: Create the badge on first failure: after `console.warn`, add `try { var b = document.getElementById("bbSoftFailBadge"); if (!b) { b = document.createElement("div"); b.id = "bbSoftFailBadge"; b.title = "Engine soft failures"; document.body.appendChild(b); } b.textContent = String(window.__BB_SOFT_FAIL_COUNT) + " warnings"; b.style.display = "block"; } catch (_e) {}` (replacing the remove). Test: call reportSoftFailure twice; badge appears and shows 2; console.warn retained.
   - Improvement after the fix: Soft failures are visible and countable in the UI instead of being silently discarded.



Issue 45 :
1. [Medium] [CONFIRMED BUG] applyTunerProposal writes per-market grid proposals league-scoped - cross-market parameter contamination

- Location: index.html, applyTunerProposal, write loop lines 13694-13703 (esp. 13699-13701: `g_tunableParamLeagueOverrides[scopeLeague][p.key] = { value: ..., lastVerifiedAt: appliedAt };` with no marketOverrides), reached from window.applyGridProposalFromUI (13800-13826) and refreshConfigGridEvaluationState-created per-market grid proposals (15190-15310, promotion keys h2hFactor/recencyWeights/injuryMult at 15262-15268).
   - Why it's an issue: grid proposals are created and stored PER MARKET (getGridProposalStorageKey appends marketKey; confirm dialog says "league / MARKET"), and the registry API supports market-scoped overrides (setTunableParam writes entry.marketOverrides at 13277-13280; getTunableParam reads them at 13187-13209). But applyTunerProposal ignores proposal.marketKey when writing: for league-scoped proposals it writes a league-wide override `{ value, lastVerifiedAt }` under key [leagueKey][paramKey], which applies to EVERY market (ft included) and also REPLACES any existing marketOverrides object stored under that param, deleting previously tuned per-market values. Applying an h1 proposal silently changes ft projections too. Readback at 13711 (`getTunableParam(p.key, scopeLeague, proposal.marketKey)`) passes because getTunableParam falls back to the league-wide value, so the atomic apply check cannot detect it. Status detail: trigger path is currently starved because grid proposals cannot be created until the tuning-trigger defects at 14857/15380 are fixed; the defect below fires the moment a per-market proposal exists, including manually seeded ones.
   - Proof: Hand-computed. applyGridProposalFromUI("nba","h1") → applyTunerProposal("nba", proposal, key). In the write loop scopeLeague="nba", so `g_tunableParamLeagueOverrides["nba"]["h2hFactor"] = { value: 1.2, lastVerifiedAt: ... }` — no marketOverrides. Subsequent getTunableParam("h2hFactor","nba","ft"): _LOCK_BUCKET["ft"]="ft", no locked config → leagueEntry.value=1.2 → ft now uses the h1-tuned factor. The marketKey "h1" is used only for storage keys, confirm text, appliedRecord, and readback.
   - Damage to the engine: cross-market parameter contamination — an h1 (or any non-ft) grid proposal overwrites the ft model's h2hFactor/recencyWeights/injuryMult for the whole league, changing FT projections, edges and picks; previously tuned per-market overrides are destroyed (silent data loss of tuned state). Coordinate-ascent proposals (16130-16153) use marketKey "multi" and are unaffected; the per-market trigger is window.applyGridProposalFromUI and any proposal seeded into BB_TUNER_GRID_PROPOSAL_<league>_<market>.
   - Permanent fix: inside the write loop, when proposal.marketKey is set and !== "multi", write market-scoped: `const mk = String(proposal.marketKey).toLowerCase(); let entry = g_tunableParamLeagueOverrides[scopeLeague][p.key] || {}; if (!entry.marketOverrides) entry.marketOverrides = {}; entry.marketOverrides[mk] = { value: Array.isArray(p.value) ? p.value.slice() : p.value, lastVerifiedAt: appliedAt }; g_tunableParamLeagueOverrides[scopeLeague][p.key] = entry;` (mirrors setTunableParam 13273-13280); for global proposals with marketKey, write TUNABLE_PARAM_REGISTRY[p.key].marketOverrides the same way. Keep the readback as is (it already resolves market overrides). Test: create an h1 grid proposal with promotions {h2hFactor: 1.2}; apply; assert getTunableParam("h2hFactor","nba","ft") unchanged and getTunableParam("h2hFactor","nba","h1") = 1.2; assert a pre-existing ft marketOverride for h2hFactor survives.
   - Improvement after the fix: per-market grid tuning tunes only its own market and can no longer corrupt FT projections or wipe sibling market overrides.



Issue 46 :
1. [Medium] [CONFIRMED BUG] Proposal fingerprints and staleness checks always use the FT-market fingerprint regardless of marketKey

- Location: index.html, markTunerProposalFreshness line 13367 (`const currentFingerprint = getConfigFingerprintSafe(league);`) and createTunerProposalRecord line 13536 (`baseConfigVersion: getConfigFingerprintSafe(league)`); getConfigFingerprintSafe defaults marketKey "ft" (13335-13342).
   - Why it's an issue: every proposal's base-config fingerprint and every staleness check use the FT-market fingerprint regardless of proposal.marketKey. Per-market grid proposals (marketKey "h1" etc., created at 15287-15293) are stamped with the ft fingerprint, and markTunerProposalFreshness compares their baseConfigVersion against the ft fingerprint at apply time. A change confined to h1 parameters never marks an h1 proposal STALE (it is applied over an unknown, possibly changed h1 base), and a change confined to ft falsely marks every h1 proposal STALE.
   - Proof: Hand-computed: getConfigFingerprintSafe(league) → getLiveConfigFingerprint(league, "ft") (default param). createTunerProposalRecord({league:"nba", marketKey:"h1", ...}).baseConfigVersion = ft fingerprint. Later, markTunerProposalFreshness compares that stored value with the CURRENT ft fingerprint only; no h1 fingerprint is ever computed.
   - Damage to the engine: the stale-proposal gate — the protection against applying a proposal computed against an outdated base configuration — does not check the market the proposal actually tunes; a stale h1 proposal can be applied on top of a changed h1 config, invalidating its evaluation evidence.
   - Permanent fix: pass the proposal's market into the fingerprint: in createTunerProposalRecord use `baseConfigVersion: getConfigFingerprintSafe(league, marketKey === "multi" ? "ft" : marketKey)` and in markTunerProposalFreshness use `const currentFingerprint = getConfigFingerprintSafe(league, proposal.marketKey === "multi" ? "ft" : proposal.marketKey);`. Test: create an h1 proposal, change only an ft parameter (fingerprint changes) and assert the h1 proposal is NOT marked STALE; change an h1 parameter and assert it IS marked STALE.
   - Improvement after the fix: staleness detection reflects the market each proposal actually tunes.



Issue 47 :
1. [Medium] [CONFIRMED BUG] godProposeAndMaybePromote passes the market key into setTunableParam verifiedAt slot

- Location: index.html, godProposeAndMaybePromote line 1087: `setTunableParam(p.param, p.to, p.league, p.market);` — setTunableParam signature (13143) is `(key, newValue, scopeLeague, verifiedAt, market)`.
   - Why it's an issue: the market key string (e.g. "ft"/"h1") is passed into the `verifiedAt` slot and the 5th `market` argument is never supplied. Consequences when window.bbGodAutonomy.propose({param, to, league, market, stats}) is invoked with a market: (1) `stamp = verifiedAt || new Date().toISOString()` (13161) stores lastVerifiedAt = "ft" — a non-ISO string that also defeats pruneUnverifiedLeagueOverrideDrift's unverified stamp heuristic (13029: `if (!entry || entry.lastVerifiedAt) return;` treats "ft" as verified); (2) marketKey = "" (13162) so the value is written league-wide instead of market-scoped, silently overriding every market. Status detail: latent — public debug API, no internal caller.
   - Proof: Hand-computed: setTunableParam("h2hFactor", 1.2, "nba", "ft") → verifiedAt="ft", market=undefined → stamp="ft", marketKey="" → `g_tunableParamLeagueOverrides["nba"]["h2hFactor"] = { value: 1.2, lastVerifiedAt: "ft" }`.
   - Damage to the engine: any tool/script using the exported god-autonomy propose API corrupts the override store's provenance and loses market scoping; persisted non-ISO stamps also flow into the configs panel rendering.
   - Permanent fix: line 1087 → `setTunableParam(p.param, p.to, p.league, undefined, p.market);` (and, if a stamp is desired, `setTunableParam(p.param, p.to, p.league, new Date().toISOString(), p.market);`). Test: call window.bbGodAutonomy.propose({param:"h2hFactor", to:1.2, league:"nba", market:"h1"}) and assert lastVerifiedAt is an ISO string and getTunableParam("h2hFactor","nba","h1") returns 1.2 while ("...","ft") is unchanged.
   - Improvement after the fix: the god-autonomy API respects market scoping and records valid ISO verification stamps.



Issue 48 :
1. [Medium] [CONFIRMED BUG] pruneUnverifiedLeagueOverrideDrift edgeWinnerPointThreshold source is always undefined - winner overrides never pruned

- Location: index.html, pruneUnverifiedLeagueOverrideDrift, line 13029: `edgeWinnerPointThreshold: (lk) => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.winner` — no row of LEAGUE_EDGE_POINT_THRESHOLDS (16421-16864) defines a `winner` field (rows have ft/h1/h2/team/h1t/qx/q/q1t/strong/tier/sdFT only).
   - Why it's an issue: the prune source for edgeWinnerPointThreshold always evaluates to undefined, so `bbStrictFinite(expectedStaticValue)` (13032) is false and the function returns before ever pruning that parameter. Any stale or wrong league override for edgeWinnerPointThreshold (a registry parameter that exists at 12481+ and is tuned/applied by the tuner machinery) persists forever even when it diverges from the static source, while its five sibling parameters are pruned. Status detail: missing field — silent failure of drift pruning for one parameter.
   - Proof: Executed (python): `body.count("winner:")` over the parsed table body → 0 occurrences; the table has a `default` row but no winner field, so `LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.winner` is undefined for every league.
   - Damage to the engine: stale edgeWinnerPointThreshold league overrides are never auto-removed, silently shifting winner-market edge thresholds away from the intended static registry values.
   - Permanent fix: point the prune source at the field the winner floor actually derives from — `edgeWinnerPointThreshold: (lk) => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.ft` (bbWinnerThresholdFloor at 17026-17031 returns the row's ft for winner) — or add an explicit `winner` field to every row. The decided fix: `(lk) => LEAGUE_EDGE_POINT_THRESHOLDS[lk]?.ft`. Test: seed g_tunableParamLeagueOverrides[lk].edgeWinnerPointThreshold = { value: 99, lastVerifiedAt: null } for a league whose ft is 6.0, run pruneUnverifiedLeagueOverrideDrift, and assert the entry is deleted; assert ft/h1/team rows are still pruned identically before/after.
   - Improvement after the fix: drift pruning covers all six edge-threshold parameters uniformly.



Issue 49 :
1. [Medium] [LIKELY BUG] finland_1_division and finland_1_division_b map to the same SofaScore competition ID 25878

- Location: index.html, SOFA_LEAGUE_MATCH, lines 11292-11293: `finland_1_division: { ids: [25878], tokens: ["1 division"], country: ["finland"], reject: ["women"] }` and `finland_1_division_b: { ids: [25878], tokens: ["1. division b"], country: ["finland"], reject: ["women"] }`
   - Why it's an issue: two distinct league keys — Division I and Division I B, which have DIFFERENT engine parameters (pace 163.0 vs 171.5 at 17151-17152; separate threshold/eligibility rows at 16545-16546, 17595-17596, 18601-18602) — resolve to the same SofaScore unique-tournament ID 25878. getSofaUniqueTournamentIdForLeague (11028-11034) returns "25878" for both, and ssResolveCompetition's id path (10899-10909) accepts any event with tid 25878 for either key. A SofaScore duplicate-ID sweep found only intentional rename/alias pairs elsewhere (estonia/latvia 11479, ukraine 2162, greece_w 9543, serbia_w 29654, slovenia_w 29553, belgium_top/bnxt 18558, england_slb_w/gb_super_league_w 26814); two different TIERS sharing one ID has no alias explanation. One of the two entries points at the wrong competition. Status detail: external ID check blocked by SofaScore anti-bot; internal inconsistency proven.
   - Proof: UNPROVEN externally. Exact check: GET https://www.sofascore.com/api/v1/unique-tournament/25878 and compare its name/slug against "1 division" vs "1. division b"; the entry whose token mismatches is wrong. Internal proof (Executed): python duplicate-id sweep over SOFA_LEAGUE_MATCH shows 25878 is the only ID mapped by two non-alias keys; ssNormLeagueText("1. division b") = "1 division b" contains compact token "1division" of the div-A token, so name-matching also cross-matches the tiers.
   - Damage to the engine: league-scoped SofaScore fetching and competition lock for one of the two Finnish tiers silently uses the other tier's competition: wrong H2H game pools, wrong pace parameter (163.0 vs 171.5), wrong tier thresholds — wrong projections for every fixture in the affected tier.
   - Permanent fix: verify the real SofaScore ID of Finnish Division I B at the URL above and set finland_1_division_b ids to it (or, if 25878 is genuinely the B tier, fix finland_1_division). Test: getSofaUniqueTournamentIdForLeague must return different IDs for the two keys; paste a div-B SofaScore game list and confirm ssResolveCompetition("finland_1_division_b", ...) locks with source "league-id" to the div-B tournament.
   - Improvement after the fix: each Finnish tier resolves to its own competition, games pool and pace parameters stop cross-contaminating.



Issue 50 :
1. [Medium] [DATA INTEGRITY RISK] Cloud backup requests have no timeout, and the cloud token lives in localStorage
- Location: index.html, bbCloudReq, line 49785: `const r = await fetch(CLD.url + path, { method, headers: Object.assign({ Authorization: "Bearer " + CLD.tok }, ...), body, cache: "no-store" });` — no AbortController/timeout (sibling fetches all use one, e.g. bb-fetch.js fetchTrackerJson line 499); `BB_CLOUD_TOKEN` persisted in localStorage (line ~2616 area) and attached to every backup/pull request.
   - Why it's an issue: A hung connection stalls bbCloudSync/backup flows indefinitely (the 120000 ms sync interval at line 49869 keeps stacking blocked calls), and a stored bearer token is readable by any script that runs on the page.
   - Proof: Executed (code inspection of the quoted call: no signal option, no timer; grep shows AbortController used at all other fetch sites).
   - Damage to the engine: Backup/pull can hang forever, delaying or blocking learner persistence; token theft compromises the user's cloud backup.
   - Permanent fix: Add a timeout: `const ctrl = new AbortController(); const tm = setTimeout(() => ctrl.abort(), 20000); try { const r = await fetch(CLD.url + path, { ..., signal: ctrl.signal }); ... } finally { clearTimeout(tm); }`. Test: point CLD.url at a non-responding server and confirm bbCloudSync rejects after ~20s instead of hanging; verify normal sync still succeeds.
   - Improvement after the fix: Cloud backup cannot wedge the learning pipeline, matching the timeout discipline of every other request path.



Issue 51 :
1. [Medium] [CONFIRMED BUG] Weak-team review signal can never fire for a winless team (`|| 999` / `|| 100` coerce valid 0%)

- Location: index.html, no section marker; renderTrackerAnalytics team-review block, lines 28515-28529; basis in finalizeDerivedBucket lines 20518 and 20535.
   - Why it's an issue: G5 truthiness-default on a value that legitimately reaches 0. Line 20518 `const rawWinRate = decisive ? Number(((wins / decisive) * 100).toFixed(2)) : null;` and line 20535 `bucket.winRate = rawWinRate;` mean a bucket with decisive picks and 0 wins stores winRate = 0 (a real number, not null). The review signal then reads line 28517 `(a, b) => Number(a.winRate || 999) - Number(b.winRate || 999),` so a 0% team is sorted as 999 (lowest priority) instead of first, and line 28529 `if (weakTeam && Number(weakTeam.winRate || 100) <= 45) {` re-coerces the valid 0 to 100, so the `<= 45` weak-team flag can never be true for a winless team. The correctly-worst team is pushed to the back of the sort and then fails the threshold test. The strong-team sibling (28520 `(a, b) => Number(b.winRate || -1)`, 28522 `Number(strongTeam.winRate || 0) >= 70`) is not harmed because 0 cannot satisfy `>= 70` anyway.
   - Proof: Hand-computed code path: teamRows come from tracker derived buckets via finalizeDerivedBucket (20535). Seed one bucket with settled=2, wins=0, losses=2, decisive=2 -> winRate = Number((0/2*100).toFixed(2)) = 0. In renderTrackerAnalytics: eligibleTeams filter passes (Number(row.settled||0) >= 2); weakTeam sort key = Number(0 || 999) = 999; weak check = Number(0 || 100) = 100; 100 <= 45 is false -> no "Weak team signal" review row is emitted even though the team has lost every tracked pick. A 30%-winRate team DOES fire, proving 0 is the only suppressed value. Executed (node): `Number(0 || 999) === 999` and `Number(0 || 100) === 100`.
   - Damage to the engine: the tracker's review engine silently hides its most actionable losing signal (a winless team) from the GOD'S EYE / review panel; the user keeps betting a pattern the engine has recorded as 0-for-N.
   - Permanent fix: replace the two falsy-defaults with explicit finite checks. Line 28517 -> `(a, b) => (Number.isFinite(Number(a.winRate)) ? Number(a.winRate) : 999) - (Number.isFinite(Number(b.winRate)) ? Number(b.winRate) : 999),` and line 28529 -> `if (weakTeam && Number.isFinite(Number(weakTeam.winRate)) && Number(weakTeam.winRate) <= 45) {`. Do not touch the strongTeam lines (their `|| 0`/`|| -1` defaults are harmless for the >= 70 test). Test: seed a derived bucket with 2 settled losses, open the tracker analytics, and assert the "Weak team signal" review row appears with win rate 0.0%.
   - Improvement after the fix: the review panel ranks a winless team first and reports it at its true 0% win rate instead of silently omitting the signal.



Issue 52 :
1. [Medium] [CONFIRMED BUG] Reverse-Intelligence fresh-scan rows render "recent undefined/10" — recentForm has no support field

- Location: index.html, Auto Parlay Reverse Intelligence module (no section marker): apRIRender non-audit branch line 46167 ('recent ' + c.recentForm.support + '/10') vs apRICollectCandidate recentForm construction lines 45920-45921; fresh-scan source runReverseIntelligence collect path (~46725).
   - Why it's an issue: The render template line 46167 builds `...' · recent ' + c.recentForm.support + '/10 · H2H ' + apRIEscape(c.h2h.status) + ...` for candidates where `c.audit` is falsy, but the recentForm object built in apRICollectCandidate at 45920-45921 is `{ method: form.method || "UNWEIGHTED_LAST5_ONLY", gateApplied: false, horizons: [5], checks: form.checks || [], componentLines: form.componentLines || null }` — it contains no `support` property. Grep confirms `recentForm.support` is never assigned anywhere (the only `support` symbols at 1893, 1935 and the locals at 24220/24247 belong to unrelated modules), and the per-check objects produced by bb710EvaluateRecentForm carry `hits`/`used`, not `support`. Candidates that arrive via the audited path (c.audit set) take the other template branch and are unaffected; every candidate produced directly by apRICollectCandidate during a fresh scan reaches apRIRender without c.audit, so its row always displays "recent undefined/10".
   - Proof: Executed (node): reconstructing the exact object from 45920-45921 and the exact string expression from 46167 produced `FRESH-SCAN ROW: Projection H 52 · edge +3.1 · recent undefined/10 · H2H ok` and `has support: false`. With the fix below the same input produced `... · recent 8/10 · H2H ok`.
   - Damage to the engine: every Reverse-Intelligence fresh-scan row in the live UI displays a broken "recent undefined/10" evidence figure — the displayed value is wrong (the /10 support score the label promises is never shown), and because apRIRender output is inserted via innerHTML the literal string "undefined" is user-visible on the main booking-decision panel.
   - Permanent fix: compute the support score in apRICollectCandidate and store it on recentForm. Replace lines 45920-45921 with `recentForm: { method: form.method || "UNWEIGHTED_LAST5_ONLY", gateApplied: false, horizons: [5], checks: form.checks || [], componentLines: form.componentLines || null, support: (function () { var _ch = form.checks || [], _h = 0, _u = 0; _ch.forEach(function (k) { _h += (Number(k.hits) || 0); _u += (Number(k.used) || 0); }); return _u > 0 ? Math.round(10 * _h / _u) : 0; })() },` leaving line 46167 untouched. Test: run runReverseIntelligence on a fixture list with valid recent form and assert each rendered row contains `recent <number>/10` where number equals round(10 * sum(checks.hits)/sum(checks.used)), and that no row contains the substring "undefined/10"; also assert audited-path rows (c.audit set) render unchanged.
   - Improvement after the fix: the recent-form support score shown on every Reverse-Intelligence candidate row is the real 0–10 value derived from the same form checks the candidate was built from, instead of a permanent "undefined".



Issue 53 :
1. [Medium] [LIKELY BUG] NBA threshold row is tiered A while its thresholds and sdFT match tier-E siblings - label-value contradiction

- Location: index.html, LEAGUE_EDGE_POINT_THRESHOLDS, nba row line 16731 and usa_nba_cup_2026 row (~16732?): `nba: { ft: 6.0, ..., strong: { ft: 9.5, ... }, tier: "A", sdFT: 17.5 }`
   - Why it's an issue: the tier field contradicts every sibling row. Tier bands across the table are monotone with thresholds and sdFT: A=none, B rows ft 4.5/sdFT 13.0, C rows ft 5.0/sdFT 14.5-15.0, D rows ft 5.5/sdFT 16.0, E rows ft 6.5/sdFT 18.0. The nba and usa_nba_cup_2026 rows carry tier "A" while their ft threshold (6.0) and sdFT (17.5) sit between the E-band values — the only 2 of 442 rows whose tier letter does not match their threshold band. The tier feeds bbRetuneRule (16939-16956): tier "A" selects the `rules[group].A` slot while other high-variance leagues (aba_pre, sdFT 18.0) get "other". Today BB_BACKTEST_RETUNE.rules are all 1.0 so the multiplier is inert, but any future non-neutral A/other split would silently apply the elite-tier multiplier to NBA while its numbers say it behaves like an E-band league (or vice versa: the tier letter is a copy-paste remnant). Status detail: inert today; label-vs-value contradiction proven.
   - Proof: Executed (python sweep over all 442 parsed rows): the only tier/threshold contradictions are nba and usa_nba_cup_2026; tier distribution A:2, B:45, C:147, D:207, E:41; all other rows satisfy tier-band ↔ ft-threshold monotonicity.
   - Damage to the engine: none today; latent misclassification of the two most-used leagues (NBA) the moment backtest-retune rules become non-neutral, and misleading tier display in any panel reading row.tier.
   - Permanent fix: set tier to the band matching the numbers in both rows — with ft 6.0/sdFT 17.5 the consistent band is the E-adjacent class; if NBA is intended to keep tighter thresholds, lower ft/h1/h2/team to the A-band values instead. Decide one: either `tier: "E"` at 16731-16732 or thresholds matching "A". Test: re-run the tier/threshold monotonicity sweep; assert 0 contradictions; assert bbRetuneRule("nba","ft").slot === intended.
   - Improvement after the fix: tier classification is internally consistent, and future retune-rule changes cannot silently misapply an elite-tier multiplier to the NBA rows.



Issue 54 :
1. [Medium] [SILENT FAILURE] IndexedDB blocked-open/error/timeout permanently poisons the durable-store promise for the whole session

- Location: index.html, openDb() lines 69-87: `if (dbP) return dbP;` (70); onerror (85) and onblocked (86) call `fin(null)` WITHOUT clearing dbP; the 7 s timeout (78) likewise; onsuccess only clears dbP inside onversionchange (83). The PWA workspace has an independent copy of the same pattern (~54737 region).
   - Why it's an issue: After any blocked/error/timeout open, every later openDb()/tx() gets the cached null promise for the whole session even though a fresh open would likely succeed - a transient event becomes a permanent outage.
   - Proof: Hand-computed: open fires onblocked (another tab holds an old version) -> fin(null), dbP still set (resolving null) -> all subsequent writes skip IndexedDB until reload.
   - Damage to the engine: Durable history writes silently fall back (or vanish) for the entire session after one transient open failure; user data written in that window never reaches IndexedDB.
   - Permanent fix: Set `dbP = null` in onerror, onblocked and the timeout path before `fin(null)` so the next call retries the open; apply the same reset to the PWA workspace copy for parity. Test: force onerror; assert a subsequent openDb() attempts a fresh open and succeeds; normal open/close flows unchanged.
   - Improvement after the fix: A failed IndexedDB open is retryable instead of poisoning the session.



Issue 55 :
1. [Medium] [SILENT FAILURE] Learner DB init promise stays cached after close/open failure - later calls report success while the DB handle is null

- Location: index.html, bbALInit lines 47474-47575: `if (bbALInitPromise) return bbALInitPromise;` (47475); req.onerror (47507-47518) resolves false WITHOUT clearing bbALInitPromise; no onblocked handler, no open timeout; onversionchange (47522) closes the db, sets `bbALDB = null`, dbStatus = "closed", but leaves bbALInitPromise resolved true.
   - Why it's an issue: After an upgrade in another tab (onversionchange) or a first-open error, every later bbALInit() call reports success while bbALDB is null, so writes fall to the fallback queue while callers believe IndexedDB is active; the learner never reopens for the session.
   - Proof: Hand-computed: another tab upgrades the DB -> onversionchange closes here -> bbALInit() returns the cached resolved-true promise -> bbALPutBatch sees bbALDB null -> fallback queue, no error.
   - Damage to the engine: Learner persistence silently degrades for the whole session after a routine multi-tab upgrade, and the reported store status is wrong.
   - Permanent fix: Clear bbALInitPromise in req.onerror and in onversionchange; add an onblocked handler and a bounded open timeout that clear the promise and close late results. Test: trigger onversionchange; assert the next bbALInit() performs a fresh open; force req.onerror and assert the promise is cleared and a retry is possible.
   - Improvement after the fix: The learner recovers from transient DB unavailability instead of staying closed all session.



Issue 56 :
1. [Medium] [CONFIRMED BUG] Coerce-then-validate on period scores fabricates zero-point quarters and halves in three ingestion paths

- Location: index.html, bbStoreIngest `per` lambda line 2428 with bbRegScore presence filter 2298-2332 (`v == null || String(v).trim() === ""` treated as absent; sum check only when `presentPeriods === periods`); bbFirstHalfFromScore lines 595-609: `const p1 = Number(sc.period1), p2 = Number(sc.period2);` then `if (!Number.isInteger(p1) || p1 < 0 || ...) return NaN;` - `Number(null)=0`, `Number("")=0` pass; reach path: extractH2HFromPastedEvents (12365-12421) gates validity only on Number.isFinite of the converted halves while ssSofaNormalizeScore (10497-10513) preserves null/blank period values.
   - Why it's an issue: Explicit `null`/`""` period values are coerced to 0 and accepted as genuine zero-point quarters: `per({period1:null,period2:25,period3:25,period4:50})` -> `[0,25,25,50]` (absent keys correctly stay null), and `bbFirstHalfFromScore({period1:null, period2:30})` -> firstHalf = 30. bbRegScore's sum check cannot fire because not all periods are "present" under its own convention.
   - Proof: Executed (node): the two cases above; a record with period1=null and normaltime = Q2+Q3+Q4 passes ingestion and stores a fabricated zero quarter; the pasted-H2H importer produces a valid-looking H1 from a null second quarter.
   - Damage to the engine: Fabricated zero quarters/halves enter the quarter store, team form and H2H series, deflating period averages and shifting period-market edges whenever a feed leaves a period field null instead of absent.
   - Permanent fix: Guard every period coercion with the engine's own presence test before converting: `raw == null || String(raw).trim() === "" ? null : Number(raw)` in the `per` lambda (2428), and in bbFirstHalfFromScore return NaN when `sc.period1 == null || String(sc.period1).trim() === ""` (and period2 for 4-period leagues) before Number(). Test: `per({period1:null,...})` must store null (not 0); `bbFirstHalfFromScore({period1:null, period2:30})` must return NaN; absent-key and real-zero behaviour unchanged; the source regression assertion at 42192 passes.
   - Improvement after the fix: Missing period scores surface as missing data; fabricated zero periods and halves disappear from every ingestion path.



Issue 57 :
1. [Medium] [DATA INTEGRITY RISK] A failed localStorage fallback write deletes the previous durable history copy

- Location: index.html, writeBigLs lines 179-183: `try { lsSet(k, c); } catch (_e) { try { origRem.call(ls, k); } catch (_f) {} }` - on lsSet failure (quota) the catch deletes the EXISTING key. Reachability: writeBigIdb (171-178) calls writeBigLs on `!ok`; the bigLsTimer path (167-169) calls it for every BIG key when `!st.idbOk`.
   - Why it's an issue: Quota failure means the NEW value could not be stored; deleting the OLD stored copy destroys the last durable snapshot for no benefit (the failed write already threw; bigMem retains the value in-page only). After reload with an IDB failure, `getBig()` (185-188) reads bigMem first, then ls - the data is gone.
   - Proof: Hand-computed: quota exceeded -> lsSet throws -> origRem removes the old snapshot -> reload with IDB unavailable -> ls read misses -> history lost.
   - Damage to the engine: The safety fallback designed to survive IndexedDB failure itself destroys the last durable copy exactly when storage is failing.
   - Permanent fix: Never delete on a failed replacement: replace the catch body with `st.error = "ls_write_failed";` (record the failure, keep the old value). Test: force lsSet to throw; assert the previous localStorage snapshot is still readable after the failed write; normal writes unchanged.
   - Improvement after the fix: The localStorage fallback preserves the newest successful durable copy under quota pressure instead of erasing it.



Issue 58 :
1. [Medium] [SILENT FAILURE] History savers report "IndexedDB" persistence before the queued write commits, and the exported flush() never flushes the BIG stores

- Location: index.html, four sites sharing one root cause (`setBig`+`idbOk` used as a commit receipt): exported flush line 487 `flush: function () { return Promise.all([flushDirty(), flushLedger()]); }` - no `writeBigIdb()` for BB_TEAM_RESULTS_V1/BB_QX_STORE_V1; histStoreWriteRaw 50813-50819 does `setBig(...)` (which only schedules a 1200 ms delayed write via scheduleBigWrites 162-169), then `await window.bbDurable.flush()` and returns `"IndexedDB"` unconditionally; bbQxStoreSave 5205-5216 (`durableOk = window.bbDurable.setBig(...)`, `durableReady = ds.idbOk`, early return with `backend = "IndexedDB"; persisted = true;`); bbStoreSave 2278-2284 (identical pattern).
   - Why it's an issue: "persisted = true" is reported with zero transactions awaited. Mitigations exist (visibilitychange/pagehide handlers flush BIG keys at 482-483; hydrate drains bigPending through mergeStores at 224-231; setBig stores the value in bigMem synchronously so in-session reads never miss), so the loss window is a crash/kill within ~1.2 s of the write or an abnormal exit before pagehide - but the reported status is still a lie, and the honest string ("IndexedDB pending - localStorage", 5218) exists in the fallback path proving the authors knew queued is not committed.
   - Proof: Hand-computed: bbQxStoreSave -> setBig queues (true) + idbOk true -> early return persisted=true -> crash at t+0.5 s -> nothing written to IndexedDB, report said it was.
   - Damage to the engine: Recent history writes can be lost on crash/kill while the UI and logs claim IndexedDB persistence; users trust a durability that does not yet exist.
   - Permanent fix: One decided change: make flush() drain the BIG stores (`Promise.all([flushDirty(), flushLedger(), writeBigIdb("BB_TEAM_RESULTS_V1"), writeBigIdb("BB_QX_STORE_V1")])`), and in histStoreWriteRaw/bbQxStoreSave/bbStoreSave only set `backend = "IndexedDB"; persisted = true;` after a real `writeBigIdb` completion; keep the existing localStorage fallback path for the queued state. Test: call histStoreWriteRaw then flush() and assert the IndexedDB records exist before flush resolves; kill the page immediately after a save without pagehide and confirm the localStorage fallback copy exists.
   - Improvement after the fix: Persistence claims are backed by committed writes; the crash window shrinks to the localStorage fallback.



Issue 59 :
1. [Medium] [DATA INTEGRITY RISK] Concurrent tabs last-write-wins full history snapshots into IndexedDB, silently dropping the loser's games

- Location: index.html, writeBigIdb lines 171-178: a single full-key `put({ v: v, t: now() }, k)` - no read, no merge. Two tabs holding different snapshots of BB_TEAM_RESULTS_V1/BB_QX_STORE_V1 race; the loser's games silently vanish from durable history. Contrast: hydrate() DOES merge (`mergeStores([parse(big[k]), parse(lsGet(k)), parse(bigPending[k])])`, line 225), proving merge-on-write was the intended pattern.
   - Why it's an issue: The `storage` event listener only sees localStorage writes, not another tab's IndexedDB writes, so nothing reconciles the two snapshots; last write wins and erases the other tab's accumulated games.
   - Proof: Hand-computed: tab A ingests game X, tab B ingests game Y; B's put lands last -> durable store contains B's snapshot only; game X is gone from durable history after reload.
   - Damage to the engine: Multi-tab sessions (common when cross-checking fixtures) permanently lose history records; learning data silently shrinks.
   - Permanent fix: Inside writeBigIdb do get + mergeStores + put in ONE readwrite transaction (IndexedDB transaction semantics keep the get->put atomic against the other tab's transaction); mergeStores' existing union-by-ID behaviour is correct for append-mostly games. Test: simulate two writers with disjoint game sets; assert the final store contains both; a same-ID conflict resolves to the newer `t`.
   - Improvement after the fix: Concurrent tabs merge their history instead of erasing each other.



Issue 60 :
1. [Medium] [LIKELY BUG] Signal model parameters fail open to the all-time fit when no prediction cutoff resolves

- Location: index.html, lines 737-745: `if (Number.isFinite(_cutoffMs)) learned = bbSignalLearnedAt(_cutoffMs); else if (_replay) learned = {};` - with no cutoff and no replay, the latest all-time fit (`bbSignalLearned()`) is kept. `bbResolvePredictionCutoffMs` (35262-35277) returns null only when neither `resolvePredictionAsOf`/context nor fixture meta yields a parseable time (all 9 meta fields checked).
   - Why it's an issue: For a genuinely future event the latest fit is exactly what `bbSignalLearnedAt(eventTime)` would select (no settled outcome can postdate a future event), so the live path does not leak; but a historical prediction whose event time is absent from context AND all meta fields is evaluated with the latest all-time fit - a leak path for replay/historical evaluation that depends on missing data.
   - Proof: Hand-computed code path: replay record with no parseable event time -> `_cutoffMs` NaN -> `_replay` false -> latest fit applied to a historical prediction - parameters learned from results after that prediction influence its evaluation.
   - Damage to the engine: Historical evaluations of records with missing event times are biased by later-learned parameters; the live path is unaffected.
   - Permanent fix: Fail closed when no cutoff resolves: `learned = Number.isFinite(_cutoffMs) ? bbSignalLearnedAt(_cutoffMs) : {};` - this cannot regress the live path (identical selection when a cutoff exists). Test: run the signal path with an unresolvable cutoff in replay mode and assert an empty (all-time-free) parameter set is used; run with a normal future fixture and assert identical parameters to before the change.
   - Improvement after the fix: No prediction is ever evaluated with parameters that require future information to select.



Issue 61 :
1. [Medium] [SILENT FAILURE] Imports and restores announce completion before the batch writes commit

- Location: index.html, bbALMergeIncoming 49733-49744: synchronous; calls `sv(inc)` (= bbALPutBatch/bbALSaveBatch) without returning/awaiting its promise - the result is discarded in both the new-batch and merged branches; bbALImportFile 49761-49775: the stream callback calls it without awaiting a save, then `alert(bbALAfterMerge(...))` fires after parsing ends; full-backup restore 435-441 invokes `window.bbALImportFile({ files: [blob], value: "" })` without await and returns an already-resolved promise.
   - Why it's an issue: Completion is announced (alert/reload) while IndexedDB writes are still in flight. The multi-file path polls ID-presence-in-memory and runs `drainMainLedger(120000)` (which compares COUNTS, not IDs) before reload - so the final reload can still beat the last commit.
   - Proof: Hand-computed: import 200 batches; parse ends -> alert fires; the last bbALPutBatch transaction commits 50 ms later; a reload triggered by the user at alert time loses the tail batches from IndexedDB (memory copy dies with the page).
   - Damage to the engine: Imported calibration/training data can be silently lost on the reload the import itself advises, leaving a partial ledger with no error.
   - Permanent fix: Make bbALMergeIncoming async and await every `sv()`; in bbALImportFile await the merge before the completion alert; assign the import promise to `p` in the full-backup restore and return it so the reload waits. The signature change is contained (grep-verified: the only call sites are inside bbALImportFile's awaited callback). Test: import a large backup and assert the completion alert fires only after all batch writes resolve; simulate a slow IDB write and confirm the reload waits.
   - Improvement after the fix: Import completion means durable completion.



Issue 62 :
1. [Medium] [PERFORMANCE RISK] Concurrent margin-gate runs bypass the busy guard across async init, and the heavy lock provides no same-name mutual exclusion

- Location: index.html, lines 49417-49423: busy check -> `await bbALInit()` -> `await bbDurable.ready()` -> `bbHeavy.acquire("al-margin")` -> `bbALMarginBusy = true` - the check-then-act gap spans two awaits. bbHeavy (line 9): `acquire: function (name) { ... if (owner && owner !== name && t - at < 120000) return false; owner = name; ... }` - a second acquire by the SAME name always succeeds. Bonus defect: in the acquire-failure branch (49421) `bbALMarginBusy = false;` clears a flag that was never set true.
   - Why it's an issue: Two callers released from init together both acquire, both run the full lab, both save `g_bbAL.marginGateLab`, and either finally clears the shared bbALMarginBusy while the other still runs.
   - Proof: Hand-computed: timer path (bbALScheduleMarginGateLab 49483) and a manual invocation both pass the busy check, await init, then both acquire (same name -> always allowed) -> duplicate full lab runs and a prematurely cleared busy flag.
   - Damage to the engine: Duplicate expensive lab runs (main-thread blocking, doubled compute), last-writer-wins on the saved lab, and inconsistent busy-state reporting.
   - Permanent fix: Re-check `bbALMarginBusy` synchronously with the acquire after all awaits (single check-then-set with no await between), and remove the stray `bbALMarginBusy = false;` from the acquire-failure branch. Test: invoke the margin gate twice concurrently during a slow init; assert exactly one full lab run and one busy flag lifecycle.
   - Improvement after the fix: The margin-gate lab runs exclusively; its busy state is truthful.



Issue 63 :
1. [Medium] [SILENT FAILURE] OMEGA KV checkpoint writes have no cross-backend fallback, callers ignore the failure, and the read side never consults the recovery copy once IndexedDB opens

- Location: index.html, kvOpen/kvSet/kvGet lines 50768-50769: kvOpen caches `kvReady` permanently (an error/blocked open caches null forever; onblocked resolving null converts "temporarily blocked" into "permanently fallback"); kvSet no-db path swallows localStorage failure (`catch (_e) {} return;`) and the IDB path resolves false on tx error WITHOUT attempting the localStorage fallback (`tx.onerror = () => res(false); catch -> res(false)`); kvGet with an open database returns null on IDB miss/error and never reads the `BB_OMEGA_KV_<key>` fallback copy. Every caller (`await kvSet(...)` at 50961, 50972, 50978, 51352, 51353, 51356, 51771 - grep-verified) inspects nothing.
   - Why it's an issue: One KV design gap with three failure halves: writes can silently fail with no fallback attempted, callers ignore the returned false, and a checkpoint saved during an outage (via the !db fallback branch) becomes permanently invisible once the DB later opens.
   - Proof: Hand-computed: IDB open, tx fails -> kvSet resolves false, no localStorage write -> caller continues; checkpoint lost. Reverse: DB closed at write time -> localStorage copy written; DB opens later -> kvGet returns null on the IDB miss and never reads that copy.
   - Damage to the engine: `verifiedHistoricalRecoveryV3` and `memtab` backtest checkpoints can be silently lost or orphaned; long recovery jobs restart from zero after reload.
   - Permanent fix: Replace kvSet with: try IDB first, fall back to localStorage on ANY IDB failure, return true only when a backend retained the value; replace kvGet to consult the localStorage fallback on IDB miss/error and migrate it to IDB on MISS only (never overwrite a newer IDB record; keep the fallback copy until the migration write commits); make the runLab checkpoint caller honour the boolean (log + count failures). Test: force a tx error and assert the localStorage fallback is written and kvSet returns true; save during a closed DB, open the DB, and assert kvGet recovers and migrates the fallback copy; a newer IDB record must never be overwritten by the fallback.
   - Improvement after the fix: OMEGA checkpoints survive backend transitions in both directions and failures are observable.



Issue 64 :
1. [Medium] [DATA INTEGRITY RISK] Missing tracker snapshot dates are cached as empty packs stamped with the current manifest revision and never re-fetched

- Location: index.html, bbTk3LoadMissingSnapshots line 26461: `b.forEach((d) => { packs[d] = data.snaps[d] || {}; cacheRec.days[d] = { rev: m.snaps[d].rev, text: JSON.stringify(packs[d]) }; cacheDirty = true; });` - a date omitted from `data.snaps` is cached as `{}` stamped with the CURRENT manifest revision; the cache-check at 26450-26453 accepts any entry whose `rev === m.snaps[d].rev` with string text, so the poisoned pack is served on every subsequent run.
   - Why it's an issue: The guard `if (!res.ok || !data || !data.snaps) break;` only protects a fully missing snaps object; a partial `{snaps:{otherDay:...}}` response poisons every other requested date until the server bumps the revision.
   - Proof: Hand-computed: request days [d1,d2]; server returns snaps:{d1:...} only -> packs[d2] = {} cached with d2's current rev -> every later run serves the empty pack for d2 without refetching.
   - Damage to the engine: Snapshot evidence (audit/replay context attached to restored picks) is permanently missing for the affected dates while appearing present in the cache.
   - Permanent fix: Cache only dates explicitly present in the response: inside the forEach use `if (!Object.prototype.hasOwnProperty.call(data.snaps, d)) return;` and skip non-object packs. Test: stub a partial snaps response; assert the missing date is NOT cached and is retried on the next run; present dates cache as before.
   - Improvement after the fix: Missing snapshots are re-fetched instead of being cached as empty.



Issue 65 :
1. [Medium] [DATA INTEGRITY RISK] The storage-freedom cleanup deletes OMEGA KV fallback checkpoints - the only copy when IndexedDB is unavailable

- Location: index.html, bbFreeStorage line 2246: `keys.forEach(function (k) { if (k && (k.indexOf("BB_OMEGA_KV_") === 0 || k === "engineVolCache_v1" || k.indexOf("snapshot_") === 0)) { try { localStorage.removeItem(k); } ... } });` vs the durable wrapper's SKIP_PREFIX at line 53 `["BB_OMEGA_KV_", "snapshot_", "BB_DUR_"]` - the durable layer deliberately excludes the prefix from mirroring, and kvSet's !db fallback (50769) uses exactly that prefix, including `BB_OMEGA_KV_verifiedHistoricalRecoveryV3` and `BB_OMEGA_KV_memtab`.
   - Why it's an issue: When the KV DB is unavailable, the localStorage fallback copy is the ONLY copy - and cleanup destroys it. Reachability: bbStoreSave calls `bbFreeStorage({ skipTeamStore: true })` on quota-failure retries (2287) and the automatic storage steward invokes it under pressure (51672-51675) - quota pressure is exactly when checkpoints matter most.
   - Proof: Hand-computed: KV DB closed -> checkpoint written to localStorage -> storage pressure -> bbFreeStorage removes BB_OMEGA_KV_* -> recovery checkpoint gone.
   - Damage to the engine: Long recovery/backtest progress is destroyed under storage pressure; the checkpoint system's own durability design is defeated by the cleanup pass.
   - Permanent fix: Remove `BB_OMEGA_KV_` from the deletion condition at 2246 (the prefix keys are checkpoints, not reclaimable cache; the durable wrapper already treats the prefix as protected). Test: seed a BB_OMEGA_KV_ checkpoint, run bbFreeStorage, assert the key survives; reclaimable keys are still removed.
   - Improvement after the fix: Storage cleanup can no longer destroy the KV fallback checkpoints.



Issue 66 :
1. [Medium] [CONFIRMED BUG] SofaScore paste ingestion writes records into the shared history store BEFORE league/gender validation runs

- Location: index.html, lines 12103-12104: `let events = ssExtractPastedEvents(parsed); try { bbStoreIngest(events, "paste " + side); } catch (_bbSI) {}` - ingestion precedes `ssFilterEventsToSelectedLeague` (12118) and the gender/competition checks (12135+); the empty catch hides any ingestion failure; the later re-assignment `events = applied.events` (12110) shows the pre-validation array can even be the WRONG array (search-paste path).
   - Why it's an issue: A rejected paste still mutates the shared history store. Mitigation found on verification: ingested records carry their own competition id (`ut`, 2432) and consumers filter by the active namespace (`__bbQxActiveNamespace`, 2460) or league/season on read, so foreign records are mostly inert - the residual risks are unfiltered consumers, store bloat, and the integrity violation of rejected data being silently written.
   - Proof: Hand-computed: paste a women's-competition result set while a men's league is selected -> records ingested -> validation rejects the paste for the UI, but the store now holds the foreign records.
   - Damage to the engine: Rejected pastes silently write data into shared history; over time rejected-competition records bloat the store and any consumer that does not filter by namespace sees contaminated rows.
   - Permanent fix: Move `bbStoreIngest` after all validation and ingest only the accepted array: apply ssFilterEventsToSelectedLeague and the gender/competition checks first, then `bbStoreIngest(applied.events, "paste " + side)`; remove the empty catch (let failures surface). Test: paste a mismatched-competition result set and assert the store is unchanged; a matching paste must ingest exactly the accepted records.
   - Improvement after the fix: Only validated records reach the shared store, and ingestion failures are visible.



Issue 67 :
1. [Medium] [CONFIRMED BUG] The later duplicate applyTunerProposalFromUI definition treats failure objects as success

- Location: index.html, first definition lines 13773-13798 (correct): `const result = applyTunerProposal(league); if (!result.ok) { engineDebug(...); alert("Apply failed: " + result.reason); return; }` vs the overriding duplicate lines 13868-13881: `if (applyTunerProposal(league)) { if (typeof renderConfigsPanel === "function") renderConfigsPanel(); }` - `applyTunerProposal` returns `{ok:true,...}` OR `{ok:false,reason}` (13725-13727, 13645-13650); both are truthy, so failure renders as success and the error path is dead; the override also drops the `getStoredTunerProposalRaw` guard.
   - Why it's an issue: Classic duplicate-definition override (later wins): the surviving handler loses the error contract of the earlier one, so a failed parameter promotion silently looks applied.
   - Proof: Hand-computed: proposal with a failing precondition -> applyTunerProposal returns {ok:false,...} -> truthy -> renderConfigsPanel() runs and the user sees the panel as if applied.
   - Damage to the engine: Failed parameter promotions are invisible; the configs panel state and the actual parameter state diverge while the user believes the apply succeeded.
   - Permanent fix: Delete the later duplicate (13868-13881) so the earlier result-inspecting handler (13773-13798) is the only definition. Test: force a failing proposal; assert the "Apply failed" alert fires and no re-render masks the failure; a valid proposal must apply and render as before.
   - Improvement after the fix: One handler with the original error contract; failed applies are reported as failures.



Issue 68 :
1. [Medium] [CONFIRMED BUG] runRetrospectiveAnalysis always exits through the always-defined disabled-learner stub - the entire retrospective scoring path never executes

- Location: index.html, line 16155-16156: `async function runRetrospectiveAnalysis(pick) { if (typeof bbLrScheduleRefresh === "function") { bbLrScheduleRefresh(); return; }` and lines 20100-20103: `function bbLrScheduleRefresh() { ... clearTimeout ...; g_bbLrTimer = null; return null; }` - the disabled-learner stub is ALWAYS defined, so the typeof guard is always true and the function returns before reading `pick.snapshot`.
   - Why it's an issue: The stub's existence defeats the guard. Reachability: live callers at 29918 and 30902 (`await runRetrospectiveAnalysis(...)`) - settlement-time paths. The entire retrospective body (including its `updateCandidateScore` caller) never executes.
   - Proof: Hand-computed: settle any pick -> runRetrospectiveAnalysis -> typeof check true -> stub called -> return; no snapshot processing, no candidate score update.
   - Damage to the engine: A whole scoring path is silently skipped on every settlement while appearing wired in; candidate scores never receive retrospective updates, weakening the tuner's evidence.
   - Permanent fix: Await the scheduler result and continue when the learner is disabled: replace the early return with `if (typeof bbLrScheduleRefresh === "function") { await bbLrScheduleRefresh(); }` (the stub returns null, so `await` proceeds immediately) and let the function body run. Test: settle a pick with the learner stub present; assert the retrospective body executes and updateCandidateScore is reached; with the full learner active, assert the scheduler path is used and the body still completes.
   - Improvement after the fix: Retrospective analysis actually runs at settlement time regardless of learner mode.



Issue 69 :
1. [Medium] [DESIGN FLAW] withRaidTimeout lets the timed-out operation keep mutating shared state after the save hold is released

- Location: index.html, lines 21588-21595: the wrapper races a timer against the promise and never aborts the underlying work - on timeout `fn()` keeps running; lines 21663-21671: runStage catches the rejection, logs, and proceeds; the finally at 21698-21701 releases `g_bbRdSaveHold` while timed-out stages (e.g. refreshTrackedPickResults, which settles picks and writes tracker state) may still be in flight - a late settlement can land after the save hold is gone and after later stages (archive sweep) have run.
   - Why it's an issue: The timeout is cosmetic for the operation itself: shared state keeps mutating outside the stage's lifecycle window, producing inconsistent buckets/queues.
   - Proof: Hand-computed: refreshTrackedPickResults exceeds its budget -> runStage logs a timeout -> hold released -> the still-running settlement writes tracker state mid-archive-sweep.
   - Damage to the engine: Stage-ordered invariants (save hold, archive ordering) break under slow stages; settlement writes can interleave with sweeps.
   - Permanent fix: Give the wrapper an AbortController + post-await generation checks before every shared-state write inside the wrapped stages, and release `g_bbRdSaveHold` only after the stage settles or its cancellation is acknowledged. Test: force a stage timeout during a slow settlement; assert the late write is suppressed by the generation check and the hold is released only after acknowledgement.
   - Improvement after the fix: Timed-out stages can no longer mutate shared state outside the stage lifecycle.



Issue 70 :
1. [Medium] [CONFIRMED BUG] The second-half projection clears the manual input series before reading them, and the manual validity flags are hard-coded false

- Location: index.html, lines 37465-37469: `bbClearSecondHalfInputSeries();` runs BEFORE `bbReadH2InputSeries("a2HScored")` etc., so the reads always get ""; line 37470 hard-codes `var manualAValid = false, manualBValid = false;`, so the manual branch at 37499-37500 can never execute.
   - Why it's an issue: The manual second-half input route is dead (flags never true) and destructive (user-entered series are erased on every calculation run).
   - Proof: Hand-computed: enter H2 series for both sides, run the projection -> fields emptied, manual flags false -> result `team_ids_unresolved` when ids are missing; the manual branch is unreachable.
   - Damage to the engine: Users cannot supply manual second-half data at all, and their input is silently destroyed by the very function meant to consume it.
   - Permanent fix: Read and validate the series FIRST, derive `manualAValid/manualBValid` from the validated series, and clear the inputs only on an explicit reset action (not inside the projection). Test: enter valid series, run the projection, and assert the manual branch executes with the entered values and the inputs are not wiped; the reset control must still clear them.
   - Improvement after the fix: Manual second-half input is a functioning route and survives calculation runs.



Issue 71 :
1. [Medium] [CONFIRMED BUG] OMEGA lab rows lack the `cap` field, so the walk-forward prior-play set is always empty and the lab evaluates without its trap context

- Location: index.html, labRows() lines 51080-51083: the row object has `b, m, mk, t, line, p0, thr, actual, played, baseRes, odds, teamA, teamB, roleA, league, competitionId` - enumerated, NO `cap`; consumer line 51335: `while (j < PR.length && PR[j].settledAt < rows[i].cap) { W.add(PR[j]); j++; }` - `rows[i].cap` is undefined -> every comparison false -> `W` never receives a play -> `W.best(...)`/`W.streak(...)` are always null/empty for all rows.
   - Why it's an issue: The lab's trap-suppression and prior-play analysis runs without any prior-play context, so its tuning conclusions do not represent the sequential policy the live engine follows.
   - Proof: Hand-computed: every row's cap undefined -> the while condition never true -> W empty -> all prior-play features null for every row.
   - Damage to the engine: Lab-derived parameters are tuned against an idealised (trap-free) history, so promoted configurations behave differently live where prior plays suppress picks.
   - Permanent fix: Add `cap: Number(b.capturedAtMs)` to the row object in labRows() (the source filter already guarantees `fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs`). Test: run the lab and assert W receives prior plays for rows with settled history before their cap; prior-play features are non-null and the promoted config reflects the sequential policy.
   - Improvement after the fix: The walk-forward lab evaluates rows with their real prior-play context.



Issue 72 :
1. [Medium] [PERFORMANCE RISK] Aggregate cache signatures miss in-place content changes, serving stale facts and a stale P10 index

- Location: index.html, line 51111: `key = raw.length + ":" + raw.slice(-40) + "|Q:" + ... + "|L:" + ledgerBatches.length + ":" + ledgerSettled + ":" + ledgerLatest;` and 51114: `if (FB && !force && FB.key === key) { FB.checkedAt = Date.now(); return FB; }` - a same-length mid-file score edit (99->98) with unchanged tail/counts/latest timestamps produces an identical key. Same for `stateSignature` (54435-5441: batches.length/latestCapture/latestSettle/lastTrainingAt only).
   - Why it's an issue: Provider score corrections re-ingest with the same digit counts and shape, so the cache key is unchanged and the stale aggregate is served indefinitely (the 5 s TTL re-check compares the same key).
   - Proof: Hand-computed: ledger row score 99 -> 98, same length, same tail 40 chars, same counts -> identical key -> cached FB returned on every load until reload.
   - Damage to the engine: Corrected scores never reach the OMEGA facts cache or the P10 index without a reload; downstream projections use the pre-correction values.
   - Permanent fix: Compute a cyrb53 hash over the full canonical content for the signature, keeping the existing 5 s throttle, and cache the hash per store revision so the full stringify does not run on every post-TTL load. Test: edit a mid-file score without changing length/tail; assert the signature changes and the cache refreshes; assert the 5 s throttle still suppresses redundant work.
   - Improvement after the fix: Score corrections invalidate the aggregates; stale cache serving on same-shape edits is gone.



Issue 73 :
1. [Medium] [SILENT FAILURE] PWA workspace saveNow clears the dirty flag and reports success even when both persistence backends fail

- Location: index.html, lines 54927-54946: `dirty = false; firstDirtyAt = 0;` executes BEFORE any persistence attempt; the localStorage write is wrapped with a lite-state retry that is itself swallowed (`catch (_lsFull) { try { localStorage.setItem(LS_KEY, safeStringify(liteState(state))); } catch (_lsLiteFull) {} }`); `persistIdb(state)` is fire-and-forget (`function persistIdb(state) { idbPut(state).catch(function () {}); }` at 54926); then `lastStateText = compare; return true;` runs unconditionally. Also `liteState` (54922-54924) includes `results` and `runtime`, so it is NOT a size-reduced fallback.
   - Why it's an issue: With both backends failing, the save reports true, the dirty flag is cleared, and the unchanged-fingerprint guard (`if (compare === lastStateText) return true;`) suppresses all retries of the identical state - data loss presented as success.
   - Proof: Hand-computed: quota exceeded on LS + IDB failure -> dirty=false, return true -> no retry ever scheduled -> workspace changes lost on reload.
   - Damage to the engine: The PWA workspace silently loses user edits under dual-backend failure while reporting every save as successful.
   - Permanent fix: Persist first and clear dirty/lastStateText only after a backend confirms: attempt the IDB write awaited and checked, keep the existing full-then-lite localStorage ordering, and set `dirty=false; lastStateText=compare; return true;` only when at least one backend succeeded; make persistIdb report success. Test: force both backends to fail; assert saveNow returns false, the dirty flag survives, and a retry is attempted; a working backend must behave exactly as before.
   - Improvement after the fix: Workspace saves are honest; failed persistence keeps the dirty state so writes are retried.



Issue 74 :
1. [Medium] [CONFIRMED BUG] Missing ESPN live scores are coerced to 0 and partial clock-frozen updates erase the other side's known score

- Location: index.html, lines 26905-26906: `const _pHomeScore = _pHome ? parseFloat(_pHome.score) || 0 : null;` (and the away twin) - a present competitor with undefined/null/"" score becomes 0; the full-replace branch (26910-26926) writes it into `g_liveGameStatus` and the renderer's finite check passes -> a fabricated "0 : 0" displays; lines 26933-26940: the clock-frozen update branch replaces BOTH sides whenever `_pHomeScore !== null`, so an away-competitor-missing update assigns `existing.awayScore = null`, erasing a known away score; the same `parseFloat(...) || 0` pattern at 31170-31171 in refreshTrackedPickResults.
   - Why it's an issue: Absent live scores are indistinguishable from real zeros, and partial updates destroy the opposite side's data. Settlement helpers read `g_liveGameStatus` scores, so fabricated 0s can feed premature settlement checks.
   - Proof: Hand-computed: update carries home competitor with score "" -> _pHomeScore = 0 -> displayed "0 : 0" for a not-started game; a clock-frozen update with only the home competitor -> awayScore overwritten null.
   - Damage to the engine: Displayed live scores are wrong for not-started/partially-updated games, and erased sides corrupt settlement helper inputs.
   - Permanent fix: Use a presence-aware helper (`bbParseTrackedLiveScore`: return null for missing/blank, the number otherwise) and preserve the existing side on partial updates (assign a side only when its competitor/score is present); genuine 0 stays 0. Test: a partial update must keep the absent side's previous score; a not-started game must display no score (not 0 : 0); a real 0 must still display.
   - Improvement after the fix: Live score display and settlement inputs distinguish "no score yet" from "score is 0".



Issue 75 :
1. [Medium] [CONFIRMED BUG] The threshold trainer requests family buckets that the bucket mapper never produces - team-total, 1H-team-total, quarter and qext thresholds never learn

- Location: index.html, bbALBucket lines 47141-47144: `return BB_AL_MARKETS.has(mk) ? mk : null` - exact child keys only (47013-47018: ft, h1, h2, team_a, team_b, h1_team_a, h1_team_b, q1-q4, q1_team_a, q1_team_b, hq, lq, winner, handicap); the trainer's request at 49543: `thresholdBuckets = ["ft","h1","team","h1team","winner","quarter","qext"]` - the four family names can never equal a bbALBucket result, so bbALGetThresholdEvents (48688-48693: `bbALBucket(m.marketKey) === bucket`) collects 0 events for team/h1team/quarter/qext forever. The runtime APPLICATION path groups child keys into exactly those family names (52597: `/^h1_team_/.test(mk)?"h1team"`, `/^team_/? "team"`, `/^q[1-4]$/ "quarter"`, `/^q1_team_/ "qext"`).
   - Why it's an issue: The trainer and the applier use different bucket vocabularies; the applier's family grouping proves the families are the intended contract, and the trainer's mapping is the defect (sibling disagreement). Four threshold families are permanently starved of training events.
   - Proof: Hand-computed: `bbALBucket("team_a")` = "team_a" (never "team"); the requested bucket "team" collects zero events; the applier expects family "team" multipliers that were never trained.
   - Damage to the engine: Team-total, 1H-team-total, quarter and qext threshold calibration never runs; those markets run on untrained thresholds while the system believes they are learned.
   - Permanent fix: In bbALBucket map child keys to their families using the same regexes as the application path (team_*, h1_team_*, q1-4, q1_team_* -> quarter/qext), and average legacy child-key multipliers in bbALActiveMultiplier. Test: seed events for team_a and team_b; assert bbALGetThresholdEvents("team") returns them; assert the applier consumes the trained family multipliers.
   - Improvement after the fix: Trainer and applier share one bucket vocabulary; all seven threshold families actually train.



Issue 76 :
1. [Medium] [CONFIRMED BUG] SofaScore canonical-game filter discards valid FT/H1/H2 games when quarter splits are missing

- Location: index.html, lines 10683-10701: `_sofaCompleteSameGame` requires valid halves AND, for 4-period leagues, four quarters reconciling to the regulation totals; 10702-10706: `const _sofaCanonicalGames = games.filter(_sofaCompleteSameGame).slice(0,5); const ftRows = _sofaCanonicalGames; const h1Rows = _sofaCanonicalGames; const h2Rows = _sofaCanonicalGames;` - one maximal filter gates every market history.
   - Why it's an issue: A game with verified FT and H1/H2 but absent quarters (h1Valid true, qValid false -> q fields null, 10667-10670) is excluded from FT/H1/H2 histories too, despite those values being independently validated at 10648-10655. This is the opposite failure of zero-fabrication: over-restriction.
   - Proof: Hand-computed: game with FT 100-95, H1 52-48, quarters null -> fails the quarter requirement -> excluded from ftRows/h1Rows/h2Rows although its FT and halves are fully valid.
   - Damage to the engine: SofaScore sample sizes shrink (the slice(0,5) then takes fewer valid games), weakening H2H/form evidence for every SofaScore-fed league; the loss is invisible because exclusion is silent.
   - Permanent fix: Replace the single maximal filter with per-market eligibility predicates: ftRows filtered by FT validity, halfRows by half validity, qRows by the strict quarter rule; keep slice(0,5) per series. Test: a game with valid FT/H1/H2 but no quarters must appear in ftRows/h1Rows/h2Rows and not in qRows; a game with invalid FT must appear nowhere.
   - Improvement after the fix: Each market history uses every game valid for that market instead of the strictest common denominator.



Issue 77 :
1. [Medium] [DATA INTEGRITY RISK] Reverse Intelligence deletes saved booking codes after transient lookup failures

- Location: index.html, revFetchCodes (46326-46331) collapses every bbSportyGetBookingCode failure to {code,error}; bbSportyGetBookingCode (46523-46536) throws on TRANSPORT failures too ("Could not read the SportyBet booking code: ..." for timeouts/5xx after its tries:3 retry) - only its message text distinguishes a definitive 404/invalid code; both refresh paths then delete on ANY error: revRefreshTotals 46356-46358 (`var failed = {}; got.forEach(function (g) { if (g.error) failed[g.code] = 1; }); if (Object.keys(failed).length) { revLoaded = revLoaded.filter(function (c) { return !failed[c]; }); revLoadedSave(); }`) and revShuffleBook 46435-46437 repeats it verbatim.
   - Why it's an issue: A transient worker outage persists the EMPTIED list (revLoadedSave), permanently destroying user-saved booking codes for a network hiccup.
   - Proof: Hand-computed: two saved codes; one lookup times out -> failed{code2} -> revLoaded keeps only code1 -> revLoadedSave persists the loss.
   - Damage to the engine: User-saved booking codes are irreversibly deleted by transient failures; the persistence makes a temporary outage permanent data loss.
   - Permanent fix: Never auto-delete on error - keep the codes, exclude errored responses from revCollect (already the case at 46344 `if (g.error) { notes.push(...); return; }`), and remove a code only via explicit user controls or a DEFINITIVE invalid/expired response (message matching 404/invalid/expired), never on transport failures. Test: stub a timeout on one code lookup and assert no code is removed and the emptied list is never persisted; a definitive invalid-code response must still be removable.
   - Improvement after the fix: Transient outages degrade gracefully; saved codes survive until they are definitively invalid or explicitly removed.



Issue 78 :
1. [Medium] [CONFIRMED BUG] Edge Lab accepts impossible fallback decimal odds into the Kelly divisor

- Location: index.html, loadS (53157-53160) accepts any finite stored number (`num(o[k]) != null ? Number(o[k]) : DEF[k]`); afterStake (53422-53428) saves any `v[k] > 0` (so defaultOdds 0.5 persists); estimate (53375-53376) assigns the fallback WITHOUT the domain check it applies to captured/closing prices: `if (cl > 1.01 && cl < 15) { odds = cl; src = "closing price"; } else odds = s.defaultOdds;`; kellyStake then divides by `b = odds - 1`.
   - Why it's an issue: A stored defaultOdds of 0.5 gives b = -0.5, flipping the Kelly sign; the module validates captured prices against the 1.01-15 domain but never validates its own fallback.
   - Proof: Executed (production functions extracted): with defaultOdds 0.5, estimate returned odds=0.5, kellyStake returned f=1.5 (an impossible >100% fraction - negative divisor flips the sign) and stake=1000, the entire bankroll, capped only by maxPct. With the sane default 1.9 the same pick prices normally.
   - Damage to the engine: A single bad stored setting converts the stake calculator into a bankroll-dumping recommendation; the sign flip inverts the edge test.
   - Permanent fix: Validate the fallback against the same 1.01-15 domain at load time and in afterStake: `num(o[k]) != null && num(o[k]) > 1.01 && num(o[k]) < 15 ? Number(o[k]) : DEF[k]`, and reject afterStake values outside the domain (keep DEF.defaultOdds = 1.9). Test: set defaultOdds 0.5 and reload - assert it falls back to 1.9 and kellyStake yields a sane fraction; a stored 1.9 must persist; captured odds inside the domain unchanged.
   - Improvement after the fix: The Kelly divisor always uses a physically possible price; stake recommendations cannot invert or exceed sane bounds through stored settings.



Issue 79 :
1. [Medium] [CONFIRMED BUG] Second-half H2H projection ignores provider-supplied H2 scores for two-period competitions, violating its own stated contract

- Location: index.html, lines 37291-37297: `_h2AForH2`/`_h2BForH2` are initialised NaN and only computed inside `if (_regPeriodsH2H === 4 && ...)` - for a two-period competition (getLeagueRegulationPeriods("USA_COLLEGE_BASKETBALL_CROWN") === 2, asserted at 32423) the h2 branch (37302-37310) always yields NaN and the row is dropped, even when the row carries direct `g.h2A`/`g.h2B`. The sibling bb710GateRowsFromGames (1655-1659) DOES consume direct H2 (`var directH2A = n(A ? g.h2A : g.h2B)` as the fallback when quarters are invalid) and the self-test at 32422 asserts "two-period H2H rows preserve provider-supplied H2 scores without inferring FT minus H1".
   - Why it's an issue: The projection path violates the stated two-period contract that the sibling gate implements; live consumer bbComputeSecondHalfProjection (37534-37547) can never reach its H2H minimum for two-period competitions and silently omits the H2H adjustment.
   - Proof: Hand-computed: three valid direct-H2 rows (h2A/h2B present) -> h2 arrays empty -> competitionVerified false -> H2H adjustment omitted; with a direct-score branch the rows yield A:[40,39,38].
   - Damage to the engine: Two-period competitions lose their H2H evidence entirely on this path - the adjustment is silently skipped and second-half projections run unadjusted.
   - Permanent fix: Add a strict direct-score branch BEFORE the four-period quarter branch: `if (bbStrictFinite(g.h2A) && bbStrictFinite(g.h2B) && Number(g.h2A) >= 0 && Number(g.h2B) >= 0 && Number.isSafeInteger(Number(g.h2A)) && Number.isSafeInteger(Number(g.h2B))) { _h2AForH2 = Number(g.h2A); _h2BForH2 = Number(g.h2B); }` - never infer FT-H1 (OT contamination); bbStrictFinite rejects booleans and accepts numeric strings, matching the sibling gate. Test: feed two-period rows with direct H2 and assert the arrays populate and the projection consumes them; four-period rows must behave exactly as before; rows without h2A/h2B must not infer from FT-H1.
   - Improvement after the fix: Two-period competitions preserve provider-supplied H2 scores as their own self-tests demand.



Issue 80 :
1. [Medium] [INCORRECT FORMULA] Engine Health Brier score compares unconditional win probability with decisive outcomes

- Location: index.html, lines 31267-31281: `const _outcome = _result === "win" ? 1 : _result === "loss" ? 0 : 0.5; const _wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null; ... brierContrib: _wp !== null ? Math.pow(_wp - _outcome, 2) : null` - the outcome recorded for win/loss rows is decisive-conditional, but `_wp` is the raw unconditional winProbability that includes push mass; the stored `decisiveWinProbability` (computed at 40643, persisted 38141-38143) is ignored. The sibling reference implementation calculateCalibrationMetrics (15453-15476) conditions first (`conditionalWin = pWin/(pWin+pLoss)`). Push rows also enter the aggregation with a synthetic 0.5 target (`_outcome ... : 0.5`).
   - Why it's an issue: The Brier contribution mixes an unconditional probability with a decisive outcome - two incompatible quantities; the sibling implementation proves the intended formula.
   - Proof: Executed (reproduced with the extracted expressions): winProbability=0.40, pushProbability=0.20 -> logged brier mean over a win+loss = (0.36+0.16)/2 = 0.26; correct decisive-conditional (0.40/0.80 = 0.50) gives 0.25 - and the direction of the error flips with the result.
   - Damage to the engine: Brier is 40% of the displayed engine-performance score; the metric is systematically distorted on integer-line picks and pushes, misdriving the retrain-cadence switch.
   - Permanent fix: Score the decisive-conditional probability: `_decisive = bbStrictFinite(p.decisiveWinProbability) ? Number(p.decisiveWinProbability) : (bbStrictFinite(p.winProbability) && bbStrictFinite(p.pushProbability) && p.pushProbability >= 0 && p.pushProbability < 1 ? Number(p.winProbability)/(1-Number(p.pushProbability)) : null)`; null brierContrib for push rows and rows with no derivable decisive probability. Test: the 0.40/0.20 win+loss case must yield mean 0.25; push rows must contribute nothing; legacy rows back-filled by the 38141-38143 reconstruction must be scored correctly.
   - Improvement after the fix: The dashboard Brier score measures decisive prediction quality with the same conditioning as the reference calibration implementation.



Issue 81 :
1. [Medium] [CONFIRMED BUG] ESPN H2H lookback windows use Math.min against the 2022 floor, widening the window instead of clamping it

- Location: bb-fetch.js, line 2605: `const minSeason = Math.min(currentSeason - lookbackYears, 2022);` - with Math.min the 2022 floor can only WIDEN the window: lookback 2 in 2027 scans 6 seasons, and a lookback >= currentSeason-2022 violates the 2022 hard floor entirely; the same inverted pattern at 1582 `lowS = Math.min(season - lookback, first)` in bbPrimeFromWorker.
   - Why it's an issue: The intended semantics are "no earlier than 2022 / the first available season" - a lower bound, which requires Math.max. Math.min turns the clamp into a floor-removal: the window grows and can reach seasons older than the hard floor.
   - Proof: Hand-computed: currentSeason 2027, lookback 2 -> Math.min(2025, 2022) = 2022 -> seasons 2022-2025 (6 seasons) instead of the intended 2025-2027 (3); with lookback 10 -> Math.min(2017, 2022) = 2017, breaching the 2022 floor.
   - Damage to the engine: ESPN H2H history is built from up to twice the intended seasons (and beyond the hard floor), mixing older-season form into recent-form gates; bbPrimeFromWorker likewise primes the wrong season span.
   - Permanent fix: `const minSeason = Math.max(currentSeason - lookbackYears, 2022);` at 2605 and `lowS = Math.max(season - lookback, first);` at 1582. Test: with currentSeason 2027 and lookback 2 assert minSeason 2025; with lookback 10 assert minSeason 2022 (floor respected); the primed season list matches the live request span.
   - Improvement after the fix: Lookback windows and priming cover exactly the intended seasons, bounded by the 2022 floor.



Issue 82 :
1. [Medium] [LIKELY BUG] NCAA opponent identity derives IDs from raw schedule name fields, so name-variant drift silently drops reciprocal H2H rows

- Location: bb-fetch.js, bbNCAAFetchHistory lines 3627-3628: `opponentName = bbNCAANormalizeName(opp.school || opp.schoolName || ...)`, `opponentId = bbNCAASyntheticTeamId(ctx.sport, division, opponentName)` - built from the RAW schedule name field, while team A/B ids are synthetic ids of the RESOLVED canonicalName; fetchNcaaH2H (3734-3789) requires exact equality `String(ra.opponentId) === bId` and `String(rb.opponentId) === aId` (3762, 3764).
   - Why it's an issue: When an opponent's schedule name variant differs from the canonical name used at resolve time, the two synthetic FNV ids differ and the row pair silently fails the reciprocal check - the H2H candidate is dropped even though both rows describe the same meeting.
   - Proof: Hand-computed: resolve yields canonicalName "Miami (FL) Hurricanes" but schedule rows name the opponent "Miami Hurricanes" -> two different FNV ids -> neither reciprocal equality holds -> candidate dropped.
   - Damage to the engine: Legitimate NCAA H2H meetings silently disappear whenever name variants disagree, shrinking or emptying H2H evidence for common rivalry/alias pairs.
   - Permanent fix: Seed `window.__bbNcaaSyntheticIds` with every name variant of a resolved team inside bbNCAAResolvePair right after idA/idB are computed, so all variants of one team map to one synthetic id before any history fetch. Test: resolve a pair with known name variants; assert all variants produce the same synthetic id and a history fetch containing both spellings yields the reciprocal H2H row.
   - Improvement after the fix: NCAA H2H matching survives name-variant drift instead of dropping real meetings.



Issue 83 :
1. [Medium] [DATA INTEGRITY RISK] Tracker v3 cache is mutated concurrently by fetch and push with no lock and is persisted only after the last batch

- Location: bb-fetch.js, bbTk3FetchServerState (549-582): mutates the cache object across awaits (delete removed 560, chunk writes 568) then `g_bbTk3Cache = cache` (572); bbTk3PushDelta (593-698): takes `cache = g_bbTk3Cache` (595) and mutates it in place per batch (bbTk3ApplyAccepted 689, delete filters 692-693, rev updates 696-698), persisting only `await bbTk3CacheWrite(cache)` at 698.
   - Why it's an issue: If FetchServerState re-reads the cache from bbTk3CacheRead (a different object) while a push is in flight, line 572 clobbers the push's accepted picks with the older object; a mid-push failure/crash also loses all accepted-but-unpersisted batch mutations (the server has them, and a later refetch heals - but until then local state diverges).
   - Proof: Hand-computed: push in flight applies accepted picks to the live cache object; a concurrent fetch swaps g_bbTk3Cache to a fresh pre-push object; the push's final rev writes land on the orphaned object -> accepted picks absent from the persisted cache.
   - Damage to the engine: Under concurrent hydration/push the local cache can lose accepted picks or revs, causing redundant refetches, duplicate pushes, or state flapping until the next full refetch.
   - Permanent fix: Serialise both entry points through a single promise chain (`bbTk3Serial` wrapping FetchServerState and PushDelta) and persist per batch instead of only after the last one. Test: run a fetch and a push concurrently; assert serialized execution (no interleaved cache mutation) and that each accepted batch is persisted; kill mid-push and assert the completed batches are in the persisted cache.
   - Improvement after the fix: Tracker v3 cache state is single-writer and crash-consistent per batch.



Issue 84 :
1. [Medium] [CONFIRMED BUG] The four provider cores reset shared DOM state BEFORE the stale-request test, so a losing run wipes a winning run's data

- Location: bb-fetch.js: fetchEuroleagueCore resets lines 5370-5374 then tests stale at 5376; fetchKblCore resets 6500-6503 (after `await enrichKblGamesWithDetails` 6456) then tests 6505; fetchSportradarCore resets 6727-6731 then tests 6733; fetchESPNCore resets 8528-8532 with the stale test after.
   - Why it's an issue: A run that lost the race (user switched fixture, `__espnCoreFetchGen` bumped) still wipes injuries, side fields and H2H fields that the winning run may have already filled - the stale check comes too late to protect shared state.
   - Proof: Hand-computed: run A wins the race and fills injury/H2H fields; run B (stale) reaches its reset block first-in-code -> clears the shared fields -> B's stale test then returns, leaving the shared state wiped.
   - Damage to the engine: A slow background run erases fresh fixture data from the winning run - blank injuries/H2H on the displayed fixture with no error.
   - Permanent fix: Move the stale test to immediately after the LAST await, BEFORE the resets, in all four cores. Test: force two overlapping runs with a bumped generation; assert the stale run returns before touching the shared fields and the winning run's data survives.
   - Improvement after the fix: Losing runs can no longer destroy state filled by the winning run.



Issue 85 :
1. [Medium] [CONFIRMED BUG] Euro context-override literal duplicates h1ScoredDates5/ftScored5 keys - the always-filled arrays are discarded for conditionally-filled ones

- Location: bb-fetch.js, fetchEuroleagueCore AppState.context.data.A.overall literal: line 5421 `h1ScoredDates5: aStats.h1ScoredDates5 || aStats.h1ScoredDates || [],` then line 5424 `h1ScoredDates5: aStats.h1ScoredDates || [],` - LAST DUPLICATE KEY WINS, so the always-filled h1ScoredDates5 from buildEuroleagueTeamStats (4871: h1Chosen5.map) is discarded in favour of the conditionally-filled h1ScoredDates (4843, pushed only for rows that survived the H1 filter). Same for h1AllowedDates5 (5422 vs 5425); the literal also duplicates ftScored5/ftAllowed5/ftScoredDates5/ftAllowedDates5 (5415-5418, last wins). The B side has the same pattern.
   - Why it's an issue: The object literal's duplicate keys silently discard the intended (always-filled, correctly-sized) 5-game arrays for fallback arrays that are empty when fewer than 5 H1 games exist - context data silently degrades.
   - Proof: Hand-computed: team with 3 qualifying H1 games -> aStats.h1ScoredDates5 has 3 entries from h1Chosen5; the literal's last h1ScoredDates5 = aStats.h1ScoredDates (possibly fewer/empty) -> consumers read the degraded array.
   - Damage to the engine: EuroLeague context date arrays (used for form/recency evidence) are silently replaced by worse-conditioned duplicates whenever the H1 filter drops rows.
   - Permanent fix: Delete the later duplicate keys (5424-5425 and the B-side twins), keeping the `aStats.h1ScoredDates5 || aStats.h1ScoredDates || []` forms; keep ONE decided form for the ft* duplicates (the 5415-5418 versions). Test: load a Euro core with a team having <5 H1 games and assert the context arrays equal the h1Chosen5-derived values; compare the context literal keys before/after to confirm each key appears once.
   - Improvement after the fix: The context override carries exactly the arrays its builder produced; duplicate-key shadowing is gone.



Issue 86 :
1. [Medium] [LIKELY BUG] resolveAutoFetchEventMeta returns the first matching event across three days with no state preference - consecutive-day meetings resolve yesterday's final as the target

- Location: bb-fetch.js, lines 8380-8424: `queryDates = [-1, 0, +1]` (8383); the first event containing both team ids is returned (8392-8393) with NO status/state check and no preference among days.
   - Why it's an issue: Consecutive-day meetings (series, tournaments) resolve yesterday's FINAL as the target event; the wrong eventId/eventDate feeds fixtureMeta and the as-of cutoffs (filterEventsAsOf consumes eventDate), excluding the actual upcoming game from history and tracking picks against the wrong event.
   - Proof: Hand-computed: teams play game 1 yesterday (final) and game 2 today; the day-1 scan finds the finished game first -> returned as the target -> today's game is treated as history.
   - Damage to the engine: Wrong event identity for back-to-back fixtures: history cutoffs exclude the real game and picks attach to a completed event - wrong records in a live path.
   - Permanent fix: Collect ALL matching events, store `state: comp?.status?.type?.state`; rank state "pre" first, then "in", then "post"; within the same rank prefer the smallest |eventDate - now|; return the best match, null only if nothing matches (preserves same-day live resolution while never picking yesterday's final over today's scheduled game). Test: a two-day series must resolve the pre/in event over yesterday's post event; a same-day live game must still resolve; no matches must return null.
   - Improvement after the fix: Event resolution prefers the actionable game over completed ones for consecutive-day meetings.



Issue 87 :
1. [Medium] [CONFIRMED BUG] bbTmFetchCompetition has no Sportradar branch - tracked Sportradar picks can never resolve their competition through this helper

- Location: bb-fetch.js, lines 810-823: only Incrowd-Euro and KBL branches; everything else falls to getTrackedLeagueApiBase (757-763), which returns "" for euro/eurocup/korea_kbl and an ESPN slug base otherwise - Sportradar leagues have no slug -> "" -> return null. fetchSportradarCompetitionForEvent (6972) is never dispatched. Sole consumer: index.html:36255 `const fetcher = o.fetchCompetition || bbTmFetchCompetition;`.
   - Why it's an issue: The dispatcher simply omits a whole provider: tracked Sportradar picks cannot resolve a competition through this helper and stay pending unless a caller passes its own fetcher - deterministic, not just likely.
   - Proof: Hand-computed: tracked pick in a Sportradar league -> bbTmFetchCompetition -> no branch matches -> getTrackedLeagueApiBase returns "" -> null -> the consumer's resolution fails.
   - Damage to the engine: Sportradar-sourced tracked picks stay unresolved/pending through the standard competition-resolution path.
   - Permanent fix: Insert a Sportradar branch before the ESPN fallback (after the KBL branch): when the league maps to a Sportradar competition, dispatch `fetchSportradarCompetitionForEvent(...)` with the event's provider ids. Test: a tracked Sportradar pick must resolve its competition through the helper; Euro/KBL/ESPN paths unchanged.
   - Improvement after the fix: All four providers are dispatchable from the shared competition resolver.



Issue 88 :
1. [Medium] [CONFIRMED BUG] lookupTeamId reverse substring matching resolves ambiguous names arbitrarily and reads the prototype chain

- Location: bb-fetch.js, lookupTeamId lines 944-983: reverse containment 963-971 (`key.includes(n)` for n.length >= 3, longest key wins, NO ambiguity refusal) and prototype-chain lookups `NBA_TEAM_MAP[n] !== undefined` (946).
   - Why it's an issue: A typed fragment contained in several keys resolves to whichever key is longest, not to the intended team; and an unguarded map access means a typed "constructor" returns Object.prototype.constructor (a function) as a team id.
   - Proof: Hand-computed: typed "new" is contained in both "new york knicks" and "new orleans pelicans" -> longest key wins -> pelicans, arbitrarily; typed "constructor" -> a function is returned as an id.
   - Damage to the engine: Ambiguous name fragments silently resolve to the wrong team (wrong fixture resolution), and prototype names resolve to non-ids.
   - Permanent fix: Guard the map access with `Object.prototype.hasOwnProperty.call(NBA_TEAM_MAP, n)`, collect ALL containment hits, and return null on ambiguity (more than one distinct team id) instead of the longest key. Test: "new" must return null; "constructor" must return null; exact keys and unambiguous fragments resolve as before.
   - Improvement after the fix: Team-id lookup refuses ambiguity and can no longer return inherited properties.



Issue 89 :
1. [Medium] [CONFIRMED BUG] Fixture loaders report "No upcoming matches" when only the target-day feed failed, and partial season failures are silent

- Location: bb-fetch.js, loadFixturesESPN (7882+): allSettled over [day-1, day, day+1]; only fulfilled collected; `if (!payloads.length) throw` fires only when ALL three fail - a 503 on the target day with healthy neighbours yields zero events after the date filter (7943) -> empty select, no error. srSeasonMatches (7156-7170): per-season catch -> srDiagNote only, partial seasons silently missing.
   - Why it's an issue: A failed target-day request is indistinguishable from a genuinely empty day; the user sees "No upcoming matches" for a day that has games. Sportradar loaders likewise swallow individual season failures.
   - Proof: Hand-computed: day-1 and day+1 return healthy but empty-for-that-filter payloads; day returns 503 -> payloads.length 0 only for fulfilled ones -> after the date filter no events -> empty select rendered.
   - Damage to the engine: Transient target-day failures display as "no games", suppressing the day's entire slate - wrong displayed state in a normal path.
   - Permanent fix: Throw when the target-day request (index 1 of queryDates) rejected, and rethrow the primary-season error in the Sportradar loader after collecting partial results. Test: stub a 503 on the target day; assert the loader throws instead of rendering an empty select; a genuinely empty target day with healthy neighbours must still render empty.
   - Improvement after the fix: Feed failures surface as failures; only real empty days show "no upcoming matches".



Issue 90 :
1. [Medium] [SILENT FAILURE] Team catalogs cache empty/failed resolutions for the session (and Euro clubs for 60 minutes)

- Location: bb-fetch.js, fetchLeagueTeamCatalog (824+): `cacheSet(_teamCatalogCache, league, promise)` caches the promise; the .catch deletes on REJECTION, but a promise that RESOLVES to [] (empty/unknown payload) stays cached for the session; the cache key uses `league` not the normalised `lk`; fetchEuroleagueClubs (4589-4613): `_euroleagueSeasonCache.set(cacheKey, { ts: Date.now(), clubs });` unconditional - empty clubs cached 60 min (4612).
   - Why it's an issue: One transient empty response poisons the catalog for the session (or an hour): team dropdowns and name resolution keep serving the empty catalog even after the provider recovers.
   - Proof: Hand-computed: catalog request hits a momentarily empty payload -> resolves [] -> cached under `league` -> every later lookup (different key casing included, since the key is not normalised) returns [] without a fetch.
   - Damage to the engine: Team search/autocomplete and name-to-id resolution stay broken for the session after one transient empty response; key-normalisation misses add a second divergence.
   - Permanent fix: Normalise the cache key (`lk`), evict entries whose resolved value is an empty array, and skip caching empty club lists in fetchEuroleagueClubs. Test: stub one empty catalog response; assert a subsequent request re-fetches and repopulates; a non-empty catalog must stay cached; key casing must hit the same entry.
   - Improvement after the fix: Empty provider responses are retried instead of cached; catalog keys are consistent.



Issue 91 :
1. [Medium] [CONFIRMED BUG] bbFetchSportyLines crashes on ambiguous matches and silently ignores capped lists

- Location: bb-fetch.js, bbFetchSportyLines lines 1-52: `match = bbSportyMatchEvent(_lst2.events, home, away, startMs)` (28) is called with NO opts object (bbSportyLookup passes { srMatchId, league }); bbSportyMatchEvent (index.html:2917) can return `{ ambiguous: true, top: [...] }` with NO .event -> line 30 `if (!match)` passes -> line 31 `match.event.homeTeamName` THROWS -> caught -> "SportyBet fetch failed (Cannot read properties of undefined)". Also `bbSportyGetList(base, 5)` caps at 5 pages while bbSportyLookup uses BB_SP_LOOKUP_PAGES and reports incomplete lists - here a capped list just yields "Skipped, not listed".
   - Why it's an issue: The ambiguous-match contract shape is not handled (the generic catch masks it as a transport failure), and page-capped lists silently degrade to "not listed" without the completeness warning the sibling path provides.
   - Proof: Hand-computed: two listed events for the same fixture -> bbSportyMatchEvent returns {ambiguous:true, top:[...]} -> match truthy -> `.event` undefined -> TypeError -> generic error message blaming the fetch.
   - Damage to the engine: Ambiguous fixtures report a misleading transport error instead of "ambiguous match", and genuinely listed lines are reported as unlisted when the list was page-capped - wrong statuses in the line-fetch path.
   - Permanent fix: Handle the ambiguous shape explicitly (`if (match && match.ambiguous) return { skipped: "ambiguous match" };` before touching .event), pass the same options object bbSportyLookup uses, and check list completeness (use BB_SP_LOOKUP_PAGES and surface a capped/incomplete marker like the sibling path). Test: an ambiguous fixture must produce the "ambiguous match" status, not a fetch error; a capped list must be reported as incomplete; a clean single match unchanged.
   - Improvement after the fix: Ambiguity and list-capping are reported truthfully instead of crashing into a generic error.



Issue 92 :
1. [Medium] [CONFIRMED BUG] Two unsynchronised SportyBet list writers and an unbounded event cache race each other and destroy good lists on refresh

- Location: bb-fetch.js: bbSportyGetList (76-117) and bbSportyGetListFast (124-199) both assign `_bbSpListCache = {...}` (117, 182) guarded by DIFFERENT in-flight vars (_bbSpListInflight vs _bbSpFastInflight) with different completeness semantics (complete vs capped:true) - a capped fast result can overwrite a complete 8-page list; `if (force) _bbSpListCache = null;` (78) destroys the last good list BEFORE the refresh, and a failed refresh restores nothing; `_bbSpEventCache` is written at 39/214/222 with NO eviction (unbounded for a long session).
   - Why it's an issue: One shared cache with two independent writers and different completeness guarantees: a fast capped list can replace a complete list; a forced refresh that fails leaves NO list at all; the event cache grows without bound.
   - Proof: Hand-computed: complete 8-page list cached -> fast path runs, returns capped 5-page result -> cache overwritten with the capped list -> consumers see fewer events as "complete"; force + failed refresh -> cache null.
   - Damage to the engine: Line lookups miss listed events (worse completeness than available), a failed refresh blanks the slate, and long sessions accumulate memory.
   - Permanent fix: Route both writers through single bbSpListStore/bbSpEventStore helpers that keep the BETTER entry (complete beats capped, newer beats older), never null the list before a successful replacement, and bound the event cache (~400 entries LRU). Test: a capped fast result must not replace a complete list; a failed forced refresh must keep the previous list; the event cache must evict beyond the cap.
   - Improvement after the fix: One consistent list cache with monotonic quality and bounded memory.



Issue 93 :
1. [Medium] [CONFIRMED BUG] Slate preloading posts the previous league's fixtures under the new league key

- Location: bb-fetch.js: bbPreloadSlate (1754-1766) returns EARLY at `if (!lk) return;` leaving `__bbSlate.fx` from the previous league; bbSlateSporty (1800-1809) sets `__bbSlate.lk = lk` for EVERY league (no eligibility check) without touching fx; bbSlateTimer (1811-1825) fires every 90 s: `cur === lk` now matches, `caps.packs && __bbSlate.fx.length` uses the OLD league's fixture ids -> bbSlateFetch(newLk, oldFx) -> bbPackIngest stores under newLk-prefixed keys.
   - Why it's an issue: League switch leaves the fixture list stale; the timer then ingests the old league's fixtures under the new league's keys - cross-league data contamination in the pack store.
   - Proof: Hand-computed: switch NBA -> EuroLeague; timer fires; fx still holds NBA ids; bbSlateFetch("euro", nbaFx) -> packs keyed euro-* contain NBA fixture payloads.
   - Damage to the engine: Pack data for the new league contains the previous league's fixtures, polluting pack-based lookups for that league until overwritten.
   - Permanent fix: Clear `__bbSlate.fx` and stop the timer whenever `lk` changes (reset both in bbPreloadSlate's early-return path and in bbSlateSporty before setting the new key). Test: switch leagues and assert __bbSlate.fx is empty and no pack ingest occurs until the new league's fixtures load.
   - Improvement after the fix: Slate packs always belong to the league whose key they are stored under.



Issue 94 :
1. [Medium] [SILENT FAILURE] proxyFetch discards the real worker error when the direct attempt was previously skipped

- Location: bb-fetch.js, _bbRdProxyFetchNet, final line ~466: `throw directErr || workerErr;` - when direct was CORS-blocked earlier (directErr = "direct skipped ...") and the worker also failed, the real worker error is discarded and a meaningless "direct skipped" string is thrown.
   - Why it's an issue: The error that actually matters (why the worker/proxy failed) is replaced by a status message about an attempt that was never made - error masking that misdirects diagnosis. (Two sibling sub-claims about signal propagation and pack TTL were checked and are correct behaviour by design: the shared global signal is intentional, and bbPackNetGet's 120 s TTL explicitly skips /teams/schedule URLs and as-of replay mode.)
   - Proof: Hand-computed: direct skipped (CORS policy) -> worker returns 500 -> throw directErr = "direct skipped..." -> caller logs a CORS message for a worker failure.
   - Damage to the engine: Failures of the primary worker path are misreported as direct-attempt issues; debugging and status reporting point at the wrong cause.
   - Permanent fix: Combine the errors: `throw new Error("proxy fetch failed: " + (workerErr && workerErr.message ? workerErr.message : String(workerErr)) + (directErr ? " (direct: " + directErr + ")" : ""));` so the primary cause leads. Test: force a worker failure with direct skipped; assert the thrown message names the worker error first; a worker success must be unaffected.
   - Improvement after the fix: Failure messages identify the real cause of the failed fetch chain.



Issue 95 :
1. [Medium] [SILENT FAILURE] Request timeouts stop at response headers - a stalled response body hangs the caller forever and keeps in-flight locks set

- Location: bb-fetch.js, bbFetchT (62-68): the abort timer is cleared in .finally when fetch RESOLVES (i.e. at response headers); bbSportyJson (70) then does `await res.json()` with NO timer - a server that sends headers and stalls the body leaves bbSportyJson/bbWorkerRequest hanging forever, keeping in-flight locks set.
   - Why it's an issue: The timeout protects only the header phase; the body phase is unbounded, so the "timeout discipline" of the fetch layer does not actually bound request duration.
   - Proof: Hand-computed: server sends 200 headers then never completes the body -> fetch resolves -> timer cleared -> res.json() awaits indefinitely -> the in-flight lock set before the call is never released.
   - Damage to the engine: One stalled response permanently occupies the in-flight slot and the caller's continuation, blocking retries and dependent work until reload.
   - Permanent fix: Move body reading inside the timeout: rewrite bbFetchT to race the body read (`res.clone().text()` consumed by the caller via the buffered text, or read inside the raced promise) against the same timer, chaining the outer signal, and clear the timer only after the body settles. Test: stub a response with headers and a never-resolving body; assert the call rejects at the timeout and the in-flight lock is released; normal fast responses unchanged.
   - Improvement after the fix: Request duration is bounded end-to-end; stalled bodies can no longer wedge the fetch layer.



Issue 96 :
1. [Medium] [PERFORMANCE RISK] bbLiveFetchJson leaks abort listeners, ignores pre-aborted signals, and issues proxy requests after cancellation

- Location: bb-fetch.js, bbLiveFetchJson (718-733): `signal.addEventListener("abort", () => ctrl.abort(), { once: true })` - removed only when FIRED, so a session-long poll signal accumulates one closure per poll that never fires; no pre-abort check before starting; the catch falls back to proxyFetch even when the caller aborted.
   - Why it's an issue: Three lifecycle defects in the live-poll fetch path: listener accumulation on a long-lived signal, wasted work on an already-cancelled poll, and a proxy request issued after the caller cancelled.
   - Proof: Hand-computed: N polls on one signal -> N abort closures retained; abort() called before the fetch -> fetch still starts; a network error after cancel -> proxyFetch runs despite signal.aborted.
   - Damage to the engine: Memory growth on long polling sessions and wasted post-cancel requests against the worker/proxy.
   - Permanent fix: Check `signal.aborted` before starting; use a named handler removed in a finally; skip the proxy fallback when `signal.aborted` is true. Test: run 50 polls on one signal and assert only the active handler exists; abort before the call and assert no fetch; a post-cancel network error must not trigger proxyFetch.
   - Improvement after the fix: The live-poll fetch respects cancellation fully and retains no per-poll listeners.



Issue 97 :
1. [Medium] [SILENT FAILURE] fetchTrackerJson's clone-error retry has no signal or timeout and can hang the sync path forever

- Location: bb-fetch.js, lines 498-532: the DataCloneError retry (515-520) re-fetches WITHOUT a signal - the armed timer aborts only the FIRST controller, so the retry can hang indefinitely (the finally clears the timer only after it settles).
   - Why it's an issue: The retry path loses the timeout discipline of the first attempt: the timer aborts controller 1 only, so if the cloned retry fetch stalls, nothing ever aborts it.
   - Proof: Hand-computed: first fetch throws DataCloneError -> retry without controller -> server stalls -> no timer applies -> await hangs forever; the sync await never resolves or rejects.
   - Damage to the engine: A rare retry can hang the tracker sync path forever, leaving the hydrate/backup flow stuck with no error surfaced.
   - Permanent fix: Give the retry its own AbortController and timer (or reuse the same controller/signal). Test: force a DataCloneError then a stalled response; assert the retry rejects at the timeout instead of hanging.
   - Improvement after the fix: The retry path is bounded by the same timeout discipline as the primary path, so a stalled retry surfaces as an error instead of a permanent hang.



Issue 98 :
1. [Medium] [PERFORMANCE RISK] The NCAA request queue is global, paced, and uncancellable - up to ~1000 serialised requests keep running after the triggering run goes stale

- Location: bb-fetch.js, bbNCAARequest (2809-2820): one global BB_NCAA_REQUEST_QUEUE, 430 ms pacing, tasks chained with `.catch(() => null)`; no cancellation when the triggering run goes stale; bbNCAAFetchHistory queues `periodCandidates = games.slice(0, 500)` (3649) x up to 2 endpoints each -> worst case ~1000 serialised requests (~7 min).
   - Why it's an issue: A worst-case history fetch enqueues seven minutes of serialised requests that continue after the user switched fixtures; the loop's early break (5 valid markets) does not trigger when halves never validate.
   - Proof: Hand-computed: 500 games x 2 endpoints -> 1000 queued tasks at 430 ms -> ~430 s of queue occupancy affecting every subsequent NCAA request in the session.
   - Damage to the engine: Stale runs monopolise the shared NCAA queue, delaying the current fixture's requests by minutes (PERFORMANCE RISK in a shared resource).
   - Permanent fix: Add a cancellation check inside the loop (skip queueing when `window.__abortSignal.aborted` or the run's generation is stale) and cap periodCandidates lower for the enrichment pass. Test: start a large history fetch, switch fixtures mid-run, and assert the queue drains the stale tasks without enqueueing more; the 5-valid-markets break still applies.
   - Improvement after the fix: NCAA background fetching stops with its triggering run instead of occupying the shared queue.



Issue 99 :
1. [Medium] [DESIGN FLAW] Sportradar season ids are hard-coded and the loader reads only the first two, so new seasons require a file edit

- Location: bb-fetch.js, SR_LEAGUES (6890): every league's `sids` are literal season ids; srSeasonIds returns them verbatim (7151-7155); srSeasonMatches loads only `allIds.slice(0, 2)` (7163).
   - Why it's an issue: A new season appears only after editing the file and prepending its id, and even then only two seasons are ever loaded - a static configuration where the contract calls for provider-driven seasons.
   - Proof: Hand-computed: add a 2027 season on the provider -> sids unchanged -> 2027 never requested; add the id -> slice(0,2) loads 2027 and 2026 only.
   - Damage to the engine: Sportradar leagues silently lose the current season until a manual edit, and older seasons beyond two are never available for H2H/history.
   - Permanent fix: Query the provider's season list for each league and fall back to the hard-coded sids on failure; load seasons until the history window is satisfied instead of a fixed slice(0,2). Test: with a stubbed season list the loader requests the listed seasons; on list failure the hard-coded sids are used; more than two seasons load when the window requires them.
   - Improvement after the fix: Sportradar season coverage follows the provider instead of the file.



Issue 100 :
1. [Low] [DATA INTEGRITY RISK] bbDurable restore triggers a page reload that can loop every 2 minutes under persistent storage failure
- Location: index.html, hydrate(), lines ~285-292: `if (restored.length) { var last = ...sessionStorage "BB_DUR_RELOAD"...; if (now() - last > 120000) { ... setTimeout(function () { try { location.reload(); } catch (_e) {} }, 150); } }` — if localStorage.setItem keeps throwing (persistent quota/policy), each reload re-restores from IndexedDB and reloads again once per 120 s indefinitely.
   - Why it's an issue: The reload loop guard is a 2-minute window, not a one-shot flag; a permanent localStorage failure produces endless reload cycles with the app never usable.
   - Proof: Hand-computed path: quota failure -> lsSet throws -> overflow[k] = rec.v (restore still counted in `restored`) -> reload; after 120 s the same state repeats.
   - Damage to the engine: On affected browsers (private mode with quota 0 in some old engines, corrupt profile), the app becomes a reload loop.
   - Permanent fix: Make it one-shot per storage lifetime: after the first reload, set a permanent marker (localStorage "BB_DUR_RELOADED_ONCE" = "1") and skip further auto-reloads if it is already set (clear it on a successful lsSet). Test: simulate lsSet always throwing; assert exactly one automatic reload occurs.
   - Improvement after the fix: Restore-once semantics; no reload loops under persistent storage failure.



Issue 101 :
1. [Low] [SILENT FAILURE] Service worker serves a 504-status JavaScript stub when bb-fetch.js cannot be fetched
- Location: sw.js, handleScript, last lines: `return new Response("/* offline: script unavailable */", { status: 504, statusText: "Offline", headers: { "Content-Type": "text/javascript" } });`
   - Why it's an issue: A non-ok SW-provided response fails script loading, so the page renders but the entire provider layer is missing; the engine then fails with cascading undefined-function errors instead of a clear offline state (the crafted offline HTML page exists for navigations but not for the script).
   - Proof: Hand-computed: fetch event for /bb-fetch.js with no network and no cache (first run) reaches this return; browsers treat !ok SW responses as load failures.
   - Damage to the engine: On first-offline loads the app appears broken with console errors rather than the designed offline page.
   - Permanent fix: Cache bb-fetch.js successfully at install (it is in APP_SCRIPTS; ensure cache.add succeeds — see the icon-precache defect) and return `caches.match(req.url)` before attempting network, or return the stub with `status: 200` so a controlled error message is at least loadable. Test: offline with cold cache → navigation shows the offline page; warm cache → app loads fully from cache.
   - Improvement after the fix: Offline behavior degrades gracefully instead of cascading.



Issue 102 :
1. [Low] [CONFIRMED BUG] Service worker precaches icon files that do not exist; manifest has no 192/512 PNG icons
- Location: sw.js, line 3: `const APP_SHELL = ["./manifest.json", "./apple-touch-icon.png", "./icon-192.png", "./favicon-32.png"].concat(APP_SCRIPTS);` — the repo contains none of these PNGs (only A7358954-...JPG); manifest.json icons array contains a single 1024x1024 image/jpeg entry with purpose "any".
   - Why it's an issue: Three cache.add calls always fail (silently caught); PWA install prompts degrade without 192/512 icons; maskable icon missing.
   - Proof: Executed: `ls` of the repo shows no PNG files; sw.js requests them at install.
   - Damage to the engine: Reduced installability and broken icon references on some platforms; offline shell has no icons.
   - Permanent fix: Add icon-192.png/icon-512.png (and favicon-32.png), list them in manifest.json with "purpose": "any maskable", and precache exactly the files that exist. Test: Lighthouse PWA installability passes; install succeeds with correct icons.
   - Improvement after the fix: Clean install experience; no failing precache requests.



Issue 103 :
1. [Low] [PERFORMANCE RISK] Handicap field refresh timer re-runs bbMmView/bbMmHandicapMain every 1.5 s while the tab is visible
- Location: index.html, line 53780: `try { setInterval(function () { if (!document.hidden && typeof bbRefreshHandicapField === "function") bbRefreshHandicapField(); }, 1500); } catch (_hcpTimer) {}`
   - Why it's an issue: The timer does carry a `document.hidden` guard (verified in source), so hidden tabs are not polled; the residual concern is that while the tab is visible `bbRefreshHandicapField` fires unconditionally every 1500 ms, re-parsing the SportyBet ladder and re-running bbMmView/bbMmHandicapMain on each tick even when neither the fixture nor the lines changed.
   - Proof: Executed (read of the quoted line): the callback is guarded by `!document.hidden` and otherwise fires at a fixed 1500 ms period with no change detection.
   - Damage to the engine: No wrong results; constant main-thread wakeups on mobile (CPU/battery cost) during every visible session.
   - Permanent fix: Raise the interval to 5000 ms or trigger the refresh on fixture-change/lines-loaded events instead of polling. Test: verify the handicap input still updates when lines load or change; CPU profile shows no 1.5 s wakeups.
   - Improvement after the fix: Identical UX with far fewer wakeups and no repeated re-parsing of unchanged ladders.



Issue 104 :
1. [Low] [DESIGN FLAW] <meta charset="UTF-8"> declared ~500 lines into the document
- Location: index.html, line ~503: `<meta charset="UTF-8" />` appears after two large script blocks and hundreds of lines of CSS (bytes 0-~20k decoded with the default charset if no HTTP header present).
   - Why it's an issue: If the page is served without a charset HTTP header (not the case on GitHub Pages, which sends UTF-8), the leading script/CSS bytes decode as windows-1252 and the late charset switch re-parses; non-ASCII content in early lines could corrupt.
   - Proof: Hand-computed: charset meta position verified by grep (first 500 lines contain no charset declaration).
   - Damage to the engine: Latent; only when hosted somewhere that omits the header.
   - Permanent fix: Move `<meta charset="UTF-8">` to line 2, immediately after <!DOCTYPE html><html>. Test: view-source shows charset first; accented team names render correctly when served without charset header.
   - Improvement after the fix: Encoding is correct regardless of host headers.



Issue 105 :
1. [Low] [CONFIRMED BUG] bbActualForPick is dead code whose winner branch can never fire and whose market coverage is stale

- Location: index.html, bbActualForPick, lines 864-877: `function bbActualForPick(p) { try { { const _qm = ...; if (_qm === "hq" || _qm === "lq" || /^q[1-4]$/.test(_qm) || /^q1_team_[ab]$/.test(_qm)) { ... } } const _rawScore = String(p && p.actualScore == null ? "" : p.actualScore).trim(); if (!/^\d+\s*-\s*\d+$/.test(_rawScore)) return null; ... if (mk === "winner") return a - b; } catch (_e) {} return null; }`.
   - Why it's an issue: The function has zero callers (grep across index.html and bb-fetch.js), and it is wrong if ever adopted: its `winner` branch requires `actualScore` to match `/^\d+\s*-\s*\d+$/`, but settlement stores winner results as the text "Home"/"Away"/"Tie" (settlement winner branch, ~30820-30830), so it would return null for every winner pick; it also has no `handicap`, `h2`, `w_ou`, or team-h2 handling, diverging from the maintained `actualForMarket` (15629) and `bbALLegacyActualValue` (47649).
   - Proof: Executed: `grep -n "bbActualForPick" index.html bb-fetch.js` → one hit (the definition only); harness execution `bbActualForPick({marketKey:"winner", actualScore:"Home"})` → null (the regex rejects the stored format).
   - Damage to the engine: None at runtime today; it is a latent trap — any future caller wiring learning to it would silently null out every winner record and half the markets.
   - Permanent fix: Delete the function (lines 864-877); the live paths already use `actualForMarket` (15629) and `bbALLegacyActualValue` (47649). Test: after deletion, run the engine smoke path (generate picks for a fixture, settle them, run `calculateCalibrationMetrics`) and assert no reference error and identical calibration output; `grep -n "bbActualForPick"` must return nothing.
   - Improvement after the fix: The codebase has a single maintained actual-value mapping instead of a stale divergent copy that future changes could accidentally wire in.



Issue 106 :
1. [Low] [DESIGN FLAW] Advanced pace-adjusted projection is computed then discarded in computeFTProjection, with a contradictory provenance flag

- Location: index.html, computeFTProjection, lines 36427-36431: `if (_advancedEligibilityFT.eligible) { _advancedProjectionFT = bbP2ApplyThinSampleGate(bbComputePaceAdjustedMatchupProjection(_advancedEligibilityFT.series.A, _advancedEligibilityFT.series.B, getLeagueRegulationMinutes(league), _ctxRoot, "ft")); if (_advancedProjectionFT.eligible) { _advancedStatsUsedFT = false; } }` and the debug record at lines 36433-36435 `advancedStatsUsed: _advancedStatsUsedFT, source: _advancedStatsUsedFT ? "verified_boxscore_possessions" : "score_input_fallback",`.
   - Why it's an issue: The pace/possession projection (`bbComputePaceAdjustedMatchupProjection`) is computed whenever advanced stats are eligible, but the inner branch assigns `_advancedStatsUsedFT = false` and the projected values are never blended into `aS`/`bS` (which come from `_scoreBenchmark50_50`), so the computation is discarded while the debug log reports `score_input_fallback` with a full set of advanced-diagnostic fields attached. The only surviving use is the meta label `CHALLENGER_ONLY_NOT_SERVED`.
   - Proof: Hand-computed code path: when `_advancedEligibilityFT.eligible` is true and `_advancedProjectionFT.eligible` true → `_advancedStatsUsedFT` set false; no later read of `_advancedProjectionFT`'s projected means affects `aS`/`bS`/`projAFT` (the only downstream read is `_multiHorizonFT.advanced` for labels at ~36437). The full matchup projection is therefore pure wasted computation per pick.
   - Damage to the engine: Wasted main-thread computation on every FT projection for eligible fixtures, and a provenance trail (debug + meta) that contradicts the model actually used — a maintenance hazard making it look like verified boxscore possessions feed the projection when they never do.
   - Permanent fix: Skip the discarded computation and keep only the cheap eligibility label: replace the block with `if (_advancedEligibilityFT.eligible) { _advancedProjectionFT = { eligible: true, multiHorizon: null, reason: "CHALLENGER_ONLY_NOT_SERVED" }; _advancedStatsUsedFT = false; }` (the decided fix keeps the currently served score-input behaviour). Test: run `computeFTProjection` for an advanced-eligible fixture before and after the change and assert identical `projAFT`/`projBFT`/`ftEdge` and identical pick output; assert the debug record's advanced fields degrade gracefully (nulls) and no exception is thrown for fixtures that were eligible.
   - Improvement after the fix: FT projections no longer run an unused pace/possession model per pick, and the engine's provenance labels match what actually produced the numbers.



Issue 107 :
1. [Low] [CONFIRMED BUG] bbSetClosing is dead code duplicating computeClv CLV sign logic with a different side-matching convention

- Location: index.html, bbSetClosing, lines 4133-4148
   - Why it's an issue: `function bbSetClosing(pickIdOrSignature, closingLine)` has zero callers in index.html, bb-fetch.js, sw.js, and no inline handler references. It duplicates the CLV sign logic of computeClv (index.html:25240) with a different side-matching scheme (`startsWith("over")` vs computeClv's exact equality), so if ever wired up it forms a divergent sibling path that can drift from computeClv's convention. (Note: its sign convention itself was checked and matches computeClv — the defect is duplication + dead code, not a sign flip.) Status detail: dead code.
   - Proof: Executed `grep -n "bbSetClosing" index.html bb-fetch.js sw.js` → only line 4133 (definition). Unreachable from any live path.
   - Damage to the engine: none today; latent risk of a second, divergent CLV writer being adopted later.
   - Permanent fix: delete bbSetClosing (lines 4133-4148) or replace its clv assignment with `pick.clv = typeof computeClv === "function" ? computeClv(String(pick.side || pick.pick || ""), lineAtPick, closing) : null;` so a future caller cannot reintroduce a divergent convention.
   - Improvement after the fix: single CLV convention (computeClv) with no duplicate logic to drift.



Issue 108 :
1. [Low] [CONFIRMED BUG] Dead registries and dead learned-recency persistence pair (BB_LOCK_REGISTRY, MODEL_CONFIG, saveLearnedRecencyWeights/getLearnedRecencyWeights)

- Location: index.html, BB_LOCK_REGISTRY line 8626; MODEL_CONFIG lines 12471-12472; saveLearnedRecencyWeights lines 16321-16347; getLearnedRecencyWeights lines 16350-16353; and bbRepairWrong1HSettlements (line 25906, hard-disabled with a bare `if (true) return 0;` yet still invoked at line 25961)
   - Why it's an issue: `const BB_LOCK_REGISTRY = Object.freeze(["LOCK-1",...,"LOCK-6",...])` (8626) has exactly one occurrence in the entire codebase — its definition; no reader. `const MODEL_CONFIG = { };` (12471-12472) is an empty object with zero references. `saveLearnedRecencyWeights` (16321) has zero callers, and its storage keys `learned_recency_weights_<scope>[_<silo>]` (16338-16340) are written by nothing else and read by nothing; its sibling getter `getLearnedRecencyWeights` (16350-16353) has zero callers and ignores its arguments entirely (`void league; void marketSilo; return Array(5).fill(1);`) — a stub that would return flat weights even if wired up. Sibling MODEL_TUNING (12473) is NOT dead (typeof probe at 21431, probe map at 50989) and is excluded. Status detail: dead code.
   - Proof: Executed: `grep -n "BB_LOCK_REGISTRY" index.html bb-fetch.js sw.js` → 1 hit (definition); `grep -n "MODEL_CONFIG"` → 1 hit (definition); `grep -n "saveLearnedRecencyWeights\|getLearnedRecencyWeights\|learned_recency_weights" index.html bb-fetch.js` → only the definitions and their internal strings; no caller, no reader of the storage keys.
   - Damage to the engine: none at runtime; dead registries and a dead recency-weights persistence pair mislead future maintenance (BB_LOCK_REGISTRY implies a lock inventory the engine does not enforce; the learned-recency pair implies a learning feedback that does not exist).
   - Permanent fix: delete lines 8626+ (the whole BB_LOCK_REGISTRY const), 12471-12472, and 16321-16353 (both functions). Test: engine smoke path (load, generate picks, settle, run calibration) with no reference error; greps return nothing.
   - Improvement after the fix: no phantom lock inventory, empty config shell, or fake learning API.



Issue 109 :
1. [Low] [CONFIRMED BUG] Engine-health subtitle says "last 50 log lines" but the snapshot counts the last 100

- Location: index.html, no section marker; getEngineHealthSnapshot line 27974 `const recentDebugLines = (g_engineDebugLog || []).slice(0, 100);` vs renderHealthDashboardPanel subtitle line 28056 `<div class="tracker-summary-sub">${snap.warnCount} warnings (last 50 log lines)</div>`.
   - Why it's an issue: displayed value contradicts the computed value. warnCount and errorCount are computed over 100 entries (27975-27976) but labelled as 50.
   - Proof: Hand-computed: g_engineDebugLog is unshift-ordered newest-first with limit 180; with 120 logged lines, slice(0,100) yields 100 lines; if 3 of lines 51-100 are warnings, the subtitle prints "3 warnings (last 50 log lines)" while those 3 came from outside the claimed 50-window.
   - Damage to the engine: cosmetic/label mismatch only — the warning count is computed over more data than the label claims, so the user misjudges the window the diagnostics cover.
   - Permanent fix: change line 28056 to `<div class="tracker-summary-sub">${snap.warnCount} warnings (last 100 log lines)</div>`. Test: render the health dashboard with >100 debug lines and confirm the subtitle matches getEngineHealthSnapshot's slice size.
   - Improvement after the fix: the dashboard label matches the actual diagnostic window.



Issue 110 :
1. [Low] [CONFIRMED BUG] Run-path tuning-key decoder is a drifted duplicate missing the recp<N> index branch

- Location: index.html, bbRunEngineImpl / buildConfigFromVerifiedKey (lines 39476-39489) vs decodeTuningGridConfigKey (lines 15051-15066) and getCandidateScoreKey (lines 14983-14996); nearest context: verified-tunings branch of bbRunEngineImpl.
   - Why it's an issue: Two decoders for the same tuning config key format exist. The grid-tuner decoder handles both recency encodings: line 15060-15063 decode `recp<N>` into `recencyProfiles[N]`, while the run-path copy at 39476-39489 only matches `recstd`/`recagg`/`recflat` (all collapsing to `recencyProfiles[0]`) and has no `pN` branch. The key is produced by getCandidateScoreKey (14990-14996): `h2h${h2hFactor}_rec${recencyId}_edge1_inj${injuryMult}` with recencyId = "std" for profile index 0 or "p"+idx otherwise — so a verified key like `h2h1.2_recp2_edge1_inj1.1` is decoded correctly by the tuner but silently falls back to the default recency profile by the run path. Currently inert because TUNING_GRID.recencyProfiles contains exactly one profile `[[1,1,1,1,1]]` (line 14252-14254), so only `recstd` keys exist; the defect fires the moment a multi-profile grid is restored. This is proven drift between intentional duplicates (the second table-copy defect of this file, see the duplicated season-table defect).
   - Proof: Hand-computed code path: getCandidateScoreKey(14983-14996) with recencyProfiles=[[.5,1,2,1,1],[1,1,1,1,1]] and a winning candidate at profile index 2 emits key `..._recp2_...`; decodeTuningGridConfigKey(15051-15066) returns recencyWeights=[.5,1,2,1,1]; buildConfigFromVerifiedKey(39476-39489) has no p2 case, its recType extraction fails all three literals, and recencyWeights falls back to recencyProfiles[0]=[1,1,1,1,1] — the verified recency weighting is silently not applied to the run.
   - Damage to the engine: Latent: if recency-profile grids are re-enabled, every verified multi-profile tuning is applied with the wrong recency weights at run time while the tuner believes the config is verified — silently wrong projections for every pick run under that league, with no error.
   - Permanent fix: delete the local recType/decode logic in buildConfigFromVerifiedKey (39476-39489) and delegate: `function buildConfigFromVerifiedKey(key) { var c = decodeTuningGridConfigKey(key); if (!c) return null; return { h2hFactor: c.h2hFactor, recencyWeights: c.recencyWeights, injuryMult: c.injuryMult }; }` (adapted to the exact return shape consumed at 39491+). Test: promote a verified key with a `recp1` form through the verified-tunings store, run the engine, and confirm via engine debug log that recencyWeights equals recencyProfiles[1], not [1,1,1,1,1].
   - Improvement after the fix: a single decoder owns the key grammar; verified tunings survive future grid changes intact instead of silently degrading to defaults.



Issue 111 :
1. [Low] [DESIGN FLAW] Season tables and singleYearLeagues lists are duplicated verbatim in two functions

- Location: index.html, getCurrentSeasonYear (LEAGUE_SEASON_START_MONTH copy at 34975, singleYearLeagues copy at 35030) and getSeasonYearForDateAndLeague (LEAGUE_SEASON_START_MONTH copy at 36994, singleYearLeagues copy at 37021).
   - Why it's an issue: Both functions embed their own full copy of LEAGUE_SEASON_START_MONTH (41 entries) and singleYearLeagues (157 entries). Executed comparison confirmed all four copies are byte-identical today. Duplicated lookup tables with no single owner are exactly the pattern that already drifted in the tuning-key decoder defect (buildConfigFromVerifiedKey vs decodeTuningGridConfigKey): a future one-sided edit makes fetch-time season selection (getSeasonYearForDateAndLeague, used by providers) disagree with per-date season attribution (getCurrentSeasonYear), producing requests for the wrong season and mislabelled historical data with no error.
   - Proof: Executed: extracted both LEAGUE_SEASON_START_MONTH objects (34975/36994) and both singleYearLeagues arrays (35030/37021) and compared — identical (41 and 157 entries respectively).
   - Damage to the engine: None today; a maintenance-time divergence would silently split season attribution between fetch and prediction paths.
   - Permanent fix: hoist one shared pair to file scope near the other league tables (e.g. `var BB_SEASON_START_MONTH = {...}; var BB_SINGLE_YEAR_LEAGUES = [...];`) and have both functions reference them; delete the four embedded copies. No behavioural change (copies are identical). Test: run getCurrentSeasonYear and getSeasonYearForDateAndLeague over the existing season-boundary self-tests and confirm identical outputs before/after.
   - Improvement after the fix: one table, one edit point; season logic can no longer drift between the two consumers.



Issue 112 :
1. [Low] [CONFIRMED BUG] Dead derived-H2 fallback: derA/derB are never assigned, so the team_ids_unresolved path always fails

- Location: index.html, bbComputeSecondHalfProjection (derA/derB declaration 37472, unresolved-ids gate 37475, dead fallback branches 37490-37491, never-firing source label 37569).
   - Why it's an issue: The function declares `var derA = null, derB = null, derivedUsed = false;` (37472) but nothing in the function ever assigns derA or derB. Consequently: (a) the gate at 37475 `if (derA && derB) ids = null; else return fail("team_ids_unresolved");` always takes the fail branch when team IDs are unresolved — the intended "derive H2 from fetched period components and continue without IDs" path is unreachable; (b) the fallback branches at 37490-37491 `if (!manualAValid && aRows.length < 5 && Array.isArray(derA)) ...` are dead code; (c) `derivedUsed` is permanently false, so the diagnostic label at 37569 `source: derivedUsed ? "fetched exact Q3+Q4 period components" : ...` can never report the derived path. The helpers that were evidently meant to feed derA/derB (bbNCAASecondHalfSeriesForSide 37404, bbRecentSecondHalfSeries 37443) are never wired in.
   - Proof: Executed grep: `\bderA\b` occurrences in the function are only the declaration (37472), the gate (37475) and the dead branches (37490-37491) — no assignment site exists.
   - Damage to the engine: Second-half projections hard-fail with "team_ids_unresolved" whenever provider team IDs are missing, even for NCAA games where the derived H2 = FT − H1 series is fully available; the dead fallback that was built for exactly that case never runs.
   - Permanent fix: wire the fallback: after the ids gate, replace 37475's else-fail with `ids = null;` and before the manual-series validation insert `if (!Array.isArray(derA) && typeof bbNCAASecondHalfSeriesForSide === "function") { derA = bbNCAASecondHalfSeriesForSide(...side A inputs...); derB = bbNCAASecondHalfSeriesForSide(...side B inputs...); derivedUsed = !!(Array.isArray(derA) && derA.length && Array.isArray(derB) && derB.length); }` (exact argument shapes taken from bbNCAASecondHalfSeriesForSide's signature at 37404), keeping the 37490-37491 consumption branches as-is. Test: run a second-half projection with team IDs stripped but valid FT and H1 series; confirm it no longer fails and source reports the derived path.
   - Improvement after the fix: NCAA/recent second-half projections survive missing team IDs instead of aborting; the diagnostic source label becomes truthful.



Issue 113 :
1. [Low] [CONFIRMED BUG] BB_GRADE_DEFAULT_ODDS is never assigned (null) yet used as a live divisor; BB_PRICE_COLLAPSE_FLOOR is dead

- Location: index.html, grade/ECE machinery: BB_PRICE_COLLAPSE_FLOOR (34368), BB_GRADE_DEFAULT_ODDS = null (34369), sole live use in _bbGetConfidenceGradeRaw break-even computation (34443).
   - Why it's an issue: Line 34369 declares `BB_GRADE_DEFAULT_ODDS = null` and no code ever assigns it (verified: the symbol has exactly three occurrences — 34368, 34369, 34443). Line 34443 computes `const breakEven = Math.min(0.65, Math.max(0.45, 1 / BB_GRADE_DEFAULT_ODDS));` — with a null divisor, `1 / null` is Infinity, so Math.max clamps it and breakEven is permanently 0.65. The current behaviour is deterministic but relies on an accidental Infinity clamp of an undefined-config value; any future assignment of a non-numeric config (e.g. a string default or 0) silently breaks or inverts the grade cap. BB_PRICE_COLLAPSE_FLOOR (34368) has zero references — the price-collapse hook it was written for was never built.
   - Proof: Hand-computed: 1 / null = Infinity in JS; Math.max(0.45, Infinity) = Infinity; Math.min(0.65, Infinity) = 0.65. So breakEven ≡ 0.65 for every input since the variable was introduced.
   - Damage to the engine: The break-even threshold cannot ever be tuned by configuration (the declared hook is a null); grade caps at price-collapse are computed from an accident rather than an intent, and the dead floor constant signals an unfinished control that readers will assume is active.
   - Permanent fix: replace 34369 with an explicit numeric default and guard the divisor: `var BB_GRADE_DEFAULT_ODDS = 1.5385;` and at 34443 `var _gdOdds = Number(BB_GRADE_DEFAULT_ODDS); const breakEven = Math.min(0.65, Math.max(0.45, (_gdOdds > 1 ? 1 / _gdOdds : 0.65)));`; delete the unused BB_PRICE_COLLAPSE_FLOOR (34368). Test: run the grade self-tests with BB_GRADE_DEFAULT_ODDS = 1.5385 and confirm identical grades to the current behaviour (0.65 break-even), then set 1.2 and confirm breakEven = 0.8333 → clamped to 0.65, and 2.5 → 0.45 floor respected.
   - Improvement after the fix: the break-even input is a real, guardable number; removing the dead constant eliminates the illusion of an active price-collapse control.



Issue 114 :
1. [Low] [SILENT FAILURE] bbNCAAGetHalves can seed the shared boxscore cache with a boxscore-only bundle from a failed lookup

- Location: bb-fetch.js, bbNCAAGetHalves (3257-3331): the final `cache[cacheKey] = { mineName, oppName, out }` (3330) caches failures too, BUT the read path (3270-3284) only returns the cached value when `cachedOut.h1m != null && cachedOut.h2m != null` - a cached null/partial result falls through and the fetch loop runs again, so the "cached forever" mechanism does not exist. The real residue is the boxscoreCache seed at 3311: `boxscoreCache[id] = Promise.resolve({ payloads: [{ endpoint: "boxscore", payload }], errors: [] })` can seed the shared cache with a boxscore-only or even null-payload bundle; bbNCAAGetTeamBoxscore then skips the team-stats endpoint once (3198-3203) and markFailure deletes the entry with a 5 s cooldown - self-healing, Low.
   - Why it's an issue: The seed does not validate the payload before adopting it, so one malformed boxscore response can degrade a single subsequent team-stats lookup (recovered by the 5 s cooldown).
   - Proof: Hand-computed: payload null -> boxscoreCache[id] resolves with a null payload entry -> the next bbNCAAGetTeamBoxscore call skips the endpoint once -> markFailure clears it after cooldown.
   - Damage to the engine: A transient extra failed lookup per malformed response; no persistent wrong data.
   - Permanent fix: At 3330 cache only successes (`if (out.h1m != null && out.h2m != null) cache[cacheKey] = {...}`) and seed boxscoreCache only when `payload && typeof payload === "object"`. Test: a failed halves lookup must not create a cache entry; a null boxscore payload must not seed the shared cache.
   - Improvement after the fix: Failure results and malformed payloads stop entering shared caches at all.



Issue 115 :
1. [Low] [PERFORMANCE RISK] The exit-time tracker push can exceed the browser's keepalive budget when the delete list and line memory push the body past 64 KB

- Location: index.html: the exit delete queue is bounded at 26481 (`localStorage.setItem(key, JSON.stringify(q.slice(-500)))`), and exit batches cap picks at 58*1024 bytes (646) - but `body.deletes` + lineMemory + headers are added ON TOP of that cap, so a worst-case exit POST can cross the browser's 64 KB keepalive budget and be silently dropped. (The unbounded-delete-list half of the original claim is already fixed by the slice(-500) cap.)
   - Why it's an issue: The 58 KB pick cap is computed without the other body parts, so the total can exceed the budget on exit when deletes/line memory are large.
   - Proof: Hand-computed: 58 KB picks + 500 deletes (~10 KB) + lineMemory (~4 KB) + headers -> > 64 KB -> keepalive request silently dropped by the browser.
   - Damage to the engine: Exit-time sync silently loses a final batch under worst-case sizing; the next session recovers via normal sync, so impact is marginal.
   - Permanent fix: Compute the body size AFTER adding deletes and lineMemory; drop lineMemory first, then picks, until the total is under 60 KB. Test: seed a worst-case exit state; assert the serialised body is under 60 KB and the deletes are trimmed last.
   - Improvement after the fix: Exit-time sync fits the keepalive budget in the worst case.



Issue 116 :
1. [Low] [SILENT FAILURE] Failed durable-mirror transactions restore their queues but never re-arm the retry timer

- Location: index.html: note() 103-107 arms dirtyTimer (1500 ms) whose callback NULLS dirtyTimer then calls flushDirty(); flushDirty() 109-115 on tx failure restores dirty[k]=1 but never re-arms; flushLedger() 269-275: ledgerTimer=null at entry; the failure branch restores ledgerQ/metaQ without re-arming ledgerTimer.
   - Why it's an issue: If the page goes idle (no further note() calls) the restored queue is never retried; if the page closes before any later write, the queue dies with the tab. Overflow-only values (Storage.setItem catch -> overflow[] at 121-123) are exposed to the same window.
   - Proof: Hand-computed: flushDirty fails at t=0 -> dirty[k]=1, no timer -> no further writes -> page closed at t+60 s -> the queued write is lost.
   - Damage to the engine: Small bounded data-loss window for queued ledger/dirty writes after a transaction failure; bounded because any later note() re-arms the timer.
   - Permanent fix: Re-arm the timer in both failure branches with capped backoff: after restoring the queue, `if (!dirtyTimer) dirtyTimer = setTimeout(flushDirty, Math.min(30000, 1500 * ++dirtyRetries));` (and the ledger twin), resetting the retry counter on success. Test: force a tx failure with no subsequent writes; assert a retry fires within the backoff window and the queue drains; success resets the backoff.
   - Improvement after the fix: Failed queue flushes are retried automatically instead of waiting for unrelated writes.



Issue 117 :
1. [Low] [DATA INTEGRITY RISK] syncLedger skips reconciliation whenever local and mirror record counts are equal

- Location: index.html, lines 288-319: the only two branches are `if (mirrorN > local.length)` (restore from mirror) and `if (local.length > mirrorN)` (push to mirror); equal counts fall through with zero ID comparison.
   - Why it's an issue: Divergence with equal counts (a restore that swapped batch content without changing count; a partial delete+add pair) leaves the mirror permanently stale, and a later local loss recovers the WRONG rows.
   - Proof: Hand-computed: local = [A,B,C], mirror = [A,B,D] (counts equal) -> no branch runs -> mirror stays divergent forever; a local crash recovers D instead of C.
   - Damage to the engine: The durable mirror - the recovery source for ledger data - can silently hold a different population than local state.
   - Permanent fix: Always read the mirror rows on startup and reconcile by ID union, writing back the merged set (a full cursor read instead of count(); acceptable - it is already done whenever mirrorN > local.length). Test: seed equal counts with different IDs; assert startup reconciliation merges them and writes back the union; the fast paths for clear inequality remain.
   - Improvement after the fix: The mirror is reconciled by content, not by count, so recovery restores the right records.



Issue 118 :
1. [Low] [SILENT FAILURE] Storage removeItem/clear wrappers discard the overflow copy BEFORE the native operation, so a native throw leaves stale durable data

- Location: index.html, lines 128-137: `removeItem` does `delete overflow[key];` BEFORE `origRem.apply(...)`; `clear` does `overflow = {}` BEFORE `origClear.apply(...)`. If the native call throws (SecurityError/private-mode restrictions), the newer overflow copy is already destroyed while the older durable value survives and remains readable via getItem (125-127).
   - Why it's an issue: The wrapper exists to give overflow priority, but its ordering means a failed native op leaves the older value visible while the newer copy is gone - the exact divergence the wrapper was built to prevent.
   - Proof: Hand-computed: overflow holds v2, localStorage holds v1 -> removeItem deletes overflow, then origRem throws -> getItem returns v1 (stale) with v2 lost.
   - Damage to the engine: Rare (native removeItem/clear throwing), but the fix is trivially safe and removes a real stale-read window.
   - Permanent fix: Run the native operation first and mutate the overflow map only on success: in removeItem, `origRem.apply(this, args); delete overflow[key];` in a try/finally where overflow deletion happens after the native call succeeds; same ordering for clear. Test: force origRem to throw; assert the overflow copy survives and getItem still returns it; normal removals unchanged.
   - Improvement after the fix: Overflow and durable layers stay consistent even when native operations fail.



Issue 119 :
1. [Low] [SILENT FAILURE] Tuner rollback restores parameters but leaves the persisted applied-history and last-applied metadata claiming a rolled-back application

- Location: index.html, rollback() lines 13683-13698: restores only `TUNABLE_PARAM_REGISTRY` + `g_tunableParamLeagueOverrides` (then re-saves them); lines 13718-13721: `recordTunerAppliedHistory(appliedRecord)` and `persistTunerLastApplied(...)` write localStorage BEFORE the proposal write at 13730+, which can throw (quota) -> the catch path runs rollback -> history/last-applied keys keep claiming an application that was rolled back.
   - Why it's an issue: The audit trail records an application that did not survive; canary/audit screens act on false history.
   - Proof: Hand-computed: apply -> history/last-applied persisted -> proposal write throws -> rollback restores params but not the two localStorage records -> panels show the rolled-back config as applied.
   - Damage to the engine: Misleading audit metadata; no direct pick damage, but automated and human review screens trust a false record.
   - Permanent fix: Snapshot the two raw localStorage values before the try and restore them inside rollback, including restoring ABSENCE when they did not exist before. Test: force a proposal-write failure after history persist; assert history/last-applied are restored to their pre-apply state (or absence); a successful apply must persist them as before.
   - Improvement after the fix: Rollback is complete - parameters and their audit trail agree.



Issue 120 :
1. [Low] [PERFORMANCE RISK] Forced tracker hydration overlaps the in-flight run and an older finishing run clears the newer run's shared promise

- Location: index.html, lines 26966-26972: the force path races the in-flight promise with a 25 s cap, then UNCONDITIONALLY overwrites `g_trackerHydratePromise` with a new run while the old one may still execute; lines 27101-27104: the run's `finally { archiveExpiredTrackedPicks(); renderTrackedPicks(); g_trackerHydratePromise = null; }` clears the shared slot unconditionally - an OLD finishing run nulls the slot owned by a NEWER in-flight run, letting a third caller start a third overlapping hydration; two overlapping runs also both write `g_trackerState` (merge + save at 27073-27090) in completion order, so a stale load can overwrite a newer snapshot.
   - Why it's an issue: Ownership of the shared hydration slot is unmanaged: unbounded overlapping runs and stale-completion clobbers.
   - Proof: Hand-computed: run A (slow) in flight; force starts B (slot overwritten); A finishes -> nulls the slot while B still runs -> caller C starts a third run; A's late completion writes g_trackerState after B's, overwriting newer data.
   - Damage to the engine: Overlapping hydrations duplicate network/state work and can regress the tracker state to an older snapshot (bounded by the 25 s race window).
   - Permanent fix: Generation/owner-specific slot clearing (`if (g_trackerHydratePromise === myPromise) g_trackerHydratePromise = null;`) and a stale-generation write guard that skips g_trackerState writes from superseded runs. Test: overlap two hydrations; assert the older run cannot clear the newer's slot and cannot overwrite newer state; sequential behaviour unchanged.
   - Improvement after the fix: Hydration runs are properly owned; stale completions can no longer clobber fresh state.



Issue 121 :
1. [Low] [DESIGN FLAW] SportyBet settlement scope defaults to "regulation_only" for uninformative market descriptions, a potential systematic UNDER-side bias on totals

- Location: index.html, bbSportyStampSettlementScope (3048-3049): defaults an uninformative market description to `scope || "regulation_only"` with source label `sportybet_general_rule_default_regulation_only`.
   - Why it's an issue: The engine's regulation-only model scope (bbOtAllowance returns 0 for every market and margin, asserted by the self-test at 42079 - a deliberate, test-asserted contract, correctly disclosed in sim metadata as `fullGameSettlementScope:"REGULATION_MODEL_FOR_ALL_MARKET_LINES; EXTERNAL_SETTLEMENT_USES_OFFICIAL_MARKET_RULES"` with `pointsAddedToSamples:false`) is honest about being a default here - but if SportyBet settles basketball FT totals OT-inclusive, the regulation-only model carries a small systematic UNDER-side bias (~1.5-3 pts on totals).
   - Proof: Hand-computed: regulation model of a game that goes to OT (final 108-104, regulation 100-100) prices totals ~2-4 points lower than the OT-inclusive settlement basis whenever the market settles OT-inclusive.
   - Damage to the engine: A small systematic UNDER bias on totals markets for providers that settle OT-inclusive; no incorrect records - a modelling scope decision that defaults silently.
   - Permanent fix: Implement real per-league OT allowances inside `bbOtAllowance` (the plumbing already exists end-to-end: `_configuredOt*` diagnostic inputs, the `overtimeTeamAAllowance` caller parameters at 39827) keyed by each provider's documented settlement rule, so the model scope matches the settlement scope per league. Test: for a league documented OT-inclusive, assert bbOtAllowance returns the configured allowance and totals projections shift by ~the allowance; regulation-only leagues unchanged; the 42079 self-test updated to the per-league policy.
   - Improvement after the fix: Model scope matches each provider's actual settlement scope, removing the systematic UNDER bias where it applies.



Issue 122 :
1. [Low] [SILENT FAILURE] Learner IndexedDB transaction failures bypass the localStorage fallback queue

- Location: index.html, lines 47326-47337: `tx.onerror`/`tx.onabort` -> `fin(false)` with only a warning; the localStorage fallback queue is reachable ONLY when `bbALDB` is falsy - a present-but-failing DB never uses it.
   - Why it's an issue: The fallback exists for exactly this failure class but is gated on the wrong condition. Mitigation found on verification: line 47316 `try { if (window.bbDurable) window.bbDurable.mirrorBatch(batch); } catch (_dm) {}` mirrors EVERY batch into the separate BB_DURABLE_V1 ledger store before the IDB path, and syncLedger restores mirror-only batches at startup - so the batch is usually recoverable; the residual risk is a failing mirror too (different database) or equal-count divergence.
   - Proof: Hand-computed: bbALDB set, tx aborts -> fin(false), no queueing -> batch only in the mirror; recovery depends solely on the mirror path.
   - Damage to the engine: Transient learner transaction failures degrade to single-copy (mirror) persistence instead of the designed two-level fallback.
   - Permanent fix: Route failed tx batches into the fallback queue with an idempotent `fin(false)` (queueing must not run twice for one batch). Test: force a tx abort; assert the batch lands in the fallback queue exactly once and is flushed later; bbALDB-null behaviour unchanged.
   - Improvement after the fix: Transaction failures still reach the designed fallback instead of relying on the mirror alone.



Issue 123 :
1. [Low] [SILENT FAILURE] The learner fallback flush clears the queued batches BEFORE the localStorage write is confirmed and never restores them on failure

- Location: index.html, lines 47201-47220: `bbALFallbackBatchWriteQueue.clear()` and `bbALFallbackBatchWriteResolvers.splice(0)` happen BEFORE `localStorage.setItem`; the catch only warns + resolves false and never restores the queue - a failed flush empties the in-memory recovery queue; the pagehide path (50506) uses this same function.
   - Why it's an issue: The flush destroys its own retry payload before knowing the write succeeded.
   - Proof: Hand-computed: quota exceeded -> queue cleared, setItem throws -> warn + false -> batches gone from memory (recoverable only via the mirror).
   - Damage to the engine: A failed flush turns a recoverable queue into nothing but the mirror copy.
   - Permanent fix: Restore failed batches into the queue with bounded retry and a resolve-once guarantee: capture the arrays first, clear only on setItem success, and on failure re-assign them to the queue/resolvers. Test: force setItem to throw; assert the queue still holds the batches and a later flush succeeds; a successful flush clears exactly once.
   - Improvement after the fix: Failed fallback flushes keep their payload for retry.



Issue 124 :
1. [Low] [PERFORMANCE RISK] PWA startup restore can overwrite input typed during the async restore window

- Location: index.html, lines 55147-55152: `boot()` runs `loadLatestState().then(...)` and installs the `markUserInteraction` listeners (pointerdown/keydown/touchstart) only INSIDE the callback, AFTER `restoreNow(state)`; restoreNow (55111-55135) applies all controls/sections/results with NO `userInteracted` guard.
   - Why it's an issue: Input typed between page load and the async restore completing is overwritten - the interaction guard is installed after it is needed.
   - Proof: Hand-computed: boot -> restore starts (idbGet, typically single-digit ms but real on slow devices with large state) -> user types in a control -> restore completes -> restoreNow overwrites the control.
   - Damage to the engine: On slow devices with large saved workspaces, early user input can be silently replaced by the restored state.
   - Permanent fix: Install the interaction listeners BEFORE starting the async load and skip restore when `userInteracted` is already true. Test: set the listeners, type during the restore window, and assert the typed value survives; a restore with no interaction applies fully.
   - Improvement after the fix: User input always wins over the startup restore.



Issue 125 :
1. [Low] [CONFIRMED BUG] normalizeTeamName strips `&` before the `& -> " and "` replacement can run, making the rule dead

- Location: index.html, lines 23641-23651: the chain is `.replace(/\ba&m\b/g, "a and m")` then `.replace(/[.''()<>&"]/g, "")` then `.replace(/\bsaint\b/g, "st")` then `.replace(/&/g, " and ")`. The character class removes every `&`, so the later `.replace(/&/g, " and ")` is dead code: "North & South" -> "north south" but "North and South" -> "north and south".
   - Why it's an issue: Exact-match callers (fixture selection, team identity) fail on the &/and spelling difference, although the special-case `\ba&m\b` ordered FIRST (and surviving) proves the intent was &-to-and equivalence.
   - Proof: Hand-computed on the chain: input "A & B" -> after the strip class "a b" -> the final &-replace has nothing to match; input "A and B" -> "a and b". Two spellings of the same name normalize differently.
   - Damage to the engine: Team names differing only by "&" vs "and" fail exact matching, splitting identities in fixture selection.
   - Permanent fix: Reorder the chain: the a&m special case first, then `.replace(/&/g, " and ")`, THEN the punctuation-strip class (without needing & in it, though keeping it is harmless once the replacement ran first). Test: "North & South" and "North and South" must normalize identically; "A&M" must still map via its special case.
   - Improvement after the fix: &- and and-spelled team names unify to one normalized identity.



Issue 126 :
1. [Low] [LIKELY BUG] Contextual pace adjustments coerce missing verified rest/schedule inputs to zero - latent until a producer sets the verification flags

- Location: index.html, lines 32950-32958: `const restA = Number(root.A && root.A.restDays)` coerces BEFORE validation, and `Number(null)/Number("")/Number(false)` are all 0, so a verification flag paired with a missing value yields a fabricated rest differential flowing into expectedPossessions at 33288 (`baseExpectedPossessions + Number(contextualAdjustments.total || 0)`).
   - Why it's an issue: LATENT: reachability is refuted for the current code - `restDaysVerified` appears ONLY at 32951 and `scheduleStrengthPaceIndexVerified` ONLY at 32958 (the guards themselves); bb-fetch.js produces `restDays` (5460, 5495, 6581, 6809, 8688, 8719) but NEVER sets either flag, so the adjustments are always skipped today. The defect activates only when a future producer or imported context data sets a verification flag without a valid value.
   - Proof: Hand-computed: `{restDays: null, restDaysVerified: true}` -> Number(null)=0 -> a fabricated 0-rest-days input passes the verified gate.
   - Damage to the engine: None today; a wrong-rest-days fabrication in any future integration path that sets the flags without valid values.
   - Permanent fix: Validate the raw values with strict-finite BEFORE coercion, keeping genuine 0 valid: `const _rawRest = root.A && root.A.restDays; const restA = (bbStrictFinite(_rawRest) ? Number(_rawRest) : 0);` (and the schedule-strength twin). Test: a verified flag with a null value must not fabricate a differential; `{restDays: 0, restDaysVerified: true}` must still be honoured as genuine 0.
   - Improvement after the fix: The guard family cannot be bypassed by missing values in any future producer.



Issue 127 :
1. [Low] [SILENT FAILURE] Data-quality badge builders are hard-wired to return empty via kill-switch returns preceding their try blocks

- Location: index.html, line 53266: `window.bbDqChipHtml = function (p) { return ""; try { ... } catch (e) { return ""; } };` and 53268-53270: `window.bbDqChipEl = function (info) { return null; try { ... } catch (e) { return null; } };` - the kill-switch returns precede the try, so the implementations are unreachable; consumers (27929, 38525) render no badge.
   - Why it's an issue: The quality page documents DQ H/M/L badges and the call sites still invoke the APIs, but the result is hard-wired empty - a promised, invoked feature that always returns nothing. The `return ""; try {` shape reads as a deliberate kill-switch; if the disable is intentional, the defect is the promised UI copy plus the dead invocations.
   - Proof: Executed (grep): the return statements precede the try blocks; zero reachable badge-rendering code; both consumers receive ""/null.
   - Damage to the engine: Data-quality badges are silently absent while the interface promises them - misleading displayed state (no badges look like "no data-quality info").
   - Permanent fix: If the badges are meant to be live, remove the two kill-switch returns and keep the implementations; if the disable is deliberate, stop calling the dead APIs and remove the UI copy promising badges - one decided form, no half state. Test (live form): feed a pick with DQ info; assert the H/M/L chip renders; force a throw inside the builder and assert the catch returns ""/null gracefully.
   - Improvement after the fix: The data-quality feature is either functioning or honestly removed - no silent empty contract.



Issue 128 :
1. [Low] [CONFIRMED BUG] Worker base URL is hard-coded 9+ times under two global names - any endpoint change must edit every copy

- Location: the literal "https://thebetceo-engine.ridwantunde636.workers.dev" is repeated 9+ times: bb-fetch.js lines 3, 191, 222, 7599, 7645; index.html 10390 (WORKER_URL), 43639, 44053, 44622; two global names for one thing (WORKER_URL -> WORKER_BASE_URL derived at 12440).
   - Why it's an issue: A single configuration value scattered across two files and two names; any base-URL change must find and edit every copy, and a missed copy silently splits traffic between endpoints (drift risk).
   - Proof: Executed (grep): 9 occurrences of the literal across the two files; two names (WORKER_URL, WORKER_BASE_URL) for the same value.
   - Damage to the engine: No wrong results today; a missed edit during an endpoint change silently routes part of the traffic to a stale host.
   - Permanent fix: Route every fallback through ONE accessor (`bbWorkerBase()` returning the single constant; WORKER_BASE_URL derived from it) and delete the other literals - fixes stay in the same classic-script/global style. Test: grep confirms a single definition; change the constant and assert every consumer (worker requests, probes, packs) uses the new base.
   - Improvement after the fix: One edit point for the worker endpoint; no possibility of split-endpoint drift.



Issue 129 :
1. [Low] [SECURITY RISK] An empty cloud token still sends an "Authorization: Bearer " header with no value

- Location: index.html: CLD.tok coalesces to "" (49691: `localStorage.getItem("BB_CLOUD_TOKEN") || ""`), and bbCloudReq (49785) always builds `Authorization: "Bearer " + CLD.tok` - so with no token the header "Bearer " (empty) is sent. Every request path that reaches 49785/49892 IS guarded by `!CLD.tok` checks (49817, 49827, 49868, bbRLEligible 49880), so the empty header is unreachable through the normal flows - hence Low hygiene only. (The original headline "Bearer undefined" was checked and is wrong for this revision: no code path produces the string "undefined" in the header. The token being sent to two origins by configuration is by design.)
   - Why it's an issue: The guard-by-caller pattern leaves the low-level builder itself willing to send an empty bearer header if a future call path forgets the guard.
   - Proof: Hand-computed: CLD.tok = "" -> header string "Bearer " -> an anomalous header on any future unguarded path.
   - Damage to the engine: None through current paths; latent malformed-header behaviour for future callers.
   - Permanent fix: In bbCloudReq build the headers conditionally: `const headers = CLD.tok ? Object.assign({ Authorization: "Bearer " + CLD.tok }, base) : base;`. Test: call bbCloudReq with an empty token and assert no Authorization header is present; with a token the header is unchanged.
   - Improvement after the fix: The request builder itself never emits an empty credential header.



Issue 130 :
1. [Low] [CONFIRMED BUG] The team dropdown fills stale suggestions over a cleared input while the catalog request is in flight

- Location: bb-fetch.js, onTeamInput (987-1046): after `await fetchLeagueTeamCatalog` the code checks ONLY `currentSignal.aborted` (1024) and never re-reads the input - clearing the field while the catalog request is in flight still fills `drop.innerHTML` and sets display:block (1036-1043): stale suggestions over an empty input. (The empty-query half of the original claim was checked and is already handled: `if (!val) { closeDrop(dropId); return; }` at 1009-1011.)
   - Why it's an issue: The input value can change during the awaited fetch; only the abort signal is re-checked, not the text the user actually sees in the field.
   - Proof: Hand-computed: type "lak", request fires, clear the field, response arrives -> currentSignal not aborted -> dropdown fills with Lakers suggestions over an empty input.
   - Damage to the engine: A stale dropdown under a cleared/changed input invites selecting a team the user already removed - wrong input in a UI path.
   - Permanent fix: After the await, bail when the input changed: `if (input.value.trim() !== val) return;` before rendering the dropdown. Test: start a slow catalog request, clear the input, and assert no dropdown appears when the response lands; a matching unchanged input must still render.
   - Improvement after the fix: Suggestions always correspond to the input's current text.



Issue 131 :
1. [Low] [SILENT FAILURE] One failed worker health probe wipes the known-good capabilities, going dark for up to 60-300 seconds

- Location: bb-fetch.js, bbProbeWorker (1611-1624): ANY failed probe (2.5 s timeout, 5xx, blip) sets `__bbCaps.caps = null` - the previous good capabilities are discarded; features depending on caps (packs/slate) go dark for up to 60 s (300 s when caps were known).
   - Why it's an issue: A single network blip destroys cached, previously-verified capabilities instead of keeping them with an age bound. (The "priming covers fewer seasons" half of the original claim was checked and is not confirmed: the current bbPrimeFromWorker (1578-1600) primes the same season set the live path requests.)
   - Proof: Hand-computed: caps known and healthy -> one 2.5 s timeout -> caps null -> packs/slate disabled until the next successful probe (60-300 s).
   - Damage to the engine: Transient probe failures disable pack/slate features unnecessarily; users lose functionality for minutes after one blip.
   - Permanent fix: Keep the last good caps with a max-age and only null them after repeated failures (e.g. two consecutive probes): `if (!ok) { __bbCaps.failures = (__bbCaps.failures || 0) + 1; if (__bbCaps.failures >= 2) __bbCaps.caps = null; } else { __bbCaps.failures = 0; }`. Test: one failed probe must keep the previous caps; two consecutive failures must clear them; a success resets the counter.
   - Improvement after the fix: Capabilities tolerate single-probe blips and only drop out on sustained failure.



Issue 132 :
1. [Low] [SILENT FAILURE] Empty standings tables are cached for 6 hours and the global cache object is read unguarded

- Location: bb-fetch.js, fetchLeagueStandings (768-806): an empty table ({} - no entries parsed) is cached `window._espnStandingsCache[lk] = { data: table, ts }` for 6 h (795) with no emptiness check; the read at 773 (`window._espnStandingsCache[lk]`) is outside the try - initialised in index.html:29479 before any user-triggered call, so it is only a load-order hazard.
   - Why it's an issue: One transient empty standings response poisons the cache for 6 h; the unguarded global read breaks if load order ever changes.
   - Proof: Hand-computed: standings request hits a moment when no rows parse -> {} cached 6 h -> standings panels show empty for the league for 6 hours.
   - Damage to the engine: Displayed standings stay empty for hours after one bad response; the global-read hazard is latent only.
   - Permanent fix: Guard the read (`window._espnStandingsCache = window._espnStandingsCache || {};` at function top) and skip caching when `!Object.keys(table).length`. Test: an empty standings response must not be cached and a later request must re-fetch; a populated table caches as before.
   - Improvement after the fix: Empty standings responses are retried instead of cached, and the cache object access is order-safe.



Issue 133 :
1. [Low] [CONFIRMED BUG] Missing KBL team codes render as the literal string "undefined", and the EuroLeague boxscore pump leaks its job key when the apply step throws

- Location: bb-fetch.js, two small confirmed defects: (1) line 5611: `String(isHome ? g?.tcodeH : g?.tcodeA || "")` parses as `isHome ? tcodeH : (tcodeA || "")` - a missing tcodeH yields the literal string "undefined" as the team code; (2) the EuroLeague boxscore pump (4381-4388): `state.keys.delete(job.key)` (4387) is skipped when bbEuroFetchGameBoxscore/bbEuroApplyHistoryBoxscore THROWS - the leaked key blocks re-enqueue (the `state.keys.has(key)` guard at 4378) for the session.
   - Why it's an issue: Two independent small defects in sibling code: a precedence bug producing "undefined" team codes, and a missing finally that permanently blocks one boxscore job per throw.
   - Proof: Hand-computed: (1) g.tcodeH undefined, isHome true -> "undefined" displayed as the code; (2) apply throws -> delete skipped -> the key stays in state.keys -> that game's boxscore is never retried this session.
   - Damage to the engine: Wrong team-code display on KBL rows and a permanently-stalled EuroLeague boxscore refresh slot per thrown apply.
   - Permanent fix: (1) line 5611 -> `String((isHome ? g?.tcodeH : g?.tcodeA) || "")`; (2) wrap the apply/delete in try/finally so `state.keys.delete(job.key)` always runs. Test: a KBL row with missing tcodeH must render an empty code; force the apply to throw and assert the key is removed and the job re-enqueues on the next tick.
   - Improvement after the fix: Team codes are never the string "undefined" and the boxscore pump self-heals after throws.



Issue 134 :
1. [Low] [DESIGN FLAW] fetchScheduleCore's gameRefs literal contains duplicate competitionId/seasonId keys (last wins, first dead) and KBL_API_HEADERS is defined but never used

- Location: bb-fetch.js, fetchScheduleCore gameRefs literal: duplicate `competitionId` (1925 _exactCompetitionId vs 1933 bbEspnCompetitionIdentity - last wins, first dead) and duplicate `seasonId` (1926 `||`-chain vs 1934 `??`-chain - last wins); KBL_API_HEADERS (5564-5569) defined and never used (grep count 1 = the definition only). (The "_requiredLineCount = 0" claim was checked and not reproduced: 2012 assigns _verifiedRegP; that variant is not in this file.)
   - Why it's an issue: Duplicate object keys silently discard one computation of each field (whoever wrote both intended only one to win, but the surviving expression is a silent choice), and a dead header constant implies an auth contract that does not exist.
   - Proof: Executed (grep): two competitionId/seasonId keys in one literal; KBL_API_HEADERS has exactly one occurrence.
   - Damage to the engine: None today (both surviving expressions are valid); latent drift hazard whenever either expression changes without the other being removed - the same pattern that already produced real drift in the duplicated decoder defect.
   - Permanent fix: Keep ONE decided form: keep the `??` versions at 1933-1934 and delete the 1925-1926 pair; delete KBL_API_HEADERS. Test: grep shows single occurrences; a schedule fetch must resolve competitionId/seasonId identically to the current surviving expressions.
   - Improvement after the fix: The gameRefs literal has one owner per field and no dead auth constant.

