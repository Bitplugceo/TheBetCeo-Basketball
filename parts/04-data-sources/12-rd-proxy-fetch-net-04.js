/* PART of index.html. */
workerTimeoutMs: workerTimeoutMs
});
}
} catch (_noteErr) {
if (typeof reportSoftFailure === "function") reportSoftFailure("empty-catch", _noteErr);
}
try {
const workerData = await fetchJson(WORKER_URL + "?url=" + encodeURIComponent(url), "Worker", undefined, Math.min(workerTimeoutMs, _left()));
try {
if (directErr && directErr.name === "TypeError" && !directErr.bbRdSkip) _bbRdDirectBlocked.set(_host, Date.now());
} catch (_rd4) {}
if (String(url).includes("/summary?event=")) {
trackerDebug("summary fetch ok via worker", {
event: String(url).split("event=")[1]?.split("&")[0] || "",
source: "worker"
});
}
if (bbRdCacheable(url, workerData)) _proxyFetchCache.set(cacheKey, {
data: workerData,
timestamp: Date.now()
});
_proxyFetchCacheEvictIfNeeded();
return workerData;
} catch (workerErr) {
engineDebug("Direct allowlisted fetch failed — no unverified public proxy fallback", {
request: fetchLabel,
error: directErr?.message || String(directErr),
workerError: workerErr?.message || String(workerErr)
});
const _workerMsg = workerErr && workerErr.message ? workerErr.message : String(workerErr);
const _directMsg = directErr ? directErr && directErr.message ? directErr.message : String(directErr) : "";
const _finalErr = new Error("proxy fetch failed: " + _workerMsg + (_directMsg ? " (direct: " + _directMsg + ")" : ""));
try {
_finalErr.cause = workerErr;
} catch (_pfCause) {}
if (workerErr && workerErr.name) {
try {
_finalErr.bbRdWorkerErrorName = workerErr.name;
} catch (_pfName) {}
}
throw _finalErr;
}
}
} catch (outerErr) {
throw outerErr;
}
}
/* END LOCKED INPUT */
