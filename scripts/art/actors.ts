import { SHARED_ARTICULATED_STYLES, renderWireframeSkeleton } from './silhouettes';

const INK = '#1d211f';

interface ActorStyle {
  fur: string;
  outfit: string;
  accent: string;
  headgear: 'hoodie' | 'labcoat' | 'nursecap' | 'headphones' | 'visor' | 'buckethat' | 'sunhat' | 'headband' | 'beret' | 'crown' | 'none';
  prop: 'bag' | 'clipboard' | 'rod' | 'board' | 'orb' | 'x_vest' | 'crt' | 'none';
  ears: 'fox' | 'bunny' | 'wolf' | 'cat' | 'bear';
}

const ACTOR_STYLES: Record<string, ActorStyle> = {
  player: { fur: '#d97736', outfit: '#c94a29', accent: '#fbf7ec', headgear: 'hoodie', prop: 'bag', ears: 'fox' },
  npc_professor: { fur: '#9ca3af', outfit: '#fbf7ec', accent: '#1d6f8a', headgear: 'labcoat', prop: 'clipboard', ears: 'wolf' },
  npc_nurse: { fur: '#f4c7c3', outfit: '#2c6e49', accent: '#fbf7ec', headgear: 'nursecap', prop: 'none', ears: 'bunny' },
  npc_clerk: { fur: '#c68b59', outfit: '#2c6e49', accent: '#d49a2a', headgear: 'beret', prop: 'bag', ears: 'cat' },
  npc_rival: { fur: '#64748b', outfit: '#232826', accent: '#d49a2a', headgear: 'headphones', prop: 'none', ears: 'cat' },
  npc_collar_grunt: { fur: '#52525b', outfit: '#232826', accent: '#c94a29', headgear: 'visor', prop: 'x_vest', ears: 'wolf' },
  npc_villain_boss: { fur: '#374151', outfit: '#1d211f', accent: '#c94a29', headgear: 'visor', prop: 'x_vest', ears: 'wolf' },
  npc_primal_terminal: { fur: '#232826', outfit: '#1d6f8a', accent: '#d49a2a', headgear: 'none', prop: 'crt', ears: 'cat' },
  npc_angler: { fur: '#8c6d46', outfit: '#1d6f8a', accent: '#d49a2a', headgear: 'buckethat', prop: 'rod', ears: 'bear' },
  npc_surfer: { fur: '#e0a96d', outfit: '#1d6f8a', accent: '#c94a29', headgear: 'none', prop: 'board', ears: 'wolf' },
  npc_hiker: { fur: '#7f5539', outfit: '#588157', accent: '#d49a2a', headgear: 'sunhat', prop: 'bag', ears: 'bear' },
  npc_dojo_fighter: { fur: '#b5651d', outfit: '#fbf7ec', accent: '#c94a29', headgear: 'headband', prop: 'none', ears: 'bear' },
  npc_psychic: { fur: '#7c6f9f', outfit: '#3d405b', accent: '#d49a2a', headgear: 'none', prop: 'orb', ears: 'fox' },
  npc_bio_tamer: { fur: '#a3b18a', outfit: '#3a5a40', accent: '#e9c46a', headgear: 'sunhat', prop: 'clipboard', ears: 'bunny' },
  npc_scientist: { fur: '#94a3b8', outfit: '#eae0c8', accent: '#1d6f8a', headgear: 'labcoat', prop: 'clipboard', ears: 'fox' },
  npc_gym_leader: { fur: '#bc6c25', outfit: '#232826', accent: '#d49a2a', headgear: 'crown', prop: 'none', ears: 'wolf' },
  npc_champion: { fur: '#e6ccb2', outfit: '#9c4221', accent: '#d49a2a', headgear: 'crown', prop: 'none', ears: 'fox' },
  npc_biker_claw: { fur: '#4a4e69', outfit: '#232826', accent: '#d49a2a', headgear: 'headband', prop: 'none', ears: 'wolf' },
  npc_sailor: { fur: '#cbd5e1', outfit: '#1d6f8a', accent: '#fbf7ec', headgear: 'beret', prop: 'rod', ears: 'bear' },
  npc_tech_founder: { fur: '#9c6644', outfit: '#344e41', accent: '#d49a2a', headgear: 'visor', prop: 'clipboard', ears: 'cat' },
  npc_scout_pup: { fur: '#dd9d5a', outfit: '#588157', accent: '#d49a2a', headgear: 'beret', prop: 'bag', ears: 'wolf' },
  npc_bug_snarer: { fur: '#6b705c', outfit: '#a3b18a', accent: '#c94a29', headgear: 'buckethat', prop: 'rod', ears: 'bunny' },
  npc_channeler: { fur: '#8d99ae', outfit: '#3d405b', accent: '#e9c46a', headgear: 'none', prop: 'orb', ears: 'cat' },
  npc_ace_hunter: { fur: '#7f4f24', outfit: '#9c4221', accent: '#fbf7ec', headgear: 'headband', prop: 'bag', ears: 'fox' },
  npc_elder: { fur: '#b7b7a4', outfit: '#6b705c', accent: '#d49a2a', headgear: 'sunhat', prop: 'none', ears: 'bear' },
  npc_citizen_m1: { fur: '#c68b59', outfit: '#1d6f8a', accent: '#fbf7ec', headgear: 'none', prop: 'bag', ears: 'wolf' },
  npc_citizen_f1: { fur: '#dda15e', outfit: '#c94a29', accent: '#fbf7ec', headgear: 'beret', prop: 'none', ears: 'fox' },
  npc_citizen_m2: { fur: '#8d6e63', outfit: '#2c6e49', accent: '#d49a2a', headgear: 'none', prop: 'none', ears: 'bear' },
  npc_citizen_f2: { fur: '#d4a373', outfit: '#8c3b4a', accent: '#fbf7ec', headgear: 'none', prop: 'bag', ears: 'bunny' },
};

function drawEars(ears: ActorStyle['ears'], fur: string): string {
  if (ears === 'bunny') {
    return `<ellipse cx="49" cy="20" rx="5.5" ry="14" fill="${fur}" stroke="${INK}" stroke-width="2.2"/><ellipse cx="79" cy="20" rx="5.5" ry="14" fill="${fur}" stroke="${INK}" stroke-width="2.2"/>`;
  }
  if (ears === 'bear') {
    return `<circle cx="46" cy="30" r="8" fill="${fur}" stroke="${INK}" stroke-width="2.2"/><circle cx="82" cy="30" r="8" fill="${fur}" stroke="${INK}" stroke-width="2.2"/>`;
  }
  if (ears === 'cat') {
    return `<polygon points="46,34 40,16 58,28" fill="${fur}" stroke="${INK}" stroke-width="2.2"/><polygon points="82,34 88,16 70,28" fill="${fur}" stroke="${INK}" stroke-width="2.2"/>`;
  }
  return `<polygon points="46,34 36,12 58,27" fill="${fur}" stroke="${INK}" stroke-width="2.2"/><polygon points="82,34 92,12 70,27" fill="${fur}" stroke="${INK}" stroke-width="2.2"/>`;
}

function drawHeadgear(style: ActorStyle, isBack: boolean): string {
  if (style.headgear === 'nursecap') {
    return `<path d="M46,30 L82,30 L78,18 L50,18 Z" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/>${isBack ? '' : `<rect x="61" y="20" width="6" height="8" fill="#c94a29"/><rect x="59" y="22" width="10" height="4" fill="#c94a29"/>`}`;
  }
  if (style.headgear === 'buckethat') {
    return `<path d="M40,34 L88,34 L82,22 L46,22 Z" fill="#d49a2a" stroke="${INK}" stroke-width="2"/><rect x="34" y="33" width="60" height="5" rx="2.5" fill="#9c4221" stroke="${INK}" stroke-width="1.8"/>`;
  }
  if (style.headgear === 'sunhat') {
    return `<ellipse cx="64" cy="32" rx="30" ry="6" fill="#d4a373" stroke="${INK}" stroke-width="2"/><path d="M48,32 L80,32 L76,20 L52,20 Z" fill="#e9c46a" stroke="${INK}" stroke-width="2"/>`;
  }
  if (style.headgear === 'headphones') {
    return `<path d="M44,44 C42,18 86,18 84,44" fill="none" stroke="${style.accent}" stroke-width="4.5"/><rect x="38" y="38" width="9" height="14" rx="3" fill="${INK}"/><rect x="81" y="38" width="9" height="14" rx="3" fill="${INK}"/>`;
  }
  if (style.headgear === 'visor' && !isBack) {
    return `<rect x="46" y="38" width="36" height="9" rx="3" fill="${INK}" stroke="${style.accent}" stroke-width="1.8"/>`;
  }
  if (style.headgear === 'headband') {
    return `<rect x="44" y="30" width="40" height="6" rx="2" fill="${style.accent}" stroke="${INK}" stroke-width="1.6"/>`;
  }
  if (style.headgear === 'beret') {
    return `<ellipse cx="60" cy="26" rx="22" ry="8" fill="${style.accent}" stroke="${INK}" stroke-width="2"/>`;
  }
  if (style.headgear === 'crown') {
    return `<polygon points="48,30 52,18 60,26 64,14 68,26 76,18 80,30" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>`;
  }
  if (style.headgear === 'labcoat' && !isBack) {
    return `<rect x="48" y="39" width="13" height="8" rx="2" fill="none" stroke="${INK}" stroke-width="2"/><rect x="67" y="39" width="13" height="8" rx="2" fill="none" stroke="${INK}" stroke-width="2"/><line x1="61" y1="43" x2="67" y2="43" stroke="${INK}" stroke-width="2"/>`;
  }
  return '';
}

function drawProp(style: ActorStyle): string {
  if (style.prop === 'clipboard') {
    return `<rect x="82" y="64" width="14" height="18" rx="2" fill="#d4a373" stroke="${INK}" stroke-width="1.8"/><rect x="85" y="68" width="8" height="10" fill="#fbf7ec"/>`;
  }
  if (style.prop === 'rod') {
    return `<line x1="90" y1="88" x2="112" y2="28" stroke="#6c584c" stroke-width="3.5" stroke-linecap="round"/><line x1="112" y1="28" x2="112" y2="70" stroke="#1d6f8a" stroke-width="1.4"/>`;
  }
  if (style.prop === 'board') {
    return `<ellipse cx="98" cy="70" rx="10" ry="30" transform="rotate(14 98 70)" fill="#d49a2a" stroke="${INK}" stroke-width="2.2"/><line x1="98" y1="44" x2="98" y2="96" transform="rotate(14 98 70)" stroke="#c94a29" stroke-width="3"/>`;
  }
  if (style.prop === 'orb') {
    return `<circle cx="96" cy="70" r="9" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>`;
  }
  if (style.prop === 'bag') {
    return `<rect x="30" y="70" width="14" height="18" rx="4" fill="#9c4221" stroke="${INK}" stroke-width="2"/>`;
  }
  if (style.prop === 'x_vest') {
    return `<path d="M52,68 L76,90 M76,68 L52,90" stroke="#c94a29" stroke-width="4" stroke-linecap="round"/>`;
  }
  return '';
}

export function generateActorQwenSvg(actorId: string): string {
  const style = ACTOR_STYLES[actorId] ?? ACTOR_STYLES.npc_citizen_m1;

  if (style.prop === 'crt') {
    const crtBody = (dir: 'front' | 'back' | 'left' | 'right') => `<g class="angle-view angle-${dir}">
      <g class="skin-layer">
        <rect x="26" y="24" width="76" height="62" rx="12" fill="#232826" stroke="#d49a2a" stroke-width="4"/>
        <rect x="34" y="32" width="60" height="46" rx="8" fill="#1d6f8a"/>
        ${dir === 'back' ? `<circle cx="64" cy="55" r="10" fill="#232826"/>` : `<ellipse cx="64" cy="54" rx="16" ry="11" fill="#c94a29"/><rect x="61" y="44" width="6" height="20" fill="#fbf7ec"/>`}
        <rect x="52" y="88" width="24" height="18" rx="4" fill="#374151" stroke="${INK}" stroke-width="2.5"/>
      </g>
      ${renderWireframeSkeleton('Anthro', dir)}
    </g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-actor-id="${actorId}" data-angle="front" data-wireframe="false" data-state="idle">
      <defs><style>${SHARED_ARTICULATED_STYLES}</style></defs>
      <g class="rig-root">
        <ellipse cx="64" cy="112" rx="24" ry="5" fill="#1d211f" opacity="0.35"/>
        ${crtBody('front')}${crtBody('back')}${crtBody('left')}${crtBody('right')}
      </g>
    </svg>`;
  }

  const mkView = (dir: 'front' | 'back' | 'left' | 'right') => {
    const isBack = dir === 'back';
    const isSide = dir === 'left' || dir === 'right';
    const flip = dir === 'right' ? 'transform="translate(128 0) scale(-1 1)"' : '';
    const eyes = isBack
      ? ''
      : isSide
      ? `<circle cx="50" cy="43" r="3" fill="${INK}"/><circle cx="49" cy="42" r="1" fill="#fff"/>`
      : `<circle cx="55" cy="43" r="3" fill="${INK}"/><circle cx="73" cy="43" r="3" fill="${INK}"/><circle cx="54" cy="42" r="1" fill="#fff"/><circle cx="72" cy="42" r="1" fill="#fff"/>`;
    return `<g class="angle-view angle-${dir}" ${flip}>
      <g class="skin-layer">
        <g id="part-tail"><path d="M76,88 C98,86 106,66 94,58 C86,66 82,76 72,84 Z" fill="${style.fur}" stroke="${INK}" stroke-width="2.2"/><animateTransform attributeName="transform" type="rotate" values="-5 74 86; 7 74 86; -5 74 86" dur="1.15s" repeatCount="indefinite"/></g>
        <g class="limb-leg-l"><rect x="49" y="92" width="11" height="19" rx="4.5" fill="#374151" stroke="${INK}" stroke-width="2.1"/></g>
        <g class="limb-leg-r"><rect x="68" y="92" width="11" height="19" rx="4.5" fill="#1f2937" stroke="${INK}" stroke-width="2.1"/></g>
        <g class="rig-torso">
          <rect x="44" y="60" width="40" height="36" rx="9" fill="${style.outfit}" stroke="${INK}" stroke-width="2.4"/>
          ${isBack ? '' : `<rect x="57" y="62" width="14" height="30" rx="3" fill="${style.accent}" opacity="0.88"/>`}
          <g class="limb-arm-l"><rect x="34" y="64" width="10" height="22" rx="4.5" fill="${style.outfit}" stroke="${INK}" stroke-width="2.1"/></g>
          <g class="limb-arm-r"><rect x="84" y="64" width="10" height="22" rx="4.5" fill="${style.outfit}" stroke="${INK}" stroke-width="2.1"/></g>
          ${drawProp(style)}
          <g id="part-head">
            <g id="part-ears">${drawEars(style.ears, style.fur)}</g>
            <ellipse cx="64" cy="44" rx="19" ry="17" fill="${style.fur}" stroke="${INK}" stroke-width="2.4"/>
            ${drawHeadgear(style, isBack)}
            ${eyes}
          </g>
        </g>
      </g>
      ${renderWireframeSkeleton('Anthro', dir)}
    </g>`;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-actor-id="${actorId}" data-angle="front" data-wireframe="false" data-state="idle">
    <defs><style>${SHARED_ARTICULATED_STYLES}</style></defs>
    <g class="rig-root">
      <ellipse cx="64" cy="113" rx="26" ry="5.5" fill="${INK}" opacity="0.35"/>
      ${mkView('front')}${mkView('back')}${mkView('left')}${mkView('right')}
    </g>
  </svg>`;
}
