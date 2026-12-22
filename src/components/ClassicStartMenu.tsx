import React, { useEffect, useState } from 'react';

export type StartMenuAction =
  | 'FURRIDEX'
  | 'SQUAD'
  | 'BAG'
  | 'TRAINER_CARD'
  | 'QUESTS'
  | 'SAVE'
  | 'SF_MAP'
  | 'MESH'
  | 'OPTIONS'
  | 'TITLE'
  | 'EXIT';

interface ClassicStartMenuProps {
  playerName: string;
  activeQuestCount: number;
  meshPeerCount: number;
  onSelect: (action: StartMenuAction) => void;
  onClose: () => void;
}

/**
 * Classic Handheld Right-Side Start Menu Drawer
 * Double-bordered parchment card with crisp `>` selection cursor and keyboard/touch navigation.
 */
export const ClassicStartMenu: React.FC<ClassicStartMenuProps> = ({
  playerName,
  activeQuestCount,
  meshPeerCount,
  onSelect,
  onClose,
}) => {
  const items: Array<{ id: StartMenuAction; label: string; badge?: string; desc: string }> = [
    { id: 'FURRIDEX', label: 'FURRIDEX', desc: 'Inspect all 151 species & vibes.' },
    { id: 'SQUAD', label: 'SQUAD', desc: 'Manage party, Loft rooms & Den Camp.' },
    { id: 'BAG', label: 'BAG', desc: 'Flyers, snacks, relics, TMs & key items.' },
    { id: 'TRAINER_CARD', label: playerName.toUpperCase(), desc: 'View your SF Bay Trainer Card & Badges.' },
    {
      id: 'QUESTS',
      label: 'QUESTS',
      badge: activeQuestCount > 0 ? String(activeQuestCount) : undefined,
      desc: 'Track active Bay bounties & rewards.',
    },
    { id: 'SAVE', label: 'SAVE', desc: 'Save to slots 1-3 or export a .json file.' },
    { id: 'SF_MAP', label: 'SF MAP', desc: 'View the Bay Area trail chart.' },
    {
      id: 'MESH',
      label: 'MESH',
      badge: meshPeerCount > 0 ? String(meshPeerCount) : undefined,
      desc: 'Local Bluetooth co-op quests & chat.',
    },
    { id: 'OPTIONS', label: 'OPTION', desc: 'Audio, voices, CRT, auto-save & backup.' },
    { id: 'TITLE', label: 'TITLE', desc: 'Return to the title menu.' },
    { id: 'EXIT', label: 'EXIT', desc: 'Close this menu and keep exploring.' },
  ];

  const [cursor, setCursor] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setCursor((i) => (i + 1) % items.length);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setCursor((i) => (i - 1 + items.length) % items.length);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const chosen = items[cursor];
        if (chosen.id === 'EXIT') onClose();
        else onSelect(chosen.id);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cursor, items.length, onClose, onSelect]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1d211f]/55 flex items-start justify-end p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-60 max-w-full flex flex-col gap-2"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          role="menu"
          aria-label="Classic Start Menu"
          className="rpg-parchment rounded-xl p-1.5 space-y-0.5 shadow-xl"
        >
          {items.map((item, idx) => {
            const active = idx === cursor;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                data-start-menu-item={item.id}
                onMouseEnter={() => setCursor(idx)}
                onClick={() => (item.id === 'EXIT' ? onClose() : onSelect(item.id))}
                className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-black tracking-wider flex items-center justify-between border-2 transition ${
                  active
                    ? 'bg-[#eae0c8] border-[#1d211f] text-[#1d211f]'
                    : 'bg-transparent border-transparent text-[#3f3b33] hover:bg-[#f0e7d1]'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  <span className={`text-[#c94a29] w-2.5 inline-block ${active ? 'opacity-100' : 'opacity-0'}`}>
                    &gt;
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-[#c94a29] text-[#fbf7ec]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Classic Bottom Description Box */}
        <div className="rpg-parchment rounded-lg px-3 py-2 text-[11px] font-bold text-[#1d211f] leading-snug">
          {items[cursor]?.desc}
        </div>
      </div>
    </div>
  );
};
