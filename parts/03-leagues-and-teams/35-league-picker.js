/* PART of index.html. */
(function() {
function init() {
var sel = document.getElementById("leagueSelect");
if (!sel) {
setTimeout(init, 60);
return;
}
var existingBtn = document.getElementById("bbLeaguePickBtn");
if (existingBtn) {
var existingValue = String(sel.value || "");
var existingOpt = existingValue ? Array.prototype.find.call(sel.options, function(o) {
return o.value === existingValue;
}) : null;
existingBtn.textContent = String(existingOpt ? existingOpt.textContent || existingOpt.label || "" : "- Select League -").trim() || "- Select League -";
existingBtn.style.display = "flex";
return;
}
var btn = document.createElement("button");
btn.type = "button";
btn.id = "bbLeaguePickBtn";
btn.className = sel.className || "league-box";
btn.textContent = "- Select League -";
btn.setAttribute("aria-haspopup", "dialog");
sel.parentNode.insertBefore(btn, sel.nextSibling);
var modal = document.createElement("div");
modal.id = "bbLeagueModal"; modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "Choose a league"); 
modal.setAttribute("role", "dialog");
modal.innerHTML = '<div id="bbLeagueSheet"><div id="bbLeagueHead"><input id="bbLeagueSearch" type="search" placeholder="Search league or country" autocomplete="off"><button type="button" id="bbLeagueClose">Close</button></div><div id="bbLeagueBody"><div id="bbLeagueList"></div><div id="bbLeagueAZ" aria-hidden="true"></div></div></div>';
document.body.appendChild(modal);
var list = modal.querySelector("#bbLeagueList"), az = modal.querySelector("#bbLeagueAZ"), search = modal.querySelector("#bbLeagueSearch");
function opts() {
return Array.prototype.filter.call(sel.options, function(o) {
return o.value && !o.hidden;
});
}
function letterOf(t) {
var c = String(t || "").trim().charAt(0).normalize("NFD").charAt(0).toUpperCase(); c = { "Ø": "O", "Ł": "L", "Đ": "D", "Æ": "A", "Þ": "T" }[c] || c;
return /[A-Z]/.test(c) ? c : "#";
}
function label() {
var value = String(sel.value || "");
var o = value ? Array.prototype.find.call(sel.options, function(opt) {
return opt.value === value;
}) : null;
var text = o ? String(o.textContent || o.label || "").trim() : "- Select League -";
if (!text) text = "- Select League -";
btn.textContent = "";
var sp = document.createElement("span");
sp.textContent = text || "- Select League -";
var c = document.createElement("span");
c.className = "bbcar";
c.textContent = "▾";
btn.appendChild(sp);
btn.appendChild(c);
btn.setAttribute("data-selected-league", value);
btn.setAttribute("aria-label", text);
}
function render(q) {
q = String(q || "").toLowerCase().trim();
list.innerHTML = "";
var have = {}, last = null;
opts().sort(function (a, b) { return (letterOf(a.textContent) === "#" ? 0 : 1) - (letterOf(b.textContent) === "#" ? 0 : 1) || String(a.textContent).localeCompare(String(b.textContent)); }).forEach(function(o) {
var t = o.textContent;
if (q && t.toLowerCase().indexOf(q) < 0 && o.value.indexOf(q) < 0) return;
var L = letterOf(t);
if (L !== last) {
var h = document.createElement("div");
h.className = "bbh";
h.textContent = L;
if (!have[L]) h.id = "bbLL_" + L;
list.appendChild(h);
have[L] = 1;
last = L;
}
var d = document.createElement("div");
d.className = "bbo" + (o.value === sel.value ? " sel" : "");
d.textContent = t;
d.dataset.v = o.value;
d.tabIndex = 0;
d.setAttribute("role", "button");
if (o.value === sel.value) d.setAttribute("aria-current", "true");
list.appendChild(d);
});
offs = {};
az.innerHTML = "";
((have["#"] ? "#" : "") + "ABCDEFGHIJKLMNOPQRSTUVWXYZ").split("").forEach(function(L) {
var b = document.createElement("b");
b.textContent = L;
b.dataset.l = L;
if (!have[L]) b.className = "off";
az.appendChild(b);
});
}
var offs = {}, lastJ = "";
