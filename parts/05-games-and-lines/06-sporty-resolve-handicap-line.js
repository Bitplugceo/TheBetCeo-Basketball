/* PART of index.html. */
(function() {
if (typeof document === "undefined") return;
document.addEventListener("change", function(e) {
var el = e && e.target, m = el && /^(?:(hcp)|ft|h1|h2|team[AB](?:Q1)?|h1Team[AB]|hq|lq|q[1-4])Market$/.exec(String(el.id || ""));
if (!m) return;
if (!m[1] && window.__bbTypedWhole) delete window.__bbTypedWhole[el.id];
if (!/^\s*[+-]?\d{1,4}(?:[.,]0*)?\s*$/.test(String(el.value || ""))) return;
var n = Number(String(el.value).replace(",", "."));
if (!m[1] && !(n > 0)) return;
var half = bbHalfLine(n);
if (m[1]) bbHcpWholeNote(n, half); else if (Number.isInteger(n)) window.__bbTypedWhole = Object.assign({}, window.__bbTypedWhole, { [el.id]: { whole: n, used: half, fixture: bbHcpFixture() } });
el.value = (m[1] && half > 0 ? "+" : "") + half;
}, true);
})();
/* Design: A whole-number handicap line becomes the .5 line above it. */
/* LOCKED INPUT bbSportyHcpWholeToHalf: owner order, do not change. */
function bbSportyHcpWholeToHalf(c, all) {
if (!c || !Number.isInteger(c.line)) return null;
var hl = c.line + .5, xs = (all || []).filter(function(x) {
return x.line === hl;
});
var x = xs[0];
if (x) return {
line: x.line,
specifier: x.specifier,
mid: x.mid,
over: null,
under: null,
oids: null,
homePrice: Number(x.homePrice) > 1 ? x.homePrice : null,
awayPrice: Number(x.awayPrice) > 1 ? x.awayPrice : null,
hids: x.hids,
suspended: x.suspended === true
};
return {
line: hl,
specifier: String(c.specifier || "").replace(/((?:^|[|&;,\s])(?:hcp|handicap|spread)=)[+-]?(?:\d+(?:\.\d*)?|\.\d+)/i, "$1" + hl),
mid: c.mid,
over: null,
under: null,
oids: null,
homePrice: null,
awayPrice: null,
hids: c.hids,
suspended: c.suspended === true,
halfFromWhole: c.line
};
}
/* END LOCKED INPUT */
