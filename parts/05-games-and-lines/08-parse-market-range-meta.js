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
function parseMarketRangeMeta(val) {
if (val === null || val === undefined || !String(val).trim()) return null;
const raw = String(val).trim();
const normalizedRaw = normalizeDashes(raw).replace(/(?<!\d),(\d{1,2})(?!\d)/g, ".$1").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");
const normalizeLine = num => Number(num);
const rangeMatch = normalizedRaw.match(/^([+-]?(?:\d{1,4}(?:\.\d+)?|\.\d+))\s*-\s*([+-]?(?:\d{1,4}(?:\.\d+)?|\.\d+))$/);
if (rangeMatch) {
const a = Number(rangeMatch[1]);
const b = Number(rangeMatch[2]);
if (!Number.isFinite(a) || !Number.isFinite(b) || a <= 0 || b <= 0) {
return {
raw: raw,
normalizedRaw: normalizedRaw,
low: null,
high: null,
mid: null,
width: null,
isRange: true,
invalid: true,
invalidReason: "Market range endpoints must be greater than zero"
};
}
const reversed = b < a;
const lowRaw = Math.min(a, b);
const highRaw = Math.max(a, b);
const width = highRaw - lowRaw;
const midRaw = (lowRaw + highRaw) / 2;
return {
raw: raw,
normalizedRaw: normalizedRaw,
low: lowRaw,
high: highRaw,
mid: normalizeLine(midRaw),
width: Number(width.toFixed(10)),
rawLow: lowRaw,
rawHigh: highRaw,
isRange: true,
invalid: false,
reversed: reversed
};
}
const singleMatch = normalizedRaw.match(/^([+-]?(?:\d{1,4}(?:\.\d+)?|\.\d+))$/);
if (singleMatch) {
const x = Number(singleMatch[1]);
if (!Number.isFinite(x) || x <= 0) return {
raw: raw,
normalizedRaw: normalizedRaw,
low: null,
high: null,
mid: null,
width: null,
isRange: false,
invalid: true,
invalidReason: "Market line must be greater than zero"
};
const line = bbHalfLine(normalizeLine(x));
return {
raw: raw,
normalizedRaw: normalizedRaw,
low: line,
high: line,
mid: line,
width: 0,
rawLow: x,
rawHigh: x,
isRange: false,
invalid: false
};
}
const looksRangeLike = /[-–—]/.test(raw);
return {
raw: raw,
normalizedRaw: normalizedRaw,
low: null,
high: null,
mid: null,
width: null,
isRange: false,
invalid: true,
invalidReason: looksRangeLike ? "Malformed market range: both endpoints must be numeric" : "Malformed market line: expected a numeric line or numeric range"
};
}
