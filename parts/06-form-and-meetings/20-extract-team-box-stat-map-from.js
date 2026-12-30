/* PART of index.html. */
function _extractTeamBoxStatMap(boxTeam) {
const sMap = {};
if (!boxTeam) return sMap;
if (Array.isArray(boxTeam.statistics) && boxTeam.statistics.length > 0) {
boxTeam.statistics.forEach(function(s) {
const v = s && [ s.displayValue, s.value ].find(x => x != null && String(x).trim() !== "");
if (s && s.name != null && v !== undefined) sMap[String(s.name)] = v;
});
}
return sMap;
}
function _extractTeamBoxStatMapFromPlayers(boxscorePlayers, teamId) {
const sMap = {};
if (!Array.isArray(boxscorePlayers)) return sMap;
const myPlayers = boxscorePlayers.find(function(p) {
return matchesTeam(p, teamId);
});
if (!myPlayers || !Array.isArray(myPlayers.statistics) || !myPlayers.statistics[0]) return sMap;
const block = myPlayers.statistics[0];
if (!Array.isArray(block.athletes) || !block.athletes.length) return sMap;
const keys = (block.names || block.labels || []).map(function(x) {
return String(x || "").trim().toUpperCase();
});
const find = function(names) {
return keys.findIndex(function(k) {
return names.indexOf(k) >= 0;
});
};
const iFg = find([ "FG", "FGA", "FIELD GOALS" ]);
const iFt = find([ "FT", "FTA", "FREE THROWS" ]);
const iOrb = find([ "OREB", "OFFENSIVE REBOUNDS", "OFFENSIVE REBOUND" ]);
const iTov = find([ "TO", "TOV", "TURNOVERS" ]);
const iMin = find([ "MIN", "MINUTES" ]);
if ([ iFg, iFt, iOrb, iTov, iMin ].some(function(i) {
return i < 0;
})) return sMap;
const totals = {
fga: 0,
fta: 0,
oreb: 0,
tov: 0
};
let activeRows = 0, invalidActiveRows = 0;
const parseCount = function(raw) {
if (raw == null || String(raw).trim() === "") return NaN;
const n = Number(String(raw).replace(/,/g, "").trim());
return Number.isFinite(n) && n >= 0 ? n : NaN;
};
const parseMinutesSeconds = function(raw) {
if (raw == null || String(raw).trim() === "") return NaN;
const t = String(raw).trim();
if (/dnp|inactive|did not play|not active/i.test(t)) return 0;
const mmss = t.match(/^(\d+):(\d{1,2})$/);
if (mmss) return Number(mmss[2]) < 60 ? Number(mmss[1]) * 60 + Number(mmss[2]) : NaN;
const n = Number(t);
return Number.isFinite(n) && n >= 0 ? n * 60 : NaN;
};
block.athletes.forEach(function(ath) {
const st = Array.isArray(ath && ath.stats) ? ath.stats : [];
const status = String(ath && (ath.status || ath.shortStatus || ath.displayStatus) || "").toLowerCase();
const explicitDnp = !!(ath && (ath.didNotPlay === true || ath.inactive === true || ath.notPlayed === true)) || /dnp|inactive|did not play|not active/.test(status);
const minuteRaw = st[iMin];
const seconds = parseMinutesSeconds(minuteRaw);
if (explicitDnp || Number.isFinite(seconds) && seconds <= 0) {
const num0 = v => Number(String(v == null ? "" : v).replace(/,/g, "").trim()) || 0, shots = [ st[iFg], st[iFt] ].map(_parseMadeAttempted);
if (shots.some(x => (x.made || 0) > 0 || (x.attempted || 0) > 0) || /^[1-9]/.test(String(st[iFg] || "").trim()) || num0(st[iOrb]) !== 0 || num0(st[iTov]) !== 0) invalidActiveRows++;
return;
}
if (!Number.isFinite(seconds)) {
invalidActiveRows++;
return;
}
const fg = _parseMadeAttempted(st[iFg]);
const ft = _parseMadeAttempted(st[iFt]);
const orb = parseCount(st[iOrb]);
const tov = parseCount(st[iTov]);
const pairOk = x => Number.isInteger(x.made) && Number.isInteger(x.attempted) && x.made >= 0 && x.made <= x.attempted;
const valid = pairOk(fg) && pairOk(ft) && Number.isInteger(orb) && Number.isInteger(tov);
if (!valid) {
invalidActiveRows++;
return;
}
totals.fga += fg.attempted;
totals.fta += ft.attempted;
totals.oreb += orb;
totals.tov += tov;
activeRows++;
});
if (!activeRows || invalidActiveRows || !(totals.fga > 0)) return sMap;
sMap.fieldGoalsAttempted = totals.fga;
sMap.freeThrowsAttempted = totals.fta;
sMap.offensiveRebounds = totals.oreb;
sMap.turnovers = totals.tov;
sMap.__playerFallbackComplete = true;
sMap.__playerFallbackActiveRows = activeRows;
return sMap;
}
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
