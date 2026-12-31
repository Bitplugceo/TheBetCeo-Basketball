/* PART of index.html. */
var BB_H2H_Q_IDS = Object.freeze([ "aQ1H2H", "bQ1H2H", "aQ2H2H", "bQ2H2H", "aQ3H2H", "bQ3H2H", "aQ4H2H", "bQ4H2H", "hqH2H", "lqH2H" ]);
function bbPickDir(p) {
var t = String(p && p.pick || "").toUpperCase();
if (t.indexOf("OVER") === 0) return "OVER";
if (t.indexOf("UNDER") === 0) return "UNDER";
if (/^(HOME|TEAM A)\b/.test(t)) return "HOME";
if (/^(AWAY|TEAM B)\b/.test(t)) return "AWAY";
return "";
}
function bbAttachPlayReasons(picks, league) {
(Array.isArray(picks) ? picks : []).forEach(function(p) {
if (!p || !p.pick || p.pick === "NO PLAY" || (p.pick === "—" || p.pick === "NaN") || !bbPickDir(p)) return;
var reason = bbPlayReasonText(p);
if (reason) {
p.playReason = reason;
p.whyPick = reason;
}
p.noPlayReason = null;
});
return picks;
}
const BB_SIGNAL_K_DEFAULTS = {
ft: .25,
period: .25,
team: .25,
h1team: .25,
qext: .25,
qtr: .25
};
/* Design: how far real results fall from the projection, measured on past games (NBA 2024-25, checked on later games). The numbers stay fixed. */
const BB_SIGNAL_SD_DEFAULTS = {
ft: 19,
h1: 12.6,
h2: 13.5,
team: 12.2,
h1team: 8.5,
q1team: 5.9,
qext: 6.4,
qtr: 8.8,
winner: 14.5
};
/* average miss of a league's full-game number, NBA = 1, from the replay of past games */
const BB_LEAGUE_SPREAD = { nba: 1, ncaa: .94, ncaaw: .87, wnba: .94, euroleague: .9, acb: .92, lba: .88, bbl: .94, turkey_bsl: .95, bleague: .91, united_league: .89, proa: .89, default: .92 };
/* the miss of the margin, NBA = 1, measured on the past games of each league; it does not follow that of the total */
const BB_MARGIN_SPREAD = { nba: 1, wnba: .9, ncaa: .94, ncaaw: 1.08, default: .96 };
const BB_SIGNAL_MIN_FIT_EVENTS = 3;
const BB_TEAM_SCORING_CORRELATION = .36;
const BB_TOTAL_SD_FACTOR = Math.sqrt(2 + 2 * BB_TEAM_SCORING_CORRELATION);
function bbSignalBucket(mk) {
const m = String(mk || "ft").toLowerCase();
if (m === "winner" || m === "handicap") return "winner";
if (/^(team_a|team_b)$/.test(m)) return "team";
if (/^h1_team_[ab]$/.test(m)) return "h1team";
if (/^q1_team_[ab]$/.test(m)) return "q1team";
if (m === "h1" || m === "h2") return "period";
if (/^q[1-4]$/.test(m)) return "qtr";
if (m === "hq" || m === "lq") return "qext";
return "ft";
}
