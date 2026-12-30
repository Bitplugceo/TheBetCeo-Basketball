/* PART of index.html. */
/* Owner's order of 30 Dec 2026: "It should not return leagues again after I reload or refresh". The app starts empty: no league, no match, no numbers of the last visit, the day on Today.
   What an older version kept of the last screen is taken from the phone. */
(function () {
  try { ["BB_PWA_WORKSPACE_V2", "BB_PWA_CONTINUITY_V1"].forEach(function (k) { localStorage.removeItem(k); }); } catch (_e) { /* storage blocked: there is nothing to take away */ }
  try { if (window.indexedDB) indexedDB.deleteDatabase("BB_PWA_WORKSPACE_V2"); } catch (_e) { /* the same */ }
})();
