/* Design (owner's yes of 31 December 2026 to the plan): one door for every pick. A pick stands when its honest chance times the real price is above 1 + 2%, and its lower end times the price still above 0.97.
   First it only runs beside the rule that plays now, over every finished prediction with both prices of its line. Each chance here was worked out only from games that had ended before the day of the prediction.
   It is shown to the owner when 300 of its picks are settled; it changes no pick by itself. */
import { measure, sum } from "./ev-lab.mjs";
export const DOOR = Object.freeze({ value: 0.02, low: 0.97, need: 300 });
export const opens = (x) => x.c * x.paid > 1 + DOOR.value && x.low * x.paid > DOOR.low;
/* E: the evidence engine; rows: finished predictions with their ratings; toBets: how a row becomes a bet (tools/ratings-job.mjs) */
export function doorBets(E, rows, now, toBets) {
  const J = E.centreWalk(E.centreList(rows), now).judged, by = new Map(), made = J.map((it) => { const q = it.row, r = q.src, x = Object.assign({}, r, { line: q.line, honest: it.p, side: q.market === "handicap" ? (q.side > 0 ? "TEAM_A" : "TEAM_B") : q.side > 0 ? "OVER" : "UNDER", decision: q.same ? r.decision : "NO_PLAY" }); by.set(r.eventKey + "|" + r.market, it); return x; });
  return toBets(made).map((b) => Object.assign(b, { it: by.get(b.g + "|" + (b.of || b.k)) }));
}
export function door(bets, games, idOf) {
  const all = [], miss = {}; for (const b of bets) { const x = b.it ? measure(b, games, idOf) : { why: "chance" }; if (x.why) { miss[x.why] = (miss[x.why] || 0) + 1; continue; } all.push(Object.assign(x, { low: b.it.low })); }
  all.sort((a, b) => a.t - b.t); const S = (f) => sum(all.filter(f)), one = S(opens), days = all.length ? Math.max(1, (all[all.length - 1].t - all[0].t) / 864e5) : 1;
  return { bets: bets.length, n: all.length, miss, all: sum(all), now: S((x) => x.play), nowPaid: S((x) => x.play && x.c * x.paid >= 1), value: S((x) => x.c * x.paid > 1), door: one, perDay: Math.round(10 * one.n / days) / 10, enough: one.n >= DOOR.need, good: one.n >= DOOR.need && one.back - 100 > 1.645 * one.se && one.closes >= 0.5 * one.n && one.clv > 0 };
}
const say = (s) => (s.n ? s.n + " predictions of " + s.games + " games, " + s.hit + "% won (" + s.need + "% needed at their prices), 100 on each brought back " + s.back + (s.se === null ? "" : " +-" + s.se) + (s.closes ? ", against the last price " + (s.clv > 0 ? "+" : "") + s.clv + "% on " + s.closes : "") : "none");
export const tellDoor = (R) => (!R.n ? ["One door, only measured: no finished prediction with an honest chance and both prices of its line yet (left out: " + JSON.stringify(R.miss) + ")."] : ["One door, only measured, no pick is changed: " + R.n + " finished predictions with the honest chance of their day and both prices of their line; left out " + JSON.stringify(R.miss) + ".",
  "  all, the side our number takes: " + say(R.all), "  picks of the rule that played: " + say(R.now), "  of these, honest chance times price at least 1: " + say(R.nowPaid), "  honest chance times price above 1, whatever the old rules said: " + say(R.value), "  THE DOOR: " + say(R.door) + "; " + R.perDay + " a day",
  "  " + (R.good ? "It paid. It may be shown to the owner, who decides." : R.enough ? "It did not prove that it pays." : "It needs " + DOOR.need + " settled picks; it has " + R.door.n + ".")]);
