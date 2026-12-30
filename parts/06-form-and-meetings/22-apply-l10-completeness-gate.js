/* PART of index.html. */
function bbT3Bounds(meta, line) {
if (meta && !meta.invalid && Number.isFinite(meta.low) && Number.isFinite(meta.high)) {
return {
low: Math.min(meta.low, meta.high),
high: Math.max(meta.low, meta.high),
isRange: !!meta.isRange && Number(meta.low) !== Number(meta.high)
};
}
const L = Number(line);
return Number.isFinite(L) && L > 0 ? {
low: L,
high: L,
isRange: false
} : null;
}
function bbApplyL10CompletenessGate(picks) {
if (!Array.isArray(picks)) return picks;
if (typeof document === "undefined") return picks;
const _doc = document;
const _countOf = (id, mustExist) => {
const el = _doc.getElementById(id);
if (!el) return mustExist ? 0 : null;
const parts = String(el.value == null ? "" : el.value).split(",");
let n = 0;
for (let i = 0; i < parts.length; i++) { if (/^\d+(?:\.0+)?$/.test(parts[i].trim())) n++; }
return n;
};
const required = 10;
const missing = [];
const _gateLeagueEl = _doc.getElementById("leagueSelect");
const _gateLeague = _gateLeagueEl && _gateLeagueEl.value ? String(_gateLeagueEl.value) : "";
const _gatePeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(_gateLeague) : null;
if (_gatePeriods !== 2 && _gatePeriods !== 4) {
missing.push("regulation period format unknown for league \"" + (_gateLeague || "(none)") + "\" (fail-closed)");
}
const _gateFields = [["FTScored", true], ["FTAllowed", true], ["1HScored", true], ["1HAllowed", true], ["2HScored", true], ["2HAllowed", true]];
if (_gatePeriods === 4) {
[["Q1Scored", true], ["Q1Allowed", true], ["Q2Scored", true], ["Q2Allowed", true], ["Q3Scored", true], ["Q3Allowed", true], ["Q4Scored", true], ["Q4Allowed", true]].forEach(f => _gateFields.push(f));
}
/* Design: a game the EuroLeague's own list does not know can be a friendly or another cup of the same clubs: no pick. */
if (/^euro(league|cup)$/.test(normalizeLeagueKey(_gateLeague))) {
const _own = AppState.context && AppState.context.data || {};
if (["A", "B"].some(s => _own[s] && _own[s].overall && (_own[s].overall.overallGameRows5 || []).length && !_own[s].teamCompetitionId)) missing.push("this game is not in the list of the " + (normalizeLeagueKey(_gateLeague) === "eurocup" ? "EuroCup" : "EuroLeague"));
}
[["a", "teamAName"], ["b", "teamBName"]].forEach(pair => {
const prefix = pair[0];
const nameEl = _doc.getElementById(pair[1]);
const teamName = nameEl && nameEl.value ? String(nameEl.value).trim() : "Team " + prefix.toUpperCase();
_gateFields.forEach(field => {
const n = _countOf(prefix + field[0], field[1]);
if (n != null && n < required) missing.push(teamName + " " + field[0] + " (" + n + "/10)");
});
});
try {
if (typeof window !== "undefined" && window && window.__bbL10Verified) {
const _v = window.__bbL10Verified;
const _age = Number.isFinite(Number(_v.at)) ? Date.now() - Number(_v.at) : NaN;
if (!Number.isFinite(_age) || _age < -6e4 || _age > 864e5) missing.push("verified L10 state stale (re-run Fetch Stats)");
const _gateCurGen = typeof window.__espnCoreFetchGen === "number" ? window.__espnCoreFetchGen : null;
if (_v.matchGen != null && _gateCurGen != null && Number(_v.matchGen) !== Number(_gateCurGen)) missing.push("verified L10 evidence belongs to a previous fetch (re-run Fetch Stats)");
if (_v.league != null && String(_v.league) !== _gateLeague) missing.push("verified L10 evidence belongs to league \"" + String(_v.league) + "\", current league is \"" + (_gateLeague || "(none)") + "\" (re-run Fetch Stats)");
const _gateSel = typeof selectedTeamIds !== "undefined" && selectedTeamIds ? selectedTeamIds : null;
if (_gateSel && _v.teamIds && typeof _v.teamIds === "object") {
[["A"], ["B"]].forEach(pair => {
const vId = String(_v.teamIds[pair[0]] || "");
const sId = String(_gateSel[pair[0]] != null && _gateSel[pair[0]] !== "" ? _gateSel[pair[0]] : _gateSel[pair[0].toLowerCase()] || "");
if (vId && sId && vId !== sId) missing.push("verified L10 evidence team " + pair[0] + " ID " + vId + " does not match current team ID " + sId + " (re-run Fetch Stats)");
});
}
try {
const _gateFx = typeof getCurrentFixtureMeta === "function" ? (getCurrentFixtureMeta() || {}) : {};
const _gateFxEv = String(_gateFx.eventId || "");
if (_gateFxEv && _v.fixtureEventId && String(_v.fixtureEventId) !== _gateFxEv) missing.push("verified L10 evidence belongs to a different fixture (re-run Fetch Stats)");
} catch (_eGateFx) {}
[["A", "teamAName"], ["B", "teamBName"]].forEach(pair => {
const nameEl = _doc.getElementById(pair[1]);
const teamName = nameEl && nameEl.value ? String(nameEl.value).trim() : "Team " + pair[0];
const s = _v[pair[0]];
if (!s || typeof s !== "object") {
missing.push(teamName + ": verified L10 record missing");
return;
}
const ids = Array.isArray(s.ids) ? s.ids.map(x => String(x)).filter(Boolean) : [];
if (ids.length !== 10) missing.push(teamName + " canonical game IDs (" + ids.length + "/10)");
else if (new Set(ids).size !== ids.length) missing.push(teamName + " duplicate game IDs in verified window");
if (!s.seasonId) missing.push(teamName + " season identity unverified");
if (s.status !== "CURRENT_SEASON_ONLY") missing.push(teamName + " season window not current-season-only (" + String(s.status || "unknown") + ")");
const comps = Array.isArray(s.competitionIds) ? s.competitionIds.filter(Boolean) : [];
if (!comps.length) missing.push(teamName + " competition identity unverified");
else if (new Set(comps).size !== 1) missing.push(teamName + " mixed competition identities in window");
if (s.storeOk !== true) missing.push(teamName + ": " + (s.error || "BBLast10 store read-back failed"));
});
} else {
missing.push("verified L10 state missing (re-run Fetch Stats)");
}
} catch (_eGateV) {
missing.push("verified L10 state could not be read");
}
if (!missing.length) return picks;
const note = "NO PLAY \u2014 INCOMPLETE VERIFIED L10: " + missing.join(", ");
picks.forEach(p => {
try {
if (!p || p.pick === "NO PLAY" || p.pick === "\u2014") return;
p.blockedPick = p.blockedPick || p.pick;
forcePickNoPlayWithNote(p, note);
} catch (_eGate) {}
});
return picks;
}
