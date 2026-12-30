/* PART of index.html. */
/* Design: Today's Cloudflare count is a tiny "N/100k" at the top right of the debug page. */
var g_bbUsage = null, g_bbUsageAt = 0, g_bbUsageTimer = null;
function bbUsageFmt(n) { n = Number(n) || 0; return n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "") + "k" : String(n); }
function bbUsageBadgeHtml() {
  var u = g_bbUsage, txt = u && u.ok ? bbUsageFmt(u.used) + "/100k" : "\u2026/100k";
  var pct = u && u.ok ? u.used / (u.cap || 100000) : 0, col = pct >= 0.9 ? "#ff5c61" : pct >= 0.7 ? "#ffcf73" : "#7d8590";
  return '<span id="bbUsageBadge" title="Cloudflare worker requests today (the whole account this engine runs on, UTC day)" style="position:absolute;top:3px;right:8px;font-size:9px;font-weight:800;color:' + col + ';letter-spacing:.3px;">' + txt + '</span>';
}
async function bbUsageRefresh() {
  if (g_bbUsageTimer) clearTimeout(g_bbUsageTimer);
  g_bbUsageTimer = setTimeout(function () { var ov = document.getElementById("afdbOverlay"); if (ov && ov.style.display !== "none") bbUsageRefresh(); else g_bbUsageTimer = null; }, 5 * 60e3);
  if (g_bbUsage && Date.now() - g_bbUsageAt < 60e3) return;
  g_bbUsageAt = Date.now();
  try { var r = await fetch(BB_WORKER_BASE_URL + "/usage/v1", { signal: AbortSignal.timeout(15000), cache: "no-store" }); var j = await r.json(); if (j && j.ok) g_bbUsage = j; } catch (_e) {}
  var el = document.getElementById("bbUsageBadge"); if (el) el.outerHTML = bbUsageBadgeHtml();
}
