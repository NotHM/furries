import React, { useState } from 'react';
import {
  Bluetooth,
  Cpu,
  Gamepad2,
  Lock,
  MapPin,
  Radio,
  Send,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { SPECIES_BY_ID } from '../data/species';
import {
  bleMeshService,
  type MeshQuestState,
  type MeshUiState,
} from '../mesh/bleMeshAndSync';
import type { BleMeshMessage, GameState } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface BleMeshChatModalProps {
  state: GameState;
  meshState: MeshUiState;
  onClose: () => void;
  onStartMeshQuestBattle: (quest: MeshQuestState) => void;
  onClaimMeshQuestReward: (quest: MeshQuestState) => void;
}

export const BleMeshChatModal: React.FC<BleMeshChatModalProps> = ({
  state,
  meshState,
  onClose,
  onStartMeshQuestBattle,
  onClaimMeshQuestReward,
}) => {
  const [channel, setChannel] = useState<BleMeshMessage['channel']>('PUBLIC_BAY_MESH');
  const [text, setText] = useState('');
  const [passInput, setPassInput] = useState(meshState.squadPassphrase);
  const [forging, setForging] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);

  const visibleMessages = meshState.messages.filter((m) =>
    channel === 'PUBLIC_BAY_MESH' ? m.channel !== 'SQUAD_ENCRYPTED' : m.channel === 'SQUAD_ENCRYPTED'
  );

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await bleMeshService.sendMeshMessage(state, channel, text);
    setText('');
  };

  const handleBroadcastTrade = async () => {
    const lead = state.party[0];
    if (!lead) return;
    const sp = SPECIES_BY_ID[lead.speciesId];
    await bleMeshService.sendMeshMessage(
      state,
      'TRADE_SIGNAL',
      `Link-Cable Trade Offer: Lv.${lead.level} ${sp.name} (${state.sku}). Looking for opposite edition exclusives!`,
      {
        speciesId: sp.id,
        speciesName: sp.name,
        level: lead.level,
        sku: state.sku,
      }
    );
  };

  const handleForgeMeshQuest = async () => {
    setForging(true);
    setEventError(null);
    try {
      const res = await bleMeshService.runDecentralizedMeshQuest(state);
      if (!res.ok) setEventError(res.reason ?? 'Could not form Mesh Quest quorum.');
    } finally {
      setForging(false);
    }
  };

  const syncedPeers = meshState.peers.filter((p) => p.physicalSync && p.activePlaying);

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/80 flex items-center justify-center p-2.5">
      <div className="rpg-parchment w-full max-w-2xl max-h-[94vh] flex flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div className="p-3 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between text-[#f5efe0]">
          <div className="flex items-center gap-2">
            <Bluetooth className="w-5 h-5 text-[#88b8c9]" />
            <div>
              <h2 className="text-sm font-black tracking-wide">
                BLE MESH CHAT &amp; CO-OP QUESTS
              </h2>
              <p className="text-[10px] text-[#eae0c8]">
                Node {meshState.nodeId} · {meshState.transportLabel} · Relayed: {meshState.relayedCount} hops
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close BLE Mesh"
            className="p-1.5 rounded bg-[#c94a29] hover:bg-[#b53f21] text-[#fbf7ec] border border-[#1d211f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#efe4cb] text-[#1d211f]">
          <div className="p-2.5 rounded-lg bg-[#fbf7ec] border-2 border-[#c94a29] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-[#c94a29] flex items-center gap-1.5">
                <Radio className="w-4 h-4" />
                DECENTRALIZED LOCAL-AI MESH QUESTS
              </div>
              <div className="flex gap-1.5">
                <button
                  onClick={() => bleMeshService.setLocationMode('GAMEPAD_FREE_ROAM')}
                  className={`text-[10px] px-2 py-1 rounded font-bold border flex items-center gap-1 ${
                    meshState.location.mode === 'GAMEPAD_FREE_ROAM'
                      ? 'bg-emerald-600 border-emerald-300 text-slate-950'
                      : 'bg-[#e8dcc2] border-[#1d211f] text-[#3f3b33]'
                  }`}
                >
                  <Gamepad2 className="w-3 h-3" /> Gamepad Free-Roam (Preferred)
                </button>
                <button
                  onClick={() => bleMeshService.setLocationMode('PHYSICAL_GPS_SYNC', state.zoneId)}
                  className={`text-[10px] px-2 py-1 rounded font-bold border flex items-center gap-1 ${
                    meshState.location.mode === 'PHYSICAL_GPS_SYNC'
                      ? 'bg-[#c94a29] border-rose-300 text-white'
                      : 'bg-[#e8dcc2] border-[#1d211f] text-[#3f3b33]'
                  }`}
                >
                  <MapPin className="w-3 h-3" /> Opt-In Physical GPS Sync
                </button>
              </div>
            </div>

            <p className="text-[11px] text-[#3f3b33] leading-snug">
              Gamepad exploration is always available anywhere. When 2+ active nearby players opt into{' '}
              <span className="text-[#9c4221] font-bold">Physical GPS Sync</span> and link over Bluetooth Mesh,
              every device’s <span className="text-[#1d6f8a] font-bold">Local AI</span> computes a signed shard
              (Lore, Boss Tactics, Top-Tier Reward) via mesh consensus, spawning exclusive rewards unobtainable solo!
            </p>

            <div className="flex flex-wrap items-center gap-2 text-[10px]">
              <button
                onClick={() => bleMeshService.discoverNearbyDemoMeshPeers(state)}
                className="px-2.5 py-1.5 rounded bg-[#e3f1f5] hover:bg-sky-800 border border-sky-400/60 text-sky-100 font-bold flex items-center gap-1"
              >
                <Radio className="w-3 h-3" /> Scan Nearby BLE Mesh ({meshState.peers.length} peers)
              </button>
              <button
                onClick={handleForgeMeshQuest}
                disabled={forging}
                className="px-2.5 py-1.5 rounded bg-[#c94a29] hover:bg-rose-500 disabled:opacity-50 text-white font-black flex items-center gap-1"
              >
                <Cpu className="w-3 h-3" />
                {forging
                  ? 'Computing Distributed Local-AI Mesh Quest Shards...'
                  : `Co-Generate Mesh Quest (${syncedPeers.length + (meshState.location.mode === 'PHYSICAL_GPS_SYNC' ? 1 : 0)}/2+ Synced)`}
              </button>
            </div>

            {eventError && (
              <div className="text-[11px] text-[#9c4221] bg-[#f8ecc2] border border-amber-500/40 rounded px-2 py-1">
                {eventError}
              </div>
            )}

            {meshState.activeQuest && (
              <div className="p-2.5 rounded bg-[#fae8e2] border border-amber-400/70 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-black text-[#9c4221]">
                  <span>MESH QUEST: {meshState.activeQuest.title}</span>
                  <span className="text-[10px] font-mono text-[#1d6f8a]">
                    CONSENSUS #{meshState.activeQuest.consensusHash.slice(0, 8)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <QwenSvgView speciesId={meshState.activeQuest.bossSpeciesId} angle="front" className="w-12 h-12 shrink-0" />
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-[11px] text-[#1d211f]">{meshState.activeQuest.primalAnnouncement}</div>
                    <div className="text-[10px] text-[#1d6f8a]">
                      Rule: {meshState.activeQuest.specialRule}
                    </div>
                  </div>
                </div>
                <div className="text-[10px] text-[#2c6e49] font-bold flex items-center gap-1.5">
                  <QwenSvgView itemId={meshState.activeQuest.exclusiveRewardId} className="w-6 h-6 shrink-0" />
                  <span>
                    Top-Tier Mesh Quest Exclusive [{meshState.activeQuest.exclusiveRewardTier}]:{' '}
                    {meshState.activeQuest.exclusiveRewardName}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {meshState.activeQuest.participatingPeers.map((p) => (
                    <span
                      key={p.peerId}
                      className="text-[9px] px-1.5 py-0.5 rounded bg-[#e8dcc2] border border-[#1d211f] text-[#3f3b33]"
                    >
                      {p.callsign} → {p.role} ({p.engineUsed})
                    </span>
                  ))}
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => onStartMeshQuestBattle(meshState.activeQuest!)}
                    className="px-2.5 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-[11px] flex items-center gap-1"
                  >
                    <Swords className="w-3.5 h-3.5" /> Battle Mesh Quest Boss {meshState.activeQuest.bossSpeciesName} Lv.{meshState.activeQuest.bossLevel}
                  </button>
                  <button
                    disabled={meshState.activeQuest.claimed}
                    onClick={() => onClaimMeshQuestReward(meshState.activeQuest!)}
                    className="px-2.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 font-black text-[11px]"
                  >
                    {meshState.activeQuest.claimed ? 'MESH QUEST REWARD CLAIMED ✓' : 'CLAIM MESH QUEST REWARD'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Discovered Nearby BLE Mesh Nodes */}
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-[#3f3b33] flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-sky-400" />
              NEARBY BLE MESH PEERS ({meshState.peers.length})
            </div>
            {meshState.peers.length === 0 ? (
              <div className="text-[11px] text-[#666055] bg-[#fbf7ec] border border-[#b8af9e] rounded p-2">
                Listening on BLE Service UUID <code>f00d4f55...480001</code> + LAN Multicast <code>239.255.70.82:47082</code>. Open a 2nd window or tap "Scan Nearby BLE Mesh".
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {meshState.peers.map((peer) => (
                  <div
                    key={peer.peerId}
                    className="p-2 rounded bg-[#fbf7ec] border border-[#1d211f] text-[11px] flex justify-between items-center"
                  >
                    <div>
                      <div className="font-bold text-[#1d6f8a]">{peer.callsign}</div>
                      <div className="text-[10px] text-[#545047]">
                        {peer.sfZone} • {peer.sku ?? 'APEX_RED'} • {peer.transport}
                      </div>
                    </div>
                    <div className="text-right text-[10px]">
                      <div className="text-[#2c6e49] font-bold">{peer.rssi} dBm</div>
                      <div className="text-[#545047]">
                        {peer.hops} hop{peer.hops === 1 ? '' : 's'} {peer.physicalSync ? '• GPS' : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Channel Tabs & AES-256-GCM Passphrase */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setChannel('PUBLIC_BAY_MESH')}
                  className={`text-[11px] px-2.5 py-1 rounded font-bold border ${
                    channel === 'PUBLIC_BAY_MESH'
                      ? 'bg-[#1d6f8a] border-sky-300 text-white'
                      : 'bg-[#fbf7ec] border-[#1d211f] text-[#3f3b33]'
                  }`}
                >
                  #Public-SF-Bay-Mesh
                </button>
                <button
                  onClick={() => setChannel('SQUAD_ENCRYPTED')}
                  className={`text-[11px] px-2.5 py-1 rounded font-bold border flex items-center gap-1 ${
                    channel === 'SQUAD_ENCRYPTED'
                      ? 'bg-[#9c4221] border-purple-300 text-white'
                      : 'bg-[#fbf7ec] border-[#1d211f] text-[#3f3b33]'
                  }`}
                >
                  <Lock className="w-3 h-3" /> Encrypted Squad (AES-256)
                </button>
              </div>
              <button
                onClick={handleBroadcastTrade}
                className="text-[10px] px-2 py-1 rounded bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-[#9c4221] font-bold"
              >
                Broadcast Link-Cable Trade
              </button>
            </div>

            {channel === 'SQUAD_ENCRYPTED' && (
              <div className="flex items-center gap-2 text-[11px]">
                <span className="text-[#9c4221] font-bold">Squad Key:</span>
                <input
                  type="text"
                  value={passInput}
                  onChange={(e) => {
                    setPassInput(e.target.value);
                    bleMeshService.setSquadPassphrase(e.target.value);
                  }}
                  className="flex-1 bg-[#fbf7ec] border border-purple-500/50 rounded px-2 py-1 text-xs text-[#1d211f]"
                />
              </div>
            )}

            {/* Mesh Message Feed */}
            <div className="bg-[#e8dcc2] border border-[#b8af9e] rounded-lg p-2.5 h-44 overflow-y-auto space-y-1.5">
              {visibleMessages.length === 0 ? (
                <div className="text-xs text-[#666055] text-center py-10">
                  No messages on {channel} yet. Broadcast to nearby SF Bay trainers below!
                </div>
              ) : (
                visibleMessages.map((m) => (
                  <div key={m.packetId} className="text-xs border-b border-[#cbbda0] pb-1.5">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="font-bold text-[#1d6f8a]">
                        {m.callsign} <span className="text-[#666055]">@{m.sfZone}</span>
                      </span>
                      <span className="text-[#666055]">
                        {m.encrypted ? '🔒 AES256 • ' : ''}TTL {m.ttl} • {m.hops}h
                      </span>
                    </div>
                    <div className="text-[#1d211f] mt-0.5">{m.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Send Mesh Chat Bar */}
        <form onSubmit={handleSend} className="p-2.5 bg-[#fbf7ec] border-t border-[#b8af9e] flex gap-1.5">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={
              channel === 'SQUAD_ENCRYPTED'
                ? 'Send AES-256-GCM encrypted squad mesh chat...'
                : 'Broadcast over SF Bay Bluetooth Mesh (TTL 5 hops)...'
            }
            aria-label="BLE Mesh chat message"
            className="flex-1 bg-[#e8dcc2] border border-sky-500/40 rounded-lg px-3 py-2 text-xs text-[#1d211f] focus:outline-none focus:border-sky-400"
          />
          <button
            type="submit"
            disabled={!text.trim()}
            className="px-3 py-2 rounded-lg bg-[#1d6f8a] hover:bg-sky-400 disabled:opacity-40 text-slate-950 font-black text-xs flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" /> RELAY
          </button>
        </form>
      </div>
    </div>
  );
};
