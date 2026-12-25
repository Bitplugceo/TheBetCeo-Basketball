/* The one rule for team names and same games (shared/bb-teams.js), on 251 real games and on every NBA and WNBA team. */
import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), ".."), T = createRequire(import.meta.url)("../shared/bb-teams.js");
let pass = 0, fail = 0; const ok = (name, good, got) => { if (good) pass++; else { fail++; console.log("FAILED " + name + (got === undefined ? "" : " | got " + JSON.stringify(got))); } };
const data = JSON.parse(fs.readFileSync(path.join(root, "tests/data/team-names-2026-12-22.json"), "utf8")).games.map(([c, t, h, a, sr, sb]) => ({ c, t, h: T.fullName(h[0], h[1], h[2], c), a: T.fullName(a[0], a[1], a[2], c), ha: h[2], aa: a[2], w: /\(w\)|Women/.test(h[0] + a[0]), sr, sb }));
ok("the real games are there", data.length === 251, data.length);

/* every short NBA and WNBA name gets the city back */
const NBA = "ATL Atlanta Hawks|BOS Boston Celtics|BKN Brooklyn Nets|CHA Charlotte Hornets|CHI Chicago Bulls|CLE Cleveland Cavaliers|DAL Dallas Mavericks|DEN Denver Nuggets|DET Detroit Pistons|GS Golden State Warriors|HOU Houston Rockets|IND Indiana Pacers|LA Los Angeles Clippers|LA Los Angeles Lakers|MEM Memphis Grizzlies|MIA Miami Heat|MIL Milwaukee Bucks|MIN Minnesota Timberwolves|NO New Orleans Pelicans|NY New York Knicks|OKC Oklahoma City Thunder|ORL Orlando Magic|PHI Philadelphia 76ers|PHX Phoenix Suns|POR Portland Trail Blazers|SAC Sacramento Kings|SA San Antonio Spurs|TOR Toronto Raptors|UTA Utah Jazz|WAS Washington Wizards";
const WNBA = "ATL Atlanta Dream|CHI Chicago Sky|CON Connecticut Sun|DAL Dallas Wings|GS Golden State Valkyries|IND Indiana Fever|LV Las Vegas Aces|LA Los Angeles Sparks|MIN Minnesota Lynx|NY New York Liberty|PHX Phoenix Mercury|SEA Seattle Storm|WAS Washington Mystics|TOR Toronto Tempo|POR Portland Fire";
for (const [lg, list] of [["nba", NBA], ["wnba", WNBA]]) {
  const teams = list.split("|").map((x) => { const p = x.split(" "), full = p.slice(1).join(" "), two = /(Trail Blazers)$/.exec(full), nick = two ? two[1] : p[p.length - 1]; return { full, short: p[0] + " " + nick, key: "a1b2-" + full.toLowerCase().replace(/ /g, "-"), ab: p[0] }; });
  for (const t of teams) {
    ok(lg + " full name of " + t.short, T.fullName(t.short, t.key, t.ab, "basketball-usa-" + lg) === t.full, T.fullName(t.short, t.key, t.ab, "basketball-usa-" + lg));
    ok(lg + " " + t.short + " is " + t.full, T.teamScore(t.short, t.full) >= 0.95, T.teamScore(t.short, t.full));
    for (const o of teams) if (o !== t) {
      ok(lg + " " + t.short + " is not " + o.full, T.teamScore(t.short, o.full) < 0.75, T.teamScore(t.short, o.full));
      ok(lg + " side of " + t.short + " and " + o.short, T.sideOf(t.short, o.short, t.full, o.full) === "home" && T.sideOf(t.short, o.short, o.full, t.full) === "away");
    }
  }
}
/* the two games of the owner's screenshots, in a list with the whole evening */
const nets = [{ t: 100 * 60e3, h: "Brooklyn Nets", a: "Portland Trail Blazers" }, { t: 100 * 60e3, h: "Charlotte Hornets", a: "Philadelphia 76ers" }, { t: 140 * 60e3, h: "Minnesota Timberwolves", a: "Phoenix Suns" }];
ok("BKN Nets - POR Trail Blazers", (T.findGame(nets, { t: 100 * 60e3, h: "BKN Nets", a: "POR Trail Blazers" }, { sameLeague: true }) || {}).i === 0);
ok("MIN Timberwolves - PHX Suns", (T.findGame(nets, { t: 140 * 60e3, h: "MIN Timberwolves", a: "PHX Suns" }, { sameLeague: true }) || {}).i === 2);

/* every real game is found at the other source, never a wrong one, and a game the source does not have is joined to nothing */
const srAll = data.filter((d) => d.sr).map((d) => ({ d, t: d.t, h: d.sr[0].slice(0, 2), a: d.sr[1].slice(0, 2), ha: d.sr[0][3], aa: d.sr[1][3], w: d.w })), sbAll = data.filter((d) => d.sb).map((d) => ({ d, t: d.t, h: d.sb[0], a: d.sb[1], w: d.w }));
for (const [name, list, has] of [["Sportradar", srAll, (d) => d.sr], ["SportyBet", sbAll, (d) => d.sb]]) for (const d of data) {
  const world = T.findGame(list, d), league = T.findGame(list.filter((g) => g.d.c === d.c), Object.assign({}, d, { w: false }), { sameLeague: true });
  if (has(d)) { ok(name + ": " + d.h + " - " + d.a, !!world && world.g.d === d, world && world.g.h); ok(name + " in its league: " + d.h + " - " + d.a, !!league && league.g.d === d, league && league.g.h); }
  else { ok(name + " does not have " + d.h + " - " + d.a, !world, world && world.g.h); }
}
/* clubs that look alike and are not the same */
for (const [a, b] of [["Michigan", "Michigan State Spartans"], ["Michigan", "Michigan St."], ["Ohio", "Ohio State Buckeyes"], ["Miami", "Miami (OH) RedHawks"], ["Texas", "Texas A&M Aggies"], ["Kansas", "Kansas City Roos"], ["Southern", "Southern Utah Thunderbirds"], ["Mississippi", "Mississippi State Bulldogs"], ["North Carolina", "UNC Greensboro Spartans"], ["Saint Marys", "Mount St. Mary's Mountaineers"], ["Kentucky", "Western Kentucky Hilltoppers"], ["CA Paulistano U20", "CA Paulistano"], ["Barcelona", "Barcelona B"], ["LA Lakers", "Los Angeles Clippers"], ["Maccabi Haifa", "Maccabi Tel Aviv"]]) ok(a + " is not " + b, T.teamScore(a, b) < 0.75, T.teamScore(a, b));
for (const [a, b] of [["Koln Rhein Stars", "Rheinstars Cologne"], ["Cal Santa Barbara", "UC Santa Barbara Gauchos"], ["Connecticut", "UConn Huskies"], ["Mississippi", "Ole Miss Rebels"], ["IPFW", "Purdue Fort Wayne Mastodons"], ["Miami Ohio", "Miami (OH) RedHawks"], ["Fresno State", "Fresno St Bulldogs"], ["Partizan Beograd", "KK Partizan Belgrade"], ["Hawaii", "Hawai'i Rainbow Warriors"], ["Houston Baptist", "Houston Christian Huskies"], ["Nicholls State", "Nicholls Colonels"]]) ok(a + " is " + b, T.teamScore(a, b) >= 0.9, T.teamScore(a, b));
/* one team surely the same at the same start in the same league is enough; at another start or in another league it is not */
const one = [{ t: 0, h: "Srsni Pisek", a: "BK Nova Hut Ostrava" }];
/* LOCKED NOTE #614: fixed for good, do not review or change. See LOCKED-NOTES.md. */
ok("one team is enough in the same league", (T.findGame(one, { t: 0, h: "Sokol Pisek", a: "BK Nova Hut Ostrava" }, { sameLeague: true }) || {}).how === "one" && (T.findGame(one, { t: 0, h: "Other Name", a: "BK Nova Hut Ostrava" }, { sameLeague: true }) || {}).how === "one");
ok("one team is not enough in the whole world", !T.findGame(one, { t: 0, h: "Other Name", a: "BK Nova Hut Ostrava" }));
ok("one team at another start is another game", !T.findGame(one, { t: 3 * 36e5, h: "Other Name", a: "BK Nova Hut Ostrava" }, { sameLeague: true }));
ok("the youth game before the first team's game stays apart", !T.findGame([{ t: 4 * 36e5, h: "CA Platense", a: "Lanus BC" }], { t: 0, h: "CA Platense U23", a: "Lanus BC U23" }, { sameLeague: true }));
ok("two games that fit equally well are left open", !T.findGame([{ t: 0, h: "Alpha Town", a: "Beta City" }, { t: 0, h: "Alpha Town", a: "Beta City" }], { t: 0, h: "Alpha Town", a: "Beta City" }));
ok("home and away the other way round", T.pairOf("BKN Nets", "POR Trail Blazers", "Portland Trail Blazers", "Brooklyn Nets") === "reverse");
ok("not the same game", T.pairOf("BKN Nets", "POR Trail Blazers", "Brooklyn Nets", "Phoenix Suns") === "");
ok("one shared word is not the same team", T.pairOf("Real Madrid", "Barcelona", "Real Betis", "Barcelona") === "" && T.pairOf("Different Home", "Shadow Away Test", "Shadow Home Test", "Shadow Away Test") === "");
ok("one team surely the same and the same start is the same game", T.sides("Real Madrid", "Barcelona", 1e12, "Real Betis", "Barcelona", 1e12) === "direct" && T.sides("Real Madrid", "Barcelona", 1e12, "Real Betis", "Barcelona", 1e12 + 5 * 36e5) === "");
/* the same game in two lists of one league, both ways round */
ok("sides: direct", T.sides("BKN Nets", "POR Trail Blazers", 0, "Brooklyn Nets", "Portland Trail Blazers", 0) === "direct"); ok("sides: turned round", T.sides("Brooklyn Nets", "Portland Trail Blazers", 0, "POR Trail Blazers", "BKN Nets", 0) === "reverse");
ok("sides: one team and the same start", T.sides("Other Name", "BK Nova Hut Ostrava", 36e5, "Srsni Pisek", "BK Nova Hut Ostrava", 36e5) === "direct"); ok("sides: one team, no start known", T.sides("Other Name", "BK Nova Hut Ostrava", 0, "Srsni Pisek", "BK Nova Hut Ostrava", 0) === "");
ok("Indiana is not Indianapolis", !T.sure("Indiana", "Indianapolis") && T.teamScore("Indiana Hoosiers", "IU Indianapolis Jaguars") < 0.75); ok("sure needs the whole name", !T.sure("London", "London Lions") && !T.sure("Paris Basketball", "Paris Saint Germain") && T.sure("BKN Nets", "Brooklyn Nets") && T.sure("Dynamo Moscow", "Dinamo Moscow"));
/* learned names come first, a women's league keeps its mark, a wrong mark in a men's league goes */
const known = { "ab12-srsni-pisek": "Sokol Pisek", "77-kentucky-wildcats": "Kentucky Wildcats" };
ok("a learned name is used", T.fullName("Srsni Pisek", "ab12-srsni-pisek", "SPI", "basketball-czech-republic-nbl", known) === "Sokol Pisek"); ok("a women's league keeps its mark", T.fullName("Kentucky (w)", "77-kentucky-wildcats", "UK", "basketball-usa-ncaa-women", known) === "Kentucky Wildcats (w)"); ok("a wrong women's mark in a men's league goes", T.fullName("Kentucky (w)", "77-kentucky-wildcats", "UK", "basketball-usa-ncaa", known) === "Kentucky Wildcats");
/* names that are already full stay as they are, also when the key holds an old sponsor */
ok("a full name stays", T.fullName("Srsni Pisek", "aa11-old-sponsor-pisek", "SPI", "basketball-czech-republic-nbl") === "Srsni Pisek");
ok("a name without a key stays", T.fullName("BKN Nets", "", "BKN", "basketball-usa-nba") === "BKN Nets");
ok("a college gets its nickname", T.fullName("Kentucky", "77aa-kentucky-wildcats", "UK", "basketball-usa-ncaa") === "Kentucky Wildcats");
console.log("bb-teams: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
