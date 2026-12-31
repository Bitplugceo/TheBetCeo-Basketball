/* PART of index.html. Inside renderTrackerAnalytics, piece 1 of 3. */
const weakTeam = [ ...eligibleTeams ].sort((a, b) => (Number.isFinite(a.winRate) ? a.winRate : 999) - (Number.isFinite(b.winRate) ? b.winRate : 999))[0];
const strongTeam = [ ...eligibleTeams ].sort((a, b) => (Number.isFinite(b.winRate) ? b.winRate : -1) - (Number.isFinite(a.winRate) ? a.winRate : -1))[0];
if (strongTeam && Number(strongTeam.settled || 0) >= 10 && (Number.isFinite(strongTeam.winRate) ? strongTeam.winRate : 0) >= 70) {
reviewRows.push(makeReviewItem("Strong team signal", "KEEP", "Watching", `${strongTeam.label || strongTeam.key} is trending strong at ${formatPct(strongTeam.winRate)} across ${Number(strongTeam.settled || 0)} settled picks.`, "Treat this as a positive team note. Keep collecting more team-by-team evidence."));
}
if (weakTeam && (Number.isFinite(weakTeam.winRate) ? weakTeam.winRate : 100) <= 45) {
reviewRows.push(makeReviewItem("Weak team signal", "WATCH", Number(weakTeam.settled || 0) >= 4 ? "Candidate review" : "Watching", `${weakTeam.label || weakTeam.key} is underperforming at ${formatPct(weakTeam.winRate)} across ${Number(weakTeam.settled || 0)} settled picks.`, "Keep this team on watch. Do not apply a global engine edit from one team alone."));
}
if (bestLeague && bestLeague.settled >= 4) {
reviewRows.push(makeReviewItem("Best league", "KEEP", "Watching", `${bestLeague.label} is the strongest tracked league so far at ${formatPct(bestLeague.winPct)}.`, "Use this as context only. Do not add an automatic league boost."));
}
} else {
reviewRows.push(makeReviewItem("Checkpoint", "COLLECT MORE", "Watching", `${settled}/${trackerMin} settled picks collected so far.`, `${checkpointLeft} more settled picks are needed before the tracker can give a full review.`));
}
const teamDisplayRows = teamRows.slice(0, 8);
const marketDisplayRows = allMarkets.slice(0, 5);
const leagueDisplayRows = allLeagues.slice(0, 5);
syncTrackerModalView();
panel.classList.toggle("tracker-hidden", currentView === "picks");
panel.style.display = currentView === "picks" ? "none" : "block";
