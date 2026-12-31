/* PART of index.html. */
const _grade = resolveConfidenceGradeFromWinProbability(_decisiveWinProb, league, params?.marketKey || "", _gradeCapMeta);
if (params && typeof params === "object") {
if (_gradeCapMeta._d13Capped) {
params._d13Capped = true;
params._d13Ece = _gradeCapMeta._d13Ece;
params._d13N = _gradeCapMeta._d13N;
params._d13Cap = _gradeCapMeta._d13Cap;
}
params._confidenceDisplayGrade = _grade;
params.confidence = /^[ABC]$/.test(String(_grade)) ? _grade : null;
params.winProbability = Number.isFinite(winProb) ? Number(winProb) : NaN;
params.decisiveWinProbability = Number.isFinite(_decisiveWinProb) ? Number(_decisiveWinProb) : NaN;
params.confidenceTrace = params._confidenceTrace && typeof params._confidenceTrace === "object" ? {
...params._confidenceTrace
} : null;
params.confidenceTrace && (params.confidenceTrace.finalWinProbability = params.winProbability);
if (params.confidenceTrace) {
params.confidenceTrace.d13 = params._d13Capped ? {
capped: true,
ece: params._d13Ece,
n: params._d13N,
cap: params._d13Cap
} : {
capped: false
};
}
try {
const _mk = String(params.marketKey || "ft").trim().toLowerCase();
if (typeof window !== "undefined") {
window.__BB_CONFIDENCE_SERVING = window.__BB_CONFIDENCE_SERVING || {};
window.__BB_CONFIDENCE_SERVING[_mk] = {
winProbability: params.winProbability,
decisiveWinProbability: params.decisiveWinProbability,
pushProbability: params.pushProbability,
lossProbability: Number.isFinite(params.winProbability) ? Math.max(0, 1 - Number(params.winProbability) - (Number(params.pushProbability) || 0)) : NaN,
confidenceTrace: params.confidenceTrace ? {
...params.confidenceTrace
} : null,
grade: _grade,
modelType: params._modelType || null,
fittedN: bbStrictFinite(params.probabilityFittedN) ? Number(params.probabilityFittedN) : bbStrictFinite(params._confidenceTrace?.fittedN) ? Number(params._confidenceTrace.fittedN) : null,
modelScope: params._modelScope || null
};
}
} catch (_serveStore) {}
}
return _grade;
}
function readLooseSeries(id) {
const parsedSeries = parseGames(id);
if (Array.isArray(parsedSeries)) return parsedSeries;
return [];
}
function applyAvailabilityLayer() {
if (typeof AppState === "undefined" || !AppState.injuries) return;
[ "A", "B" ].forEach(function(side) {
const inj = AppState.injuries[side] || defaultInjuryMeta();
if (inj.fetchFailed) {
inj.highUncertainty = true;
inj.minutesUnknownDTD = true;
}
if (!bbStrictFinite(inj.scoringMult)) inj.scoringMult = 1;
AppState.injuries[side] = inj;
});
}
const FIELD_GROUPS = {
markets: [ "ftMarket", "hcpMarket", "h1Market", "h2Market", "teamAQ1Market", "teamBQ1Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "q1Market", "q2Market", "q3Market", "q4Market", "hqMarket", "lqMarket" ],
teamAOverall: [ "aFTScored", "a1HScored" ],
teamBOverall: [ "bFTScored", "b1HScored" ],
h2h: [ "aFTH2H", "bFTH2H", "a1HH2H", "b1HH2H", "a2HH2H", "b2HH2H" ],
autoTags: [ "aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag" ],
periodInputs: [ "a1HScored", "a1HAllowed", "b1HScored", "b1HAllowed", "a1HH2H", "b1HH2H", "h1Market" ]
};
function setFieldValues(ids, value = "") {
ids.forEach(id => {
const el = document.getElementById(id);
if (el) el.value = value;
});
}
function setDisplayValues(ids, displayValue) {
ids.forEach(id => {
const el = document.getElementById(id);
if (el) el.style.display = displayValue;
});
}
function hideInjuryBox() {}
