/* PART of index.html. */
function getEuroleagueSeasonCodes(league) {
const now = new Date;
const y = now.getFullYear();
const month = now.getMonth();
const primaryYear = month >= 8 ? y : y - 1;
const meta = typeof getIncrowdEuroCompetition === "function" ? getIncrowdEuroCompetition(league) : {
competition: "E"
};
const prefix = String(meta && meta.competition || "E").toUpperCase();
const oldestSeasonYear = 2021;
const seasons = [];
for (let sy = primaryYear; sy >= oldestSeasonYear; sy--) {
seasons.push(prefix + sy);
}
return {
primary: prefix + primaryYear,
previous: prefix + (primaryYear - 1),
competition: prefix,
seasons: seasons
};
}
