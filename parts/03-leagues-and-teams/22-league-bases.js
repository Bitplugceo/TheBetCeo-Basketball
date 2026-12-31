/* PART of index.html. */
function bbWinnerThresholdFloor(league) {
return _bbLeagueFtEdge(league);
}
function bbHandicapThresholdFloor(league) {
return Math.ceil(_bbLeagueFtEdge(league) * 1.25 * 2) / 2 + 2;
}
function bbMarginFloorFor(league, marketKey) {
var mk = String(marketKey || "").toLowerCase();
if (mk === "winner") return bbWinnerThresholdFloor(league);
return mk === "handicap" ? bbHandicapThresholdFloor(league) : NaN;
}
function bbMarginMarketThreshold(league, marketKey) {
const observed = bbObservedLeagueMarginThreshold(league);
const floor = bbMarginFloorFor(league, marketKey);
if (!Number.isFinite(floor) || floor <= 0) return NaN;
return Number.isFinite(observed) && observed > 0 ? Math.max(observed, floor) : floor;
}
function _bbRawLeagueEdgePointThreshold(league, marketKey) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase().trim();
const mk = String(marketKey || "ft").toLowerCase();
if (mk === "winner") return bbObservedLeagueMarginThreshold(league);
if (mk === "hq" || mk === "lq") return bbQxThreshold(league);
if (/^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk)) return bbSingleQuarterThreshold(league, mk);
if (mk === "h1_team_a" || mk === "h1_team_b") {
const _t = Number((LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default).h1t);
return Number.isFinite(_t) && _t > 0 ? _t : 3.5;
}
const key = mk === "team_a" || mk === "team_b" ? "team" : mk === "h1_team_a" || mk === "h1_team_b" ? "h1team" : mk === "h1" ? "h1" : mk === "h2" ? "h2" : mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) ? "qext" : mk === "ft" ? "ft" : "ft";
const paramKey = key === "ft" ? "edgeFTPointThreshold" : key === "h1" ? "edgeH1PointThreshold" : key === "team" ? "edgeTeamPointThreshold" : null;
const row = LEAGUE_EDGE_POINT_THRESHOLDS[lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default;
const value = Number(row && row[key]);
if (Number.isFinite(value) && value > 0) return value;
const _defVal = Number((LEAGUE_EDGE_POINT_THRESHOLDS.default || {})[key]);
if (Number.isFinite(_defVal) && _defVal > 0) return _defVal;
const reg = paramKey && TUNABLE_PARAM_REGISTRY[paramKey];
return reg && Number(reg.value) > 0 ? Number(reg.value) : 5;
}
function getLeagueEdgePointThreshold(league, marketKey) {
const _mk = String(marketKey || "").toLowerCase();
if ([ "winner", "handicap" ].includes(_mk)) return bbMarginMarketThreshold(league, _mk);
if (_mk === "hq" || _mk === "lq") return bbQxThreshold(league);
if (/^q[1-4]$/.test(_mk) || /^q1_team_[ab]$/.test(_mk)) return bbSingleQuarterThreshold(league, _mk);
if (_mk === "h1_team_a" || _mk === "h1_team_b") {
const _lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "default").toLowerCase();
const _r = LEAGUE_EDGE_POINT_THRESHOLDS[_lk] || LEAGUE_EDGE_POINT_THRESHOLDS.default;
const _v = Number(_r && _r.h1t);
if (Number.isFinite(_v) && _v > 0) return _v;
}
const _base = getLeagueEdgePointThreshold_BASE(league, marketKey);
return _base;
}
function getLeagueEdgePointThreshold_BASE(league, marketKey) {
if ([ "winner", "handicap" ].includes(String(marketKey || "ft").toLowerCase())) {
const _mt = bbMarginMarketThreshold(league, marketKey);
return Number.isFinite(_mt) && _mt > 0 ? _mt : bbMarginFloorFor(league, marketKey);
}
const mk = String(marketKey || "ft").toLowerCase();
if (mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk) || mk === "h1_team_a" || mk === "h1_team_b") return _bbRawLeagueEdgePointThreshold(league, mk);
const bucket = mk === "team_a" || mk === "team_b" ? "team" : mk === "h1_team_a" || mk === "h1_team_b" ? "h1" : [ "h1", "h2", "winner" ].includes(mk) ? mk : "ft";
const paramKey = bucket === "ft" ? "edgeFTPointThreshold" : bucket === "h1" ? "edgeH1PointThreshold" : bucket === "team" ? "edgeTeamPointThreshold" : null;
const tuned = paramKey ? bbVerifiedLeagueParam(paramKey, league) : NaN;
const floor = Number(bbProtectedEdgeFloor(league, bucket));
if (Number.isFinite(tuned) && tuned > 0) return Math.max(floor, tuned);
const raw = Number(_bbRawLeagueEdgePointThreshold(league, marketKey));
return Math.max(Number.isFinite(floor) && floor > 0 ? floor : 5, Number.isFinite(raw) && raw > 0 ? raw : 5);
}
