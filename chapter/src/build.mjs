#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, "../..");
const OUT = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : path.join(ROOT, "chapter/v2.css");
const HEAD = "/* chapter/v2.css — ملف الإصحاح الواحد (v2)\n   مولَّد من chapter/src/ + shared/ui/ — متعدّلوش بإيدك.\n   الترتيب = ترتيب الكاسكيد الأصلي على /chapter/ (١٧ ملف + ١٣ بلوك) ثم ملف إصحاح الخاص. */\n";
const SOURCES = [
  ["inline","01"],["file","chapter/src/style.css"],["file","chapter/src/appbar.css"],
  ["file","chapter/src/aq.css"],["file","chapter/src/polish.css"],
  ["inline","02"],["inline","03"],["inline","04"],["inline","05"],
  ["inline","06"],["inline","07"],["inline","08"],["inline","09"],
  ["file","chapter/src/dark-fix.css"],["inline","10"],
  ["file","shared/pageturn.css"],["file","chapter/src/gold-card.css"],["file","chapter/src/kjv.css"],
  ["file","v7.css"],["file","chapter/src/ch2.css"],["file","chapter/src/ch3.css"],
  ["file","chapter/src/ch5.css"],["file","chapter/src/ch4.css"],["inline","11"],
  ["file","shared/ui/tokens.css"],["file","shared/ui/base.css"],["file","shared/ui/components.css"],
  ["file","shared/ui/chapter-v2.css"],["inline","12"],["inline","13"],
  ["file","chapter/src/chapter-own.css"]
];
const read = (kind, id) => {
  const p = kind === "inline" ? path.join(HERE, "inline", id + ".css") : path.join(ROOT, id);
  return fs.readFileSync(p, "utf8").trim();
};
let out = HEAD, n = 0;
for (const [kind, id] of SOURCES) {
  const css = read(kind, id); n += 1;
  const label = kind === "inline" ? "inline#" + (Number(id) - 1) : id;
  out += "\n/* ═══ §" + String(n).padStart(2, "0") + " " + label + " (" + Buffer.byteLength(css, "utf8") + "B) ═══ */\n" + css + "\n";
}
fs.writeFileSync(OUT, out);
console.log("wrote", OUT, Buffer.byteLength(out, "utf8"), "bytes,", n, "sections");
