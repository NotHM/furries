import React from 'react';
import { Award, X } from 'lucide-react';
import { ZONE_BY_ID } from '../data/sfWorld';
import { computeTrainerId, formatPlayTime, type SaveSlotId } from '../engine/saveManager';
import type { GameState } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface TrainerCardModalProps {
  state: GameState;
  activeSlotId: SaveSlotId;
  onClose: () => void;
}

const BADGE_LABELS: Array<{ idx: number; name: string; color: string }> = [
  { idx: 1, name: 'Shale', color: '#8c7a62' },
  { idx: 2, name: 'Riptide', color: '#1d6f8a' },
  { idx: 3, name: 'Dynamo', color: '#d49a2a' },
  { idx: 4, name: 'Sequoia', color: '#2c6e49' },
  { idx: 5, name: 'Bio-Venom', color: '#6b705c' },
  { idx: 6, name: 'Psi-Prism', color: '#8c3b4a' },
  { idx: 7, name: 'Cinder', color: '#c94a29' },
  { idx: 8, name: 'Apex', color: '#9c4221' },
];

export const TrainerCardModal: React.FC<TrainerCardModalProps> = ({
  state,
  activeSlotId,
  onClose,
}) => {
  const trainerId = computeTrainerId(state.playerName, state.sku);
  const lead = state.party[0];
  const zoneName = ZONE_BY_ID[state.zoneId]?.name ?? state.zoneId;

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/80 flex items-center justify-center p-3">
      <div className="w-full max-w-md rpg-parchment rounded-2xl overflow-hidden shadow-xl">
        <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between text-[#f5efe0]">
          <div className="flex items-center gap-2 text-sm font-black tracking-wider">
            <Award className="w-4 h-4 text-[#d49a2a]" /> TRAINER CARD
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Trainer Card"
            className="p-1 rounded bg-[#c94a29] text-[#fbf7ec] border border-[#1d211f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 bg-[#efe4cb] space-y-3 text-[#1d211f]">
          <div className="flex gap-3 items-stretch">
            <div className="flex-1 bg-[#fbf7ec] border-2 border-[#1d211f] rounded-xl p-3 space-y-1.5 text-xs font-bold">
              <div className="flex justify-between border-b border-[#d8cbb0] pb-1">
                <span className="text-[#666055]">NAME</span>
                <span className="font-black">{state.playerName}</span>
              </div>
              <div className="flex justify-between border-b border-[#d8cbb0] pb-1">
                <span className="text-[#666055]">ID No.</span>
                <span className="font-black tracking-wider">{trainerId}</span>
              </div>
              <div className="flex justify-between border-b border-[#d8cbb0] pb-1">
                <span className="text-[#666055]">CREDITS</span>
                <span className="font-black text-[#2c6e49]">{state.credits} CR</span>
              </div>
              <div className="flex justify-between border-b border-[#d8cbb0] pb-1">
                <span className="text-[#666055]">FURRIDEX</span>
                <span className="font-black">{state.caughtSpecies.length}/151</span>
              </div>
              <div className="flex justify-between border-b border-[#d8cbb0] pb-1">
                <span className="text-[#666055]">QUESTS</span>
                <span className="font-black">{state.completedQuestCount ?? 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#666055]">TIME</span>
                <span className="font-black">{formatPlayTime(state.playTimeSec)}</span>
              </div>
            </div>

            <div className="w-28 bg-[#fbf7ec] border-2 border-[#1d211f] rounded-xl p-2 flex flex-col items-center justify-between">
              <QwenSvgView actorId="player" angle="front" className="w-20 h-20" />
              <div className="text-center">
                <div className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#232826] text-[#d49a2a]">
                  {activeSlotId.replace('_', ' ').toUpperCase()}
                </div>
                {lead && (
                  <div className="text-[9px] font-bold text-[#545047] mt-1">
                    Lv.{lead.level} Lead
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="text-[10.5px] font-black text-[#545047] flex justify-between px-1">
            <span>LOCATION: {zoneName}</span>
            <span>{state.sku === 'FERAL_CYAN' ? 'BAY CYAN' : 'FOG RED'}</span>
          </div>

          {/* 8 Classic Badge Case */}
          <div className="bg-[#fbf7ec] border-2 border-[#1d211f] rounded-xl p-3 space-y-2">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#545047]">
              SF Bay Arena Badges ({state.badges.length}/8)
            </div>
            <div className="grid grid-cols-4 gap-2">
              {BADGE_LABELS.map((b) => {
                const earned = state.badges.includes(b.idx);
                return (
                  <div
                    key={b.idx}
                    className={`rounded-lg border-2 p-1.5 text-center ${
                      earned ? 'bg-[#f8ecc2] border-[#1d211f]' : 'bg-[#eae0c8] border-[#b8af9e] opacity-55'
                    }`}
                  >
                    <div
                      className="w-6 h-6 mx-auto rounded-full border-2 border-[#1d211f]"
                      style={{ background: earned ? b.color : '#c4beb0' }}
                    />
                    <div className="text-[8.5px] font-black mt-1 truncate">{earned ? b.name : `Badge ${b.idx}`}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
