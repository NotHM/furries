import React, { useEffect, useState } from 'react';
import {
  Award,
  Backpack,
  Heart,
  LogOut,
  Megaphone,
  MessageCircle,
  Music,
  RotateCw,
  Smile,
  Swords,
  Users,
} from 'lucide-react';
import {
  BATTLE_GENRE_LIST,
  CHIPTUNE_TRACKS,
  chiptuneMusic,
  type BattleMusicGenreId,
  type MusicTrackId,
} from '../audio/chiptuneMusic';
import { audioEngine } from '../audio/voiceAndChipEngine';
import { ITEM_BY_ID } from '../data/items';
import { MOVE_BY_ID } from '../data/moves';
import { SPECIES_BY_ID } from '../data/species';
import { ZONE_BY_ID } from '../data/sfWorld';
import { TYPE_COLORS, getTypeEffectiveness } from '../data/typesMatrix';
import { VIBE_ARCHETYPE_META } from '../data/vibeCheckData';
import { estimateVibeGainPct } from '../engine/battleEngine';
import type { QwenSvgAngle } from '../engine/qwenSvgRuntime';
import type { BattleBeat, GameState } from '../types/core';
import { BattleBackdrop } from './battleBackdrops';
import { BattleVfxLayer } from './battleVfx';
import { QwenSvgView } from './QwenSvgView';

interface BattleStageProps {
  state: GameState;
  wireframe?: boolean;
  onUseMove: (moveIdx: number) => void;
  onUseBattleItem: (itemId: string) => void;
  onBondSurge: () => void;
  onThrowPod: (podItemId: string) => void;
  onVibeAction: (action: 'BOOP' | 'FLEX') => void;
  onOpenBanter: () => void;
  onAnswerBanter: (optionIdx: number) => void;
  onTrainerHeckle: () => void;
  onAcceptPostSparRecruit: () => void;
  onDeclinePostSparRecruit: () => void;
  onSwitchFurry: (partyIdx: number) => void;
  onRun: () => void;
  onFinishClose: () => void;
}

const ANGLES: QwenSvgAngle[] = ['front', 'left', 'back', 'right'];

export const BattleStage: React.FC<BattleStageProps> = ({
  state,
  wireframe = false,
  onUseMove,
  onUseBattleItem,
  onBondSurge,
  onThrowPod,
  onVibeAction,
  onOpenBanter,
  onAnswerBanter,
  onTrainerHeckle,
  onAcceptPostSparRecruit,
  onDeclinePostSparRecruit,
  onSwitchFurry,
  onRun,
  onFinishClose,
}) => {
  const [subMenu, setSubMenu] = useState<'MOVES' | 'VIBE' | 'ITEMS' | 'PARTY'>('MOVES');
  const [playerAngle, setPlayerAngle] = useState<QwenSvgAngle>('back');
  const [enemyAngle, setEnemyAngle] = useState<QwenSvgAngle>('front');
  const [activeTrack, setActiveTrack] = useState<MusicTrackId>(() => chiptuneMusic.getCurrentTrack().id);
  const [shakeStage, setShakeStage] = useState(false);
  const [vibeBurstKey, setVibeBurstKey] = useState(0);
  const [popupKey, setPopupKey] = useState(0);
  const [speedMult, setSpeedMult] = useState<1 | 1.5 | 2>(1);
  const [beatQueue, setBeatQueue] = useState<BattleBeat[]>([]);
  const [beatIdx, setBeatIdx] = useState(-1);
  const [displayPlayerHp, setDisplayPlayerHp] = useState<number | null>(null);
  const [displayEnemyHp, setDisplayEnemyHp] = useState<number | null>(null);
  const [displayVibe, setDisplayVibe] = useState<number | null>(null);
  const [displayBond, setDisplayBond] = useState<number | null>(null);
  const [skipToken, setSkipToken] = useState(0);
  const lastTurnRef = React.useRef<number>(0);
  const introPlayedRef = React.useRef<string | null>(null);

  const battle = state.battle;

  useEffect(() => {
    if (!battle) {
      lastTurnRef.current = 0;
      introPlayedRef.current = null;
      setBeatQueue([]);
      setBeatIdx(-1);
      setDisplayPlayerHp(null);
      setDisplayEnemyHp(null);
      setDisplayVibe(null);
      setDisplayBond(null);
      return;
    }
    const unsub = chiptuneMusic.subscribe(setActiveTrack);
    chiptuneMusic.startBattleMusic(battle.kind);
    if (battle.trainerId && introPlayedRef.current !== battle.trainerId) {
      introPlayedRef.current = battle.trainerId;
      void audioEngine.prefetchBattleVoices(battle.trainerId);
      void audioEngine.playClipIfExists(
        `${battle.trainerId}_intro`,
        battle.trainerName ?? 'Trainer'
      );
    } else if (battle.isXTeamAmbush && introPlayedRef.current !== 'xteam') {
      introPlayedRef.current = 'xteam';
      void audioEngine.playClipIfExists('xteam_intro_1', 'The X-Team');
    }
    return () => {
      unsub();
      chiptuneMusic.startOverworldMusic();
    };
  }, [battle?.kind, battle?.trainerId, battle?.isXTeamAmbush]);

  // Enqueue turn beats so player & enemy attacks NEVER resolve in the same frame!
  useEffect(() => {
    if (!battle) return;
    if (battle.turn <= 1) {
      lastTurnRef.current = battle.turn;
      setBeatQueue([]);
      setBeatIdx(-1);
      setDisplayPlayerHp(null);
      setDisplayEnemyHp(null);
      setDisplayVibe(null);
      setDisplayBond(null);
      return;
    }
    if (battle.turn === lastTurnRef.current) return;
    lastTurnRef.current = battle.turn;
    const beats = battle.lastBeats ?? [];
    if (beats.length === 0) {
      setBeatQueue([]);
      setBeatIdx(-1);
      setDisplayPlayerHp(null);
      setDisplayEnemyHp(null);
      return;
    }
    setBeatQueue(beats);
    setBeatIdx(0);
    setPopupKey((k) => k + 1);
  }, [battle?.turn, battle?.lastBeats]);

  const activeBeat: BattleBeat | null =
    beatIdx >= 0 && beatIdx < beatQueue.length ? beatQueue[beatIdx] : null;
  const isAnimatingTurn = activeBeat !== null;

  useEffect(() => {
    if (!activeBeat || beatIdx < 0) return;
    if (typeof activeBeat.playerHpAfter === 'number') setDisplayPlayerHp(activeBeat.playerHpAfter);
    if (typeof activeBeat.enemyHpAfter === 'number') setDisplayEnemyHp(activeBeat.enemyHpAfter);
    if (typeof activeBeat.vibeAfter === 'number') setDisplayVibe(activeBeat.vibeAfter);
    if (typeof activeBeat.bondAfter === 'number') setDisplayBond(activeBeat.bondAfter);

    const hasHit = activeBeat.phase === 'ATTACK' && (activeBeat.damage ?? 0) > 0;
    if (hasHit) {
      setPopupKey((k) => k + 1);
      setShakeStage(true);
      audioEngine.playSfx('hit');
    } else if (activeBeat.phase === 'VIBE') {
      setVibeBurstKey((k) => k + 1);
      audioEngine.playSfx('puzzle');
    }
    const shakeTimer = hasHit
      ? window.setTimeout(() => setShakeStage(false), Math.round(280 / speedMult))
      : null;

    const baseMs = activeBeat.durationMs ?? 560;
    const delay = Math.max(180, Math.round(baseMs / speedMult));
    const timer = window.setTimeout(() => {
      if (beatIdx + 1 < beatQueue.length) {
        setBeatIdx(beatIdx + 1);
      } else {
        setBeatIdx(-1);
        setBeatQueue([]);
        setDisplayPlayerHp(null);
        setDisplayEnemyHp(null);
        setDisplayVibe(null);
        setDisplayBond(null);
      }
    }, delay);

    return () => {
      window.clearTimeout(timer);
      if (shakeTimer) window.clearTimeout(shakeTimer);
    };
  }, [beatIdx, beatQueue, speedMult, skipToken]);

  const advanceBeat = () => {
    if (!isAnimatingTurn) return;
    if (beatIdx + 1 < beatQueue.length) {
      setBeatIdx(beatIdx + 1);
      setSkipToken((s) => s + 1);
    } else {
      setBeatIdx(-1);
      setBeatQueue([]);
      setDisplayPlayerHp(null);
      setDisplayEnemyHp(null);
      setDisplayVibe(null);
      setDisplayBond(null);
    }
  };

  useEffect(() => {
    if (!isAnimatingTurn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        advanceBeat();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isAnimatingTurn, beatIdx, beatQueue.length]);

  useEffect(() => {
    if (!battle?.finished || battle.finished !== 'WIN') return;
    if (battle.trainerId) {
      void audioEngine.playClipIfExists(
        `${battle.trainerId}_defeat`,
        battle.trainerName ?? 'Trainer'
      );
    } else if (battle.isXTeamAmbush) {
      void audioEngine.playClipIfExists('xteam_defeat_1', 'The X-Team');
    }
  }, [battle?.finished]);

  if (!battle) return null;

  const playerMon = state.party[battle.activePlayerIdx];
  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  const playerSp = SPECIES_BY_ID[playerMon.speciesId];
  const enemySp = SPECIES_BY_ID[enemyMon.speciesId];
  const zone = ZONE_BY_ID[state.zoneId];

  const isWildBattle = battle.kind === 'WILD' || battle.kind === 'LEGENDARY';
  const shownPlayerHp = displayPlayerHp !== null ? displayPlayerHp : playerMon.currentHp;
  const shownEnemyHp = displayEnemyHp !== null ? displayEnemyHp : enemyMon.currentHp;
  const vibeMeter = Math.min(100, Math.max(0, displayVibe !== null ? displayVibe : battle.vibeMeter ?? 0));
  const vibeMeta = battle.vibeArchetype ? VIBE_ARCHETYPE_META[battle.vibeArchetype] : null;
  const perksInBag = state.bag.filter((s) => {
    const it = ITEM_BY_ID[s.itemId];
    return it && (it.category === 'CAPTURE' || (it.vibeBoost ?? 0) > 0) && s.quantity > 0;
  });
  const healingItemsInBag = state.bag.filter((s) => {
    const it = ITEM_BY_ID[s.itemId];
    return it && it.category === 'CONSUMABLE' && (it.healHp || it.curesStatus || it.statBoost) && s.quantity > 0;
  });

  const pHpPct = Math.max(0, Math.round((shownPlayerHp / Math.max(1, playerMon.maxHp)) * 100));
  const eHpPct = Math.max(0, Math.round((shownEnemyHp / Math.max(1, enemyMon.maxHp)) * 100));
  const expPct = Math.min(100, Math.max(4, Math.round((playerMon.exp / Math.max(1, playerMon.nextLevelExp)) * 100)));
  const bondPct = Math.min(100, Math.max(0, displayBond !== null ? displayBond : battle.bondGauge ?? 0));

  const enemyDmgBeat =
    activeBeat && activeBeat.targetSide === 'ENEMY' && (activeBeat.damage ?? 0) > 0
      ? activeBeat
      : null;
  const playerDmgBeat =
    activeBeat && activeBeat.targetSide === 'PLAYER' && (activeBeat.damage ?? 0) > 0
      ? activeBeat
      : null;
  const playerHealBeat =
    activeBeat && activeBeat.targetSide === 'PLAYER' && (activeBeat.heal ?? 0) > 0
      ? activeBeat
      : null;

  const livePlayerAnim: 'idle' | 'attack' | 'hit' | 'faint' = activeBeat
    ? activeBeat.actor === 'PLAYER' && activeBeat.phase === 'ATTACK'
      ? 'attack'
      : activeBeat.targetSide === 'PLAYER' && (activeBeat.damage ?? 0) > 0 && activeBeat.phase !== 'ANNOUNCE'
      ? 'hit'
      : 'idle'
    : battle.playerAnim;
  const liveEnemyAnim: 'idle' | 'attack' | 'hit' | 'faint' | 'vibed' = activeBeat
    ? activeBeat.actor === 'ENEMY' && activeBeat.phase === 'ATTACK'
      ? 'attack'
      : activeBeat.targetSide === 'ENEMY' && (activeBeat.damage ?? 0) > 0 && activeBeat.phase !== 'ANNOUNCE'
      ? 'hit'
      : activeBeat.phase === 'VIBE'
      ? 'vibed'
      : 'idle'
    : battle.enemyAnim;
  const cycleSpeed = () => setSpeedMult((s) => (s === 1 ? 1.5 : s === 1.5 ? 2 : 1));

  const cycleMusicGenre = () => {
    const idx = BATTLE_GENRE_LIST.findIndex((t) => t.id === activeTrack);
    const next = BATTLE_GENRE_LIST[(idx + 1) % BATTLE_GENRE_LIST.length];
    chiptuneMusic.setPreferredBattleGenre(next.id as BattleMusicGenreId);
    chiptuneMusic.playTrack(next.id as BattleMusicGenreId);
  };

  const triggerVibeAnim = () => setVibeBurstKey((k) => k + 1);

  const trainerTitle = (() => {
    if (!battle.trainerName) return 'Rival Trainer';
    if (battle.trainerClass && battle.trainerName.toLowerCase().includes(battle.trainerClass.toLowerCase())) {
      return battle.trainerName;
    }
    return `${battle.trainerClass ?? ''} ${battle.trainerName}`.trim();
  })();

  const headerLabel = battle.isXTeamAmbush
    ? 'X-TEAM AMBUSH: CHAZ & VEXIA'
    : battle.kind === 'GAUNTLET'
    ? `MT. TAM GAUNTLET ${battle.gauntletStep}/5`
    : !isWildBattle
    ? `SPAR: ${trainerTitle}`
    : battle.kind === 'LEGENDARY'
    ? 'LEGENDARY VIBE CHECK'
    : 'WILD VIBE CHECK';

  const hideRotateButtons = battle.finished || enemyMon.currentHp <= 0 || playerMon.currentHp <= 0;

  return (
    <div className="flex flex-col gap-2">
      <div
        onClick={isAnimatingTurn ? advanceBeat : undefined}
        className={`relative w-full aspect-[16/10] max-h-[52vh] rounded-lg overflow-hidden gb-bezel select-none ${shakeStage ? 'rpg-shake' : ''} ${isAnimatingTurn ? 'cursor-pointer' : ''}`}
      >
        <BattleBackdrop zoneId={state.zoneId} biome={zone?.biome} isXTeam={battle.isXTeamAmbush} />
        {activeBeat && (activeBeat.phase === 'ATTACK' || activeBeat.phase === 'VFX' || activeBeat.phase === 'VIBE' || activeBeat.phase === 'STATUS' || activeBeat.phase === 'HEAL') && (
          <BattleVfxLayer
            vfxKind={activeBeat.vfxKind}
            moveType={activeBeat.moveType}
            targetSide={activeBeat.targetSide}
            vfxKey={`${battle.turn}-${beatIdx}-${popupKey}`}
          />
        )}

        {/* Top Bar Overlay */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1 pointer-events-none flex-wrap">
          <div className="flex items-center gap-1.5">
            <div
              className={`px-2 py-0.5 rounded text-[10px] font-black tracking-wide shadow border-2 border-[#1d211f] ${
                battle.isXTeamAmbush
                  ? 'bg-[#c94a29] text-[#fbf7ec]'
                  : isWildBattle
                  ? 'bg-[#2c6e49] text-[#fbf7ec]'
                  : 'bg-[#232826] text-[#f5efe0]'
              }`}
            >
              {headerLabel}
            </div>
            {battle.activeModifier && (
              <div className="px-1.5 py-0.5 rounded bg-[#1d6f8a] border border-[#1d211f] text-[9px] font-black text-[#fbf7ec]">
                {battle.activeModifier.replace('_', ' ')}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1 pointer-events-auto">
            {battle.canRun && !battle.finished && (
              <button
                type="button"
                onClick={onRun}
                className="px-2 py-0.5 rounded bg-[#eae0c8] hover:bg-[#ded1b2] border-2 border-[#1d211f] text-[9px] font-black text-[#1d211f] flex items-center gap-1"
              >
                <LogOut className="w-2.5 h-2.5" /> PEACE OUT
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                cycleSpeed();
              }}
              title="Toggle battle animation speed"
              className="px-2 py-0.5 rounded bg-[#d49a2a] hover:bg-[#bf8922] border-2 border-[#1d211f] text-[9px] font-black text-[#1d211f]"
            >
              {speedMult}x
            </button>
            <button
              type="button"
              onClick={cycleMusicGenre}
              title="Switch chiptune battle genre"
              className="px-2 py-0.5 rounded bg-[#fbf7ec] hover:bg-[#eae0c8] border-2 border-[#1d211f] text-[9px] font-black text-[#1d211f] flex items-center gap-1"
            >
              <Music className="w-3 h-3 text-[#c94a29]" />
              <span>{CHIPTUNE_TRACKS[activeTrack]?.genreLabel ?? '8-Bit'}</span>
            </button>
          </div>
        </div>

        {/* Enemy Status Plate + Vibe Meter */}
        <div className="absolute top-10 left-2 w-[48%] rpg-parchment rounded-md px-2.5 py-1.5">
          <div className="flex items-center justify-between gap-1 text-[11px] font-black leading-none">
            <span className="truncate">{enemySp.name}</span>
            <span className="text-[10px] text-[#9c4221] shrink-0">Lv.{enemyMon.level}</span>
          </div>
          <div className="flex items-center justify-between gap-1 mt-1 flex-wrap">
            <div className="flex gap-1">
              {enemySp.types.map((t) => (
                <span key={t} className={`text-[8px] px-1 py-0.2 rounded font-black ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}>
                  {t}
                </span>
              ))}
              {enemyMon.status !== 'NONE' && (
                <span className="text-[8px] px-1 rounded bg-[#9c4221] text-[#fbf7ec] font-black">{enemyMon.status}</span>
              )}
            </div>
            {vibeMeta && isWildBattle ? (
              <span className="text-[8px] font-black px-1 rounded bg-[#2c6e49] text-[#fbf7ec]">
                {vibeMeta.label}
              </span>
            ) : (
              <span className="text-[8px] font-black px-1 rounded bg-[#c94a29] text-[#fbf7ec]">
                {battle.vibeMood ?? 'SPAR'}
              </span>
            )}
          </div>
          {/* HP Bar */}
          <div className="w-full h-2 bg-[#232826] rounded-sm overflow-hidden mt-1 border border-[#1d211f]">
            <div
              className={`h-full transition-all duration-300 ${
                eHpPct > 50 ? 'bg-[#2c6e49]' : eHpPct > 22 ? 'bg-[#d49a2a]' : 'bg-[#c94a29]'
              }`}
              style={{ width: `${eHpPct}%` }}
            />
          </div>
          {/* Vibe Meter (0-100%) on Wild Battles */}
          {isWildBattle && (
            <div className="mt-1">
              <div className="w-full h-1.5 bg-[#eae0c8] rounded-sm overflow-hidden border border-[#1d211f]">
                <div
                  className="h-full bg-[#1d6f8a] transition-all duration-300"
                  style={{ width: `${vibeMeter}%` }}
                />
              </div>
              <div className="flex justify-between text-[8px] font-black text-[#1d6f8a] mt-0.5">
                <span>VIBE {vibeMeter}%</span>
                <span>HP {shownEnemyHp}/{enemyMon.maxHp}</span>
              </div>
            </div>
          )}
          {!isWildBattle && (
            <div className="flex justify-between text-[8px] font-bold text-[#545047] mt-0.5">
              <span>HP {shownEnemyHp}/{enemyMon.maxHp}</span>
              {battle.enemyTeam.length > 1 && (
                <span>{battle.enemyTeam.filter((e) => e.currentHp > 0).length}/{battle.enemyTeam.length} left</span>
              )}
            </div>
          )}
        </div>

        {/* Comic Speech Bubble positioned near the enemy Furry (stripped of duplicate quotes) */}
        {battle.enemyQuip && !battle.finished && (
          <div className="absolute top-[52%] right-3 max-w-[44%] bg-[#fbf7ec] border-2 border-[#1d211f] rounded-lg px-2 py-1 text-[9.5px] font-bold text-[#1d211f] shadow quip-pop leading-tight z-10">
            &ldquo;{battle.enemyQuip.trim().replace(/^["'“”]+|["'“”]+$/g, '')}&rdquo;
          </div>
        )}

        {/* Opposing Trainer Avatar */}
        {!isWildBattle && (
          <div className="absolute right-[1%] top-[10%] w-[18%] aspect-square flex items-center justify-center pointer-events-none">
            <QwenSvgView
              actorId={battle.trainerSpriteId ?? 'npc_collar_grunt'}
              angle="front"
              wireframe={wireframe}
              className="w-full h-full drop-shadow-[0_3px_3px_rgba(29,33,31,0.4)]"
            />
          </div>
        )}

        {/* Enemy Furry Sprite */}
        <div
          key={`enemy-${vibeBurstKey}`}
          className={`absolute ${!isWildBattle ? 'right-[14%]' : 'right-[6%]'} top-[11%] w-[33%] aspect-square flex items-center justify-center ${
            vibeBurstKey > 0 ? 'vibe-bounce-anim' : ''
          }`}
        >
          <QwenSvgView
            speciesId={enemyMon.speciesId}
            angle={enemyAngle}
            wireframe={wireframe}
            animState={liveEnemyAnim}
            playCryOnClick
            className={`w-full h-full drop-shadow-[0_4px_4px_rgba(29,33,31,0.38)] ${liveEnemyAnim === 'hit' ? 'battle-hit-flash' : ''}`}
          />
          {!hideRotateButtons && (
            <button
              type="button"
              onClick={() => setEnemyAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
              aria-label="Rotate enemy camera angle"
              className="absolute -bottom-1 right-0 p-1 rounded-full bg-[#fbf7ec] text-[#1d211f] border border-[#1d211f]"
            >
              <RotateCw className="w-2.5 h-2.5" />
            </button>
          )}
          {vibeBurstKey > 0 && (
            <div className="absolute -top-2 right-2 vibe-heart-burst text-[#c94a29] pointer-events-none">
              <Heart className="w-6 h-6 fill-[#c94a29]" />
            </div>
          )}
          {enemyDmgBeat && (
            <div
              key={`edmg-${popupKey}`}
              className="dmg-pop absolute -top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#c94a29] border-2 border-[#fbf7ec] text-[#fbf7ec] font-black text-xs shadow pointer-events-none whitespace-nowrap"
            >
              -{enemyDmgBeat.damage}
              {enemyDmgBeat.crit ? ' CRIT!' : (enemyDmgBeat.effectiveness ?? 1) >= 2 ? ' 2x!' : ''}
            </div>
          )}
        </div>

        {/* Player Furry Sprite */}
        <div className="absolute left-[4%] bottom-[2%] w-[41%] aspect-square flex items-center justify-center">
          <QwenSvgView
            speciesId={playerMon.speciesId}
            angle={playerAngle}
            wireframe={wireframe}
            animState={livePlayerAnim}
            playCryOnClick
            className={`w-full h-full drop-shadow-[0_5px_5px_rgba(29,33,31,0.42)] ${livePlayerAnim === 'hit' ? 'battle-hit-flash' : ''}`}
          />
          {!hideRotateButtons && (
            <button
              type="button"
              onClick={() => setPlayerAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
              aria-label="Rotate player camera angle"
              className="absolute bottom-2 left-1 p-1 rounded-full bg-[#fbf7ec] text-[#1d211f] border border-[#1d211f]"
            >
              <RotateCw className="w-2.5 h-2.5" />
            </button>
          )}
          {playerDmgBeat && (
            <div
              key={`pdmg-${popupKey}`}
              className="dmg-pop absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#c94a29] border-2 border-[#fbf7ec] text-[#fbf7ec] font-black text-xs shadow pointer-events-none"
            >
              -{playerDmgBeat.damage}
            </div>
          )}
          {playerHealBeat && (
            <div
              key={`pheal-${popupKey}`}
              className="dmg-pop absolute top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#2c6e49] border-2 border-[#fbf7ec] text-[#fbf7ec] font-black text-xs shadow pointer-events-none"
            >
              +{playerHealBeat.heal} HP
            </div>
          )}
        </div>

        {/* Player Status Plate */}
        <div className="absolute bottom-2 right-2 w-[49%] rpg-parchment rounded-md px-2.5 py-1.5">
          <div className="flex items-center justify-between gap-1 text-[11px] font-black leading-none">
            <span className="truncate">{playerMon.nickname || playerSp.name}</span>
            <span className="text-[10px] text-[#9c4221] shrink-0">Lv.{playerMon.level}</span>
          </div>
          <div className="w-full h-2.5 bg-[#232826] rounded-sm overflow-hidden mt-1 border border-[#1d211f]">
            <div
              className={`h-full transition-all duration-300 ${
                pHpPct > 50 ? 'bg-[#2c6e49]' : pHpPct > 22 ? 'bg-[#d49a2a]' : 'bg-[#c94a29]'
              }`}
              style={{ width: `${pHpPct}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[9px] font-black text-[#1d211f] mt-0.5">
            <span>HP {shownPlayerHp}/{playerMon.maxHp}</span>
            <span className="text-[#9c4221]">SYNC {bondPct}%</span>
          </div>
          <div className="w-full h-1.5 bg-[#eae0c8] rounded-full overflow-hidden mt-0.5 border border-[#1d211f]/40">
            <div className="h-full bg-[#1d6f8a] transition-all duration-500" style={{ width: `${expPct}%` }} />
          </div>
        </div>
      </div>

      {/* Sequenced Live Beat Box vs 3-Line Battle Log */}
      <div
        onClick={isAnimatingTurn ? advanceBeat : undefined}
        className={`rpg-parchment rounded-lg px-3 py-2 min-h-[70px] text-xs font-bold leading-snug space-y-0.5 ${isAnimatingTurn ? 'cursor-pointer ring-2 ring-[#d49a2a]' : ''}`}
      >
        {isAnimatingTurn && activeBeat ? (
          <div className="flex flex-col justify-between min-h-[52px]">
            <div className="flex items-center justify-between gap-2 text-[10px] font-black text-[#9c4221] uppercase tracking-wider">
              <span>
                {activeBeat.actor === 'PLAYER'
                  ? 'YOUR TURN'
                  : activeBeat.actor === 'ENEMY'
                  ? 'FOE TURN'
                  : 'BATTLE UPDATE'}
              </span>
              <span className="text-[#666055]">
                {beatIdx + 1}/{beatQueue.length} · Tap / Space
              </span>
            </div>
            <div className="text-sm font-black text-[#1d211f] leading-snug">
              &gt; {activeBeat.text}
            </div>
          </div>
        ) : (
          battle.log.slice(-3).map((line, i, arr) => {
            const isLast = i === arr.length - 1;
            const colorClass = /CRIT|2x|SUPER|RECRUIT|JOINED/i.test(line)
              ? 'text-[#2c6e49]'
              : /miss|fainted|roast|rejected|refused|burn|poison/i.test(line)
              ? 'text-[#9c4221]'
              : isLast
              ? 'text-[#1d211f]'
              : 'text-[#666055] text-[11px]';
            return (
              <div key={i} className={colorClass}>
                {isLast ? '> ' : ''}
                {line}
              </div>
            );
          })
        )}
      </div>

      {/* Post-Spar Respect Recruit Banner */}
      {battle.pendingPostSparRecruit && (
        <div className="rpg-parchment rounded-lg p-3 border-[#2c6e49] bg-[#e8f5e5] space-y-2">
          <div className="text-xs font-black text-[#1d211f]">
            {enemySp.name} respects that spar and wants to join your squad!
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                triggerVibeAnim();
                onAcceptPostSparRecruit();
              }}
              className="py-2 rounded-lg bg-[#2c6e49] hover:bg-[#235739] border-2 border-[#1d211f] text-[#fbf7ec] font-black text-xs"
            >
              INVITE TO SQUAD
            </button>
            <button
              type="button"
              onClick={onDeclinePostSparRecruit}
              className="py-2 rounded-lg bg-[#eae0c8] hover:bg-[#ddd0b0] border-2 border-[#1d211f] text-[#1d211f] font-black text-xs"
            >
              GOOD GAME
            </button>
          </div>
        </div>
      )}

      {/* Active 3-Choice Vibe Banter Prompt */}
      {!battle.finished && battle.activeBanter && (
        <div className="rpg-parchment rounded-lg p-3 space-y-2">
          <div className="text-xs font-black text-[#1d211f]">
            {battle.activeBanter.prompt}
          </div>
          <div className="space-y-1.5">
            {battle.activeBanter.options.map((opt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  triggerVibeAnim();
                  onAnswerBanter(idx);
                }}
                className="w-full p-2 rounded-lg bg-[#f5efe0] hover:bg-[#eae0c8] border-2 border-[#1d211f] text-left text-xs font-bold text-[#1d211f]"
              >
                {idx + 1}. {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Finished vs Active Controls (locked cleanly while turn beats play!) */}
      {isAnimatingTurn ? (
        <button
          type="button"
          onClick={advanceBeat}
          className="w-full py-3 rounded-lg bg-[#eae0c8] hover:bg-[#ded0b0] border-2 border-[#1d211f] text-[#1d211f] font-black text-xs tracking-wider"
        >
          SKIP BEAT ({beatIdx + 1}/{beatQueue.length}) &gt;
        </button>
      ) : battle.finished && !battle.pendingPostSparRecruit ? (
        <button
          type="button"
          onClick={onFinishClose}
          className="w-full py-3 rounded-lg bg-[#d49a2a] hover:bg-[#be8922] border-2 border-[#1d211f] text-[#1d211f] font-black text-sm tracking-wide shadow"
        >
          CONTINUE ADVENTURE
        </button>
      ) : !battle.pendingPostSparRecruit && !battle.activeBanter ? (
        <div className="space-y-1.5">
          {bondPct >= 100 && (
            <button
              type="button"
              onClick={onBondSurge}
              className="w-full py-2 rounded-lg bg-[#d49a2a] hover:bg-[#bf8922] border-2 border-[#1d211f] text-[#1d211f] font-black text-xs tracking-wide shadow"
            >
              UNLEASH SQUAD SYNC SURGE (+DAMAGE & HEAL)
            </button>
          )}

          {/* 4-Tab Action Bar */}
          <div className="grid grid-cols-4 gap-1.5 text-[11px] font-black">
            <button
              type="button"
              onClick={() => setSubMenu('MOVES')}
              className={`py-2 rounded-lg border-2 border-[#1d211f] flex items-center justify-center gap-1 ${
                subMenu === 'MOVES' ? 'bg-[#c94a29] text-[#fbf7ec]' : 'bg-[#f5efe0] text-[#1d211f]'
              }`}
            >
              <Swords className="w-3.5 h-3.5" /> FIGHT
            </button>
            <button
              type="button"
              onClick={() => setSubMenu('VIBE')}
              className={`py-2 rounded-lg border-2 border-[#1d211f] flex items-center justify-center gap-1 ${
                subMenu === 'VIBE'
                  ? isWildBattle
                    ? 'bg-[#2c6e49] text-[#fbf7ec]'
                    : 'bg-[#9c4221] text-[#fbf7ec]'
                  : 'bg-[#f5efe0] text-[#1d211f]'
              }`}
            >
              {isWildBattle ? <Smile className="w-3.5 h-3.5" /> : <Megaphone className="w-3.5 h-3.5" />}
              {isWildBattle ? 'VIBE' : 'ROAST'}
            </button>
            <button
              type="button"
              onClick={() => setSubMenu('ITEMS')}
              className={`py-2 rounded-lg border-2 border-[#1d211f] flex items-center justify-center gap-1 ${
                subMenu === 'ITEMS' ? 'bg-[#d49a2a] text-[#1d211f]' : 'bg-[#f5efe0] text-[#1d211f]'
              }`}
            >
              <Backpack className="w-3.5 h-3.5" /> ITEMS
            </button>
            <button
              type="button"
              onClick={() => setSubMenu('PARTY')}
              className={`py-2 rounded-lg border-2 border-[#1d211f] flex items-center justify-center gap-1 ${
                subMenu === 'PARTY' ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#f5efe0] text-[#1d211f]'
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
                    type="button"
                    onClick={() => onUseMove(idx)}
                    className="p-2 rounded-lg rpg-parchment hover:bg-[#efe6cf] text-left transition active:translate-y-0.5"
                  >
                    <div className="flex justify-between items-center text-xs font-black gap-1">
                      <span className="truncate">{mv.name}</span>
                      <span className={`text-[8px] px-1.5 py-0.5 rounded font-black shrink-0 ${TYPE_COLORS[mv.type].bg} ${TYPE_COLORS[mv.type].text}`}>
                        {mv.type}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#545047] font-bold flex justify-between mt-0.5">
                      <span>{mv.power > 0 ? `PWR ${mv.power}` : 'STATUS'}</span>
                      <span>
                        PP {slot.currentPp}/{slot.maxPp}
                        {eff >= 2 ? ' 2x!' : eff === 0 ? ' 0x' : eff < 1 ? ' 0.5x' : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {subMenu === 'VIBE' && (
            <div className="space-y-1.5">
              {!isWildBattle ? (
                <div className="rpg-parchment rounded-lg p-3 space-y-2">
                  <div className="text-xs font-bold text-[#1d211f]">
                    Throw shade at <span className="font-black text-[#c94a29]">{trainerTitle}</span> to rattle their pride and boost your lead Pal!
                  </div>
                  <button
                    type="button"
                    disabled={battle.heckledTrainer}
                    onClick={onTrainerHeckle}
                    className="w-full py-2 rounded-lg bg-[#9c4221] hover:bg-[#823519] disabled:opacity-50 border-2 border-[#1d211f] text-[#fbf7ec] font-black text-xs"
                  >
                    {battle.heckledTrainer ? 'ALREADY ROASTED THIS DUEL' : 'DELIVER SF BURN (ROAST TRAINER)'}
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        triggerVibeAnim();
                        onVibeAction('BOOP');
                      }}
                      className="p-2 rounded-lg rpg-parchment hover:bg-[#e8f5e5] text-center text-[11px] font-black flex items-center justify-center gap-1"
                    >
                      <Heart className="w-3.5 h-3.5 text-[#c94a29]" /> BOOP SNOOT
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        triggerVibeAnim();
                        onVibeAction('FLEX');
                      }}
                      className="p-2 rounded-lg rpg-parchment hover:bg-[#e8f5e5] text-center text-[11px] font-black flex items-center justify-center gap-1"
                    >
                      <Award className="w-3.5 h-3.5 text-[#d49a2a]" /> STYLE FLEX
                    </button>
                    <button
                      type="button"
                      onClick={onOpenBanter}
                      className="p-2 rounded-lg bg-[#1d6f8a] hover:bg-[#165970] border-2 border-[#1d211f] text-[#fbf7ec] text-center text-[11px] font-black flex items-center justify-center gap-1"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> BANTER
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto">
                    {perksInBag.length === 0 ? (
                      <div className="col-span-2 text-center text-xs font-bold text-[#eae0c8] py-2">
                        Out of flyers & snacks! Print more at your Den Camp or visit a Bodega.
                      </div>
                    ) : (
                      perksInBag.map((slot) => {
                        const item = ITEM_BY_ID[slot.itemId];
                        const gain = estimateVibeGainPct(enemyMon, slot.itemId, battle.vibeArchetype);
                        return (
                          <button
                            key={slot.itemId}
                            type="button"
                            onClick={() => {
                              triggerVibeAnim();
                              onThrowPod(slot.itemId);
                            }}
                            className="p-2 rounded-lg rpg-parchment hover:bg-[#efe6cf] text-left text-xs flex items-center gap-2"
                          >
                            <QwenSvgView itemId={slot.itemId} className="w-9 h-9 shrink-0" />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1 text-[11px] font-black">
                                <span className="truncate">{item.name}</span>
                                <span className="text-[#9c4221] shrink-0">x{slot.quantity}</span>
                              </div>
                              <div className="text-[10px] font-bold text-[#2c6e49]">
                                {item.instantRecruit ? '100% JOIN' : `+${gain}% VIBE`}
                              </div>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {subMenu === 'ITEMS' && (
            <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto">
              {healingItemsInBag.length === 0 ? (
                <div className="col-span-2 text-center text-xs font-bold text-[#eae0c8] py-3">
                  No healing drinks or snacks in Bag! Grab Cold Brew or Matcha at a Bodega.
                </div>
              ) : (
                healingItemsInBag.map((slot) => {
                  const item = ITEM_BY_ID[slot.itemId];
                  return (
                    <button
                      key={slot.itemId}
                      type="button"
                      onClick={() => {
                        onUseBattleItem(slot.itemId);
                        setSubMenu('MOVES');
                      }}
                      className="p-2 rounded-lg rpg-parchment hover:bg-[#efe6cf] text-left text-xs flex items-center gap-2"
                    >
                      <QwenSvgView itemId={slot.itemId} className="w-9 h-9 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-black truncate">{item.name} x{slot.quantity}</div>
                        <div className="text-[10px] text-[#545047] line-clamp-2">{item.description}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}

          {subMenu === 'PARTY' && (
            <div className="grid grid-cols-2 gap-1.5">
              {state.party.map((mon, idx) => {
                const sp = SPECIES_BY_ID[mon.speciesId];
                return (
                  <button
                    key={mon.uid}
                    type="button"
                    disabled={mon.currentHp <= 0 || idx === battle.activePlayerIdx}
                    onClick={() => {
                      onSwitchFurry(idx);
                      setSubMenu('MOVES');
                    }}
                    className="p-2 rounded-lg rpg-parchment text-left text-xs disabled:opacity-45 flex items-center gap-2"
                  >
                    <QwenSvgView speciesId={mon.speciesId} angle="front" className="w-10 h-10 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-black truncate">
                        {mon.nickname || sp.name} Lv.{mon.level}
                      </div>
                      <div className="text-[10px] font-bold text-[#545047]">
                        HP {mon.currentHp}/{mon.maxHp}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};
