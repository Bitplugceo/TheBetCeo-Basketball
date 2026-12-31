/* PART of index.html. */
function start() {
  var panel = document.getElementById("trackerAnalyticsPanel");
  if (!panel || typeof MutationObserver !== "function") return;
  obs = new MutationObserver(function () { ensureGlance(panel); schedule(panel); });
  var prevRCP = window.renderConfigsPanel;
  if (typeof prevRCP === "function") window.renderConfigsPanel = function () { var out = prevRCP.apply(this, arguments); ensureGlance(panel); return out; };
  obs.observe(panel, { childList: true, subtree: true });
  setInterval(function () { if (panel.offsetParent) schedule(panel); }, 30000);
}
var css = document.createElement("style");
css.textContent = "#bbLearnGlance{margin:10px 0 12px;padding:14px;border-radius:14px;background:#0f1724;border:1px solid #23324a;color:#e8eef7}" +
  "#bbLearnGlance .bbg-h{font-size:12px;font-weight:900;letter-spacing:.6px;text-transform:uppercase;color:#55d6ff;margin-bottom:10px}" +
  "#bbLearnGlance .bbg-g{display:grid;grid-template-columns:1fr 1fr;gap:8px}" +
  "#bbLearnGlance .bbg-t{background:#151f2e;border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:2px}" +
  "#bbLearnGlance .bbg-t span{font-size:10px;font-weight:800;text-transform:uppercase;letter-spacing:.4px;color:#99a8ba}" +
  "#bbLearnGlance .bbg-t b{font-size:20px;font-weight:900}" +
  "#bbLearnGlance .bbg-t i{font-style:normal;font-size:11px;color:#99a8ba}" +
  "#bbLearnGlance .bbg-n{margin-top:10px;font-size:12px;color:#99a8ba;line-height:1.4}" +
  "#trackerAnalyticsPanel details{border-radius:12px;margin:8px 0}" +
  "#trackerAnalyticsPanel details>summary{cursor:pointer;padding-top:12px;padding-bottom:12px}";
document.head.appendChild(css);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
