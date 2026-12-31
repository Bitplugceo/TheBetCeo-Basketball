/* Split part 2 of 2 of tools/settings-core.mjs (maximum-split pilot; behaviour unchanged). */
import { BOTH, CELL, CFG, DAY, FADE, INPUT, NF, RULES, SETS, TRI, TRIM, WIN, at, blockOf, both, both60, cfgText, fit, miss2, needOf, phi, row, sideCount, solve, tri, walk } from "./settings-core-01.mjs";
export function rules(x, s, line, side) {
  const [mh, mn] = sideCount(x.met.slice(0, 5).map((m) => (s ? (m.a === x.g.a ? 1 : -1) * m.y[0][1] : m.y[0][0])), line, side), five = (l, k) => sideCount(l.slice(0, 5).map((v) => (s ? k * (v.s[0] - v.c[0]) : v.s[0] + v.c[0])), line, side)[0], a = five(x.A, 1), b = five(x.B, -1), ok = mn >= 2 && mh >= needOf(mn), low = Math.min(a, b), high = Math.max(a, b);
  rules.both = both60(mh, mn, low); return Object.assign([ok, mn >= 2 && !ok, mn >= 5 && mh >= 0.8 * mn, mn >= 5 && mh <= 0.2 * mn, low >= 3, low >= 4, high <= 2, ok && low >= 3], { met: mn });
}
export const WAYS = ["the app today", "league average", "ratings", "best settings, no ratings", "same, league's own weights", "every league its own settings", "ratings + best settings", "same, league's own weights", "every league its own, with ratings", "check: mixed-up results", "the app's formula from the last games"], EDGE = [0, 1, 2, 3, 4, 6, 8, 11];
export const W = WAYS.length, newTally = () => ({ n: 0, o: 0, m: new Float64Array(W), q: new Float64Array(W), dd: new Float64Array(W * W) });
/* second round: the third piece of time, game by game; weeks count as one group, for games of one week go together */
export function prove(comp, parts, T, picks, mine, mixed, scale) {
  const need = new Set([...picks, ...mine, ...mixed].map((q) => q.c)), f = new Float64Array(NF), num = (x, p, s, q, w) => { row(x, p, s, q.c, f); const set = SETS[q.name]; let y = x.L[p][s]; for (let i = 0; i < set.length; i++) y += w[i] * f[set[i]]; return y; }, find = (l, p, s, kind) => l.find((q) => q.p === p && q.s === s && q.kind === kind);
  const out = { tally: {}, rule: {}, bet: {} }, wk = new Map(), tick = (o, k, i, won, due = 0.5) => { const l = o[k] || (o[k] = []), v = l[i] || (l[i] = [0, 0, 0]); v[0]++; v[1] += won; v[2] += due; }, off = [0, 1].map(() => ({ n: 0, m: 0, v: 0 }));
  picks.forEach((q, i) => { mine[i].p = q.p; mine[i].s = q.s; mine[i].kind = q.kind; });
  walk(comp, parts, (x) => {
    const g = x.g, b = blockOf(g.t, T); if (!g.now || !g.rate) return; const week = Math.floor(g.t / (7 * DAY));
    for (let p = 0; p < parts.length; p++) for (let s = 0; s < 2; s++) {
      const y = g.y[p][s]; if (!Number.isFinite(y) || !g.now[p] || !g.rate[p] || !Number.isFinite(g.now[p][s]) || !Number.isFinite(g.rate[p][s])) continue; const F = find(picks, p, s, "form"), R = find(picks, p, s, "rated"), f1 = find(mine, p, s, "form"), r1 = find(mine, p, s, "rated"), Z = find(mixed, p, s, "form"); if (!F || !R || !f1 || !r1 || !Z) continue; /* nothing was chosen for it */ const v = [g.now[p][s], x.L[p][s], g.rate[p][s], num(x, p, s, F, F.w), num(x, p, s, F, f1.w), num(x, p, s, f1, f1.wo), num(x, p, s, R, R.w), num(x, p, s, R, r1.w), num(x, p, s, r1, r1.wo), num(x, p, s, Z, Z.w), g.old && g.old[p] && Number.isFinite(g.old[p][s]) ? g.old[p][s] : g.now[p][s] /* counted apart, in o */];
      if (b === 2) { const key = p + "|" + s, t = out.tally[key] || (out.tally[key] = newTally()); let k = wk.get(key); if (!k || k.w !== week) { if (k) shut(t, k); wk.set(key, (k = { w: week, d: new Float64Array(W) })); } t.n++; if (g.old && g.old[p] && Number.isFinite(g.old[p][s])) t.o++; for (let i = 0; i < W; i++) { const e = Math.abs(y - v[i]); t.m[i] += e; t.q[i] += (y - v[i]) ** 2; k.d[i] += e; } k.n = (k.n || 0) + 1; }
      if (p) continue; const era = b === 2 ? 1 : 0;
      /* what the rules on past games know that the numbers do not: at a line beside our best number each side wins as often as the distance and the spread of
         this league's results so far say */
      const O = off[s]; if (O.n >= 40) { const line = Math.floor(v[6] + O.m) + 0.5, up = phi((v[6] + O.m - line) / Math.sqrt(O.v / O.n)); if (y !== line) for (const side of [1, -1]) { const won = (y - line) * side > 0 ? 1 : 0; rules(x, s, line, side).forEach((ok, i) => { if (ok) tick(out.rule, s + "|our line|" + era, i, won, side > 0 ? up : 1 - up); }); } }
      { const e = y - v[6], d = e - O.m; O.n++; O.m += d / O.n; O.v += d * (e - O.m); }
      const L = g.line && g.line[s ? "d" : "t"]; if (!L) continue; L.forEach((line, when) => {
        const z = g.final ? g.final[s] : y, more = g.extra ? g.extra[s] : 0; if (line === null || !Number.isFinite(line) || z === line) return; const word = when ? "last line" : "first line"; for (const side of [1, -1]) { const won = (z - line) * side > 0 ? 1 : 0; rules(x, s, line, side).forEach((ok, i) => { if (ok) tick(out.rule, s + "|" + word + "|" + era, i, won); }); }
        /* our side at the real line, by how far we stand from it, for the app today, the ratings and the best settings with ratings; then only where the rules agree */
        for (const [name, i] of [["the app today", 0], ["ratings", 2], ["ratings + settings, league's own weights", 7]]) { const d = v[i] + more - line; if (!d) continue; /* on the line itself there is no side */ const side = d > 0 ? 1 : -1, won = (z - line) * side > 0 ? 1 : 0, r = rules(x, s, line, side), agree = rules.both, lone = r.met < 2; /* meetings that decide, as in the app */ EDGE.forEach((e, j) => { if (Math.abs(d) >= e * scale) { const k = s + "|" + word + "|" + name + "|" + era; tick(out.bet, k + "|Normal", j, won); if (r[0] || lone) tick(out.bet, k + "|Hard", j, won); BOTH.forEach((m, i) => { if (agree[i]) tick(out.bet, k + "|" + m, j, won); }); } }); }
      });
    }
  }, need);
  for (const [k, v] of wk) shut(out.tally[k], v); return out;
}
/* the weekly differences between every two ways, for how sure a difference is */
export function shut(t, k) { for (let i = 0; i < W; i++) for (let j = 0; j < i; j++) t.dd[i * W + j] += (k.d[i] - k.d[j]) ** 2; }
export function addTo(a, b) { for (const k of Object.keys(b.tally)) { const x = a.tally[k] || (a.tally[k] = newTally()), y = b.tally[k]; x.n += y.n; x.o += y.o || 0; for (const f of ["m", "q", "dd"]) for (let i = 0; i < y[f].length; i++) x[f][i] += y[f][i]; } for (const f of ["rule", "bet"]) for (const k of Object.keys(b[f])) { const l = a[f][k] || (a[f][k] = []); b[f][k].forEach((v, i) => { if (v) { const w = l[i] || (l[i] = [0, 0, 0]); w[0] += v[0]; w[1] += v[1]; w[2] += v[2]; } }); } return a; }
export const newProof = () => ({ tally: {}, rule: {}, bet: {} });

/* what is printed; totals only */
export const f3 = (x, d = 3) => (x >= 0 ? "+" : "") + x.toFixed(d), pc = (v) => (v && v[0] ? v[0] + " won " + (100 * v[1] / v[0]).toFixed(1) + "%" + (Math.abs(v[2] / v[0] - 0.5) > 1e-6 ? " of " + (100 * v[2] / v[0]).toFixed(1) + "% due" : "") + " (" + ((v[1] - v[2]) / Math.sqrt(0.25 * v[0])).toFixed(1) + ")" : "NaN");
export function tellSettings(C, parts, say = console.log) {
  const root = (x, n) => Math.sqrt(Math.max(0, x) / Math.max(1, n));
  for (let p = 0; p < parts.length; p++) for (let s = 0; s < 2; s++) {
    const name = parts[p] + (s ? ", margin" : ", total"), n2 = C[at(p, s, 0, 1) + CELL - 1]; if (!n2) continue; const late = (c, set, w) => root(miss2(C, at(p, s, c, 1), set, w), n2), best = (c, set) => late(c, set, fit(C, at(p, s, c, 0), set)); say("\n== " + name + ": every setting alone, squared-root miss on the " + n2 + " games of the second piece of time, weights learnt before them (the newest games are kept for the proof and are not shown here). League average alone " + root(C[at(p, s, 0, 1) + CELL - 2], n2).toFixed(3));
    const base = [5, 1, 0, 0], ix = (c) => CFG.findIndex((x) => x.every((v, i) => v === c[i])), AD = SETS["attack and defence"], line = (t, l) => say("  " + t + ": " + l.map(([k, v]) => k + " " + v.toFixed(3)).join(" | "));
    line("last games (plain)", WIN.map((w) => [w, best(ix([w, 1, 0, 0]), AD)])); line("last games (each measured against that opponent)", WIN.map((w) => [w, best(ix([w, 1, 0, 1]), AD)])); line("older games count less, last 5", FADE.map((f) => ["x" + f, best(ix([5, f, 0, 0]), AD)])); line("best and worst game, last 5", TRIM.map((_, i) => [TRIM[i], best(ix([5, 1, i, 0]), AD)]));
    /* attack against defence, and form against meetings, as shares: only the pull to the average is learnt */
    const c0 = ix(base), B = C.subarray(at(p, s, c0, 0), at(p, s, c0, 0) + CELL), curve = (dir, set) => { const vec = set.map((_, i) => dir[i]), rows = [0, 1], q = (M, o, i, j) => { const V = [set.map((x) => (x === 0 ? 1 : 0)), vec]; let r = 0; for (let a = 0; a < set.length; a++) for (let b = 0; b < set.length; b++) r += V[i][a] * V[j][b] * M[o + tri(set[a], set[b])]; return r; }, t = (M, o, i) => set.reduce((r, x, a) => r + (i ? vec[a] : x === 0 ? 1 : 0) * M[o + TRI + x], 0), w = solve(rows.map((i) => rows.map((j) => q(B, 0, i, j))), rows.map((i) => t(B, 0, i))); return [late(c0, set, set.map((x, a) => (x === 0 ? w[0] : 0) + w[1] * vec[a])), w[1]]; };
    line("attack / defence", [0, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1].map((a) => [Math.round(100 * a) + "/" + Math.round(100 - 100 * a), curve([0, a, 1 - a], AD)[0]])); line("last games / meetings (where they met twice or more)", [0, 0.1, 0.2, 0.35, 0.5, 0.7].map((h) => [Math.round(100 - 100 * h) + "/" + Math.round(100 * h), curve([0, 0.5, 0.5, h], SETS["+ meetings, last 5"])[0]])); say("  how much of a team's own difference is real, last 5 games: " + curve([0, 0.5, 0.5], AD)[1].toFixed(2) + " (today's formulas carry their own number)");
    line("one more input beside attack and defence, last 5", Object.keys(SETS).map((k) => [k, best(c0, SETS[k])]));
  }
}
export function tellChoice(picks, l, parts, say = console.log) { for (const [i, q] of picks.entries()) say("  " + parts[q.p] + (q.s ? ", margin" : ", total") + ", " + (q.kind === "form" ? "without ratings" : "with ratings") + ": " + q.name + (q.name === "ratings alone" ? "" : "; " + cfgText(CFG[q.c])) + "; weights " + SETS[q.name].map((x, j) => INPUT[x] + " " + q.w[j].toFixed(2)).join(", ") + (l ? "; a league is held to all leagues by " + (l[i] > 1e8 ? "everything (own weights do not help)" : l[i] + " games") : "")); }
export function tellProof(title, r, parts, say = console.log, only = null) {
  for (const k of Object.keys(r.tally).sort()) { const [p, s] = k.split("|").map(Number), t = r.tally[k]; if (only && !only.includes(k) || t.n < 60) continue; /* the older formula stands beside the app only where it had a number: elsewhere the two are the same and say nothing */
    const N = (i, j) => (i === 10 || j === 10 ? t.o : t.n), se = (i, j) => Math.sqrt(t.dd[Math.max(i, j) * W + Math.min(i, j)]) / N(i, j), vs = (i, j) => { if (!N(i, j)) return "NaN"; const d = (t.m[j] - t.m[i]) / N(i, j), e = se(i, j); return f3(d) + " (" + (e ? (d / e).toFixed(1) : "0") + ")"; };
    say(title + " " + parts[p] + (s ? " margin" : " total") + ", " + t.n + " games: app " + (t.m[0] / t.n).toFixed(3) + "; nearer than the app by: " + WAYS.map((w, i) => (i ? w + " " + vs(i, 0) + (i === 10 && t.o && t.o < t.n ? " on " + t.o + " games" : "") : "")).filter(Boolean).join(" | ") + " || settings beside ratings " + vs(7, 2) + ", mixed-up against average " + vs(9, 1)); }
}
export function tellRules(r, say = console.log) {
  for (const s of [0, 1]) for (const w of ["our line", "first line", "last line"]) { const a = r.rule[s + "|" + w + "|0"], b = r.rule[s + "|" + w + "|1"]; if (!a && !b) continue; say("  " + (s ? "margin" : "total") + ", " + w + " (before | since): " + RULES.map((n, i) => n + " " + pc(a && a[i]) + " | " + pc(b && b[i])).join("; ")); }
  for (const k of [...new Set(Object.keys(r.bet).filter((x) => x.endsWith("|Normal")).map((x) => x.replace(/\|1\|Normal$/, "|0|Normal")))].sort()) for (const mode of ["Normal", "Hard", ...BOTH]) { const [s, w, n] = k.split("|"), q = (e) => r.bet[[s, w, n, e, mode].join("|")] || []; say("  " + (s === "1" ? "margin" : "total") + ", " + w + ", " + n + ", " + mode + ", from a difference of " + EDGE.map((e, i) => e + ": " + pc(q(0)[i]) + " | " + pc(q(1)[i])).join("; ")); }
}
