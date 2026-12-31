/* PART of index.html. */
function bbCaptureRunInputSnapshot(runId) {
const league = String(document.getElementById("leagueSelect")?.value || "");
const meta = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
let fixtureMeta = null;
try {
fixtureMeta = meta ? JSON.parse(JSON.stringify(meta)) : null;
} catch (_eMeta) {
fixtureMeta = meta ? Object.assign({}, meta) : null;
}
return {
runId: runId,
capturedAtMs: Date.now(),
matchGeneration: Number(window.__bbMatchGen || 0),
league: league,
selectedTeamIds: {
A: String(selectedTeamIds && selectedTeamIds.A || ""),
B: String(selectedTeamIds && selectedTeamIds.B || "")
},
teamAName: String(document.getElementById("teamAName")?.value || ""),
teamBName: String(document.getElementById("teamBName")?.value || ""),
fixtureMeta: fixtureMeta,
extracted: bbCloneRunExtractedInputs(extractInputs()),
rawMarketInputs: Object.assign({}, typeof getRawMarketInputMap === "function" ? getRawMarketInputMap() : {}),
dataStamp: bbRunDataStamp()
};
}
