import fs from "node:fs";
const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const marker = "BB-TRACKER-GAME-FIRST-SORT-V1";
if (page.includes(marker)) throw new Error("Game-first tracker sort marker already exists; refusing a second patch.");
const oldSort = `function bbSortTrackedPicksByStatusAndStartTime(picks) {
return (Array.isArray(picks) ? picks : []).map((pick, index) => ({
pick: pick,
index: index,
group: getTrackedPickListGroup(pick),
start: bbScheduledFixtureStartMs(pick)
})).sort((a, b) => {
if (a.group !== b.group) return a.group - b.group;
if (a.group === 2) return a.index - b.index;
const aValid = Number.isFinite(a.start), bValid = Number.isFinite(b.start);
if (aValid !== bValid) return aValid ? -1 : 1;
if (aValid && bValid && a.start !== b.start) return b.start - a.start;
const _ea = String(a.pick && a.pick.eventId || ""), _eb = String(b.pick && b.pick.eventId || "");
if (_ea !== _eb) return _ea < _eb ? -1 : 1;
return a.index - b.index;
}).map(entry => entry.pick);
}`;
const newSort = `/* BB-TRACKER-GAME-FIRST-SORT-V1: pending and settled rows share one kickoff-first, match-grouped order. */
function bbSortTrackedPicksByStatusAndStartTime(picks) {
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
const count = page.split(oldSort).length - 1;
if (count !== 1) throw new Error("Tracker sort block expected once, found " + count);
page = page.replace(oldSort, newSort);
fs.writeFileSync(file, page, "utf8");
console.log("Applied kickoff-first, match-grouped sorting to pending and settled tracker picks.");