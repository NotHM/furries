import React, { useEffect, useState } from 'react';
import { RotateCw, Sparkles, X } from 'lucide-react';
import { audioEngine } from '../audio/voiceAndChipEngine';
import { ITEM_BY_ID } from '../data/items';
import { SPECIES_BY_ID } from '../data/species';
import { TYPE_COLORS } from '../data/typesMatrix';
import { calcStatsForLevel } from '../engine/creatureFactory';
import type { QwenSvgAngle } from '../engine/qwenSvgRuntime';
import type { GameState } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface EvolutionModalProps {
  state: GameState;
  wireframe?: boolean;
  onConfirmEvolve: () => { evolved: boolean; fromName: string; toName: string; learnedMoveName?: string };
  onCancelEvolve: () => void;
}

const ANGLES: QwenSvgAngle[] = ['front', 'left', 'back', 'right'];

export const EvolutionModal: React.FC<EvolutionModalProps> = ({
  state,
  wireframe = false,
  onConfirmEvolve,
  onCancelEvolve,
}) => {
  const pending = state.pendingEvolution;
  const [stage, setStage] = useState<'MORPHING' | 'REVEALED'>('MORPHING');
  const [angle, setAngle] = useState<QwenSvgAngle>('front');
  const [resultInfo, setResultInfo] = useState<{
    fromName: string;
    toName: string;
    learnedMoveName?: string;
    fromSpeciesId: number;
    toSpeciesId: number;
    level: number;
  } | null>(null);

  useEffect(() => {
    if (pending) {
      setStage('MORPHING');
      setAngle('front');
      audioEngine.playSfx('puzzle');
    }
  }, [pending?.creatureUid, pending?.toSpeciesId]);

  if (!pending && !resultInfo) return null;

  const partyMon = pending ? state.party[pending.partyIndex] : undefined;
  const fromSp = SPECIES_BY_ID[pending?.fromSpeciesId ?? resultInfo?.fromSpeciesId ?? 1];
  const toSp = SPECIES_BY_ID[pending?.toSpeciesId ?? resultInfo?.toSpeciesId ?? 2];
  const lvl = partyMon?.level ?? resultInfo?.level ?? 12;

  const beforeStats = calcStatsForLevel(fromSp.baseStats, lvl);
  const afterStats = calcStatsForLevel(toSp.baseStats, lvl);

  const triggerLabel =
    pending?.trigger === 'CATALYST'
      ? `${ITEM_BY_ID[pending.catalystItemId ?? '']?.name ?? 'Evolution Catalyst'} Surge!`
      : pending?.trigger === 'TRADE'
      ? 'BLE Mesh Link Resonance!'
      : `Level ${lvl} Milestone Reached!`;

  const handleEvolveClick = () => {
    if (!pending) return;
    const snapFrom = pending.fromSpeciesId;
    const snapTo = pending.toSpeciesId;
    const snapLvl = lvl;
    const res = onConfirmEvolve();
    if (res.evolved) {
      setResultInfo({
        fromName: res.fromName,
        toName: res.toName,
        learnedMoveName: res.learnedMoveName,
        fromSpeciesId: snapFrom,
        toSpeciesId: snapTo,
        level: snapLvl,
      });
      setStage('REVEALED');
      audioEngine.playSfx('victory');
      window.setTimeout(() => {
        audioEngine.playSpeciesCry(toSp.crySpec);
      }, 260);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0d0a18]/92 flex items-center justify-center p-3">
      <div className="w-full max-w-[420px] rpg-parchment rounded-2xl p-4 space-y-3 shadow-2xl">
        {/* Banner */}
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#181425] text-amber-300 text-[10px] font-black tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            {stage === 'MORPHING' ? triggerLabel : 'EVOLUTION COMPLETE!'}
          </div>
          {stage === 'MORPHING' && pending?.trigger === 'LEVEL' && (
            <button
              type="button"
              onClick={onCancelEvolve}
              className="p-1 rounded bg-stone-300 hover:bg-stone-400 text-[#181425]"
              aria-label="Cancel evolution"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Dramatic Starburst SVG Transformation Stage */}
        <div className="relative rounded-xl bg-gradient-to-b from-[#1e1b4b] via-[#312e81] to-[#181425] border-2 border-[#181425] p-4 flex flex-col items-center justify-center overflow-hidden min-h-[210px]">
          <div
            className={`absolute w-44 h-44 rounded-full blur-xl pointer-events-none ${
              stage === 'MORPHING' ? 'bg-amber-300/35 animate-ping' : 'bg-emerald-400/25'
            }`}
          />

          {stage === 'MORPHING' ? (
            <div className="relative flex items-center justify-center gap-3">
              <div className="w-28 h-28 flex items-center justify-center animate-pulse">
                <QwenSvgView speciesId={fromSp.id} angle="front" wireframe={wireframe} className="w-full h-full drop-shadow-[0_0_16px_rgba(253,224,71,0.9)]" />
              </div>
              <div className="text-2xl font-black text-amber-300 animate-bounce">▸</div>
              <div className="w-28 h-28 flex items-center justify-center opacity-85">
                <QwenSvgView speciesId={toSp.id} angle="front" wireframe={wireframe} className="w-full h-full brightness-150 drop-shadow-[0_0_18px_rgba(56,189,248,0.9)]" />
              </div>
            </div>
          ) : (
            <div className="relative flex flex-col items-center">
              <div className="w-40 h-40 relative">
                <QwenSvgView
                  speciesId={toSp.id}
                  angle={angle}
                  wireframe={wireframe}
                  playCryOnClick
                  className="w-full h-full drop-shadow-[0_6px_14px_rgba(253,224,71,0.55)]"
                />
                <button
                  type="button"
                  onClick={() => setAngle((a) => ANGLES[(ANGLES.indexOf(a) + 1) % ANGLES.length])}
                  className="absolute bottom-1 right-1 p-1.5 rounded-full bg-[#181425]/85 text-amber-300 border border-amber-300/50"
                  aria-label="Rotate evolved Furry"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          <div className="mt-2 flex gap-1.5 z-10">
            {(stage === 'MORPHING' ? fromSp.types : toSp.types).map((t) => (
              <span key={t} className={`text-[9px] px-2 py-0.5 rounded font-black ${TYPE_COLORS[t].bg} ${TYPE_COLORS[t].text}`}>
                {t}
              </span>
            ))}
            <span className="text-[9px] px-2 py-0.5 rounded font-black bg-[#181425] text-amber-200 border border-amber-300/40">
              {toSp.furryType.replace('_', ' ')} • {toSp.bodyForm}
            </span>
          </div>
        </div>

        {/* Narrative & Stat Delta Card */}
        {stage === 'MORPHING' ? (
          <div className="space-y-2.5">
            <div className="text-center">
              <h2 className="text-base font-black text-[#181425]">
                What?! {partyMon?.nickname || fromSp.name} is evolving!
              </h2>
              <p className="text-xs font-bold text-stone-700 mt-0.5">
                {fromSp.name} is transforming into <span className="text-emerald-800 font-black">{toSp.name}</span> ({toSp.title})!
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleEvolveClick}
                className="py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425] font-black text-xs shadow flex items-center justify-center gap-1"
              >
                <Sparkles className="w-4 h-4" /> EVOLVE NOW!
              </button>
              <button
                type="button"
                onClick={onCancelEvolve}
                className="py-2.5 rounded-xl bg-[#ede4c8] hover:bg-[#e3d7b3] border-2 border-stone-500 text-stone-800 font-black text-xs"
              >
                KEEP AS {fromSp.name.toUpperCase()}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="text-center">
              <h2 className="text-base font-black text-[#181425]">
                🎉 {resultInfo?.fromName} evolved into {toSp.name}!
              </h2>
              <p className="text-[11px] font-bold text-stone-700 mt-0.5">{toSp.lore}</p>
              {resultInfo?.learnedMoveName && (
                <div className="mt-1 inline-block px-2 py-0.5 rounded bg-emerald-700 text-white text-[10px] font-black">
                  Learned Move: {resultInfo.learnedMoveName}!
                </div>
              )}
            </div>

            {/* Stat Upgrade Grid */}
            <div className="grid grid-cols-3 gap-1.5 text-[10px] font-black">
              {(
                [
                  ['HP', beforeStats.hp, afterStats.hp],
                  ['ATK', beforeStats.atk, afterStats.atk],
                  ['DEF', beforeStats.def, afterStats.def],
                  ['SP.A', beforeStats.spAtk, afterStats.spAtk],
                  ['SP.D', beforeStats.spDef, afterStats.spDef],
                  ['SPD', beforeStats.spd, afterStats.spd],
                ] as const
              ).map(([label, oldVal, newVal]) => {
                const diff = newVal - oldVal;
                return (
                  <div key={label} className="px-2 py-1 rounded bg-[#ede4c8] border border-stone-400 flex justify-between">
                    <span className="text-stone-700">{label}</span>
                    <span className="text-[#181425]">
                      {newVal}{' '}
                      <span className={diff >= 0 ? 'text-emerald-700' : 'text-rose-700'}>
                        ({diff >= 0 ? `+${diff}` : diff})
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setResultInfo(null)}
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425] font-black text-xs shadow"
            >
              AWESOME! CONTINUE ▸
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
