import { BOSS_TRAINERS, STORY_AND_LEGENDARY_ENCOUNTERS, UNIQUE_NPCS } from '../../src/data/entities';
import { PRIMAL_STAGES } from '../../src/engine/primalAiDirector';

export type VoicePreloadTier = 'boot' | 'zone' | 'battle' | 'on_demand';

export interface VoiceScriptEntry {
  id: string;
  speaker: string;
  voiceProfileId: string;
  phononVoice: string;
  text: string;
  zoneIds: string[];
  preloadTier: VoicePreloadTier;
  isRadioFx?: boolean;
}

/**
 * Distinct Apache-2.0 Phonon named character voice mapping (verified installed in Ollama!).
 */
export const PROFILE_TO_PHONON_VOICE: Record<string, string> = {
  primal_ai_overmind: 'Old Mortlake',
  primal_ai: 'Old Mortlake',
  prof_lupin_warm: 'Master Aldric',
  rival_vex_sharp: 'Toby',
  director_kael_cold: 'Sir Bramwell',
  nurse_joy_gentle: 'Pippa',
  mart_clerk_upbeat: 'Zoey',
  arena_crag_deep: 'Grub the Ogre',
  arena_tide_bright: 'Harper',
  arena_volt_hype: 'Miles',
  arena_flora_calm: 'Juniper',
  arena_toxin_raspy: 'Edwin',
  arena_mind_ethereal: 'The Snow Queen',
  arena_ember_booming: 'Captain Silas Blackwater',
  arena_apex_regal: 'Vyrmathrax the Ancient',
  elite_warden_1: 'Freya',
  elite_warden_2: 'Hugh',
  elite_warden_3: 'Morwenna of the Deep',
  elite_warden_4: 'Preston',
  citizen_m_casual: 'Easton',
  citizen_f_casual: 'Delia',
  citizen_m_elder: 'Alfie',
  citizen_f_elder: 'Bryony',
  scientist_nerd: 'Imogen',
  grunt_sneer: 'Trevor',
};

function sanitizeLine(raw: string): string {
  return raw
    .replace(/[«»""]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 260);
}

export function buildVoiceScriptCatalog(): VoiceScriptEntry[] {
  const entries: VoiceScriptEntry[] = [];
  const seenIds = new Set<string>();

  const push = (e: VoiceScriptEntry) => {
    if (seenIds.has(e.id)) return;
    seenIds.add(e.id);
    const text = sanitizeLine(e.text);
    if (!text) return;
    entries.push({ ...e, text });
  };

  // 1. System AI Broadcast Stages 1..8 (first broadcast per stage)
  for (const stage of PRIMAL_STAGES) {
    push({
      id: `system_stage_${stage.stage}`,
      speaker: 'System AI',
      voiceProfileId: 'primal_ai_overmind',
      phononVoice: stage.stage >= 6 ? 'Azgorath' : 'Old Mortlake',
      text: stage.zoneBroadcasts[0],
      zoneIds: stage.stage === 1 ? ['pacifica_cove'] : [],
      preloadTier: stage.stage === 1 ? 'boot' : 'on_demand',
      isRadioFx: true,
    });
  }

  // 2. Generic Nurse & Bodega greetings (boot-preloaded for instant FurryCare & Mart feel)
  push({
    id: 'service_nurse_greeting',
    speaker: 'Nurse Joy-Clone',
    voiceProfileId: 'nurse_joy_gentle',
    phononVoice: 'Pippa',
    text: 'Welcome to FurryCare! Zero copay, zero balls, just free cold brew and full HP refills!',
    zoneIds: ['pacifica_cove', 'daly_mesa', 'sf_embarcadero'],
    preloadTier: 'boot',
  });
  push({
    id: 'service_clerk_greeting',
    speaker: 'Bodega Clerk',
    voiceProfileId: 'mart_clerk_upbeat',
    phononVoice: 'Zoey',
    text: 'Welcome to the Bodega! Grab Squad Invite Flyers, Treat Boxes, Cold Brew, and Double-Shot Matcha!',
    zoneIds: ['pacifica_cove', 'daly_mesa', 'sf_embarcadero'],
    preloadTier: 'boot',
  });

  // 3. X-Team Recurring Ambush Intros & Defeats
  push({
    id: 'xteam_intro_1',
    speaker: 'The X-Team',
    voiceProfileId: 'rival_vex_sharp',
    phononVoice: 'Spencer',
    text: 'Prepare for disruption! Make it viral! Hand over that rare Furry Pal before we slap a monthly subscription on them!',
    zoneIds: [],
    preloadTier: 'battle',
  });
  push({
    id: 'xteam_defeat_1',
    speaker: 'The X-Team',
    voiceProfileId: 'rival_vex_sharp',
    phononVoice: 'Spencer',
    text: 'Our Series-A pitch deck, ruined! X-Team is pivoting away at the speed of light!',
    zoneIds: [],
    preloadTier: 'battle',
  });

  // 4. All 15 Bosses (Gym Leaders 1-8, Gauntlet Wardens 1-5, Dojo Master, Kael Vault) -> intro + defeat
  for (const b of BOSS_TRAINERS) {
    const pVoice =
      b.id === 'boss_gauntlet_5'
        ? 'Toby'
        : PROFILE_TO_PHONON_VOICE[b.voiceProfileId] ?? 'Easton';
    push({
      id: `${b.id}_intro`,
      speaker: b.name,
      voiceProfileId: b.voiceProfileId,
      phononVoice: pVoice,
      text: b.introLine,
      zoneIds: [b.zoneId],
      preloadTier: b.badgeIndex === 1 ? 'zone' : 'battle',
    });
    push({
      id: `${b.id}_defeat`,
      speaker: b.name,
      voiceProfileId: b.voiceProfileId,
      phononVoice: pVoice,
      text: b.defeatLine,
      zoneIds: [b.zoneId],
      preloadTier: 'battle',
    });
  }

  // 5. All Story Rivals, Kael Prism & 4 Legendaries -> intro + defeat
  for (const s of STORY_AND_LEGENDARY_ENCOUNTERS) {
    const isLegend = s.tier === 'LEGENDARY';
    const pVoice = isLegend
      ? 'Azgorath'
      : PROFILE_TO_PHONON_VOICE[s.voiceProfileId] ?? 'Toby';
    push({
      id: `${s.id}_intro`,
      speaker: s.name,
      voiceProfileId: s.voiceProfileId,
      phononVoice: pVoice,
      text: s.introLine,
      zoneIds: [s.zoneId],
      preloadTier: s.id === 'story_rival_1' ? 'boot' : 'zone',
      isRadioFx: isLegend,
    });
    push({
      id: `${s.id}_defeat`,
      speaker: s.name,
      voiceProfileId: s.voiceProfileId,
      phononVoice: pVoice,
      text: s.defeatLine,
      zoneIds: [s.zoneId],
      preloadTier: 'battle',
      isRadioFx: isLegend,
    });
  }

  // 6. All Unique NPCs (Prof. Lupin, Mom, HM/Key Item NPCs, System AI Kiosks, 6 Traders)
  const traderVoices = ['Micah', 'Lottie', 'Teddy', 'Maeve', 'Hadley', 'Everly'];
  let traderIdx = 0;
  for (const n of UNIQUE_NPCS) {
    const pVoice =
      n.role === 'TRADE_NPC'
        ? traderVoices[traderIdx++ % traderVoices.length]
        : n.role === 'PRIMAL_TERMINAL'
        ? 'Old Mortlake'
        : PROFILE_TO_PHONON_VOICE[n.voiceProfileId] ?? 'Easton';
    const isBoot = n.id === 'npc_prof_lupin' || n.id === 'npc_mom_caretaker' || n.id === 'npc_primal_kiosk_1';
    push({
      id: `${n.id}_greet`,
      speaker: n.name,
      voiceProfileId: n.voiceProfileId,
      phononVoice: pVoice,
      text: n.greeting,
      zoneIds: [n.zoneId],
      preloadTier: isBoot ? 'boot' : 'zone',
      isRadioFx: n.role === 'PRIMAL_TERMINAL',
    });
  }

  return entries;
}
