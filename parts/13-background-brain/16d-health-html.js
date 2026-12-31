/* PART of index.html. Inside bbEvidenceRunnerInstall, piece 1d of 3. */
/* Design: Is everything alive? One line for each part the engine needs, green or red, with what it means. The server writes it every hour (tools/health-job.mjs); when that file itself is older than three hours, the jobs stand still. */
var healthNow = { file: null, tried: 0, error: null };
function pullHealth() {
  if (Date.now() - healthNow.tried < 10 * 6e4 || typeof BB_WORKER_BASE_URL !== "string") return; healthNow.tried = Date.now();
  fetch(BB_WORKER_BASE_URL.replace(/\/+$/, "") + "/evidence/v1/ratings?health=1", { credentials: "omit", signal: AbortSignal.timeout(12000) }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (f) { if (!f || f.v !== 1 || !Array.isArray(f.rows)) throw new Error("not a health table"); healthNow.file = f; healthNow.error = null; render(); }).catch(function (e) { healthNow.error = String(e && e.message || e); render(); });
}
function healthHtml() {
  pullHealth(); var f = healthNow.file; if (!f && !healthNow.error) return "";
  var now = Date.now(), dead = !f || !(now - Number(f.at) < 3 * 36e5), rows = f ? f.rows.slice() : [], ago = function (t) { var m = Math.round((now - Number(t)) / 6e4); return !(Number(t) > 0) ? "NaN" : m < 120 ? m + " min ago" : m < 2880 ? Math.round(m / 60) + " h ago" : Math.round(m / 1440) + " days ago"; };
  if (dead) rows.unshift({ what: "The hourly clock", at: f && f.at, state: "RED", say: f ? "The jobs stand still. Open GitHub, Actions, and press Enable." : "The table could not be read (" + healthNow.error + ")." });
  var red = rows.filter(function (r) { return r.state !== "GREEN"; }), color = red.length ? "#ff6d7a" : "#4bdd9a";
  return '<details data-evk="health" style="margin-top:8px;border:1px solid ' + color + ';border-radius:10px;padding:8px"><summary style="cursor:pointer;font-weight:800">Is everything alive? <span style="color:' + color + '">' + (red.length ? red.length + " red" : "all green") + "</span></summary>" +
    rows.map(function (r) { var c = r.state === "GREEN" ? "#4bdd9a" : "#ff6d7a"; return '<div style="border-top:1px solid #1d2c44;padding:4px 0;font-size:11px"><div style="display:flex;justify-content:space-between;gap:12px"><span><span style="color:' + c + '">' + (r.state === "GREEN" ? "GREEN" : "RED") + "</span> " + esc(r.what) + '</span><span style="color:#99a8ba">' + ago(r.at) + "</span></div>" + (r.say ? '<div style="color:#99a8ba">' + esc(r.say) + "</div>" : "") + "</div>"; }).join("") + "</details>";
}
