/* PART of index.html. */
function scrollResultsIntoViewNow(table) {
const target = table && table.closest && table.closest(".table-wrap") || table || document.getElementById("results");
if (!target) return;
try {
target.scrollIntoView({
behavior: "smooth",
block: "start",
inline: "nearest"
});
} catch (_e) {
try {
target.scrollIntoView(true);
} catch (_e2) {}
}
}
function bbCtxCarryPack(root) {
const pool = [], index = new Map, open = new Set;
/* a number that JSON can not hold, and a date, travel with a mark; a circle can not travel */
const mark = v => {
if (typeof v === "number" && !Number.isFinite(v)) return { __bbNum: String(v) };
if (v instanceof Date) return { __bbDate: v.getTime() };
if (!v || typeof v !== "object") return v;
if (open.has(v)) throw new Error("circle");
open.add(v);
const out = Array.isArray(v) ? v.map(mark) : Object.fromEntries(Object.keys(v).map(k => [ k, mark(v[k]) ]));
open.delete(v);
return out;
};
const walk = v => {
if (!v || typeof v !== "object") return v;
const s = JSON.stringify(v);
if (s === undefined) return undefined;
if (s.length >= 120 && index.has(s)) return { __bbRef: index.get(s) };
const out = Array.isArray(v) ? v.map(walk) : Object.keys(v).reduce((o, k) => { const w = walk(v[k]); if (w !== undefined) o[k] = w; return o; }, {});
if (s.length >= 120) { index.set(s, pool.length); pool.push(out); return { __bbRef: pool.length - 1 }; }
return out;
};
let tree;
try { tree = walk(mark(root)); } catch (_circle) { return null; }
return { v: 1, pool: pool, tree: tree };
}
function bbCtxCarryUnpack(p) {
if (!p || p.v !== 1 || !Array.isArray(p.pool)) return null;
const done = new Map;
const res = (v, depth) => {
if (!v || typeof v !== "object") return v;
if (depth > 200) throw new Error("depth");
if (!Array.isArray(v) && typeof v.__bbRef === "number" && Object.keys(v).length === 1) {
const i = v.__bbRef;
if (!Number.isInteger(i) || i < 0 || i >= p.pool.length) throw new Error("pointer");
if (!done.has(i)) done.set(i, 1);
return res(p.pool[i], depth + 1);
}
if (typeof v.__bbNum === "string") return Number(v.__bbNum);
if ("__bbDate" in v) return new Date(v.__bbDate);
return Array.isArray(v) ? v.map(x => res(x, depth + 1)) : Object.keys(v).reduce((o, k) => { o[k] = res(v[k], depth + 1); return o; }, {});
};
try { return res(p.tree, 0); } catch (_torn) { return null; }
}
window.bbCtxCarryPack = bbCtxCarryPack;
window.bbCtxCarryUnpack = bbCtxCarryUnpack;
