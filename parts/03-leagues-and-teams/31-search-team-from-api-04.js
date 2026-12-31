/* PART of index.html. */
document.addEventListener("keydown", e => {
if (!activeDropTeam) return;
const dropId = activeDropTeam === "A" ? "dropA" : "dropB";
const drop = document.getElementById(dropId);
const items = [ ...drop.querySelectorAll("div:not(.group-label)") ];
if (!items.length) return;
const current = drop.querySelector(".active");
const idx = items.indexOf(current);
if (e.key === "ArrowDown") {
e.preventDefault();
if (current) current.classList.remove("active");
items[Math.min(idx + 1, items.length - 1)].classList.add("active");
} else if (e.key === "ArrowUp") {
e.preventDefault();
if (current) current.classList.remove("active");
items[Math.max(idx - 1, 0)].classList.add("active");
} else if (e.key === "Enter") {
if (current) {
e.preventDefault();
current.dispatchEvent(new MouseEvent("mousedown"));
}
} else if (e.key === "Escape") {
closeDrop(dropId);
activeDropTeam = null;
}
});
function makeSectionsCollapsible() {
document.querySelectorAll(".section").forEach(section => {
if (section.dataset.collapsibleReady === "1") return;
const heading = section.querySelector("h3");
if (!heading) return;
section.dataset.collapsibleReady = "1";
const titleHTML = heading.innerHTML;
const body = document.createElement("div");
body.className = "section-body";
const children = [ ...section.childNodes ];
children.forEach(node => {
if (node !== heading) body.appendChild(node);
});
const btn = document.createElement("button");
btn.type = "button";
btn.className = "section-toggle"; btn.setAttribute("aria-expanded", "false");
const titleSpan = document.createElement("span");
titleSpan.className = "toggle-title";
titleSpan.innerHTML = titleHTML;
const iconSpan = document.createElement("span");
iconSpan.className = "toggle-icon";
iconSpan.innerHTML = "&#9662;";
btn.appendChild(titleSpan);
btn.appendChild(iconSpan);
btn.addEventListener("click", ev => {
const ae = document.activeElement;
if (ae && section.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
ev.preventDefault();
ev.stopPropagation();
return;
}
section.classList.toggle("collapsed"); btn.setAttribute("aria-expanded", section.classList.contains("collapsed") ? "false" : "true");
});
section.innerHTML = "";
section.appendChild(btn);
section.appendChild(body);
section.classList.add("collapsed");
});
}
function validateTeamId(id, league) {
if (!id) return false;
if (!/^\s*\d+\s*$/.test(String(id))) return false;
const n = Number(id);
if (!Number.isSafeInteger(n)) return false;
if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).toLowerCase().trim()) === "nba") return n >= 1 && n <= 30;
if ((typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league).toLowerCase().trim()) === "ncaa") return n >= 2;
return n > 0;
}
