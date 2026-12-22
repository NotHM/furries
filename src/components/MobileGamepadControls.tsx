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
} from 'lucide-react';

interface MobileNavDockProps {
  onOpenChat: () => void;
  onOpenMesh: () => void;
  onOpenMap: () => void;
  onOpenBag: () => void;
  onOpenVault: () => void;
  onOpenDex: () => void;
  onCollectCampLoot?: () => void;
  onExitInterior?: () => void;
  isInsideBuilding?: boolean;
  nearbyNpcName?: string;
  meshPeerCount: number;
  campLootCount?: number;
}

/**
 * Pure Mobile-First Cartridge Navigation Dock
 * Zero clunky plastic D-pad or fake gamepad keys — players tap anywhere on the map
 * to pathfind/walk, swipe/drag to glide, and tap doors/NPCs directly!
 */
export const MobileGamepadControls: React.FC<MobileNavDockProps> = ({
  onOpenChat,
  onOpenMesh,
  onOpenMap,
  onOpenBag,
  onOpenVault,
  onOpenDex,
  onCollectCampLoot,
  onExitInterior,
  isInsideBuilding,
  nearbyNpcName,
  meshPeerCount,
  campLootCount = 0,
}) => {
  return (
    <div className="space-y-1.5">
      {/* Contextual Floating Action Pill (Talk / Exit Building / Collect Pal Camp Haul) */}
      <div className="flex items-center gap-1.5">
        {isInsideBuilding && onExitInterior ? (
          <button
            type="button"
            onClick={onExitInterior}
            className="flex-1 py-2 px-3 rounded-lg bg-rose-600 hover:bg-rose-500 border-2 border-[#181425] text-white font-black text-xs flex items-center justify-center gap-1.5 shadow"
          >
            <DoorOpen className="w-4 h-4" /> Step Back Outside
          </button>
        ) : (
          nearbyNpcName && (
            <button
              type="button"
              onClick={onOpenChat}
              className="flex-1 min-w-0 py-2 px-2.5 rounded-lg rpg-parchment hover:bg-[#fff9eb] font-black text-xs flex items-center justify-center gap-1.5"
            >
              <MessageCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="truncate">Talk: {nearbyNpcName}</span>
            </button>
          )
        )}

        {campLootCount > 0 && onCollectCampLoot && (
          <button
            type="button"
            onClick={onCollectCampLoot}
            className="py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 border-2 border-[#181425] text-[#181425] font-black text-xs flex items-center gap-1 shrink-0 shadow"
          >
            <Gift className="w-4 h-4" /> Camp ({campLootCount})
          </button>
        )}
      </div>

      {/* Sleek 5-Tab Mobile Bottom Cartridge Dock */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#1e1b2e] border-2 border-[#363150] text-[10px] font-black"
      >
        <button
          onClick={onOpenVault}
          aria-label="Open Pals and Den Camp"
          className="py-2 px-1 rounded-lg bg-[#28233c] hover:bg-[#352f52] text-emerald-300 flex flex-col items-center gap-0.5"
        >
          <Home className="w-4 h-4" />
          <span>CAMP</span>
        </button>
        <button
          onClick={onOpenBag}
          aria-label="Open 20-slot Bag"
          className="py-2 px-1 rounded-lg bg-[#28233c] hover:bg-[#352f52] text-amber-300 flex flex-col items-center gap-0.5"
        >
          <Backpack className="w-4 h-4" />
          <span>BAG</span>
        </button>
        <button
          onClick={onOpenMap}
          aria-label="Open SF Bay Map"
          className="py-2 px-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#181425] flex flex-col items-center gap-0.5 shadow"
        >
          <Map className="w-4 h-4" />
          <span>SF MAP</span>
        </button>
        <button
          onClick={onOpenMesh}
          aria-label="Open Mesh Quests and Chat"
          className="py-2 px-1 rounded-lg bg-[#28233c] hover:bg-[#352f52] text-sky-300 flex flex-col items-center gap-0.5"
        >
          <Bluetooth className="w-4 h-4" />
          <span>MESH{meshPeerCount > 0 ? `·${meshPeerCount}` : ''}</span>
        </button>
        <button
          onClick={onOpenDex}
          aria-label="Open 151 Furridex"
          className="py-2 px-1 rounded-lg bg-[#28233c] hover:bg-[#352f52] text-pink-300 flex flex-col items-center gap-0.5"
        >
          <BookOpen className="w-4 h-4" />
          <span>DEX</span>
        </button>
      </nav>
    </div>
  );
};
