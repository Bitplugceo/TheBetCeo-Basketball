/* PART of index.html. Inside , piece 8 of 15. */
function apIntentSet() {
try {
localStorage.setItem(AP_INTENT_KEY, JSON.stringify({
at: Date.now(),
dk: dayKeyOf(S.cfg.day)
}));
} catch (e) {}
}
function apIntentClear() {
try {
localStorage.removeItem(AP_INTENT_KEY);
} catch (e) {}
}
