import type { ElementalType } from '../types/core';

export const ELEMENTAL_TYPES: ElementalType[] = [
  'Primal',
  'Ember',
  'Tide',
  'Flora',
  'Volt',
  'Frost',
  'Brawn',
  'Toxin',
  'Terra',
  'Gale',
  'Mind',
  'Swarm',
  'Crag',
  'Shade',
  'Apex',
];

export const TYPE_COLORS: Record<ElementalType, { bg: string; text: string; hex: string }> = {
  Primal: { bg: 'bg-stone-500', text: 'text-stone-950', hex: '#a8a29e' },
  Ember: { bg: 'bg-orange-500', text: 'text-white', hex: '#f97316' },
  Tide: { bg: 'bg-sky-500', text: 'text-white', hex: '#0ea5e9' },
  Flora: { bg: 'bg-emerald-500', text: 'text-emerald-950', hex: '#10b981' },
  Volt: { bg: 'bg-amber-400', text: 'text-slate-950', hex: '#facc15' },
  Frost: { bg: 'bg-cyan-300', text: 'text-slate-950', hex: '#67e8f9' },
  Brawn: { bg: 'bg-red-700', text: 'text-white', hex: '#b91c1c' },
  Toxin: { bg: 'bg-purple-600', text: 'text-white', hex: '#9333ea' },
  Terra: { bg: 'bg-yellow-700', text: 'text-white', hex: '#a16207' },
  Gale: { bg: 'bg-indigo-300', text: 'text-slate-950', hex: '#a5b4fc' },
  Mind: { bg: 'bg-pink-500', text: 'text-white', hex: '#ec4899' },
  Swarm: { bg: 'bg-lime-500', text: 'text-slate-950', hex: '#84cc16' },
  Crag: { bg: 'bg-amber-800', text: 'text-white', hex: '#92400e' },
  Shade: { bg: 'bg-violet-900', text: 'text-violet-100', hex: '#4c1d95' },
  Apex: { bg: 'bg-fuchsia-600', text: 'text-white', hex: '#c026d3' },
};

// Classic 15-type rock-paper-scissors effectiveness chart (0, 0.5, 1, 2)
const CHART: Record<ElementalType, Partial<Record<ElementalType, number>>> = {
  Primal: { Crag: 0.5, Shade: 0 },
  Ember: {
    Ember: 0.5,
    Tide: 0.5,
    Flora: 2,
    Frost: 2,
    Swarm: 2,
    Crag: 0.5,
    Apex: 0.5,
  },
  Tide: {
    Ember: 2,
    Tide: 0.5,
    Flora: 0.5,
    Terra: 2,
    Crag: 2,
    Apex: 0.5,
  },
  Flora: {
    Ember: 0.5,
    Tide: 2,
    Flora: 0.5,
    Toxin: 0.5,
    Terra: 2,
    Gale: 0.5,
    Swarm: 0.5,
    Crag: 2,
    Apex: 0.5,
  },
  Volt: {
    Tide: 2,
    Flora: 0.5,
    Volt: 0.5,
    Terra: 0,
    Gale: 2,
    Apex: 0.5,
  },
  Frost: {
    Tide: 0.5,
    Flora: 2,
    Frost: 0.5,
    Terra: 2,
    Gale: 2,
    Apex: 2,
  },
  Brawn: {
    Primal: 2,
    Frost: 2,
    Toxin: 0.5,
    Gale: 0.5,
    Mind: 0.5,
    Swarm: 0.5,
    Crag: 2,
    Shade: 0,
  },
  Toxin: {
    Flora: 2,
    Toxin: 0.5,
    Terra: 0.5,
    Swarm: 2,
    Crag: 0.5,
    Shade: 0.5,
  },
  Terra: {
    Ember: 2,
    Flora: 0.5,
    Volt: 2,
    Toxin: 2,
    Gale: 0,
    Swarm: 0.5,
    Crag: 2,
  },
  Gale: {
    Flora: 2,
    Volt: 0.5,
    Brawn: 2,
    Swarm: 2,
    Crag: 0.5,
  },
  Mind: {
    Brawn: 2,
    Toxin: 2,
    Mind: 0.5,
  },
  Swarm: {
    Ember: 0.5,
    Flora: 2,
    Brawn: 0.5,
    Toxin: 2,
    Gale: 0.5,
    Mind: 2,
    Shade: 0.5,
  },
  Crag: {
    Ember: 2,
    Frost: 2,
    Brawn: 0.5,
    Terra: 0.5,
    Gale: 2,
    Swarm: 2,
  },
  Shade: {
    Primal: 0,
    Mind: 2,
    Shade: 2,
  },
  Apex: {
    Apex: 2,
  },
};

export function getSingleTypeMultiplier(
  attackType: ElementalType,
  defenderType: ElementalType
): number {
  return CHART[attackType]?.[defenderType] ?? 1;
}

export function getTypeEffectiveness(
  attackType: ElementalType,
  defenderTypes: readonly ElementalType[]
): number {
  return defenderTypes.reduce(
    (mult, defType) => mult * getSingleTypeMultiplier(attackType, defType),
    1
  );
}
