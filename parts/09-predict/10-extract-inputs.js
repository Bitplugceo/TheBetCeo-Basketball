/* PART of index.html. */
function withErrorBoundary(fn, context) {
return async function(...args) {
try {
return await fn.apply(this, args);
} catch (err) {
const msg = err?.message || String(err);
if (typeof engineDebug === "function") engineDebug("ERROR BOUNDARY [" + context + "]: " + msg, {
stack: err?.stack
});
if (typeof triggerGlobalEngineAlert === "function") triggerGlobalEngineAlert(context + " crashed: " + msg);
const rb = document.getElementById("runBtn");
if (rb) rb.disabled = false;
return null;
}
};
}
function extractInputs() {
function readLine(id) {
const v = parseMarketLine((document.getElementById(id)?.value || "").trim());
return bbStrictFinite(v) ? v : null;
}
function readSeries(id) {
return (document.getElementById(id)?.value || "").trim() ? parseGames(id) : null;
}
const _inputLeague = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(document.getElementById("leagueSelect")?.value || "") : String(document.getElementById("leagueSelect")?.value || "").toLowerCase().trim();
const h1Line = readLine("h1Market");
const h2Line = readLine("h2Market");
const ftLine = readLine("ftMarket");
const parsed = {
aFTScored: readSeries("aFTScored"),
aFTAllowed: readSeries("aFTAllowed"),
bFTScored: readSeries("bFTScored"),
bFTAllowed: readSeries("bFTAllowed"),
a1HScored: readSeries("a1HScored"),
a1HAllowed: readSeries("a1HAllowed"),
b1HScored: readSeries("b1HScored"),
b1HAllowed: readSeries("b1HAllowed"),
aFTH2H: readSeries("aFTH2H"),
bFTH2H: readSeries("bFTH2H"),
a1HH2H: readSeries("a1HH2H"),
b1HH2H: readSeries("b1HH2H")
};
const lines = {
ftLine: ftLine,
h1Line: h1Line,
h2Line: h2Line,
hcpLine: typeof bbMmHandicapLineFromInput === "function" ? bbMmHandicapLineFromInput() : NaN,
q1aLine: null,
q1bLine: null,
aLine: readLine("teamAMarket"),
bLine: readLine("teamBMarket"),
h1aLine: readLine("h1TeamAMarket"),
h1bLine: readLine("h1TeamBMarket"),
hqLine: _inputLeague === "ncaa" ? null : readLine("hqMarket"),
lqLine: _inputLeague === "ncaa" ? null : readLine("lqMarket"),
q1Line: _inputLeague === "ncaa" ? null : readLine("q1Market"),
q2Line: _inputLeague === "ncaa" ? null : readLine("q2Market"),
q3Line: _inputLeague === "ncaa" ? null : readLine("q3Market"),
q4Line: _inputLeague === "ncaa" ? null : readLine("q4Market")
};
return {
parsed: parsed,
lines: lines
};
}
function bbCloneRunExtractedInputs(source) {
const parsed = {};
const input = source && source.parsed && typeof source.parsed === "object" ? source.parsed : {};
Object.keys(input).forEach(key => {
const value = input[key];
if (Array.isArray(value)) {
const copy = value.slice();
if (Object.prototype.hasOwnProperty.call(value, "err")) copy.err = value.err;
parsed[key] = copy;
} else if (value && typeof value === "object") parsed[key] = Object.assign({}, value); else parsed[key] = value;
});
return {
parsed: parsed,
lines: Object.assign({}, source && source.lines || {})
};
}
/* the games a run is made of, in short: at its end they have to be the same as at its start */
function bbRunDataStamp() {
const data = typeof AppState !== "undefined" && AppState.context && AppState.context.data || {}, game = r => r && [ r.eventId, r.myFT, r.oppFT, r.h1, r.oh1 ].join(":");
return [ "A", "B" ].map(s => { const o = data[s] && data[s].overall || {}; return (Array.isArray(o.overallGameRows5) ? o.overallGameRows5 : []).map(game).join(","); }).join("/") + "/" + (Array.isArray(data.h2hGames) ? data.h2hGames : []).map(g => g && [ g.eventId || g.id, g.scoreA, g.scoreB ].join(":")).join(",");
}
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
