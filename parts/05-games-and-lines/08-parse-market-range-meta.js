/* PART of index.html. */
function openSection(id) {
const el = document.getElementById(id);
if (!el || el.classList.contains("locked")) return;
el.classList.remove("collapsed");
}
function closeSection(id) {
const el = document.getElementById(id);
if (el) el.classList.add("collapsed");
}
function lockSection(id) {
const el = document.getElementById(id);
if (!el) return;
el.classList.add("locked");
if (id !== "marketSection") el.classList.add("collapsed");
}
function unlockSection(id) {
const el = document.getElementById(id);
if (el) el.classList.remove("locked");
}
function accordionOpen(id, keepMarketOpen = false) {
[ "leagueSection", "espnSection", "marketSection", "teamASection", "teamBSection", "h2hSection" ].forEach(sectionId => {
if (sectionId !== id && !(keepMarketOpen && sectionId === "marketSection")) {
closeSection(sectionId);
}
});
openSection(id);
}
function lockFrom(startId) {
const order = [ "espnSection", "marketSection", "teamASection", "teamBSection", "h2hSection" ];
let locking = false;
order.forEach(id => {
if (id === startId) locking = true;
if (locking) lockSection(id);
});
}
function parseMarketLine(val) {
const meta = parseMarketRangeMeta(val);
if (!meta || meta.invalid) return null; /* a range counts with its middle, to the half */
if (!Number.isFinite(meta.mid) || meta.mid <= 0) return null;
return meta.isRange ? Math.round(meta.mid * 2) / 2 : meta.mid;
}
function applySmartLineToPick(pickRow, rawInput, league, rangeState = null) {
if (!pickRow) return pickRow;
if (rangeState && rangeState.marketKey !== String(pickRow.marketKey || "")) rangeState = null;
if (/handicap|hcp/.test(String(pickRow.marketKey || ""))) rawInput = null;
const meta = rangeState && rangeState.marketKey === String(pickRow.marketKey || "") ? rangeState.rangeMeta || null : typeof parseMarketRangeMeta === "function" ? parseMarketRangeMeta(rawInput) : null;
let next = {
...pickRow,
decisionLine: pickRow.line,
trackerLine: pickRow.line,
displayLineUsed: pickRow.line,
displayEdge: pickRow.edge,
displayPick: pickRow.pick,
bufferedPickText: pickRow.pick,
smartLineMeta: meta
};
if (rangeState) {
Object.assign(next, {
rangeInput: rangeState.rangeInput ?? null,
rangeLow: rangeState.rangeLow ?? null,
rangeHigh: rangeState.rangeHigh ?? null,
rangeMidpoint: rangeState.rangeMidpoint ?? null,
rangeWidth: rangeState.rangeWidth ?? null,
marketInputInvalid: !!rangeState.marketInputInvalid,
marketInputInvalidReason: rangeState.marketInputInvalidReason ?? null,

});
if (rangeState.marketInputInvalid) {
next.pick = "NO PLAY";
next.displayPick = "NO PLAY";
next.bufferedPickText = "NO PLAY";
next.confidence = null;
next.isLock = false;
next.lockRestricted = true;
next.noPlayReason = rangeState.marketInputInvalidReason || next.noPlayReason || null;
next.note = null;
}
}
return next;
}
