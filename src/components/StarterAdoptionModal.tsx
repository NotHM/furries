import React, { useState } from 'react';
import { Check, RotateCw, Sparkles, Volume2, X } from 'lucide-react';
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

const STARTER_COLLAR_META: Record<
  1 | 4 | 7,
  { collarItemId: string; collarLabel: string; accentClass: string; personality: string }
> = {
  1: {
    collarItemId: 'primal_net',
    collarLabel: 'Emerald Redwood Collar',
    accentClass: 'border-emerald-600 bg-emerald-50',
    personality: 'Cheeky Muir Woods fox-kit that loves naps in redwood sunbeams and dramatic ear twitches.',
  },
  4: {
    collarItemId: 'capture_pod',
    collarLabel: 'Crimson Ember Collar',
    accentClass: 'border-orange-600 bg-orange-50',
    personality: 'High-energy Mission wolf-pup whose flame tail burns extra bright when defending its pack!',
  },
  7: {
    collarItemId: 'great_pod',
    collarLabel: 'Sapphire Tide Collar',
    accentClass: 'border-sky-600 bg-sky-50',
    personality: 'Chill Pacifica sea-otter sporting a polished abalone shell and top-tier Ocean Beach zoomies.',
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
  const meta = STARTER_COLLAR_META[selectedId];
  const evoChain = getEvolutionChain(selectedId);

  const handleSelectStarter = (id: 1 | 4 | 7) => {
    setSelectedId(id);
    setAngle('front');
    audioEngine.playSpeciesCry(SPECIES_BY_ID[id].crySpec);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0d0a18]/90 flex items-center justify-center p-2.5 overflow-y-auto">
      <div className="w-full max-w-[440px] rpg-parchment rounded-2xl p-4 space-y-3 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#181425] text-amber-300 text-[9.5px] font-black tracking-wide">
              <Sparkles className="w-3 h-3" /> PROF. LUPIN’S SF BIO-LAB • ADOPTION CEREMONY
            </div>
            <h2 className="text-lg font-black text-[#181425] mt-1 leading-tight">
              Choose Your First Furry Pal!
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close starter picker"
            className="p-1 rounded bg-stone-300 hover:bg-stone-400 text-[#181425]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Starter Bond Collars Selector Strip */}
        <div className="grid grid-cols-3 gap-2">
          {STARTER_IDS.map((id) => {
            const st = SPECIES_BY_ID[id];
            const cm = STARTER_COLLAR_META[id];
            const active = selectedId === id;
            return (
              <button
                key={id}
                type="button"
                data-starter-choice={id}
                onClick={() => handleSelectStarter(id)}
                className={`p-2 rounded-xl border-2 flex flex-col items-center transition ${
                  active
                    ? `${cm.accentClass} border-[#181425] shadow-md scale-[1.03]`
                    : 'bg-[#ede4c8] border-stone-400 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="relative w-14 h-14 flex items-center justify-center">
                  <QwenSvgView speciesId={id} angle="front" wireframe={wireframe} className="w-full h-full" />
                  <div className="absolute -bottom-1 -right-1 w-6 h-6">
                    <QwenSvgView itemId={cm.collarItemId} className="w-full h-full" />
                  </div>
                </div>
                <div className="text-[11px] font-black text-[#181425] mt-1">{st.name}</div>
                <div className={`text-[8px] px-1.5 py-0.2 rounded font-black mt-0.5 ${TYPE_COLORS[st.types[0]].bg} ${TYPE_COLORS[st.types[0]].text}`}>
                  {st.types[0]}
                </div>
              </button>
            );
          })}
        </div>

        {/* Large Interactive Turntable Spotlight Card */}
        <div className="rounded-xl bg-[#181425] border-2 border-[#181425] p-3 text-amber-100 space-y-2">
          <div className="flex items-center gap-3">
            <div className="relative w-28 h-28 rounded-xl bg-gradient-to-b from-[#2c2547] to-[#141122] border border-amber-300/40 flex items-center justify-center shrink-0">
              <QwenSvgView
                speciesId={sp.id}
                angle={angle}
                wireframe={wireframe}
                playCryOnClick
                className="w-24 h-24 drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]"
              />
              <button
                type="button"
                onClick={() => setAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
                className="absolute bottom-1 right-1 p-1 rounded-full bg-[#181425]/85 text-amber-300 border border-amber-300/40"
                aria-label="Rotate starter view"
              >
                <RotateCw className="w-3 h-3" />
              </button>
            </div>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between gap-1">
                <div className="font-black text-xs text-amber-300 leading-tight">
                  <span className="text-[9px] text-stone-400 mr-1">#{String(sp.id).padStart(3, '0')}</span>
                  {sp.name}
                </div>
                <button
                  type="button"
                  onClick={() => audioEngine.playSpeciesCry(sp.crySpec)}
                  className="px-1.5 py-0.5 rounded bg-amber-400 text-[#181425] font-black text-[9px] flex items-center gap-0.5 shrink-0"
                >
                  <Volume2 className="w-3 h-3" /> CRY
                </button>
              </div>
              <div className="text-[10px] font-bold text-sky-300">
                {sp.title} • {meta.collarLabel}
              </div>
              <p className="text-[10px] text-stone-300 leading-snug">{meta.personality}</p>
              <div className="grid grid-cols-3 gap-1 pt-0.5 text-[9px] font-bold text-amber-200">
                <span>HP {sp.baseStats.hp}</span>
                <span>ATK {sp.baseStats.atk}</span>
                <span>SPD {sp.baseStats.spd}</span>
              </div>
            </div>
          </div>

          {/* 3-Stage Evolution Line Preview! */}
          <div className="pt-1.5 border-t border-white/10">
            <div className="text-[9px] font-black text-stone-400 uppercase mb-1">
              Full Evolution Line:
            </div>
            <div className="flex items-center justify-between gap-1">
              {evoChain.map((step, i) => {
                const st = SPECIES_BY_ID[step.speciesId];
                return (
                  <React.Fragment key={step.speciesId}>
                    {i > 0 && (
                      <div className="text-center shrink-0">
                        <div className="text-[8px] font-black text-amber-300">{step.requirement}</div>
                        <div className="text-[10px] text-stone-400 leading-none">▸</div>
                      </div>
                    )}
                    <div className="flex flex-col items-center bg-[#252038] rounded-lg px-2 py-1 flex-1 min-w-0">
                      <QwenSvgView speciesId={step.speciesId} angle="front" className="w-10 h-10" />
                      <div className="text-[8.5px] font-black text-amber-100 truncate">{st.name}</div>
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          </div>
        </div>

        {/* Optional Nickname */}
        <div className="flex items-center gap-2">
          <label className="text-[11px] font-black text-[#181425] shrink-0">Nickname (opt):</label>
          <input
            type="text"
            maxLength={14}
            placeholder={sp.name}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="flex-1 bg-white border-2 border-[#181425] rounded-lg px-2.5 py-1 text-xs font-bold text-[#181425]"
          />
        </div>

        {/* Confirm Adoption CTA */}
        <button
          type="button"
          data-confirm-starter="true"
          onClick={() => onAdopt(selectedId, nickname)}
          className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425] font-black text-xs tracking-wide shadow flex items-center justify-center gap-1.5"
        >
          <Check className="w-4 h-4" /> CLASP {sp.name.toUpperCase()}’S BOND COLLAR!
        </button>
      </div>
    </div>
  );
};
