/* PART of index.html. */
(function() {
try {
    var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    var apply = function (d) { document.documentElement.style.background = d ? "#0c0c0c" : ""; document.documentElement.classList.toggle("dark-mode", d); if (document.body) document.body.classList.toggle("dark-mode", d); };
    if (mq) { apply(mq.matches); document.addEventListener("DOMContentLoaded", function () { apply(mq.matches); }); }
    if (mq && mq.addEventListener) mq.addEventListener("change", function (e) { apply(e.matches); });
    else if (mq && mq.addListener) mq.addListener(function (e) { apply(e.matches); });
} catch (e) {}
})();
