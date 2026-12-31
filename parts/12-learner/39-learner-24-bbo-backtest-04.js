/* PART of index.html. Inside installBBAutonomousLearner, piece 24 of 26. */
function bboLedgerRead() {
try {
return JSON.parse(localStorage.getItem("bbOverseerLedger") || "[]");
} catch (_e) {
return [];
}
}
function bboLedgerOk(led) {
for (let i = 0; i < led.length; i++) {
if (!led[i] || i && led[i].prev !== led[i - 1].hash || led[i].hash !== bboHash(led[i].prev + JSON.stringify(led[i].ev) + led[i].id)) return false;
}
return true;
}
function bboLedgerCycle() {
if (g_bbAL.mode === "OFF") return;
const rows = bboRows(), bt = bboBacktest(rows), cells = bboCells(rows), fd = bboFdr(cells), led = bboLedgerRead();
const ev = {
rows: rows.length,
cells: cells.length,
fdrPass: fd.pass,
fdrTested: fd.tested,
base: bt.base,
shadow: bt.shadow,
down: bt.down,
up: bt.up,
authority: "SHADOW_ONLY"
};
if (led.length && JSON.stringify(led[led.length - 1].ev) === JSON.stringify(ev)) return;
const prev = led.length ? led[led.length - 1].hash : "GENESIS", ent = {
id: "BBO-" + Date.now().toString(36),
at: bbALNowIso(),
type: "CYCLE",
ev: ev,
prev: prev
};
ent.hash = bboHash(prev + JSON.stringify(ev) + ent.id);
led.push(ent);
try {
localStorage.setItem("bbOverseerLedger", JSON.stringify(led.slice(-300)));
} catch (_e) {}
}
