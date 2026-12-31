/* PART of index.html. Inside bbEvidenceRunnerInstall, piece 2 of 3. */
var prevRender = window.renderConfigsPanel;
window.renderConfigsPanel = function () {
  var out;
  if (typeof prevRender === "function") out = prevRender.apply(this, arguments);
  render();
  pullServer(false);
  return out;
};
window.bbEvidence = {
  run: run,
  render: render,
  pullServer: pullServer,
  report: current,
  download: function () {
    try {
      var r = current();
      if (!r) return;
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
      a.download = "evidence-report-" + new Date(Number(r.generatedAtMs)).toISOString().slice(0, 19).replace(/[:T]/g, "-") + ".json";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { try { URL.revokeObjectURL(a.href); a.remove(); } catch (_e) {} }, 2000);
    } catch (_e) {}
  },
  state: function () { return { running: state.running, lastError: state.lastError, localAt: state.local && state.local.generatedAtMs, serverAt: state.server && state.server.generatedAtMs }; }
};
if (window.__bbShadowRun !== true) {
  setTimeout(function () { run(false); }, 120000);
  setInterval(function () { run(false); }, EVERY_MS);
}
})();
