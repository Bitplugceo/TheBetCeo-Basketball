/* PART of index.html. Inside installBBOmega, piece 5 of 19. */
function canonIndex(F) {
if (F.canonIdx) return F.canonIdx;
const exact = new Map, list = [];
F.nameToId.forEach((ids, nm) => {
const toks = canonToks(nm);
if (!toks.length) return;
const key = toks.join(" ").replace(/ /g, "");
if (!exact.has(key)) exact.set(key, []);
ids.forEach(id => exact.get(key).push(id));
list.push({
toks: new Set(toks),
key: key,
ids: ids
});
});
return F.canonIdx = {
exact: exact,
list: list
};
}
const mostGames = (F, ids, competitionId) => {
let best = null, bc = -1;
ids.forEach(id => {
const indexes = F.byTeam.get(id) || [];
const c = competitionId ? indexes.filter(i => String(F.games[i] && F.games[i].competitionId || "") === String(competitionId)).length : indexes.length;
if (c > bc) {
bc = c;
best = id;
}
});
return bc > 0 ? best : null;
};
window.bbOmegaRefreshFacts = function(opts) {
if (window.__bbAutoParlayRunning === true || typeof window.bbBgOk === "function" && !window.bbBgOk()) return {
deferred: true,
reason: "foreground prediction or interaction"
};
if (opts === true || opts && opts.force === true) {
FB = null;
S.unresolved = {};
}
const F = FB;
return F ? {
deferred: false,
cached: true,
games: F.games.length,
teams: F.byTeam.size,
sources: F.sourceCounts,
diagnostics: F.diagnostics
} : {
deferred: true,
cached: false,
reason: "facts will rebuild lazily on next consumer"
};
};
