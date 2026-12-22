import { ZONE_BY_ID } from '../data/sfWorld';
import { SPECIES_BY_ID } from '../data/species';
import type { GameState, SkuEdition } from '../types/core';
import { createInitialGameState } from './worldEngine';

export const SAVE_FORMAT_VERSION = 3;
export const SAVE_MAGIC = 'FURRIES_SFBAY_SAVE';
export const SAVE_SLOT_IDS = ['slot_1', 'slot_2', 'slot_3'] as const;
export type SaveSlotId = (typeof SAVE_SLOT_IDS)[number];

const SLOT_STORAGE_PREFIX = 'furries_sfbay_slot_';
const ACTIVE_SLOT_KEY = 'furries_sfbay_active_slot';
const AUTOSAVE_KEY = 'furries_sfbay_autosave_enabled';
const LEGACY_KEYS = ['furries_sfbay_save_v3', 'furries_sfbay_save_v2'];

export interface SaveSlotMeta {
  slotId: SaveSlotId;
  playerName: string;
  sku: SkuEdition;
  zoneId: string;
  zoneName: string;
  badgesCount: number;
  caughtCount: number;
  credits: number;
  playTimeSec: number;
  partyCount: number;
  leadSpeciesId?: number;
  leadSpeciesName?: string;
  leadLevel?: number;
  savedAt: string;
  version: number;
  checksum: string;
}

export interface SaveFileEnvelope {
  magic: typeof SAVE_MAGIC;
  version: number;
  slotId: SaveSlotId;
  savedAt: string;
  checksum: string;
  state: GameState;
}

export interface ParseSaveResult {
  ok: boolean;
  state?: GameState;
  meta?: SaveSlotMeta;
  warning?: string;
  error?: string;
}

interface TauriInvokeLike {
  invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T>;
}

function getTauriInvoke(): TauriInvokeLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    __TAURI__?: { core?: TauriInvokeLike };
    __TAURI_INTERNALS__?: { invoke?: TauriInvokeLike['invoke'] };
  };
  if (w.__TAURI__?.core?.invoke) return w.__TAURI__.core;
  if (w.__TAURI_INTERNALS__?.invoke) {
    return { invoke: w.__TAURI_INTERNALS__.invoke.bind(w.__TAURI_INTERNALS__) };
  }
  return null;
}

function getLocalStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Deterministic FNV-1a 32-bit hex checksum for save integrity checks */
export function computeSaveChecksum(payload: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function formatPlayTime(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeTrainerId(playerName: string, sku: SkuEdition): string {
  const hash = parseInt(computeSaveChecksum(`${playerName}:${sku}:SFBAY`), 16);
  return String(hash % 100000).padStart(5, '0');
}

export function sanitizeStateForSave(state: GameState): GameState {
  return {
    ...state,
    phase: state.phase === 'title' ? 'playing' : state.phase,
    activeNpcId: null,
  };
}

export function extractSaveMeta(
  slotId: SaveSlotId,
  state: GameState,
  savedAt: string,
  version = SAVE_FORMAT_VERSION,
  checksum = ''
): SaveSlotMeta {
  const lead = state.party?.[0];
  const leadSp = lead ? SPECIES_BY_ID[lead.speciesId] : undefined;
  const zone = ZONE_BY_ID[state.zoneId];
  return {
    slotId,
    playerName: state.playerName || 'Alex',
    sku: state.sku === 'FERAL_CYAN' ? 'FERAL_CYAN' : 'APEX_RED',
    zoneId: zone ? zone.id : 'pacifica_cove',
    zoneName: zone ? zone.name : 'Pacifica Cove',
    badgesCount: Array.isArray(state.badges) ? state.badges.length : 0,
    caughtCount: Array.isArray(state.caughtSpecies) ? state.caughtSpecies.length : 0,
    credits: typeof state.credits === 'number' ? state.credits : 0,
    playTimeSec: typeof state.playTimeSec === 'number' ? state.playTimeSec : 0,
    partyCount: Array.isArray(state.party) ? state.party.length : 0,
    leadSpeciesId: lead?.speciesId,
    leadSpeciesName: lead?.nickname || leadSp?.name,
    leadLevel: lead?.level,
    savedAt,
    version,
    checksum,
  };
}

export function buildSaveEnvelope(state: GameState, slotId: SaveSlotId = 'slot_1'): SaveFileEnvelope {
  const cleanState = sanitizeStateForSave(state);
  const serializedState = JSON.stringify(cleanState);
  const checksum = computeSaveChecksum(serializedState);
  return {
    magic: SAVE_MAGIC,
    version: SAVE_FORMAT_VERSION,
    slotId,
    savedAt: new Date().toISOString(),
    checksum,
    state: cleanState,
  };
}

/** Validates and migrates both wrapped SaveFileEnvelope and legacy raw GameState JSON */
export function parseAndValidateSaveFile(rawJson: string, fallbackSlot: SaveSlotId = 'slot_1'): ParseSaveResult {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: 'Save file is empty.' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Could not parse save file (invalid JSON).' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Save file root must be a JSON object.' };
  }

  const obj = parsed as Partial<SaveFileEnvelope> & Partial<GameState>;
  let rawState: Partial<GameState>;
  let version = 1;
  let savedAt = new Date().toISOString();
  let checksum = '';
  let warning: string | undefined;

  if (obj.magic === SAVE_MAGIC && obj.state && typeof obj.state === 'object') {
    rawState = obj.state;
    version = typeof obj.version === 'number' ? obj.version : SAVE_FORMAT_VERSION;
    savedAt = typeof obj.savedAt === 'string' ? obj.savedAt : savedAt;
    const expected = computeSaveChecksum(JSON.stringify(obj.state));
    checksum = typeof obj.checksum === 'string' ? obj.checksum : expected;
    if (obj.checksum && obj.checksum !== expected) {
      warning = 'Save checksum differed (file may have been edited externally). Loaded safely.';
    }
  } else {
    rawState = obj;
    version = 2;
    warning = 'Imported legacy save format and migrated it to the latest version.';
  }

  if (typeof rawState.zoneId !== 'string' || !Array.isArray(rawState.party)) {
    return { ok: false, error: 'Missing required save fields (zoneId or party).' };
  }

  const sku: SkuEdition = rawState.sku === 'FERAL_CYAN' ? 'FERAL_CYAN' : 'APEX_RED';
  const base = createInitialGameState({
    playerName: typeof rawState.playerName === 'string' ? rawState.playerName : 'Alex',
    sku,
    awaitingStarterChoice: rawState.party.length === 0,
  });

  const validZoneId = ZONE_BY_ID[rawState.zoneId] ? rawState.zoneId : 'pacifica_cove';
  const merged: GameState = {
    ...base,
    ...rawState,
    sku,
    zoneId: validZoneId,
    phase: rawState.phase === 'champion' ? 'champion' : 'playing',
    visitedZones:
      Array.isArray(rawState.visitedZones) && rawState.visitedZones.length > 0
        ? Array.from(new Set(rawState.visitedZones.filter((z) => Boolean(ZONE_BY_ID[z]))))
        : [validZoneId],
    badges: Array.isArray(rawState.badges) ? rawState.badges : [],
    unlockedHms: Array.isArray(rawState.unlockedHms) ? rawState.unlockedHms : [],
    bag: Array.isArray(rawState.bag) ? rawState.bag : base.bag,
    pcItems: Array.isArray(rawState.pcItems) ? rawState.pcItems : base.pcItems,
    pcBoxes:
      Array.isArray(rawState.pcBoxes) && rawState.pcBoxes.length === base.pcBoxes.length
        ? rawState.pcBoxes
        : base.pcBoxes,
    activeQuests: Array.isArray(rawState.activeQuests) ? rawState.activeQuests : [],
    availableQuests:
      Array.isArray(rawState.availableQuests) && rawState.availableQuests.length > 0
        ? rawState.availableQuests
        : base.availableQuests,
    completedQuestCount:
      typeof rawState.completedQuestCount === 'number' ? rawState.completedQuestCount : 0,
    playTimeSec: typeof rawState.playTimeSec === 'number' ? rawState.playTimeSec : 0,
    seenSpecies: Array.isArray(rawState.seenSpecies) ? rawState.seenSpecies : base.seenSpecies,
    caughtSpecies: Array.isArray(rawState.caughtSpecies) ? rawState.caughtSpecies : base.caughtSpecies,
    defeatedTrainers: Array.isArray(rawState.defeatedTrainers) ? rawState.defeatedTrainers : [],
    cutVines: Array.isArray(rawState.cutVines) ? rawState.cutVines : [],
    pushedBoulders: rawState.pushedBoulders && typeof rawState.pushedBoulders === 'object' ? rawState.pushedBoulders : {},
    switchStates: rawState.switchStates && typeof rawState.switchStates === 'object' ? rawState.switchStates : {},
    storyFlags: Array.isArray(rawState.storyFlags) ? rawState.storyFlags : base.storyFlags,
    palCamp:
      rawState.palCamp && Array.isArray(rawState.palCamp.workers) && Array.isArray(rawState.palCamp.readyLoot)
        ? rawState.palCamp
        : base.palCamp,
    activeNpcId: null,
  };

  if (!checksum) {
    checksum = computeSaveChecksum(JSON.stringify(merged));
  }
  const slotId: SaveSlotId =
    obj.slotId && (SAVE_SLOT_IDS as readonly string[]).includes(obj.slotId)
      ? obj.slotId
      : fallbackSlot;

  return {
    ok: true,
    state: merged,
    meta: extractSaveMeta(slotId, merged, savedAt, version, checksum),
    warning,
  };
}

export function getActiveSlotId(): SaveSlotId {
  const ls = getLocalStorage();
  const stored = ls?.getItem(ACTIVE_SLOT_KEY);
  if (stored && (SAVE_SLOT_IDS as readonly string[]).includes(stored)) {
    return stored as SaveSlotId;
  }
  return 'slot_1';
}

export function setActiveSlotId(slotId: SaveSlotId): void {
  getLocalStorage()?.setItem(ACTIVE_SLOT_KEY, slotId);
}

export function getAutoSaveEnabled(): boolean {
  const ls = getLocalStorage();
  const raw = ls?.getItem(AUTOSAVE_KEY);
  if (raw === '0' || raw === 'false') return false;
  return true;
}

export function setAutoSaveEnabled(enabled: boolean): void {
  getLocalStorage()?.setItem(AUTOSAVE_KEY, enabled ? '1' : '0');
}

/** Migrates any older single-slot save into slot_1 once if slot_1 is empty */
export function migrateLegacySaveIfNeeded(): void {
  const ls = getLocalStorage();
  if (!ls) return;
  if (ls.getItem(`${SLOT_STORAGE_PREFIX}slot_1`)) return;
  for (const key of LEGACY_KEYS) {
    const raw = ls.getItem(key);
    if (!raw) continue;
    const parsed = parseAndValidateSaveFile(raw, 'slot_1');
    if (parsed.ok && parsed.state) {
      const env = buildSaveEnvelope(parsed.state, 'slot_1');
      ls.setItem(`${SLOT_STORAGE_PREFIX}slot_1`, JSON.stringify(env));
      return;
    }
  }
}

export function saveToSlot(slotId: SaveSlotId, state: GameState): {
  ok: boolean;
  meta?: SaveSlotMeta;
  error?: string;
} {
  try {
    const env = buildSaveEnvelope(state, slotId);
    const json = JSON.stringify(env);
    const ls = getLocalStorage();
    if (ls) {
      ls.setItem(`${SLOT_STORAGE_PREFIX}${slotId}`, json);
      ls.setItem(ACTIVE_SLOT_KEY, slotId);
    }
    const tauri = getTauriInvoke();
    if (tauri) {
      void tauri.invoke('save_game_slot', { slotId, stateJson: json }).catch(() => {});
    }
    return {
      ok: true,
      meta: extractSaveMeta(slotId, env.state, env.savedAt, env.version, env.checksum),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Failed to write save slot.',
    };
  }
}

export function loadFromSlot(slotId: SaveSlotId): ParseSaveResult {
  migrateLegacySaveIfNeeded();
  const ls = getLocalStorage();
  const raw = ls?.getItem(`${SLOT_STORAGE_PREFIX}${slotId}`);
  if (!raw) {
    return { ok: false, error: `No save data found in ${slotId.replace('_', ' ').toUpperCase()}.` };
  }
  return parseAndValidateSaveFile(raw, slotId);
}

/** Hydrates slots from Tauri SQLite/JSON backend on native desktop & mobile launches */
export async function syncSaveSlotsFromTauri(): Promise<SaveSlotMeta[]> {
  const tauri = getTauriInvoke();
  if (tauri) {
    const ls = getLocalStorage();
    for (const slotId of SAVE_SLOT_IDS) {
      try {
        const raw = await tauri.invoke<string | null>('load_game_slot', { slotId });
        if (raw && ls && !ls.getItem(`${SLOT_STORAGE_PREFIX}${slotId}`)) {
          ls.setItem(`${SLOT_STORAGE_PREFIX}${slotId}`, raw);
        }
      } catch {
        // ignore native read error
      }
    }
  }
  return listSaveSlots().filter((m): m is SaveSlotMeta => m !== null);
}

export function listSaveSlots(): Array<SaveSlotMeta | null> {
  migrateLegacySaveIfNeeded();
  return SAVE_SLOT_IDS.map((slotId) => {
    const res = loadFromSlot(slotId);
    return res.ok && res.meta ? res.meta : null;
  });
}

export function getMostRecentSaveMeta(): SaveSlotMeta | null {
  const all = listSaveSlots().filter((m): m is SaveSlotMeta => m !== null);
  if (all.length === 0) return null;
  all.sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
  return all[0];
}

export function deleteSaveSlot(slotId: SaveSlotId): void {
  getLocalStorage()?.removeItem(`${SLOT_STORAGE_PREFIX}${slotId}`);
  const tauri = getTauriInvoke();
  if (tauri) {
    void tauri.invoke('delete_game_slot', { slotId }).catch(() => {});
  }
}

export function exportSaveToJsonString(state: GameState, slotId: SaveSlotId = getActiveSlotId()): string {
  return JSON.stringify(buildSaveEnvelope(state, slotId), null, 2);
}

export function triggerSaveFileDownload(state: GameState, slotId: SaveSlotId = getActiveSlotId()): {
  ok: boolean;
  filename: string;
} {
  const safeName = (state.playerName || 'trainer').toLowerCase().replace(/[^a-z0-9_-]+/g, '-') || 'trainer';
  const filename = `furries-${safeName}-${slotId}.furries.json`;
  try {
    const json = exportSaveToJsonString(state, slotId);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return { ok: true, filename };
  } catch {
    return { ok: false, filename };
  }
}
