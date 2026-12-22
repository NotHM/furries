import React from 'react';
import { CheckCircle2, Compass, RefreshCw, ScrollText, Trash2, X } from 'lucide-react';
import type { GameState, GeneratedQuest } from '../types/core';

interface QuestBoardModalProps {
  state: GameState;
  onClose: () => void;
  onAccept: (questId: string) => void;
  onAbandon: (questId: string) => void;
  onClaim: (questId: string) => void;
  onRefresh: () => void;
  onOpenMap: (zoneId: string) => void;
}

export const QuestBoardModal: React.FC<QuestBoardModalProps> = ({
  state,
  onClose,
  onAccept,
  onAbandon,
  onClaim,
  onRefresh,
  onOpenMap,
}) => {
  const active = state.activeQuests ?? [];
  const available = state.availableQuests ?? [];

  const renderQuestCard = (q: GeneratedQuest, isActive: boolean) => {
    const ready = q.status === 'READY_TO_CLAIM';
    return (
      <div
        key={q.id}
        className={`rounded-lg border-2 border-[#1d211f] p-3 space-y-1.5 ${
          ready ? 'bg-[#e8f5e5]' : 'bg-[#fbf7ec]'
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#1d211f] text-[#f5efe0]">
                {q.kind.replace('_', ' ')}
              </span>
              {q.battleModifier && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#1d6f8a] text-[#fbf7ec]">
                  {q.battleModifier.replace('_', ' ')}
                </span>
              )}
              {q.coopBoosted && (
                <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-[#d49a2a] text-[#1d211f]">
                  CO-OP 1.5x
                </span>
              )}
            </div>
            <div className="text-sm font-black text-[#1d211f] mt-1">{q.title}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-xs font-black text-[#2c6e49]">{q.rewardCredits} CR</div>
            <div className="text-[10px] font-bold text-[#9c4221]">{q.rewardItemName}</div>
          </div>
        </div>

        <p className="text-xs font-semibold text-[#3f3b33] leading-snug">{q.briefing}</p>

        {q.steps && q.steps.length > 0 && (
          <div className="space-y-0.5">
            {q.steps.map((s, idx) => (
              <div key={idx} className="text-[11px] font-bold text-[#1d211f] flex items-center gap-1.5">
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${s.done ? 'text-[#2c6e49]' : 'text-[#8c8475]'}`} />
                <span>{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {typeof q.stepsRemaining === 'number' && isActive && (
          <div className="text-[10px] font-black text-[#c94a29]">
            Steps left before cold brew cools: {q.stepsRemaining}
          </div>
        )}

        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => onOpenMap(q.targetZoneId)}
            className="px-2.5 py-1 rounded bg-[#eae0c8] hover:bg-[#ded1b2] border border-[#1d211f] text-[10px] font-black text-[#1d211f] flex items-center gap-1"
          >
            <Compass className="w-3 h-3" /> {q.targetZoneName}
          </button>

          {!isActive && (
            <button
              type="button"
              onClick={() => onAccept(q.id)}
              className="ml-auto px-3 py-1 rounded bg-[#2c6e49] hover:bg-[#24593b] border border-[#1d211f] text-[10px] font-black text-[#fbf7ec]"
            >
              ACCEPT
            </button>
          )}

          {isActive && ready && (
            <button
              type="button"
              onClick={() => onClaim(q.id)}
              className="ml-auto px-3 py-1 rounded bg-[#d49a2a] hover:bg-[#bf8922] border border-[#1d211f] text-[10px] font-black text-[#1d211f]"
            >
              CLAIM REWARD
            </button>
          )}

          {isActive && (
            <button
              type="button"
              onClick={() => onAbandon(q.id)}
              className="px-2 py-1 rounded bg-[#fbf7ec] hover:bg-[#f0dfd0] border border-[#1d211f] text-[10px] font-black text-[#9c4221] flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" /> DROP
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/75 flex items-center justify-center p-3">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rpg-parchment rounded-xl overflow-hidden">
        <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#f5efe0]">
            <ScrollText className="w-4 h-4 text-[#d49a2a]" />
            <span className="font-black text-sm tracking-wide">SF BAY QUEST BOARD</span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-[#2c6e49] text-[#fbf7ec] font-bold">
              {state.completedQuestCount ?? 0} DONE
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onRefresh}
              className="px-2.5 py-1 rounded bg-[#eae0c8] hover:bg-[#dfd2b3] border border-[#1d211f] text-[#1d211f] text-[10px] font-black flex items-center gap-1"
            >
              <RefreshCw className="w-3 h-3" /> NEW
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Quest Board"
              className="p-1 rounded bg-[#c94a29] text-[#fbf7ec] border border-[#1d211f]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto space-y-4 bg-[#e8dcc2]">
          <section className="space-y-2">
            <div className="text-xs font-black uppercase text-[#1d211f]">
              Active Quests ({active.length}/4)
            </div>
            {active.length === 0 ? (
              <div className="rounded-lg border-2 border-dashed border-[#8c8475] p-3 text-xs font-bold text-[#545047] bg-[#f5efe0]">
                No active quests yet. Accept one from the Bay corkboard below!
              </div>
            ) : (
              <div className="space-y-2">{active.map((q) => renderQuestCard(q, true))}</div>
            )}
          </section>

          <section className="space-y-2">
            <div className="text-xs font-black uppercase text-[#1d211f]">
              Available Nearby ({available.length})
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {available.map((q) => renderQuestCard(q, false))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
