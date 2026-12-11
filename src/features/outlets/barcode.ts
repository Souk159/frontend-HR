/** EAN-13 → SVG (scannable). Returns null for anything that isn't 13 digits with a correct check digit. */
const L = ["0001101", "0011001", "0010011", "0111101", "0100011", "0110001", "0101111", "0111011", "0110111", "0001011"];
const G = ["0100111", "0110011", "0011011", "0100001", "0011101", "0111001", "0000101", "0010001", "0001001", "0010111"];
const R = ["1110010", "1100110", "1101100", "1000010", "1011100", "1001110", "1010000", "1000100", "1001000", "1110100"];
const PARITY = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];

export function ean13Valid(code: string): boolean {
  if (!/^\d{13}$/.test(code)) return false;
  const d = code.split("").map(Number);
  const sum = d.slice(0, 12).reduce((s, n, i) => s + n * (i % 2 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === d[12];
}

export function ean13Svg(code: string, module = 2, height = 60): string | null {
  if (!ean13Valid(code)) return null;
  const d = code.split("").map(Number);
  let bits = "101";
  const par = PARITY[d[0]];
  for (let i = 1; i <= 6; i++) bits += (par[i - 1] === "L" ? L : G)[d[i]];
  bits += "01010";
  for (let i = 7; i <= 12; i++) bits += R[d[i]];
  bits += "101";
  const quiet = 9 * module;
  const w = bits.length * module + quiet * 2;
  const rects: string[] = [];
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== "1") continue;
    const guard = i < 3 || (i >= 45 && i < 50) || i >= 92;
    rects.push(`<rect x="${quiet + i * module}" y="0" width="${module}" height="${guard ? height + 8 : height}"/>`);
  }
  const txt = (s: string, x: number) => `<text x="${x}" y="${height + 20}" font-family="monospace" font-size="${module * 7}" text-anchor="middle">${s}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${height + 24}" viewBox="0 0 ${w} ${height + 24}"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">${rects.join("")}</g>${txt(code[0], quiet / 2)}${txt(code.slice(1, 7), quiet + 24 * module)}${txt(code.slice(7), quiet + 70 * module)}</svg>`;
}

/** Print sticker labels: name, barcode, price */
export function printLabels(list: { name: string; barcode: string; price: string; copies: number }[]) {
  const w = window.open("", "_blank", "width=700,height=600");
  if (!w) return;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const cells = list.flatMap((p) => Array.from({ length: Math.max(1, p.copies) }, () => {
    const svg = ean13Svg(p.barcode) ?? `<div class="code">${esc(p.barcode)}</div>`;
    return `<div class="lab"><b>${esc(p.name)}</b>${svg}<div class="pr">${esc(p.price)}</div></div>`;
  }));
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Labels</title><style>
    @page { margin: 6mm } body { margin: 0; font-family: "Noto Sans Lao", Arial, sans-serif; }
    .grid { display: flex; flex-wrap: wrap; gap: 4mm; } .lab { width: 50mm; border: 1px dashed #aaa; padding: 2mm; text-align: center; box-sizing: border-box; page-break-inside: avoid; }
    .lab b { display: block; font-size: 9pt; margin-bottom: 1mm; } .lab svg { width: 100%; height: auto; } .pr { font-weight: 700; font-size: 11pt; } .code { font: 700 12pt monospace; padding: 4mm 0; }
  </style></head><body><div class="grid">${cells.join("")}</div><script>window.onload=()=>{window.print();}</script></body></html>`);
  w.document.close();
}
