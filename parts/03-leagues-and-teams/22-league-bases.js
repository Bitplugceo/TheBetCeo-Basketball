/* PART of index.html. */
/* LOCKED NOTE #103: chosen by the owner, see LOCKED-NOTES.md. percentage edge thresholds, all leagues/markets. Points shown. */
function bbEdgePointsFor(league, bucket) {
const lk = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league || "default") : String(league || "default").toLowerCase();
const B = Number(LEAGUE_BASES[lk]) > 0 ? Number(LEAGUE_BASES[lk]) : 160;
const spec = { ft:[1,0.032], h1:[.5,0.048], h2:[.5,0.048], team:[.5,0.048], h1t:[.25,0.06], qx:[.25,0.06], q:[.25,0.06], q1t:[.125,0.08] }[bucket];
if (!spec) return NaN;
const mult = /preseason|(^|_)pre($|_)|(^|_)u(1[5-9]|2[0-2])(?!\d)|youth|espoirs|next_generation/.test(lk) ? 1.25 : 1;
const pts = B * spec[0] * spec[1] * mult;
return bucket === "ft" ? Math.round(Math.min(7.5, Math.max(4, pts)) * 2) / 2 : pts;
}
function bbWinnerThresholdFloor(league) {
return _bbLeagueFtEdge(league);
}
function bbHandicapThresholdFloor(league) {
return _bbLeagueFtEdge(league);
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
const _bucket = mk==="team_a"||mk==="team_b"?"team":mk==="h1_team_a"||mk==="h1_team_b"?"h1t":mk==="hq"||mk==="lq"?"qx":/^q[1-4]$/.test(mk)?"q":/^q1_team_[ab]$/.test(mk)?"q1t":["ft","h1","h2"].includes(mk)?mk:null;
if (_bucket) return bbEdgePointsFor(league,_bucket);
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
return bbEdgePointsFor(league, "h1t");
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
