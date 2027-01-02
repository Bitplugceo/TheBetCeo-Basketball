/* Every function the joined page and the joined server call has to exist. On 1 January 2027 six helpers were deleted while their callers stayed: new tracked picks and the tracker report stopped with an error.
   The code is read as a tree with names and scopes, so a name in a text or a comment never counts. Node brings the reader (acorn) itself; the test starts itself again with the flag that opens it.
   Run: node tests/names-exist.test.mjs */
import { spawnSync } from "node:child_process"; import { createRequire } from "node:module"; import { fileURLToPath } from "node:url"; import fs from "node:fs";
const me = fileURLToPath(import.meta.url), FLAG = "--expose-internals";
if (!process.execArgv.includes(FLAG)) { const r = spawnSync(process.execPath, [FLAG, me], { stdio: "inherit" }); process.exit(r.status === null ? 1 : r.status); }
const { parse } = createRequire(import.meta.url)("internal/deps/acorn/acorn/dist/acorn"), root = new URL("../", import.meta.url), read = (f) => fs.readFileSync(new URL(f, root), "utf8");
const isFn = (n) => /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/.test(n.type), kids = (n) => Object.keys(n).flatMap((k) => { const v = n[k]; return Array.isArray(v) ? v.filter((x) => x && x.type) : v && v.type ? [v] : []; });
const named = (p, add) => { if (!p) return; if (p.type === "Identifier") add(p.name); else if (p.type === "ObjectPattern") p.properties.forEach((x) => named(x.value || x.argument, add)); else if (p.type === "ArrayPattern") p.elements.forEach((x) => named(x, add)); else if (p.type === "AssignmentPattern") named(p.left, add); else if (p.type === "RestElement") named(p.argument, add); };
/* scripts: [{ name, code, at }]; returns the called names nobody defines, with the first place */
function missing(scripts, module) {
  const world = new Set(), calls = [], safe = new Set();
  const walk = (n, scope, top, src) => {
    if (n.type === "FunctionDeclaration" || n.type === "ClassDeclaration") { if (n.id) scope.add(n.id.name); }
    let here = scope;
    if (isFn(n) || n.type === "ClassExpression") { here = Object.assign(new Set(), { up: scope }); if (n.id) here.add(n.id.name); if (isFn(n)) { here.add("arguments"); n.params.forEach((p) => named(p, (x) => here.add(x))); } }
    else if (/^(BlockStatement|For(In|Of)?Statement|CatchClause|SwitchStatement|StaticBlock)$/.test(n.type)) { here = Object.assign(new Set(), { up: scope, block: true }); if (n.type === "CatchClause") named(n.param, (x) => here.add(x)); }
    if (n.type === "VariableDeclaration") { let s = here; if (n.kind === "var") while (s.block) s = s.up; n.declarations.forEach((d) => named(d.id, (x) => s.add(x))); }
    if (/^Import\w*Specifier$/.test(n.type)) here.add(n.local.name);
    /* window.x = .. and x = .. without a declaration make a name for the whole page */
    if (n.type === "AssignmentExpression") { const l = n.left; if (l.type === "Identifier") world.add(l.name); if (l.type === "MemberExpression" && !l.computed && l.object.type === "Identifier" && /^(window|globalThis|self|root|g|w|global)$/.test(l.object.name)) world.add(l.property.name); }
    /* asked with typeof first: the caller knows it may be absent */
    if (n.type === "UnaryExpression" && n.operator === "typeof" && n.argument.type === "Identifier") safe.add(src.name + ":" + n.argument.name);
    if ((n.type === "CallExpression" || n.type === "NewExpression") && n.callee.type === "Identifier") calls.push({ name: n.callee.name, scope: here, src, line: src.at + n.loc.start.line - 1 });
    kids(n).forEach((k) => walk(k, here, top, src));
  };
  for (const s of scripts) { const tree = parse(s.code, { ecmaVersion: "latest", sourceType: module ? "module" : "script", locations: true, allowHashBang: true }), top = module ? Object.assign(new Set(), { up: world }) : world; walk(tree, top, top, s); }
  const known = (c) => { for (let s = c.scope; s; s = s.up) if (s.has(c.name)) return true; return false; }, out = new Map();
  for (const c of calls) if (!known(c) && !(c.name in globalThis) && !BROWSER.has(c.name) && !safe.has(c.src.name + ":" + c.name) && !out.has(c.name)) out.set(c.name, c.src.name + ":" + c.line);
  return [...out].map(([k, v]) => k + " (" + v + ")");
}
const BROWSER = new Set("Image MutationObserver IntersectionObserver ResizeObserver FileReader DOMParser XMLHttpRequest Notification getComputedStyle requestAnimationFrame cancelAnimationFrame matchMedia Option IDBKeyRange alert confirm prompt requestIdleCallback cancelIdleCallback scrollTo KeyboardEvent MouseEvent addEventListener removeEventListener HTMLRewriter FixedLengthStream require importScripts".split(" "));
const scriptsOf = (html) => { const out = []; for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) if (!/\bsrc=|type="(?!text\/javascript|module)/.test(m[1]) && m[2].trim()) out.push({ name: "index.html", code: m[2], at: html.slice(0, m.index + m[0].indexOf(">") + 1).split("\n").length }); return out; };
let fail = 0; const ok = (n, c, x) => { if (!c) { fail++; console.log("  FAIL " + n + (x ? " — " + x : "")); } };
/* the test itself has to see a deleted helper, also behind a scope and a text */
const probe = (code) => missing([{ name: "x", code, at: 1 }]).join();
ok("self check: a gone helper is seen", probe("function a(){ return gone(1); } /* gone() */") === "gone (x:1)", probe("function a(){ return gone(1); }"));
ok("self check: a helper of another function does not count", probe("function a(){ function inner(){} } inner();") === "inner (x:1)"); ok("self check: defined, handed over, asked first or in a text: fine", probe("const f = () => 1; f(); function g(cb){ cb(); } window.h = f; h(); if (typeof maybe === 'function') maybe(); 'text(1)'; { let z = f; z(); }") === "");
/* open faults of the audit report, told to the owner and waiting for the order to fix them: each name leaves this list with its fix. A new name never joins it */
const OPEN = ["bbValueLetter", "bbGateFailed", "bbALInit"], bare = (x) => x.split(" ")[0];
const all = missing(scriptsOf(read("index.html"))), server = missing([{ name: "new-worker.js", code: read("new-worker.js"), at: 1 }], true);
const page = all.filter((x) => !OPEN.includes(bare(x))), closed = OPEN.filter((x) => !all.some((y) => bare(y) === x));
if (all.length > page.length) console.log("  OPEN, waiting for the owner's order: " + all.filter((x) => OPEN.includes(bare(x))).join(", "));
ok("the list of open faults is up to date", !closed.length, "take off the list: " + closed.join(", ")); ok("the page calls only functions that exist", !page.length, page.join(", ")); ok("the server calls only functions that exist", !server.length, server.join(", "));
console.log((fail ? "FAIL" : "PASS") + " names exist: " + fail + " failed"); process.exit(fail ? 1 : 0);
