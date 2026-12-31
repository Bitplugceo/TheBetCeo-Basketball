/* PART of index.html. */
/* LOCKED INPUT bbSportyOutcomePrices: owner order, do not change. */
function bbSportyOutcomePrices(m) {
var out = {
over: null,
under: null,
ambiguous: false,
reason: null
};
try {
if (!m || m.status == null || Number(m.status) !== 0) return out;
var arr = m.outcomes || m.outcomeList || m.selections;
if (!Array.isArray(arr)) return out;
var candidates = {
over: [],
under: []
}, seen = {
over: 0,
under: 0
};
arr.forEach(function(o) {
if (!o || typeof o !== "object" || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || o.status != null && Number(o.status) !== 0) return;
var explicitActive = o.status != null && Number(o.status) === 0 || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
if (!explicitActive) return;
var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id == null ? "" : o.id);
var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : id === "12" ? "over" : id === "13" ? "under" : "";
if (side) seen[side]++;
var raw = o.odds != null ? o.odds : o.odd != null ? o.odd : o.price != null ? o.price : o.decimalOdds;
var v = bbStrictFinite(raw) ? Number(raw) : NaN;
if (side && Number.isFinite(v) && v > 1 && v < 100) candidates[side].push(v);
});
[ "over", "under" ].forEach(function(side) {
if (seen[side] > 1) {
out.ambiguous = true;
out.reason = "duplicate_active_" + side + "_outcomes";
} else if (candidates[side].length === 1) out[side] = candidates[side][0];
});
if (out.ambiguous) {
out.over = null;
out.under = null;
}
} catch (_e) {
out.over = null;
out.under = null;
out.ambiguous = true;
out.reason = "outcome_parse_error";
}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyOutcomeIds: owner order, do not change. */
function bbSportyOutcomeIds(m) {
var out = {
over: null,
under: null
}, seen = {
over: 0,
under: 0
};
try {
var arr = m && (m.outcomes || m.outcomeList || m.selections);
if (!Array.isArray(arr)) return out;
arr.forEach(function(o) {
if (!o || typeof o !== "object" || o.id == null || o.isActive === 0 || o.isActive === false || o.active === 0 || o.active === false || o.status != null && Number(o.status) !== 0) return;
var explicitActive = o.status != null && Number(o.status) === 0 || o.isActive === true || o.isActive === 1 || o.active === true || o.active === 1;
if (!explicitActive) return;
var label = String(o.desc || o.description || o.name || o.label || "").toLowerCase(), id = String(o.id);
var side = /\bover\b/.test(label) ? "over" : /\bunder\b/.test(label) ? "under" : id === "12" ? "over" : id === "13" ? "under" : "";
if (!side) return;
seen[side]++;
out[side] = id;
});
if (seen.over > 1) out.over = null;
if (seen.under > 1) out.under = null;
} catch (_e) {}
return out;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyOutcomeSide: owner order, do not change. */
function bbSportyOutcomeSide(o, home, away) {
var label = String(o && (o.desc || o.description || o.name || o.label) || "").toLowerCase(), id = String(o && o.id != null ? o.id : "");
var hw = /\bhome\b|\bhost\b/.test(label), aw = /\baway\b|\bvisitor\b|\bguest\b/.test(label);
if (hw && !aw) return "home";
if (aw && !hw) return "away";
var nh = bbSportyNameIn(label, home), na = bbSportyNameIn(label, away);
if (nh && !na) return "home";
if (na && !nh) return "away";
if (id === "1714" || id === "4") return "home";
if (id === "1715" || id === "5") return "away";
return "";
}
/* END LOCKED INPUT */
