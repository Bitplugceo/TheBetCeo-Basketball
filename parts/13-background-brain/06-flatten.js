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

  var IDENTITY_PARTIAL = { event_identity_unverified: 1, competition_id_missing: 1 };
  function gateFailures(q) {
    if (q.status === STATUS.QUARANTINED || q.status === STATUS.UNREPAIRABLE) return [q.status.toLowerCase()];
    return (q.reasons || []).filter(function (x) { return IDENTITY_PARTIAL[x] === 1; });
  }
  var BUFFER_RELEASE_MS = Date.UTC(2026, 11, 19, 8, 17, 53);
  var BUFFER_MARKETS = { ft: 1, h1: 1, h2: 1, team_a: 1, team_b: 1, h1_team_a: 1, h1_team_b: 1, q1: 1, q2: 1, q3: 1, q4: 1, q1_team_a: 1, q1_team_b: 1 };
  function bufferOf(m, mk, capMs) {
    var f = m && m.features || {}, v = f.bbBufV ? String(f.bbBufV) : null, steps = num(f.bbBufSteps);
    if (!v) return { known: !(BUFFER_MARKETS[mk] === 1 && isMs(capMs) && capMs >= BUFFER_RELEASE_MS), moved: false };
    if (!(steps > 0)) return { known: true, moved: false, version: v };
    var ml = num(f.bbBufMidLine), me = num(f.bbBufMidEdge);
    if (ml === null || me === null) return { known: false, moved: true, version: v };
    return { known: true, moved: true, version: v, steps: steps, mainLine: ml, mainEdge: me, mainPick: f.bbBufMidPick ? String(f.bbBufMidPick) : null, atMs: num(f.bbBufAt) };
  }

  var RECON_OK = { "BB-L5-RECONSTRUCT-V4": 1 };
  function reconstructionUsable(b) {
    if (!b || b.reconstructed !== true) return true;
    var v = b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || "";
    return RECON_OK[v] === 1;
  }
  /* the points the simulation added to each team; it is kept with the two team markets of a game */
  function shiftOf(b) {
    var f = formOf(b), out = [null, null];
    if (f && Array.isArray(f.k)) return f.k;
    if (Array.isArray(b.simShift)) return b.simShift;
    (b.markets || []).forEach(function (m) {
      var i = ["team_a", "team_b"].indexOf(lower(m && m.marketKey)), sim = m && m.features && m.features.fullMarketSimulation, x = sim && sim.forecastErrorInput;
      if (i >= 0 && x) out[i] = x.calibrationApplied === true ? round(num(x.bias) || 0, 3) : 0;
    });
    return out[0] === null || out[1] === null ? null : out;
  }
  /* what one saved game gives to every market of it */
  function gameOf(b) {
    function lists(names) { for (var i = 0; i < names.length; i++) { var s = seriesOf(b, names[i]); if (s) return s; } return null; }
    return { form: formOf(b), shift: shiftOf(b), league: lower(b.league) || "unknown", capturedAtMs: num(b.capturedAtMs),
      series: { ft: lists(["ft", "winner", "handicap", "team_a", "team_b"]), h1: lists(["h1", "h1_team_a", "h1_team_b"]), h2: lists(["h2"]) } };
  }
  function flatten(batches, opts) {
    opts = opts || {};
    var latest = {}, games = new Map(), unnamed = 0, settled = {};
    (Array.isArray(batches) ? batches : []).forEach(function (b) {
      if (!b || !Array.isArray(b.markets)) return;
      if (!reconstructionUsable(b)) return;
      var ek = eventKeyOf(b); if (!ek) { unnamed++; return; }
      b.markets.forEach(function (m) {
        if (!m) return;
        var mk = lower(m.marketKey);
        var key = ek + "|" + mk;
        var cap = num(b.capturedAtMs) || 0, ev = num(b.eventDateMs);
        var pre = isMs(ev) && cap > 0 && cap < ev ? 1 : 0;
        var ser = b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk] ? (b.omegaCtx.venue ? 2 : 1) : 0;
        var done = m.result && m.actualValue != null ? 1 : 0; /* of two equal copies the one with the result counts */
        if (resultOf(m) && num(m.actualValue) !== null && (!settled[key] || cap >= settled[key].cap)) settled[key] = { m: m, cap: cap };
        var cur = latest[key];
        if (!cur || pre > cur.pre || (pre === cur.pre && (ser > cur.ser || (ser === cur.ser && (cap > cur.cap || cap === cur.cap && done > cur.done))))) latest[key] = { b: b, m: m, cap: cap, pre: pre, ser: ser, done: done };
      });
    });
    var rows = [];
    Object.keys(latest).sort().forEach(function (key) {
      var b = latest[key].b, m = latest[key].m, mk = lower(m.marketKey), st = settled[key] && settled[key].m;
      if (st && st !== m && (!resultOf(m) || resultOf(m) === resultOf(st) && num(m.actualValue) === null) && sideOf(st) === sideOf(m) && num(st.line) === num(m.line)) m = Object.assign({}, m, { result: st.result, actualValue: st.actualValue, actualFrom: st.actualFrom || m.actualFrom });
      var q = classifyRecord(b, m);
      var series = seriesOf(b, mk);
      if (!games.has(b)) games.set(b, gameOf(b));
      var gf = gateFailures(q);
      var buf = bufferOf(m, mk, num(b.capturedAtMs)), act = actualOf(b, m).value;
      rows.push({
        key: key,
        eventKey: eventKeyOf(b),
        league: lower(b.league) || "unknown",
        competitionId: competitionOf(b),
        market: mk,
        teamA: normName(b.teamAName), teamB: normName(b.teamBName),
        teamAName: b.teamAName || null, teamBName: b.teamBName || null,
        eventMs: num(b.eventDateMs) || num(b.capturedAtMs) || 0,
        capturedAtMs: num(b.capturedAtMs),
        decision: String(m.decision || (/^(NO PLAY|NAN)$/i.test(String(m.pick || "")) ? "NO PLAY" : "PLAY")).toUpperCase(),
        side: sideOf(m),
        reason: String(m.reason || ""),
        gateClass: m.gateClass || null,
        line: num(m.line),
        projection: num(m.projection),
        baseProjection: function (v, b) { return v === null ? null : v - b; }(num(m.baseProjection != null ? m.baseProjection : m.projection), num(m.features && m.features.bbBetterCorrection) || 0), /* the last-five number alone, also when the better one was played */
        edge: num(m.edge),
        baseThreshold: num(m.baseThreshold),
        winProbability: num(m.winProbability) || null, paid: num(m.paid) || undefined, honest: num(m.features && m.features.bbEvHonest) || undefined,
        pushProbability: num(m.pushProbability) || null,
        oldChance: num(m.features && m.features.bbEvOldWin),
        confidence: String(m.confidence || "UNRATED").toUpperCase(),
        result: resultOf(m),
        actual: act,
        actualFrom: act === null ? null : m.actualFrom || (num(m.actualValue) === null ? "saved_pick" : null),
        settled: !!resultOf(m) && act !== null,
        observed: act !== null && (!!resultOf(m) || String(m.result || "").toUpperCase() === "OBSERVED"),
        forecastOnly: m.forecastOnly === true || (num(m.line) === null && String(m.decision || "").toUpperCase() === "NO PLAY"),
        leagueAllowed: m.leagueAllowed !== false,
        modelVersion: m.modelVersion || b.modelVersion || null,
        configFingerprint: m.configFingerprint || null,
        series: series,
        seriesDepth: seriesDepth(series),
        game: games.get(b),
        liveShift: num(m.features && m.features.bbEvCorrection) || 0, better: num(m.features && m.features.bbBetterCorrection) || 0, honestOn: !!(m.features && m.features.bbCentreOn === true),
        range: [num(m.features && m.features.bbChanceLow), num(m.features && m.features.bbChanceHigh)],
        quality: q.status,
        qualityReasons: q.reasons,
        gateOk: gf.length === 0,
        gateFailures: gf,
        decisionOk: buf.known,
        buffer: buf.moved ? buf : null,
        shadowVeto: m.features && m.features.bbBrShadowVeto ? String(m.features.bbBrShadowVeto) : null,
        advProjection: num(m.features && m.features.bbAdvProjection),
        advBase: num(m.features && m.features.bbAdvBase),
        advCorrection: num(m.features && m.features.bbAdvCorrection) || 0,
        advW: num(m.features && m.features.bbAdvW) || 0,
        liveArm: m.features && m.features.bbEvArm ? String(m.features.bbEvArm) : null,
        shadowSlate: !!(b && b.shadowSlate === true),
        reconstructed: !!(b && b.reconstructed === true),
        venue: b && b.omegaCtx && b.omegaCtx.venue ? b.omegaCtx.venue : null,
        appRate: b && b.omegaCtx && b.omegaCtx.rate || null
      });
    });
    var out = completeGames(dedupeGames(rows)); if (unnamed) out.unnamed = unnamed; return out;
  }

  /* the finals of two saved games: at least one market says the same and none says another number */
  function sameFinals(x, y) {
    function pairs(f) { return x.some(function (o) { return y.some(function (c) { return c.market === o.market && c.actual !== null && o.actual !== null && f(c.actual === o.actual); }); }); }
    return pairs(function (same) { return same; }) && !pairs(function (same) { return !same; });
  }
  function otherFinals(x, y) { return x.some(function (o) { return y.some(function (c) { return c.market === o.market && c.actual !== null && o.actual !== null && c.actual !== o.actual; }); }); }
  function dedupeGames(rows) {
    var groups = {};
    rows.forEach(function (r) {
      if (!r.teamA || !r.teamB || !(r.eventMs > 0)) return;
      var pair = r.teamA < r.teamB ? r.teamA + "~" + r.teamB : r.teamB + "~" + r.teamA;
      (groups[pair] || (groups[pair] = {}))[r.eventKey] = (groups[pair][r.eventKey] || []).concat([r]);
    });
    /* one game was saved twice when the starts are within 8 hours, or within 36 hours with the same finals; the same teams can really play twice in one day */
    Object.keys(groups).forEach(function (pair) {
      var by = groups[pair], sets = [], evs = Object.keys(by).sort(function (a, b) { return by[a][0].eventMs - by[b][0].eventMs || (a < b ? -1 : 1); });
      delete groups[pair];
      evs.forEach(function (k) {
        var at = sets.filter(function (s) { return s.some(function (o) { var gap = by[k][0].eventMs - by[o][0].eventMs; return gap <= 8 * 36e5 || gap <= 36 * 36e5 && sameFinals(by[k], by[o]); }) && (by[k][0].eventMs - by[s[0]][0].eventMs <= 8 * 36e5 || sameFinals(by[k], by[s[0]])); })[0];
        if (at) at.push(k); else sets.push([k]);
      });
      sets.forEach(function (s, i) { var g = groups[pair + "|" + i] = {}; s.forEach(function (k) { g[k] = by[k]; }); });
    });
    var rekey = {}, dropped = 0;
    Object.keys(groups).forEach(function (gid) {
      var evs = Object.keys(groups[gid]).sort();
      if (evs.length < 2) return;
      function score(k) { var rs = groups[gid][k]; return [rs.filter(function (r) { return r.gateOk; }).length, rs.filter(function (r) { return r.settled; }).length, Math.max.apply(null, rs.map(function (r) { return r.capturedAtMs || 0; }))]; }
      evs.sort(function (a, b) { var x = score(a), y = score(b); return y[0] - x[0] || y[1] - x[1] || y[2] - x[2] || (a < b ? -1 : 1); });
      var canon = evs[0], cRows = groups[gid][canon];
      evs.slice(1).forEach(function (k) {
        var oRows = groups[gid][k], sameLeague = oRows[0].league === cRows[0].league;
        /* numbers of two sources can not be compared; another name of the same league carries the same number */
        var ca = String(oRows[0].competitionId || ""), cb = String(cRows[0].competitionId || ""), from = function (v) { return v.slice(0, v.lastIndexOf(":") + 1); };
        if (ca !== cb && ca && cb && from(ca) === from(cb) || !sameLeague && (!ca || ca !== cb)) return;
        if (sameLeague && !otherFinals(oRows, cRows) || sameFinals(oRows, cRows)) rekey[k] = canon;
      });
    });
    if (!Object.keys(rekey).length) return rows;
    var best = {};
    function better(a, b) { return (a.gateOk ? 1 : 0) - (b.gateOk ? 1 : 0) || (a.settled ? 1 : 0) - (b.settled ? 1 : 0) || (a.capturedAtMs || 0) - (b.capturedAtMs || 0) || (a.key < b.key ? 1 : -1); }
    rows.forEach(function (r) {
      var ek = rekey[r.eventKey] || r.eventKey, k = ek + "|" + r.market;
      if (!best[k] || better(r, best[k]) > 0) best[k] = r;
    });
    var out = [];
    rows.forEach(function (r) {
      var ek = rekey[r.eventKey] || r.eventKey;
      if (best[ek + "|" + r.market] !== r) { dropped++; return; }
      if (ek !== r.eventKey) { r.duplicateOf = r.eventKey; r.eventKey = ek; }
      out.push(r);
    });
    out.duplicateRowsDropped = dropped;
    return out;
  }
