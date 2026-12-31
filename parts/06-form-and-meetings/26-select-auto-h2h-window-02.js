/* PART of index.html. */
const decision = {
strictCompetition: true,
insufficient: _insufficient,
currentCompetition: _currentComp,
currentSeasonType: _currentComp.seasonType,
currentCompetitionId: _curCID || null,
selectedCompetitionIds: _selectedIds.slice(),
sameCompetitionCount: list.length,
excludedOtherCompetitionCount: _excluded,
leftOlder: list.length - avail,
leftOther: all.filter(g => { const t = h2hGameTimeMs(g), id = bbH2HCleanId(g.eventId != null ? g.eventId : g.id); return t > 0 && t < Math.min(_nowMs, Number.isFinite(_selectorCutoffMs) ? _selectorCutoffMs : _nowMs) && !(id && _targetEventIds.has(id)) && !list.some(x => bbH2HCleanId(x.eventId != null ? x.eventId : x.id) === id); }).length,
sameCompetitionGames: _insufficient ? [] : list.slice(0, 20),
games: picked,
n: picked.length,
era: era,
league: lk,
reason: era + " auto-n=" + picked.length + (Number.isFinite(m4.mean) ? " (last" + m4.n + " total " + m4.mean.toFixed(1) + ")" : "") + " | same-competition only (" + (bbSeasonTypeLabel(_currentComp.seasonType) || "competition unknown") + ")" + (_excluded ? " | " + _excluded + " meeting(s) left out" : "")
};
try {
window.__bbAutoH2H = decision;
} catch (_e) {}
return decision;
}
function bbH2HStatusMessage(d) {
const _activeSelect = document.getElementById("leagueSelect");
const _activeLeague = (String(_activeSelect?.value || "") + " " + String(_activeSelect?.options?.[_activeSelect.selectedIndex]?.textContent || "")).toLowerCase();
const _isNCAA = /\bncaa\b|usa_ncaa|college_basketball/.test(_activeLeague);
if (_isNCAA && getLeagueRegulationPeriods(String(_activeSelect?.value || "")) === 2 && (!d || d.insufficient || !(Number(d.n) >= 2))) return "";
if (!d || d.insufficient || !(Number(d.n) >= 2)) return "";
return "H2H: " + d.n + " " + (d.era || "auto") + " games ✅";
}
function bbJoinH2HNotes(base, notes) {
const bad = (notes || []).filter(Boolean);
if (!bad.length) return base;
return String(base || "H2H").replace(/\s*✅$/, "") + " · " + bad.join(" · ");
}
function bbApplyAutoH2HToBoxes(h2hGames, teamAId, opts) {
opts = opts || {};
const isTeamA = typeof opts.isTeamA === "function" ? opts.isTeamA : function(id) {
return String(id) === String(teamAId);
};
clearH2HFields();
try {
if (AppState && AppState.context && AppState.context.data) {
if (h2hGames && h2hGames.bbIncomplete === true) {
AppState.context.data.h2hIncomplete = {
failedSeasons: Array.isArray(h2hGames.bbFailedSeasons) ? h2hGames.bbFailedSeasons.slice() : [],
failedRequests: Array.isArray(h2hGames.bbFailedRequests) ? h2hGames.bbFailedRequests.slice() : [],
teamCoverage: h2hGames.bbTeamCoverage || {},
at: (new Date).toISOString()
};
try {
if (typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote("h2h", "H2H provider incomplete: failedSeasons=" + JSON.stringify(AppState.context.data.h2hIncomplete.failedSeasons || []) + " failedRequests=" + (AppState.context.data.h2hIncomplete.failedRequests || []).length, "", false);
} catch (_h2capE4) {}
} else delete AppState.context.data.h2hIncomplete;
}
window.__h2hEntryCache = [];
window.__h2hGateRows = [];
window.__bbH2HIncomplete = h2hGames && h2hGames.bbIncomplete === true ? { failedSeasons: (h2hGames.bbFailedSeasons || []).slice(), failedRequests: (h2hGames.bbFailedRequests || []).slice() } : null;
} catch (_eC) {}
const picked = takeSelectedH2H(Array.isArray(h2hGames) ? h2hGames : []);
const d = window.__bbAutoH2H || null;
const message = bbH2HStatusMessage(d);
if (picked.length < 2) {
try {
if (typeof bbCaptureEngineErrorNote === "function" && !(AppState && AppState.context && AppState.context.data && AppState.context.data.h2hIncomplete)) bbCaptureEngineErrorNote("h2h", "H2H boxes not filled: only " + picked.length + " qualified game(s)" + (message ? " — " + String(message).slice(0, 200) : ""), "", false);
} catch (_h2capE3) {}
return {
ok: false,
stale: false,
picked: [],
sameGames: [],
message: message
};
}
if (typeof opts.isStillValid === "function" && !opts.isStillValid()) {
return {
ok: false,
stale: true,
picked: [],
sameGames: [],
message: ""
};
}
const mine = function(g, a, b) {
return isTeamA(g.teamAId) ? g[a] : g[b];
};
const setBox = function(id, arr) {
const el = document.getElementById(id);
if (el) el.value = arr.slice(0, BB_H2H_WINDOW).join(",");
};
