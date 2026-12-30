/* PART of index.html. Inside installBBAutonomousLearner, piece 26 of 26. */
function bbBrApply(picks, league, meta) {
if (g_bbAL.mode !== "GUARD" || !Array.isArray(picks) || !bbBr.seg) return;
const traps = new Map(bbBr.seg.filter(s => s.status === "TRAP").map(s => [ s.k, s ]));
picks.forEach(p => {
try {
if (!p || /^(NO PLAY|NAN)$/i.test(String(p.pick || "NO PLAY"))) return;
const mk = bbALLegacyMarketKey(String(p.marketKey || "").toLowerCase()), s = bbALBuildSampleFromPick(p, league, meta), a = bbALNormalizeName(s.teamAName), c = bbALNormalizeName(s.teamBName);
const side = String(bbALInferSide(Object.assign({}, p, {
marketKey: mk
}), s.teamAName, s.teamBName, s.roleA) || "").toUpperCase();
if (!side) return;
const lg = bbALNormalizeName(league), pair = bbALPairKey({ marketKey: mk, league: league, competitionId: s.competitionId,
teamAName: s.teamAName,
teamBName: s.teamBName
});
const _trapTeams = typeof BB_AL_TEAM_MARKETS === "object" && BB_AL_TEAM_MARKETS && BB_AL_TEAM_MARKETS.has(mk) ? [ mk.endsWith("team_b") ? c : a ] : [ a, c ];
const hit = _trapTeams.map(t => "Team|" + t + "|" + mk + "|" + side).concat([ "League|" + lg + "|" + mk + "|" + side, pair ? "Matchup|" + pair + "|" + mk + "|" + side : "" ]).find(k => k && traps.has(k));
const why = hit ? "validated trap " + hit.replace(/\|/g, " · ") : "";
if (!why) return;
p.bbALOriginalPick = p.bbALOriginalPick || String(p.pick);
p.bbBrainVeto = why;
if (typeof forcePickNoPlayWithNote === "function") forcePickNoPlayWithNote(p, "Brain veto — " + why); else {
p.pick = p.displayPick = p.bufferedPickText = "NO PLAY";
bbSetFinalConfidenceGrade(p, null);
p.isLock = false;
p.lockRestricted = true;
p.noPlayReason = "Brain veto — " + why;
p.whyPick = p.noPlayReason;
}
bbSetFinalConfidenceGrade(p, null);
p.noPlay = true;
} catch (_e) {}
});
}
const bbBrCss = `\n.bbbr{font:14px/1.45 system-ui,sans-serif;color:#e8eefc;display:grid;gap:12px;padding:2px}.bbbr h2{margin:0;font-size:22px}.bbbr .hero{background:linear-gradient(135deg,#0b2a4a,#1b1146);border:1px solid #2e4a7a;border-radius:18px;padding:16px}.bbbr .eyebrow{font-size:11px;letter-spacing:.14em;color:#7dd3fc;text-transform:uppercase;font-weight:700}.bbbr .grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}.bbbr .k{background:#0f172a;border:1px solid #243049;border-radius:14px;padding:12px}.bbbr .k b{display:block;font-size:24px}.bbbr .k span{font-size:11px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em}.bbbr .sec{background:#0f172a;border:1px solid #243049;border-radius:16px;padding:12px}.bbbr .sec h3{margin:0 0 8px;font-size:15px}.bbbr .row{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #1e293b;font-size:12.5px}.bbbr .row:first-of-type{border-top:0}.bbbr .tag{font-size:10px;font-weight:800;padding:2px 7px;border-radius:99px;white-space:nowrap}.bbbr .TRAP,.bbbr .bad{background:#7f1d1d;color:#fecaca}.bbbr .POCKET,.bbbr .good{background:#14532d;color:#bbf7d0}.bbbr .WATCH,.bbbr .mid{background:#713f12;color:#fde68a}.bbbr .bar{height:8px;background:#1e293b;border-radius:9px;overflow:hidden}.bbbr .bar i{display:block;height:100%;background:linear-gradient(90deg,#22d3ee,#34d399)}.bbbr button{background:#38bdf8;color:#04121f;border:0;border-radius:12px;padding:11px;font-weight:800;width:100%}.bbbr .muted{color:#94a3b8;font-size:12px}\n  `;
function bbBrRender() {
const E = bbALEscape, pct = v => v == null ? "NaN" : (v * 100).toFixed(1) + "%", st = bbBr.stats || {}, run = bbBr.run || {};
const seg = bbBr.seg || [], traps = seg.filter(s => s.status === "TRAP"), pockets = seg.filter(s => s.status === "POCKET"), watch = seg.filter(s => s.status === "WATCH").slice(0, 6);
const line = s => '<div class="row"><span>' + E(s.k.replace(/\|/g, " · ")) + '<br><span class="muted">' + s.w + "/" + s.n + " · 99% range " + pct(s.lo) + "NaN" + pct(s.hi) + " · early " + pct(s.er) + " / late " + pct(s.lr) + '</span></span><span class="tag ' + s.status + '">' + s.status + " " + pct(s.rate) + "</span></div>";
const sec = (t, body, empty) => '<div class="sec"><h3>' + t + "</h3>" + (body || '<div class="muted">' + empty + "</div>") + "</div>";
const pctDone = run.total ? Math.round(100 * (run.done || 0) / run.total) : run.completedAt ? 100 : 0, cr = bbBr.coldRule;
return "<style>" + bbBrCss + '</style><div class="bbbr"><div class="hero"><div class="eyebrow">Basketball intelligence · autonomous brain v2</div><h2>Self-driving backtester</h2><p class="muted">Re-grades every settled decision, hunts traps and pockets by team, league, matchup, edge size and confidence, validates each on a chronological split, and records what separately validated market-specific trap evidence would have vetoed (shadow only: live picks are never changed); team betting-pick streaks are never treated as team form. Runs by itself, resumes after interruption.</p><div class="bar"><i style="width:' + pctDone + '%"></i></div><p class="muted">' + (run.running ? "Backtesting… " + (run.done || 0) + "/" + (run.total || 0) : run.error ? "Last run error: " + E(run.error) : run.completedAt ? "Last full backtest " + new Date(run.completedAt).toLocaleString() : "Waiting for the next automatic learning cycle") + '</p>' + (window.bbIRProgressStripHtml ? window.bbIRProgressStripHtml() : "") + '<button onclick="window.bbCopyEntireLearningPage&&window.bbCopyEntireLearningPage(this)">Copy entire Learning page</button> <button onclick="window.bbDownloadEntireLearningPage&&window.bbDownloadEntireLearningPage(this)">Download entire page (.txt)</button></div>' + '<div class="grid"><div class="k"><span>Decisions backtested</span><b>' + (st.rows || 0) + '</b></div><div class="k"><span>Overall hit rate</span><b>' + (st.rows ? pct(st.wins / st.rows) : "NaN") + '</b></div><div class="k"><span>Validated traps</span><b>' + traps.length + '</b></div><div class="k"><span>Validated pockets</span><b>' + pockets.length + "</b></div></div>" + function() {
const c = bbBrCapAudit();
const row = (a, b) => '<div class="row"><span>' + a + "</span><span>" + b + "</span></div>";
return sec("Recording check (live predictions)", c.runs ? row("Live runs saved", c.runs + " (" + c.events + " games)") + row("From Auto Parlay", c.parlay) + row("Saved in last 24h", c.last24) + row("Markets recorded", c.markets + " (" + c.noPlay + " NO PLAY)") + row("Saved before kickoff, verified", c.preKick) + row("Last saved", c.last ? new Date(c.last).toLocaleString() : "NaN") + row("Imported history (not live)", c.legacy) : "", "⚠ No live prediction runs are saved yet. " + c.legacy + " records are imported history only.");
}() + sec("Traps (shadow veto: recorded, never applied to live picks)", traps.slice(0, 10).map(line).join(""), "None proven yet. A trap needs ≥12 results, a 99% bound under 50%, and the same weakness in the later 30% of its games.") + sec("Pockets (proven strengths)", pockets.slice(0, 10).map(line).join(""), "None proven yet. Needs ≥20 results with a 99% lower bound above 52.4%.") + sec("Historical pick-streak diagnostic (not a team-form rule)", cr ? '<div class="row"><span>After a team won ≤1 of its last 5 graded picks, the next pick won ' + cr.w + "/" + cr.n + " (" + pct(cr.rate) + ')</span><span class="tag ' + (cr.valid ? "TRAP" : "WATCH") + '">' + (cr.valid ? "DIAGNOSTIC ONLY" : "WATCH") + "</span></div>" : "", "Not computed yet.") + sec("Watch list", watch.map(line).join(""), "Nothing leaning yet.") + sec("Config lab (natural experiments)", (bbBr.cfg || []).map(c => '<div class="row"><span>' + E(c.key) + '<br><span class="muted">best ' + E(c.best) + " " + pct(c.bestRate) + " (n" + c.bestN + ") vs " + E(c.worst) + " " + pct(c.worstRate) + " (n" + c.worstN + ')</span></span><span class="tag ' + (c.proven ? "POCKET" : "WATCH") + '">' + (c.proven ? "PROPOSE" : "UNPROVEN") + "</span></div>").join(""), "Needs history recorded under at least two different values of the same setting, 30+ results each.") + sec("Engine change tracker", (bbBr.eras || []).slice().reverse().slice(0, 4).map(e => '<div class="row"><span>' + new Date(e.at).toLocaleDateString() + " · " + E(e.gen.slice(0, 40)) + '<br><span class="muted">' + (e.diffs.length ? E(e.diffs.slice(0, 4).join(" | ")) : "baseline") + "</span></span></div>").join("") + (bbBr.eraStats || []).map(e => '<div class="row"><span class="muted">era ' + E(e.k) + "</span><span>" + e.n + " · " + pct(e.rate) + "</span></div>").join(""), "No fingerprint yet.") + sec("Bug watchdog (" + (bbBr.diagTotal || 0) + " findings)", (bbBr.diag || []).slice(0, 6).map(d => '<div class="row"><span>' + E(d) + "</span></div>").join(""), "No grading mismatches or edge/side contradictions found in stored history.") + sec("Brain log", (bbBr.log || []).slice(0, 5).map(l => '<div class="row"><span class="muted">' + E(l) + "</span></div>").join(""), "Empty.") + "</div>";
}
function bbBrRepairLegacyActuals() {
let fixed = 0;
const touched = [], tracked = new Map, tracker = bbALGetLegacyTrackerState();
[ tracker && tracker.activePicks, tracker && tracker.archivedPicks ].forEach(list => (Array.isArray(list) ? list : []).forEach(p => {
if (p && p.pickId) tracked.set(String(p.pickId), p);
}));
g_bbAL.batches.forEach(b => {
/* Design: a second half never holds overtime; rows graded with it before are graded once more with the number without it. */
(b && Array.isArray(b.markets) ? b.markets : []).forEach(m => {
if (!m || String(m.marketKey || "").toLowerCase() !== "h2" || !m.overtimePlayed || !bbStrictFinite(m.actualValueRegulation) || Number(m.actualValueRegulation) === Number(m.actualValue)) return;
m.actualValueBeforeRepair = m.actualValue;
m.actualValue = Number(m.actualValueRegulation);
m.result = bbALScoreResult(bbALFrozenSnapshotMarket(b, m) || m, m.actualValue) || m.result;
fixed++;
touched.push(b);
});
if (!b || b.source !== "legacy-tracker-import" || !b.markets || !b.markets[0]) return;
const m = b.markets[0], mk = String(m.marketKey || "").toLowerCase();
const saved = b.sourceSnapshots && b.sourceSnapshots.legacyTrackedPick, live = tracked.get(String(b.fixtureMeta && b.fixtureMeta.originalPickId || ""));
const teamOrMargin = /^((h1_)?team_[ab]|winner|handicap)$/.test(mk);
if (teamOrMargin ? m.actualValue != null || !window.BBEvidence : !/^(q[1-4]|h2)$/.test(mk)) return;
const orig = teamOrMargin ? saved || live : saved;
if (!orig) return;
const got = teamOrMargin ? window.BBEvidence.pickActual(orig, m) || live && window.BBEvidence.pickActual(live, m) : null;
if (got && got.why) m.actualValueWhy = got.why;
const nv = teamOrMargin ? got && got.value : bbALLegacyActualValue(orig, mk, b.roleA);
if (nv != null && nv !== m.actualValue) {
m.actualValueBeforeRepair = m.actualValue;
m.actualValue = nv;
fixed++;
touched.push(b);
}
});
if (fixed) {
bbALInvalidateCaches(true);
/* Design: Saved on this device only; the server's learner job reads the same numbers back by itself. */
touched.forEach(b => bbALPutBatch(b));
bbALSaveMeta();
bbBrLog("Read back the result number of " + fixed + " older picks from their saved score.");
bbBrSave();
}
return fixed;
}
function bbBrCapAudit() {
const live = g_bbAL.batches.filter(b => b && !b.source), day = Date.now() - 864e5;
const mk = live.reduce((a, b) => a + (b.markets || []).length, 0), np = live.reduce((a, b) => a + (b.markets || []).filter(m => m.decision === "NO PLAY").length, 0);
return {
runs: live.length,
events: new Set(live.map(b => b.eventKey)).size,
markets: mk,
noPlay: np,
last24: live.filter(b => b.capturedAtMs >= day).length,
parlay: live.filter(b => b.origin === "auto_parlay").length,
preKick: live.filter(b => b.eventIdVerified && b.eventDateMs && b.capturedAtMs < b.eventDateMs).length,
last: live.reduce((m, b) => Math.max(m, b.capturedAtMs || 0), 0),
legacy: g_bbAL.batches.length - live.length
};
}
window.bbBrain = {
run: bbBrRun,
state: bbBr,
render: bbBrRender,
repair: bbBrRepairLegacyActuals
};
window.__bbLegacyLedgerRenderCache = window.__bbLegacyLedgerRenderCache || {
html: null,
revision: -1,
promise: null
};
window.bbLegacyLedgerEnsureLoaded = function(details, force) {
const d = details || document.getElementById("bbLegacyLedgerDetails");
const currentHost = () => document.getElementById("bbLegacyLedgerContent");
let host = currentHost();
if (!host) return Promise.resolve(false);
if (!force && (!d || d.open !== true)) return Promise.resolve(false);
const cache = window.__bbLegacyLedgerRenderCache;
const revision = Number(window.__bbLegacyLedgerRevision) || 0;
const attach = () => {
const liveHost = currentHost();
if (!liveHost || !liveHost.isConnected) return false;
const nowRevision = Number(window.__bbLegacyLedgerRevision) || 0;
if (cache.html == null || cache.revision !== nowRevision) {
cache.html = bbRenderLearnerPage();
cache.revision = nowRevision;
}
liveHost.innerHTML = cache.html;
liveHost.dataset.loaded = "1";
liveHost.dataset.loading = "0";
liveHost.removeAttribute("aria-busy");
return true;
};
if (host.dataset.loaded === "1" && cache.revision === revision) return Promise.resolve(true);
if (cache.promise) return cache.promise.then(() => attach()).catch(() => false);
host.dataset.loading = "1";
host.setAttribute("aria-busy", "true");
cache.promise = Promise.resolve(window.__bbALBridge && window.__bbALBridge.init ? window.__bbALBridge.init() : null).then(() => new Promise(resolve => {
const defer = typeof requestAnimationFrame === "function" ? requestAnimationFrame : fn => setTimeout(fn, 0);
defer(() => {
try {
resolve(attach());
} catch (e) {
const liveHost = currentHost();
if (liveHost) {
liveHost.textContent = "Legacy ledger failed to render: " + String(e && e.message || e);
liveHost.dataset.loading = "0";
liveHost.removeAttribute("aria-busy");
}
resolve(false);
}
});
})).finally(() => {
cache.promise = null;
});
return cache.promise;
};
window.renderConfigsPanel = function() {
const panel = document.getElementById("trackerAnalyticsPanel");
if (!panel) return;
try {
if (typeof syncTrackerModalView === "function") syncTrackerModalView();
} catch (_e) {}
try {
panel.classList.remove("tracker-hidden");
} catch (_e) {}
if (panel.style) panel.style.display = "block";
panel.innerHTML = bbBrRender() + '<details id="bbLegacyLedgerDetails" style="margin-top:12px;border:1px solid #2e4a7a;background:#0f172a" ontoggle="if(this.open&&window.bbLegacyLedgerEnsureLoaded)window.bbLegacyLedgerEnsureLoaded(this,false)"><summary style="color:#7dd3fc;padding:12px 10px;min-height:46px;display:flex;align-items:center;cursor:pointer;touch-action:manipulation;user-select:none;-webkit-tap-highlight-color:transparent">Full learning ledger (results and history)</summary><div id="bbLegacyLedgerContent" style="padding:8px 0">Open to load the full legacy ledger.</div></details>';
};
function bbBrTick() {
try {
if (!g_bbAL.batches.length || bbBrBusy) return;
if (typeof window.bbBgOk === "function" && !window.bbBgOk()) return;
if (window.bbHeavy.busy() && window.bbHeavy.owner() !== "brain") return;
const __rev = Number(window.__bbLegacyLedgerRevision) || 0, __now = Date.now();
if (!bbBr.run.running && __rev === bbBrLastRev && __now - bbBrLastFpAt < 3e5) return;
bbBrLastRev = __rev;
bbBrLastFpAt = __now;
const sig = bboHash(JSON.stringify(bbBrRows().map(({ batch: b, market: m }) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.teamAName, b.teamBName, b.league, b.competitionId, m.marketKey, m.side, m.decision, m.result, m.actualValue, m.line, m.edge, m.baseThreshold, m.confidence, m.configFingerprint, m.modelVersion, m.appliedCorrection ]))) + "|" + bbBrEngineFp().fp;
if (bbBr.run.running || sig !== bbBr.sigFull) {
bbBr.sigFull = sig;
bbBrRun(false);
}
} catch (_e) {}
}
setTimeout(function() {
bbALInit().then(function() {
setTimeout(function() {
try {
bbBrRepairLegacyActuals();
} catch (_e) {}
bbBrTick();
}, 3500);
setInterval(bbBrTick, 6e4);
});
}, 0);
bbALInit().then(() => {
if (bbALPendingWrites.length) {
const pending = bbALPendingWrites.splice(0);
pending.forEach(b => bbALPutBatch(b));
}
if (g_bbAL.batches.length) {
bbALScheduleTraining();
}
bbALScheduleLegacyMigration();
});
})();
