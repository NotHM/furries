import React from 'react';
import {
  Backpack,
  Bluetooth,
  BookOpen,
  DoorOpen,
  Gift,
  Home,
  Map,
  MessageCircle,
  ScrollText,
} from 'lucide-react';

interface MobileNavDockProps {
  onOpenChat: () => void;
  onOpenMesh: () => void;
  onOpenMap: () => void;
  onOpenBag: () => void;
  onOpenVault: () => void;
  onOpenDex: () => void;
  onOpenQuests?: () => void;
  onCollectCampLoot?: () => void;
  onExitInterior?: () => void;
  isInsideBuilding?: boolean;
  nearbyNpcName?: string;
  meshPeerCount: number;
  campLootCount?: number;
  activeQuestCount?: number;
}

/**
 * Pure Mobile-First Cartridge Navigation Dock
 * Players tap anywhere on the map to pathfind/walk, swipe/drag to steer, and tap doors/NPCs directly.
 */
export const MobileGamepadControls: React.FC<MobileNavDockProps> = ({
  onOpenChat,
  onOpenMesh,
  onOpenMap,
  onOpenBag,
  onOpenVault,
  onOpenDex,
  onOpenQuests,
  onCollectCampLoot,
  onExitInterior,
  isInsideBuilding,
  nearbyNpcName,
  meshPeerCount,
  campLootCount = 0,
  activeQuestCount = 0,
}) => {
  return (
    <div className="space-y-1.5">
      {/* Contextual Floating Action Pill */}
      <div className="flex items-center gap-1.5">
        {isInsideBuilding && onExitInterior ? (
          <button
            type="button"
            onClick={onExitInterior}
            className="flex-1 py-2 px-3 rounded-lg bg-[#c94a29] hover:bg-[#b53f21] border-2 border-[#1d211f] text-[#fbf7ec] font-black text-xs flex items-center justify-center gap-1.5 shadow"
          >
            <DoorOpen className="w-4 h-4" /> Step Back Outside
          </button>
        ) : (
          nearbyNpcName && (
            <button
              type="button"
              onClick={onOpenChat}
              className="flex-1 min-w-0 py-2 px-2.5 rounded-lg rpg-parchment hover:bg-[#efe6cf] font-black text-xs flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 text-[#9c4221] shrink-0" />
              <span className="truncate">Talk: {nearbyNpcName}</span>
            </button>
          )
        )}

        {onOpenQuests && (
          <button
            type="button"
            onClick={onOpenQuests}
            className="py-2 px-2.5 rounded-lg bg-[#d49a2a] hover:bg-[#bf8922] border-2 border-[#1d211f] text-[#1d211f] font-black text-xs flex items-center gap-1 shrink-0 shadow"
          >
            <ScrollText className="w-4 h-4" />
            <span>Quests{activeQuestCount > 0 ? ` (${activeQuestCount})` : ''}</span>
          </button>
        )}

        {campLootCount > 0 && onCollectCampLoot && (
          <button
            type="button"
            onClick={onCollectCampLoot}
            className="py-2 px-2.5 rounded-lg bg-[#2c6e49] hover:bg-[#24593b] border-2 border-[#1d211f] text-[#fbf7ec] font-black text-xs flex items-center gap-1 shrink-0 shadow"
          >
            <Gift className="w-4 h-4" /> ({campLootCount})
          </button>
        )}
      </div>

      {/* Tactile 5-Tab Bottom Navigation Dock */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#2c3330] border-2 border-[#1d211f] text-[10px] font-black"
      >
        <button
          onClick={onOpenVault}
          aria-label="Open Co-Op Loft and Den Camp"
          className="py-2 px-1 rounded-lg bg-[#f5efe0] hover:bg-[#eae0c8] text-[#2c6e49] border border-[#1d211f] flex flex-col items-center gap-0.5"
        >
          <Home className="w-4 h-4" />
          <span>LOFT</span>
        </button>
        <button
          onClick={onOpenBag}
          aria-label="Open 20-slot Bag"
          className="py-2 px-1 rounded-lg bg-[#f5efe0] hover:bg-[#eae0c8] text-[#9c4221] border border-[#1d211f] flex flex-col items-center gap-0.5"
        >
          <Backpack className="w-4 h-4" />
          <span>BAG</span>
        </button>
        <button
          onClick={onOpenMap}
          aria-label="Open SF Bay Map"
          className="py-2 px-1 rounded-lg bg-[#d49a2a] hover:bg-[#bf8922] text-[#1d211f] border border-[#1d211f] flex flex-col items-center gap-0.5 shadow"
        >
          <Map className="w-4 h-4" />
          <span>SF MAP</span>
        </button>
        <button
          onClick={onOpenMesh}
          aria-label="Open Mesh Quests and Chat"
          className="py-2 px-1 rounded-lg bg-[#f5efe0] hover:bg-[#eae0c8] text-[#1d6f8a] border border-[#1d211f] flex flex-col items-center gap-0.5"
        >
          <Bluetooth className="w-4 h-4" />
          <span>MESH{meshPeerCount > 0 ? `·${meshPeerCount}` : ''}</span>
        </button>
        <button
          onClick={onOpenDex}
          aria-label="Open 151 Furridex"
          className="py-2 px-1 rounded-lg bg-[#f5efe0] hover:bg-[#eae0c8] text-[#c94a29] border border-[#1d211f] flex flex-col items-center gap-0.5"
        >
          <BookOpen className="w-4 h-4" />
          <span>DEX</span>
        </button>
      </nav>
    </div>
  );
};
