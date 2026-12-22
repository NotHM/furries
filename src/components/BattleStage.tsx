import React, { useEffect, useState } from 'react';
import { Backpack, Music, RotateCw, Shield, Sparkles, Swords, Users } from 'lucide-react';
import {
  BATTLE_GENRE_LIST,
  CHIPTUNE_TRACKS,
  chiptuneMusic,
  type BattleMusicGenreId,
  type MusicTrackId,
} from '../audio/chiptuneMusic';
import { ITEM_BY_ID } from '../data/items';
import { MOVE_BY_ID } from '../data/moves';
import { SPECIES_BY_ID } from '../data/species';
import { ZONE_BY_ID } from '../data/sfWorld';
import { TYPE_COLORS, getTypeEffectiveness } from '../data/typesMatrix';
import { estimateCaptureChancePct } from '../engine/battleEngine';
import type { QwenSvgAngle } from '../engine/qwenSvgRuntime';
import type { GameState } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface BattleStageProps {
  state: GameState;
  wireframe?: boolean;
  onUseMove: (moveIdx: number) => void;
  onUseBattleItem: (itemId: string) => void;
  onBondSurge: () => void;
  onThrowPod: (podItemId: string) => void;
  onSwitchFurry: (partyIdx: number) => void;
  onRun: () => void;
  onFinishClose: () => void;
}

const ANGLES: QwenSvgAngle[] = ['front', 'left', 'back', 'right'];

function getArenaPalette(biome: string | undefined, isXTeam?: boolean) {
  if (isXTeam) {
    return { skyTop: '#3b0764', skyBot: '#9f1239', groundTop: '#1e1b4b', groundBot: '#0f172a', padFill: '#4c1d95', padRim: '#f43f5e' };
  }
  switch (biome) {
    case 'COAST':
    case 'BRIDGE':
      return { skyTop: '#0369a1', skyBot: '#38bdf8', groundTop: '#fef3c7', groundBot: '#d97706', padFill: '#fde68a', padRim: '#b45309' };
    case 'CAVE':
      return { skyTop: '#1c1917', skyBot: '#44403c', groundTop: '#57534e', groundBot: '#292524', padFill: '#78716c', padRim: '#292524' };
    case 'TECH':
    case 'COLISEUM':
      return { skyTop: '#1e1b4b', skyBot: '#312e81', groundTop: '#334155', groundBot: '#0f172a', padFill: '#475569', padRim: '#38bdf8' };
    case 'CITY':
      return { skyTop: '#0c4a6e', skyBot: '#7dd3fc', groundTop: '#cbd5e1', groundBot: '#64748b', padFill: '#e2e8f0', padRim: '#475569' };
    default: // TOWN / FOREST / ROUTE
      return { skyTop: '#38bdf8', skyBot: '#bae6fd', groundTop: '#86efac', groundBot: '#22c55e', padFill: '#4ade80', padRim: '#15803d' };
  }
}

export const BattleStage: React.FC<BattleStageProps> = ({
  state,
  wireframe = false,
  onUseMove,
  onUseBattleItem,
  onBondSurge,
  onThrowPod,
  onSwitchFurry,
  onRun,
  onFinishClose,
}) => {
  const [subMenu, setSubMenu] = useState<'ROOT' | 'MOVES' | 'PODS' | 'ITEMS' | 'PARTY'>('MOVES');
  const [playerAngle, setPlayerAngle] = useState<QwenSvgAngle>('back');
  const [enemyAngle, setEnemyAngle] = useState<QwenSvgAngle>('front');
  const [activeTrack, setActiveTrack] = useState<MusicTrackId>(() => chiptuneMusic.getCurrentTrack().id);
  const [shakeStage, setShakeStage] = useState(false);
  const [throwingPodId, setThrowingPodId] = useState<string | null>(null);
  const [popupKey, setPopupKey] = useState(0);

  const battle = state.battle;

  useEffect(() => {
    if (!battle) return;
    const unsub = chiptuneMusic.subscribe(setActiveTrack);
    chiptuneMusic.startBattleMusic(battle.kind);
    return () => {
      unsub();
      chiptuneMusic.startOverworldMusic();
    };
  }, [battle?.kind]);

  // Trigger micro-shake + floating damage popups cleanly on each combat turn!
  useEffect(() => {
    if (!battle || battle.turn <= 1) return;
    setPopupKey((k) => k + 1);
    const hasDmg = battle.lastBeats?.some((b) => (b.damage ?? 0) > 0);
    if (hasDmg) {
      setShakeStage(true);
      const t = window.setTimeout(() => setShakeStage(false), 300);
      return () => window.clearTimeout(t);
    }
  }, [battle?.turn]);

  if (!battle) return null;

  const playerMon = state.party[battle.activePlayerIdx];
  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  const playerSp = SPECIES_BY_ID[playerMon.speciesId];
  const enemySp = SPECIES_BY_ID[enemyMon.speciesId];
  const zone = ZONE_BY_ID[state.zoneId];
  const palette = getArenaPalette(zone?.biome, battle.isXTeamAmbush);

  const podsInBag = state.bag.filter((s) => ITEM_BY_ID[s.itemId]?.category === 'CAPTURE' && s.quantity > 0);
  const healingItemsInBag = state.bag.filter((s) => {
    const it = ITEM_BY_ID[s.itemId];
    return it && it.category === 'CONSUMABLE' && (it.healHp || it.curesStatus || it.statBoost) && s.quantity > 0;
  });

  const pHpPct = Math.max(0, Math.round((playerMon.currentHp / playerMon.maxHp) * 100));
  const eHpPct = Math.max(0, Math.round((enemyMon.currentHp / enemyMon.maxHp) * 100));
  const expPct = Math.min(100, Math.max(4, Math.round((playerMon.exp / Math.max(1, playerMon.nextLevelExp)) * 100)));
  const bondPct = Math.min(100, Math.max(0, battle.bondGauge ?? 0));
  const isWildBattle = battle.kind === 'WILD' || battle.kind === 'LEGENDARY';
  const baseCatchPct = isWildBattle
    ? estimateCaptureChancePct(enemyMon, podsInBag[0]?.itemId ?? 'capture_pod')
    : 0;

  const enemyDmgBeat = battle.lastBeats?.find((b) => b.targetSide === 'ENEMY' && (b.damage ?? 0) > 0);
  const playerDmgBeat = battle.lastBeats?.find((b) => b.targetSide === 'PLAYER' && (b.damage ?? 0) > 0);
  const playerHealBeat = battle.lastBeats?.find((b) => b.targetSide === 'PLAYER' && (b.heal ?? 0) > 0);

  const cycleMusicGenre = () => {
    const idx = BATTLE_GENRE_LIST.findIndex((t) => t.id === activeTrack);
    const next = BATTLE_GENRE_LIST[(idx + 1) % BATTLE_GENRE_LIST.length];
    chiptuneMusic.setPreferredBattleGenre(next.id as BattleMusicGenreId);
    chiptuneMusic.playTrack(next.id as BattleMusicGenreId);
  };

  const handlePodClick = (podId: string) => {
    setThrowingPodId(podId);
    window.setTimeout(() => {
      setThrowingPodId(null);
      onThrowPod(podId);
    }, 680);
  };

  const headerLabel = battle.isXTeamAmbush
    ? '⚡ X-TEAM AMBUSH — CHAZ & VEXIA'
    : battle.kind === 'GAUNTLET'
    ? `👑 MT. TAM GAUNTLET ${battle.gauntletStep}/5`
    : !isWildBattle && battle.trainerName
    ? `⚔️ TRAINER: ${battle.trainerClass} ${battle.trainerName}`
    : battle.kind === 'LEGENDARY'
    ? `⭐ LEGENDARY WILD • CATCHABLE`
    : `🌿 WILD FURRY • CATCHABLE`;

  return (
    <div className="flex flex-col gap-2">
      {/* Classic 8-Bit Diagonal Handheld Battle Screen (100% Pure SVG Stage) */}
      <div
        className={`relative w-full aspect-[16/11] rounded-lg overflow-hidden gb-bezel select-none ${
          shakeStage ? 'rpg-shake' : ''
        }`}
      >
        {/* Painted 8-Bit SF Bay Scenic Backdrop + Diagonal Battle Turf Pads */}
        <svg viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice" className="w-full h-full block">
          <defs>
            <linearGradient id="battle-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.skyTop} />
              <stop offset="100%" stopColor={palette.skyBot} />
            </linearGradient>
            <linearGradient id="battle-ground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={palette.groundTop} />
              <stop offset="100%" stopColor={palette.groundBot} />
            </linearGradient>
          </defs>
          <rect width="320" height="122" fill="url(#battle-sky)" />
          {/* Distant SF Bay Silhouette (Golden Gate + Hills) */}
          <path d="M0,122 L45,86 L105,110 L175,78 L245,108 L320,82 L320,122 Z" fill={palette.skyTop} opacity="0.35" />
          <line x1="120" y1="88" x2="120" y2="122" stroke="#ea580c" strokeWidth="3" opacity="0.55" />
          <line x1="200" y1="88" x2="200" y2="122" stroke="#ea580c" strokeWidth="3" opacity="0.55" />
          <path d="M90,115 Q120,86 160,108 Q200,86 230,115" fill="none" stroke="#ea580c" strokeWidth="1.5" opacity="0.55" />

          {/* Ground Horizon */}
          <rect y="122" width="320" height="98" fill="url(#battle-ground)" />
          <line x1="0" y1="122" x2="320" y2="122" stroke="#181425" strokeWidth="2" opacity="0.4" />

          {/* Upper-Right Enemy Oval Turf Platform */}
          <ellipse cx="234" cy="128" rx="64" ry="18" fill={palette.padFill} stroke={palette.padRim} strokeWidth="3" />
          <ellipse cx="234" cy="128" rx="48" ry="11" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.35" />

          {/* Lower-Left Player Oval Turf Platform */}
          <ellipse cx="88" cy="196" rx="76" ry="20" fill={palette.padFill} stroke={palette.padRim} strokeWidth="3" />
          <ellipse cx="88" cy="196" rx="56" ry="12" fill="none" stroke="#ffffff" strokeWidth="1.5" opacity="0.35" />
        </svg>

        {/* Top Bar Overlay: Battle Title + Compact One-Tap Music Genre Button */}
        <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1 pointer-events-none">
          <div
            className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wide shadow border ${
              battle.isXTeamAmbush
                ? 'bg-rose-600 border-amber-300 text-white'
                : isWildBattle
                ? 'bg-emerald-700/95 border-emerald-200 text-white'
                : 'bg-[#181425]/90 border-amber-300/70 text-amber-200'
            }`}
          >
            {headerLabel}
          </div>
          <button
            type="button"
            onClick={cycleMusicGenre}
            title="Tap to switch 8-Bit Battle Music Genre"
            className="pointer-events-auto px-2 py-0.5 rounded bg-[#181425]/85 hover:bg-[#2a2442] border border-amber-300/60 text-[9px] font-bold text-amber-200 flex items-center gap-1"
          >
            <Music className="w-3 h-3 text-pink-400" />
            <span>{CHIPTUNE_TRACKS[activeTrack]?.genreLabel ?? '8-Bit'}</span>
          </button>
        </div>

        {/* TOP-LEFT: Enemy Classic Parchment Status Plate */}
        <div className="absolute top-9 left-2 w-[47%] rpg-parchment rounded-md px-2 py-1.5">
          <div className="flex items-center justify-between gap-1 text-[11px] font-black leading-none">
            <span className="truncate">{enemySp.name}</span>
            <span className="text-[10px] text-amber-800 shrink-0">Lv{enemyMon.level}</span>
          </div>
          <div className="flex items-center justify-between gap-1 mt-1">
            <div className="flex gap-1">
              {enemySp.types.map((t) => (
                <span key={t} className={`text-[8px] px-1 py-0.2 rounded font-black ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}>
                  {t}
                </span>
              ))}
              {enemyMon.status !== 'NONE' && (
                <span className="text-[8px] px-1 rounded bg-purple-700 text-white font-black">{enemyMon.status}</span>
              )}
            </div>
            {baseCatchPct > 0 ? (
              <span className="text-[8px] font-black px-1 rounded bg-emerald-700 text-white">
                {baseCatchPct}% COLLAR
              </span>
            ) : (
              <span className="text-[8px] font-black px-1 rounded bg-rose-700 text-white">
                TRAINER PAL
              </span>
            )}
          </div>
          <div className="w-full h-2 bg-stone-800 rounded-sm overflow-hidden mt-1 border border-stone-900">
            <div
              className={`h-full transition-all duration-300 ${
                eHpPct > 50 ? 'bg-emerald-500' : eHpPct > 22 ? 'bg-amber-400' : 'bg-rose-500'
              }`}
              style={{ width: `${eHpPct}%` }}
            />
          </div>
          <div className="flex justify-between text-[8px] font-bold text-stone-700 mt-0.5">
            <span>HP {enemyMon.currentHp}/{enemyMon.maxHp}</span>
            {battle.enemyTeam.length > 1 && (
              <span>{battle.enemyTeam.filter((e) => e.currentHp > 0).length}/{battle.enemyTeam.length} Pals</span>
            )}
          </div>
        </div>

        {/* OPPOSING TRAINER AVATAR (Visibly displayed in every Trainer/Gym/Story/X-Team duel!) */}
        {!isWildBattle && (
          <div
            className="absolute right-[1%] top-[7%] w-[19%] aspect-square flex flex-col items-center justify-center pointer-events-none opacity-95"
            title={`${battle.trainerClass ?? 'Trainer'} ${battle.trainerName ?? ''}`}
          >
            <QwenSvgView
              actorId={battle.trainerSpriteId ?? 'npc_collar_grunt'}
              angle="front"
              wireframe={wireframe}
              className="w-full h-full drop-shadow-[0_3px_3px_rgba(0,0,0,0.45)]"
            />
          </div>
        )}

        {/* UPPER-RIGHT: Enemy Furry SVG Fighter */}
        <div
          className={`absolute ${
            !isWildBattle ? 'right-[14%]' : 'right-[6%]'
          } top-[9%] w-[33%] aspect-square flex items-center justify-center`}
        >
          <QwenSvgView
            speciesId={enemyMon.speciesId}
            angle={enemyAngle}
            wireframe={wireframe}
            animState={battle.enemyAnim}
            playCryOnClick
            className="w-full h-full drop-shadow-[0_4px_4px_rgba(0,0,0,0.45)]"
          />
          <button
            type="button"
            onClick={() => setEnemyAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
            aria-label="Rotate enemy camera angle"
            className="absolute -bottom-1 right-0 p-1 rounded-full bg-[#181425]/75 text-amber-200 border border-amber-300/40"
          >
            <RotateCw className="w-2.5 h-2.5" />
          </button>
          {throwingPodId && (
            <div className="absolute inset-0 flex items-center justify-center pod-throw-anim pointer-events-none">
              <QwenSvgView itemId={throwingPodId} className="w-12 h-12 drop-shadow-lg" />
            </div>
          )}
          {enemyDmgBeat && (
            <div
              key={`edmg-${popupKey}`}
              className="dmg-pop absolute -top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-rose-600 border-2 border-white text-white font-black text-xs shadow-lg pointer-events-none whitespace-nowrap"
            >
              -{enemyDmgBeat.damage}
              {enemyDmgBeat.crit ? ' CRIT!' : (enemyDmgBeat.effectiveness ?? 1) >= 2 ? ' 2×!' : ''}
            </div>
          )}
        </div>

        {/* LOWER-LEFT: Player Furry SVG Fighter (True BACK view!) */}
        <div className="absolute left-[4%] bottom-[2%] w-[41%] aspect-square flex items-center justify-center">
          <QwenSvgView
            speciesId={playerMon.speciesId}
            angle={playerAngle}
            wireframe={wireframe}
            animState={battle.playerAnim}
            playCryOnClick
            className="w-full h-full drop-shadow-[0_5px_5px_rgba(0,0,0,0.5)]"
          />
          <button
            type="button"
            onClick={() => setPlayerAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
            aria-label="Rotate player camera angle"
            className="absolute bottom-2 left-1 p-1 rounded-full bg-[#181425]/75 text-amber-200 border border-amber-300/40"
          >
            <RotateCw className="w-2.5 h-2.5" />
          </button>
          {playerDmgBeat && (
            <div
              key={`pdmg-${popupKey}`}
              className="dmg-pop absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-rose-600 border-2 border-white text-white font-black text-xs shadow-lg pointer-events-none"
            >
              -{playerDmgBeat.damage}
            </div>
          )}
          {playerHealBeat && (
            <div
              key={`pheal-${popupKey}`}
              className="dmg-pop absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-emerald-600 border-2 border-white text-white font-black text-xs shadow-lg pointer-events-none"
            >
              +{playerHealBeat.heal} HP
            </div>
          )}
        </div>

        {/* BOTTOM-RIGHT: Player Classic Parchment Status Plate + EXP + Pal Bond Surge */}
        <div className="absolute bottom-2 right-2 w-[50%] rpg-parchment rounded-md px-2 py-1.5">
          <div className="flex items-center justify-between gap-1 text-[11px] font-black leading-none">
            <span className="truncate">{playerMon.nickname || playerSp.name}</span>
            <span className="text-[10px] text-amber-800 shrink-0">Lv{playerMon.level}</span>
          </div>
          <div className="w-full h-2.5 bg-stone-800 rounded-sm overflow-hidden mt-1 border border-stone-900">
            <div
              className={`h-full transition-all duration-300 ${
                pHpPct > 50 ? 'bg-emerald-500' : pHpPct > 22 ? 'bg-amber-400' : 'bg-rose-500'
              }`}
              style={{ width: `${pHpPct}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[9px] font-black text-stone-800 mt-0.5">
            <span>HP {playerMon.currentHp}/{playerMon.maxHp}</span>
            <span className="text-amber-700">BOND {bondPct}%</span>
          </div>
          {/* Classic Blue EXP Progress Bar */}
          <div className="w-full h-1 bg-stone-300 rounded-full overflow-hidden mt-0.5">
            <div className="h-full bg-sky-600 transition-all duration-500" style={{ width: `${expPct}%` }} />
          </div>
        </div>
      </div>

      {/* Classic Parchment-Cream RPG Battle Narrative Box */}
      <div className="rpg-parchment rounded-lg px-3 py-2 min-h-[60px] text-xs font-bold leading-snug space-y-0.5">
        {battle.log.slice(-2).map((line, i, arr) => (
          <div key={i} className={i === arr.length - 1 ? 'text-[#181425]' : 'text-stone-600 text-[11px]'}>
            {i === arr.length - 1 ? '▸ ' : ''}
            {line}
          </div>
        ))}
      </div>

      {/* Action Controls */}
      {battle.finished ? (
        <button
          onClick={onFinishClose}
          className="w-full py-3 rounded-lg bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425] font-black text-sm tracking-wide shadow-md"
        >
          CONTINUE ADVENTURE ▸
        </button>
      ) : (
        <div className="space-y-1.5">
          {/* Palworld Partner Bond Surge Button when 100% charged! */}
          {bondPct >= 100 && (
            <button
              type="button"
              onClick={onBondSurge}
              className="w-full py-2 rounded-lg bg-gradient-to-r from-amber-400 via-yellow-300 to-orange-400 border-2 border-[#181425] text-[#181425] font-black text-xs tracking-wide shadow animate-pulse flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" /> UNLEASH PAL BOND SURGE (MAX ZOOMIES + HEAL!)
            </button>
          )}

          {/* Classic 4-Tab Action Bar */}
          <div className="grid grid-cols-4 gap-1.5 text-[11px] font-black">
            <button
              onClick={() => setSubMenu('MOVES')}
              className={`py-2 rounded-lg border-2 flex items-center justify-center gap-1 ${
                subMenu === 'MOVES'
                  ? 'bg-rose-600 border-amber-300 text-white'
                  : 'bg-[#252038] border-[#12101d] text-stone-200'
              }`}
            >
              <Swords className="w-3.5 h-3.5" /> FIGHT
            </button>
            <button
              onClick={() => setSubMenu('PODS')}
              className={`py-2 rounded-lg border-2 flex items-center justify-center gap-1 ${
                subMenu === 'PODS'
                  ? isWildBattle
                    ? 'bg-emerald-600 border-amber-300 text-white'
                    : 'bg-stone-600 border-stone-400 text-stone-200'
                  : isWildBattle
                  ? 'bg-[#1b3a2e] border-emerald-500/70 text-emerald-200'
                  : 'bg-[#252038] border-[#12101d] text-stone-400'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> {isWildBattle ? 'COLLAR' : 'OWNED'}
            </button>
            <button
              onClick={() => setSubMenu('ITEMS')}
              className={`py-2 rounded-lg border-2 flex items-center justify-center gap-1 ${
                subMenu === 'ITEMS'
                  ? 'bg-amber-500 border-amber-200 text-[#181425]'
                  : 'bg-[#252038] border-[#12101d] text-stone-200'
              }`}
            >
              <Backpack className="w-3.5 h-3.5" /> ITEMS
            </button>
            <button
              onClick={() => setSubMenu(subMenu === 'PARTY' ? 'ROOT' : 'PARTY')}
              className={`py-2 rounded-lg border-2 flex items-center justify-center gap-1 ${
                subMenu === 'PARTY'
                  ? 'bg-sky-600 border-amber-300 text-white'
                  : 'bg-[#252038] border-[#12101d] text-stone-200'
              }`}
            >
              <Users className="w-3.5 h-3.5" /> PALS
            </button>
          </div>

          {subMenu === 'MOVES' && (
            <div className="grid grid-cols-2 gap-1.5">
              {playerMon.moves.map((slot, idx) => {
                const mv = MOVE_BY_ID[slot.moveId];
                if (!mv) return null;
                const eff = mv.power > 0 ? getTypeEffectiveness(mv.type, enemySp.types) : 1;
                return (
                  <button
                    key={slot.moveId}
                    disabled={Boolean(throwingPodId)}
                    onClick={() => onUseMove(idx)}
                    className="p-2 rounded-lg rpg-parchment hover:bg-[#fff9eb] text-left transition active:translate-y-0.5"
                  >
                    <div className="flex justify-between items-center text-xs font-black">
                      <span className="truncate">{mv.name}</span>
                      <span className={`text-[8px] px-1.5 py-0.5 rounded font-black ${TYPE_COLORS[mv.type].bg} ${TYPE_COLORS[mv.type].text}`}>
                        {mv.type}
                      </span>
                    </div>
                    <div className="text-[10px] text-stone-700 font-bold flex justify-between mt-0.5">
                      <span>{mv.power > 0 ? `PWR ${mv.power}` : 'STATUS'}</span>
                      <span>
                        PP {slot.currentPp}/{slot.maxPp}
                        {eff >= 2 ? ' • 2×!' : eff === 0 ? ' • 0×' : eff < 1 ? ' • ½×' : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {subMenu === 'PODS' && (
            <div className="grid grid-cols-2 gap-1.5">
              {!isWildBattle ? (
                <div className="col-span-2 rpg-parchment rounded-lg p-2.5 text-center text-[11px] font-bold text-[#181425]">
                  ⚔️ This Furry already belongs to <span className="text-rose-700 font-black">{battle.trainerName ?? 'another Trainer'}</span>!
                  <div className="text-[10px] text-stone-700 mt-0.5">
                    Tap roaming <span className="text-emerald-800 font-black">WILD Furries</span> in Bay tall grass to clasp a Bond Collar!
                  </div>
                </div>
              ) : podsInBag.length === 0 ? (
                <div className="col-span-2 text-center text-xs text-stone-300 py-3">
                  Out of Bond Collars! Stitch free collars at your Den Camp or buy more at any Bay Mart.
                </div>
              ) : (
                podsInBag.map((slot) => {
                  const item = ITEM_BY_ID[slot.itemId];
                  const pct = estimateCaptureChancePct(enemyMon, slot.itemId);
                  return (
                    <button
                      key={slot.itemId}
                      disabled={Boolean(throwingPodId)}
                      onClick={() => handlePodClick(slot.itemId)}
                      className="p-2 rounded-lg rpg-parchment hover:bg-[#fff9eb] text-left text-xs flex items-center gap-2"
                    >
                      <QwenSvgView itemId={slot.itemId} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                          <span className="truncate">{item.name}</span>
                          <span className="text-amber-800 shrink-0">×{slot.quantity}</span>
                        </div>
                        <div className="text-[10px] font-bold text-emerald-800">
                          {pct}% Bond Odds
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {subMenu === 'ITEMS' && (
            <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
              {healingItemsInBag.length === 0 ? (
                <div className="col-span-2 text-center text-xs text-stone-300 py-3">
                  No healing snacks or cures in Bag! Grab Mission Burritos or Castro Oat Matcha at a Mart.
                </div>
              ) : (
                healingItemsInBag.map((slot) => {
                  const item = ITEM_BY_ID[slot.itemId];
                  return (
                    <button
                      key={slot.itemId}
                      onClick={() => {
                        onUseBattleItem(slot.itemId);
                        setSubMenu('MOVES');
                      }}
                      className="p-2 rounded-lg rpg-parchment hover:bg-[#fff9eb] text-left text-xs flex items-center gap-2"
                    >
                      <QwenSvgView itemId={slot.itemId} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-black truncate">{item.name} ×{slot.quantity}</div>
                        <div className="text-[9px] text-stone-700 truncate">{item.description}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {(subMenu === 'PARTY' || subMenu === 'ROOT') && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                {state.party.map((mon, idx) => {
                  const sp = SPECIES_BY_ID[mon.speciesId];
                  return (
                    <button
                      key={mon.uid}
                      disabled={mon.currentHp <= 0 || idx === battle.activePlayerIdx}
                      onClick={() => {
                        onSwitchFurry(idx);
                        setSubMenu('MOVES');
                      }}
                      className="p-2 rounded-lg rpg-parchment text-left text-xs disabled:opacity-45 flex items-center gap-2"
                    >
                      <QwenSvgView speciesId={mon.speciesId} angle="front" className="w-9 h-9 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-black truncate">
                          {mon.nickname || sp.name} Lv.{mon.level}
                        </div>
                        <div className="text-[10px] font-bold text-stone-700">
                          HP {mon.currentHp}/{mon.maxHp}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {battle.canRun && (
                <button
                  onClick={onRun}
                  className="w-full py-1.5 rounded-lg bg-[#2a2442] hover:bg-[#363055] border border-stone-600 text-stone-200 font-bold text-xs flex items-center justify-center gap-1"
                >
                  <Shield className="w-3.5 h-3.5" /> SLIP AWAY INTO THE FOG
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
