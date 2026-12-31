/* PART of index.html. Inside bbRunEngineImpl, piece 1 of 14. */
const validation = validateExtractedInputs(_extracted, league);
if (!validation.ok) {
engineDebug("validation failed", {
league: league,
errorHtml: validation.errorHtml,
warnings: validation.warnings || []
});
showRunError(table, {
__html: validation.errorHtml
});
return;
}
_extracted.lineSanityWarnings = Array.isArray(validation.warnings) ? validation.warnings : [];
const integrity = validateInputIntegrityForRun(_extracted);
if (!integrity.ok) {
const msg = "⚠ <b>Input Integrity Failure:</b><br>" + integrity.errors.join("<br>");
engineDebug("input integrity failed", {
league: league,
errors: integrity.errors
});
showRunError(table, {
__html: msg
});
return;
}
const {parsed: parsed, lines: lines} = _extracted;
const fixtureMeta = _runSnapshot ? _runSnapshot.fixtureMeta : getCurrentFixtureMeta();
engineDebug("validation passed", {
league: league,
fixture: summarizeFixtureMetaForDebug(fixtureMeta),
sourceMeta: summarizeFetchMetaForDebug(),
rawLines: lines,
parsed: summarizeParsedForDebug(parsed)
});
const baseLines = Object.freeze({
ftLine: lines.ftLine,
h1Line: lines.h1Line,
aLine: lines.aLine,
bLine: lines.bLine
});
const _runFTWeights = bbResolveRecencyWeights(null, currentLeagueForRun, "ft");
const _runH1Weights = bbResolveRecencyWeights(null, currentLeagueForRun, "h1");
await bbRunYieldToBrowser(table, "Calculating full-game and half projections…", _bbRunId);
if (_bbRunAbandoned()) return;
const finalLines = Object.freeze({
ftLine: baseLines.ftLine,
h1Line: baseLines.h1Line,
h2Line: lines.h2Line,
hcpLine: lines.hcpLine,
q1aLine: lines.q1aLine,
q1bLine: lines.q1bLine,
aLine: baseLines.aLine,
bLine: baseLines.bLine,
h1aLine: lines.h1aLine,
h1bLine: lines.h1bLine,
hqLine: lines.hqLine,
lqLine: lines.lqLine,
q1Line: lines.q1Line,
q2Line: lines.q2Line,
q3Line: lines.q3Line,
q4Line: lines.q4Line
});
const rawMarketInputs = _runSnapshot && _runSnapshot.rawMarketInputs ? _runSnapshot.rawMarketInputs : getRawMarketInputMap();
const rangeStates = buildRangeState(rawMarketInputs);
try {
const _fmLine = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() : null;
const _lineEventId = _fmLine && _fmLine.eventId ? String(_fmLine.eventId) : "";
const _lineMap = {
ft: finalLines.ftLine,
h1: finalLines.h1Line,
h2: finalLines.h2Line,
team_a: finalLines.aLine,
team_b: finalLines.bLine,
h1_team_a: finalLines.h1aLine,
h1_team_b: finalLines.h1bLine,
q1_team_a: finalLines.q1aLine,
q1_team_b: finalLines.q1bLine,
hq: finalLines.hqLine,
lq: finalLines.lqLine,
q1: finalLines.q1Line,
q2: finalLines.q2Line,
q3: finalLines.q3Line,
q4: finalLines.q4Line
};
Object.keys(_lineMap).forEach(mk => {
const raw = rawMarketInputs && rawMarketInputs[mk];
const meta = typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta(raw) : null;
if (_lineEventId && bbStrictFinite(_lineMap[mk]) && Number(_lineMap[mk]) > 0 && (!meta || !meta.invalid && !meta.isRange)) {
rememberMarketLine(league, mk, Number(_lineMap[mk]), _lineEventId);
}
});
} catch (_lineRecordError) {
if (typeof engineDebug === "function") engineDebug("first-seen line recording skipped", {
error: _lineRecordError?.message || String(_lineRecordError)
});
}
const rangeBlocks = marketKey => isMarketInputBad(rangeStates, marketKey);
