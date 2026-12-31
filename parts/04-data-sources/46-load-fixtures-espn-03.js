/* PART of index.html. */
function bbLabelCapture() {
const root = document.querySelector(".wrapper");
if (!root) return null;
const map = new Map;
root.querySelectorAll("*").forEach(el => {
if (!bbLabelEligible(el)) return;
if (el.parentElement && map.has(el.parentElement)) return;
map.set(el, {
html: el.innerHTML,
cls: el.getAttribute("class"),
style: el.getAttribute("style"),
title: el.getAttribute("title"),
hidden: el.hidden
});
});
const all = new Set(root.querySelectorAll("*"));
return {
map: map,
all: all
};
}
