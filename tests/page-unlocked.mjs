/* The app opens only when the server has said that the unlock of this device counts (owner's order of 29 Dec 2026). A page test that has no server answers that one question itself:
   import { serverSaysUnlocked } from "./page-unlocked.mjs";  await page.addInitScript(serverSaysUnlocked);
   With `true` behind it the phone also holds an unlock at the first start:  await page.addInitScript(serverSaysUnlocked, true);
   Every other request of the page goes the way the test chose. tests/lock-check-page.test.mjs proves what happens without a good answer. */
export function serverSaysUnlocked(give) {
  try { if (give === true && !sessionStorage.getItem("__given")) { sessionStorage.setItem("__given", "1"); ["BB_LOCK_TOKEN_V2", "IH_LOCK_TOKEN_V3", "AF_LOCK_TOKEN_V3", "BZ_LOCK_TOKEN_V3", "TN_LOCK_TOKEN_V3", "FB_LOCK_TOKEN_V3"].forEach((k) => localStorage.setItem(k, JSON.stringify({ token: "t", exp: Date.now() + 36e5 }))); } } catch (_e) { }
  const real = window.fetch; if (typeof real !== "function") return;
  window.fetch = function (input) { const u = typeof input === "string" ? input : String(input && input.url || input); return /\/lock\/v1\/check\?/.test(u) ? Promise.resolve(new Response('{"ok":true,"configured":true,"valid":true}', { status: 200, headers: { "Content-Type": "application/json" } })) : real.apply(this, arguments); };
}
