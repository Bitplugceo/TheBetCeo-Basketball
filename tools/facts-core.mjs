/* Design (owner's order of 31 December 2026): what a box score tells beside the points, for the NBA and the WNBA: both teams' full lines, how long the game was, who whistled it and in which city. Out of
   it come possessions, pace and points per 100 possessions, with one formula of our own (0.44 of the free throws end a possession), never mixed with a table of somebody else. A box that does not add up
   counts for nothing and is never repaired. Referees stand as a number, not by name. This file only thinks; tools/signals-job.mjs reads and writes.
     facts: [home line, away line, periods, [referees], city, neutral]   a line: [2+3 made, tried, 3 made, tried, free throws made, tried, rebounds in attack, in defence, assists, balls lost, steals, blocks, fouls] */
import crypto from "crypto";
export const F = { FGM: 0, FGA: 1, TPM: 2, TPA: 3, FTM: 4, FTA: 5, ORB: 6, DRB: 7, AST: 8, TOV: 9, STL: 10, BLK: 11, PF: 12 }, SHARE = 0.44;
const whole = (s) => (/^\d{1,3}$/.test(String(s === undefined || s === null ? "" : s).trim()) ? Number(s) : NaN), mark = (s) => parseInt(crypto.createHash("sha1").update(String(s).toLowerCase().replace(/[^a-z]/g, "")).digest("hex").slice(0, 8), 16);
/* g: [id, start, home, away, points home, points away] */
export function factsOf(body, g) {
  const T = (body && body.boxscore && body.boxscore.teams) || [], out = [null, null]; if (T.length !== 2) return null;
  for (const t of T) {
    const i = t && t.homeAway === "home" ? 0 : t && t.homeAway === "away" ? 1 : -1; if (i < 0 || out[i]) return null; const by = new Map((t.statistics || []).filter((s) => s && s.name).map((s) => [String(s.name), String(s.displayValue === undefined ? "" : s.displayValue)]));
    const two = (n) => { const x = [...by].find(([k]) => k.split("-")[0] === n + "Made"), m = /^(\d{1,3})-(\d{1,3})$/.exec(x ? x[1].trim() : ""); return m ? [Number(m[1]), Number(m[2])] : [NaN, NaN]; }, one = (n) => whole(by.get(n));
    const lost = whole(by.get("totalTurnovers")), l = [...two("fieldGoals"), ...two("threePointFieldGoals"), ...two("freeThrows"), one("offensiveRebounds"), one("defensiveRebounds"), one("assists"), Number.isFinite(lost) ? lost : one("turnovers"), one("steals"), one("blocks"), one("fouls")];
    if (!l.every(Number.isInteger) || 2 * l[F.FGM] + l[F.TPM] + l[F.FTM] !== g[4 + i] || l[F.FGM] > l[F.FGA] || l[F.TPM] > l[F.TPA] || l[F.FTM] > l[F.FTA] || l[F.TPM] > l[F.FGM]) return null; out[i] = l;
  }
  const c = (((body.header || {}).competitions || [])[0]) || {}, n = Math.max(0, ...(c.competitors || []).map((x) => (x.linescores || []).length)), p = n >= 4 && n <= 10 ? n : null; if (!p || Math.abs(poss(out[0]) - poss(out[1])) > 6) return null;
  const info = body.gameInfo || {}, a = (info.venue || {}).address || {}; return [out[0], out[1], p, [...new Set((info.officials || []).map((o) => o && (o.fullName || o.displayName)).filter(Boolean).map(mark))], a.city ? String(a.city) : null, c.neutralSite === true ? 1 : 0];
}
export const poss = (l) => l[F.FGA] - l[F.ORB] + l[F.TOV] + SHARE * l[F.FTA], points = (l) => 2 * l[F.FGM] + l[F.TPM] + l[F.FTM], minutesOf = (periods, whole_) => whole_ + 5 * (periods - 4);
/* what one game shows. whole_: 48 minutes in the NBA, 40 in the WNBA; overtime is taken out of the pace. null when a number is out of every sense */
export function game(f, whole_) {
  const p = [poss(f[0]), poss(f[1])], P = (p[0] + p[1]) / 2, min = minutesOf(f[2], whole_), one = (l, o, i) => ({ rtg: 100 * points(l) / P, efg: (l[F.FGM] + 0.5 * l[F.TPM]) / l[F.FGA], ts: points(l) / (2 * (l[F.FGA] + SHARE * l[F.FTA])), tov: l[F.TOV] / p[i], orb: l[F.ORB] / (l[F.ORB] + o[F.DRB]), ftr: l[F.FTM] / l[F.FGA] });
  const g = { poss: P, pace: P * whole_ / min, min, home: one(f[0], f[1], 0), away: one(f[1], f[0], 1), fouls: (f[0][F.PF] + f[1][F.PF]) * whole_ / min, fta: (f[0][F.FTA] + f[1][F.FTA]) * whole_ / min }, low = whole_ === 48 ? 75 : 60, high = whole_ === 48 ? 130 : 105;
  return g.pace >= low && g.pace <= high && [g.home, g.away].every((x) => x.rtg >= 60 && x.rtg <= 160) ? g : null;
}
/* the cities these leagues play in: width, length, clock, height above the sea in metres. Read on 31 December 2026 from the airport of each city in the free table "airportsdata" (20261229, MIT);
   a city that does not stand here has no distance, no clock and no height */
export const CITIES = {
  "Atlanta": [33.64, -84.43, "America/New_York", 313], "College Park": [33.64, -84.43, "America/New_York", 313], "Boston": [42.36, -71.01, "America/New_York", 6], "Brooklyn": [40.64, -73.78, "America/New_York", 4], "New York": [40.78, -73.87, "America/New_York", 6],
  "Charlotte": [35.21, -80.95, "America/New_York", 228], "Chicago": [41.79, -87.75, "America/Chicago", 189], "Cleveland": [41.41, -81.85, "America/New_York", 244], "Dallas": [32.85, -96.85, "America/Chicago", 148], "Arlington": [32.9, -97.04, "America/Chicago", 185],
  "Denver": [39.86, -104.67, "America/Denver", 1656], "Detroit": [42.41, -83.01, "America/Detroit", 190], "San Francisco": [37.62, -122.38, "America/Los_Angeles", 4], "Houston": [29.65, -95.28, "America/Chicago", 14], "Indianapolis": [39.72, -86.29, "America/Indiana/Indianapolis", 243],
  "Los Angeles": [33.94, -118.41, "America/Los_Angeles", 39], "Inglewood": [33.94, -118.41, "America/Los_Angeles", 39], "Memphis": [35.04, -89.98, "America/Chicago", 104], "Miami": [25.8, -80.29, "America/New_York", 3], "Milwaukee": [42.95, -87.9, "America/Chicago", 222],
  "Minneapolis": [44.88, -93.22, "America/Chicago", 257], "New Orleans": [29.99, -90.26, "America/Chicago", 1], "Oklahoma City": [35.39, -97.6, "America/Chicago", 395], "Orlando": [28.43, -81.31, "America/New_York", 29], "Philadelphia": [39.87, -75.24, "America/New_York", 11],
  "Phoenix": [33.43, -112.01, "America/Phoenix", 346], "Portland": [45.59, -122.6, "America/Los_Angeles", 9], "Sacramento": [38.51, -121.49, "America/Los_Angeles", 7], "San Antonio": [29.53, -98.47, "America/Chicago", 247], "Austin": [30.19, -97.67, "America/Chicago", 165],
  "Toronto": [43.68, -79.63, "America/Toronto", 173], "Salt Lake City": [40.79, -111.98, "America/Denver", 1290], "Washington": [38.85, -77.04, "America/New_York", 4], "Las Vegas": [36.08, -115.15, "America/Los_Angeles", 665], "Paradise": [36.08, -115.15, "America/Los_Angeles", 665],
  "Seattle": [47.45, -122.31, "America/Los_Angeles", 132], "Uncasville": [41.33, -72.05, "America/New_York", 3], "Vancouver": [49.19, -123.18, "America/Vancouver", 4], "Mexico City": [19.44, -99.07, "America/Mexico_City", 2230], "Paris": [49.01, 2.55, "Europe/Paris", 119],
  "London": [51.47, -0.46, "Europe/London", 25], "Berlin": [52.36, 13.5, "Europe/Berlin", 48], "Baltimore": [39.18, -76.67, "America/New_York", 44], "Tampa": [27.98, -82.53, "America/New_York", 8], "Hartford": [41.94, -72.68, "America/New_York", 53], "Montreal": [45.47, -73.74, "America/Toronto", 36], "Long Beach": [33.82, -118.15, "America/Los_Angeles", 18], "Elmont": [40.64, -73.78, "America/New_York", 4], "Fairfax": [38.95, -77.46, "America/New_York", 95], "San Jose": [37.36, -121.93, "America/Los_Angeles", 19],
};
export function distance(a, b) { const R = Math.PI / 180, s = (x) => Math.sin(x / 2) ** 2, h = s((b[0] - a[0]) * R) + Math.cos(a[0] * R) * Math.cos(b[0] * R) * s((b[1] - a[1]) * R); return 2 * 6371 * Math.asin(Math.sqrt(h)); }
const clocks = new Map(), shown = (zone) => clocks.get(zone) || (clocks.set(zone, new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" })), clocks.get(zone));
/* hours ahead of Greenwich at that moment, summer time counted */
export function ahead(zone, t) { const p = Object.fromEntries(shown(zone).formatToParts(new Date(t * 1000)).map((x) => [x.type, Number(x.value)])), was = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) / 1000; return Math.round((was - t) / 900) / 4; }
export const hourAt = (zone, t) => (((t / 3600 + ahead(zone, t)) % 24) + 24) % 24;
/* one team's way to tonight's city. before: { t, city } of its last game. null where a city is not known; never 0 for "not known" */
export function trip(before, city, t) {
  const to = CITIES[city], from = before && CITIES[before.city]; if (!to || !from || t - before.t > 10 * 86400) return null; const z = ahead(to[2], t) - ahead(from[2], t), h = hourAt(to[2], t); return { km: distance(from, to), z, hour: h, body: h - z, gain: (to[3] - from[3]) / 0.3048, night: h >= 17 || h < 1, back: t - before.t < 30 * 3600 };
}
