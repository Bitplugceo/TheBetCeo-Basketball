/* Design (the owner's order of 23 Dec 2026): real games worked through, so anyone can see how the rule of the engine (shared/one-rule.js) decides. For the NBA's stored games of this season with the
   bookmaker's own line it takes our number, the side it asks for, the meetings since the start of last season and the last ten games of both teams, all from before the game, and prints the latest game
   of each kind: both agree, the form is against it, the meetings are against it, hardly met. The latest one, whatever its result was. It only reads.  CF_TOKEN=... CF_ACC=... node tools/example-job.mjs */
import { createRequire } from "module"; import { fileURLToPath } from "url"; import path from "path"; createRequire(import.meta.url)("../shared/one-rule.js"); const RULE = globalThis.engineRule;
const TEAMS = "x,Atlanta,Boston,New Orleans,Chicago,Cleveland,Dallas,Denver,Detroit,Golden State,Houston,Indiana,LA Clippers,LA Lakers,Miami,Milwaukee,Minnesota,Brooklyn,New York,Orlando,Philadelphia,Phoenix,Portland,Sacramento,San Antonio,Oklahoma City,Utah,Washington,Toronto,Memphis,Charlotte".split(",");
export const KINDS = [["both back the pick: it plays", (x) => !x.why && x.met.decided >= 2], ["the form is against it: no play", (x) => x.why === "form" && x.met.decided >= 2], ["the meetings are against it: no play", (x) => x.why === "meetings"], ["hardly met, the form decides alone: it plays", (x) => !x.why && x.met.decided < 2]];
/* games: { t, a, b, y: [[total, margin]], rate, line, extra }, the oldest first. Every game with a line of its own day, and what the rule says about our pick on the total */
export function judge(games) {
  const own = new Map(), out = [], of = (t) => own.get(t) || [];
  for (const g of games) {
    const line = g.line && (g.line.t[0] || g.line.t[1]), num = g.rate && g.rate[0] && g.rate[0][0] + g.extra[0], d = new Date(g.t * 1000), y = d.getUTCFullYear() - (d.getUTCMonth() >= 7 ? 0 : 1), from = Date.UTC(y - 1, 7, 1) / 1000;
    if (line && Number.isFinite(num) && num !== line) {
      const side = num > line ? "OVER" : "UNDER", ten = (t) => of(t).slice(0, RULE.FORM).map((x) => x.y[0][0]), met = of(g.a).filter((x) => (x.a === g.b || x.b === g.b) && x.t >= from).slice(0, RULE.MEETINGS).map((x) => x.y[0][0]), c = RULE.count(met, line, side, RULE.MEETINGS), form = RULE.form({ A: ten(g.a), B: ten(g.b) }, line, side);
      out.push({ g, line, num, side, met: c, values: met, A: ten(g.a), B: ten(g.b), form, why: RULE.agree({ status: c.decided >= 2 && c.hits < c.required ? "FAIL" : "PASS", decided: c.decided }, form), won: g.final[0] === line ? null : g.final[0] > line === (side === "OVER") });
    }
    for (const t of [g.a, g.b]) { const l = own.get(t) || []; l.unshift(g); if (l.length > 200) l.length = 200; own.set(t, l); }
  }
  return out;
}
export function tell(x, name) {
  const g = x.g, c = x.met; return [name(g.a) + " v " + name(g.b) + ", " + new Date(g.t * 1000).toISOString().slice(0, 10), "  line " + x.line + ", our number " + x.num.toFixed(1) + ": " + x.side + " " + x.line,
    "  meetings: " + (x.values.join(", ") || "none") + " = " + c.hits + "/" + c.decided + (c.required ? ", needs " + c.required : ", too few to ask"), "  " + name(g.a) + " last ten: " + x.A.join(", ") + " = " + x.form.A.hits + "/" + x.form.A.decided, "  " + name(g.b) + " last ten: " + x.B.join(", ") + " = " + x.form.B.hits + "/" + x.form.B.decided,
    "  answer: " + (x.why === "form" ? "NO PLAY, the form is against it" : x.why ? "NO PLAY, the meetings are against it" : "PLAY " + x.side + " " + x.line), "  the game ended " + g.final[0] + ": " + (x.won === null ? "money back" : x.won ? "the pick was right" : "the pick was wrong")].join("\n");
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) (async () => {
  const { openStore } = await import("./r2-store.mjs"), { SS_PREFIX } = await import("./season-store.mjs"), { bring } = await import("./settings-job.mjs"), store = openStore(), file = await store.json(SS_PREFIX + "ut/132.json.gz"), { prepare } = await import("./ratings-core.mjs"), { joinGames } = await import("./past-lines.mjs"), had = await store.json(SS_PREFIX + "lines-nba.json.gz"), names = new Map();
  /* the stored games name teams by number; the list of the lines has the public team numbers of ESPN */
  { const J = joinGames(had.list, file.games.map((g) => [g[0], g[1], g[2], g[3], g[6], g[7]])), of = new Map(had.list.map((g) => [g[0], g])); prepare(file).rows.forEach((p) => { const j = J.joined.get(p.id), g = j && of.get(j[0]); if (g) { names.set(p.a, TEAMS[j[1] ? g[3] : g[2]]); names.set(p.b, TEAMS[j[1] ? g[2] : g[3]]); } }); }
  const nm = (id) => names.get(id) || "team " + id, all = judge(bring(file, had).games); console.log(all.length + " NBA games with a line; the latest of " + new Date((all.length ? all[all.length - 1].g.t : 0) * 1000).toISOString().slice(0, 10));
  for (const [title, is] of KINDS) { const l = all.filter(is), w = l.filter((x) => x.won !== null); console.log("\n== " + title + " (" + l.length + " games, the pick was right in " + w.filter((x) => x.won).length + " of " + w.length + ")"); l.slice(-2).reverse().forEach((x) => console.log(tell(x, nm))); }
})().catch((e) => { console.log("::error::Example: " + ((e && e.stack) || e)); process.exit(1); });
