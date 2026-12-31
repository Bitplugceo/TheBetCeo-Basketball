/* PART of index.html. Inside , piece 1 of 11. */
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
    { id: "PRICE", learnable: false, re: /shows a price for this pick|pays too little for this pick/i }, /* the owner's price rule */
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
