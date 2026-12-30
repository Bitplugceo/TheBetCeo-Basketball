/* PART of index.html. */
/* Design: A saved prediction is used only after a separate clean page reproduced it. */
(function bbFastRepredictInstall() {
"use strict";
var VERSION = "BB-FAST-REPREDICT-V2";
var MAX_AGE_MS = 18 * 3600e3;
var NEAR_MS = 3 * 3600e3;
/* one value, one game packed, and the league games that travel with it */
var MAX_BYTES = 2000000;
var MAX_PACKED = 600000;
var MAX_STORE_GAMES = 1500;
var MARKET_RE = /Market$|^hcpMarket$|^mlMarket/;
var SKIP_WINDOW_RE = /^__(bbAbsence|bbAL|bbShadow|bbWorkerBudget|bbFixtureFetchP|bbFetchBusy|lastRun|bbRunSeq|bbMatchGen|espnCoreFetchGen|engineRunInProgress|bbRunQueuedForFetch|bbLastRunTiming|bbRecon|bbLiveFeed|bbDeferredAlerts|bbFast|bbArchive|bbVault|bbEv|bbPack|bbTracker|bbDirector|bbDebug|bbBoot|bbQxParseMemo|bbEuroBoxscoreQueue|bbCtxCarryUsedFor|bbReady|bbSp|bbEngineErrorNotes|bbStoreMemo|bbErrNotes|bbLastInteract|bbStatsWarm|bbRunWatchdog|bbTeamMemoryRun|bbBlankPending|abortSignal|bbSlatePrefetchBusy|bbDbg|bbQxDurableReadScheduled|bbQxVer|bbLegacyLedgerRevision|bbMarketIntegrity|engineInvariant)/;

function fieldEls() {
  var out = [];
  document.querySelectorAll("input[id], textarea[id], select[id]").forEach(function (el) {
    var id = el.id;
    if (!id || MARKET_RE.test(id) || id === "leagueSelect" || id === "fixtureSelect") return;
    if (/^[ab][A-Z0-9]/.test(id) || /H2H/i.test(id) || id === "teamAName" || id === "teamBName") out.push(el);
  });
  return out;
}
function marketEls() {
  var out = [];
  document.querySelectorAll("input[id], select[id]").forEach(function (el) { if (MARKET_RE.test(el.id)) out.push(el); });
  return out;
}
function jclone(v, cap) {
  try { var s = JSON.stringify(v); if (s === undefined || s.length > (cap || MAX_BYTES)) return undefined; return JSON.parse(s); } catch (_e) { return undefined; }
}
function jsonOf(v) { try { var s = JSON.stringify(v); return s === undefined ? null : s; } catch (_e) { return null; } }
/* Design: only plain values can be saved. A Map, a Set or a promise comes back as an empty {}, and the first fetch of statistics after that failed on it. */
function plainOf(v) {
  try { return JSON.stringify(v, function (k, x) { var o = this[k]; if (o && typeof o === "object" && !Array.isArray(o)) { var t = Object.getPrototypeOf(o); if (t !== Object.prototype && t !== null) throw new Error("not plain"); } return x; }); } catch (_e) { return null; }
}
function baseline() {
  var b = {};
  Object.keys(window).forEach(function (k) {
    if (!/^__/.test(k) || SKIP_WINDOW_RE.test(k)) return;
    var v; try { v = window[k]; } catch (_e) { return; }
    if (typeof v === "function") return;
    var s = jsonOf(v); if (s !== null && s.length <= MAX_BYTES) b[k] = s;
  });
  return b;
}
/* the finished games the quarter statistics of this fixture come from: both teams' own first, then those of their opponents, then the newest others of the same competition */
function storeSlice() {
  try {
    var idx = bbQxIndex(), cur = bbQxCurrentCompetitionIdentity(), ids = bbQxTeamIds() || {}, own = {}, near = {}, rows = [];
    [ids.A, ids.B].forEach(function (c) { if (c) own[String(c)] = 1; });
    Object.keys(idx.games || {}).forEach(function (k) { var g = idx.games[k]; if (!g) return; var o = own[g.hKey] || own[g.aKey]; if (!o && !bbQxSameComp(g, cur)) return; if (o) near[g.hKey] = near[g.aKey] = 1; rows.push([k, g, o ? 2 : 0]); });
    rows.forEach(function (x) { if (!x[2] && (near[x[1].hKey] || near[x[1].aKey])) x[2] = 1; });
    rows.sort(function (x, y) { return y[2] - x[2] || (Number(y[1].t) || 0) - (Number(x[1].t) || 0) || (x[0] < y[0] ? -1 : 1); });
    var games = {}, teams = {};
    rows.slice(0, MAX_STORE_GAMES).forEach(function (r) { games[r[0]] = r[1]; [r[1].hKey, r[1].aKey].forEach(function (c) { if (idx.teams[c] != null) teams[c] = idx.teams[c]; }); });
    return JSON.parse(JSON.stringify({ games: games, teams: teams }));
  } catch (_e) { return null; }
}
var pinOf = null;
function chosen() { try { var o = getSelectedFixtureOption(); return String(o && o.value || ""); } catch (_e) { return ""; } }
function pin(store, eventId, own) {
  pinOf = null; if (!store || !store.games || !eventId) return;
  var by = {}; Object.keys(store.games).forEach(function (k) { var g = store.games[k]; if (!g.fr) { var sk = bbSeasonKeyOf(g); (by[sk] = by[sk] || []).push(g); } });
  pinOf = { event: String(eventId), own: own || null, index: { games: store.games, bySeason: by, teams: store.teams || {} } };
}
function pinned() { return pinOf && pinOf.event === chosen() ? pinOf.index : null; }
function own(lk) { return pinOf && pinOf.own && pinOf.own.league === lk && pinOf.event === chosen() ? pinOf.own : null; }
function signature(picks) {
  var list = Array.isArray(picks) ? picks : [];
  function r(x, d) { var n = Number(x); return isFinite(n) ? Math.round(n * Math.pow(10, d)) / Math.pow(10, d) : null; }
  return list.map(function (p) {
    p = p || {};
    return [String(p.name || p.market || ""), String(p.pick || ""), r(p.displayLineUsed != null ? p.displayLineUsed : p.line, 2), r(p.projection != null ? p.projection : p.baseProjection, 3), r(p.displayEdge != null ? p.displayEdge : p.edge, 3), String(p.grade || p.tier || "")];
  }).sort(function (a, b) { a = JSON.stringify(a); b = JSON.stringify(b); return a < b ? -1 : a > b ? 1 : 0; });
}
/* base: the values before this game was opened; clean: those of the page before the first game. What an earlier game left behind and this one still uses is saved too when it is small,
   so a page that opens this game first gets it as well */
function capture(base, extra, clean) {
  var snap = { v: VERSION, at: Date.now(), gen: Number(window.__espnCoreFetchGen) || 0, fields: {}, lex: {}, win: {}, store: null, lines: {}, fixture: {}, verified: false };
  fieldEls().forEach(function (el) { var e = { v: el.value }; if (el.type === "checkbox" || el.type === "radio") e.c = !!el.checked; snap.fields[el.id] = e; });
  marketEls().forEach(function (el) { snap.lines[el.id] = el.value; });
  try { snap.lex.selectedTeamIds = jclone(selectedTeamIds); } catch (_e) {}
  try { snap.lex.g_lastFetchedTeams = jclone(g_lastFetchedTeams); } catch (_e) {}
  try { snap.lex.g_fetchMeta = jclone(g_fetchMeta); } catch (_e) {}
  try { snap.lex.g_injA = jclone(g_injA); snap.lex.g_injB = jclone(g_injB); } catch (_e) {}
  /* the background run carries the context packed (__bbCtxCarry), so it is not saved a second time */
  try { if (!window.__bbCtxCarry || !window.__bbCtxCarry.data) snap.lex.context = jclone(AppState.context.data); } catch (_e) {}
  var b = base || {};
  Object.keys(window).forEach(function (k) {
    if (!/^__/.test(k) || SKIP_WINDOW_RE.test(k)) return;
    var v; try { v = window[k]; } catch (_e) { return; }
    if (typeof v === "function") return;
    var s = jsonOf(v);
    if (s === null || s.length > MAX_BYTES || (clean ? clean[k] === s || b[k] === s && s.length > 20000 : b[k] === s)) return;
    if (plainOf(v) !== s) return;
    snap.win[k] = JSON.parse(s);
  });
  snap.store = storeSlice();
  try { var m = typeof getCurrentFixtureMeta === "function" ? getCurrentFixtureMeta() || {} : {}; snap.fixture.eventId = String(m.eventId || ""); } catch (_e) {}
  try {
    var o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
    if (o) { snap.fixture.value = String(o.value || ""); snap.fixture.text = String(o.textContent || ""); snap.fixture.dataset = jclone(Object.assign({}, o.dataset)) || {}; }
  } catch (_e) {}
  try { snap.league = String(document.getElementById("leagueSelect").value || ""); } catch (_e) {}
  try { snap.base = window.bbTeamRatings.row(normalizeLeagueKey(snap.league)); } catch (_e) {}
  /* a league the server's file does not know: the averages of this device's own games go along */
  try { if (!snap.base) { var lk = normalizeLeagueKey(snap.league), avg = function (per) { var v = bbLeagueTeamScoreBase(lk, NaN, per); return v > 0 ? v : null; }; snap.own = { league: lk, ft: avg(), h1: avg("h1"), h2: avg("h2"), stats: jclone(getLearnedLeagueStats(lk)) || null }; } } catch (_e) {}
  try { snap.absence = jclone(window.__bbAbsence); } catch (_e) {}
  Object.assign(snap, extra || {});
  return snap;
}
/* Design: a saved game is packed (gzip), so that thousands of numbers take the room of a small picture; what is needed to find it stays readable. */
async function seal(snap) {
  if (!snap || typeof CompressionStream !== "function") return null;
  var text = jsonOf(snap); if (!text) return null;
  var buf = new Uint8Array(await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()), out = [];
  for (var i = 0; i < buf.length; i += 32768) out.push(String.fromCharCode.apply(null, buf.subarray(i, i + 32768)));
  var gz = btoa(out.join("")); if (gz.length > MAX_PACKED) return null;
  return { v: VERSION, at: snap.at, league: snap.league, fixture: { eventId: snap.fixture.eventId, value: snap.fixture.value }, expect: snap.expect, verified: false, open: text.length, bytes: gz.length, gz: gz };
}
async function unseal(x) {
  if (!x || !x.gz) return x || null;
  try {
    var raw = atob(x.gz), buf = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) buf[i] = raw.charCodeAt(i);
    var snap = JSON.parse(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).text());
    return Object.assign(snap, { verified: x.verified === true, verifiedAt: x.verifiedAt });
  } catch (_e) { return null; }
}
function regen(v, from, to) {
  if (!v || typeof v !== "object") return v;
  if (Array.isArray(v)) return v.map(function (x) { return regen(x, from, to); });
  Object.keys(v).forEach(function (k) { if ((k === "matchGen" || k === "fetchGen") && Number(v[k]) === from) v[k] = to; else if (v[k] && typeof v[k] === "object") v[k] = regen(v[k], from, to); });
  return v;
}
function apply(snap) {
  if (!snap || snap.v !== VERSION) return false;
  var gen = Number(window.__espnCoreFetchGen) || 0;
  Object.keys(snap.fields || {}).forEach(function (id) {
    var el = document.getElementById(id), e = snap.fields[id];
    if (!el || !e) return;
    el.value = e.v;
    if (e.c != null) el.checked = !!e.c;
  });
  var L = snap.lex || {};
  try { if ("selectedTeamIds" in L) selectedTeamIds = jclone(L.selectedTeamIds) || { A: null, B: null }; } catch (_e) {}
  try { if ("g_lastFetchedTeams" in L) g_lastFetchedTeams = jclone(L.g_lastFetchedTeams) || { A: "", B: "" }; } catch (_e) {}
  try { if ("g_fetchMeta" in L) g_fetchMeta = L.g_fetchMeta ? regen(jclone(L.g_fetchMeta), snap.gen, gen) : defaultFetchMeta(); } catch (_e) {}
  try { if ("g_injA" in L) g_injA = jclone(L.g_injA) || defaultInjuryMeta(); if ("g_injB" in L) g_injB = jclone(L.g_injB) || defaultInjuryMeta(); } catch (_e) {}
  try { if ("context" in L) AppState.context.data = L.context ? regen(jclone(L.context), snap.gen, gen) : null; } catch (_e) {}
  ctxOf = AppState.context.data;
  undoOf = {};
  Object.keys(snap.win || {}).forEach(function (k) { if (SKIP_WINDOW_RE.test(k)) return; undoOf[k] = window[k]; try { window[k] = regen(jclone(snap.win[k]), snap.gen, gen); } catch (_e) {} });
  try { pin(snap.store, snap.fixture && snap.fixture.value, snap.own); } catch (_e) { pinOf = null; }
  /* the league's average and spread as they were when this prediction was made, for this game only */
  try { if (snap.base !== undefined) window.bbTeamRatings.fix(normalizeLeagueKey(snap.league), snap.base, snap.fixture && snap.fixture.value); } catch (_e) {}
  /* and who was missing then; a run in the next half hour counts the same */
  window.__bbAbsence = jclone(snap.absence) || null;
  ["aAutoTag", "bAutoTag", "h2hAutoTag"].forEach(function (id) { var el = document.getElementById(id); if (el) el.style.display = ""; });
  window.__bbFastApplied = { at: Date.now(), snapshotAt: snap.at, eventId: snap.fixture && snap.fixture.eventId || "" };
  try { bbRefreshHomeVenueReadouts(); } catch (_r) {}
  return true;
}
/* the check on the clean page: every game starts from the clean page, so nothing of the game before can help it */
var undoOf = null, ctxOf = null;
function undo() { Object.keys(undoOf || {}).forEach(function (k) { if (undoOf[k] === undefined) delete window[k]; else window[k] = undoOf[k]; }); undoOf = null; pinOf = null; }
function usable(snap, nowMs, startMs) {
  if (!snap || snap.v !== VERSION || snap.verified !== true) return false;
  var now = Number(nowMs) || Date.now();
  if (!(now - Number(snap.at) >= 0 && now - Number(snap.at) <= MAX_AGE_MS)) return false;
  if (isFinite(Number(startMs)) && Number(startMs) > 0 && now >= Number(startMs)) return false;
  /* shortly before the start late absences count: then only inputs of the last three hours */
  if (Number(startMs) > 0 && Number(startMs) - now < NEAR_MS && now - Number(snap.at) > NEAR_MS) return false;
  /* Design: a game that was still to play when these numbers were saved and is over now counts too: then the stats are fetched again. A packed one is looked at once it is open. */
  /* LOCKED NOTE #33: chosen by the owner, see LOCKED-NOTES.md. */
  var known = snap.win && snap.win.__bbTeamGames;
  if (known && ["A", "B"].some(function (k) { return GamesUsed.playedSince(known[k], Number(snap.at), now, Number(startMs) || Number(known.start)); })) return false;
  if (known && ["A", "B"].some(function (k) { return GamesUsed.playedSince((known[k] || []).map(function (g) { return g && Object.assign({}, g, { other: false }); }), Number(snap.at), now, Number(startMs) || Number(known.start)); })) return false;
  return true;
}
function find(eventId, nowMs, startMs) {
  if (!eventId) return null;
  var st = window.__bbALState, list = st && Array.isArray(st.batches) ? st.batches : [], best = null;
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    if (!b || String(b.eventId || "") !== String(eventId) || !b.fastInputs) continue;
    if (usable(b.fastInputs, nowMs, startMs) && (!best || b.fastInputs.at > best.at)) best = b.fastInputs;
  }
  return best;
}
/* the ready prediction of a game says that checked inputs stand on the server; they are asked for only when the game is opened */
function readyRow(eventId, startMs) {
  var own = window.__bbALState && window.__bbALState.batches || [], more = window.bbReady && window.bbReady.extra ? window.bbReady.extra() : [], best = null;
  own.concat(more).forEach(function (b) {
    if (!b || !b.readyInputs || String(b.eventId || "") !== String(eventId) || !usable({ v: VERSION, verified: true, at: b.readyInputs }, Date.now(), startMs)) return;
    if (!best || Number(b.readyInputs) > Number(best.readyInputs)) best = b;
  });
  return best;
}
async function ask(row) {
  var ctl = new AbortController, timer = setTimeout(function () { ctl.abort(); }, 9000);
  try {
    var B = window.__bbALBridge, user = B.vaultUser(); if (!user) return null;
    var res = await fetch(B.vaultUrl("ready?id=" + encodeURIComponent(row.id)), { headers: { "X-Engine-User": user }, cache: "no-store", signal: ctl.signal });
    if (!res.ok || /json/i.test(res.headers.get("content-type") || "")) return null;
    return await unseal(await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).json());
  } catch (_e) { return null; } finally { clearTimeout(timer); }
}
/* the checked inputs of a stored prediction, for the background run when only the line moved; null = fetch the stats as always */
async function saved(id, eventId, startMs) {
  var own = find(eventId, Date.now(), startMs), snap = own ? await unseal(own) : id ? await ask({ id: id }) : null;
  return snap && usable(snap, Date.now(), startMs) && String(snap.fixture && snap.fixture.value || "") === String(eventId) ? snap : null;
}
function tell(snap) {
  var mins = Math.max(1, Math.round((Date.now() - snap.at) / 60000));
  try { setStatusHTML('Using the stats saved by the automatic prediction ' + (mins < 90 ? mins + " min" : Math.round(mins / 60) + " h") + ' ago (no stats fetch). Fetching current lines… <button type="button" id="bbFastRefreshBtn" style="margin-left:6px">Refresh stats</button>', "ok"); } catch (_s) {}
  setTimeout(function () {
    var btn = document.getElementById("bbFastRefreshBtn");
    if (btn) btn.onclick = function () { window.__bbFastForceFull = true; try { onFixtureSelect(); } catch (_r) {} };
  }, 0);
}
/* null = nothing saved, the stats are fetched as always; else a promise that ends when the inputs stand */
function tryApplyForSelectedFixture() {
  try {
    pinOf = null;
    if (window.__bbShadowRun === true) {
      var vs = window.__bbFastVerifySnap;
      if (!vs) return null;
      window.__bbFastVerifySnap = null;
      return apply(vs) ? Promise.resolve({ fast: true, verifying: true }) : null;
    }
    if (window.__bbFastForceFull === true) { window.__bbFastForceFull = false; return null; }
    var o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
    if (!o || !o.value) return null;
    var d = o.dataset || {}, raw = d.eventTimestamp || d.startTimestamp || d.eventDate || "", n = Number(raw);
    var startMs = isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(String(raw)), id = String(o.value);
    var here = find(id, Date.now(), startMs), row = here ? null : readyRow(id, startMs);
    if (!here && !row) return null;
    var gen = Number(window.__bbMatchGen) || 0, same = function () { return (Number(window.__bbMatchGen) || 0) === gen && chosen() === id; };
    window.__bbFetchBusy = (window.__bbFetchBusy || 0) + 1;
    return (async function () {
      var ok = false;
      try {
        var snap = here ? await unseal(here) : await ask(row);
        if (!same()) return { fast: true, left: true };
        ok = !!snap && usable(snap, Date.now(), startMs) && String(snap.fixture && snap.fixture.value || "") === id && apply(snap);
        if (ok) tell(snap);
        /* nothing usable came: the stats are fetched as always, and only then Run is let go */
        if (!ok) return await withErrorBoundary(fetchESPN, "fetchESPN_pickFixture")();
        return { fast: true, snapshotAt: snap.at };
      } finally { window.__bbFetchBusy = Math.max(0, (window.__bbFetchBusy || 1) - 1); if (same()) try { bbRunReleaseQueued(); } catch (_q) {} }
    })();
  } catch (_e) { return null; }
}
function pruneExpired() {
  if (window.__bbShadowRun === true) return 0;
  var st = window.__bbALState, list = st && Array.isArray(st.batches) ? st.batches : [], n = 0, now = Date.now();
  list.forEach(function (b) {
    var started = Number(b && b.eventDateMs) > 0 && now >= Number(b.eventDateMs);
    if (!b || !b.fastInputs || (!started && now - Number(b.fastInputs.at) <= MAX_AGE_MS)) return;
    delete b.fastInputs; n++;
    try { if (window.__bbALBridge && window.__bbALBridge.putLocal) window.__bbALBridge.putLocal(b); } catch (_s) {}
  });
  return n;
}
if (window.__bbShadowRun !== true) {
  setTimeout(pruneExpired, 150000);
  setInterval(pruneExpired, 30 * 60000);
}
window.bbFastRepredict = { VERSION: VERSION, holds: function (data) { return !!data && data === ctxOf; }, pruneExpired: pruneExpired, MAX_AGE_MS: MAX_AGE_MS, baseline: baseline, capture: capture, apply: apply, usable: usable, find: find, signature: signature, seal: seal, unseal: unseal, pin: pin, pinned: pinned, own: own, undo: undo, saved: saved, readyRow: readyRow, tryApplyForSelectedFixture: tryApplyForSelectedFixture };
})();
