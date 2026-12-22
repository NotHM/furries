import type { GameState, HmAbility } from '../types/core';

export interface StoryActDef {
  act: 1 | 2 | 3 | 4 | 5;
  title: string;
  summary: string;
  targetBadges: number;
}

export interface StoryObjective {
  act: 1 | 2 | 3 | 4 | 5;
  actTitle: string;
  title: string;
  hint: string;
  targetZoneId: string;
  targetZoneName: string;
  progressPct: number;
}

export const STORY_FLAGS = {
  STARTER_CHOSEN: 'STARTER_CHOSEN',
  RIVAL_1_DONE: 'RIVAL_1_DONE',
  SPIRIT_LENS_OBTAINED: 'SPIRIT_LENS_OBTAINED',
  PRISM_LIBERATED: 'PRISM_LIBERATED',
  TWIN_PEAKS_CLEARED: 'TWIN_PEAKS_CLEARED',
  CHAMPION_CROWNED: 'CHAMPION_CROWNED',
} as const;

/**
 * Single authoritative HM unlock schedule (zero contradictions with NPC dialogue!).
 */
export const CANONICAL_HM_SCHEDULE: Record<number, { hm: HmAbility; code: string; name: string }> = {
  1: { hm: 'FLARE', code: 'HM05', name: 'Flare (Light Caves)' },
  2: { hm: 'SHRED', code: 'HM01', name: 'Shred (Cut Vines)' },
  3: { hm: 'GLIDE', code: 'HM02', name: 'Glide (Fast Travel)' },
  4: { hm: 'HEAVE', code: 'HM04', name: 'Heave (Push Boulders)' },
  5: { hm: 'SKIM', code: 'HM03', name: 'Skim (Surf Bay Waters)' },
};

export const STORY_ACTS: StoryActDef[] = [
  {
    act: 1,
    title: 'ACT I: DAY 1 TERRAFORM',
    summary: 'Wake up in Pacifica Cove, adopt your Starter Pal at Prof. Lupin’s Bio-Lab, spar Rival Vex, and earn the Shale Badge.',
    targetBadges: 1,
  },
  {
    act: 2,
    title: 'ACT II: THE BAY CROSSING',
    summary: 'March north past Ocean Beach to SF Embarcadero, earn the Riptide Badge, and clear X-Team interns off the Terra-Ark.',
    targetBadges: 2,
  },
  {
    act: 3,
    title: 'ACT III: X-TEAM DISRUPTION',
    summary: 'Cross the Bay Bridge through Oakland and Berkeley, calm Coit Spire, and seize the Spirit Lens inside Chinatown Under-Vault.',
    targetBadges: 4,
  },
  {
    act: 4,
    title: 'ACT IV: THE CORPORATE HEIST',
    summary: 'Storm Salesforce Prism Tower, liberate the CEO from Director Kael, surf to Alcatraz, and crush Twin Peaks Bastion.',
    targetBadges: 8,
  },
  {
    act: 5,
    title: 'ACT V: MT. TAM FINALE',
    summary: 'Beat Vex on the Dipsea Steps and conquer the 5-Boss Mt. Tamalpais Apex Gauntlet with zero retreats.',
    targetBadges: 8,
  },
];

export function hasSpiritLens(state: GameState): boolean {
  return (
    state.storyFlags.includes(STORY_FLAGS.SPIRIT_LENS_OBTAINED) ||
    state.defeatedTrainers.includes('boss_kael_1')
  );
}

export function isPrismLiberated(state: GameState): boolean {
  return (
    state.storyFlags.includes(STORY_FLAGS.PRISM_LIBERATED) ||
    state.defeatedTrainers.includes('story_kael_2')
  );
}

export function getCurrentStoryObjective(state: GameState): StoryObjective {
  const badges = state.badges.length;
  const defeated = new Set(state.defeatedTrainers);
  const starterDone = Boolean(state.starterChosen) && state.party.length > 0;

  if (!starterDone) {
    return {
      act: 1,
      actTitle: 'ACT I: DAY 1 TERRAFORM',
      title: 'Meet Your Starter Pal',
      hint: 'Inside Prof. Lupin’s Bio-Lab, tap Sproutkit, Cinderpup, or Splashfin to team up.',
      targetZoneId: 'pacifica_cove',
      targetZoneName: 'Pacifica Cove',
      progressPct: 4,
    };
  }

  if (!defeated.has('story_rival_1') && badges === 0) {
    return {
      act: 1,
      actTitle: 'ACT I: DAY 1 TERRAFORM',
      title: 'First Spar vs. Rival Vex',
      hint: 'Step outside the Bio-Lab and spar Vex right in Pacifica Cove.',
      targetZoneId: 'pacifica_cove',
      targetZoneName: 'Pacifica Cove',
      progressPct: 9,
    };
  }

  if (!state.badges.includes(1)) {
    return {
      act: 1,
      actTitle: 'ACT I: DAY 1 TERRAFORM',
      title: 'Claim Badge #1 (Shale)',
      hint: 'Head north via Route 1 Skyline Trail to Daly Mesa and beat Leader Brockton for HM05 Flare.',
      targetZoneId: 'daly_mesa',
      targetZoneName: 'Daly Mesa',
      progressPct: 16,
    };
  }

  if (!state.badges.includes(2)) {
    return {
      act: 2,
      actTitle: 'ACT II: THE BAY CROSSING',
      title: 'Claim Badge #2 (Riptide)',
      hint: 'Take Ocean Beach & Presidio Cliffway to SF Embarcadero and defeat Leader Marina for HM01 Shred.',
      targetZoneId: 'sf_embarcadero',
      targetZoneName: 'SF Embarcadero',
      progressPct: 26,
    };
  }

  if (!state.badges.includes(3)) {
    return {
      act: 3,
      actTitle: 'ACT III: X-TEAM DISRUPTION',
      title: 'Claim Badge #3 (Dynamo)',
      hint: 'Cross the Bay Bridge to Oakland Merritt and beat Leader Surge-Wolf for HM02 Glide.',
      targetZoneId: 'oakland_merritt',
      targetZoneName: 'Oakland Merritt',
      progressPct: 36,
    };
  }

  if (!state.badges.includes(4)) {
    return {
      act: 3,
      actTitle: 'ACT III: X-TEAM DISRUPTION',
      title: 'Claim Badge #4 (Sequoia)',
      hint: 'Travel north up Telegraph Ave to Berkeley Canopy and defeat Leader Willow-Fox for HM04 Heave.',
      targetZoneId: 'berkeley_canopy',
      targetZoneName: 'Berkeley Canopy',
      progressPct: 46,
    };
  }

  if (!hasSpiritLens(state)) {
    return {
      act: 3,
      actTitle: 'ACT III: X-TEAM DISRUPTION',
      title: 'Seize the Spirit Lens',
      hint: 'Raid Chinatown Under-Vault Floor 4 and beat Director Kael to unlock Salesforce Prism Tower.',
      targetZoneId: 'chinatown_undervault',
      targetZoneName: 'Chinatown Under-Vault',
      progressPct: 54,
    };
  }

  if (!isPrismLiberated(state)) {
    return {
      act: 4,
      actTitle: 'ACT IV: THE CORPORATE HEIST',
      title: 'Liberate Prism Tower',
      hint: 'Use the Spirit Lens to enter Salesforce Prism Tower, beat Vex (F7) & Kael (F8), then claim the SF Lease!',
      targetZoneId: 'salesforce_prism_tower',
      targetZoneName: 'Salesforce Prism Tower',
      progressPct: 62,
    };
  }

  if (!state.badges.includes(5)) {
    return {
      act: 4,
      actTitle: 'ACT IV: THE CORPORATE HEIST',
      title: 'Claim Badge #5 (Bio-Venom)',
      hint: 'Head south to San Jose Basin and beat Leader Koga-Viper to unlock HM03 Skim surfing.',
      targetZoneId: 'sanjose_basin',
      targetZoneName: 'San Jose Basin',
      progressPct: 70,
    };
  }

  if (!state.badges.includes(6)) {
    return {
      act: 4,
      actTitle: 'ACT IV: THE CORPORATE HEIST',
      title: 'Claim Badge #6 (Psi-Prism)',
      hint: 'Challenge Leader Sabrina-Fen at Palo Alto Citadel.',
      targetZoneId: 'paloalto_citadel',
      targetZoneName: 'Palo Alto Citadel',
      progressPct: 76,
    };
  }

  if (!state.badges.includes(7)) {
    return {
      act: 4,
      actTitle: 'ACT IV: THE CORPORATE HEIST',
      title: 'Claim Badge #7 (Cinder)',
      hint: 'Surf across the Bay with HM03 Skim to Alcatraz Atoll and defeat Leader Blaine-Puma.',
      targetZoneId: 'alcatraz_atoll',
      targetZoneName: 'Alcatraz Atoll',
      progressPct: 82,
    };
  }

  if (!state.badges.includes(8)) {
    return {
      act: 4,
      actTitle: 'ACT IV: THE CORPORATE HEIST',
      title: 'Claim Badge #8 (Apex)',
      hint: 'Storm Twin Peaks Bastion and overthrow X-Team CEO Director Kael for full Lv.100 respect.',
      targetZoneId: 'sf_twinpeaks',
      targetZoneName: 'Twin Peaks Bastion',
      progressPct: 88,
    };
  }

  if (state.phase !== 'champion' && !state.storyFlags.includes(STORY_FLAGS.CHAMPION_CROWNED)) {
    return {
      act: 5,
      actTitle: 'ACT V: MT. TAM FINALE',
      title: 'Conquer the 5-Boss Gauntlet',
      hint: 'Cross Sausalito & Dipsea Steps (Vex #7), then clear all 5 consecutive bosses at Mt. Tam Apex Spire!',
      targetZoneId: 'mttam_apex_spire',
      targetZoneName: 'Mt. Tam Apex Spire',
      progressPct: 95,
    };
  }

  return {
    act: 5,
    actTitle: 'EPILOGUE: BAY CHAMPION',
    title: 'Explore Zero-Origin Abyss',
    hint: 'You silenced the Overmind! Hunt #150 Terra-Rex in Victory Conduit or complete all 151 Furridex entries.',
    targetZoneId: 'caldecott_victory_conduit',
    targetZoneName: 'Caldecott Victory Conduit',
    progressPct: 100,
  };
}
