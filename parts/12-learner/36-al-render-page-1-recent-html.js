/* PART of index.html. Inside bbALRenderPage, piece 1 of 2. */
function bbALBuildCodeSnippet() {
const multiplier = Object.assign({}, BB_AL_HARDCODED_DEFAULTS.thresholdMultipliers || {}, g_bbAL.thresholdMultipliers || {});
const models = Object.assign({}, BB_AL_HARDCODED_DEFAULTS.projectionModels || {}, g_bbAL.models || {});
return "let BB_AL_HARDCODED_DEFAULTS = {\n  thresholdMultipliers: " + JSON.stringify(multiplier, null, 2).replace(/^/gm, "  ") + ",\n  projectionModels: " + JSON.stringify(models, null, 2).replace(/^/gm, "  ") + "\n};\n";
}
function bbALRenderStatusPill() {
if (g_bbAL.mode === "GUARD") return '<span class="bbal-pill live">AUTONOMOUS GUARD</span>';
if (g_bbAL.mode === "LEARN") return '<span class="bbal-pill learn">LEARN ONLY</span>';
return '<span class="bbal-pill off">APPLICATION OFF</span>';
}
function bbALRenderPage() {
const stats = bbALBuildInsights();
const allMarkets = {};
Object.keys(stats.marketCounts).sort().forEach(k => {
allMarkets[k] = stats.marketCounts[k];
});
const latest = g_bbAL.batches.slice().sort((a, b) => Number(b.capturedAtMs || 0) - Number(a.capturedAtMs || 0));
const recentRows = [];
latest.forEach(b => {
if (recentRows.length < BB_AL_MAX_VISIBLE_ROWS) (Array.isArray(b.markets) ? b.markets : []).forEach(m => {
if (m) recentRows.push({
batch: b,
market: m
});
});
});
recentRows.sort((a, b) => Number(b.batch.capturedAtMs || 0) - Number(a.batch.capturedAtMs || 0));
const visibleRows = recentRows.slice(0, BB_AL_MAX_VISIBLE_ROWS);
const recentHtml = visibleRows.map(({batch: b, market: m}) => {
const result = String(m.result || "PENDING").toUpperCase();
const resultClass = result === "WIN" ? "win" : result === "LOSS" ? "loss" : result === "PUSH" ? "push" : result === "PENDING" ? "pending" : "observed";
return "<tr><td><b>" + bbALEscape(b.teamAName || b.homeTeam || "Team A") + " <i>vs</i> " + bbALEscape(b.teamBName || b.awayTeam || "Team B") + "</b><small>" + bbALEscape(b.league || "unknown") + " · " + bbALEscape(b.eventDate && Number.isFinite(new Date(b.eventDate).getTime()) ? new Date(b.eventDate).toLocaleString() : "event time unverified") + "</small></td><td>" + bbALEscape(m.marketKey) + "<small>line " + bbALEscape(m.line == null ? "NaN" : m.line) + "</small></td><td><strong>" + bbALEscape(m.pick || "NO PLAY") + "</strong><small>edge " + bbALEscape(bbStrictFinite(m.edge) ? Number(m.edge).toFixed(2) : "NaN") + " · proj " + bbALEscape(bbStrictFinite(m.projection) ? Number(m.projection).toFixed(2) : "NaN") + '</small></td><td><span class="bbal-result ' + resultClass + '">' + bbALEscape(result) + "</span><small>" + bbALEscape(m.reason || m.settlementNote || "Captured") + "</small></td><td>" + (m.actualValue == null ? '<span class="muted">NaN</span>' : bbALEscape(m.actualValue)) + '</td><td><span class="muted">Automatic only</span></td></tr>';
}).join("") || '<tr><td colspan="6" class="bbal-empty">No prediction runs captured yet. Run a game once; all markets from that run will be archived here.</td></tr>';
const formWindowRows = visibleRows.filter(({market: market}) => market && market.features && market.features.formWindowDiagnostics).slice(0, 30);
const formWindowCell = w => w ? (Number(w.used) || 0) + " games · " + (bbStrictFinite(w.support) ? Number(w.support) + " support" : "NaN") + " · avg " + (bbStrictFinite(w.mean) ? Number(w.mean).toFixed(1) : "NaN") : "NaN";
const formWindowAuditHtml = '<section class="bbal-card"><div class="bbal-card-head"><div><div class="bbal-card-title">Last-10 form audit</div><div class="bbal-card-sub">Market-specific valid samples captured at prediction time. Each team contributes its latest ten eligible games with equal per-game weighting; no older-form window is read.</div></div></div><div class="bbal-tablewrap"><table><thead><tr><th>Game / market</th><th>Team A · Last 10</th><th>Team B · Last 10</th></tr></thead><tbody>' + (formWindowRows.map(({batch: batch, market: market}) => {
const f = market.features.formWindowDiagnostics, a = f.A || {}, b = f.B || {};
return "<tr><td>" + bbALEscape(batch.teamAName || "Team A") + " vs " + bbALEscape(batch.teamBName || "Team B") + "<small>" + bbALEscape(batch.league || "unknown") + " · " + bbALEscape(market.marketKey) + " · " + bbALEscape(f.direction || "") + " " + bbALEscape(f.line == null ? "" : f.line) + "</small></td><td>" + bbALEscape(formWindowCell(a.last5)) + "</td><td>" + bbALEscape(formWindowCell(b.last5)) + "</td></tr>";
}).join("") || '<tr><td colspan="3" class="bbal-empty">No captured Last-10 diagnostics yet. They will appear on future prediction runs; existing historical rows are not retroactively fabricated.</td></tr>') + "</tbody></table></div></section>";
const marketStatsRows = Object.keys(allMarkets).map(k => {
const r = allMarkets[k];
const acc = r.wins + r.losses ? (r.wins / (r.wins + r.losses) * 100).toFixed(1) + "%" : "NaN";
return "<tr><td>" + bbALEscape(k) + "</td><td>" + r.logged + "</td><td>" + r.settled + "</td><td>" + r.noPlay + "</td><td>" + acc + "</td></tr>";
}).join("") || '<tr><td colspan="5" class="bbal-empty">Waiting for data.</td></tr>';
const changeRows = g_bbAL.changes.slice().reverse().slice(0, 20).map(c => {
const e = c.evidence || {};
return '<div class="bbal-change"><div><span class="bbal-change-type">' + bbALEscape(c.type || "CHANGE") + "</span><b>" + bbALEscape(c.scope || "global") + "</b></div><p>" + bbALEscape(c.oldValue == null ? "NaN" : JSON.stringify(c.oldValue)) + " <span>→</span> " + bbALEscape(c.newValue == null ? "NaN" : JSON.stringify(c.newValue)) + "</p><small>" + bbALEscape(new Date(c.at || Date.now()).toLocaleString()) + " · " + bbALEscape(c.reason || "Validated holdout promotion") + "</small>" + (e.holdoutN || e.distinctEvents ? "<small>evidence: " + bbALEscape(e.distinctEvents || e.holdoutN) + " holdout/events · delta " + bbALEscape(e.holdoutDelta == null ? e.meanMaeImprovement == null ? "NaN" : Number(e.meanMaeImprovement).toFixed(3) + " MAE" : Number(e.holdoutDelta).toFixed(3)) + " · lower CI " + bbALEscape(e.ciLow == null ? "NaN" : Number(e.ciLow).toFixed(3)) + "</small>" : "") + "</div>";
}).join("") || '<div class="bbal-empty">No automatic changes have passed validation yet. This is correct while the evidence is thin.</div>';
const modelRows = Object.keys(g_bbAL.models).sort().map(mk => {
const m = g_bbAL.models[mk];
if (!m) return "";
const v = m.validation || {};
return "<tr><td>" + bbALEscape(mk) + "</td><td>" + (m.enabled ? '<span class="bbal-result win">VALIDATED · RESEARCH</span>' : '<span class="bbal-result pending">OFF</span>') + "</td><td>" + (Number(m.n) || 0) + "</td><td>" + (v.holdoutN || "NaN") + "</td><td>" + (v.baselineMae == null ? "NaN" : Number(v.baselineMae).toFixed(2)) + "</td><td>" + (v.correctedMae == null ? "NaN" : Number(v.correctedMae).toFixed(2)) + "</td><td>" + (v.meanMaeImprovement == null ? "NaN" : Number(v.meanMaeImprovement).toFixed(2)) + "</td></tr>";
}).join("") || '<tr><td colspan="7" class="bbal-empty">Projection corrections remain inactive until chronological holdout tests prove they reduce forecast error.</td></tr>';
const thresholdRows = (g_bbAL.lastTrainingSummary.thresholdAnalyses || []).map(t => {
const status = t.status === "PROVEN" ? "win" : t.status === "HOLDOUT_FAILED" ? "loss" : "pending";
return "<tr><td>" + bbALEscape(t.bucket) + '</td><td><span class="bbal-result ' + status + '">' + bbALEscape(t.status) + "</span></td><td>" + (t.eventCount || 0) + "</td><td>" + (t.currentMultiplier == null ? bbALActiveMultiplier(t.bucket).toFixed(2) : Number(t.currentMultiplier).toFixed(2)) + "</td><td>" + (t.candidateMultiplier == null ? "NaN" : Number(t.candidateMultiplier).toFixed(2)) + "</td><td>" + (t.testDelta == null ? "NaN" : Number(t.testDelta).toFixed(3)) + "</td><td>" + bbALEscape(t.reason || "") + "</td></tr>";
}).join("") || '<tr><td colspan="7" class="bbal-empty">Threshold experiments begin once the market family has enough distinct, verified, pre-game settlements.</td></tr>';
const tunables = bbALConfigInventory();
const configRows = tunables.map(p => "<tr><td><b>" + bbALEscape(p.key) + "</b><small>" + bbALEscape(p.description) + "</small></td><td><code>" + bbALEscape(JSON.stringify(p.value)) + "</code></td><td><code>" + bbALEscape(JSON.stringify(p.runtime)) + "</code></td><td>" + bbALEscape(p.scope) + "</td><td>" + bbALEscape(p.min == null ? "NaN" : p.min) + " / " + bbALEscape(p.max == null ? "NaN" : p.max) + "</td></tr>").join("");
const recentPct = stats.wins + stats.losses ? (stats.wins / (stats.wins + stats.losses) * 100).toFixed(1) + "%" : "NaN";
const modeNotice = g_bbAL.mode === "GUARD" ? "Records continuously · tests corrections and thresholds on later games · everything learned here is research and changes no live pick." : g_bbAL.mode === "LEARN" ? "Records and evaluates everything, but does not alter live projections or promote thresholds." : "The ledger keeps recording and settling, but live learning effects and training are paused.";
bbALRefreshSizeEstimate();
const bytes = g_bbAL.storageBytesEstimate > 1024 * 1024 ? (g_bbAL.storageBytesEstimate / 1024 / 1024).toFixed(1) + " MB" : (g_bbAL.storageBytesEstimate / 1024).toFixed(0) + " KB";
