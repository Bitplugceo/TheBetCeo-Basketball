import fs from "node:fs";
const file = "index.html";
let page = fs.readFileSync(file, "utf8");
const rule = "#trackerResultsBtn{font-size:15px!important;line-height:1!important;}";
const marker = "BB-TRACKER-RESULTS-ICON-SIZE-V1";
if (page.includes(marker)) {
  if (!page.includes(rule)) throw new Error("Icon marker exists but scoped size rule is missing.");
  console.log("Tracked Picks results icon is already sized.");
  process.exit(0);
}
const anchor = ".tracker-insights-btn {\nfont-size: 18px !important;\nopacity: 0.88;\n}";
const count = page.split(anchor).length - 1;
if (count !== 1) throw new Error("Expected one tracker insights icon rule; found " + count);
page = page.replace(anchor, anchor + "\n" + rule + "\n/* " + marker + " */");
fs.writeFileSync(file, page, "utf8");
console.log("Reduced only the Tracked Picks 📊 results icon to 15px; other header icons are unchanged.");