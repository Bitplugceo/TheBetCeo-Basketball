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
