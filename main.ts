// Fastest CSV Column Summer — main.ts
// Reads /input/<id>.in, writes column sums to /output/<id>.out.
// Single pass over the raw bytes, no per-row allocations, one write.
const fs = require("node:fs");

const inputDir = "/input";
const outputDir = "/output";
const inputName = fs.readdirSync(inputDir)[0];
const id = inputName.endsWith(".in") ? inputName.slice(0, -3) : inputName;
const buf = fs.readFileSync(inputDir + "/" + inputName);
const len = buf.length;

// --- Header: up to first LF (strip a trailing CR if present). ---
let i = 0;
while (i < len && buf[i] !== 10) i++;
let headerEnd = i;
if (headerEnd > 0 && buf[headerEnd - 1] === 13) headerEnd--;
const header = buf.toString("ascii", 0, headerEnd);
const names = header.split(",");
const n = names.length;
const sums = new Float64Array(n);

// --- Body: parse fields inline, char by char. ---
let col = 0;
let val = 0;
let neg = false;
let pending = false; // true once any char of the current field was seen
i++; // skip the header's LF (if i == len, loop below just ends)
for (; i < len; i++) {
  const b = buf[i];
  if (b === 44) {
    // ','
    sums[col] += neg ? -val : val;
    col++;
    val = 0;
    neg = false;
    pending = false;
  } else if (b === 10) {
    // '\n' — end of row
    sums[col] += neg ? -val : val;
    col = 0;
    val = 0;
    neg = false;
    pending = false;
  } else if (b === 13) {
    // '\r' of a CRLF line end — ignore
  } else if (b === 45) {
    // '-'
    neg = true;
    pending = true;
  } else {
    // digit
    val = val * 10 + (b - 48);
    pending = true;
  }
}
// Last line may have no line break: flush the pending field.
if (pending) sums[col] += neg ? -val : val;

// --- Output: one string, one write, every line LF-terminated. ---
let out = "";
for (let c = 0; c < n; c++) {
  out += names[c];
  out += " ";
  out += sums[c].toString();
  out += "\n";
}
fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputDir + "/" + id + ".out", out);
