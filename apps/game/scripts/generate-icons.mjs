// Génère les icônes PNG de la PWA sans dépendance (encodeur PNG minimal).
// Usage : npm run icons
import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const BG = [8, 14, 25];
const CYAN = [84, 196, 194];
const AMBER = [237, 174, 98];
const INK = [232, 238, 245];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, px) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 3, o = y * (size * 3 + 1) + 1 + x * 3;
      raw[o] = px[i]; raw[o + 1] = px[i + 1]; raw[o + 2] = px[i + 2];
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0)),
  ]);
}
const segDist = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
  const t = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - (ax + t * vx), py - (ay + t * vy));
};

// Dessin en coordonnées 512, `scale` réduit le motif (zone sûre maskable).
function render(size, scale) {
  const px = new Uint8Array(size * size * 3);
  const k = 512 / size;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let col = [...BG];
    const blend = (c, a) => { if (a > 0) col = col.map((v, i) => v + (c[i] - v) * Math.min(1, a)); };
    // échantillonnage 4x4 pour l'anticrénelage
    const acc = { cyan: 0, amber: 0, ink: 0 };
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const X = ((x + (sx + 0.5) / 4) * k - 256) / scale;
      const Y = ((y + (sy + 0.5) / 4) * k - 256) / scale;
      const r = Math.hypot(X, Y);
      let cy = Math.abs(r - 170) <= 8;
      cy ||= segDist(X, Y, 0, -206, 0, -146) <= 8 || segDist(X, Y, 0, 146, 0, 206) <= 8;
      cy ||= segDist(X, Y, -206, 0, -146, 0) <= 8 || segDist(X, Y, 146, 0, 206, 0) <= 8;
      const am = segDist(X, Y, 0, 0, 90, -90) <= 12;
      const ink = r <= 18;
      if (ink) acc.ink++; else if (am) acc.amber++; else if (cy) acc.cyan++;
    }
    blend(CYAN, acc.cyan / 16); blend(AMBER, acc.amber / 16); blend(INK, acc.ink / 16);
    const i = (y * size + x) * 3;
    px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2];
  }
  return png(size, px);
}

mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", render(192, 1));
writeFileSync("public/icons/icon-512.png", render(512, 1));
writeFileSync("public/icons/icon-maskable-512.png", render(512, 0.72));
writeFileSync("public/icons/apple-touch-icon.png", render(180, 0.85));
console.log("Icônes générées dans public/icons/");
