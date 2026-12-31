/* PART of index.html. */
/* LOCKED INPUT bbSportyParseHandicapSpecifier: owner order, do not change. */
function bbSportyParseHandicapSpecifier(specifier) {
const raw = String(specifier == null ? "" : specifier);
if (!raw.trim()) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "missing_specifier"
};
const parts = raw.split(/[|&;,\s]+/).filter(Boolean);
const aliases = new Set([ "hcp", "handicap", "spread" ]);
const found = [];
let malformed = false;
for (const part of parts) {
const eq = part.indexOf("=");
if (eq < 0) {
const bare = part.toLowerCase();
if (aliases.has(bare)) malformed = true;
continue;
}
const key = part.slice(0, eq).trim().toLowerCase();
if (!aliases.has(key)) continue;
const valueText = part.slice(eq + 1).trim();
if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(valueText)) {
malformed = true;
continue;
}
const line = Number(valueText);
if (!Number.isFinite(line) || Math.abs(line) > 50) {
malformed = true;
continue;
}
found.push({
key: key,
line: line
});
}
if (malformed) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "malformed_or_out_of_range_handicap_value"
};
if (!found.length) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "handicap_line_not_in_specifier"
};
const distinct = Array.from(new Set(found.map(x => x.line)));
if (distinct.length !== 1) return {
ok: false,
line: NaN,
key: "",
original: raw,
reason: "conflicting_duplicate_handicap_values"
};
return {
ok: true,
line: distinct[0],
key: found[0].key,
aliases: found.map(x => x.key),
original: raw,
reason: ""
};
}
/* END LOCKED INPUT */
