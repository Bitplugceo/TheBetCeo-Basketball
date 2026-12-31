/* PART of index.html. Inside installBBAutonomousLearner, piece 19 of 26. */
function bbALExport() {
try {
if (window.bbDurable && window.bbDurable.backupNow) {
window.bbDurable.backupNow();
return;
}
} catch (_e) {}
alert("Export is unavailable right now — reload the app and try again.");
}
try {
[ "BB_CLOUD_TOKEN", "BB_CLOUD_URL", "BB_CLOUD_DIRTY", "BB_CLOUD_FULL", "BB_CLOUD_RESTORED", "BB_CLOUD_CFG" ].forEach(k => localStorage.removeItem(k));
sessionStorage.removeItem("BB_CLOUD_TOKEN");
} catch (_tokClear) {}
const bbALTunH = new WeakMap;
function bbALTunHash(arr) {
let h = bbALTunH.get(arr);
if (!h) {
const j = JSON.stringify(arr);
h = bbALHash(j) + "-" + j.length;
bbALTunH.set(arr, h);
}
return h;
}
function bbALInternTunables(b, intern, reg) {
const cs = b && b.configSnapshot;
if (!cs) return;
if (!Array.isArray(cs.tunables) && cs.tunablesHash && reg && reg[cs.tunablesHash]) cs.tunables = reg[cs.tunablesHash];
if (!Array.isArray(cs.tunables) || !cs.tunables.length) return;
const h = bbALTunHash(cs.tunables);
cs.tunablesHash = h;
const prev = intern.get(h);
if (prev) cs.tunables = prev; else intern.set(h, cs.tunables);
}
async function bbALStreamBatches(file, onHead, onBatch, CH) {
const dec = new TextDecoder("utf-8"), size = file.size;
CH = CH || 4 * 1048576;
let pos = 0, pre = "", phase = 0, depth = 0, inStr = false, esc = false, partial = "", done = false, tail = "";
while (pos < size && !done) {
const buf = await file.slice(pos, Math.min(size, pos + CH)).arrayBuffer();
pos += buf.byteLength;
let t = dec.decode(buf, {
stream: pos < size
});
if (phase === 0) {
pre += t;
const m = /"batches"\s*:\s*\[/.exec(pre);
if (!m) {
if (pre.length > 8e7) throw new Error("Backup header not found.");
continue;
}
let head = {};
try {
head = JSON.parse(pre.slice(0, m.index).replace(/,\s*$/, "") + "}");
} catch (_e) {}
onHead(head);
t = pre.slice(m.index + m[0].length);
pre = "";
phase = 1;
}
