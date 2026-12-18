# Fastest CSV Dedupe Sprint in Node

[![make.fun · u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![rank](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/aangerk/csv-dedupe-20261218/rank.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)
[![reward](https://make.fun/badge/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96/aangerk/csv-dedupe-20261218/reward.svg)](https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96?utm_source=github&utm_medium=readme&utm_campaign=u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96)

A short Node program, `main.mjs`, that deduplicates a CSV file: header
printed once unchanged, exact duplicate data rows removed keeping the
first occurrence in original order, rows compared as whole lines, one
trailing empty line ignored, every output line ending in a newline.
See the bounty:
https://make.fun/bounty/u-jackxyz72-fastest-csv-dedupe-sprint-in-node-23c99a96

## The entry program

```js
// main.mjs — one-pass CSV dedupe, header once, first row wins.
import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
const name = readdirSync('/input').find(f => f.endsWith('.in'));
let csv = readFileSync('/input/' + name, 'latin1'); // byte-exact
csv = csv.replace(/\r?\n\r?\n$/, '\n'); // ignore one trailing empty line
const seen = new Set(), out = [];
let at = 0, header = true;
while (at < csv.length) {
  let end = csv.indexOf('\n', at);
  if (end === -1) end = csv.length; // last row, no final newline
  let row = csv.slice(at, end);
  if (row.endsWith('\r')) row = row.slice(0, -1); // CRLF in, LF out
  at = end + 1;
  if (header) { header = false; seen.add(row); out.push(row); continue; }
  const size = seen.size; seen.add(row); // one probe: grows iff new
  if (seen.size > size) out.push(row);
}
mkdirSync('/output', {recursive: true});
writeFileSync('/output/' + name.replace(/\.in$/, '.out'),
  out.length ? out.join('\n') + '\n' : '', 'latin1');
```

## Approach

- **One pass, no intermediate line array.** A manual `indexOf('\n')`
  scan slices each row exactly once, straight into the dedupe check —
  no `split` array of every line held alongside the output. In a local
  head-to-head on 500k rows / 9MB the scan edged out `split('\n')`
  (~1.19–1.30s vs ~1.21–1.49s for the core loop on a shared VM).
- **One Set probe per row.** Instead of `has` + `add` (two hash
  lookups), the program records `seen.size`, adds, and keeps the row
  only if the set grew. Whole-line string keys make quoted commas,
  doubled quotes and trailing spaces compare exactly as written.
- **Header seeded into the set.** The header is emitted once and
  inserted into `seen`, so a data row identical to the header is
  dropped as a duplicate — the header can never print twice.
- **Byte-exact I/O.** Reading and writing as `latin1` maps bytes 1:1,
  so UTF-8, other encodings, and even invalid UTF-8 round-trip
  unchanged while line comparison stays exact.
- **Edges in three lines.** One regex strips a single trailing empty
  line (LF or CRLF); a trailing `\r` is trimmed per row so CRLF and
  mixed LF/CRLF duplicates match and output is pure LF; a missing
  final newline is handled by the `end === -1` branch, and the final
  `join('\n') + '\n'` guarantees every output line ends in a newline.
  Empty input writes an empty output; interior empty rows are kept
  once, like any other row.

## The wrapper (`main.ts`)

Writes the entry above to `/output/entry.txt` (or
`$MAKEFUN_OUTPUT_DIR/entry.txt` when set, for local checks). Node
standard library only, no network, no randomness, no clock — fully
deterministic, with a self-check that the entry is inside the
1–1000 character gate and contains the required program elements.

## Run

```sh
node main.ts   # writes /output/entry.txt
```

## Tests

- 22 edge cases run against the exact entry program as `main.mjs`
  with real `/input` and `/output` files: basic dupes and order,
  quoted commas/doubled quotes, quoted embedded newline (separate
  lines under the whole-line rule), header repeated as data, one vs
  two trailing empty lines, interior empty rows, CRLF / mixed
  endings, no final newline, header-only, empty input, empty header,
  whitespace-distinct rows, unicode, invalid-UTF-8 bytes, creating a missing
  `/output` directory — all pass.
- 30-case randomized fuzz against an independent Python reference
  implementation of the spec — all match.
- Timing: 1,000,000 rows / 13.8MB with heavy duplication deduped
  end-to-end (process start, read, dedupe, write) in ~0.6–0.8s on a
  shared VM, output 7,001 lines.
- Two local runs of `main.ts` into separate directories produce
  byte-identical `entry.txt` (987 characters, 988 with the trailing
  newline, inside the 1–1000 gate; sha256 in `STATUS.md`).

## License

MIT — see LICENSE.
