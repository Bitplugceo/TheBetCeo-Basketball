/* Design: The replay. Every past game is worked out again as the app would have done it that day: from the games that had ended before it began, with the
   live formula of shared/bb-evidence-engine.js and the app's own rules for the games against each other, and with every setting the learner may try.
   Beside it stand what a league's average and a season's average alone would have said. */
import { createRequire } from "module"; const require = createRequire(import.meta.url), E = require("../shared/bb-evidence-engine.js");
export const LIVE = E.LIVE_BASELINE, SETTINGS = [LIVE, ...E.candidateGrid().filter((c) => !E.sameCfg(c, LIVE))], MARKETS = ["ft", "team_a", "team_b", "winner", "h1", "h1_team_a", "h1_team_b", "h2", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b"];
export const LATER_FROM = Date.UTC(2025, 6, 1) / 1000; /* a setting is chosen on the seasons before this day and proved on the seasons after it */
const DAY = 86400, LEVEL_DAYS = 150, FULL = 5, PERIODS = ["ft", "h1", "h2"];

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
    ["BB_TEAM_SCORING_CORRELATION", "BB_TOTAL_SD_FACTOR", "BB_H2H_FROM_ISO", "BB_H2H_WINDOW", "BB_H2H_MIN_MEETINGS", "BB_H2H_SUPPORT_SHARE", "BB_H2H_TIME_DECAY_HALF_LIFE_DAYS", "VOL_CACHE_MIN_LIMIT", "VOL_CACHE_MAX_LIMIT", "BB_H1_VOL_SCALE_PRIOR", "BB_H2_VOL_SCALE_PRIOR"].map(line).join("") +
    cut("\nvar BB_LIVE_FORM_WINDOW =", ";\n") + cut("\nconst FIXED_BLEND =", ";\n") + cut("\nconst BB_PROTECTED_EDGE_POLICY =", ";\n") + block("TUNABLE_PARAM_REGISTRY", "const") + block("LEAGUE_BASES", "let") + block("LEAGUE_VOL_LIMITS", "const") +
    ["bbStrictFinite", "clampNumber", "cleanSeries", "stdDev", "bbH2HRampShare", "bbH2HWeightInputs", "getCombinedOffDefVolatilityRatio", "bbCombineCorrelatedTotalVolatilityRatio", "getLeagueVolLimit", "getMarketVolLimit", "bbH2HTemporalDecayProfile"].map(fn).join("") +
    "return { blend: FIXED_BLEND, policy: BB_PROTECTED_EDGE_POLICY, base: function (lg) { return LEAGUE_BASES[lg] || LEAGUE_BASES.unknown; }, spread: getMarketVolLimit, ratio: function (s, limit) { return bbCombineCorrelatedTotalVolatilityRatio(getCombinedOffDefVolatilityRatio(s.aS, s.bA, limit), getCombinedOffDefVolatilityRatio(s.bS, s.aA, limit)); }, h2h: bbH2HWeightInputs, age: bbH2HTemporalDecayProfile, param: getParam, meetings: BB_H2H_WINDOW, metFrom: Date.parse(BB_H2H_FROM_ISO) };";
  return new Function(text)();
}

/* Design (owner's yes of 31 December 2026 to the plan): the average of a team in a league with fewer than 40 games in 150 days: its typed number counts like 30 games beside the ones that are there. A
   typed number alone was 5.3 points off in such leagues; on 13,604 of their games the mix was nearer by 0.054 points of the total (+-0.006). sum: points of all sides in the game and its halves, n: sides */
export const YOUNG = 80, TYPED = 60;
export const levelOf = (sum, n, typed) => sum.map((x, i) => (n >= YOUNG ? x / n : n > 0 && typed > 0 ? (x + TYPED * typed / (i ? 4 : 2)) / (n + TYPED) : 0));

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

const add = (v) => v.reduce((x, y) => x + y, 0), M = MARKETS.length, newCells = (S = SETTINGS.length) => { const one = () => new Float64Array(2 * M), all = () => new Float64Array(2 * M * S); return { n: one(), nn: one(), miss: one(), d: all(), ss: all(), sn: all(), cn: all(), cc: all() }; };
export function addCells(to, from) { for (const k of Object.keys(to)) for (let i = 0; i < to[k].length; i++) to[k][i] += from[k][i]; return to; }
export { newCells };

/* the lists the app keeps for a pick: the last games of both teams and their games against each other, in the pick's own part of the game */
const lists = (game, met, market) => { const p = /^q/.test(market) ? -1 : /^h1/.test(market) ? 1 : market === "h2" ? 2 : 0; return p < 0 ? null : Object.assign({}, game.series[PERIODS[p]], { aH: met.map((m) => m.a[p]), bH: met.map((m) => m.b[p]) }); };

/* one competition, game by game in order of time. each() is called for every judged game; settings: the live formula first, then what is held against it */
export function replay(file, rules, each, settings = SETTINGS) {
  const rows = [...file.games].sort((a, b) => a[1] - b[1] || a[0] - b[0]), league = (file.keys && file.keys[0]) || "unknown", S = settings.length, cells = newCells(S), out = { cells, judged: 0, games: rows.length, first: 0, last: 0 }; if (!rows.length) return out;
  /* a list that gives only the day of a game says midnight for all of them; then a game counts from the next day on */
  const wait = rows.filter((g) => g[1] % DAY === 0).length > 0.6 * rows.length ? DAY : 3.5 * 3600, teams = new Map(), pairs = new Map(), level = { n: 0, sum: [0, 0, 0], q: [0, 0, 0, 0] }; let known = 0, gone = 0, week = -1, group = null;
  const parts = (g) => { const n = g[4].length, half = n / 2, h1 = add(g[4].slice(0, half)), a1 = add(g[5].slice(0, half)), h = add(g[4]), a = add(g[5]); return { h: [h, h1, h - h1], a: [a, a1, a - a1] }; };
  const count = (g, k) => { const p = parts(g); level.n += 2 * k; for (let i = 0; i < 3; i++) level.sum[i] += k * (p.h[i] + p.a[i]); if (g[4].length === 4) for (let i = 0; i < 4; i++) level.q[i] += k * (g[4][i] + g[5][i]); };
  const learn = (g) => { const p = parts(g), list = (m, k) => m.get(k) || (m.set(k, []), m.get(k)); list(teams, g[2]).unshift({ t: g[1], s: p.h, a: p.a, sid: g[9] }); list(teams, g[3]).unshift({ t: g[1], s: p.a, a: p.h, sid: g[9] }); list(pairs, Math.min(g[2], g[3]) + "/" + Math.max(g[2], g[3])).unshift({ t: g[1], home: g[2], h: p.h, a: p.a }); count(g, 1); };
  const close = () => { if (!group) return; for (let m = 0; m < M; m++) { const n = group.n[m]; if (!n) continue; const b = group.block * M + m; cells.nn[b] += n * n; for (let c = 1; c < S; c++) { const x = group.d[m * S + c], i = b * S + c, k = group.cn[m * S + c]; cells.d[i] += x; cells.ss[i] += x * x; cells.sn[i] += x * k; cells.cn[i] += k; cells.cc[i] += k * k; } } group = null; };
  for (const g of rows) {
    while (known < rows.length && rows[known][1] + wait <= g[1]) learn(rows[known++]);
    while (gone < known && rows[gone][1] < g[1] - LEVEL_DAYS * DAY) count(rows[gone++], -1);
    const A = teams.get(g[2]) || [], B = teams.get(g[3]) || []; if (A.length < FULL || B.length < FULL) continue; /* a game is judged as soon as both teams have their last five */
    const met = (pairs.get(Math.min(g[2], g[3]) + "/" + Math.max(g[2], g[3])) || []).filter((m) => m.t * 1000 >= rules.metFrom).map((m) => (m.home === g[2] ? { t: m.t, a: m.h, b: m.a } : { t: m.t, a: m.a, b: m.h }));
    const rest = [A, B].map((x) => Math.round((g[1] - x[0].t) / DAY) - 1), tired = rest.map((r) => (r === 0 ? rules.param("fatigueB2BPenalty") : 0)), points = tired[0] || tired[1] ? [tired, tired.map((x) => x / 2), tired.map((x) => x / 2)] : null;
    const game = formBefore(rules, league, g[1], A, B, met, levelOf(level.sum, level.n, rules.base(league)), points); if (!game || !game.form.h1 || !game.form.h2) continue;
    const four = g[4].length === 4, q = level.q, share = four && q[0] + q[1] > 0 && q[2] + q[3] > 0 ? [q[0] / (q[0] + q[1]), q[2] / (q[2] + q[3])] : null, s = share ? [share[0], share[1], share[0], share[1]] : null, p = parts(g);
    const real = [g[6] + g[7], g[6], g[7], g[6] - g[7], p.h[1] + p.a[1], p.h[1], p.a[1], p.h[2] + p.a[2]].concat(four ? [...g[4].map((x, i) => x + g[5][i]), g[4][0], g[5][0]] : [NaN, NaN, NaN, NaN, NaN, NaN]), block = g[1] >= LATER_FROM ? 1 : 0, wk = Math.floor(g[1] / (7 * DAY));
    if (!group || wk !== week || group.block !== block) { close(); week = wk; group = { block, n: new Float64Array(M), d: new Float64Array(M * S), cn: new Float64Array(M * S) }; }
    const live = under(game, LIVE), base = new Float64Array(M), now = new Float64Array(M), memo = {}, k = block * M; if (!live) continue;
    for (let m = 0; m < M; m++) { now[m] = E.marketNumber(live, s, MARKETS[m]); base[m] = Math.abs(now[m] - real[m]); if (!(base[m] >= 0)) continue; group.n[m]++; cells.n[k + m]++; cells.miss[k + m] += base[m]; }
    for (let c = 1; c < S; c++) {
      const cfg = settings[c], o = cfg.f === 2 ? under(game, cfg, memo) : null; if (cfg.f === 2 && !o) continue;
      /* a setting proven under the formula before 16 Dec: the app adds its own points to the live number */
      for (let m = 0; m < M; m++) { if (!(base[m] >= 0)) continue; const e = o ? Math.abs(E.marketNumber(o, s, MARKETS[m]) - real[m]) : Math.abs(now[m] + (E.settingShift(game, lists(game, met, MARKETS[m]), MARKETS[m], cfg, now[m])) - real[m]); if (Number.isFinite(e)) { group.d[m * S + c] += e - base[m]; group.cn[m * S + c]++; } }
    }
    out.judged++; out.first = out.first || g[1]; out.last = g[1]; if (each) each({ g, live, s, game, A, B, met, rest, level, real, block, season: g[9], league });
  }
  close(); return out;
}

/* which stored game belongs to a saved prediction of the app: the one near that time whose teams had the same last five games. n: how many of the 20
   numbers are equal; flip: the app's first team was the away side there */
export function linkSaved(file, rules, saved) {
  const best = new Map(), list = (L, k) => L.slice(0, FULL).map((g) => g[k][0]), same = (x, y) => { let n = 0; for (let i = 0; i < FULL; i++) if (x[i] === y[i]) n++; return n; };
  replay(file, rules, (t) => {
    for (const b of saved) {
      const s = b && b.omegaCtx && b.omegaCtx.series && b.omegaCtx.series.ft; if (!s || !Number.isFinite(b.eventDateMs) || Math.abs(b.eventDateMs - t.g[1] * 1000) > 20 * 36e5 || ![s.aS, s.bA, s.bS, s.aA].every((x) => Array.isArray(x) && x.length >= FULL && x.slice(0, FULL).every(Number.isFinite))) continue;
      const A = [list(t.A, "s"), list(t.B, "a"), list(t.B, "s"), list(t.A, "a")], one = same(s.aS, A[0]) + same(s.bA, A[1]) + same(s.bS, A[2]) + same(s.aA, A[3]), two = same(s.aS, A[2]) + same(s.bA, A[3]) + same(s.bS, A[0]) + same(s.aA, A[1]), n = Math.max(one, two), old = best.get(b);
      if (!old || n > old.n) best.set(b, { n, id: t.g[0], flip: two > one, live: t.live.A + t.live.B });
    }
  }, [LIVE]);
  return best;
}

/* the average miss of the live formula and what each setting changes, with its uncertainty (games of one competition and week count as one group) */
export function readCells(cells, blocks = [0, 1], settings = SETTINGS) {
  const S = settings.length, out = {};
  MARKETS.forEach((name, m) => {
    let n = 0, nn = 0, miss = 0; for (const b of blocks) { n += cells.n[b * M + m]; nn += cells.nn[b * M + m]; miss += cells.miss[b * M + m]; } if (!n) return;
    const set = settings.map((cfg, c) => { if (!c) return { cfg, d: 0, se: 0, n }; let d = 0, ss = 0, sn = 0, cn = 0, cc = 0; for (const b of blocks) { const i = (b * M + m) * S + c; d += cells.d[i]; ss += cells.ss[i]; sn += cells.sn[i]; cn += cells.cn[i]; cc += cells.cc[i]; } if (!cn) return { cfg, d: null, se: null, n: 0 }; const mean = d / cn; return { cfg, d: mean, se: Math.sqrt(Math.max(0, ss - 2 * mean * sn + mean * mean * cc)) / cn, n: cn }; });
    out[name] = { n, miss: miss / n, set };
  });
  return out;
}

/* the steps of the page that are not played again, because what they need is not kept with the past seasons */
export const NOT_PLAYED = ["home ground", "injuries", "missing players", "learned corrections", "simulation", "checks of a pick", "bookmakers' lines", "prices", "choice of the pick"];
/* the usual and the large difference between two lists of numbers */
export function gaps(pairs) { const d = pairs.map(([a, b]) => Math.abs(a - b)).filter(isFinite).sort((x, y) => x - y), at = (q) => (d.length ? d[Math.min(d.length - 1, Math.floor(q * d.length))] : null); return { n: d.length, middle: at(0.5), nineOfTen: at(0.9) }; }
/* what is stored for the learner: for every market and setting how much nearer (minus) or further off it was than the live formula, with its uncertainty,
   over all games and for each league of its own. summary: the setting that was best on the older seasons and what it did on the later ones */
export function resultOf(all, per, settings, meta) {
  /* k: the games each setting judged, only when it is not the same number for all */
  const r3 = (x) => (x === null ? null : Math.round(x * 1000) / 1000), table = (cells, blocks) => { const t = readCells(cells, blocks, settings), out = {}; for (const m of Object.keys(t)) out[m] = { n: t[m].n, miss: r3(t[m].miss), d: t[m].set.map((x) => r3(x.d)), se: t[m].set.map((x) => r3(x.se)), ...(t[m].set.some((x) => x.n !== t[m].n) ? { k: t[m].set.map((x) => x.n) } : {}) }; return out; };
  const older = table(all, [0]), later = table(all, [1]), whole = table(all), own = {}, summary = {}; for (const k of Object.keys(per)) { const t = table(per[k]); if (t.ft && t.ft.n >= 200) own[k] = t; }
  for (const m of MARKETS) if (whole[m] && older[m] && later[m]) { let c = 0; settings.forEach((x, i) => { if (x.f === 2 && older[m].d[i] !== null && later[m].d[i] !== null && older[m].d[i] < older[m].d[c]) c = i; }); summary[m] = { n: whole[m].n, miss: whole[m].miss, cfg: settings[c], n1: older[m].n, d1: older[m].d[c], se1: older[m].se[c], n2: later[m].n, miss2: later[m].miss, d2: later[m].d[c], se2: later[m].se[c] }; }
  return Object.assign({ v: 1, formula: E.FORMULA_ID, notPlayed: NOT_PLAYED, laterFrom: LATER_FROM * 1000, settings: settings.map(E.cfgId) }, meta, { summary, all: whole, per: own });
}
