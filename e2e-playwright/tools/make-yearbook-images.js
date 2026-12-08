#!/usr/bin/env node
/**
 * Regenerate the synthetic images of the mutating yearbook flow (tests/mutating/files/yearbook-*.png).
 *
 * Plain colour backgrounds with a contrasting stripe pattern, written with node:zlib only (no
 * dependencies). They show no real person and are far below 1 MB. The bytes are deterministic.
 *
 * Usage: node tools/make-yearbook-images.js
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const OUT_DIR = path.join(__dirname, '..', 'tests', 'mutating', 'files');
const WIDTH = 480;
const HEIGHT = 320;

/** CRC-32 table of the PNG chunks. */
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

/**
 * CRC-32 of a buffer.
 *
 * :param buffer: Bytes to checksum.
 */
function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Build a PNG chunk.
 *
 * :param type: Four-letter chunk type.
 * :param data: Chunk payload.
 */
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/**
 * Write an RGB PNG: `background` with diagonal stripes of `stripe`.
 *
 * :param file: File name inside the fixtures folder.
 * :param background: `[r, g, b]` of the background.
 * :param stripe: `[r, g, b]` of the stripes.
 */
function write(file, background, stripe) {
  const rows = [];
  for (let y = 0; y < HEIGHT; y++) {
    const row = Buffer.alloc(1 + WIDTH * 3);
    for (let x = 0; x < WIDTH; x++) {
      const color = Math.floor((x + y) / 40) % 2 === 0 ? background : stripe;
      row.set(color, 1 + x * 3);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH, 0);
  header.writeUInt32BE(HEIGHT, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB, default compression, filter and interlace
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(path.join(OUT_DIR, file), png);
}

write('yearbook-historical.png', [200, 60, 60], [250, 220, 220]);
write('yearbook-section.png', [60, 120, 200], [220, 235, 250]);
write('yearbook-activity-standard.png', [60, 160, 90], [220, 245, 225]);
write('yearbook-activity-garden.png', [150, 110, 190], [240, 230, 250]);
