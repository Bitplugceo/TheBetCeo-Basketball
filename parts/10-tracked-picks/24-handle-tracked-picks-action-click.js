/* PART of index.html. */
function hideTrackerDeleteConfirm(result) {
const overlay = document.getElementById("trackerDeleteConfirm");
if (overlay) {
overlay.classList.remove("open");
overlay.setAttribute("aria-hidden", "true");
}
g_trackerIgnoreBackdropUntil = Date.now() + 700;
const resolver = g_trackerDeleteConfirmResolver;
g_trackerDeleteConfirmResolver = null;
if (typeof resolver === "function") resolver(!!result);
}
function showTrackerDeleteConfirm(pickName, matchName) {
return new Promise(resolve => {
const overlay = document.getElementById("trackerDeleteConfirm");
const textEl = document.getElementById("trackerDeleteConfirmText");
const msg = `Are you sure you want to permanently delete "${pickName}" for ${matchName}?`;
if (!overlay || !textEl) {
const ok = window.confirm(msg);
g_trackerIgnoreBackdropUntil = Date.now() + 700;
resolve(ok);
return;
}
if (typeof g_trackerDeleteConfirmResolver === "function") {
g_trackerDeleteConfirmResolver(false);
}
g_trackerDeleteConfirmResolver = resolve;
textEl.textContent = msg;
overlay.classList.add("open");
overlay.setAttribute("aria-hidden", "false");
g_trackerIgnoreBackdropUntil = Date.now() + 864e5;
});
}
function applyTrackedPickDeletion(signature) {
const pools = [ AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks ];
let pick = null;
for (const arr of pools) {
if (!Array.isArray(arr)) continue;
pick = arr.find(p => collectTrackedPickKeys(p).includes(signature));
if (pick) break;
}
const keys = collectTrackedPickKeys(pick, signature);
lockDeletedPickKeys(keys);
bbTk3QueueDelete(pick, keys);
const deleted = AppState.tracker.state.deletedSignatures || [];
AppState.tracker.state.activePicks = (AppState.tracker.state.activePicks || []).filter(p => !isPickDeleted(p, deleted));
AppState.tracker.state.archivedPicks = (AppState.tracker.state.archivedPicks || []).filter(p => !isPickDeleted(p, deleted));
AppState.tracker.state.updatedAt = (new Date).toISOString();
rebuildTrackerStats();
return {
pick: pick,
keys: keys
};
}
async function deleteTrackedPickBySignature(signature) {
if (!signature) return false;
const pools = [ AppState.tracker.state.activePicks, AppState.tracker.state.archivedPicks ];
let pick = null;
for (const arr of pools) {
if (!Array.isArray(arr)) continue;
pick = arr.find(p => collectTrackedPickKeys(p).includes(signature));
if (pick) break;
}
if (!pick) return false;
const pickName = pick.predictionText || "this prediction";
const matchName = `${pick.homeTeam && (pick.homeTeam !== "—" && pick.homeTeam !== "NaN") ? pick.homeTeam : "A"} vs ${pick.awayTeam && (pick.awayTeam !== "—" && pick.awayTeam !== "NaN") ? pick.awayTeam : "B"}`;
const ok = await showTrackerDeleteConfirm(pickName, matchName);
if (!ok) return false;
g_trackerDeleteInFlight = true;
try {
applyTrackedPickDeletion(signature);
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
await forceTrackerSaveNow();
if (typeof renderTrackedPicks === "function") renderTrackedPicks();
trackerDebug("tracked pick deleted permanently", {
signature: signature,
pickName: pickName,
matchName: matchName
});
return true;
} catch (err) {
console.error("[BB Engine] deleteTrackedPickBySignature failed", err);
return false;
} finally {
g_trackerDeleteInFlight = false;
}
}
/* the name of a pick inside a button: half letters are packed, an apostrophe too; what can not be read back is used as it is */
function bbSigEncode(s) { return encodeURIComponent(String(s == null ? "" : s).replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, m => "\uE000" + m.charCodeAt(0).toString(16) + "\uE001")).replace(/'/g, "%27"); }
function bbSigDecode(s) { try { return decodeURIComponent(String(s || "")).replace(/\uE000(d[89a-f][0-9a-f]{2})\uE001/g, (_m, h) => String.fromCharCode(parseInt(h, 16))); } catch (_e) { return String(s || ""); } }
function handleTrackedPicksActionClick(event) {
const target = event?.target;
if (!target) return;
const deleteBtn = target.closest?.(".tracker-delete-pick-btn");
if (deleteBtn) {
event.preventDefault();
event.stopPropagation();
if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
const encoded = deleteBtn.getAttribute("data-sig") || "";
let sig = "";
try {
sig = encoded ? bbSigDecode(encoded) : "";
} catch (decodeErr) {
sig = encoded;
}
if (sig) {
deleteTrackedPickBySignature(sig).catch(err => {
console.error("[BB Engine] delete click failed", err);
});
}
return;
}
const dispToggle = target.closest?.(".tracker-disp-toggle");
if (dispToggle) {
const pid = dispToggle.dataset.pid || "";
const encodedSettleSig = dispToggle.getAttribute("data-settle-sig") || "";
let settleSig = "";
try {
settleSig = encodedSettleSig ? bbSigDecode(encodedSettleSig) : "";
} catch (_decodeOpenSig) {
settleSig = encodedSettleSig;
}
if (pid) {
window.__bbTrackerOpenSettle = window.__bbTrackerOpenSettle || {};
if (encodedSettleSig) window.__bbTrackerOpenSettle[encodedSettleSig] = true;
dispToggle.style.display = "none";
const actEl = document.getElementById("act-" + pid);
if (actEl) actEl.style.display = "flex";
}
return;
}
const customBtn = target.closest?.(".tracker-custom-settle-btn");
if (customBtn) {
const encoded = customBtn.getAttribute("data-sig") || "";
const sig = encoded ? bbSigDecode(encoded) : "";
if (sig) settleTrackedPickManualFull(sig);
return;
}
const settledEdit = target.closest?.(".tracker-settled-edit-btn");
if (settledEdit) {
const encoded = settledEdit.getAttribute("data-sig") || "";
const sig = encoded ? bbSigDecode(encoded) : "";
if (sig) settleTrackedPickManualFull(sig);
return;
}
const btn = target.closest?.(".tracker-settle-btn");
if (!btn) return;
const resultStatus = String(btn.getAttribute("data-manual-settle") || "").toLowerCase();
const encodedSig = String(btn.getAttribute("data-sig") || "");
const signature = encodedSig ? bbSigDecode(encodedSig) : "";
if (!signature || ![ "win", "loss", "push" ].includes(resultStatus)) return;
btn.disabled = true;
const settle = async () => {
g_manualSettleInFlight = true;
try {
const ok = await settleTrackedPick(signature, resultStatus);
if (!ok) {
trackerDebug("manual settle did not apply", {
signature: signature,
result: resultStatus
});
}
} finally {
g_manualSettleInFlight = false;
}
};
settle().catch(err => {
console.error("[BB Engine] manual settle failed", err);
trackerDebug("manual settle failed", {
error: String(err?.message || err),
result: resultStatus
});
}).finally(() => {
btn.disabled = false;
});
}
/* LOCKED INPUT bbEspnNotPlayed: owner order, do not change. */
function bbEspnNotPlayed(status) {
try {
var t = status && typeof status === "object" && status.type || status || {};
var name = String(typeof t === "string" ? t : t.name || t.state || "").toUpperCase();
var desc = String(typeof t === "object" ? t.description || t.shortDetail || "" : "").toUpperCase();
var invalid = /POSTPONED|CANCEL|SUSPEND|ABANDON|FORFEIT|DELAY|WALKOVER|VOID|NO[ _-]?CONTEST|NOT[ _-]?PLAYED/;
return invalid.test(name) || invalid.test(desc);
} catch (_e) {
return true;
}
}
/* END LOCKED INPUT */
/* Design: A part of a running game is settled early only when the feed gave the same score of that part in two reads at least a minute apart, or at the first read when the
   next part has points already and all part scores add up to the total. When the final is there, every early result is worked out again from it and corrected. */
const BB_EARLY_GAP_MS = 6e4, BB_EARLY_SOURCES = new Set([ "api_period_live", "api_period", "api_line_live" ]), g_bbEarlySeen = new Map, g_bbFinalAsked = new Map;
function bbEarlySure(eventId, marketKey, competition, league, at) {
const id = String(eventId || ""), mk = String(marketKey || "").toLowerCase(), now = Number(at) || Date.now();
/* in a game of two halves the first half is the first score of the list, not the first two */
const halves = !!league && getLeagueRegulationPeriods(league) === 2;
const upTo = /^q1/.test(mk) ? 1 : /^q[2-4]$/.test(mk) ? Number(mk.charAt(1)) : mk === "h1" || mk.startsWith("h1_") ? halves ? 1 : 2 : 0;
const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
if (!id || !upTo || comps.length < 2) return false;
const num = v => v && typeof v === "object" ? v.value ?? v.displayValue : v;
const sig = [ "home", "away" ].map((side, i) => {
const c = comps.find(x => x && x.homeAway === side) || comps[i], ls = Array.isArray(c.linescores) ? c.linescores.slice(0, upTo).map(num) : [];
return ls.length < upTo ? ls.concat("total " + num(c.score)).join(",") : ls.join(",");
}).join("|");
const _g = bbLiveGame(competition, league), _r = _g && _g.read(1, upTo);
if (_r && _r.firm) return true;
const key = id + ":" + upTo, seen = g_bbEarlySeen.get(key);
if (!seen || seen.sig !== sig) {
if (g_bbEarlySeen.size > 600) g_bbEarlySeen.delete(g_bbEarlySeen.keys().next().value);
g_bbEarlySeen.set(key, { sig: sig, at: now });
window.Decided.again(now + BB_EARLY_GAP_MS);
return false;
}
return now - seen.at >= BB_EARLY_GAP_MS;
}
function bbLiveGame(competition, league) {
const cs = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
const h = cs.find(c => c && c.homeAway === "home") || cs[0], a = cs.find(c => c && c.homeAway === "away") || cs[1];
if (!h || !a || h === a) return null;
return window.Decided.game({ part: competition.status && competition.status.period, h: h.linescores || [], a: a.linescores || [], H: h.score, A: a.score, of: getLeagueRegulationPeriods(league || "") || 0 });
}
/* Design: the points that count for a pick in a running game, always the smaller of the two books (total, sum of the quarters): null when it can not be said for sure.
   A first half or a quarter that has ended is not judged here but by isPickPeriodComplete; over is true only for the second half and the last quarter when overtime is played. */
function bbCountNow(pick, competition) {
if (!pick || !competition || pick.nowOff === true || bbEspnNotPlayed(competition.status) || bbIsCompetitionFinalStatus(competition) || !isEspnCompetitionLive(competition.status).live) return null;
const mk = String(pick.marketKey || "").toLowerCase(), lg = pick.league || "", of = getLeagueRegulationPeriods(lg);
if (!getLeagueMarketEligibility(lg, mk).playable || !bbCompetitionMatchesTrackedPick(pick, competition)) return null;
const g = bbLiveGame(competition, lg);
if (!g) return null;
const q = /^q([1-4])(?:_team_[ab])?$/.exec(mk), half = of === 2 ? 1 : 2;
let r = null;
if (/^(ft|team_a|team_b)$/.test(mk)) r = g.total();
else if (of !== 2 && of !== 4) return null;
else if (/^h1(_team_[ab])?$/.test(mk)) r = g.read(1, half);
else if (mk === "h2") r = g.read(half + 1, of);
else if (q && of === 4) r = g.read(Number(q[1]), Number(q[1]));
else if (mk === "hq" && of === 4) r = [ 1, 2, 3, 4 ].map(i => g.read(i, i)).filter(Boolean).sort((x, y) => y.n - x.n)[0] || null;
if (!r) return null;
const over = r.over && (mk === "h2" || mk === "q4") && g.extra(), team = /team_([ab])$/.exec(mk);
const cs = competition.competitors, h = cs.find(c => c && c.homeAway === "home") || cs[0], a = cs.find(c => c && c.homeAway === "away") || cs[1];
/* which side is Team A: the same reading as for the final */
const sl = bbPeriodScorelineForPick(Object.assign({}, pick, { marketKey: "ft" }), { competitors: [ Object.assign({}, h, { homeAway: "home", score: r.h }), Object.assign({}, a, { homeAway: "away", score: r.a }) ] });
if (team && !sl) return null;
return { n: team ? team[1] === "a" ? sl.a : sl.b : r.n, over: over, firm: over && r.firm, text: sl ? sl.text : "" };
}
function bbTotalSide(pick) {
const s = String(pick && pick.side != null ? pick.side : "").toUpperCase();
if (/NO[_ ]?PLAY/.test(s)) return "";
const t = /OVER|UNDER/.test(s) ? s : typeof getPickSideFromText === "function" ? String(getPickSideFromText(pick.predictionText || pick.pick || "") || "").toUpperCase() : "";
return /OVER/.test(t) === /UNDER/.test(t) ? "" : /OVER/.test(t) ? "OVER" : "UNDER";
}
/* Design: the line of a running game was passed, or its last part is over because overtime is played. The score at that moment is only shown ("so far"), never learned from: the real
   number comes with the final. */
function bbSettleDecided(pick, competition) {
const c = bbCountNow(pick, competition), key = [pick.eventId, pick.marketKey, pick.line, bbTotalSide(pick)].join("|"), D = window.Decided;
const st = c ? D.grade(bbTotalSide(pick), pick.line, c.n, c.over) : "";
if (!st) { if (c) D.forget(key); return false; }
if (!c.firm && !D.sure(key, c.n > Number(pick.line) ? "past" : "over " + c.text + " " + c.n, c.n)) return false;
if (!applyAutoSettleStatus(pick, st, c.over ? "api_period_live" : "api_line_live")) return false;
pick.engineResultStatus = st;
if (c.over) pick.actualScore = pick.marketKey === "h2" && c.text ? c.text : c.n; else pick.soFar = (/^(ft|team_[ab]|h1|h1_team_[ab]|h2)$/.test(pick.marketKey) && c.text ? c.text : String(c.n)) + " so far";
return true;
}
