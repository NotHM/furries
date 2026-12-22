import fs from 'node:fs';
import path from 'node:path';
import { BOSS_TRAINERS, OVERWORLD_SPRITE_SHEETS, UNIQUE_NPCS } from '../src/data/entities';
import { ITEMS_DB } from '../src/data/items';
import { SF_ZONES_DB } from '../src/data/sfWorld';
import { SPECIES_DB } from '../src/data/species';
import type { SpeciesDef, ZoneDef } from '../src/types/core';
import { generateActorQwenSvg } from './art/actors';
import { generateItemQwenSvg } from './art/items';
import { SHARED_ARTICULATED_STYLES, liftHex, renderSpeciesSilhouette, shadeHex } from './art/silhouettes';
import { getSpeciesArtSpec } from './art/speciesArtSpecs';

/**
 * Pure Multi-Angle Qwen-SVG Asset Compiler (v5)
 * Compiles:
 *  - 151 Species SVGs using 27 distinct classic-inspired original furry silhouettes (all 4 angles + wireframe + CodeAudio)
 *  - 29 Unique Overworld Actor SVGs
 *  - 140 Bespoke Warm-Framed Item SVGs (zero Pokeballs, zero Bond Collars)
 *  - 46 Daylight SF Bay Area Location Banner SVGs
 *  - 40 Boss, Unique NPC & System AI Portrait SVGs
 */

export function generateSpeciesQwenSvg(sp: SpeciesDef): string {
  const { primaryColor, bodyForm } = sp.svgGenome;
  const furHi = liftHex(primaryColor, 0.24);
  const furLo = shadeHex(primaryColor, 0.84);
  const spec = getSpeciesArtSpec(sp);
  const cry = sp.crySpec;
  const shortType =
    sp.furryType === 'Fandom_Created'
      ? 'PROTOGEN'
      : sp.furryType === 'Invertebrate'
      ? 'INSECT'
      : sp.furryType === 'Mythological'
      ? 'MYTHIC'
      : sp.furryType.toUpperCase();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-species-id="${sp.id}" data-silhouette="${spec.silhouette}" data-furry-type="${sp.furryType}" data-body-form="${bodyForm}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs>
    <linearGradient id="fur-main-${sp.id}" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${furHi}"/>
      <stop offset="55%" stop-color="${primaryColor}"/>
      <stop offset="100%" stop-color="${furLo}"/>
    </linearGradient>
    <style>${SHARED_ARTICULATED_STYLES}</style>
  </defs>
  <g id="rig-root" class="rig-root">
    <ellipse id="part-shadow" cx="64" cy="113" rx="32" ry="6" fill="#1d211f" opacity="0.28"/>
    <g class="angle-view angle-front">${renderSpeciesSilhouette(sp, spec, 'front')}</g>
    <g class="angle-view angle-back">${renderSpeciesSilhouette(sp, spec, 'back')}</g>
    <g class="angle-view angle-left">${renderSpeciesSilhouette(sp, spec, 'left')}</g>
    <g class="angle-view angle-right">${renderSpeciesSilhouette(sp, spec, 'right')}</g>
    <g id="layer-callout" class="layer-wireframe">
      <text x="64" y="124" text-anchor="middle" font-family="monospace" font-weight="900" font-size="7" fill="#1d211f" stroke="#fbf7ec" stroke-width="2" paint-order="stroke">${sp.name.toUpperCase()} / ${shortType}</text>
    </g>
  </g>
  <metadata>
    <codeaudio xmlns="https://furries.local/codeaudio" sample-rate="24000" duration-ms="${cry.durationMs}">
      <cosine freq="${cry.harmonics.join(',')}" gain="${cry.gains.join(',')}" sweep="${cry.sweep}" env="0.02,0.12,0.28"/>
      <band low="${cry.noiseLow}" high="${cry.noiseHigh}" energy="${cry.noiseEnergy}" env="0.01,0.08,0.14"/>
    </codeaudio>
  </metadata>
</svg>`;
}

export function generateLocationQwenSvg(zone: ZoneDef): string {
  const skyTop =
    zone.biome === 'CAVE' ? '#3d3a36' : zone.biome === 'TECH' ? '#4f6d7a' : zone.biome === 'COLISEUM' ? '#8c3b4a' : '#64a6bd';
  const skyBot =
    zone.biome === 'CAVE' ? '#70685f' : zone.biome === 'TECH' ? '#d9d2c5' : zone.biome === 'COLISEUM' ? '#d49a2a' : '#d8eaf0';

  let landmark = '';
  if (zone.id.includes('route_16') || zone.id.includes('route_04') || zone.biome === 'BRIDGE') {
    landmark = `<rect x="44" y="14" width="8" height="44" fill="#c94a29" stroke="#1d211f" stroke-width="2"/>
      <rect x="148" y="14" width="8" height="44" fill="#c94a29" stroke="#1d211f" stroke-width="2"/>
      <path d="M0,48 Q48,18 98,46 Q152,18 200,48" fill="none" stroke="#c94a29" stroke-width="2.5"/>
      <rect x="0" y="46" width="200" height="6" fill="#9c4221"/>`;
  } else if (zone.id === 'sf_twinpeaks') {
    landmark = `<path d="M90,60 L100,8 L110,60 M92,30 L108,30 M95,44 L105,44" stroke="#c94a29" stroke-width="2.6" fill="none"/>
      <rect x="20" y="34" width="22" height="28" fill="#c94a29" stroke="#1d211f" stroke-width="1.5"/>
      <rect x="46" y="30" width="22" height="32" fill="#d49a2a" stroke="#1d211f" stroke-width="1.5"/>`;
  } else if (zone.id.includes('salesforce') || zone.id.includes('embarcadero') || zone.kind === 'MAJOR_CITY') {
    landmark = `<rect x="20" y="28" width="22" height="32" fill="#eae0c8" stroke="#1d211f" stroke-width="1.8"/>
      <path d="M84,60 L90,12 C96,6 104,6 110,12 L116,60 Z" fill="#88b8c9" stroke="#1d211f" stroke-width="2"/>
      <rect x="140" y="22" width="32" height="38" fill="#9c4221" stroke="#1d211f" stroke-width="1.8"/>
      <polygon points="140,22 156,10 172,22" fill="#d49a2a"/>`;
  } else if (zone.kind === 'ENDGAME_HUB') {
    landmark = `<polygon points="10,64 100,14 190,64" fill="#2c6e49" stroke="#1d211f" stroke-width="2"/>
      <ellipse cx="100" cy="18" rx="46" ry="8" fill="none" stroke="#d49a2a" stroke-width="3"/>`;
  } else if (zone.kind === 'DUNGEON') {
    landmark = `<path d="M40,64 C44,18 156,18 160,64 Z" fill="#232826" stroke="#8c3b4a" stroke-width="3"/>
      <circle cx="100" cy="40" r="8" fill="#d49a2a" opacity="0.8"/>`;
  } else {
    landmark = `<polygon points="10,60 46,24 82,60" fill="#2c6e49"/><polygon points="120,60 158,20 194,60" fill="#3a5a40"/>
      <rect x="0" y="54" width="200" height="10" fill="#1d6f8a"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 64" preserveAspectRatio="xMidYMid slice" data-qwen-svg="1.0" data-zone-id="${zone.id}">
  <defs>
    <linearGradient id="sky-${zone.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient>
  </defs>
  <rect width="200" height="64" fill="url(#sky-${zone.id})"/>
  <rect x="-40" y="10" width="70" height="7" rx="3" fill="#fbf7ec" opacity="0.45">
    <animate attributeName="x" values="-40;210" dur="14s" repeatCount="indefinite"/>
  </rect>
  ${landmark}
  <text x="10" y="57" font-family="monospace" font-weight="900" font-size="8" fill="#fbf7ec" stroke="#1d211f" stroke-width="2.4" paint-order="stroke">${zone.name.toUpperCase()}</text>
</svg>`;
}

export function generatePortraitQwenSvg(
  id: string,
  label: string,
  primary: string,
  accent: string,
  isPrimalAi = false,
  idx = 0
): string {
  if (isPrimalAi) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-portrait-id="${id}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs><style>${SHARED_ARTICULATED_STYLES}</style></defs>
  <g class="rig-root">
    <rect width="128" height="128" rx="14" fill="#232826" stroke="#c94a29" stroke-width="4"/>
    <g class="skin-layer">
      <rect x="24" y="24" width="80" height="68" rx="12" fill="#1d6f8a" stroke="#d49a2a" stroke-width="3"/>
      <g id="part-head">
        <ellipse cx="64" cy="54" rx="22" ry="15" fill="#c94a29"/>
        <rect x="61" y="42" width="6" height="24" fill="#fbf7ec"/>
        <g id="part-mouth"><path d="M42,80 L54,84 L64,78 L74,84 L86,80" fill="none" stroke="#fbf7ec" stroke-width="3" stroke-linecap="round"/></g>
      </g>
    </g>
    <text x="64" y="114" text-anchor="middle" font-family="monospace" font-weight="900" font-size="8.5" fill="#d49a2a">SYSTEM AI</text>
  </g>
</svg>`;
  }

  const sampleSp = SPECIES_DB[(idx * 7 + 3) % SPECIES_DB.length];
  const customSp: SpeciesDef = {
    ...sampleSp,
    id: 900 + idx,
    svgGenome: { ...sampleSp.svgGenome, primaryColor: primary, secondaryColor: '#fbf7ec', accentColor: accent },
  };
  const spec = getSpeciesArtSpec(customSp);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-portrait-id="${id}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs>
    <linearGradient id="fur-main-${customSp.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${liftHex(primary, 0.2)}"/><stop offset="100%" stop-color="${primary}"/>
    </linearGradient>
    <style>${SHARED_ARTICULATED_STYLES}</style>
  </defs>
  <g class="rig-root">
    <rect width="128" height="128" rx="14" fill="#f5efe0" stroke="${accent}" stroke-width="4"/>
    <g transform="translate(0 8) scale(0.95)">${renderSpeciesSilhouette(customSp, spec, 'front')}</g>
    <text x="64" y="119" text-anchor="middle" font-family="monospace" font-weight="900" font-size="7.5" fill="#1d211f">${label.toUpperCase().slice(0, 16)}</text>
  </g>
</svg>`;
}

function main() {
  const root = path.resolve(process.cwd(), 'public/assets/svg');
  const furriesDir = path.join(root, 'furries');
  const portraitsDir = path.join(root, 'portraits');
  const actorsDir = path.join(root, 'actors');
  const itemsDir = path.join(root, 'items');
  const locationsDir = path.join(root, 'locations');
  [furriesDir, portraitsDir, actorsDir, itemsDir, locationsDir].forEach((d) =>
    fs.mkdirSync(d, { recursive: true })
  );

  for (const sp of SPECIES_DB) {
    fs.writeFileSync(path.join(furriesDir, `${sp.slug}.svg`), generateSpeciesQwenSvg(sp), 'utf8');
  }

  fs.writeFileSync(path.join(actorsDir, 'player.svg'), generateActorQwenSvg('player'), 'utf8');
  for (const sheet of OVERWORLD_SPRITE_SHEETS) {
    fs.writeFileSync(path.join(actorsDir, `${sheet}.svg`), generateActorQwenSvg(sheet), 'utf8');
  }

  for (const item of ITEMS_DB) {
    fs.writeFileSync(path.join(itemsDir, `${item.id}.svg`), generateItemQwenSvg(item), 'utf8');
  }

  for (const zone of SF_ZONES_DB) {
    fs.writeFileSync(path.join(locationsDir, `${zone.id}.svg`), generateLocationQwenSvg(zone), 'utf8');
  }

  let portraitCount = 0;
  fs.writeFileSync(
    path.join(portraitsDir, 'primal_overmind.svg'),
    generatePortraitQwenSvg('primal_overmind', 'System AI', '#232826', '#c94a29', true, 0),
    'utf8'
  );
  portraitCount++;

  const paletteCycle: Array<[string, string]> = [
    ['#c94a29', '#d49a2a'],
    ['#1d6f8a', '#2c6e49'],
    ['#9c4221', '#d49a2a'],
    ['#2c6e49', '#1d6f8a'],
    ['#8c3b4a', '#d49a2a'],
    ['#6b705c', '#c94a29'],
  ];
  BOSS_TRAINERS.forEach((b, i) => {
    const [p, a] = paletteCycle[i % paletteCycle.length];
    fs.writeFileSync(path.join(portraitsDir, `${b.id}.svg`), generatePortraitQwenSvg(b.id, b.name, p, a, false, i), 'utf8');
    portraitCount++;
  });
  UNIQUE_NPCS.filter((n) => n.role !== 'PRIMAL_TERMINAL').forEach((n, i) => {
    const [p, a] = paletteCycle[(i + 2) % paletteCycle.length];
    fs.writeFileSync(path.join(portraitsDir, `${n.id}.svg`), generatePortraitQwenSvg(n.id, n.name, p, a, false, i + 15), 'utf8');
    portraitCount++;
  });

  console.log(
    `Generated PURE SVG assets (v5): ${SPECIES_DB.length} Furries, ${OVERWORLD_SPRITE_SHEETS.length + 1} Actors, ${ITEMS_DB.length} Items, ${SF_ZONES_DB.length} Locations, ${portraitCount} Portraits.`
  );
}

main();
