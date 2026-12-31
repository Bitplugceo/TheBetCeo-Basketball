/* Design (owner's order of 31 December 2026): college games between a big school and a small one, bought in for one night. The detector looks only at what is known before the start: the day, the line
   and the total of the bookmaker, the ranks, the schedule, the division and the conference. Every check says true, false or null (not known), and "not known" is never turned into one of the other two.
   It writes a receipt and changes nothing: no number, no grade, no pick, no slip. College men only; women need limits of their own, and every other league is out of scope.
     in: { competition, date "YYYY-MM-DD" (local), venue "HOME" | "AWAY" | "NEUTRAL" | null for the favourite, spread: points the favourite gives, total, favRank, dogRank, rankSystem, provisional,
           dogGames, dogRoad, dogNeutral, dogHomeD1, favDivision, dogDivision ("D1", "D2", "D3", "NAIA", "NCCAA", "NON_D1" when only that is known, "TRANSITIONING" or null), dogConference, returnGame } */
export const CONFIG = Object.freeze({ version: "2026-12-31a", spread: 20, dogTotal: 58.5, favTotal: 86.5, high: 25, extreme: 35, dogHigh: 55.5, january: 30, favRank: 75, dogRank: 275, road: 0.75, roadGames: 4, homeD1: 1, season: "2026-27", low: ["SWAC", "MEAC", "NEC", "OVC", "SLND"] });
const LOW = ["D2", "D3", "NAIA", "NCCAA", "NON_D1"], num = (x) => typeof x === "number" && Number.isFinite(x), t10 = (x) => Math.round(x * 1e6) / 1e6;
const any = (l) => (l.includes(true) ? true : l.includes(null) ? null : false);
export function detect(x, cfg = CONFIG) {
  const out = { v: cfg.version, competition: x.competition || null, outcome: null, severity: null, route: null, codes: [], missing: [], near: null }; if (x.competition !== "NCAA_MEN_D1") { out.outcome = "OUT_OF_SCOPE"; out.codes = ["OUT_OF_SCOPE"]; return out; }
  const S = num(x.spread) && x.spread > 0 ? x.spread : null, T = num(x.total) ? x.total : null, fav = S !== null && T !== null ? t10((T + S) / 2) : null, dog = S !== null && T !== null ? t10((T - S) / 2) : null, miss = (k, v) => { if (v) out.missing.push(k); };
  miss("spread", S === null); miss("total", T === null); out.fav = fav; out.dog = dog;
  /* A: the day */
  const m = Number(String(x.date || "").slice(5, 7)) || null, div = [x.favDivision || null, x.dogDivision || null], non = div.map((d) => (d === null ? null : LOW.includes(d))); miss("division", div.includes(null));
  const A1 = m === null ? null : m === 11 || m === 12, A2 = any(non), A3 = m === null ? null : m !== 1 ? false : S === null ? null : S >= cfg.january, A = A1 || A2 === true || A3 ? true : A3 === null || A1 === null ? null : false; if (m === null) miss("date", true);
  /* B: the line */
  const B1 = S === null ? null : S >= cfg.spread, B2 = dog === null ? null : dog <= cfg.dogTotal, B3 = fav === null ? null : fav >= cfg.favTotal, B = any([B1, B2, B3]);
  /* C: what kind of game */
  const outside = non[1] === true, rank = num(x.favRank) && num(x.dogRank), C1 = S === null ? null : outside ? false : rank ? x.favRank <= cfg.favRank && x.dogRank >= cfg.dogRank : null; if (C1 === null && S !== null) miss("rank", true);
  const base = num(x.dogGames) && num(x.dogNeutral) && num(x.dogRoad) ? x.dogGames - x.dogNeutral : null, r1 = base === null || base < cfg.roadGames ? null : x.dogRoad / base >= cfg.road, r2 = num(x.dogHomeD1) ? x.dogHomeD1 <= cfg.homeD1 : null, C2 = any([r1, r2]); miss("road", C2 === null);
  const C3 = div[1] === null ? null : outside, home = x.venue === "HOME" ? true : x.venue ? false : null, small = x.dogConference ? cfg.low.includes(x.dogConference) : null, both = S === null ? null : home === false || small === false ? false : home === null || small === null ? null : true, C4 = both === true && x.returnGame === true ? false : both, part = C4 === true && x.returnGame !== false;
  miss("venue", home === null); miss("conference", small === null); const C = [C1, C2, C3, C4], yes = C.filter((c) => c === true).length, open = C.filter((c) => c === null).length, isC = yes >= 2 ? true : yes + open < 2 ? false : null;
  Object.assign(out, { A, B, C: isC, arms: { A1, A2, A3, B1, B2, B3, C1, C2, C3, C4 }, partial: part, provisional: x.provisional === true });
  /* D: how big */
  const severe = () => { if (S !== null && S >= cfg.extreme) return ["EXTREME", "SPREAD"]; if (S !== null && S >= cfg.high) return ["HIGH", "SPREAD"]; if (outside) return ["HIGH", "NON_D1"]; if (dog !== null && dog <= cfg.dogHigh) return ["HIGH", "IMPLIED_DOG"]; if (S !== null && S >= cfg.spread) return ["MODERATE", "SPREAD"]; if (B3) return ["MODERATE", "IMPLIED_FAV"]; return B2 ? ["MODERATE", "IMPLIED_DOG"] : [null, null]; };
  const fired = Object.keys(out.arms).filter((k) => out.arms[k] === true).map((k) => (k === "C4" && part ? "C4_PARTIAL" : k)), end = (o, sev, code) => { out.outcome = o; if (sev) [out.severity, out.route] = sev; out.codes = (code || []).concat(fired); return out; };
  if (non.includes(true) || div.includes("TRANSITIONING")) return end("CROSS_DIVISION_VETO", severe(), [non[1] ? "VETO_NON_D1_DOG" : non[0] ? "CROSS_DIVISION_OTHER" : "VETO_TRANSITIONING"]);
  if (div.includes(null)) { /* never quietly a normal game, whatever the line says */ const s = severe(); return end("UNKNOWN_DIVISION", s[0] === "EXTREME" ? s : ["HIGH", s[1]], ["DIVISION_UNKNOWN"]); }
  if (A && B && isC) return end("CONFIRMED_MISMATCH", severe());
  if (B === true && (A === null || isC === null)) { const s = severe(); return end("MISMATCH_UNCONFIRMED", s[0] === "EXTREME" ? s : ["HIGH", s[1]], [A === null ? "A_UNKNOWN" : "C_UNKNOWN"]); }
  if (B === true && (A === false || yes === 1)) { out.near = A === false ? "OUT_OF_WINDOW" : "ONE_CONFIRMATION"; return end("NEAR_MISS", null, [out.near]); }
  if (B === null) return end("UNDECIDABLE", null, ["NO_LINE"]); return end("NOT_MISMATCH", null, [B ? "NO_CONFIRMATION" : "NO_LINE_ARM"]);
}
/* a fault in the detector never reaches anything else */
export const safely = (x, cfg = CONFIG, f = detect) => { try { return f(x, cfg); } catch (e) { return { v: cfg.version, outcome: "DETECTOR_ERROR", severity: null, codes: ["DETECTOR_ERROR"], missing: [], why: String((e && e.message) || e).slice(0, 80) }; } };
/* what the groups did against the line: n, how far the margin and the total fell from it on average and in spread, and how often the favourite and the over came in */
export function groups(list) {
  const by = new Map(), put = (k, x) => { let c = by.get(k); if (!c) by.set(k, (c = { n: 0, m: 0, mm: 0, t: 0, tt: 0, nt: 0, fav: 0, dogs: 0, over: 0, under: 0, own: 0, no: 0 })); c.n++; c.m += x.m; c.mm += x.m * x.m; if (x.m > 0) c.fav++; else if (x.m < 0) c.dogs++; if (x.t !== null) { c.nt++; c.t += x.t; c.tt += x.t * x.t; if (x.t > 0) c.over++; else if (x.t < 0) c.under++; } if (Number.isFinite(x.own)) { c.no++; c.own += x.own; } };
  for (const x of list) { put(x.outcome, x); if (x.severity && x.outcome === "CONFIRMED_MISMATCH") put("CONFIRMED_MISMATCH " + x.severity, x); } const r = (v, d = 2) => (Number.isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : null), sd = (s, q, n) => (n > 1 ? Math.sqrt(Math.max(0, q / n - (s / n) ** 2)) : NaN);
  return Object.fromEntries([...by].map(([k, c]) => [k, { n: c.n, favourite: r(c.m / c.n), marginSd: r(sd(c.m, c.mm, c.n)), total: r(c.nt ? c.t / c.nt : NaN), totalSd: r(sd(c.t, c.tt, c.nt)), favCovers: r(100 * c.fav / (c.fav + c.dogs), 1), overs: r(100 * c.over / (c.over + c.under), 1), ownMiss: r(c.no ? c.own / c.no : NaN) }]));
}
