/* PART of index.html. */
/* open: a match that was chosen on the page; the newest list of absences is read again before its table, so its inputs count until the start */
function usable(snap, nowMs, startMs, open) {
  if (!snap || snap.v !== VERSION || snap.verified !== true) return false;
  var now = Number(nowMs) || Date.now();
  if (!(now - Number(snap.at) >= 0 && now - Number(snap.at) <= MAX_AGE_MS)) return false;
  if (isFinite(Number(startMs)) && Number(startMs) > 0 && now >= Number(startMs)) return false;
  /* shortly before the start late absences count: then only inputs of the last three hours */
  if (!open && Number(startMs) > 0 && Number(startMs) - now < NEAR_MS && now - Number(snap.at) > NEAR_MS) return false;
  /* Design: a game that was still to play when these numbers were saved and is over now counts too: then the stats are fetched again. A packed one is looked at once it is open. */
  /* LOCKED NOTE #19: chosen by the owner, see LOCKED-NOTES.md. */
  var known = snap.win && snap.win.__bbTeamGames;
  if (known && ["A", "B"].some(function (k) { return GamesUsed.playedSince(known[k], Number(snap.at), now, Number(startMs) || Number(known.start)); })) return false;
  if (known && ["A", "B"].some(function (k) { return GamesUsed.playedSince((known[k] || []).map(function (g) { return g && Object.assign({}, g, { other: false }); }), Number(snap.at), now, Number(startMs) || Number(known.start)); })) return false;
  return true;
}
function find(eventId, nowMs, startMs, open) {
  if (!eventId) return null;
  var st = window.__bbALState, list = st && Array.isArray(st.batches) ? st.batches : [], best = null;
  for (var i = 0; i < list.length; i++) {
    var b = list[i];
    if (!b || String(b.eventId || "") !== String(eventId) || !b.fastInputs) continue;
    if (usable(b.fastInputs, nowMs, startMs, open) && (!best || b.fastInputs.at > best.at)) best = b.fastInputs;
  }
  return best;
}
/* the ready prediction of a game says that checked inputs stand on the server; they are asked for only when the game is opened */
function readyRow(eventId, startMs, open) {
  var own = window.__bbALState && window.__bbALState.batches || [], more = window.bbReady && window.bbReady.extra ? window.bbReady.extra() : [], best = null;
  own.concat(more).forEach(function (b) {
    if (!b || !b.readyInputs || String(b.eventId || "") !== String(eventId) || !usable({ v: VERSION, verified: true, at: b.readyInputs }, Date.now(), startMs, open)) return;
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
/* Owner's order of 30 Dec 2026: a chosen match that is predicted already shows its numbers and its table at once, as if Run was pressed. So the boxes get the lines of that prediction too:
   the newest ones known, those of a later prediction of the same match when there is one. Run reads the lines of now (parts/09-predict/12-run-engine.js). */
var BOX = { ft: "ftMarket", handicap: "hcpMarket", h1: "h1Market", h2: "h2Market", team_a: "teamAMarket", team_b: "teamBMarket", h1_team_a: "h1TeamAMarket", h1_team_b: "h1TeamBMarket", q1_team_a: "teamAQ1Market", q1_team_b: "teamBQ1Market", q1: "q1Market", q2: "q2Market", q3: "q3Market", q4: "q4Market", hq: "hqMarket", lq: "lqMarket" };
function linesOf(snap, eventId) {
  var out = { at: Number(snap.at) || 0, of: {} }, newest = null;
  Object.keys(snap.lines || {}).forEach(function (id) { if (String(snap.lines[id] || "").trim()) out.of[id] = String(snap.lines[id]); });
  rowsOf(eventId).forEach(function (b) { if (Number(b.capturedAtMs) > out.at && (!newest || Number(b.capturedAtMs) > Number(newest.capturedAtMs))) newest = b; });
  if (newest) {
    var of = {};
    (newest.markets || []).forEach(function (m) { var id = m && BOX[String(m.marketKey || "")], f = m && m.features || {}, n = Number(Number(f.bbBufSteps) > 0 ? f.bbBufMidLine : m && m.line); if (id && m.line != null && isFinite(n) && (n > 0 || id === "hcpMarket")) of[id] = (id === "hcpMarket" && n > 0 ? "+" : "") + n; });
    if (Object.keys(of).length) out = { at: Number(newest.capturedAtMs), of: of };
  }
  return out;
}
function fillLines(l) {
  var ids = Object.keys(l.of); window.__bbAutoFillMeta = window.__bbAutoFillMeta || {};
  ids.forEach(function (id) { var el = document.getElementById(id); if (!el || el.disabled || el.readOnly || String(el.value || "").trim()) return; el.value = l.of[id]; el.dataset.bbAutoFill = "sportybet"; window.__bbAutoFillMeta[id] = { source: "sportybet", at: l.at }; });
  if (ids.length) { try { bbAutoLinesShowTag(); } catch (_t) {} }
  return ids.length > 0;
}
/* every stored prediction of this match: the learner's list and the ready ones */
function rowsOf(eventId) {
  var own = window.__bbALState && window.__bbALState.batches || [], more = window.bbReady && window.bbReady.extra ? window.bbReady.extra() : [];
  return !eventId ? [] : own.concat(more).filter(function (b) { return b && String(b.eventId || "") === String(eventId) && Array.isArray(b.markets) && b.markets.length; });
}
/* the same words as after a fetch, and nothing more: how many meetings there are */
function meetings() { var el = document.getElementById("aFTH2H"), n = el ? String(el.value || "").split(",").filter(function (x) { return x.trim(); }).length : 0; return n ? "H2H: " + n + " 2024+ games ✅" : ""; }
function tell() { try { var m = meetings(); setStatusHTML(m ? '<div style="font-weight:bold;">' + m + "</div>" : "", "ok"); } catch (_s) {} }
