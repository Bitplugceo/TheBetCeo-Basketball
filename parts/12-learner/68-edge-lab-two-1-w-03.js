/* PART of index.html. Inside bbEdgeLab2Module, piece 1 of 4. */
function onScopes(map) {
try {
var now = {}, key = "BB_EL_PAUSED_SEEN", prev = null;
map.forEach(function(st, k) {
if (st.status === "PAUSED") now[k] = st.label;
});
try {
prev = JSON.parse(localStorage.getItem(key) || "null");
} catch (e) {
prev = null;
}
if (prev && typeof prev === "object") {
var paused = [], reopened = [];
Object.keys(now).forEach(function(k) { if (!prev[k]) paused.push(now[k]); });
Object.keys(prev).forEach(function(k) { if (!now[k] && map.get(k) && map.get(k).note === "recovered") reopened.push(prev[k]); });
if (paused.length || reopened.length) {
var lines = [];
if (paused.length) lines.push("⏸ " + paused.length + " paused: " + paused.slice(0, 3).join(", ") + (paused.length > 3 ? " and " + (paused.length - 3) + " more" : ""));
if (reopened.length) lines.push("▶ " + reopened.length + " reopened after recovery: " + reopened.slice(0, 3).join(", ") + (reopened.length > 3 ? " and " + (reopened.length - 3) + " more" : ""));
var body = lines.join("\n"), told = null;
try { told = JSON.parse(localStorage.getItem("BB_EL_PAUSED_TOLD") || "null"); } catch (e) { told = null; }
if (!told || told.body !== body || Date.now() - told.at > 6 * 36e5) {
notify("pause", "🏀 Basketball · Markets update", body, "bb-pause-summary");
try { localStorage.setItem("BB_EL_PAUSED_TOLD", JSON.stringify({ body: body, at: Date.now() })); } catch (e) {}
}
}
}
localStorage.setItem(key, JSON.stringify(now));
} catch (e) {}
}
function refreshScopes() {
if (refreshing) return;
refreshing = true;
var rows, sig, now = Date.now();
try {
sig = EL.scopeSig();
rows = P.ledgerRows(H.alState());
} catch (e) {
refreshing = false;
return;
}
var job;
if (W.ok()) {
if (!scopesJobDefined) {
scopesJobDefined = true;
W.define("edgeScopes", scopesSource());
}
job = W.call("edgeScopes", [ rows, now, EL.config ], 3e4).then(function(entries) {
return new Map(entries);
});
} else job = Promise.reject(new Error("no worker"));
job.catch(function() {
return P.computeScopes(rows, now);
}).then(function(map) {
EL.setScopeCache(map, sig);
onScopes(map);
}).catch(function() {}).then(function() {
refreshing = false;
});
}
EL.setAsyncRefresher(refreshScopes);
function pool() {
try {
return typeof getCanonicalTrackedPicksPool === "function" ? getCanonicalTrackedPicksPool() : [];
} catch (e) {
return [];
}
}
function active() {
try {
return (AppState.tracker.state.activePicks || []).filter(Boolean);
} catch (e) {
return [];
}
}
function pending() {
return active().filter(function(p) {
return String(p.resultStatus || "pending").toLowerCase() === "pending";
});
}
function koOf(p) {
return typeof safeParseDate === "function" ? safeParseDate(p.eventDate) : Date.parse(p.eventDate);
}
function sigOf(p) {
try {
return typeof makeTrackedSignature === "function" ? makeTrackedSignature(p) : p.signature || p.pickId || "";
} catch (e) {
return p.signature || "";
}
}
function gradeOf(p) {
var g = String(p.confidenceGrade || p.confidence || "").toUpperCase().trim();
return /^[ABC]/.test(g) ? g.charAt(0) : "NaN";
}
function pickLabel(p) {
return String(p.marketName || label(lc(p.marketKey))).split("<")[0].trim() + " " + String(p.pick || p.displayPick || "").trim();
}
function matchLabel(p) {
return (p.homeTeam && (p.homeTeam !== "—" && p.homeTeam !== "NaN") ? p.homeTeam : "A") + " vs " + (p.awayTeam && (p.awayTeam !== "—" && p.awayTeam !== "NaN") ? p.awayTeam : "B");
}
function lineOf(p) {
return num(p.lineAtPick != null ? p.lineAtPick : p.line);
}
function dq(info) {
info = info || {};
