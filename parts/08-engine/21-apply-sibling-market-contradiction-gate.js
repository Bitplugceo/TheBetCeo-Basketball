/* PART of index.html. */
function forcePickNoPlayWithNote(pickRow, noteText) {
if (!pickRow) return pickRow;
if (pickRow.pick && pickRow.pick !== "NO PLAY" && !pickRow.blockedPick) pickRow.blockedPick = pickRow.pick;
var _g = String(pickRow.modelGrade || pickRow.finalConfidenceGrade || pickRow.confidenceGrade || pickRow.grade || pickRow.confidence || "").trim().toUpperCase();
if (/^[ABC]$/.test(_g)) pickRow.modelGrade = _g; /* internal model grade kept for learner; display beside NO PLAY is NaN (owner 2 Jan 2027) */
pickRow.pick = "NO PLAY";
pickRow.displayPick = "NO PLAY";
pickRow.bufferedPickText = "NO PLAY";
pickRow.predictionText = "NO PLAY";
pickRow.confidence = null;
pickRow.confidenceGrade = null;
pickRow.confidenceDisplay = null;
pickRow.isLock = false;
pickRow.lockRestricted = true;
const reason = String(noteText || pickRow.noPlayReason || pickRow.whyPick || "").trim();
if (reason) {
pickRow.noPlayReason = reason;
pickRow.whyPick = reason;
}
pickRow.note = null;
pickRow.intelligenceNote = null;
pickRow.reconNote = null;
return pickRow;
}
/* Owner's order of 29 December 2026: a range is no reason to refuse a line, however wide it is. The middle of it is the line, and the projection and the needed edge decide. Only what is no number at all stops the market. Team Q1 goes the same way as every other market. */
/* LOCKED NOTE #34: chosen by the owner, see LOCKED-NOTES.md. */
function rangeStateOf(rawMarketInput, marketKey) {
const key = String(marketKey || "").trim().toLowerCase(), meta = parseMarketRangeMeta(rawMarketInput), bad = !!(meta && meta.invalid), use = meta && !bad ? meta : null;
return {
marketKey: key,
rangeMeta: meta,
rangeInput: meta ? meta.raw : null,
rangeLow: use ? use.low : null,
rangeHigh: use ? use.high : null,
rangeMidpoint: use ? use.mid : null,
rangeWidth: use ? use.width : null,
marketInputInvalid: bad,
marketInputInvalidReason: bad ? meta.invalidReason || "Invalid market input" : null
};
}
function buildRangeState(rawMarketInputs) {
const raw = rawMarketInputs || {};
const keys = [ "ft", "winner", "h1", "h2", "team_a", "team_b", "h1_team_a", "h1_team_b", "hq", "lq", "q1", "q2", "q3", "q4", "q1_team_a", "q1_team_b" ];
const state = {};
keys.forEach(key => { state[key] = rangeStateOf(raw[key] || "", key); });
return state;
}
function isMarketInputBad(states, marketKey) {
const state = states && states[String(marketKey || "").toLowerCase()];
return !!(state && state.marketInputInvalid);
}
