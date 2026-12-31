/* PART of index.html. Inside installBBOmega, piece 5 of 19. */
function resolveTeam(name, competitionId) {
const F = loadFacts();
const n = norm(name);
if (!n || !competitionId) return null;
const validIds = ids => Array.from(new Set(ids || [])).filter(id => mostGames(F, [ id ], competitionId));
if (S.alias[n] && F.byTeam.has(S.alias[n]) && validIds([ S.alias[n] ]).length) return S.alias[n];
const ex = F.nameToId.get(n);
if (ex && ex.length) {
const matches = validIds(ex);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
F.rtCache = F.rtCache || new Map;
const cacheKey = n + "|COMP:" + String(competitionId);
if (F.rtCache.has(cacheKey)) {
const hit = F.rtCache.get(cacheKey);
if (hit && validIds([ hit ]).length) return hit;
if (!hit) {
S.unresolved[n] = (S.unresolved[n] || 0) + 1;
return null;
}
}
const found = (() => {
const CI = canonIndex(F), toks = canonToks(n);
if (!toks.length) return null;
const key = toks.join(" ").replace(/ /g, "");
const eq = CI.exact.get(key);
if (eq && eq.length) {
const matches = validIds(eq);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
const tset = new Set(toks), cands = [];
CI.list.forEach(c => {
if (otherClub(tset, c.toks)) return;
const small = tset.size <= c.toks.size ? tset : c.toks, big = tset.size <= c.toks.size ? c.toks : tset;
let all = true;
small.forEach(x => {
if (!big.has(x)) all = false;
});
if (!all) return;
const lone = small.size === 1 ? Array.from(small)[0] : "";
if (small.size === 1 && lone.length < 4) return;
if (small.size >= 2 || (F.byTeam.get(mostGames(F, c.ids, competitionId)) || []).filter(i => String(F.games[i] && F.games[i].competitionId || "") === String(competitionId)).length >= 3) cands.push(c);
});
if (cands.length === 1) {
const matches = validIds(cands[0].ids);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
if (cands.length > 1) {
const ids = [];
cands.forEach(c => c.ids.forEach(id => ids.push(id)));
const withGames = validIds(ids);
const uniq = Array.from(new Set(withGames));
if (uniq.length === 1) return uniq[0];
}
let best = null, bs = 0, second = 0;
CI.list.forEach(c => {
if (otherClub(tset, c.toks)) return;
let inter = 0;
tset.forEach(x => {
if (c.toks.has(x)) inter++;
});
const jac = inter / (tset.size + c.toks.size - inter);
if (jac > bs) {
second = bs;
bs = jac;
best = c.ids;
} else if (jac > second) second = jac;
});
if (best && bs >= .5 && bs - second >= .15) {
const matches = validIds(best);
return matches.length === 1 ? matches[0] : mostGames(F, matches, competitionId);
}
return null;
})();
F.rtCache.set(cacheKey, found || null);
if (found) {
S.alias[n] = found;
delete S.unresolved[n];
return found;
}
S.unresolved[n] = (S.unresolved[n] || 0) + 1;
return null;
}
