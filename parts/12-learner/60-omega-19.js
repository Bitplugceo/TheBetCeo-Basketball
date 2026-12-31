/* PART of index.html. Inside installBBOmega, piece 19 of 19. */
let uiT = 0;
function refreshUi(throttle) {
try {
if (document.querySelector(".bbom-info-overlay.open")) return;
if (document.hidden) return;
if (throttle && nowMs() - uiT < (S.job && S.job.running || settleBusy ? 8e3 : 700)) return;
uiT = nowMs();
if (document.querySelector(".bbom") && typeof window.renderConfigsPanel === "function") window.renderConfigsPanel();
} catch (_e) {}
}
function captureDetailsState(panel) {
const state = Object.create(null), counts = Object.create(null);
if (!panel) return state;
Array.from(panel.querySelectorAll("details")).forEach((el, index) => {
let key;
if (el.id) key = "id:" + el.id; else if (el.dataset && el.dataset.section) key = "section:" + el.dataset.section; else {
const summary = el.querySelector("summary");
const label = String(summary ? summary.textContent : "details").replace(/\s+/g, " ").trim();
counts[label] = (counts[label] || 0) + 1;
key = "summary:" + label + "#" + counts[label];
}
state[key] = !!el.open;
});
return state;
}
function restoreDetailsState(panel, state) {
if (!panel || !state) return;
const counts = Object.create(null);
Array.from(panel.querySelectorAll("details")).forEach(el => {
let key;
if (el.id) key = "id:" + el.id; else if (el.dataset && el.dataset.section) key = "section:" + el.dataset.section; else {
const summary = el.querySelector("summary");
const label = String(summary ? summary.textContent : "details").replace(/\s+/g, " ").trim();
counts[label] = (counts[label] || 0) + 1;
key = "summary:" + label + "#" + counts[label];
}
if (Object.prototype.hasOwnProperty.call(state, key)) el.open = state[key];
});
}
function ensureLearnerInfoButtons(panel) {
if (!panel) return;
const selector = ".bbal-card,.bbal-stat,.bbal-hero,.bbal-notice,.bbbr .hero,.bbbr .k,.bbbr .sec";
Array.from(panel.querySelectorAll(selector)).forEach(card => {
if (card.querySelector(":scope > .bbom-info-auto") || card.querySelector(":scope > .bbom-info-btn") || card.querySelector(":scope > summary > .bbom-info-auto")) return;
const heading = card.querySelector(".bbal-card-title,.bbal-stat .label,.bbal-overline,.bbbr .sec > h3,.bbbr .hero h2,.bbbr .k span:first-child,h2,h3,strong,b") || card.querySelector(".bbal-stat .sub,.bbal-card-sub,.bbal-intro,.muted");
let label = String(heading ? heading.textContent : "Section information").replace(/\s+/g, " ").trim();
if (!label) label = "Section information";
label = label.slice(0, 110);
const keyBase = "learner_info_" + label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 64);
const descNode = card.querySelector(".bbal-card-sub,.bbal-stat .sub,.bbal-intro,.bbal-note,.bbbr .muted,p") || (card.classList.contains("bbal-notice") ? card : null);
const desc = String(descNode ? descNode.textContent : "").replace(/\s+/g, " ").trim().slice(0, 650);
const key = (keyBase || "learner_info_section") + "_" + (Array.from(label + "|" + desc).reduce((h, c) => (h * 31 + c.codePointAt(0)) | 0, 0) >>> 0).toString(36);
INFO[key] = {
title: label + " — information",
body: "<p>" + esc(desc || "This panel presents learner or backtester information for “" + label + "”.") + "</p><p>Use the displayed counts, validation state and evidence together. These diagnostics are descriptive; they do not guarantee future prediction outcomes. Opening this help does not change engine settings or stored results.</p>"
};
const button = document.createElement("button");
button.type = "button";
button.className = "bbom-info-auto";
button.textContent = "ℹ️";
button.setAttribute("aria-label", "Information about " + label);
button.setAttribute("title", "Information about " + label);
button.addEventListener("click", function(event) {
event.preventDefault();
event.stopPropagation();
showInfo(key);
});
const directSummary = card.matches("details") ? card.querySelector(":scope > summary") : null;
if (directSummary) {
directSummary.appendChild(button);
} else {
card.insertBefore(button, card.firstChild);
}
});
}
