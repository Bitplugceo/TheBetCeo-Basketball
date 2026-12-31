/* PART of index.html. Inside installBBAutonomousLearner, piece 9 of 26. */
function bbALLegacyMarketKey(raw) {
const k = String(raw || "other").toLowerCase().trim().replace(/[\s-]+/g, "_");
const aliases = {
full_game_total: "ft",
full_time_total: "ft",
ft_total: "ft",
game_total: "ft",
full_total: "ft",
total: "ft",
first_half: "h1",
first_half_total: "h1",
firsthalf: "h1",
h1_total: "h1",
"1h": "h1",
"1h_total": "h1",
second_half: "h2",
second_half_total: "h2",
h2_total: "h2",
"2h": "h2",
team_total_a: "team_a",
team_a_total: "team_a",
team_total_b: "team_b",
team_b_total: "team_b",
winner_ml: "winner",
moneyline: "winner",
money_line: "winner",
spread: "handicap",
point_spread: "handicap",
highest_quarter: "hq",
lowest_quarter: "lq",
q1_total: "q1",
q2_total: "q2",
q3_total: "q3",
q4_total: "q4"
};
return aliases[k] || k;
}
