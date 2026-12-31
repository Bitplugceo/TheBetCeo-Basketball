/* PART of index.html. */
/* Design: the better number of the open game, asked for before the simulation. own: the last-five numbers by market. It is worked out in shadow too and kept with the picks; it moves the game only when
   the switch "ratings" is on for the league. The switch of the whole game is the one of the full-game total. */
function better(own, league, meta, away) {
  window.__bbBetterNow = null; var ev = E(), sw = window.engineSwitches, lg = lower(league), word = sw ? sw.get("ratings", lg, "ft") : "off"; if (killed() || !ev || !ev.betterShifts || !window.bbTeamRatings) return null;
  var rate = window.bbTeamRatings.find(league, meta); if (rate && away) { /* who is missing tonight counts in both numbers, whole */ var T = away[0] + away[1], D = away[0] - away[1], and = function (v, x) { return isFinite(v) && v !== null ? v + x : v; }; rate = Object.assign({}, rate, { t: and(rate.t, T), d: and(rate.d, D), f: and(rate.f, T / 2), m: and(rate.m, D / 2) }); }
  var shifts = ev.betterShifts(rate, own); if (["ft", "team_a", "team_b", "handicap"].some(function (k) { return !isFinite(shifts[k]); })) return null;
  if (isFinite(shifts.h1)) shifts.h2 = Math.round((shifts.ft - shifts.h1) * 1000) / 1000; /* the halves make the whole game */ shifts.hq = shifts.lq = Math.round(shifts.ft / 4 * 1000) / 1000; shifts.w_ou = shifts.ft; return window.__bbBetterNow = { on: word === "on", shifts: shifts, numbers: ev.ratedNumbers(rate), games: rate.n };
}
function postSim(picks, league, meta) {
  if (!Array.isArray(picks) || !picks.length) return 0;
  var pre = window.__bbEvPreSimulationApplied || {};
  var ev = E(), lg = lower(league), ek = eventKey(lg, meta), touched = [];
  var preAdv = window.__bbEvPreSimulationAdv || {};
  picks.forEach(function (p) {
    if (!p || typeof p !== "object") return;
    var mk = lower(p.marketKey), rec = pre[mk], ra = preAdv[mk];
    if (ev) p.bbEvFormula = ev.FORMULA_ID;
    if (ra && ra.why) p.bbAdvWhy = ra.why;
    else if (ra) {
      p.bbAdvProjection = ra.projection; p.bbAdvBase = ra.base; p.bbAdvCorrection = ra.correction; p.bbAdvW = ra.w;
      if (ra.arm) p.bbAdvArm = ra.arm;
      if (ra.correction && Math.abs(ra.correction) >= 0.05) {
        p.advancedStatsPromotion = { key: ra.key, state: ra.state, arm: ra.arm, w: ra.w, correction: ra.correction, explanation: ra.explanation };
        touched.push(mk + ":adv" + ra.correction);
      }
    }
    if (rec) {
      p.bbEvLiveCfg = JSON.stringify(rec.cfg);
      p.bbEvArm = rec.arm;
      p.bbEvCorrection = rec.correction;
      p.bbEvVersion = (ev && ev.VERSION || "") + "|projection|" + rec.arm + "|v" + (rec.version == null ? "0" : rec.version) + "|" + (rec.fingerprint || "default");
      p.evidencePromotion = { kind: "projection", key: rec.key, scope: rec.scope, state: rec.state, arm: rec.arm, cfg: rec.cfg, correction: rec.correction, status: rec.status, explanation: rec.explanation };
      if (rec.status === "APPLIED" && Math.abs(rec.correction) >= 0.05) {
        p.note = (p.note ? String(p.note) + " · " : "") + "Evidence-promoted setting (" + rec.state + (rec.state === "CANARY" ? ", " + rec.arm + " arm" : "") + "): projection " + (rec.correction > 0 ? "+" : "") + rec.correction.toFixed(2) + ". " + rec.explanation;
        touched.push(mk + ":" + rec.correction);
      }
    }
    if (resting() || !st.registry || !ev) return;
    var lt = ev.livePromotionFor(st.registry, lg, mk === "w_ou" ? "ft" : mk, ek, "threshold");
    if ((!lt || lt.value == null || !isFinite(Number(lt.value))) && ev.MULT_GRID) {
      var lm = ev.livePromotionFor(st.registry, lg, mk === "w_ou" ? "ft" : mk, ek, "thrmult");
      if (lm && lm.value != null && isFinite(Number(lm.value)) && Number(lm.value) > 0) {
        var base = NaN;
        try { base = typeof window.getLeagueEdgePointThreshold === "function" ? Number(window.getLeagueEdgePointThreshold(league, mk === "w_ou" ? "ft" : mk)) : NaN; } catch (_b) {}
        if (base > 0) lt = { entry: lm.entry, arm: lm.arm, value: Math.round(base * Number(lm.value) * 100) / 100, version: lm.version || null, fingerprint: lm.fingerprint || null };
      }
    }
    if (!lt || lt.value == null || !isFinite(Number(lt.value)) || Number(lt.value) < 0) return;
    var bufMoved = Number(p.bbBufSteps) > 0 && isFinite(Number(p.bbBufMidEdge));
    var thr = Number(lt.value), edge = bufMoved ? Number(p.bbBufMidEdge) : Number(p.edge), line = Number(p.line);
    p.bbEvThreshold = thr;
    p.effectiveThreshold = thr;
    if (!p.bbEvVersion) p.bbEvVersion = (ev.VERSION || "") + "|threshold|" + lt.arm + "|v" + (lt.version == null ? "0" : lt.version) + "|" + (lt.fingerprint || "default");
    p.bbEvArm = p.bbEvArm || lt.arm;
    p.evidenceThreshold = { key: lt.entry.key, state: lt.entry.state, arm: lt.arm, value: thr, explanation: lt.entry.explanation || "" };
    if (!isFinite(edge) || edge === 0 && !isPlay(p)) return;
    if (isPlay(p) && Math.abs(edge) < thr) {
      p.blockedPick = p.blockedPick || p.pick;
      p.pick = "NO PLAY"; p.displayPick = "NO PLAY"; p.bufferedPickText = "NO PLAY";
      p.noPlayReason = "Evidence-promoted edge threshold " + thr + " pts (" + lt.entry.state + (lt.entry.state === "CANARY" ? ", " + lt.arm + " arm" : "") + "): edge " + Math.abs(edge).toFixed(2) + " did not clear it. " + (lt.entry.explanation || "");
      p.predictionText = "NO PLAY"; p.whyPick = p.noPlayReason; p.isLock = false; p.lockRestricted = true; p.status = "NO PLAY"; p.noPlay = true; p.note = null; p.intelligenceNote = null; p.reconNote = null;
      if (typeof bbSetFinalConfidenceGrade === "function") bbSetFinalConfidenceGrade(p, null);
      touched.push(mk + ":blocked@" + thr);
    } else if (!isPlay(p) && mk !== "w_ou" && (!simFinal(p) || mk === "handicap") && isFinite(line) && Math.abs(edge) >= thr && typeof bbALCanReviveNoPlay === "function" && bbALCanReviveNoPlay(p) && !(p.marketIntegrity && p.marketIntegrity.status === "BLOCKED") && typeof bbALBuildPickForEdge === "function") {
      var roleA = "unknown";
      try { roleA = typeof getFixtureSideRole === "function" ? getFixtureSideRole("A") : "unknown"; } catch (_r) {}
      var np = bbALBuildPickForEdge(p, edge, roleA);
      if (!np || /NO PLAY/i.test(np)) return;
      if (/^(OVER|UNDER)$/.test(np)) np += " " + line;
      var tried = bbBufferSimTrial(mk === "handicap" ? Object.assign({}, p, { side: edge > 0 ? "home" : "away" }) : p, np);
      if (tried === false) return;
      if (mk === "handicap") p.side = edge > 0 ? "home" : "away";
      if (tried) BB_BUFFER_SIM_FIELDS.forEach(function (k) { if (tried[k] === undefined) delete p[k]; else p[k] = tried[k]; });
      p.pick = np; p.displayPick = np; p.bufferedPickText = np; p.note = null;
      p.noPlayReason = "Evidence-promoted edge threshold " + thr + " pts cleared (" + lt.entry.state + "); every other safety gate still applies. " + (lt.entry.explanation || "");
      if (tried) {
        p.confidenceFinalized = false;
        bbSetFinalConfidenceGrade(p, resolveConfidenceGradeFromWinProbability(bbConditionalWinProbability(Number(p.winProbability), p.pushProbability), lg, mk));
      } else try { if (typeof bbALRecalcProbability === "function") bbALRecalcProbability(p, league); } catch (_pr) {}
      try { if (mk !== "handicap") delete p.bbBufV; bbApplyMainLines([p], league); } catch (_ml) {}
      touched.push(mk + ":revived@" + thr);
    }
  });
  try { betterMarks(picks, lg); } catch (_m) {}
  try { honestPass(picks, lg, ev); } catch (_h) {}
  try { centrePass(picks, lg, ev); } catch (_c) {}
  try { window.__bbEvRunRate = window.bbTeamRatings ? window.bbTeamRatings.find(league, meta) : null; } catch (_r) {}
  st.lastApplied = touched;
  return touched.length;
}
