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
  var WINDOW = 5;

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

