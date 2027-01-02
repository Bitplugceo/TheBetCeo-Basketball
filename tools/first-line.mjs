/* Design: the first line a bookmaker showed for a game, out of the recorder's days. Line numbers only: no price is read (owner, 2 Jan 2027: the tests against real prices are removed). */
export const MARKETS = { total: "225", handicap: "223" }, BOOKS = { sb: "SportyBet", bb: "Bangbet" };
export const phi = (x) => { const t = 1 / (1 + 0.2316419 * Math.abs(x)), d = Math.exp(-x * x / 2) / 2.5066282746, p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return x > 0 ? 1 - p : p; };
/* x: one market of the recorder, x.o: [time, [[line, how near to even, marks: 1 main line, 2 and 4 closed, ...]]]. The main line counts, else the one nearest to even; a closed line never */
export function firstOf(x) {
  if (!x || !Array.isArray(x.o) || !Array.isArray(x.o[1])) return null; const rows = x.o[1].filter((v) => Array.isArray(v) && Number.isFinite(v[0]) && !(v[2] & 6)); if (!rows.length) return null;
  const off = (v) => (v[1] === null ? 5000 : Math.abs(v[1] - 5000)), m = rows.find((v) => v[2] & 1) || rows.reduce((a, b) => (off(b) < off(a) ? b : a)); return { at: x.o[0], line: m[0] };
}
