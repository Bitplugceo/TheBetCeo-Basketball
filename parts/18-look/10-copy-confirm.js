/* PART of index.html. */
/* Design: A copy starts only after you confirm it. */
(function () {
  "use strict";
  var IDS = { trackerCopyDataBtn: "Copy the whole Learning page / report now?" };
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("#trackerCopyDataBtn, [onclick*='CopyEntireLearningPage']") : null;
    if (!t) return;
    if (window.confirm(IDS[t.id] || "Copy the whole Learning page now?")) return;
    ev.preventDefault(); ev.stopPropagation(); if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
  }, true);
})();
