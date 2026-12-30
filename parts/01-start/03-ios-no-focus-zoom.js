/* PART of index.html. */
(function () {
try {
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent || "") || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (!ios) return;
  var m = document.querySelector('meta[name="viewport"]');
  if (m && !/maximum-scale/i.test(m.getAttribute("content") || "")) m.setAttribute("content", "width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover");
} catch (_e) {}
})();
