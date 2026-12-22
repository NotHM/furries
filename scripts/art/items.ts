import type { ItemDef } from '../../src/types/core';

const INK = '#1d211f';

function typeAccent(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('ember') || n.includes('fire') || n.includes('flame')) return '#c94a29';
  if (n.includes('water') || n.includes('bubble') || n.includes('hydro') || n.includes('scald')) return '#1d6f8a';
  if (n.includes('leaf') || n.includes('drain') || n.includes('bloom') || n.includes('solar') || n.includes('spore')) return '#2c6e49';
  if (n.includes('spark') || n.includes('thunder') || n.includes('volt') || n.includes('discharge')) return '#d49a2a';
  if (n.includes('ice') || n.includes('blizzard')) return '#3b82a6';
  if (n.includes('psy') || n.includes('calm')) return '#8c3b4a';
  if (n.includes('rock') || n.includes('stone') || n.includes('earth') || n.includes('dig') || n.includes('bulldoze')) return '#9c4221';
  if (n.includes('toxic') || n.includes('sludge') || n.includes('shadow')) return '#5b4b6b';
  return '#6b705c';
}

export function generateItemQwenSvg(item: ItemDef): string {
  let glyph = '';
  let bg = '#f5efe0';
  let border = '#9c8f73';

  // 1. Six Zero-Ball SF Recruitment Perks (Zero Pokeballs, zero Bond Collars!)
  if (item.id === 'capture_pod') {
    // Punk Zine Squad Invite Flyer
    bg = '#fbf7ec'; border = '#c94a29';
    glyph = `<rect x="14" y="10" width="36" height="44" rx="3" transform="rotate(-4 32 32)" fill="#f5efe0" stroke="${INK}" stroke-width="2.6"/>
      <rect x="19" y="16" width="26" height="8" rx="1.5" transform="rotate(-4 32 32)" fill="#c94a29"/>
      <circle cx="32" cy="36" r="5" fill="#1d6f8a"/><circle cx="27" cy="30" r="2.2" fill="#1d6f8a"/><circle cx="32" cy="28" r="2.2" fill="#1d6f8a"/><circle cx="37" cy="30" r="2.2" fill="#1d6f8a"/>
      <line x1="20" y1="46" x2="42" y2="45" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
  } else if (item.id === 'great_pod') {
    // Artisanal Treat Bento Box
    bg = '#eae0c8'; border = '#2c6e49';
    glyph = `<rect x="10" y="20" width="44" height="32" rx="5" fill="#9c4221" stroke="${INK}" stroke-width="2.6"/>
      <rect x="10" y="20" width="44" height="10" rx="3" fill="#c94a29" stroke="${INK}" stroke-width="2.4"/>
      <rect x="29" y="18" width="6" height="36" fill="#d49a2a" stroke="${INK}" stroke-width="1.8"/>
      <path d="M32,18 C24,10 18,16 26,20 M32,18 C40,10 46,16 38,20" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>`;
  } else if (item.id === 'ultra_pod') {
    // Holographic VIP Con Lanyard
    bg = '#eef3f5'; border = '#1d6f8a';
    glyph = `<path d="M24,6 L32,20 L40,6" fill="none" stroke="#c94a29" stroke-width="4" stroke-linecap="round"/>
      <rect x="16" y="20" width="32" height="38" rx="4" fill="#1d6f8a" stroke="${INK}" stroke-width="2.6"/>
      <rect x="20" y="26" width="24" height="14" rx="2" fill="#fbf7ec"/>
      <text x="32" y="36" text-anchor="middle" font-family="monospace" font-weight="900" font-size="9" fill="#c94a29">VIP</text>
      <circle cx="32" cy="48" r="4" fill="#d49a2a"/>`;
  } else if (item.id === 'master_pod') {
    // Mythical Rent-Controlled SF Lease Scroll + Brass Key
    bg = '#f8f0d8'; border = '#d49a2a';
    glyph = `<rect x="16" y="10" width="32" height="44" rx="4" fill="#fbf7ec" stroke="${INK}" stroke-width="2.6"/>
      <rect x="13" y="8" width="38" height="7" rx="3" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>
      <rect x="13" y="49" width="38" height="7" rx="3" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>
      <line x1="22" y1="22" x2="42" y2="22" stroke="${INK}" stroke-width="2"/><line x1="22" y1="29" x2="38" y2="29" stroke="${INK}" stroke-width="2"/>
      <circle cx="32" cy="40" r="6" fill="#c94a29" stroke="${INK}" stroke-width="2"/>`;
  } else if (item.id === 'safari_pod') {
    // Trail Mix Pouch
    bg = '#eef2ea'; border = '#2c6e49';
    glyph = `<path d="M16,14 L48,14 L44,54 L20,54 Z" fill="#a3b18a" stroke="${INK}" stroke-width="2.6"/>
      <rect x="16" y="14" width="32" height="7" fill="#588157" stroke="${INK}" stroke-width="2"/>
      <polygon points="32,26 42,40 22,40" fill="#2c6e49" stroke="${INK}" stroke-width="1.8"/>
      <rect x="30" y="40" width="4" height="6" fill="#7f5539"/>`;
  } else if (item.id === 'primal_net') {
    // Kelp-Silk Bandana
    bg = '#e6f0ef'; border = '#1d6f8a';
    glyph = `<path d="M10,20 L54,20 L32,54 Z" fill="#2c6e49" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M18,24 L46,24 L32,44 Z" fill="#1d6f8a" opacity="0.65"/>
      <line x1="12" y1="20" x2="52" y2="20" stroke="#d49a2a" stroke-width="3"/>`;
  }
  // 2. Iconic Bay Drinks & Foods
  else if (item.id === 'potion' || item.id === 'hyper_potion') {
    glyph = `<polygon points="18,18 46,18 42,56 22,56" fill="${item.id === 'potion' ? '#1d6f8a' : '#7f4f24'}" stroke="${INK}" stroke-width="2.6"/>
      <rect x="16" y="14" width="32" height="6" rx="2" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/>
      <rect x="20" y="30" width="24" height="12" fill="#fbf7ec" opacity="0.85"/>`;
  } else if (item.id === 'boba_elixir' || item.id === 'super_potion') {
    glyph = `<polygon points="18,18 46,18 42,56 22,56" fill="#588157" stroke="${INK}" stroke-width="2.6"/>
      <rect x="29" y="4" width="6" height="18" fill="#c94a29" stroke="${INK}" stroke-width="2"/>
      <circle cx="27" cy="48" r="3" fill="${INK}"/><circle cx="35" cy="50" r="3" fill="${INK}"/><circle cx="31" cy="43" r="3" fill="${INK}"/>`;
  } else if (item.id === 'mission_burrito' || item.id === 'thaw_spray') {
    glyph = `<rect x="8" y="20" width="48" height="24" rx="10" fill="#cbd5e1" stroke="${INK}" stroke-width="2.6"/>
      <path d="M18,20 L26,44 M34,20 L42,44" stroke="#64748b" stroke-width="2"/>
      <circle cx="14" cy="32" r="6" fill="#c94a29" stroke="${INK}" stroke-width="2"/><circle cx="13" cy="30" r="2.4" fill="#2c6e49"/>`;
  } else if (item.id === 'sourdough_loaf' || item.id === 'max_potion') {
    glyph = `<ellipse cx="32" cy="36" rx="24" ry="16" fill="#d49a2a" stroke="${INK}" stroke-width="2.6"/>
      <path d="M20,26 L26,38 M32,23 L36,38 M44,26 L46,38" stroke="#7f5539" stroke-width="2.6" stroke-linecap="round"/>`;
  } else if (item.id === 'repel_spray' || item.id === 'super_repel' || item.id === 'max_repel') {
    glyph = `<rect x="20" y="18" width="24" height="36" rx="4" fill="#232826" stroke="${INK}" stroke-width="2.5"/>
      <rect x="25" y="10" width="14" height="8" rx="2" fill="#c94a29" stroke="${INK}" stroke-width="2"/>
      <rect x="23" y="30" width="18" height="12" fill="#d49a2a"/>`;
  } else if (item.id === 'escape_rope') {
    // Waymo SUV
    glyph = `<rect x="10" y="28" width="44" height="18" rx="5" fill="#fbf7ec" stroke="${INK}" stroke-width="2.6"/>
      <path d="M18,28 L24,16 L40,16 L46,28 Z" fill="#1d6f8a" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="32" cy="12" r="4" fill="#232826"/><circle cx="20" cy="46" r="5.5" fill="#232826"/><circle cx="44" cy="46" r="5.5" fill="#232826"/>`;
  } else if (item.id === 'relic_brawn_wrap') {
    // Striped Coding Socks
    glyph = `<path d="M20,10 L36,10 L36,40 L48,46 L44,54 L20,44 Z" fill="#f4c7c3" stroke="${INK}" stroke-width="2.4"/>
      <line x1="20" y1="18" x2="36" y2="18" stroke="#1d6f8a" stroke-width="4"/><line x1="20" y1="28" x2="36" y2="28" stroke="#fbf7ec" stroke-width="4"/><line x1="20" y1="38" x2="36" y2="38" stroke="#1d6f8a" stroke-width="4"/>`;
  } else if (item.id === 'relic_alien_cell') {
    // RAM Crisps bag
    glyph = `<rect x="14" y="10" width="36" height="44" rx="4" fill="#1d6f8a" stroke="${INK}" stroke-width="2.6"/>
      <rect x="20" y="22" width="24" height="14" rx="2" fill="#232826" stroke="#d49a2a" stroke-width="2"/>
      <line x1="24" y1="29" x2="40" y2="29" stroke="#2c6e49" stroke-width="3"/>`;
  } else if (item.id === 'relic_frost_scale') {
    // Shorkie Plush
    glyph = `<path d="M12,34 C22,18 46,18 54,34 C46,48 22,48 12,34 Z" fill="#3b82a6" stroke="${INK}" stroke-width="2.4"/>
      <polygon points="30,22 36,10 40,22" fill="#3b82a6" stroke="${INK}" stroke-width="2"/>
      <path d="M16,38 Q32,44 48,38" fill="none" stroke="#fbf7ec" stroke-width="4"/>
      <circle cx="44" cy="30" r="2.2" fill="${INK}"/>`;
  } else if (item.evolutionStone) {
    const col = item.id.includes('ember') ? '#c94a29' : item.id.includes('tide') ? '#1d6f8a' : item.id.includes('volt') ? '#d49a2a' : item.id.includes('flora') ? '#2c6e49' : '#6d597a';
    glyph = `<polygon points="32,6 52,24 44,56 20,56 12,24" fill="${col}" stroke="${INK}" stroke-width="2.6"/>
      <polygon points="32,14 42,26 32,48 22,26" fill="#fbf7ec" opacity="0.45"/>`;
  } else if (item.rareLevelUp) {
    // Suspicious Protein Cookie
    glyph = `<circle cx="32" cy="32" r="22" fill="#c68b59" stroke="${INK}" stroke-width="2.6"/>
      <circle cx="24" cy="24" r="3.5" fill="#3d2c2e"/><circle cx="39" cy="28" r="3.5" fill="#3d2c2e"/><circle cx="28" cy="40" r="3.5" fill="#3d2c2e"/><circle cx="42" cy="42" r="2.8" fill="#3d2c2e"/>`;
  } else if (item.category === 'TM' || item.category === 'HM') {
    const col = item.category === 'HM' ? '#1d6f8a' : typeAccent(item.name);
    bg = '#eae0c8'; border = col;
    glyph = `<circle cx="32" cy="32" r="23" fill="${col}" stroke="${INK}" stroke-width="2.6"/>
      <circle cx="32" cy="32" r="14" fill="none" stroke="#fbf7ec" stroke-width="2" stroke-dasharray="5 3"/>
      <circle cx="32" cy="32" r="7" fill="#f5efe0" stroke="${INK}" stroke-width="2"/>`;
  } else if (item.category === 'KEY') {
    bg = '#f8f0d8'; border = '#b57b14';
    if (item.id.startsWith('key_primal_chip_')) {
      const idx = Number(item.id.split('_').pop()) || 1;
      const cols = ['#7f5539', '#1d6f8a', '#d49a2a', '#2c6e49', '#6d597a', '#8c3b4a', '#c94a29', '#232826'];
      const col = cols[(idx - 1) % cols.length];
      glyph = `<polygon points="32,6 54,20 46,52 18,52 10,20" fill="${col}" stroke="${INK}" stroke-width="2.6"/><circle cx="32" cy="30" r="9" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>`;
    } else if (item.id.includes('bike')) {
      glyph = `<circle cx="18" cy="42" r="10" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="46" cy="42" r="10" fill="none" stroke="${INK}" stroke-width="3"/><path d="M18,42 L30,24 L46,42 L26,42 Z" fill="none" stroke="#c94a29" stroke-width="3"/>`;
    } else if (item.id.includes('rod')) {
      glyph = `<path d="M10,54 L46,12" stroke="#7f5539" stroke-width="4" stroke-linecap="round"/><path d="M46,12 L46,42 C46,48 38,48 38,42" fill="none" stroke="#1d6f8a" stroke-width="2.4"/>`;
    } else {
      glyph = `<rect x="14" y="12" width="36" height="40" rx="5" fill="#d49a2a" stroke="${INK}" stroke-width="2.6"/><circle cx="32" cy="30" r="10" fill="#1d6f8a" stroke="${INK}" stroke-width="2"/>`;
    }
  } else if (item.category === 'RELIC') {
    const col = typeAccent(item.name);
    bg = '#eae0c8'; border = col;
    glyph = `<polygon points="32,8 52,32 32,56 12,32" fill="${col}" stroke="${INK}" stroke-width="2.6"/><circle cx="32" cy="32" r="8" fill="#d49a2a" stroke="${INK}" stroke-width="2"/>`;
  } else {
    const col = item.curesStatus ? '#1d6f8a' : item.statBoost ? '#c94a29' : '#2c6e49';
    glyph = `<rect x="24" y="8" width="16" height="10" rx="2" fill="#d49a2a" stroke="${INK}" stroke-width="2.4"/>
      <path d="M18,22 L46,22 L50,52 C50,56 46,58 32,58 C18,58 14,56 14,52 Z" fill="${col}" stroke="${INK}" stroke-width="2.6"/>
      <rect x="21" y="34" width="22" height="10" rx="2" fill="#fbf7ec"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" data-qwen-svg="1.0" data-item-id="${item.id}">
  <rect x="2" y="2" width="60" height="60" rx="12" fill="${bg}" stroke="${border}" stroke-width="2.5"/>
  ${glyph}
</svg>`;
}
