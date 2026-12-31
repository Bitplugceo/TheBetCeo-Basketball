/* PART of index.html. */
function liveEntries() {
  var r = st.registry;
  if (!r || !r.entries) return [];
  return Object.keys(r.entries).map(function (k) { return r.entries[k]; });
}
window.bbEvPromotions = {
  state: st, pull: pull, better: better, preSim: preSim, postSim: postSim, liveEntries: liveEntries, killed: killed, resting: resting,
  kill: function (on) { try { if (on) localStorage.setItem(KILL, "1"); else localStorage.removeItem(KILL); } catch (_k) {} return killed(); }
};
setTimeout(function () { pull(false); }, 15000);
setInterval(function () { if (typeof document === "undefined" || !document.hidden) pull(false); }, PULL_EVERY_MS);
})();
