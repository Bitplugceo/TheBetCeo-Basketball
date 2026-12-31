/* PART of index.html. Inside installBBOmega, piece 4 of 19. */
const qid = "qx:" + id;
if (!store.games[qid]) store.games[qid] = {
t: g.t,
ut: factLeague(g.utn || g.league || g.ut || "?"),
h: h,
a: a,
hr: regulation.hr,
ar: regulation.ar,
fh: regulation.hr,
fa: regulation.ar,
hp: regulation.hp,
ap: regulation.ap,
rv: true,
official: [ Number(g.fh != null ? g.fh : g.hr), Number(g.fa != null ? g.fa : g.ar) ],
hpAll: (g.hp || []).slice(),
apAll: (g.ap || []).slice(),
ot: false,
fr: !!g.fr,
rp: regulation.rp,
competitionId: g.competitionId == null ? null : String(g.competitionId),
competitionName: g.competitionName || null,
seasonId: g.seasonId != null ? String(g.seasonId) : g.se != null ? String(g.se) : null,
src: g.src || "quarter-store"
};
if (g.teams) Object.keys(g.teams).forEach(tid => {
if (!store.teams[tid]) store.teams[tid] = g.teams[tid];
});
});
Object.keys(store.games || {}).forEach(id => {
const rawGame = store.games[id];
const regulation = typeof bbQxRegOnlyRecord === "function" ? bbQxRegOnlyRecord(rawGame, rawGame && (rawGame.utn || rawGame.league || rawGame.ut)) : null;
if (!regulation) {
delete store.games[id];
return;
}
store.games[id] = Object.assign({}, rawGame, {
official: rawGame.official || [ Number(rawGame.fh != null ? rawGame.fh : rawGame.hr), Number(rawGame.fa != null ? rawGame.fa : rawGame.ar) ],
hpAll: rawGame.hpAll || (rawGame.hp || []).slice(),
apAll: rawGame.apAll || (rawGame.ap || []).slice(),
hr: regulation.hr,
ar: regulation.ar,
fh: regulation.hr,
fa: regulation.ar,
hp: regulation.hp,
ap: regulation.ap,
rp: regulation.rp,
rv: true,
ot: false
});
});
const recovery = store.factDiagnostics || {};
try {
const cp = window.__bbOmegaHistoricalRecoveryState || null;
if (cp) Object.assign(recovery, cp);
} catch (_e) {}
store.factDiagnostics = recovery;
{
const __fb = FB = buildFacts(store, key);
try {
__fb.checkedAt = Date.now();
} catch (_e) {}
return __fb;
}
}
