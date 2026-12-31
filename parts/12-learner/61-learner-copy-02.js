/* PART of index.html. */
const t = captureCurrentPanel();
shown = panel.textContent;
if (!t) missing.push(v[1]);
if (t) parts.push("=".repeat(24) + " VIEW: " + v[1] + " " + "=".repeat(24) + "\n" + t);
} catch (eV) {
if (v[0] === "configs" && eV && /Legacy ledger/.test(String(eV.message || eV))) throw eV;
missing.push(v[1]);
}
}
try {
if (typeof setTrackerModalView === "function") setTrackerModalView(curView);
await sleep(120);
} catch (_eRestore) {}
let body = parts.join("\n\n");
if (!body) body = captureCurrentPanel();
if (!body) throw new Error("No copyable page text was found.");
let edgeText = "";
try {
if (window.bbEdgeLab && typeof window.bbEdgeLab.open === "function") {
const elRoot0 = document.getElementById("bbEdgeLab");
const wasOpen = !!(elRoot0 && elRoot0.classList.contains("open"));
const prevTabBtn = elRoot0 ? elRoot0.querySelector("#elTabs .on") : null;
const prevTab = prevTabBtn ? prevTabBtn.getAttribute("data-t") : null;
window.bbEdgeLab.open("clv");
await sleep(300);
const collect = () => {
const r = document.getElementById("bbEdgeLab");
return r ? Array.from(r.querySelectorAll("#elTabs [data-t]")) : [];
};
const seen = new Set();
const tabList = collect().map(b => ({ id: b.getAttribute("data-t"), label: b.textContent ? b.textContent.trim() : b.getAttribute("data-t") })).filter(t => { if (!t.id || seen.has(t.id)) return false; seen.add(t.id); return true; });
const chunks = [];
for (const t of tabList) {
try {
window.bbEdgeLab.open(t.id);
await sleep(300);
const bEl = document.getElementById("elBody");
chunks.push("--- EDGE LAB TAB: " + t.label + " ---\n" + String(bEl && bEl.innerText || "").trim());
} catch (_eTab) { missing.push("Edge Lab: " + t.label); }
}
if (chunks.length) edgeText = "\n\nFULL EDGE LAB (all tabs)\n========================\n" + chunks.join("\n\n");
if (wasOpen) window.bbEdgeLab.open(prevTab || "clv");
else if (typeof window.bbEdgeLab.close === "function") window.bbEdgeLab.close();
}
} catch (_eEdge) { missing.push("Edge Lab"); }
body = (missing.length ? "NOT COMPLETE. Missing: " + missing.join(", ") + "\n\n" : "") + body + edgeText;
const titleEl = document.getElementById("trackerHeadTitle");
const title = titleEl && titleEl.textContent ? titleEl.textContent.trim() : "THEBETCEO Learning page";
return title + "\n" + "=".repeat(Math.min(60, Math.max(8, title.length))) + "\n" + body;
};
try {
const canItem = !!(navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof window.ClipboardItem === "function");
const p = buildPayload();
if (opts && opts.download) {
const payload = await p;
let downloaded = false;
try {
const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const blob = new Blob([ payload ], { type: "text/plain;charset=utf-8" });
const url = URL.createObjectURL(blob);
const a = document.createElement("a");
a.href = url;
a.download = "bb-learning-page-" + stamp + ".txt";
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_eR) {} }, 4000);
downloaded = true;
} catch (_eDl) {}
if (button) tell(downloaded ? "Downloaded \u2713" : "Download failed");
return { ok: downloaded, characters: payload.length, downloaded: downloaded };
}
let ok = false;
if (canItem) {
try {
await navigator.clipboard.write([ new window.ClipboardItem({
"text/plain": p.then(t => new Blob([ t ], {
type: "text/plain"
}))
}) ]);
ok = true;
} catch (_e) {
ok = false;
}
}
