/* PART of index.html. Inside bbShadowSlateInstall, piece 2 of 2. */
function ssUploadSig(b) {
  try { var c = Object.assign({}, b); delete c.__ssUploadedSig; var all = JSON.stringify(c), h = 2166136261; for (var i = 0; i < all.length; i++) h = Math.imul(h ^ all.charCodeAt(i), 16777619); return (h >>> 0).toString(36) + ":" + all.length + ":" + JSON.stringify([c.fastInputs ? [c.fastInputs.verified === true, c.fastInputs.at] : null, c.fastInputsRejected || null, (c.markets || []).map(function (m) { return m ? [m.result || null, m.actualValue == null ? null : m.actualValue] : null; })]); } catch (_e) { return String(Math.random()); }
}
/* Design: Finished games are settled around the clock, also while the app is closed. */
async function settleHeadless() {
  var out = { changed: 0, pull: null, catchUp: null, upload: null };
  var L = window.__bbALState;
  if (!L || !Array.isArray(L.batches)) return out;
  function sig(b) { try { return JSON.stringify((b.markets || []).map(function (m) { return m ? [m.result || null, m.actualValue == null ? null : m.actualValue, m.settlementNote || null, m.forecastErrorFinalVerified === true] : null; })); } catch (_e) { return ""; } }
  var before = {};
  L.batches.forEach(function (b) { if (b && b.id) before[b.id] = sig(b); });
  var stripped = [];
  L.batches.forEach(function (b) { if (b && b.id && b.fastInputs && Number(b.eventDateMs) > 0 && Date.now() >= Number(b.eventDateMs)) { delete b.fastInputs; stripped.push(b); } });
  out.snapshotsDropped = stripped.length;
  try { if (typeof window.bbSettlePull === "function") out.pull = await withTimeout(window.bbSettlePull(), 180000, "settle pull"); } catch (e) { out.pullError = String(e && e.message || e).slice(0, 120); }
  try { if (window.bbOmega && typeof window.bbOmega.catchUpSettle === "function") out.catchUp = await withTimeout(window.bbOmega.catchUpSettle(true), 900000, "catch-up settle"); } catch (e) { out.catchUpError = String(e && e.message || e).slice(0, 120); }
  var changed = L.batches.filter(function (b) { return b && b.id && (before[b.id] === undefined ? (window.__bbVaultIds || []).indexOf(String(b.id)) < 0 : before[b.id] !== sig(b) || stripped.indexOf(b) >= 0); });
  out.changed = changed.length;
  out.waitingAfter = L.batches.filter(function (b) { return b && Number(b.eventDateMs) < Date.now() - 2 * 3600e3 && (b.markets || []).some(function (m) { return m && !m.result; }); }).length;
  var why = { awaitingResult: 0, legacyNoKickoff: 0, needsPeriodData: 0 };
  L.batches.forEach(function (b) {
    if (!b || !(Number(b.eventDateMs) < Date.now() - 2 * 3600e3)) return;
    var open = (b.markets || []).filter(function (m) { return m && !m.result; });
    if (!open.length) return;
    if (!(Number(b.eventDateMs) > 0) || /kickoff context unavailable/i.test(open.map(function (m) { return m.settlementNote || ""; }).join(" "))) why.legacyNoKickoff++;
    else if (open.every(function (m) { return /unsupported period data|manual market value/i.test(String(m.settlementNote || "")); })) why.needsPeriodData++;
    else why.awaitingResult++;
  });
  out.waitingWhy = why;
  if (changed.length && !OPT.dryRun) out.upload = await uploadRecords(changed, "settled records");
  return out;
}
async function uploadRecords(mine, label) {
  var out = { batches: 0, uploaded: 0, failed: 0, lastError: "" };
  out.batches = mine.length;
  if (!mine.length) return out;
  var base = typeof BB_WORKER_BASE_URL === "string" ? BB_WORKER_BASE_URL.replace(/\/+$/, "") : "";
  var user = "";
  try { user = typeof getTrackerUserKey === "function" ? String(getTrackerUserKey() || "") : ""; } catch (_u) {}
  if (!base || !/^[a-zA-Z0-9_-]{8,120}$/.test(user)) { out.lastError = "no worker base or user key"; out.failed = mine.length; return out; }
  var parts = [], cur = [], bytes = 0;
  mine.forEach(function (b) {
    var n = 0; try { n = JSON.stringify(b).length; } catch (_j) { n = 0; }
    if (!n || n > 1400000) { out.failed++; return; }
    if (cur.length && (cur.length >= 20 || bytes + n > 1400000)) { parts.push(cur); cur = []; bytes = 0; }
    cur.push(b); bytes += n;
  });
  if (cur.length) parts.push(cur);
  for (var i = 0; i < parts.length; i++) {
    var ok = false;
    for (var attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        var res = await withTimeout(fetch(base + "/learn-sync/v1/batches", { method: "POST", headers: { "X-Engine-User": user, "Content-Type": "application/json", "X-BB-Shadow-Upload": "1" }, body: JSON.stringify({ rows: parts[i] }, function (k, v) { return k === "__ssUploadedSig" ? undefined : v; }) }), 60000, "batch upload");
        var j = await res.json().catch(function () { return null; });
        ok = !!(res.ok && j && j.ok === true);
        if (!ok) out.lastError = "HTTP " + res.status + " " + (j && j.error || "");
      } catch (e) { out.lastError = String(e && e.message || e); }
      if (!ok) await sleep(2000 * (attempt + 1));
    }
    if (ok) out.uploaded += parts[i].length; else out.failed += parts[i].length;
  }
  log("uploaded " + out.uploaded + "/" + out.batches + " " + (label || "records") + (out.failed ? " (" + out.failed + " failed: " + out.lastError + ")" : ""));
  return out;
}
var MODE_VERIFY = q.verifyFast === "1";
setTimeout(function () {
  (MODE_VERIFY ? verifyFast() : main()).catch(function (e) { status.errors.push("fatal: " + (e && e.message || e)); }).then(function () {
    status.done = true;
    status.finishedAtMs = Date.now();
    save();
    log("done: predicted " + status.predicted + ", captured " + status.captured + ", errors " + status.errors.length);
  });
}, 1000);
})();
