import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ITEMS_DB } from '../src/data/items';
import { OVERWORLD_SPRITE_SHEETS } from '../src/data/entities';
import { SPECIES_DB } from '../src/data/species';

/**
 * Deterministic Zero-Dependency 8-Bit PNG Sprite Sheet & Icon Compiler
 * Writes valid RGBA 8-bit crisp pixel-art PNG files directly using zlib + CRC32:
 * - public/assets/sprites/tilesets/sf_bay_tiles.png (16x16 tiles x 28 tile kinds)
 * - public/assets/sprites/actors/<sheet>.png        (28 NPC/Trainer 4-dir walk sheets: 48x64)
 * - public/assets/sprites/actors/player.png         (Player walk/bike/surf sheet)
 * - public/assets/sprites/icons/species_atlas.png   (151 mini 16x16 Furry party icons)
 * - public/assets/sprites/icons/items_atlas.png     (140 16x16 item icons)
 * - src-tauri/icons/{32x32,128x128,icon}.png        (Tauri v2 app icons)
 */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc, false);
  return out;
}

function encodePng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, width, false);
  dv.setUint32(4, height, false);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter None
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1);
  }
  const compressed = new Uint8Array(zlib.deflateSync(raw, { level: 6 }));

  const chunks = [
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', new Uint8Array(0)),
  ];
  const total = chunks.reduce((s, c) => s + c.length, 0);
  const result = new Uint8Array(total);
  let off = 0;
  for (const ch of chunks) {
    result.set(ch, off);
    off += ch.length;
  }
  return result;
}

function hexToRgba(hex: string, a = 255): [number, number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255, a];
}

class PixelCanvas {
  data: Uint8Array;
  constructor(public width: number, public height: number) {
    this.data = new Uint8Array(width * height * 4);
  }
  px(x: number, y: number, hex: string, a = 255) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const [r, g, b, alpha] = hexToRgba(hex, a);
    const i = (y * this.width + x) * 4;
    this.data[i] = r;
    this.data[i + 1] = g;
    this.data[i + 2] = b;
    this.data[i + 3] = alpha;
  }
  rect(x: number, y: number, w: number, h: number, hex: string, a = 255) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.px(xx, yy, hex, a);
    }
  }
  save(outPath: string) {
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, encodePng(this.width, this.height, this.data));
  }
}

function drawHumanoidFrame(
  c: PixelCanvas,
  ox: number,
  oy: number,
  hatColor: string,
  coatColor: string,
  skinColor: string,
  dirIdx: number, // 0=DOWN,1=UP,2=LEFT,3=RIGHT
  frameIdx: number // 0=idle,1=stepL,2=stepR
) {
  const bob = frameIdx === 0 ? 0 : -1;
  // Shadow
  c.rect(ox + 3, oy + 14, 10, 2, '#020617', 120);
  // Head / Hair / Ears
  c.rect(ox + 4, oy + 1 + bob, 8, 3, hatColor);
  c.rect(ox + 4, oy + 4 + bob, 8, 4, skinColor);
  // Eyes based on facing direction
  if (dirIdx === 0) {
    c.px(ox + 6, oy + 5 + bob, '#0f172a');
    c.px(ox + 9, oy + 5 + bob, '#0f172a');
  } else if (dirIdx === 2) {
    c.px(ox + 5, oy + 5 + bob, '#0f172a');
  } else if (dirIdx === 3) {
    c.px(ox + 10, oy + 5 + bob, '#0f172a');
  }
  // Torso jacket
  c.rect(ox + 3, oy + 8 + bob, 10, 5, coatColor);
  c.rect(ox + 6, oy + 8 + bob, 4, 5, '#e2e8f0');
  // Legs animated
  const legL = frameIdx === 1 ? 12 : 13;
  const legR = frameIdx === 2 ? 12 : 13;
  c.rect(ox + 4, oy + legL, 3, 3, '#1e293b');
  c.rect(ox + 9, oy + legR, 3, 3, '#1e293b');
}

function drawMiniFurryIcon(
  c: PixelCanvas,
  ox: number,
  oy: number,
  primary: string,
  secondary: string,
  accent: string,
  earStyle: string
) {
  // Ears
  if (earStyle === 'tall') {
    c.rect(ox + 3, oy + 1, 2, 4, primary);
    c.rect(ox + 11, oy + 1, 2, 4, primary);
  } else if (earStyle === 'horned') {
    c.rect(ox + 3, oy + 1, 2, 3, accent);
    c.rect(ox + 11, oy + 1, 2, 3, accent);
  } else {
    c.rect(ox + 3, oy + 2, 3, 3, primary);
    c.rect(ox + 10, oy + 2, 3, 3, primary);
  }
  // Head
  c.rect(ox + 3, oy + 4, 10, 6, primary);
  c.rect(ox + 5, oy + 7, 6, 3, secondary);
  // Eyes
  c.px(ox + 5, oy + 6, '#0f172a');
  c.px(ox + 10, oy + 6, '#0f172a');
  c.px(ox + 5, oy + 5, '#ffffff');
  c.px(ox + 10, oy + 5, '#ffffff');
  // Body + paws + tail
  c.rect(ox + 4, oy + 10, 8, 4, primary);
  c.rect(ox + 6, oy + 10, 4, 3, secondary);
  c.rect(ox + 12, oy + 9, 3, 3, accent);
  c.rect(ox + 4, oy + 14, 3, 2, '#1e293b');
  c.rect(ox + 9, oy + 14, 3, 2, '#1e293b');
}

function buildAllPngAssets() {
  const root = process.cwd();
  const spriteDir = path.resolve(root, 'public/assets/sprites');
  const actorDir = path.join(spriteDir, 'actors');
  const tileDir = path.join(spriteDir, 'tilesets');
  const iconDir = path.join(spriteDir, 'icons');

  // 1. Build 28 reusable 8-bit Overworld NPC/Trainer sprite sheets (48x64 = 3 frames x 4 dirs) + Player sheet
  const sheetPalettes: Array<[string, string, string]> = [
    ['#ef4444', '#2563eb', '#fde68a'], ['#ec4899', '#7c3aed', '#fed7aa'],
    ['#f59e0b', '#059669', '#fde68a'], ['#06b6d4', '#be123c', '#ffedd5'],
    ['#f472b6', '#f8fafc', '#fde68a'], ['#38bdf8', '#0284c7', '#fed7aa'],
    ['#cbd5e1', '#f8fafc', '#fde68a'], ['#e2e8f0', '#64748b', '#fed7aa'],
    ['#22c55e', '#15803d', '#fde68a'], ['#84cc16', '#4d7c0f', '#fed7aa'],
    ['#10b981', '#0f766e', '#fde68a'], ['#1e1b4b', '#312e81', '#e2e8f0'],
    ['#dc2626', '#1e293b', '#fed7aa'], ['#0ea5e9', '#1d4ed8', '#fde68a'],
    ['#b45309', '#78350f', '#fed7aa'], ['#7e22ce', '#4c1d95', '#e2e8f0'],
    ['#f97316', '#9a3412', '#fde68a'], ['#b91c1c', '#f8fafc', '#fed7aa'],
    ['#3b82f6', '#0f172a', '#fde68a'], ['#94a3b8', '#475569', '#fed7aa'],
    ['#f8fafc', '#1e3a8a', '#fde68a'], ['#22d3ee', '#0284c7', '#fed7aa'],
    ['#d946ef', '#581c87', '#e2e8f0'], ['#f43f5e', '#18181b', '#fde68a'],
    ['#991b1b', '#09090b', '#e2e8f0'], ['#eab308', '#7c2d12', '#fde68a'],
    ['#facc15', '#4c1d95', '#fde68a'], ['#f43f5e', '#0f172a', '#38bdf8'],
  ];

  const actorManifest: Record<string, string> = {};
  OVERWORLD_SPRITE_SHEETS.forEach((sheetId, idx) => {
    const [hat, coat, skin] = sheetPalettes[idx % sheetPalettes.length];
    const sheet = new PixelCanvas(48, 64);
    for (let dir = 0; dir < 4; dir++) {
      for (let frame = 0; frame < 3; frame++) {
        drawHumanoidFrame(sheet, frame * 16, dir * 16, hat, coat, skin, dir, frame);
      }
    }
    const rel = `assets/sprites/actors/${sheetId}.png`;
    sheet.save(path.join(actorDir, `${sheetId}.png`));
    actorManifest[sheetId] = rel;
  });

  // Player sheet (SF Bay Trainer Red Cap + Golden Gate Jacket)
  const playerSheet = new PixelCanvas(48, 64);
  for (let dir = 0; dir < 4; dir++) {
    for (let frame = 0; frame < 3; frame++) {
      drawHumanoidFrame(playerSheet, frame * 16, dir * 16, '#ea580c', '#0284c7', '#fde68a', dir, frame);
    }
  }
  playerSheet.save(path.join(actorDir, 'player.png'));

  // 2. Build 151 Species 16x16 Mini Icons Atlas (16 cols x 10 rows = 256x160)
  const spAtlas = new PixelCanvas(16 * 16, 10 * 16);
  SPECIES_DB.forEach((sp, i) => {
    const col = i % 16;
    const row = Math.floor(i / 16);
    drawMiniFurryIcon(
      spAtlas,
      col * 16,
      row * 16,
      sp.svgGenome.primaryColor,
      sp.svgGenome.secondaryColor,
      sp.svgGenome.accentColor,
      sp.svgGenome.earStyle
    );
  });
  spAtlas.save(path.join(iconDir, 'species_atlas.png'));

  // 3. Build 140 Item 16x16 Icons Atlas (16 cols x 9 rows = 256x144)
  const itemAtlas = new PixelCanvas(16 * 16, 9 * 16);
  const catColors: Record<string, [string, string]> = {
    CAPTURE: ['#ef4444', '#f8fafc'],
    CONSUMABLE: ['#10b981', '#fef08a'],
    KEY: ['#f59e0b', '#38bdf8'],
    TM: ['#a855f7', '#e2e8f0'],
    HM: ['#06b6d4', '#fde047'],
    RELIC: ['#f43f5e', '#fbbf24'],
  };
  ITEMS_DB.forEach((item, i) => {
    const col = i % 16;
    const row = Math.floor(i / 16);
    const ox = col * 16;
    const oy = row * 16;
    const [c1, c2] = catColors[item.category] ?? ['#94a3b8', '#ffffff'];
    itemAtlas.rect(ox + 3, oy + 3, 10, 10, c1);
    itemAtlas.rect(ox + 4, oy + 8, 8, 4, c2);
    itemAtlas.rect(ox + 6, oy + 6, 4, 4, '#0f172a');
    itemAtlas.rect(ox + 7, oy + 7, 2, 2, '#ffffff');
  });
  itemAtlas.save(path.join(iconDir, 'items_atlas.png'));

  // 4. Build 8-Bit SF Bay Tileset Atlas (16x16 x 16 biome tiles = 256x16)
  const tileAtlas = new PixelCanvas(16 * 16, 16);
  const tileSpecs: Array<[string, string, string]> = [
    ['#15803d', '#16a34a', '#22c55e'], // 0 GRASS
    ['#14532d', '#16a34a', '#4ade80'], // 1 TALL_GRASS
    ['#94a3b8', '#cbd5e1', '#64748b'], // 2 PATH
    ['#0369a1', '#0ea5e9', '#7dd3fc'], // 3 WATER
    ['#334155', '#475569', '#0f172a'], // 4 WALL
    ['#064e3b', '#047857', '#059669'], // 5 TREE (Redwood)
    ['#c2410c', '#ea580c', '#fb923c'], // 6 BRIDGE (Golden Gate Orange!)
    ['#d97706', '#f59e0b', '#fde68a'], // 7 SAND
    ['#1e293b', '#334155', '#38bdf8'], // 8 BUILDING
    ['#be123c', '#f43f5e', '#ffffff'], // 9 DOOR_HEAL
    ['#1d4ed8', '#3b82f6', '#fde047'], // 10 DOOR_MART
    ['#7c2d12', '#f97316', '#fde047'], // 11 DOOR_GYM
    ['#4c1d95', '#a855f7', '#38bdf8'], // 12 WARP_PAD
    ['#57534e', '#78716c', '#a8a29e'], // 13 BOULDER
    ['#166534', '#22c55e', '#84cc16'], // 14 CUT_VINE
    ['#1e1b4b', '#312e81', '#0f172a'], // 15 FLOOR_TECH
  ];
  tileSpecs.forEach(([bg, fg, hi], idx) => {
    const ox = idx * 16;
    tileAtlas.rect(ox, 0, 16, 16, bg);
    for (let y = 2; y < 14; y += 4) {
      for (let x = 2; x < 14; x += 4) {
        tileAtlas.rect(ox + x, y, 2, 2, fg);
        tileAtlas.px(ox + x, y, hi);
      }
    }
  });
  tileAtlas.save(path.join(tileDir, 'sf_bay_tiles.png'));

  // 5. Generate Tauri v2 App Icons (32x32, 128x128, 256x256)
  for (const [name, size] of [
    ['32x32.png', 32],
    ['128x128.png', 128],
    ['icon.png', 256],
  ] as const) {
    const icon = new PixelCanvas(size, size);
    const u = Math.max(1, Math.floor(size / 16));
    icon.rect(0, 0, size, size, '#0f172a');
    icon.rect(u, u, size - 2 * u, size - 2 * u, '#ea580c'); // Golden Gate Orange border
    icon.rect(2 * u, 2 * u, size - 4 * u, size - 4 * u, '#1e1b4b');
    // Draw iconic 8-bit Furry Fox mascot emblem
    icon.rect(4 * u, 3 * u, 2 * u, 3 * u, '#f97316');
    icon.rect(10 * u, 3 * u, 2 * u, 3 * u, '#f97316');
    icon.rect(4 * u, 6 * u, 8 * u, 6 * u, '#fb923c');
    icon.rect(6 * u, 9 * u, 4 * u, 3 * u, '#fef3c7');
    icon.rect(5 * u, 7 * u, 2 * u, 2 * u, '#38bdf8');
    icon.rect(9 * u, 7 * u, 2 * u, 2 * u, '#38bdf8');
    icon.save(path.resolve(root, 'src-tauri/icons', name));
  }

  // Write sprite manifest JSON
  fs.writeFileSync(
    path.join(spriteDir, 'manifest.json'),
    JSON.stringify(
      {
        generator: 'furries-8bit-png-compiler',
        version: '1.0.0',
        actorSheets: Object.keys(actorManifest).length,
        speciesIcons: SPECIES_DB.length,
        itemIcons: ITEMS_DB.length,
        tiles: tileSpecs.length,
        actors: actorManifest,
      },
      null,
      2
    )
  );

  console.log(
    `[build_png_sprites] Generated ${Object.keys(actorManifest).length} NPC sprite sheets, player sheet, 151 species icons atlas, 140 item icons atlas, SF Bay tileset, and 3 Tauri icons.`
  );
}

buildAllPngAssets();
