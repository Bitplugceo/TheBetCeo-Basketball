/* PART of index.html. */
(function (root) {
  "use strict";
  function installStyle(doc) {
    if (doc.getElementById("bbInputScrollStyle")) return;
    var st = doc.createElement("style");
    st.id = "bbInputScrollStyle";
    st.textContent = "/* Director order 2026-12-12: no zoom on double-tap; pinch zoom stays available. */" +
      "* { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }";
    (doc.head || doc.documentElement).appendChild(st);
  }
  if (typeof root.document !== "undefined" && root.document.addEventListener) {
    installStyle(root.document);
  }
})(typeof window !== "undefined" ? window : globalThis);
