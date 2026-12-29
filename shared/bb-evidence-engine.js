/* === BB-EVIDENCE-V1 BEGIN === */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root && typeof root === "object") root.BBEvidence = api;
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : this), function () {
  "use strict";

  var VERSION = "bb-evidence-v2.2.0-min-win-rate";


  var COMPLETION_BOUND_MS = 3.5 * 3600 * 1000;
  var WINDOW = 10;

  var SPLIT = { train: 0.6, validation: 0.2, forward: 0.2 };

  /* Design: 120 settled games per league and market to test a setting and to let it go live, the same as the other engines (owner's choice). */
  var TIERS = { research: 60, validation: 120, promotion: 120 };

  var MIN_PRACTICAL = { projection: 0.10, advanced: 0.10, threshold: 0.02, thrmult: 0.02 };
  var LOOK_POLICY = Object.freeze({ minNewShare: 0.2, minNewEvents: 30 });
/* LOCKED NOTE #2478: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  var CANARY_POLICY = Object.freeze({ minEvents: 40, passLooks: Object.freeze([40, 80, 150, 300, 600]), harmTargetEvents: 100, harmAlpha: 0.05, maxEvents: 600, maxDays: 120 });
  function spendAlpha(k) { return ALPHA * 6 / (Math.PI * Math.PI * Math.max(1, k) * Math.max(1, k)); }

  var PRIOR_STRENGTH_EVENTS = 40;
  var BOOTSTRAP_B = 1000;
  var ALPHA = 0.05;

  var STATUS = Object.freeze({
    VERIFIED: "VERIFIED", PARTIAL: "PARTIAL", QUARANTINED: "QUARANTINED", UNREPAIRABLE: "UNREPAIRABLE"
  });

  var PROMOTION = Object.freeze({
    RESEARCH: "RESEARCH", PROMISING: "PROMISING", VALIDATED: "VALIDATED", CANARY: "CANARY",
    CHAMPION: "CHAMPION", REJECTED: "REJECTED", ROLLED_BACK: "ROLLED_BACK", EXPIRED: "EXPIRED",
    INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE"
  });

  var HARD_GATES = Object.freeze([
    { id: "identity_verified", rule: "Team, competition and event identities must be verified; reversed or equal teams block." },
    { id: "pregame_capture", rule: "A prediction captured at or after the scheduled start is never a pregame record." },
    { id: "pit_inputs", rule: "No input may come from a game whose final result was not available before the prediction cutoff." },
    { id: "settlement_rules", rule: "Unsupported settlement scopes (split lines, unknown OT scope) are never graded or traded." },
    { id: "critical_inputs", rule: "Missing critical inputs (scores, lines for betting decisions) cannot be imputed by the learner." },
    { id: "market_math", rule: "Market arithmetic invariants (FT = A + B, 1H = Q1 + Q2, ...) must hold." },
    { id: "no_source_rewrite", rule: "The learner controls versioned configuration values only, never source code." }
  ]);

  var TOTAL_MARKETS = ["ft", "h1", "h2", "q1", "q2", "q3", "q4", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b"];
  var MARGIN_MARKETS = ["winner", "handicap"];

  var NO_PLAY_CATEGORIES = [
    { id: "MEETINGS_FORM", learnable: false, re: /H2H_SUPPORT_FAIL|H2H_FAIL|FORM_FAIL/ },
    { id: "AUTO_PAUSE", learnable: true, re: /^auto-paused/i },
    { id: "LINE_MISSING", learnable: false, re: /no line|line missing|market line|no bookmaker|unpriced/i },
    { id: "BRAIN_VETO", learnable: true, re: /brain veto|validated trap|omega trap/i },
    { id: "THRESHOLD", learnable: true, re: /edge|threshold|did not clear|below required|absolute margin|minimum edge/i },
    { id: "GRADE", learnable: true, re: /grade|confidence|probability below|prob floor/i },
    { id: "VOLATILITY", learnable: true, re: /volatil|uncertain|blowout|variance|spread too/i },
    { id: "INJURY", learnable: true, re: /injur|availability|lineup|questionable/i },
    { id: "DISABLED_SCOPE", learnable: true, re: /disabled|not allowed|not.eligible|retired|unsupported league|league off/i },
    { id: "DATA_QUALITY", learnable: false, re: /missing|insufficient|incomplete|data error|implausible|sample|stale|feed|unverified/i },
    { id: "IDENTITY", learnable: false, re: /identity|mismatch|reversed|team id/i },
    { id: "SETTLEMENT", learnable: false, re: /settle|split|quarter-point|not supported|unsupported/i },
    { id: "MARKET_INTEGRITY", learnable: false, re: /integrity|contradiction|invariant|inconsistent/i }
  ];

  function num(v) {
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (v === null || v === undefined || typeof v === "boolean" || typeof v === "object" || typeof v === "string" && !v.trim()) return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function isMs(v) { return typeof v === "number" && isFinite(v) && v > 0; }
  function lower(v) { return String(v == null ? "" : v).trim().toLowerCase(); }
  function normName(v) { return lower(v).replace(/[^a-z0-9]+/g, ""); }
  function mean(a) { if (!a.length) return NaN; var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / a.length; }
  function sd(a) {
    if (a.length < 2) return NaN;
    var m = mean(a), s = 0;
    for (var i = 0; i < a.length; i++) s += (a[i] - m) * (a[i] - m);
    return Math.sqrt(s / (a.length - 1));
  }
  function round(v, d) { if (!isFinite(v)) return null; var p = Math.pow(10, d == null ? 4 : d); return Math.round(v * p) / p; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function finiteList(a) { return (Array.isArray(a) ? a : []).map(num).filter(function (v) { return v !== null; }); }

  function seedOf(text) {
    var h = 2166136261 >>> 0, s = String(text || "seed");
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function wilson(w, n, z) {
    if (!(n > 0)) return [0, 1];
    z = z || 1.96;
    var p = w / n, z2 = z * z;
    var c = (p + z2 / (2 * n)) / (1 + z2 / n);
    var h = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  function shrink(localValue, n, parentValue, k) {
    k = k == null ? PRIOR_STRENGTH_EVENTS : k;
    if (!isFinite(localValue) || !(n > 0)) return parentValue;
    if (!isFinite(parentValue)) return localValue;
    return (n * localValue + k * parentValue) / (n + k);
  }

  function holm(pvals) {
    var idx = pvals.map(function (p, i) { return { p: isFinite(p) ? p : 1, i: i }; }).sort(function (a, b) { return a.p - b.p; });
    var m = idx.length, out = new Array(m), running = 0;
    for (var r = 0; r < m; r++) {
      var adj = Math.min(1, (m - r) * idx[r].p);
      running = Math.max(running, adj);
      out[idx[r].i] = running;
    }
    return out;
  }


  function binomLowerTail(w, n, p0) {
    if (!(n > 0)) return 1;
    var logC = 0, sum = 0;
    for (var k = 0; k <= w; k++) {
      if (k > 0) logC += Math.log(n - k + 1) - Math.log(k);
      sum += Math.exp(logC + k * Math.log(p0) + (n - k) * Math.log(1 - p0));
    }
    return Math.min(1, sum);
  }

  function normCdf(z) {
    var x = Math.abs(z) / Math.SQRT2, t1 = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t1 - 1.453152027) * t1) + 1.421413741) * t1 - 0.284496736) * t1 + 0.254829592) * t1 * Math.exp(-x * x);
    return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
  }

  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the t curve with df degrees of freedom: chance of a value of t or less */
  function tCdf(t, df) {
    if (!isFinite(t) || !(df > 0)) return NaN;
    var lg = function (x) { var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.001208650973866179, -0.000005395239384953], y = x, s = 1.000000000190015, g = x + 5.5; g -= (x + 0.5) * Math.log(g); for (var j = 0; j < 6; j++) s += c[j] / ++y; return -g + Math.log(2.5066282746310005 * s / x); };
    var frac = function (x, a, b) { var tiny = 1e-300, c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < tiny ? tiny : d); var h = d; for (var m = 1; m <= 300; m++) { var u = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m)); d = 1 + u * d; d = 1 / (Math.abs(d) < tiny ? tiny : d); c = 1 + u / c; if (Math.abs(c) < tiny) c = tiny; h *= d * c; u = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1)); d = 1 + u * d; d = 1 / (Math.abs(d) < tiny ? tiny : d); c = 1 + u / c; if (Math.abs(c) < tiny) c = tiny; var q = d * c; h *= q; if (Math.abs(q - 1) < 1e-12) break; } return h; };
    var a = df / 2, b = 0.5, x = df / (df + t * t), front = x > 0 && x < 1 ? Math.exp(lg(a + b) - lg(a) - lg(b) + a * Math.log(x) + b * Math.log(1 - x)) : 0;
    var tail = x <= 0 ? 0 : x >= 1 ? 1 : x < (a + 1) / (a + b + 2) ? front * frac(x, a, b) / a : 1 - front * frac(1 - x, b, a) / b;
    return t > 0 ? 1 - tail / 2 : tail / 2;
  }

  function pNotBetter(values) {
    var v = values.filter(function (x) { return isFinite(x); });
    if (v.length < 3) return 1;
    var s = sd(v);
    if (!(s > 0)) return 1;
    return tCdf(mean(v) / (s / Math.sqrt(v.length)), v.length - 1);
  }

  function clusteredBootstrap(values, opts) {
    opts = opts || {};
    var v = values.filter(function (x) { return isFinite(x); });
    var n = v.length;
    if (n < 2) return { n: n, mean: n ? v[0] : NaN, lo: NaN, hi: NaN, pNotBetter: 1 };
    var B = opts.B || BOOTSTRAP_B, r = rng(seedOf(opts.seed || ("boot|" + n)));
    var means = new Array(B), nonNeg = 0;
    for (var b = 0; b < B; b++) {
      var s = 0;
      for (var i = 0; i < n; i++) s += v[Math.floor(r() * n)];
      means[b] = s / n;
      if (means[b] >= 0) nonNeg++;
    }
    means.sort(function (a, c) { return a - c; });
    var alpha = opts.alpha || ALPHA;
    return {
      n: n,
      mean: mean(v),
      lo: means[Math.floor((alpha / 2) * B)],
      hi: means[Math.min(B - 1, Math.floor((1 - alpha / 2) * B))],
      pNotBetter: (nonNeg + 1) / (B + 1)
    };
  }


  function asMs(v) { var x = num(v); return x === null || !(x > 0) ? null : x < 1e11 ? x * 1000 : x; }
  function finalAvailableAt(game) {
    if (!game) return { ms: null, basis: "missing_game" };
    var c = asMs(game.completedAt), o = asMs(game.observedFinishedAt), s = asMs(game.scheduledAt);
    if (isMs(c)) return { ms: c, basis: "actual-completion" };
    if (isMs(o)) return { ms: o, basis: "observed-finished" };
    if (isMs(s)) return { ms: s + COMPLETION_BOUND_MS, basis: "scheduled-start-plus-bound" };
    return { ms: null, basis: "unknown" };
  }

  function pointInTimeWindow(games, opts) {
    opts = opts || {};
    var cutoff = num(opts.cutoffMs), n = opts.n || WINDOW, period = lower(opts.period || "ft");
    if (!isMs(cutoff)) return { ok: false, reason: "cutoff_required", games: [], status: "EMPTY", n: 0 };
    var excluded = [], eligible = [];
    (Array.isArray(games) ? games : []).forEach(function (g) {
      if (!g) return;
      var id = String(g.id == null ? "" : g.id);
      if (opts.excludeEventId != null && id === String(opts.excludeEventId)) { excluded.push({ id: id, reason: "target_event" }); return; }
      if (g.final !== true) { excluded.push({ id: id, reason: "not_final" }); return; }
      if (opts.competitionId != null && String(g.competitionId == null ? "" : g.competitionId) !== String(opts.competitionId)) {
        excluded.push({ id: id, reason: "other_competition" }); return;
      }
      var av = finalAvailableAt(g);
      if (!isMs(av.ms)) { excluded.push({ id: id, reason: "availability_unknown" }); return; }
      if (av.ms >= cutoff) { excluded.push({ id: id, reason: "final_not_available_before_cutoff", availableAt: av.ms }); return; }
      var sc, al;
      if (period === "ft") { sc = num(g.scored); al = num(g.allowed); }
      else {
        var p = g.periods && g.periods[period];
        sc = p ? num(p[0]) : null; al = p ? num(p[1]) : null;
      }
      if (sc === null || al === null) { excluded.push({ id: id, reason: period === "ft" ? "score_missing" : "period_score_missing" }); return; }
      if (sc < 0 || al < 0) { excluded.push({ id: id, reason: "score_negative" }); return; }
      var order = isMs(asMs(g.completedAt)) ? asMs(g.completedAt) : isMs(asMs(g.scheduledAt)) ? asMs(g.scheduledAt) : av.ms;
      eligible.push({ id: id, orderMs: order, availableAt: av.ms, availabilityBasis: av.basis, scored: sc, allowed: al, competitionId: g.competitionId == null ? null : String(g.competitionId) });
    });
    eligible.sort(function (a, b) { return b.orderMs - a.orderMs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    var seen = {}, out = [];
    for (var i = 0; i < eligible.length && out.length < n; i++) {
      /* LOCKED NOTE #928: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (eligible[i].id && seen[eligible[i].id]) continue;
      seen[eligible[i].id] = true;
      out.push(eligible[i]);
    }
    return {
      ok: true,
      period: period,
      cutoffMs: cutoff,
      requested: n,
      n: out.length,
      status: out.length >= n ? "COMPLETE" : out.length > 0 ? "PARTIAL" : "EMPTY",
      games: out,
      scored: out.map(function (g) { return g.scored; }),
      allowed: out.map(function (g) { return g.allowed; }),
      excludedCount: excluded.length,
      excludedReasons: excluded.reduce(function (acc, e) { acc[e.reason] = (acc[e.reason] || 0) + 1; return acc; }, {})
    };
  }


  function eventKeyOf(b) {
    var lg = lower(b && b.league) || "unknown";
    var id = b && (b.eventIdVerified && b.eventId ? b.eventId : b.eventKey || b.eventId || b.id);
    if (id != null && String(id).trim() !== "") return lg + "|" + String(id);
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    var a = normName(b && b.teamAName), c = normName(b && b.teamBName), t = num(b && b.eventDateMs);
    return a && c && isMs(t) && t < 8e15 ? lg + "|" + a + "~" + c + "|" + new Date(t).toISOString().slice(0, 10) : "";
  }
  function competitionOf(b) {
    var c = b && (b.competitionId != null ? b.competitionId : b.fixtureMeta && (b.fixtureMeta.competitionId || b.fixtureMeta.tournamentId));
    return c == null || c === "" ? null : String(c);
  }
  function resultOf(m) {
    var r = String(m && m.result || "").toUpperCase();
    return r === "WIN" || r === "LOSS" || r === "PUSH" ? r : null;
  }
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
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
    /* LOCKED NOTE #820: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!isMs(ev)) partial.push("event_date_missing");
    if (!(b && b.eventIdentityVerified === true)) partial.push("event_identity_unverified");
    if (!competitionOf(b)) partial.push("competition_id_missing");
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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

  var RECON_OK = { "BB-L10-RECONSTRUCT-V4": 1 };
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
        /* LOCKED NOTE #925: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        var done = m.result && m.actualValue != null ? 1 : 0; /* of two equal copies the one with the result counts */
        /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
        baseProjection: num(m.baseProjection != null ? m.baseProjection : m.projection),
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
        liveShift: num(m.features && m.features.bbEvCorrection) || 0,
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
        /* LOCKED NOTE #350: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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
        /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
        /* numbers of two sources can not be compared; another name of the same league carries the same number */
        var ca = String(oRows[0].competitionId || ""), cb = String(cRows[0].competitionId || ""), from = function (v) { return v.slice(0, v.lastIndexOf(":") + 1); };
        if (ca !== cb && ca && cb && from(ca) === from(cb) || !sameLeague && (!ca || ca !== cb)) return;
        /* LOCKED NOTE #569: fixed for good, do not review or change. See LOCKED-NOTES.md. */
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


  function tierOf(nVerifiedEvents) {
    if (nVerifiedEvents >= TIERS.promotion) return "PROMOTION_READY";
    if (nVerifiedEvents >= TIERS.research) return "RESEARCH_READY";
    return "COLLECTING";
  }

  function coverageMatrix(rows) {
    var scopes = {};
    function bucket(key, league, comp, market) {
      return scopes[key] || (scopes[key] = {
        scope: key, league: league, competitionId: comp, market: market,
        rows: 0, events: {}, settledEvents: {}, verifiedSettledEvents: {},
        play: 0, noPlay: 0, wins: 0, losses: 0, pushes: 0,
        withLine: 0, l10Complete: 0, l5Only: 0,
        verified: 0, partial: 0, quarantined: 0, unrepairable: 0, disabledScopeRows: 0
      });
    }
    var reasonTotals = {};
    rows.forEach(function (r) {
      /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      [["league", r.league + "|*|" + r.market, r.league, null]].concat(r.competitionId == null || r.competitionId === "" ? [] : [["comp", r.league + "|" + r.competitionId + "|" + r.market, r.league, r.competitionId]]).forEach(function (lv) {
        var s = bucket(lv[1], lv[2], lv[3], r.market);
        s.rows++;
        s.events[r.eventKey] = 1;
        if (r.decision === "NO PLAY") s.noPlay++; else s.play++;
        if (r.line !== null) s.withLine++;
        if (r.seriesDepth >= WINDOW) s.l10Complete++;
        else if (r.seriesDepth >= 5) s.l5Only++;
        if (!r.leagueAllowed) s.disabledScopeRows++;
        s[{ VERIFIED: "verified", PARTIAL: "partial", QUARANTINED: "quarantined", UNREPAIRABLE: "unrepairable" }[r.quality]]++;
        if (r.settled) {
          s.settledEvents[r.eventKey] = 1;
          if (r.quality === STATUS.VERIFIED) s.verifiedSettledEvents[r.eventKey] = 1;
          if (r.decision !== "NO PLAY") {
            if (r.result === "WIN") s.wins++; else if (r.result === "LOSS") s.losses++; else s.pushes++;
          }
        }
      });
      (r.qualityReasons || []).forEach(function (q) { reasonTotals[q] = (reasonTotals[q] || 0) + 1; });
    });
    var list = Object.keys(scopes).sort().map(function (k) {
      var s = scopes[k];
      var ve = Object.keys(s.verifiedSettledEvents).length;
      return {
        scope: s.scope, level: s.competitionId === null && /\|\*\|/.test(s.scope) ? "league" : "competition",
        league: s.league, competitionId: s.competitionId, market: s.market,
        rows: s.rows, uniqueEvents: Object.keys(s.events).length, settledEvents: Object.keys(s.settledEvents).length,
        verifiedSettledEvents: ve, play: s.play, noPlay: s.noPlay, wins: s.wins, losses: s.losses, pushes: s.pushes,
        withLine: s.withLine, l10Complete: s.l10Complete, l5Only: s.l5Only,
        verified: s.verified, partial: s.partial, quarantined: s.quarantined, unrepairable: s.unrepairable,
        disabledScopeRows: s.disabledScopeRows, tier: tierOf(ve)
      };
    });
    var uniq = {}, settledUniq = {}, verifiedSettledUniq = {};
    rows.forEach(function (r) {
      uniq[r.eventKey] = 1;
      if (r.settled) settledUniq[r.eventKey] = 1;
      if (r.settled && r.quality === STATUS.VERIFIED) verifiedSettledUniq[r.eventKey] = 1;
    });
    var byStatus = rows.reduce(function (a, r) { a[r.quality] = (a[r.quality] || 0) + 1; return a; }, {});
    var results = { graded: 0, withNumber: 0, readBack: 0 };
    rows.forEach(function (r) {
      if (!r.result) return;
      results.graded++;
      if (r.actual !== null) results.withNumber++;
      if (r.actualFrom) results.readBack++;
    });
    results.numberRate = results.graded ? round(results.withNumber / results.graded, 4) : null;
    return {
      totals: {
        rows: rows.length, uniqueEvents: Object.keys(uniq).length,
        settledEvents: Object.keys(settledUniq).length, verifiedSettledEvents: Object.keys(verifiedSettledUniq).length,
        byStatus: byStatus, qualityReasonCounts: reasonTotals, results: results
      },
      tiers: TIERS,
      scopes: list
    };
  }


  function recencyBlendMean(values, lam) {
    var v = values.filter(isFinite), n = v.length;
    if (!n) return NaN;
    var flat = 0;
    for (var i = 0; i < n; i++) flat += v[i];
    flat /= n;
    if (!(lam > 0) || n < 2) return flat;
    var num = 0, den = 0;
    for (var j = 0; j < n; j++) { var w = Math.pow(lam, j); num += v[j] * w; den += w; }
    var rec = den > 0 ? num / den : flat;
    return flat + (rec - flat) * (n / (n + 2));
  }
  function coreProjection(series, market, cfg) {
    if (!series) return NaN;
    var win = cfg.window || 10, lam = cfg.lam > 0 ? cfg.lam : 0;
    function wavg(a) { return recencyBlendMean(a.slice(0, win), lam); }
    var aS = wavg(series.aS), aA = wavg(series.aA), bS = wavg(series.bS), bA = wavg(series.bA);
    if (![aS, aA, bS, bA].every(isFinite)) return NaN;
    var A = cfg.wOff * aS + (1 - cfg.wOff) * bA, B = cfg.wOff * bS + (1 - cfg.wOff) * aA;
    var hn = Math.min(series.aH.length, series.bH.length);
    if (hn >= 3 && cfg.hCap > 0) {
      var share = cfg.hCap * (hn / (hn + 5));
      A = (1 - share) * A + share * mean(series.aH.slice(0, Math.min(10, hn)));
      B = (1 - share) * B + share * mean(series.bH.slice(0, Math.min(10, hn)));
    }
    var mk = lower(market);
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (/^(h1_|q1_)?team_a$/.test(mk)) return A;
    if (/^(h1_|q1_)?team_b$/.test(mk)) return B;
    if (mk === "winner" || mk === "handicap") return A - B;
    return /^(ft|h1|h2|q[1-4])$/.test(mk) ? A + B : NaN;
  }

  /* Design: The one formula. The app predicts with these functions and the learner replays them, so both can only give the
     same number. A team scores its own average plus what the opponent lets in, each counted from the league's average team
     (b); then come home court and rest (x), the games against each other (h), the second half's home court (y) and injuries (i).
     One period of one game is kept as
       v: [A scores, B lets in, B scores, A lets in]   b: league average per team   c: most the total may move
       h: [A's and B's average against each other, largest weight, share of it, usual spread, free part, slope, big gap, cut]
       i: [A's part left, B's part left, how much the other team gains].
     A setting: g = how much of a team's distance from the league average counts, wOff = own attack against the other
     defence, hCap = largest weight of the games against each other, lam = how much newer games count, window = games. */
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* c stops damaged numbers, it is no limit for uneven games: with g = 0.6 it only comes into play when the total is more than 150 points (whole game) or 75 points (one half) away from twice the league's average team */
  var LIVE_BASELINE = Object.freeze({ f: 2, window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8, g: 0.6 });
  var OLD_BASELINE = Object.freeze({ window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8 });
  function fin(v) { return typeof v === "number" && isFinite(v); }
  function h2hWeight(h, divergence, gap) {
    if (!h || !(h[2] > 0) || !(h[4] > 0)) return 0;
    var over = Math.max(0, divergence / h[4] - h[5]), w = h[2] * h[3] / (1 + over * over * h[6]);
    if (fin(h[7]) && gap > h[7]) w *= 1 - h[8];
    return Math.max(0, Math.min(h[2], w));
  }
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the inputs of one period without an injury part that can not be right */
  function soundInputs(q) {
    var i = q && q.i; if (!i) return q;
    return fin(i[0]) && fin(i[1]) && fin(i[2]) && i[0] >= 0 && i[0] <= 1.5 && i[1] >= 0 && i[1] <= 1.5 && i[2] >= 0 ? q : Object.assign({}, q, { i: null });
  }
  function teamPoints(q, cfg) {
    var c = cfg || LIVE_BASELINE, v = q && q.v;
    if (!v || !(fin(v[0]) && fin(v[1]) && fin(v[2]) && fin(v[3]))) return null;
    var A = c.wOff * v[0] + (1 - c.wOff) * v[1], B = c.wOff * v[2] + (1 - c.wOff) * v[3], w = 0;
    if (q.b > 0) {
      A = q.b + 2 * c.g * (A - q.b); B = q.b + 2 * c.g * (B - q.b);
      var moved = A + B - (v[0] + v[1] + v[2] + v[3]) / 2;
      if (Math.abs(moved) > q.c) { var back = (Math.sign(moved) * q.c - moved) / 2; A += back; B += back; }
    }
    if (q.x) { A += q.x[0]; B += q.x[1]; }
    var preA = A, preB = B, h = q.h;
    if (h) {
      var okA = fin(h[0]), okB = fin(h[1]);
      w = Math.min(1, h2hWeight(h, okA && okB ? Math.max(Math.abs(h[0] - A), Math.abs(h[1] - B)) : 0, Math.abs(A - B)) * c.hCap / LIVE_BASELINE.hCap);
      if (okA) A += w * (h[0] - A);
      if (okB) B += w * (h[1] - B);
    }
    if (q.y) { A += q.y[0]; B += q.y[1]; }
    if (q.i) {
      var ia = q.i[0], ib = q.i[1];
      A *= ia; B *= ib;
      if (ia < 1) B *= 1 + Math.min(0.2, (1 - ia) * q.i[2]);
      if (ib < 1) A *= 1 + Math.min(0.2, (1 - ib) * q.i[2]);
    }
    return { a: A, b: B, preA: preA, preB: preB, w: w };
  }
  /* Design: One game put together: first what a proven setting adds (d, points per market), then both halves are scaled so
     that they add up to the full game. n: A and B in the full game, a1 b1 first half, a2 b2 second half. */
  function fitGame(n, d) {
    function D(k) { return d && fin(d[k]) ? d[k] : 0; }
    var A = n.A, B = n.B, da = D("team_a"), db = D("team_b"), dt = D("ft");
    if (da || db || dt) { var r = (dt - (da + db)) / 2; A = Math.max(0, A + da + r); B = Math.max(0, B + db + r); }
    var has1 = fin(n.a1) && fin(n.b1), has2 = fin(n.a2) && fin(n.b2), o = { A: A, B: B, a1: NaN, b1: NaN, a2: NaN, b2: NaN };
    if (!has1 && !has2) return o;
    var a1 = has1 ? n.a1 : Math.max(0, A - n.a2), b1 = has1 ? n.b1 : Math.max(0, B - n.b2);
    var a2 = has2 ? n.a2 : Math.max(0, A - a1), b2 = has2 ? n.b2 : Math.max(0, B - b1);
    a1 = Math.max(0, a1 + D("h1_team_a") + D("h1") / 2); b1 = Math.max(0, b1 + D("h1_team_b") + D("h1") / 2);
    a2 = Math.max(0, a2 + D("h2") / 2); b2 = Math.max(0, b2 + D("h2") / 2);
    if (has1 || has2) {
      a1 = a1 + a2 > 0 ? A * a1 / (a1 + a2) : A * 0.5; b1 = b1 + b2 > 0 ? B * b1 / (b1 + b2) : B * 0.5;
      a2 = Math.max(0, A - a1); b2 = Math.max(0, B - b1);
    } else if (has1) {
      a1 = Math.min(A, a1); b1 = Math.min(B, b1); a2 = Math.max(0, A - a1); b2 = Math.max(0, B - b1);
    } else {
      a2 = a1 + a2 > 0 ? A * a2 / (a1 + a2) : A * 0.5; b2 = b1 + b2 > 0 ? B * b2 / (b1 + b2) : B * 0.5;
      a1 = Math.max(0, A - a2); b1 = Math.max(0, B - b2);
    }
    o.a1 = a1; o.b1 = b1; o.a2 = a2; o.b2 = b2;
    return o;
  }
  /* k: points the simulation adds to each team (the average miss saved on the device); the halves move in proportion */
  function withShift(o, k) {
    if (!o || !k || !(k[0] || k[1])) return o;
    var A = Math.max(0, o.A + (k[0] || 0)), B = Math.max(0, o.B + (k[1] || 0)), ra = o.A > 0 ? A / o.A : 1, rb = o.B > 0 ? B / o.B : 1;
    return { A: A, B: B, a1: o.a1 * ra, b1: o.b1 * rb, a2: o.a2 * ra, b2: o.b2 * rb };
  }
  /* the number of one market; s: what part of a half the first of its two quarters gets, [A 1st half, A 2nd, B 1st, B 2nd] */
  function marketNumber(o, s, market) {
    var mk = lower(market);
    if (!o) return NaN;
    if (mk === "ft") return o.A + o.B;
    if (mk === "team_a") return o.A;
    if (mk === "team_b") return o.B;
    if (mk === "winner" || mk === "handicap") return o.A - o.B;
    if (mk === "h1") return o.a1 + o.b1;
    if (mk === "h1_team_a") return o.a1;
    if (mk === "h1_team_b") return o.b1;
    if (mk === "h2") return o.a2 + o.b2;
    if (!s) return NaN;
    if (mk === "q1_team_a") return o.a1 * s[0];
    if (mk === "q1_team_b") return o.b1 * s[2];
    if (mk === "q1") return o.a1 * s[0] + o.b1 * s[2];
    if (mk === "q2") return o.a1 * (1 - s[0]) + o.b1 * (1 - s[2]);
    if (mk === "q3") return o.a2 * s[1] + o.b2 * s[3];
    if (mk === "q4") return o.a2 * (1 - s[1]) + o.b2 * (1 - s[3]);
    return NaN;
  }
  /* Design: The averages of the game itself are used; only another window or another weight for newer games needs the list of
     scores, and then only the difference between the two averages is taken from it. */
  function withAverages(q, series, cfg, memo) {
    if (!q || cfg.window === LIVE_BASELINE.window && (cfg.lam || 0) === LIVE_BASELINE.lam) return q;
    if (!series) return null;
    var id = cfg.window + "|" + (cfg.lam || 0), v = memo && memo[id];
    if (!v) {
      var at = [series.aS, series.bA, series.bS, series.aA];
      v = q.v.map(function (x, i) {
        return x + recencyBlendMean((at[i] || []).slice(0, cfg.window), cfg.lam || 0) - recencyBlendMean((at[i] || []).slice(0, LIVE_BASELINE.window), LIVE_BASELINE.lam);
      });
      if (memo) memo[id] = v;
    }
    return { v: v, b: q.b, c: q.c, x: q.x, h: q.h, y: q.y, i: q.i };
  }
  /* series: the lists of scores by period (ft, h1, h2) */
  function rawNumbers(form, series, cfg, memo) {
    if (!form || !form.ft) return null;
    var s = series || {}, m = memo || {};
    function points(p) { return form[p] ? teamPoints(withAverages(form[p], s[p], cfg, m[p] || (m[p] = {})), cfg) : null; }
    var f = points("ft"), h1 = points("h1"), h2 = points("h2");
    if (!f || form.h1 && !h1 || form.h2 && !h2) return null;
    return { A: f.a, B: f.b, a1: h1 ? h1.a : NaN, b1: h1 ? h1.b : NaN, a2: h2 ? h2.a : NaN, b2: h2 ? h2.b : NaN };
  }
  /* every setting has a number of its own, so a game can keep its results for all of them in one short list */
  var KEPT = 256, cfgNos = {}, cfgCount = 0, cfgNoOf = new WeakMap();
  function cfgNo(c) {
    var n = cfgNoOf.get(c);
    if (n === undefined) { var id = cfgId(c); n = id in cfgNos ? cfgNos[id] : (cfgNos[id] = cfgCount++); cfgNoOf.set(c, n); }
    return n;
  }
  /* game: { form, series }; the fitted game under a setting, kept so that every market of the game uses the same one */
  function gameUnder(game, cfg) {
    if (!game || !game.form) return null;
    var no = cfgNo(cfg), at = no * 6, k = game.kept || (game.kept = { has: new Uint8Array(KEPT), n: new Float32Array(KEPT * 6), avg: {} });
    if (no >= KEPT || !k.has[no]) {
      var n = rawNumbers(game.form, game.series, cfg, k.avg), o = n ? fitGame(n) : null;
      if (no >= KEPT) return o;
      k.has[no] = o ? 1 : 2;
      if (o) [o.A, o.B, o.a1, o.b1, o.a2, o.b2].forEach(function (v, i) { k.n[at + i] = v; });
    }
    return k.has[no] === 2 ? null : { A: k.n[at], B: k.n[at + 1], a1: k.n[at + 2], b1: k.n[at + 3], a2: k.n[at + 4], b2: k.n[at + 5] };
  }
  var MAX_SHIFT = 12;
  function isLive(c) { return !!c && c.f === 2 && sameCfg(c, LIVE_BASELINE); }
  /* Design: The points by which a setting moves the number of a market. The app adds exactly this and the learner judges
     exactly this. own: the market's own lists of scores; now: its number without a setting (a quarter moves with its half).
     A setting proven under the old formula (no f) keeps the meaning it was proven with. */
  function settingShift(game, own, market, cfg, now) {
    if (isLive(cfg)) return 0;
    var mk = lower(market), q = /^q([1-4])(_team_[ab])?$/.exec(mk), d = NaN;
    if (cfg.f !== 2) d = own ? coreProjection(own, mk, cfg) - coreProjection(own, mk, OLD_BASELINE) : NaN;
    else {
      var of = q ? (q[1] < 3 ? "h1" : "h2") + (q[2] || "") : mk, live = marketNumber(gameUnder(game, LIVE_BASELINE), null, of);
      d = marketNumber(gameUnder(game, cfg), null, of) - live;
      if (q) d = fin(now) && live > 0 ? d * now / live : NaN;
    }
    return isFinite(d) ? Math.round(clamp(d, -MAX_SHIFT, MAX_SHIFT) * 1000) / 1000 : NaN;
  }
  /* Design: The app adds a correction before the halves are fitted to the full game, so only a part of it is left in the
     end. This is the number the app would have shown with delta more. */
  function replayWith(row, base, delta) {
    var mk = row.market, g = row.game;
    if (!delta) return delta === 0 ? base : NaN;
    if (/^q/.test(mk)) return base + (/_team_/.test(mk) ? delta / 2 : delta);
    var n = rawOf(g);
    if (!n) return base + delta;
    var d0 = {}, d1;
    if (g.form.d) d0 = g.form.d; else if (row.liveShift) d0[mk] = row.liveShift;
    d1 = Object.assign({}, d0); d1[mk] = (d0[mk] || 0) + delta;
    return base + marketNumber(withShift(fitGame(n, d1), g.shift), null, mk) - marketNumber(withShift(fitGame(n, d0), g.shift), null, mk);
  }
  function rawOf(g) { return g && g.form ? g.raw || (g.raw = rawNumbers(g.form, g.series, LIVE_BASELINE)) : null; }
  /* The number the app would have shown for this pick with this setting in place of the one it used. */
  function deltaReplay(row, cfg) {
    var base = row.baseProjection;
    if (base === null) return NaN;
    base += row.madeBy || 0;
    var used = row.liveShift || 0, d = settingShift(row.game, row.series, row.market, cfg, base - (/_team_/.test(row.market) ? used / 2 : used));
    return isFinite(d) ? replayWith(row, base, d - used) : NaN;
  }

  /* Design: Every pick carries the version of the formula that made it: a number, and a code made from the formula's own
     text, so no change of it can go unseen. 1 was the plain average of a team's own attack and the other defence, until
     16 Dec 2026, 20:26 UTC. 2 counted the whole distance of both from the league's average team, until 22 Dec 2026.
     3 counts 0.6 of that distance: the strength with the smallest misses in every market over 158,638 past games. */
  function codeId(parts) {
    return hash32(parts.map(function (f) { return (typeof f === "string" ? f : typeof f === "function" ? String(f) : JSON.stringify(f)).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, ""); }).join("|")).toString(36);
  }
  /* Design: What was left out of that code: every number and function here plays a part too. The last word is the code of their text of today, so nothing that was
     learnt is lost now, and any change of them from now on makes a new version. */
  function plus(id, more, known) { var c = codeId(more); return c === known ? id : id + "." + c; }
  var FORMULA_NO = 4, FORMULA_ID = FORMULA_NO + "." + codeId([LIVE_BASELINE, teamPoints, h2hWeight, fitGame, withShift, marketNumber, recencyBlendMean]);
  /* LOCKED NOTE #837: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  FORMULA_ID = plus(FORMULA_ID, [rawNumbers, withAverages, gameUnder, settingShift, replayWith, MAX_SHIFT], "kqweap");
  var OLD_FORMULA = Object.freeze(Object.assign({}, LIVE_BASELINE, { g: 0.5 })), SECOND_FORMULA = Object.freeze(Object.assign({}, LIVE_BASELINE, { g: 1 })), OLD_UNTIL_MS = Date.UTC(2026, 11, 16, 20, 26), LIVE_FROM_MS = Date.UTC(2026, 11, 16, 20, 29);
  /* the pick's number is the average of 6,000 simulated games, so luck alone moves it by up to about 0.6 */
  var PERIODS = ["ft", "h1", "h2"], SAME_POINTS = 0.75, SAME_FORMULA = 0.05;
  function formOf(b) { var f = b && b.omegaCtx && b.omegaCtx.form; return f && typeof f === "object" && f.ft && teamPoints(f.ft) ? Object.assign({}, f, { ft: soundInputs(f.ft), h1: soundInputs(f.h1), h2: soundInputs(f.h2) }) : null; }
  function median(a) { var s = a.filter(isFinite).sort(function (x, y) { return x - y; }), n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }
  function averagesOf(s) { return s ? [s.aS, s.bA, s.bS, s.aA].map(function (a) { return recencyBlendMean(a.slice(0, LIVE_BASELINE.window), LIVE_BASELINE.lam); }) : null; }

  /* Design: A game saved with its inputs is replayed exactly. For an older game the inputs are put together from its saved
     lists: the four averages, the league average the saved numbers show, and the games against each other. Only the
     difference between two settings is taken from such a game, never its number. Every pick of a game gets
       replayable: a setting may be judged on it
       again: the number the formula gives for it, only for a game saved with its inputs
       madeBy: what this version gives more than the version that made the pick. */
  function completeGames(rows) {
    var level = {}, games = [];
    function at(lg, p) { return level[lg + "|" + p] || (level[lg + "|" + p] = { own: [], live: [], any: [] }); }
    rows.forEach(function (r) {
      var g = r.game;
      if (!g) return;
      if (!g.seen) { g.seen = 1; games.push(g); }
      if (PERIODS.indexOf(r.market) < 0) return;
      if (g.form) { if (g.form[r.market] && g.form[r.market].b > 0) at(r.league, r.market).own.push(g.form[r.market].b); return; }
      var v = averagesOf(g.series[r.market]);
      if (!v || !v.every(isFinite)) return;
      var sum = v[0] + v[1] + v[2] + v[3], P = r.baseProjection === null ? NaN : r.baseProjection - (r.liveShift || 0);
      at(r.league, r.market).any.push(sum / 4);
      if (r.capturedAtMs >= LIVE_FROM_MS && isFinite(P)) at(r.league, r.market).live.push((sum - P) / 2);
    });
    function base(lg, p) { var l = level[lg + "|" + p]; return !l ? NaN : l.own.length >= 5 ? median(l.own) : l.live.length >= 8 ? median(l.live) : l.any.length >= 5 ? median(l.any) : NaN; }
    games.forEach(function (g) {
      delete g.seen;
      if (g.form) { checkFormula(g); return; }
      if (!(g.capturedAtMs < OLD_UNTIL_MS || g.capturedAtMs >= LIVE_FROM_MS)) return;
      var form = { guess: true };
      PERIODS.forEach(function (p) {
        var s = g.series[p], v = averagesOf(s), b = base(g.league, p);
        if (!v || !v.every(isFinite) || !(b > 0)) return;
        var q = form[p] = { v: v, b: b, c: p === "ft" ? 30 : 15 }, m = Math.min(s.aH.length, s.bH.length, 10);
        if (m >= 3) q.h = [mean(s.aH.slice(0, m)), mean(s.bH.slice(0, m)), 0.35, 0.75 * m / (m + 5), p === "ft" ? 16 : 11, 0.12, 2.5];
      });
      /* a game without its inputs is older than formula 3 */
      if (form.ft) { g.form = form; g.formula = g.capturedAtMs < OLD_UNTIL_MS ? OLD_FORMULA : SECOND_FORMULA; }
    });
    rows.forEach(function (r) {
      var g = r.game, base0 = r.baseProjection, q = /^q([1-4])(_team_[ab])?$/.exec(r.market);
      r.replayable = false;
      /* a quarter without a line is worked out in another way than the simulated half */
      if (!g || !g.form || base0 === null || TOTAL_MARKETS.indexOf(r.market) < 0 || q && r.line === null) return;
      if (!g.form.guess) {
        var again = marketNumber(withShift(g.fitted, g.shift), g.form.s, r.market);
        if (!isFinite(again)) return;
        r.again = again;
        if (g.ownFormula) r.replayable = g.sameFormula && Math.abs(again - base0) <= SAME_POINTS;
        else { r.madeBy = again - base0; r.replayable = true; }
        return;
      }
      var of = q ? (q[1] < 3 ? "h1" : "h2") + (q[2] || "") : r.market, live = marketNumber(gameUnder(g, LIVE_BASELINE), null, of);
      if (!(live > 0)) return;
      var then = g.formula ? marketNumber(gameUnder(g, g.formula), null, of) : live;
      if (g.formula) r.madeBy = q ? base0 * (live / then - 1) : live - then;
      if (!q) r.guessMiss = base0 - (r.liveShift || 0) - marketNumber(withShift(gameUnder(g, g.formula || LIVE_BASELINE), g.shift), null, of);
      r.replayable = isFinite(r.madeBy || 0) && (q ? true : Math.abs(r.guessMiss) <= 0.08 * base0);
    });
    return rows;
  }
  /* The app calls these two in every run: the first keeps the inputs of the three periods, the second adds what proven
     settings changed (d), the six numbers before the simulation (n), the quarter shares (s) and the points per team the
     simulation added (k). The result is saved with the game. */
  function digits(v) { return fin(v) ? Number(v.toPrecision(7)) : null; }
  function formOfRun(ft, h1, h2) {
    function inputs(r) {
      var q = soundInputs(r && r.formula), p = q ? teamPoints(q) : null;
      return p && isFinite(p.a + p.b) ? { v: q.v.map(digits), b: digits(q.b), c: q.c, x: q.x && (q.x[0] || q.x[1]) ? q.x.map(digits) : undefined, h: q.h ? q.h.map(digits) : undefined, y: q.y && (q.y[0] || q.y[1]) ? q.y.map(digits) : undefined, i: q.i ? q.i.map(digits) : undefined } : null;
    }
    var f = inputs(ft);
    return f ? { v: FORMULA_ID, ft: f, h1: inputs(h1), h2: inputs(h2) } : null;
  }
  function finishRunForm(form, d, o, meta) {
    if (!form) return null;
    var e = meta && meta.forecastErrorMarketInputs || {}, known = !!(meta && meta.overtimeModel && meta.overtimeModel.formatKnown), m = meta && fin(meta.marginShift) ? meta.marginShift / 2 : 0;
    function own(x) { return known && x && x.calibrationApplied === true && fin(x.bias) ? x.bias : 0; }
    form.d = {};
    Object.keys(d || {}).forEach(function (k) { form.d[k] = digits(d[k]); });
    form.n = [o.A, o.B, o.a1, o.b1, o.a2, o.b2].map(digits);
    form.s = meta && meta.quarterSplits ? meta.quarterSplits.map(digits) : null;
    form.k = [digits(own(e.team_a) + m), digits(own(e.team_b) - m)];
    return form;
  }
  /* The formula checked on one saved game: do its inputs give the six numbers the app had before the simulation? */
  function checkFormula(g) {
    var f = g.form, n = rawOf(g), o = g.fitted = n ? fitGame(n, f.d) : null, had = Array.isArray(f.n) ? f.n : null;
    g.ownFormula = String(f.v) === FORMULA_ID;
    g.formulaGap = !o || !had ? null : [o.A, o.B, o.a1, o.b1, o.a2, o.b2].reduce(function (m, v, i) { return fin(v) || fin(had[i]) ? Math.max(m, fin(v) && fin(had[i]) ? Math.abs(v - had[i]) : 99) : m; }, 0);
    g.sameFormula = g.formulaGap !== null && g.formulaGap <= SAME_FORMULA;
  }

  /* The share of picks, by market, for which the formula gives the number that was saved with them. */
  function replayParity(rows, tolerancePts) {
    var tol = tolerancePts == null ? SAME_POINTS : tolerancePts, by = {}, out = {};
    rows.forEach(function (r) {
      if (r.again == null || !r.game.ownFormula) return;
      var d = Math.abs(r.again - r.baseProjection), s = by[r.market] || (by[r.market] = { n: 0, within: 0, diffs: [] });
      s.n++; if (d <= tol) s.within++; s.diffs.push(d);
    });
    Object.keys(by).sort().forEach(function (mk) { var s = by[mk]; out[mk] = { n: s.n, withinTolerance: s.within, rate: round(s.within / s.n, 4), medianAbsDiff: round(median(s.diffs), 3), tolerance: tol }; });
    return out;
  }
  /* Design: One formula, proved every run. A game counts as the same only when its saved inputs give both the numbers the
     app had before the simulation and the numbers of all its picks. Beside it: every version with its misses and those of
     the line, how well older games could be put together, and what the points added by the simulation did. */
  function formulaReport(rows) {
    var by = {}, same = {}, why = { formula: 0, picks: 0 }, miss = { old: [], live: [] }, own = [];
    rows.forEach(function (r) {
      var g = r.game;
      if (!g || r.baseProjection === null) return;
      if (r.guessMiss != null && r.market === "ft") miss[g.formula === OLD_FORMULA ? "old" : "live"].push(Math.abs(r.guessMiss));
      if (r.again != null && g.ownFormula) {
        var x = same[r.eventKey] || (same[r.eventKey] = { formula: g.sameFormula, picks: true });
        if (Math.abs(r.again - r.baseProjection) > SAME_POINTS) x.picks = false;
      }
      if (g.form && g.shift && (g.shift[0] || g.shift[1]) && r.observed && r.gateOk && !/^q/.test(r.market)) {
        var o = g.form.guess ? gameUnder(g, g.formula || LIVE_BASELINE) : g.fitted, add = marketNumber(withShift(o, g.shift), null, r.market) - marketNumber(o, null, r.market);
        if (isFinite(add)) own.push({ eventKey: r.eventKey, d: Math.abs(r.baseProjection - r.actual) - Math.abs(r.baseProjection - add - r.actual) });
      }
      var id = g.form && !g.form.guess ? String(g.form.v || "?") : !(r.capturedAtMs > 0) ? null : r.capturedAtMs < OLD_UNTIL_MS ? "1" : "2 (not marked yet)";
      if (!id) return;
      var v = by[id] || (by[id] = { id: id, sinceMs: r.capturedAtMs, lastMs: r.capturedAtMs, g: {}, m: {} });
      v.sinceMs = Math.min(v.sinceMs, r.capturedAtMs); v.lastMs = Math.max(v.lastMs, r.capturedAtMs); v.g[r.eventKey] = 1;
      if (!r.observed || !r.gateOk || r.line === null || TOTAL_MARKETS.indexOf(r.market) < 0) return;
      var d = decisionView(r), m = v.m[r.market] || (v.m[r.market] = [0, 0, 0]);
      m[0]++; m[1] += Math.abs(r.baseProjection - r.actual); m[2] += Math.abs(d.line - r.actual);
    });
    var keys = Object.keys(same), ok = keys.filter(function (k) { var x = same[k]; if (!x.formula) why.formula++; else if (!x.picks) why.picks++; return x.formula && x.picks; }).length;
    var shift = clusteredBootstrap(perEvent(own, function (r) { return r.d; }), { seed: "own-shift" });
    return {
      id: FORMULA_ID, games: keys.length, same: ok, rate: keys.length ? round(ok / keys.length, 4) : null, tolerance: { formula: SAME_FORMULA, picks: SAME_POINTS }, notSame: why,
      rebuilt: { live: { games: miss.live.length, typicalMiss: round(median(miss.live), 2) }, old: { games: miss.old.length, typicalMiss: round(median(miss.old), 2) } },
      simulationShift: { games: shift.n, missChange: round(shift.mean, 3), ci: [round(shift.lo, 3), round(shift.hi, 3)] },
      versions: Object.keys(by).map(function (k) {
        var v = by[k], m = {};
        Object.keys(v.m).sort().forEach(function (mk) { var x = v.m[mk]; m[mk] = { n: x[0], miss: round(x[1] / x[0], 2), lineMiss: round(x[2] / x[0], 2) }; });
        return { id: v.id, sinceMs: v.sinceMs, lastMs: v.lastMs, games: Object.keys(v.g).length, markets: m };
      }).sort(function (x, y) { return y.lastMs - x.lastMs || (x.id < y.id ? -1 : 1); }).slice(0, 12)
    };
  }


  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* frozen: the dates of the parts from an earlier look at the same question; they hold until there are twice as many games */
  function chronoSplit(rows, frozen) {
    var evMs = {};
    rows.forEach(function (r) { if (!(r.eventKey in evMs) || r.eventMs < evMs[r.eventKey]) evMs[r.eventKey] = r.eventMs; });
    var events = Object.keys(evMs).sort(function (a, b) { return evMs[a] - evMs[b] || (a < b ? -1 : 1); });
    var n = events.length, c1 = Math.floor(n * SPLIT.train), c2 = Math.floor(n * (SPLIT.train + SPLIT.validation));
    var part = {}, held = !!frozen && frozen.trainEndMs > 0 && frozen.validationEndMs > frozen.trainEndMs && n < 2 * frozen.events;
    /* games that began at the same moment stay together: nobody knew the one result before the other game */
    /* LOCKED NOTE #926: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    events.forEach(function (e, i) { part[e] = i && evMs[e] === evMs[events[i - 1]] ? part[events[i - 1]] : i < c1 ? "train" : i < c2 ? "validation" : "forward"; });
    if (held) events.forEach(function (e) { part[e] = evMs[e] <= frozen.trainEndMs ? "train" : evMs[e] <= frozen.validationEndMs ? "validation" : "forward"; });
    var lastOf = function (names) { var m = null; events.forEach(function (e) { if (names.indexOf(part[e]) >= 0) m = evMs[e]; }); return m; };
    var out = { train: [], validation: [], forward: [], boundaries: { trainEndMs: lastOf(["train"]), validationEndMs: lastOf(["train", "validation"]) }, events: n };
    rows.forEach(function (r) { out[part[r.eventKey]].push(r); });
    return out;
  }

  function perEvent(rows, fn) {
    var acc = {};
    rows.forEach(function (r) {
      var v = fn(r);
      if (!isFinite(v)) return;
      var a = acc[r.eventKey] || (acc[r.eventKey] = { s: 0, n: 0 });
      a.s += v; a.n++;
    });
    return Object.keys(acc).sort().map(function (k) { return acc[k].s / acc[k].n; });
  }


  function candidateGrid() {
    var out = [];
    [5, 10].forEach(function (w) {
      [0.4, 0.5, 0.6].forEach(function (o) {
        [0, 0.2, 0.35].forEach(function (h) {
          [0, 0.8].forEach(function (lam) {
            [0.4, 0.5, 0.6, 0.7, 0.85, 1].forEach(function (g) { out.push({ f: 2, window: w, wOff: o, hCap: h, lam: lam, g: g }); });
          });
        });
      });
    });
    return out;
  }
  function cfgId(c) { return (c.f === 2 ? "f2_g" + c.g + "_" : "") + "w" + c.window + "_off" + c.wOff + "_h2h" + c.hCap + "_lam" + (c.lam || 0); }
  function sameCfg(a, b) { return a.window === b.window && a.wOff === b.wOff && a.hCap === b.hCap && (a.lam || 0) === (b.lam || 0) && (a.f || 0) === (b.f || 0) && (a.g || 0) === (b.g || 0); }

  /* Design: Only two form windows exist, last 5 and last 10; a window is judged only on games where it is full. */
  function windowOk(r, c) { return !!(r && r.series && c && (c.window === 5 || c.window === 10) && r.seriesDepth >= c.window); }

  var POOLING = Object.freeze({ priorEvents: PRIOR_STRENGTH_EVENTS, formatRatio: Object.freeze([0.8, 1.25]), minLeagueEvents: 10, minParentEvents: 30 });
  function poolingK(m) { return m > 0 ? POOLING.priorEvents * m / (m + POOLING.priorEvents) : 0; }
  function parentLeagues(parentRows, localLeague, cutoffMs, localMeanActual, keep) {
    var by = {}, excluded = {};
    (parentRows || []).forEach(function (r) {
      /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (r.league === localLeague || !(r.eventMs < cutoffMs) || !keep(r)) return;
      (by[r.league] || (by[r.league] = [])).push(r);
    });
    var ok = {};
    Object.keys(by).sort().forEach(function (lg) {
      var rs = by[lg], ev = uniqEvents(rs), acts = rs.map(function (r) { return r.actual; }).filter(function (v) { return v !== null && isFinite(v); });
      var ma = mean(acts), ratio = ma / localMeanActual;
      if (ev < POOLING.minLeagueEvents) { excluded[lg] = "fewer than " + POOLING.minLeagueEvents + " games before the cut-off"; return; }
      if (!(isFinite(ratio) && ratio >= POOLING.formatRatio[0] && ratio <= POOLING.formatRatio[1])) { excluded[lg] = "format differs (mean final " + round(ma, 1) + " vs " + round(localMeanActual, 1) + ")"; return; }
      ok[lg] = rs;
    });
    return { byLeague: ok, excluded: excluded };
  }
  function absErrCached(r, c) {
    var no = cfgNo(c), kept = r._ae, v = NaN;
    if (!kept) { kept = new Float32Array(KEPT).fill(-1); Object.defineProperty(r, "_ae", { value: kept, enumerable: false }); }
    if (no < KEPT && kept[no] !== -1) return kept[no];
    if (r.replayable && windowOk(r, c)) { var p = deltaReplay(r, c); v = isFinite(p) ? Math.abs(p - r.actual) : NaN; }
    if (no >= KEPT) return v;
    kept[no] = v;
    return kept[no];
  }
  function projectionPrior(parentRows, localLeague, cutoffMs, localMeanActual, localScale, champion, grid, keep) {
    var pl = parentLeagues(parentRows, localLeague, cutoffMs, localMeanActual, keep);
    var lgs = Object.keys(pl.byLeague), acc = {}, events = 0;
    grid.forEach(function (c) { acc[cfgId(c)] = { s: 0, n: 0 }; });
    lgs.forEach(function (lg) {
      var rs = pl.byLeague[lg];
      var scale = mean(perEvent(rs, function (r) { return absErrCached(r, champion); }));
      if (!(scale > 0)) { pl.excluded[lg] = "no incumbent error scale"; delete pl.byLeague[lg]; return; }
      events += uniqEvents(rs.filter(function (r) { return isFinite(absErrCached(r, champion)); }));
      grid.forEach(function (c) {
        var d = perEvent(rs, function (r) { var a = absErrCached(r, c), b = absErrCached(r, champion); return isFinite(a) && isFinite(b) ? (a - b) / scale : NaN; });
        var x = acc[cfgId(c)]; d.forEach(function (v) { x.s += v; x.n++; });
      });
    });
    var deltas = {};
    Object.keys(acc).forEach(function (id) { var x = acc[id]; deltas[id] = x.n ? { d: x.s / x.n * localScale, n: x.n } : null; });
    return { deltas: deltas, events: events, leagues: Object.keys(pl.byLeague), excludedLeagues: pl.excluded, k: round(poolingK(events), 2) };
  }


  function uniqEvents(rows) { var o = {}; rows.forEach(function (r) { o[r.eventKey] = 1; }); return Object.keys(o).length; }
  function exclusionTally() {
    var m = {};
    return {
      add: function (reason, r) { (m[reason] || (m[reason] = {}))[r.eventKey] = 1; },
      out: function () { var o = {}; Object.keys(m).sort().forEach(function (k) { o[k] = Object.keys(m[k]).length; }); return o; }
    };
  }
  function fingerprintOf(v) { return "fp" + hash32(typeof v === "string" ? v : JSON.stringify(v)).toString(16); }
  function dataFingerprint(rows) {
    return fingerprintOf(rows.map(function (r) { return r.eventKey + ":" + r.market + ":" + (r.actual === null ? "" : r.actual) + ":" + JSON.stringify([r.line, r.edge, r.side, r.projection, r.baseProjection, r.decision, r.gateOk === true]); }).sort().join("|"));
  }
  var ACCEPTANCE = {
    projection: "candidate != incumbent; selected on TRAIN only; VALIDATION: paired per-game absolute-error difference vs the incumbent, 95% clustered-bootstrap CI below 0, mean gain >= " + 0.10 + " pts, Holm across the shortlist, then Holm across every scope tested this run and alpha spending across repeated looks; FORWARD: mean difference below 0 on >= 20 later games; >= 120 verified events to be VALIDATED, >= 120 to start a live canary",
    advanced: "same as projection, for the advanced-stats blend weight (incumbent = live weight, 0 when none)",
    threshold: "PLAY, threshold-blocked and auto-paused picks only; candidate must beat incumbent on validation and forward settled line outcomes (win +(1-m)/m with m=0.55, loss -1, push 0); chronological splits and multiple-testing controls remain active",
    thrmult: "same as threshold, on the edge in multiples of each league's own threshold (incumbent = live multiplier, 1 when none)"
  };
  function stampExperiment(res, kind, used, incumbent, split) {
    res.kind = kind;
    res.engine = VERSION;
    res.hypothesisId = hypothesisOf(kind, res.scope, incumbent);
    res.incumbentFingerprint = fingerprintOf(incumbent);
    res.dataFingerprint = dataFingerprint(used);
    res.cutoff = split ? { trainEndMs: split.boundaries.trainEndMs, validationEndMs: split.boundaries.validationEndMs, lastEventMs: used.reduce(function (a, r) { return Math.max(a, r.eventMs || 0); }, 0) } : null;
    res.counts = split ? { train: uniqEvents(split.train), validation: uniqEvents(split.validation), forward: uniqEvents(split.forward), rows: used.length } : { rows: used.length };
    res.acceptanceCriteria = kind;
    res.experimentId = kind + ":" + res.scope + ":" + res.dataFingerprint + ":" + res.incumbentFingerprint;
    return res;
  }

  function frozenOf(opts, kind, scope, incumbent) { var t = opts && opts.tests && opts.tests[hypothesisOf(kind, scope, incumbent)]; return t && t.split || null; }
  function hypothesisOf(kind, scope, incumbent) { return kind + ":" + scope + ":" + fingerprintOf(incumbent); }

  function projectionExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var champion = opts.baseline || LIVE_BASELINE;
    var ex = exclusionTally();
    var usable = rows.filter(function (r) {
      if (!(r.observed && TOTAL_MARKETS.indexOf(r.market) >= 0)) return false;
      if (!r.gateOk) { ex.add("hard_gate:" + (r.gateFailures[0] || "unknown"), r); return false; }
      if (!(r.series && r.seriesDepth >= 5 && r.baseProjection !== null)) { ex.add("no_captured_input_series", r); return false; }
      if (!r.replayable) { ex.add("formula_does_not_give_its_number", r); return false; }
      /* LOCKED NOTE #351: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (!windowOk(r, champion)) { ex.add("form_window_not_full", r); return false; }
      return true;
    });
    var nEvents = uniqEvents(usable);
    var result = { scope: scopeLabel, experiment: "projection_blend", events: nEvents, rows: usable.length, baseline: cfgId(champion), incumbentSource: opts.baseline ? "champion" : "default", status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [], exclusions: ex.out() };
    if (nEvents < TIERS.research) { result.reasons.push("needs >= " + TIERS.research + " gate-verified settled events with captured inputs (has " + nEvents + ")"); return stampExperiment(result, "projection", usable, incumbentKey("projection", { cfg: champion }), null); }
    var split = chronoSplit(usable, frozenOf(opts, "projection", scopeLabel, incumbentKey("projection", { cfg: champion })));
    var grid = (opts.grid || candidateGrid()).filter(function (c) { return !sameCfg(c, champion); });
    var needs10 = split.train.filter(function (r) { return r.seriesDepth >= 10; }).length;
    function absErr(r, c) { return absErrCached(r, c); }
    function pairedDiffs(part, c) {
      return perEvent(part, function (r) {
        var e1 = absErr(r, c), e0 = absErr(r, champion);
        return isFinite(e1) && isFinite(e0) ? e1 - e0 : NaN;
      });
    }
    var baseTrainMae = mean(perEvent(split.train, function (r) { return absErr(r, champion); }));
    var prior = null;
    if (opts.parentRows && opts.league) {
      var localMeanActual = mean(split.train.map(function (r) { return r.actual; }));
      prior = projectionPrior(opts.parentRows, opts.league, split.boundaries.trainEndMs, localMeanActual, baseTrainMae, champion, grid, function (r) {
        return r.observed && r.replayable && r.gateOk && r.series && r.seriesDepth >= 5;
      });
      if (!(prior.events >= POOLING.minParentEvents)) prior = Object.assign(prior, { used: false });
      else prior.used = true;
    }
    var minTrain = Math.max(30, Math.floor(TIERS.research * 0.6 * 0.5));
    var scored = grid.map(function (c) {
      var d = pairedDiffs(split.train, c), local = mean(d), id = cfgId(c), pr = prior && prior.used ? prior.deltas[id] : null;
      var k = pr ? poolingK(pr.n) : 0, sh = pr && isFinite(local) ? shrink(local, d.length, pr.d, k) : local;
      return { cfg: c, id: id, trainN: d.length, trainDelta: local, parentDelta: pr ? pr.d : null, parentN: pr ? pr.n : 0, shrunkDelta: sh, localWeight: pr ? d.length / (d.length + k) : 1 };
    }).filter(function (s) { return s.trainN >= minTrain && isFinite(s.shrunkDelta) && s.shrunkDelta < 0; });
    scored.sort(function (a, b) { return a.shrunkDelta - b.shrunkDelta || (a.id < b.id ? -1 : 1); });
    var shortlist = scored.slice(0, 3);
    result.searched = grid.length;
    result.trainBaselineMae = round(baseTrainMae, 3);
    result.window10CoverageTrainRows = needs10;
    result.windowEvidence = { last10Events: uniqEvents(usable.filter(function (r) { return r.seriesDepth >= 10; })), last5OnlyEvents: uniqEvents(usable.filter(function (r) { return r.seriesDepth >= 5 && r.seriesDepth < 10; })) };
    result.pooling = prior ? { used: prior.used, parentEvents: prior.events, parentLeagues: prior.leagues.length, excludedLeagues: prior.excludedLeagues, k: prior.k, cutoffMs: split.boundaries.trainEndMs } : { used: false, reason: opts.league ? "no parent evidence" : "pooled scope" };
    stampExperiment(result, "projection", usable, incumbentKey("projection", { cfg: champion }), split);
    if (!shortlist.length) { result.status = PROMOTION.REJECTED; result.reasons.push("no candidate beat the incumbent " + cfgId(champion) + " on the training games" + (prior && prior.used ? " (after partial pooling)" : "")); return result; }
    var valTests = shortlist.map(function (s) {
      var d = pairedDiffs(split.validation, s.cfg);
      var bs = clusteredBootstrap(d, { seed: scopeLabel + "|val|" + s.id });
      return { id: s.id, cfg: s.cfg, trainDelta: round(s.trainDelta, 3), parentDelta: s.parentDelta == null ? null : round(s.parentDelta, 3), shrunkDelta: round(s.shrunkDelta, 3), localWeight: round(s.localWeight, 3), valN: bs.n, valDelta: round(bs.mean, 3), valCI: [round(bs.lo, 3), round(bs.hi, 3)], p: pNotBetter(d) };
    });
    var family = valTests.length;
    var adj = holm(valTests.map(function (x) { return x.p; }));
    valTests.forEach(function (x, i) { x.p = round(x.p, 6); x.pHolm = round(adj[i], 6); });
    result.validation = valTests;
    result.test = { p: Math.min.apply(null, valTests.map(function (x) { return x.pHolm; })), family: family, searched: grid.length };
    var best = valTests.filter(function (t) { return t.valN >= 20 && t.valDelta < 0 && t.valCI[1] < 0; }).sort(function (a, b) { return a.pHolm - b.pHolm || a.valDelta - b.valDelta; })[0];
    if (!best) { result.status = PROMOTION.REJECTED; result.reasons.push("the best training candidates were not better than the incumbent on the unseen validation games"); return result; }
    var fd = pairedDiffs(split.forward, best.cfg);
    var fb = clusteredBootstrap(fd, { seed: scopeLabel + "|fwd|" + best.id });
    result.candidate = best.id;
    result.candidateCfg = best.cfg;
    result.test.p = best.pHolm;
    result.forward = { n: fb.n, delta: round(fb.mean, 3), ci: [round(fb.lo, 3), round(fb.hi, 3)] };
    if (-best.valDelta < MIN_PRACTICAL.projection) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("better than the incumbent, but by " + Math.abs(best.valDelta) + " pts per game; the practical minimum is " + MIN_PRACTICAL.projection);
    } else if (best.pHolm > ALPHA) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("validation improvement not yet significant after multiple-testing correction (Holm p=" + round(best.pHolm, 4) + ", shortlist " + family + " of " + grid.length + " searched)");
    } else if (!(fb.n >= 20 && fb.mean < 0)) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("forward period not yet confirming (n=" + fb.n + ")");
    } else if (nEvents < TIERS.validation) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("passed every statistical test but the scope has " + nEvents + " gate-verified events; VALIDATED needs >= " + TIERS.validation);
    } else {
      result.status = PROMOTION.VALIDATED;
      result.reasons.push("beat the incumbent " + cfgId(champion) + " on training, on the unseen validation games by " + Math.abs(best.valDelta) + " pts per game (Holm-corrected) and held on the forward games");
    }
    return result;
  }


  function rowWin(r) { return r.result === "WIN" ? 1 : r.result === "LOSS" ? 0 : null; }

  function sideOutcome(r) {
    if (r.line === null || r.actual === null || r.edge === null || r.edge === 0) return null;
/* LOCKED NOTE #2479: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (r.market === "handicap") { var both = r.actual + r.line; return Math.abs(both) < 1e-9 ? "PUSH" : (r.edge > 0) === (both > 0) ? "WIN" : "LOSS"; }
    if (TOTAL_MARKETS.indexOf(r.market) < 0) return null;
    if (r.actual === r.line) return "PUSH";
    var over = r.edge > 0;
    return (over === (r.actual > r.line)) ? "WIN" : "LOSS";
  }

  var THRESHOLD_GRID = [0,0.5,1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,6.5,7,7.5,8,9,10,12];
  /* Design: results are judged on the line alone, never on a bookmaker price. A win counts (1 - m) / m, a loss -1 and a
     push 0, where m is the minimum win rate. Summed over the plays this is plays x (win rate - m) / m, so a threshold
     is best when it keeps many plays winning above the minimum: neither a few lucky picks nor volume at a losing rate. */
  var MIN_WIN_RATE = 0.55;
  var WIN_SCORE = (1 - MIN_WIN_RATE) / MIN_WIN_RATE;
  function lineScore(o) { return o === "WIN" ? WIN_SCORE : o === "LOSS" ? -1 : 0; }

  function policyStats(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, perEv = {};
    rows.forEach(function (r) {
      if (Math.abs(r.edge) < t) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      if (o === "WIN") w++; else l++;
      var ret = lineScore(o), e = perEv[r.eventKey] || (perEv[r.eventKey] = { s: 0, n: 0 });
      total += ret; e.s += ret; e.n++;
    });
    var n = w + l;
    return { t: t, n: n, wins: w, losses: l, pushes: p, hitRate: n ? w / n : NaN, total: total, score: n ? total / n : NaN, perEventReturns: Object.keys(perEv).sort().map(function (k) { return perEv[k].s / perEv[k].n; }) };
  }

  var GATECLASS_TYPE = { PLAY: "PLAY", THRESHOLD_BLOCK: "THRESHOLD", AUTO_PAUSE: "AUTO_PAUSE", GRADE_BLOCK: "GRADE", MARGIN_BLOCK: "MARGIN", FORM_H2H_BLOCK: "FORM_H2H", SAFETY_OR_DATA_BLOCK: "DATA_INVALID", INPUT_OR_SIDE_MISSING: "MISSING_INPUT", OTHER_NO_PLAY: "OTHER" };
  var CATEGORY_TYPE = { MEETINGS_FORM: "FORM_H2H", AUTO_PAUSE: "AUTO_PAUSE", THRESHOLD: "THRESHOLD", GRADE: "GRADE", DATA_QUALITY: "DATA_INVALID", SETTLEMENT: "DATA_INVALID", MARKET_INTEGRITY: "DATA_INVALID", IDENTITY: "IDENTITY_INVALID", LINE_MISSING: "MISSING_INPUT", DISABLED_SCOPE: "LEAGUE_INELIGIBLE", BRAIN_VETO: "OTHER_SAFETY", VOLATILITY: "OTHER_SAFETY", INJURY: "OTHER_SAFETY" };
  function decisionType(r) {
    if (!r.gateOk) return r.quality === STATUS.QUARANTINED || r.quality === STATUS.UNREPAIRABLE ? "DATA_INVALID" : "IDENTITY_INVALID";
    if (r.leagueAllowed === false) return "LEAGUE_INELIGIBLE";
    if (r.gateClass && Object.prototype.hasOwnProperty.call(GATECLASS_TYPE, r.gateClass)) return GATECLASS_TYPE[r.gateClass];
    if (r.decision !== "NO PLAY") return "PLAY";
    return CATEGORY_TYPE[categorizeReason(r.reason).id] || "OTHER";
  }
  function thresholdEligible(r) { var t = decisionType(r); return t === "PLAY" || t === "THRESHOLD" || t === "AUTO_PAUSE"; }
  /* Design: a pick moved to a safer ladder line is judged on the main line it was decided on; the moved line is a
     separate, fixed policy. */
  function decisionView(r) {
    if (!r.buffer) return r;
    var b = r.buffer;
    return Object.assign({}, r, { line: b.mainLine, edge: b.mainEdge, bufferedLine: r.line });
  }
  function policyMetrics(rows, t) {
    var w = 0, l = 0, p = 0, total = 0, peak = 0, run = 0, dd = 0, byLeague = Object.create(null), byMonth = Object.create(null), act = { n: 0, wins: 0, losses: 0 }, cf = { n: 0, wins: 0, losses: 0, autoPaused: 0 };
    rows.slice().sort(function (a, b) { return a.eventMs - b.eventMs || (a.key < b.key ? -1 : 1); }).forEach(function (r) {
      if (!(Math.abs(r.edge) >= t)) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      var win = o === "WIN", ret = lineScore(o), side = win ? "wins" : "losses";
      var lg = byLeague[r.league] || (byLeague[r.league] = { plays: 0, wins: 0, losses: 0 });
      var mo = new Date(r.eventMs).toISOString().slice(0, 7), mm = byMonth[mo] || (byMonth[mo] = { plays: 0, wins: 0, losses: 0 });
      if (win) w++; else l++;
      lg.plays++; lg[side]++; mm.plays++; mm[side]++;
      /* Design: a pick that was really played is kept apart from one that was not (threshold NO PLAY, auto-paused pick) */
      var dt = decisionType(r), part = dt === "PLAY" ? act : cf;
      part.n++; part[side]++;
      if (dt === "AUTO_PAUSE") cf.autoPaused++;
      total += ret; run += ret; peak = Math.max(peak, run); dd = Math.max(dd, peak - run);
    });
    var n = w + l, ci = wilson(w, n);
    return { threshold: t, plays: n, wins: w, losses: l, pushes: p, winRate: n ? round(w / n, 4) : null, winRateCI: [round(ci[0], 4), round(ci[1], 4)], minWinRate: MIN_WIN_RATE, score: round(total, 2), scorePerPlay: n ? round(total / n, 4) : null, maxDrawdown: round(dd, 2), byLeague: byLeague, byMonth: byMonth,
      basis: "line results only: recorded plays plus counterfactual (unplayed) opportunities, scored against a minimum win rate of " + round(MIN_WIN_RATE * 100, 1) + "%",
      recordedPlays: act, counterfactualOpportunities: cf };
  }

  /* Design: a league with few games borrows from other leagues, measured in multiples of each league's own threshold. */
  function thresholdPrior(parentRows, league, split, inc, grid) {
    var refs = split.train.map(function (r) { return r.thrRef > 0 ? r.thrRef : r.baseThreshold > 0 ? r.baseThreshold : null; }).filter(function (v) { return v > 0; }).sort(function (a, b) { return a - b; });
    if (!refs.length) return { used: false, events: 0, leagues: [], excludedLeagues: {}, k: 0, reference: null, gains: {} };
    var R = refs[refs.length >> 1], cutoff = split.boundaries.trainEndMs;
    var localMeanActual = mean(split.train.map(function (r) { return r.actual; }).filter(function (v) { return v !== null && isFinite(v); }));
    var pl = parentLeagues(parentRows, league, cutoff, localMeanActual, function (r) { return r.settled && r.gateOk && r.decisionOk && thresholdEligible(r); });
    var pop = [];
    Object.keys(pl.byLeague).forEach(function (lg) { pop = pop.concat(thresholdPopulation(pl.byLeague[lg], true)); });
    var events = uniqEvents(pop), gains = {};
    grid.forEach(function (t) {
      var d = perEvent(pop, function (r) { return rowReturn(r, t / R) - rowReturn(r, inc / R); });
      gains[t] = d.length ? { g: mean(d), n: d.length } : null;
    });
    return { used: events >= POOLING.minParentEvents, events: events, leagues: Object.keys(pl.byLeague), excludedLeagues: pl.excluded, k: round(poolingK(events), 2), reference: R, gains: gains };
  }

  function thresholdExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var kind = opts.kind || "threshold", inc = num(opts.currentThreshold);
    var ex = exclusionTally(), types = {}, pop = [];
    rows.forEach(function (r) {
      if (!r.settled) return;
      var t = decisionType(r);
      types[t] = (types[t] || 0) + 1;
      if (!r.gateOk) { ex.add("hard_gate:" + (r.gateFailures[0] || "unknown"), r); return; }
      if (!(t === "PLAY" || t === "THRESHOLD" || t === "AUTO_PAUSE")) { ex.add("no_play_not_decided_by_threshold:" + t, r); return; }
      if (!r.decisionOk) { ex.add("buffer_provenance_unknown", r); return; }
      var d = decisionView(r);
      if (opts.relative) {
        if (!(d.thrRef > 0) || d.edge === null) { ex.add("no_threshold_reference", r); return; }
        d = Object.assign({}, d, { edge: d.edge / d.thrRef });
      }
      if (sideOutcome(d) === null) { ex.add("no_line_edge_or_final", d); return; }
      pop.push(d);
    });
    var nEvents = uniqEvents(pop);
    var res = { scope: scopeLabel, experiment: opts.experiment || "edge_threshold", events: nEvents, currentThreshold: inc, incumbentSource: opts.incumbentSource || "default", minWinRate: MIN_WIN_RATE, status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [], exclusions: ex.out(), decisionTypes: types };
    if (inc === null) { res.reasons.push("no incumbent threshold is known for this scope, so no candidate can be compared with it"); return stampExperiment(res, kind, pop, incumbentKey(kind, { value: null }), null); }
    if (nEvents < TIERS.research) { res.reasons.push("needs >= " + TIERS.research + " gate-verified settled events with line, edge and final (has " + nEvents + ")"); return stampExperiment(res, kind, pop, incumbentKey(kind, { value: inc }), null); }
    var split = chronoSplit(pop, frozenOf(opts, kind, scopeLabel, incumbentKey(kind, { value: inc })));
    stampExperiment(res, kind, pop, incumbentKey(kind, { value: inc }), split);
    var minPlays = Math.max(25, Math.floor(split.train.length * 0.05)), GRID = (opts.grid || THRESHOLD_GRID).slice();
    if (GRID.indexOf(inc) < 0) GRID.push(inc);
    GRID.sort(function (a, b) { return a - b; });
    /* Design: the training choice and the validation test use the same measure, the total line score per available game */
    var available = split.train.length || 1;
    var trainCurve = GRID.map(function (t) { var s = policyStats(split.train, t); return { t: t, n: s.n, hitRate: round(s.hitRate, 4), score: round(s.score, 4), utility: s.total / available }; });
    res.trainCurve = trainCurve.map(function (c) { return { t: c.t, n: c.n, hitRate: c.hitRate, score: c.score, scorePerGame: round(c.utility, 4) }; });
    var incC = trainCurve.filter(function (c) { return c.t === inc; })[0];
    res.trainIncumbent = { t: inc, n: incC.n, hitRate: incC.hitRate, score: incC.score };
    var feasible = trainCurve.filter(function (c) { return c.t !== inc && c.n >= minPlays && isFinite(c.score); });
    var nTrainEv = uniqEvents(split.train), prior = null;
    if (opts.parentRows && opts.league && !opts.relative) prior = thresholdPrior(opts.parentRows, opts.league, split, inc, GRID);
    feasible.forEach(function (c) {
      c.gain = c.utility - incC.utility;
      var pr = prior && prior.used ? prior.gains[c.t] : null, k = pr ? poolingK(pr.n) : 0;
      c.parentGain = pr ? pr.g : null; c.shrunkGain = pr ? shrink(c.gain, nTrainEv, pr.g, k) : c.gain; c.localWeight = pr ? nTrainEv / (nTrainEv + k) : 1;
    });
    res.pooling = prior ? { used: prior.used, parentEvents: prior.events, parentLeagues: prior.leagues.length, excludedLeagues: prior.excludedLeagues, k: prior.k, reference: prior.reference, cutoffMs: split.boundaries.trainEndMs } : { used: false, reason: opts.league ? "no parent evidence" : "pooled scope" };
    var better = feasible.filter(function (c) { return c.shrunkGain > 1e-12; });
    if (!better.length) { res.status = PROMOTION.REJECTED; res.reasons.push(feasible.length ? "the incumbent threshold " + inc + " is best on the training games" + (prior && prior.used ? " (after partial pooling)" : "") + "; no candidate beat it" : "no threshold produced enough training plays"); return res; }
    better.sort(function (a, b) { return b.shrunkGain - a.shrunkGain || Math.abs(a.t - inc) - Math.abs(b.t - inc) || a.t - b.t; });
    var chosen = better[0].t;
    res.selection = { t: chosen, trainGain: round(better[0].gain, 5), parentGain: better[0].parentGain == null ? null : round(better[0].parentGain, 5), shrunkGain: round(better[0].shrunkGain, 5), localWeight: round(better[0].localWeight, 3) };
    function gains(part) { return perEvent(part, function (r) { return rowReturn(r, chosen) - rowReturn(r, inc); }); }
    var vd = gains(split.validation), fd = gains(split.forward);
    var vg = clusteredBootstrap(vd, { seed: scopeLabel + "|thr|gain|val|" + chosen }), fg = clusteredBootstrap(fd, { seed: scopeLabel + "|thr|gain|fwd|" + chosen });
    var pGain = pNotBetter(vd.map(function (x) { return -x; }));
    var v = policyStats(split.validation, chosen), f = policyStats(split.forward, chosen);
    res.chosenThreshold = chosen;
    res.validation = { n: v.n, hitRate: round(v.hitRate, 4), score: round(v.score, 4), gainPerEvent: round(vg.mean, 4), gainCI: [round(vg.lo, 4), round(vg.hi, 4)], gainEvents: vg.n, p: round(pGain, 6),
      candidate: policyMetrics(split.validation, chosen), incumbent: policyMetrics(split.validation, inc) };
    res.forward = { n: f.n, hitRate: round(f.hitRate, 4), score: round(f.score, 4), gainPerEvent: round(fg.mean, 4), gainCI: [round(fg.lo, 4), round(fg.hi, 4)],
      candidate: policyMetrics(split.forward, chosen), incumbent: policyMetrics(split.forward, inc) };
    res.test = { p: pGain, family: 1, searched: GRID.length };
    /* Design: a lower threshold adds plays, so it must itself win at least the minimum rate on both unseen periods; a
       higher one only removes plays, so beating the incumbent is enough. */
    var adds = chosen < inc, belowMin = adds && !(v.hitRate >= MIN_WIN_RATE && f.hitRate >= MIN_WIN_RATE), pctMin = round(MIN_WIN_RATE * 100, 1) + "%";
    if (v.n < 20) { res.status = vg.mean > 0 ? PROMOTION.PROMISING : PROMOTION.INSUFFICIENT_EVIDENCE; res.reasons.push("too few validation plays (" + v.n + ")" + (vg.mean > 0 ? "" : "; not ahead of the incumbent on them")); }
    else if (!(vg.mean > 0)) { res.status = PROMOTION.REJECTED; res.reasons.push("not better than the incumbent " + inc + " on the unseen validation games (score " + round(vg.mean, 4) + " per game)"); }
    else if (vg.mean < MIN_PRACTICAL[kind]) { res.status = PROMOTION.PROMISING; res.reasons.push("better than the incumbent by " + round(vg.mean, 4) + " score per game; the practical minimum is " + MIN_PRACTICAL[kind]); }
    else if (pGain > ALPHA) { res.status = PROMOTION.PROMISING; res.reasons.push("gain over the incumbent not yet significant (p=" + round(pGain, 4) + ")"); }
    else if (!(f.n >= 15 && fg.mean > 0)) { res.status = PROMOTION.PROMISING; res.reasons.push("forward period not yet confirming the gain over the incumbent"); }
    else if (belowMin) { res.status = PROMOTION.PROMISING; res.reasons.push("a lower threshold must win at least " + pctMin + " on the unseen games (validation " + round(v.hitRate * 100, 1) + "%, forward " + round(f.hitRate * 100, 1) + "%)"); }
    else if (nEvents < TIERS.validation) { res.status = PROMOTION.PROMISING; res.reasons.push("passed every statistical test but the scope has " + nEvents + " gate-verified events; VALIDATED needs >= " + TIERS.validation); }
    else { res.status = PROMOTION.VALIDATED; res.reasons.push("beat the incumbent " + inc + " by " + round(vg.mean, 4) + " score per game on unseen validation games (p=" + round(pGain, 4) + "), won " + round(v.hitRate * 100, 1) + "% of " + v.n + " plays there, and held on the forward games"); }
    return res;
  }


  var SLIM_VERSION = 5;

  /* Design: Advanced stats are tested as a blend with the live projection and used only when they beat it on unseen games. */
  var ADV_GRID = [0.25, 0.5, 0.75, 1];
  var ADV_MARKETS = ["ft", "team_a", "team_b", "h1", "h1_team_a", "h1_team_b"];
  function advReplay(r, w) {
    if (r.projection === null || r.advProjection === null || r.advBase === null) return NaN;
    var p0 = r.projection - (r.advCorrection || 0);
    return p0 + w * (r.advProjection - r.advBase);
  }
  function advancedExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var cur = isFinite(Number(opts.currentW)) ? Number(opts.currentW) : 0;
    var ex = exclusionTally();
    var usable = rows.filter(function (r) {
      if (!(r.observed && r.actual !== null && ADV_MARKETS.indexOf(r.market) >= 0)) return false;
      if (!r.gateOk) { ex.add("hard_gate:" + (r.gateFailures[0] || "unknown"), r); return false; }
      if (!(r.advProjection !== null && r.advBase !== null && r.projection !== null)) { ex.add("no_advanced_projection", r); return false; }
      return true;
    });
    var nEvents = uniqEvents(usable);
    var result = { scope: scopeLabel, experiment: "advanced_blend", events: nEvents, rows: usable.length, currentW: cur, incumbentSource: opts.currentW ? "champion" : "default", status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [], exclusions: ex.out() };
    if (nEvents < TIERS.research) { result.reasons.push("needs >= " + TIERS.research + " gate-verified settled games with an advanced projection (has " + nEvents + ")"); return stampExperiment(result, "advanced", usable, incumbentKey("advanced", { value: cur }), null); }
    var split = chronoSplit(usable, frozenOf(opts, "advanced", scopeLabel, incumbentKey("advanced", { value: cur })));
    stampExperiment(result, "advanced", usable, incumbentKey("advanced", { value: cur }), split);
    function err(r, w) { var p = advReplay(r, w); return isFinite(p) ? Math.abs(p - r.actual) : NaN; }
    function diffs(part, w) { return perEvent(part, function (r) { var a = err(r, w), b = err(r, cur); return isFinite(a) && isFinite(b) ? a - b : NaN; }); }
    result.trainBaselineMae = round(mean(perEvent(split.train, function (r) { return err(r, cur); })), 3);
    result.trainAdvancedMae = round(mean(perEvent(split.train, function (r) { return err(r, 1); })), 3);
    var scored = ADV_GRID.filter(function (w) { return w !== cur; }).map(function (w) { var d = diffs(split.train, w); return { w: w, id: "adv_w" + w, trainN: d.length, trainDelta: mean(d) }; })
      .filter(function (x) { return x.trainN >= 30 && isFinite(x.trainDelta) && x.trainDelta < 0; })
      .sort(function (a, b) { return a.trainDelta - b.trainDelta || a.w - b.w; });
    var shortlist = scored.slice(0, 3);
    result.searched = ADV_GRID.length;
    if (!shortlist.length) { result.status = PROMOTION.REJECTED; result.reasons.push("no blend weight beat the incumbent weight " + cur + " on the training games"); return result; }
    var valTests = shortlist.map(function (x) {
      var d = diffs(split.validation, x.w), bs = clusteredBootstrap(d, { seed: scopeLabel + "|adv|val|" + x.id });
      return { id: x.id, w: x.w, trainDelta: round(x.trainDelta, 3), valN: bs.n, valDelta: round(bs.mean, 3), valCI: [round(bs.lo, 3), round(bs.hi, 3)], p: pNotBetter(d) };
    });
    var adj = holm(valTests.map(function (x) { return x.p; }));
    valTests.forEach(function (x, i) { x.p = round(x.p, 6); x.pHolm = round(adj[i], 6); });
    result.validation = valTests;
    result.test = { p: Math.min.apply(null, valTests.map(function (x) { return x.pHolm; })), family: valTests.length, searched: ADV_GRID.length };
    var best = valTests.filter(function (t) { return t.valN >= 20 && t.valDelta < 0 && t.valCI[1] < 0; }).sort(function (a, b) { return a.pHolm - b.pHolm || a.valDelta - b.valDelta; })[0];
    if (!best) { result.status = PROMOTION.REJECTED; result.reasons.push("the training improvement over the incumbent did not hold on the unseen validation games"); return result; }
    var fd = diffs(split.forward, best.w), fb = clusteredBootstrap(fd, { seed: scopeLabel + "|adv|fwd|" + best.id });
    result.candidate = best.id; result.chosenW = best.w; result.test.p = best.pHolm;
    result.forward = { n: fb.n, delta: round(fb.mean, 3), ci: [round(fb.lo, 3), round(fb.hi, 3)] };
    if (-best.valDelta < MIN_PRACTICAL.advanced) { result.status = PROMOTION.PROMISING; result.reasons.push("better than the incumbent by " + Math.abs(best.valDelta) + " pts per game; the practical minimum is " + MIN_PRACTICAL.advanced); }
    else if (best.pHolm > ALPHA) { result.status = PROMOTION.PROMISING; result.reasons.push("validation improvement not yet significant after Holm correction (p=" + round(best.pHolm, 4) + ")"); }
    else if (!(fb.n >= 20 && fb.mean < 0)) { result.status = PROMOTION.PROMISING; result.reasons.push("forward period not yet confirming (n=" + fb.n + ")"); }
    else if (nEvents < TIERS.validation) { result.status = PROMOTION.PROMISING; result.reasons.push("passed every test but has " + nEvents + " gate-verified games; VALIDATED needs >= " + TIERS.validation); }
    else { result.status = PROMOTION.VALIDATED; result.reasons.push("blend weight " + best.w + " beat the incumbent weight " + cur + " on training games, survived validation after Holm correction and held on the forward period"); }
    return result;
  }

  var MULT_GRID = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2, 2.5];
  function thresholdMultExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    return thresholdExperiment(rows, scopeLabel, { currentThreshold: opts.currentMultiplier == null ? 1 : opts.currentMultiplier, incumbentSource: opts.incumbentSource, tests: opts.tests, grid: MULT_GRID, experiment: "edge_threshold_mult", kind: "thrmult", relative: true });
  }


  function calibrationLab(rows) {
    var plays = rows.filter(function (r) { return r.settled && r.decision !== "NO PLAY" && r.winProbability !== null && r.winProbability >= 0 && r.winProbability <= 1 && rowWin(r) !== null; });
    var res = { n: plays.length, brier: null, logLoss: null, ece: null, bins: [], grades: [] };
    if (!plays.length) return res;
    var b = 0, ll = 0;
    var bins = [];
    for (var i = 0; i < 10; i++) bins.push({ lo: i / 10, hi: (i + 1) / 10, n: 0, sumP: 0, wins: 0 });
    plays.forEach(function (r) {
      var dec = 1 - (r.pushProbability || 0), q = dec > 0 ? Math.min(1, r.winProbability / dec) : r.winProbability, p = clamp(q, 1e-6, 1 - 1e-6), y = rowWin(r);
      b += (p - y) * (p - y);
      ll += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      var k = Math.min(9, Math.floor(q * 10));
      bins[k].n++; bins[k].sumP += q; bins[k].wins += y;
    });
    var ece = 0;
    res.bins = bins.filter(function (x) { return x.n; }).map(function (x) {
      var avgP = x.sumP / x.n, rate = x.wins / x.n, ci = wilson(x.wins, x.n);
      ece += (x.n / plays.length) * Math.abs(avgP - rate);
      return { range: [x.lo, x.hi], n: x.n, predicted: round(avgP, 4), observed: round(rate, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    res.brier = round(b / plays.length, 5);
    res.logLoss = round(ll / plays.length, 5);
    res.ece = round(ece, 4);
    var byGrade = {};
    /* LOCKED NOTE #927: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    plays.forEach(function (r) { /* the same picks as in the numbers above */
      var g = byGrade[r.confidence] || (byGrade[r.confidence] = { w: 0, n: 0 });
      g.n++; g.w += rowWin(r);
    });
    res.grades = Object.keys(byGrade).sort().map(function (k) {
      var g = byGrade[k], ci = wilson(g.w, g.n);
      return { grade: k, n: g.n, hitRate: round(g.w / g.n, 4), ci: [round(ci[0], 4), round(ci[1], 4)] };
    });
    return res;
  }



  function categorizeReason(reason) {
    var s = String(reason || "");
    for (var i = 0; i < NO_PLAY_CATEGORIES.length; i++) if (NO_PLAY_CATEGORIES[i].re.test(s)) return NO_PLAY_CATEGORIES[i];
    return { id: "OTHER", learnable: false };
  }

  function noPlayLab(rows) {
    var cats = {};
    rows.forEach(function (r) {
      if (r.decision !== "NO PLAY" || !r.settled) return;
      var c = categorizeReason(r.reason);
      var s = cats[c.id] || (cats[c.id] = { category: c.id, learnable: c.learnable, n: 0, gradable: 0, wins: 0, losses: 0, pushes: 0 });
      s.n++;
      var o = sideOutcome(r);
      if (!o) return;
      s.gradable++;
      if (o === "WIN") s.wins++; else if (o === "LOSS") s.losses++; else s.pushes++;
    });
    return Object.keys(cats).sort().map(function (k) {
      var s = cats[k], n = s.wins + s.losses, ci = wilson(s.wins, n);
      var verdict = n < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "BLOCK_IS_PROTECTIVE" : ci[0] > MIN_WIN_RATE ? (s.learnable ? "BLOCK_MAY_BE_COSTING_WINS" : "HARD_GATE_KEPT_REGARDLESS") : "INCONCLUSIVE";
      return { category: s.category, learnable: s.learnable, blocked: s.n, gradable: s.gradable, counterfactualWins: s.wins, counterfactualLosses: s.losses, pushes: s.pushes, counterfactualHitRate: n ? round(s.wins / n, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
    });
  }



  function residualProfile(rows) {
    var res = rows.filter(function (r) { return r.observed && r.projection !== null && r.actual !== null && TOTAL_MARKETS.indexOf(r.market) >= 0; });
    var perEv = perEvent(res, function (r) { return r.actual - r.projection; });
    var bs = clusteredBootstrap(perEv, { seed: "bias|" + perEv.length });
    var all = res.map(function (r) { return r.actual - r.projection; });
    return { n: res.length, events: perEv.length, bias: round(bs.mean, 3), biasCI: [round(bs.lo, 3), round(bs.hi, 3)], residualSd: round(sd(all), 3), mae: round(mean(all.map(Math.abs)), 3) };
  }


  function teamMarketMemory(rows) {
    var league = {}, team = {};
    rows.forEach(function (r) {
      if (!r.settled || r.decision === "NO PLAY" || rowWin(r) === null) return;
      var lk = r.league + "|" + r.market;
      var l = league[lk] || (league[lk] = { w: 0, n: 0 });
      l.w += rowWin(r); l.n++;
      var teams = r.market === "team_a" || /_team_a$/.test(r.market) ? [r.teamA] : r.market === "team_b" || /_team_b$/.test(r.market) ? [r.teamB] : [r.teamA, r.teamB];
      teams.forEach(function (t) {
        if (!t) return;
        var k = r.league + "|" + t + "|" + r.market + "|" + (r.side || "?");
        var s = team[k] || (team[k] = { league: r.league, team: t, market: r.market, side: r.side || null, w: 0, n: 0, lk: lk });
        s.w += rowWin(r); s.n++;
      });
    });
    return Object.keys(team).sort().map(function (k) {
      var s = team[k], parent = league[s.lk], pr = parent && parent.n ? parent.w / parent.n : 0.5;
      var raw = s.w / s.n, shr = shrink(raw, s.n, pr, 20), ci = wilson(s.w, s.n);
      var p = binomLowerTail(s.w, s.n, Math.max(0.01, Math.min(0.99, pr)));
      return { league: s.league, team: s.team, market: s.market, side: s.side, n: s.n, wins: s.w, rawRate: round(raw, 4), shrunkRate: round(shr, 4), leagueRate: round(pr, 4), ci: [round(ci[0], 4), round(ci[1], 4)], pWorseThanLeague: round(p, 5) };
    }).filter(function (x) { return x.n >= 3; });
  }



  function shadowVetoLab(rows) {
    var w = 0, l = 0, p = 0, n = 0;
    rows.forEach(function (r) {
      if (!r.shadowVeto || r.decision === "NO PLAY") return;
      n++;
      if (!r.settled) return;
      if (r.result === "WIN") w++; else if (r.result === "LOSS") l++; else if (r.result === "PUSH") p++;
    });
    var d = w + l, ci = wilson(w, d);
    var verdict = d < 30 ? "COLLECTING" : ci[1] < MIN_WIN_RATE ? "VETO_WOULD_HAVE_HELPED" : ci[0] > MIN_WIN_RATE ? "VETO_WOULD_HAVE_COST_WINS" : "INCONCLUSIVE";
    return { flagged: n, settledDecisive: d, vetoedWins: w, vetoedLosses: l, pushes: p, hitRate: d ? round(w / d, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
  }


  function slimFeatures(f) {
    if (!f || typeof f !== "object") return null;
    var out = {}, any = false;
    ["bbBrShadowVeto", "bbEvLiveCfg", "bbEvArm", "bbEvCorrection", "bbEvThreshold", "bbAdvProjection", "bbAdvBase", "bbAdvCorrection", "bbAdvW", "bbAdvArm",
      "bbBufV", "bbBufSteps", "bbBufMidLine", "bbBufMidEdge", "bbBufMidPick", "bbBufAt", "bbEvVersion", "bbEvHonest", "bbEvHonestV", "bbEvHonestFp", "bbEvOldWin", "bbEvFormula"].forEach(function (k) {
      if (f[k] != null && f[k] !== "") { out[k] = typeof f[k] === "object" ? JSON.stringify(f[k]) : f[k]; any = true; }
    });
    return any ? out : null;
  }
  function slimBatch(b) {
    if (!b || typeof b !== "object" || !Array.isArray(b.markets)) return null;
    var keep = {}, ctx = b.omegaCtx, series = ctx && ctx.series, form = formOf(b), shift = form ? null : shiftOf(b);
    PERIODS.concat(b.markets.map(function (m) { return lower(m && m.marketKey); })).forEach(function (mk) { if (series && series[mk]) keep[mk] = series[mk]; });
    ctx = Object.keys(keep).length || form ? { series: keep } : null;
    if (ctx && b.omegaCtx.venue) ctx.venue = b.omegaCtx.venue;
    if (form) ctx.form = form;
    if (ctx && b.omegaCtx.rate) ctx.rate = b.omegaCtx.rate;
    return {
      slimV: SLIM_VERSION,
      id: b.id || null, league: b.league || null, eventId: b.eventId || null, eventIdVerified: !!b.eventIdVerified,
      eventKey: b.eventKey || null, eventDateMs: num(b.eventDateMs), capturedAtMs: num(b.capturedAtMs),
      competitionId: competitionOf(b), teamAName: b.teamAName || null, teamBName: b.teamBName || null, roleA: b.roleA || undefined,
      homeAwayReversedWarning: !!b.homeAwayReversedWarning, eventIdentityVerified: b.eventIdentityVerified === true,
      modelVersion: b.modelVersion || null, shadowSlate: b.shadowSlate === true, reconstructed: b.reconstructed === true,
      reconstructionVersion: b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || null,
      omegaCtx: ctx, simShift: shift || undefined,
      markets: b.markets.filter(Boolean).map(function (m) {
        var got = actualOf(b, m);
        return {
          marketKey: m.marketKey, line: num(m.line), projection: num(m.projection), baseProjection: num(m.baseProjection),
          edge: num(m.edge), baseThreshold: num(m.baseThreshold), side: m.side || null, pick: m.pick || null, originalPick: m.originalPick || null,
          decision: m.decision || null, reason: m.reason || "", gateClass: m.gateClass || null,
          winProbability: num(m.winProbability) || null, pushProbability: num(m.pushProbability) || null, paid: num(m.paid) || undefined, confidence: m.confidence || null,
          result: m.result || null, actualValue: got.value, leagueAllowed: m.leagueAllowed !== false,
          actualFrom: got.value !== null && num(m.actualValue) === null ? "saved_pick" : m.actualFrom || undefined, actualValueWhy: got.value === null && got.why || undefined,
          modelVersion: m.modelVersion || null, configFingerprint: m.configFingerprint || null,
          forecastOnly: m.forecastOnly === true,
          features: slimFeatures(m.features)
        };
      })
    };
  }



  var MONITOR_POLICY = Object.freeze({ harmAlpha: 0.05, minEvents: 20, minClusters: 5, canaryTargetEvents: 100, championTargetEvents: 300, epochDays: 90, clusterMs: 86400000,
    method: "always-valid one-sided normal-mixture confidence sequence; day-clustered + lag-1 Newey-West variance" });
  function mixtureRho(targetN, alpha) { var l = 2 * Math.log(1 / alpha); return targetN / (l + Math.log(1 + l)); }
  function asObs(list) {
    return (list || []).map(function (x, i) { return x && typeof x === "object" ? { v: num(x.v), t: num(x.t) } : { v: num(x), t: null, i: i }; }).filter(function (o) { return o.v !== null; });
  }
  function clusteredSigma2(obs, clusterMs) {
    var n = obs.length;
    if (n < 2) return NaN;
    var m = 0; obs.forEach(function (o) { m += o.v; }); m /= n;
    var iid = 0; obs.forEach(function (o) { iid += (o.v - m) * (o.v - m); }); iid /= (n - 1);
    var cl = {}, order = [];
    obs.forEach(function (o, i) {
      var k = o.t !== null && o.t > 0 ? Math.floor(o.t / clusterMs) : "i" + (o.i != null ? o.i : i);
      if (!(k in cl)) { cl[k] = 0; order.push(k); }
      cl[k] += o.v - m;
    });
    order.sort(function (a, b) { return typeof a === "number" && typeof b === "number" ? a - b : String(a) < String(b) ? -1 : 1; });
    var G = order.length;
    if (G < 2) return iid;
    var cr = 0, lag = 0;
    for (var g = 0; g < G; g++) { var e = cl[order[g]]; cr += e * e; if (g > 0) lag += e * cl[order[g - 1]]; }
    var adj = G / (G - 1);
    cr = cr / n * adj;
    var nw = (cr / adj + lag / n) * adj;
    return Math.max(iid, cr, nw);
  }
  function harmSequence(list, opts) {
    opts = opts || {};
    var P = MONITOR_POLICY, alpha = opts.alpha || P.harmAlpha, obs = asObs(list), n = obs.length;
    var out = { n: n, alpha: round(alpha, 6), harm: false };
    if (!n) return out;
    var m = 0; obs.forEach(function (o) { m += o.v; }); m /= n;
    var days = {}; obs.forEach(function (o, i) { days[o.t !== null && o.t > 0 ? Math.floor(o.t / P.clusterMs) : "i" + i] = 1; });
    var G = Object.keys(days).length;
    out.mean = round(m, 5); out.clusters = G;
    if (n < P.minEvents || G < Math.min(P.minClusters, P.minEvents)) { out.reason = "collecting (" + n + " games, " + G + " days)"; return out; }
    var s2 = clusteredSigma2(obs, P.clusterMs), s = Math.sqrt(s2), rho = mixtureRho(opts.targetN || P.canaryTargetEvents, alpha);
    var radius = s > 0 ? s * Math.sqrt((n + rho) * (Math.log(1 + n / rho) + 2 * Math.log(1 / alpha))) / n : 0;
    var lower = m - radius;
    out.sigma = round(s, 5); out.radius = round(radius, 5); out.lower = round(lower, 5);
    out.harm = s > 0 ? lower > 0 : m > 0 && n >= P.minEvents;
    return out;
  }

  function canaryMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var P = CANARY_POLICY, minN = opts.minEvents || P.minEvents, practical = opts.practical == null ? 0 : opts.practical;
    var obs = asObs(perEventDiffs), d = obs.map(function (o) { return o.v; }), n = d.length;
    var bs = clusteredBootstrap(d, { seed: opts.seed || "canary" });
    var K = P.passLooks.length, aLook = ALPHA / K;
    var stateful = Array.isArray(opts.looksUsed), used = stateful ? opts.looksUsed.slice() : [];
    var base = { n: n, mean: round(bs.mean, 4), ci: [round(bs.lo, 4), round(bs.hi, 4)], need: minN, practical: practical };
    var h = harmSequence(obs, { targetN: P.harmTargetEvents || MONITOR_POLICY.canaryTargetEvents });
    base.harm = h;
    function passTest(sub, a) {
      var t = seqTest(sub);
      return { t: t, pass: t.mean < 0 && -t.mean >= practical && t.pBetter <= a };
    }
    function verdictPass(N, k, a, t, lookList) {
      return Object.assign(base, { verdict: "PASS", decidedAt: N, look: k, alpha: round(a, 6), pBetter: round(t.pBetter, 6), looksUsed: lookList,
        reason: "better than its control on " + N + " fresh games by " + round(-t.mean, 4) + " (p=" + round(t.pBetter, 5) + " <= alpha " + round(a, 5) + " at look " + k + " of " + K + ")" });
    }
    if (h.harm) return Object.assign(base, { verdict: "ROLLBACK", decidedAt: n, looksUsed: used, pWorse: null,
      reason: "worse than its control on " + n + " fresh games (mean " + round(h.mean, 4) + ", always-valid 95% lower bound " + h.lower + " > 0)" });
    var expired = n >= P.maxEvents || (opts.ageMs != null && opts.ageMs > P.maxDays * 86400000);
    if (!stateful) {
      for (var k0 = 0; k0 < K; k0++) {
        var N0 = P.passLooks[k0];
        if (N0 > n || N0 < minN) continue;
        used.push(N0);
        var r0 = passTest(d.slice(0, N0), aLook);
        if (r0.pass) return verdictPass(N0, k0 + 1, aLook, r0.t, used);
      }
    } else {
      var due = P.passLooks.filter(function (N) { return N <= n && N >= minN && used.indexOf(N) < 0; });
      if (expired) due = P.passLooks.filter(function (N) { return used.indexOf(N) < 0; });
      if (due.length && n >= minN) {
        var a = aLook * due.length;
        used = used.concat(due).sort(function (x, y) { return x - y; });
        var r1 = passTest(d, a);
        if (r1.pass) return verdictPass(n, used.length, a, r1.t, used);
        base.lastLook = { n: n, looks: due, alpha: round(a, 6), pBetter: round(r1.t.pBetter, 6) };
      }
    }
    base.looksUsed = used;
    if (expired) return Object.assign(base, { verdict: "EXPIRE", reason: "no proven improvement after " + n + " fresh games" + (opts.ageMs != null ? " and " + Math.floor(opts.ageMs / 86400000) + " days" : "") });
    return Object.assign(base, { verdict: n < minN ? "COLLECTING" : "WATCH" });
  }
  function seqTest(d) {
    var n = d.length, m = mean(d), s = sd(d), se = s > 0 ? s / Math.sqrt(n) : 0;
    return { n: n, mean: m, pBetter: se > 0 ? normCdf(m / se) : (m < 0 ? 0 : 1), pWorse: se > 0 ? 1 - normCdf(m / se) : (m > 0 ? 0 : 1) };
  }
  function championMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var P = MONITOR_POLICY, obs = asObs(perEventDiffs), n = obs.length, a = P.harmAlpha;
    var cum = harmSequence(obs, { alpha: a / 2, targetN: P.championTargetEvents });
    var out = { verdict: "HEALTHY", n: n, mean: n ? cum.mean : null, harm: cum, method: P.method };
    if (cum.harm) return Object.assign(out, { verdict: "ROLLBACK", decidedAt: n, reason: "worse than the setting it replaced on " + n + " fresh games (mean " + cum.mean + ", always-valid lower bound " + cum.lower + " > 0)" });
    var timed = obs.filter(function (o) { return o.t !== null && o.t > 0; });
    if (timed.length === n && n) {
      var t0 = isMs(opts.sinceMs) ? opts.sinceMs : timed[0].t, ep = {}, E_MS = P.epochDays * 86400000;
      timed.forEach(function (o) { var j = Math.max(0, Math.floor((o.t - t0) / E_MS)) + 1; (ep[j] || (ep[j] = [])).push(o); });
      var keys = Object.keys(ep).map(Number).sort(function (x, y) { return x - y; });
      out.epochs = [];
      for (var i = 0; i < keys.length; i++) {
        var j = keys[i], hs = harmSequence(ep[j], { alpha: (a / 2) * 6 / (Math.PI * Math.PI * j * j), targetN: P.canaryTargetEvents });
        out.epochs.push({ epoch: j, n: hs.n, mean: hs.mean, lower: hs.lower == null ? null : hs.lower, alpha: hs.alpha, harm: hs.harm });
        if (hs.harm) return Object.assign(out, { verdict: "ROLLBACK", decidedAt: n, epoch: j, reason: "worse than the setting it replaced in days " + ((j - 1) * P.epochDays) + "-" + (j * P.epochDays) + " of its reign (" + hs.n + " games, mean " + hs.mean + ", always-valid lower bound " + hs.lower + " > 0)" });
      }
    }
    return out;
  }


  /* Design: A proven setting goes to 20% of games first, then to all of them when it stays better, and is rolled back by
     itself when it does not. */
  var PROMOTION_POLICY = Object.freeze({ canaryShare: 0.2, canaryMinEvents: CANARY_POLICY.minEvents, canaryEntryMinEvents: TIERS.promotion, rollbackCooldownMs: 30 * 86400000, maxHistory: 100, maxArchive: 50 });
  var PROMOTION_AUTHORITY = "owner order 2026-12-14: proven settings may go live (CANARY then CHAMPION, automatic rollback); BB-LEARNER-REPAIR-V2 2026-12-21: champion history kept, improvement required";
  var REGISTRY_VERSION = 2;
  var KINDS = { projection: 1, threshold: 1, thrmult: 1, advanced: 1 };
  var EXPERIMENT_KIND = { projection_blend: "projection", edge_threshold: "threshold", edge_threshold_mult: "thrmult", advanced_blend: "advanced" };

  function hash32(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  function canaryArm(eventKey, share) {
    var s = share == null ? PROMOTION_POLICY.canaryShare : share;
    return (hash32("bb-canary|" + String(eventKey)) % 10000) < Math.round(s * 10000) ? "CANARY" : "CONTROL";
  }
  function rowReturn(r, t) {
    if (!(Math.abs(r.edge) >= t)) return 0;
    var o = sideOutcome(r);
    if (!o || o === "PUSH") return 0;
    return lineScore(o);
  }
  function scopeRows(rows, scope) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    return rows.filter(function (r) { return r.market === mk && (lg === "ALL" || r.league === lg); });
  }
  function perEventChrono(rows, fn) {
    var acc = {};
    rows.forEach(function (r) {
      var v = fn(r);
      if (!isFinite(v)) return;
      var a = acc[r.eventKey] || (acc[r.eventKey] = { s: 0, n: 0, t: r.eventMs });
      a.s += v; a.n++; a.t = Math.min(a.t, r.eventMs);
    });
    return Object.keys(acc).sort(function (x, y) { return acc[x].t - acc[y].t || (x < y ? -1 : 1); }).map(function (k) { return { v: acc[k].s / acc[k].n, t: acc[k].t }; });
  }
  function thresholdPopulation(rows, relative) {
    var out = [];
    rows.forEach(function (r) {
      if (!r.settled || !r.gateOk || !r.decisionOk || !thresholdEligible(r)) return;
      var d = decisionView(r);
      if (relative) {
        var ref = d.thrRef > 0 ? d.thrRef : d.baseThreshold > 0 ? d.baseThreshold : null;
        if (!(ref > 0) || d.edge === null) return;
        d = Object.assign({}, d, { edge: d.edge / ref });
      }
      if (sideOutcome(d) !== null) out.push(d);
    });
    return out;
  }
  function settingOf(kind, x) { return kind === "projection" ? { cfg: x && x.cfg ? x.cfg : null } : { value: x && x.value != null ? Number(x.value) : null }; }
  function settingId(kind, s) { return kind === "projection" ? (s && s.cfg ? cfgId(s.cfg) : "default") : "v" + (s && s.value != null ? Number(s.value) : "default"); }
  function settingFp(kind, scope, s) { return fingerprintOf(kind + "|" + scope + "|" + settingId(kind, s)); }
  function sameSetting(kind, a, b) { if (!a || !b) return false; return kind === "projection" ? !!(a.cfg && b.cfg && sameCfg(a.cfg, b.cfg)) : a.value != null && b.value != null && Number(a.value) === Number(b.value); }
  function defaultSetting(kind, e) { return kind === "projection" ? { cfg: LIVE_BASELINE } : kind === "advanced" ? { value: 0 } : kind === "thrmult" ? { value: 1 } : { value: e && e.defaultValue != null ? Number(e.defaultValue) : null }; }
  /* what plays when a scope has no champion of its own: the champion of all leagues, else the default */
  function withoutOwn(reg, e, what) { var i = incumbentOf(reg, e.kind, e.scope); return i.source === "pooled-champion" ? "champion v" + i.version + " of all leagues " + what : "default " + what; }
  function incumbentOf(reg, kind, scope) {
    var entries = reg && reg.entries || {}, e = entries[kind + ":" + scope];
    if (e && e.champion) return { source: "champion", scope: scope, version: e.champion.version, fingerprint: e.champion.fingerprint, setting: settingOf(kind, e.champion) };
    var parts = String(scope).split("|");
    if (parts[0] !== "ALL") {
      var a = entries[kind + ":ALL|" + parts[1]];
      if (a && a.champion) return { source: "pooled-champion", scope: "ALL|" + parts[1], version: a.champion.version, fingerprint: a.champion.fingerprint, setting: settingOf(kind, a.champion) };
    }
    return { source: "default", setting: defaultSetting(kind, e) };
  }
  function incumbentKey(kind, setting) { return kind === "projection" ? "cfg:" + cfgId(setting.cfg || LIVE_BASELINE) : (kind === "advanced" ? "w:" : "t:") + (setting.value == null ? "null" : Number(setting.value)); }

  function freshDiffs(rows, kind, scope, cand, ctrl, sinceMs) {
    var fresh = scopeRows(rows, scope).filter(function (r) { return r.eventMs > sinceMs && r.capturedAtMs > sinceMs && r.gateOk; });
    if (kind === "threshold" || kind === "thrmult") {
      var cv = Number(cand && cand.value), ov = ctrl && ctrl.value != null ? Number(ctrl.value) : NaN;
      if (!isFinite(cv) || !isFinite(ov)) return [];
      return perEventChrono(thresholdPopulation(fresh, kind === "thrmult"), function (r) { return -rowReturn(r, cv) + rowReturn(r, ov); });
    }
    if (kind === "advanced") {
      var nw = Number(cand && cand.value), ow = ctrl && ctrl.value != null ? Number(ctrl.value) : 0;
      return perEventChrono(fresh.filter(function (r) { return r.observed && r.actual !== null && r.advProjection !== null && r.advBase !== null; }), function (r) {
        var a = advReplay(r, nw), b = advReplay(r, ow);
        return isFinite(a) && isFinite(b) ? Math.abs(a - r.actual) - Math.abs(b - r.actual) : NaN;
      });
    }
    var cc = cand && cand.cfg, oc = ctrl && ctrl.cfg || LIVE_BASELINE;
    if (!cc) return [];
    return perEventChrono(fresh.filter(function (r) { return r.observed && r.replayable && windowOk(r, cc) && windowOk(r, oc); }), function (r) {
      var a = deltaReplay(r, cc), b = deltaReplay(r, oc);
      return isFinite(a) && isFinite(b) ? Math.abs(a - r.actual) - Math.abs(b - r.actual) : NaN;
    });
  }
  function scopeWho(scope) {
    var parts = String(scope).split("|");
    return parts[0] === "ALL" ? "every eligible league's " + parts[1] + " market" : parts[0] + " " + parts[1];
  }
  function promotionExplain(entry) {
    var ev = entry.evidence || {};
    if (entry.kind === "thrmult") return "Edge threshold: " + scopeWho(entry.scope) + " now uses " + entry.value + "x each league's own; validation gain " + (ev.gainPerEvent == null ? "?" : ev.gainPerEvent) + " score per game on unseen games, forward gain " + (ev.forwardGain == null ? "?" : ev.forwardGain) + ".";
    if (entry.kind === "threshold") return "Edge threshold for " + entry.scope + " changed to " + entry.value + " points: validation gain " + (ev.gainPerEvent == null ? "?" : ev.gainPerEvent) + " score per game on unseen games; held on the forward games.";
    if (entry.kind === "advanced") return "Advanced stats: " + scopeWho(entry.scope) + " projection now uses " + round(entry.value * 100, 0) + "% of the advanced-stats projection; error on unseen games lower by " + (ev.forwardDelta == null ? "an amount not measured yet, in" : round(-ev.forwardDelta, 3)) + " points per game (on the games after the choice).";
    var c = entry.cfg || {};
    return "Projection blend for " + entry.scope + " set to Last-" + c.window + ", offence weight " + c.wOff + ", H2H cap " + c.hCap + ", recency lambda " + (c.lam || 0) + (c.f === 2 ? ", distance from the league average counted " + 2 * c.g + " times" : "") + "." + (ev.past ? " On " + ev.past.n + " past games" + (ev.past.league ? " of the league" : "") + " it was " + Math.abs(ev.past.d) + " points a game nearer." : "");
  }

  function syncMirror(e) {
    var ch = e.challenger, cp = e.champion, isP = e.kind === "projection";
    delete e.cfg; delete e.value; delete e.championSinceMs; delete e.monitor;
    if (ch) {
      e.state = "CANARY"; e.sinceMs = ch.sinceMs; e.stateAtMs = ch.sinceMs;
      if (isP) e.cfg = ch.cfg; else e.value = ch.value;
      e.previous = cp ? (isP ? cp.cfg : cp.value) : (isP ? null : e.kind === "thrmult" ? 1 : e.kind === "advanced" ? null : (e.defaultValue != null ? e.defaultValue : null));
      e.explanation = ch.explanation; e.evidence = ch.evidence; e.monitor = ch.monitor || null;
    } else if (cp) {
      e.state = "CHAMPION"; e.sinceMs = cp.sinceMs; e.stateAtMs = cp.sinceMs; e.championSinceMs = cp.sinceMs;
      if (isP) e.cfg = cp.cfg; else e.value = cp.value;
      e.previous = cp.predecessor && cp.predecessor.setting ? (isP ? cp.predecessor.setting.cfg : cp.predecessor.setting.value) : null;
      e.explanation = cp.explanation; e.evidence = cp.evidence; e.monitor = e.championMonitor || null;
    } else {
      e.state = e.lastOutcome && e.lastOutcome !== "CHAMPION" ? e.lastOutcome : "DEFAULT";
      e.previous = null;
    }
    e.canaryShare = e.canaryShare || PROMOTION_POLICY.canaryShare;
    return e;
  }
  function newEntry(key, kind, scope) {
    return { key: key, kind: kind, scope: scope, v: REGISTRY_VERSION, champion: null, challenger: null, championHistory: [], rejected: [], history: [], nextVersion: 1, canaryShare: PROMOTION_POLICY.canaryShare, defaultValue: null, authority: PROMOTION_AUTHORITY };
  }

  function validateRegistry(reg) {
    var errors = [];
    if (!reg || typeof reg !== "object") return { ok: false, errors: ["not an object"] };
    if (reg.v !== 1 && reg.v !== 2) errors.push("unknown version " + reg.v);
    if (!reg.entries || typeof reg.entries !== "object" || Array.isArray(reg.entries)) errors.push("entries missing");
    else Object.keys(reg.entries).forEach(function (k) {
      var e = reg.entries[k];
      if (!e || typeof e !== "object") { errors.push(k + ": not an object"); return; }
      if (e.key !== k) errors.push(k + ": key mismatch");
      if (!KINDS[e.kind]) errors.push(k + ": unknown kind " + e.kind);
      if (typeof e.scope !== "string" || k !== e.kind + ":" + e.scope) errors.push(k + ": scope mismatch");
      if (reg.v === 2) {
        ["championHistory", "rejected", "history"].forEach(function (f) { if (!Array.isArray(e[f])) errors.push(k + ": " + f + " not a list"); });
        [e.champion, e.challenger].forEach(function (s, i) {
          if (s == null) return;
          if (!(s.version > 0) || typeof s.fingerprint !== "string") errors.push(k + ": " + (i ? "challenger" : "champion") + " without version/fingerprint");
          /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
          if (e.kind === "projection" ? !(s.cfg && typeof s.cfg === "object" && !Array.isArray(s.cfg)) : !fin(s.value)) errors.push(k + ": " + (i ? "challenger" : "champion") + " without a setting");
        });
      }
    });
    if (reg.tests != null && (typeof reg.tests !== "object" || Array.isArray(reg.tests))) errors.push("tests ledger malformed");
    return { ok: errors.length === 0, errors: errors };
  }

  function migrateRegistry(prev, nowMs) {
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!prev || typeof prev !== "object" || !prev.entries || typeof prev.entries !== "object" || Array.isArray(prev.entries) || prev.v !== 1 && prev.v !== REGISTRY_VERSION) return { v: REGISTRY_VERSION, entries: {}, tests: {} };
    var reg = JSON.parse(JSON.stringify(prev));
    reg.tests = reg.tests && typeof reg.tests === "object" ? reg.tests : {};
    if (reg.v === REGISTRY_VERSION) return reg;
    Object.keys(reg.entries).sort().forEach(function (k) {
      var e = reg.entries[k];
      if (!e || typeof e !== "object" || e.v === REGISTRY_VERSION) return;
      var kind = e.kind, n = newEntry(k, kind, e.scope);
      n.history = Array.isArray(e.history) ? e.history.slice() : [];
      n.canaryShare = e.canaryShare || PROMOTION_POLICY.canaryShare;
      n.migratedFromV1 = { atMs: nowMs || null, state: e.state };
      var isP = kind === "projection";
      var cur = isP ? { cfg: e.cfg } : { value: e.value };
      var prv = e.previous == null ? null : isP ? { cfg: e.previous } : { value: e.previous };
      var hadChampion = n.history.some(function (h) { return h && h.to === "CHAMPION"; });
      var prevIsChampion = !!prv && (isP || kind === "advanced" || hadChampion);
      function rec(s, version, sinceMs, extra) { return Object.assign({ version: version, fingerprint: settingFp(kind, e.scope, s), sinceMs: sinceMs || null }, isP ? { cfg: s.cfg } : { value: Number(s.value) }, extra || {}); }
      if (e.state === "CANARY") {
        if (prevIsChampion) n.champion = rec(prv, n.nextVersion++, e.championSinceMs || null, { migrated: true, explanation: "champion carried over from the v1 registry" });
        else if (prv && kind === "threshold") n.defaultValue = Number(prv.value);
        n.challenger = rec(cur, n.nextVersion++, e.sinceMs, { evidence: e.evidence || null, explanation: e.explanation || "", monitor: e.monitor || null, validatedUnder: "bb-evidence-v1.0.0", migrated: true, control: n.champion ? { version: n.champion.version, fingerprint: n.champion.fingerprint } : "default" });
      } else if (e.state === "CHAMPION") {
        if (prv && kind === "threshold" && !hadChampion) n.defaultValue = Number(prv.value);
        n.champion = rec(cur, n.nextVersion++, e.championSinceMs || e.sinceMs, { evidence: e.evidence || null, explanation: e.explanation || "", migrated: true });
      } else if (cur.cfg || cur.value != null) {
        var last = n.history.slice(-1)[0];
        n.rejected.push(Object.assign({ version: n.nextVersion++, fingerprint: settingFp(kind, e.scope, cur), atMs: e.stateAtMs || null, outcome: e.state, reason: last && last.why || "", migrated: true }, isP ? { cfg: cur.cfg } : { value: Number(cur.value) }));
        n.lastOutcome = e.state;
      }
      reg.entries[k] = syncMirror(n);
    });
    reg.v = REGISTRY_VERSION;
    reg.migratedFrom = 1;
    return reg;
  }

  /* Design: No formula setting goes live without its result on past seasons. The backtest (tools/backtest-job.mjs) keeps for every setting how much
     nearer (minus) or further off it was than the live formula, over all past games and in each league. A league with 200 past games or more is judged
     by its own games; that a setting is nearer beyond chance may be proven there or over all games. It must also beat the setting it would replace.
     Without a result for the formula now live nothing new starts. Thresholds and the share of advanced stats have no past seasons to stand on (no old
     lines or box scores are kept) and keep their own tests. */
  var PAST_POLICY = Object.freeze({ minGames: 1000, minLeagueGames: 200, z: 1.645 });
  function pastVerdict(past, scope, candidateId, currentId) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    if (!past || !Array.isArray(past.settings) || !past.all) return { ok: false, wait: true, why: "the past seasons could not be read" };
    if (past.formula !== FORMULA_ID) return { ok: false, wait: true, why: "the past seasons have not been played again with formula " + FORMULA_ID + " yet" };
    var i = past.settings.indexOf(candidateId), j = past.settings.indexOf(currentId);
    if (i < 0 || j < 0) return { ok: false, wait: true, why: "the past seasons have not been played again with this setting yet" };
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    function at(t, k) { return t && fin(t.n) && t.n > 0 && Array.isArray(t.d) && Array.isArray(t.se) && fin(t.d[k]) && fin(t.se[k]) && t.se[k] >= 0 ? { n: Array.isArray(t.k) ? fin(t.k[k]) ? t.k[k] : 0 : t.n, d: t.d[k], se: t.se[k] } : null; }
    function proven(x, min) { return !!x && x.n >= min && x.d + PAST_POLICY.z * x.se < 0; }
    var own = lg !== "ALL" && past.per && past.per[lg] ? past.per[lg][mk] : null;
    if (!(own && own.n >= PAST_POLICY.minLeagueGames)) own = null;
    var a = at(past.all[mk], i), o = at(own, i), x = o || a, now = at(o ? own : past.all[mk], j);
    if (!x || !now) return { ok: false, wait: false, why: "no past game can judge this market" };
    var out = { ok: false, wait: false, n: x.n, d: x.d, se: x.se, league: !!o }, told = "on " + x.n + " past games" + (o ? " of its own league" : "") + " it was " + Math.abs(x.d) + " points a game " + (x.d < 0 ? "nearer" : "further off") + " than the live formula";
    if (!(x.d < 0) || !(proven(o, PAST_POLICY.minLeagueGames) || proven(a, PAST_POLICY.minGames))) out.why = told + (x.d < 0 ? ", which can be chance" : "");
    else if (!(x.d < now.d)) out.why = told + ", the setting it would replace " + Math.abs(now.d);
    else { out.ok = true; out.why = told; }
    return out;
  }
  function pastSummary(past) {
    if (!past || !past.summary) return null;
    return { formula: past.formula, current: past.formula === FORMULA_ID, atMs: past.at, fromMs: past.from, toMs: past.to, laterFromMs: past.laterFrom, games: past.games, leagues: past.leagues, markets: past.summary };
  }

  function advancePromotions(prev, experiments, rows, opts) {
    opts = opts || {};
    var now = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var reg = migrateRegistry(prev && prev.entries ? prev : null, now);
    reg.policy = PROMOTION_POLICY; reg.canaryPolicy = CANARY_POLICY; reg.monitorPolicy = MONITOR_POLICY; reg.minPractical = MIN_PRACTICAL; reg.authority = PROMOTION_AUTHORITY; reg.engine = VERSION;
    if (opts.tests) reg.tests = opts.tests;
    var changes = [];
    function log(entry, from, to, why, extra) {
      entry.history = (entry.history || []).concat([Object.assign({ atMs: now, from: from, to: to, why: why }, extra || {})]).slice(-PROMOTION_POLICY.maxHistory);
      changes.push(Object.assign({ key: entry.key, scope: entry.scope, kind: entry.kind, from: from, to: to, why: why }, extra || {}));
    }
    function archive(list, item) { return (list || []).concat([item]).slice(-PROMOTION_POLICY.maxArchive); }
    function summary(s, kind) { return s ? Object.assign({ version: s.version, fingerprint: s.fingerprint }, kind === "projection" ? { cfg: s.cfg } : { value: s.value }) : null; }
    Object.keys(reg.entries).sort().forEach(function (key) {
      var e = reg.entries[key];
      if (!e || !KINDS[e.kind]) return;
      if (e.challenger) {
        var ch = e.challenger, inc = incumbentOf(reg, e.kind, e.scope);
        var used0 = Array.isArray(ch.passLooksUsed) ? ch.passLooksUsed : [];
        var cm = canaryMonitor(freshDiffs(rows, e.kind, e.scope, ch, inc.setting, ch.sinceMs || 0), { practical: MIN_PRACTICAL[e.kind], ageMs: now - (ch.sinceMs || now), seed: key + "|canary|" + ch.version, looksUsed: used0 });
        var pv = cm.verdict === "PASS" && e.kind === "projection" ? pastVerdict(opts.past, e.scope, cfgId(ch.cfg), cfgId(inc.setting.cfg || LIVE_BASELINE)) : null;
        if (pv && pv.wait) { ch.monitor = Object.assign({}, cm, { verdict: "WAIT", looksUsed: used0, reason: cm.reason + "; it waits, because " + pv.why }); ch.passLooksUsed = used0; syncMirror(e); return; }
        if (pv && !pv.ok) Object.assign(cm, { verdict: "EXPIRE", reason: cm.reason + ", but not on the past seasons: " + pv.why });
        ch.monitor = cm;
        ch.passLooksUsed = cm.looksUsed || used0;
        if (cm.verdict === "PASS") {
          var old = e.champion;
          if (old) e.championHistory = archive(e.championHistory, Object.assign({}, old, { toMs: now, ended: "REPLACED", replacedBy: ch.version }));
          e.champion = Object.assign(summary(ch, e.kind), { sinceMs: now, canarySinceMs: ch.sinceMs, evidence: pv ? Object.assign({}, ch.evidence, { past: { n: pv.n, d: pv.d, se: pv.se, league: pv.league } }) : ch.evidence, explanation: ch.explanation, canaryResult: cm, experimentId: ch.experimentId || null,
            predecessor: old ? Object.assign(summary(old, e.kind), { setting: settingOf(e.kind, old) }) : { version: null, fingerprint: null, setting: inc.setting, source: inc.source } });
          e.challenger = null; e.lastOutcome = "CHAMPION"; delete e.championMonitor;
          log(e, "CANARY", "CHAMPION", "v" + e.champion.version + " " + cm.reason + (old ? "; previous champion v" + old.version + " archived" : ""), { version: e.champion.version });
        } else if (cm.verdict === "ROLLBACK" || cm.verdict === "EXPIRE") {
          var outcome = cm.verdict === "ROLLBACK" ? "ROLLED_BACK" : "EXPIRED";
          e.rejected = archive(e.rejected, Object.assign(summary(ch, e.kind), { sinceMs: ch.sinceMs, atMs: now, outcome: outcome, reason: cm.reason, monitor: cm, experimentId: ch.experimentId || null }));
          e.challenger = null; e.lastOutcome = outcome;
          log(e, "CANARY", outcome, "challenger v" + ch.version + ": " + cm.reason + (e.champion ? "; champion v" + e.champion.version + " stays live" : "; " + withoutOwn(reg, e, "stays live")), { version: ch.version });
        }
      } else if (e.champion) {
        var cp = e.champion, pred = cp.predecessor && cp.predecessor.setting ? cp.predecessor.setting : defaultSetting(e.kind, e);
        var mon = championMonitor(freshDiffs(rows, e.kind, e.scope, cp, pred, cp.sinceMs || 0), { sinceMs: cp.sinceMs || null });
        e.championMonitor = mon;
        if (mon.verdict === "ROLLBACK") {
          e.championHistory = archive(e.championHistory, Object.assign({}, cp, { toMs: now, ended: "ROLLED_BACK", reason: mon.reason }));
          e.rejected = archive(e.rejected, Object.assign(summary(cp, e.kind), { sinceMs: cp.sinceMs, atMs: now, outcome: "ROLLED_BACK", reason: mon.reason, monitor: mon }));
          var pv = cp.predecessor && cp.predecessor.version, restore = null;
          if (pv) for (var i = e.championHistory.length - 1; i >= 0 && !restore; i--) if (e.championHistory[i].version === pv && e.championHistory[i].fingerprint === cp.predecessor.fingerprint) restore = e.championHistory[i];
          if (restore) {
            e.champion = Object.assign(summary(restore, e.kind), { sinceMs: now, restoredAtMs: now, restoredAfter: cp.version, evidence: restore.evidence || null, explanation: restore.explanation || "", predecessor: restore.predecessor || null });
          } else e.champion = null;
          e.lastOutcome = "ROLLED_BACK"; delete e.championMonitor;
          log(e, "CHAMPION", restore ? "CHAMPION" : "DEFAULT", "champion v" + cp.version + " rolled back (" + mon.reason + "); " + (restore ? "previous champion v" + restore.version + " restored exactly" : withoutOwn(reg, e, "is live again")), { rolledBack: cp.version, restored: restore ? restore.version : null });
        }
      }
      syncMirror(e);
    });
    (experiments || []).forEach(function (ex) {
      if (!ex || ex.status !== PROMOTION.VALIDATED) return;
      var kind = EXPERIMENT_KIND[ex.experiment];
      if (!kind) return;
      if (!(ex.events >= PROMOTION_POLICY.canaryEntryMinEvents)) { ex.promotionNote = "VALIDATED; a live canary needs >= " + PROMOTION_POLICY.canaryEntryMinEvents + " gate-verified events (has " + ex.events + ")"; return; }
      var key = kind + ":" + ex.scope;
      var e = reg.entries[key] || newEntry(key, kind, ex.scope);
      var cand = kind === "projection" ? { cfg: ex.candidateCfg } : { value: kind === "advanced" ? ex.chosenW : ex.chosenThreshold };
      /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      if (kind === "projection" ? !cand.cfg : !fin(cand.value)) return;
      if (e.challenger) { ex.promotionNote = "a canary (v" + e.challenger.version + ") is already running in this scope"; return; }
      if (e.champion && sameSetting(kind, e.champion, cand)) { ex.promotionNote = "the candidate is the current champion"; return; }
      var inc = incumbentOf(reg, kind, ex.scope);
      if (kind === "threshold" && inc.source === "default") inc = { source: "default", setting: { value: num(ex.currentThreshold) } };
      if (sameSetting(kind, inc.setting, cand)) { ex.promotionNote = "the candidate equals the live setting"; return; }
      if (ex.incumbentFingerprint !== fingerprintOf(incumbentKey(kind, inc.setting))) { ex.promotionNote = "the live setting changed since this experiment; it is re-run against the new incumbent"; return; }
      var fp = settingFp(kind, ex.scope, cand);
      var cool = (e.rejected || []).filter(function (r) { return r.fingerprint === fp && now - (r.atMs || 0) < PROMOTION_POLICY.rollbackCooldownMs; })[0];
      if (cool) { ex.promotionNote = "this exact setting was " + cool.outcome + " less than 30 days ago"; return; }
      var pv = kind === "projection" ? pastVerdict(opts.past, ex.scope, cfgId(cand.cfg), cfgId(inc.setting.cfg || LIVE_BASELINE)) : null;
      if (pv && !pv.ok) { ex.promotionNote = (pv.wait ? "waits, because " : "not on trial: ") + pv.why; return; }
      if (kind === "threshold" && !e.champion && inc.source === "default") e.defaultValue = num(ex.currentThreshold);
      var isThr = kind === "threshold" || kind === "thrmult", best = (ex.validation && ex.validation.filter ? ex.validation.filter(function (x) { return x.id === ex.candidate; })[0] : null) || {};
      var evidence = isThr
        ? { events: ex.events, validationN: ex.validation && ex.validation.n, validationHitRate: ex.validation && ex.validation.hitRate, gainPerEvent: ex.validation && ex.validation.gainPerEvent, gainCI: ex.validation && ex.validation.gainCI, p: ex.test && ex.test.p, pRunHolm: ex.test && ex.test.pRunHolm, look: ex.test && ex.test.look, forwardN: ex.forward && ex.forward.n, forwardHitRate: ex.forward && ex.forward.hitRate, forwardGain: ex.forward && ex.forward.gainPerEvent }
        : { events: ex.events, valN: best.valN, valDelta: best.valDelta, valCI: best.valCI, pHolm: best.pHolm, pRunHolm: ex.test && ex.test.pRunHolm, look: ex.test && ex.test.look, forwardN: ex.forward && ex.forward.n, forwardDelta: ex.forward && ex.forward.delta, gain: ex.forward && ex.forward.delta != null ? -ex.forward.delta : null, gainBasis: "forward games, not used for the choice; valDelta is the number it was chosen by" };
      if (pv) evidence.past = { n: pv.n, d: pv.d, se: pv.se, league: pv.league };
      /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      var version = [e.champion].concat(e.championHistory || [], e.rejected || []).reduce(function (n, x) { return Math.max(n, (Number(x && x.version) || 0) + 1); }, e.nextVersion || 1);
      e.nextVersion = version + 1;
      var prevVal = inc.setting ? (kind === "projection" ? inc.setting.cfg : inc.setting.value) : null;
      e.challenger = Object.assign({ version: version, fingerprint: fp, sinceMs: now, experimentId: ex.experimentId || null, hypothesisId: ex.hypothesisId || null, dataFingerprint: ex.dataFingerprint || null, evidence: evidence, validatedUnder: VERSION,
        control: inc.source === "default" ? "default" : { source: inc.source, version: inc.version, fingerprint: inc.fingerprint } }, kind === "projection" ? { cfg: cand.cfg } : { value: Number(cand.value) });
      e.challenger.explanation = promotionExplain({ kind: kind, scope: ex.scope, cfg: cand.cfg, value: cand.value, previous: kind === "projection" ? null : prevVal, evidence: evidence });
      var from = e.champion ? "CHAMPION" : (reg.entries[key] ? e.state || "DEFAULT" : "VALIDATED");
      reg.entries[key] = e;
      syncMirror(e);
      log(e, from, "CANARY", "v" + version + ": " + e.challenger.explanation, { version: version });
    });
    reg.updatedAtMs = now;
    return { registry: reg, changes: changes };
  }

  function legacyLive(e, k, eventKey) {
    if (!e || (e.state !== "CANARY" && e.state !== "CHAMPION")) return null;
    if (e.state === "CHAMPION") return { entry: e, arm: "CHAMPION", cfg: e.cfg, value: e.value };
    var arm = canaryArm(eventKey, e.canaryShare);
    if (arm === "CANARY") return { entry: e, arm: "CANARY", cfg: e.cfg, value: e.value };
    return e.previous != null ? { entry: e, arm: "CONTROL", cfg: k === "projection" ? e.previous : null, value: k === "threshold" || k === "thrmult" || k === "advanced" ? e.previous : null } : (k === "advanced" ? { entry: e, arm: "CONTROL", cfg: null, value: 0 } : null);
  }
  function livePromotionFor(registry, league, market, eventKey, kind) {
    if (!registry || !registry.entries) return null;
    var k = kind || "projection";
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    var le = registry.entries[k + ":" + league + "|" + market], ae = registry.entries[k + ":ALL|" + market];
    if (registry.v !== REGISTRY_VERSION) return legacyLive(le, k, eventKey) || legacyLive(ae, k, eventKey);
    function live(x) { return x && (x.challenger || x.champion) ? x : null; }
    var e = live(le) || live(ae);
    if (!e) return null;
    function pack(arm, s) { return { entry: e, arm: arm, cfg: s.cfg || null, value: s.value != null ? Number(s.value) : null, version: s.version || null, fingerprint: s.fingerprint || null }; }
    if (e.challenger) {
      if (canaryArm(eventKey, e.canaryShare) === "CANARY") return pack("CANARY", e.challenger);
      var inc = e.champion || (e === le && ae && ae.champion ? ae.champion : null);
      if (inc) return pack("CONTROL", inc);
      if (k === "advanced") return { entry: e, arm: "CONTROL", cfg: null, value: 0, version: null, fingerprint: null };
      if (k === "thrmult") return { entry: e, arm: "CONTROL", cfg: null, value: 1, version: null, fingerprint: null };
      if (k === "threshold" && e.defaultValue != null) return { entry: e, arm: "CONTROL", cfg: null, value: Number(e.defaultValue), version: null, fingerprint: null };
      return null;
    }
    return pack("CHAMPION", e.champion);
  }

  function controlRepeatedTesting(experiments, prevTests, nowMs) {
    var tests = prevTests && typeof prevTests === "object" ? JSON.parse(JSON.stringify(prevTests)) : {};
    var tested = experiments.filter(function (e) { return e && e.test && isFinite(e.test.p); });
    var adj = holm(tested.map(function (e) { return e.test.p; }));
    tested.forEach(function (e, i) {
      var hk = e.hypothesisId, t = tests[hk] || { looks: 0, lastEvents: 0, history: [] };
      var newLook = !(t.looks > 0) || e.events >= t.lastEvents * (1 + LOOK_POLICY.minNewShare) || e.events - t.lastEvents >= LOOK_POLICY.minNewEvents;
      var k = newLook ? (t.looks || 0) + 1 : t.looks, a = spendAlpha(k);
      e.test.pRunHolm = round(adj[i], 6); e.test.runFamily = tested.length; e.test.look = k; e.test.alpha = round(a, 6); e.test.newLook = newLook;
      if (e.status === PROMOTION.VALIDATED) {
        if (!newLook) { e.status = PROMOTION.PROMISING; e.reasons.push("no new confirmatory look yet: last tested at " + t.lastEvents + " verified events; the next look needs 20% or " + LOOK_POLICY.minNewEvents + " more"); }
        else if (adj[i] > a) { e.status = PROMOTION.PROMISING; e.reasons.push("not significant after correcting for the " + tested.length + " tests in this run (Holm p=" + round(adj[i], 5) + ") and for repeated looks (look " + k + " may spend alpha " + round(a, 5) + ")"); }
      }
      if (newLook) {
        t.looks = k; t.lastEvents = e.events; t.lastLookMs = nowMs;
        t.history = (t.history || []).concat([{ atMs: nowMs, events: e.events, p: round(e.test.p, 6), pRunHolm: round(adj[i], 6), alpha: round(a, 6), status: e.status }]).slice(-12);
      }
      if (e.cutoff && e.events >= TIERS.validation && (!t.split || e.events >= 2 * t.split.events)) t.split = { frozenAt: nowMs, events: e.events, trainEndMs: e.cutoff.trainEndMs, validationEndMs: e.cutoff.validationEndMs };
      tests[hk] = t;
    });
    var keys = Object.keys(tests);
    if (keys.length > 3000) keys.sort(function (x, y) { return (tests[x].lastLookMs || 0) - (tests[y].lastLookMs || 0); }).slice(0, keys.length - 3000).forEach(function (x) { delete tests[x]; });
    return tests;
  }


  /* Design: The honest chance starts at 50% on the bookmaker's main line, because that line is right on average, and adds only
     the share of the engine's edge that finished games proved: the trust. The trust starts at zero, is learnt per market
     and then per league, and every game is judged with what was known before its own day. */
  var HONEST_VERSION = "BB-HONEST-V1";
  /* Design: how far results fall from the main line, in points. The start values are the bookmaker's own, read from the
     chance it gives every line of its ladder on 21 Dec 2026; the highest and the lowest quarter are worked out from the
     single quarters. Finished games move them. */
  var HONEST_SPREAD = Object.freeze({ ft: 16.5, h1: 10.5, h2: 12.1, q1: 7.2, q2: 7.4, q3: 7.4, q4: 7.9, team_a: 10.1, team_b: 10.1, h1_team_a: 7.1, h1_team_b: 7.1, q1_team_a: 4.8, q1_team_b: 4.8, hq: 5.4, lq: 5.4, handicap: 11.7 });
  var HONEST_POLICY = Object.freeze({ trustStart: 0, trustStartSd: 0.25, marketSd: 0.1, leagueSd: 0.1, spreadPriorGames: 300, clip: 2.5, edgeCap: 0, lean: 1, leanPriorGames: 100, halfLifeDays: 90, minLeagueGames: 10, passGames: 300, passGap: 0.02 });
  var HONEST_TYPES = { PLAY: 1, THRESHOLD: 1, AUTO_PAUSE: 1, GRADE: 1, MARGIN: 1, FORM_H2H: 1, OTHER: 1 };
  function honestSide(side, edge) { return side === "OVER" || side === "TEAM_A" ? 1 : side === "UNDER" || side === "TEAM_B" ? -1 : edge > 0 ? 1 : edge < 0 ? -1 : 0; }
  function honestRow(r) {
    if (!(HONEST_SPREAD[r.market] > 0) || r.line === null || r.edge === null || !r.gateOk || !r.decisionOk || !isMs(r.capturedAtMs)) return null;
    var margin = r.market === "handicap", main = r.buffer ? r.buffer.mainLine : r.line, edge = r.buffer ? r.buffer.mainEdge : r.edge, type = decisionType(r), side = honestSide(r.side, edge);
    if (!side) return null;
    var miss = r.actual === null ? null : margin ? r.actual + main : r.actual - main, off = r.actual === null ? null : side * (margin ? r.actual + r.line : r.actual - r.line);
    return { key: r.key, game: r.eventKey, league: r.league, market: r.market, type: type, play: type === "PLAY", from: r.capturedAtMs, known: r.eventMs + COMPLETION_BOUND_MS, at: r.eventMs,
      main: main, line: r.line, edge: edge, side: side, miss: miss, wonMain: miss === null || Math.abs(miss) < 1e-9 ? null : side * miss > 0 ? 1 : 0, won: off === null || Math.abs(off) < 1e-9 ? null : off > 0 ? 1 : 0, old: r.oldChance !== null && r.oldChance !== undefined ? r.oldChance : r.winProbability, oldNoPush: r.oldChance !== null && r.oldChance !== undefined };
  }
  function honestRows(rows) { return rows.map(honestRow).filter(function (q) { return q && HONEST_TYPES[q.type] === 1; }); }
  function honestShape(edge, sd0, cap) { return cap > 0 ? clamp(edge, -cap * sd0, cap * sd0) : edge; }
  function honestTrust(par, league, market) { var t = par.trust, v = t[market + "|" + league]; return v != null ? v : t[market] != null ? t[market] : t["*"] || 0; }
  /* The chance of one pick: q = { league, market, side: 1 for over or Team A and -1 for under or Team B, main, line, edge }.
     A line moved to the safe side keeps the main line as its start and adds the points moved. Beside it: "fair", the
     bookmaker's own chance of the same line, and "main", the honest chance on the main line. */
  function honestChance(par, q) {
    var sd1 = par && par.spread && par.spread[q.market], side = q.side > 0 ? 1 : q.side < 0 ? -1 : 0;
    /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    if (!(sd1 > 0) || !side || !par.trust || typeof par.trust !== "object" || !fin(honestTrust(par, q.league, q.market)) || ![q.main, q.line, q.edge].every(function (v) { return typeof v === "number" && isFinite(v); })) return null;
    var room = side * (q.market === "handicap" ? q.line - q.main : q.main - q.line), t = honestTrust(par, q.league, q.market);
    var add = side * t * honestShape(q.edge - (par.lean && par.lean[q.market] || 0), HONEST_SPREAD[q.market], par.cap);
    var c = honestAt(room + add, sd1, q.line);
    return { win: c.win, push: c.push, loss: c.loss, chance: c.chance, trust: t, fair: honestAt(room, sd1, q.line).chance, main: honestAt(add, sd1, q.main).chance };
  }
  /* Winner & Total is two picks in one: the winner's chance starts from the bookmaker's handicap, the total's from its
     line, and the two are multiplied. q = { league, over: 1 or -1, line, edge, teamA: 1 or -1, hcpLine, hcpEdge }. */
  function honestPair(par, q) {
    var t = honestChance(par, { league: q.league, market: "ft", side: q.over, main: q.line, line: q.line, edge: q.edge }), w = honestChance(par, { league: q.league, market: "handicap", side: q.teamA, main: q.hcpLine, line: 0, edge: q.hcpEdge });
    if (!t || !w) return null;
    var win = w.chance * t.win, push = w.chance * t.push;
    return { win: win, push: push, loss: 1 - win - push, chance: win / (1 - push), winner: w.chance, total: t.chance };
  }
  function honestAt(mu, sd1, line) {
    var whole = Math.abs(line - Math.round(line)) < 1e-9, win = whole ? 1 - normCdf((0.5 - mu) / sd1) : normCdf(mu / sd1), loss = whole ? normCdf((-0.5 - mu) / sd1) : 1 - win;
    return { win: win, push: Math.max(0, 1 - win - loss), loss: loss, chance: win / (win + loss) };
  }
  function honestSums() { return { m: {}, l: {}, g: {}, lean: {}, miss: {} }; }
  function honestAdd(o, k, w, x, y) { var s = o[k] || (o[k] = [0, 0, 0, 0, 0]); s[0] += w; s[1] += w * x; s[2] += w * y; s[3] += w * x * x; s[4] += w * x * y; }
  function honestFade(o, f) { Object.keys(o).forEach(function (k) { for (var i = 0; i < o[k].length; i++) o[k][i] *= f; }); }
  /* share of the edge that came true: the slope, with the engine's usual lean in that market taken out */
  function honestSlope(s, lean) { if (!s || !(s[0] > 0)) return { p: 0, b: 0 }; return lean ? { p: Math.max(0, s[3] - s[1] * s[1] / s[0]), b: s[4] - s[1] * s[2] / s[0] } : { p: s[3], b: s[4] }; }
  function honestSolve(S, P) {
    var trust = {}, lean = {}, spread = {}, seen = {}, whole = { p: 0, b: 0 }, part = {}, prior0 = 1 / (P.trustStartSd * P.trustStartSd);
    Object.keys(HONEST_SPREAD).forEach(function (mk) {
      var g = honestSlope(S.g[mk], P.lean); part[mk] = g; whole.p += g.p; whole.b += g.b;
      var e = S.lean[mk]; lean[mk] = P.lean && e && e[0] > 0 ? e[1] / (e[0] + P.leanPriorGames) : 0;
      var d = S.miss[mk], n = d ? d[0] : 0;
      spread[mk] = HONEST_SPREAD[mk] * (n > 0 ? Math.exp(n * Math.log(honestWidth(d[1] / n)) / (n + P.spreadPriorGames)) : 1);
    });
    trust["*"] = (whole.b + P.trustStart * prior0) / (whole.p + prior0);
    var byMarket = {};
    Object.keys(S.l).forEach(function (k) { var mk = k.split("|")[0]; (byMarket[mk] || (byMarket[mk] = [])).push(k); });
    Object.keys(HONEST_SPREAD).forEach(function (mk) {
      var p0 = whole.p - part[mk].p + prior0, t0 = (whole.b - part[mk].b + P.trustStart * prior0) / p0, pm = 1 / (1 / p0 + P.marketSd * P.marketSd), own = honestSlope(S.m[mk], P.lean);
      trust[mk] = (own.b + t0 * pm) / (own.p + pm);
      seen[mk] = S.m[mk] ? S.m[mk][0] : 0;
      if (!(P.leagueSd > 0)) return;
      (byMarket[mk] || []).forEach(function (k) {
        var s = S.l[k]; if (!(s[0] >= P.minLeagueGames)) return;
        var lg = honestSlope(s, P.lean), pl = 1 / (P.leagueSd * P.leagueSd), t = (lg.b + trust[mk] * pl) / (lg.p + pl);
        if (Math.abs(t - trust[mk]) >= 0.005) trust[k] = t;
      });
    });
    return { v: HONEST_VERSION, trust: trust, lean: lean, spread: spread, cap: P.edgeCap || 0, seen: seen };
  }
  /* The spread is read from the middle of the results: a miss counts at most HONEST_CUT start spreads, so overtime and one
     wrong score cannot stretch it. This gives back the width whose capped average square equals the one seen. */
  var HONEST_CUT = 1.5;
  function honestWidth(avg) {
    var lo = 0.4, hi = 2.5, c = HONEST_CUT;
    for (var i = 0; i < 40; i++) {
      var w = (lo + hi) / 2, k = c / w, inside = 2 * normCdf(k) - 1, v = w * w * (inside - 2 * k * Math.exp(-k * k / 2) / Math.sqrt(2 * Math.PI)) + c * c * (1 - inside);
      if (v < avg) lo = w; else hi = w;
    }
    return (lo + hi) / 2;
  }
  /* Goes through the days in order: learn from every game finished before the day began, then judge the picks saved that day. */
  function honestWalk(list, opts) {
    opts = opts || {};
    var P = Object.assign({}, HONEST_POLICY, opts.policy || {}), DAY_MS = 86400000, now = isMs(opts.nowMs) ? opts.nowMs : Infinity, S = honestSums(), out = [];
    var perGame = {}, done = list.filter(function (q) { return q.miss !== null && q.known <= now; });
    done.forEach(function (q) { perGame[q.game] = (perGame[q.game] || 0) + 1; });
    done.sort(function (a, b) { return a.known - b.known || (a.key < b.key ? -1 : 1); });
    var saved = list.slice().sort(function (a, b) { return a.from - b.from || (a.key < b.key ? -1 : 1); }), i = 0, j = 0, last = null;
    function learnUntil(ms) {
      var day = Math.floor(ms / DAY_MS);
      if (last !== null && day > last && P.halfLifeDays > 0) { var f = Math.pow(0.5, (day - last) / P.halfLifeDays); [S.m, S.l, S.g, S.lean, S.miss].forEach(function (o) { honestFade(o, f); }); }
      last = last === null ? day : Math.max(last, day);
      for (; i < done.length && done[i].known <= ms; i++) {
        var q = done[i], sd0 = HONEST_SPREAD[q.market], x = honestShape(q.edge, sd0, P.edgeCap) / sd0, y = clamp(q.miss / sd0, -P.clip, P.clip);
        honestAdd(S.m, q.market, 1, x, y); honestAdd(S.l, q.market + "|" + q.league, 1, x, y); honestAdd(S.g, q.market, 1 / perGame[q.game], x, y);
        var c = Math.min(HONEST_CUT, Math.abs(q.miss / sd0)), z0 = S.miss[q.market] || (S.miss[q.market] = [0, 0]); z0[0]++; z0[1] += c * c;
      }
      for (; j < saved.length && saved[j].from <= ms; j++) { var z = S.lean[saved[j].market] || (S.lean[saved[j].market] = [0, 0]); z[0]++; z[1] += saved[j].edge; }
      return honestSolve(S, P);
    }
    for (var k = 0; k < saved.length;) {
      var d = Math.floor(saved[k].from / DAY_MS), par = null;
      for (; k < saved.length && Math.floor(saved[k].from / DAY_MS) === d; k++) {
        var q1 = saved[k]; if (q1.won === null || q1.known > now) continue;
        par = par || learnUntil(d * DAY_MS);
        var c = honestChance(par, q1); if (c) out.push({ row: q1, p: c.chance, fair: c.fair, main: c.main, trust: c.trust, push: c.push });
      }
    }
    var end = learnUntil(isFinite(now) ? now : Math.max(done.length ? done[done.length - 1].known : 0, saved.length ? saved[saved.length - 1].from : 0));
    return { judged: out, params: end, games: Object.keys(perGame).length, rows: done.length };
  }
  /* mean of a per-pick value, with its error counted per game: the markets of one game are not separate evidence */
  function honestMean(items, fn) {
    var g = {}, n = 0, t = 0;
    items.forEach(function (it) { var v = fn(it); if (v === null || !isFinite(v)) return; var a = g[it.row.game] || (g[it.row.game] = [0, 0]); a[0] += v; a[1]++; t += v; n++; });
    var m = n ? t / n : NaN, s = 0, ks = Object.keys(g);
    ks.forEach(function (k) { var d = g[k][0] - m * g[k][1]; s += d * d; });
    return { n: n, games: ks.length, mean: m, se: n && ks.length > 1 ? Math.sqrt(s * ks.length / (ks.length - 1)) / n : NaN };
  }
  function honestOld(it) { var o = it.row.old; if (o === null || !(o > 0 && o <= 1)) return null; return Math.min(1, it.push > 0 && !it.row.oldNoPush ? o / (1 - it.push) : o); }
  function honestScore(items) {
    var called = honestMean(items, function (it) { return it.p; }), won = honestMean(items, function (it) { return it.row.won; }), gap = honestMean(items, function (it) { return it.row.won - it.p; });
    function sq(p, y) { return (p - y) * (p - y); }
    var score = honestMean(items, function (it) { return sq(it.p, it.row.won); }), fairScore = honestMean(items, function (it) { return sq(it.fair, it.row.won); }), vsFair = honestMean(items, function (it) { return sq(it.p, it.row.won) - sq(it.fair, it.row.won); });
    var withOld = items.filter(function (it) { return honestOld(it) !== null; });
    var oldCalled = honestMean(withOld, honestOld), oldScore = honestMean(withOld, function (it) { return sq(honestOld(it), it.row.won); }), vsOld = honestMean(withOld, function (it) { return sq(it.p, it.row.won) - sq(honestOld(it), it.row.won); });
    var edges = [0, 0.49, 0.51, 0.53, 0.55, 0.57, 0.6, 1.01], bins = [];
    for (var b = 0; b < edges.length - 1; b++) {
      var l = items.filter(function (it) { return it.p >= edges[b] && it.p < edges[b + 1]; });
      if (l.length) bins.push({ from: edges[b], to: Math.min(1, edges[b + 1]), n: l.length, called: round(mean(l.map(function (it) { return it.p; })), 4), won: round(mean(l.map(function (it) { return it.row.won; })), 4) });
    }
    return { n: score.n, games: score.games, called: round(called.mean, 4), won: round(won.mean, 4), gap: round(gap.mean, 4), gapSe: round(gap.se, 4), score: round(score.mean, 5), fairScore: round(fairScore.mean, 5), vsFair: round(vsFair.mean, 5), vsFairSe: round(vsFair.se, 5),
      oldN: withOld.length, oldCalled: round(oldCalled.mean, 4), oldScore: round(oldScore.mean, 5), vsOld: round(vsOld.mean, 5), vsOldSe: round(vsOld.se, 5), bins: bins };
  }

  /* Design: The honest chance replaces the old one only after it passed on new games: picks really played, saved after the
     first run of this version, at least 300 games of them, won and called at most 2 points apart, and an error score below
     the old chance's and below the bookmaker's own chance of the same line (on a main line that is 50%, which scores
     0.250). The state changes by itself. A chance that went live and is later proved wrong goes back to testing by itself. */
  var HONEST_BARS = [0.5, 0.51, 0.52, 0.53, 0.54, 0.55, 0.56];
  function honestDrift(items, sinceMs) {
    var g = {};
    items.forEach(function (it) { if (!(it.row.from >= sinceMs)) return; var a = g[it.row.game] || (g[it.row.game] = { s: 0, n: 0, t: it.row.at }); a.s += it.p - it.row.won; a.n++; a.t = Math.min(a.t, it.row.at); });
    var seq = Object.keys(g).sort(function (x, y) { return g[x].t - g[y].t || (x < y ? -1 : 1); }).map(function (k) { return { v: g[k].s / g[k].n, t: g[k].t }; });
    var high = harmSequence(seq, { alpha: ALPHA / 2, targetN: HONEST_POLICY.passGames }), low = harmSequence(seq.map(function (o) { return { v: -o.v, t: o.t }; }), { alpha: ALPHA / 2, targetN: HONEST_POLICY.passGames });
    return { games: seq.length, wrong: high.harm ? "too high" : low.harm ? "too low" : null, mean: high.mean == null ? null : high.mean };
  }
  function honestReport(rows, prev, nowMs) {
    var P = HONEST_POLICY, same = !!(prev && prev.v === HONEST_VERSION && isMs(prev.sinceMs)), since = same ? prev.sinceMs : nowMs;
    var w = honestWalk(honestRows(rows), { nowMs: nowMs }), plays = w.judged.filter(function (it) { return it.row.play; });
    var test = honestScore(plays.filter(function (it) { return it.row.from >= since; })), before = honestScore(plays.filter(function (it) { return it.row.from < since; }));
    var need = [];
    if (!(test.games >= P.passGames)) need.push(test.games + " of " + P.passGames + " new games");
    if (test.n && !(Math.abs(test.gap) <= P.passGap)) need.push("called " + round(test.called * 100, 1) + "%, won " + round(test.won * 100, 1) + "% (at most " + P.passGap * 100 + " points apart)");
    if (test.n && !(test.vsFair < 0)) need.push("error score " + round(test.score, 4) + ", must be below the bookmaker's own chance (" + round(test.fairScore, 4) + ")");
    if (test.n && !(test.vsOld < 0)) need.push("not better than the old chance");
    var state = same && prev.state === "LIVE" ? "LIVE" : "TESTING", from = same ? prev.state : null, liveSince = state === "LIVE" ? prev.liveSinceMs : null, why = "", drift = null, history = same && Array.isArray(prev.history) ? prev.history.slice() : [];
    if (state === "TESTING" && !need.length) { state = "LIVE"; liveSince = nowMs; why = "passed on " + test.games + " new games: called " + round(test.called * 100, 1) + "%, won " + round(test.won * 100, 1) + "%, error score " + round(test.score, 4) + " (the bookmaker's own chance " + round(test.fairScore, 4) + ", the old chance " + round(test.oldScore, 4) + ")"; }
    else if (state === "LIVE") {
      drift = honestDrift(plays, liveSince);
      if (drift.wrong) { state = "TESTING"; since = nowMs; liveSince = null; why = "the chance was " + drift.wrong + " on " + drift.games + " games since it went live; the old chance is back and the test starts again"; }
    }
    if (state !== from) history = history.concat([{ atMs: nowMs, from: from, to: state, why: why || (same ? "" : "first run of " + HONEST_VERSION) }]).slice(-20);
    function tidy(o, d) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = round(o[k], d); }); return r; }
/* LOCKED NOTE #2480: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    var par = { v: HONEST_VERSION, atMs: nowMs, trust: tidy(w.params.trust, 3), lean: tidy(w.params.lean, 2), spread: tidy(w.params.spread, 2), cap: w.params.cap }; par.fp = fingerprintOf([par.trust, par.lean, par.spread, par.cap]);
    var bars = HONEST_BARS.map(function (b) { var l = plays.filter(function (it) { return it.main >= b && it.row.wonMain !== null; }), s0 = honestMean(l, function (it) { return it.row.wonMain; }); return { bar: b, n: s0.n, games: s0.games, won: round(s0.mean, 4), wonSe: round(s0.se, 4), called: round(mean(l.map(function (it) { return it.main; })), 4) }; });
    return { v: HONEST_VERSION, state: state, sinceMs: since, liveSinceMs: liveSince, needs: need, rule: { games: P.passGames, gap: P.passGap }, test: test, before: before, everyLine: honestScore(w.judged), bars: bars, drift: drift, learntFrom: { games: w.games, rows: w.rows, picks: plays.length }, params: par, history: history, changed: state !== from ? { key: "honest:chance", from: from || "NEW", to: state, why: why || "first run of " + HONEST_VERSION } : null };
  }

  /* Design: Team ratings. The server's daily job (tools/ratings-job.mjs) keeps two ratings for every team of a competition: how many points its games
     have more than an average game, and how many points it is better than an average team, both learnt game by game against the opponent it had. A game
     then needs few numbers: t, the points of both teams in regular time; d, the first team less the second, with home court; f and m, the same two for
     the first half alone; h and q, the shares of the points that fall into the first half and each quarter in this competition. From them come all
     markets: a clear favourite makes games higher (d squared), overtime adds half a point in the middle of all games, and a team's own first halves
     count for a fifth. Every constant was read from the seasons before July 2025 and held on the 61,875 games since. */
  var RATED = Object.freeze({ overtime: 0.5, big: 0.2, h1: -0.27, h1Big: 0.19, regular: -0.25, regularBig: 0.3, ownHalf: 0.2, h1Margin: 0.54, h1MarginGame: 0.46, h1MarginOwn: 0.13, q: [-0.04, 0, -0.08, 0.1], qBig: [0.085, 0.075, 0.09, 0.015], q1Margin: 0.285 });
  /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
  /* the numbers of one game as the rule below may read them, or null */
  function soundRate(x) {
    if (!x || !fin(x.t) || !fin(x.d) || !fin(x.h)) return null;
    var half = fin(x.f) && fin(x.m), q = Array.isArray(x.q) && x.q.length === 4 && x.q.every(function (v) { return fin(v) && v >= 0 && v <= 1; }) && Math.abs(x.q[0] + x.q[1] + x.q[2] + x.q[3] - 1) <= 0.1;
    return (half || x.f == null && x.m == null) && (q || x.q == null) ? x : Object.assign({}, x, half ? {} : { f: null, m: null }, q ? {} : { q: null });
  }
  function ratedNumbers(x) {
    if (!x || typeof x.t !== "number" || typeof x.d !== "number" || !(x.t > 0) || !isFinite(x.d) || !(x.h > 0 && x.h < 1)) return null;
    var K = RATED, big = x.d * x.d / 100, ft = x.t + K.overtime + K.big * big, h1 = x.h * x.t + K.h1 + K.h1Big * big, m1 = K.h1Margin * x.d, out = {};
    function pair(name, total, margin) { out[name + "_a"] = (total + margin) / 2; out[name + "_b"] = (total - margin) / 2; }
    if (typeof x.f === "number" && typeof x.m === "number" && x.f > 0) { h1 += K.ownHalf * (x.f - h1); m1 = K.h1MarginGame * x.d + K.h1MarginOwn * x.m; }
    out.ft = ft; out.winner = out.handicap = x.d; out.h1 = h1; out.h2 = x.t + K.regular + K.regularBig * big - h1;
    pair("team", ft, x.d); pair("h1_team", h1, m1);
    if (Array.isArray(x.q) && x.q.length === 4) { x.q.forEach(function (share, i) { out["q" + (i + 1)] = share * x.t + K.q[i] + K.qBig[i] * big; }); pair("q1_team", out.q1, K.q1Margin * x.d); }
    return out;
  }
  var RATED_ID = "1." + codeId([RATED, ratedNumbers]);

  /* Design: A coming game is found in the ratings of the day by the last results of both teams: the exact scores of their last four games name a team
     better than any spelling and also tell which one is the home team. Its id, or its competition and start, say where to look. x: { league, startMs,
     ids: [...], a: { own: [...], other: [...] }, b: the same } with the newest results first. Gives the numbers as seen from team A, or null. */
  function ratedGame(file, x) {
    if (!file || file.v !== 1 || !file.leagues || !x || !x.a || !x.b) return null;
    var key = lower(x.league), ids = {}, best = null, tie = false; (x.ids || []).forEach(function (i) { ids[String(i).replace(/^sr:match:/i, "")] = true; });
    function pairs(s) { return (s.own || []).map(function (v, i) { return v + "-" + (s.other || [])[i]; }); }
    function met(last, have) { var pool = have.slice(), n = 0; for (var i = 0; i + 1 < last.length; i += 2) { var at = pool.indexOf(last[i] + "-" + last[i + 1]); if (at >= 0) { pool.splice(at, 1); n++; } } return n; }
    var A = pairs(x.a), B = pairs(x.b);
    Object.keys(file.leagues).forEach(function (ut) {
      var L = file.leagues[ut], mine = (L.keys || []).some(function (k) { return lower(k) === key; });
      (L.games || []).forEach(function (g) {
        var named = ids[String(g[0])] === true; if (!named && !(mine && Math.abs(g[1] * 1000 - x.startMs) <= 36 * 36e5)) return;
        var h = g[10] || [], a = g[11] || [], all = (h.length + a.length) / 2, to = [met(h, A), met(a, B)], fro = [met(h, B), met(a, A)], turned = fro[0] + fro[1] > to[0] + to[1], s = turned ? fro : to, n = s[0] + s[1];
        if (to[0] + to[1] === fro[0] + fro[1] || !(named ? n >= 2 : n >= 3 && n >= 0.6 * all && s[0] > 0 && s[1] > 0)) return;
        var rank = n + (named ? 100 : 0); if (best && rank === best.rank) tie = true; if (best && rank <= best.rank) return; tie = false; best = { rank: rank, g: g, L: L, turned: turned, n: n };
      });
    });
    if (!best || tie) return null;
    var g = best.g, side = best.turned ? -1 : 1, out = { v: file.id, id: g[0], at: file.at, n: g[8], same: best.n, t: g[4], d: side * g[5], f: g[6], m: side * g[7], h: best.L.h }; if (best.L.q) out.q = best.L.q; return out;
  }

  /* Design: The ratings are judged beside the bookmaker's line and the app's own number on every finished game, with the ratings as they stood when the
     app saved its prediction. Their chance is learnt like the honest chance, day by day from earlier games only, and starts from a quarter of the
     difference to the line, because on the past seasons they missed by far less than the live formula. They pass on new games alone: 300 or more, an
     error score below the bookmaker's own chance and below the honest chance of the live formula on the same lines, and picks from 53% on that do not
     win clearly less than called. A pick that wins more than called holds nothing back. Passing alone changes no pick. */
  var RATED_POLICY = Object.freeze({ trustStart: 0.25, play: 0.53, passGames: 300, passGap: 0.02, bars: [0.5, 0.51, 0.52, 0.53, 0.54, 0.55, 0.57] });
  function ratedOf(r) { var n = r.rate ? r.rate.numbers || (r.rate.numbers = ratedNumbers(soundRate(r.rate))) : null, v = n ? n[r.market] : null; return typeof v === "number" && isFinite(v) ? v : null; }
  function ratedRow(r) {
    var v = ratedOf(r), q = v === null ? null : honestRow(r); if (!q) return null;
    var edge = r.market === "handicap" ? v + q.main : v - q.main, side = edge > 0 ? 1 : edge < 0 ? -1 : 0; if (!side || HONEST_TYPES[q.type] !== 1) return null;
    var won = q.miss === null || Math.abs(q.miss) < 1e-9 ? null : side * q.miss > 0 ? 1 : 0;
    return Object.assign(q, { line: q.main, edge: edge, side: side, won: won, wonMain: won, old: null, oldNoPush: false, rated: v, sr: r.rate.id || null, said: r.market === "handicap" ? null : r.baseProjection, actual: r.actual });
  }
  function ratedReport(rows, rated, prev, nowMs) {
    if (!rated || rated.v !== 1 || !rated.games || !rated.id) return null;
    /* the server's rating as of the prediction; where the server could not tell which game it was, the one the app found and saved itself */
    var P = RATED_POLICY, id = RATED_ID + "/" + rated.id; rows.forEach(function (r) { var x = r.rate || rated.games[r.eventKey] || (r.appRate && r.appRate.v === id ? r.appRate : null); if (x) r.rate = x; });
    var same = !!(prev && prev.v === id && isMs(prev.sinceMs)), since = same ? prev.sinceMs : nowMs, list = rows.map(ratedRow).filter(Boolean), have = {}, twice = 0;
    /* a game that was saved under two names counts once, with the line that was saved first */
    list = list.sort(function (a, b) { return a.from - b.from || (a.key < b.key ? -1 : 1); }).filter(function (q) { if (!q.sr) return true; var k = q.sr + "|" + q.market; if (have[k]) { twice++; return false; } have[k] = true; q.game = "sr:" + q.sr; return true; });
    var w = honestWalk(list, { nowMs: nowMs, policy: { trustStart: P.trustStart } }), other = {}; honestWalk(honestRows(rows), { nowMs: nowMs }).judged.forEach(function (it) { if (it.row.wonMain !== null) other[it.row.key] = (it.main - it.row.wonMain) * (it.main - it.row.wonMain); });
    function part(items) {
      var s = honestScore(items), v = honestMean(items, function (it) { var o = other[it.row.key]; return o === undefined ? null : (it.p - it.row.won) * (it.p - it.row.won) - o; }), old = honestMean(items, function (it) { var o = other[it.row.key]; return o === undefined ? null : o; });
      return { n: s.n, games: s.games, called: s.called, won: s.won, score: s.score, fairScore: s.fairScore, vsFair: s.vsFair, vsFairSe: s.vsFairSe, formulaN: v.n, formulaScore: round(old.mean, 5), vsFormula: round(v.mean, 5), vsFormulaSe: round(v.se, 5),
        picks: P.bars.map(function (b) { var l = items.filter(function (it) { return it.p >= b; }), m = honestMean(l, function (it) { return it.row.won; }); return { bar: b, n: m.n, games: m.games, won: round(m.mean, 4), wonSe: round(m.se, 4), called: round(mean(l.map(function (it) { return it.p; })), 4) }; }) };
    }
    /* how far the line, the app's own number and the ratings were from the results, and which share of the ratings' difference to the line came true */
    var miss = {}, share = {}, all = [0, 0, 0, 0], sums = {};
    list.forEach(function (q) {
      if (q.miss === null || q.said === null) return; var a = Math.abs(q.miss), b = Math.abs(q.actual - q.said), c = Math.abs(q.actual - q.rated); if (![a, b, c].every(isFinite)) return;
      [miss[q.market] || (miss[q.market] = [0, 0, 0, 0]), all].forEach(function (z) { z[0]++; z[1] += a; z[2] += b; z[3] += c; }); var g = sums[q.game] || (sums[q.game] = [0, 0]); g[0] += q.edge * q.miss; g[1] += q.edge * q.edge;
    });
    function tell(z) { return { n: z[0], line: round(z[1] / z[0], 3), app: round(z[2] / z[0], 3), ratings: round(z[3] / z[0], 3) }; }
    Object.keys(miss).forEach(function (k) { miss[k] = tell(miss[k]); }); var xy = 0, xx = 0, err = 0, ks = Object.keys(sums); ks.forEach(function (k) { xy += sums[k][0]; xx += sums[k][1]; }); ks.forEach(function (k) { var e = sums[k][0] - xy / xx * sums[k][1]; err += e * e; });
    if (xx > 0) share = { part: round(xy / xx, 3), se: round(Math.sqrt(err) / xx, 3), games: ks.length };
    /* the rating the app itself found and saved, beside the one worked out here for the same moment */
    var own = {}, gaps = []; rows.forEach(function (r) { var o = r.appRate, x = r.rate, n = o && x && x !== o && !own[r.eventKey] && o.v === id ? ratedNumbers(soundRate(o)) : null, y = n ? ratedOf(r) === null ? ratedNumbers(x) : x.numbers : null; if (n && y) { own[r.eventKey] = true; gaps.push(Math.max(Math.abs(n.ft - y.ft), Math.abs(n.winner - y.winner))); } });
    /* of the games saved in the last day that the server could rate, how many carry the app's own rating: a silent fault on that way shows here */
    var day = {}, dayFrom = Math.max(nowMs - 864e5, since); rows.forEach(function (r) { if (r.capturedAtMs > dayFrom && r.capturedAtMs <= nowMs && rated.games[r.eventKey]) day[r.eventKey] = day[r.eventKey] || !!r.appRate; }); var dayGames = Object.keys(day), dayOwn = dayGames.filter(function (k) { return day[k]; }).length;
    var app = gaps.length || dayGames.length ? { games: gaps.length, typical: gaps.length ? round(median(gaps), 3) : null, near: gaps.length ? round(gaps.filter(function (v) { return v <= 1; }).length / gaps.length, 4) : null, lastDay: dayGames.length, lastDayOwn: dayOwn } : null;
    /* each market alone: how often the ratings were on the right side of the line, on every line and on the picks */
    var markets = {}; w.judged.forEach(function (it) { (markets[it.row.market] || (markets[it.row.market] = [])).push(it); });
    Object.keys(markets).forEach(function (k) {
      function won(l) { return honestMean(l, function (it) { return it.row.won; }); }
      var l = markets[k], a = won(l), b = won(l.filter(function (it) { return it.p >= P.play; })); markets[k] = { n: a.n, won: round(a.mean, 4), wonSe: round(a.se, 4), picks: b.n, picksWon: round(b.mean, 4) };
    });
    var test = part(w.judged.filter(function (it) { return it.row.from >= since; })), before = part(w.judged.filter(function (it) { return it.row.from < since; })), need = [], pick = test.picks.filter(function (b) { return b.bar === P.play; })[0];
    if (!(test.games >= P.passGames)) need.push(test.games + " of " + P.passGames + " new games");
    if (test.n && !(test.vsFair < 0)) need.push("error score " + round(test.score, 4) + ", must be below the bookmaker's own chance (" + round(test.fairScore, 4) + ")");
    if (test.formulaN && !(test.vsFormula < 0)) need.push("not better than the honest chance of the live formula");
    if (test.n && !(pick.n > 0 && pick.won >= pick.called - P.passGap)) need.push(pick.n ? "picks from " + P.play * 100 + "% on: called " + round(pick.called * 100, 1) + "%, won " + round(pick.won * 100, 1) + "%" : "no pick from " + P.play * 100 + "% on yet");
    var state = need.length ? "TESTING" : "PASSED", from = same ? prev.state : null, history = same && Array.isArray(prev.history) ? prev.history.slice() : [], par = {}, why = state === "PASSED" ? "passed on " + test.games + " new games: error score " + round(test.score, 4) + " (the bookmaker's own chance " + round(test.fairScore, 4) + "); " + pick.n + " picks from " + P.play * 100 + "% on won " + round(pick.won * 100, 1) + "%" : from ? "no longer passes: " + need.join("; ") : "first run of these ratings";
    if (state !== from) history = history.concat([{ atMs: nowMs, from: from, to: state, why: why }]).slice(-20);
    ["trust", "lean", "spread"].forEach(function (k) { par[k] = {}; Object.keys(w.params[k]).forEach(function (m) { par[k][m] = round(w.params[k][m], 3); }); });
    return { v: id, state: state, sinceMs: since, needs: need, rule: { games: P.passGames, gap: P.passGap, play: P.play }, madeAtMs: rated.at || null, games: Object.keys(rated.games).length, sameGameTwice: twice, miss: miss, missAll: all[0] ? tell(all) : null, share: share, markets: markets, app: app, test: test, before: before, params: { v: id, atMs: nowMs, trust: par.trust, lean: par.lean, spread: par.spread }, history: history, past: rated.past || null, changed: state !== from ? { key: "ratings:chance", from: from || "NEW", to: state, why: why } : null };
  }

  function groupBy(rows, keyFn) {
    var g = {};
    rows.forEach(function (r) { var k = keyFn(r); (g[k] || (g[k] = [])).push(r); });
    return g;
  }

  function runAll(batches, opts) {
    opts = opts || {};
    var t0 = Date.now();
    var nowMs = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var rows = flatten(batches);
    var coverage = coverageMatrix(rows);
    var parity = replayParity(rows);
    var experiments = [];
    var byLeagueMarket = groupBy(rows, function (r) { return r.league + "|" + r.market; });
    var byMarket = groupBy(rows, function (r) { return "*|" + r.market; });
    var thresholdOf = typeof opts.currentThreshold === "function" ? opts.currentThreshold
      : opts.currentThreshold && typeof opts.currentThreshold === "object" ? function (lg, mk) { var v = num(opts.currentThreshold[lg + "|" + mk]); return v; }
      : function () { return null; };
    var prevReg = opts.promotions && opts.promotions.entries ? migrateRegistry(opts.promotions, nowMs) : null;
    function inc(kind, scope) { return incumbentOf(prevReg, kind, scope); }
    /* LOCKED NOTE #352: fixed for good, do not review or change. See LOCKED-NOTES.md. */
    /* the limit a league really plays with today: a factor proven for all leagues is on it */
    function liveThreshold(lg, mk) { var t = thresholdOf(lg, mk), m = inc("thrmult", "ALL|" + mk); return t > 0 && m.source === "champion" ? Math.round(t * m.setting.value * 100) / 100 : t; }
    var seen = prevReg && prevReg.tests || null;
    Object.keys(byMarket).sort().forEach(function (k) {
      var mk = k.split("|")[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0) return;
      var i = inc("projection", "ALL|" + mk);
      experiments.push(projectionExperiment(byMarket[k], "ALL|" + mk, { baseline: i.source === "default" ? null : i.setting.cfg, tests: seen }));
    });
    rows.forEach(function (r) { var t = r.baseThreshold > 0 ? r.baseThreshold : num(thresholdOf(r.league, r.market)); r.thrRef = t > 0 ? t : null; });
    Object.keys(byMarket).sort().forEach(function (k) {
      var mk = k.split("|")[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0 && mk !== "handicap") return;
      var i = inc("thrmult", "ALL|" + mk);
      experiments.push(thresholdMultExperiment(byMarket[k], "ALL|" + mk, { currentMultiplier: i.setting.value, incumbentSource: i.source, tests: seen }));
    });
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var parts = k.split("|"), lg = parts[0], mk = parts[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0 && mk !== "handicap") return;
      var ip = inc("projection", lg + "|" + mk);
      if (mk !== "handicap") experiments.push(projectionExperiment(byLeagueMarket[k], lg + "|" + mk, { baseline: ip.source === "default" ? null : ip.setting.cfg, tests: seen, league: lg, parentRows: opts.pooling === false ? null : byMarket["*|" + mk] }));
      var it = inc("threshold", lg + "|" + mk);
      experiments.push(thresholdExperiment(byLeagueMarket[k], lg + "|" + mk, { currentThreshold: it.source === "default" ? liveThreshold(lg, mk) : it.setting.value, incumbentSource: it.source, tests: seen, league: lg, parentRows: opts.pooling === false ? null : byMarket["*|" + mk] }));
    });
    ADV_MARKETS.forEach(function (mk) {
      var mr = byMarket["*|" + mk];
      if (!mr) return;
      var ia = inc("advanced", "ALL|" + mk);
      experiments.push(advancedExperiment(mr, "ALL|" + mk, { currentW: ia.setting.value, tests: seen }));
    });
    if (opts.past) experiments.forEach(function (ex) { if (ex.experiment === "projection_blend" && ex.candidateCfg) ex.past = pastVerdict(opts.past, ex.scope, cfgId(ex.candidateCfg), ex.baseline); });
    var tests = controlRepeatedTesting(experiments, prevReg && prevReg.tests, nowMs);
    var residuals = {};
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var p = residualProfile(byLeagueMarket[k]);
      if (p.n) residuals[k] = p;
    });
    var promo = opts.advancePromotions === false ? null : advancePromotions(prevReg, experiments, rows, { nowMs: nowMs, tests: tests, past: opts.past });
    var honest = honestReport(rows, prevReg && prevReg.honest, nowMs), honestChange = honest.changed;
    delete honest.changed;
    if (promo) {
      promo.registry.honest = { v: honest.v, state: honest.state, sinceMs: honest.sinceMs, liveSinceMs: honest.liveSinceMs, needs: honest.needs, test: honest.test, params: honest.params, history: honest.history };
      if (honestChange) promo.changes.push(honestChange);
    }
    var ratings = ratedReport(rows, opts.rated, prevReg && prevReg.rated, nowMs), ratedChange = ratings && ratings.changed;
    if (ratings) delete ratings.changed;
    if (promo && ratings) {
      promo.registry.rated = { v: ratings.v, state: ratings.state, sinceMs: ratings.sinceMs, needs: ratings.needs, test: ratings.test, params: ratings.params, history: ratings.history };
      if (ratedChange) promo.changes.push(ratedChange);
    }
    var gateEv = {}, gateSettled = {};
    rows.forEach(function (r) { if (r.gateOk) { gateEv[r.eventKey] = 1; if (r.settled) gateSettled[r.eventKey] = 1; } });
    coverage.totals.gateVerifiedEvents = Object.keys(gateEv).length;
    coverage.totals.gateVerifiedSettledEvents = Object.keys(gateSettled).length;
    coverage.totals.decisionProvenanceUnknownRows = rows.filter(function (r) { return !r.decisionOk; }).length;
    coverage.totals.duplicateRowsDropped = rows.duplicateRowsDropped || 0;
    var report = {
      engine: VERSION,
      /* LOCKED NOTE: fixed for good, do not review or change. See LOCKED-NOTES.md. */
      generatedAtMs: nowMs,
      runtimeMs: null,
      hardGates: HARD_GATES,
      tiers: TIERS,
      split: SPLIT,
      liveBaseline: LIVE_BASELINE,
      governance: { minPractical: MIN_PRACTICAL, lookPolicy: LOOK_POLICY, canaryPolicy: CANARY_POLICY, monitorPolicy: MONITOR_POLICY, promotionPolicy: PROMOTION_POLICY, pastPolicy: PAST_POLICY, alpha: ALPHA, registryVersion: REGISTRY_VERSION, acceptance: ACCEPTANCE,
        /* Design: Only two form windows exist; a window is judged only on games where it is full. */
        windows: { allowed: [5, 10], rule: "Last-5 and Last-10 only; a setting is scored on a game only when every team series of that game holds at least its window of verified games" },
        pooling: { rule: "league x market searches shrink each candidate's training score toward the same market in other leagues of a compatible format (mean final within 0.8-1.25x), using only games up to the league's training cut-off; weight of local evidence n/(n+k); validation and forward tests use the league's own games only. A league with no champion of its own uses the pooled ALL x market champion, else the default.", policy: POOLING } },
      coverage: coverage,
      replayParity: parity,
      formula: formulaReport(rows),
      past: pastSummary(opts.past),
      experiments: experiments,
      summary: {
        experiments: experiments.length,
        byStatus: experiments.reduce(function (a, e) { a[e.status] = (a[e.status] || 0) + 1; return a; }, {}),
        testedThisRun: experiments.filter(function (e) { return e.test; }).length
      },
      calibration: calibrationLab(rows),
      honest: honest,
      ratings: ratings,
      noPlay: noPlayLab(rows),
      shadowVeto: shadowVetoLab(rows),
      residuals: residuals,
      teamMarketMemory: teamMarketMemory(rows).sort(function (a, b) { return a.pWorseThanLeague - b.pWorseThanLeague; }).slice(0, opts.teamLimit || 80),
      reconstructedInputs: (function () {
        var rr = rows.filter(function (r) { return r.reconstructed; }), ev = {};
        rr.forEach(function (r) { ev[r.eventKey] = 1; });
        var vg = {}, vf = {};
        rr.forEach(function (r) { if (r.venue) { vg[r.eventKey] = 1; if (r.venue.used && r.venue.used.full) vf[r.eventKey] = 1; } });
        return { rows: rr.length, games: Object.keys(ev).length, observedRows: rr.filter(function (r) { return r.observed; }).length, complete10Rows: rr.filter(function (r) { return r.seriesDepth >= 10; }).length, gamesWithVenueWindows: Object.keys(vg).length, gamesWithFullVenueWindows: Object.keys(vf).length };
      })(),
      shadowSlate: (function () {
        var sr = rows.filter(function (r) { return r.shadowSlate; }), ev = {}, lg = {};
        sr.forEach(function (r) { ev[r.eventKey] = 1; lg[r.league] = 1; });
        return { rows: sr.length, games: Object.keys(ev).length, leagues: Object.keys(lg).length, observedRows: sr.filter(function (r) { return r.observed; }).length, noPlayRows: sr.filter(function (r) { return r.decision === "NO PLAY"; }).length };
      })(),
      promotions: promo ? promo.registry : null,
      promotionChanges: promo ? promo.changes : [],
      liveEffect: "Live settings change ONLY through the promotion registry: VALIDATED (beat the incumbent) -> CANARY (20% of games, >= 120 verified events; a formula setting must also win on the past seasons) -> CHAMPION only after a proven improvement on fresh games; failed challengers never touch the champion; a harmful champion is replaced by the exact previous champion. Everything else in this report is research."
    };
    report.runtimeMs = Date.now() - t0;
    return report;
  }

  return {
    VERSION: VERSION,
    COMPLETION_BOUND_MS: COMPLETION_BOUND_MS,
    WINDOW: WINDOW,
    SPLIT: SPLIT,
    TIERS: TIERS,
    STATUS: STATUS,
    PROMOTION: PROMOTION,
    HARD_GATES: HARD_GATES,
    TOTAL_MARKETS: TOTAL_MARKETS,
    MARGIN_MARKETS: MARGIN_MARKETS,
    NO_PLAY_CATEGORIES: NO_PLAY_CATEGORIES,
    soundInputs: soundInputs, LIVE_BASELINE: LIVE_BASELINE, OLD_BASELINE: OLD_BASELINE, FORMULA_ID: FORMULA_ID, FORMULA_NO: FORMULA_NO, SAME_POINTS: SAME_POINTS, SAME_FORMULA: SAME_FORMULA,
    THRESHOLD_GRID: THRESHOLD_GRID,
    mean: mean, sd: sd, wilson: wilson, shrink: shrink, holm: holm,
    binomLowerTail: binomLowerTail, normCdf: normCdf, pNotBetter: pNotBetter, clusteredBootstrap: clusteredBootstrap, rng: rng, seedOf: seedOf,
    finalAvailableAt: finalAvailableAt, pointInTimeWindow: pointInTimeWindow,
    classifyRecord: classifyRecord, flatten: flatten, coverageMatrix: coverageMatrix, eventKeyOf: eventKeyOf,
    coreProjection: coreProjection, recencyBlendMean: recencyBlendMean, deltaReplay: deltaReplay, replayParity: replayParity,
    teamPoints: teamPoints, h2hWeight: h2hWeight, fitGame: fitGame, withShift: withShift, marketNumber: marketNumber, rawNumbers: rawNumbers, formOfRun: formOfRun, finishRunForm: finishRunForm, settingShift: settingShift, formulaReport: formulaReport,
    chronoSplit: chronoSplit, tCdf: tCdf, pNotBetter: pNotBetter, candidateGrid: candidateGrid, projectionExperiment: projectionExperiment,
    advancedExperiment: advancedExperiment, advReplay: advReplay, ADV_GRID: ADV_GRID, ADV_MARKETS: ADV_MARKETS,
    sideOutcome: sideOutcome, policyStats: policyStats, thresholdExperiment: thresholdExperiment, thresholdMultExperiment: thresholdMultExperiment, MULT_GRID: MULT_GRID, SLIM_VERSION: SLIM_VERSION,
    calibrationLab: calibrationLab,
    categorizeReason: categorizeReason, noPlayLab: noPlayLab,
    residualProfile: residualProfile,
    teamMarketMemory: teamMarketMemory,
    shadowVetoLab: shadowVetoLab, slimBatch: slimBatch, pickActual: pickActual,
    canaryMonitor: canaryMonitor,
    PROMOTION_POLICY: PROMOTION_POLICY, canaryArm: canaryArm, advancePromotions: advancePromotions, PAST_POLICY: PAST_POLICY, pastVerdict: pastVerdict, livePromotionFor: livePromotionFor, promotionExplain: promotionExplain, sameCfg: sameCfg, cfgId: cfgId,
    MIN_WIN_RATE: MIN_WIN_RATE, lineScore: lineScore,
    MIN_PRACTICAL: MIN_PRACTICAL, LOOK_POLICY: LOOK_POLICY, CANARY_POLICY: CANARY_POLICY, REGISTRY_VERSION: REGISTRY_VERSION, BUFFER_RELEASE_MS: BUFFER_RELEASE_MS,
    spendAlpha: spendAlpha, championMonitor: championMonitor, harmSequence: harmSequence, clusteredSigma2: clusteredSigma2, MONITOR_POLICY: MONITOR_POLICY, seqTest: seqTest, migrateRegistry: migrateRegistry, validateRegistry: validateRegistry, incumbentOf: incumbentOf, incumbentKey: incumbentKey,
    windowOk: windowOk, dedupeGames: dedupeGames, projectionPrior: projectionPrior, POOLING: POOLING,
    freshDiffs: freshDiffs, controlRepeatedTesting: controlRepeatedTesting, decisionType: decisionType, thresholdEligible: thresholdEligible, decisionView: decisionView, policyMetrics: policyMetrics,
    fingerprintOf: fingerprintOf, settingFp: settingFp, hash32: hash32,
    RATED: RATED, RATED_ID: RATED_ID, RATED_POLICY: RATED_POLICY, ratedNumbers: function (x) { return ratedNumbers(soundRate(x)); }, ratedRow: ratedRow, ratedGame: ratedGame, ratedReport: ratedReport, codeId: codeId,
    HONEST_VERSION: HONEST_VERSION, HONEST_SPREAD: HONEST_SPREAD, HONEST_POLICY: HONEST_POLICY, honestSide: honestSide, honestPair: honestPair, honestRow: honestRow, honestRows: honestRows, honestChance: honestChance, honestTrust: honestTrust, honestWalk: honestWalk, honestScore: honestScore, honestMean: honestMean, honestReport: honestReport,
    runAll: runAll
  };
});
/* === BB-EVIDENCE-V1 END === */
