/* LOCKED NOTES of the second round: LOCKED #1500 (issue 802) */
/* Browser regression: the word Close in the league list can be read (it was white on light grey). LOCKED #766. No network, no real data. */
import { createRequire } from "module"; import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const { chromium } = createRequire(import.meta.url)("playwright"), html = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "index.html"), "utf8");
let pass = 0, fail = 0; const ok = (n, c, x) => { if (c) pass++; else { fail++; console.log("  FAIL " + n + " " + JSON.stringify(x)); } };
const b = await chromium.launch();
for (const colorScheme of ["light", "dark"]) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, colorScheme });
  await c.route("**/*", (r) => (r.request().url().split("?")[0] === "http://phone.test/" ? r.fulfill({ status: 200, contentType: "text/html", body: html }) : r.fulfill({ status: 503, contentType: "application/json", body: "{}" })));
  const p = await c.newPage(); await p.goto("http://phone.test/"); const found = await p.waitForFunction(() => (document.querySelector('[id$="LeagueClose"]') || { getBoundingClientRect: () => ({}) }).getBoundingClientRect().height > 0 || (document.querySelector('[id$="LeaguePickBtn"]') || { click() {} }).click(), null, { timeout: 20000 }).then(() => true, () => false); ok(colorScheme + ": the league list is there", found, null);
  const x = found && await p.evaluate(() => { const el = document.querySelector('[id$="LeagueClose"]'), s = getComputedStyle(el), box = el.getBoundingClientRect(), parse = (t) => { const v = t.match(/[\d.]+/g).map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }, over = (f, b) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])), layers = []; for (let n = el; n; n = n.parentElement) layers.unshift(parse(getComputedStyle(n).backgroundColor)); const under = layers.reduce((b, l) => over(l, b), [255, 255, 255]), light = (c) => { const v = c.map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }, a = light(over(parse(s.color), under)), k = light(under); return { text: el.textContent.trim(), seen: box.width > 0 && box.height > 0 && s.display !== "none" && s.visibility !== "hidden" && Number(s.opacity) > 0, word: s.color, under: s.backgroundColor, contrast: (Math.max(a, k) + 0.05) / (Math.min(a, k) + 0.05) }; });
  ok(colorScheme + ": Close can be read", x && x.text === "Close" && x.seen && x.contrast >= 4.5, x); await c.close();
}
await b.close(); console.log("League list Close: " + pass + " passed, " + fail + " failed"); if (fail) process.exit(1);
