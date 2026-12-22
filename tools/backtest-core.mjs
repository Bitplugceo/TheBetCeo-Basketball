/* Design: The replay. Every past game is worked out again as the app would have done it that day: from the games that had ended before it began, with the
   live formula of shared/bb-evidence-engine.js and the app's own rules for the games against each other, and with every setting the learner may try.
   Beside it stand what a league's average and a season's average alone would have said. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
export const LIVE = E.LIVE_BASELINE, SETTINGS = [LIVE, ...E.candidateGrid().filter((c) => !E.sameCfg(c, LIVE))], MARKETS = ["ft", "team_a", "team_b", "winner", "h1", "h1_team_a", "h1_team_b", "h2", "q1", "q2", "q3", "q4"];
export const LATER_FROM = Date.UTC(2025, 6, 1) / 1000; /* a setting is chosen on the seasons before this day and proved on the seasons after it */
const DAY = 86400, LEVEL_DAYS = 150, H2H_YEARS = 3, FULL = 10, PERIODS = ["ft", "h1", "h2"];

/* a game's numbers under a setting */
export function under(game, cfg, memo) { const raw = E.rawNumbers(game.form, game.series, cfg, memo); return raw && E.fitGame(raw); }

/* the app's own functions, taken from its page, so the backtest changes with them and stops when one of them is gone */
export function appRules(html) {
  /* a piece ends at the first closing line with which it is whole */
  const cut = (from, end) => {
    const a = html.indexOf(from); if (a < 0) throw new Error("not found in the app: " + from.trim());
    for (let b = html.indexOf(end, a), i = 0; b > 0 && i < 400; b = html.indexOf(end, b + 1), i++) { const text = html.slice(a, b + end.length); try { new Function(text); return text; } catch (_e) { /* not whole yet */ } }
    throw new Error("not whole in the app: " + from.trim());
  };
  const fn = (n) => cut("\nfunction " + n + "(", "\n}\n"), line = (n) => cut("\nconst " + n + " =", ";\n"), block = (n, word) => cut("\n" + word + " " + n + " = {", "};");
  const text = "var window = {}; function getParam(k) { return TUNABLE_PARAM_REGISTRY[k] ? TUNABLE_PARAM_REGISTRY[k].value : undefined; } var getTunableParam = getParam; function normalizeLeagueKey(k) { return k; } function bbHistoricalCutoffActive() { return true; }" +
    ["BB_TEAM_SCORING_CORRELATION", "BB_TOTAL_SD_FACTOR", "BB_H2H_WINDOW", "BB_H2H_MIN_MEETINGS", "BB_H2H_TIME_DECAY_HALF_LIFE_DAYS", "VOL_CACHE_MIN_LIMIT", "VOL_CACHE_MAX_LIMIT", "BB_H1_VOL_SCALE_PRIOR", "BB_H2_VOL_SCALE_PRIOR"].map(line).join("") +
    "var FIXED_BLEND = { h2hWeight: .35 }, BB_PROTECTED_EDGE_POLICY = { h2h: { minValid: BB_H2H_MIN_MEETINGS } };" + block("TUNABLE_PARAM_REGISTRY", "const") + block("LEAGUE_BASES", "let") + block("LEAGUE_VOL_LIMITS", "const") +
    ["bbStrictFinite", "clampNumber", "cleanSeries", "stdDev", "bbH2HRampShare", "bbH2HWeightInputs", "getCombinedOffDefVolatilityRatio", "bbCombineCorrelatedTotalVolatilityRatio", "getLeagueVolLimit", "getMarketVolLimit", "bbH2HTemporalDecayProfile"].map(fn).join("") +
    "return { base: function (lg) { return LEAGUE_BASES[lg] || LEAGUE_BASES.unknown; }, spread: getMarketVolLimit, ratio: function (s, limit) { return bbCombineCorrelatedTotalVolatilityRatio(getCombinedOffDefVolatilityRatio(s.aS, s.bA, limit), getCombinedOffDefVolatilityRatio(s.bS, s.aA, limit)); }, h2h: bbH2HWeightInputs, age: bbH2HTemporalDecayProfile, param: getParam, meetings: BB_H2H_WINDOW };";
  return new Function(text)();
}

/* one game before it began. past: both teams' games, newest first; met: their games against each other, newest first; level: the league's average team */
export function formBefore(rules, league, at, pastA, pastB, met, level, points) {
  const form = {}, series = {}, take = (list, k, p) => list.slice(0, FULL).map((g) => g[k][p]), base = rules.base(league);
  PERIODS.forEach((name, p) => {
    const s = series[name] = { aS: take(pastA, "s", p), bA: take(pastB, "a", p), bS: take(pastB, "s", p), aA: take(pastA, "a", p) }, v = [s.aS, s.bA, s.bS, s.aA].map((x) => E.recencyBlendMean(x.slice(0, LIVE.window), LIVE.lam)); if (!v.every(isFinite)) return;
    const q = form[name] = { v, b: level[p] > 0 ? level[p] : base / (p ? 4 : 2), c: p ? 15 : 30 }; if (points && points[p]) q.x = points[p];
    if (met.length >= 2) {
      const own = met.slice(0, rules.meetings), age = rules.age(own.map((m) => ({ ms: m.t * 1000 })), at * 1000), w = age.weights, sum = w.reduce((x, y) => x + y, 0), mean = (k) => own.reduce((x, m, i) => x + m[k][p] * w[i], 0) / sum, ratio = rules.ratio(s, rules.spread(league, name));
      const h = sum > 0 && rules.h2h(own.length, own.length, { league, marketKey: name, volRatio: isFinite(ratio) ? ratio : 1, sampleTier: "full", temporalFactor: age.temporalFactor, contextContinuityFactor: 1, enabled: true }); if (h) q.h = [mean("a"), mean("b")].concat(h);
    }
  });
  return form.ft ? { form, series } : null;
}

const add = (v) => v.reduce((x, y) => x + y, 0), newCells = () => ({ n: new Float64Array(2 * MARKETS.length), nn: new Float64Array(2 * MARKETS.length), miss: new Float64Array(2 * MARKETS.length), sq: new Float64Array(2 * MARKETS.length), d: new Float64Array(2 * MARKETS.length * SETTINGS.length), ss: new Float64Array(2 * MARKETS.length * SETTINGS.length), sn: new Float64Array(2 * MARKETS.length * SETTINGS.length) });
export function addCells(to, from) { for (const k of Object.keys(to)) for (let i = 0; i < to[k].length; i++) to[k][i] += from[k][i]; return to; }
export { newCells };

/* one competition, game by game in order of time. each() is called for every judged game; only: how many of the settings are worked out (all) */
export function replay(file, rules, each, only = SETTINGS.length) {
  const rows = file.games, league = (file.keys && file.keys[0]) || "unknown", cells = newCells(), M = MARKETS.length, S = SETTINGS.length, out = { cells, judged: 0, early: 0, games: rows.length, first: 0, last: 0 }; if (!rows.length) return out;
  /* a list that gives only the day of a game says midnight for all of them; then a game counts from the next day on */
  const wait = rows.filter((g) => g[1] % DAY === 0).length > 0.6 * rows.length ? DAY : 3.5 * 3600, teams = new Map(), pairs = new Map(), level = { n: 0, sum: [0, 0, 0], q: [0, 0, 0, 0] }; let known = 0, gone = 0, week = -1, group = null;
  const parts = (g) => { const n = g[4].length, half = n / 2, h1 = add(g[4].slice(0, half)), a1 = add(g[5].slice(0, half)), h = add(g[4]), a = add(g[5]); return { h: [h, h1, h - h1], a: [a, a1, a - a1] }; };
  const count = (g, k) => { const p = parts(g); level.n += 2 * k; for (let i = 0; i < 3; i++) level.sum[i] += k * (p.h[i] + p.a[i]); if (g[4].length === 4) for (let i = 0; i < 4; i++) level.q[i] += k * (g[4][i] + g[5][i]); };
  const learn = (g) => { const p = parts(g), list = (m, k) => m.get(k) || (m.set(k, []), m.get(k)); list(teams, g[2]).unshift({ t: g[1], s: p.h, a: p.a, sid: g[9] }); list(teams, g[3]).unshift({ t: g[1], s: p.a, a: p.h, sid: g[9] }); list(pairs, Math.min(g[2], g[3]) + "/" + Math.max(g[2], g[3])).unshift({ t: g[1], home: g[2], h: p.h, a: p.a }); count(g, 1); };
  const close = () => { if (!group) return; for (let m = 0; m < M; m++) { const n = group.n[m]; if (!n) continue; const b = group.block * M + m; cells.nn[b] += n * n; for (let c = 1; c < S; c++) { const x = group.d[m * S + c], i = b * S + c; cells.d[i] += x; cells.ss[i] += x * x; cells.sn[i] += x * n; } } group = null; };
  for (const g of rows) {
    while (known < rows.length && rows[known][1] + wait <= g[1]) learn(rows[known++]);
    while (gone < known && rows[gone][1] < g[1] - LEVEL_DAYS * DAY) count(rows[gone++], -1);
    const A = teams.get(g[2]) || [], B = teams.get(g[3]) || []; if (A.length < FULL || B.length < FULL) { if (A.length >= 5 && B.length >= 5) out.early++; continue; }
    const met = (pairs.get(Math.min(g[2], g[3]) + "/" + Math.max(g[2], g[3])) || []).filter((m) => m.t >= g[1] - H2H_YEARS * 365 * DAY).map((m) => (m.home === g[2] ? { t: m.t, a: m.h, b: m.a } : { t: m.t, a: m.a, b: m.h }));
    const rest = [A, B].map((x) => Math.round((g[1] - x[0].t) / DAY) - 1), tired = rest.map((r) => (r === 0 ? rules.param("fatigueB2BPenalty") : 0)), points = tired[0] || tired[1] ? [tired, tired.map((x) => x / 2), null] : null;
    const game = formBefore(rules, league, g[1], A, B, met, level.n >= 80 ? level.sum.map((x) => x / level.n) : [0, 0, 0], points); if (!game || !game.form.h1 || !game.form.h2) continue;
    const four = g[4].length === 4, q = level.q, share = four && q[0] + q[1] > 0 && q[2] + q[3] > 0 ? [q[0] / (q[0] + q[1]), q[2] / (q[2] + q[3])] : null, s = share ? [share[0], share[1], share[0], share[1]] : null, p = parts(g);
    const real = [g[6] + g[7], g[6], g[7], g[6] - g[7], p.h[1] + p.a[1], p.h[1], p.a[1], p.h[2] + p.a[2]].concat(four ? g[4].map((x, i) => x + g[5][i]) : [NaN, NaN, NaN, NaN]), block = g[1] >= LATER_FROM ? 1 : 0, wk = Math.floor(g[1] / (7 * DAY));
    if (!group || wk !== week || group.block !== block) { close(); week = wk; group = { block, n: new Float64Array(M), d: new Float64Array(M * S) }; }
    let live = null; const base = new Float64Array(M), memo = {};
    for (let c = 0; c < only; c++) {
      const o = under(game, SETTINGS[c], memo); if (!o) continue;
      for (let m = 0; m < M; m++) { const e = Math.abs(E.marketNumber(o, s, MARKETS[m]) - real[m]); if (!(e >= 0)) continue; if (c === 0) { base[m] = e; group.n[m]++; const b = block * M + m; cells.n[b]++; cells.miss[b] += e; cells.sq[b] += e * e; } else group.d[m * S + c] += e - base[m]; }
      if (c === 0) live = o;
    }
    out.judged++; out.first = out.first || g[1]; out.last = g[1]; if (each && live) each({ g, live, game, A, B, met, rest, level, real, block, season: g[9], league });
  }
  close(); return out;
}

/* the average miss of the live formula and what each setting changes, with its uncertainty (games of one competition and week count as one group) */
export function readCells(cells, blocks = [0, 1]) {
  const M = MARKETS.length, S = SETTINGS.length, out = {};
  MARKETS.forEach((name, m) => {
    let n = 0, nn = 0, miss = 0; for (const b of blocks) { n += cells.n[b * M + m]; nn += cells.nn[b * M + m]; miss += cells.miss[b * M + m]; } if (!n) return;
    const set = SETTINGS.map((cfg, c) => { if (!c) return { cfg, d: 0, se: 0 }; let d = 0, ss = 0, sn = 0; for (const b of blocks) { const i = (b * M + m) * S + c; d += cells.d[i]; ss += cells.ss[i]; sn += cells.sn[i]; } const mean = d / n; return { cfg, d: mean, se: Math.sqrt(Math.max(0, ss - 2 * mean * sn + mean * mean * nn)) / n }; });
    out[name] = { n, miss: miss / n, set };
  });
  return out;
}
