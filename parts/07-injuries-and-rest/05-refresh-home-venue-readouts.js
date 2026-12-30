/* PART of index.html. */
function bbRefreshHomeVenueReadouts() {
try {
if (typeof document === "undefined" || !document.getElementById) return;
try {
const stale = document.querySelectorAll ? document.querySelectorAll("[data-bb-home-readout]") : [];
for (let si = 0; si < stale.length; si++) {
const el = stale[si];
try {
el.remove();
} catch (_eRm) {
if (el.parentNode) el.parentNode.removeChild(el);
}
}
} catch (_eStale) {}
const root = typeof AppState !== "undefined" && AppState.context ? AppState.context.data : null;
if (root) {
const venueDefs = [];
[ [ "a", "A", "Home" ], [ "b", "B", "Away" ] ].forEach(pre => {
[ [ "FT", "myFT", "oppFT", "ft" ], [ "1H", "h1", "oh1", "h1" ], [ "2H", "h2", "oh2", "h2" ], [ "Q1", "q1", "oppQ1", "q1" ], [ "Q2", "q2", "oppQ2", "q2" ], [ "Q3", "q3", "oppQ3", "q3" ], [ "Q4", "q4", "oppQ4", "q4" ] ].forEach(mk => {
venueDefs.push([ pre[0], pre[1], pre[2], mk[0], mk[1], mk[2], mk[3] ]);
});
});
venueDefs.forEach(d => {
const sEl = document.getElementById(d[0] + d[3] + "Scored" + d[2]);
const aEl = document.getElementById(d[0] + d[3] + "Allowed" + d[2]);
if (!sEl && !aEl) return;
const ctx = root[d[1]] && root[d[1]].overall ? root[d[1]].overall : null;
const all = bbPickFirstNonEmptyArray(ctx && ctx.overallGameRows5, ctx && ctx.gameRows5, ctx && ctx.overallGameRows);
const turned = !!(root.fixtureMeta && root.fixtureMeta.homeAwayReversedWarning), wantHome = turned ? d[1] !== "A" : d[1] === "A";
[ sEl, aEl ].forEach(el => {
const word = wantHome ? "Home" : "Away", lab = el && document.querySelector('label[for="' + el.id + '"]');
if (lab && lab.firstChild && lab.firstChild.nodeType === 3) lab.firstChild.textContent = lab.firstChild.textContent.replace(/^(?:Home|Away)\b/, word);
if (el) el.setAttribute("aria-label", String(el.getAttribute("aria-label") || "").replace(/^(?:Home|Away)\b/, word));
});
/* Design: these boxes hold games of this season only, like the last ten: an old meeting or an earlier season never fills them up. */
/* LOCKED NOTE #34: chosen by the owner, see LOCKED-NOTES.md. */
const _seasonOf = (bbL10State(d[1]) || {}).seasonId || "";
const role = wantHome ? "home" : "away";
const market = String(d[3] || "").toLowerCase();
const venueProp = market === "ft" ? role + "GameRows5" : market === "1h" ? role + "H1GameRows5" : market === "2h" ? role + "H2GameRows5" : role + market.toUpperCase() + "GameRows5";
const rows = bbPickFirstNonEmptyArray(ctx && ctx[venueProp], ctx && ctx[role + "GameRows5"], all.filter(r => r && r.isHome === wantHome)).filter(r => r && bbStrictFinite(r[d[4]]) && bbStrictFinite(r[d[5]]) && r.isHome === wantHome && (!_seasonOf || !r.seasonId || String(r.seasonId) === String(_seasonOf))).slice(0, 10);
const sv = rows.map(r => Number(r[d[4]]));
const av = rows.map(r => Number(r[d[5]]));
if (sEl) sEl.value = sv.length ? sv.join(",") : "";
if (aEl) aEl.value = av.length ? av.join(",") : "";
});
}
bbShowGamesUsed();
} catch (_eHvr) {}
}
