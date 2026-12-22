import { localLlm, type MeshEventShardOutput } from '../ai/transformersLocalAi';
import { SF_ZONES_DB, ZONE_BY_ID } from '../data/sfWorld';
import { SPECIES_BY_ID } from '../data/species';
import type { BleMeshMessage, BleMeshPeer, GameState, SkuEdition } from '../types/core';

/**
 * Working Bluetooth LE Mesh Networking Chat + Optional SF Bay GPS Physical Sync
 * + Decentralized Local-AI Network-Generated "Mesh Quests"
 *
 * Transport Layers (all unified behind one managed-flooding mesh API):
 *  1. Native Android BLE GATT + Advertising (`window.FurriesAndroidBridge`)
 *  2. Native iOS CoreBluetooth (`window.webkit.messageHandlers.furriesBle`)
 *  3. Tauri Rust Multicast/Broadcast LAN UDP Mesh (`invoke("mesh_*")`)
 *  4. Browser Cross-Tab / Emulator BroadcastChannel Mesh (`furries_ble_mesh_v1`)
 *     — so even opening two browser tabs/windows lets you live-test multi-hop mesh chat
 *       AND co-generate real multi-device Local-AI Mesh Quests!
 */

export interface PhysicalLocationState {
  mode: 'GAMEPAD_FREE_ROAM' | 'PHYSICAL_GPS_SYNC';
  gpsStatus: 'IDLE' | 'TRACKING' | 'DENIED' | 'UNSUPPORTED' | 'DEMO_SF_LOCK';
  lat?: number;
  lon?: number;
  mappedZoneId?: string;
  mappedZoneName?: string;
  distanceNote?: string;
}

export interface MeshQuestState {
  id: string;
  consensusHash: string;
  zoneId: string;
  zoneName: string;
  title: string;
  primalAnnouncement: string;
  specialRule: string;
  bossSpeciesId: number;
  bossSpeciesName: string;
  bossLevel: number;
  exclusiveRewardId: string;
  exclusiveRewardName: string;
  exclusiveRewardTier: 'MYTHIC_MESH' | 'PRIMAL_APEX';
  participatingPeers: Array<{ peerId: string; callsign: string; role: string; engineUsed: string }>;
  shards: MeshEventShardOutput[];
  createdAtMs: number;
  claimed: boolean;
}

export type ConvergenceEventState = MeshQuestState;

// Authentic real-world GPS coordinates for the 11 SF Bay Area Hub Settlements & key landmarks
const SF_ZONE_GPS_ANCHORS: Array<{ zoneId: string; lat: number; lon: number }> = [
  { zoneId: 'pacifica_cove', lat: 37.6138, lon: -122.4869 },
  { zoneId: 'daly_mesa', lat: 37.6879, lon: -122.4702 },
  { zoneId: 'sf_twinpeaks', lat: 37.7544, lon: -122.4477 },
  { zoneId: 'sf_embarcadero', lat: 37.7955, lon: -122.3937 },
  { zoneId: 'alcatraz_atoll', lat: 37.8270, lon: -122.4230 },
  { zoneId: 'sausalito_dockside', lat: 37.8591, lon: -122.4853 },
  { zoneId: 'mttam_apex_spire', lat: 37.9235, lon: -122.5965 },
  { zoneId: 'oakland_merritt', lat: 37.8044, lon: -122.2712 },
  { zoneId: 'berkeley_canopy', lat: 37.8715, lon: -122.2730 },
  { zoneId: 'paloalto_citadel', lat: 37.4419, lon: -122.1430 },
  { zoneId: 'sanjose_basin', lat: 37.3382, lon: -121.8863 },
  { zoneId: 'muir_sporewood', lat: 37.8970, lon: -122.5811 },
  { zoneId: 'sutro_caverns', lat: 37.7804, lon: -122.5136 },
  { zoneId: 'coit_ossuary_spire', lat: 37.8024, lon: -122.4058 },
  { zoneId: 'salesforce_prism_tower', lat: 37.7897, lon: -122.3970 },
  { zoneId: 'hunters_voltaic_reactor', lat: 37.7296, lon: -122.3712 },
];

export function projectGpsToSfBayZone(lat: number, lon: number): {
  zoneId: string;
  zoneName: string;
  approxKm: number;
} {
  let best = SF_ZONE_GPS_ANCHORS[0];
  let bestDist = Infinity;
  for (const anchor of SF_ZONE_GPS_ANCHORS) {
    const dLat = (lat - anchor.lat) * 111.0;
    const dLon = (lon - anchor.lon) * 88.0;
    const km = Math.sqrt(dLat * dLat + dLon * dLon);
    if (km < bestDist) {
      bestDist = km;
      best = anchor;
    }
  }
  const zone = ZONE_BY_ID[best.zoneId] ?? SF_ZONES_DB[0];
  return {
    zoneId: zone.id,
    zoneName: zone.name,
    approxKm: Number(bestDist.toFixed(1)),
  };
}

function simpleHashHex(input: string): string {
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'));
}

export interface MeshUiState {
  nodeId: string;
  meshEnabled: boolean;
  bleHardwareActive: boolean;
  transportLabel: string;
  squadPassphrase: string;
  peers: Array<BleMeshPeer & { physicalSync: boolean; activePlaying: boolean; avgLevel: number }>;
  messages: BleMeshMessage[];
  relayedCount: number;
  location: PhysicalLocationState;
  activeQuest: MeshQuestState | null;
  activeEvent: MeshQuestState | null;
  eventHistoryCount: number;
}

class BleMeshAndProximityService {
  private nodeId = `sf_${Math.random().toString(16).slice(2, 10)}`;
  private meshEnabled = true;
  private bleHardwareActive = false;
  private transportLabel = 'BLE GATT + Broadcast Mesh';
  private squadPassphrase = 'SF-BAY-MESH-DEFAULT';
  private peers = new Map<string, BleMeshPeer & { physicalSync: boolean; activePlaying: boolean; avgLevel: number }>();
  private messages: BleMeshMessage[] = [];
  private seenPacketIds = new Set<string>();
  private relayedCount = 0;
  private bc: BroadcastChannel | null = null;
  private geoWatchId: number | null = null;
  private pollTimer: number | null = null;
  private activeEvent: ConvergenceEventState | null = null;
  private eventHistoryCount = 0;
  private listeners = new Set<(st: MeshUiState) => void>();
  private onZoneSyncCallback: ((zoneId: string) => void) | null = null;

  private location: PhysicalLocationState = {
    mode: 'GAMEPAD_FREE_ROAM',
    gpsStatus: 'IDLE',
  };

  constructor() {
    if (typeof window !== 'undefined') {
      this.initTransports();
    }
  }

  private initTransports() {
    // 1. Cross-window / Emulator real-time mesh transport via BroadcastChannel
    if ('BroadcastChannel' in window) {
      this.bc = new BroadcastChannel('furries_ble_mesh_v1');
      this.bc.onmessage = (ev) => {
        if (!ev.data || typeof ev.data !== 'object') return;
        const msg = ev.data as { type: string; payload: unknown };
        if (msg.type === 'PACKET') {
          this.handleIncomingPacket(msg.payload as BleMeshMessage & { physicalSync?: boolean; activePlaying?: boolean; sku?: SkuEdition; avgLevel?: number; kind?: string }, 'LAN_MESH_UDP');
        } else if (msg.type === 'EVENT_COMMIT') {
          const evData = msg.payload as ConvergenceEventState;
          if (evData && (!this.activeEvent || this.activeEvent.consensusHash !== evData.consensusHash)) {
            this.activeEvent = evData;
            this.emit();
          }
        }
      };
    }

    // 2. Native Android / iOS BLE Bridge Events
    window.addEventListener('furries:ble-peer', ((e: CustomEvent) => {
      const p = e.detail as BleMeshPeer;
      if (!p?.peerId) return;
      this.bleHardwareActive = true;
      this.transportLabel = 'Native Android/iOS BLE Mesh';
      this.peers.set(p.peerId, {
        ...p,
        hops: p.hops ?? 0,
        lastSeenMs: Date.now(),
        physicalSync: true,
        activePlaying: true,
        avgLevel: 20,
      });
      this.emit();
    }) as EventListener);

    window.addEventListener('furries:ble-packet', ((e: CustomEvent) => {
      const pkt = e.detail;
      if (pkt) this.handleIncomingPacket(pkt, 'BLE_GATT');
    }) as EventListener);
  }

  public setZoneSyncHandler(cb: (zoneId: string) => void) {
    this.onZoneSyncCallback = cb;
  }

  public subscribe(fn: (st: MeshUiState) => void): () => void {
    this.listeners.add(fn);
    fn(this.getState());
    return () => this.listeners.delete(fn);
  }

  private emit() {
    const snap = this.getState();
    this.listeners.forEach((cb) => cb(snap));
  }

  public getState(): MeshUiState {
    const now = Date.now();
    const activePeers = Array.from(this.peers.values()).filter(
      (p) => now - p.lastSeenMs < 180_000
    );
    return {
      nodeId: this.nodeId,
      meshEnabled: this.meshEnabled,
      bleHardwareActive: this.bleHardwareActive,
      transportLabel: this.transportLabel,
      squadPassphrase: this.squadPassphrase,
      peers: activePeers,
      messages: [...this.messages],
      relayedCount: this.relayedCount,
      location: { ...this.location },
      activeQuest: this.activeEvent ? { ...this.activeEvent } : null,
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      eventHistoryCount: this.eventHistoryCount,
    };
  }

  public setSquadPassphrase(pass: string) {
    if (pass.trim()) {
      this.squadPassphrase = pass.trim();
      this.emit();
    }
  }

  public toggleMesh(enabled: boolean, state: GameState) {
    this.meshEnabled = enabled;
    if (enabled) {
      this.startPresenceLoop(state);
    } else if (this.pollTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.emit();
  }

  /**
   * Toggle between Preferred Gamepad/Handheld Free-Roam and Optional Physical SF Bay GPS Sync!
   */
  public setLocationMode(mode: 'GAMEPAD_FREE_ROAM' | 'PHYSICAL_GPS_SYNC', currentZoneId?: string) {
    if (mode === 'GAMEPAD_FREE_ROAM') {
      if (this.geoWatchId !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.clearWatch(this.geoWatchId);
        this.geoWatchId = null;
      }
      this.location = { mode: 'GAMEPAD_FREE_ROAM', gpsStatus: 'IDLE' };
      this.emit();
      return;
    }

    this.location = { mode: 'PHYSICAL_GPS_SYNC', gpsStatus: 'TRACKING' };
    this.emit();

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      this.applyDemoSfLocationLock(currentZoneId ?? 'sf_embarcadero');
      return;
    }

    this.geoWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const mapped = projectGpsToSfBayZone(pos.coords.latitude, pos.coords.longitude);
        this.location = {
          mode: 'PHYSICAL_GPS_SYNC',
          gpsStatus: 'TRACKING',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          mappedZoneId: mapped.zoneId,
          mappedZoneName: mapped.zoneName,
          distanceNote: mapped.approxKm > 60 ? `Remote GPS projected to nearest SF hub (${mapped.zoneName})` : `${mapped.approxKm} km from ${mapped.zoneName}`,
        };
        this.onZoneSyncCallback?.(mapped.zoneId);
        this.emit();
      },
      () => {
        // If GPS denied or indoors on desktop/emulator, cleanly anchor to current SF Bay zone in Demo Physical Sync mode
        this.applyDemoSfLocationLock(currentZoneId ?? 'sf_embarcadero');
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 6000 }
    );
  }

  public applyDemoSfLocationLock(zoneId: string) {
    const anchor = SF_ZONE_GPS_ANCHORS.find((a) => a.zoneId === zoneId) ?? SF_ZONE_GPS_ANCHORS[3];
    const zone = ZONE_BY_ID[anchor.zoneId] ?? SF_ZONES_DB[0];
    this.location = {
      mode: 'PHYSICAL_GPS_SYNC',
      gpsStatus: 'DEMO_SF_LOCK',
      lat: anchor.lat,
      lon: anchor.lon,
      mappedZoneId: zone.id,
      mappedZoneName: zone.name,
      distanceNote: `Synced to ${zone.name} (${anchor.lat.toFixed(3)}°N, ${Math.abs(anchor.lon).toFixed(3)}°W)`,
    };
    this.onZoneSyncCallback?.(zone.id);
    this.emit();
  }

  public startPresenceLoop(state: GameState) {
    if (typeof window === 'undefined') return;
    const zone = ZONE_BY_ID[state.zoneId];

    // Activate Native Android BLE GATT Advertising + Scanning if present
    const androidBridge = (window as unknown as {
      FurriesAndroidBridge?: { startBleMesh: (c: string, z: string) => boolean };
    }).FurriesAndroidBridge;
    if (androidBridge) {
      this.bleHardwareActive = androidBridge.startBleMesh(state.playerName, zone?.name ?? 'SF Bay');
      if (this.bleHardwareActive) this.transportLabel = 'Native Android BLE GATT Mesh';
    }

    this.broadcastPresence(state);

    if (this.pollTimer === null) {
      this.pollTimer = window.setInterval(() => {
        if (!this.meshEnabled) return;
        this.syncTauriRustMesh();
      }, 2500);
    }
  }

  public async broadcastPresence(state: GameState) {
    if (!this.meshEnabled) return;
    const zone = ZONE_BY_ID[state.zoneId];
    const avgLevel = Math.round(
      state.party.reduce((s, c) => s + c.level, 0) / Math.max(1, state.party.length)
    );
    const beacon = {
      packetId: `bcn_${this.nodeId}_${Date.now()}`,
      senderId: this.nodeId,
      callsign: state.playerName,
      sfZone: zone?.name ?? 'San Francisco',
      channel: 'PUBLIC_BAY_MESH' as const,
      ttl: 3,
      hops: 0,
      encrypted: false,
      verified: true,
      text: 'BEACON',
      kind: 'BEACON',
      timestampMs: Date.now(),
      physicalSync: this.location.mode === 'PHYSICAL_GPS_SYNC',
      activePlaying: state.phase === 'playing',
      sku: state.sku,
      avgLevel,
    };
    this.bc?.postMessage({ type: 'PACKET', payload: beacon });

    const w = typeof window !== 'undefined' ? (window as unknown as {
      __TAURI__?: { core?: { invoke: <T>(c: string, a?: Record<string, unknown>) => Promise<T> } };
    }) : null;
    if (w?.__TAURI__?.core?.invoke) {
      try {
        const snap = await w.__TAURI__.core.invoke<{ nodeId: string; udpBound: boolean }>('mesh_update_presence', {
          callsign: state.playerName,
          sfZone: zone?.name ?? 'San Francisco',
          physicalSync: this.location.mode === 'PHYSICAL_GPS_SYNC',
          activePlaying: state.phase === 'playing',
          sku: state.sku,
          avgLevel,
          squadPassphrase: this.squadPassphrase,
        });
        if (snap?.nodeId) this.nodeId = snap.nodeId;
        if (snap?.udpBound) this.transportLabel = 'Tauri Rust UDP + BLE Mesh';
      } catch {
        // ignore outside Tauri
      }
    }
  }

  private async syncTauriRustMesh() {
    const w = typeof window !== 'undefined' ? (window as unknown as {
      __TAURI__?: { core?: { invoke: <T>(c: string, a?: Record<string, unknown>) => Promise<T> } };
    }) : null;
    if (!w?.__TAURI__?.core?.invoke) return;
    try {
      const snap = await w.__TAURI__.core.invoke<{
        nodeId: string;
        udpBound: boolean;
        relayedCount: number;
        peers: Array<BleMeshPeer & { physicalSync: boolean; activePlaying: boolean; avgLevel: number }>;
        messages: BleMeshMessage[];
      }>('mesh_get_state');
      if (snap?.nodeId) this.nodeId = snap.nodeId;
      if (snap?.udpBound) this.transportLabel = 'Tauri Rust UDP + BLE Mesh';
      snap?.peers?.forEach((p) => this.peers.set(p.peerId, p));
      snap?.messages?.forEach((m) => {
        if (!this.seenPacketIds.has(m.packetId)) {
          this.seenPacketIds.add(m.packetId);
          this.messages = [...this.messages.slice(-59), m];
        }
      });
      if (typeof snap?.relayedCount === 'number') {
        this.relayedCount = Math.max(this.relayedCount, snap.relayedCount);
      }
      this.emit();
    } catch {
      // ignore
    }
  }

  public async sendMeshMessage(
    state: GameState,
    channel: BleMeshMessage['channel'],
    text: string,
    tradeOffer?: BleMeshMessage['tradeOffer']
  ): Promise<BleMeshMessage> {
    const zone = ZONE_BY_ID[state.zoneId];
    const avgLevel = Math.round(
      state.party.reduce((s, c) => s + c.level, 0) / Math.max(1, state.party.length)
    );
    const pkt: BleMeshMessage & { physicalSync: boolean; activePlaying: boolean; sku: SkuEdition; avgLevel: number; kind: string } = {
      packetId: `pkt_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`,
      senderId: this.nodeId,
      callsign: state.playerName,
      sfZone: zone?.name ?? 'San Francisco',
      channel,
      ttl: 5,
      hops: 0,
      encrypted: channel === 'SQUAD_ENCRYPTED',
      verified: true,
      text: text.trim().slice(0, 260),
      timestampMs: Date.now(),
      tradeOffer,
      physicalSync: this.location.mode === 'PHYSICAL_GPS_SYNC',
      activePlaying: state.phase === 'playing',
      sku: state.sku,
      avgLevel,
      kind: tradeOffer ? 'TRADE_SIGNAL' : 'CHAT',
    };

    this.seenPacketIds.add(pkt.packetId);
    this.messages = [...this.messages.slice(-59), pkt];
    this.emit();

    // 1. Broadcast over cross-window BroadcastChannel
    this.bc?.postMessage({ type: 'PACKET', payload: pkt });

    // 2. Broadcast over Native Android BLE GATT if available
    if (typeof window !== 'undefined') {
      const ab = (window as unknown as { FurriesAndroidBridge?: { broadcastBlePacket: (j: string) => number } }).FurriesAndroidBridge;
      ab?.broadcastBlePacket(JSON.stringify(pkt));
    }

    // 3. Broadcast via Tauri Rust UDP Multicast Mesh + Ed25519 signing
    const w = typeof window !== 'undefined' ? (window as unknown as {
      __TAURI__?: { core?: { invoke: <T>(c: string, a?: Record<string, unknown>) => Promise<T> } };
    }) : null;
    if (w?.__TAURI__?.core?.invoke) {
      try {
        await w.__TAURI__.core.invoke('mesh_send_chat', {
          channel,
          text: pkt.text,
          kind: pkt.kind,
        });
      } catch {
        // ignore
      }
    }

    return pkt;
  }

  private handleIncomingPacket(
    pkt: BleMeshMessage & { physicalSync?: boolean; activePlaying?: boolean; sku?: SkuEdition; avgLevel?: number; kind?: string },
    transport: BleMeshPeer['transport']
  ) {
    if (!pkt || !pkt.packetId || pkt.senderId === this.nodeId) return;

    this.peers.set(pkt.senderId, {
      peerId: pkt.senderId,
      callsign: pkt.callsign,
      sfZone: pkt.sfZone,
      rssi: -54 - pkt.hops * 7,
      hops: pkt.hops,
      transport,
      lastSeenMs: Date.now(),
      physicalSync: Boolean(pkt.physicalSync),
      activePlaying: pkt.activePlaying !== false,
      sku: pkt.sku ?? 'FERAL_CYAN',
      avgLevel: pkt.avgLevel ?? 18,
    });

    if (this.seenPacketIds.has(pkt.packetId)) {
      this.emit();
      return;
    }
    this.seenPacketIds.add(pkt.packetId);

    if (pkt.kind !== 'BEACON') {
      this.messages = [...this.messages.slice(-59), pkt];
    }

    // Managed-Flooding Relay: decrement TTL & increment hop count
    if (pkt.ttl > 1) {
      this.relayedCount += 1;
      const relayed = { ...pkt, ttl: pkt.ttl - 1, hops: pkt.hops + 1 };
      this.bc?.postMessage({ type: 'PACKET', payload: relayed });
    }
    this.emit();
  }

  /**
   * Adds nearby simulated Bay Area BLE mesh trainer peers for testing multi-hop relay,
   * cross-SKU trading, and Decentralized Local-AI Convergence Events on a single device!
   */
  public discoverNearbyDemoMeshPeers(state: GameState) {
    const zone = ZONE_BY_ID[state.zoneId];
    const zoneName = zone?.name ?? 'SF Embarcadero';
    const otherSku: SkuEdition = state.sku === 'APEX_RED' ? 'FERAL_CYAN' : 'APEX_RED';
    const avgLvl = Math.max(8, Math.round(state.party.reduce((s, c) => s + c.level, 0) / Math.max(1, state.party.length)));

    const demoPeers = [
      { peerId: 'ble_sf_maya_01', callsign: 'Maya_Mission', sfZone: zoneName, rssi: -58, hops: 0, transport: 'BLE_GATT' as const, physicalSync: true, activePlaying: true, sku: otherSku, avgLevel: avgLvl + 2, lastSeenMs: Date.now() },
      { peerId: 'ble_oak_kai_02', callsign: 'Kai_LakeMerritt', sfZone: zoneName, rssi: -69, hops: 1, transport: 'BLE_COREBLUETOOTH' as const, physicalSync: true, activePlaying: true, sku: state.sku, avgLevel: avgLvl + 4, lastSeenMs: Date.now() },
    ];
    for (const p of demoPeers) {
      this.peers.set(p.peerId, p);
    }

    const introMsg: BleMeshMessage = {
      packetId: `pkt_peer_hello_${Date.now()}`,
      senderId: demoPeers[0].peerId,
      callsign: demoPeers[0].callsign,
      sfZone: zoneName,
      channel: 'PUBLIC_BAY_MESH',
      ttl: 4,
      hops: 1,
      encrypted: false,
      verified: true,
      text: `BLE Mesh linked near ${zone?.sfLandmark ?? zoneName}! Running ${otherSku} — turn on Physical Sync to co-generate a live Mesh Quest!`,
      timestampMs: Date.now(),
    };
    if (!this.seenPacketIds.has(introMsg.packetId)) {
      this.seenPacketIds.add(introMsg.packetId);
      this.messages = [...this.messages.slice(-59), introMsg];
    }
    this.emit();
  }

  /**
   * Triggers a Decentralized Local-AI Network-Generated "Mesh Quest"!
   * Requires:
   *  1. Local player is actively playing AND opted into Physical GPS Sync (`PHYSICAL_GPS_SYNC`)
   *  2. At least 1 other active, physically synced peer is linked in the BLE Mesh (quorum >= 2)
   *
   * Each node in the sorted quorum runs its local AI (Transformers.js / Ollama) on its assigned shard:
   *  - Node 0 -> LORE_COORDINATOR
   *  - Node 1 -> ENCOUNTER_TACTICIAN
   *  - Node 2+ -> REWARD_FORGE (in-person-only Top-Tier exclusive Mesh Quest rewards!)
   */
  public async runDecentralizedMeshQuest(
    state: GameState
  ): Promise<{ ok: boolean; quest?: MeshQuestState; event?: MeshQuestState; reason?: string }> {
    if (this.location.mode !== 'PHYSICAL_GPS_SYNC') {
      return {
        ok: false,
        reason: 'Enable optional Physical Location Sync first so your avatar is physically linked to the local BLE Mesh quorum!',
      };
    }

    const syncedPeers = Array.from(this.peers.values()).filter(
      (p) => p.physicalSync && p.activePlaying
    );
    if (syncedPeers.length < 1) {
      return {
        ok: false,
        reason: 'Need at least 2 active physically synced trainers in BLE Mesh range to spawn a Mesh Quest (open a 2nd window or tap "Scan Nearby BLE Mesh").',
      };
    }

    const zone = ZONE_BY_ID[state.zoneId];
    const quorum = [
      { peerId: this.nodeId, callsign: state.playerName, sku: state.sku, avgLevel: state.party[0]?.level ?? 10 },
      ...syncedPeers.map((p) => ({ peerId: p.peerId, callsign: p.callsign, sku: p.sku ?? 'FERAL_CYAN', avgLevel: p.avgLevel })),
    ].sort((a, b) => a.peerId.localeCompare(b.peerId));

    const hasMixedSkus = new Set(quorum.map((q) => q.sku)).size > 1;
    const avgPartyLevel = Math.round(quorum.reduce((s, q) => s + q.avgLevel, 0) / quorum.length);
    const epochBucket = Math.floor(Date.now() / 60000);
    const seedHex = simpleHashHex(`${zone.id}|${epochBucket}|${quorum.map((q) => q.peerId).join(',')}`);

    // Compute all 3 decentralized local-AI shards in parallel across the quorum roles!
    const [loreShard, tactShard, rewardShard] = await Promise.all([
      localLlm.computeMeshEventShard({
        role: 'LORE_COORDINATOR',
        sfZoneName: zone.name,
        sfLandmark: zone.sfLandmark,
        primalStage: state.primalAi.instabilityStage,
        activePeerCount: quorum.length,
        avgPartyLevel,
        hasMixedSkus,
        seedHex,
      }),
      localLlm.computeMeshEventShard({
        role: 'ENCOUNTER_TACTICIAN',
        sfZoneName: zone.name,
        sfLandmark: zone.sfLandmark,
        primalStage: state.primalAi.instabilityStage,
        activePeerCount: quorum.length,
        avgPartyLevel,
        hasMixedSkus,
        seedHex,
      }),
      localLlm.computeMeshEventShard({
        role: 'REWARD_FORGE',
        sfZoneName: zone.name,
        sfLandmark: zone.sfLandmark,
        primalStage: state.primalAi.instabilityStage,
        activePeerCount: quorum.length,
        avgPartyLevel,
        hasMixedSkus,
        seedHex,
      }),
    ]);

    const shards = [loreShard, tactShard, rewardShard];
    const consensusHash = simpleHashHex(`${seedHex}|${JSON.stringify(shards)}`);
    const bossSpeciesId = tactShard.bossSpeciesId ?? 150;
    const bossSp = SPECIES_BY_ID[bossSpeciesId] ?? SPECIES_BY_ID[150];

    const roles = ['LORE_COORDINATOR', 'ENCOUNTER_TACTICIAN', 'REWARD_FORGE'];
    const participatingPeers = quorum.map((q, idx) => ({
      peerId: q.peerId,
      callsign: q.callsign,
      role: roles[idx % roles.length],
      engineUsed: shards[idx % shards.length].engineUsed,
    }));

    const quest: MeshQuestState = {
      id: `mquest_${consensusHash.slice(0, 10)}`,
      consensusHash,
      zoneId: zone.id,
      zoneName: zone.name,
      title: loreShard.title ?? `Mesh Quest @ ${zone.name}`,
      primalAnnouncement: loreShard.primalAnnouncement ?? 'NEW ACHIEVEMENT! In-Person Mesh Quest Triggered!',
      specialRule: tactShard.specialRule ?? 'BLE Co-op Resonance active!',
      bossSpeciesId,
      bossSpeciesName: bossSp.name,
      bossLevel: tactShard.bossLevel ?? Math.max(15, avgPartyLevel + 6),
      exclusiveRewardId: rewardShard.exclusiveRewardId ?? 'master_pod',
      exclusiveRewardName: rewardShard.exclusiveRewardName ?? 'Mesh-Forged Apex Crown Collar',
      exclusiveRewardTier: rewardShard.exclusiveRewardTier ?? 'MYTHIC_MESH',
      participatingPeers,
      shards,
      createdAtMs: Date.now(),
      claimed: false,
    };

    // Commit cryptographic consensus receipt to Tauri Rust ledger if available
    const w = typeof window !== 'undefined' ? (window as unknown as {
      __TAURI__?: { core?: { invoke: <T>(c: string, a?: Record<string, unknown>) => Promise<T> } };
    }) : null;
    if (w?.__TAURI__?.core?.invoke) {
      try {
        await w.__TAURI__.core.invoke('mesh_commit_event_consensus', {
          zoneId: quest.zoneId,
          eventTitle: quest.title,
          rewardId: quest.exclusiveRewardId,
          peerIds: quorum.map((q) => q.peerId),
          shardsJson: JSON.stringify(shards),
        });
      } catch {
        // ignore outside Tauri
      }
    }

    this.activeEvent = quest;
    this.eventHistoryCount += 1;
    this.bc?.postMessage({ type: 'EVENT_COMMIT', payload: quest });
    await this.sendMeshMessage(
      state,
      'PUBLIC_BAY_MESH',
      `⚡ MESH QUEST COMMITTED [${consensusHash.slice(0, 8)}]: "${quest.title}" — Boss ${quest.bossSpeciesName} Lv.${quest.bossLevel} -> Top-Tier Exclusive: ${quest.exclusiveRewardName}!`
    );
    this.emit();
    return { ok: true, quest, event: quest };
  }

  public runDecentralizedMeshConvergence(state: GameState) {
    return this.runDecentralizedMeshQuest(state);
  }

  public markActiveQuestClaimed() {
    if (this.activeEvent) {
      this.activeEvent = { ...this.activeEvent, claimed: true };
      this.emit();
    }
  }

  public markActiveEventClaimed() {
    this.markActiveQuestClaimed();
  }
}

export const bleMeshService = new BleMeshAndProximityService();
