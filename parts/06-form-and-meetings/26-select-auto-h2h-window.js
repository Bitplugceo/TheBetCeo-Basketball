/* PART of index.html. */
function bbH2HAttachSelectedIds(arr, ids) {
try {
Object.defineProperty(arr, "bbSelectedCompetitionIds", {
value: (Array.isArray(ids) ? ids : []).map(bbH2HCleanId).filter(Boolean),
enumerable: false,
configurable: true,
writable: true
});
} catch (_eAtt) {}
return arr;
}
function h2hCompetitionKey(game) {
if (!game) return "?";
const cid = bbH2HEventCompetitionId(game);
if (cid) return "id:" + cid;
const feedScope = bbH2HVerifyIncrowdEuroFeedScope(game, game.competition || game.league || "");
if (feedScope.verified) return feedScope.key;
const kblScope = bbH2HVerifyKblOfficialFeedScope(game, game.competition || game.league || "");
if (kblScope.verified) return kblScope.key;
if (game.seasonType != null && String(game.seasonType) !== "") return "season:" + String(game.seasonType);
return "?";
}
function selectAutoH2HWindow(games, league, contextRoot = null) {
const lk = String(league || (typeof document !== "undefined" && document.getElementById("leagueSelect") ? document.getElementById("leagueSelect").value : "") || "").toLowerCase();
const _currentComp = getCurrentCompetitionIdentity(lk, contextRoot);
const all = (Array.isArray(games) ? games : []).filter(Boolean).slice().sort(function(a, b) {
return h2hGameTimeMs(b) - h2hGameTimeMs(a);
});
const _curST = _currentComp && _currentComp.seasonType != null ? Number(_currentComp.seasonType) : null;
const _curCID = bbH2HCleanId(_currentComp && _currentComp.competitionId);
const _targetPair = bbH2HTargetPair(contextRoot);
const _nowMs = Date.now();
const _selectorCutoffMs = bbLast5CutoffMs();
const _targetEventIds = bbH2HCurrentFixtureEventIds(contextRoot);
const _feedSelectedIds = Array.isArray(games) && Array.isArray(games.bbSelectedCompetitionIds) ? games.bbSelectedCompetitionIds.map(bbH2HCleanId).filter(Boolean) : [];
const _selectedIds = _curCID ? [ _curCID ] : _feedSelectedIds;
const _friendlyLeague = lk === "intl_friendly" || lk === "club_friendly";
const list = all.filter(function(g) {
if (!g) return false;
const _eventMs = h2hGameTimeMs(g);
if (!Number.isFinite(_eventMs) || _eventMs <= 0 || _eventMs >= _nowMs) return false;
const _statusText = String(g.status && (g.status.type || g.status.name) || g.status || g.statusName || g.statusText || "").toLowerCase();
if (/void|cancel|abandon|postpon|walkover|retired|suspend|not.?played|in.?progress|live/.test(_statusText)) return false;
if (g.status && typeof g.status === "object" && g.status.finished === false) return false;
const gst = bbCoerceSeasonType(g.seasonType);
const _stOk = _curST == null || (gst != null ? gst === _curST : g.seasonTypeCompatibilityVerified === true);
if (/friendl/i.test(String(g.tournamentName || g.competition || g.league || g.tournament || ""))) return false;
const _gid = bbH2HCleanId(g.eventId != null ? g.eventId : g.id);
if (_gid && _targetEventIds.has(_gid) || !Number.isFinite(_selectorCutoffMs) || !bbEventStrictlyBeforeCutoff(_eventMs, _selectorCutoffMs)) return false;
const v = bbH2HVerifyEventCompetition(bbH2HEventCompetitionId(g), _selectedIds);
const feedScope = bbH2HVerifyIncrowdEuroFeedScope(g, lk);
const kblScope = bbH2HVerifyKblOfficialFeedScope(g, lk);
if (!_targetPair.verified || !bbH2HExactTeamPair(g, _targetPair.teamAId, _targetPair.teamBId)) return false;
if (!(bbH2HStrictScoreInt(g.scoreA) > 0 && bbH2HStrictScoreInt(g.scoreB) > 0)) return false;
return (v.verified || feedScope.verified || kblScope.verified) && _stOk;
});
const _once = new Set, _unique = list.filter(function(g) {
const id = bbH2HCleanId(g.eventId != null ? g.eventId : g.id), a = String(g.teamAId || g.teamAName || ""), b = String(g.teamBId || g.teamBName || ""), turned = a > b, sc = [ g.scoreA, g.scoreB ].map(x => x == null ? h2hGameTotalPts(g) : Number(x));
const key = id ? "id:" + id : [ "t", h2hGameTimeMs(g), turned ? b : a, turned ? a : b, turned ? sc[1] : sc[0], turned ? sc[0] : sc[1] ].join("|");
if (_once.has(key)) return false;
_once.add(key);
return true;
});
const _excluded = all.length - list.length;
list.splice(0, list.length, ..._unique);
list.splice(0, list.length, ...list.map(function(g) {
return Object.assign({}, g, {
__bbH2HScopeVerified: true,
__bbH2HSelectedLeague: lk,
__bbH2HSelectedCompetitionIds: _selectedIds.slice()
});
}));
const y2024 = Date.UTC(2024, 0, 1);
const dated = list.filter(function(g) {
return h2hGameTimeMs(g) > 0;
});
function poolFrom(ts) {
if (!dated.length) return list.slice();
return list.filter(function(g) {
return h2hGameTimeMs(g) >= ts;
});
}
let era = "2024+";
let pool = poolFrom(y2024);
const avail = pool.length;
function meanN(n) {
const vals = pool.slice(0, n).map(h2hGameTotalPts).filter(Number.isFinite);
return { n: vals.length, mean: vals.length ? vals.reduce(function(s, v) {
return s + v;
}, 0) / vals.length : NaN };
}
let chosen = Math.min(BB_LAST5.h2hWindow || 5, avail);
const m4 = meanN(Math.min(4, avail));
let picked = pool.slice(0, Math.max(0, chosen));
const _insufficient = list.length < 2 || picked.length < 2;
if (_insufficient) picked = [];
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
const pairs = function(aKey, bKey, bKeyOpp) {
const A = [], B = [];
picked.forEach(function(g) {
const _xr = mine(g, aKey, bKey), _yr = mine(g, bKey, aKey);
if (bbStrictFinite(_xr) && bbStrictFinite(_yr) && Number(_xr) >= 0 && Number(_yr) >= 0) {
A.push(Number(_xr));
B.push(Number(_yr));
}
});
return {
A: A,
B: B
};
};
const ft = {
A: [],
B: []
};
picked.forEach(function(g) {
ft.A.push(isTeamA(g.teamAId) ? g.scoreA : g.scoreB);
ft.B.push(isTeamA(g.teamAId) ? g.scoreB : g.scoreA);
});
setBox("aFTH2H", ft.A);
setBox("bFTH2H", ft.B);
const tag = document.getElementById("h2hAutoTag");
if (tag) tag.style.display = "inline";
const h1 = pairs("h1A", "h1B");
let h1Note;
if (h1.A.length >= 2 && h1.B.length >= 2) {
setBox("a1HH2H", h1.A);
setBox("b1HH2H", h1.B);
h1Note = "";
} else {
h1Note = "1H H2H " + h1.A.length + "/" + picked.length + " left out ❌";
}
const h2 = {
A: [],
B: []
};
let h2Note = "";
picked.forEach(function(g) {
const aq = isTeamA(g.teamAId) ? g.qA : g.qB, bq = isTeamA(g.teamAId) ? g.qB : g.qA;
let x = NaN, y = NaN;
const real = v => bbStrictFinite(v) ? Number(v) : NaN;
if (Array.isArray(aq) && Array.isArray(bq) && aq.length === 4 && bq.length === 4) {
x = real(aq[2]) + real(aq[3]);
y = real(bq[2]) + real(bq[3]);
} else {
x = real(mine(g, "h2A", "h2B"));
y = real(mine(g, "h2B", "h2A"));
}
if (Number.isFinite(x) && Number.isFinite(y) && x >= 0 && y >= 0) {
h2.A.push(x);
h2.B.push(y);
}
});
if (h2.A.length >= 2 && h2.B.length >= 2) {
setBox("a2HH2H", h2.A);
setBox("b2HH2H", h2.B);
} else h2Note = "2H H2H " + h2.A.length + "/" + picked.length + " left out ❌";
try {
window.__bbAutoH2H1H = {
A: h1.A.slice(),
B: h1.B.slice(),
n: h1.A.length,
of: picked.length
};
} catch (_eW) {}
const qn = bbLast5FillQuarterBoxes(picked.map(function(g) {
const A = isTeamA(g.teamAId);
return {
aQ: A ? g.qA : g.qB,
bQ: A ? g.qB : g.qA
};
}));
let _twoHalfLg = false;
try {
_twoHalfLg = getLeagueRegulationPeriods(String((document.getElementById("leagueSelect") || {}).value || "")) === 2;
} catch (_tl) {}
const qNote = qn >= 2 || _twoHalfLg ? "" : "Quarter H2H " + qn + "/" + picked.length + " ❌";
try {
const _pool = d && Array.isArray(d.sameCompetitionGames) && d.sameCompetitionGames.length ? d.sameCompetitionGames : picked;
window.__h2hGateRows = bbLast5GateRowsFromGames(_pool, isTeamA, d);
} catch (_eG) {
window.__h2hGateRows = [];
}
return {
ok: true,
stale: false,
picked: picked,
sameGames: d && Array.isArray(d.sameCompetitionGames) ? d.sameCompetitionGames.slice(0, 20) : picked.slice(),
message: bbJoinH2HNotes(message, [ h1Note, h2Note, qNote ]),
h1: h1,
h2: h2
};
}
function takeSelectedH2H(games, league) {
return selectAutoH2HWindow(games, league, typeof AppState !== "undefined" ? AppState.context?.data : null).games;
}
function bbPreAdjustmentPair(baseA, baseB, h2hWeight, avgH2HA, avgH2HB) {
const a = bbStrictFinite(baseA) ? Number(baseA) : NaN, b = bbStrictFinite(baseB) ? Number(baseB) : NaN;
if (!Number.isFinite(a) || !Number.isFinite(b)) return {
a: NaN,
b: NaN,
total: NaN
};
const hw = Number(h2hWeight);
const tilt = Number.isFinite(hw) && hw > 0 && hw <= 1;
const pa = tilt && bbStrictFinite(avgH2HA) && Number(avgH2HA) >= 0 ? a * (1 - hw) + Number(avgH2HA) * hw : a;
const pb = tilt && bbStrictFinite(avgH2HB) && Number(avgH2HB) >= 0 ? b * (1 - hw) + Number(avgH2HB) * hw : b;
return {
a: pa,
b: pb,
total: Number.isFinite(pa) && Number.isFinite(pb) ? pa + pb : NaN
};
}
function bbPreAdjustmentForMarket(mk, c) {
if (!c || typeof c !== "object") return null;
const key = String(mk || "").toLowerCase();
const f = v => bbStrictFinite(v) ? Number(v) : null;
switch (key) {
case "ft":
return f(c.preAdjustmentFtProj);
case "h1":
return f(c.preAdjustmentH1Proj);
case "team_a":
return f(c.preAdjustmentProjAFT);
case "team_b":
return f(c.preAdjustmentProjBFT);
case "h1_team_a":
return f(c.preAdjustmentProjA1H);
case "h1_team_b":
return f(c.preAdjustmentProjB1H);
default:
return null;
}
}
function bbH2HRampShare(n, league, marketKey) {
const m = Math.min(Math.floor(Number(n)), typeof BB_H2H_WINDOW === "number" ? BB_H2H_WINDOW : 5);
if (!Number.isFinite(m) || m < 2) return 0;
let k = 5;
try {
const raw = typeof getTunableParam === "function" ? getTunableParam("h2hReliabilityK", league, marketKey) : null;
const num = raw == null ? NaN : Number(raw);
if (bbStrictFinite(num)) k = Math.min(20, Math.max(2, num));
} catch (_eK) {}
return m / (m + k);
}
