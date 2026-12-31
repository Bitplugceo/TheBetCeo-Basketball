/* PART of index.html. */
/* LOCKED INPUT bbSportyResetFieldPlaceholders: owner order, do not change. */
function bbSportyResetFieldPlaceholders() {
BB_SPORTY_FIELDS.forEach(function(f) {
var el = document.getElementById(f[1]);
if (el && BB_LINE_FIELD_HINTS[f[1]]) el.placeholder = BB_LINE_FIELD_HINTS[f[1]];
});
}
/* END LOCKED INPUT */
var BB_SPORTY_QX_IDS = {
hq: [],
lq: [],
q1: [],
q1a: [],
q1b: [],
q2: [],
q3: [],
q4: []
};
var BB_SPORTY_KINDS = {
225: "ft",
68: "h1",
__qx_h2: "h2",
227: "a",
228: "b",
69: "h1a",
70: "h1b",
__qx_hq: "hq",
__qx_lq: "lq",
__qx_q1: "q1",
__qx_q1a: "q1a",
__qx_q1b: "q1b",
__qx_q2: "q2",
__qx_q3: "q3",
__qx_q4: "q4"
};
var BB_SPORTY_ALT_IDS = {
225: [ "18" ],
227: [ "19" ],
228: [ "20" ],
68: [ "60018", "1068" ],
69: [ "60019" ],
70: [ "60020" ]
};
/* LOCKED INPUT bbSportyNameIn: owner order, do not change. */
function bbSportyNameIn(d, name) {
var n = String(name || "").toLowerCase().replace(/\s+/g, " ").trim();
if (n.length < 3) return false;
var esc = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
return new RegExp("(^|[^a-z0-9])" + esc + "([^a-z0-9]|$)").test(String(d || "").toLowerCase());
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyQxTeamish: owner order, do not change. */
function bbSportyQxTeamish(m, home, away) {
var d = String(m && (m.desc || m.name) || "").toLowerCase();
return /\bhome\b|\baway\b|\bteam\b/.test(d) || bbSportyNameIn(d, home) || bbSportyNameIn(d, away);
}
/* END LOCKED INPUT */
