/* PART of index.html. */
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
    var o = typeof getSelectedFixtureOption === "function" ? getSelectedFixtureOption() : null;
    if (!o || !o.value) return null;
    var d = o.dataset || {}, raw = d.eventTimestamp || d.startTimestamp || d.eventDate || "", n = Number(raw);
    var startMs = isFinite(n) && n > 0 ? (n < 1e12 ? n * 1000 : n) : Date.parse(String(raw)), id = String(o.value);
    var here = find(id, Date.now(), startMs, true), row = here ? null : readyRow(id, startMs, true), lines = null;
    if (!here && !row) return null;
    var gen = Number(window.__bbMatchGen) || 0, same = function () { return (Number(window.__bbMatchGen) || 0) === gen && chosen() === id; };
    window.__bbFetchBusy = (window.__bbFetchBusy || 0) + 1;
    /* .lines: the saved lines, or those of now when nothing usable came; a run of Auto Parlay always asks for those of now */
    var known = new Promise(function (go) { lines = go; }), all = (async function () {
      var ok = false, now = function () { lines(bbAutoFetchLines()); };
      try {
        var snap = here ? await unseal(here) : await ask(row);
        if (!same()) { lines({ ok: false, stale: true }); return { fast: true, left: true }; }
        ok = !!snap && usable(snap, Date.now(), startMs, true) && String(snap.fixture && snap.fixture.value || "") === id && apply(snap);
        /* nothing usable came: the stats are fetched as always, and only then Run is let go */
        if (!ok) now();
        if (!ok) return await withErrorBoundary(fetchESPN, "fetchESPN_pickFixture")();
        var l = window.__bbAutoParlayRunning === true ? null : linesOf(snap, id);
        if (l && fillLines(l)) { tell(); lines({ ok: true, saved: l.at }); } else { tell(); now(); }
        return { fast: true, snapshotAt: snap.at };
      } finally { lines(null); window.__bbFetchBusy = Math.max(0, (window.__bbFetchBusy || 1) - 1); if (same()) try { bbRunReleaseQueued(); } catch (_q) {} }
    })();
    all.lines = known; return all;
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
window.bbFastRepredict = { VERSION: VERSION, tell: tell, holds: function (data) { return !!data && data === ctxOf; }, pruneExpired: pruneExpired, MAX_AGE_MS: MAX_AGE_MS, baseline: baseline, capture: capture, apply: apply, usable: usable, find: find, signature: signature, seal: seal, unseal: unseal, pin: pin, pinned: pinned, own: own, undo: undo, saved: saved, readyRow: readyRow, linesOf: linesOf, predicted: function (id) { return rowsOf(id).length > 0; }, tryApplyForSelectedFixture: tryApplyForSelectedFixture };
})();
