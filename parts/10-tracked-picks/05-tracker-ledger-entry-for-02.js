/* PART of index.html. */
function bbTrackerRecord(items) {
const base = {
settled: 0,
wins: 0,
losses: 0,
pushes: 0,
voids: 0,
winPct: NaN,
netWins: 0
};
(Array.isArray(items) ? items : []).forEach(pick => {
const s = bbTrackerPickOutcome(pick);
if (!s && TableView.isVoid(pick)) { base.voids++; return; }
if (!s) return;
/* Design: a bet that was given back is no result; it is counted apart, as in every engine */
if (TableView.isVoid(pick)) { base.voids++; return; }
base.settled++;
if (s === "win") base.wins++; else if (s === "loss") base.losses++; else base.pushes++;
});
const decisive = base.wins + base.losses;
base.winPct = decisive > 0 ? base.wins / decisive * 100 : NaN;
base.netWins = Number((base.wins - base.losses).toFixed(2));
return base;
}
function bbTrackerHash53(str) {
let h1 = 3735928559, h2 = 1103547991;
const t = String(str == null ? "" : str);
for (let i = 0; i < t.length; i++) {
const ch = t.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761);
h2 = Math.imul(h2 ^ ch, 1597334677);
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/* the same number as bbTrackerHash53, worked out in short pieces */
async function bbTrackerHash53Soon(str) {
if (!window.bbBreath) return bbTrackerHash53(str);
let h1 = 3735928559, h2 = 1103547991;
const t = String(str == null ? "" : str);
for (let from = 0; from < t.length; from += 2e5) {
if (window.bbBreath.due()) await window.bbBreath();
for (let i = from, end = Math.min(t.length, from + 2e5); i < end; i++) {
const ch = t.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761);
h2 = Math.imul(h2 ^ ch, 1597334677);
}
}
h1 = Math.imul(h1 ^ h1 >>> 16, 2246822507) ^ Math.imul(h2 ^ h2 >>> 13, 3266489909);
h2 = Math.imul(h2 ^ h2 >>> 16, 2246822507) ^ Math.imul(h1 ^ h1 >>> 13, 3266489909);
return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
/* the picks as text, without the counter of the joins and the time; the same text as JSON.stringify gives, written in short pieces */
async function bbTrackerText(state) {
const parts = Object.keys(state).filter(k => k !== "vId" && k !== "updatedAt").map(k => {
const v = state[k];
return (k === "activePicks" || k === "archivedPicks") && Array.isArray(v) ? { k: k, list: v.slice() } : { k: k, text: JSON.stringify(v) };
});
for (const part of parts) {
if (!part.list) continue;
const out = [];
for (const p of part.list) {
if (window.bbBreath && window.bbBreath.due()) await window.bbBreath();
out.push(JSON.stringify(p) ?? "null");
}
part.text = "[" + out.join(",") + "]";
}
return "{" + parts.filter(x => x.text !== undefined).map(x => JSON.stringify(x.k) + ":" + x.text).join(",") + "}";
}
function bbStableStringify(v) {
if (v === null || v === undefined) return "null";
if (typeof v !== "object") return JSON.stringify(v);
if (Array.isArray(v)) return "[" + v.map(bbStableStringify).join(",") + "]";
return "{" + Object.keys(v).sort().map(function(k) {
return JSON.stringify(k) + ":" + bbStableStringify(v[k]);
}).join(",") + "}";
}
function bbTrackerLedgerEmpty(baseline) {
return {
v: 1,
since: (new Date).toISOString(),
baseline: baseline === "fresh" ? "fresh" : "legacy_unmeasured",
entries: {}
};
}
