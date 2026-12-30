/* PART of index.html. */
const ESPN_LEAGUE_SLUGS = {
nba: "nba",
wnba: "wnba",
wnba_pre: "wnba",
usa_nba_preseason: "nba",
ncaa: "mens-college-basketball",
ncaaw: "womens-college-basketball",
nba_gl: "nba-development",
nba_summer: "nba-summer-las-vegas",
euroleague: "euroleague",
acb: "acb",
ausnbl: "nbl",
lba: "lba"
};
function getEspnLeagueSlug(league) {
const _k = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "") : String(league || "").toLowerCase().trim();
if (typeof ESPN_SITE_API_DEAD_KEYS !== "undefined" && ESPN_SITE_API_DEAD_KEYS.has(_k)) return null;
return ESPN_LEAGUE_SLUGS[_k] || null;
}
const ESPN_LEAGUE_ALIASES = {
nba: [ "nba", "nationalbasketballassociation" ],
wnba: [ "wnba", "womensnationalbasketballassociation" ],
"mens-college-basketball": [ "menscollegebasketball", "ncaam", "ncaamb", "ncaamensbasketball", "ncaamenbasketball", "ncaamensbasketballtournament", "mcb" ],
"womens-college-basketball": [ "womenscollegebasketball", "ncaaw", "ncaawb", "ncaawomensbasketball", "ncaawomenbasketball", "wcb" ],
"nba-development": [ "nbadevelopment", "nbagl", "nbagleague", "gleague", "nbadevelopmentleague" ],
"nba-summer-las-vegas": [ "nbasummerlasvegas", "nbasummerleague", "nbasummer", "summerleague", "nbasl", "nbasummerleaguelasvegas" ],
nbl: [ "nbl", "nationalbasketballleague", "australiannbl" ]
};
/* LOCKED INPUT bbEspnNormTag: owner order, do not change. */
function bbEspnNormTag(v) {
return String(v == null ? "" : v).toLowerCase().replace(/[^a-z0-9]+/g, "");
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEspnEventMatchesLeague: owner order, do not change. */
function bbEspnEventMatchesLeague(ev, comp, wantSlug) {
const want = bbEspnNormTag(wantSlug);
if (!want) return true;
const L = ev && ev.league != null ? ev.league : comp && comp.league != null ? comp.league : null;
if (L == null) return true;
const tags = [];
if (typeof L === "object") {
[ L.slug, L.abbreviation, L.name, L.shortName, L.midsizeName, L.displayName ].forEach(t => {
const n = bbEspnNormTag(t);
if (n) tags.push(n);
});
} else {
const n = bbEspnNormTag(L);
if (n) tags.push(n);
}
if (!tags.length) return true;
const ok = new Set([ want ]);
(ESPN_LEAGUE_ALIASES[String(wantSlug).toLowerCase()] || []).forEach(a => ok.add(a));
return tags.some(t => ok.has(t));
}
/* END LOCKED INPUT */
const ESPN_SITE_API_DEAD_KEYS = new Set([ "eurocup", "champions_league", "turkey_bsl", "bbl", "bleague", "united_league", "proa", "bcl", "aba", "isl", "cebl" ]);
