/* PART of index.html. */
var waiting = 0;
async function importAuto() {
  if (window.__bbAutoImportBusy) return 0;
  if (typeof addTrackedPicks !== "function" || typeof forceTrackerSaveNow !== "function") return 0;
  var A = typeof AppState !== "undefined" ? AppState : window.AppState;
  var T = A && A.tracker && A.tracker.state;
  var L = window.__bbALState;
  if (!T || !L || !Array.isArray(L.batches)) return 0;
  /* found on 30 Dec 2026: a phone that had not read the saved picks yet took a new prediction in as a second pick beside the saved one. First the saved picks, then the new ones */
  /* a server that does not hand them out is not waited for: then the picks of this phone count, and a double is joined later */
  if (!g_bbHydrateGood && !g_bbHydrateMiss) { if (!waiting) waiting = setInterval(function () { if (!g_bbHydrateGood && !g_bbHydrateMiss) return; clearInterval(waiting); waiting = 0; importAuto(); }, 1000); return 0; }
  window.__bbAutoImportBusy = true;
  try {
    await toMainLine();
    var held = [].concat(Array.isArray(T.activePicks) ? T.activePicks : [], Array.isArray(T.archivedPicks) ? T.archivedPicks : []);
    var done = loadDone(), r = collect(L.batches, held, done, Date.now());
    if (!r.ids.length) return 0;
    if (r.picks.length) { await addTrackedPicks(r.picks); await forceTrackerSaveNow(r.picks); }
    r.ids.forEach(function (id) { done[id] = Date.now(); });
    saveDone(done);
    window.__bbAutoImportLast = { at: Date.now(), records: r.ids.length, picks: r.picks.length };
    return r.picks.length;
  } catch (e) {
    window.__bbAutoImportLast = { at: Date.now(), error: String(e && e.message || e) };
    return 0;
  } finally { window.__bbAutoImportBusy = false; }
}
window.bbAutoPicks = { collect: collect, importAuto: importAuto, slotKey: slotKey, toMainLine: toMainLine };
setTimeout(importAuto, 90000);
setInterval(importAuto, 10 * 60000);
})();
