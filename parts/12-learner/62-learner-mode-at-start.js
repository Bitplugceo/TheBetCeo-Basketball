/* PART of index.html. */
(function() {
try {
if (typeof window.bbALSetMode === "function") window.bbALSetMode("GUARD"); else {
var _frzG13 = window.BB_ENGINE_OVERHAUL_FREEZE;
if (!((function(){try{var _fg=window.BB_ENGINE_OVERHAUL_FREEZE;if(!_fg||_fg.__brand!=="OVERHAUL-FREEZE-GATE"||typeof _fg.allowsMutation!=="function")return false;if(window.__BB_OVERHAUL_FREEZE_INSTALL_ERROR)return false;var _fd=Object.getOwnPropertyDescriptor(window,"BB_ENGINE_OVERHAUL_FREEZE");if(!_fd||_fd.value!==_fg||_fd.writable!==false||_fd.configurable!==false)return false;return _fg.allowsMutation()===true;}catch(_fe){return false;}})())) {
if (_frzG13 && _frzG13.blocked) _frzG13.blocked("OMEGA", "boot BBAL mode direct re-assert");
} else {
try {
const state = window.__bbALState || window.g_bbAL;
if (state) state.mode = "GUARD";
} catch (_e) {}
}
}
if (window.bbOmega && typeof window.bbOmega.setLevel === "function") window.bbOmega.setLevel(3);
} catch (_e) {}
})();
