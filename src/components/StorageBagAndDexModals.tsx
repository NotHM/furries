import React, { useState } from 'react';
import { Backpack, BookOpen, Bot, Database, Eye, Gift, Music, ShoppingBag, Volume2, X } from 'lucide-react';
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
import { getEligibleEvolution, getEvolutionChain, getTotalStoredCreatures } from '../engine/creatureFactory';
import type { QwenSvgAngle, QwenSvgAnimState } from '../engine/qwenSvgRuntime';
import { GAME_LIMITS, type FurryClassType, type GameState, type PalCampTask } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface StorageBagAndDexModalsProps {
  tab: 'BAG' | 'PC_VAULT' | 'SHOP' | 'FURRIDEX' | 'SETTINGS';
  state: GameState;
  globalWireframe?: boolean;
  onToggleGlobalWireframe?: (enabled: boolean) => void;
  onClose: () => void;
  onUseBagItem: (itemId: string, partyIdx: number) => void;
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
  onClose,
  onUseBagItem,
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

  const shopCatalog = ITEMS_DB.filter(
    (it) =>
      it.price > 0 &&
      (it.category === 'CAPTURE' || it.category === 'CONSUMABLE' || (it.category === 'TM' && it.index <= 78))
  );

  const filteredSpecies = SPECIES_DB.filter((sp) => {
    if (dexFilter === 'APEX_RED') return sp.sku === 'APEX_RED';
    if (dexFilter === 'FERAL_CYAN') return sp.sku === 'FERAL_CYAN';
    if (dexFilter === 'CAUGHT') return state.caughtSpecies.includes(sp.id);
    if (dexFilter !== 'ALL') return sp.furryType === dexFilter;
    return true;
  });

  const selectedSp = SPECIES_BY_ID[selectedDexId] ?? SPECIES_DB[0];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-2">
      <div className="retro-frame w-full max-w-2xl max-h-[92vh] flex flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div className="p-3 bg-slate-900 border-b border-sky-500/40 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-black text-amber-300">
            {tab === 'BAG' && <><Backpack className="w-4 h-4 text-sky-400" /> ACTIVE BAG ({state.bag.length}/{GAME_LIMITS.MAX_BAG_SLOTS} SLOTS • STACK 99)</>}
            {tab === 'PC_VAULT' && <><Database className="w-4 h-4 text-emerald-400" /> BIO-VAULT ({getTotalStoredCreatures(state.pcBoxes)}/{GAME_LIMITS.PC_TOTAL_CREATURE_CAPACITY}) & PC ITEMS ({state.pcItems.length}/{GAME_LIMITS.MAX_PC_ITEM_SLOTS})</>}
            {tab === 'SHOP' && <><ShoppingBag className="w-4 h-4 text-amber-400" /> SF BAY SUPPLY MART — {state.credits} CR</>}
            {tab === 'FURRIDEX' && <><BookOpen className="w-4 h-4 text-pink-400" /> PURE-SVG FURRIDEX ({state.caughtSpecies.length}/{SPECIES_DB.length} CAUGHT)</>}
            {tab === 'SETTINGS' && <><Volume2 className="w-4 h-4 text-sky-400" /> HUMAN VOICES, 8-BIT JUKEBOX & CRT SETTINGS</>}
          </div>
          <button onClick={onClose} aria-label="Close Modal" className="p-1.5 rounded bg-slate-800 hover:bg-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 bg-[#080d1a] space-y-3 text-xs">
          {/* ACTIVE 20-SLOT BAG WITH PURE SVG ITEM SPRITES */}
          {tab === 'BAG' && (
            <>
              <div className="flex flex-wrap gap-1.5 items-center bg-slate-900 p-2 rounded border border-slate-700">
                <span className="text-[11px] font-bold text-slate-300">Target Furry:</span>
                {state.party.map((c, idx) => (
                  <button
                    key={c.uid}
                    onClick={() => setSelectedPartyIdx(idx)}
                    className={`px-2 py-1 rounded text-[11px] font-bold border ${
                      selectedPartyIdx === idx
                        ? 'bg-sky-600 border-sky-300 text-white'
                        : 'bg-slate-950 border-slate-700 text-slate-300'
                    }`}
                  >
                    {c.nickname || SPECIES_BY_ID[c.speciesId].name} ({c.currentHp}/{c.maxHp})
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {state.bag.map((slot) => {
                  const item = ITEM_BY_ID[slot.itemId];
                  if (!item) return null;
                  const targetMon = state.party[selectedPartyIdx];
                  const canEvolveTarget = Boolean(
                    item.evolutionStone && targetMon && getEligibleEvolution(targetMon, { catalystItemId: item.id })
                  );
                  return (
                    <div
                      key={slot.itemId}
                      className={`p-2 rounded border flex justify-between items-center gap-2 ${
                        canEvolveTarget ? 'bg-amber-950/60 border-amber-400' : 'bg-slate-900 border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <QwenSvgView itemId={item.id} className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-100 truncate">
                            {item.name} <span className="text-amber-300">×{slot.quantity}</span>
                            {canEvolveTarget && (
                              <span className="ml-1 px-1 py-0.2 rounded bg-amber-400 text-slate-950 text-[8.5px] font-black">
                                EVOLVE!
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">{item.description}</div>
                        </div>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => onUseBagItem(slot.itemId, selectedPartyIdx)}
                          className={`px-2 py-1 rounded font-black text-[10px] ${
                            canEvolveTarget
                              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 animate-pulse'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-slate-950'
                          }`}
                        >
                          {canEvolveTarget ? 'EVOLVE' : 'USE'}
                        </button>
                        <button
                          onClick={() => onDepositItem(slot.itemId)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-[10px]"
                        >
                          →PC
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* PALWORLD-STYLE SF DEN CAMP + 12x20 BIO-VAULT + 50-SLOT PC STORAGE */}
          {tab === 'PC_VAULT' && (
            <>
              {/* Pal Camp Workstations (Craft Pods, Forage Burritos, Brew Castro Oat Matcha!) */}
              <div className="p-2.5 rounded-lg bg-[#252038] border-2 border-emerald-500/60 space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="font-black text-emerald-300 text-xs">
                      🏕️ SF DEN PAL CAMP ({state.palCamp?.workers.length ?? 0}/3 ACTIVE HELPERS)
                    </div>
                    <div className="text-[10px] text-stone-300">
                      Assign Pals to stitch free Bond Collars & snacks while you walk around San Francisco!
                    </div>
                  </div>
                  {onCollectCampLoot && (
                    <button
                      type="button"
                      onClick={onCollectCampLoot}
                      className="px-2.5 py-1 rounded bg-emerald-400 hover:bg-emerald-300 text-[#181425] font-black text-[10px] flex items-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      Collect Haul ({(state.palCamp?.readyLoot ?? []).reduce((s, l) => s + l.quantity, 0)})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-1">
                  {([
                    ['CRAFT_PODS', 'Stitch Bond Collars'],
                    ['FORAGE_SNACKS', 'Forage Mission Burritos'],
                    ['BREW_MATCHA', 'Brew Castro Oat Matcha'],
                  ] as const).map(([taskId, label]) => (
                    <button
                      key={taskId}
                      type="button"
                      onClick={() => setCampTaskChoice(taskId)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        campTaskChoice === taskId
                          ? 'bg-amber-400 border-amber-200 text-[#181425]'
                          : 'bg-[#181425] border-stone-600 text-stone-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {(state.palCamp?.workers ?? []).length === 0 ? (
                    <div className="col-span-full text-[10px] text-stone-400 py-1">
                      Tap "Work Camp" on any party Pal below to start passive crafting!
                    </div>
                  ) : (
                    (state.palCamp?.workers ?? []).map((w) => (
                      <div key={w.creatureUid} className="p-1.5 rounded bg-[#181425] border border-emerald-500/40 flex items-center gap-1.5">
                        <QwenSvgView speciesId={w.speciesId} angle="front" animState="walk" className="w-8 h-8 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-emerald-200 text-[10px] truncate">{w.name}</div>
                          <div className="text-[9px] text-stone-400">{w.task.replace('_', ' ')} ({w.progress}%)</div>
                          <div className="w-full h-1 bg-stone-800 rounded overflow-hidden mt-0.5">
                            <div className="h-full bg-emerald-400" style={{ width: `${w.progress}%` }} />
                          </div>
                        </div>
                        {onRemovePalCamp && (
                          <button
                            type="button"
                            onClick={() => onRemovePalCamp(w.creatureUid)}
                            className="text-[9px] text-rose-300 font-bold px-1"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-emerald-300">ACTIVE SQUAD ({state.party.length}/{GAME_LIMITS.MAX_PARTY_SIZE}):</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {state.party.map((c, idx) => {
                    const sp = SPECIES_BY_ID[c.speciesId];
                    const name = c.nickname || sp.name;
                    const tradeEvo = getEligibleEvolution(c, { isTrade: true });
                    const nextEvoHint = sp.evolvesTo
                      ? sp.evolvesTo.method === 'LEVEL'
                        ? `Evolves → ${SPECIES_BY_ID[sp.evolvesTo.speciesId]?.name} Lv.${sp.evolvesTo.level}`
                        : sp.evolvesTo.method === 'TRADE'
                        ? `BLE Mesh Link → ${SPECIES_BY_ID[sp.evolvesTo.speciesId]?.name}`
                        : `${ITEM_BY_ID[sp.evolvesTo.stoneId ?? '']?.name ?? 'Catalyst'} → ${SPECIES_BY_ID[sp.evolvesTo.speciesId]?.name}`
                      : null;
                    return (
                      <div
                        key={c.uid}
                        className="p-2 rounded bg-slate-900 border border-slate-700 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <QwenSvgView speciesId={c.speciesId} angle="front" className="w-9 h-9 shrink-0" />
                          <div className="min-w-0">
                            <div className="font-bold text-sky-200 truncate">{name} Lv.{c.level}</div>
                            <div className="text-[10px] text-slate-400">HP {c.currentHp}/{c.maxHp}</div>
                            {nextEvoHint && (
                              <div className="text-[9px] text-amber-300 font-bold truncate">{nextEvoHint}</div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <div className="flex gap-1">
                            {onAssignPalCamp && (
                              <button
                                type="button"
                                onClick={() => onAssignPalCamp(c.speciesId, c.uid, name, campTaskChoice)}
                                className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-[#181425] font-black text-[9px]"
                              >
                                WORK CAMP
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDepositFurry(idx, selectedBox)}
                              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-bold text-[9px]"
                            >
                              BOX {selectedBox + 1}→
                            </button>
                          </div>
                          {tradeEvo && onTriggerLinkEvolve && (
                            <button
                              type="button"
                              onClick={() => onTriggerLinkEvolve(idx)}
                              className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[9px]"
                            >
                              ✨ LINK EVOLVE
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
                      className={`px-2 py-1 rounded text-[10px] font-bold border ${
                        selectedBox === i
                          ? 'bg-emerald-600 border-emerald-300 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      Box {i + 1} ({b.length}/{GAME_LIMITS.PC_BOX_CAPACITY})
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-slate-950 p-2 rounded border border-slate-800 min-h-[84px]">
                  {state.pcBoxes[selectedBox].length === 0 ? (
                    <div className="col-span-full text-center text-slate-500 py-4">
                      Box {selectedBox + 1} empty (0/20 slots used). Total Vault capacity: 12 boxes × 20 = 240 Furries.
                    </div>
                  ) : (
                    state.pcBoxes[selectedBox].map((c, sIdx) => (
                      <button
                        key={c.uid}
                        onClick={() => onWithdrawFurry(selectedBox, sIdx)}
                        className="p-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-left flex items-center gap-1.5"
                      >
                        <QwenSvgView speciesId={c.speciesId} angle="front" className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-emerald-200 truncate">{SPECIES_BY_ID[c.speciesId].name}</div>
                          <div className="text-[10px] text-slate-400">Lv.{c.level} • Withdraw</div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-amber-300">
                  PC ITEM STORAGE ({state.pcItems.length}/{GAME_LIMITS.MAX_PC_ITEM_SLOTS} SLOTS):
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {state.pcItems.map((slot) => (
                    <div key={slot.itemId} className="p-2 rounded bg-slate-900 border border-slate-700 flex justify-between items-center gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <QwenSvgView itemId={slot.itemId} className="w-6 h-6 shrink-0" />
                        <span className="truncate">{ITEM_BY_ID[slot.itemId]?.name} ×{slot.quantity}</span>
                      </div>
                      <button
                        onClick={() => onWithdrawItem(slot.itemId)}
                        className="px-2 py-0.5 rounded bg-sky-600 text-white font-bold text-[10px] shrink-0"
                      >
                        ←BAG
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* BAY MART SHOP WITH PURE SVG ITEM SPRITES */}
          {tab === 'SHOP' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {shopCatalog.map((it) => (
                <div key={it.id} className="p-2 rounded bg-slate-900 border border-slate-700 flex justify-between items-center gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <QwenSvgView itemId={it.id} className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-100 truncate">{it.name}</div>
                      <div className="text-[10px] text-slate-400 truncate">{it.description}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => onBuyItem(it.id)}
                    className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[10px] shrink-0"
                  >
                    {it.price} CR
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* 151-SPECIES PURE-SVG FURRIDEX WITH 4-ANGLE + ARTICULATED RIG + WIREFRAME INSPECTOR */}
          {tab === 'FURRIDEX' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1 space-y-2 bg-slate-900 p-2.5 rounded-lg border border-slate-700">
                <div className="flex justify-center bg-slate-950/90 rounded-lg border border-slate-800 p-2">
                  <QwenSvgView
                    speciesId={selectedSp.id}
                    angle={dexAngle}
                    wireframe={dexWireframe}
                    animState={dexAnim}
                    className="w-36 h-36"
                    playCryOnClick
                  />
                </div>

                {/* 4-Angle Turntable Controls */}
                <div className="grid grid-cols-4 gap-1">
                  {(['front', 'back', 'left', 'right'] as const).map((ang) => (
                    <button
                      key={ang}
                      type="button"
                      onClick={() => setDexAngle(ang)}
                      className={`py-1 rounded text-[9px] font-black border uppercase ${
                        dexAngle === ang
                          ? 'bg-sky-500 border-sky-200 text-slate-950'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {ang}
                    </button>
                  ))}
                </div>

                {/* Articulated Motion + Wireframe Rig Controls */}
                <div className="grid grid-cols-4 gap-1">
                  {(['idle', 'walk', 'attack'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setDexAnim(st)}
                      className={`py-1 rounded text-[9px] font-bold border uppercase ${
                        dexAnim === st
                          ? 'bg-amber-400 border-amber-200 text-slate-950'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setDexWireframe((w) => !w)}
                    className={`py-1 rounded text-[9px] font-black border flex items-center justify-center gap-0.5 ${
                      dexWireframe
                        ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                        : 'bg-slate-950 border-slate-700 text-cyan-300 hover:bg-slate-800'
                    }`}
                  >
                    <Eye className="w-3 h-3" /> RIG
                  </button>
                </div>

                <div className="text-center">
                  <div className="font-black text-amber-300 text-sm">
                    #{String(selectedSp.id).padStart(3, '0')} {selectedSp.name}
                  </div>
                  <div className="text-[10px] text-slate-400">{selectedSp.title} • {selectedSp.sku}</div>
                  <div className="flex justify-center flex-wrap gap-1 mt-1">
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-950 border border-indigo-400/60 text-indigo-200 font-bold">
                      {selectedSp.furryType.replace('_', ' ')}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-amber-200 font-bold">
                      {selectedSp.bodyForm} Form
                    </span>
                    {selectedSp.types.map((t) => (
                      <span key={t} className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}>
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug">{selectedSp.lore}</p>
                <div className="text-[10px] text-sky-300">Bay Habitat: {selectedSp.bayHabitat}</div>

                {/* Full Interactive Evolution Line in Furridex */}
                {(() => {
                  const chain = getEvolutionChain(selectedSp.id);
                  if (chain.length <= 1) return null;
                  return (
                    <div className="bg-slate-950 p-1.5 rounded border border-slate-800 space-y-1">
                      <div className="text-[9px] font-black text-amber-300 uppercase">Evolution Family:</div>
                      <div className="flex items-center gap-1 flex-wrap">
                        {chain.map((step, i) => {
                          const st = SPECIES_BY_ID[step.speciesId];
                          return (
                            <React.Fragment key={step.speciesId}>
                              {i > 0 && (
                                <span className="text-[8.5px] font-bold text-emerald-300">
                                  ▸({step.requirement})
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => setSelectedDexId(step.speciesId)}
                                className={`px-1.5 py-0.5 rounded text-[9px] font-black border flex items-center gap-1 ${
                                  selectedSp.id === step.speciesId
                                    ? 'bg-amber-400 border-amber-200 text-slate-950'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800'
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

                <div className="grid grid-cols-3 gap-1 text-[10px] bg-slate-950 p-1.5 rounded">
                  <span>HP {selectedSp.baseStats.hp}</span>
                  <span>ATK {selectedSp.baseStats.atk}</span>
                  <span>DEF {selectedSp.baseStats.def}</span>
                  <span>SPA {selectedSp.baseStats.spAtk}</span>
                  <span>SPD {selectedSp.baseStats.spDef}</span>
                  <span>SPE {selectedSp.baseStats.spd}</span>
                </div>
              </div>

              <div className="sm:col-span-2 space-y-2">
                <div className="flex flex-wrap gap-1">
                  {(['ALL', 'APEX_RED', 'FERAL_CYAN', 'CAUGHT'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setDexFilter(f)}
                      className={`px-2 py-1 rounded text-[10px] font-bold border ${
                        dexFilter === f
                          ? 'bg-pink-600 border-pink-300 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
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
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                        dexFilter === ft.id
                          ? 'bg-indigo-600 border-indigo-300 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-72 overflow-y-auto pr-1">
                  {filteredSpecies.map((sp) => {
                    const caught = state.caughtSpecies.includes(sp.id);
                    return (
                      <button
                        key={sp.id}
                        onClick={() => setSelectedDexId(sp.id)}
                        className={`p-1.5 rounded border text-left text-[10px] ${
                          selectedDexId === sp.id
                            ? 'bg-sky-900/70 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="font-bold truncate">
                          #{String(sp.id).padStart(3, '0')} {sp.name} {caught ? '★' : ''}
                        </div>
                        <div className="text-[9px] text-slate-400 flex justify-between">
                          <span>{sp.types.join('/')}</span>
                          {sp.sku !== 'BOTH' && (
                            <span className={sp.sku === 'APEX_RED' ? 'text-rose-400' : 'text-cyan-400'}>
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

          {/* HUMAN VOICE ENGINE, 8-BIT BATTLE JUKEBOX & CRT SETTINGS */}
          {tab === 'SETTINGS' && (
            <div className="space-y-3">
              <div className="p-3 rounded bg-slate-900 border border-slate-700 space-y-2.5">
                <div className="font-bold text-sky-300">Human-Like Local Speech Engine (Zero Robotic Eloquence)</div>
                <p className="text-[11px] text-slate-400">
                  Uses Kokoro-82M Neural Human TTS (WebGPU/WASM), natural human OS/Gemini studio voices (Samantha, Daniel, Karen, Moira, Tessa, Rishi), and DCC-style Overmind System AI broadcast delivery.
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(['AUTO', 'KOKORO_NEURAL', 'TAURI_LOCAL_TTS', 'BROWSER_SPEECH', 'OFF'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        audioEngine.updateSettings({ mode: m });
                        setVoiceSettings(audioEngine.getSettings());
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                        voiceSettings.mode === m
                          ? 'bg-sky-600 border-sky-300 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={loadingLlm}
                    onClick={async () => {
                      setLoadingLlm(true);
                      localLlm.setBackend('TRANSFORMERS_JS');
                      await localLlm.initTransformersJs();
                      setLoadingLlm(false);
                    }}
                    className="px-3 py-1.5 rounded bg-indigo-500 hover:bg-indigo-400 text-white font-black text-[11px] flex items-center gap-1"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    {loadingLlm ? 'Loading Transformers.js LLM...' : 'Load Local Transformers.js LLM'}
                  </button>
                  <button
                    type="button"
                    disabled={loadingKokoro}
                    onClick={async () => {
                      setLoadingKokoro(true);
                      await audioEngine.initKokoroTts();
                      setLoadingKokoro(false);
                    }}
                    className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px]"
                  >
                    {loadingKokoro ? 'Loading Kokoro-82M Neural Voices...' : 'Load Kokoro-82M Human Voice'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void audioEngine.speakNpcLine(
                        "NEW ACHIEVEMENT! Audio Check Survivor! You clicked a settings button instead of getting mugged by the X-Team. Reward: One slightly impressed System AI.",
                        'Primal System AI',
                        'primal_ai',
                        state.primalAi.instabilityStage
                      )
                    }
                    className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-black text-[11px]"
                  >
                    Test DCC System AI Voice
                  </button>
                </div>
                {onToggleGlobalWireframe && (
                  <label className="flex items-center gap-2 pt-1 cursor-pointer text-cyan-300 font-bold">
                    <input
                      type="checkbox"
                      checked={globalWireframe}
                      onChange={(e) => onToggleGlobalWireframe(e.target.checked)}
                    />
                    <Eye className="w-3.5 h-3.5" />
                    <span>Show Articulated SVG Skeleton Wireframe Overlay</span>
                  </label>
                )}
              </div>

              <div className="p-3 rounded bg-slate-900 border border-slate-700 space-y-2">
                <div className="font-bold text-pink-300 flex items-center gap-1.5">
                  <Music className="w-4 h-4" /> 8-Bit Battle Music Genre Jukebox (4-Channel Chiptune Synth)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      chiptuneMusic.setPreferredBattleGenre('AUTO');
                      setPreferredGenre('AUTO');
                    }}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                      preferredGenre === 'AUTO'
                        ? 'bg-pink-600 border-pink-300 text-white'
                        : 'bg-slate-950 border-slate-700 text-slate-300'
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
                      className={`px-2.5 py-1 rounded text-[11px] font-bold border ${
                        preferredGenre === track.id
                          ? 'bg-pink-600 border-pink-300 text-white'
                          : 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {track.genreLabel} ({track.bpm} BPM)
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 pt-1 flex-wrap">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={voiceSettings.bgmEnabled}
                      onChange={(e) => {
                        audioEngine.updateSettings({ bgmEnabled: e.target.checked });
                        setVoiceSettings(audioEngine.getSettings());
                      }}
                    />
                    <span>8-Bit Chiptune Music (Auto-Ducks for Human Voices)</span>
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
                    <span>Retro CRT Scanlines</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
