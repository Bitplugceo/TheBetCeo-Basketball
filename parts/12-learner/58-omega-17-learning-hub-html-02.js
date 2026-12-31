/* PART of index.html. Inside installBBOmega, piece 17 of 19. */
function learningHubHtml(row, sec, esc, pc) {
const g = window.bbALGetState && window.bbALGetState() || {}, j = S.job || {}, rec = window.__bbOmegaHistoricalRecoveryState || {};
const when = t => {
try {
return t ? new Date(t).toLocaleString() : "never";
} catch (_e) {
return "NaN";
}
};
const bar = (frac, label) => '<div style="margin:2px 0 8px"><div style="height:8px;background:#1b2636;border-radius:4px;overflow:hidden"><div style="height:8px;width:' + Math.max(0, Math.min(100, Math.round(frac * 100) || 0)) + '%;background:#28758a"></div></div><div class="muted" style="margin-top:2px">' + label + "</div></div>";
const chip = (t, ok) => '<span class="tag ' + (ok ? "PROVEN" : "KEEP") + '">' + esc(t) + "</span>";
let body = "";
const bpct = j.running ? j.total ? Math.min(99, Math.round(100 * (j.i || 0) / j.total)) : 0 : j.error ? 0 : j.completedAt || S.lab.lastRunAt ? 100 : 0;
const rpct = String(rec.status || "").toUpperCase() === "COMPLETE" ? 100 : rec.sourceRecords ? Math.min(99, Math.floor(100 * (Number(rec.processed) || 0) / rec.sourceRecords)) : 0;
let brain = {};
try {
brain = window.bbBrain && window.bbBrain.state && window.bbBrain.state.run || {};
} catch (_e) {}
body += '<div class="muted" style="margin:0 0 4px"><b>1 · Live progress</b></div>';
body += bar(bpct / 100, "OMEGA walk-forward backtest · " + (j.running ? "RUNNING, phase " + esc(j.phase || "starting") : j.error ? "ERROR: " + esc(j.error) : "idle") + " · last finished " + esc(when(j.completedAt || S.lab.lastRunAt)));
body += bar(rpct / 100, "Historical recovery · " + esc(rec.status || "NOT STARTED") + " · " + Number(rec.processed || 0) + " / " + Number(rec.sourceRecords || 0) + " ledger runs");
body += bar(brain && brain.running ? .5 : brain && brain.completedAt ? 1 : 0, "Self-driving trap/pocket backtest · " + (brain && brain.running ? "RUNNING" : "idle") + " · last full run " + esc(when(brain && brain.completedAt)));
body += row("Settled rows in the lab", Number(S.lab.last ? S.lab.last.rows : 0)) + row("Learning-suite state", esc((S.log[0] || "NaN").replace(/^.*? · /, "").slice(0, 120)));
const ta = g.lastTrainingSummary && g.lastTrainingSummary.thresholdAnalyses || [];
body += '<div class="muted" style="margin:10px 0 4px"><b>2 · 120-game rule (the learner may change nothing in a market family before this)</b></div>';
if (ta.length) ta.forEach(t => {
body += bar(Math.min(1, (Number(t.eventCount) || 0) / 120), esc(String(t.bucket || "NaN")) + " · " + (Number(t.eventCount) || 0) + " / 120 games · " + esc(t.status || "") + (bbStrictFinite(t.candidateMultiplier) && t.status !== "NO_CHANGE" ? " · tested ×" + Number(t.candidateMultiplier).toFixed(2) : ""));
}); else body += row("Threshold families", "no analysis yet");
const lp = S.core.last && S.core.last.leagueProgress || {};
[ "ft", "h1" ].forEach(m => {
const c = S.core.last && S.core.last[m];
if (c) body += bar(Math.min(1, (c.n || 0) / 120), "Blend lab " + m.toUpperCase() + " (all leagues) · " + (c.n || 0) + " / 120 settled games (fit uses the " + (c.fitN != null ? c.fitN : c.n) + " with full replay inputs) · " + esc(c.status));
(lp[m] || []).slice(0, 4).forEach(x => {
body += bar(Math.min(1, x.n / 120), "&nbsp;&nbsp;" + m.toUpperCase() + " · " + esc(String(x.scope || "").split("|COMP:")[0]) + " · " + x.n + " / 120 games (own blend unlocks at 120)");
});
});
body += '<div class="muted" style="margin:10px 0 4px"><b>3 · What it has learned (research, not used by live picks)</b></div>';
const models = Object.keys(g.models || {}).map(k => g.models[k]).filter(x => x && x.enabled);
body += row("Projection corrections validated", models.length ? models.map(x => esc(x.marketKey) + " " + (bbStrictFinite(x.globalBias) ? (x.globalBias >= 0 ? "+" : "") + Number(x.globalBias).toFixed(2) : "NaN") + " pts (n " + (Number(x.n) || 0) + ", gain " + (x.validation && bbStrictFinite(x.validation.meanMaeImprovement) ? Number(x.validation.meanMaeImprovement).toFixed(2) : "NaN") + " MAE)").join("<br>") : "none");
const tm = Object.keys(g.thresholdMultipliers || {}).filter(k => Math.abs(Number(g.thresholdMultipliers[k]) - 1) > 1e-9);
body += row("Edge-threshold changes validated", tm.length ? tm.map(k => esc(k) + " ×" + Number(g.thresholdMultipliers[k]).toFixed(2)).join(", ") : "none · all multipliers 1.00 (no candidate has passed holdout yet)");
const ap = S.core.applied || {}, apk = Object.keys(ap);
body += row("Blend changes validated (offense/defense · recent/H2H)", apk.length ? apk.map(k => esc(k.toUpperCase()) + ": " + Math.round(ap[k].offense * 100) + "/" + Math.round((1 - ap[k].offense) * 100) + " · H2H " + Math.round(ap[k].h2h * 100) + "%").join("<br>") : "none · defaults 50/50 and 65/35 stay");
body += row("Policy (memory + traps)", chip(S.cfg.status || "OFF", S.cfg.status === "ARMED"));
body += row("Probability calibration", S.calibFit && S.calibFit.active ? chip("ACTIVE", true) : chip("OFF", false));
const R = rejectedLab();
body += '<div class="muted" style="margin:10px 0 4px"><b>4 · Learning from NO PLAY and rejected games</b> (each blocked pick graded against the real result · ' + R.gradedRows + " graded so far · " + R.ungradableRows + " rows can not be graded here: winner, handicap, or no line saved · " + R.unverifiedRows + " have no verified result yet · " + R.duplicateRows + " are repeats of the same game)</div>";
R.rows.forEach(r => {
body += row(esc(r.cls.replace(/_/g, " ")) + ' <span class="tag KEEP">' + r.status + "</span>", r.all.n + " graded · blocked side hit " + pc(r.all.hit) + "<br><span class='muted'>" + esc(r.note) + "</span>");
});
if (R.pockets.length) body += row("Strongest blocked pockets (n≥30, observation only)", R.pockets.map(p => esc(p.key) + " " + p.s.w + "/" + p.s.n + " · low " + pc(p.s.low)).join("<br>"));
body += '<div class="muted">Safety/data blocks are shown for evidence but are never auto-loosened. Margin and threshold blocks have their own holdout labs above and below.</div>';
body += '<div class="muted" style="margin:10px 0 4px"><b>5 · What changed and when</b></div>';
const ch = [].concat((g.changes || []).slice(-6).reverse().map(c => ({
at: Date.parse(c.at) || 0,
txt: String(c.type || "").replace(/_/g, " ").toLowerCase() + " · " + String(c.scope || "") + (c.reason ? " · " + String(c.reason).slice(0, 90) : "")
})), (S.core.history || []).slice(0, 4).map(c => ({
at: c.at,
txt: "blend change · " + String(c.mkt || "").toUpperCase() + " · " + Math.round(c.to.offense * 100) + "/" + Math.round((1 - c.to.offense) * 100) + " H2H " + Math.round(c.to.h2h * 100) + "%"
}))).sort((a, b) => b.at - a.at).slice(0, 8);
body += ch.length ? ch.map(c => row('<span class="muted">' + esc(when(c.at)) + "</span>", esc(c.txt))).join("") : row("No automatic changes yet", "NaN");
body += '<div class="muted" style="margin-top:6px">Rejected by the learner so far: ' + (ta.filter(t => t.status === "HOLDOUT_FAILED").map(t => esc(t.bucket)).join(", ") || "none") + " (threshold) · " + (S.core.last ? [ "ft", "h1" ].filter(m => S.core.last[m] && S.core.last[m].status === "KEEP").map(m => m.toUpperCase()).join(", ") || "none" : "none") + " (blend kept)</div>";
return '<details class="sec" data-section="learningHub" open><summary class="sec-summary"><span class="sec-title">Learning Hub · progress &amp; everything it has learned</span><span class="sec-chevron" aria-hidden="true">▾</span></summary><div class="sec-body">' + body + "</div></details>";
}
