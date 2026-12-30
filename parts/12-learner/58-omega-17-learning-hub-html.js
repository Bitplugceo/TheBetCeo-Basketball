/* PART of index.html. Inside installBBOmega, piece 17 of 19. */
function rejectedLab() {
const all = allRowsRaw();
const sig = all.length + "|" + (S.lab.lastRunAt || 0) + "|" + all.filter(r => r && r.m && r.m.result).length + "|" + all.reduce((t, r) => Math.max(t, Date.parse(r && r.m && r.m.settledAt || "") || 0), 0) + "|" + cyrb53(JSON.stringify(all.map(({b, m}) => [ b.eventKey, b.eventDateMs, b.capturedAtMs, b.eventDateVerified, b.eventIdVerified, b.eventIdentityVerified, b.homeAwayReversedWarning, histCompetition(b).id, b.league, m.marketKey, m.gateClass, m.side, m.line, m.actualValue, m.result, m.settledAt ])));
if (_rejCache.sig === sig && _rejCache.out) return _rejCache.out;
const CLS = [ "THRESHOLD_BLOCK", "AUTO_PAUSE", "MARGIN_BLOCK", "FORM_H2H_BLOCK", "GRADE_BLOCK", "OTHER_NO_PLAY", "SAFETY_OR_DATA_BLOCK" ];
const MIN = 120, seen = {};
all.forEach(({m: m}) => {
const k = String(m && m.gateClass || "UNCLASSIFIED");
seen[k] = (seen[k] || 0) + 1;
});
const valid = all.filter(({b: b, m: m}) => String(m.marketKey || "").toLowerCase() !== "w_ou" && CLS.includes(String(m.gateClass)) && (m.side === "OVER" || m.side === "UNDER") && fin(m.line) && Number(m.line) > 0 && fin(m.actualValue) && fin(b.eventDateMs) && fin(b.capturedAtMs) && b.capturedAtMs < b.eventDateMs && b.eventDateVerified && b.eventIdVerified && b.eventIdentityVerified === true && !b.homeAwayReversedWarning && !!histCompetition(b).id && m.settledAt && Number.isFinite(Date.parse(m.settledAt)) && /^(WIN|LOSS|PUSH)$/i.test(String(m.result || "")));
const latest = latestPerEventMarket(valid);
const graded = latest.map(({b: b, m: m}) => ({
t: b.eventDateMs,
cls: String(m.gateClass),
mk: String(m.marketKey || "").toLowerCase(),
side: String(m.side).toUpperCase(),
competitionId: String(histCompetition(b).id),
league: factLeague(b.league),
res: gradeSide(m.side, m.line, m.actualValue),
eventKey: b.eventKey
})).filter(x => [ "WIN", "LOSS", "PUSH" ].includes(x.res)).sort((a, b) => a.t - b.t);
const stat = list => {
let w = 0, l = 0, p = 0;
list.forEach(x => {
if (x.res === "WIN") w++; else if (x.res === "LOSS") l++; else p++;
});
const n = w + l, wl = wilson(w, n, 1.96);
return {
n: n,
w: w,
l: l,
p: p,
hit: n ? w / n : null,
low: n ? wl[0] : null
};
};
const pocketsByKey = new Map;
graded.forEach(x => {
const key = [ x.league, x.competitionId, x.mk, x.cls ].join("|");
if (!pocketsByKey.has(key)) pocketsByKey.set(key, []);
pocketsByKey.get(key).push(x);
});
const pockets = Array.from(pocketsByKey.entries()).map(([key, list]) => ({
key: key,
s: stat(list)
})).filter(x => x.s.n >= 30 && x.s.low != null).sort((a, b) => b.s.low - a.s.low).slice(0, 12);
const rows = CLS.map(c => {
const list = graded.filter(x => x.cls === c), all_ = stat(list);
return {
cls: c,
total: seen[c] || 0,
all: all_,
status: all_.n >= MIN ? "REVIEW ONLY" : "GATHERING",
note: all_.n >= MIN ? "Descriptive only. Outcomes are separated by market and exact competition; rejected outcomes cannot by themselves promote a blocked prediction. Automatic promotion requires a verified pregame replay and independent chronological holdout." : all_.n + " of " + MIN + " graded, verified rejected events needed for descriptive review."
};
});
const rejectedRows = all.filter(({m}) => String(m && m.gateClass || "") !== "PLAY");
const isUnverified = ({b, m}) => !CLS.includes(String(m.gateClass)) || !fin(b.eventDateMs) || !fin(b.capturedAtMs) || !(b.capturedAtMs < b.eventDateMs) || !b.eventDateVerified || !b.eventIdVerified || b.eventIdentityVerified !== true || b.homeAwayReversedWarning || !histCompetition(b).id || !m.settledAt || !Number.isFinite(Date.parse(m.settledAt)) || !/^(WIN|LOSS|PUSH)$/i.test(String(m.result || ""));
const unverified = rejectedRows.filter(isUnverified).length;
const ungradable = rejectedRows.filter(r => !isUnverified(r) && (String(r.m.marketKey || "").toLowerCase() === "w_ou" || !(r.m.side === "OVER" || r.m.side === "UNDER") || !fin(r.m.line) || Number(r.m.line) <= 0 || !fin(r.m.actualValue))).length;
const out = {
at: nowMs(),
gradedRows: graded.length,
unverifiedRows: unverified,
ungradableRows: ungradable,
duplicateRows: valid.length - latest.length,
rows: rows,
pockets: pockets,
min: MIN,
note: "Graded from the line and the final score only."
};
_rejCache = {
sig: sig,
out: out
};
return out;
}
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
function bbOmegaSettleCoverageSection(row, sec, esc) {
const st = window.bbALGetState ? window.bbALGetState() : null;
const batches = st && Array.isArray(st.batches) ? st.batches : [];
const grace = typeof SETTLE_GRACE_MS === "number" ? SETTLE_GRACE_MS : 72e5;
const now = Date.now();
const byEv = new Map;
let pendingRecords = 0, noteRecords = 0;
const noted = new Set;
const gameId = (b, i) => String(b.eventId || b.eventKey || b.id || "no id " + i);
(Array.isArray(batches) ? batches : []).forEach((b, bi) => {
if (!b || !Array.isArray(b.markets)) return;
b.markets.forEach(m => {
if (!m || m.result) return;
if (m.settlementNote) {
const nk = [ b.eventId || b.eventKey || b.id || "", m.marketKey || "", m.line == null ? "" : Number(m.line) ].join("|");
const own = nk + "|" + gameId(b, bi) + "|" + (m.side || "");
if (!noted.has(own)) { noted.add(own); noteRecords++; }
return;
}
pendingRecords++;
const evKey = gameId(b, bi);
const mk = String(m.marketKey || "");
const ln = m.line != null && Number.isFinite(Number(m.line)) ? Number(m.line) : null;
let ev = byEv.get(evKey);
if (!ev) {
ev = {
league: String(b.league || "?"),
a: String(b.teamAName || "?"),
b: String(b.teamBName || "?"),
t: Number(b.eventDateMs) || 0,
seen: new Set,
records: 0,
noLine: 0
};
byEv.set(evKey, ev);
}
if (!(ev.t > 0) && Number(b.eventDateMs) > 0) ev.t = Number(b.eventDateMs);
if (ev.league === "?" && b.league) ev.league = String(b.league);
const dedupe = mk + "|" + String(m.side || "") + "|" + ln;
if (ev.seen.has(dedupe)) return;
ev.seen.add(dedupe);
ev.records++;
if (ln == null) ev.noLine++;
});
});
if (!pendingRecords && !noteRecords) return sec("settleCoverage", "Settlement coverage (waiting games)", "", "Nothing is waiting for settlement.");
let waitingEvents = 0, inGraceEvents = 0, laterEvents = 0, noTimeEvents = 0, waitingRecords = 0, oldest = 0;
const leagues = new Map;
byEv.forEach(ev => {
const past = ev.t > 0 && now - ev.t >= grace;
if (!past) {
if (!(ev.t > 0)) noTimeEvents++; else if (ev.t > now) laterEvents++; else inGraceEvents++;
return;
}
waitingEvents++;
waitingRecords += ev.records;
if (!oldest || ev.t < oldest) oldest = ev.t;
let L = leagues.get(ev.league);
if (!L) leagues.set(ev.league, L = {
events: 0,
records: 0,
oldest: 0
});
L.events++;
L.records += ev.records;
if (!L.oldest || ev.t < L.oldest) L.oldest = ev.t;
});
let armed = false;
try {
armed = Number(localStorage.getItem("BB_SETTLE_SERVER_ENABLE_AT_V1") || 0) > 0;
} catch (_eL) {}
let body = row("Events still waiting (past settle grace)", waitingEvents) + row("Market records waiting on a final result", waitingRecords) + row("No source has the result (removed after 7 days)", noteRecords) + row("In settle grace window (kickoff under 2h ago)", inGraceEvents) + row("Not started yet", laterEvents) + (noTimeEvents ? row("Without a start time", noTimeEvents) : "") + row("Oldest waiting kickoff", oldest ? esc(new Date(oldest).toLocaleString()) : "\u2013") + row("24/7 Worker settler", armed ? "armed on this device \u00b7 fewest tries first, then the newest game \u00b7 works with the app closed" : "NOT ARMED \u2014 reload the app once to arm it");
const lgRows = Array.from(leagues.entries()).sort((x, y) => y[1].records - x[1].records).slice(0, 12).map(pair => row(esc(pair[0]), pair[1].events + " game(s) \u00b7 " + pair[1].records + " record(s) \u00b7 oldest " + esc(new Date(pair[1].oldest).toLocaleString())));
const blockReasons = {};
(Array.isArray(batches) ? batches : []).forEach(b => {
if (!b || !Array.isArray(b.markets)) return;
b.markets.forEach(m => {
const r = m && !m.result && !m.settlementNote && m.settleBlockReason;
if (r) blockReasons[r] = (blockReasons[r] || 0) + 1;
});
});
const blockRows = Object.entries(blockReasons).sort((x, y) => y[1] - x[1]).slice(0, 6).map(pair => row("gate: " + esc(pair[0]), pair[1])).join("");
if (blockRows) body += '<div class="muted" style="margin-top:6px">Settlement gate blocks (diagnostic \u2014 nothing is closed or faked by these):</div>' + blockRows;
if (lgRows.length) body += '<div class="muted" style="margin-top:6px">Waiting by league (top 12):</div>' + lgRows.join("");
body += '<div class="muted" style="margin-top:6px">Pending records settle from ESPN/SportRadar final results that the 24/7 Worker collects (up to 3 games every 20 seconds); the app then grades them. Records with no bookmaker line are deleted permanently by the no-line purge. Nothing is invented for games the feeds never cover.</div>';
return sec("settleCoverage", "Settlement coverage (waiting games)", body, "Nothing is waiting for settlement.");
}
