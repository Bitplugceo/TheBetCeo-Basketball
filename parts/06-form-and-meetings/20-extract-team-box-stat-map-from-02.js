/* PART of index.html. */
/* LOCKED INPUT bbEspnOvertimePositivelyVerified: owner order, do not change. */
function bbEspnOvertimePositivelyVerified(regPeriods, lm, lo, finalM, finalO, readVal) {
if (!(regPeriods === 2 || regPeriods === 4)) return false;
if (!Array.isArray(lm) || !Array.isArray(lo) || typeof readVal !== "function") return false;
if (lm.length < regPeriods || lo.length < regPeriods) return false;
const vm = lm.map(readVal), vo = lo.map(readVal);
if (!vm.every(v => Number.isFinite(v) && v >= 0) || !vo.every(v => Number.isFinite(v) && v >= 0)) return false;
const sm = vm.reduce((a, v) => a + v, 0), so = vo.reduce((a, v) => a + v, 0);
return Number.isFinite(finalM) && Number.isFinite(finalO) && Math.abs(sm - finalM) < 1e-6 && Math.abs(so - finalO) < 1e-6;
}
/* END LOCKED INPUT */
function bbMergeMissingPaceComponents(primaryMap, fallbackMap) {
const out = Object.assign({}, primaryMap || {});
const specs = [ {
key: "fieldGoalsAttempted",
exact: [ "fieldGoalsMade-fieldGoalsAttempted", "fieldGoalsAttempted", "FGA", "avgFieldGoalsAttempted" ],
pair: [ "fieldGoals", "FG" ],
aliases: [ "fieldGoalsMade-fieldGoalsAttempted", "fieldGoalsAttempted", "fieldGoals", "FGA", "avgFieldGoalsAttempted", "FG" ],
min: 1e-7
}, {
key: "freeThrowsAttempted",
exact: [ "freeThrowsMade-freeThrowsAttempted", "freeThrowsAttempted", "FTA", "avgFreeThrowsAttempted" ],
pair: [ "freeThrows", "FT" ],
aliases: [ "freeThrowsMade-freeThrowsAttempted", "freeThrowsAttempted", "freeThrows", "FTA", "avgFreeThrowsAttempted", "FT" ],
min: 0
}, {
key: "offensiveRebounds",
exact: [ "offensiveRebounds", "OREB", "offensiveRebound", "avgOffensiveRebounds" ],
pair: [],
aliases: [ "offensiveRebounds", "OREB", "offensiveRebound", "avgOffensiveRebounds" ],
min: 0
}, {
key: "turnovers",
exact: [ "totalTurnovers", "turnovers", "TO", "TOV", "avgTurnovers" ],
pair: [],
aliases: [ "totalTurnovers", "turnovers", "TO", "TOV", "avgTurnovers" ],
min: 0
} ];
specs.forEach(function(spec) { [ "exact", "aliases" ].forEach(function(k) { spec[k] = spec[k].filter(function(n) { return !/^avg/.test(n); }); }); }); /* a season's average is not this game */
const filled = [];
specs.forEach(function(spec) {
const current = bbPaceAuditReadPossessionStat(out, spec.exact, spec.pair, true);
if (Number.isFinite(current) && current >= spec.min) return;
const replacement = _readBoxStat(fallbackMap, spec.aliases);
if (Number.isFinite(replacement) && replacement >= spec.min) {
out[spec.key] = replacement;
filled.push(spec.key);
}
});
return {
map: out,
filled: filled,
fallbackComplete: !!(fallbackMap && fallbackMap.__playerFallbackComplete)
};
}
