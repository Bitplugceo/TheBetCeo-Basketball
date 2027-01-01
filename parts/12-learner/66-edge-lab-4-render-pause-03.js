/* PART of index.html. Inside bbEdgeLabModule, piece 4 of 5. */
function render() {
var body = $("elBody");
if (!body) return;
var tabs = $("elTabs");
if (tabs) Array.prototype.forEach.call(tabs.children, function(b) {
b.classList.toggle("on", b.getAttribute("data-t") === tab);
});
var html = "";
try {
var ext = extraTabs.filter(function(t) {
return t.id === tab;
})[0];
html = ext ? ext.fn() : tab === "clv" ? renderClv() : tab === "rec" ? renderRecords() : tab === "cal" ? renderCal() : renderPause();
} catch (e) {
html = '<div class="el-card"><p class="el-p">Could not build this view: ' + esc(e && e.message || e) + "</p></div>";
}
body.innerHTML = html;
try {
var ext2 = extraTabs.filter(function(t) {
return t.id === tab;
})[0];
if (ext2 && ext2.after) ext2.after(body);
} catch (_ea) {}
Array.prototype.forEach.call(body.querySelectorAll("[data-release]"), function(btn) {
btn.onclick = function() {
btn.disabled = true;
btn.textContent = "Releasing…";
releaseScope(btn.getAttribute("data-release"));
render();
};
});
var cn = $("elCapNow");
if (cn) cn.onclick = async function() {
cn.disabled = true;
cn.textContent = "Capturing…";
try {
await captureClosing();
} catch (e) {}
render();
};
}
function ensureOverlay() {
var el = $("bbEdgeLab");
if (el) return el;
el = document.createElement("div");
el.id = "bbEdgeLab";
el.setAttribute("aria-hidden", "true");
el.innerHTML = '<div class="el-head"><span class="el-title">📈 Edge Lab</span><button type="button" class="el-x" id="elClose">✕</button></div>' + '<div class="el-tabs" id="elTabs"></div>' + '<div class="el-body" id="elBody"></div>';
document.body.appendChild(el);
buildTabs();
$("elClose").addEventListener("click", close);
$("elTabs").addEventListener("click", function(e) {
var t = e.target && e.target.getAttribute && e.target.getAttribute("data-t");
if (t) {
tab = t;
render();
var b = $("elBody");
if (b) b.scrollTop = 0;
}
});
return el;
}
function open(which) {
if (which) tab = [ "clv", "rec", "cal", "pause" ].includes(which) || extraTabs.some(function(t) { return t.id === which; }) ? which : "clv";
var el = ensureOverlay();
el.classList.add("open");
el.setAttribute("aria-hidden", "false");
var b = $("elBody");
if (b) b.innerHTML = '<div class="el-card"><p class="el-p">Loading…</p></div>';
setTimeout(render, 30);
}
function close() {
var el = $("bbEdgeLab");
if (el) {
el.classList.remove("open");
el.setAttribute("aria-hidden", "true");
}
}
