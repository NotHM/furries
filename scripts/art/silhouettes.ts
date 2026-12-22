import type { FurryBodyForm, SpeciesDef } from '../../src/types/core';
import type { EyeMood, SpeciesArtSpec } from './speciesArtSpecs';

const INK = '#1d211f';

export function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.max(0, Math.min(255, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function liftHex(hex: string, mix = 0.25): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const r = Math.round(parseInt(clean.slice(0, 2), 16) + (255 - parseInt(clean.slice(0, 2), 16)) * mix);
  const g = Math.round(parseInt(clean.slice(2, 4), 16) + (255 - parseInt(clean.slice(2, 4), 16)) * mix);
  const b = Math.round(parseInt(clean.slice(4, 6), 16) + (255 - parseInt(clean.slice(4, 6), 16)) * mix);
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export const SHARED_ARTICULATED_STYLES = `
  svg[data-qwen-svg] .angle-view { display: none; }
  svg[data-qwen-svg]:not([data-angle]) .angle-front,
  svg[data-qwen-svg][data-angle="front"] .angle-front,
  svg[data-qwen-svg][data-angle="back"] .angle-back,
  svg[data-qwen-svg][data-angle="left"] .angle-left,
  svg[data-qwen-svg][data-angle="right"] .angle-right { display: inline; }

  svg[data-qwen-svg] .layer-wireframe { display: none; pointer-events: none; }
  svg[data-qwen-svg][data-wireframe="true"] .layer-wireframe { display: inline; }
  svg[data-qwen-svg][data-wireframe="true"] .skin-layer { opacity: 0.28; }

  svg[data-qwen-svg][data-state="idle"] .rig-torso { transform-origin: 64px 96px; animation: qwenBreathe 2.8s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="idle"] #part-eyes { transform-origin: 64px 48px; animation: qwenBlink 4.6s ease-in-out infinite; }

  svg[data-qwen-svg][data-state="walk"] .limb-leg-l { transform-origin: 54px 96px; animation: qwenStepL 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .limb-leg-r { transform-origin: 74px 96px; animation: qwenStepR 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .limb-arm-l { transform-origin: 46px 70px; animation: qwenStepR 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .limb-arm-r { transform-origin: 82px 70px; animation: qwenStepL 0.42s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="walk"] .rig-torso  { animation: qwenWalkBob 0.42s ease-in-out infinite; }

  svg[data-qwen-svg][data-state="attack"] .rig-root { animation: qwenLunge 0.38s cubic-bezier(0.22,1,0.36,1) 1; }
  svg[data-qwen-svg][data-state="hit"]    .rig-root { animation: qwenHit 0.32s steps(3) 2; }
  svg[data-qwen-svg][data-state="faint"]  .rig-root { animation: qwenFaint 0.65s ease-in forwards; }
  svg[data-qwen-svg][data-state="vibed"]  .rig-root { animation: qwenVibed 0.55s ease-in-out infinite; }
  svg[data-qwen-svg][data-state="capture"] .rig-root { animation: qwenVibed 0.55s ease-in-out infinite; }

  @keyframes qwenBreathe { 0%,100%{transform:scaleY(1) translateY(0px)} 50%{transform:scaleY(1.028) translateY(-1px)} }
  @keyframes qwenBlink   { 0%,92%,100%{transform:scaleY(1)} 95%{transform:scaleY(0.12)} }
  @keyframes qwenStepL   { 0%,100%{transform:rotate(-12deg)} 50%{transform:rotate(12deg)} }
  @keyframes qwenStepR   { 0%,100%{transform:rotate(12deg)} 50%{transform:rotate(-12deg)} }
  @keyframes qwenWalkBob { 0%,100%{transform:translateY(0px)} 50%{transform:translateY(-2.5px)} }
  @keyframes qwenLunge   { 0%{transform:translate(0,0)} 25%{transform:translate(-6px,2px)} 55%{transform:translate(16px,-6px) scale(1.05)} 100%{transform:translate(0,0)} }
  @keyframes qwenHit     { 0%,100%{opacity:1;transform:translate(0,0)} 50%{opacity:0.28;transform:translate(-7px,1px)} }
  @keyframes qwenFaint   { 0%{opacity:1;transform:translate(0,0) rotate(0deg)} 100%{opacity:0;transform:translate(0,34px) rotate(-14deg)} }
  @keyframes qwenVibed   { 0%,100%{transform:translateY(0px)} 50%{transform:translateY(-7px)} }
`;

export function renderWireframeSkeleton(form: FurryBodyForm, angle: 'front' | 'back' | 'left' | 'right'): string {
  const isSide = angle === 'left' || angle === 'right';
  const color = '#1d6f8a';
  if (form === 'Feral' || isSide) {
    return `<g class="layer-wireframe" stroke="${color}" stroke-width="1.6" fill="none">
      <line x1="46" y1="54" x2="58" y2="78"/><line x1="58" y1="78" x2="88" y2="80"/>
      <line x1="56" y1="78" x2="52" y2="108"/><line x1="82" y1="80" x2="86" y2="108"/>
      <g fill="#d49a2a" stroke="${INK}" stroke-width="1"><circle cx="46" cy="54" r="2.6"/><circle cx="58" cy="78" r="2.6"/><circle cx="88" cy="80" r="2.6"/></g>
    </g>`;
  }
  return `<g class="layer-wireframe" stroke="${color}" stroke-width="1.6" fill="none">
    <line x1="64" y1="40" x2="64" y2="66"/><line x1="64" y1="66" x2="64" y2="92"/>
    <line x1="46" y1="68" x2="82" y2="68"/><line x1="52" y1="92" x2="52" y2="110"/><line x1="76" y1="92" x2="76" y2="110"/>
    <g fill="#d49a2a" stroke="${INK}" stroke-width="1"><circle cx="64" cy="40" r="2.8"/><circle cx="64" cy="66" r="2.8"/><circle cx="64" cy="92" r="2.8"/></g>
  </g>`;
}

function drawEyes(mood: EyeMood, iris: string, lx: number, rx: number, y: number, sideOnly = false): string {
  const safeIris = iris === '#0f172a' ? '#c94a29' : iris;
  if (mood === 'visor') {
    const drawLed = (cx: number) =>
      `<path d="M${cx - 5},${y + 1} Q${cx},${y - 5} ${cx + 5},${y + 1}" fill="none" stroke="${safeIris}" stroke-width="2.6" stroke-linecap="round"/><circle cx="${cx}" cy="${y - 1}" r="1.2" fill="#fff"/>`;
    return `<g id="part-eyes">${drawLed(lx)}${sideOnly ? '' : drawLed(rx)}</g>`;
  }
  if (mood === 'sleepy') {
    const draw = (cx: number) =>
      `<path d="M${cx - 4.5},${y} Q${cx},${y + 4} ${cx + 4.5},${y}" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`;
    return `<g id="part-eyes">${draw(lx)}${sideOnly ? '' : draw(rx)}</g>`;
  }
  if (mood === 'derpy') {
    const draw = (cx: number) =>
      `<circle cx="${cx}" cy="${y}" r="4.6" fill="#fbf7ec" stroke="${INK}" stroke-width="1.8"/><circle cx="${cx + 1.1}" cy="${y + 0.6}" r="1.6" fill="${INK}"/>`;
    return `<g id="part-eyes">${draw(lx)}${sideOnly ? '' : draw(rx)}</g>`;
  }
  if (mood === 'fierce') {
    const draw = (cx: number, rightSide: boolean) =>
      `<ellipse cx="${cx}" cy="${y}" rx="4.4" ry="4.8" fill="#fbf7ec" stroke="${INK}" stroke-width="1.9"/><ellipse cx="${cx}" cy="${y + 0.6}" rx="2.7" ry="3.2" fill="${safeIris}"/><circle cx="${cx}" cy="${y + 0.8}" r="1.6" fill="${INK}"/><circle cx="${cx - 1.2}" cy="${y - 1.4}" r="1.2" fill="#fff"/><path d="M${rightSide ? cx + 5 : cx - 5},${y - 4.5} L${rightSide ? cx - 4 : cx + 4},${y - 1.8}" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>`;
    return `<g id="part-eyes">${draw(lx, false)}${sideOnly ? '' : draw(rx, true)}</g>`;
  }
  const draw = (cx: number) =>
    `<ellipse cx="${cx}" cy="${y}" rx="4.8" ry="5.5" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/><path d="M${cx - 4.4},${y - 2.6} Q${cx},${y - 6.6} ${cx + 4.4},${y - 2.6}" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/><ellipse cx="${cx}" cy="${y + 0.5}" rx="3.2" ry="3.8" fill="${safeIris}"/><ellipse cx="${cx}" cy="${y + 0.9}" rx="1.8" ry="2.2" fill="${INK}"/><circle cx="${cx - 1.4}" cy="${y - 1.6}" r="1.5" fill="#fff"/><circle cx="${cx + 1.4}" cy="${y + 2}" r="0.7" fill="#fff" opacity="0.8"/>`;
  return `<g id="part-eyes">${draw(lx)}${sideOnly ? '' : draw(rx)}</g>`;
}

/**
 * Generates genuinely distinct front/back/side vector silhouettes for all 27 silhouette IDs!
 */
export function renderSpeciesSilhouette(
  sp: SpeciesDef,
  spec: SpeciesArtSpec,
  angle: 'front' | 'back' | 'left' | 'right'
): string {
  const { primaryColor: pri, secondaryColor: sec, accentColor: acc, eyeColor } = sp.svgGenome;
  const dark = shadeHex(pri, 0.72);
  const hi = liftHex(pri, 0.25);
  const isBack = angle === 'back';
  const isSide = angle === 'left' || angle === 'right';
  const flip = angle === 'right' ? 'transform="translate(128 0) scale(-1 1)"' : '';
  const eyes = isBack ? '' : drawEyes(spec.eyeMood, eyeColor === '#0f172a' ? acc : eyeColor, isSide ? 48 : 54, 74, 48, isSide);
  const s = spec.silhouette;

  let body = '';

  switch (s) {
    case 'plant_quad': {
      // Low-slung quadruped plant-fox/dino with oversized dorsal redwood bulb/bloom!
      const bulb = spec.props.includes('redwood_bloom')
        ? `<circle cx="64" cy="40" r="16" fill="#2c6e49" stroke="${INK}" stroke-width="2.4"/><path d="M44,44 Q52,22 64,28 Q76,22 84,44 Q64,34 44,44 Z" fill="#c94a29" stroke="${INK}" stroke-width="2"/><circle cx="64" cy="30" r="5" fill="#d49a2a"/>`
        : spec.props.includes('palm_fronds')
        ? `<path d="M64,54 L64,26 M64,26 L42,16 M64,26 L86,16 M64,28 L38,32 M64,28 L90,32" stroke="#2c6e49" stroke-width="6" stroke-linecap="round"/>`
        : `<path d="M44,62 C44,34 64,20 84,62 Z" fill="#2c6e49" stroke="${INK}" stroke-width="2.4"/><path d="M56,42 Q64,22 72,42" fill="none" stroke="${hi}" stroke-width="2.2"/>`;
      body = `
        <g ${flip}>
          <g class="rig-torso">
            <g class="limb-leg-r"><rect x="44" y="88" width="12" height="19" rx="5" fill="${dark}" stroke="${INK}" stroke-width="2.2"/><rect x="74" y="88" width="12" height="19" rx="5" fill="${dark}" stroke="${INK}" stroke-width="2.2"/></g>
            ${bulb}
            <path d="${isSide ? 'M34,76 C36,58 92,58 96,78 C96,94 40,96 34,76 Z' : 'M36,76 C38,58 90,58 92,78 C92,94 40,96 36,76 Z'}" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
            <g id="part-head">
              <path d="M${isSide ? 32 : 44},48 C${isSide ? 32 : 44},34 84,34 84,52 C84,68 42,72 34,58 Z" fill="${hi}" stroke="${INK}" stroke-width="2.4"/>
              <polygon points="48,38 40,22 56,34" fill="${pri}" stroke="${INK}" stroke-width="2"/><polygon points="78,38 86,22 70,34" fill="${pri}" stroke="${INK}" stroke-width="2"/>
              ${isBack ? '' : `<g id="part-mouth"><path d="M52,60 Q64,66 76,60" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`}
              ${eyes}
            </g>
            <g class="limb-leg-l"><rect x="38" y="88" width="13" height="20" rx="5" fill="${pri}" stroke="${INK}" stroke-width="2.2"/><rect x="78" y="88" width="13" height="20" rx="5" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
          </g>
        </g>`;
      break;
    }

    case 'flame_biped': {
      // Dynamic angled upright lizard-wolf with curling flame tail + Stage 3 wings!
      const wings = spec.hasWings
        ? `<g id="part-wings"><path d="M48,66 C20,38 8,54 16,78 C28,74 36,80 48,78 Z" fill="${acc}" stroke="${INK}" stroke-width="2.3"/><path d="M80,66 C108,38 120,54 112,78 C100,74 92,80 80,78 Z" fill="${acc}" stroke="${INK}" stroke-width="2.3"/><animateTransform attributeName="transform" type="rotate" values="-3 64 70; 3 64 70; -3 64 70" dur="1.5s" repeatCount="indefinite"/></g>`
        : '';
      const tail = `<g id="part-tail"><path d="M82,92 C104,90 112,68 98,54" fill="none" stroke="${pri}" stroke-width="9" stroke-linecap="round"/><path d="M98,58 C92,46 98,34 104,44 C108,38 114,50 106,58 Z" fill="#c94a29" stroke="${INK}" stroke-width="1.8"/><circle cx="102" cy="52" r="4" fill="#d49a2a"/><animateTransform attributeName="transform" type="rotate" values="-5 82 90; 6 82 90; -5 82 90" dur="1.2s" repeatCount="indefinite"/></g>`;
      body = `<g ${flip}>
        ${wings}
        ${tail}
        <g class="rig-torso">
          <g class="limb-leg-l"><path d="M48,88 C42,98 44,108 54,109 L60,109 L58,88 Z" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
          <g class="limb-leg-r"><path d="M70,88 L68,109 L76,109 C84,108 86,98 80,88 Z" fill="${dark}" stroke="${INK}" stroke-width="2.2"/></g>
          <path d="${isSide ? 'M46,58 C40,74 44,96 64,98 C82,96 84,74 74,58 Z' : 'M46,58 C38,76 42,98 64,99 C86,98 90,76 82,58 Z'}" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<ellipse cx="64" cy="82" rx="13" ry="14" fill="${sec}"/>`}
          <g class="limb-arm-l"><path d="M48,66 L34,76" stroke="${pri}" stroke-width="7.5" stroke-linecap="round"/><circle cx="34" cy="76" r="3.8" fill="${sec}" stroke="${INK}" stroke-width="1.6"/></g>
          <g class="limb-arm-r"><path d="M80,66 L94,76" stroke="${pri}" stroke-width="7.5" stroke-linecap="round"/><circle cx="94" cy="76" r="3.8" fill="${sec}" stroke="${INK}" stroke-width="1.6"/></g>
          <g id="part-head">
            <polygon points="48,36 38,14 58,30" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
            <polygon points="80,36 90,14 70,30" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
            <ellipse cx="64" cy="46" rx="19" ry="17" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
            ${isSide ? `<path d="M46,45 L28,50 C28,56 36,58 50,56 Z" fill="${hi}" stroke="${INK}" stroke-width="2"/>` : ''}
            ${isBack ? '' : `<g id="part-mouth"><path d="M55,55 Q64,61 73,55" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><polygon points="58,56 60,60 62,56" fill="#fff"/></g>`}
            ${eyes}
          </g>
        </g>
      </g>`;
      break;
    }

    case 'shell_brawler': {
      // Round armored otter-turtle with abalone shell + twin Stage 3 hydro-spouts!
      const spouts = spec.props.includes('hydro_spouts')
        ? `<rect x="34" y="42" width="12" height="24" rx="4" transform="rotate(-24 40 54)" fill="#1d6f8a" stroke="${INK}" stroke-width="2"/><rect x="82" y="42" width="12" height="24" rx="4" transform="rotate(24 88 54)" fill="#1d6f8a" stroke="${INK}" stroke-width="2"/>`
        : '';
      body = `<g ${flip}>
        ${spouts}
        <g id="part-tail"><path d="M84,92 C104,96 112,76 98,64 C90,72 86,82 80,88 Z" fill="${pri}" stroke="${INK}" stroke-width="2.2"/><animateTransform attributeName="transform" type="rotate" values="-6 84 90; 6 84 90; -6 84 90" dur="1.3s" repeatCount="indefinite"/></g>
        <g class="rig-torso">
          <ellipse cx="64" cy="80" rx="28" ry="24" fill="${dark}" stroke="${INK}" stroke-width="2.6"/>
          ${isBack ? `<ellipse cx="64" cy="80" rx="22" ry="18" fill="#9c4221" stroke="${INK}" stroke-width="2"/><path d="M48,74 L80,74 M48,86 L80,86 M64,62 L64,98" stroke="#d49a2a" stroke-width="2"/>` : `<ellipse cx="64" cy="82" rx="19" ry="16" fill="${sec}" stroke="${INK}" stroke-width="1.8"/><path d="M56,74 C56,67 72,67 72,74 C72,82 64,86 64,86 C64,86 56,82 56,74 Z" fill="#d49a2a" stroke="${INK}" stroke-width="1.8"/>`}
          <g class="limb-leg-l"><ellipse cx="50" cy="105" rx="9" ry="6" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
          <g class="limb-leg-r"><ellipse cx="78" cy="105" rx="9" ry="6" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
          <g class="limb-arm-l"><ellipse cx="36" cy="78" rx="9" ry="6" fill="${pri}" stroke="${INK}" stroke-width="2.1"/></g>
          <g class="limb-arm-r"><ellipse cx="92" cy="78" rx="9" ry="6" fill="${pri}" stroke="${INK}" stroke-width="2.1"/></g>
          <g id="part-head">
            <circle cx="46" cy="36" r="7" fill="${pri}" stroke="${INK}" stroke-width="2"/>
            <circle cx="82" cy="36" r="7" fill="${pri}" stroke="${INK}" stroke-width="2"/>
            <ellipse cx="64" cy="48" rx="20" ry="17" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
            ${isBack ? '' : `<g id="part-mouth"><path d="M56,56 Q64,61 72,56" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`}
            ${eyes}
          </g>
        </g>
      </g>`;
      break;
    }

    case 'grub_worm': {
      body = `<g ${flip}><g class="rig-torso">
        <circle cx="86" cy="92" r="11" fill="${dark}" stroke="${INK}" stroke-width="2.2"/>
        <circle cx="72" cy="86" r="13" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
        <circle cx="58" cy="76" r="15" fill="${pri}" stroke="${INK}" stroke-width="2.3"/>
        <g id="part-head">
          <path d="M46,34 L36,22 M54,32 L62,20" stroke="#c94a29" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="48" cy="54" r="19" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
          <ellipse cx="48" cy="60" rx="11" ry="8" fill="${sec}"/>
          ${isBack ? '' : `<g id="part-mouth"><circle cx="48" cy="61" r="2.8" fill="#c94a29"/></g>`}
          ${eyes.replace('54', '42').replace('74', '54')}
        </g>
      </g></g>`;
      break;
    }

    case 'silk_cocoon': {
      body = `<g ${flip}><g class="rig-torso">
        <path d="M64,16 L64,28" stroke="${sec}" stroke-width="3"/>
        <path d="M44,44 C44,24 84,24 84,44 L88,82 C88,104 40,104 40,82 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.6"/>
        <path d="M42,56 Q64,66 86,56 M41,72 Q64,82 87,72 M46,88 Q64,96 82,88" fill="none" stroke="${dark}" stroke-width="2.2"/>
        <g id="part-head">
          ${eyes}
          <g id="part-mouth"><path d="M58,56 L70,56" stroke="${INK}" stroke-width="1.8"/></g>
        </g>
        <animateTransform attributeName="transform" type="rotate" values="-3 64 20; 3 64 20; -3 64 20" dur="2.2s" repeatCount="indefinite"/>
      </g></g>`;
      break;
    }

    case 'luna_moth': {
      body = `<g ${flip}>
        <g id="part-wings">
          <path d="M58,64 C16,20 4,58 22,78 C12,96 34,104 54,84 Z" fill="${acc}" stroke="${INK}" stroke-width="2.4"/>
          <circle cx="30" cy="62" r="7" fill="${sec}" stroke="${INK}" stroke-width="1.5"/>
          <path d="M70,64 C112,20 124,58 106,78 C116,96 94,104 74,84 Z" fill="${acc}" stroke="${INK}" stroke-width="2.4"/>
          <circle cx="98" cy="62" r="7" fill="${sec}" stroke="${INK}" stroke-width="1.5"/>
          <animateTransform attributeName="transform" type="rotate" values="0 64 66; -4 64 66; 4 64 66; 0 64 66" dur="0.9s" repeatCount="indefinite"/>
        </g>
        <g class="rig-torso">
          <ellipse cx="64" cy="76" rx="14" ry="22" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
          <path d="M52,60 Q64,68 76,60" fill="none" stroke="${sec}" stroke-width="5" stroke-linecap="round"/>
          <g id="part-head">
            <path d="M56,34 Q40,12 28,22 M72,34 Q88,12 100,22" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
            <circle cx="64" cy="48" r="15" fill="${pri}" stroke="${INK}" stroke-width="2.3"/>
            ${isBack ? '' : `<g id="part-mouth"><path d="M59,55 Q64,59 69,55" fill="none" stroke="${INK}" stroke-width="2"/></g>`}
            ${eyes}
          </g>
        </g>
      </g>`;
      break;
    }

    case 'songbird':
    case 'raptor_hawk': {
      const big = s === 'raptor_hawk';
      const leek = spec.props.includes('leek_katana')
        ? `<path d="M84,78 L108,34" stroke="#2c6e49" stroke-width="7" stroke-linecap="round"/><path d="M104,40 L114,26" stroke="#fbf7ec" stroke-width="6" stroke-linecap="round"/>`
        : '';
      body = `<g ${flip}>
        <g id="part-wings">
          <path d="M48,66 C${big ? 8 : 22},48 12,78 28,90 Z" fill="${dark}" stroke="${INK}" stroke-width="2.2"/>
          <path d="M80,66 C${big ? 120 : 106},48 116,78 100,90 Z" fill="${dark}" stroke="${INK}" stroke-width="2.2"/>
          <animateTransform attributeName="transform" type="rotate" values="0 64 68; -5 64 68; 5 64 68; 0 64 68" dur="1.3s" repeatCount="indefinite"/>
        </g>
        <g class="rig-torso">
          <path d="M54,96 L50,110 M50,110 L44,113 M50,110 L55,113 M74,96 L78,110 M78,110 L72,113 M78,110 L84,113" stroke="#b57b14" stroke-width="2.8" stroke-linecap="round"/>
          <ellipse cx="64" cy="76" rx="${big ? 20 : 18}" ry="${big ? 24 : 21}" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<ellipse cx="64" cy="82" rx="12" ry="13" fill="${sec}"/>`}
          ${leek}
          <g id="part-head">
            <path d="M52,32 C56,10 66,12 64,26 C72,12 80,18 76,34 Z" fill="${acc}" stroke="${INK}" stroke-width="2"/>
            <ellipse cx="64" cy="46" rx="16" ry="15" fill="${pri}" stroke="${INK}" stroke-width="2.3"/>
            ${isBack ? '' : `<g id="part-mouth"><polygon points="56,50 72,50 64,62" fill="#d49a2a" stroke="${INK}" stroke-width="2"/></g>`}
            ${eyes}
          </g>
        </g>
      </g>`;
      break;
    }

    case 'volt_corgi': {
      // Iconic plump electric mascot corgi with huge perky ears, rosy cheek sparks, and jagged bolt tail!
      const boltTail = spec.props.includes('bolt_tail') || spec.props.includes('long_bolt_tail')
        ? `<g id="part-tail"><polygon points="82,84 102,70 94,58 114,42 106,66 114,68 90,94" fill="#d49a2a" stroke="${INK}" stroke-width="2"/><animateTransform attributeName="transform" type="rotate" values="-6 84 86; 8 84 86; -6 84 86" dur="1.1s" repeatCount="indefinite"/></g>`
        : `<g id="part-tail"><path d="M82,88 C108,82 114,52 94,46 C86,58 84,74 78,84 Z" fill="${pri}" stroke="${INK}" stroke-width="2.3"/><animateTransform attributeName="transform" type="rotate" values="-6 82 88; 6 82 88; -6 82 88" dur="1.2s" repeatCount="indefinite"/></g>`;
      body = `<g ${flip}>
        ${boltTail}
        <g class="rig-torso">
          <g class="limb-leg-l"><ellipse cx="52" cy="105" rx="8" ry="6" fill="${dark}" stroke="${INK}" stroke-width="2.1"/></g>
          <g class="limb-leg-r"><ellipse cx="76" cy="105" rx="8" ry="6" fill="${dark}" stroke="${INK}" stroke-width="2.1"/></g>
          <ellipse cx="64" cy="80" rx="22" ry="23" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
          ${isBack ? '' : `<ellipse cx="64" cy="84" rx="13" ry="14" fill="${sec}"/>`}
          <g class="limb-arm-l"><path d="M44,68 L34,82" stroke="${pri}" stroke-width="7" stroke-linecap="round"/></g>
          <g class="limb-arm-r"><path d="M84,68 L94,82" stroke="${pri}" stroke-width="7" stroke-linecap="round"/></g>
          <g id="part-head">
            <path d="M48,38 C32,12 24,4 38,6 C48,8 54,22 56,34 Z" fill="${pri}" stroke="${INK}" stroke-width="2.3"/>
            <path d="M80,38 C96,12 104,4 90,6 C80,8 74,22 72,34 Z" fill="${pri}" stroke="${INK}" stroke-width="2.3"/>
            <ellipse cx="64" cy="48" rx="22" ry="18" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
            ${isBack ? '' : `<circle cx="46" cy="54" r="5" fill="#c94a29" opacity="0.85"/><circle cx="82" cy="54" r="5" fill="#c94a29" opacity="0.85"/><g id="part-mouth"><path d="M58,56 Q61,60 64,55 Q67,60 70,56" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/></g>`}
            ${eyes}
          </g>
        </g>
      </g>`;
      break;
    }

    case 'cobra_coil': {
      const hood = spec.props.includes('cobra_hood')
        ? `<path d="M32,48 C28,22 100,22 96,48 C96,68 78,72 64,66 C50,72 32,68 32,48 Z" fill="${pri}" stroke="${INK}" stroke-width="2.5"/><circle cx="44" cy="46" r="5" fill="#d49a2a" stroke="${INK}" stroke-width="1.5"/><circle cx="84" cy="46" r="5" fill="#d49a2a" stroke="${INK}" stroke-width="1.5"/>`
        : '';
      body = `<g ${flip}><g class="rig-torso">
        <ellipse cx="64" cy="98" rx="34" ry="11" fill="${dark}" stroke="${INK}" stroke-width="2.5"/>
        <ellipse cx="64" cy="86" rx="27" ry="10" fill="${pri}" stroke="${INK}" stroke-width="2.4"/>
        <path d="M56,78 L58,52 L70,52 L72,78 Z" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
        ${hood}
        <g id="part-head">
          <ellipse cx="64" cy="44" rx="18" ry="14" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M64,54 L64,63 L60,67 M64,63 L68,67" fill="none" stroke="#c94a29" stroke-width="2"/></g>`}
          ${eyes}
        </g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -2; 0 0" dur="1.4s" repeatCount="indefinite"/>
      </g></g>`;
      break;
    }

    case 'fog_wisp': {
      // Legless floating fog-specter with menacing grin & drifting shadow wisps!
      body = `<g ${flip}><g class="rig-torso">
        <path d="M36,64 C28,32 56,14 64,22 C72,14 100,32 92,64 C98,86 78,104 64,96 C50,104 30,86 36,64 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
        <path d="M26,44 L38,54 M102,44 L90,54 M64,12 L64,26" stroke="${acc}" stroke-width="5" stroke-linecap="round"/>
        ${spec.props.includes('floating_claws') ? `<path d="M16,66 L28,58 L30,72 Z M112,66 L100,58 L98,72 Z" fill="${pri}" stroke="${INK}" stroke-width="2"/>` : ''}
        <g id="part-head">
          ${isBack ? '' : `<g id="part-mouth"><path d="M44,62 Q64,78 84,62 Q64,68 44,62 Z" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/><path d="M54,64 L54,71 M64,66 L64,73 M74,64 L74,71" stroke="${INK}" stroke-width="1.6"/></g>`}
          ${eyes}
        </g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -6; 0 0" dur="1.8s" repeatCount="indefinite"/>
      </g></g>`;
      break;
    }

    case 'rock_wyrm': {
      body = `<g ${flip}><g class="rig-torso">
        <circle cx="94" cy="96" r="12" fill="${dark}" stroke="${INK}" stroke-width="2.4"/>
        <circle cx="76" cy="90" r="15" fill="${pri}" stroke="${INK}" stroke-width="2.4"/>
        <circle cx="52" cy="84" r="18" fill="${pri}" stroke="${INK}" stroke-width="2.4"/>
        ${spec.props.includes('floating_fists') ? `<circle cx="24" cy="70" r="10" fill="${hi}" stroke="${INK}" stroke-width="2.3"/><circle cx="104" cy="68" r="10" fill="${hi}" stroke="${INK}" stroke-width="2.3"/>` : ''}
        <g id="part-head">
          <polygon points="40,56 50,32 76,32 86,54 78,74 48,74" fill="${pri}" stroke="${INK}" stroke-width="2.6"/>
          <polygon points="58,32 64,14 70,32" fill="${sec}" stroke="${INK}" stroke-width="2"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M52,60 L74,60" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g>`}
          ${eyes}
        </g>
      </g></g>`;
      break;
    }

    case 'multi_trio': {
      const drawMiniHead = (cx: number, cy: number, r: number) =>
        `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.2"/>${isBack ? '' : `<circle cx="${cx - 4}" cy="${cy - 2}" r="2" fill="${INK}"/><circle cx="${cx + 4}" cy="${cy - 2}" r="2" fill="${INK}"/><ellipse cx="${cx}" cy="${cy + 4}" rx="4" ry="2.6" fill="#c94a29"/>`}`;
      body = `<g ${flip}><g class="rig-torso">
        <ellipse cx="64" cy="98" rx="44" ry="12" fill="#8c6d46" stroke="${INK}" stroke-width="2.4"/>
        <g id="part-head">
          ${drawMiniHead(40, 74, 15)}
          ${drawMiniHead(88, 72, 15)}
          ${drawMiniHead(64, 52, 18)}
          <g id="part-mouth"/>
        </g>
      </g></g>`;
      break;
    }

    case 'pincer_crab': {
      body = `<g ${flip}><g class="rig-torso">
        <path d="M22,64 C8,46 30,28 42,50 C34,54 32,66 22,64 Z" fill="${acc}" stroke="${INK}" stroke-width="2.4"/>
        <path d="M106,64 C120,46 98,28 86,50 C94,54 96,66 106,64 Z" fill="${acc}" stroke="${INK}" stroke-width="2.4"/>
        <ellipse cx="64" cy="76" rx="28" ry="20" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
        <path d="M38,88 L26,104 M50,94 L46,110 M78,94 L82,110 M90,88 L102,104" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
        <g id="part-head">
          ${spec.props.includes('mushroom_caps') ? `<path d="M40,62 C40,42 62,42 62,62 Z M66,62 C66,42 88,42 88,62 Z" fill="#c94a29" stroke="${INK}" stroke-width="2"/>` : ''}
          ${eyes.replace(/48/g, '68')}
          <g id="part-mouth"><path d="M54,82 Q64,88 74,82" fill="none" stroke="${INK}" stroke-width="2.1"/></g>
        </g>
      </g></g>`;
      break;
    }

    case 'floating_cyber': {
      const mag = spec.props.includes('orbit_magnets')
        ? `<path d="M26,48 C14,48 14,72 26,72" fill="none" stroke="#1d6f8a" stroke-width="6" stroke-linecap="round"/><path d="M102,48 C114,48 114,72 102,72" fill="none" stroke="#c94a29" stroke-width="6" stroke-linecap="round"/>`
        : '';
      body = `<g ${flip}><g class="rig-torso">
        ${mag}
        <g id="part-head">
          <polygon points="48,36 32,16 58,28" fill="${acc}" stroke="${INK}" stroke-width="2.2"/>
          <polygon points="80,36 96,16 70,28" fill="${acc}" stroke="${INK}" stroke-width="2.2"/>
          <path d="M38,60 C38,34 90,34 90,60 C90,82 76,94 64,94 C52,94 38,82 38,60 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
          <rect x="44" y="44" width="40" height="24" rx="10" fill="#232826" stroke="${acc}" stroke-width="2.2"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M54,60 Q64,65 74,60" fill="none" stroke="${acc}" stroke-width="2.2" stroke-linecap="round"/></g>`}
          ${eyes.replace(/48/g, '54')}
        </g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -5; 0 0" dur="1.6s" repeatCount="indefinite"/>
      </g></g>`;
      break;
    }

    case 'volt_orb': {
      body = `<g ${flip}><g class="rig-torso">
        <g id="part-head">
          <circle cx="64" cy="64" r="34" fill="${sec}" stroke="${INK}" stroke-width="2.8"/>
          <path d="M30,64 A34,34 0 0,1 98,64 Z" fill="${pri}" stroke="${INK}" stroke-width="2.8"/>
          <path d="M40,42 L48,54 M88,42 L80,54 M64,22 L64,34" stroke="#d49a2a" stroke-width="3" stroke-linecap="round"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M50,74 Q64,84 78,74" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`}
          ${eyes.replace(/48/g, '54')}
        </g>
      </g></g>`;
      break;
    }

    case 'round_crooner':
    case 'belly_bear': {
      const huge = s === 'belly_bear';
      body = `<g ${flip}><g class="rig-torso">
        <g class="limb-leg-l"><ellipse cx="48" cy="105" rx="${huge ? 13 : 9}" ry="7" fill="${dark}" stroke="${INK}" stroke-width="2.2"/></g>
        <g class="limb-leg-r"><ellipse cx="80" cy="105" rx="${huge ? 13 : 9}" ry="7" fill="${dark}" stroke="${INK}" stroke-width="2.2"/></g>
        <g id="part-head">
          <circle cx="42" cy="${huge ? 32 : 36}" r="${huge ? 10 : 8}" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
          <circle cx="86" cy="${huge ? 32 : 36}" r="${huge ? 10 : 8}" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
          <ellipse cx="64" cy="68" rx="${huge ? 38 : 30}" ry="${huge ? 36 : 29}" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.6"/>
          ${isBack ? '' : `<ellipse cx="64" cy="76" rx="${huge ? 26 : 19}" ry="${huge ? 22 : 17}" fill="${sec}"/>`}
          ${isBack ? '' : `<g id="part-mouth"><path d="M56,58 Q64,65 72,58" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`}
          ${eyes}
        </g>
        <g class="limb-arm-l"><ellipse cx="${huge ? 26 : 34}" cy="70" rx="9" ry="7" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
        <g class="limb-arm-r"><ellipse cx="${huge ? 102 : 94}" cy="70" rx="9" ry="7" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
      </g></g>`;
      break;
    }

    case 'sea_serpent': {
      body = `<g ${flip}><g class="rig-torso">
        <path d="M38,94 C20,76 34,54 58,64 C78,72 104,64 102,92 C100,112 52,110 38,94 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.6"/>
        <path d="M46,84 Q64,96 90,88" fill="none" stroke="${sec}" stroke-width="5" stroke-linecap="round"/>
        <g id="part-head">
          <path d="M44,34 L34,14 L56,28 Z M72,28 L94,14 L84,34 Z" fill="${acc}" stroke="${INK}" stroke-width="2"/>
          <ellipse cx="64" cy="48" rx="19" ry="16" fill="${pri}" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M52,56 Q64,64 76,56" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`}
          ${eyes}
        </g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3; 0 0" dur="1.5s" repeatCount="indefinite"/>
      </g></g>`;
      break;
    }

    case 'mimic_blob': {
      body = `<g ${flip}><g class="rig-torso">
        <g id="part-head">
          <path d="M26,90 C22,64 38,44 64,46 C90,44 106,64 102,90 C98,108 30,108 26,90 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="48" cy="60" rx="8" ry="4" fill="#fbf7ec" opacity="0.55"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M46,74 Q64,86 82,74" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/></g>`}
          ${eyes.replace(/48/g, '64')}
        </g>
      </g></g>`;
      break;
    }

    case 'psi_levitate': {
      const spoons = spec.props.includes('twin_spoons')
        ? `<line x1="28" y1="84" x2="28" y2="54" stroke="#cbd5e1" stroke-width="3"/><ellipse cx="28" cy="50" rx="6" ry="9" fill="#e2e8f0" stroke="${INK}" stroke-width="1.6"/><line x1="100" y1="84" x2="100" y2="54" stroke="#cbd5e1" stroke-width="3"/><ellipse cx="100" cy="50" rx="6" ry="9" fill="#e2e8f0" stroke="${INK}" stroke-width="1.6"/>`
        : '';
      const ribbon = spec.props.includes('long_ribbon_tail')
        ? `<path d="M74,84 C112,86 118,38 92,24 C84,20 76,26 84,34" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/>`
        : '';
      body = `<g ${flip}><g class="rig-torso">
        ${ribbon}
        ${spoons}
        <path d="M52,60 C46,78 48,96 64,96 C80,96 82,78 76,60 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
        <g id="part-head">
          <path d="M48,38 L30,10 L58,28 Z M80,38 L98,10 L70,28 Z" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
          <ellipse cx="64" cy="46" rx="18" ry="16" fill="${hi}" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M58,54 Q64,58 70,54" fill="none" stroke="${INK}" stroke-width="2"/></g>`}
          ${eyes}
        </g>
        <animateTransform attributeName="transform" type="translate" values="0 0; 0 -5; 0 0" dur="1.7s" repeatCount="indefinite"/>
      </g></g>`;
      break;
    }

    case 'brawler_quad': {
      const extraArms = spec.props.includes('four_arms')
        ? `<path d="M44,62 L24,42" stroke="${pri}" stroke-width="8" stroke-linecap="round"/><path d="M84,62 L104,42" stroke="${pri}" stroke-width="8" stroke-linecap="round"/>`
        : '';
      const gloves = spec.props.includes('boxing_gloves')
        ? `<circle cx="28" cy="72" r="9" fill="#c94a29" stroke="${INK}" stroke-width="2"/><circle cx="100" cy="72" r="9" fill="#c94a29" stroke="${INK}" stroke-width="2"/>`
        : '';
      body = `<g ${flip}><g class="rig-torso">
        ${extraArms}
        <g class="limb-leg-l"><rect x="46" y="88" width="14" height="22" rx="5" fill="${dark}" stroke="${INK}" stroke-width="2.2"/></g>
        <g class="limb-leg-r"><rect x="68" y="88" width="14" height="22" rx="5" fill="${dark}" stroke="${INK}" stroke-width="2.2"/></g>
        <path d="M40,58 L88,58 L82,92 L46,92 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
        <rect x="44" y="82" width="40" height="8" rx="3" fill="#d49a2a" stroke="${INK}" stroke-width="1.8"/>
        <g class="limb-arm-l"><path d="M42,64 L28,72" stroke="${pri}" stroke-width="8.5" stroke-linecap="round"/></g>
        <g class="limb-arm-r"><path d="M86,64 L100,72" stroke="${pri}" stroke-width="8.5" stroke-linecap="round"/></g>
        ${gloves}
        <g id="part-head">
          <circle cx="48" cy="34" r="6.5" fill="${pri}" stroke="${INK}" stroke-width="2"/><circle cx="80" cy="34" r="6.5" fill="${pri}" stroke="${INK}" stroke-width="2"/>
          <ellipse cx="64" cy="46" rx="18" ry="15" fill="${pri}" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M55,54 Q64,50 73,54" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/></g>`}
          ${eyes}
        </g>
      </g></g>`;
      break;
    }

    case 'skull_jackal': {
      body = `<g ${flip}><g class="rig-torso">
        <line x1="88" y1="78" x2="108" y2="54" stroke="#fbf7ec" stroke-width="7" stroke-linecap="round"/>
        <circle cx="108" cy="52" r="5" fill="#fbf7ec" stroke="${INK}" stroke-width="1.8"/>
        <g class="limb-leg-l"><rect x="50" y="90" width="11" height="19" rx="5" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
        <g class="limb-leg-r"><rect x="67" y="90" width="11" height="19" rx="5" fill="${pri}" stroke="${INK}" stroke-width="2.2"/></g>
        <ellipse cx="64" cy="78" rx="19" ry="18" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
        <g id="part-head">
          <path d="M44,48 C42,26 86,26 84,48 C82,62 46,62 44,48 Z" fill="#fbf7ec" stroke="${INK}" stroke-width="2.5"/>
          <polygon points="48,30 38,14 58,28" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/>
          <polygon points="80,30 90,14 70,28" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M56,56 L72,56" stroke="${INK}" stroke-width="2"/></g>`}
          ${eyes}
        </g>
      </g></g>`;
      break;
    }

    case 'fossil_ancient': {
      body = `<g ${flip}><g class="rig-torso">
        ${spec.hasWings ? `<path d="M44,62 L8,34 L22,74 Z M84,62 L120,34 L106,74 Z" fill="${acc}" stroke="${INK}" stroke-width="2.3"/>` : ''}
        <circle cx="64" cy="72" r="24" fill="${sec}" stroke="${INK}" stroke-width="2.6"/>
        <path d="M48,72 A16,16 0 1,1 78,72" fill="none" stroke="${dark}" stroke-width="3.5"/>
        <g id="part-head">
          <ellipse cx="64" cy="48" rx="16" ry="14" fill="${pri}" stroke="${INK}" stroke-width="2.3"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M54,54 L74,54" stroke="${INK}" stroke-width="2.1"/></g>`}
          ${eyes}
        </g>
      </g></g>`;
      break;
    }

    case 'legendary_apex': {
      body = `<g ${flip}>
        <g id="part-wings">
          <path d="M48,60 C8,22 4,58 18,86 C32,76 42,78 48,74 Z" fill="${acc}" stroke="${INK}" stroke-width="2.5"/>
          <path d="M80,60 C120,22 124,58 110,86 C96,76 86,78 80,74 Z" fill="${acc}" stroke="${INK}" stroke-width="2.5"/>
          <animateTransform attributeName="transform" type="rotate" values="-4 64 64; 4 64 64; -4 64 64" dur="1.7s" repeatCount="indefinite"/>
        </g>
        <g id="part-tail"><path d="M78,86 C106,96 116,66 102,48" fill="none" stroke="${pri}" stroke-width="9" stroke-linecap="round"/><circle cx="102" cy="48" r="6" fill="${acc}" stroke="${INK}" stroke-width="1.8"/></g>
        <g class="rig-torso">
          <g class="limb-leg-l"><rect x="48" y="88" width="12" height="22" rx="5" fill="${pri}" stroke="${INK}" stroke-width="2.3"/></g>
          <g class="limb-leg-r"><rect x="68" y="88" width="12" height="22" rx="5" fill="${dark}" stroke="${INK}" stroke-width="2.3"/></g>
          <path d="M48,54 C40,70 42,92 64,96 C86,92 88,70 80,54 Z" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.5"/>
          <g id="part-head">
            <polygon points="50,34 40,12 60,28" fill="${acc}" stroke="${INK}" stroke-width="2.2"/>
            <polygon points="78,34 88,12 68,28" fill="${acc}" stroke="${INK}" stroke-width="2.2"/>
            <ellipse cx="64" cy="44" rx="19" ry="17" fill="${hi}" stroke="${INK}" stroke-width="2.5"/>
            ${isBack ? '' : `<g id="part-mouth"><path d="M56,54 Q64,58 72,54" fill="none" stroke="${INK}" stroke-width="2.2"/></g>`}
            ${eyes}
          </g>
        </g>
      </g>`;
      break;
    }

    case 'pangolin_hare':
    case 'alley_rat':
    default: {
      const plates = s === 'pangolin_hare'
        ? `<path d="M44,72 Q64,60 84,72 M42,84 Q64,72 86,84" fill="none" stroke="${dark}" stroke-width="3.2"/>`
        : '';
      const teeth = s === 'alley_rat'
        ? `<rect x="60" y="55" width="4" height="6" fill="#fbf7ec" stroke="${INK}" stroke-width="1"/><rect x="64" y="55" width="4" height="6" fill="#fbf7ec" stroke="${INK}" stroke-width="1"/>`
        : '';
      body = `<g ${flip}><g class="rig-torso">
        <g id="part-tail"><path d="M84,88 C108,84 114,60 100,52" fill="none" stroke="${pri}" stroke-width="6.5" stroke-linecap="round"/></g>
        <g class="limb-leg-l"><ellipse cx="52" cy="105" rx="9" ry="5" fill="${pri}" stroke="${INK}" stroke-width="2.1"/></g>
        <g class="limb-leg-r"><ellipse cx="76" cy="105" rx="9" ry="5" fill="${dark}" stroke="${INK}" stroke-width="2.1"/></g>
        <ellipse cx="64" cy="80" rx="22" ry="20" fill="url(#fur-main-${sp.id})" stroke="${INK}" stroke-width="2.4"/>
        ${plates}
        <g id="part-head">
          <path d="M50,36 C42,10 38,8 48,14 L56,34 Z M78,36 C86,10 90,8 80,14 L72,34 Z" fill="${pri}" stroke="${INK}" stroke-width="2.2"/>
          <ellipse cx="64" cy="48" rx="19" ry="16" fill="${hi}" stroke="${INK}" stroke-width="2.3"/>
          ${isBack ? '' : `<g id="part-mouth"><path d="M56,55 Q64,59 72,55" fill="none" stroke="${INK}" stroke-width="2"/>${teeth}</g>`}
          ${eyes}
        </g>
      </g></g>`;
      break;
    }
  }

  const animFallback = body.includes('<animateTransform')
    ? ''
    : '<animateTransform attributeName="transform" type="translate" values="0 0; 0 -2; 0 0" dur="2.2s" repeatCount="indefinite"/>';
  // Subtle cel-shaded sunlight rim aura for crisp v6 figure-ground separation
  const rimGlow = spec.isLegendaryStyle
    ? `<ellipse cx="64" cy="64" rx="46" ry="44" fill="${acc}" opacity="0.14"/>`
    : `<ellipse cx="64" cy="112" rx="28" ry="4.5" fill="${hi}" opacity="0.18"/>`;
  const cheekBlush =
    !isBack && !isSide && (spec.eyeMood === 'bright' || spec.eyeMood === 'derpy')
      ? `<ellipse cx="44" cy="56" rx="4" ry="2.2" fill="#e87a7a" opacity="0.32"/><ellipse cx="84" cy="56" rx="4" ry="2.2" fill="#e87a7a" opacity="0.32"/>`
      : '';
  return `<g class="skin-layer" transform="translate(64 64) scale(${spec.scaleMod}) translate(-64 -64)">${rimGlow}${body}${cheekBlush}${animFallback}</g>${renderWireframeSkeleton(sp.bodyForm, angle)}`;
}
