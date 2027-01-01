/* PART of index.html. */
let INJURY_OPPONENT_BOOST_FACTOR = getParam("injuryOppBoostFactor", "", "ft") ?? .2;
function bbNormalizeGradeLabel(value) {
var g = String(value == null ? "" : value).trim().toUpperCase();
if (/^(?:C[+-]?|D[+-]?)$/.test(g)) return "C";
if (/^A[+-]?$/.test(g)) return "A";
if (/^B[+-]?$/.test(g)) return "B";
return "UNRATED";
}
function bbCanonicalPredictionGrade(p) {
if (!p || typeof p !== "object") return "UNRATED";
const valid = function(v) {
const g = bbNormalizeGradeLabel(v);
return g === "A" || g === "B" || g === "C" ? g : "";
};
if (p.confidenceFinalized === true) {
const finalRaw = String(p.finalConfidenceGrade == null ? "" : p.finalConfidenceGrade).trim();
const finalGrade = valid(finalRaw);
if (finalGrade) return finalGrade;
if (finalRaw) return "UNRATED";
}
const display = String(p.confidenceDisplay == null ? "" : p.confidenceDisplay).trim().toUpperCase();
const confidence = String(p.confidence == null ? "" : p.confidence).trim().toUpperCase();
if (p.confidenceFinalized !== true && display === "UNRATED" && !/^[ABC][+-]?$/.test(confidence)) return "UNRATED";
const fields = [ "finalConfidenceGrade", "confidenceGrade", "grade", "confidence", "confidenceDisplay" ];
for (let i = 0; i < fields.length; i++) {
const g = valid(p[fields[i]]);
if (g) return g;
}
return "UNRATED";
}
function bbResultRowGrade(p) {
const grade = typeof bbCanonicalPredictionGrade === "function" ? bbCanonicalPredictionGrade(p) : bbNormalizeGradeLabel(p && (p.finalConfidenceGrade || p.confidenceGrade || p.grade || p.confidence || p.confidenceDisplay));
if (grade === "A" || grade === "B" || grade === "C") return grade;
const model = bbNormalizeGradeLabel(p && p.modelGrade);
if (model === "A" || model === "B" || model === "C") return model;
/* Owner 1 Jan 2027: Model Grade visible on every projected row. A NO PLAY
   row was nulled before grading, so grade it from its own probability/edge:
   C is the floor grade for a real projection, NaN only with no projection. */
if (p && bbStrictFinite(p.proj) && bbStrictFinite(p.edge)) {
var _wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : NaN;
if (Number.isFinite(_wp) && typeof resolveConfidenceGradeFromWinProbability === "function") { var _g = resolveConfidenceGradeFromWinProbability(_wp, p.league || "", p.marketKey || "", {}); if (/^[ABC]$/.test(_g)) { p.modelGrade = _g; return _g; } }
p.modelGrade = "C"; return "C";
}
return "UNRATED";
}
function bbSetFinalConfidenceGrade(p, value) {
if (!p || typeof p !== "object") return "UNRATED";
if (bbStrictFinite(p.winProbability)) {
var _pushForDecisive = bbStrictFinite(p.pushProbability) ? Number(p.pushProbability) : 0;
p.decisiveWinProbability = bbConditionalWinProbability(Number(p.winProbability), _pushForDecisive);
} else {
p.decisiveWinProbability = NaN;
}
var normalized = bbNormalizeGradeLabel(value);
var grade = [ "A", "B", "C" ].includes(normalized) ? normalized : "UNRATED";
if (grade !== "UNRATED") p.modelGrade = grade;
else if (!p.modelGrade) { var _prev = bbNormalizeGradeLabel(p.finalConfidenceGrade || p.confidenceGrade || p.grade || p.confidence); if ([ "A", "B", "C" ].includes(_prev)) p.modelGrade = _prev; }
p.confidenceFinalized = true;
p.finalConfidenceGrade = grade;
p.confidence = grade === "UNRATED" ? null : grade;
p.confidenceGrade = grade;
p.confidenceDisplay = grade;
p.grade = grade;
return grade;
}
function bbApplyGradeGate(p) {
try {
if (!p || typeof p !== "object") return false;
var raw = p.confidenceFinalized === true ? String(p.finalConfidenceGrade == null ? "" : p.finalConfidenceGrade).trim() : String(p.finalConfidenceGrade || p.confidenceGrade || p.grade || p.confidence || p.confidenceDisplay || "").trim();
var finalGrade = bbCanonicalPredictionGrade(p);
bbSetFinalConfidenceGrade(p, finalGrade);
if (!p.pick || p.pick === "NO PLAY" || p.pick === "NaN") return false;
if (finalGrade === "A" || finalGrade === "B" || finalGrade === "C") {
delete p.gradeGateOriginalGrade;
delete p.gradeGateGrade;
return false;
}
p.gradeGateOriginalGrade = raw || "UNRATED";
p.gradeGateGrade = finalGrade;
if (bbStrictFinite(p.winProbability)) p.gradeGateWinProbability = Number(p.winProbability);
var why = "Grade gate: prediction is unrated and cannot be played";
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, why); else {
p.pick = "NO PLAY";
p.displayPick = "NO PLAY";
p.bufferedPickText = "NO PLAY";
p.noPlayReason = why;
p.whyPick = why;
p.isLock = false;
p.lockRestricted = true;
}
p.status = "NO PLAY";
p.noPlay = true;
p.winProbability = null;
bbSetFinalConfidenceGrade(p, finalGrade);
return true;
} catch (e) {
if (p) {
p.pick = "NO PLAY";
p.displayPick = "NO PLAY";
p.status = "NO PLAY";
p.noPlay = true;
p.isLock = false;
p.noPlayReason = "Grade gate error: " + e.message;
p.whyPick = p.noPlayReason;
}
return true;
}
}
