/* PART of index.html. Inside bbDurableInstall, piece 1 of 6. */
function tellTabs(keys) {
try {
var n = { keys: keys.filter(function(k) { return hasOwn.call(overflow, k); }), gone: keys.filter(function(k) { return currentVal(k) == null; }) };
if (chan && n.keys.length + n.gone.length) chan.postMessage(n);
} catch (_e) {}
}
function markLarge() {
try {
var ks = Object.keys(overflow);
(parse(origGet.call(ls, LARGE_KEY)) || []).forEach(function(k) {
if (!settled[k] && ks.indexOf(k) < 0) ks.push(k);
});
if (ks.length) origSet.call(ls, LARGE_KEY, JSON.stringify(ks)); else if (origGet.call(ls, LARGE_KEY) != null) origRem.call(ls, LARGE_KEY);
return true;
} catch (_e) {
return false;
}
}
