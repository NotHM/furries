import fs from 'node:fs';
import path from 'node:path';
import { BOSS_TRAINERS, OVERWORLD_SPRITE_SHEETS, UNIQUE_NPCS } from '../src/data/entities';
import { ITEMS_DB } from '../src/data/items';
import { SF_ZONES_DB } from '../src/data/sfWorld';
import { SPECIES_DB } from '../src/data/species';
import type {
  ElementalType,
  FurryBodyForm,
  FurryVisualArchetype,
  ItemDef,
  SpeciesDef,
  ZoneDef,
} from '../src/types/core';

/**
 * Qwen-SVG Master Pure-Vector Asset Compiler (v4 — Distinct Cute Furry Art & Bond Collars)
 *
 * Generates 100% pure SVG sprites across the ENTIRE game (zero PNG game sprites, zero Pokéballs):
 *  1. 151 Furries (`public/assets/svg/furries/*.svg`):
 *     - Distinct, charming, cel-shaded full-body silhouettes across all 17 archetypes & 4 body forms
 *     - Evolution-stage visual progression (Stage 1 cute basic -> Stage 2 sleek teen -> Stage 3 majestic apex)
 *     - Full 4-angle multi-view rig (`data-angle="front|back|left|right"`) + Wireframe skeleton overlay
 *     - Zero uncentered scale animations (eliminates head/wing bloating glitches completely!)
 *     - Qwen-SVG 4-Modality Standard: CodeImage + CodeVideo + CodeLanguage + CodeAudio
 *  2. 29 Articulated 4-Angle Overworld Actor SVG Sprites (`public/assets/svg/actors/*.svg`)
 *  3. 140 Unique Item SVG Sprites (`public/assets/svg/items/*.svg` — Buckled Bond Collars & Catalysts!)
 *  4. 46 Animated SF Bay Area Location, Hub, Gym & Dungeon Landmark SVGs (`public/assets/svg/locations/*.svg`)
 *  5. 40 Animated Boss, Unique NPC & DCC Overmind Portraits (`public/assets/svg/portraits/*.svg`)
 */

const SHARED_ARTICULATED_STYLES = `
  svg[data-qwen-svg] .angle-view { display: none; }
  svg[data-qwen-svg]:not([data-angle]) .angle-front,
  svg[data-qwen-svg][data-angle="front"] .angle-front,
  svg[data-qwen-svg][data-angle="back"] .angle-back,
  svg[data-qwen-svg][data-angle="left"] .angle-left,
  svg[data-qwen-svg][data-angle="right"] .angle-right { display: inline; }

  svg[data-qwen-svg] .layer-wireframe { display: none; pointer-events: none; }
  svg[data-qwen-svg][data-wireframe="true"] .layer-wireframe { display: inline; }
  svg[data-qwen-svg][data-wireframe="true"] .skin-layer { opacity: 0.26; }

  svg[data-qwen-svg][data-state="walk"] .limb-leg-l { transform-origin: 54px 96px; animation: qwenStepL 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .limb-leg-r { transform-origin: 74px 96px; animation: qwenStepR 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .limb-arm-l { transform-origin: 46px 70px; animation: qwenStepR 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .limb-arm-r { transform-origin: 82px 70px; animation: qwenStepL 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .rig-torso  { animation: qwenWalkBob 0.42s ease-in-out infinite; }

  svg[data-qwen-svg][data-state="attack"] .rig-root   { animation: qwenLunge 0.34s steps(4) 1; }
  svg[data-qwen-svg][data-state="attack"] .limb-arm-r { transform-origin: 82px 70px; animation: qwenSwipe 0.34s ease-out 1; }
  svg[data-qwen-svg][data-state="hit"]    .rig-root   { animation: qwenHit 0.28s steps(3) 2; }
  svg[data-qwen-svg][data-state="faint"]  .rig-root   { animation: qwenFaint 0.55s steps(6) forwards; }
  svg[data-qwen-svg][data-state="capture"] .rig-root  { animation: qwenCapture 0.48s ease-in forwards; }

  @keyframes qwenStepL   { 0%,100%{transform:rotate(-13deg)} 50%{transform:rotate(13deg)} }
  @keyframes qwenStepR   { 0%,100%{transform:rotate(13deg)} 50%{transform:rotate(-13deg)} }
  @keyframes qwenWalkBob { 0%,100%{transform:translateY(0px)} 50%{transform:translateY(-2.5px)} }
  @keyframes qwenLunge   { 0%,100%{transform:translate(0,0)} 50%{transform:translate(11px,-5px)} }
  @keyframes qwenSwipe   { 0%,100%{transform:rotate(0deg)} 50%{transform:rotate(-38deg)} }
  @keyframes qwenHit     { 0%,100%{opacity:1;transform:translate(0,0)} 50%{opacity:0.25;transform:translate(-6px,0)} }
  @keyframes qwenFaint   { to{opacity:0;transform:translate(0,36px)} }
  @keyframes qwenCapture { to{opacity:0;transform:translate(0,-14px)} }
`;

// Precompute evolution stage (1 = cute basic, 2 = mid, 3 = final/legendary)
const EVOLVED_FROM_MAP = new Map<number, number>();
for (const sp of SPECIES_DB) {
  if (sp.evolvesTo) EVOLVED_FROM_MAP.set(sp.evolvesTo.speciesId, sp.id);
}
function getEvoStage(sp: SpeciesDef): 1 | 2 | 3 {
  if (sp.isLegendary) return 3;
  const parent = EVOLVED_FROM_MAP.get(sp.id);
  if (!parent) return sp.evolvesTo ? 1 : 2;
  const grandParent = EVOLVED_FROM_MAP.get(parent);
  return grandParent ? 3 : sp.evolvesTo ? 2 : 3;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function liftHex(hex: string, mix = 0.24): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * mix);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * mix);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * mix);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function renderWireframeSkeleton(form: FurryBodyForm, angle: 'front' | 'back' | 'left' | 'right'): string {
  const isSide = angle === 'left' || angle === 'right';
  if (form === 'Taur') {
    return `<g class="layer-wireframe" stroke="#22d3ee" stroke-width="1.6" fill="none">
      <line x1="60" y1="36" x2="60" y2="62"/><line x1="60" y1="62" x2="62" y2="82"/><line x1="62" y1="82" x2="90" y2="84"/>
      <line x1="90" y1="84" x2="108" y2="66"/><line x1="60" y1="66" x2="42" y2="76"/><line x1="60" y1="66" x2="78" y2="76"/>
      <line x1="56" y1="84" x2="54" y2="110"/><line x1="68" y1="84" x2="68" y2="110"/>
      <line x1="84" y1="84" x2="84" y2="110"/><line x1="94" y1="84" x2="96" y2="110"/>
      <g fill="#facc15" stroke="#020617" stroke-width="1">
        <circle cx="60" cy="36" r="2.8"/><circle cx="60" cy="62" r="2.8"/><circle cx="62" cy="82" r="3"/><circle cx="90" cy="84" r="2.8"/>
      </g>
    </g>`;
  }
  if (form === 'Feral') {
    return `<g class="layer-wireframe" stroke="#22d3ee" stroke-width="1.6" fill="none">
      <line x1="44" y1="56" x2="52" y2="80"/><line x1="52" y1="80" x2="86" y2="82"/><line x1="86" y1="82" x2="108" y2="58"/>
      <line x1="52" y1="80" x2="48" y2="108"/><line x1="60" y1="82" x2="60" y2="108"/>
      <line x1="80" y1="82" x2="78" y2="108"/><line x1="88" y1="82" x2="90" y2="108"/>
      <g fill="#facc15" stroke="#020617" stroke-width="1">
        <circle cx="44" cy="56" r="2.8"/><circle cx="52" cy="80" r="2.8"/><circle cx="86" cy="82" r="2.8"/>
      </g>
    </g>`;
  }
  if (isSide) {
    return `<g class="layer-wireframe" stroke="#22d3ee" stroke-width="1.6" fill="none">
      <line x1="58" y1="42" x2="64" y2="66"/><line x1="64" y1="66" x2="66" y2="92"/><line x1="66" y1="92" x2="98" y2="68"/>
      <line x1="64" y1="68" x2="46" y2="84"/><line x1="66" y1="92" x2="56" y2="111"/><line x1="66" y1="92" x2="74" y2="111"/>
      <g fill="#facc15" stroke="#020617" stroke-width="1">
        <circle cx="58" cy="42" r="2.8"/><circle cx="64" cy="66" r="2.8"/><circle cx="66" cy="92" r="2.8"/>
      </g>
    </g>`;
  }
  return `<g class="layer-wireframe" stroke="#22d3ee" stroke-width="1.6" fill="none">
    <line x1="64" y1="42" x2="64" y2="66"/><line x1="64" y1="66" x2="64" y2="94"/>
    <line x1="48" y1="68" x2="80" y2="68"/><line x1="48" y1="68" x2="38" y2="88"/><line x1="80" y1="68" x2="90" y2="88"/>
    <line x1="54" y1="94" x2="74" y2="94"/><line x1="54" y1="94" x2="52" y2="111"/><line x1="74" y1="94" x2="76" y2="111"/>
    <line x1="64" y1="90" x2="26" y2="64"/>
    ${form === 'Multi' ? '<line x1="64" y1="66" x2="38" y2="48"/><line x1="64" y1="66" x2="90" y2="48"/>' : ''}
    <g fill="#facc15" stroke="#020617" stroke-width="1">
      <circle cx="64" cy="42" r="2.8"/><circle cx="64" cy="66" r="2.8"/><circle cx="64" cy="94" r="2.8"/>
      <circle cx="52" cy="111" r="2.4"/><circle cx="76" cy="111" r="2.4"/>
    </g>
  </g>`;
}

/**
 * Sparkling cel-shaded anime-furry eyes tailored per archetype & evolution stage!
 */
function renderExpressiveEyes(
  arch: FurryVisualArchetype,
  stage: 1 | 2 | 3,
  eyeColor: string,
  accent: string,
  cxL: number,
  cxR: number,
  cy: number,
  sideOnly = false
): string {
  if (arch === 'protogen') {
    const led = eyeColor === '#0f172a' ? '#22d3ee' : eyeColor;
    const drawLed = (cx: number) => `
      <path d="M${cx - 5},${cy + 1} Q${cx},${cy - 6} ${cx + 5},${cy + 1}" fill="none" stroke="${led}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy - 1}" r="1.4" fill="#ffffff"/>
      <ellipse cx="${cx}" cy="${cy + 5.5}" rx="3.2" ry="1.3" fill="#f472b6" opacity="0.65"/>`;
    return `<g id="part-eyes">
      ${drawLed(cxL)}
      ${sideOnly ? '' : drawLed(cxR)}
      <animate attributeName="opacity" values="1;1;0.15;1;1" keyTimes="0;0.88;0.92;0.96;1" dur="3.0s" repeatCount="indefinite"/>
    </g>`;
  }

  const iris = eyeColor === '#0f172a' ? (accent === '#1e293b' ? '#f59e0b' : accent) : eyeColor;
  const rx = stage === 1 ? 4.8 : 4.2;
  const ry = stage === 1 ? 5.6 : 4.9;
  const browTilt = stage === 3 ? 2.6 : stage === 2 ? 1.4 : 0;

  const drawOne = (cx: number, isRight: boolean) => {
    const bInner = isRight ? cx - rx : cx + rx;
    const bOuter = isRight ? cx + rx : cx - rx;
    if (arch === 'insect') {
      return `
        <ellipse cx="${cx}" cy="${cy}" rx="${rx + 1.1}" ry="${ry + 0.5}" fill="${iris}" stroke="#181425" stroke-width="2"/>
        <ellipse cx="${cx - 1.2}" cy="${cy - 1.8}" rx="2" ry="2.4" fill="#ffffff" opacity="0.85"/>
        <circle cx="${cx + 1.4}" cy="${cy + 1.8}" r="1.1" fill="#ffffff" opacity="0.65"/>`;
    }
    return `
      <ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#ffffff" stroke="#181425" stroke-width="1.9"/>
      <ellipse cx="${cx}" cy="${cy + 0.6}" rx="${(rx * 0.68).toFixed(1)}" ry="${(ry * 0.72).toFixed(1)}" fill="${iris}"/>
      <ellipse cx="${cx}" cy="${cy + 0.8}" rx="${(rx * 0.42).toFixed(1)}" ry="${(ry * 0.46).toFixed(1)}" fill="#181425"/>
      <circle cx="${cx - 1.4}" cy="${cy - 1.8}" r="1.6" fill="#ffffff"/>
      <circle cx="${cx + 1.2}" cy="${cy + 1.6}" r="0.8" fill="#ffffff" opacity="0.9"/>
      <path d="M${bOuter},${cy - ry + 0.5} Q${cx},${cy - ry - 2.4} ${bInner},${cy - ry + 0.4 + browTilt}" fill="none" stroke="#181425" stroke-width="2.1" stroke-linecap="round"/>`;
  };

  return `<g id="part-eyes">
    ${drawOne(cxL, false)}
    ${sideOnly ? '' : drawOne(cxR, true)}
    <animate attributeName="opacity" values="1;1;0.08;1" keyTimes="0;0.92;0.96;1" dur="3.6s" repeatCount="indefinite"/>
  </g>`;
}

/**
 * Distinct ears / horns / crests for all 17 archetypes (proportioned to sleek head size!).
 */
function renderArchetypeEars(sp: SpeciesDef, stage: 1 | 2 | 3, isBack: boolean): string {
  const { visualArchetype: arch, primaryColor: pri, secondaryColor: sec, accentColor: acc } = sp.svgGenome;
  const dark = shadeHex(pri, 0.72);
  const n = sp.name.toLowerCase();

  if (arch === 'fox') {
    return `
      <path d="M48,35 L33,10 L58,28 Z" fill="${pri}" stroke="#181425" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M33,10 L40,16 L36,21 Z" fill="#181425"/>
      ${isBack ? '' : `<path d="M47,31 L39,18 L54,28 Z" fill="${sec}"/>`}
      <path d="M80,35 L95,10 L70,28 Z" fill="${pri}" stroke="#181425" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M95,10 L88,16 L92,21 Z" fill="#181425"/>
      ${isBack ? '' : `<path d="M81,31 L89,18 L74,28 Z" fill="${sec}"/>`}`;
  }
  if (arch === 'wolf') {
    return `
      <path d="M47,36 L37,13 L59,28 Z" fill="${pri}" stroke="#181425" stroke-width="2.2" stroke-linejoin="round"/>
      ${isBack ? '' : `<path d="M48,33 L42,20 L55,29 Z" fill="${sec}"/>`}
      <path d="M81,36 L91,13 L69,28 Z" fill="${pri}" stroke="#181425" stroke-width="2.2" stroke-linejoin="round"/>
      ${isBack ? '' : `<path d="M80,33 L86,20 L73,29 Z" fill="${sec}"/>`}
      <path d="M56,26 L61,16 L65,24 L70,15 L73,26 Z" fill="${stage >= 2 ? acc : pri}" stroke="#181425" stroke-width="1.8" stroke-linejoin="round"/>`;
  }
  if (arch === 'dog') {
    if (n.includes('corgi')) {
      // Iconic huge perky corgi ears!
      return `
        <path d="M48,34 C34,20 34,8 46,12 C54,15 58,24 58,31 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        ${isBack ? '' : `<path d="M48,30 C40,21 41,15 47,17 C51,19 53,24 53,29 Z" fill="#fda4af"/>`}
        <path d="M80,34 C94,20 94,8 82,12 C74,15 70,24 70,31 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        ${isBack ? '' : `<path d="M80,30 C88,21 87,15 81,17 C77,19 75,24 75,29 Z" fill="#fda4af"/>`}`;
    }
    // Adorable floppy hound ears!
    return `
      <path d="M48,32 C34,34 31,54 39,58 C45,58 49,47 49,38 Z" fill="${dark}" stroke="#181425" stroke-width="2.2"/>
      <path d="M80,32 C94,34 97,54 89,58 C83,58 79,47 79,38 Z" fill="${dark}" stroke="#181425" stroke-width="2.2"/>`;
  }
  if (arch === 'cat' || arch === 'bigcat') {
    const tufts =
      arch === 'bigcat'
        ? `<path d="M39,17 L35,10 M89,17 L93,10" stroke="#181425" stroke-width="2.4" stroke-linecap="round"/>`
        : '';
    return `
      <path d="M47,36 L39,16 L58,29 Z" fill="${pri}" stroke="#181425" stroke-width="2.2" stroke-linejoin="round"/>
      ${isBack ? '' : '<path d="M47,33 L43,22 L54,30 Z" fill="#f9a8d4"/>'}
      <path d="M81,36 L89,16 L70,29 Z" fill="${pri}" stroke="#181425" stroke-width="2.2" stroke-linejoin="round"/>
      ${isBack ? '' : '<path d="M81,33 L85,22 L74,30 Z" fill="#f9a8d4"/>'}
      ${tufts}`;
  }
  if (arch === 'rabbit') {
    const lop = sp.id % 2 === 0;
    if (lop) {
      return `
        <path d="M51,31 C40,14 34,4 43,6 C51,8 56,22 57,30 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        ${isBack ? '' : '<path d="M49,28 C43,17 41,11 45,12 C49,13 52,21 53,28 Z" fill="#f9a8d4"/>'}
        <path d="M77,31 C88,18 96,24 91,34 C86,42 78,38 76,34 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>`;
    }
    return `
      <path d="M52,32 C44,14 45,2 53,4 C59,6 59,22 58,31 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      ${isBack ? '' : '<path d="M52,29 C48,17 49,9 53,10 C56,11 56,21 55,28 Z" fill="#f9a8d4"/>'}
      <path d="M76,32 C84,14 83,2 75,4 C69,6 69,22 70,31 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      ${isBack ? '' : '<path d="M76,29 C80,17 79,9 75,10 C72,11 72,21 73,28 Z" fill="#f9a8d4"/>'}`;
  }
  if (arch === 'bear' || arch === 'mustelid' || arch === 'primate') {
    const earCol = sp.svgGenome.markingStyle === 'panda' ? '#181425' : pri;
    return `
      <circle cx="47" cy="29" r="7.5" fill="${earCol}" stroke="#181425" stroke-width="2.2"/>
      ${isBack ? '' : `<circle cx="47" cy="29" r="3.8" fill="${sec}"/>`}
      <circle cx="81" cy="29" r="7.5" fill="${earCol}" stroke="#181425" stroke-width="2.2"/>
      ${isBack ? '' : `<circle cx="81" cy="29" r="3.8" fill="${sec}"/>`}`;
  }
  if (arch === 'dragon' || arch === 'serpent') {
    const hornCol = stage === 3 ? '#fde047' : '#fef3c7';
    return `
      <path d="M51,30 C44,16 36,10 31,15 C38,20 43,27 46,34 Z" fill="${hornCol}" stroke="#181425" stroke-width="2.1"/>
      <path d="M77,30 C84,16 92,10 97,15 C90,20 85,27 82,34 Z" fill="${hornCol}" stroke="#181425" stroke-width="2.1"/>
      <path d="M44,39 L34,36 L43,45 Z M84,39 L94,36 L85,45 Z" fill="${acc}" stroke="#181425" stroke-width="1.8"/>`;
  }
  if (arch === 'bird') {
    return `
      <path d="M54,28 C52,14 60,10 64,22 C68,9 77,14 73,28 Z" fill="${acc}" stroke="#181425" stroke-width="2.1" stroke-linejoin="round"/>
      <path d="M58,28 C61,17 67,17 69,28 Z" fill="${pri}" stroke="#181425" stroke-width="1.6"/>`;
  }
  if (arch === 'protogen') {
    return `
      <path d="M49,33 C37,16 30,10 34,28 C37,35 44,37 49,36 Z" fill="${acc}" stroke="#181425" stroke-width="2.2"/>
      <path d="M46,32 C39,22 36,18 38,27 Z" fill="#ffffff" opacity="0.6"/>
      <path d="M79,33 C91,16 98,10 94,28 C91,35 84,37 79,36 Z" fill="${acc}" stroke="#181425" stroke-width="2.2"/>
      <path d="M82,32 C89,22 92,18 90,27 Z" fill="#ffffff" opacity="0.6"/>
      <path d="M56,26 C60,14 68,14 72,26 Z" fill="${acc}" stroke="#181425" stroke-width="2"/>`;
  }
  if (arch === 'ungulate') {
    return `
      <path d="M52,29 L43,12 M47,19 L37,17 M45,15 L48,9" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>
      <path d="M76,29 L85,12 M81,19 L91,17 M83,15 L80,9" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>
      <path d="M46,35 L36,30 L45,40 Z M82,35 L92,30 L83,40 Z" fill="${pri}" stroke="#181425" stroke-width="2"/>`;
  }
  if (arch === 'insect') {
    if (n.includes('moth')) {
      // Fluffy feathered luna-moth antennae!
      return `
        <path d="M55,30 C44,16 34,12 28,18 C36,22 44,24 52,32 Z" fill="${acc}" stroke="#181425" stroke-width="2"/>
        <path d="M73,30 C84,16 94,12 100,18 C92,22 84,24 76,32 Z" fill="${acc}" stroke="#181425" stroke-width="2"/>`;
    }
    if (n.includes('beet') || n.includes('stag')) {
      return `<path d="M54,30 C46,16 50,6 58,14 L56,26 Z M74,30 C82,16 78,6 70,14 L72,26 Z" fill="${dark}" stroke="#181425" stroke-width="2.2"/>`;
    }
    return `
      <path d="M55,30 Q44,12 34,17" fill="none" stroke="${acc}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="34" cy="17" r="3.4" fill="${pri}" stroke="#181425" stroke-width="1.8"/>
      <path d="M73,30 Q84,12 94,17" fill="none" stroke="${acc}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="94" cy="17" r="3.4" fill="${pri}" stroke="#181425" stroke-width="1.8"/>`;
  }
  if (arch === 'shark') {
    return `<path d="M56,28 C61,10 73,10 73,28 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      <path d="M62,25 C64,16 69,16 69,25 Z" fill="${acc}" opacity="0.8"/>`;
  }
  // marine (otter/seal) cute small curved ears or fin frills
  return `
    <circle cx="46" cy="34" r="5.5" fill="${pri}" stroke="#181425" stroke-width="2"/>
    <circle cx="82" cy="34" r="5.5" fill="${pri}" stroke="#181425" stroke-width="2"/>
    ${stage >= 2 ? `<path d="M58,28 L64,18 L70,28 Z" fill="${acc}" stroke="#181425" stroke-width="1.8"/>` : ''}`;
}

/**
 * Per-species elemental crest / accessory flair (adds memorable charm & individuality!).
 */
function renderElementalBadgeAndFlair(sp: SpeciesDef, stage: 1 | 2 | 3): string {
  const mainType: ElementalType = sp.types[0];
  const acc = sp.svgGenome.accentColor;
  const parts: string[] = [];

  if (mainType === 'Flora') {
    parts.push(`<path d="M64,25 C58,15 49,17 53,24 C56,26 61,27 64,25 Z" fill="#4ade80" stroke="#14532d" stroke-width="1.6"/>`);
    if (stage >= 2) {
      parts.push(`<path d="M64,25 C70,13 80,15 76,23 C73,26 67,27 64,25 Z" fill="#22c55e" stroke="#14532d" stroke-width="1.6"/>`);
    }
    if (stage === 3) {
      parts.push(`<circle cx="64" cy="22" r="4.5" fill="#f472b6" stroke="#181425" stroke-width="1.5"/><circle cx="64" cy="22" r="1.8" fill="#fef08a"/>`);
    }
  } else if (mainType === 'Ember') {
    parts.push(`<path d="M60,26 C59,16 64,12 67,18 C70,14 73,20 69,26 Z" fill="#facc15" stroke="#dc2626" stroke-width="1.6"/>`);
  } else if (mainType === 'Volt') {
    parts.push(`<polygon points="62,14 69,14 64,21 70,21 60,30 63,22 58,22" fill="#fde047" stroke="#181425" stroke-width="1.3"/>`);
  } else if (mainType === 'Frost') {
    parts.push(`<polygon points="64,13 68,21 75,21 69,26 64,30 59,26 53,21 60,21" fill="#bae6fd" stroke="#0369a1" stroke-width="1.4"/>`);
  } else if (mainType === 'Mind' || mainType === 'Apex') {
    parts.push(`<polygon points="64,29 68,34 64,39 60,34" fill="${acc}" stroke="#181425" stroke-width="1.3"/>`);
  } else if (mainType === 'Tide' && sp.id <= 9) {
    // Splashfin's iconic Ocean Beach abalone shell pendant!
    parts.push(`<path d="M56,74 C56,67 72,67 72,74 C72,82 64,85 64,85 C64,85 56,82 56,74 Z" fill="#fef08a" stroke="#181425" stroke-width="1.8"/><path d="M60,71 L64,82 L68,71" fill="none" stroke="#d97706" stroke-width="1.4"/>`);
  }

  // Stage 3 / Legendary subtle sparkle stars
  if (stage === 3) {
    parts.push(`<g fill="#fde047" stroke="#181425" stroke-width="0.9">
      <polygon points="22,26 24,30 28,31 24,33 22,37 20,33 16,31 20,30"><animate attributeName="opacity" values="0.3;1;0.3" dur="1.8s" repeatCount="indefinite"/></polygon>
      <polygon points="106,30 108,33 111,34 108,36 106,39 104,36 101,34 104,33"><animate attributeName="opacity" values="1;0.3;1" dur="2.1s" repeatCount="indefinite"/></polygon>
    </g>`);
  }
  return parts.join('');
}

/**
 * Sleek, cute, non-bloated Head Renderer (properly scaled rx=18..20, distinctive silhouettes per archetype!).
 */
function renderHeadFrontOrBack(sp: SpeciesDef, stage: 1 | 2 | 3, isBack: boolean, tx = 0, ty = 0, scale = 1): string {
  const { visualArchetype: arch, primaryColor: pri, secondaryColor: sec, accentColor: acc, eyeColor, markingStyle } =
    sp.svgGenome;
  const earsSvg = renderArchetypeEars(sp, stage, isBack);

  if (isBack) {
    const headBack =
      arch === 'dragon' || arch === 'serpent'
        ? `<path d="M44,44 C44,30 53,26 64,26 C75,26 84,30 84,44 C84,56 75,60 64,60 C53,60 44,56 44,44 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
           <path d="M61,27 L64,21 L67,27 M61,39 L64,34 L67,39 M61,51 L64,46 L67,51" fill="${acc}" stroke="#181425" stroke-width="1.4"/>`
        : `<path d="M44,45 C43,31 53,26 64,26 C75,26 85,31 84,45 L87,49 L79,53 C73,59 55,59 49,53 L41,49 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
           <path d="M56,28 L64,21 L72,28 L67,33 L64,28 L61,33 Z" fill="${acc}" stroke="#181425" stroke-width="1.5"/>
           <path d="M50,55 Q64,61 78,55" fill="none" stroke="${sec}" stroke-width="3.5" stroke-linecap="round"/>`;
    return `<g id="part-head" transform="translate(${tx} ${ty}) scale(${scale})">
      <g id="part-ears">
        ${earsSvg}
        <animateTransform attributeName="transform" type="rotate" values="0 64 32; -2.8 64 32; 2.8 64 32; 0 64 32" dur="2.4s" repeatCount="indefinite"/>
      </g>
      ${headBack}
      ${arch === 'protogen' ? `<rect x="49" y="36" width="30" height="14" rx="5" fill="#1e293b" stroke="${acc}" stroke-width="1.8"/><circle cx="64" cy="43" r="3.4" fill="${acc}"/>` : ''}
    </g>`;
  }

  let faceShape = '';
  let muzzle = '';
  let eyeL = 55;
  let eyeR = 73;
  let eyeY = 41;

  if (arch === 'protogen') {
    faceShape = `
      <path d="M46,45 C45,30 56,26 65,27 C76,26 85,32 84,46 C84,56 75,60 64,60 C53,60 46,54 46,45 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.3"/>
      <path d="M40,46 C40,34 52,31 66,33 C76,35 79,43 75,52 C68,58 44,58 40,46 Z" fill="#090d16" stroke="#38bdf8" stroke-width="2.2"/>
      <circle cx="80" cy="48" r="6" fill="#1e293b" stroke="#181425" stroke-width="2"/>
      <circle cx="80" cy="48" r="3.1" fill="${acc}"/>`;
    muzzle = `<path d="M48,50 Q56,54 65,50" fill="none" stroke="${eyeColor === '#0f172a' ? '#22d3ee' : eyeColor}" stroke-width="2.2" stroke-linecap="round"/>`;
    eyeL = 50;
    eyeR = 65;
    eyeY = 42;
  } else if (arch === 'dragon' || arch === 'serpent') {
    faceShape = `
      <path d="M45,42 C45,29 54,26 64,26 C74,26 83,29 83,42 C83,52 76,58 64,58 C52,58 45,52 45,42 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      <path d="M48,47 Q64,42 80,47 C82,55 75,60 64,60 C53,60 46,55 48,47 Z" fill="${liftHex(pri, 0.16)}" stroke="#181425" stroke-width="2.2"/>`;
    muzzle = `
      <circle cx="58" cy="49" r="1.7" fill="#181425"/><circle cx="70" cy="49" r="1.7" fill="#181425"/>
      <path d="M53,54 Q64,58 75,54" fill="none" stroke="#181425" stroke-width="2" stroke-linecap="round"/>
      <polygon points="56,55 58,59 60,55.5" fill="#ffffff" stroke="#181425" stroke-width="0.8"/>
      <polygon points="68,55.5 70,59 72,55" fill="#ffffff" stroke="#181425" stroke-width="0.8"/>`;
    eyeY = 39;
  } else if (arch === 'bird') {
    faceShape = `
      <path d="M46,43 C46,30 54,26 64,26 C74,26 82,30 82,43 C82,54 74,58 64,58 C54,58 46,54 46,43 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      <ellipse cx="64" cy="43" rx="14" ry="11" fill="${sec}" opacity="0.92"/>`;
    muzzle = `
      <path d="M57,46 Q64,41 71,46 Q70,57 64,60 Q58,57 57,46 Z" fill="#fbbf24" stroke="#181425" stroke-width="2.1"/>
      <path d="M58,51 Q64,54 70,51" fill="none" stroke="#181425" stroke-width="1.6"/>`;
    eyeY = 40;
  } else if (arch === 'cat' || arch === 'bigcat') {
    faceShape = `
      <path d="M44,44 C44,30 53,27 64,27 C75,27 84,30 84,44 L88,48 L80,52 C74,58 54,58 48,52 L40,48 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      ${
        arch === 'bigcat'
          ? `<circle cx="52" cy="33" r="1.9" fill="#181425"/><circle cx="76" cy="33" r="1.9" fill="#181425"/><circle cx="64" cy="31" r="1.8" fill="#181425"/>
             <path d="M52,46 L50,52 M76,46 L78,52" stroke="#181425" stroke-width="1.8" stroke-linecap="round"/>`
          : `<path d="M58,28 L60,33 M64,27 L64,33 M70,28 L68,33" stroke="${shadeHex(pri, 0.6)}" stroke-width="2" stroke-linecap="round"/>`
      }`;
    muzzle = `
      <ellipse cx="64" cy="51" rx="11" ry="6.5" fill="${sec}"/>
      <polygon points="61,48 67,48 64,51.5" fill="#f472b6" stroke="#181425" stroke-width="1"/>
      <path d="M58,53 Q61,56 64,52 Q67,56 70,53" fill="none" stroke="#181425" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="37" y1="47" x2="47" y2="49" stroke="#181425" stroke-width="1.4"/><line x1="38" y1="51" x2="47" y2="51.5" stroke="#181425" stroke-width="1.4"/>
      <line x1="91" y1="47" x2="81" y2="49" stroke="#181425" stroke-width="1.4"/><line x1="90" y1="51" x2="81" y2="51.5" stroke="#181425" stroke-width="1.4"/>`;
  } else if (arch === 'shark') {
    faceShape = `
      <path d="M44,44 C44,30 53,26 64,26 C75,26 84,30 84,44 C84,54 75,58 64,58 C53,58 44,54 44,44 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      <path d="M47,48 Q64,44 81,48 C79,56 72,58 64,58 C56,58 49,56 47,48 Z" fill="${sec}"/>`;
    muzzle = `
      <path d="M52,51 Q64,58 76,51 Z" fill="#181425"/>
      <polygon points="55,52 58,55.5 61,52" fill="#ffffff"/>
      <polygon points="62,52.5 64.5,56 67,52.5" fill="#ffffff"/>
      <polygon points="68,52 71,55.5 74,52" fill="#ffffff"/>`;
  } else if (arch === 'marine') {
    faceShape = `
      <ellipse cx="64" cy="44" rx="20" ry="16" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      <ellipse cx="64" cy="49" rx="14" ry="9" fill="${sec}"/>`;
    muzzle = `
      <ellipse cx="64" cy="48" rx="4.8" ry="3.2" fill="#181425"/>
      <path d="M57,53 Q64,57 71,53" fill="none" stroke="#181425" stroke-width="1.9" stroke-linecap="round"/>
      <line x1="41" y1="49" x2="50" y2="50" stroke="#181425" stroke-width="1.4"/>
      <line x1="87" y1="49" x2="78" y2="50" stroke="#181425" stroke-width="1.4"/>`;
  } else if (arch === 'rabbit') {
    faceShape = `
      <path d="M46,45 C46,32 54,28 64,28 C74,28 82,32 82,45 C82,55 74,59 64,59 C54,59 46,55 46,45 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.3"/>
      <ellipse cx="50" cy="49" rx="3.4" ry="2" fill="#fda4af" opacity="0.65"/>
      <ellipse cx="78" cy="49" rx="3.4" ry="2" fill="#fda4af" opacity="0.65"/>`;
    muzzle = `
      <ellipse cx="64" cy="52" rx="9" ry="5.5" fill="${sec}"/>
      <polygon points="61.5,48.5 66.5,48.5 64,51.5" fill="#f472b6"/>
      <path d="M59,53.5 Q64,56.5 69,53.5" fill="none" stroke="#181425" stroke-width="1.7" stroke-linecap="round"/>`;
  } else if (arch === 'insect') {
    faceShape = `
      <path d="M46,43 C46,31 54,28 64,28 C74,28 82,31 82,43 C80,54 71,58 64,58 C57,58 48,54 46,43 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.3"/>`;
    muzzle = `<path d="M58,52 Q64,56 70,52" fill="none" stroke="#181425" stroke-width="1.9" stroke-linecap="round"/>`;
  } else if (arch === 'bear' || arch === 'primate') {
    faceShape = `
      <ellipse cx="64" cy="44" rx="20" ry="17" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      ${
        markingStyle === 'panda'
          ? '<ellipse cx="54" cy="41" rx="6.5" ry="7.2" fill="#181425"/><ellipse cx="74" cy="41" rx="6.5" ry="7.2" fill="#181425"/>'
          : ''
      }`;
    muzzle = `
      <ellipse cx="64" cy="51" rx="12" ry="8" fill="${sec}" stroke="#181425" stroke-width="1.4"/>
      <ellipse cx="64" cy="47.5" rx="5.2" ry="3.4" fill="#181425"/>
      <path d="M57,54 Q64,58 71,54" fill="none" stroke="#181425" stroke-width="1.9" stroke-linecap="round"/>`;
  } else {
    // Fox / Wolf / Dog / Ungulate / Mustelid — sculpted furry cheek tufts + white/cream muzzle mask!
    faceShape = `
      <path d="M44,44 C44,30 53,26 64,26 C75,26 84,30 84,44 L90,48 L82,52 C76,58 52,58 46,52 L38,48 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      <path d="M45,48 C50,45 57,46 64,46 C71,46 78,45 83,48 C78,56 71,58 64,58 C57,58 50,56 45,48 Z" fill="${sec}"/>`;
    muzzle = `
      <ellipse cx="64" cy="49.5" rx="4.6" ry="3.1" fill="#181425"/>
      <path d="M57,54 Q64,58 71,54" fill="none" stroke="#181425" stroke-width="1.9" stroke-linecap="round"/>
      ${arch === 'wolf' && stage >= 2 ? '<polygon points="58,54.5 59.5,57.5 61,55" fill="#ffffff"/><polygon points="67,55 68.5,57.5 70,54.5" fill="#ffffff"/>' : ''}`;
  }

  return `<g id="part-head" transform="translate(${tx} ${ty}) scale(${scale})">
    <g id="part-ears">
      ${earsSvg}
      <animateTransform attributeName="transform" type="rotate" values="0 64 32; -2.8 64 32; 2.8 64 32; 0 64 32" dur="2.4s" repeatCount="indefinite"/>
    </g>
    ${faceShape}
    ${renderExpressiveEyes(arch, stage, eyeColor, acc, eyeL, eyeR, eyeY, false)}
    <g id="part-mouth">${muzzle}</g>
  </g>`;
}

/**
 * Distinct Full-Body Articulated Silhouettes per Archetype & Body Form (NO generic bean bodies!).
 */
function renderArchetypeBody(sp: SpeciesDef, stage: 1 | 2 | 3, isBack: boolean): string {
  const { primaryColor: pri, secondaryColor: sec, accentColor: acc, visualArchetype: arch, bodyForm, markingStyle } =
    sp.svgGenome;
  const dark = shadeHex(pri, 0.76);
  const n = sp.name.toLowerCase();

  // 1. TRUE QUADRUPED FERAL BODY FORM
  if (bodyForm === 'Feral') {
    return `<g class="rig-torso">
      <g class="limb-leg-r">
        <path d="M54,88 L52,107 C52,110 58,110 59,107 L60,88 Z" fill="${dark}" stroke="#181425" stroke-width="2.1"/>
        <path d="M84,88 L86,107 C86,110 92,110 93,107 L90,88 Z" fill="${dark}" stroke="#181425" stroke-width="2.1"/>
      </g>
      <g id="part-body">
        <path d="M40,76 C44,64 68,66 86,70 C96,72 98,84 90,91 C78,96 52,96 42,89 C38,85 38,80 40,76 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        ${isBack ? '' : `<path d="M46,84 C56,92 78,92 86,86 C78,84 56,84 46,84 Z" fill="${sec}"/>`}
        <path d="M38,73 C42,66 54,66 56,74 C52,82 42,82 38,73 Z" fill="${sec}" stroke="#181425" stroke-width="1.6"/>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.5; 0 0" dur="1.2s" repeatCount="indefinite"/>
      </g>
      <g class="limb-leg-l">
        <path d="M44,86 L42,108 C42,111 49,111 50,108 L52,86 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        <ellipse cx="45" cy="109" rx="5" ry="3" fill="${sec}" stroke="#181425" stroke-width="1.6"/>
        <path d="M74,86 L74,108 C74,111 81,111 82,108 L82,86 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        <ellipse cx="77" cy="109" rx="5" ry="3" fill="${sec}" stroke="#181425" stroke-width="1.6"/>
      </g>
    </g>`;
  }

  // 2. TRUE TAUR (CENTAUR-FORM) BODY
  if (bodyForm === 'Taur') {
    return `<g class="rig-torso">
      <g class="limb-leg-r">
        <rect x="64" y="90" width="8" height="19" rx="4" fill="${dark}" stroke="#181425" stroke-width="2"/>
        <rect x="92" y="90" width="8" height="19" rx="4" fill="${dark}" stroke="#181425" stroke-width="2"/>
      </g>
      <g id="part-body">
        <path d="M48,80 C56,73 92,73 100,82 C102,92 88,95 56,95 C46,95 44,86 48,80 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        <path d="M49,57 C47,68 48,82 52,86 L68,86 C72,82 73,68 71,57 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.3"/>
        ${isBack ? '' : `<path d="M54,59 L60,74 L66,59 Z" fill="${sec}"/>`}
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.5; 0 0" dur="1.2s" repeatCount="indefinite"/>
      </g>
      <g class="limb-leg-l">
        <rect x="52" y="90" width="9" height="20" rx="4" fill="${pri}" stroke="#181425" stroke-width="2.1"/>
        <rect x="80" y="90" width="9" height="20" rx="4" fill="${pri}" stroke="#181425" stroke-width="2.1"/>
      </g>
      <g class="limb-arm-l"><path d="M49,63 C39,68 38,76 44,78" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/></g>
      <g class="limb-arm-r"><path d="M71,63 C81,68 82,76 76,78" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/></g>
    </g>`;
  }

  // 3. SINUOUS SERPENT / SEA-DRAGON BODY (`serpent`, `Bayviathan`)
  if (arch === 'serpent' || sp.id === 130) {
    return `<g class="rig-torso">
      <g id="part-body">
        <path d="M52,58 C46,72 34,84 44,98 C54,110 86,112 96,98 C102,88 92,76 80,82 C72,86 76,94 64,95 C56,95 56,82 70,74 C76,70 76,62 74,58 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.5"/>
        <path d="M56,62 Q64,66 72,62 M51,74 Q61,79 70,74 M47,87 Q59,93 69,89 M58,101 Q72,106 86,98" fill="none" stroke="${sec}" stroke-width="4" stroke-linecap="round"/>
        <path d="M44,64 C36,60 32,68 40,74 M84,64 C92,60 96,68 88,74" fill="${acc}" stroke="#181425" stroke-width="2"/>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.8; 0 0" dur="1.3s" repeatCount="indefinite"/>
      </g>
    </g>`;
  }

  // 4. SLEEK DRAGON BODY (ribbed belly scales + clawed paws!)
  if (arch === 'dragon') {
    return `<g class="rig-torso">
      <g class="limb-leg-l">
        <path d="M47,91 C44,101 46,109 53,110 L60,110 C61,102 60,94 58,91 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        <path d="M47,110 L45,113 M52,110 L51,113 M57,110 L58,113" stroke="#fef3c7" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="limb-leg-r">
        <path d="M70,91 C68,94 67,102 68,110 L75,110 C82,109 84,101 81,91 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        <path d="M70,110 L70,113 M75,110 L76,113 M80,110 L82,113" stroke="#fef3c7" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g id="part-body">
        <path d="M51,58 C44,70 43,92 50,99 L78,99 C85,92 84,70 77,58 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        ${
          isBack
            ? `<path d="M61,62 L64,57 L67,62 M61,74 L64,69 L67,74 M61,86 L64,81 L67,86" fill="${acc}" stroke="#181425" stroke-width="1.4"/>`
            : `<path d="M55,60 C52,72 53,88 57,96 L71,96 C75,88 76,72 73,60 Z" fill="${sec}" stroke="#181425" stroke-width="1.4"/>
               <line x1="55" y1="68" x2="73" y2="68" stroke="#181425" stroke-width="1.2" opacity="0.55"/>
               <line x1="54" y1="77" x2="74" y2="77" stroke="#181425" stroke-width="1.2" opacity="0.55"/>
               <line x1="55" y1="86" x2="73" y2="86" stroke="#181425" stroke-width="1.2" opacity="0.55"/>`
        }
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.6; 0 0" dur="1.15s" repeatCount="indefinite"/>
      </g>
      <g class="limb-arm-l"><path d="M50,64 C39,69 37,78 43,83" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/><circle cx="43" cy="83" r="3.4" fill="${sec}" stroke="#181425" stroke-width="1.8"/></g>
      <g class="limb-arm-r"><path d="M78,64 C89,69 91,78 85,83" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/><circle cx="85" cy="83" r="3.4" fill="${sec}" stroke="#181425" stroke-width="1.8"/></g>
    </g>`;
  }

  // 5. AERODYNAMIC FEATHERED AVIAN BODY (talons + feathered wings!)
  if (arch === 'bird') {
    return `<g class="rig-torso">
      <g class="limb-leg-l">
        <path d="M56,95 L54,108 M54,108 L48,111 M54,108 L54,112 M54,108 L60,111" stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round"/>
      </g>
      <g class="limb-leg-r">
        <path d="M72,95 L74,108 M74,108 L68,111 M74,108 L74,112 M74,108 L80,111" stroke="#f59e0b" stroke-width="2.6" stroke-linecap="round"/>
      </g>
      <g id="part-body">
        <path d="M50,58 C44,72 47,94 64,99 C81,94 84,72 78,58 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        ${isBack ? '' : `<path d="M54,62 C52,75 56,88 64,94 C72,88 76,75 74,62 Q64,68 54,62 Z" fill="${sec}"/>`}
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.8; 0 0" dur="1.1s" repeatCount="indefinite"/>
      </g>
    </g>`;
  }

  // 6. HUGGABLE ROUND BEAR / PRIMATE BODY (with visible toe-bean paws & belly patch!)
  if (arch === 'bear' || arch === 'primate') {
    const limbCol = markingStyle === 'panda' ? '#181425' : pri;
    return `<g class="rig-torso">
      <g class="limb-leg-l">
        <ellipse cx="52" cy="104" rx="9" ry="7" fill="${limbCol}" stroke="#181425" stroke-width="2.2"/>
        <ellipse cx="52" cy="105" rx="4.5" ry="3.2" fill="${sec}"/>
      </g>
      <g class="limb-leg-r">
        <ellipse cx="76" cy="104" rx="9" ry="7" fill="${limbCol}" stroke="#181425" stroke-width="2.2"/>
        <ellipse cx="76" cy="105" rx="4.5" ry="3.2" fill="${sec}"/>
      </g>
      <g id="part-body">
        <ellipse cx="64" cy="80" rx="23" ry="22" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.5"/>
        ${
          isBack
            ? `<path d="M50,70 Q64,78 78,70" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`
            : `<ellipse cx="64" cy="83" rx="14.5" ry="13.5" fill="${sec}" stroke="#181425" stroke-width="1.3"/>`
        }
        ${n.includes('myco') || n.includes('spore') ? '<path d="M40,65 C40,56 54,56 54,65 Z M74,65 C74,56 88,56 88,65 Z" fill="#f97316" stroke="#181425" stroke-width="1.8"/><circle cx="47" cy="61" r="1.8" fill="#fef08a"/><circle cx="81" cy="61" r="1.8" fill="#fef08a"/>' : ''}
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.6; 0 0" dur="1.3s" repeatCount="indefinite"/>
      </g>
      <g class="limb-arm-l">
        <path d="M43,68 C32,74 31,86 39,89" fill="none" stroke="${limbCol}" stroke-width="9" stroke-linecap="round"/>
        <circle cx="39" cy="89" r="4.5" fill="${sec}" stroke="#181425" stroke-width="1.8"/>
      </g>
      <g class="limb-arm-r">
        <path d="M85,68 C96,74 97,86 89,89" fill="none" stroke="${limbCol}" stroke-width="9" stroke-linecap="round"/>
        <circle cx="89" cy="89" r="4.5" fill="${sec}" stroke="#181425" stroke-width="1.8"/>
      </g>
    </g>`;
  }

  // 7. MARINE / SHARK STREAMLINED AQUATIC BODY (flippers & glistening belly!)
  if (arch === 'marine' || arch === 'shark') {
    return `<g class="rig-torso">
      <g class="limb-leg-l">
        <ellipse cx="52" cy="107" rx="8.5" ry="4.5" fill="${dark}" stroke="#181425" stroke-width="2"/>
      </g>
      <g class="limb-leg-r">
        <ellipse cx="76" cy="107" rx="8.5" ry="4.5" fill="${dark}" stroke="#181425" stroke-width="2"/>
      </g>
      <g id="part-body">
        <path d="M51,58 C43,72 42,96 50,104 L78,104 C86,96 85,72 77,58 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        ${isBack ? '' : `<path d="M54,60 C49,74 51,92 56,100 L72,100 C77,92 79,74 74,60 Z" fill="${sec}"/>`}
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.7; 0 0" dur="1.2s" repeatCount="indefinite"/>
      </g>
      <g class="limb-arm-l">
        <path d="M47,66 C34,74 32,86 42,88 C47,88 49,78 49,70 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      </g>
      <g class="limb-arm-r">
        <path d="M81,66 C94,74 96,86 86,88 C81,88 79,78 79,70 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      </g>
    </g>`;
  }

  // 8. INSECTOID BODY (Mantis scythe blades / Fluffy Moth collar / Striped Hornet abdomen!)
  if (arch === 'insect') {
    const isMantis = n.includes('mantis') || n.includes('scythe');
    return `<g class="rig-torso">
      <g class="limb-leg-l"><path d="M55,93 L49,110" stroke="#181425" stroke-width="4" stroke-linecap="round"/><path d="M55,93 L49,110" stroke="${pri}" stroke-width="2" stroke-linecap="round"/></g>
      <g class="limb-leg-r"><path d="M73,93 L79,110" stroke="#181425" stroke-width="4" stroke-linecap="round"/><path d="M73,93 L79,110" stroke="${pri}" stroke-width="2" stroke-linecap="round"/></g>
      <g id="part-body">
        <ellipse cx="64" cy="79" rx="16" ry="18" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        <path d="M50,74 Q64,79 78,74 M50,83 Q64,88 78,83" fill="none" stroke="${sec}" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M48,60 Q64,69 80,60 C78,56 50,56 48,60 Z" fill="${sec}" stroke="#181425" stroke-width="1.6"/>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.8; 0 0" dur="1.05s" repeatCount="indefinite"/>
      </g>
      ${
        isMantis
          ? `<g class="limb-arm-l"><path d="M49,66 L34,74 L24,58 C34,58 40,62 44,68 Z" fill="#ecfccb" stroke="#181425" stroke-width="2"/></g>
             <g class="limb-arm-r"><path d="M79,66 L94,74 L104,58 C94,58 88,62 84,68 Z" fill="#ecfccb" stroke="#181425" stroke-width="2"/></g>`
          : `<g class="limb-arm-l"><path d="M49,68 C39,73 39,82 45,84" fill="none" stroke="${pri}" stroke-width="5.5" stroke-linecap="round"/></g>
             <g class="limb-arm-r"><path d="M79,68 C89,73 89,82 83,84" fill="none" stroke="${pri}" stroke-width="5.5" stroke-linecap="round"/></g>`
      }
    </g>`;
  }

  // 9. PROTOGEN CYBER-ARMOR BODY (glowing chest plate + illuminated hip discs!)
  if (arch === 'protogen') {
    return `<g class="rig-torso">
      <g class="limb-leg-l">
        <path d="M50,92 L47,108 L59,108 L60,92 Z" fill="#1e293b" stroke="#181425" stroke-width="2.2"/>
        <ellipse cx="52" cy="109" rx="6.5" ry="3.6" fill="${acc}" stroke="#181425" stroke-width="1.8"/>
      </g>
      <g class="limb-leg-r">
        <path d="M68,92 L69,108 L81,108 L78,92 Z" fill="#1e293b" stroke="#181425" stroke-width="2.2"/>
        <ellipse cx="76" cy="109" rx="6.5" ry="3.6" fill="${acc}" stroke="#181425" stroke-width="1.8"/>
      </g>
      <g id="part-body">
        <path d="M48,59 C45,71 46,92 50,97 L78,97 C82,92 83,71 80,59 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        <path d="M52,63 L76,63 L72,84 L56,84 Z" fill="#0f172a" stroke="${acc}" stroke-width="2"/>
        <circle cx="64" cy="73" r="4.5" fill="${acc}"/>
        <circle cx="49" cy="88" r="4.2" fill="#0f172a" stroke="${acc}" stroke-width="1.6"/>
        <circle cx="79" cy="88" r="4.2" fill="#0f172a" stroke="${acc}" stroke-width="1.6"/>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.6; 0 0" dur="1.1s" repeatCount="indefinite"/>
      </g>
      <g class="limb-arm-l"><path d="M48,65 C38,71 37,82 43,85" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/><circle cx="43" cy="85" r="3.6" fill="#0f172a" stroke="${acc}" stroke-width="1.8"/></g>
      <g class="limb-arm-r"><path d="M80,65 C90,71 91,82 85,85" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/><circle cx="85" cy="85" r="3.6" fill="#0f172a" stroke="${acc}" stroke-width="1.8"/></g>
    </g>`;
  }

  // 10. SLEEK MAMMAL ANTHRO BODY (Fox / Wolf / Dog / Cat / BigCat / Rabbit / Mustelid / Ungulate)
  // Tapered athletic torso, fluffy chest ruff, expressive digitigrade paws with sock tips!
  const isFelineOrFox = arch === 'fox' || arch === 'cat' || arch === 'bigcat';
  const torsoW = isFelineOrFox ? 15 : 18;
  const sockCol = arch === 'fox' || arch === 'cat' ? dark : sec;
  return `<g class="rig-torso">
    <g class="limb-leg-l">
      <path d="M${64 - torsoW + 4},91 C${64 - torsoW + 1},100 ${64 - torsoW + 2},106 50,108 L59,108 C60,101 60,95 60,91 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      <ellipse cx="53" cy="109" rx="${arch === 'rabbit' ? 8 : 6.2}" ry="3.8" fill="${sockCol}" stroke="#181425" stroke-width="1.8"/>
    </g>
    <g class="limb-leg-r">
      <path d="M68,91 C68,95 68,101 69,108 L78,108 C${64 + torsoW - 2},106 ${64 + torsoW - 1},100 ${64 + torsoW - 4},91 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      <ellipse cx="75" cy="109" rx="${arch === 'rabbit' ? 8 : 6.2}" ry="3.8" fill="${sockCol}" stroke="#181425" stroke-width="1.8"/>
    </g>
    <g id="part-body">
      <path d="M${64 - torsoW + 2},59 C${64 - torsoW - 3},71 ${64 - torsoW - 1},90 ${64 - torsoW + 3},96 L${64 + torsoW - 3},96 C${64 + torsoW + 1},90 ${64 + torsoW + 3},71 ${64 + torsoW - 2},59 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
      ${
        isBack
          ? `<path d="M56,64 L64,90 L72,64" fill="none" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>`
          : `<path d="M52,58 C49,68 55,76 64,81 C73,76 79,68 76,58 L70,64 L64,59 L58,64 Z" fill="${sec}" stroke="#181425" stroke-width="1.5"/>
             ${
               markingStyle === 'spots'
                 ? `<circle cx="53" cy="84" r="2.2" fill="#181425" opacity="0.65"/><circle cx="75" cy="83" r="2.2" fill="#181425" opacity="0.65"/><circle cx="64" cy="90" r="2" fill="#181425" opacity="0.65"/>`
                 : markingStyle === 'stripes'
                 ? `<path d="M48,77 L56,79 M80,77 L72,79 M49,85 L57,86 M79,85 L71,86" stroke="#181425" stroke-width="2.1" stroke-linecap="round" opacity="0.65"/>`
                 : ''
             }`
      }
      <animateTransform attributeName="transform" type="translate" values="0 0; 0 -1.6; 0 0" dur="1.15s" repeatCount="indefinite"/>
    </g>
    <g class="limb-arm-l">
      <path d="M${64 - torsoW + 1},65 C${64 - torsoW - 10},71 ${64 - torsoW - 11},82 ${64 - torsoW - 4},85" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/>
      <circle cx="${64 - torsoW - 4}" cy="85" r="3.6" fill="${sockCol}" stroke="#181425" stroke-width="1.8"/>
    </g>
    <g class="limb-arm-r">
      <path d="M${64 + torsoW - 1},65 C${64 + torsoW + 10},71 ${64 + torsoW + 11},82 ${64 + torsoW + 4},85" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/>
      <circle cx="${64 + torsoW + 4}" cy="85" r="3.6" fill="${sockCol}" stroke="#181425" stroke-width="1.8"/>
    </g>
  </g>`;
}

/**
 * Anchored Tails & Wings (ZERO uncentered scale transforms — crisp gentle rotation around shoulder/hip pivots!).
 */
function renderTailAndWings(sp: SpeciesDef, stage: 1 | 2 | 3): string {
  const { visualArchetype: arch, primaryColor: pri, secondaryColor: sec, accentColor: acc, tailStyle } = sp.svgGenome;
  const dark = shadeHex(pri, 0.72);
  let wings = '';

  if (arch === 'dragon' || (sp.types.includes('Gale') && arch !== 'bird' && arch !== 'insect' && stage >= 2)) {
    // Sculpted clawed dragon bat-wings rotating cleanly around shoulder joints (48,68) & (80,68)!
    wings = `<g id="part-wings">
      <g>
        <path d="M48,68 C30,44 12,48 10,72 C19,70 26,76 32,84 C39,79 44,78 48,79 Z" fill="${acc}" stroke="#181425" stroke-width="2.2"/>
        <path d="M48,68 C32,54 20,58 10,72 M48,72 L24,74 M48,75 L32,84" fill="none" stroke="${dark}" stroke-width="1.6"/>
        <animateTransform attributeName="transform" type="rotate" values="0 48 68; -7 48 68; 3 48 68; 0 48 68" dur="1.6s" repeatCount="indefinite"/>
      </g>
      <g>
        <path d="M80,68 C98,44 116,48 118,72 C109,70 102,76 96,84 C89,79 84,78 80,79 Z" fill="${acc}" stroke="#181425" stroke-width="2.2"/>
        <path d="M80,68 C96,54 108,58 118,72 M80,72 L104,74 M80,75 L96,84" fill="none" stroke="${dark}" stroke-width="1.6"/>
        <animateTransform attributeName="transform" type="rotate" values="0 80 68; 7 80 68; -3 80 68; 0 80 68" dur="1.6s" repeatCount="indefinite"/>
      </g>
    </g>`;
  } else if (arch === 'bird') {
    wings = `<g id="part-wings">
      <g>
        <path d="M50,64 C28,54 14,66 18,86 C26,84 31,90 38,88 C43,84 48,80 50,78 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        <path d="M46,69 L24,75 M46,74 L28,83" stroke="${acc}" stroke-width="2.2" stroke-linecap="round"/>
        <animateTransform attributeName="transform" type="rotate" values="0 50 66; -9 50 66; 4 50 66; 0 50 66" dur="1.3s" repeatCount="indefinite"/>
      </g>
      <g>
        <path d="M78,64 C100,54 114,66 110,86 C102,84 97,90 90,88 C85,84 80,80 78,78 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
        <path d="M82,69 L104,75 M82,74 L100,83" stroke="${acc}" stroke-width="2.2" stroke-linecap="round"/>
        <animateTransform attributeName="transform" type="rotate" values="0 78 66; 9 78 66; -4 78 66; 0 78 66" dur="1.3s" repeatCount="indefinite"/>
      </g>
    </g>`;
  } else if (arch === 'insect') {
    // Gorgeous stained-glass moth/wasp wings!
    wings = `<g id="part-wings">
      <g>
        <path d="M50,66 C22,36 8,54 16,74 C12,86 26,96 46,84 Z" fill="${acc}" opacity="0.92" stroke="#181425" stroke-width="2.1"/>
        <circle cx="28" cy="63" r="6" fill="${sec}" stroke="#181425" stroke-width="1.4"/><circle cx="28" cy="63" r="2.6" fill="${pri}"/>
        <animateTransform attributeName="transform" type="rotate" values="0 50 68; -8 50 68; 4 50 68; 0 50 68" dur="0.9s" repeatCount="indefinite"/>
      </g>
      <g>
        <path d="M78,66 C106,36 120,54 112,74 C116,86 102,96 82,84 Z" fill="${acc}" opacity="0.92" stroke="#181425" stroke-width="2.1"/>
        <circle cx="100" cy="63" r="6" fill="${sec}" stroke="#181425" stroke-width="1.4"/><circle cx="100" cy="63" r="2.6" fill="${pri}"/>
        <animateTransform attributeName="transform" type="rotate" values="0 78 68; 8 78 68; -4 78 68; 0 78 68" dur="0.9s" repeatCount="indefinite"/>
      </g>
    </g>`;
  }

  let tailPath = '';
  const tailPivot = sp.bodyForm === 'Feral' ? '88 82' : '48 90';
  if (tailStyle === 'flame') {
    tailPath = `<path d="M46,90 C22,88 14,66 26,52 C32,60 36,54 40,66 C44,74 46,82 48,90 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      <path d="M22,64 C16,52 24,42 30,50 C34,44 38,54 32,64 Z" fill="#f97316" stroke="#dc2626" stroke-width="1.6"/>
      <path d="M25,60 C23,54 27,49 30,54 C31,58 28,62 25,60 Z" fill="#fef08a"/>`;
  } else if (tailStyle === 'twin') {
    tailPath = `
      <path d="M48,90 C20,86 16,60 28,48 C38,58 40,74 48,86 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      <path d="M26,54 C24,48 31,46 34,53 Z" fill="${sec}"/>
      <path d="M80,90 C108,86 112,60 100,48 C90,58 88,74 80,86 Z" fill="${acc}" stroke="#181425" stroke-width="2.2"/>
      <path d="M102,54 C104,48 97,46 94,53 Z" fill="${sec}"/>`;
  } else if (tailStyle === 'fin' || arch === 'shark' || arch === 'marine') {
    tailPath = `<path d="M48,92 C28,94 18,82 22,68 C14,62 18,52 28,60 C34,52 40,58 34,70 C36,78 42,84 50,86 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>`;
  } else if (tailStyle === 'whip' || arch === 'cat' || arch === 'bigcat') {
    tailPath = `<path d="M48,92 C26,96 18,74 28,64 C34,58 38,66 32,72" fill="none" stroke="#181425" stroke-width="8" stroke-linecap="round"/>
      <path d="M48,92 C26,96 18,74 28,64 C34,58 38,66 32,72" fill="none" stroke="${pri}" stroke-width="4.5" stroke-linecap="round"/>`;
  } else if (tailStyle === 'stub' || arch === 'rabbit' || arch === 'bear') {
    tailPath = `<circle cx="44" cy="92" r="8.5" fill="${sec}" stroke="#181425" stroke-width="2.2"/>`;
  } else if (tailStyle === 'spiked' || arch === 'dragon') {
    tailPath = `<path d="M48,92 C24,96 16,78 24,62 C30,72 36,80 50,84 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
      <polygon points="20,68 15,62 24,64" fill="${acc}" stroke="#181425" stroke-width="1.3"/>
      <polygon points="23,80 17,79 25,74" fill="${acc}" stroke="#181425" stroke-width="1.3"/>`;
  } else {
    // Giant plush fox/wolf brush tail!
    tailPath = `<path d="M48,92 C18,92 12,62 28,50 C38,56 38,74 50,84 Z" fill="${pri}" stroke="#181425" stroke-width="2.3"/>
      <path d="M21,62 C22,52 29,48 35,55 C32,60 27,63 21,62 Z" fill="${sec}"/>`;
  }

  const feralShift = sp.bodyForm === 'Feral' ? 'transform="translate(46 -4) scale(-1 1) translate(-46 4)"' : '';
  return `${wings}<g ${feralShift}><g id="part-tail">${tailPath}<animateTransform attributeName="transform" type="rotate" values="-6 ${tailPivot}; 7 ${tailPivot}; -6 ${tailPivot}" dur="1.25s" repeatCount="indefinite"/></g></g>`;
}

/**
 * Clean, proportional side-profile view for left/right camera angles.
 */
function renderSideProfileView(sp: SpeciesDef, stage: 1 | 2 | 3, facingRight: boolean): string {
  const { visualArchetype: arch, primaryColor: pri, secondaryColor: sec, accentColor: acc, eyeColor } = sp.svgGenome;
  const dark = shadeHex(pri, 0.76);
  const flip = facingRight ? 'transform="translate(128 0) scale(-1 1)"' : '';

  const snout =
    arch === 'protogen'
      ? `<path d="M29,46 C31,34 46,32 60,34 L63,53 C49,56 31,56 29,46 Z" fill="#090d16" stroke="#38bdf8" stroke-width="2.1"/>
         <circle cx="63" cy="45" r="5.5" fill="#1e293b" stroke="#181425" stroke-width="1.8"/><circle cx="63" cy="45" r="2.8" fill="${acc}"/>
         <path d="M36,49 Q45,53 52,49" fill="none" stroke="${eyeColor === '#0f172a' ? '#22d3ee' : eyeColor}" stroke-width="2"/>`
      : arch === 'bird'
      ? `<path d="M44,42 Q28,44 31,53 Q40,55 48,49 Z" fill="#fbbf24" stroke="#181425" stroke-width="2.1"/>`
      : `<path d="M47,42 L31,46 C29,50 32,54 39,54 L53,54 Z" fill="${sec}" stroke="#181425" stroke-width="2.1"/>
         <circle cx="32" cy="47" r="2.9" fill="#181425"/>`;

  return `<g ${flip}>
    <g class="skin-layer">
      <g id="part-tail">
        <path d="M76,88 C100,86 108,62 96,52 C88,60 88,74 73,82 Z" fill="${pri}" stroke="#181425" stroke-width="2.3"/>
        <path d="M96,52 C102,57 101,64 94,65 Z" fill="${sec}"/>
        <animateTransform attributeName="transform" type="rotate" values="-6 75 86; 8 75 86; -6 75 86" dur="1.2s" repeatCount="indefinite"/>
      </g>
      <g class="limb-leg-r"><rect x="65" y="92" width="10" height="18" rx="4.5" fill="${dark}" stroke="#181425" stroke-width="2.1"/></g>
      <g class="limb-leg-l"><rect x="54" y="92" width="10" height="18" rx="4.5" fill="${pri}" stroke="#181425" stroke-width="2.1"/></g>
      <g class="rig-torso">
        <path d="M51,61 C47,74 49,92 54,97 L75,97 C80,91 81,74 76,61 Z" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
        <path d="M51,65 C49,75 51,86 56,92 L61,92 C58,82 58,70 60,65 Z" fill="${sec}"/>
        <g class="limb-arm-l"><path d="M59,68 C49,74 46,83 52,86" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/></g>
        <g id="part-head">
          <g id="part-ears">
            <path d="M58,31 L65,11 L76,27 Z" fill="${pri}" stroke="#181425" stroke-width="2.2"/>
            <animateTransform attributeName="transform" type="rotate" values="0 65 29; -4 65 29; 3 65 29; 0 65 29" dur="2.2s" repeatCount="indefinite"/>
          </g>
          <ellipse cx="62" cy="43" rx="18" ry="16.5" fill="url(#fur-main-${sp.id})" stroke="#181425" stroke-width="2.4"/>
          ${snout}
          ${renderExpressiveEyes(arch, stage, eyeColor, acc, 49, 49, 40, true)}
        </g>
      </g>
    </g>
    ${renderWireframeSkeleton(sp.bodyForm, facingRight ? 'right' : 'left')}
  </g>`;
}

export function generateSpeciesQwenSvg(sp: SpeciesDef): string {
  const { primaryColor, bodyForm } = sp.svgGenome;
  const furHi = liftHex(primaryColor, 0.22);
  const furLo = shadeHex(primaryColor, 0.84);
  const stage = getEvoStage(sp);
  const cry = sp.crySpec;
  const shortType =
    sp.furryType === 'Fandom_Created'
      ? 'PROTOGEN'
      : sp.furryType === 'Invertebrate'
      ? 'INSECT'
      : sp.furryType === 'Mythological'
      ? 'MYTHIC'
      : sp.furryType.toUpperCase();

  const buildFrontOrBack = (isBack: boolean) => {
    const heads =
      bodyForm === 'Multi'
        ? `${renderHeadFrontOrBack(sp, stage, isBack, -14, 12, 0.72)}${renderHeadFrontOrBack(sp, stage, isBack, 32, 12, 0.72)}${renderHeadFrontOrBack(sp, stage, isBack, 8, 2, 0.82)}`
        : bodyForm === 'Feral'
        ? renderHeadFrontOrBack(sp, stage, isBack, -14, 14, 0.92)
        : bodyForm === 'Taur'
        ? renderHeadFrontOrBack(sp, stage, isBack, -4, 3, 0.92)
        : renderHeadFrontOrBack(sp, stage, isBack, 0, 4, stage === 1 ? 0.96 : 0.94);

    return `<g class="skin-layer">
      ${
        isBack
          ? `${renderArchetypeBody(sp, stage, true)}${heads}${renderTailAndWings(sp, stage)}`
          : `${renderTailAndWings(sp, stage)}${renderArchetypeBody(sp, stage, false)}${heads}${renderElementalBadgeAndFlair(sp, stage)}`
      }
    </g>
    ${renderWireframeSkeleton(bodyForm, isBack ? 'back' : 'front')}`;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-species-id="${sp.id}" data-furry-type="${sp.furryType}" data-body-form="${bodyForm}" data-evo-stage="${stage}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs>
    <linearGradient id="fur-main-${sp.id}" x1="0" y1="0" x2="0.2" y2="1">
      <stop offset="0%" stop-color="${furHi}"/>
      <stop offset="55%" stop-color="${primaryColor}"/>
      <stop offset="100%" stop-color="${furLo}"/>
    </linearGradient>
    <style>${SHARED_ARTICULATED_STYLES}</style>
  </defs>
  <g id="rig-root" class="rig-root">
    <ellipse id="part-shadow" cx="64" cy="113" rx="31" ry="6" fill="#020617" opacity="0.32"/>
    <g class="angle-view angle-front">${buildFrontOrBack(false)}</g>
    <g class="angle-view angle-back">${buildFrontOrBack(true)}</g>
    <g class="angle-view angle-left">${renderSideProfileView(sp, stage, false)}</g>
    <g class="angle-view angle-right">${renderSideProfileView(sp, stage, true)}</g>
    <g id="layer-callout" class="layer-wireframe">
      <text x="64" y="124" text-anchor="middle" font-family="monospace" font-weight="900" font-size="7" fill="#fde047" stroke="#020617" stroke-width="2" paint-order="stroke">${sp.name.toUpperCase()} • ${shortType}</text>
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

/**
 * Generates an articulated 4-Angle + Wireframe SVG sprite for Overworld Player, NPCs & Trainers!
 */
export function generateActorQwenSvg(
  actorId: string,
  hatColor: string,
  jacketColor: string,
  furColor: string
): string {
  const mkView = (dir: 'front' | 'back' | 'left' | 'right') => {
    const isSide = dir === 'left' || dir === 'right';
    const flip = dir === 'right' ? 'transform="translate(128 0) scale(-1 1)"' : '';
    if (isSide) {
      return `<g class="angle-view angle-${dir}" ${flip}>
      <g class="skin-layer">
        <g id="part-tail"><path d="M74,88 C98,84 106,66 94,58 C86,66 83,76 72,84 Z" fill="${furColor}" stroke="#181425" stroke-width="2.3"/><animateTransform attributeName="transform" type="rotate" values="-6 74 86; 8 74 86; -6 74 86" dur="1.1s" repeatCount="indefinite"/></g>
        <g class="limb-leg-r"><rect x="64" y="92" width="10" height="18" rx="4.5" fill="#334155" stroke="#181425" stroke-width="2.2"/></g>
        <g class="limb-leg-l"><rect x="54" y="92" width="10" height="18" rx="4.5" fill="#1e293b" stroke="#181425" stroke-width="2.2"/></g>
        <g class="rig-torso">
          <rect x="50" y="60" width="28" height="36" rx="8" fill="${jacketColor}" stroke="#181425" stroke-width="2.4"/>
          <rect x="50" y="63" width="6" height="30" rx="3" fill="#f8fafc" opacity="0.88"/>
          <g class="limb-arm-l"><rect x="57" y="65" width="10" height="22" rx="4.5" fill="${jacketColor}" stroke="#181425" stroke-width="2.1"/></g>
          <g id="part-head">
            <g id="part-ears"><polygon points="62,31 69,12 78,27" fill="${furColor}" stroke="#181425" stroke-width="2.2"/></g>
            <ellipse cx="62" cy="43" rx="18" ry="17" fill="${furColor}" stroke="#181425" stroke-width="2.4"/>
            <path d="M46,42 L32,46 C31,50 35,53 41,53 L52,52 Z" fill="#fef3c7" stroke="#181425" stroke-width="2"/>
            <circle cx="33" cy="46.5" r="2.6" fill="#181425"/>
            <path d="M44,33 C48,20 78,20 82,33 Z" fill="${hatColor}" stroke="#181425" stroke-width="2.2"/>
            <rect x="35" y="29" width="17" height="4.5" rx="2" fill="${hatColor}" stroke="#181425" stroke-width="1.8"/>
            <circle cx="50" cy="41" r="3.2" fill="#181425"/><circle cx="49" cy="40" r="1.1" fill="#fff"/>
          </g>
        </g>
      </g>
      ${renderWireframeSkeleton('Anthro', dir)}
    </g>`;
    }
    const eyes =
      dir === 'back'
        ? ''
        : '<circle cx="55" cy="43" r="3.2" fill="#181425"/><circle cx="73" cy="43" r="3.2" fill="#181425"/><circle cx="54" cy="42" r="1.1" fill="#fff"/><circle cx="72" cy="42" r="1.1" fill="#fff"/>';
    return `<g class="angle-view angle-${dir}">
      <g class="skin-layer">
        ${dir === 'front' ? `<g id="part-tail"><path d="M74,88 C94,86 100,68 90,62 C82,68 80,78 72,84 Z" fill="${furColor}" stroke="#181425" stroke-width="2.3"/><animateTransform attributeName="transform" type="rotate" values="-6 74 86; 8 74 86; -6 74 86" dur="1.1s" repeatCount="indefinite"/></g>` : ''}
        <g class="limb-leg-l"><rect x="49" y="92" width="11" height="18" rx="4.5" fill="#1e293b" stroke="#181425" stroke-width="2.2"/></g>
        <g class="limb-leg-r"><rect x="68" y="92" width="11" height="18" rx="4.5" fill="#334155" stroke="#181425" stroke-width="2.2"/></g>
        <g class="rig-torso">
          <rect x="44" y="60" width="40" height="36" rx="9" fill="${jacketColor}" stroke="#181425" stroke-width="2.4"/>
          ${dir === 'back' ? '<rect x="53" y="68" width="22" height="16" rx="4" fill="#181425" opacity="0.3"/>' : '<rect x="58" y="62" width="12" height="32" fill="#f8fafc" opacity="0.9"/>'}
          <g class="limb-arm-l"><rect x="34" y="64" width="10" height="22" rx="4.5" fill="${jacketColor}" stroke="#181425" stroke-width="2.1"/></g>
          <g class="limb-arm-r"><rect x="84" y="64" width="10" height="22" rx="4.5" fill="${jacketColor}" stroke="#181425" stroke-width="2.1"/></g>
          <g id="part-head">
            <g id="part-ears">
              <polygon points="46,31 38,13 56,25" fill="${furColor}" stroke="#181425" stroke-width="2.2"/>
              <polygon points="82,31 90,13 72,25" fill="${furColor}" stroke="#181425" stroke-width="2.2"/>
            </g>
            <ellipse cx="64" cy="43" rx="19" ry="17.5" fill="${furColor}" stroke="#181425" stroke-width="2.4"/>
            <path d="M43,33 C47,20 81,20 85,33 Z" fill="${hatColor}" stroke="#181425" stroke-width="2.2"/>
            ${eyes}
          </g>
        </g>
        ${dir === 'back' ? `<g id="part-tail"><path d="M64,88 C84,90 94,74 86,66 C76,72 72,80 62,86 Z" fill="${furColor}" stroke="#181425" stroke-width="2.3"/><animateTransform attributeName="transform" type="rotate" values="-6 64 86; 8 64 86; -6 64 86" dur="1.1s" repeatCount="indefinite"/></g>` : ''}
      </g>
      ${renderWireframeSkeleton('Anthro', dir)}
    </g>`;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-actor-id="${actorId}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs><style>${SHARED_ARTICULATED_STYLES}</style></defs>
  <g class="rig-root">
    <ellipse cx="64" cy="113" rx="26" ry="5.5" fill="#020617" opacity="0.4"/>
    ${mkView('front')}
    ${mkView('back')}
    ${mkView('left')}
    ${mkView('right')}
  </g>
</svg>`;
}

/**
 * Generates crisp pure SVG artwork for all 140 Items:
 * - ZERO Pokéballs! All CAPTURE items are iconic Buckled Bond Collars with charm tags!
 * - Evolution Catalysts are radiant faceted crystals!
 */
export function generateItemQwenSvg(item: ItemDef): string {
  let glyph = '';
  if (item.category === 'CAPTURE') {
    // Stylish Buckled Furry Bond Collar (curved strap + inner rim + metal clasp + dangling charm tag!)
    const strap =
      item.id === 'master_pod'
        ? '#9333ea'
        : item.id === 'ultra_pod'
        ? '#1e293b'
        : item.id === 'great_pod'
        ? '#0284c7'
        : item.id === 'safari_pod'
        ? '#b45309'
        : item.id === 'primal_net'
        ? '#0d9488'
        : '#e11d48';
    const trim =
      item.id === 'master_pod'
        ? '#fde047'
        : item.id === 'ultra_pod'
        ? '#38bdf8'
        : item.id === 'great_pod'
        ? '#e0f2fe'
        : '#fbbf24';
    const charm =
      item.id === 'master_pod'
        ? `<polygon points="24,49 27,41 32,45 37,41 40,49 38,56 26,56" fill="#fde047" stroke="#0f172a" stroke-width="2.2"/>`
        : item.id === 'great_pod'
        ? `<polygon points="32,39 34.5,45.5 41,46 36,50.5 37.5,57 32,53.5 26.5,57 28,50.5 23,46 29.5,45.5" fill="#fde047" stroke="#0f172a" stroke-width="2"/>`
        : `<circle cx="32" cy="49" r="7.5" fill="${trim}" stroke="#0f172a" stroke-width="2.2"/>
           <circle cx="32" cy="50.5" r="2.6" fill="#0f172a"/>
           <circle cx="29" cy="46.8" r="1.2" fill="#0f172a"/><circle cx="32" cy="45.8" r="1.2" fill="#0f172a"/><circle cx="35" cy="46.8" r="1.2" fill="#0f172a"/>`;
    glyph = `
      <!-- Back inner leather curve -->
      <path d="M12,26 C14,13 50,13 52,26 C52,32 45,35 32,35 C19,35 12,32 12,26 Z" fill="${shadeHex(strap, 0.55)}" stroke="#0f172a" stroke-width="2.6"/>
      <!-- Front padded collar band -->
      <path d="M10,27 C10,39 20,44 32,44 C44,44 54,39 54,27 C54,22 50,20 48,24 C46,31 40,34 32,34 C24,34 18,31 16,24 C14,20 10,22 10,27 Z" fill="${strap}" stroke="#0f172a" stroke-width="2.6"/>
      <!-- Stitch / LED trim highlight -->
      <path d="M15,31 C20,37 44,37 49,31" fill="none" stroke="${trim}" stroke-width="2" stroke-dasharray="4 3"/>
      <!-- Metallic Side Buckle Clasp -->
      <rect x="44" y="25" width="9" height="10" rx="2" fill="#e2e8f0" stroke="#0f172a" stroke-width="2"/>
      <line x1="48.5" y1="26" x2="48.5" y2="34" stroke="#0f172a" stroke-width="2"/>
      <!-- D-ring & Dangling Paw/Star/Crown Tag -->
      <circle cx="32" cy="41" r="3" fill="none" stroke="#e2e8f0" stroke-width="2"/>
      ${charm}`;
  } else if (item.evolutionStone) {
    const col =
      item.id === 'ember_shard'
        ? '#f97316'
        : item.id === 'tide_shard'
        ? '#0ea5e9'
        : item.id === 'volt_shard'
        ? '#facc15'
        : item.id === 'flora_shard'
        ? '#22c55e'
        : '#a855f7';
    glyph = `
      <polygon points="32,6 52,24 44,56 20,56 12,24" fill="${col}" stroke="#0f172a" stroke-width="2.8"/>
      <polygon points="32,12 44,26 32,50 20,26" fill="${liftHex(col, 0.45)}"/>
      <polygon points="32,6 38,24 32,34 26,24" fill="#ffffff" opacity="0.72">
        <animate attributeName="opacity" values="0.45;0.95;0.45" dur="1.8s" repeatCount="indefinite"/>
      </polygon>`;
  } else if (item.rareLevelUp) {
    glyph = `
      <path d="M16,32 L8,22 L12,42 Z M48,32 L56,22 L52,42 Z" fill="#f43f5e" stroke="#0f172a" stroke-width="2.4"/>
      <ellipse cx="32" cy="32" rx="16" ry="13" fill="#fde047" stroke="#0f172a" stroke-width="2.8"/>
      <polygon points="32,23 34.5,29 41,29.5 36,33.5 37.5,40 32,36.5 26.5,40 28,33.5 23,29.5 29.5,29" fill="#f97316"/>`;
  } else if (item.id === 'mission_burrito') {
    glyph = `<rect x="10" y="20" width="44" height="24" rx="10" fill="#cbd5e1" stroke="#0f172a" stroke-width="3"/>
      <path d="M18,20 L26,44 M34,20 L42,44" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="14" cy="32" r="6" fill="#f59e0b" stroke="#0f172a" stroke-width="2"/>
      <circle cx="13" cy="30" r="2.5" fill="#16a34a"/>`;
  } else if (item.id === 'boba_elixir') {
    glyph = `<polygon points="18,18 46,18 42,56 22,56" fill="#22c55e" stroke="#0f172a" stroke-width="3"/>
      <rect x="29" y="4" width="6" height="20" fill="#f43f5e" stroke="#0f172a" stroke-width="2"/>
      <circle cx="27" cy="48" r="3" fill="#0f172a"/><circle cx="35" cy="50" r="3" fill="#0f172a"/><circle cx="31" cy="43" r="3" fill="#0f172a"/>`;
  } else if (item.category === 'TM' || item.category === 'HM') {
    const col = item.category === 'HM' ? '#06b6d4' : '#a855f7';
    glyph = `<circle cx="32" cy="32" r="24" fill="${col}" stroke="#0f172a" stroke-width="3.5"/>
      <circle cx="32" cy="32" r="15" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="6 4">
        <animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="6s" repeatCount="indefinite"/>
      </circle>
      <circle cx="32" cy="32" r="7" fill="#0f172a" stroke="#e2e8f0" stroke-width="2"/>`;
  } else if (item.category === 'KEY') {
    glyph = `<polygon points="32,6 56,22 48,54 16,54 8,22" fill="#f59e0b" stroke="#0f172a" stroke-width="3"/>
      <circle cx="32" cy="32" r="11" fill="#38bdf8" stroke="#0f172a" stroke-width="2.5"/>`;
  } else if (item.category === 'RELIC') {
    glyph = `<polygon points="32,6 54,32 32,58 10,32" fill="#f43f5e" stroke="#0f172a" stroke-width="3"/>
      <polygon points="32,14 44,32 32,50 20,32" fill="#fde047"/>`;
  } else {
    glyph = `<rect x="24" y="8" width="16" height="10" rx="2" fill="#38bdf8" stroke="#0f172a" stroke-width="2.6"/>
      <path d="M18,22 L46,22 L50,52 C50,56 46,58 32,58 C18,58 14,56 14,52 Z" fill="#10b981" stroke="#0f172a" stroke-width="3"/>
      <rect x="22" y="34" width="20" height="8" rx="3" fill="#fef08a"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" data-qwen-svg="1.0" data-item-id="${item.id}">
  <rect width="64" height="64" rx="10" fill="#181425" stroke="#475569" stroke-width="2"/>
  ${glyph}
</svg>`;
}

/**
 * Generates animated 8-Bit Qwen-SVG Landmark / Gym / Dungeon Scenes for all 46 SF Bay Area Zones!
 */
export function generateLocationQwenSvg(zone: ZoneDef): string {
  const skyTop =
    zone.biome === 'CAVE' ? '#1c1917' : zone.biome === 'TECH' ? '#1e1b4b' : zone.biome === 'COLISEUM' ? '#4c0519' : '#0c4a6e';
  const skyBot =
    zone.biome === 'CAVE' ? '#44403c' : zone.biome === 'TECH' ? '#312e81' : zone.biome === 'COLISEUM' ? '#9f1239' : '#0284c7';

  let landmark = '';
  if (zone.id.includes('route_16') || zone.id.includes('route_04') || zone.biome === 'BRIDGE') {
    landmark = `<rect x="44" y="14" width="8" height="44" fill="#ea580c" stroke="#0f172a" stroke-width="2"/>
      <rect x="148" y="14" width="8" height="44" fill="#ea580c" stroke="#0f172a" stroke-width="2"/>
      <path d="M0,48 Q48,18 98,46 Q152,18 200,48" fill="none" stroke="#fb923c" stroke-width="2.5"/>
      <rect x="0" y="46" width="200" height="6" fill="#c2410c"/>`;
  } else if (zone.id.includes('salesforce') || zone.id.includes('coit') || zone.kind === 'MAJOR_CITY') {
    landmark = `<rect x="20" y="28" width="22" height="32" fill="#334155" stroke="#0f172a" stroke-width="2"/>
      <path d="M84,60 L90,10 C96,6 104,6 110,10 L116,60 Z" fill="#38bdf8" stroke="#0f172a" stroke-width="2"/>
      <rect x="140" y="22" width="32" height="38" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
      <polygon points="140,22 156,10 172,22" fill="#f59e0b"/>
      <circle cx="100" cy="14" r="3" fill="#f43f5e"><animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite"/></circle>`;
  } else if (zone.kind === 'ENDGAME_HUB') {
    landmark = `<polygon points="10,64 100,14 190,64" fill="#1e1b4b" stroke="#f43f5e" stroke-width="2"/>
      <ellipse cx="100" cy="18" rx="46" ry="8" fill="none" stroke="#fde047" stroke-width="3">
        <animate attributeName="rx" values="42;50;42" dur="2s" repeatCount="indefinite"/>
      </ellipse>`;
  } else if (zone.kind === 'DUNGEON') {
    landmark = `<path d="M40,64 C44,18 156,18 160,64 Z" fill="#090d16" stroke="#a855f7" stroke-width="3"/>
      <circle cx="100" cy="40" r="10" fill="#a855f7" opacity="0.7"><animate attributeName="r" values="8;13;8" dur="1.8s" repeatCount="indefinite"/></circle>`;
  } else {
    landmark = `<polygon points="10,60 46,24 82,60" fill="#166534"/><polygon points="120,60 158,20 194,60" fill="#15803d"/>
      <rect x="0" y="54" width="200" height="10" fill="#0369a1"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 64" preserveAspectRatio="xMidYMid slice" data-qwen-svg="1.0" data-zone-id="${zone.id}">
  <defs>
    <linearGradient id="sky-${zone.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${skyTop}"/>
      <stop offset="100%" stop-color="${skyBot}"/>
    </linearGradient>
  </defs>
  <rect width="200" height="64" fill="url(#sky-${zone.id})"/>
  <rect x="-40" y="10" width="70" height="7" rx="3" fill="#e2e8f0" opacity="0.24">
    <animate attributeName="x" values="-40;210" dur="12s" repeatCount="indefinite"/>
  </rect>
  ${landmark}
  <text x="10" y="58" font-family="monospace" font-weight="900" font-size="8" fill="#fde047" stroke="#020617" stroke-width="2" paint-order="stroke">${zone.name.toUpperCase()}</text>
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
  <defs>
    <linearGradient id="overmind-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1e1b4b"/><stop offset="100%" stop-color="#4c0519"/>
    </linearGradient>
    <style>${SHARED_ARTICULATED_STYLES}</style>
  </defs>
  <g class="rig-root">
    <rect width="128" height="128" rx="14" fill="url(#overmind-bg)" stroke="#f43f5e" stroke-width="4"/>
    <g class="skin-layer">
      <g id="part-ears">
        <path d="M32,48 L16,12 L52,32 Z" fill="#f43f5e" stroke="#fde047" stroke-width="2.4"/>
        <path d="M96,48 L112,12 L76,32 Z" fill="#f43f5e" stroke="#fde047" stroke-width="2.4"/>
        <animateTransform attributeName="transform" type="rotate" values="-4 64 42; 4 64 42; -4 64 42" dur="1.1s" repeatCount="indefinite"/>
      </g>
      <g id="part-head">
        <path d="M26,64 C26,34 46,24 64,24 C82,24 102,34 102,64 C102,90 82,102 64,102 C46,102 26,90 26,64 Z" fill="#090d16" stroke="#38bdf8" stroke-width="3"/>
        <g id="part-eyes">
          <ellipse cx="64" cy="58" rx="22" ry="16" fill="#f43f5e"/>
          <rect x="61" y="44" width="6" height="28" fill="#fde047">
            <animate attributeName="width" values="6;14;4;6" dur="1.8s" repeatCount="indefinite"/>
          </rect>
        </g>
        <g id="part-mouth">
          <path d="M44,82 L54,88 L64,82 L74,88 L84,82" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round"/>
        </g>
      </g>
    </g>
    <g class="layer-wireframe" stroke="#22d3ee" stroke-width="1.6" fill="none">
      <polygon points="64,18 104,58 64,104 24,58"/>
      <line x1="20" y1="14" x2="64" y2="58"/><line x1="108" y1="14" x2="64" y2="58"/>
      <circle cx="64" cy="58" r="26" stroke-dasharray="4 3"/>
      <g fill="#fde047" stroke="#020617" stroke-width="1">
        <circle cx="64" cy="18" r="3"/><circle cx="104" cy="58" r="3"/><circle cx="64" cy="104" r="3"/><circle cx="24" cy="58" r="3"/><circle cx="64" cy="58" r="4"/>
      </g>
    </g>
    <text x="64" y="120" text-anchor="middle" font-family="monospace" font-weight="900" font-size="8.5" fill="#fde047">PRIMAL SYSTEM AI</text>
  </g>
</svg>`;
  }

  const sampleSp = SPECIES_DB[(idx * 7 + 3) % SPECIES_DB.length];
  const customSp: SpeciesDef = {
    ...sampleSp,
    id: 900 + idx,
    svgGenome: { ...sampleSp.svgGenome, primaryColor: primary, secondaryColor: '#fff7ed', accentColor: accent },
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-portrait-id="${id}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs>
    <linearGradient id="fur-main-${customSp.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${liftHex(primary, 0.2)}"/><stop offset="100%" stop-color="${primary}"/>
    </linearGradient>
    <style>${SHARED_ARTICULATED_STYLES}</style>
  </defs>
  <g class="rig-root">
    <rect width="128" height="128" rx="14" fill="#181425" stroke="${accent}" stroke-width="4"/>
    <g class="skin-layer">
      <path d="M24,124 C26,90 42,80 64,80 C86,80 102,90 104,124 Z" fill="#1e293b" stroke="#0f172a" stroke-width="3"/>
      <path d="M48,80 L64,102 L80,80 Z" fill="${accent}" opacity="0.85"/>
      ${renderHeadFrontOrBack(customSp, 2, false, -6, 12, 1.12)}
    </g>
    ${renderWireframeSkeleton('Anthro', 'front')}
    <text x="64" y="121" text-anchor="middle" font-family="monospace" font-weight="900" font-size="8" fill="${accent}" stroke="#020617" stroke-width="2" paint-order="stroke">${label.slice(0, 18).toUpperCase()}</text>
  </g>
</svg>`;
}

function buildAllPureSvgAssets() {
  const root = process.cwd();
  const dirs = {
    furries: path.resolve(root, 'public/assets/svg/furries'),
    actors: path.resolve(root, 'public/assets/svg/actors'),
    items: path.resolve(root, 'public/assets/svg/items'),
    locations: path.resolve(root, 'public/assets/svg/locations'),
    portraits: path.resolve(root, 'public/assets/svg/portraits'),
  };
  Object.values(dirs).forEach((d) => fs.mkdirSync(d, { recursive: true }));

  // 1. 151 Articulated 4-Angle + Wireframe Furry SVGs
  for (const sp of SPECIES_DB) {
    fs.writeFileSync(path.join(dirs.furries, `${sp.slug}.svg`), generateSpeciesQwenSvg(sp), 'utf8');
  }

  // 2. 29 Articulated 4-Angle Overworld Actor SVGs (Player + 28 NPC/Trainer archetypes)
  const actorColors: Array<[string, string, string]> = [
    ['#ef4444', '#2563eb', '#f97316'], ['#ec4899', '#7c3aed', '#fbbf24'],
    ['#f59e0b', '#059669', '#94a3b8'], ['#06b6d4', '#be123c', '#fde68a'],
    ['#f472b6', '#f8fafc', '#f9a8d4'], ['#38bdf8', '#0284c7', '#fb923c'],
    ['#cbd5e1', '#f8fafc', '#9ca3af'], ['#e2e8f0', '#64748b', '#38bdf8'],
    ['#22c55e', '#15803d', '#f59e0b'], ['#84cc16', '#4d7c0f', '#a3e635'],
  ];
  fs.writeFileSync(
    path.join(dirs.actors, 'player.svg'),
    generateActorQwenSvg('player', '#ea580c', '#0284c7', '#f59e0b'),
    'utf8'
  );
  OVERWORLD_SPRITE_SHEETS.forEach((sheetId, i) => {
    const [hat, coat, fur] = actorColors[i % actorColors.length];
    fs.writeFileSync(
      path.join(dirs.actors, `${sheetId}.svg`),
      generateActorQwenSvg(sheetId, hat, coat, fur),
      'utf8'
    );
  });

  // 3. 140 Unique Item SVGs (Bond Collars + Catalysts + Bay Snacks + TMs/HMs)
  for (const item of ITEMS_DB) {
    fs.writeFileSync(path.join(dirs.items, `${item.id}.svg`), generateItemQwenSvg(item), 'utf8');
  }

  // 4. 46 SF Bay Area Location / Hub / Dungeon / Gym SVGs
  for (const zone of SF_ZONES_DB) {
    fs.writeFileSync(path.join(dirs.locations, `${zone.id}.svg`), generateLocationQwenSvg(zone), 'utf8');
  }

  // 5. 40 Animated Portraits
  const colors = ['#ea580c', '#0284c7', '#64748b', '#16a34a', '#9333ea', '#f59e0b', '#dc2626', '#38bdf8'];
  fs.writeFileSync(
    path.join(dirs.portraits, 'primal_overmind.svg'),
    generatePortraitQwenSvg('primal_overmind', 'PRIMAL SYSTEM AI', '#f43f5e', '#fde047', true, 0),
    'utf8'
  );
  let portraitCount = 1;
  BOSS_TRAINERS.forEach((b, i) => {
    const pid = b.portraitSvgId ?? b.id;
    fs.writeFileSync(path.join(dirs.portraits, `${pid}.svg`), generatePortraitQwenSvg(pid, b.name, colors[i % colors.length], '#fde047', false, i + 1), 'utf8');
    portraitCount++;
  });
  UNIQUE_NPCS.forEach((n, i) => {
    const pid = n.portraitSvgId ?? n.id;
    if (pid === 'primal_overmind') return;
    fs.writeFileSync(path.join(dirs.portraits, `${pid}.svg`), generatePortraitQwenSvg(pid, n.name, colors[(i + 3) % colors.length], '#38bdf8', false, i + 20), 'utf8');
    portraitCount++;
  });

  console.log(
    `[build_qwen_svgs v4] Generated 100% Pure Articulated SVGs: ${SPECIES_DB.length} distinct 4-angle+wireframe Furries, ${OVERWORLD_SPRITE_SHEETS.length + 1} Actors, ${ITEMS_DB.length} Items (Bond Collars + Catalysts!), ${SF_ZONES_DB.length} SF Bay Locations, and ${portraitCount} Portraits!`
  );
}

buildAllPureSvgAssets();
