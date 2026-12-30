/* PART of index.html. Inside installBBOmega, piece 18 of 19. */
function render() {
const j = S.job || {}, rec = window.__bbOmegaHistoricalRecoveryState || {}, pct = j.running ? j.total ? Math.min(99, Math.round(100 * (j.i || 0) / j.total)) : 0 : j.error ? 0 : j.completedAt || S.lab.lastRunAt ? 100 : 0, rPct = String(rec.status || "").toUpperCase() === "COMPLETE" ? 100 : rec.sourceRecords ? Math.min(99, Math.floor(100 * (Number(rec.processed != null ? rec.processed : (S.lab && S.lab.last && S.lab.last.factDiagnostics && S.lab.last.factDiagnostics.recoveryProcessed) || 0) || 0) / rec.sourceRecords)) : 0, lab = S.lab.last, cfg = S.cfg, er = S.eras[S.eras.length - 1];
const row = (a, b) => '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
const infoBtn = (key, label) => '<button class="bbom-info-btn" type="button" aria-label="Information about ' + esc(label) + '" title="Information about ' + esc(label) + '" onclick="window.bbOmega.showInfo(\'' + key + "')\">ℹ️</button>";
const sec = (key, t, body, empty) => '<details class="sec" data-section="' + esc(key) + '" ' + (sectionOpen[key] === true ? "open" : "") + " ontoggle=\"window.bbOmega&&window.bbOmega.rememberSection('" + esc(key) + "',this.open)\">" + infoBtn(key, t.replace(/<[^>]*>/g, "")) + '<summary class="sec-summary"><span class="sec-title">' + t + '</span><span class="sec-chevron" aria-hidden="true">▾</span></summary><div class="sec-body">' + (body || '<div class="muted">' + empty + "</div>") + "</div></details>";
const metric = (key, label, value) => '<div class="k">' + infoBtn(key, label) + '<span class="k-label">' + esc(label) + "</span><b>" + value + "</b></div>";
const sm = e => e ? e.plays + " plays · " + (e.plays ? Math.round(100 * e.wins / Math.max(1, e.wins + e.losses)) : 0) + "% · " + "score " + (e.units >= 0 ? "+" : "") + e.units : "NaN";
const statusClass = String(cfg.status || "OFF").replace(/[^A-Za-z0-9_-]/g, "");
let h = "<style>" + CSS + '</style><div class="bbom">';
h += '<section class="hero">' + infoBtn("overview", "Autonomous learning brain") + '<div class="eyebrow">Basketball intelligence · OMEGA</div><h2>Autonomous learning brain</h2><p class="muted">Learns from eligible settled games, tests candidate settings on later unseen results, tracks engine changes and audits its own data. Historical backfill and backtesting run incrementally.</p><div class="bar"><i style="width:' + pct + '%"></i></div><div class="muted">' + (j.running ? "Backtest working · " + esc(j.phase || "") + " " + pct + "%" : j.error ? "Last error: " + esc(j.error) : S.lab.lastRunAt ? "Last backtest pass " + new Date(S.lab.lastRunAt).toLocaleString() : "Waiting for data") + " · Historical recovery " + esc(rec.status || "NOT STARTED") + " " + rPct + "% (" + Number(rec.processed || 0) + "/" + Number(rec.sourceRecords || 0) + ')</div>' + (window.bbIRProgressStripHtml ? window.bbIRProgressStripHtml() : "") + '<button type="button" onclick="window.bbOmega&&window.bbOmega._internals&&window.bbOmega._internals.runNow&&window.bbOmega._internals.runNow()">Run backtest now</button><button type="button" class="alt" onclick="window.bbCopyEntireLearningPage&&window.bbCopyEntireLearningPage(this)">Copy entire Learning page</button><button type="button" class="alt" onclick="window.bbDownloadEntireLearningPage&&window.bbDownloadEntireLearningPage(this)">Download entire page (.txt)</button><div class="muted" id="bbCompleteSuiteStatus">The learning suite runs automatically in the background while the engine runtime is active.</div><div class="muted">Autopilot level ' + S.level + " of 3 (1 observe only · 2 policy + tuner · 3 also core blends)</div></section>";
h += '<div class="grid">' + metric("settledRows", "Settled rows tested", lab ? lab.rows : 0) + metric("gamesMemory", "Games in memory", lab ? lab.factGames : 0) + metric("memoryCoverage", "Memory coverage", lab ? pc(lab.memCoverage) : "NaN") + metric("policy", "Policy", '<span class="tag ' + statusClass + '">' + esc(cfg.status || "OFF") + "</span>") + "</div>";
/* Design: The learner page says first what is live, what is close and what it waits for. */
try {
  const live = window.bbEvPromotions && typeof window.bbEvPromotions.liveEntries === "function" ? window.bbEvPromotions.liveEntries().filter(e => e && (e.state === "CANARY" || e.state === "CHAMPION")) : [];
  const rep = window.bbEvidence && typeof window.bbEvidence.report === "function" ? window.bbEvidence.report() : null;
  const ex = rep && Array.isArray(rep.experiments) ? rep.experiments : [];
  const cnt = {}; ex.forEach(e => { cnt[e.status] = (cnt[e.status] || 0) + 1; });
  const close = ex.filter(e => e.status === "VALIDATED" || e.status === "PROMISING").sort((a, b) => (b.events || 0) - (a.events || 0)).slice(0, 6);
  const liveRows = live.length ? live.map(e => row(esc(e.scope || e.key) + ' <span class="tag PROVEN">' + esc(e.state) + "</span>", esc(e.kind || "") + (e.state === "CANARY" ? " · on 20% of games until fresh games prove it better" : " · on every game"))).join("") : row("Live learned changes", "none yet");
  const closeRows = close.map(e => row(esc(e.scope) + " · " + esc(String(e.experiment || "").replace(/_/g, " ")) + ' <span class="tag ' + esc(e.status) + '">' + esc(e.status) + "</span>", esc((e.reasons || [])[0] || "") + " · " + (e.events || 0) + " verified games (120 to validate and to go live)")).join("");
  const counts = rep ? row("Tests in the last report", Object.keys(cnt).sort().map(k => esc(k.replace(/_/g, " ").toLowerCase()) + " " + cnt[k]).join(" · ") + (rep.generatedAtMs ? " · " + new Date(Number(rep.generatedAtMs)).toLocaleString() : "")) : row("Tests", "no evidence report on this device yet (the server makes one every 6 hours)");
  h += sec("liveNow", "What is live now \u2014 and when learning reaches live picks", liveRows + row("Auto-pause (live)", typeof window.bbApplyAutoPauseGate === "function" ? "on: a paused league or market is predicted, but shown as NO PLAY until its hidden picks are good again" : "not loaded") + row("Tuner (live)", S.level >= 2 ? "on at level " + S.level + ": tested settings are taken over by itself" : "off at level " + S.level) + row("OMEGA policy, core blends and Guard corrections", "research, not live: they change no pick") + counts + closeRows +
    '<div class="muted" style="margin-top:6px">Nothing waits for you. A learned setting goes live by itself once its league and market has 120+ gate-verified settled games, it beat the live setting on older games, beat it on unseen games by a practical minimum after correcting for every test and repeated look, and held on the newest games. It then runs on 20% of games, moves to every game only when fresh games prove it better, expires if they stay neutral, and is rolled back by itself if it does worse. The server checks every 6 hours; the app checks 2 minutes after it opens. The OMEGA lab, policy and core-blend values in the report below are test results: by the 16 Dec decision (D13) they reach live picks only through this path.</div>', "");
} catch (_liveErr) { h += '<div class="muted">Live status unavailable: ' + esc(_liveErr && _liveErr.message || _liveErr) + "</div>"; }
h += '<details class="bbom-details">' + infoBtn("learnerReport", "Learner change report") + "<summary>Learner change report (what it changed &amp; why \u2014 copy to hardcode)</summary><pre>" + esc(bbLearnerChangeReport()) + '</pre><button type="button" class="alt" onclick="window.bbOmega.copyText(this, window.bbOmega.learnerReport())">Copy report</button></details>';
h += '<details class="bbom-details">' + infoBtn("hardcodePack", "Hardcode pack") + "<summary>Hardcode pack (copy when you are ready to freeze what it learned)</summary><pre>" + esc(hardcodePack()) + '</pre><button type="button" class="alt" onclick="window.bbOmega.copyText(this, window.bbOmega.hardcodePack())">Copy</button></details>';
try {
h += learningHubHtml(row, sec, esc, pc);
} catch (_hubErr) {
h += '<div class="muted">Learning Hub unavailable: ' + esc(_hubErr && _hubErr.message || _hubErr) + "</div>";
}
h += '<details class="sec" data-section="historicalRecovery"' + (sectionOpen.historicalRecovery === true ? " open" : "") + '><summary class="sec-summary"><span class="sec-title">Historical recovery &amp; backfill</span><span class="sec-chevron" aria-hidden="true">▾</span></summary><div class="sec-body">' + row("Recovery status", esc(rec.status || lab && lab.factDiagnostics && lab.factDiagnostics.recoveryStatus || "NOT STARTED")) + row("Ledger runs discovered", Number(rec.sourceRecords || lab && lab.factDiagnostics && lab.factDiagnostics.ledgerBatches || 0)) + row("Current records processed", Number(rec.processed || lab && lab.factDiagnostics && lab.factDiagnostics.recoveryProcessed || 0)) + row("Pending records", Number(rec.pending || lab && lab.factDiagnostics && lab.factDiagnostics.recoveryPending || 0)) + '<div class="bar"><i style="width:' + rPct + '%"></i></div>' + '<div class="muted">Recovery progress: ' + rPct + "% · Verified events: " + Number(rec.verifiedEvents || lab && lab.factDiagnostics && lab.factDiagnostics.ledgerEvents || 0) + " · Recovered team games: " + Number(rec.recoveredGames || lab && lab.factDiagnostics && lab.factDiagnostics.ledgerGamesAdded || 0) + " · Margin-blocked records: " + Number(rec.marginBlockedRecords || lab && lab.factDiagnostics && lab.factDiagnostics.marginBlockedRecords || 0) + " · Excluded: " + Number(rec.excluded || lab && lab.factDiagnostics && lab.factDiagnostics.excluded || 0) + "</div>" + (rec.exclusionReasons && Object.keys(rec.exclusionReasons).length ? '<div class="muted" style="margin-top:5px">Exclusions: ' + esc(Object.entries(rec.exclusionReasons).map(([k, v]) => k + " " + v).join(" · ")) + "</div>" : "") + (rec.lastError ? '<div class="muted" style="color:var(--red)">Recovery error: ' + esc(rec.lastError) + "</div>" : "") + '<div class="muted">Memory now holds ' + Number(lab && lab.factGames || 0) + " distinct games across " + Number(lab && lab.factTeams || 0) + " teams. Recovery excludes unverified event IDs, post-kickoff captures and conflicting score identities.</div></div></details>";
try {
h += bbOmegaSettleCoverageSection(row, sec, esc);
} catch (_covE) {}
const decisionCounts = {};
try {
allRowsRaw().forEach(({m: m}) => {
const k = String(m && m.gateClass || "UNCLASSIFIED");
decisionCounts[k] = (decisionCounts[k] || 0) + 1;
});
} catch (_eDecision) {}
const decisionLabels = [ "PLAY", "THRESHOLD_BLOCK", "AUTO_PAUSE", "MARGIN_BLOCK", "FORM_H2H_BLOCK", "GRADE_BLOCK", "SAFETY_OR_DATA_BLOCK", "OTHER_NO_PLAY", "INPUT_OR_SIDE_MISSING" ];
Object.keys(decisionCounts).sort().forEach(k => { if (!decisionLabels.includes(k)) decisionLabels.push(k); });
const decisionBody = decisionLabels.map(k => row(k.replace(/_/g, " "), Number(decisionCounts[k] || 0))).join("") + row("Regular OMEGA lab rows (PLAY + graded block counterfactuals)", Number(lab && lab.rows || 0)) + row("Other gate counterfactuals", "Not yet independently backtested");
h += sec("decisionInventory", "Decision categories &amp; counterfactual coverage", decisionBody, "No learner-ledger decisions found.");
if (lab && lab.factDiagnostics) {
const fd = lab.factDiagnostics;
h += '<div class="muted" style="margin:-4px 0 4px;padding:8px 10px;border:1px solid #2a3749;background:#101824">Memory sources: ' + esc(JSON.stringify(lab.factSources || {})) + " · ledger batches discovered " + Number(fd.ledgerBatches || 0) + " · eligible event identities " + Number(fd.ledgerEvents || 0) + " · recovered team games " + Number(fd.ledgerGamesAdded || 0) + " · exclusions " + Number(fd.excluded || 0) + " · backfill persistence " + esc(fd.backfillPersistence || "not run") + "</div>";
}
const unmatchedNames = Object.keys(S.unresolved || {}).sort((a, b) => (S.unresolved[b] || 0) - (S.unresolved[a] || 0)).slice(0, 8);
const srFetchDiag = window.__bbSrFetchDiag || {}, srQuarterDiag = window.__srQuarterEnrich || {};
if (unmatchedNames.length || Array.isArray(srFetchDiag.errors) && srFetchDiag.errors.length || Number(srQuarterDiag.failed || 0)) h += '<div class="muted" style="margin:-4px 0 4px;padding:8px 10px;border:1px solid #2a3749;background:#101824">Unmatched OMEGA names: ' + esc(unmatchedNames.join(", ") || "none") + " · last Sportradar quarter enrichment: " + Number(srQuarterDiag.need || 0) + " needed / " + Number(srQuarterDiag.filled || 0) + " filled / " + Number(srQuarterDiag.failed || 0) + " failed · request errors: " + esc((srFetchDiag.errors || []).join("; ") || "none recorded") + "</div>";
try {
if (window.bbDurable) h += '<details class="sec" data-section="dataSafety" open><summary class="sec-summary"><span class="sec-title">Data safety (durable copy &amp; backup)</span><span class="sec-chevron" aria-hidden="true">▾</span></summary><div class="sec-body">' + window.bbDurable.panelHtml(esc) + "</div></details>";
} catch (_dp) {}
let polBody = "";
if (lab) {
const bh = lab.best ? lab.best.hold : lab.baseline.hold, plain = bh.baseLosses == null ? bh.basePlays + " plays · " + bh.baseWins + " wins · losses were not saved" : sm({
plays: bh.basePlays,
wins: bh.baseWins,
losses: bh.baseLosses,
units: bh.baseUnits
});
polBody = row("Verdict", esc(cfg.note || ""));
if (lab.best) polBody += row("Settings it chose", "memory weight " + lab.best.th.wm + " · trap " + lab.best.th.trapP + " · half-life " + lab.best.half) + row("Plain engine, unseen games", plain) + row("With OMEGA, unseen games", sm(lab.best.hold)) + row("Blend only / veto only", sm(lab.best.ablation.blendOnly) + " / " + sm(lab.best.ablation.vetoOnly)); else polBody += row("Plain engine, unseen games", plain);
}
h += sec("policyLab", "Policy lab (line-aware memory + traps)", polBody, "Not run yet.");
try {
const _nowEdge = Date.now();
let _edgeCache = window.__bbEdgeLabCache;
if (!_edgeCache || _nowEdge - _edgeCache.at > 30000) {
const edgeRows = labRows();
let edgeRelaxed = 0, edgePlays = 0, edgeWins = 0, edgeLosses = 0;
edgeRows.forEach(r => {
if (r.relaxed) edgeRelaxed++;
if (r.played) {
edgePlays++;
if (String(r.baseRes) === "WIN") edgeWins++; else if (String(r.baseRes) === "LOSS") edgeLosses++;
}
});
const edgeFinding = f => '<div class="row watchdog-row"><span><strong>' + esc(f.title || "") + "</strong>" + (f.detail ? '<br><span class="muted">' + esc(f.detail) + "</span>" : "") + '</span><span><span class="tag ' + esc(String(f.sev || "INFO")) + '">' + esc(String(f.sev || "INFO")) + "</span></span></div>";
let edgeBody = row("Lab rows", edgeRows.length + " (" + (edgeRows.length - edgeRelaxed) + " strict · " + edgeRelaxed + " relaxed provenance)") + row("Plays graded", edgePlays + " · won " + edgeWins + " (" + (edgeWins + edgeLosses ? Math.round(100 * edgeWins / (edgeWins + edgeLosses)) : 0) + "%)");
[[ "Loss forensics", typeof bbLossForensics === "function" ? bbLossForensics(edgeRows) : null ], [ "Matchup profiles (specific pairings)", typeof bbMatchupProfiles === "function" ? bbMatchupProfiles(edgeRows) : null ], [ "Edge mining (line band × venue)", typeof bbEdgeMining === "function" ? bbEdgeMining(edgeRows) : null ], [ "Rest & fatigue (back-to-backs)", typeof bbRestFatigue === "function" ? bbRestFatigue(edgeRows) : null ], [ "Start/finish tendency", typeof bbStartFinishTendency === "function" ? bbStartFinishTendency(edgeRows) : null ]].forEach(pair => {
const label = pair[0], pack = pair[1];
if (!pack) return;
const s = pack.summary;
let txt = "";
if (s) {
if (s.plays != null) txt = s.plays + " graded rows · " + Math.round(100 * (s.winRate || 0)) + "% won";
else if (s.totalRows != null) txt = s.totalRows + " rows · " + (s.totalMatchups != null ? s.totalMatchups + " matchups" : s.totalSegments != null ? s.totalSegments + " segments" : s.coverage != null ? Math.round(100 * s.coverage) + "% start/finish coverage" : "");
}
edgeBody += row(esc(label), txt || "no eligible rows yet") + (pack.findings || []).slice(0, 3).map(edgeFinding).join("");
});
_edgeCache = window.__bbEdgeLabCache = {
at: _nowEdge,
body: edgeBody
};
}
h += sec("edgeLab", "Edge Lab (loss forensics · matchups · line bands · rest · tendencies)", _edgeCache.body + '<button type="button" class="alt" onclick="window.bbEdgeLab&&window.bbEdgeLab.open()">Open full Edge Lab (CLV \u00b7 unit returns \u00b7 calibration \u00b7 auto-pause \u00b7 line watch)</button>', "No eligible settled rows yet.");
} catch (_edgeErr) {}
try {
let rs = null;
try {
rs = window.bbInputRepair && typeof window.bbInputRepair.status === "function" ? window.bbInputRepair.status() : null;
} catch (_irSt) {
rs = null;
}
if (!rs) rs = {
phase: "unavailable",
counts: {},
repairVersion: 1,
lastError: "repair module did not load (browser storage pressure likely) \u2014 Worker-side repair continues independently; see /diag"
};
const c = rs.counts || {};
const repBody = row("Status", esc(String(rs.phase || "idle").toUpperCase()) + (rs.lastError ? " · last error: " + esc(rs.lastError) : "")) + row("Batches scanned / repaired", Number(c.batchesScanned || 0) + " / " + Number(c.batchesRepaired || 0)) + row("Home/away roles recovered from game memory", Number(c.rolesRecovered || 0)) + row("Kickoff times recovered from game memory", Number(c.kickoffsRecovered || 0)) + row("Markets given rebuilt last-10 inputs", Number(c.marketsRepaired || 0)) + row("Stored-input mismatches corrected", Number(c.mismatches || 0) + " (tolerance 1 pt)") + row("Rows without ≥8 rebuildable games", Number(c.insufficientGames || 0)) + row("Repair version", "v" + Number(rs.repairVersion || 1)) + row("Last run", rs.finishedAt ? esc(new Date(rs.finishedAt).toLocaleString()) : rs.startedAt ? esc(new Date(rs.startedAt).toLocaleString()) : "not run yet") + (typeof window.bbIRServerCardRow === "function" ? window.bbIRServerCardRow() : "") + '<div class="muted">Repairs are written beside the sealed original (never over it), saved to R2 automatically, and the learner prefers them when present. Rows without enough rebuildable game history stay flagged instead of being faked.</div>';
h += sec("inputRepair", "Input repair (last-10 completion & correction)", repBody, "Repair engine unavailable.");
} catch (_irErr) {}
try {
const hs = typeof getEngineHealthSnapshot === "function" ? getEngineHealthSnapshot() : null;
if (hs) {
let ehBody = row("Model health", esc(hs.modelHealth ? String(hs.modelHealth.status || "unknown") : "select a league to evaluate")) + row("Recent log errors / warnings", Number(hs.errorCount || 0) + " / " + Number(hs.warnCount || 0)) + row("localStorage used", (Number(hs.storageBytes || 0) / 1024).toFixed(1) + " KB") + row("Consecutive save failures", String(hs.saveFailureCount || 0)) + row("Tracker volume", Number(hs.settled || 0) + " settled · " + Number(hs.wins || 0) + "W-" + Number(hs.losses || 0) + "L · " + Number(hs.activeCount || 0) + " active") + row("Last retrain pass", hs.lastRetrain ? esc(bbFmt12DateTime(hs.lastRetrain.ts)) + " · after " + hs.lastRetrain.settledCount + " settled" : "never (needs 25+ settled)");
if (hs.modelHealth) ehBody += row("Win-rate drift (last 5 vs retained)", hs.modelHealth.drift != null ? (hs.modelHealth.drift >= 0 ? "+" : "") + (100 * hs.modelHealth.drift).toFixed(1) + " pts over " + hs.modelHealth.n + " settled" : "NaN") + row("Probability calibration", hs.calibration ? "Brier " + Number(hs.calibration.brierScore).toFixed(4) + " · ECE " + Number(hs.calibration.ece).toFixed(4) + " (n " + hs.calibration.n + ")" : "needs 20+ graded probabilities");
h += sec("engineHealthLearner", "Engine health (live diagnostics)", ehBody + '<button type="button" class="alt" onclick="typeof toggleTrackerHealthView===&quot;function&quot;&&toggleTrackerHealthView()">Open full Engine Health view</button>', "Health snapshot unavailable.");
}
} catch (_ehErr) {}
h += sec("coreLab", "Core Lab (all captured markets · learned offense/defense + Last 10)", S.core.last ? Object.keys(S.core.last).filter(m => Object.prototype.hasOwnProperty.call(SID, m)).map(m => {
const r = S.core.last[m];
if (!r) return "";
const appKey = Object.keys(S.core.applied).find(k => k.endsWith("|" + m));
const ap = appKey ? S.core.applied[appKey] : null;
return row(m.toUpperCase() + ' <span class="tag ' + (r.status === "PROVEN" ? "PROVEN" : esc(r.status)) + '">' + esc(r.status) + "</span>", esc(r.note) + (r.best ? "<br><span class='muted'>offense " + esc(r.best.wo) + " · H2H cap " + esc(r.best.hc) + " · decay " + esc(r.best.rho) + " · last 10 games" + "</span>" : "") + (ap ? row("Setting that passed (research)", "offense " + esc(ap.offense) + " · H2H " + esc(ap.h2h) + " · last 10 games") : ""));
}).join("") + (S.core.canary ? row("Canary", "watching next 25 results after a change") : "") : "", "Needs recorded score series; collecting from now on.");
h += sec("engineDna", "Engine DNA", er ? row("Current era", esc(er.id) + " · " + new Date(er.at).toLocaleDateString()) + (S.probation ? row("Probation", "learned corrections at " + Math.round(S.probation.scale * 100) + "% until " + esc(S.probation.needed) + " new results") : row("Status", "stable")) + (er.diffs.length ? '<div class="muted">Last change: ' + esc(er.diffs.slice(0, 6).join(", ")) + "</div>" : "") + (S.cfgChanges[0] ? '<div class="muted">Last settings change: ' + esc(S.cfgChanges[0].diffs.slice(0, 2).join(" | ")) + "</div>" : "") : "", "Not recorded yet.");
h += sec("watchdog", "Watchdog (" + S.findings.length + ")", S.findings.map(f => '<div class="row watchdog-row"><span><strong>' + esc(f.title) + "</strong>" + (f.detail ? '<br><span class="muted">' + esc(f.detail) + "</span>" : "") + (f.fix ? '<div class="watchdog-fix"><b>Suggested action:</b> ' + esc(f.fix) + "</div>" : "") + '</span><span><span class="tag ' + esc(f.sev) + '">' + esc(f.sev) + "</span></span></div>").join(""), "No problems found.");
if (S.forward && (S.forward.vetoN || S.forward.memN)) h += sec("liveEvidence", "Live (forward) evidence", row("Would-veto plays that settled", S.forward.vetoN + " (" + (S.forward.vetoN ? pc(S.forward.vetoWins / S.forward.vetoN) : "NaN") + " won)") + row("Memory vs engine error", (S.forward.memoryMae == null ? "NaN" : esc(S.forward.memoryMae)) + " vs " + (S.forward.engineMae == null ? "NaN" : esc(S.forward.engineMae)) + " pts (" + S.forward.memN + " games)"), "");
h += sec("log", "Log", S.log.slice(0, 6).map(l => '<div class="row"><span class="muted">' + esc(l) + "</span></div>").join(""), "Empty.");
h += '<div class="bbom-info-overlay" id="bbomInfoOverlay" aria-hidden="true" onclick="if(event.target===this)window.bbOmega.closeInfo()"><section class="bbom-info-card" role="dialog" aria-modal="true" aria-labelledby="bbomInfoTitle"><div class="bbom-info-head"><h3 id="bbomInfoTitle">Information</h3><button type="button" class="bbom-info-close" onclick="window.bbOmega.closeInfo()">Close ✕</button></div><div class="bbom-info-body" id="bbomInfoBody"></div></section></div>';
h += "</div>";
return h;
}
