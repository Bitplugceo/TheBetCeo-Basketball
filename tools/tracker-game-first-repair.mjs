import fs from "node:fs";
const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const oldMarker = "BB-TRACKER-GAME-FIRST-SORT-V1";
const newMarker = "BB-TRACKER-STATUS-GROUPED-SORT-V2";
if (page.includes(newMarker)) throw new Error("Status-grouped tracker sorter is already applied.");
const oldSort = `function bbSortTrackedPicksByStatusAndStartTime(picks) {
return (Array.isArray(picks) ? picks : []).map((pick, index) => ({
pick: pick,
index: index,
start: bbScheduledFixtureStartMs(pick),
game: String(pick && (pick.eventId || pick.matchupKey) || "") || [
String(pick && pick.league || "").toLowerCase(),
String(pick && (pick.homeTeamKey || pick.homeTeam) || "").toLowerCase(),
String(pick && (pick.awayTeamKey || pick.awayTeam) || "").toLowerCase()
].join("|")
})).sort((a, b) => {
const aValid = Number.isFinite(a.start), bValid = Number.isFinite(b.start);
if (aValid !== bValid) return aValid ? -1 : 1;
if (aValid && bValid && a.start !== b.start) return a.start - b.start;
if (a.game !== b.game) return a.game < b.game ? -1 : 1;
const am = String(a.pick && a.pick.marketKey || ""), bm = String(b.pick && b.pick.marketKey || "");
if (am !== bm) return am < bm ? -1 : 1;
return a.index - b.index;
}).map(entry => entry.pick);
}`;
const newSort = `/* ${newMarker}: preserve pending/live/settled sections; sort within each by kickoff and group the same game. */
function bbSortTrackedPicksByStatusAndStartTime(picks) {
return (Array.isArray(picks) ? picks : []).map((pick, index) => ({
pick: pick,
index: index,
group: getTrackedPickListGroup(pick),
start: bbScheduledFixtureStartMs(pick),
game: [
String(pick && pick.league || "").toLowerCase(),
String(pick && (pick.matchupKey || pick.homeTeamKey + " vs " + pick.awayTeamKey || pick.eventId) || "").toLowerCase()
].join("|")
})).sort((a, b) => {
/* The existing section order is intentional: pending, live, then settled. */
if (a.group !== b.group) return a.group - b.group;
const aValid = Number.isFinite(a.start), bValid = Number.isFinite(b.start);
if (aValid !== bValid) return aValid ? -1 : 1;
/* Preserve the pending-list convention: newest/nearest displayed fixture first within each section. */
if (aValid && bValid && a.start !== b.start) return b.start - a.start;
/* Same-game markets stay adjacent even after each pick settles at a different moment. */
if (a.game !== b.game) return a.game < b.game ? -1 : 1;
const am = String(a.pick && a.pick.marketKey || ""), bm = String(b.pick && b.pick.marketKey || "");
if (am !== bm) return am < bm ? -1 : 1;
return a.index - b.index;
}).map(entry => entry.pick);
}`;
const count = page.split(oldSort).length - 1;
if (count !== 1) throw new Error("Tracker sorter expected exactly once, found " + count);
page = page.replace(oldSort, newSort);
const markerCount = page.split(oldMarker).length - 1;
if (markerCount !== 1) throw new Error("Expected one prior tracker sort marker, found " + markerCount);
page = page.replace(oldMarker, newMarker);
fs.writeFileSync(file, page, "utf8");
console.log("Applied status-preserving tracker sort: pending, live, settled; kickoff order and same-game grouping within each section.");