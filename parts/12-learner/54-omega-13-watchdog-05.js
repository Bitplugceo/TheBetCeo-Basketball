/* PART of index.html. Inside installBBOmega, piece 13 of 19. */
const o = m.features && m.features.omega;
if (!o) return;
if (o.trap && o.trap.wouldVeto && String(m.decision) === "PLAY" && /^(WIN|LOSS)$/i.test(m.result)) {
fwdVeto[0]++;
if (/^WIN$/i.test(m.result)) fwdVeto[1]++;
}
if (o.blend && fin(o.blend.memMean) && fin(m.actualValue) && fin(m.baseProjection)) {
mAbsE.push(Math.abs(Number(m.actualValue) - Number(m.baseProjection)));
mAbsM.push(Math.abs(Number(m.actualValue) - Number(o.blend.memMean)));
}
});
S.forward = {
vetoN: fwdVeto[0],
vetoWins: fwdVeto[1],
memN: mAbsE.length,
engineMae: mAbsE.length ? +mean(mAbsE).toFixed(2) : null,
memoryMae: mAbsM.length ? +mean(mAbsM).toFixed(2) : null
};
S.findings = F;
save();
return F;
}
