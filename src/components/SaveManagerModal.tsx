import React, { useRef, useState } from 'react';
import { Check, Download, FolderOpen, Save, Trash2, Upload, X } from 'lucide-react';
import {
  SAVE_SLOT_IDS,
  formatPlayTime,
  parseAndValidateSaveFile,
  type SaveSlotId,
  type SaveSlotMeta,
} from '../engine/saveManager';
import type { GameState } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface SaveManagerModalProps {
  mode: 'SAVE' | 'LOAD';
  state: GameState;
  activeSlotId: SaveSlotId;
  slots: Array<SaveSlotMeta | null>;
  autoSaveEnabled: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onSaveToSlot: (slotId: SaveSlotId) => { ok: boolean; error?: string };
  onLoadFromSlot: (slotId: SaveSlotId) => void;
  onDeleteSlot: (slotId: SaveSlotId) => void;
  onExportCurrent: (slotId: SaveSlotId) => string;
  onImportSaveFile: (state: GameState, targetSlot: SaveSlotId, notice: string) => void;
  onClose: () => void;
}

export const SaveManagerModal: React.FC<SaveManagerModalProps> = ({
  mode,
  state,
  activeSlotId,
  slots,
  autoSaveEnabled,
  onToggleAutoSave,
  onSaveToSlot,
  onLoadFromSlot,
  onDeleteSlot,
  onExportCurrent,
  onImportSaveFile,
  onClose,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [savingSlot, setSavingSlot] = useState<SaveSlotId | null>(null);
  const [savedSlot, setSavedSlot] = useState<SaveSlotId | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<SaveSlotId | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleSave = (slotId: SaveSlotId) => {
    setSavingSlot(slotId);
    setStatusMsg('Saving... Please do not close the window.');
    window.setTimeout(() => {
      const res = onSaveToSlot(slotId);
      setSavingSlot(null);
      if (res.ok) {
        setSavedSlot(slotId);
        setStatusMsg(`${state.playerName} saved the game to ${slotId.replace('_', ' ').toUpperCase()}!`);
      } else {
        setStatusMsg(res.error ?? 'Save failed.');
      }
    }, 180);
  };

  const handleExport = (slotId: SaveSlotId) => {
    const filename = onExportCurrent(slotId);
    setStatusMsg(`Downloaded save file: ${filename}`);
  };

  const handleImport = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    ev.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseAndValidateSaveFile(String(reader.result ?? ''), activeSlotId);
      if (!parsed.ok || !parsed.state) {
        setStatusMsg(parsed.error ?? 'Invalid save file.');
        return;
      }
      const target = parsed.meta?.slotId ?? activeSlotId;
      const notice = parsed.warning
        ? `Imported ${file.name}. ${parsed.warning}`
        : `Imported save file ${file.name} into ${target.replace('_', ' ').toUpperCase()}!`;
      onImportSaveFile(parsed.state, target, notice);
      setStatusMsg(notice);
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/80 flex items-center justify-center p-2.5">
      <div className="w-full max-w-xl rpg-parchment rounded-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between text-[#f5efe0]">
          <div className="flex items-center gap-2 text-sm font-black tracking-wide">
            <Save className="w-4 h-4 text-[#d49a2a]" />
            {mode === 'SAVE' ? 'SAVE GAME' : 'LOAD SAVE FILE'}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Save Menu"
            className="p-1 rounded bg-[#c94a29] text-[#fbf7ec] border border-[#1d211f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3 bg-[#efe4cb] text-[#1d211f]">
          {/* Classic Current Run Summary */}
          <div className="rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] p-3 text-xs font-bold grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <div className="text-[9px] text-[#666055] uppercase">Player</div>
              <div className="font-black truncate">{state.playerName}</div>
            </div>
            <div>
              <div className="text-[9px] text-[#666055] uppercase">Badges</div>
              <div className="font-black">{state.badges.length}/8</div>
            </div>
            <div>
              <div className="text-[9px] text-[#666055] uppercase">Furridex</div>
              <div className="font-black">{state.caughtSpecies.length}/151</div>
            </div>
            <div>
              <div className="text-[9px] text-[#666055] uppercase">Time</div>
              <div className="font-black">{formatPlayTime(state.playTimeSec)}</div>
            </div>
          </div>

          {statusMsg && (
            <div className="rounded-lg bg-[#e8f5e5] border-2 border-[#2c6e49] px-3 py-2 text-xs font-black text-[#1d211f] flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#2c6e49] shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* 3 Persistent Save Slots */}
          <div className="space-y-2">
            {SAVE_SLOT_IDS.map((slotId, idx) => {
              const meta = slots[idx];
              const isActive = slotId === activeSlotId;
              const isSavedNow = savedSlot === slotId;
              return (
                <div
                  key={slotId}
                  className={`rounded-lg border-2 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    isSavedNow
                      ? 'bg-[#e8f5e5] border-[#2c6e49]'
                      : isActive
                      ? 'bg-[#fbf7ec] border-[#d49a2a]'
                      : 'bg-[#fbf7ec] border-[#1d211f]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-11 h-11 rounded-lg bg-[#f0e7d1] border border-[#1d211f] flex items-center justify-center shrink-0">
                      {meta?.leadSpeciesId ? (
                        <QwenSvgView speciesId={meta.leadSpeciesId} angle="front" className="w-10 h-10" />
                      ) : (
                        <FolderOpen className="w-4 h-4 text-[#666055]" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[9.5px] font-black px-1.5 py-0.5 rounded bg-[#232826] text-[#d49a2a]">
                          SLOT {idx + 1}
                        </span>
                        {isActive && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#d49a2a] text-[#1d211f]">
                            ACTIVE
                          </span>
                        )}
                        <span className="text-xs font-black truncate">
                          {meta ? meta.playerName : 'Empty Slot'}
                        </span>
                      </div>
                      <div className="text-[10.5px] font-bold text-[#545047] truncate">
                        {meta
                          ? `${meta.zoneName} · ${meta.badgesCount}/8 Badges · ${formatPlayTime(meta.playTimeSec)}`
                          : 'Ready for a new save file'}
                      </div>
                      {meta && (
                        <div className="text-[9px] font-semibold text-[#666055]">
                          {new Date(meta.savedAt).toLocaleString()} · #{meta.checksum}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={savingSlot !== null}
                      onClick={() => handleSave(slotId)}
                      className="px-3 py-1.5 rounded bg-[#2c6e49] hover:bg-[#235739] border border-[#1d211f] text-[#fbf7ec] text-[10px] font-black"
                    >
                      {savingSlot === slotId ? 'SAVING...' : meta ? 'OVERWRITE' : 'SAVE HERE'}
                    </button>
                    {meta && (
                      <>
                        <button
                          type="button"
                          onClick={() => onLoadFromSlot(slotId)}
                          className="px-2.5 py-1.5 rounded bg-[#1d6f8a] hover:bg-[#165970] border border-[#1d211f] text-[#fbf7ec] text-[10px] font-black"
                        >
                          LOAD
                        </button>
                        {confirmDelete === slotId ? (
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteSlot(slotId);
                              setConfirmDelete(null);
                              setStatusMsg(`Deleted SLOT ${idx + 1}.`);
                            }}
                            className="px-2 py-1.5 rounded bg-[#c94a29] border border-[#1d211f] text-[#fbf7ec] text-[10px] font-black"
                          >
                            YES
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(slotId)}
                            aria-label={`Delete Slot ${idx + 1}`}
                            className="p-1.5 rounded bg-[#eae0c8] border border-[#1d211f] text-[#9c4221]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Portable Save File Backup & Auto-Save */}
          <div className="rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleExport(activeSlotId)}
                className="px-3 py-1.5 rounded bg-[#d49a2a] hover:bg-[#be8922] border border-[#1d211f] text-[#1d211f] text-[10.5px] font-black flex items-center gap-1"
              >
                <Download className="w-3.5 h-3.5" /> DOWNLOAD .FURRIES.JSON
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3 py-1.5 rounded bg-[#eae0c8] hover:bg-[#ddd0b0] border border-[#1d211f] text-[#1d211f] text-[10.5px] font-black flex items-center gap-1"
              >
                <Upload className="w-3.5 h-3.5" /> IMPORT SAVE FILE
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,.furries.json,application/json"
                onChange={handleImport}
                className="hidden"
              />
            </div>

            <label className="flex items-center gap-1.5 text-[11px] font-black cursor-pointer">
              <input
                type="checkbox"
                checked={autoSaveEnabled}
                onChange={(e) => onToggleAutoSave(e.target.checked)}
              />
              <span>Auto-Save</span>
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
