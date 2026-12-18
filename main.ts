// Fastest CSV Dedupe Sprint in Node — writes the entry program
// (main.mjs, below) to /output/entry.txt, or $MAKEFUN_OUTPUT_DIR/
// entry.txt when set, for local checks. Deterministic: no network,
// no randomness, no clock. Node standard library only.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY = `// main.mjs — one-pass CSV dedupe, header once, first row wins.
import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
const name = readdirSync('/input').find(f => f.endsWith('.in'));
let csv = readFileSync('/input/' + name, 'latin1'); // byte-exact
csv = csv.replace(/\\r?\\n\\r?\\n$/, '\\n'); // ignore one trailing empty line
const seen = new Set(), out = [];
let at = 0, header = true;
while (at < csv.length) {
  let end = csv.indexOf('\\n', at);
  if (end === -1) end = csv.length; // last row, no final newline
  let row = csv.slice(at, end);
  if (row.endsWith('\\r')) row = row.slice(0, -1); // CRLF in, LF out
  at = end + 1;
  if (header) { header = false; seen.add(row); out.push(row); continue; }
  const size = seen.size; seen.add(row); // one probe: grows iff new
  if (seen.size > size) out.push(row);
}
mkdirSync('/output', {recursive: true});
writeFileSync('/output/' + name.replace(/\\.in$/, '.out'),
  out.length ? out.join('\\n') + '\\n' : '', 'latin1');`;

function selfCheck(text: string): void {
  const chars = [...text].length;
  // Gate: UTF-8 text of 1-1000 characters; trailing newline counts.
  if (chars < 1 || chars + 1 > 1000)
    throw new Error(`gate: ${chars} chars, need 1-999`);
  if (!text.trim()) throw new Error("gate: whitespace only");
  // The entry must be a complete main.mjs: fixed input/output paths,
  // whole-line Set dedupe, header seeded so it prints exactly once.
  const required = [
    "main.mjs",
    "readdirSync('/input')",
    "readFileSync('/input/' + name, 'latin1')",
    "writeFileSync('/output/' + name.replace(/\\.in$/, '.out')",
    "new Set()",
    "seen.add(row); out.push(row)", // header seeded into the Set
    "ignore one trailing empty line",
    "out.join('\\n') + '\\n'",
  ];
  for (const term of required) {
    if (!text.includes(term)) throw new Error(`missing: ${term}`);
  }
}

selfCheck(ENTRY);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), ENTRY + "\n", "utf8");
console.log(`wrote ${[...ENTRY].length} chars to ${join(outDir, "entry.txt")}`);
