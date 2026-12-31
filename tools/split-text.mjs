/* Read a file that was split into small parts as one text again (maximum-split pilot).
   parts/<name> + <name>-02... : bodies joined with line breaks = the original part body.
   <name> hub + <name>-01...   : chunk bodies without their import wiring = approx. original module text.
   Anything else: the file itself. Used by tests and the locked-notes check, which guard code text by file. */
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export function readSplit(f, keepExport = false) {
  const at = (x) => path.join(ROOT, x), ext = path.extname(f), stem = f.slice(0, -ext.length);
  const chunk = (i) => stem + "-" + String(i).padStart(2, "0") + ext;
  if (f.startsWith("parts/") && fs.existsSync(at(chunk(2)))) {
    const bodies = [];
    for (let i = 1; ; i++) { const p = i === 1 ? f : chunk(i); if (!fs.existsSync(at(p))) break;
      const t = fs.readFileSync(at(p), "utf8"); bodies.push(t.slice(t.indexOf("\n") + 1).replace(/\n$/, "")); }
    return bodies.join("\n") + "\n";
  }
  if (fs.existsSync(at(chunk(1))) && fs.existsSync(at(f)) && /export \* from/.test(fs.readFileSync(at(f), "utf8"))) {
    const bodies = [];
    for (let i = 1; fs.existsSync(at(chunk(i))); i++) {
      bodies.push(fs.readFileSync(at(chunk(i)), "utf8").split("\n")
        .filter((l) => !/^import\s/.test(l) && !/^\/\* Split part \d+ of \d+/.test(l))
        .map((l) => keepExport ? l : l.replace(/^export\s+(?=(?:async\s+)?function|class|const|let|var)/, "")).join("\n"));
    }
    return bodies.join("\n");
  }
  return fs.readFileSync(at(f), "utf8");
}
