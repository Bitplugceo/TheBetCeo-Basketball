/* === BB-EVIDENCE-V1 BEGIN === */
/* BB-EVIDENCE-V1 — the unified Evidence Engine for TheBetCeo Basketball.

   One deterministic, isomorphic module (browser + Cloudflare Worker + Node tests) that
   every learner reads its evidence from. It does NOT change live predictions by itself:
   it turns saved prediction records into verified evidence, runs fair chronological
   experiments over them, and reports what that evidence supports. The live engine is
   only ever changed through the promotion state machine at the bottom of this file
   (RESEARCH -> PROMISING -> VALIDATED -> CANARY -> CHAMPION), and never past a hard
   safety gate.

   Source of truth for this file: shared/bb-evidence-engine.js. index.html carries a
   byte-identical inline copy between the BB-EVIDENCE-V1 markers (tests enforce this),
   and new-worker.js imports the shared file, so the browser and the 24/7 Worker job run
   exactly the same evidence code.

   Rules this module enforces by construction:
   - No future leakage: a historical game enters a Last-10 window only when its FINAL
     result was available before the prediction cutoff (actual completion time, else
     observed-finished time, else scheduled start + a documented completion bound).
     A scheduled start alone never makes a game eligible.
   - Exactly ten: a window is COMPLETE only with 10 eligible games; 8 or 9 is PARTIAL.
   - Discovery and proof never share data: events are split chronologically into
     TRAIN (search) / VALIDATION (confirm) / FORWARD (final untouched check). A whole event
     always lands in one split, so related markets of one game never leak across.
   - Uncertainty is event-clustered: one game is one independent unit, not 8 market rows.
   - Many candidates means a stricter bar: Holm correction across every candidate tried.
   - Small samples shrink toward broader evidence (partial pooling), never to extremes.
   - Hard safety gates (identity, timestamps, settlement rules, missing critical inputs)
     are listed in HARD_GATES and can never be learned away. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (root && typeof root === "object") root.BBEvidence = api;
})(typeof globalThis !== "undefined" ? globalThis : (typeof window !== "undefined" ? window : this), function () {
  "use strict";

  var VERSION = "bb-evidence-v1.0.0";

  /* ------------------------------------------------------------------ constants */

  /* Documented completion bound: the longest realistic basketball game including multiple
     overtimes and delays. Identical to the Step 3 ledger's COMPLETION_BOUND_MS so both
     paths agree on when a game is "final and available". */
  var COMPLETION_BOUND_MS = 3.5 * 3600 * 1000;
  var WINDOW = 10;

  var SPLIT = { train: 0.6, validation: 0.2, forward: 0.2 };

  /* Evidence tiers per scope (unique settled VERIFIED events). Aligned with the existing
     BBAL (60) and GOD (240) minimums so nothing becomes looser than today. */
  var TIERS = { research: 60, validation: 150, promotion: 240 };

  var PRIOR_STRENGTH_EVENTS = 40;   /* partial-pooling strength for scope shrinkage */
  var BOOTSTRAP_B = 1000;
  var ALPHA = 0.05;

  var STATUS = Object.freeze({
    VERIFIED: "VERIFIED", PARTIAL: "PARTIAL", QUARANTINED: "QUARANTINED", UNREPAIRABLE: "UNREPAIRABLE"
  });

  var PROMOTION = Object.freeze({
    RESEARCH: "RESEARCH", PROMISING: "PROMISING", VALIDATED: "VALIDATED", CANARY: "CANARY",
    CHAMPION: "CHAMPION", REJECTED: "REJECTED", ROLLED_BACK: "ROLLED_BACK",
    INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE"
  });

  /* Never learnable. A backtest showing that, say, missing-ID picks "sometimes won" can
     never make missing IDs acceptable. */
  var HARD_GATES = Object.freeze([
    { id: "identity_verified", rule: "Team, competition and event identities must be verified; reversed or equal teams block." },
    { id: "pregame_capture", rule: "A prediction captured at or after the scheduled start is never a pregame record." },
    { id: "pit_inputs", rule: "No input may come from a game whose final result was not available before the prediction cutoff." },
    { id: "settlement_rules", rule: "Unsupported settlement scopes (split lines, unknown OT scope) are never graded or traded." },
    { id: "critical_inputs", rule: "Missing critical inputs (scores, lines for betting decisions) cannot be imputed by the learner." },
    { id: "price_provenance", rule: "Only fixture-, market- and line-matched prices may enter expected-value decisions." },
    { id: "market_math", rule: "Market arithmetic invariants (FT = A + B, 1H = Q1 + Q2, ...) must hold." },
    { id: "no_source_rewrite", rule: "The learner controls versioned configuration values only, never source code." }
  ]);

  /* Markets whose projection is a points total (MAE vs actual is meaningful). */
  var TOTAL_MARKETS = ["ft", "h1", "h2", "q1", "q2", "q3", "q4", "team_a", "team_b", "h1_team_a", "h1_team_b", "q1_team_a", "q1_team_b"];
  var MARGIN_MARKETS = ["winner", "handicap"];

  /* NO PLAY reason categories. learnable=false means a hard gate: its counterfactual is
     reported for transparency but can never justify relaxing it. */
  var NO_PLAY_CATEGORIES = [
    { id: "BRAIN_VETO", learnable: true, re: /brain veto|validated trap/i },
    { id: "THRESHOLD", learnable: true, re: /edge|threshold|did not clear|below required|absolute margin|minimum edge/i },
    { id: "GRADE", learnable: true, re: /grade|confidence|probability below|prob floor/i },
    { id: "VOLATILITY", learnable: true, re: /volatil|uncertain|blowout|variance|spread too/i },
    { id: "INJURY", learnable: true, re: /injur|availability|lineup|questionable/i },
    { id: "DISABLED_SCOPE", learnable: true, re: /disabled|not allowed|not eligible|retired|unsupported league|league off/i },
    { id: "DATA_QUALITY", learnable: false, re: /missing|insufficient|incomplete|data error|implausible|sample|stale|feed|unverified/i },
    { id: "IDENTITY", learnable: false, re: /identity|mismatch|reversed|team id/i },
    { id: "SETTLEMENT", learnable: false, re: /settle|split|quarter-point|not supported|unsupported/i },
    { id: "MARKET_INTEGRITY", learnable: false, re: /integrity|contradiction|invariant|inconsistent/i },
    { id: "LINE_MISSING", learnable: false, re: /no line|line missing|no bookmaker|unpriced/i }
  ];

  /* ------------------------------------------------------------------ small helpers */
  function num(v) {
    if (v === null || v === undefined || v === "" || typeof v === "boolean") return null;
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

  /* Deterministic PRNG (mulberry32) seeded from text, so every report is reproducible. */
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

  /* Wilson score interval for a proportion. */
  function wilson(w, n, z) {
    if (!(n > 0)) return [0, 1];
    z = z || 1.96;
    var p = w / n, z2 = z * z;
    var c = (p + z2 / (2 * n)) / (1 + z2 / n);
    var h = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
    return [Math.max(0, c - h), Math.min(1, c + h)];
  }

  /* Partial pooling: a scope's estimate moves toward its parent's in proportion to how
     little local evidence it has. */
  function shrink(localValue, n, parentValue, k) {
    k = k == null ? PRIOR_STRENGTH_EVENTS : k;
    if (!isFinite(localValue) || !(n > 0)) return parentValue;
    if (!isFinite(parentValue)) return localValue;
    return (n * localValue + k * parentValue) / (n + k);
  }

  /* Holm step-down adjustment. Returns adjusted p-values in the input order. */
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

  /* Benjamini–Hochberg (used for exploratory segment discovery, e.g. trap segments). */
  function benjaminiHochberg(pvals) {
    var idx = pvals.map(function (p, i) { return { p: isFinite(p) ? p : 1, i: i }; }).sort(function (a, b) { return a.p - b.p; });
    var m = idx.length, out = new Array(m), running = 1;
    for (var r = m - 1; r >= 0; r--) {
      running = Math.min(running, idx[r].p * m / (r + 1));
      out[idx[r].i] = Math.min(1, running);
    }
    return out;
  }

  /* Exact one-sided binomial tail P(X <= w | n, p0) — used for "is this segment really
     below break-even" tests. */
  function binomLowerTail(w, n, p0) {
    if (!(n > 0)) return 1;
    var logC = 0, sum = 0;
    for (var k = 0; k <= w; k++) {
      if (k > 0) logC += Math.log(n - k + 1) - Math.log(k);
      sum += Math.exp(logC + k * Math.log(p0) + (n - k) * Math.log(1 - p0));
    }
    return Math.min(1, sum);
  }
  function binomUpperTail(w, n, p0) { return w <= 0 ? 1 : Math.min(1, 1 - binomLowerTail(w - 1, n, p0)); }

  /* Standard normal CDF (Abramowitz–Stegun 7.1.26 erf approximation, |error| < 1.5e-7). */
  function normCdf(z) {
    var x = Math.abs(z) / Math.SQRT2, t1 = 1 / (1 + 0.3275911 * x);
    var y = 1 - (((((1.061405429 * t1 - 1.453152027) * t1) + 1.421413741) * t1 - 0.284496736) * t1 + 0.254829592) * t1 * Math.exp(-x * x);
    return z >= 0 ? 0.5 * (1 + y) : 0.5 * (1 - y);
  }

  /* One-sided analytic p-value that the true mean of per-event values is >= 0 (i.e. the
     improvement is not real). Used for multiple-testing corrections, where bootstrap
     p-values are too coarse (they cannot go below 1/(B+1)). */
  function pNotBetter(values) {
    var v = values.filter(function (x) { return isFinite(x); });
    if (v.length < 3) return 1;
    var s = sd(v);
    if (!(s > 0)) return mean(v) < 0 ? 0 : 1;
    return normCdf(mean(v) / (s / Math.sqrt(v.length)));
  }

  /* Event-clustered bootstrap of a mean of per-event values. Returns the mean, a
     percentile CI and the one-sided bootstrap p-value for "true mean >= 0" (i.e. the
     probability the improvement is not real when values are candidate-minus-baseline
     errors, where negative = better). */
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

  /* ------------------------------------------------------------------ point-in-time */

  /* When did this game's FINAL result become available? Precedence mirrors the Step 3
     ledger: actual completion > observed finished > scheduled start + completion bound.
     Returns null when nothing proves availability (the game can then never be used). */
  /* Times may arrive in seconds (the app's game store keeps Unix seconds) or milliseconds.
     Anything below 1e11 is seconds (1e11 ms is 1973; 1e11 s is year 5138). Without this, a
     time in seconds looks older than every cutoff and later games leak into a window
     (found 2026-12-14 in the Last-10 rebuild and the input-repair path). */
  function asMs(v) { var x = num(v); return x === null || !(x > 0) ? null : x < 1e11 ? x * 1000 : x; }
  function finalAvailableAt(game) {
    if (!game) return { ms: null, basis: "missing_game" };
    var c = asMs(game.completedAt), o = asMs(game.observedFinishedAt), s = asMs(game.scheduledAt);
    if (isMs(c)) return { ms: c, basis: "actual-completion" };
    if (isMs(o)) return { ms: o, basis: "observed-finished" };
    if (isMs(s)) return { ms: s + COMPLETION_BOUND_MS, basis: "scheduled-start-plus-bound" };
    return { ms: null, basis: "unknown" };
  }

  /* Build the exact as-of window for one team.
     games: [{id, scheduledAt, completedAt?, observedFinishedAt?, competitionId?, final:true,
              scored, allowed, periods?:{q1:[s,a],...}}] (any order, any provider)
     opts:  {cutoffMs (required), n (default 10), competitionId (optional exact scope),
             excludeEventId, period ("ft"|"h1"|"q1".. default "ft")}
     Status: COMPLETE (exactly n), PARTIAL (1..n-1), EMPTY (0). Never pads, never
     fabricates, never mixes a period from the full-game score. */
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
      var order = isMs(asMs(g.completedAt)) ? asMs(g.completedAt) : isMs(asMs(g.scheduledAt)) ? asMs(g.scheduledAt) : av.ms;
      eligible.push({ id: id, orderMs: order, availableAt: av.ms, availabilityBasis: av.basis, scored: sc, allowed: al, competitionId: g.competitionId == null ? null : String(g.competitionId) });
    });
    eligible.sort(function (a, b) { return b.orderMs - a.orderMs || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0); });
    var seen = {}, out = [];
    for (var i = 0; i < eligible.length && out.length < n; i++) {
      if (seen[eligible[i].id]) continue;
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

  /* ------------------------------------------------------------------ record intake */

  function eventKeyOf(b) {
    var lg = lower(b && b.league) || "unknown";
    var id = b && (b.eventIdVerified && b.eventId ? b.eventId : b.eventKey || b.eventId || b.id);
    return lg + "|" + String(id == null ? "" : id);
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
  function seriesOf(b, mk) {
    var s = b && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk];
    if (!s || typeof s !== "object") return null;
    return { aS: finiteList(s.aS), aA: finiteList(s.aA), bS: finiteList(s.bS), bA: finiteList(s.bA), aH: finiteList(s.aH), bH: finiteList(s.bH) };
  }
  function seriesDepth(s) {
    if (!s) return 0;
    return Math.min(s.aS.length, s.aA.length, s.bS.length, s.bA.length);
  }

  /* Classify one saved market record. Hard problems QUARANTINE; missing-but-honest
     information makes it PARTIAL; records that cannot be placed in time are
     UNREPAIRABLE; everything else is VERIFIED. */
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
    var res = resultOf(m), act = num(m && m.actualValue), line = num(m && m.line), side = sideOf(m);
    if (res && act === null) hard.push("result_without_actual_value");
    if (res && act !== null && line !== null && (side === "OVER" || side === "UNDER") && String(m.decision || "").toUpperCase() !== "NO PLAY" && String(m.marketKey || m.market || "").toLowerCase() !== "w_ou") { /* [AUDIT-LOCKED #236] owner-authorised 2026-12-16: Winner & Total is graded by the joint evaluator, never as a plain total. */
      var expect = act === line ? "PUSH" : ((side === "OVER") === (act > line) ? "WIN" : "LOSS");
      if (expect !== res) hard.push("grading_mismatch");
    }
    if (!(b && b.eventIdentityVerified === true)) partial.push("event_identity_unverified");
    if (!competitionOf(b)) partial.push("competition_id_missing");
    if (line === null) partial.push("no_market_line");
    if (num(m && m.odds) === null) partial.push("no_price");
    var s = seriesOf(b, mk), depth = seriesDepth(s);
    if (!s) partial.push("no_captured_input_series");
    else if (depth < WINDOW) partial.push(depth >= 5 ? "series_last5_only" : "series_short");
    if (hard.length) return { status: STATUS.QUARANTINED, reasons: hard.concat(partial) };
    reasons = partial;
    var corePartial = reasons.filter(function (r) { return r !== "no_price"; });
    return { status: corePartial.length ? STATUS.PARTIAL : STATUS.VERIFIED, reasons: reasons, seriesDepth: depth };
  }

  /* Flatten saved BBAL batches into one evidence row per market record. Only the latest
     capture per event+market is kept (re-runs of the same game are not independent). */
  /* Rebuilt records before V3 cut their windows with store times in seconds against a cutoff
     in milliseconds, so later games could leak in. Only V3 rebuilds are evidence; the legacy
     record of the same game stays in use until its V3 rebuild exists. */
  var RECON_OK = { "BB-L10-RECONSTRUCT-V4": 1 }; /* [AUDIT-LOCKED #241] V4 = regulation-only rows; V1-V3 are ignored */
  function reconstructionUsable(b) {
    if (!b || b.reconstructed !== true) return true;
    var v = b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || "";
    return RECON_OK[v] === 1;
  }
  function flatten(batches, opts) {
    opts = opts || {};
    var latest = {};
    (Array.isArray(batches) ? batches : []).forEach(function (b) {
      if (!b || !Array.isArray(b.markets)) return;
      if (!reconstructionUsable(b)) return;
      var ek = eventKeyOf(b);
      b.markets.forEach(function (m) {
        if (!m) return;
        var mk = lower(m.marketKey);
        var key = ek + "|" + mk;
        var cap = num(b.capturedAtMs) || 0, ev = num(b.eventDateMs);
        /* A re-run after tip-off must not displace the last genuine pregame capture:
           pregame captures always rank above in-game ones, then the latest wins. */
        var pre = isMs(ev) && cap > 0 && cap < ev ? 1 : 0;
        /* a record carrying captured/reconstructed input series beats a series-less record of
           the same prediction (BB-L10-RECONSTRUCT-V1 rebuilds legacy tracker games) */
        var ser = b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series[mk] ? (b.omegaCtx.venue ? 2 : 1) : 0;
        var cur = latest[key];
        if (!cur || pre > cur.pre || (pre === cur.pre && (ser > cur.ser || (ser === cur.ser && cap > cur.cap)))) latest[key] = { b: b, m: m, cap: cap, pre: pre, ser: ser };
      });
    });
    var rows = [];
    Object.keys(latest).sort().forEach(function (key) {
      var b = latest[key].b, m = latest[key].m, mk = lower(m.marketKey);
      var q = classifyRecord(b, m);
      var series = seriesOf(b, mk);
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
        winProbability: num(m.winProbability),
        confidence: String(m.confidence || "UNRATED").toUpperCase(),
        odds: num(m.odds),
        result: resultOf(m),
        actual: num(m.actualValue),
        settled: !!resultOf(m) && num(m.actualValue) !== null,
        /* observed = the final value is known, graded or not. Line-less NO PLAY rows (kept
           since 2026-12-14 for accuracy research) settle as OBSERVED: they count for
           projection accuracy, never for betting outcomes. */
        observed: num(m.actualValue) !== null && (!!resultOf(m) || String(m.result || "").toUpperCase() === "OBSERVED"),
        forecastOnly: m.forecastOnly === true || (num(m.line) === null && String(m.decision || "").toUpperCase() === "NO PLAY"),
        leagueAllowed: m.leagueAllowed !== false,
        modelVersion: m.modelVersion || b.modelVersion || null,
        configFingerprint: m.configFingerprint || null,
        series: series,
        seriesDepth: seriesDepth(series),
        quality: q.status,
        qualityReasons: q.reasons,
        shadowVeto: m.features && m.features.bbBrShadowVeto ? String(m.features.bbBrShadowVeto) : null,
        /* The evidence-promoted setting that was live for this pick (canary/champion arm), if
           any. Replay subtracts THIS, not the default baseline, so promoted picks replay
           correctly. */
        liveCfg: parseCfg(m.features && m.features.bbEvLiveCfg),
        /* BB-ADV-V1: the advanced (possessions x efficiency) projection captured with the pick, the projection it was
           compared against, and the blend correction that was live (0 when none) */
        advProjection: num(m.features && m.features.bbAdvProjection),
        advBase: num(m.features && m.features.bbAdvBase),
        advCorrection: num(m.features && m.features.bbAdvCorrection) || 0,
        advW: num(m.features && m.features.bbAdvW) || 0,
        liveArm: m.features && m.features.bbEvArm ? String(m.features.bbEvArm) : null,
        shadowSlate: !!(b && b.shadowSlate === true),
        reconstructed: !!(b && b.reconstructed === true),
        venue: b && b.omegaCtx && b.omegaCtx.venue ? b.omegaCtx.venue : null
      });
    });
    return rows;
  }

  /* ------------------------------------------------------------------ coverage */

  function tierOf(nVerifiedEvents) {
    if (nVerifiedEvents >= TIERS.promotion) return "PROMOTION_READY";
    if (nVerifiedEvents >= TIERS.validation) return "VALIDATION_READY";
    if (nVerifiedEvents >= TIERS.research) return "RESEARCH_READY";
    return "COLLECTING";
  }

  /* League × competition × market coverage, counting unique events separately from
     market rows (one game produces many related rows, not many independent games). */
  function coverageMatrix(rows) {
    var scopes = {};
    function bucket(key, league, comp, market) {
      return scopes[key] || (scopes[key] = {
        scope: key, league: league, competitionId: comp, market: market,
        rows: 0, events: {}, settledEvents: {}, verifiedSettledEvents: {},
        play: 0, noPlay: 0, wins: 0, losses: 0, pushes: 0,
        withLine: 0, withPrice: 0, l10Complete: 0, l5Only: 0,
        verified: 0, partial: 0, quarantined: 0, unrepairable: 0, disabledScopeRows: 0
      });
    }
    var reasonTotals = {};
    rows.forEach(function (r) {
      [["league", r.league + "|*|" + r.market, r.league, null],
       ["comp", r.league + "|" + (r.competitionId || "?") + "|" + r.market, r.league, r.competitionId]].forEach(function (lv) {
        var s = bucket(lv[1], lv[2], lv[3], r.market);
        s.rows++;
        s.events[r.eventKey] = 1;
        if (r.decision === "NO PLAY") s.noPlay++; else s.play++;
        if (r.line !== null) s.withLine++;
        if (r.odds !== null) s.withPrice++;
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
        withLine: s.withLine, withPrice: s.withPrice, l10Complete: s.l10Complete, l5Only: s.l5Only,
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
    return {
      totals: {
        rows: rows.length, uniqueEvents: Object.keys(uniq).length,
        settledEvents: Object.keys(settledUniq).length, verifiedSettledEvents: Object.keys(verifiedSettledUniq).length,
        byStatus: byStatus, qualityReasonCounts: reasonTotals
      },
      tiers: TIERS,
      scopes: list
    };
  }

  /* ------------------------------------------------------------------ replay */

  /* Counterfactual core projection. Mirrors the LIVE recent-form formula (verified in a
     headless run of index.html on 2026-12-14): per-side mean over the newest `window`
     games using bbL10RecencyBlendMean — flat mean pulled toward a lambda^i recency mean by
     n/(n+2) (lambda 0 = flat mean) — then a 50/50 offence/opponent-defence blend and the
     H2H share ramp n/(n+5). Window, lambda, offence weight and H2H cap are the testable
     parameters.  cfg: {window:5|10, wOff:0..1, hCap:0..1, lam:[0,0.95]} */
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
    if (mk === "team_a" || /_team_a$/.test(mk)) return A;
    if (mk === "team_b" || /_team_b$/.test(mk)) return B;
    if (mk === "winner" || mk === "handicap") return A - B;
    return A + B;
  }

  /* The live champion as the replica knows it: Last-10 window (owner order 2026-12-14,
     BB_LIVE_FORM_WINDOW), recency blend lambda 0.8 (bbRecencyBlendLambdaFor default),
     50/50 offence/defence, H2H cap 0.35 with the n/(n+5) ramp. A promoted CHAMPION
     replaces this via opts.baseline. */
  var LIVE_BASELINE = Object.freeze({ window: 10, wOff: 0.5, hCap: 0.35, lam: 0.8 });

  /* Replay mode B (counterfactual) uses DELTA replay: candidate projection =
     stored live projection + (replica(candidate) - replica(baseline)). Every other live
     adjustment (home court, injuries, pace, schedule strength, learner corrections) stays
     exactly as it was at prediction time; only the tested parameter changes. */
  function parseCfg(v) {
    if (!v) return null;
    var o = v;
    if (typeof v === "string") { try { o = JSON.parse(v); } catch (_e) { return null; } }
    if (!o || typeof o !== "object") return null;
    var w = Number(o.window), off = Number(o.wOff), h = Number(o.hCap), lam = Number(o.lam || 0);
    if (!(w === 5 || w === 10) || !(off >= 0 && off <= 1) || !(h >= 0 && h <= 1) || !(lam >= 0 && lam <= 0.95)) return null;
    return { window: w, wOff: off, hCap: h, lam: lam };
  }
  function deltaReplay(row, cfg) {
    var base = row.baseProjection;
    if (base === null) return NaN;
    var rb = coreProjection(row.series, row.market, row.liveCfg || LIVE_BASELINE), rc = coreProjection(row.series, row.market, cfg);
    if (!isFinite(rb) || !isFinite(rc)) return NaN;
    return base + (rc - rb);
  }

  /* Replay mode A (parity): how closely the replica's baseline reproduces the stored
     live projection. Large gaps mean the stored projection carries adjustments the
     replica does not model — reported honestly, never hidden. */
  function replayParity(rows, tolerancePts) {
    var tol = tolerancePts == null ? 1.5 : tolerancePts;
    var byMarket = {};
    rows.forEach(function (r) {
      if (TOTAL_MARKETS.indexOf(r.market) < 0 || !r.series || r.baseProjection === null) return;
      var p = coreProjection(r.series, r.market, LIVE_BASELINE);
      if (!isFinite(p)) return;
      var d = Math.abs(p - r.baseProjection);
      var s = byMarket[r.market] || (byMarket[r.market] = { n: 0, within: 0, diffs: [] });
      s.n++; if (d <= tol) s.within++; s.diffs.push(d);
    });
    var out = {};
    Object.keys(byMarket).sort().forEach(function (mk) {
      var s = byMarket[mk];
      s.diffs.sort(function (a, b) { return a - b; });
      out[mk] = { n: s.n, withinTolerance: s.within, rate: round(s.within / s.n, 3), medianAbsDiff: round(s.diffs[Math.floor(s.diffs.length / 2)], 2), tolerance: tol };
    });
    return out;
  }

  /* ------------------------------------------------------------------ splits */

  /* Chronological split over whole events. */
  function chronoSplit(rows) {
    var evMs = {};
    rows.forEach(function (r) { if (!(r.eventKey in evMs) || r.eventMs < evMs[r.eventKey]) evMs[r.eventKey] = r.eventMs; });
    var events = Object.keys(evMs).sort(function (a, b) { return evMs[a] - evMs[b] || (a < b ? -1 : 1); });
    var n = events.length, c1 = Math.floor(n * SPLIT.train), c2 = Math.floor(n * (SPLIT.train + SPLIT.validation));
    var part = {};
    events.forEach(function (e, i) { part[e] = i < c1 ? "train" : i < c2 ? "validation" : "forward"; });
    var out = { train: [], validation: [], forward: [], boundaries: { trainEndMs: c1 > 0 ? evMs[events[c1 - 1]] : null, validationEndMs: c2 > 0 ? evMs[events[c2 - 1]] : null }, events: n };
    rows.forEach(function (r) { out[part[r.eventKey]].push(r); });
    return out;
  }

  /* Per-event mean of a per-row value (one game = one unit of evidence). */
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

  /* ------------------------------------------------------------------ projection lab */

  function candidateGrid() {
    var out = [];
    [5, 10].forEach(function (w) {
      [0.3, 0.4, 0.5, 0.6, 0.7].forEach(function (o) {
        [0, 0.15, 0.25, 0.35, 0.5].forEach(function (h) {
          [0, 0.7, 0.8, 0.9].forEach(function (lam) { out.push({ window: w, wOff: o, hCap: h, lam: lam }); });
        });
      });
    });
    return out;
  }
  function cfgId(c) { return "w" + c.window + "_off" + c.wOff + "_h2h" + c.hCap + "_lam" + (c.lam || 0); }
  function sameCfg(a, b) { return a.window === b.window && a.wOff === b.wOff && a.hCap === b.hCap && (a.lam || 0) === (b.lam || 0); }

  /* Forecast experiment for one scope: does any candidate blend reduce absolute error on
     unseen later games? Selection on TRAIN, confirmation on VALIDATION with Holm across the
     shortlisted candidates, final check on FORWARD. */
  function projectionExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var usable = rows.filter(function (r) {
      return r.observed && r.quality !== STATUS.QUARANTINED && r.quality !== STATUS.UNREPAIRABLE &&
        TOTAL_MARKETS.indexOf(r.market) >= 0 && r.series && r.seriesDepth >= 5 && r.baseProjection !== null;
    });
    var nEvents = Object.keys(usable.reduce(function (a, r) { a[r.eventKey] = 1; return a; }, {})).length;
    var result = { scope: scopeLabel, experiment: "projection_blend", events: nEvents, rows: usable.length, baseline: cfgId(opts.baseline || LIVE_BASELINE), status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [] };
    if (nEvents < TIERS.research) { result.reasons.push("needs >= " + TIERS.research + " settled events with captured inputs (has " + nEvents + ")"); return result; }
    var split = chronoSplit(usable);
    var champion = opts.baseline || LIVE_BASELINE;
    var grid = (opts.grid || candidateGrid()).filter(function (c) { return !sameCfg(c, champion); });
    var needs10 = split.train.filter(function (r) { return r.seriesDepth >= 10; }).length;
    function absErr(r, c) { var p = deltaReplay(r, c); return isFinite(p) ? Math.abs(p - r.actual) : NaN; }
    function pairedDiffs(part, c) {
      return perEvent(part, function (r) {
        var e1 = absErr(r, c), e0 = absErr(r, champion);
        return isFinite(e1) && isFinite(e0) ? e1 - e0 : NaN;
      });
    }
    var baseTrainMae = mean(perEvent(split.train, function (r) { return absErr(r, champion); }));
    var scored = grid.map(function (c) {
      var d = pairedDiffs(split.train, c);
      return { cfg: c, id: cfgId(c), trainN: d.length, trainDelta: mean(d) };
    }).filter(function (s) { return s.trainN >= Math.max(30, Math.floor(TIERS.research * 0.6 * 0.5)) && isFinite(s.trainDelta) && s.trainDelta < 0; });
    scored.sort(function (a, b) { return a.trainDelta - b.trainDelta || (a.id < b.id ? -1 : 1); });
    var shortlist = scored.slice(0, 3);
    result.searched = grid.length;
    result.trainBaselineMae = round(baseTrainMae, 3);
    result.window10CoverageTrainRows = needs10;
    if (!shortlist.length) { result.status = PROMOTION.REJECTED; result.reasons.push("no candidate improved the training period"); return result; }
    var valTests = shortlist.map(function (s) {
      var d = pairedDiffs(split.validation, s.cfg);
      var bs = clusteredBootstrap(d, { seed: scopeLabel + "|val|" + s.id });
      return { id: s.id, cfg: s.cfg, trainDelta: round(s.trainDelta, 3), valN: bs.n, valDelta: round(bs.mean, 3), valCI: [round(bs.lo, 3), round(bs.hi, 3)], p: pNotBetter(d) };
    });
    /* The shortlist was selected on TRAIN only; VALIDATION is independent data, so the
       family tested on it is the shortlist. Holm across that family. */
    var family = valTests.length;
    var adj = holm(valTests.map(function (x) { return x.p; }));
    valTests.forEach(function (x, i) { x.p = round(x.p, 6); x.pHolm = round(adj[i], 6); });
    var best = valTests.filter(function (t) { return t.valN >= 20 && t.valDelta < 0 && t.valCI[1] < 0; }).sort(function (a, b) { return a.pHolm - b.pHolm || a.valDelta - b.valDelta; })[0];
    result.validation = valTests;
    if (!best) { result.status = PROMOTION.REJECTED; result.reasons.push("best training candidates failed the unseen validation period"); return result; }
    var fd = pairedDiffs(split.forward, best.cfg);
    var fb = clusteredBootstrap(fd, { seed: scopeLabel + "|fwd|" + best.id });
    result.candidate = best.id;
    result.candidateCfg = best.cfg;
    result.forward = { n: fb.n, delta: round(fb.mean, 3), ci: [round(fb.lo, 3), round(fb.hi, 3)] };
    if (best.pHolm > ALPHA) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("validation improvement not yet significant after multiple-testing correction (Holm p=" + round(best.pHolm, 4) + ", shortlist " + family + " of " + grid.length + " searched)");
    } else if (!(fb.n >= 20 && fb.mean < 0)) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("forward period not yet confirming (n=" + fb.n + ")");
    } else if (nEvents < TIERS.validation) {
      result.status = PROMOTION.PROMISING;
      result.reasons.push("passed every statistical test but the scope has " + nEvents + " settled events; VALIDATED needs >= " + TIERS.validation);
    } else {
      result.status = PROMOTION.VALIDATED;
      result.reasons.push("improved training, survived validation after Holm correction, and held on the forward period");
    }
    return result;
  }

  /* ------------------------------------------------------------------ threshold lab */

  function rowWin(r) { return r.result === "WIN" ? 1 : r.result === "LOSS" ? 0 : null; }

  /* Would the projection have won against the line on its own side? Used for counterfactual
     threshold policies: every settled row with a line, edge and actual counts, PLAY or NO
     PLAY, because the policy being tested decides which ones would have been played. */
  function sideOutcome(r) {
    if (r.line === null || r.actual === null || r.edge === null || r.edge === 0) return null;
    if (TOTAL_MARKETS.indexOf(r.market) < 0) return null;
    if (r.actual === r.line) return "PUSH";
    var over = r.edge > 0;
    return (over === (r.actual > r.line)) ? "WIN" : "LOSS";
  }

  var THRESHOLD_GRID = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 9, 10, 12];
  /* BB-EVIDENCE-POOLED-V1 (20 Dec 2026, owner: "Nothing is live yet with all this games we already have?"): the
     reference price for a record without a captured SportyBet price is 1.80, below the usual 1.85-1.95 main-line
     price, so a policy that is profitable at 1.80 is profitable at the real price too. It used to be 1.909 (-110),
     which flattered unpriced records, and a profitable result at the reference could never be promoted at all, while
     10,404 of 11,085 records have no captured price. Real prices are always used when captured. */
  var REFERENCE_ODDS = 1.80;
  var REF_LABEL = "1.80";

  function policyStats(rows, t) {
    var w = 0, l = 0, p = 0, profit = 0, priced = 0, perEv = {};
    rows.forEach(function (r) {
      if (Math.abs(r.edge) < t) return;
      var o = sideOutcome(r);
      if (!o) return;
      if (o === "PUSH") { p++; return; }
      var odds = r.odds !== null && r.odds > 1 ? r.odds : null;
      var ret = o === "WIN" ? (odds ? odds - 1 : REFERENCE_ODDS - 1) : -1;
      if (odds) priced++;
      if (o === "WIN") w++; else l++;
      profit += ret;
      var e = perEv[r.eventKey] || (perEv[r.eventKey] = { s: 0, n: 0 });
      e.s += ret; e.n++;
    });
    var n = w + l;
    return { t: t, n: n, wins: w, losses: l, pushes: p, hitRate: n ? w / n : NaN, roi: n ? profit / n : NaN, pricedShare: n ? priced / n : 0, perEventReturns: Object.keys(perEv).sort().map(function (k) { return perEv[k].s / perEv[k].n; }) };
  }

  function thresholdExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    var usable = rows.filter(function (r) { return r.settled && r.quality !== STATUS.QUARANTINED && r.quality !== STATUS.UNREPAIRABLE && sideOutcome(r) !== null; });
    var nEvents = Object.keys(usable.reduce(function (a, r) { a[r.eventKey] = 1; return a; }, {})).length;
    var res = { scope: scopeLabel, experiment: "edge_threshold", events: nEvents, currentThreshold: opts.currentThreshold == null ? null : opts.currentThreshold, status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [] };
    if (nEvents < TIERS.research) { res.reasons.push("needs >= " + TIERS.research + " settled events with line, edge and actual (has " + nEvents + ")"); return res; }
    var split = chronoSplit(usable);
    var minPlays = Math.max(25, Math.floor(split.train.length * 0.05));
    var GRID = opts.grid || THRESHOLD_GRID;
    if (opts.experiment) res.experiment = opts.experiment;
    var trainCurve = GRID.map(function (t) { var s = policyStats(split.train, t); return { t: t, n: s.n, hitRate: round(s.hitRate, 4), roi: round(s.roi, 4), pricedShare: round(s.pricedShare, 3) }; });
    res.trainCurve = trainCurve;
    var feasible = trainCurve.filter(function (c) { return c.n >= minPlays && isFinite(c.roi); });
    if (!feasible.length) { res.status = PROMOTION.REJECTED; res.reasons.push("no threshold produced enough training plays"); return res; }
    /* Objective: total return per available opportunity (ROI x coverage), so a threshold
       that wins 65% on one pick a month does not beat a reliably profitable policy. */
    var total = split.train.length || 1;
    feasible.forEach(function (c) { c.utility = c.roi * c.n / total; });
    feasible.sort(function (a, b) { return b.utility - a.utility || a.t - b.t; });
    var chosen = feasible[0].t;
    var v = policyStats(split.validation, chosen), f = policyStats(split.forward, chosen);
    var vb = clusteredBootstrap(v.perEventReturns, { seed: scopeLabel + "|thr|val|" + chosen });
    var fb = clusteredBootstrap(f.perEventReturns, { seed: scopeLabel + "|thr|fwd|" + chosen });
    res.chosenThreshold = chosen;
    res.validation = { n: v.n, hitRate: round(v.hitRate, 4), roi: round(v.roi, 4), roiCI: [round(vb.lo, 4), round(vb.hi, 4)], pricedShare: round(v.pricedShare, 3) };
    res.forward = { n: f.n, hitRate: round(f.hitRate, 4), roi: round(f.roi, 4), roiCI: [round(fb.lo, 4), round(fb.hi, 4)] };
    res.priceBasis = v.pricedShare >= 0.9 ? "ACTUAL_PRICES" : v.pricedShare > 0 ? "MIXED_ACTUAL_AND_REFERENCE_" + REF_LABEL : "REFERENCE_" + REF_LABEL + "_ONLY";
    /* Family = number of thresholds screened. A positive ROI lower bound at alpha/family is
       required (Bonferroni on the CI; conservative and simple to audit). */
    var family = feasible.length;
    var vbStrict = clusteredBootstrap(v.perEventReturns, { seed: scopeLabel + "|thr|val|strict|" + chosen, alpha: ALPHA / family });
    res.validation.roiStrictLower = round(vbStrict.lo, 4);
    if (res.priceBasis !== "ACTUAL_PRICES") res.reasons.push("records without a captured price are valued at the conservative " + REF_LABEL + " reference (below the usual main-line price)");
    if (v.n < 20) { res.status = PROMOTION.PROMISING; res.reasons.push("too few validation plays (" + v.n + ")"); }
    else if (!(vbStrict.lo > 0)) { res.status = res.validation.roi > 0 ? PROMOTION.PROMISING : PROMOTION.REJECTED; res.reasons.push("validation ROI lower bound not above zero after correcting for " + family + " thresholds tried"); }
    else if (!(f.n >= 15 && f.roi > 0)) { res.status = PROMOTION.PROMISING; res.reasons.push("forward period not yet confirming"); }
    else if (nEvents < TIERS.validation) { res.status = PROMOTION.PROMISING; res.reasons.push("passed every statistical test but the scope has " + nEvents + " settled events; VALIDATED needs >= " + TIERS.validation); }
    else { res.status = PROMOTION.VALIDATED; res.reasons.push(res.priceBasis === "ACTUAL_PRICES" ? "profitable on unseen validation and forward games at actual prices" : "profitable on unseen validation and forward games, valuing unpriced records at the conservative " + REF_LABEL + " reference"); }
    return res;
  }

  /* BB-EVIDENCE-POOLED-V1: one league x market scope rarely reaches the 60 settled games research needs (126 leagues
     x 10 markets; the best had 106), so 1,055 of 1,059 threshold experiments were INSUFFICIENT_EVIDENCE. This test
     pools every league of one market on a scale-free rule: play when |edge| >= m x that league's own threshold (the
     base threshold the live engine used for the pick). The same chronological train / validation / forward split, the
     same Bonferroni-corrected lower bound, the same forward check and the same 150-game floor apply; only the sample
     is larger. A league's own threshold promotion, when it has one, always takes precedence. */
  /* slim record shape version: 2 = markets keep baseThreshold (the evidence job re-reads older saved copies once) */
  var SLIM_VERSION = 2;
  /* ------------------------------------------------------------------ advanced-stats lab (BB-ADV-V1) */

  /* Owner order: use the advanced stats. The advanced projection (pace x offensive/defensive rating from verified box
     scores: NBA, G League, NCAA men and women through ESPN; EuroLeague and EuroCup through their own feed) is tested
     as a blend: candidate = current + w x (advanced - current). w is chosen on TRAIN, confirmed on VALIDATION with Holm
     across the shortlist, checked on FORWARD; pooled over leagues per market, so few candidates are tried. Rows carry
     the projection that was live; a live blend is taken out first, so replay compares like with like. */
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
    var usable = rows.filter(function (r) {
      return r.observed && r.actual !== null && r.quality !== STATUS.QUARANTINED && r.quality !== STATUS.UNREPAIRABLE &&
        ADV_MARKETS.indexOf(r.market) >= 0 && r.advProjection !== null && r.advBase !== null && r.projection !== null;
    });
    var nEvents = Object.keys(usable.reduce(function (a, r) { a[r.eventKey] = 1; return a; }, {})).length;
    var result = { scope: scopeLabel, experiment: "advanced_blend", events: nEvents, rows: usable.length, currentW: cur, status: PROMOTION.INSUFFICIENT_EVIDENCE, reasons: [] };
    if (nEvents < TIERS.research) { result.reasons.push("needs >= " + TIERS.research + " settled games with an advanced projection (has " + nEvents + ")"); return result; }
    var split = chronoSplit(usable);
    function err(r, w) { var p = advReplay(r, w); return isFinite(p) ? Math.abs(p - r.actual) : NaN; }
    function diffs(part, w) { return perEvent(part, function (r) { var a = err(r, w), b = err(r, cur); return isFinite(a) && isFinite(b) ? a - b : NaN; }); }
    result.trainBaselineMae = round(mean(perEvent(split.train, function (r) { return err(r, cur); })), 3);
    result.trainAdvancedMae = round(mean(perEvent(split.train, function (r) { return err(r, 1); })), 3);
    var scored = ADV_GRID.filter(function (w) { return w !== cur; }).map(function (w) { var d = diffs(split.train, w); return { w: w, id: "adv_w" + w, trainN: d.length, trainDelta: mean(d) }; })
      .filter(function (x) { return x.trainN >= 30 && isFinite(x.trainDelta) && x.trainDelta < 0; })
      .sort(function (a, b) { return a.trainDelta - b.trainDelta || a.w - b.w; });
    var shortlist = scored.slice(0, 3);
    result.searched = ADV_GRID.length;
    if (!shortlist.length) { result.status = PROMOTION.REJECTED; result.reasons.push("blending in the advanced projection did not cut the error on the training games"); return result; }
    var valTests = shortlist.map(function (x) {
      var d = diffs(split.validation, x.w), bs = clusteredBootstrap(d, { seed: scopeLabel + "|adv|val|" + x.id });
      return { id: x.id, w: x.w, trainDelta: round(x.trainDelta, 3), valN: bs.n, valDelta: round(bs.mean, 3), valCI: [round(bs.lo, 3), round(bs.hi, 3)], p: pNotBetter(d) };
    });
    var adj = holm(valTests.map(function (x) { return x.p; }));
    valTests.forEach(function (x, i) { x.p = round(x.p, 6); x.pHolm = round(adj[i], 6); });
    result.validation = valTests;
    var best = valTests.filter(function (t) { return t.valN >= 20 && t.valDelta < 0 && t.valCI[1] < 0; }).sort(function (a, b) { return a.pHolm - b.pHolm || a.valDelta - b.valDelta; })[0];
    if (!best) { result.status = PROMOTION.REJECTED; result.reasons.push("the training improvement did not hold on the unseen validation games"); return result; }
    var fd = diffs(split.forward, best.w), fb = clusteredBootstrap(fd, { seed: scopeLabel + "|adv|fwd|" + best.id });
    result.candidate = best.id; result.chosenW = best.w;
    result.forward = { n: fb.n, delta: round(fb.mean, 3), ci: [round(fb.lo, 3), round(fb.hi, 3)] };
    if (best.pHolm > ALPHA) { result.status = PROMOTION.PROMISING; result.reasons.push("validation improvement not yet significant after Holm correction (p=" + round(best.pHolm, 4) + ")"); }
    else if (!(fb.n >= 20 && fb.mean < 0)) { result.status = PROMOTION.PROMISING; result.reasons.push("forward period not yet confirming (n=" + fb.n + ")"); }
    else if (nEvents < TIERS.validation) { result.status = PROMOTION.PROMISING; result.reasons.push("passed every test but has " + nEvents + " settled games; VALIDATED needs >= " + TIERS.validation); }
    else { result.status = PROMOTION.VALIDATED; result.reasons.push("blend weight " + best.w + " cut the error on training games, survived validation after Holm correction and held on the forward period"); }
    return result;
  }

  var MULT_GRID = [0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.75, 2, 2.5];
  function relRows(rows) {
    return rows.filter(function (r) { return r.thrRef > 0 && r.edge !== null; }).map(function (r) { return Object.assign({}, r, { edge: r.edge / r.thrRef }); });
  }
  function thresholdMultExperiment(rows, scopeLabel, opts) {
    opts = opts || {};
    return thresholdExperiment(relRows(rows), scopeLabel, { currentThreshold: opts.currentMultiplier == null ? 1 : opts.currentMultiplier, grid: MULT_GRID, experiment: "edge_threshold_mult" });
  }

  /* ------------------------------------------------------------------ calibration & grades */

  function calibrationLab(rows) {
    var plays = rows.filter(function (r) { return r.settled && r.decision !== "NO PLAY" && r.winProbability !== null && r.winProbability >= 0 && r.winProbability <= 1 && rowWin(r) !== null; });
    var res = { n: plays.length, brier: null, logLoss: null, ece: null, bins: [], grades: [] };
    if (!plays.length) return res;
    var b = 0, ll = 0;
    var bins = [];
    for (var i = 0; i < 10; i++) bins.push({ lo: i / 10, hi: (i + 1) / 10, n: 0, sumP: 0, wins: 0 });
    plays.forEach(function (r) {
      var p = clamp(r.winProbability, 1e-6, 1 - 1e-6), y = rowWin(r);
      b += (p - y) * (p - y);
      ll += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
      var k = Math.min(9, Math.floor(r.winProbability * 10));
      bins[k].n++; bins[k].sumP += r.winProbability; bins[k].wins += y;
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
    rows.forEach(function (r) {
      if (!r.settled || r.decision === "NO PLAY" || rowWin(r) === null) return;
      var g = byGrade[r.confidence] || (byGrade[r.confidence] = { w: 0, n: 0, priced: 0, profit: 0 });
      g.n++; g.w += rowWin(r);
      if (r.odds !== null && r.odds > 1) { g.priced++; g.profit += rowWin(r) ? r.odds - 1 : -1; }
    });
    res.grades = Object.keys(byGrade).sort().map(function (k) {
      var g = byGrade[k], ci = wilson(g.w, g.n);
      return { grade: k, n: g.n, hitRate: round(g.w / g.n, 4), ci: [round(ci[0], 4), round(ci[1], 4)], pricedN: g.priced, pricedROI: g.priced ? round(g.profit / g.priced, 4) : null };
    });
    return res;
  }

  /* Break-even probability and EV at a decimal price — the reason "60% = Grade A" cannot be
     a fixed rule: at 1.60 a 60% pick loses money, at 1.90 it makes money. */
  function breakEven(decimalOdds) { var o = num(decimalOdds); return o && o > 1 ? 1 / o : null; }
  function expectedValue(prob, decimalOdds) { var o = num(decimalOdds), p = num(prob); return o && o > 1 && p !== null ? p * o - 1 : null; }
  function noVig(overOdds, underOdds) {
    var a = num(overOdds), b = num(underOdds);
    if (!(a > 1 && b > 1)) return null;
    var ia = 1 / a, ib = 1 / b, s = ia + ib;
    return { over: ia / s, under: ib / s, overround: s - 1 };
  }

  /* ------------------------------------------------------------------ NO PLAY lab */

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
      var verdict = n < 30 ? "COLLECTING" : ci[1] < 0.5238 ? "BLOCK_IS_PROTECTIVE" : ci[0] > 0.5238 ? (s.learnable ? "BLOCK_MAY_BE_COSTING_WINS" : "HARD_GATE_KEPT_REGARDLESS") : "INCONCLUSIVE";
      return { category: s.category, learnable: s.learnable, blocked: s.n, gradable: s.gradable, counterfactualWins: s.wins, counterfactualLosses: s.losses, pushes: s.pushes, counterfactualHitRate: n ? round(s.wins / n, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
    });
  }

  /* ------------------------------------------------------------------ forensics */

  /* Post-game forensic report for one settled row. Labels: CONFIRMED_CAUSE,
     POSSIBLE_CAUSE, NO_EVIDENCE, DATA_MISSING. Never invents pace/shooting causes when
     those statistics were not captured. */
  function forensics(row, ctx) {
    ctx = ctx || {};
    var out = { key: row.key, market: row.market, result: row.result, findings: [] };
    if (!row.settled || row.projection === null || row.actual === null) { out.findings.push({ label: "DATA_MISSING", cause: "projection or actual missing" }); return out; }
    var resid = row.actual - row.projection;
    out.residual = round(resid, 2);
    var scopeSd = num(ctx.scopeResidualSd), scopeBias = num(ctx.scopeBias), biasCI = ctx.scopeBiasCI;
    if (row.quality === STATUS.QUARANTINED) out.findings.push({ label: "CONFIRMED_CAUSE", cause: "record failed a hard integrity check: " + row.qualityReasons.join(", ") });
    if (row.seriesDepth > 0 && row.seriesDepth < WINDOW) out.findings.push({ label: "POSSIBLE_CAUSE", cause: "prediction used only " + row.seriesDepth + " historical games (Last-10 incomplete)" });
    if (!row.series) out.findings.push({ label: "DATA_MISSING", cause: "no captured input series for this market" });
    if (scopeSd && Math.abs(resid) <= scopeSd) out.findings.push({ label: "NO_EVIDENCE", cause: "miss within one typical error (" + round(scopeSd, 1) + " pts): ordinary variance, not proof the settings were wrong" });
    if (scopeSd && Math.abs(resid) > 2 * scopeSd) out.findings.push({ label: "POSSIBLE_CAUSE", cause: "outlier game (" + round(Math.abs(resid) / scopeSd, 1) + " typical errors): check lineup, overtime and pace" });
    if (isFinite(scopeBias) && biasCI && (biasCI[0] > 0 || biasCI[1] < 0) && Math.sign(scopeBias) === Math.sign(resid)) {
      out.findings.push({ label: "CONFIRMED_CAUSE", cause: "systematic scope bias: this league/market under-projects by " + round(scopeBias, 2) + " pts on average (CI excludes zero)" });
    }
    if (row.line !== null && Math.abs(row.actual - row.line) < Math.abs(row.actual - row.projection) && Math.abs(row.projection - row.line) >= 3) {
      out.findings.push({ label: "POSSIBLE_CAUSE", cause: "the bookmaker line was closer to the result than the model: the market may have priced information the model lacks" });
    }
    out.findings.push({ label: "DATA_MISSING", cause: "possessions, shooting splits, turnovers, rebounds, free throws and lineups are not captured, so pace/efficiency causes cannot yet be tested" });
    return out;
  }

  /* Scope residual statistics with an event-clustered CI on the bias. */
  function residualProfile(rows) {
    var res = rows.filter(function (r) { return r.observed && r.projection !== null && r.actual !== null && TOTAL_MARKETS.indexOf(r.market) >= 0; });
    var perEv = perEvent(res, function (r) { return r.actual - r.projection; });
    var bs = clusteredBootstrap(perEv, { seed: "bias|" + perEv.length });
    var all = res.map(function (r) { return r.actual - r.projection; });
    return { n: res.length, events: perEv.length, bias: round(bs.mean, 3), biasCI: [round(bs.lo, 3), round(bs.hi, 3)], residualSd: round(sd(all), 3), mae: round(mean(all.map(Math.abs)), 3) };
  }

  /* ------------------------------------------------------------------ team & matchup memory */

  /* Team × market × side record, shrunk toward the league × market rate. Answers "how bad
     are we on this team in this market" without letting 4 games create a rule. */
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

  /* Exact matchup margin profile from completed games: P(margin >= k) for team A vs team B
     with Beta shrinkage toward the league-wide frequency of margins >= k. "Chicago beats
     Houston by 15+" is a margin-distribution question, not a win count. */
  function matchupMarginProfile(games, teamA, teamB, opts) {
    opts = opts || {};
    var ks = opts.ks || [1, 6, 11, 15, 20];
    var a = normName(teamA), b = normName(teamB);
    var all = [], pair = [];
    (Array.isArray(games) ? games : []).forEach(function (g) {
      var hs = num(g.homeScore), as = num(g.awayScore);
      if (hs === null || as === null) return;
      all.push(Math.abs(hs - as));
      var h = normName(g.home), w = normName(g.away);
      if (h === a && w === b) pair.push(hs - as);
      else if (h === b && w === a) pair.push(as - hs);
    });
    var k0 = opts.priorStrength == null ? 8 : opts.priorStrength;
    var rows = ks.map(function (k) {
      var leagueP = all.length ? all.filter(function (m) { return m >= k; }).length / all.length / 2 : 0.25;
      var hits = pair.filter(function (m) { return m >= k; }).length;
      return { k: k, meetings: pair.length, hits: hits, raw: pair.length ? round(hits / pair.length, 4) : null, shrunk: round((hits + k0 * leagueP) / (pair.length + k0), 4), leagueBase: round(leagueP, 4) };
    });
    return { teamA: teamA, teamB: teamB, meetings: pair.length, meanMargin: pair.length ? round(mean(pair), 2) : null, marginSd: pair.length > 1 ? round(sd(pair), 2) : null, winRate: pair.length ? round(pair.filter(function (m) { return m > 0; }).length / pair.length, 4) : null, thresholds: rows, reliability: pair.length >= 8 ? "USABLE" : pair.length >= 4 ? "THIN" : "TOO_FEW_MEETINGS" };
  }

  /* ------------------------------------------------------------------ shadow veto lab */

  /* The bbBr brain veto runs in SHADOW: the pick is still played and the veto is recorded.
     This scores what the veto WOULD have done: if the vetoed picks win at or above
     break-even, the veto would have been destroying value. */
  function shadowVetoLab(rows) {
    var w = 0, l = 0, p = 0, n = 0;
    rows.forEach(function (r) {
      if (!r.shadowVeto || r.decision === "NO PLAY") return;
      n++;
      if (!r.settled) return;
      if (r.result === "WIN") w++; else if (r.result === "LOSS") l++; else if (r.result === "PUSH") p++;
    });
    var d = w + l, ci = wilson(w, d);
    var verdict = d < 30 ? "COLLECTING" : ci[1] < 0.5238 ? "VETO_WOULD_HAVE_HELPED" : ci[0] > 0.5238 ? "VETO_WOULD_HAVE_COST_WINS" : "INCONCLUSIVE";
    return { flagged: n, settledDecisive: d, vetoedWins: w, vetoedLosses: l, pushes: p, hitRate: d ? round(w / d, 4) : null, ci: [round(ci[0], 4), round(ci[1], 4)], verdict: verdict };
  }

  /* ------------------------------------------------------------------ transport */

  /* Compact copy of a saved BBAL batch holding exactly the fields this engine reads. Used by
     the in-app runner (background thread) and by the scheduled server job, so both feed
     runAll() identical inputs. */
  function slimFeatures(f) {
    if (!f || typeof f !== "object") return null;
    var out = {}, any = false;
    ["bbBrShadowVeto", "bbEvLiveCfg", "bbEvArm", "bbEvCorrection", "bbEvThreshold", "bbAdvProjection", "bbAdvBase", "bbAdvCorrection", "bbAdvW", "bbAdvArm"].forEach(function (k) {
      if (f[k] != null && f[k] !== "") { out[k] = typeof f[k] === "object" ? JSON.stringify(f[k]) : f[k]; any = true; }
    });
    return any ? out : null;
  }
  function slimBatch(b) {
    if (!b || typeof b !== "object" || !Array.isArray(b.markets)) return null;
    var keep = {};
    var series = b.omegaCtx && b.omegaCtx.series;
    b.markets.forEach(function (m) {
      var mk = lower(m && m.marketKey);
      if (series && series[mk]) keep[mk] = series[mk];
    });
    return {
      slimV: SLIM_VERSION,
      id: b.id || null, league: b.league || null, eventId: b.eventId || null, eventIdVerified: !!b.eventIdVerified,
      eventKey: b.eventKey || null, eventDateMs: num(b.eventDateMs), capturedAtMs: num(b.capturedAtMs),
      competitionId: competitionOf(b), teamAName: b.teamAName || null, teamBName: b.teamBName || null,
      homeAwayReversedWarning: !!b.homeAwayReversedWarning, eventIdentityVerified: b.eventIdentityVerified === true,
      modelVersion: b.modelVersion || null, shadowSlate: b.shadowSlate === true, reconstructed: b.reconstructed === true,
      reconstructionVersion: b.reconstructionVersion || (b.reconstruction && b.reconstruction.version) || null,
      omegaCtx: Object.keys(keep).length ? (b.omegaCtx && b.omegaCtx.venue ? { series: keep, venue: b.omegaCtx.venue } : { series: keep }) : null,
      markets: b.markets.filter(Boolean).map(function (m) {
        return {
          marketKey: m.marketKey, line: num(m.line), projection: num(m.projection), baseProjection: num(m.baseProjection),
          edge: num(m.edge), baseThreshold: num(m.baseThreshold), side: m.side || null, pick: m.pick || null, originalPick: m.originalPick || null,
          decision: m.decision || null, reason: m.reason || "", gateClass: m.gateClass || null,
          winProbability: num(m.winProbability), confidence: m.confidence || null, odds: num(m.odds),
          result: m.result || null, actualValue: num(m.actualValue), leagueAllowed: m.leagueAllowed !== false,
          modelVersion: m.modelVersion || null, configFingerprint: m.configFingerprint || null,
          forecastOnly: m.forecastOnly === true,
          features: slimFeatures(m.features)
        };
      })
    };
  }

  /* ------------------------------------------------------------------ promotion */

  /* Promotion state machine. A candidate may only move forward one stage at a time and
     only when every required dimension passes. Hard gates are re-checked at every stage. */
  function evaluatePromotion(c) {
    c = c || {};
    var why = [];
    var hardOk = c.hardGatesOk !== false;
    if (!hardOk) return { status: PROMOTION.REJECTED, reasons: ["a hard safety gate failed: " + (c.hardGateFailure || "unspecified")] };
    var from = c.current || PROMOTION.RESEARCH;
    if (from === PROMOTION.REJECTED || from === PROMOTION.ROLLED_BACK) return { status: from, reasons: ["terminal state; a new candidate must start in RESEARCH"] };
    var forecastOk = c.forecast === "VALIDATED" || c.forecast === "NOT_APPLICABLE";
    var calibrationOk = c.calibrationNotWorse !== false;
    var bettingOk = c.betting === "VALIDATED" || c.betting === "NOT_APPLICABLE";
    var operationalOk = c.operationalOk !== false;
    if (from === PROMOTION.RESEARCH || from === PROMOTION.PROMISING) {
      if (c.forecast === "REJECTED" || c.betting === "REJECTED") return { status: PROMOTION.REJECTED, reasons: ["evidence contradicted the candidate"] };
      if (forecastOk && calibrationOk && bettingOk && operationalOk) return { status: PROMOTION.VALIDATED, reasons: ["forecast, calibration, betting and operational checks passed on unseen data"] };
      if (c.forecast === "PROMISING" || c.betting === "PROMISING") return { status: PROMOTION.PROMISING, reasons: ["early improvement; not yet proven on unseen data"] };
      return { status: from, reasons: ["insufficient evidence"] };
    }
    if (from === PROMOTION.VALIDATED) {
      if (c.authorizedForCanary === true) return { status: PROMOTION.CANARY, reasons: ["validated; limited forward canary authorized"] };
      return { status: PROMOTION.VALIDATED, reasons: ["awaiting canary authorization"] };
    }
    if (from === PROMOTION.CANARY) {
      var cm = c.canary || {};
      if (cm.verdict === "ROLLBACK") return { status: PROMOTION.ROLLED_BACK, reasons: ["forward canary deteriorated: " + (cm.reason || "")] };
      if (cm.verdict === "PASS" && c.authorizedForChampion === true) return { status: PROMOTION.CHAMPION, reasons: ["canary passed on fresh forward games"] };
      return { status: PROMOTION.CANARY, reasons: ["canary still collecting forward evidence"] };
    }
    if (from === PROMOTION.CHAMPION) {
      var mon = c.monitor || {};
      if (mon.verdict === "ROLLBACK") return { status: PROMOTION.ROLLED_BACK, reasons: ["champion monitoring deteriorated: " + (mon.reason || "")] };
      return { status: PROMOTION.CHAMPION, reasons: ["monitoring healthy"] };
    }
    return { status: from, reasons: why };
  }

  /* Forward canary monitor: per-event paired differences (candidate minus champion error,
     negative = candidate better) collected only AFTER promotion. */
  function canaryMonitor(perEventDiffs, opts) {
    opts = opts || {};
    var minN = opts.minEvents || 40;
    var bs = clusteredBootstrap(perEventDiffs, { seed: opts.seed || "canary" });
    if (bs.n < minN) return { verdict: "COLLECTING", n: bs.n, need: minN };
    if (bs.lo > 0) return { verdict: "ROLLBACK", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)], reason: "candidate significantly worse than the prior champion on fresh games" };
    if (bs.mean <= 0) return { verdict: "PASS", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)] };
    return { verdict: "WATCH", n: bs.n, mean: round(bs.mean, 3), ci: [round(bs.lo, 3), round(bs.hi, 3)] };
  }


  /* ------------------------------------------------------------------ live promotion (BB-EVIDENCE-PROMOTION-V1) */

  /* Owner order 2026-12-14: "let proven settings be allowed into live use". A setting goes
     live ONLY through this state machine, decided by the scheduled job from the full
     evidence set:
       VALIDATED experiment  -> CANARY (applied to a fixed 20% of games, chosen by event hash)
       CANARY  + >= 40 fresh games after promotion, not worse          -> CHAMPION (all games)
       CANARY/CHAMPION significantly worse on fresh games (CI excludes 0) -> ROLLED_BACK
     Fresh-game monitoring replays every observed game after the promotion, so it does not
     wait for the 20% arm alone. A rolled-back setting cannot return for 30 days. One canary
     per scope at a time. Unpriced records count at the conservative reference price (thresholdExperiment). */
  var PROMOTION_POLICY = Object.freeze({ canaryShare: 0.2, canaryMinEvents: 40, rollbackCooldownMs: 30 * 86400000, maxHistory: 12 });
  var PROMOTION_AUTHORITY = "owner order 2026-12-14: proven settings may go live (CANARY then CHAMPION, automatic rollback)";

  function hash32(str) {
    var h = 2166136261 >>> 0;
    str = String(str);
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h >>> 0;
  }
  /* Deterministic canary arm: the same game is always in the same arm on every device. */
  function canaryArm(eventKey, share) {
    var s = share == null ? PROMOTION_POLICY.canaryShare : share;
    return (hash32("bb-canary|" + String(eventKey)) % 10000) < Math.round(s * 10000) ? "CANARY" : "CONTROL";
  }
  function rowReturn(r, t) {
    if (!(Math.abs(r.edge) >= t)) return 0;
    var o = sideOutcome(r);
    if (!o || o === "PUSH") return 0;
    var odds = r.odds !== null && r.odds > 1 ? r.odds : REFERENCE_ODDS;
    return o === "WIN" ? odds - 1 : -1;
  }
  function rowReturnRel(r, m) { return r.thrRef > 0 && r.edge !== null ? rowReturn(Object.assign({}, r, { edge: r.edge / r.thrRef }), m) : 0; }
  function scopeRows(rows, scope) {
    var parts = String(scope).split("|"), lg = parts[0], mk = parts[1];
    return rows.filter(function (r) { return r.market === mk && (lg === "ALL" || r.league === lg); });
  }
  /* Per-event (candidate loss minus incumbent loss) on games observed after sinceMs.
     Negative = candidate better, the convention canaryMonitor expects. */
  function freshDiffs(rows, entry, sinceMs) {
    var fresh = scopeRows(rows, entry.scope).filter(function (r) { return r.eventMs > sinceMs; });
    if (entry.kind === "thrmult") {
      var oldM = entry.previous == null ? 1 : Number(entry.previous);
      return perEvent(fresh.filter(function (r) { return r.settled && r.thrRef > 0 && sideOutcome(r) !== null; }), function (r) { return -rowReturnRel(r, entry.value) + rowReturnRel(r, oldM); });
    }
    if (entry.kind === "threshold") {
      var oldT = entry.previous == null ? null : Number(entry.previous);
      if (!(oldT >= 0)) return [];
      return perEvent(fresh.filter(function (r) { return r.settled && sideOutcome(r) !== null; }), function (r) { return -rowReturn(r, entry.value) + rowReturn(r, oldT); });
    }
    if (entry.kind === "advanced") {
      var oldW = entry.previous == null ? 0 : Number(entry.previous);
      return perEvent(fresh.filter(function (r) { return r.observed && r.actual !== null && r.advProjection !== null && r.advBase !== null && r.quality !== STATUS.QUARANTINED; }), function (r) {
        var a = advReplay(r, entry.value), b = advReplay(r, oldW);
        return isFinite(a) && isFinite(b) ? Math.abs(a - r.actual) - Math.abs(b - r.actual) : NaN;
      });
    }
    var inc = entry.previous || LIVE_BASELINE;
    return perEvent(fresh.filter(function (r) { return r.observed && r.series && r.baseProjection !== null && r.quality !== STATUS.QUARANTINED; }), function (r) {
      var a = deltaReplay(r, entry.cfg), b = deltaReplay(r, inc);
      return isFinite(a) && isFinite(b) ? Math.abs(a - r.actual) - Math.abs(b - r.actual) : NaN;
    });
  }
  function promotionExplain(entry) {
    var ev = entry.evidence || {};
    if (entry.kind === "thrmult") {
      return "Edge thresholds for " + String(entry.scope).replace(/^ALL\|/, "every league's ") + " market set to " + entry.value + " x each league's own threshold (was " + (entry.previous == null ? 1 : entry.previous) +
        " x): validation ROI " + (ev.validationRoi != null ? (ev.validationRoi * 100).toFixed(1) + "%" : "?") + " on " + (ev.validationN || "?") + " unseen plays" + (ev.priceBasis && ev.priceBasis !== "ACTUAL_PRICES" ? " (unpriced plays valued at " + REF_LABEL + ")" : " at real prices") + ", forward ROI " +
        (ev.forwardRoi != null ? (ev.forwardRoi * 100).toFixed(1) + "%" : "?") + " on " + (ev.forwardN || "?") + " later plays.";
    }
    if (entry.kind === "threshold") {
      return "Edge threshold for " + entry.scope + " changed " + (entry.previous == null ? "(table)" : entry.previous) + " -> " + entry.value +
        " pts: validation ROI " + (ev.validationRoi != null ? (ev.validationRoi * 100).toFixed(1) + "%" : "?") + " on " + (ev.validationN || "?") + " unseen plays" + (ev.priceBasis && ev.priceBasis !== "ACTUAL_PRICES" ? " (unpriced plays valued at " + REF_LABEL + ")" : " at real prices") + ", forward ROI " +
        (ev.forwardRoi != null ? (ev.forwardRoi * 100).toFixed(1) + "%" : "?") + ".";
    }
    if (entry.kind === "advanced") {
      return "Advanced stats (pace x offensive/defensive rating) blended into " + String(entry.scope).replace(/^ALL\|/, "every eligible league's ") + " projections at weight " + entry.value +
        " (was " + (entry.previous == null ? 0 : entry.previous) + "): cut absolute error by " + (ev.valDelta != null ? Math.abs(ev.valDelta).toFixed(2) : "?") + " pts per game on " + (ev.valN || "?") +
        " unseen games (95% CI " + (ev.valCI ? ev.valCI.join(" to ") : "?") + ", Holm p=" + (ev.pHolm != null ? ev.pHolm : "?") + ") and held on " + (ev.forwardN || "?") + " later games.";
    }
    var c = entry.cfg || {};
    return "Projection blend for " + entry.scope + " set to Last-" + c.window + ", offence weight " + c.wOff + ", H2H cap " + c.hCap + ", recency lambda " + (c.lam || 0) +
      ": cut absolute error by " + (ev.valDelta != null ? Math.abs(ev.valDelta).toFixed(2) : "?") + " pts per game on " + (ev.valN || "?") + " unseen games (95% CI " +
      (ev.valCI ? ev.valCI.join(" to ") : "?") + ", Holm p=" + (ev.pHolm != null ? ev.pHolm : "?") + ") and held on " + (ev.forwardN || "?") + " later games.";
  }
  function advancePromotions(prev, experiments, rows, opts) {
    opts = opts || {};
    var now = isMs(opts.nowMs) ? opts.nowMs : Date.now();
    var reg = prev && typeof prev === "object" && prev.entries ? JSON.parse(JSON.stringify(prev)) : { v: 1, entries: {} };
    reg.v = 1; reg.policy = PROMOTION_POLICY; reg.authority = PROMOTION_AUTHORITY;
    var changes = [];
    function log(entry, from, to, why) {
      entry.history = (entry.history || []).concat([{ atMs: now, from: from, to: to, why: why }]).slice(-PROMOTION_POLICY.maxHistory);
      changes.push({ key: entry.key, scope: entry.scope, kind: entry.kind, from: from, to: to, why: why });
    }
    /* 1. monitor what is live */
    Object.keys(reg.entries).sort().forEach(function (key) {
      var e = reg.entries[key];
      if (e.state === "CANARY") {
        var cm = canaryMonitor(freshDiffs(rows, e, e.sinceMs), { minEvents: PROMOTION_POLICY.canaryMinEvents, seed: key + "|canary" });
        e.monitor = cm;
        var v = evaluatePromotion({ current: "CANARY", canary: cm, authorizedForChampion: true });
        if (v.status !== "CANARY") { var from = e.state; e.state = v.status; e.stateAtMs = now; if (v.status === "CHAMPION") e.championSinceMs = now; log(e, from, v.status, v.reasons.join("; ")); }
      } else if (e.state === "CHAMPION") {
        var mon = canaryMonitor(freshDiffs(rows, e, e.championSinceMs || e.sinceMs), { minEvents: PROMOTION_POLICY.canaryMinEvents, seed: key + "|champion" });
        e.monitor = mon;
        var v2 = evaluatePromotion({ current: "CHAMPION", monitor: mon });
        if (v2.status === "ROLLED_BACK") { e.state = "ROLLED_BACK"; e.stateAtMs = now; log(e, "CHAMPION", "ROLLED_BACK", v2.reasons.join("; ")); }
      }
    });
    /* 2. promote newly VALIDATED evidence */
    (experiments || []).forEach(function (ex) {
      if (!ex || ex.status !== PROMOTION.VALIDATED) return;
      var kind = ex.experiment === "edge_threshold" ? "threshold" : ex.experiment === "edge_threshold_mult" ? "thrmult" : ex.experiment === "projection_blend" ? "projection" : ex.experiment === "advanced_blend" ? "advanced" : null;
      if (!kind) return;
      var key = kind + ":" + ex.scope;
      var e = reg.entries[key];
      var isThr = kind === "threshold" || kind === "thrmult", isAdv = kind === "advanced";
      var cand = isAdv ? ex.chosenW : isThr ? ex.chosenThreshold : ex.candidateCfg;
      if (cand == null) return;
      if (e && e.state === "CANARY") return;
      var same = e && (isThr || isAdv ? Number(e.value) === Number(cand) : sameCfg(e.cfg, cand));
      if (e && e.state === "CHAMPION" && same) return;
      if (e && e.state === "ROLLED_BACK" && same && now - (e.stateAtMs || 0) < PROMOTION_POLICY.rollbackCooldownMs) return;
      var champion = e && e.state === "CHAMPION";
      var entry = {
        key: key, kind: kind, scope: ex.scope, state: "CANARY", sinceMs: now, stateAtMs: now, canaryShare: PROMOTION_POLICY.canaryShare,
        authority: PROMOTION_AUTHORITY, history: e && e.history ? e.history.slice() : [],
        evidence: isThr
          ? { events: ex.events, validationN: ex.validation && ex.validation.n, validationRoi: ex.validation && ex.validation.roi, roiStrictLower: ex.validation && ex.validation.roiStrictLower, forwardN: ex.forward && ex.forward.n, forwardRoi: ex.forward && ex.forward.roi, priceBasis: ex.priceBasis }
          : (function () { var best = (ex.validation || []).filter(function (x) { return x.id === ex.candidate; })[0] || {}; return { events: ex.events, valN: best.valN, valDelta: best.valDelta, valCI: best.valCI, pHolm: best.pHolm, forwardN: ex.forward && ex.forward.n, forwardDelta: ex.forward && ex.forward.delta }; })()
      };
      if (isAdv) { entry.value = Number(cand); entry.previous = champion ? Number(e.value) : (ex.currentW ? Number(ex.currentW) : null); }
      else if (isThr) { entry.value = Number(cand); entry.previous = champion ? Number(e.value) : (ex.currentThreshold == null ? (kind === "thrmult" ? 1 : null) : Number(ex.currentThreshold)); }
      else { entry.cfg = cand; entry.previous = champion ? e.cfg : null; }
      entry.explanation = promotionExplain(entry);
      reg.entries[key] = entry;
      log(entry, e ? e.state : "VALIDATED", "CANARY", entry.explanation);
    });
    reg.updatedAtMs = now;
    return { registry: reg, changes: changes };
  }
  /* The setting a live pick in this scope should use, or null. League scope beats ALL. */
  function livePromotionFor(registry, league, market, eventKey, kind) {
    if (!registry || !registry.entries) return null;
    var k = kind || "projection";
    var e = registry.entries[k + ":" + league + "|" + market] || registry.entries[k + ":ALL|" + market];
    if (!e || (e.state !== "CANARY" && e.state !== "CHAMPION")) return null;
    if (e.state === "CHAMPION") return { entry: e, arm: "CHAMPION", cfg: e.cfg, value: e.value };
    var arm = canaryArm(eventKey, e.canaryShare);
    if (arm === "CANARY") return { entry: e, arm: "CANARY", cfg: e.cfg, value: e.value };
    return e.previous != null ? { entry: e, arm: "CONTROL", cfg: k === "projection" ? e.previous : null, value: k === "threshold" || k === "thrmult" || k === "advanced" ? e.previous : null } : (k === "advanced" ? { entry: e, arm: "CONTROL", cfg: null, value: 0 } : null);
  }

  /* ------------------------------------------------------------------ full run */

  function groupBy(rows, keyFn) {
    var g = {};
    rows.forEach(function (r) { var k = keyFn(r); (g[k] || (g[k] = [])).push(r); });
    return g;
  }

  /* One complete research pass. Pure function of its inputs (plus opts.nowMs), so the
     browser and the Worker produce identical reports from identical records. */
  function runAll(batches, opts) {
    opts = opts || {};
    var t0 = Date.now();
    var rows = flatten(batches);
    var coverage = coverageMatrix(rows);
    var parity = replayParity(rows);
    var experiments = [];
    var byLeagueMarket = groupBy(rows, function (r) { return r.league + "|" + r.market; });
    var byMarket = groupBy(rows, function (r) { return "*|" + r.market; });
    var thresholdOf = typeof opts.currentThreshold === "function" ? opts.currentThreshold
      : opts.currentThreshold && typeof opts.currentThreshold === "object" ? function (lg, mk) { var v = num(opts.currentThreshold[lg + "|" + mk]); return v; }
      : function () { return null; };
    var prevReg = opts.promotions && opts.promotions.entries ? opts.promotions : null;
    function championFor(scope) {
      var e = prevReg && prevReg.entries["projection:" + scope];
      return e && e.state === "CHAMPION" && e.cfg ? e.cfg : null;
    }
    Object.keys(byMarket).sort().forEach(function (k) {
      var mk = k.split("|")[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0) return;
      experiments.push(projectionExperiment(byMarket[k], "ALL|" + mk, { baseline: championFor("ALL|" + mk) }));
    });
    /* BB-EVIDENCE-POOLED-V1: each record's own threshold reference: the base threshold saved with the pick, else
       the league table the caller passes */
    rows.forEach(function (r) { var t = r.baseThreshold > 0 ? r.baseThreshold : num(thresholdOf(r.league, r.market)); r.thrRef = t > 0 ? t : null; });
    Object.keys(byMarket).sort().forEach(function (k) {
      var mk = k.split("|")[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0) return;
      var mc = prevReg && prevReg.entries["thrmult:ALL|" + mk];
      experiments.push(thresholdMultExperiment(byMarket[k], "ALL|" + mk, { currentMultiplier: mc && mc.state === "CHAMPION" ? mc.value : 1 }));
    });
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var parts = k.split("|"), lg = parts[0], mk = parts[1];
      if (TOTAL_MARKETS.indexOf(mk) < 0) return;
      experiments.push(projectionExperiment(byLeagueMarket[k], lg + "|" + mk, { baseline: championFor(lg + "|" + mk) || championFor("ALL|" + mk) }));
      var thrChamp = prevReg && prevReg.entries["threshold:" + lg + "|" + mk];
      experiments.push(thresholdExperiment(byLeagueMarket[k], lg + "|" + mk, { currentThreshold: thrChamp && thrChamp.state === "CHAMPION" ? thrChamp.value : thresholdOf(lg, mk) }));
    });
    /* BB-ADV-V1: advanced-stats blend, pooled over the leagues that have it, one experiment per market */
    ADV_MARKETS.forEach(function (mk) {
      var mr = byMarket["*|" + mk];
      if (!mr) return;
      var ac = prevReg && prevReg.entries["advanced:ALL|" + mk];
      experiments.push(advancedExperiment(mr, "ALL|" + mk, { currentW: ac && ac.state === "CHAMPION" ? ac.value : 0 }));
    });
    var residuals = {};
    Object.keys(byLeagueMarket).sort().forEach(function (k) {
      var p = residualProfile(byLeagueMarket[k]);
      if (p.n) residuals[k] = p;
    });
    var forensicSample = rows.filter(function (r) { return r.settled && r.decision !== "NO PLAY"; })
      .sort(function (a, b) { return b.eventMs - a.eventMs; }).slice(0, opts.forensicLimit || 60)
      .map(function (r) {
        var p = residuals[r.league + "|" + r.market] || {};
        return forensics(r, { scopeResidualSd: p.residualSd, scopeBias: p.bias, scopeBiasCI: p.biasCI });
      });
    var promo = opts.advancePromotions === false ? null : advancePromotions(prevReg, experiments, rows, { nowMs: opts.nowMs });
    var report = {
      engine: VERSION,
      generatedAtMs: opts.nowMs || Date.now(),
      runtimeMs: null,
      hardGates: HARD_GATES,
      tiers: TIERS,
      split: SPLIT,
      liveBaseline: LIVE_BASELINE,
      coverage: coverage,
      replayParity: parity,
      experiments: experiments,
      summary: {
        experiments: experiments.length,
        byStatus: experiments.reduce(function (a, e) { a[e.status] = (a[e.status] || 0) + 1; return a; }, {})
      },
      calibration: calibrationLab(rows),
      noPlay: noPlayLab(rows),
      shadowVeto: shadowVetoLab(rows),
      residuals: residuals,
      teamMarketMemory: teamMarketMemory(rows).sort(function (a, b) { return a.pWorseThanLeague - b.pWorseThanLeague; }).slice(0, opts.teamLimit || 80),
      forensics: forensicSample,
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
      liveEffect: "Live settings change ONLY through the promotion registry: VALIDATED -> CANARY (20% of games) -> CHAMPION, with automatic rollback. Everything else in this report is research."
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
    LIVE_BASELINE: LIVE_BASELINE,
    THRESHOLD_GRID: THRESHOLD_GRID,
    /* stats */
    mean: mean, sd: sd, wilson: wilson, shrink: shrink, holm: holm, benjaminiHochberg: benjaminiHochberg,
    binomLowerTail: binomLowerTail, binomUpperTail: binomUpperTail, normCdf: normCdf, pNotBetter: pNotBetter, clusteredBootstrap: clusteredBootstrap, rng: rng, seedOf: seedOf,
    /* point in time */
    finalAvailableAt: finalAvailableAt, pointInTimeWindow: pointInTimeWindow,
    /* intake */
    classifyRecord: classifyRecord, flatten: flatten, coverageMatrix: coverageMatrix, eventKeyOf: eventKeyOf,
    /* replay */
    coreProjection: coreProjection, recencyBlendMean: recencyBlendMean, deltaReplay: deltaReplay, replayParity: replayParity,
    /* labs */
    chronoSplit: chronoSplit, candidateGrid: candidateGrid, projectionExperiment: projectionExperiment,
    advancedExperiment: advancedExperiment, advReplay: advReplay, ADV_GRID: ADV_GRID, ADV_MARKETS: ADV_MARKETS,
    sideOutcome: sideOutcome, policyStats: policyStats, thresholdExperiment: thresholdExperiment, thresholdMultExperiment: thresholdMultExperiment, MULT_GRID: MULT_GRID, SLIM_VERSION: SLIM_VERSION, REFERENCE_ODDS: REFERENCE_ODDS,
    calibrationLab: calibrationLab, breakEven: breakEven, expectedValue: expectedValue, noVig: noVig,
    categorizeReason: categorizeReason, noPlayLab: noPlayLab,
    forensics: forensics, residualProfile: residualProfile,
    teamMarketMemory: teamMarketMemory, matchupMarginProfile: matchupMarginProfile,
    /* governance */
    shadowVetoLab: shadowVetoLab, slimBatch: slimBatch,
    evaluatePromotion: evaluatePromotion, canaryMonitor: canaryMonitor,
    PROMOTION_POLICY: PROMOTION_POLICY, canaryArm: canaryArm, advancePromotions: advancePromotions, livePromotionFor: livePromotionFor, promotionExplain: promotionExplain, sameCfg: sameCfg, cfgId: cfgId,
    runAll: runAll
  };
});
/* === BB-EVIDENCE-V1 END === */
