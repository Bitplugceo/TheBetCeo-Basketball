/* PART of index.html. */
/* Design: rest days and quick or slow starts of both teams; saved with every row, so the learner's two studies have something to read. */
function bbRestAndStart() {
return {
restDaysA: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.A : null;
return sd && bbStrictFinite(sd.restDays) ? Number(sd.restDays) : null;
} catch (_eRestA) {
return null;
}
})(),
restDaysB: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.B : null;
return sd && bbStrictFinite(sd.restDays) ? Number(sd.restDays) : null;
} catch (_eRestB) {
return null;
}
})(),
startFinishA: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.A : null;
const rows = sd && sd.overall && Array.isArray(sd.overall.overallGameRows5) ? sd.overall.overallGameRows5 : [];
const valid = rows.filter(r => r && bbStrictFinite(r.myFT) && r.myFT > 0 && bbStrictFinite(r.q1) && bbStrictFinite(r.q4));
if (valid.length < 3) return "unknown";
const ft = valid.reduce((a, r) => a + r.myFT, 0), q1 = valid.reduce((a, r) => a + r.q1, 0), q4 = valid.reduce((a, r) => a + r.q4, 0);
const s1 = q1 / ft, s4 = q4 / ft;
return s1 >= .28 ? "fast-start" : s4 >= .28 ? "strong-finish" : "balanced";
} catch (_eSfA) {
return "unknown";
}
})(),
startFinishB: (() => {
try {
const sd = typeof AppState !== "undefined" && AppState.context && AppState.context.data ? AppState.context.data.B : null;
const rows = sd && sd.overall && Array.isArray(sd.overall.overallGameRows5) ? sd.overall.overallGameRows5 : [];
const valid = rows.filter(r => r && bbStrictFinite(r.myFT) && r.myFT > 0 && bbStrictFinite(r.q1) && bbStrictFinite(r.q4));
if (valid.length < 3) return "unknown";
const ft = valid.reduce((a, r) => a + r.myFT, 0), q1 = valid.reduce((a, r) => a + r.q1, 0), q4 = valid.reduce((a, r) => a + r.q4, 0);
const s1 = q1 / ft, s4 = q4 / ft;
return s1 >= .28 ? "fast-start" : s4 >= .28 ? "strong-finish" : "balanced";
} catch (_eSfB) {
return "unknown";
}
})()
};
}
