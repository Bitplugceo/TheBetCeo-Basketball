/* PART of index.html. */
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
