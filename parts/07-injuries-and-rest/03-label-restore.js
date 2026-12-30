/* PART of index.html. */
function bbLabelRestore(snap) {
if (!snap) return 0;
let n = 0;
const setAttr = (el, a, v) => {
if (v == null) {
if (el.hasAttribute(a)) {
el.removeAttribute(a);
n++;
}
} else if (el.getAttribute(a) !== v) {
el.setAttribute(a, v);
n++;
}
};
snap.map.forEach((d, el) => {
if (!el.isConnected) return;
if (el.innerHTML !== d.html) {
el.innerHTML = d.html;
n++;
}
setAttr(el, "class", d.cls);
setAttr(el, "style", d.style);
setAttr(el, "title", d.title);
if (el.hidden !== d.hidden) {
el.hidden = d.hidden;
n++;
}
});
const root = document.querySelector(".wrapper");
if (root) root.querySelectorAll("*").forEach(el => {
if (snap.all.has(el) || !el.isConnected) return;
if (el.closest("#results,#syndicateDashboard,#dropA,#dropB,select,#bbLeaguePickBtn")) return;
let p = el.parentElement, ownedByLabel = false;
while (p && p !== root) {
if (snap.map.has(p)) {
ownedByLabel = true;
break;
}
p = p.parentElement;
}
if (ownedByLabel) return;
if (el.querySelector(BB_LABEL_FORM_SEL) || el.matches(BB_LABEL_FORM_SEL)) return;
el.remove();
n++;
});
return n;
}
