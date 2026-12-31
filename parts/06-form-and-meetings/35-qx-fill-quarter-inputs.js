/* PART of index.html. */
var BB_QX_INPUT_TEAMS = [ "a", "b" ];
window.__bbQxManual = window.__bbQxManual || {
A: false,
B: false
};
function bbQxAllInputIds() {
const ids = [];
BB_QX_INPUT_TEAMS.forEach(prefix => {
for (let q = 1; q <= 4; q++) [ "Scored", "Allowed" ].forEach(metric => ids.push(prefix + "Q" + q + metric));
});
return ids;
}
function bbQxEveryInputId(prefix) {
const ids = [];
for (let q = 1; q <= 4; q++) [ "Scored", "Allowed" ].forEach(metric => ids.push(prefix + "Q" + q + metric));
return ids;
}
function bbQxClearQuarterInputs(side) {
var p = side === "A" ? "a" : "b";
bbQxEveryInputId(p).forEach(function(id) {
var el = document.getElementById(id);
if (el) {
el.value = "";
el.style.borderColor = "";
}
});
window.__bbQxManual[side] = false;
try {
if (window.__bbQxDirect) window.__bbQxDirect[side] = null;
} catch (_dc) {}
}
function bbQxParseBox(id) {
var el = document.getElementById(id);
var raw = el ? String(el.value || "").trim() : "";
if (!raw) return null;
var parts = raw.split(/[,;\s]+/).filter(Boolean);
if (parts.length > 10) return {
err: "max 10 values (newest first)"
};
var out = [];
for (var i = 0; i < parts.length; i++) {
if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(parts[i])) return {
err: '"' + parts[i] + '" is not a number'
};
var v = Number(parts[i]);
if (!isFinite(v) || v < 0 || v > 100) return {
err: "value " + parts[i] + " is out of range for one quarter"
};
out.push(v);
}
return out;
}
