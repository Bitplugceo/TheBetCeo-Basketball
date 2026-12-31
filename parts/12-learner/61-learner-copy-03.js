/* PART of index.html. */
const payload = await p;
if (!ok) {
try {
if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
await navigator.clipboard.writeText(payload);
ok = true;
}
} catch (_e) {
ok = false;
}
}
if (!ok) ok = fallbackCopy(payload);
if (!ok) throw new Error("Safari did not grant clipboard access. Use the page Copy button from the open page and allow clipboard access.");
if (button) tell(doneLabel);
return {
ok: true,
characters: payload.length,
includesCollapsedDetails: true
};
} catch (e) {
if (button && prior != null) button.textContent = prior;
if (typeof alert === "function") alert("Full Learning-page copy failed: " + String(e && e.message || e));
return {
ok: false,
error: String(e && e.message || e)
};
} finally {
window.__bbCopyPageBusy = false;
}
};
window.bbDownloadEntireLearningPage = function(button) {
return window.bbCopyEntireLearningPage(button, { download: true });
};
})();
