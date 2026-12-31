/* PART of index.html. */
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
  window.__bbFastApplied = { at: Date.now(), snapshotAt: snap.at, eventId: snap.fixture && snap.fixture.eventId || "" };
  /* found on 30 Dec 2026: the numbers of both teams come packed and were opened only by the run, so the boxes of the home and away games stood empty, and no label said "Auto-filled" */
  try { bbCtxCarryRestore(true); } catch (_c) {}
  var root = AppState.context.data || {}, has = function (id, n) { var el = document.getElementById(id); return !!el && String(el.value || "").split(",").filter(function (x) { return x.trim(); }).length >= n; };
  [["aAutoTag", "aFTScored", 5], ["bAutoTag", "bFTScored", 5], ["h2hAutoTag", "aFTH2H", 1]].forEach(function (t) { var el = document.getElementById(t[0]); if (el) el.style.display = has(t[1], t[2]) ? "inline" : "none"; });
  try { bbRefreshHomeVenueReadouts(); } catch (_r) {}
  ["A", "B"].forEach(function (s) { try { setTeamInputIntegrityTag(s, root[s] && (root[s].overall && root[s].overall.inputIntegrity ? root[s].overall : root[s])); } catch (_t) {} });
  return true;
}
/* the check on the clean page: every game starts from the clean page, so nothing of the game before can help it */
var undoOf = null, ctxOf = null;
function undo() { Object.keys(undoOf || {}).forEach(function (k) { if (undoOf[k] === undefined) delete window[k]; else window[k] = undoOf[k]; }); undoOf = null; pinOf = null; }
