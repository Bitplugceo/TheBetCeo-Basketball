/* PART of index.html. Inside , piece 2 of 11. */
  function sideOf(m) {
    var s = String(m && (m.side || "") || "").toUpperCase();
    if (s === "OVER" || s === "UNDER" || s === "A" || s === "B" || s === "HOME" || s === "AWAY") return s;
    var p = String(m && (m.originalPick || m.pick) || "").toUpperCase();
    if (/\bOVER\b/.test(p)) return "OVER";
    if (/\bUNDER\b/.test(p)) return "UNDER";
    return s || null;
  }
  /* Design: A graded pick keeps its score with Team A first ("112 - 98"), not the number its market needs. The number is
     read back from there, and it counts only when it gives the saved result again. */
  var PICK_SCORE_MARKETS = { team_a: 1, team_b: 1, h1_team_a: 1, h1_team_b: 1, winner: 1, handicap: 1 };
  function gradeOf(mk, side, line, v) {
    var margin = MARGIN_MARKETS.indexOf(mk) >= 0;
    if (margin ? side !== "TEAM_A" && side !== "TEAM_B" : side !== "OVER" && side !== "UNDER") return null;
    if (line === null && mk !== "winner") return null;
    var d = mk === "winner" ? v : margin ? v + line : v - line;
    return Math.abs(d) < 1e-9 ? "PUSH" : ((side === "TEAM_A" || side === "OVER") === (d > 0) ? "WIN" : "LOSS");
  }
  function pickActual(p, m) {
    var mk = lower(m && m.marketKey), res = resultOf(m), half = /^h1_/.test(mk);
    if (!p || typeof p !== "object" || !res || PICK_SCORE_MARKETS[mk] !== 1) return null;
    /* until 20 Dec 2026 a reversed fixture was saved, and graded, with the other team first */
    var fm = p.snapshot && p.snapshot.fixtureMeta, side = p.windowIdentities && p.windowIdentities.sideTeamIds, first = String(p.homeId || "");
    if (first && (fm && fm.homeAwayReversedWarning === true && first === String(fm.homeId || "") || side && side.A && String(side.A) !== first && String(side.A) === String(p.awayId || ""))) return { value: null, why: "reversed_fixture" };
    var t = /^(\d{1,3})\s*[-\u2013:]\s*(\d{1,3})$/.exec(String(p.actualScore == null ? "" : p.actualScore).trim()), g = p.gameScore && typeof p.gameScore === "object" ? p.gameScore : {};
    var a = num(t ? t[1] : half ? g.h1a : g.a), b = num(t ? t[2] : half ? g.h1b : g.b);
    if (a === null || b === null) return null;
    var v = MARGIN_MARKETS.indexOf(mk) >= 0 ? a - b : /team_a$/.test(mk) ? a : b;
    return gradeOf(mk, sideOf(m), num(m.line), v) === res ? { value: v, why: null } : { value: null, why: "score_disagrees_with_result" };
  }
  function savedPickOf(b, m) {
    var p = b && b.sourceSnapshots && b.sourceSnapshots.legacyTrackedPick;
    return p && typeof p === "object" ? p : m && m.features && m.features.legacyTrackedPick || null;
  }
  function actualOf(b, m) {
    var v = num(m && m.actualValue);
    if (v !== null || !resultOf(m)) return { value: v, why: m && m.actualValueWhy || null };
    return pickActual(savedPickOf(b, m), m) || { value: null, why: m && m.actualValueWhy || null };
  }
  /* two lists of the same games; a list that is not there at all takes nothing from the other */
  function pairClean(x, y) {
    if (!Array.isArray(x) || !Array.isArray(y) || !x.length || !y.length) return [finiteList(x), finiteList(y)];
    var a = [], b = [];
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var u = num(x[i]), w = num(y[i]); if (u !== null && w !== null) { a.push(u); b.push(w); } }
    return [a, b];
  }
  function seriesOf(b, mk) {
    var s = b && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk];
    if (!s || typeof s !== "object") return null;
    var a = pairClean(s.aS, s.aA), b2 = pairClean(s.bS, s.bA), h = pairClean(s.aH, s.bH);
    return { aS: a[0], aA: a[1], bS: b2[0], bA: b2[1], aH: h[0], bH: h[1] };
  }
  function seriesDepth(s) {
    if (!s) return 0;
    return Math.min(s.aS.length, s.aA.length, s.bS.length, s.bA.length);
  }

  function classifyRecord(b, m) {
    var reasons = [], hard = [], partial = [];
    var mk = lower(m && m.marketKey);
    var cap = num(b && b.capturedAtMs), ev = num(b && b.eventDateMs);
    if (!isMs(ev) && !(b && b.eventId)) return { status: STATUS.UNREPAIRABLE, reasons: ["no_event_date_and_no_event_id"] };
    if (!isMs(cap)) hard.push("capture_time_missing");
    if (isMs(cap) && isMs(ev) && cap >= ev) hard.push("captured_at_or_after_start");
    if (b && b.homeAwayReversedWarning) hard.push("home_away_reversed_warning");
    if (b && normName(b.teamAName) && normName(b.teamAName) === normName(b.teamBName)) hard.push("team_a_equals_team_b");
    if (!mk || mk === "unknown") hard.push("market_unknown");
    var res = resultOf(m), got = actualOf(b, m), act = got.value, line = num(m && m.line), side = sideOf(m);
    if (res && act === null) { hard.push("result_without_actual_value"); if (got.why) hard.push(got.why); }
    if (res && act !== null && line !== null && (side === "OVER" || side === "UNDER") && String(m.decision || "").toUpperCase() !== "NO PLAY" && String(m.marketKey || m.market || "").toLowerCase() !== "w_ou") { /* Design: Winner & Total is graded as one joint bet, never as a plain total. */
      var expect = act === line ? "PUSH" : ((side === "OVER") === (act > line) ? "WIN" : "LOSS");
      if (expect !== res) hard.push("grading_mismatch");
    }
    if (!isMs(ev)) partial.push("event_date_missing");
    if (!(b && b.eventIdentityVerified === true)) partial.push("event_identity_unverified");
    if (!competitionOf(b)) partial.push("competition_id_missing");
    if (res && act !== null && side !== "OVER" && side !== "UNDER" && mk !== "w_ou" && String(m.decision || "").toUpperCase() !== "NO PLAY") { var fits = gradeOf(mk, side, line, act); if (fits && fits !== res) hard.push("grading_mismatch"); }
    if (line === null && mk !== "winner") partial.push("no_market_line");
    var s = seriesOf(b, mk), depth = seriesDepth(s);
    if (!s) partial.push("no_captured_input_series");
    else if (depth < WINDOW) partial.push(depth >= 5 ? "series_last5_only" : "series_short");
    if (hard.length) return { status: STATUS.QUARANTINED, reasons: hard.concat(partial) };
    reasons = partial;
    return { status: reasons.length ? STATUS.PARTIAL : STATUS.VERIFIED, reasons: reasons, seriesDepth: depth };
  }

