/* PART of index.html. Inside installBBOmega, piece 12 of 19. */
function bbWaitingGamesMarketLabel(mk) {
const labels = {
winner: "Winner",
ft: "FT Total",
h1: "1H Total",
h2: "2H Total",
team_a: "Team A Total",
team_b: "Team B Total",
h1_team_a: "Team A 1H",
h1_team_b: "Team B 1H",
handicap: "FT Handicap",
w_ou: "Winner & Total",
q1: "Q1 Total O/U",
q2: "Q2 Total O/U",
q3: "Q3 Total O/U",
q4: "Q4 Total O/U",
q1_team_a: "Team A Q1",
q1_team_b: "Team B Q1",
hq: "Highest Quarter O/U",
lq: "Lowest Quarter O/U"
};
const k = String(mk || "").toLowerCase().trim();
return labels[k] || (mk && !/^(?:nan%?|[—–-]+|--:--|\?)$/i.test(String(mk).trim()) ? String(mk).toUpperCase() : "NaN");
}
let bbWaitingGamesEnabled = false, bbWaitingGamesLoadTried = false;
