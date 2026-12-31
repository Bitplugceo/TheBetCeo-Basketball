/* PART of index.html. */
function bbGetLeagueFormatRegistryEntry(league) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
if (typeof bbIsRetiredNoHistoryLeague === "function" && bbIsRetiredNoHistoryLeague(key)) return null;
return Object.prototype.hasOwnProperty.call(BB_LEAGUE_FORMAT_REGISTRY, key) ? BB_LEAGUE_FORMAT_REGISTRY[key] : typeof window === "object" && window.bbNewLeagues ? window.bbNewLeagues.format(key) : null;
}
function bbResolveVerifiedRegulationPeriods(league, rules) {
const entry = bbGetLeagueFormatRegistryEntry(league);
if (!entry || entry.basis !== "STANDARD_FIBA" && entry.basis !== "VERIFIED") return null;
if (entry.periods !== 2 && entry.periods !== 4) return null;
const ruleP = rules ? Number(rules.regulationPeriods) : NaN;
if ((ruleP === 2 || ruleP === 4) && ruleP !== entry.periods) return null;
return entry.periods;
}
function getLeagueFetchRulesForLeague(league) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
if (typeof bbIsRetiredNoHistoryLeague === "function" && bbIsRetiredNoHistoryLeague(lk)) return null;
if (!lk || typeof LEAGUE_FETCH_RULES === "undefined" || !LEAGUE_FETCH_RULES || typeof LEAGUE_FETCH_RULES !== "object") return null;
const direct = LEAGUE_FETCH_RULES[lk];
if (direct && typeof direct === "object") return direct;
return null;
}
const NBA_TEAM_MAP = {
hawks: 1,
atlanta: 1,
celtics: 2,
boston: 2,
nets: 17,
brooklyn: 17,
hornets: 30,
charlotte: 30,
bulls: 4,
chicago: 4,
cavaliers: 5,
cavs: 5,
cleveland: 5,
mavericks: 6,
mavs: 6,
dallas: 6,
nuggets: 7,
denver: 7,
pistons: 8,
detroit: 8,
warriors: 9,
"golden state": 9,
gsw: 9,
rockets: 10,
houston: 10,
pacers: 11,
indiana: 11,
clippers: 12,
"la clippers": 12,
lakers: 13,
"los angeles lakers": 13,
"la lakers": 13,
grizzlies: 29,
memphis: 29,
heat: 14,
miami: 14,
bucks: 15,
milwaukee: 15,
timberwolves: 16,
wolves: 16,
minnesota: 16,
pelicans: 3,
"new orleans": 3,
knicks: 18,
"new york": 18,
thunder: 25,
okc: 25,
"oklahoma city": 25,
magic: 19,
orlando: 19,
"76ers": 20,
sixers: 20,
philadelphia: 20,
suns: 21,
phoenix: 21,
"trail blazers": 22,
trailblazers: 22,
blazers: 22,
portland: 22,
kings: 23,
sacramento: 23,
spurs: 24,
"san antonio": 24,
raptors: 28,
toronto: 28,
jazz: 26,
utah: 26,
wizards: 27,
washington: 27
};
