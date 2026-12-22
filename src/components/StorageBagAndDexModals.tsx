import React, { useState } from 'react';
import {
  Backpack,
  BookOpen,
  Bot,
  Database,
  Download,
  Eye,
  Gift,
  Music,
  ShoppingBag,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import { localLlm } from '../ai/transformersLocalAi';
import {
  BATTLE_GENRE_LIST,
  chiptuneMusic,
  type BattleMusicGenreId,
} from '../audio/chiptuneMusic';
import { audioEngine } from '../audio/voiceAndChipEngine';
import { ITEM_BY_ID, ITEMS_DB } from '../data/items';
import { FURRY_CLASS_TYPES, SPECIES_BY_ID, SPECIES_DB } from '../data/species';
import { TYPE_COLORS } from '../data/typesMatrix';
import { VIBE_ARCHETYPE_META, getSpeciesVibeArchetype } from '../data/vibeCheckData';
import { getEligibleEvolution, getEvolutionChain, getTotalStoredCreatures } from '../engine/creatureFactory';
import {
  getActiveSlotId,
  parseAndValidateSaveFile,
  triggerSaveFileDownload,
} from '../engine/saveManager';
import type { QwenSvgAngle, QwenSvgAnimState } from '../engine/qwenSvgRuntime';
import { GAME_LIMITS, type FurryClassType, type GameState, type PalCampTask } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

type BagPocket = 'ALL' | 'VIBE' | 'HEAL' | 'RELIC' | 'TM' | 'KEY';

interface StorageBagAndDexModalsProps {
  tab: 'BAG' | 'PC_VAULT' | 'SHOP' | 'FURRIDEX' | 'SETTINGS';
  state: GameState;
  globalWireframe?: boolean;
  onToggleGlobalWireframe?: (enabled: boolean) => void;
  onToggleFreeRoamMap?: (enabled: boolean) => void;
  autoSaveEnabled?: boolean;
  onToggleAutoSave?: (enabled: boolean) => void;
  onOpenSaveManager?: () => void;
  onImportSave?: (nextState: GameState) => void;
  onClose: () => void;
  onUseBagItem: (itemId: string, partyIdx: number) => void;
  onEquipHeldItem?: (itemId: string, partyIdx: number) => void;
  onDepositItem: (itemId: string) => void;
  onWithdrawItem: (itemId: string) => void;
  onDepositFurry: (partyIdx: number, boxIdx: number) => void;
  onWithdrawFurry: (boxIdx: number, slotIdx: number) => void;
  onAssignPalCamp?: (speciesId: number, uid: string, name: string, task: PalCampTask) => void;
  onRemovePalCamp?: (uid: string) => void;
  onCollectCampLoot?: () => void;
  onTriggerLinkEvolve?: (partyIdx: number) => void;
  onBuyItem: (itemId: string) => void;
}

export const StorageBagAndDexModals: React.FC<StorageBagAndDexModalsProps> = ({
  tab,
  state,
  globalWireframe = false,
  onToggleGlobalWireframe,
  onToggleFreeRoamMap,
  autoSaveEnabled = true,
  onToggleAutoSave,
  onOpenSaveManager,
  onImportSave,
  onClose,
  onUseBagItem,
  onEquipHeldItem,
  onDepositItem,
  onWithdrawItem,
  onDepositFurry,
  onWithdrawFurry,
  onAssignPalCamp,
  onRemovePalCamp,
  onCollectCampLoot,
  onTriggerLinkEvolve,
  onBuyItem,
}) => {
  const [selectedPartyIdx, setSelectedPartyIdx] = useState(0);
  const [bagPocket, setBagPocket] = useState<BagPocket>('ALL');
  const [selectedBox, setSelectedBox] = useState(state.activePcBox);
  const [dexFilter, setDexFilter] = useState<'ALL' | 'APEX_RED' | 'FERAL_CYAN' | 'CAUGHT' | FurryClassType>('ALL');
  const [selectedDexId, setSelectedDexId] = useState<number>(state.party[0]?.speciesId ?? 4);
  const [dexAngle, setDexAngle] = useState<QwenSvgAngle>('front');
  const [dexAnim, setDexAnim] = useState<QwenSvgAnimState>('idle');
  const [dexWireframe, setDexWireframe] = useState(false);
  const [voiceSettings, setVoiceSettings] = useState(() => audioEngine.getSettings());
  const [preferredGenre, setPreferredGenre] = useState<BattleMusicGenreId | 'AUTO'>(() =>
    chiptuneMusic.getPreferredBattleGenre()
  );
  const [loadingKokoro, setLoadingKokoro] = useState(false);
  const [loadingLlm, setLoadingLlm] = useState(false);
  const [campTaskChoice, setCampTaskChoice] = useState<PalCampTask>('CRAFT_PODS');
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const shopCatalog = ITEMS_DB.filter(
    (it) =>
      it.price > 0 &&
      (it.category === 'CAPTURE' || it.category === 'CONSUMABLE' || (it.category === 'TM' && it.index <= 78))
  );

  const filteredBag = state.bag.filter((slot) => {
    const it = ITEM_BY_ID[slot.itemId];
    if (!it) return false;
    if (bagPocket === 'ALL') return true;
    if (bagPocket === 'VIBE') return it.category === 'CAPTURE' || (it.vibeBoost ?? 0) > 0;
    if (bagPocket === 'HEAL') return it.category === 'CONSUMABLE' && !it.heldPowerTypes && !it.heldCreditMult && !it.heldExpShare;
    if (bagPocket === 'RELIC') return Boolean(it.heldPowerTypes || it.heldCreditMult || it.heldExpShare);
    if (bagPocket === 'TM') return it.category === 'TM' || it.category === 'HM';
    if (bagPocket === 'KEY') return it.category === 'KEY' || Boolean(it.keyItem);
    return true;
  });

  const filteredSpecies = SPECIES_DB.filter((sp) => {
    if (dexFilter === 'APEX_RED') return sp.sku === 'APEX_RED';
    if (dexFilter === 'FERAL_CYAN') return sp.sku === 'FERAL_CYAN';
    if (dexFilter === 'CAUGHT') return state.caughtSpecies.includes(sp.id);
    if (dexFilter !== 'ALL') return sp.furryType === dexFilter;
    return true;
  });

  const selectedSp = SPECIES_BY_ID[selectedDexId] ?? SPECIES_DB[0];
  const selectedVibeMeta = VIBE_ARCHETYPE_META[getSpeciesVibeArchetype(selectedSp.id)];

  const handleExportSave = () => {
    const res = triggerSaveFileDownload(state, getActiveSlotId());
    setSaveNotice(res.ok ? `Downloaded ${res.filename}!` : 'Export failed.');
  };

  const handleImportFile = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file || !onImportSave) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseAndValidateSaveFile(String(reader.result ?? ''), getActiveSlotId());
      if (parsed.ok && parsed.state) {
        onImportSave(parsed.state);
        setSaveNotice(parsed.warning ?? `Imported ${file.name}!`);
      } else {
        setSaveNotice(parsed.error ?? 'Invalid save file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/80 flex items-center justify-center p-2.5">
      <div className="rpg-parchment w-full max-w-4xl max-h-[92vh] flex flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between gap-2 text-[#f5efe0]">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black tracking-wide">
            {tab === 'BAG' && (
              <>
                <Backpack className="w-4 h-4 text-[#d49a2a]" /> ACTIVE BAG ({state.bag.length}/{GAME_LIMITS.MAX_BAG_SLOTS} SLOTS)
              </>
            )}
            {tab === 'PC_VAULT' && (
              <>
                <Database className="w-4 h-4 text-[#82c287]" /> KIRA’S SF CO-OP LOFT ({getTotalStoredCreatures(state.pcBoxes)}/{GAME_LIMITS.PC_TOTAL_CREATURE_CAPACITY} PALS)
              </>
            )}
            {tab === 'SHOP' && (
              <>
                <ShoppingBag className="w-4 h-4 text-[#d49a2a]" /> SF BAY BODEGA: {state.credits} CR
              </>
            )}
            {tab === 'FURRIDEX' && (
              <>
                <BookOpen className="w-4 h-4 text-[#c94a29]" /> PURE-SVG FURRIDEX ({state.caughtSpecies.length}/{SPECIES_DB.length})
              </>
            )}
            {tab === 'SETTINGS' && (
              <>
                <Volume2 className="w-4 h-4 text-[#88b8c9]" /> AUDIO, VOICE, AI &amp; SAVE SETTINGS
              </>
            )}
          </div>
          <button
            onClick={onClose}
            aria-label="Close Modal"
            className="p-1.5 rounded bg-[#c94a29] hover:bg-[#b53f21] text-[#fbf7ec] border border-[#1d211f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3.5 bg-[#efe4cb] space-y-3 text-xs text-[#1d211f]">
          {/* ACTIVE 20-SLOT BAG */}
          {tab === 'BAG' && (
            <>
              <div className="flex flex-wrap gap-1.5 items-center bg-[#fbf7ec] p-2.5 rounded-lg border-2 border-[#1d211f]">
                <span className="text-[11px] font-black">Target Pal:</span>
                {state.party.map((c, idx) => (
                  <button
                    key={c.uid}
                    onClick={() => setSelectedPartyIdx(idx)}
                    className={`px-2 py-1 rounded text-[11px] font-black border-2 border-[#1d211f] ${
                      selectedPartyIdx === idx ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                    }`}
                  >
                    {c.nickname || SPECIES_BY_ID[c.speciesId].name} ({c.currentHp}/{c.maxHp})
                    {c.heldItemId ? ` [${ITEM_BY_ID[c.heldItemId]?.name.slice(0, 8)}]` : ''}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['ALL', 'ALL'],
                    ['VIBE', 'VIBE & SNACKS'],
                    ['HEAL', 'HEALING'],
                    ['RELIC', 'RELICS'],
                    ['TM', 'TMs / HMs'],
                    ['KEY', 'KEY ITEMS'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBagPocket(id)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black border-2 border-[#1d211f] ${
                      bagPocket === id ? 'bg-[#c94a29] text-[#fbf7ec]' : 'bg-[#fbf7ec] text-[#1d211f]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {filteredBag.length === 0 && (
                  <div className="col-span-full p-4 rounded-lg bg-[#fbf7ec] border-2 border-dashed border-[#8c8475] text-center font-bold text-[#545047]">
                    No items in this pocket right now.
                  </div>
                )}
                {filteredBag.map((slot) => {
                  const item = ITEM_BY_ID[slot.itemId];
                  if (!item) return null;
                  const targetMon = state.party[selectedPartyIdx];
                  const isRelic = Boolean(item.heldPowerTypes || item.heldCreditMult || item.heldExpShare);
                  const isPureKey = item.category === 'KEY' && item.id !== 'key_hover_bike' && !item.teachesMoveId;
                  const canEvolveTarget = Boolean(
                    item.evolutionStone && targetMon && getEligibleEvolution(targetMon, { catalystItemId: item.id })
                  );
                  return (
                    <div
                      key={slot.itemId}
                      className={`p-2.5 rounded-lg border-2 border-[#1d211f] flex justify-between items-center gap-2.5 ${
                        canEvolveTarget ? 'bg-[#f8ecc2]' : 'bg-[#fbf7ec]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <QwenSvgView itemId={item.id} className="w-12 h-12 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-black text-[#1d211f] flex items-center gap-1.5 flex-wrap">
                            <span>{item.name}</span>
                            <span className="text-[#9c4221]">x{slot.quantity}</span>
                            {canEvolveTarget && (
                              <span className="px-1 py-0.2 rounded bg-[#d49a2a] text-[#1d211f] text-[8.5px] font-black border border-[#1d211f]">
                                EVOLVE
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-[#545047] line-clamp-2 leading-snug">
                            {item.description}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        {isRelic && onEquipHeldItem ? (
                          <button
                            type="button"
                            onClick={() => onEquipHeldItem(slot.itemId, selectedPartyIdx)}
                            className="px-2.5 py-1 rounded bg-[#1d6f8a] hover:bg-[#165a70] text-[#fbf7ec] border border-[#1d211f] font-black text-[10px]"
                          >
                            EQUIP
                          </button>
                        ) : !isPureKey ? (
                          <button
                            type="button"
                            onClick={() => onUseBagItem(slot.itemId, selectedPartyIdx)}
                            className={`px-2.5 py-1 rounded border border-[#1d211f] font-black text-[10px] ${
                              canEvolveTarget
                                ? 'bg-[#d49a2a] text-[#1d211f]'
                                : 'bg-[#2c6e49] hover:bg-[#23593a] text-[#fbf7ec]'
                            }`}
                          >
                            {canEvolveTarget ? 'EVOLVE' : 'USE'}
                          </button>
                        ) : null}
                        {!isPureKey && (
                          <button
                            type="button"
                            onClick={() => onDepositItem(slot.itemId)}
                            className="px-2 py-0.5 rounded bg-[#eae0c8] hover:bg-[#ddd0b0] text-[#1d211f] border border-[#1d211f] font-bold text-[9.5px]"
                          >
                            -&gt; LOFT
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* KIRA'S SF CO-OP LOFT & DEN WORKBENCH */}
          {tab === 'PC_VAULT' && (
            <>
              <div className="p-3 rounded-lg bg-[#fbf7ec] border-2 border-[#2c6e49] space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-black text-[#2c6e49] text-xs">
                      PACIFICA DEN WORKBENCH ({state.palCamp?.workers.length ?? 0}/3 ACTIVE HELPERS)
                    </div>
                    <div className="text-[11px] font-semibold text-[#545047]">
                      Assign spare squadmates to print Squad Flyers &amp; craft Bay snacks while you roam!
                    </div>
                  </div>
                  {onCollectCampLoot && (
                    <button
                      type="button"
                      onClick={onCollectCampLoot}
                      className="px-3 py-1 rounded bg-[#2c6e49] hover:bg-[#235739] border border-[#1d211f] text-[#fbf7ec] font-black text-[10px] flex items-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Collect ({(state.palCamp?.readyLoot ?? []).reduce((s, l) => s + l.quantity, 0)})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['CRAFT_PODS', 'Print Squad Flyers'],
                      ['FORAGE_SNACKS', 'Forage Mission Burritos'],
                      ['BREW_MATCHA', 'Brew Double-Shot Matcha'],
                    ] as const
                  ).map(([taskId, label]) => (
                    <button
                      key={taskId}
                      type="button"
                      onClick={() => setCampTaskChoice(taskId)}
                      className={`px-2.5 py-1 rounded text-[10px] font-black border-2 border-[#1d211f] ${
                        campTaskChoice === taskId ? 'bg-[#d49a2a] text-[#1d211f]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {(state.palCamp?.workers ?? []).length === 0 ? (
                    <div className="col-span-full text-[11px] font-semibold text-[#666055] py-1">
                      Tap &ldquo;Work Camp&rdquo; on any squadmate below to assign a job.
                    </div>
                  ) : (
                    (state.palCamp?.workers ?? []).map((w) => (
                      <div key={w.creatureUid} className="p-2 rounded bg-[#eae0c8] border border-[#1d211f] flex items-center gap-2">
                        <QwenSvgView speciesId={w.speciesId} angle="front" animState="walk" className="w-9 h-9 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="font-black text-[#1d211f] text-[10px] truncate">{w.name}</div>
                          <div className="text-[9px] font-bold text-[#545047]">
                            {w.task === 'CRAFT_PODS' ? 'Printing Flyers' : w.task.replace('_', ' ')} ({w.progress}%)
                          </div>
                          <div className="w-full h-1.5 bg-[#fbf7ec] rounded overflow-hidden mt-0.5 border border-[#1d211f]/40">
                            <div className="h-full bg-[#2c6e49]" style={{ width: `${w.progress}%` }} />
                          </div>
                        </div>
                        {onRemovePalCamp && (
                          <button
                            type="button"
                            onClick={() => onRemovePalCamp(w.creatureUid)}
                            className="text-xs text-[#c94a29] font-black px-1"
                          >
                            X
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-black text-[#1d211f]">
                  ACTIVE SQUAD ({state.party.length}/{GAME_LIMITS.MAX_PARTY_SIZE})
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {state.party.map((c, idx) => {
                    const sp = SPECIES_BY_ID[c.speciesId];
                    const name = c.nickname || sp.name;
                    const tradeEvo = getEligibleEvolution(c, { isTrade: true });
                    const nextEvoHint = sp.evolvesTo
                      ? sp.evolvesTo.method === 'LEVEL'
                        ? `Evolves -> ${SPECIES_BY_ID[sp.evolvesTo.speciesId]?.name} Lv.${sp.evolvesTo.level}`
                        : sp.evolvesTo.method === 'TRADE'
                        ? `BLE Link -> ${SPECIES_BY_ID[sp.evolvesTo.speciesId]?.name}`
                        : `${ITEM_BY_ID[sp.evolvesTo.stoneId ?? '']?.name ?? 'Catalyst'} -> ${SPECIES_BY_ID[sp.evolvesTo.speciesId]?.name}`
                      : null;
                    return (
                      <div
                        key={c.uid}
                        className="p-2.5 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <QwenSvgView speciesId={c.speciesId} angle="front" className="w-11 h-11 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-black text-[#1d211f] truncate">{name} Lv.{c.level}</div>
                            <div className="text-[10px] font-bold text-[#545047]">
                              HP {c.currentHp}/{c.maxHp}
                              {c.heldItemId ? ` · Holding ${ITEM_BY_ID[c.heldItemId]?.name}` : ''}
                            </div>
                            {nextEvoHint && (
                              <div className="text-[9.5px] text-[#9c4221] font-black truncate">{nextEvoHint}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <div className="flex gap-1">
                            {onAssignPalCamp && (
                              <button
                                type="button"
                                onClick={() => onAssignPalCamp(c.speciesId, c.uid, name, campTaskChoice)}
                                className="px-2 py-1 rounded bg-[#2c6e49] text-[#fbf7ec] border border-[#1d211f] font-black text-[9px]"
                              >
                                WORK CAMP
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDepositFurry(idx, selectedBox)}
                              className="px-2 py-1 rounded bg-[#eae0c8] text-[#1d211f] border border-[#1d211f] font-black text-[9px]"
                            >
                              RM {selectedBox + 1}-&gt;
                            </button>
                          </div>
                          {tradeEvo && onTriggerLinkEvolve && (
                            <button
                              type="button"
                              onClick={() => onTriggerLinkEvolve(idx)}
                              className="px-2 py-0.5 rounded bg-[#d49a2a] text-[#1d211f] border border-[#1d211f] font-black text-[9px]"
                            >
                              LINK EVOLVE
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap gap-1">
                  {state.pcBoxes.map((b, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedBox(i)}
                      className={`px-2 py-1 rounded text-[10px] font-black border border-[#1d211f] ${
                        selectedBox === i ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#fbf7ec] text-[#1d211f]'
                      }`}
                    >
                      Room {i + 1} ({b.length}/{GAME_LIMITS.PC_BOX_CAPACITY})
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#e5d8b8] p-2.5 rounded-lg border-2 border-[#1d211f] min-h-[84px]">
                  {state.pcBoxes[selectedBox].length === 0 ? (
                    <div className="col-span-full text-center font-bold text-[#545047] py-4">
                      Room {selectedBox + 1} open (0/20 beds). Total SF Co-Op Loft capacity: 240 Pals!
                    </div>
                  ) : (
                    state.pcBoxes[selectedBox].map((c, sIdx) => (
                      <button
                        key={c.uid}
                        onClick={() => onWithdrawFurry(selectedBox, sIdx)}
                        className="p-2 rounded bg-[#fbf7ec] hover:bg-[#efe6cf] border border-[#1d211f] text-left flex items-center gap-1.5"
                      >
                        <QwenSvgView speciesId={c.speciesId} angle="front" className="w-9 h-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-black text-[#1d211f] truncate">{SPECIES_BY_ID[c.speciesId].name}</div>
                          <div className="text-[9.5px] font-bold text-[#2c6e49]">Lv.{c.level} · Join</div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-black text-[#1d211f]">
                  LOFT ITEM STORAGE ({state.pcItems.length}/{GAME_LIMITS.MAX_PC_ITEM_SLOTS} SLOTS)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {state.pcItems.map((slot) => (
                    <div key={slot.itemId} className="p-2 rounded bg-[#fbf7ec] border border-[#1d211f] flex justify-between items-center gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <QwenSvgView itemId={slot.itemId} className="w-8 h-8 shrink-0" />
                        <span className="font-bold truncate">{ITEM_BY_ID[slot.itemId]?.name} x{slot.quantity}</span>
                      </div>
                      <button
                        onClick={() => onWithdrawItem(slot.itemId)}
                        className="px-2 py-0.5 rounded bg-[#1d6f8a] text-[#fbf7ec] border border-[#1d211f] font-black text-[10px] shrink-0"
                      >
                        &lt;- BAG
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* SF BAY BODEGA */}
          {tab === 'SHOP' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {shopCatalog.map((it) => (
                <div key={it.id} className="p-2.5 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] flex justify-between items-center gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <QwenSvgView itemId={it.id} className="w-12 h-12 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-black text-[#1d211f] truncate">{it.name}</div>
                      <div className="text-[11px] font-semibold text-[#545047] line-clamp-2 leading-snug">{it.description}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => onBuyItem(it.id)}
                    className="px-3 py-1.5 rounded bg-[#d49a2a] hover:bg-[#be8922] text-[#1d211f] border border-[#1d211f] font-black text-[10px] shrink-0"
                  >
                    {it.price} CR
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* STICKY 151-SPECIES FURRIDEX */}
          {tab === 'FURRIDEX' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">
              <div className="md:col-span-1 md:sticky md:top-0 space-y-2 bg-[#fbf7ec] p-3 rounded-xl border-2 border-[#1d211f]">
                <div className="flex justify-center bg-[#f0e7d1] rounded-lg border border-[#1d211f] p-2">
                  <QwenSvgView
                    speciesId={selectedSp.id}
                    angle={dexAngle}
                    wireframe={dexWireframe}
                    animState={dexAnim}
                    className="w-44 h-44"
                    playCryOnClick
                  />
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {(['front', 'back', 'left', 'right'] as const).map((ang) => (
                    <button
                      key={ang}
                      type="button"
                      onClick={() => setDexAngle(ang)}
                      className={`py-1 rounded text-[9px] font-black border border-[#1d211f] uppercase ${
                        dexAngle === ang ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      {ang}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {(['idle', 'walk', 'attack'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDexAnim(st)}
                      className={`py-1 rounded text-[9px] font-black border border-[#1d211f] uppercase ${
                        dexAnim === st ? 'bg-[#d49a2a] text-[#1d211f]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDexWireframe((w) => !w)}
                    className={`py-1 rounded text-[9px] font-black border border-[#1d211f] flex items-center justify-center gap-0.5 ${
                      dexWireframe ? 'bg-[#2c6e49] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                    }`}
                  >
                    <Eye className="w-3 h-3" /> RIG
                  </button>
                </div>

                <div className="text-center">
                  <div className="font-black text-[#1d211f] text-sm">
                    #{String(selectedSp.id).padStart(3, '0')} {selectedSp.name}
                  </div>
                  <div className="text-[10px] font-bold text-[#545047]">
                    {selectedSp.title} · {selectedSp.sku}
                  </div>
                  <div className="flex justify-center flex-wrap gap-1 mt-1.5">
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#2c6e49] text-[#fbf7ec] font-black">
                      Vibe: {selectedVibeMeta.label}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#232826] text-[#f5efe0] font-bold">
                      {selectedSp.furryType.replace('_', ' ')}
                    </span>
                    {selectedSp.types.map((t) => (
                      <span key={t} className={`text-[9.5px] px-1.5 py-0.5 rounded font-black ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] font-semibold text-[#3f3b33] leading-snug">{selectedSp.lore}</p>
                <div className="text-[10px] font-black text-[#1d6f8a]">Habitat: {selectedSp.bayHabitat}</div>

                {(() => {
                  const chain = getEvolutionChain(selectedSp.id);
                  if (chain.length <= 1) return null;
                  return (
                    <div className="bg-[#eae0c8] p-1.5 rounded border border-[#1d211f] space-y-1">
                      <div className="text-[9px] font-black uppercase text-[#1d211f]">Evolution Line</div>
                      <div className="flex items-center gap-1 flex-wrap">
                        {chain.map((step, i) => {
                          const st = SPECIES_BY_ID[step.speciesId];
                          return (
                            <React.Fragment key={step.speciesId}>
                              {i > 0 && <span className="text-[8.5px] font-black text-[#9c4221]">&gt;({step.requirement})</span>}
                              <button
                                type="button"
                                onClick={() => setSelectedDexId(step.speciesId)}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black border border-[#1d211f] flex items-center gap-1 ${
                                  selectedSp.id === step.speciesId ? 'bg-[#d49a2a] text-[#1d211f]' : 'bg-[#fbf7ec] text-[#1d211f]'
                                }`}
                              >
                                <QwenSvgView speciesId={step.speciesId} angle="front" className="w-5 h-5" />
                                {st.name}
                              </button>
                            </React.Fragment>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-3 gap-1 text-[10px] font-black bg-[#eae0c8] p-1.5 rounded border border-[#1d211f]">
                  <span>HP {selectedSp.baseStats.hp}</span>
                  <span>ATK {selectedSp.baseStats.atk}</span>
                  <span>DEF {selectedSp.baseStats.def}</span>
                  <span>SPA {selectedSp.baseStats.spAtk}</span>
                  <span>SPD {selectedSp.baseStats.spDef}</span>
                  <span>SPE {selectedSp.baseStats.spd}</span>
                </div>
              </div>

              <div className="md:col-span-2 space-y-2">
                <div className="flex flex-wrap gap-1">
                  {(['ALL', 'APEX_RED', 'FERAL_CYAN', 'CAUGHT'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setDexFilter(f)}
                      className={`px-2 py-1 rounded text-[10px] font-black border border-[#1d211f] ${
                        dexFilter === f ? 'bg-[#c94a29] text-[#fbf7ec]' : 'bg-[#fbf7ec] text-[#1d211f]'
                      }`}
                    >
                      {f.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-1">
                  {FURRY_CLASS_TYPES.map((ft) => (
                    <button
                      key={ft.id}
                      onClick={() => setDexFilter(ft.id)}
                      className={`px-2 py-0.5 rounded text-[9.5px] font-black border border-[#1d211f] ${
                        dexFilter === ft.id ? 'bg-[#2c6e49] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-[56vh] overflow-y-auto pr-1">
                  {filteredSpecies.map((sp) => {
                    const caught = state.caughtSpecies.includes(sp.id);
                    return (
                      <button
                        key={sp.id}
                        onClick={() => setSelectedDexId(sp.id)}
                        className={`p-2 rounded-lg border-2 text-left text-[10px] ${
                          selectedDexId === sp.id
                            ? 'bg-[#d49a2a] border-[#1d211f] text-[#1d211f]'
                            : 'bg-[#fbf7ec] border-[#b8af9e] text-[#1d211f] hover:border-[#1d211f]'
                        }`}
                      >
                        <div className="font-black truncate">
                          #{String(sp.id).padStart(3, '0')} {sp.name} {caught ? '✓' : ''}
                        </div>
                        <div className="text-[9px] font-bold text-[#545047] flex justify-between mt-0.5">
                          <span>{sp.types.join('/')}</span>
                          {sp.sku !== 'BOTH' && (
                            <span className={sp.sku === 'APEX_RED' ? 'text-[#c94a29]' : 'text-[#1d6f8a]'}>
                              {sp.sku === 'APEX_RED' ? 'RED' : 'CYAN'}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS */}
          {tab === 'SETTINGS' && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] space-y-2.5">
                <div className="font-black text-[#1d211f]">Voice, Local AI &amp; Gameplay Options</div>
                <div className="flex flex-wrap gap-1.5">
                  {(['AUTO', 'KOKORO_NEURAL', 'TAURI_LOCAL_TTS', 'BROWSER_SPEECH', 'OFF'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        audioEngine.updateSettings({ mode: m });
                        setVoiceSettings(audioEngine.getSettings());
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-black border border-[#1d211f] ${
                        voiceSettings.mode === m ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={loadingLlm}
                    onClick={async () => {
                      setLoadingLlm(true);
                      localLlm.setBackend('TRANSFORMERS_JS');
                      await localLlm.initTransformersJs();
                      setLoadingLlm(false);
                    }}
                    className="px-3 py-1.5 rounded bg-[#1d6f8a] text-[#fbf7ec] border border-[#1d211f] font-black text-[11px] flex items-center gap-1"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {loadingLlm ? 'Loading Transformers.js...' : 'Load Local LLM'}
                  </button>
                  <button
                    type="button"
                    disabled={loadingKokoro}
                    onClick={async () => {
                      setLoadingKokoro(true);
                      await audioEngine.initKokoroTts();
                      setLoadingKokoro(false);
                    }}
                    className="px-3 py-1.5 rounded bg-[#2c6e49] text-[#fbf7ec] border border-[#1d211f] font-black text-[11px]"
                  >
                    {loadingKokoro ? 'Loading Kokoro-82M...' : 'Load Kokoro-82M Voice'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void audioEngine.speakNpcLine(
                        'NEW ACHIEVEMENT! Audio Check Survivor! You clicked a settings button instead of getting pitched an X-Sphere.',
                        'System AI',
                        'primal_ai',
                        state.primalAi.instabilityStage
                      )
                    }
                    className="px-3 py-1.5 rounded bg-[#c94a29] text-[#fbf7ec] border border-[#1d211f] font-black text-[11px]"
                  >
                    Test System AI Voice
                  </button>
                </div>

                <div className="flex flex-col gap-1.5 pt-1">
                  {onToggleGlobalWireframe && (
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-[#1d211f]">
                      <input
                        type="checkbox"
                        checked={globalWireframe}
                        onChange={(e) => onToggleGlobalWireframe(e.target.checked)}
                      />
                      <Eye className="w-3.5 h-3.5 text-[#1d6f8a]" />
                      <span>Show Articulated SVG Rig Wireframe</span>
                    </label>
                  )}
                  {onToggleFreeRoamMap && (
                    <label className="flex items-center gap-2 cursor-pointer font-bold text-[#1d211f]">
                      <input
                        type="checkbox"
                        checked={Boolean(state.freeRoamMapJump)}
                        onChange={(e) => onToggleFreeRoamMap(e.target.checked)}
                      />
                      <span>Free-Roam Map Jump (skip HM02 Glide &amp; visited gate)</span>
                    </label>
                  )}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] space-y-2">
                <div className="font-black text-[#1d211f] flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-[#c94a29]" /> 8-Bit Battle Music Jukebox
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      chiptuneMusic.setPreferredBattleGenre('AUTO');
                      setPreferredGenre('AUTO');
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-black border border-[#1d211f] ${
                      preferredGenre === 'AUTO' ? 'bg-[#c94a29] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                    }`}
                  >
                    AUTO BY TIER
                  </button>
                  {BATTLE_GENRE_LIST.map((track) => (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        const gid = track.id as BattleMusicGenreId;
                        chiptuneMusic.setPreferredBattleGenre(gid);
                        chiptuneMusic.playTrack(gid);
                        setPreferredGenre(gid);
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-black border border-[#1d211f] ${
                        preferredGenre === track.id ? 'bg-[#c94a29] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      {track.genreLabel} ({track.bpm} BPM)
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-4 pt-1 flex-wrap font-bold">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={voiceSettings.bgmEnabled}
                      onChange={(e) => {
                        audioEngine.updateSettings({ bgmEnabled: e.target.checked });
                        setVoiceSettings(audioEngine.getSettings());
                      }}
                    />
                    <span>Chiptune Music</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={voiceSettings.crtScanlines}
                      onChange={(e) => {
                        audioEngine.updateSettings({ crtScanlines: e.target.checked });
                        setVoiceSettings(audioEngine.getSettings());
                      }}
                    />
                    <span>Subtle CRT Scanlines</span>
                  </label>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-black text-[#1d211f]">Save Files (.furries.json)</div>
                  {onToggleAutoSave && (
                    <label className="flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={autoSaveEnabled}
                        onChange={(e) => onToggleAutoSave(e.target.checked)}
                      />
                      <span>Auto-Save</span>
                    </label>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  {onOpenSaveManager && (
                    <button
                      type="button"
                      onClick={onOpenSaveManager}
                      className="px-3 py-1.5 rounded bg-[#2c6e49] text-[#fbf7ec] border border-[#1d211f] font-black text-[11px]"
                    >
                      Manage 3 Save Slots
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportSave}
                    className="px-3 py-1.5 rounded bg-[#d49a2a] border border-[#1d211f] font-black text-[11px] flex items-center gap-1"
                  >
                    <Download className="w-3.5 h-3.5" /> Download Save
                  </button>
                  <label className="px-3 py-1.5 rounded bg-[#eae0c8] hover:bg-[#ddd0b0] border border-[#1d211f] font-black text-[11px] flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Import Save
                    <input type="file" accept=".json,.furries.json,application/json" onChange={handleImportFile} className="hidden" />
                  </label>
                  {saveNotice && <span className="text-[11px] font-black text-[#2c6e49]">{saveNotice}</span>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
