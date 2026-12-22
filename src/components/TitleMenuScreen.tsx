import React, { useEffect, useRef, useState } from 'react';
import { FolderOpen, Save, Settings, Trash2, Upload } from 'lucide-react';
import {
  formatPlayTime,
  parseAndValidateSaveFile,
  type SaveSlotId,
  type SaveSlotMeta,
  SAVE_SLOT_IDS,
} from '../engine/saveManager';
import type { GameState, SkuEdition } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

type TitleStep = 'TITLE' | 'MAIN_MENU' | 'SLOTS' | 'NEW_GAME';

interface TitleMenuScreenProps {
  slots: Array<SaveSlotMeta | null>;
  mostRecentSave: SaveSlotMeta | null;
  defaultSku: SkuEdition;
  onContinueSlot: (slotId: SaveSlotId) => void;
  onStartNewGame: (opts: { playerName: string; sku: SkuEdition; slotId: SaveSlotId }) => void;
  onImportSaveFile: (state: GameState, targetSlot: SaveSlotId, notice: string) => void;
  onExportSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onOpenOptions: () => void;
}

const NAME_PRESETS = ['Alex', 'Milo', 'Sora', 'Jules', 'Skye', 'Remy'];

export const TitleMenuScreen: React.FC<TitleMenuScreenProps> = ({
  slots,
  mostRecentSave,
  defaultSku,
  onContinueSlot,
  onStartNewGame,
  onImportSaveFile,
  onExportSlot,
  onDeleteSlot,
  onOpenOptions,
}) => {
  const [step, setStep] = useState<TitleStep>('TITLE');
  const [menuIdx, setMenuIdx] = useState(0);
  const [skuChoice, setSkuChoice] = useState<SkuEdition>(defaultSku);
  const [nameInput, setNameInput] = useState('Alex');
  const [newGameSlot, setNewGameSlot] = useState<SaveSlotId>(() => {
    const emptyIdx = slots.findIndex((s) => s === null);
    return emptyIdx >= 0 ? SAVE_SLOT_IDS[emptyIdx] : 'slot_1';
  });
  const [confirmDelete, setConfirmDelete] = useState<SaveSlotId | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const mainMenuItems: Array<{ id: string; label: string; action: () => void }> = [];
  if (mostRecentSave) {
    mainMenuItems.push({
      id: 'continue',
      label: 'CONTINUE',
      action: () => onContinueSlot(mostRecentSave.slotId),
    });
  }
  mainMenuItems.push(
    {
      id: 'new_game',
      label: 'NEW GAME',
      action: () => {
        setFileError(null);
        setStep('NEW_GAME');
      },
    },
    {
      id: 'save_slots',
      label: 'SAVE FILES',
      action: () => {
        setFileError(null);
        setConfirmDelete(null);
        setStep('SLOTS');
      },
    },
    {
      id: 'load_file',
      label: 'LOAD .JSON',
      action: () => fileInputRef.current?.click(),
    },
    {
      id: 'options',
      label: 'OPTION',
      action: onOpenOptions,
    }
  );

  // Classic keyboard controls on Title & Main Menu
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (step === 'TITLE') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          setStep('MAIN_MENU');
          setMenuIdx(0);
        }
        return;
      }

      if (step === 'MAIN_MENU') {
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
          e.preventDefault();
          setMenuIdx((i) => (i + 1) % mainMenuItems.length);
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
          e.preventDefault();
          setMenuIdx((i) => (i - 1 + mainMenuItems.length) % mainMenuItems.length);
        } else if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          mainMenuItems[menuIdx]?.action();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setStep('TITLE');
        }
        return;
      }

      if (step === 'SLOTS' || step === 'NEW_GAME') {
        if (e.key === 'Escape') {
          e.preventDefault();
          setStep('MAIN_MENU');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, menuIdx, mainMenuItems.length, mostRecentSave]);

  useEffect(() => {
    if (step === 'MAIN_MENU') setMenuIdx(0);
  }, [step]);

  const handleImportFile = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const targetSlot: SaveSlotId = mostRecentSave?.slotId ?? 'slot_1';
      const parsed = parseAndValidateSaveFile(String(reader.result ?? ''), targetSlot);
      if (!parsed.ok || !parsed.state) {
        setFileError(parsed.error ?? 'Could not load save file.');
        return;
      }
      setFileError(null);
      const notice = parsed.warning
        ? `Loaded ${file.name} (${parsed.warning})`
        : `Loaded save file ${file.name}!`;
      onImportSaveFile(parsed.state, parsed.meta?.slotId ?? targetSlot, notice);
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-full w-full flex flex-col items-center justify-center p-3 bg-[#232826]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.furries.json,application/json"
        onChange={handleImportFile}
        className="hidden"
      />

      {/* ================= CLASSIC CARTRIDGE TITLE SCREEN (NO STARTER PICKING) ================= */}
      {step === 'TITLE' && (
        <div
          onClick={() => {
            setStep('MAIN_MENU');
            setMenuIdx(0);
          }}
          className="w-full max-w-[680px] rounded-2xl overflow-hidden gb-bezel cursor-pointer select-none"
        >
          {/* Full-bleed daylight SF Bay illustrated title canvas */}
          <div className="relative aspect-[16/10] w-full overflow-hidden">
            <svg
              viewBox="0 0 640 400"
              preserveAspectRatio="xMidYMid slice"
              className="w-full h-full block"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="titleSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1d6f8a" />
                  <stop offset="52%" stopColor="#77b3c7" />
                  <stop offset="100%" stopColor="#f5efe0" />
                </linearGradient>
                <linearGradient id="titleBay" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1d6f8a" />
                  <stop offset="100%" stopColor="#144b5e" />
                </linearGradient>
              </defs>

              <rect width="640" height="270" fill="url(#titleSky)" />
              {/* Warm California Sun */}
              <circle cx="490" cy="128" r="46" fill="#f5e6a3" opacity="0.95" />
              <circle cx="490" cy="128" r="64" fill="#d49a2a" opacity="0.22" />

              {/* Drifting SF Fog Banks */}
              <g opacity="0.65">
                <rect x="-80" y="92" width="180" height="22" rx="11" fill="#fbf7ec">
                  <animate attributeName="x" values="-180;660" dur="36s" repeatCount="indefinite" />
                </rect>
                <rect x="260" y="148" width="220" height="20" rx="10" fill="#fbf7ec">
                  <animate attributeName="x" values="-220;660" dur="48s" repeatCount="indefinite" />
                </rect>
              </g>

              {/* Marin Headlands & Mt. Tam */}
              <polygon points="0,270 0,185 95,148 210,192 315,176 410,235 460,270" fill="#2c6e49" />
              <polygon points="400,270 490,190 580,165 640,195 640,270" fill="#3a5a40" />

              {/* Iconic SF Skyline Silhouette */}
              <rect x="52" y="198" width="22" height="72" fill="#232826" opacity="0.45" />
              <rect x="80" y="182" width="18" height="88" fill="#232826" opacity="0.45" />
              <polygon points="108,270 119,158 130,270" fill="#232826" opacity="0.45" />
              <path d="M138,270 L144,152 Q151,140 158,152 L164,270 Z" fill="#232826" opacity="0.45" />

              {/* Golden Gate Suspension Span */}
              <rect x="220" y="128" width="14" height="142" fill="#c94a29" stroke="#1d211f" strokeWidth="2" />
              <rect x="444" y="128" width="14" height="142" fill="#c94a29" stroke="#1d211f" strokeWidth="2" />
              <line x1="220" y1="158" x2="234" y2="158" stroke="#1d211f" strokeWidth="2" />
              <line x1="220" y1="196" x2="234" y2="196" stroke="#1d211f" strokeWidth="2" />
              <line x1="444" y1="158" x2="458" y2="158" stroke="#1d211f" strokeWidth="2" />
              <line x1="444" y1="196" x2="458" y2="196" stroke="#1d211f" strokeWidth="2" />
              <path d="M0,224 Q112,188 227,132 Q339,232 451,132 Q550,192 640,224" fill="none" stroke="#c94a29" strokeWidth="5" />
              <rect x="0" y="232" width="640" height="12" fill="#9c4221" stroke="#1d211f" strokeWidth="2" />

              {/* Bay Waters */}
              <rect y="270" width="640" height="130" fill="url(#titleBay)" />
              <path d="M0,295 Q80,287 160,295 T320,295 T480,295 T640,295" stroke="#c6e4ed" strokeWidth="3" fill="none" opacity="0.45">
                <animateTransform attributeName="transform" type="translate" values="-24 0; 24 0; -24 0" dur="5s" repeatCount="indefinite" />
              </path>
              <path d="M0,330 Q90,322 180,330 T360,330 T540,330 T640,330" stroke="#f5e6a3" strokeWidth="2.5" fill="none" opacity="0.35" />
              <rect x="0" y="378" width="640" height="22" fill="#232826" />
              <text x="320" y="393" textAnchor="middle" fill="#d49a2a" fontFamily="monospace" fontWeight="900" fontSize="11" letterSpacing="2">
                2026 SF BAY CARTRIDGE · TAP OR PRESS ENTER
              </text>
            </svg>

            {/* Centered Classic Wordmark */}
            <div className="absolute inset-0 flex flex-col items-center justify-between pt-6 pb-10 px-4">
              <div className="text-center space-y-2">
                <div className="inline-block px-3 py-0.5 rounded-full bg-[#232826] border-2 border-[#d49a2a] text-[#d49a2a] text-[10px] font-black tracking-[0.22em]">
                  SAN FRANCISCO BAY EDITION
                </div>
                <h1
                  className="text-5xl sm:text-7xl font-black tracking-[0.12em] text-[#fbf7ec]"
                  style={{
                    textShadow:
                      '4px 4px 0 #1d211f, -2px -2px 0 #c94a29, 2px -2px 0 #c94a29, -2px 2px 0 #c94a29, 0 6px 0 #1d211f',
                  }}
                >
                  FURRIES
                </h1>
                <div className="inline-block px-3 py-0.5 rounded bg-[#c94a29] border-2 border-[#1d211f] text-[#fbf7ec] text-[11px] font-black tracking-[0.2em] shadow">
                  VIBE CHECK RPG
                </div>
              </div>

              <button
                type="button"
                data-press-start="true"
                data-start="true"
                onClick={(e) => {
                  e.stopPropagation();
                  setStep('MAIN_MENU');
                  setMenuIdx(0);
                }}
                className="px-7 py-2.5 rounded-lg bg-[#fbf7ec] border-4 border-[#1d211f] text-[#1d211f] font-black text-base tracking-[0.2em] shadow-[0_4px_0_#1d211f] animate-pulse"
              >
                &gt; PRESS START
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CLASSIC HANDHELD MAIN MENU (CONTINUE / NEW GAME / SAVE FILES / OPTION) ================= */}
      {step === 'MAIN_MENU' && (
        <div className="w-full max-w-[540px] space-y-2.5">
          <div className="text-center mb-1">
            <span className="text-xl font-black tracking-[0.16em] text-[#f5efe0]">FURRIES</span>
            <span className="ml-2 text-[10px] font-black px-2 py-0.5 rounded bg-[#c94a29] text-[#fbf7ec] border border-[#1d211f]">
              SF BAY
            </span>
          </div>

          {/* Stacked Classic Cartridge Menu Box */}
          <div className="rpg-parchment rounded-xl p-2 space-y-1">
            {mainMenuItems.map((item, idx) => {
              const selected = idx === menuIdx;
              const isContinue = item.id === 'continue';
              return (
                <button
                  key={item.id}
                  type="button"
                  data-menu-item={item.id}
                  data-start={item.id === 'new_game' ? 'true' : undefined}
                  onMouseEnter={() => setMenuIdx(idx)}
                  onClick={item.action}
                  className={`w-full text-left px-3.5 py-2.5 rounded-lg border-2 transition ${
                    selected
                      ? 'bg-[#eae0c8] border-[#1d211f] text-[#1d211f]'
                      : 'bg-transparent border-transparent text-[#3f3b33] hover:bg-[#f0e7d1]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-sm tracking-wider flex items-center gap-2">
                      <span className={`inline-block w-3 text-[#c94a29] ${selected ? 'opacity-100' : 'opacity-0'}`}>
                        &gt;
                      </span>
                      {item.label}
                    </span>
                    {isContinue && mostRecentSave && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-[#2c6e49] text-[#fbf7ec]">
                        {mostRecentSave.slotId.replace('_', ' ').toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Classic Inline CONTINUE Save Summary (just like classic handheld cartridges!) */}
                  {isContinue && mostRecentSave && (
                    <div className="mt-2 ml-5 grid grid-cols-2 gap-x-4 gap-y-0.5 text-[11px] font-bold text-[#1d211f] bg-[#fbf7ec] border-2 border-[#1d211f] rounded-lg px-3 py-2">
                      <div className="flex justify-between">
                        <span className="text-[#666055]">PLAYER</span>
                        <span className="font-black">{mostRecentSave.playerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#666055]">BADGES</span>
                        <span className="font-black">{mostRecentSave.badgesCount}/8</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#666055]">FURRIDEX</span>
                        <span className="font-black">{mostRecentSave.caughtCount}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-[#666055]">TIME</span>
                        <span className="font-black">{formatPlayTime(mostRecentSave.playTimeSec)}</span>
                      </div>
                      <div className="col-span-2 flex justify-between pt-0.5 border-t border-[#d8cbb0] text-[#1d6f8a]">
                        <span className="text-[#666055]">AREA</span>
                        <span className="font-black truncate">{mostRecentSave.zoneName}</span>
                      </div>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {fileError && (
            <div className="rounded-lg bg-[#fae8e2] border-2 border-[#c94a29] px-3 py-2 text-xs font-black text-[#9c4221]">
              {fileError}
            </div>
          )}

          <div className="flex justify-between items-center text-[10px] font-bold text-[#eae0c8] px-1">
            <span>Arrows/Tap to select · Enter to confirm</span>
            <button
              type="button"
              onClick={() => setStep('TITLE')}
              className="underline hover:text-[#d49a2a]"
            >
              Title Screen
            </button>
          </div>
        </div>
      )}

      {/* ================= 3-SLOT SAVE FILE MANAGER ================= */}
      {step === 'SLOTS' && (
        <div className="w-full max-w-[580px] rpg-parchment rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between text-[#f5efe0]">
            <span className="text-sm font-black tracking-wider flex items-center gap-2">
              <Save className="w-4 h-4 text-[#d49a2a]" /> SAVE FILES (3 SLOTS)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1 rounded bg-[#1d6f8a] text-[#fbf7ec] border border-[#1d211f] text-[10px] font-black flex items-center gap-1"
              >
                <Upload className="w-3 h-3" /> IMPORT .JSON
              </button>
              <button
                type="button"
                onClick={() => setStep('MAIN_MENU')}
                className="px-2.5 py-1 rounded bg-[#eae0c8] text-[#1d211f] border border-[#1d211f] text-[10px] font-black"
              >
                BACK
              </button>
            </div>
          </div>

          <div className="p-3 space-y-2 bg-[#efe4cb]">
            {fileError && (
              <div className="rounded-lg bg-[#fae8e2] border-2 border-[#c94a29] px-3 py-2 text-xs font-black text-[#9c4221]">
                {fileError}
              </div>
            )}

            {SAVE_SLOT_IDS.map((slotId, idx) => {
              const meta = slots[idx];
              const slotLabel = `SLOT ${idx + 1}`;
              return (
                <div
                  key={slotId}
                  className="rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  {meta ? (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-12 h-12 rounded-lg bg-[#f0e7d1] border border-[#1d211f] flex items-center justify-center shrink-0">
                          {meta.leadSpeciesId ? (
                            <QwenSvgView speciesId={meta.leadSpeciesId} angle="front" className="w-11 h-11" />
                          ) : (
                            <FolderOpen className="w-5 h-5 text-[#666055]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#232826] text-[#d49a2a]">
                              {slotLabel}
                            </span>
                            <span className="text-sm font-black text-[#1d211f] truncate">{meta.playerName}</span>
                            <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${meta.sku === 'FERAL_CYAN' ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#c94a29] text-[#fbf7ec]'}`}>
                              {meta.sku === 'FERAL_CYAN' ? 'CYAN' : 'RED'}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-[#545047] truncate">
                            {meta.zoneName} · {meta.badgesCount}/8 Badges · {meta.caughtCount}/151 Dex · {formatPlayTime(meta.playTimeSec)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onContinueSlot(slotId)}
                          className="px-3 py-1.5 rounded bg-[#2c6e49] text-[#fbf7ec] border border-[#1d211f] text-[10px] font-black"
                        >
                          LOAD
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportSlot(slotId)}
                          className="px-2.5 py-1.5 rounded bg-[#eae0c8] text-[#1d211f] border border-[#1d211f] text-[10px] font-black"
                        >
                          EXPORT
                        </button>
                        {confirmDelete === slotId ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSlot(slotId);
                              setConfirmDelete(null);
                            }}
                            className="px-2.5 py-1.5 rounded bg-[#c94a29] text-[#fbf7ec] border border-[#1d211f] text-[10px] font-black"
                          >
                            CONFIRM?
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(slotId)}
                            aria-label={`Delete ${slotLabel}`}
                            className="p-1.5 rounded bg-[#fbf7ec] hover:bg-[#fae8e2] text-[#9c4221] border border-[#1d211f]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5">
                        <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#eae0c8] border border-[#8c8475] text-[#545047]">
                          {slotLabel}
                        </span>
                        <span className="text-xs font-bold text-[#666055]">Empty Save File</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setNewGameSlot(slotId);
                          setStep('NEW_GAME');
                        }}
                        className="px-3 py-1.5 rounded bg-[#d49a2a] text-[#1d211f] border border-[#1d211f] text-[10px] font-black self-start sm:self-auto"
                      >
                        NEW GAME
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================= CLASSIC NEW GAME SETUP (NO STARTER PICKING HERE!) ================= */}
      {step === 'NEW_GAME' && (
        <div className="w-full max-w-[520px] rpg-parchment rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between text-[#f5efe0]">
            <span className="text-sm font-black tracking-wider">NEW ADVENTURE</span>
            <button
              type="button"
              onClick={() => setStep('MAIN_MENU')}
              className="px-2.5 py-1 rounded bg-[#eae0c8] text-[#1d211f] border border-[#1d211f] text-[10px] font-black"
            >
              BACK
            </button>
          </div>

          <div className="p-4 space-y-3.5 bg-[#fbf7ec] text-[#1d211f]">
            {/* Classic Prof. Lupin Intro Box */}
            <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#f0e7d1] border-2 border-[#1d211f]">
              <QwenSvgView actorId="npc_professor" angle="front" className="w-16 h-16 shrink-0" />
              <p className="text-xs font-bold leading-snug">
                &ldquo;Hey there! I&apos;m Prof. Lupin. Tell me your chosen name and which Bay edition you&apos;re starting on, then come meet the starters inside my Bio-Lab!&rdquo;
              </p>
            </div>

            {/* Chosen Name */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-black uppercase tracking-wide">
                Your Chosen Name
              </label>
              <input
                type="text"
                maxLength={14}
                autoFocus
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    onStartNewGame({ playerName: nameInput, sku: skuChoice, slotId: newGameSlot });
                  }
                }}
                className="w-full bg-white border-2 border-[#1d211f] rounded-lg px-3 py-2 text-sm font-black text-[#1d211f]"
              />
              <div className="flex flex-wrap gap-1">
                {NAME_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setNameInput(n)}
                    className={`px-2 py-0.5 rounded text-[10px] font-black border border-[#1d211f] ${
                      nameInput === n ? 'bg-[#d49a2a] text-[#1d211f]' : 'bg-[#eae0c8] text-[#1d211f]'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            {/* Edition */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-black uppercase tracking-wide">Cartridge Edition</div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSkuChoice('APEX_RED')}
                  className={`p-2 rounded-lg border-2 border-[#1d211f] text-left ${
                    skuChoice === 'APEX_RED' ? 'bg-[#c94a29] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                  }`}
                >
                  <div className="font-black text-xs">FOG RED</div>
                  <div className="text-[9.5px] font-bold opacity-90">Apex Red Exclusives</div>
                </button>
                <button
                  type="button"
                  onClick={() => setSkuChoice('FERAL_CYAN')}
                  className={`p-2 rounded-lg border-2 border-[#1d211f] text-left ${
                    skuChoice === 'FERAL_CYAN' ? 'bg-[#1d6f8a] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                  }`}
                >
                  <div className="font-black text-xs">BAY CYAN</div>
                  <div className="text-[9.5px] font-bold opacity-90">Feral Cyan Exclusives</div>
                </button>
              </div>
            </div>

            {/* Save Slot */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-black uppercase tracking-wide">Save Slot</div>
              <div className="grid grid-cols-3 gap-1.5">
                {SAVE_SLOT_IDS.map((sid, idx) => {
                  const occupied = slots[idx];
                  return (
                    <button
                      key={sid}
                      type="button"
                      onClick={() => setNewGameSlot(sid)}
                      className={`p-2 rounded-lg border-2 border-[#1d211f] text-center text-[10px] font-black ${
                        newGameSlot === sid ? 'bg-[#2c6e49] text-[#fbf7ec]' : 'bg-[#eae0c8] text-[#1d211f]'
                      }`}
                    >
                      <div>SLOT {idx + 1}</div>
                      <div className="text-[8.5px] font-bold opacity-85 truncate">
                        {occupied ? `Replace ${occupied.playerName}` : 'Empty'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              data-start="true"
              data-confirm-new-game="true"
              onClick={() => onStartNewGame({ playerName: nameInput, sku: skuChoice, slotId: newGameSlot })}
              className="w-full py-3 rounded-lg bg-[#d49a2a] hover:bg-[#bf8922] border-2 border-[#1d211f] text-[#1d211f] font-black text-sm tracking-wider shadow flex items-center justify-center gap-2"
            >
              <Settings className="w-4 h-4 hidden" />
              &gt; BEGIN ADVENTURE
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
