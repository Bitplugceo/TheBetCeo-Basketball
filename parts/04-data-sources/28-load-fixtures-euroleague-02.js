/* PART of index.html. */
function _euroNormName(v) {
return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
/* LOCKED INPUT bbEuroNameTokens: owner order, do not change. */
function bbEuroNameTokens(v) {
const stop = new Set([ "KK", "BC", "BK", "FC", "CB", "BASKETBALL", "CLUB", "TEAM", "THE" ]);
return String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase().split(/[^A-Z0-9]+/).filter(x => x && !stop.has(x));
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbEuroAliasMatch: owner order, do not change. */
function bbEuroAliasMatch(a, b) {
const aa = Array.from(new Set(bbEuroNameTokens(a))), bb = Array.from(new Set(bbEuroNameTokens(b)));
if (!aa.length || !bb.length) return false;
if (aa.length === bb.length && aa.every(x => bb.includes(x))) return true;
const qualifiers = new Set([ "B", "II", "III", "U16", "U17", "U18", "U19", "U20", "U21", "U22", "U23", "W", "WOMEN", "WOMENS", "WOMEN'S", "YOUTH", "RESERVES", "JUNIORS" ]);
const unmatchedA = aa.filter(x => !bb.includes(x)), unmatchedB = bb.filter(x => !aa.includes(x));
if (unmatchedA.concat(unmatchedB).some(x => qualifiers.has(x))) return false;
const overlap = aa.filter(x => bb.includes(x) && x.length >= 5);
if (overlap.length < 2) return false;
const smaller = Math.min(aa.length, bb.length);
const union = new Set(aa.concat(bb)).size;
return overlap.length / smaller >= 2 / 3 && overlap.length / union >= .5;
}
/* END LOCKED INPUT */
function _euroSideIdentityNodes(side) {
if (!side || typeof side !== "object") return [];
const out = [], seen = new Set, queue = [ {
node: side,
depth: 0
} ];
const childKeys = [ "club", "team", "teamInfo", "participant", "competitor", "entity", "organization" ];
while (queue.length) {
const current = queue.shift(), node = current.node;
if (!node || typeof node !== "object" || seen.has(node)) continue;
seen.add(node);
out.push(node);
if (current.depth >= 3) continue;
childKeys.forEach(key => {
const child = node[key];
if (child && typeof child === "object" && !seen.has(child)) queue.push({
node: child,
depth: current.depth + 1
});
});
}
return out;
}
function _euroSideNames(side) {
const fields = [ "name", "fullName", "displayName", "abbreviatedName", "shortName", "editorialName", "clubPermanentName", "clubPermanentAlias", "tla", "tvCode", "nickname" ];
const names = [];
_euroSideIdentityNodes(side).forEach(node => {
fields.forEach(field => {
if (node[field]) names.push(node[field]);
});
});
const out = [];
names.filter(Boolean).forEach(raw => {
const text = String(raw).trim();
const norm = _euroNormName(text);
if (text && out.indexOf(text) < 0) out.push(text);
if (norm && out.indexOf(norm) < 0) out.push(norm);
});
return out;
}
function _euroCollectClubEntries(clubs, allGames) {
const map = new Map;
const add = side => {
if (!side || typeof side !== "object") return;
const nodes = _euroSideIdentityNodes(side);
const codeValue = nodes.map(node => node.code || node.teamCode || node.clubCode || node.tlaCode).find(v => v != null && String(v).trim() !== "");
const fallbackId = codeValue == null ? nodes.map(node => node.teamId || node.clubId || node.id).find(v => v != null && String(v).trim() !== "") : null;
const code = String(codeValue != null ? codeValue : fallbackId != null ? fallbackId : "").trim().toUpperCase();
if (!code) return;
if (!map.has(code)) map.set(code, new Set);
const set = map.get(code);
_euroSideNames(side).forEach(n => set.add(n));
nodes.forEach(node => {
[ node.tvCode, node.tla ].forEach(x => {
if (x) set.add(_euroNormName(x));
});
});
};
(clubs || []).forEach(add);
(allGames || []).forEach(g => {
add(g && (g.home || g.local));
add(g && (g.away || g.road));
});
return map;
}
