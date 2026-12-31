/* PART of index.html. Inside bbEdgeLab2Module, piece 3 of 4. */
function toCsv(head, rows) {
return [ head.join(",") ].concat(rows.map(function(r) {
return r.map(csvCell).join(",");
})).join("\n");
}
function stamp() {
var d = new Date;
function z(n) {
return ("0" + n).slice(-2);
}
return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + "-" + z(d.getHours()) + z(d.getMinutes());
}
async function deliver(name, text, mime) {
try {
var file = new File([ text ], name, {
type: mime
});
if (navigator.canShare && navigator.canShare({
files: [ file ]
})) {
await navigator.share({
files: [ file ],
title: name
});
return "Shared";
}
} catch (e) {
if (e && e.name === "AbortError") return "Cancelled";
}
try {
var url = URL.createObjectURL(new Blob([ text ], {
type: mime
})), a = document.createElement("a");
a.href = url;
a.download = name;
document.body.appendChild(a);
a.click();
setTimeout(function() {
a.remove();
URL.revokeObjectURL(url);
}, 4e3);
return "Downloaded";
} catch (e) {}
try {
await navigator.clipboard.writeText(text);
return "Copied to clipboard";
} catch (e) {}
return "Could not save";
}
function exportPicksCsv() {
var head = [ "date", "league", "home", "away", "market", "pick", "line", "grade", "status", "final_score", "closing_line", "clv", "data_quality", "created_at" ];
var rows = pool().map(function(p) {
var d = dqOfPick(p);
return [ p.eventDate || "", p.league || "", p.homeTeam || "", p.awayTeam || "", p.marketName || p.marketKey || "", p.pick || p.displayPick || "", lineOf(p), gradeOf(p), p.resultStatus || "pending", p.finalScore || (p.actualScore != null && p.actualScore !== "" ? p.actualScore : p.actualValue != null ? p.actualValue : ""), p.closingLine, p.clv, d ? d.level : "", p.createdAt || "" ];
});
return deliver("thebetceo-picks-" + stamp() + ".csv", toCsv(head, rows), "text/csv");
}
function exportLedgerCsv() {
var head = [ "league", "market", "grade", "result", "win_probability", "edge", "event_date", "settled_at", "type" ];
var rows = H.ledgerRows(H.alState()).map(function(r) {
return [ r.league, r.market, r.grade, r.result, r.p, r.edge, r.t ? new Date(r.t).toISOString() : "", r.settled ? new Date(r.settled).toISOString() : "", r.shadow ? "auto-paused" : "play" ];
});
return deliver("thebetceo-ledger-" + stamp() + ".csv", toCsv(head, rows), "text/csv");
}
function exportBackup() {
var st = AppState.tracker.state, f = fingerprint();
var body = {
kind: "bb-tracker-backup",
version: 1,
exportedAt: (new Date).toISOString(),
fingerprint: f.code,
counts: f.c,
state: {
activePicks: st.activePicks || [],
archivedPicks: st.archivedPicks || [],
deletedSignatures: st.deletedSignatures || [],
lifetimeLedger: st.lifetimeLedger || null
},
history: typeof bbTrackerHistoryMeta === "function" ? bbTrackerHistoryMeta(st) : null
};
return deliver("thebetceo-backup-" + stamp() + ".json", JSON.stringify(body, function(k, v) {
return k === "diagnostics" ? undefined : v;
}), "application/json");
}
