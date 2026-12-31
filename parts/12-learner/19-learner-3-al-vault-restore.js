/* PART of index.html. Inside installBBAutonomousLearner, piece 3 of 26. */
const BB_AL_VAULT_TOMBSTONE_KEY = "BB_AL_VAULT_TOMBSTONES_V1";
const BB_AL_VAULT_PUSHED_KEY = "BB_AL_VAULT_PUSHED_IDS_V1";
const BB_AL_VAULT_MERGE_CHECKS_KEY = "BB_AL_VAULT_MERGE_CHECKS_V1";
const BB_AL_VAULT_PULL_CHUNK = 40;
const BB_AL_VAULT_PULL_MAX_CHUNKS = 150;
const BB_AL_VAULT_MERGE_MAX_CHUNKS = 30;
const BB_AL_VAULT_TOMBSTONE_CAP = 500;
const BB_AL_VAULT_ID_SET_CAP = 6000;
const BB_AL_VAULT_MERGE_COOLDOWN_MS = 36e5;
const BB_AL_VAULT_KEEP = 5000;
const BB_AL_VAULT_FILE_FROM = 400;
/* Design: The list comes in parts, with the time each record was written; a device keeps the newest 5,000 records. */
async function bbALVaultList() {
const out = { ids: [], up: {}, tombs: [], truncated: false };
let cursor = "", pages = 5;
for (let i = 0; i < 80; i++) {
let part;
try {
part = await bbALVaultFetch("batches?list=part&meta=1&pages=" + pages + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
} catch (e) {
if (pages === 1) throw e;
pages = 1;
continue;
}
(part && Array.isArray(part.ids) ? part.ids : []).forEach(id => out.ids.push(String(id)));
Object.assign(out.up, part && part.up || {});
if (part && Array.isArray(part.tombs)) out.tombs = part.tombs.map(String);
if (!part || !part.next) break;
cursor = String(part.next);
if (i === 79) out.truncated = true;
}
if (out.ids.length > BB_AL_VAULT_KEEP) {
out.truncated = true;
const keep = new Set(out.ids.slice().sort((a, b) => (out.up[b] || 0) - (out.up[a] || 0) || (a < b ? -1 : 1)).slice(0, BB_AL_VAULT_KEEP));
out.ids = out.ids.filter(id => keep.has(id));
}
return out;
}
/* Design: A device that has almost nothing yet reads all finished records from one file, line by line, instead of a hundred
   pages. A line counts only when the record was not written again since. */
async function bbALVaultFile(wanted, up, take) {
if (typeof DecompressionStream !== "function" || typeof TextDecoderStream !== "function") return 0;
const ctl = new AbortController, inTime = p => { const t = setTimeout(() => ctl.abort(), 3e4); return p.finally(() => clearTimeout(t)); };
const res = await inTime(fetch(bbALVaultUrl("").replace(/\/learn-sync\/v1\/$/, "/evidence/v1/pack"), { headers: { "X-Engine-User": bbALVaultUser() }, signal: ctl.signal }));
if (!res.ok || !res.body) return 0;
const reader = res.body.pipeThrough(new DecompressionStream("gzip")).pipeThrough(new TextDecoderStream()).getReader();
let rest = "", n = 0, rested = 0;
for (;;) {
const got = await inTime(reader.read());
const lines = (rest + (got.value || "")).split("\n");
rest = got.done ? "" : lines.pop();
for (const line of lines) {
const m = /^\{"id":"([^"\\]+)","up":(\d+),"row":/.exec(line);
if (!m || !wanted.has(m[1]) || Number(m[2]) !== up[m[1]]) continue;
take(JSON.parse(line).row);
n++;
}
if (got.done) return n;
if (n - rested >= 40) { rested = n; await bbALWaitIdle(); }
}
}
let bbALVaultRestoreBusy = false;
function bbALVaultIdSetLoad(key, cap) {
let out = [];
try {
const raw = JSON.parse(localStorage.getItem(key) || "[]");
if (Array.isArray(raw)) out = raw.map(String).filter(Boolean);
} catch (_e) {}
return new Set(out.length > cap ? out.slice(out.length - cap) : out);
}
function bbALVaultIdSetSave(key, set, cap) {
try {
localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-cap)));
} catch (_e) {}
}
const bbALCompactRewrite = [];
function bbALDeviceCopy(row) {
const C = window.BBCompact;
if (!C || window.__bbShadowRun === true || !row) return row;
try {
if (row.compact) return bbALSealCompact(row);
return C.ready(row) ? C.compact(row, row.originalPredictionIntegrity === "VERIFIED" ? s => bbALHash(bbALCanonicalJson(s)) : null) : row;
} catch (_e) {
return row;
}
}
function bbALSealCompact(row) {
const s = row && row.originalPredictionSnapshot;
if (s && !s.snapshotHash && s.fullHash && row.originalPredictionIntegrity === "VERIFIED") s.snapshotHash = bbALHash(bbALCanonicalJson(s));
return row;
}
function bbALBusyForUser() {
return window.__engineRunInProgress === true || window.__bbAutoParlayRunning === true || (Number(window.__bbFetchBusy) || 0) > 0;
}
async function bbALWaitIdle() {
for (let i = 0; i < 240 && bbALBusyForUser(); i++) await new Promise(r => setTimeout(r, 1000));
await new Promise(r => setTimeout(r, 60));
}
