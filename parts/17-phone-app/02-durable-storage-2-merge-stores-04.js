/* PART of index.html. Inside bbDurableInstall, piece 2 of 6. */
function setBig(k, str) {
if (!BIG[k]) return false;
str = String(str);
bigMem[k] = str;
qxInv(k);
try {
if (k === "BB_TEAM_RESULTS_V1") {
if (!st.bigGames && str.length > 50) st.bigGames = 1;
} else if (k === "BB_QX_STORE_V1") {
if (!st.bigQuarterGames && str.length > 50) st.bigQuarterGames = 1;
}
if (!bigCountT[k]) bigCountT[k] = setTimeout(function() {
bigCountT[k] = null;
try {
var s2 = bigMem[k];
var p2 = s2 ? parse(s2) : null, n2 = p2 && p2.games ? Object.keys(p2.games).length : 0;
if (k === "BB_TEAM_RESULTS_V1") st.bigGames = n2; else if (k === "BB_QX_STORE_V1") st.bigQuarterGames = n2;
} catch (_e2) {}
}, 2e4);
} catch (_e) {}
if (!st.hydrated) {
bigPending[k] = str;
} else {
scheduleBigWrites(k);
}
return true;
}
