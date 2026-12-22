import React from 'react';

interface BattleBackdropProps {
  zoneId?: string;
  biome?: string;
  isXTeam?: boolean;
}

/**
 * 10 Distinct Scenic Daylight SF Bay SVG Battle Arenas!
 */
export const BattleBackdrop: React.FC<BattleBackdropProps> = ({ zoneId = '', biome = 'TOWN', isXTeam = false }) => {
  if (isXTeam) {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <defs>
          <linearGradient id="arena-x" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9c4221" />
            <stop offset="100%" stopColor="#d49a2a" />
          </linearGradient>
        </defs>
        <rect width="320" height="124" fill="url(#arena-x)" />
        <rect x="20" y="54" width="26" height="70" fill="#232826" opacity="0.55" />
        <rect x="52" y="38" width="22" height="86" fill="#232826" opacity="0.55" />
        <polygon points="150,124 160,18 170,124" fill="#232826" opacity="0.55" />
        <rect x="220" y="48" width="38" height="76" fill="#232826" opacity="0.55" />
        <rect y="124" width="320" height="96" fill="#eae0c8" />
        <rect y="124" width="320" height="4" fill="#c94a29" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#d49a2a" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#d49a2a" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Alcatraz Geothermal Volcanic
  if (zoneId.includes('alcatraz')) {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="122" fill="#e8b89b" />
        <polygon points="20,122 90,60 155,122" fill="#706257" />
        <polygon points="180,122 250,48 310,122" fill="#5c524a" />
        <rect y="122" width="320" height="98" fill="#8f8579" />
        <circle cx="62" cy="80" r="8" fill="#fbf7ec" opacity="0.5" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#b8afa0" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#b8afa0" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Golden Gate / Bay Bridge Span
  if (biome === 'BRIDGE' || zoneId.includes('route_16') || zoneId.includes('route_04')) {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <defs>
          <linearGradient id="arena-br" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#64a6bd" />
            <stop offset="100%" stopColor="#dcecf0" />
          </linearGradient>
        </defs>
        <rect width="320" height="122" fill="url(#arena-br)" />
        <rect x="64" y="28" width="12" height="94" fill="#c94a29" stroke="#1d211f" strokeWidth="1.5" />
        <rect x="244" y="28" width="12" height="94" fill="#c94a29" stroke="#1d211f" strokeWidth="1.5" />
        <path d="M0,98 Q70,30 160,96 Q250,30 320,98" fill="none" stroke="#c94a29" strokeWidth="3" />
        <rect y="122" width="320" height="98" fill="#c79968" />
        <rect y="122" width="320" height="6" fill="#9c4221" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#eae0c8" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#eae0c8" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Muir Woods / Redwood Forest
  if (biome === 'FOREST') {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="122" fill="#d4ebd1" />
        {[18, 62, 118, 178, 232, 286].map((tx) => (
          <g key={tx}>
            <rect x={tx} y="16" width="14" height="106" fill="#7a5438" />
            <polygon points={`${tx - 16},68 ${tx + 7},4 ${tx + 30},68`} fill="#2c6e49" />
          </g>
        ))}
        <rect y="122" width="320" height="98" fill="#5f9e6f" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#8cc991" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#8cc991" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Pacific Coast / Ocean Beach / Embarcadero Waterfront
  if (biome === 'COAST') {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="90" fill="#8cc6d6" />
        <rect y="90" width="320" height="32" fill="#1d6f8a" />
        <path d="M0,104 Q40,98 80,104 T160,104 T240,104 T320,104" stroke="#fbf7ec" strokeWidth="2" fill="none" opacity="0.6" />
        <circle cx="268" cy="36" r="18" fill="#f5e6a3" opacity="0.9" />
        <rect y="122" width="320" height="98" fill="#f0dfa8" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#eae0c8" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#eae0c8" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Cave / Tunnel
  if (biome === 'CAVE') {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="122" fill="#5c554c" />
        <polygon points="0,0 44,0 24,52" fill="#3d3932" />
        <polygon points="104,0 148,0 124,42" fill="#3d3932" />
        <polygon points="220,0 278,0 248,54" fill="#3d3932" />
        <rect y="122" width="320" height="98" fill="#8a8175" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#b5ad9e" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#b5ad9e" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Tech / Salesforce Tower / Reactor
  if (biome === 'TECH') {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="122" fill="#c6dce3" />
        <rect x="44" y="34" width="34" height="88" fill="#5e7f8c" />
        <rect x="140" y="14" width="40" height="108" fill="#1d6f8a" />
        <rect x="236" y="42" width="44" height="80" fill="#6b8085" />
        <rect y="122" width="320" height="98" fill="#d8d3c5" />
        <line x1="0" y1="122" x2="320" y2="122" stroke="#1d211f" strokeWidth="2" opacity="0.35" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#f5efe0" stroke="#1d6f8a" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#f5efe0" stroke="#1d6f8a" strokeWidth="3" />
      </svg>
    );
  }

  // Coliseum (Mt. Tam Apex Spire)
  if (biome === 'COLISEUM') {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="122" fill="#c49a9e" />
        <path d="M0,122 L80,58 L160,92 L240,48 L320,122 Z" fill="#8c3b4a" opacity="0.4" />
        <ellipse cx="160" cy="40" rx="95" ry="12" fill="none" stroke="#d49a2a" strokeWidth="4" />
        <rect y="122" width="320" height="98" fill="#dcd3c0" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#eae0c8" stroke="#8c3b4a" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#eae0c8" stroke="#8c3b4a" strokeWidth="3" />
      </svg>
    );
  }

  // Twin Peaks / City Skyline
  if (biome === 'CITY' || zoneId.includes('twinpeaks')) {
    return (
      <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
        <rect width="320" height="122" fill="#b4d6e0" />
        <path d="M150,122 L160,16 L170,122 M152,58 L168,58 M154,84 L166,84" stroke="#c94a29" strokeWidth="3" fill="none" />
        <rect x="28" y="72" width="26" height="50" fill="#c94a29" />
        <rect x="60" y="64" width="26" height="58" fill="#d49a2a" />
        <rect x="234" y="68" width="28" height="54" fill="#1d6f8a" />
        <rect y="122" width="320" height="98" fill="#dcd3be" />
        <ellipse cx="234" cy="130" rx="64" ry="18" fill="#f5efe0" stroke="#1d211f" strokeWidth="3" />
        <ellipse cx="88" cy="196" rx="76" ry="20" fill="#f5efe0" stroke="#1d211f" strokeWidth="3" />
      </svg>
    );
  }

  // Default Pacifica / Daylight Town Meadow
  return (
    <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
      <defs>
        <linearGradient id="arena-town" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#77b3c7" />
          <stop offset="100%" stopColor="#e2f0f2" />
        </linearGradient>
      </defs>
      <rect width="320" height="122" fill="url(#arena-town)" />
      <path d="M0,122 L54,82 L116,112 L192,70 L264,108 L320,86 L320,122 Z" fill="#2c6e49" opacity="0.38" />
      <rect y="122" width="320" height="98" fill="#6fa676" />
      <line x1="0" y1="122" x2="320" y2="122" stroke="#1d211f" strokeWidth="2" opacity="0.35" />
      <ellipse cx="234" cy="130" rx="64" ry="18" fill="#a7d6a5" stroke="#2c6e49" strokeWidth="3" />
      <ellipse cx="88" cy="196" rx="76" ry="20" fill="#a7d6a5" stroke="#2c6e49" strokeWidth="3" />
    </svg>
  );
};
