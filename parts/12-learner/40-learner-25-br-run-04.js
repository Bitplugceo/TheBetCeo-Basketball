/* PART of index.html. Inside installBBAutonomousLearner, piece 25 of 26. */
const fhi = bbBrWilson(fw, fn, 1.96)[1], coldValid = fn >= 15 && fhi < .5;
bbBr.coldRule = {
n: fn,
w: fw,
rate: fn ? fw / fn : null,
valid: coldValid
};
bbBr.eraStats = Array.from(eras.entries()).map(([k, v]) => ({
k: k,
n: v.n,
rate: v.w / v.n
})).sort((a, b2) => b2.n - a.n).slice(0, 6);
const byVal = new Map;
rows.forEach(({batch: b, market: m}) => {
const w = /^WIN$/i.test(m.result) ? 1 : 0;
(b.configSnapshot && b.configSnapshot.tunables || []).forEach(t => {
const kk = t.key + "|" + JSON.stringify(t.runtime);
let s = byVal.get(kk);
if (!s) byVal.set(kk, s = {
key: t.key,
val: JSON.stringify(t.runtime),
n: 0,
w: 0
});
s.n++;
s.w += w;
});
});
const perKey = new Map;
byVal.forEach(s => {
if (s.n >= 30) {
if (!perKey.has(s.key)) perKey.set(s.key, []);
perKey.get(s.key).push(s);
}
});
bbBr.cfg = [];
perKey.forEach((list, key) => {
if (list.length < 2) return;
list.sort((a, b2) => b2.w / b2.n - a.w / a.n);
const best = list[0], worst = list[list.length - 1], [l1] = bbBrWilson(best.w, best.n, 1.96), [, h2] = bbBrWilson(worst.w, worst.n, 1.96);
bbBr.cfg.push({
key: key,
best: best.val,
bestRate: best.w / best.n,
bestN: best.n,
worst: worst.val,
worstRate: worst.w / worst.n,
worstN: worst.n,
proven: l1 > h2
});
});
bbBr.cfg.sort((a, b2) => b2.bestRate - b2.worstRate - (a.bestRate - a.worstRate));
bbBr.cfg = bbBr.cfg.slice(0, 8);
bbBr.diag = diag.slice(0, 30);
bbBr.diagTotal = diag.length;
bbBr.stats = {
rows: N,
wins: rows.filter(r => /^WIN$/i.test(r.market.result)).length
};
bbBr.sig = N + "|" + bbBr.eras.length;
bbBr.run = {
running: false,
completedAt: Date.now(),
done: N,
total: N
};
bbBrLog("Backtest over " + N + " settled decisions: " + seg.filter(s => s.status === "TRAP").length + " traps, " + seg.filter(s => s.status === "POCKET").length + " pockets, " + diag.length + " watchdog findings.");
g_bbAL.lastNotice = "Brain backtest finished over " + N + " settled decisions.";
} catch (e) {
bbBr.run = {
running: false,
error: String(e && e.message || e)
};
bbBrLog("Backtest error: " + bbBr.run.error);
}
bbBrBusy = false;
window.bbHeavy.release("brain");
bbBrSave();
try {
if (document.querySelector(".bbbr")) window.renderConfigsPanel();
} catch (_e) {}
}
