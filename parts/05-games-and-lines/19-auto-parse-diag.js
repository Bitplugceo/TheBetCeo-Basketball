/* PART of index.html. */
function bbAutoMissingLabels(ids) {
const L = {};
BB_SPORTY_FIELDS.forEach(function(f) {
L[f[1]] = f[2];
});
L.hcpMarket = "FT handicap";
return ids.map(function(id) {
return L[id] || id;
});
}
function bbAutoNotInFeed(missing, inv) {
return missing.filter(function(id) {
const need = BB_AUTO_FIELD_MARKET_IDS[id], q = /^q([1-4])Market$/.exec(id);
if (q) return !(inv && inv.ids && inv.ids["236:" + q[1]] > 0);
return need && !need.some(function(m) {
return inv.ids[m] > 0;
});
});
}
/* LOCKED INPUT bbAutoParseDiag: owner order, do not change. */
function bbAutoParseDiag(missing, markets, inv) {
const rows = [];
missing.forEach(function(id) {
const need = BB_AUTO_FIELD_MARKET_IDS[id];
if (!need) return;
need.forEach(function(mid) {
if (!(inv.ids[mid] > 0)) return;
const ms = (markets || []).filter(function(m) {
return m && String(m.id) === mid;
}).slice(0, 2);
rows.push({
field: id,
marketId: mid,
sample: ms.map(function(m) {
return {
desc: String(m.desc || "").slice(0, 60),
specifier: m.specifier,
status: m.status,
outcomes: (m.outcomes || []).slice(0, 3).map(function(o) {
return {
id: o.id,
desc: String(o.desc || "").slice(0, 40),
odds: o.odds,
status: o.status,
isActive: o.isActive
};
})
};
})
});
});
});
return rows;
}
/* END LOCKED INPUT */
function bbAutoLinesShowTag() {
try {
const tag = document.getElementById("mAutoTag");
if (tag) {
tag.textContent = "✅ Auto-filled";
tag.style.display = "inline";
}
} catch (_e) {}
}
