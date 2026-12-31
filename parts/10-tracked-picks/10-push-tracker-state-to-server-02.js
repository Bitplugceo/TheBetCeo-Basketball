/* PART of index.html. */
let payload;
try {
payload = JSON.stringify(stateToPush);
} catch (serializeErr) {
trackerDebug("pushTrackerStateToServer: serialization failed — skipping push", {
error: serializeErr.message
});
return {
ok: false
};
}
let res = null, data = null;
for (let _pushAttempt = 0; ; _pushAttempt++) {
({res: res, data: data} = await fetchTrackerJson(TRACKER_API_URL, {
method: "POST",
body: payload,
headers: getTrackerHeaders(true),
keepalive: !!isExit
}, BB_TRACKER_UPLOAD_TIMEOUT_MS));
const _srvErr = data && data.error ? String(data.error) : "";
const _transient = (res.status === 502 || res.status === 503 || res.status === 504 || res.status === 429) && _srvErr.indexOf("maintenance_") !== 0;
if (res.ok || !_transient || _pushAttempt >= 2 || isExit) break;
trackerDebug("Cloudflare push transient rejection (HTTP " + res.status + " " + (_srvErr || "no reason") + ") — retrying", {
attempt: _pushAttempt + 1
});
await new Promise(r => setTimeout(r, 1500 * (_pushAttempt + 1)));
}
if (!res.ok) {
if (res.status === 409) g_bbTk3Mode = null;
if (!isExit) bbScheduleSyncRetry(); else g_bbSyncRetryNeeded = true;
const _srvDetail = data && data.error ? (String(data.error) + (data.detail ? " — " + String(data.detail).slice(0, 100) : "")) : "no reason given";
trackerDebug("Cloudflare push rejected: " + res.status + " — local copy preserved", {
serverError: _srvDetail
});
g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
bbSetTrackerSyncError("server rejected the upload (HTTP " + res.status + " " + _srvDetail + ")");
return {
ok: false
};
}
g_trackerSaveFailureCount = 0;
const _stripped = isExit && ((stateToPush.activePicks || []).length < (state.activePicks || []).filter(p => !bbIsPermaDeletedPick(p)).length || (stateToPush.deletedSignatures || []).length < (state.deletedSignatures || []).filter(k => !BB_PERMA_DELETED_PICK_IDS.has(String(k))).length);
bbSetTrackerSyncError(null);
if (_stripped) bbScheduleSyncRetry();
g_trackerPersistedVersion = state.vId || g_trackerSaveVersion;
return {
ok: true,
state: data?.state
};
} catch (err) {
const errMsg = String(err?.message || err).toLowerCase();
const isNetworkError = errMsg.includes("load failed") || errMsg.includes("fetch") || errMsg.includes("networkerror") || errMsg.includes("aborted") || errMsg.includes("timeout");
g_trackerSaveFailureCount = (g_trackerSaveFailureCount || 0) + 1;
if (!isExit && g_trackerSaveFailureCount <= 2 && !isNetworkError) {
const delay = Math.min(1500 * Math.pow(2, g_trackerSaveFailureCount), 2e4);
setTimeout(() => {
flushTrackerSave().catch(() => {});
}, delay);
}
if (!isNetworkError) {
trackerDebug("flush save failed — local copy preserved", {
error: err?.message || String(err)
});
}
if (isExit) {
g_bbSyncRetryNeeded = true;
return {
ok: false
};
}
if (isNetworkError) {
bbScheduleSyncRetry();
if (g_trackerSaveFailureCount >= 3) bbSetTrackerSyncError(bbTrackerSyncErrorLabel(err));
else trackerDebug("transient tracker network failure — local state preserved and retry scheduled", { consecutiveFailures: g_trackerSaveFailureCount, error: String(err?.message || err).slice(0, 100) });
} else bbSetTrackerSyncError("upload failed: " + String(err?.message || err).slice(0, 80));
return {
ok: false
};
} finally {
renderTrackerAnalytics();
}
}
