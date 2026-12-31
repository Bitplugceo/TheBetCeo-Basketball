/* PART of index.html. Inside installBBOmega, piece 14 of 19. */
function blendDelta(p, league, meta, projCur, sample) {
const mk = String(p && p.marketKey || "").toLowerCase();
if (!SUP.has(mk)) return null;
const line = num(p.displayLineUsed != null && p.displayLineUsed !== "" ? p.displayLineUsed : p.line);
if (line == null || !fin(projCur)) return null;
const _cm = histCompetition({
fixtureMeta: meta || {}
}).id;
const mem = memPredict({
mk: mk,
teamA: sample.teamAName,
teamB: sample.teamBName,
roleA: sample.roleA,
t: metaTime(meta),
competitionId: _cm
}, S.cfg.k, S.cfg.half);
if (!mem) return {
delta: 0,
note: "no memory opinion (teams not in fact base)"
};
const armed = false , wmEff = S.cfg.wm * mem.ev / (mem.ev + S.cfg.evK);
const delta = armed ? clamp(wmEff * (mem.mean - Number(projCur)), -1.2 * mem.sd, 1.2 * mem.sd) : 0;
return {
delta: +delta.toFixed(3),
memMean: +mem.mean.toFixed(2),
memSd: +mem.sd.toFixed(2),
pOver: +pOverFrom(mem, line).toFixed(3),
ev: +mem.ev.toFixed(1),
nA: mem.nA,
nB: mem.nB,
nPair: mem.nPair,
wmEff: +wmEff.toFixed(3),
armed: armed
};
}
function postGate(picks, league, meta) {
if (!Array.isArray(picks)) return;
const W = liveWalk(), armed = false ;
picks.forEach(p => {
try {
if (!p || !p.marketKey) return;
const mk = String(p.marketKey).toLowerCase();
if (!SUP.has(mk)) return;
const txt = String(p.pick || "").toUpperCase();
const side = txt.startsWith("OVER") ? "OVER" : txt.startsWith("UNDER") ? "UNDER" : "";
if (!side) return;
const smp = BR().buildSample ? BR().buildSample(p, league, meta || null) : {
teamAName: p.teamAName,
teamBName: p.teamBName
};
const r = {
teamA: smp.teamAName,
teamB: smp.teamBName,
league: league,
competitionId: histCompetition({
fixtureMeta: meta || {}
}).id,
mk: mk
}, tp = W.best(r, side);
const wouldTrap = S.cfg.trapP > 0 && tp && tp.n >= 4 && tp.post >= S.cfg.trapP;
const why = wouldTrap ? "segment " + tp.key.replace(/\|/g, " · ") + " has lost " + (tp.n - tp.w) + " of " + tp.n + " (" + Math.round(tp.post * 100) + "% posterior loss probability)" : "";
p.omega = Object.assign({}, p.omega || {}, {
trap: {
post: tp ? +tp.post.toFixed(3) : null,
key: tp ? tp.key : null,
n: tp ? tp.n : 0,
teamColdForm: "NOT_COMPUTED_FROM_MARKET_OUTCOMES",
wouldVeto: !!why,
armed: armed
}
});
if (armed && why) {
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "OMEGA trap — " + why); else {
p.pick = p.displayPick = p.bufferedPickText = "NO PLAY";
p.isLock = false;
p.lockRestricted = true;
p.noPlayReason = "OMEGA trap — " + why;
}
bbSetFinalConfidenceGrade(p, null);
p.noPlay = true;
p.omegaVeto = why;
}
} catch (_e) {}
});
}
