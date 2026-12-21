import fs from "node:fs";
import assert from "node:assert/strict";
const html = fs.readFileSync("index.html", "utf8");
assert.match(html, /\.tracker-insights-btn\s*\{\s*font-size:\s*18px\s*!important;/, "other tracker header icons keep their existing 18px size");
assert.match(html, /#trackerResultsBtn\s*\{\s*font-size:\s*15px\s*!important;\s*line-height:\s*1\s*!important;\s*\}/, "only the 📊 Results button is reduced to 15px");
assert.ok(html.includes("id = \"trackerResultsBtn\"") || html.includes("id = \"trackerResultsBtn\";") || html.includes('id = "trackerResultsBtn"'), "scoped ID is the dynamically inserted Results icon");
console.log("Tracked Picks results icon size tests: 3 passed, 0 failed");