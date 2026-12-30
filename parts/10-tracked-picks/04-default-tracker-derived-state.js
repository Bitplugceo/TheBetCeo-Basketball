/* PART of index.html. */
function getTrackerHeaders(includeJson = false) {
const headers = {};
if (includeJson) {
headers["Content-Type"] = "text/plain";
}
return headers;
}
let g_trackerState = {
vId: 1,
sId: window.__BETCEO_SESSION_ID,
activePicks: [],
archivedPicks: [],
deletedSignatures: [],
stats: {
total: 0,
settled: 0,
wins: 0,
losses: 0,
pushes: 0
},
updatedAt: (new Date).toISOString()
};
function defaultTrackerDerivedState() {
return {
totalPicks: 0,
settledPicks: 0,
profiles: {},
environments: {},
marketSides: {},
teams: {},
matchups: {},
signalBoards: {
profiles: [],
environments: [],
marketSides: [],
teams: [],
matchups: []
},
computedAt: null
};
}
