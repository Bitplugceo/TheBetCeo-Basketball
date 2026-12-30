/* PART of index.html. */
/* LOCKED INPUT bbSportyCompactOutcomes: owner order, do not change. */
function bbSportyCompactOutcomes(m) {
var arr = m && (m.outcomes || m.outcomeList || m.selections);
if (!Array.isArray(arr)) return undefined;
return arr.map(function(o) {
if (!o || typeof o !== "object") return null;
return {
id: o.id,
desc: o.desc,
description: o.description,
name: o.name,
label: o.label,
odds: o.odds,
odd: o.odd,
price: o.price,
decimalOdds: o.decimalOdds,
status: o.status,
isActive: o.isActive,
active: o.active
};
}).filter(Boolean);
}
/* END LOCKED INPUT */
function bbTodayTomorrow(e) {
var t = Number(e && e.estimateStartTime);
if (!Number.isFinite(t) || t <= 0) return false;
var now = new Date, end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2).getTime();
return t >= now.getTime() - 3 * 36e5 && t < end;
}
/* a time in the future has no age: what carries it is read again */
function bbYounger(at, ms) { var age = Date.now() - Number(at || 0); return age >= 0 && age < ms; }
var _bbSpListCache = null, _bbSpListInflight = null, _bbSpEventCache = Object.create(null), _bbSpEventInflight = Object.create(null);
try {
var _bbSpListPersisted = JSON.parse(localStorage.getItem("BB_SP_LIST_CACHE_V2") || "null");
if (_bbSpListPersisted && _bbSpListPersisted.at && Array.isArray(_bbSpListPersisted.events) && bbYounger(_bbSpListPersisted.at, 5 * 60 * 1e3) && (_bbSpListPersisted.complete || _bbSpListPersisted.partial || _bbSpListPersisted.failedPages && _bbSpListPersisted.failedPages.length || Number(_bbSpListPersisted.pages) >= 40)) _bbSpListCache = _bbSpListPersisted;
} catch (_bbSpPersistLoadE) {}
var BB_SP_LIST_TIMEOUT_MS = 10000, BB_SP_LIST_TTL = 5 * 60 * 1e3, BB_SP_EVENT_TTL = 60 * 1e3, BB_SP_LOOKUP_PAGES = 40, BB_SP_LIST_MAX_VERIFY_AGE = 30 * 6e4;
/* LOCKED INPUT bbSportyFlattenEvents: owner order, do not change. */
function bbSportyFlattenEvents(js) {
return (Array.isArray(js && js.data && js.data.tournaments) ? js.data.tournaments : []).filter(function(t) { return t && typeof t === "object"; }).reduce(function(a, t) {
const categoryObj = t && t.category && typeof t.category === "object" ? t.category : null;
const sportObj = t && t.sport && typeof t.sport === "object" ? t.sport : null;
const category = t && (t.categoryName || categoryObj && categoryObj.name || (typeof t.category === "string" ? t.category : "") || t.country || "");
const sportName = t && (t.sportName || sportObj && sportObj.name || (typeof t.sport === "string" ? t.sport : ""));
return a.concat((Array.isArray(t.events) ? t.events : []).filter(function(e) { return e && typeof e === "object"; }).map(function(e) {
e.__tn = String(t.name || t.tournamentName || "");
e.__tid = String(t.id || t.tournamentId || "");
e.__tcat = String(category || "");
e.__tsport = String(sportName || "");
e.__tournamentLabel = String(t.label || t.displayName || t.name || t.tournamentName || "");
e.__categoryId = String(categoryObj && categoryObj.id || t.categoryId || "");
e.__sportId = String(sportObj && sportObj.id || t.sportId || "");
if (Number(t.ut) > 0) (window.__bbCompUt = window.__bbCompUt || {})[e.__tid] = Number(t.ut);
return e;
}));
}, []);
}
/* END LOCKED INPUT */
(function() {
if (typeof document === "undefined") return;
document.addEventListener("DOMContentLoaded", function() {
var c = document.getElementById("clearBtn");
if (c) c.addEventListener("click", function() {
try {
bbSportyResetFieldPlaceholders();
} catch (_cphE) {}
document.querySelectorAll("textarea").forEach(function(t) {
t.value = "";
});
[ "teamAName", "teamBName" ].forEach(function(id) {
var el = document.getElementById(id);
if (el) el.value = "";
});
window.bbRelabelH2H();
[ "aAutoTag", "bAutoTag", "h2hAutoTag", "mAutoTag", "aIntegrityTag", "bIntegrityTag" ].forEach(function(id) {
var el = document.getElementById(id);
if (el) el.style.display = "none";
});
});
});
})();
