/* PART of index.html. Inside , piece 14 of 15. */
function seg(id, fn) {
$(id).addEventListener("click", function(e) {
var b = e.target && e.target.closest && e.target.closest("button");
if (!b) return;
fn(b);
save();
render();
});
}
seg("apGradeSeg", function(b) {
S.cfg.minGrade = b.dataset.g;
});
seg("apRankSeg", function(b) {
S.cfg.rankBy = b.dataset.r === "TIME" ? "TIME" : "WIN" ;
});
$("apSortTime").addEventListener("click", function() {
ctx.sortTime = ctx.sortTime !== true;
$("apSortTime").classList.toggle("on", ctx.sortTime === true);
$("apSortTime").setAttribute("aria-pressed", ctx.sortTime === true ? "true" : "false");
render();
});
$("apLeaguesBtn").addEventListener("click", openLeagues);
$("apLeagueDone").addEventListener("click", closeLeagues);
$("apLeagueSearch").addEventListener("input", function() {
drawLeagues($("apLeagueSearch").value);
});
$("apLeagueList").addEventListener("change", function(e) {
var t = e.target;
if (t && t.type === "checkbox") {
setLeague(t.value, t.checked);
save();
updateLeagueCount();
}
});
(function bindLeagueAZ() {
var az = $("apLeagueAZ"), list = $("apLeagueList");
if (!az || !list) return;
var dragging = false, lastJ = "";
function jump(L) {
var h = $("apLL_" + L);
if (h) { h.style.position = "static"; var top = h.offsetTop; h.style.position = ""; list.scrollTop = top; }
}
function go(y) {
if (!az.children.length) return;
var letters = Array.prototype.map.call(az.children, function (b) { return b.dataset.l; }), r = az.getBoundingClientRect(), i = Math.floor((y - r.top) / (r.height / letters.length));
i = Math.max(0, Math.min(letters.length - 1, i));
