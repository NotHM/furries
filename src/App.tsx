import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Menu,
  Radio,
  Save,
  ScrollText,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { chiptuneMusic } from './audio/chiptuneMusic';
import { audioEngine, type VoicePlaybackStatus } from './audio/voiceAndChipEngine';
import { BattleStage } from './components/BattleStage';
import { BleMeshChatModal } from './components/BleMeshChatModal';
import { ClassicStartMenu, type StartMenuAction } from './components/ClassicStartMenu';
import { EvolutionModal } from './components/EvolutionModal';
import { MobileGamepadControls } from './components/MobileGamepadControls';
import { NpcChatModal } from './components/NpcChatModal';
import { QuestBoardModal } from './components/QuestBoardModal';
import { QwenSvgView } from './components/QwenSvgView';
import { SaveManagerModal } from './components/SaveManagerModal';
import { SfBayOverworldCanvas } from './components/SfBayOverworldCanvas';
import { SfBayWorldMapModal } from './components/SfBayWorldMapModal';
import { StarterAdoptionModal } from './components/StarterAdoptionModal';
import { StorageBagAndDexModals } from './components/StorageBagAndDexModals';
import { TitleMenuScreen } from './components/TitleMenuScreen';
import { TrainerCardModal } from './components/TrainerCardModal';
import { getNpcsInZone } from './data/entities';
import { buildInteriorLayout } from './data/interiors';
import { SPECIES_BY_ID } from './data/species';
import { ZONE_BY_ID } from './data/sfWorld';
import { getCurrentStoryObjective } from './data/storyArc';
import {
  acceptPostSparRecruit,
  answerVibeBanter,
  attemptBattleRun,
  attemptCapturePod,
  closeFinishedBattle,
  declinePostSparRecruit,
  executeBattleMove,
  executePalBondSurge,
  openVibeBanter,
  performTrainerHeckle,
  performVibeAction,
  startWildBattle,
  switchBattleCreature,
  useBattleItem,
} from './engine/battleEngine';
import {
  cancelPendingEvolution,
  confirmPendingEvolution,
  depositPartyCreatureToBox,
  triggerLinkSyncEvolution,
  withdrawBoxCreatureToParty,
} from './engine/creatureFactory';
import {
  addItemToBag,
  buyShopItem,
  depositBagItemToPc,
  equipHeldItem,
  useBagItemOnParty,
  withdrawPcItemToBag,
} from './engine/inventoryEngine';
import {
  abandonQuest,
  acceptQuest,
  advanceQuestsOnBattleFinish,
  advanceQuestsOnNpcTalk,
  claimQuestReward,
  generateBayQuests,
} from './engine/questGenerator';
import {
  deleteSaveSlot,
  formatPlayTime,
  getActiveSlotId,
  getAutoSaveEnabled,
  getMostRecentSaveMeta,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
  setActiveSlotId,
  setAutoSaveEnabled,
  syncSaveSlotsFromTauri,
  triggerSaveFileDownload,
  type SaveSlotId,
  type SaveSlotMeta,
} from './engine/saveManager';
import {
  adoptStarterFurry,
  assignPalToCamp,
  collectPalCampLoot,
  computeTapWalkPath,
  createInitialGameState,
  executeValidatedNpcAction,
  exitInterior,
  fastTravelGlide,
  interactInteriorActor,
  movePlayerOnMap,
  removePalFromCamp,
  type RoamingWildFurry,
} from './engine/worldEngine';
import {
  bleMeshService,
  type MeshQuestState,
  type MeshUiState,
} from './mesh/bleMeshAndSync';
import type { GameState, NpcAllowedAction, SkuEdition } from './types/core';

type ActiveOverlay =
  | null
  | 'START_MENU'
  | 'SAVE'
  | 'TRAINER_CARD'
  | 'MAP'
  | 'MESH'
  | 'QUESTS'
  | 'BAG'
  | 'PC_VAULT'
  | 'SHOP'
  | 'FURRIDEX'
  | 'SETTINGS';

const DEFAULT_SKU: SkuEdition =
  (import.meta.env.VITE_SKU as SkuEdition) === 'FERAL_CYAN' ? 'FERAL_CYAN' : 'APEX_RED';

export function App() {
  const [globalWireframe, setGlobalWireframe] = useState(false);
  const [aiExpanded, setAiExpanded] = useState(false);
  const [starterModalFocus, setStarterModalFocus] = useState<1 | 4 | 7 | null>(null);

  const [activeSlotId, setActiveSlotState] = useState<SaveSlotId>(() => getActiveSlotId());
  const [saveSlots, setSaveSlots] = useState<Array<SaveSlotMeta | null>>(() => listSaveSlots());
  const [autoSave, setAutoSave] = useState<boolean>(() => getAutoSaveEnabled());

  const [state, setState] = useState<GameState>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    if (!autostart) {
      const recent = getMostRecentSaveMeta();
      if (recent) {
        const loaded = loadFromSlot(recent.slotId);
        if (loaded.ok && loaded.state) {
          return { ...loaded.state, phase: 'title' };
        }
      }
    }
    const init = createInitialGameState({ sku: DEFAULT_SKU, starterSpeciesId: 4 });
    return autostart ? { ...init, phase: 'playing' } : init;
  });

  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [meshState, setMeshState] = useState<MeshUiState>(() => bleMeshService.getState());
  const [voiceStatus, setVoiceStatus] = useState<VoicePlaybackStatus>({
    isSpeaking: false,
    speaker: '',
    engineLabel: 'Ready',
    rmsLevel: 0,
  });

  const [tapTarget, setTapTarget] = useState<{ x: number; y: number } | null>(null);
  const walkQueueRef = useRef<Array<[number, number]>>([]);
  const walkTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const refreshSlots = useCallback(() => {
    setSaveSlots(listSaveSlots());
  }, []);

  // Hydrate slots from native Tauri backend on mount
  useEffect(() => {
    void syncSaveSlotsFromTauri().then(() => refreshSlots());
  }, [refreshSlots]);

  // Real playtime clock (ticks every second while actively playing)
  useEffect(() => {
    if (state.phase === 'title') return;
    const id = window.setInterval(() => {
      setState((prev) =>
        prev.phase === 'title' ? prev : { ...prev, playTimeSec: (prev.playTimeSec ?? 0) + 1 }
      );
    }, 1000);
    return () => window.clearInterval(id);
  }, [state.phase]);

  const stopAutoWalk = useCallback(() => {
    walkQueueRef.current = [];
    setTapTarget(null);
    if (walkTimerRef.current !== null) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = state.phase;
    }
  }, [state.phase]);

  // Auto-save to the active slot whenever key game progression changes (debounced lightly via deps)
  useEffect(() => {
    if (state.phase === 'title' || !autoSave) return;
    const res = saveToSlot(activeSlotId, state);
    if (res.ok) refreshSlots();
  }, [
    autoSave,
    activeSlotId,
    state.phase,
    state.zoneId,
    state.floor,
    state.playerX,
    state.playerY,
    state.activeInterior?.buildingId,
    state.credits,
    state.badges.length,
    state.caughtSpecies.length,
    state.defeatedTrainers.length,
    state.starterChosen,
    state.party.length,
    state.completedQuestCount,
    state.activeQuests.length,
    state.bag.length,
    refreshSlots,
  ]);

  useEffect(() => {
    const unsubMesh = bleMeshService.subscribe(setMeshState);
    const unsubVoice = audioEngine.subscribe(setVoiceStatus);
    bleMeshService.setZoneSyncHandler((mappedZoneId) => {
      setState((prev) => {
        if (prev.phase !== 'playing' || prev.battle || prev.gauntletLocked || prev.zoneId === mappedZoneId) {
          return prev;
        }
        const target = ZONE_BY_ID[mappedZoneId];
        return {
          ...prev,
          activeInterior: null,
          zoneId: mappedZoneId,
          floor: 1,
          playerX: target?.spawnX ?? 10,
          playerY: target?.spawnY ?? 10,
          toast: `GPS Physical Sync aligned avatar to ${target?.name ?? mappedZoneId}!`,
        };
      });
    });
    return () => {
      unsubMesh();
      unsubVoice();
    };
  }, []);

  useEffect(() => {
    if (state.phase === 'playing') {
      bleMeshService.startPresenceLoop(state);
      void audioEngine.preloadBootVoices();
      void audioEngine.prefetchZoneVoices(state.zoneId);
    }
  }, [state.phase, state.zoneId, state.badges.length]);

  const currentZone = ZONE_BY_ID[state.zoneId];

  const nearbyNpc = useMemo(() => {
    if (state.activeInterior) return undefined;
    const npcs = getNpcsInZone(state.zoneId);
    if (!npcs.length) return undefined;
    const fx = state.playerX + (state.facing === 'LEFT' ? -1 : state.facing === 'RIGHT' ? 1 : 0);
    const fy = state.playerY + (state.facing === 'UP' ? -1 : state.facing === 'DOWN' ? 1 : 0);
    const facingHit = npcs.find((n) => n.x === fx && n.y === fy);
    if (facingHit) return facingHit;
    const sorted = [...npcs].sort(
      (a, b) =>
        Math.abs(a.x - state.playerX) +
        Math.abs(a.y - state.playerY) -
        (Math.abs(b.x - state.playerX) + Math.abs(b.y - state.playerY))
    );
    return sorted[0];
  }, [state.zoneId, state.playerX, state.playerY, state.facing, state.activeInterior]);

  const handleMove = useCallback((dx: number, dy: number) => {
    setState((prev) => {
      const res = movePlayerOnMap(prev, dx, dy);
      audioEngine.playSfx(res.sfx);
      if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
      if (res.uiSignal === 'OPEN_PC' || res.uiSignal === 'OPEN_CAMP') setOverlay('PC_VAULT');
      if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(res.starterFocusId ?? 4);
      if (
        res.state.battle ||
        res.state.activeNpcId ||
        res.state.zoneId !== prev.zoneId ||
        res.state.activeInterior !== prev.activeInterior
      ) {
        walkQueueRef.current = [];
        setTapTarget(null);
      }
      return res.state;
    });
  }, []);

  const stepWalkQueue = useCallback(() => {
    const nextStep = walkQueueRef.current.shift();
    if (!nextStep) {
      setTapTarget(null);
      walkTimerRef.current = null;
      return;
    }
    const cur = stateRef.current;
    if (cur.battle || cur.activeNpcId || cur.phase !== 'playing') {
      stopAutoWalk();
      return;
    }
    handleMove(nextStep[0], nextStep[1]);
    if (walkQueueRef.current.length > 0) {
      walkTimerRef.current = window.setTimeout(stepWalkQueue, 115);
    } else {
      setTapTarget(null);
      walkTimerRef.current = null;
    }
  }, [handleMove, stopAutoWalk]);

  const handleTapTile = useCallback(
    (tx: number, ty: number) => {
      stopAutoWalk();
      const cur = stateRef.current;
      if (cur.battle || cur.activeNpcId || cur.phase !== 'playing') return;
      const path = computeTapWalkPath(cur, tx, ty);
      if (path.length === 0) {
        const px = cur.activeInterior ? cur.activeInterior.playerX : cur.playerX;
        const py = cur.activeInterior ? cur.activeInterior.playerY : cur.playerY;
        const dx = tx - px;
        const dy = ty - py;
        if (dx !== 0 || dy !== 0) {
          if (Math.abs(dx) >= Math.abs(dy)) handleMove(Math.sign(dx), 0);
          else handleMove(0, Math.sign(dy));
        }
        return;
      }
      setTapTarget({ x: tx, y: ty });
      walkQueueRef.current = path;
      stepWalkQueue();
    },
    [handleMove, stepWalkQueue, stopAutoWalk]
  );

  // Desktop keyboard controls including classic Start Menu (`M` / `Tab`) + interior interact!
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (state.phase === 'title') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        stopAutoWalk();
        setOverlay(null);
        setState((prev) => ({ ...prev, activeNpcId: null }));
        return;
      }
      if ((e.key === 'm' || e.key === 'M' || e.key === 'Tab') && !state.battle && !state.activeNpcId) {
        e.preventDefault();
        stopAutoWalk();
        setOverlay((cur) => (cur === 'START_MENU' ? null : 'START_MENU'));
        return;
      }
      if (overlay || state.activeNpcId || state.battle) return;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(1, 0);
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        const cur = stateRef.current;
        if (cur.activeInterior) {
          const layout = buildInteriorLayout(cur.activeInterior);
          const { playerX: px, playerY: py, facing } = cur.activeInterior;
          const fx = px + (facing === 'LEFT' ? -1 : facing === 'RIGHT' ? 1 : 0);
          const fy = py + (facing === 'UP' ? -1 : facing === 'DOWN' ? 1 : 0);
          const near =
            layout.actors.find((a) => a.x === fx && a.y === fy) ??
            layout.actors.find((a) => Math.abs(a.x - px) + Math.abs(a.y - py) <= 2);
          if (near) {
            setState((prev) => {
              const res = interactInteriorActor(prev, near.id);
              audioEngine.playSfx(res.sfx);
              if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
              if (res.uiSignal === 'OPEN_PC' || res.uiSignal === 'OPEN_CAMP') setOverlay('PC_VAULT');
              if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(res.starterFocusId ?? 4);
              return res.state;
            });
          }
        } else if (nearbyNpc) {
          setState((prev) => advanceQuestsOnNpcTalk({ ...prev, activeNpcId: nearbyNpc.id }, nearbyNpc.id));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase, state.battle, state.activeNpcId, overlay, nearbyNpc, handleMove, stopAutoWalk]);

  const startNewGameFromMenu = (opts: { playerName: string; sku: SkuEdition; slotId: SaveSlotId }) => {
    const fresh = createInitialGameState({
      playerName: opts.playerName,
      sku: opts.sku,
      awaitingStarterChoice: true,
    });
    const playing: GameState = { ...fresh, phase: 'playing' };
    setActiveSlotId(opts.slotId);
    setActiveSlotState(opts.slotId);
    saveToSlot(opts.slotId, playing);
    refreshSlots();
    setStarterModalFocus(null);
    setOverlay(null);
    setState(playing);
    audioEngine.playSfx('victory');
    chiptuneMusic.startOverworldMusic();
    void audioEngine.playClipIfExists('system_stage_1', 'System AI').then((played) => {
      if (!played) {
        void audioEngine.speakNpcLine(
          fresh.primalAi.broadcastTicker,
          'System AI',
          'primal_ai_overmind',
          1
        );
      }
    });
  };

  const handleContinueSlot = (slotId: SaveSlotId) => {
    const loaded = loadFromSlot(slotId);
    if (!loaded.ok || !loaded.state) return;
    setActiveSlotId(slotId);
    setActiveSlotState(slotId);
    setOverlay(null);
    setState({
      ...loaded.state,
      phase: loaded.state.phase === 'champion' ? 'champion' : 'playing',
      toast: loaded.warning ?? `Loaded ${slotId.replace('_', ' ').toUpperCase()}.`,
    });
    audioEngine.playSfx('portal');
    chiptuneMusic.startOverworldMusic();
  };

  const handleImportSaveIntoSlot = (loadedState: GameState, targetSlot: SaveSlotId, notice: string) => {
    const nextState: GameState = {
      ...loadedState,
      phase: loadedState.phase === 'champion' ? 'champion' : 'playing',
      toast: notice,
    };
    setActiveSlotId(targetSlot);
    setActiveSlotState(targetSlot);
    saveToSlot(targetSlot, nextState);
    refreshSlots();
    setOverlay(null);
    setState(nextState);
    audioEngine.playSfx('puzzle');
    chiptuneMusic.startOverworldMusic();
  };

  const handleStartMenuSelect = (action: StartMenuAction) => {
    switch (action) {
      case 'FURRIDEX':
        setOverlay('FURRIDEX');
        break;
      case 'SQUAD':
        setOverlay('PC_VAULT');
        break;
      case 'BAG':
        setOverlay('BAG');
        break;
      case 'TRAINER_CARD':
        setOverlay('TRAINER_CARD');
        break;
      case 'QUESTS':
        setOverlay('QUESTS');
        break;
      case 'SAVE':
        refreshSlots();
        setOverlay('SAVE');
        break;
      case 'SF_MAP':
        setOverlay('MAP');
        break;
      case 'MESH':
        audioEngine.playSfx('meshPing');
        setOverlay('MESH');
        break;
      case 'OPTIONS':
        setOverlay('SETTINGS');
        break;
      case 'TITLE':
        if (autoSave) {
          saveToSlot(activeSlotId, stateRef.current);
        }
        refreshSlots();
        setOverlay(null);
        stopAutoWalk();
        setState((prev) => ({ ...prev, phase: 'title', activeNpcId: null }));
        break;
      default:
        setOverlay(null);
    }
  };

  const handleAdoptStarter = (speciesId: 1 | 4 | 7, nickname?: string) => {
    setStarterModalFocus(null);
    setState((prev) => adoptStarterFurry(prev, speciesId, nickname).state);
    audioEngine.playSfx('victory');
    const sp = SPECIES_BY_ID[speciesId];
    if (sp) {
      window.setTimeout(() => audioEngine.playSpeciesCry(sp.crySpec), 240);
    }
  };

  const handleEncounterWild = (wild: RoamingWildFurry) => {
    stopAutoWalk();
    setState((prev) => {
      if (prev.party.length === 0 || prev.starterChosen === false) {
        return {
          ...prev,
          toast: 'Prof. Lupin: Visit my Bio-Lab and fist-bump a starter Pal before challenging wild Furries!',
        };
      }
      audioEngine.playSfx('encounter');
      return startWildBattle(prev, wild.speciesId, wild.level);
    });
  };

  const handleNpcAction = (npcId: string, action: NpcAllowedAction) => {
    setState((prev) => {
      const res = executeValidatedNpcAction(prev, npcId, action);
      if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
      if (res.uiSignal === 'OPEN_PC') setOverlay('PC_VAULT');
      if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(4);
      if (res.ok) audioEngine.playSfx('puzzle');
      return {
        ...res.state,
        activeNpcId: res.uiSignal ? null : prev.activeNpcId,
        toast: res.message,
      };
    });
  };

  const handleInteractInteriorActor = (actorId: string) => {
    stopAutoWalk();
    setState((prev) => {
      const res = interactInteriorActor(prev, actorId);
      audioEngine.playSfx(res.sfx);
      if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
      if (res.uiSignal === 'OPEN_PC' || res.uiSignal === 'OPEN_CAMP') setOverlay('PC_VAULT');
      if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(res.starterFocusId ?? 4);
      return res.state;
    });
  };

  const handleStartMeshQuestBattle = (quest: MeshQuestState) => {
    setOverlay(null);
    setState((prev) => {
      if (prev.party.length === 0 || prev.starterChosen === false) {
        return {
          ...prev,
          toast: 'Team up with a starter Pal in Prof. Lupin’s Bio-Lab before challenging a Mesh Quest boss!',
        };
      }
      audioEngine.playSfx('encounter');
      const bState = startWildBattle(prev, quest.bossSpeciesId, quest.bossLevel);
      return { ...bState, toast: `MESH QUEST BOSS: ${quest.title}!` };
    });
  };

  const handleClaimMeshQuestReward = (quest: MeshQuestState) => {
    bleMeshService.markActiveQuestClaimed();
    audioEngine.playSfx('catch');
    setState((prev) => {
      const res = addItemToBag(prev, quest.exclusiveRewardId, 1);
      return {
        ...res.state,
        credits: prev.credits + 2500,
        toast: `MESH QUEST REWARD: ${quest.exclusiveRewardName} (+2,500 CR)!`,
      };
    });
  };

  const handleCloseBattle = () => {
    setState((prev) => {
      const b = prev.battle;
      const enemyId = b?.enemyTeam[b.activeEnemyIdx]?.speciesId;
      const won = b?.finished === 'WIN';
      const recruited = b?.finished === 'CAUGHT';
      const closed = closeFinishedBattle(prev);
      return advanceQuestsOnBattleFinish(closed, {
        zoneId: prev.zoneId,
        enemySpeciesId: enemyId,
        won,
        recruited,
      });
    });
  };

  const settings = audioEngine.getSettings();
  const campLootTotal = (state.palCamp?.readyLoot ?? []).reduce((s, l) => s + l.quantity, 0);
  const activeQuests = state.activeQuests ?? [];
  const leadQuest = activeQuests[0];

  const mostRecentSave = useMemo(() => {
    const filled = saveSlots.filter((m): m is SaveSlotMeta => m !== null);
    if (filled.length === 0) return null;
    filled.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
    return filled[0];
  }, [saveSlots]);

  // ================= CLASSIC HANDHELD TITLE & MAIN MENU =================
  if (state.phase === 'title') {
    return (
      <>
        <TitleMenuScreen
          slots={saveSlots}
          mostRecentSave={mostRecentSave}
          defaultSku={DEFAULT_SKU}
          onContinueSlot={handleContinueSlot}
          onStartNewGame={startNewGameFromMenu}
          onImportSaveFile={handleImportSaveIntoSlot}
          onExportSlot={(slotId) => {
            const loaded = loadFromSlot(slotId);
            if (loaded.ok && loaded.state) {
              triggerSaveFileDownload(loaded.state, slotId);
            }
          }}
          onDeleteSlot={(slotId) => {
            deleteSaveSlot(slotId);
            refreshSlots();
          }}
          onOpenOptions={() => setOverlay('SETTINGS')}
        />

        {overlay === 'SETTINGS' && (
          <StorageBagAndDexModals
            tab="SETTINGS"
            state={state}
            globalWireframe={globalWireframe}
            onToggleGlobalWireframe={setGlobalWireframe}
            onToggleFreeRoamMap={(enabled) =>
              setState((prev) => ({ ...prev, freeRoamMapJump: enabled }))
            }
            autoSaveEnabled={autoSave}
            onToggleAutoSave={(enabled) => {
              setAutoSaveEnabled(enabled);
              setAutoSave(enabled);
            }}
            onImportSave={(loaded) =>
              handleImportSaveIntoSlot(loaded, activeSlotId, 'Loaded save file!')
            }
            onClose={() => setOverlay(null)}
            onUseBagItem={() => {}}
            onDepositItem={() => {}}
            onWithdrawItem={() => {}}
            onDepositFurry={() => {}}
            onWithdrawFurry={() => {}}
            onBuyItem={() => {}}
          />
        )}
      </>
    );
  }

  // ================= RESPONSIVE WIDESCREEN STUDIO + MOBILE PLAY VIEWPORT =================
  return (
    <div className="min-h-full w-full flex flex-col items-center bg-[#232826] overflow-y-auto px-2.5 py-2 relative">
      {settings.crtScanlines && <div className="crt-overlay fixed inset-0 z-40" />}

      <div className="w-full max-w-[540px] lg:max-w-[1220px] grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-2.5 items-start">
        {/* LEFT COLUMN: Main Game Screen */}
        <div className="flex flex-col gap-1.5 min-w-0">
          {/* Top Status HUD */}
          <header className="gb-bezel rounded-xl px-3 py-1.5 space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-black text-[#d49a2a] truncate flex items-center gap-1.5 text-sm">
                  <span>{state.activeInterior ? state.activeInterior.buildingName : currentZone?.name}</span>
                  {!state.activeInterior && currentZone && currentZone.floors > 1 && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#9c4221] text-[#fbf7ec]">
                      F{state.floor}/{currentZone.floors}
                    </span>
                  )}
                </div>
                <div className="text-[10px] text-[#eae0c8] truncate">
                  {currentZone?.sfLandmark} · {formatPlayTime(state.playTimeSec)}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <span className="hidden sm:inline text-[10px] font-black px-2 py-0.5 rounded bg-[#1d211f] border border-[#d49a2a] text-[#d49a2a]">
                  {state.badges.length}/8 BADGES
                </span>
                <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#1d211f] border border-[#2c6e49] text-[#a7d6a5]">
                  {state.credits} CR
                </span>
                {voiceStatus.isSpeaking && (
                  <button
                    onClick={() => audioEngine.stopVoiceover()}
                    aria-label="Stop Voiceover"
                    className="p-1.5 rounded bg-[#c94a29] text-[#fbf7ec]"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                  </button>
                )}
                {!state.battle && (
                  <button
                    type="button"
                    onClick={() => {
                      refreshSlots();
                      setOverlay('SAVE');
                    }}
                    aria-label="Save Game"
                    title="Save Game"
                    className="px-2 py-1 rounded bg-[#2c6e49] hover:bg-[#235739] text-[#fbf7ec] border border-[#1d211f] text-[10px] font-black flex items-center gap-1"
                  >
                    <Save className="w-3 h-3" /> <span className="hidden sm:inline">SAVE</span>
                  </button>
                )}
                {!state.battle && (
                  <button
                    type="button"
                    onClick={() => setOverlay('START_MENU')}
                    aria-label="Open Start Menu"
                    title="Classic Start Menu (M)"
                    className="px-2 py-1 rounded bg-[#d49a2a] hover:bg-[#be8922] text-[#1d211f] border border-[#1d211f] text-[10px] font-black flex items-center gap-1"
                  >
                    <Menu className="w-3.5 h-3.5" /> <span>MENU</span>
                  </button>
                )}
                <button
                  onClick={() => setOverlay('SETTINGS')}
                  aria-label="Audio, Voice and AI Settings"
                  className="p-1.5 rounded bg-[#f5efe0] hover:bg-[#eae0c8] text-[#1d211f] border border-[#1d211f]"
                >
                  <Settings className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Expandable System AI Broadcast Strip */}
            <div
              className={`px-2.5 py-0.5 rounded bg-[#362621] border border-[#c94a29] flex items-start gap-1.5 text-[10px] ${
                state.primalAi.instabilityStage >= 6 ? 'primal-glitch-high' : ''
              }`}
            >
              <span className="font-black text-[#d49a2a] shrink-0">AI:</span>
              <span className={`text-[#f5efe0] flex-1 ${aiExpanded ? '' : 'truncate'}`}>
                {state.primalAi.broadcastTicker}
              </span>
              <button
                type="button"
                onClick={() => setAiExpanded((v) => !v)}
                aria-label="Expand System AI Broadcast"
                className="text-[#eae0c8] shrink-0"
              >
                {aiExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() =>
                  audioEngine.speakNpcLine(
                    state.primalAi.broadcastTicker,
                    'System AI',
                    'primal_ai_overmind',
                    state.primalAi.instabilityStage
                  )
                }
                aria-label="Hear System AI Broadcast"
                className="text-[#d49a2a] hover:text-[#fbf7ec] shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </header>

          {meshState.activeQuest && !state.battle && (
            <button
              onClick={() => setOverlay('MESH')}
              className="w-full px-3 py-1.5 rounded-lg bg-[#c94a29] border-2 border-[#1d211f] text-[11px] font-black text-[#fbf7ec] flex items-center justify-between shadow"
            >
              <span className="flex items-center gap-1.5 truncate">
                <Radio className="w-3.5 h-3.5 shrink-0" />
                MESH QUEST: {meshState.activeQuest.title}
              </span>
              <span className="text-[10px] bg-[#d49a2a] text-[#1d211f] px-1.5 py-0.5 rounded font-black">
                JOIN
              </span>
            </button>
          )}

          {!state.battle && (!state.starterChosen || state.party.length === 0) && (
            <button
              type="button"
              onClick={() => setStarterModalFocus(4)}
              className="w-full px-3 py-1.5 rounded-lg bg-[#d49a2a] hover:bg-[#bf8922] border-2 border-[#1d211f] text-[#1d211f] font-black text-xs flex items-center justify-between shadow"
            >
              <span>Tap Sproutkit, Cinderpup, or Splashfin in the Bio-Lab to team up!</span>
              <span className="px-2 py-0.5 rounded bg-[#232826] text-[#f5efe0] text-[10px]">
                CHOOSE
              </span>
            </button>
          )}

          {state.toast && !state.battle && (
            <div className="rpg-parchment rounded-lg px-3 py-1 text-[11px] font-bold leading-snug">
              &gt; {state.toast}
            </div>
          )}

          {state.phase === 'champion' && !state.battle && (
            <div className="px-3 py-1.5 rounded-lg bg-[#d49a2a] border-2 border-[#1d211f] text-xs text-[#1d211f] font-black flex items-center gap-2">
              <Crown className="w-4 h-4" />
              SF BAY CHAMPION! Visit Caldecott Floor 3 to challenge Terra-Rex #150!
            </div>
          )}

          {state.battle ? (
            <BattleStage
              state={state}
              wireframe={globalWireframe}
              onUseMove={(idx) => {
                audioEngine.playSfx('hit');
                setState((prev) => executeBattleMove(prev, idx));
              }}
              onUseBattleItem={(itemId) => {
                audioEngine.playSfx('puzzle');
                setState((prev) => useBattleItem(prev, itemId));
              }}
              onBondSurge={() => {
                audioEngine.playSfx('victory');
                setState((prev) => executePalBondSurge(prev));
              }}
              onThrowPod={(podId) => {
                audioEngine.playSfx('catch');
                setState((prev) => attemptCapturePod(prev, podId));
              }}
              onVibeAction={(action) => {
                audioEngine.playSfx('puzzle');
                setState((prev) => performVibeAction(prev, action));
              }}
              onOpenBanter={() => setState((prev) => openVibeBanter(prev))}
              onAnswerBanter={(optIdx) => {
                audioEngine.playSfx('puzzle');
                setState((prev) => answerVibeBanter(prev, optIdx));
              }}
              onTrainerHeckle={() => {
                audioEngine.playSfx('hit');
                setState((prev) => performTrainerHeckle(prev));
              }}
              onAcceptPostSparRecruit={() => {
                audioEngine.playSfx('catch');
                setState((prev) => acceptPostSparRecruit(prev));
              }}
              onDeclinePostSparRecruit={() => setState((prev) => declinePostSparRecruit(prev))}
              onSwitchFurry={(pIdx) => setState((prev) => switchBattleCreature(prev, pIdx))}
              onRun={() => setState((prev) => attemptBattleRun(prev))}
              onFinishClose={handleCloseBattle}
            />
          ) : (
            <>
              <SfBayOverworldCanvas
                state={state}
                wireframe={globalWireframe}
                tapTarget={tapTarget}
                hasActiveConvergenceEvent={Boolean(
                  meshState.activeQuest && meshState.activeQuest.zoneId === state.zoneId
                )}
                onStepDirection={(dx, dy) => {
                  stopAutoWalk();
                  handleMove(dx, dy);
                }}
                onTapTile={handleTapTile}
                onSelectNpc={(npcId) => {
                  stopAutoWalk();
                  setState((prev) => advanceQuestsOnNpcTalk({ ...prev, activeNpcId: npcId }, npcId));
                }}
                onEncounterWild={handleEncounterWild}
                onInteractInteriorActor={handleInteractInteriorActor}
                onExitInterior={() => {
                  stopAutoWalk();
                  audioEngine.playSfx('portal');
                  setState((prev) => exitInterior(prev));
                }}
              />

              {/* Compact Mobile Party Strip */}
              <div className="grid grid-cols-6 gap-1 lg:hidden">
                {Array.from({ length: 6 }, (_, idx) => {
                  const mon = state.party[idx];
                  if (!mon) {
                    return (
                      <div
                        key={idx}
                        className="h-10 rounded-lg bg-[#2c3330] border border-[#4a524e] flex items-center justify-center text-[8px] text-[#eae0c8]/50 font-bold"
                      >
                        OPEN
                      </div>
                    );
                  }
                  const sp = SPECIES_BY_ID[mon.speciesId];
                  const hpPct = Math.round((mon.currentHp / mon.maxHp) * 100);
                  return (
                    <button
                      key={mon.uid}
                      onClick={() => audioEngine.playSpeciesCry(sp.crySpec)}
                      className="p-1 rounded-lg bg-[#f5efe0] border border-[#1d211f] text-left flex flex-col justify-between"
                    >
                      <div className="text-[8.5px] font-black text-[#1d211f] truncate">{sp.name}</div>
                      <div className="w-full h-1.5 bg-[#eae0c8] rounded overflow-hidden mt-0.5">
                        <div
                          className={`h-full ${hpPct > 50 ? 'bg-[#2c6e49]' : hpPct > 22 ? 'bg-[#d49a2a]' : 'bg-[#c94a29]'}`}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <MobileGamepadControls
                onOpenChat={() => {
                  if (nearbyNpc) {
                    setState((prev) => advanceQuestsOnNpcTalk({ ...prev, activeNpcId: nearbyNpc.id }, nearbyNpc.id));
                  }
                }}
                onOpenMesh={() => {
                  audioEngine.playSfx('meshPing');
                  setOverlay('MESH');
                }}
                onOpenMap={() => setOverlay('MAP')}
                onOpenBag={() => setOverlay('BAG')}
                onOpenVault={() => setOverlay('PC_VAULT')}
                onOpenDex={() => setOverlay('FURRIDEX')}
                onOpenQuests={() => setOverlay('QUESTS')}
                onCollectCampLoot={() => {
                  audioEngine.playSfx('puzzle');
                  setState((prev) => {
                    const res = collectPalCampLoot(prev);
                    return { ...res.state, toast: res.message };
                  });
                }}
                onExitInterior={() => {
                  stopAutoWalk();
                  audioEngine.playSfx('portal');
                  setState((prev) => exitInterior(prev));
                }}
                isInsideBuilding={Boolean(state.activeInterior)}
                nearbyNpcName={nearbyNpc?.name}
                meshPeerCount={meshState.peers.length}
                campLootCount={campLootTotal}
                activeQuestCount={activeQuests.length}
              />
            </>
          )}
        </div>

        {/* RIGHT COLUMN (Desktop Widescreen Studio Sidebar) */}
        <aside className="hidden lg:flex flex-col gap-2.5">
          {/* Live Squad Card */}
          <div className="rpg-parchment rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-wide text-[#1d211f]">
                SQUAD ({state.party.length}/6)
              </span>
              <span className="text-[10px] font-bold text-[#2c6e49]">
                DEX {state.caughtSpecies.length}/151
              </span>
            </div>
            <div className="space-y-1.5">
              {Array.from({ length: 6 }, (_, idx) => {
                const mon = state.party[idx];
                if (!mon) {
                  return (
                    <div
                      key={idx}
                      className="h-10 rounded-lg bg-[#eae0c8]/60 border border-dashed border-[#8c8475] flex items-center justify-center text-[10px] font-bold text-[#666055]"
                    >
                      Open Slot
                    </div>
                  );
                }
                const sp = SPECIES_BY_ID[mon.speciesId];
                const hpPct = Math.round((mon.currentHp / mon.maxHp) * 100);
                return (
                  <button
                    key={mon.uid}
                    onClick={() => audioEngine.playSpeciesCry(sp.crySpec)}
                    className="w-full p-1.5 rounded-lg bg-[#f5efe0] hover:bg-[#e5d9bc] border border-[#1d211f] flex items-center gap-2 text-left"
                  >
                    <QwenSvgView speciesId={mon.speciesId} angle="front" className="w-9 h-9 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex justify-between items-center text-[11px] font-black text-[#1d211f]">
                        <span className="truncate">{mon.nickname || sp.name}</span>
                        <span className="text-[9.5px] text-[#9c4221] shrink-0">Lv.{mon.level}</span>
                      </div>
                      <div className="w-full h-1.5 bg-[#232826] rounded overflow-hidden mt-0.5">
                        <div
                          className={`h-full ${hpPct > 50 ? 'bg-[#2c6e49]' : hpPct > 22 ? 'bg-[#d49a2a]' : 'bg-[#c94a29]'}`}
                          style={{ width: `${hpPct}%` }}
                        />
                      </div>
                      <div className="text-[9px] font-bold text-[#545047]">
                        HP {mon.currentHp}/{mon.maxHp}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5-Act Story Objective Tracker */}
          {(() => {
            const obj = getCurrentStoryObjective(state);
            return (
              <div className="rpg-parchment rounded-xl p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] font-black text-[#1d6f8a] tracking-wide truncate">
                    {obj.actTitle}
                  </span>
                  <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-[#2c6e49] text-[#fbf7ec] shrink-0">
                    {obj.progressPct}%
                  </span>
                </div>
                <div className="text-xs font-black text-[#1d211f] leading-snug">{obj.title}</div>
                <p className="text-[10.5px] font-semibold text-[#3f3b33] leading-snug">{obj.hint}</p>
                <div className="w-full h-1.5 bg-[#eae0c8] rounded-full overflow-hidden border border-[#1d211f]/40">
                  <div className="h-full bg-[#c94a29] transition-all duration-300" style={{ width: `${obj.progressPct}%` }} />
                </div>
              </div>
            );
          })()}

          {/* Active Quest Tracker */}
          <div className="rpg-parchment rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black flex items-center gap-1.5 text-[#1d211f]">
                <ScrollText className="w-3.5 h-3.5 text-[#c94a29]" /> ACTIVE QUEST
              </span>
              <button
                type="button"
                onClick={() => setOverlay('QUESTS')}
                className="text-[10px] font-black px-2 py-0.5 rounded bg-[#d49a2a] border border-[#1d211f] text-[#1d211f]"
              >
                BOARD ({activeQuests.length})
              </button>
            </div>
            {leadQuest ? (
              <div className="space-y-1">
                <div className="text-xs font-black text-[#2c6e49]">{leadQuest.title}</div>
                <p className="text-[10.5px] font-semibold text-[#3f3b33] leading-snug">{leadQuest.briefing}</p>
                <div className="text-[10px] font-black text-[#9c4221]">
                  Reward: {leadQuest.rewardCredits} CR + {leadQuest.rewardItemName}
                </div>
              </div>
            ) : (
              <div className="text-[11px] font-semibold text-[#545047]">
                No active quest tracked. Open the Quest Board to pick up a Bay bounty!
              </div>
            )}
          </div>

          {/* Quick Field Guide */}
          <div className="rpg-parchment rounded-xl p-3 text-[10.5px] font-semibold text-[#3f3b33] space-y-1">
            <div className="font-black text-[#1d211f] text-xs flex justify-between items-center">
              <span>FIELD CONTROLS</span>
              <span className="text-[9px] text-[#2c6e49]">{activeSlotId.replace('_', ' ').toUpperCase()}</span>
            </div>
            <div>Click/tap anywhere to walk</div>
            <div>WASD / Arrows · E / Space talk</div>
            <div>M / Tab: Start Menu · Esc: Close</div>
          </div>
        </aside>
      </div>

      {/* MODALS */}
      {overlay === 'START_MENU' && (
        <ClassicStartMenu
          playerName={state.playerName}
          activeQuestCount={activeQuests.length}
          meshPeerCount={meshState.peers.length}
          onSelect={handleStartMenuSelect}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'SAVE' && (
        <SaveManagerModal
          mode="SAVE"
          state={state}
          activeSlotId={activeSlotId}
          slots={saveSlots}
          autoSaveEnabled={autoSave}
          onToggleAutoSave={(enabled) => {
            setAutoSaveEnabled(enabled);
            setAutoSave(enabled);
          }}
          onSaveToSlot={(slotId) => {
            const res = saveToSlot(slotId, stateRef.current);
            if (res.ok) {
              setActiveSlotState(slotId);
              refreshSlots();
              audioEngine.playSfx('victory');
            }
            return res;
          }}
          onLoadFromSlot={handleContinueSlot}
          onDeleteSlot={(slotId) => {
            deleteSaveSlot(slotId);
            refreshSlots();
          }}
          onExportCurrent={(slotId) => {
            const res = triggerSaveFileDownload(stateRef.current, slotId);
            return res.filename;
          }}
          onImportSaveFile={handleImportSaveIntoSlot}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'TRAINER_CARD' && (
        <TrainerCardModal
          state={state}
          activeSlotId={activeSlotId}
          onClose={() => setOverlay(null)}
        />
      )}

      {state.activeNpcId && (
        <NpcChatModal
          npcId={state.activeNpcId}
          state={state}
          wireframe={globalWireframe}
          onClose={() => setState((prev) => ({ ...prev, activeNpcId: null }))}
          onExecuteAction={handleNpcAction}
        />
      )}

      {overlay === 'QUESTS' && (
        <QuestBoardModal
          state={state}
          onClose={() => setOverlay(null)}
          onAccept={(qid) => setState((prev) => acceptQuest(prev, qid).state)}
          onAbandon={(qid) => setState((prev) => abandonQuest(prev, qid).state)}
          onClaim={(qid) => {
            audioEngine.playSfx('victory');
            setState((prev) => claimQuestReward(prev, qid).state);
          }}
          onRefresh={() =>
            setState((prev) => ({
              ...prev,
              availableQuests: generateBayQuests(prev, 4, { seedSalt: Date.now() % 9999 }),
              toast: 'Posted fresh SF Bay quests!',
            }))
          }
          onOpenMap={() => setOverlay('MAP')}
        />
      )}

      {overlay === 'MAP' && (
        <SfBayWorldMapModal
          state={state}
          meshState={meshState}
          onClose={() => setOverlay(null)}
          onGlideToHub={(hubId) => {
            setState((prev) => {
              const res = fastTravelGlide(prev, hubId);
              return { ...res.state, toast: res.message };
            });
            setOverlay(null);
          }}
          onTravelDebugOrPortal={(zoneId) => {
            if (state.gauntletLocked) {
              setState((prev) => ({ ...prev, toast: 'Cannot leave Mt. Tamalpais during 5-Boss Gauntlet!' }));
              return;
            }
            const target = ZONE_BY_ID[zoneId];
            setState((prev) => ({
              ...prev,
              activeInterior: null,
              zoneId,
              floor: 1,
              playerX: target?.spawnX ?? 10,
              playerY: target?.spawnY ?? 10,
              visitedZones: (prev.visitedZones ?? []).includes(zoneId)
                ? prev.visitedZones
                : [...(prev.visitedZones ?? ['pacifica_cove']), zoneId],
              toast: `Jumped to ${target?.name ?? zoneId}!`,
            }));
            setOverlay(null);
          }}
        />
      )}

      {overlay === 'MESH' && (
        <BleMeshChatModal
          state={state}
          meshState={meshState}
          onClose={() => setOverlay(null)}
          onStartMeshQuestBattle={handleStartMeshQuestBattle}
          onClaimMeshQuestReward={handleClaimMeshQuestReward}
        />
      )}

      {(overlay === 'BAG' ||
        overlay === 'PC_VAULT' ||
        overlay === 'SHOP' ||
        overlay === 'FURRIDEX' ||
        overlay === 'SETTINGS') && (
        <StorageBagAndDexModals
          tab={overlay}
          state={state}
          globalWireframe={globalWireframe}
          onToggleGlobalWireframe={setGlobalWireframe}
          onToggleFreeRoamMap={(enabled) =>
            setState((prev) => ({
              ...prev,
              freeRoamMapJump: enabled,
              toast: enabled ? 'Free-Roam Map Jump enabled!' : 'Fast travel gated to HM02 Glide.',
            }))
          }
          autoSaveEnabled={autoSave}
          onToggleAutoSave={(enabled) => {
            setAutoSaveEnabled(enabled);
            setAutoSave(enabled);
          }}
          onOpenSaveManager={() => {
            refreshSlots();
            setOverlay('SAVE');
          }}
          onImportSave={(loaded) =>
            handleImportSaveIntoSlot(loaded, activeSlotId, 'Save file restored!')
          }
          onClose={() => setOverlay(null)}
          onUseBagItem={(itemId, partyIdx) =>
            setState((prev) => {
              const res = useBagItemOnParty(prev, itemId, partyIdx);
              if (res.state.pendingEvolution) setOverlay(null);
              return { ...res.state, toast: res.message };
            })
          }
          onEquipHeldItem={(itemId, partyIdx) =>
            setState((prev) => {
              const res = equipHeldItem(prev, itemId, partyIdx);
              return { ...res.state, toast: res.message };
            })
          }
          onTriggerLinkEvolve={(partyIdx) => {
            setState((prev) => {
              const res = triggerLinkSyncEvolution(prev, partyIdx);
              if (res.ok) setOverlay(null);
              return { ...res.state, toast: res.message };
            });
          }}
          onDepositItem={(itemId) =>
            setState((prev) => {
              const res = depositBagItemToPc(prev, itemId, 1);
              return { ...res.state, toast: res.message };
            })
          }
          onWithdrawItem={(itemId) =>
            setState((prev) => {
              const res = withdrawPcItemToBag(prev, itemId, 1);
              return { ...res.state, toast: res.message };
            })
          }
          onDepositFurry={(partyIdx, boxIdx) =>
            setState((prev) => {
              const res = depositPartyCreatureToBox(prev, partyIdx, boxIdx);
              return { ...res.state, toast: res.message };
            })
          }
          onWithdrawFurry={(boxIdx, slotIdx) =>
            setState((prev) => {
              const res = withdrawBoxCreatureToParty(prev, boxIdx, slotIdx);
              return { ...res.state, toast: res.message };
            })
          }
          onAssignPalCamp={(speciesId, uid, name, task) =>
            setState((prev) => {
              const res = assignPalToCamp(prev, speciesId, uid, name, task);
              if (res.ok) audioEngine.playSfx('puzzle');
              return { ...res.state, toast: res.message };
            })
          }
          onRemovePalCamp={(uid) => setState((prev) => removePalFromCamp(prev, uid))}
          onCollectCampLoot={() => {
            audioEngine.playSfx('puzzle');
            setState((prev) => {
              const res = collectPalCampLoot(prev);
              return { ...res.state, toast: res.message };
            });
          }}
          onBuyItem={(itemId) =>
            setState((prev) => {
              const res = buyShopItem(prev, itemId, 1);
              if (res.ok) audioEngine.playSfx('puzzle');
              return { ...res.state, toast: res.message };
            })
          }
        />
      )}

      {starterModalFocus !== null && (
        <StarterAdoptionModal
          initialStarterId={starterModalFocus}
          wireframe={globalWireframe}
          onAdopt={handleAdoptStarter}
          onClose={() => setStarterModalFocus(null)}
        />
      )}

      {!state.battle && (
        <EvolutionModal
          state={state}
          wireframe={globalWireframe}
          onConfirmEvolve={() => {
            const res = confirmPendingEvolution(stateRef.current);
            if (res.evolved) {
              setState(res.state);
            }
            return {
              evolved: res.evolved,
              fromName: res.fromName,
              toName: res.toName,
              learnedMoveName: res.learnedMoveName,
            };
          }}
          onCancelEvolve={() => setState((prev) => cancelPendingEvolution(prev))}
        />
      )}
    </div>
  );
}

export default App;
