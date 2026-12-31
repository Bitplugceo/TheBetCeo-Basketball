/* PART of index.html. Inside installBBOmega, piece 18 of 19. */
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
const repBody = row("Status", esc(String(rs.phase || "idle").toUpperCase()) + (rs.lastError ? " · last error: " + esc(rs.lastError) : "")) + row("Batches scanned / repaired", Number(c.batchesScanned || 0) + " / " + Number(c.batchesRepaired || 0)) + row("Home/away roles recovered from game memory", Number(c.rolesRecovered || 0)) + row("Kickoff times recovered from game memory", Number(c.kickoffsRecovered || 0)) + row("Markets given rebuilt last-5 inputs", Number(c.marketsRepaired || 0)) + row("Stored-input mismatches corrected", Number(c.mismatches || 0) + " (tolerance 1 pt)") + row("Rows without ≥8 rebuildable games", Number(c.insufficientGames || 0)) + row("Repair version", "v" + Number(rs.repairVersion || 1)) + row("Last run", rs.finishedAt ? esc(new Date(rs.finishedAt).toLocaleString()) : rs.startedAt ? esc(new Date(rs.startedAt).toLocaleString()) : "not run yet") + (typeof window.bbIRServerCardRow === "function" ? window.bbIRServerCardRow() : "") + '<div class="muted">Repairs are written beside the sealed original (never over it), saved to R2 automatically, and the learner prefers them when present. Rows without enough rebuildable game history stay flagged instead of being faked.</div>';
h += sec("inputRepair", "Input repair (last-5 completion & correction)", repBody, "Repair engine unavailable.");
} catch (_irErr) {}
try {
const hs = typeof getEngineHealthSnapshot === "function" ? getEngineHealthSnapshot() : null;
if (hs) {
let ehBody = row("Model health", esc(hs.modelHealth ? String(hs.modelHealth.status || "unknown") : "select a league to evaluate")) + row("Recent log errors / warnings", Number(hs.errorCount || 0) + " / " + Number(hs.warnCount || 0)) + row("localStorage used", (Number(hs.storageBytes || 0) / 1024).toFixed(1) + " KB") + row("Consecutive save failures", String(hs.saveFailureCount || 0)) + row("Tracker volume", Number(hs.settled || 0) + " settled · " + Number(hs.wins || 0) + "W-" + Number(hs.losses || 0) + "L · " + Number(hs.activeCount || 0) + " active") + row("Last retrain pass", hs.lastRetrain ? esc(bbFmt12DateTime(hs.lastRetrain.ts)) + " · after " + hs.lastRetrain.settledCount + " settled" : "never (needs 25+ settled)");
if (hs.modelHealth) ehBody += row("Win-rate drift (last 5 vs retained)", hs.modelHealth.drift != null ? (hs.modelHealth.drift >= 0 ? "+" : "") + (100 * hs.modelHealth.drift).toFixed(1) + " pts over " + hs.modelHealth.n + " settled" : "NaN") + row("Probability calibration", hs.calibration ? "Brier " + Number(hs.calibration.brierScore).toFixed(4) + " · ECE " + Number(hs.calibration.ece).toFixed(4) + " (n " + hs.calibration.n + ")" : "needs 20+ graded probabilities");
h += sec("engineHealthLearner", "Engine health (live diagnostics)", ehBody + '<button type="button" class="alt" onclick="typeof toggleTrackerHealthView===&quot;function&quot;&&toggleTrackerHealthView()">Open full Engine Health view</button>', "Health snapshot unavailable.");
}
} catch (_ehErr) {}
h += sec("coreLab", "Core Lab (all captured markets · learned offense/defense + Last 5)", S.core.last ? Object.keys(S.core.last).filter(m => Object.prototype.hasOwnProperty.call(SID, m)).map(m => {
const r = S.core.last[m];
if (!r) return "";
const appKey = Object.keys(S.core.applied).find(k => k.endsWith("|" + m));
const ap = appKey ? S.core.applied[appKey] : null;
return row(m.toUpperCase() + ' <span class="tag ' + (r.status === "PROVEN" ? "PROVEN" : esc(r.status)) + '">' + esc(r.status) + "</span>", esc(r.note) + (r.best ? "<br><span class='muted'>offense " + esc(r.best.wo) + " · H2H cap " + esc(r.best.hc) + " · decay " + esc(r.best.rho) + " · last 5 games" + "</span>" : "") + (ap ? row("Setting that passed (research)", "offense " + esc(ap.offense) + " · H2H " + esc(ap.h2h) + " · last 5 games") : ""));
}).join("") + (S.core.canary ? row("Canary", "watching next 25 results after a change") : "") : "", "Needs recorded score series; collecting from now on.");
h += sec("engineDna", "Engine DNA", er ? row("Current era", esc(er.id) + " · " + new Date(er.at).toLocaleDateString()) + (S.probation ? row("Probation", "learned corrections at " + Math.round(S.probation.scale * 100) + "% until " + esc(S.probation.needed) + " new results") : row("Status", "stable")) + (er.diffs.length ? '<div class="muted">Last change: ' + esc(er.diffs.slice(0, 6).join(", ")) + "</div>" : "") + (S.cfgChanges[0] ? '<div class="muted">Last settings change: ' + esc(S.cfgChanges[0].diffs.slice(0, 2).join(" | ")) + "</div>" : "") : "", "Not recorded yet.");
h += sec("watchdog", "Watchdog (" + S.findings.length + ")", S.findings.map(f => '<div class="row watchdog-row"><span><strong>' + esc(f.title) + "</strong>" + (f.detail ? '<br><span class="muted">' + esc(f.detail) + "</span>" : "") + (f.fix ? '<div class="watchdog-fix"><b>Suggested action:</b> ' + esc(f.fix) + "</div>" : "") + '</span><span><span class="tag ' + esc(f.sev) + '">' + esc(f.sev) + "</span></span></div>").join(""), "No problems found.");
if (S.forward && (S.forward.vetoN || S.forward.memN)) h += sec("liveEvidence", "Live (forward) evidence", row("Would-veto plays that settled", S.forward.vetoN + " (" + (S.forward.vetoN ? pc(S.forward.vetoWins / S.forward.vetoN) : "NaN") + " won)") + row("Memory vs engine error", (S.forward.memoryMae == null ? "NaN" : esc(S.forward.memoryMae)) + " vs " + (S.forward.engineMae == null ? "NaN" : esc(S.forward.engineMae)) + " pts (" + S.forward.memN + " games)"), "");
h += sec("log", "Log", S.log.slice(0, 6).map(l => '<div class="row"><span class="muted">' + esc(l) + "</span></div>").join(""), "Empty.");
h += '<div class="bbom-info-overlay" id="bbomInfoOverlay" aria-hidden="true" onclick="if(event.target===this)window.bbOmega.closeInfo()"><section class="bbom-info-card" role="dialog" aria-modal="true" aria-labelledby="bbomInfoTitle"><div class="bbom-info-head"><h3 id="bbomInfoTitle">Information</h3><button type="button" class="bbom-info-close" onclick="window.bbOmega.closeInfo()">Close ✕</button></div><div class="bbom-info-body" id="bbomInfoBody"></div></section></div>';
h += "</div>";
return h;
}
