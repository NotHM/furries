import React, { useState } from 'react';
import { Check, RotateCw, Volume2, X } from 'lucide-react';
import { audioEngine } from '../audio/voiceAndChipEngine';
import { SPECIES_BY_ID } from '../data/species';
import { TYPE_COLORS } from '../data/typesMatrix';
import { getEvolutionChain } from '../engine/creatureFactory';
import type { QwenSvgAngle } from '../engine/qwenSvgRuntime';
import { QwenSvgView } from './QwenSvgView';

interface StarterAdoptionModalProps {
  initialStarterId?: 1 | 4 | 7;
  wireframe?: boolean;
  onAdopt: (speciesId: 1 | 4 | 7, nickname?: string) => void;
  onClose: () => void;
}

const STARTER_IDS: Array<1 | 4 | 7> = [1, 4, 7];
const ANGLES: QwenSvgAngle[] = ['front', 'left', 'back', 'right'];

const STARTER_META: Record<
  1 | 4 | 7,
  { vibeTag: string; accentClass: string; personality: string }
> = {
  1: {
    vibeTag: 'Redwood Napper',
    accentClass: 'border-[#2c6e49] bg-[#e8f5e5]',
    personality: 'Cheeky Muir Woods fox-kit that loves naps in redwood sunbeams and dramatic ear twitches.',
  },
  4: {
    vibeTag: 'Mission Zoomies',
    accentClass: 'border-[#c94a29] bg-[#fae8e2]',
    personality: 'High-energy Mission wolf-pup whose flame tail burns extra bright when hyping up its squad!',
  },
  7: {
    vibeTag: 'Pacifica Chill',
    accentClass: 'border-[#1d6f8a] bg-[#e3f1f5]',
    personality: 'Laid-back Pacifica sea-otter sporting a polished abalone shell and Ocean Beach energy.',
  },
};

export const StarterAdoptionModal: React.FC<StarterAdoptionModalProps> = ({
  initialStarterId = 4,
  wireframe = false,
  onAdopt,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<1 | 4 | 7>(initialStarterId);
  const [angle, setAngle] = useState<QwenSvgAngle>('front');
  const [nickname, setNickname] = useState('');

  const sp = SPECIES_BY_ID[selectedId];
  const meta = STARTER_META[selectedId];
  const evoChain = getEvolutionChain(selectedId);

  const handleSelectStarter = (id: 1 | 4 | 7) => {
    setSelectedId(id);
    setAngle('front');
    audioEngine.playSpeciesCry(SPECIES_BY_ID[id].crySpec);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/80 flex items-center justify-center p-2.5 overflow-y-auto">
      <div className="w-full max-w-md rpg-parchment rounded-2xl p-4 space-y-3 shadow-xl my-auto">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-block px-2 py-0.5 rounded bg-[#232826] text-[#d49a2a] text-[9.5px] font-black tracking-wide">
              PROF. LUPIN’S SF BIO-LAB
            </div>
            <h2 className="text-lg font-black text-[#1d211f] mt-1 leading-tight">
              Pick Your First Squadmate!
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close starter picker"
            className="p-1 rounded bg-[#eae0c8] hover:bg-[#ded1b2] border border-[#1d211f] text-[#1d211f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Living Starter Selector Strip */}
        <div className="grid grid-cols-3 gap-2">
          {STARTER_IDS.map((id) => {
            const st = SPECIES_BY_ID[id];
            const cm = STARTER_META[id];
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                data-starter-choice={id}
                onClick={() => handleSelectStarter(id)}
                className={`p-2 rounded-xl border-2 flex flex-col items-center transition ${
                  active
                    ? `${cm.accentClass} border-[#1d211f] shadow`
                    : 'bg-[#eae0c8] border-[#8c8475] opacity-85 hover:opacity-100'
                }`}
              >
                <QwenSvgView speciesId={id} angle="front" wireframe={wireframe} className="w-16 h-16" />
                <div className="text-[11px] font-black text-[#1d211f] mt-1">{st.name}</div>
                <div className={`text-[8px] px-1.5 py-0.2 rounded font-black mt-0.5 ${TYPE_COLORS[st.types[0]].bg} ${TYPE_COLORS[st.types[0]].text}`}>
                  {st.types[0]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Spotlight Card */}
        <div className="rounded-xl bg-[#232826] border-2 border-[#1d211f] p-3 text-[#f5efe0] space-y-2">
          <div className="flex items-center gap-3">
            <div className="relative w-28 h-28 rounded-xl bg-[#f5efe0] border-2 border-[#d49a2a] flex items-center justify-center shrink-0">
              <QwenSvgView
                speciesId={sp.id}
                angle={angle}
                wireframe={wireframe}
                playCryOnClick
                className="w-24 h-24"
              />
              <button
                type="button"
                onClick={() => setAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
                className="absolute bottom-1 right-1 p-1 rounded-full bg-[#232826] text-[#d49a2a] border border-[#1d211f]"
                aria-label="Rotate starter view"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <div className="font-black text-sm text-[#d49a2a] leading-tight truncate">
                  #{String(sp.id).padStart(3, '0')} {sp.name}
                </div>
                <button
                  type="button"
                  onClick={() => audioEngine.playSpeciesCry(sp.crySpec)}
                  className="px-1.5 py-0.5 rounded bg-[#d49a2a] text-[#1d211f] font-black text-[9px] flex items-center gap-0.5 shrink-0"
                >
                  <Volume2 className="w-3 h-3" /> CRY
                </button>
              </div>
              <div className="text-[10px] font-bold text-[#a7d6a5]">
                {sp.title} · {meta.vibeTag}
              </div>
              <p className="text-[10px] text-[#eae0c8] leading-snug">{meta.personality}</p>
              <div className="grid grid-cols-3 gap-1 pt-0.5 text-[9.5px] font-black text-[#f5efe0]">
                <span>HP {sp.baseStats.hp}</span>
                <span>ATK {sp.baseStats.atk}</span>
                <span>SPD {sp.baseStats.spd}</span>
              </div>
            </div>
          </div>

          <div className="pt-1.5 border-t border-[#4a524e]">
            <div className="text-[9px] font-black text-[#eae0c8] uppercase mb-1">
              Full Evolution Line
            </div>
            <div className="flex items-center justify-between gap-1">
              {evoChain.map((step, i) => {
                const st = SPECIES_BY_ID[step.speciesId];
                return (
                  <React.Fragment key={step.speciesId}>
                    {i > 0 && (
                      <div className="text-center shrink-0">
                        <div className="text-[8px] font-black text-[#d49a2a]">{step.requirement}</div>
                        <div className="text-[10px] text-[#eae0c8] leading-none">&gt;</div>
                      </div>
                    )}
                    <div className="flex flex-col items-center bg-[#f5efe0] rounded-lg px-2 py-1 flex-1 min-w-0 border border-[#1d211f]">
                      <QwenSvgView speciesId={step.speciesId} angle="front" className="w-10 h-10" />
                      <div className="text-[8.5px] font-black text-[#1d211f] truncate">{st.name}</div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Nickname */}
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-black text-[#1d211f] shrink-0">Nickname (opt):</label>
          <input
            type="text"
            maxLength={14}
            placeholder={sp.name}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="flex-1 bg-white border-2 border-[#1d211f] rounded-lg px-2.5 py-1 text-xs font-bold text-[#1d211f]"
          />
        </div>

        <button
          type="button"
          data-confirm-starter="true"
          onClick={() => onAdopt(selectedId, nickname)}
          className="w-full py-3 rounded-xl bg-[#2c6e49] hover:bg-[#24593b] border-2 border-[#1d211f] text-[#fbf7ec] font-black text-xs tracking-wide shadow flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> FIST-BUMP {sp.name.toUpperCase()} TO TEAM UP
        </button>
      </div>
    </div>
  );
};
