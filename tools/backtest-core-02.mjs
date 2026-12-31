/* Split part 2 of 2 of tools/backtest-core.mjs (maximum-split pilot; behaviour unchanged). */
import { E, LATER_FROM, M, MARKETS, SETTINGS } from "./backtest-core-01.mjs";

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
