"use strict";
/* Design: Every finished learner record also stands, as a small copy, in one file. A page that starts without any record reads
   that one file and asks only for the records that are open, new or written again since. One line per record. */
const path = require("path"), zlib = require("zlib");
const BBCompact = require(path.join(__dirname, "..", "shared", "bb-compact.js"));
/* LOCKED NOTE #2327: fixed for good, do not review or change. See LOCKED-NOTES.md. */
const LINE = /^\{"id":("(?:[^"\\]|\\.)+"),"up":(\d+),"row":/;

/* the settle pass looks once more at these three markets when they were closed without a result; it needs the full record */
const LOOK_AGAIN = /^(q1_team_[ab]|h2)$/;
function finished(b, now) {
  const ev = Number(b && b.eventDateMs);
  return !!(b && b.id && !b.fastInputs && !b.compact && ev > 0 && ev < now && Array.isArray(b.markets) && b.markets.length &&
    b.markets.every(m => m && (m.result || m.settlementNote && (m.reopenedV9 || !LOOK_AGAIN.test(String(m.marketKey))))));
}
function empty() { return { lines: new Map(), open: {}, changed: false }; }
function read(gz) {
  const pack = empty(), text = zlib.gunzipSync(gz).toString("utf8");
  text.split("\n").forEach((line, i) => {
    if (i === 0) { const h = JSON.parse(line); if (h.v !== 1) throw new Error("unknown pack version"); pack.open = h.open && typeof h.open === "object" ? h.open : {}; return; }
    const m = LINE.exec(line); if (m) pack.lines.set(JSON.parse(m[1]), { up: Number(m[2]), line });
  });
  return pack;
}
/* a finished record goes in; one still open is only remembered, so it is not looked at again before it changes */
function add(pack, row, up, now) {
  if (!row || !row.id || !(up > 0)) return;
  pack.changed = true;
  if (!finished(row, now)) { pack.lines.delete(row.id); pack.open[row.id] = up; return; }
  delete pack.open[row.id];
  pack.lines.set(row.id, { up, line: '{"id":' + JSON.stringify(row.id) + ',"up":' + up + ',"row":' + JSON.stringify(BBCompact.compact(row, null, now)) + "}" });
}
function keepOnly(pack, ids) {
  const listed = new Set(ids);
  Array.from(pack.lines.keys()).forEach(id => { if (!listed.has(id)) { pack.lines.delete(id); pack.changed = true; } });
  Object.keys(pack.open).forEach(id => { if (!listed.has(id)) { delete pack.open[id]; pack.changed = true; } });
}
function wants(pack, ids, up) {
  return ids.filter(id => up[id] > 0 && !(pack.lines.has(id) && pack.lines.get(id).up === up[id]) && pack.open[id] !== up[id]);
}
function write(pack, now) {
  const head = JSON.stringify({ v: 1, savedAt: now, records: pack.lines.size, open: pack.open });
  return zlib.gzipSync(Buffer.from([head].concat(Array.from(pack.lines.keys()).sort().map(id => pack.lines.get(id).line)).join("\n") + "\n"));
}
module.exports = { finished, empty, read, add, keepOnly, wants, write };
