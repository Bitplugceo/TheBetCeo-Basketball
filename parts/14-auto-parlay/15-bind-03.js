/* PART of index.html. Inside , piece 14 of 15. */
function bind() {
var hb = $("trackerAutoParlayBtn");
if (hb) hb.addEventListener("click", openPanel);
$("apClose").addEventListener("click", closePanel);
$("apPill").addEventListener("click", openPanel);
$("apPill").addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPanel(); } });
function setLegs(n) {
S.cfg.legs = clampInt(n, 1, SlipMix.MAX, S.cfg.legs); S.cfg.noCap = 1;
save();
render();
}
$("apLegsMinus").addEventListener("click", function() {
setLegs(SlipMix.step(S.cfg.legs, -1, Number(ctx.canLegs) || 0));
});
$("apLegsPlus").addEventListener("click", function() {
setLegs(SlipMix.step(S.cfg.legs, 1, Number(ctx.canLegs) || 0));
});
$("apLegs").addEventListener("input", function() {
var raw = String($("apLegs").value || "").trim();
if (!/^\d{1,3}$/.test(raw)) return;
var n = parseInt(raw, 10);
if (n >= 1 && n <= SlipMix.MAX && n !== S.cfg.legs) setLegs(n);
});
$("apLegs").addEventListener("change", function() {
setLegs(SlipMix.typed($("apLegs").value)); $("apLegs").value = SlipMix.box(S.cfg.legs);
});
function setDay(d) {
if (ctx.running) {
if ($("apStatus")) $("apStatus").textContent = "Wait until this run is finished, then change the day.";
return;
}
S.cfg.day = d;
save();
render();
apShowReady();
var modal = $("apLeagueModal");
if (modal && modal.classList.contains("open")) {
drawLeagues($("apLeagueSearch") && $("apLeagueSearch").value || "");
}
}
function positionApDayMenu() {
  var menu = $("apDayMenu"), btn = $("apDayBtn");
  if (!menu || !btn || !menu.classList.contains("open")) return;
  var r = btn.getBoundingClientRect(), vw = Math.max(320, window.innerWidth || 320), vh = Math.max(320, window.innerHeight || 320);
  menu.style.position = "fixed"; menu.style.right = "auto"; menu.style.bottom = "auto"; menu.style.transform = "none";
  menu.style.width = Math.max(120, Math.round(r.width)) + "px";
  menu.style.maxWidth = Math.max(120, vw - 16) + "px";
  menu.style.maxHeight = Math.max(100, vh - 16) + "px";
  menu.style.left = "8px"; menu.style.top = "8px";
  var mr = menu.getBoundingClientRect(), mw = Math.min(mr.width || 120, vw - 16), mh = Math.min(mr.height || 90, vh - 16);
  var left = Math.max(8, Math.min(r.left, vw - mw - 8));
  var top = r.bottom + 4;
  if (top + mh > vh - 8) top = r.top - mh - 4;
  top = Math.max(8, Math.min(top, vh - mh - 8));
  menu.style.left = Math.round(left) + "px"; menu.style.top = Math.round(top) + "px";
}
function closeApDayMenu() {
  var menu = $("apDayMenu");
  if (menu) menu.classList.remove("open"); $("apDayBtn").setAttribute("aria-expanded", "false");
}
function openApDayMenu() {
  var menu = $("apDayMenu");
  if (!menu) return;
  if (menu.parentNode !== document.body) document.body.appendChild(menu);
  menu.classList.add("open"); $("apDayBtn").setAttribute("aria-expanded", "true");
  positionApDayMenu();
}
$("apDayBtn").addEventListener("click", function(e) {
  e.stopPropagation();
  var menu = $("apDayMenu");
  if (menu && menu.classList.contains("open")) closeApDayMenu(); else openApDayMenu();
});
$("apDayMenu").addEventListener("click", function(e) {
  e.stopPropagation();
  var b = e.target && e.target.closest && e.target.closest("button");
  if (!b) return;
  setDay(Number(b.dataset.d) === 1 ? 1 : 0);
  closeApDayMenu();
});
document.addEventListener("click", function(e) {
  var menu = $("apDayMenu"), btn = $("apDayBtn");
  if (!menu || !menu.classList.contains("open")) return;
  if (menu.contains(e.target) || btn && (btn === e.target || btn.contains(e.target))) return;
  closeApDayMenu();
});
window.addEventListener("resize", positionApDayMenu, { passive: true });
window.addEventListener("scroll", positionApDayMenu, true);
$("apSettingsBtn").addEventListener("click", function() {
var s = $("apSettings");
if (!s) return;
s.classList.toggle("open");
$("apSettingsBtn").classList.toggle("on", s.classList.contains("open")); $("apSettingsBtn").setAttribute("aria-expanded", s.classList.contains("open") ? "true" : "false");
});
