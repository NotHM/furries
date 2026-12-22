import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { localLlm } from '../ai/transformersLocalAi';
import { audioEngine, type VoicePlaybackStatus } from '../audio/voiceAndChipEngine';
import { NPC_BY_ID } from '../data/entities';
import { ZONE_BY_ID } from '../data/sfWorld';
import type { GameState, NpcAllowedAction, NpcChatMessage } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface NpcChatModalProps {
  npcId: string;
  state: GameState;
  wireframe?: boolean;
  onClose: () => void;
  onExecuteAction: (npcId: string, action: NpcAllowedAction) => void;
}

/**
 * Zero-Slop Authentic 8-Bit RPG Dialogue Sheet
 * - Renders each NPC's OWN genuine portrait (unique portrait SVG or their real actor SVG — never wrong faces!)
 * - Warm parchment-cream RPG dialogue aesthetic without developer debug badges cluttering gameplay
 * - Local human studio voice + real-time mouth lip-sync + free-form typing & Push-to-Talk mic!
 */
export const NpcChatModal: React.FC<NpcChatModalProps> = ({
  npcId,
  state,
  wireframe = false,
  onClose,
  onExecuteAction,
}) => {
  const npc = NPC_BY_ID[npcId];
  const zone = ZONE_BY_ID[state.zoneId];

  const [messages, setMessages] = useState<NpcChatMessage[]>(() => {
    const existing = localLlm.getHistory(npcId);
    if (existing.length > 0) return existing;
    return npc
      ? [
          {
            id: `greet_${npc.id}`,
            sender: npc.role === 'PRIMAL_TERMINAL' ? 'PRIMAL_AI' : 'NPC',
            text: npc.greeting,
            mood: npc.role === 'PRIMAL_TERMINAL' ? 'FERAL' : 'WARM',
            timestamp: Date.now(),
          },
        ]
      : [];
  });
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [voiceState, setVoiceState] = useState<VoicePlaybackStatus>({
    isSpeaking: false,
    speaker: '',
    engineLabel: 'Ready',
    rmsLevel: 0,
  });
  const [listening, setListening] = useState(false);
  const [micStatus, setMicStatus] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  useEffect(() => {
    const unsubVoice = audioEngine.subscribe(setVoiceState);
    void localLlm.probeLocalRuntime();
    inputRef.current?.focus();

    // Delay initial greeting by 140ms so React 19 StrictMode dev double-mount never cancels voice playback!
    const greetTimer = window.setTimeout(() => {
      if (npc) {
        void audioEngine.speakNpcLine(
          npc.greeting,
          npc.name,
          npc.voiceProfileId,
          state.primalAi.instabilityStage
        );
      }
    }, 140);

    return () => {
      window.clearTimeout(greetTimer);
      unsubVoice();
      recognitionRef.current?.stop();
      audioEngine.stopVoiceover();
    };
  }, [npcId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, thinking]);

  if (!npc) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || thinking) return;

    const playerMsg: NpcChatMessage = {
      id: `p_${Date.now()}`,
      sender: 'PLAYER',
      text: trimmed,
      timestamp: Date.now(),
    };
    localLlm.appendHistory(npc.id, playerMsg);
    setMessages((prev) => [...prev, playerMsg]);
    setInput('');
    setThinking(true);

    try {
      const result = await localLlm.chatWithNpc(npc.id, trimmed, state);
      const npcMsg: NpcChatMessage = {
        id: `n_${Date.now()}`,
        sender: npc.role === 'PRIMAL_TERMINAL' ? 'PRIMAL_AI' : 'NPC',
        text: result.replyText,
        mood: result.mood,
        actionsTriggered: result.suggestedActions,
        timestamp: Date.now(),
      };
      localLlm.appendHistory(npc.id, npcMsg);
      setMessages((prev) => [...prev, npcMsg]);

      void audioEngine.speakNpcLine(
        result.replyText,
        npc.name,
        npc.voiceProfileId,
        state.primalAi.instabilityStage
      );

      for (const act of result.suggestedActions) {
        if (act === 'HEAL_PARTY' || act === 'GIVE_KEY_ITEM') {
          onExecuteAction(npc.id, act);
        }
      }
    } finally {
      setThinking(false);
    }
  };

  const toggleVoiceMic = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      setMicStatus(null);
      return;
    }

    type SpeechRecEvent = {
      results: ArrayLike<{ isFinal?: boolean; 0: { transcript: string } }>;
    };
    type SpeechRecLike = {
      lang: string;
      interimResults: boolean;
      continuous: boolean;
      onresult: ((e: SpeechRecEvent) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecLike;
      webkitSpeechRecognition?: new () => SpeechRecLike;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setMicStatus('Mic voice input needs Chrome/Safari — type your reply below!');
      inputRef.current?.focus();
      return;
    }

    audioEngine.stopVoiceover();
    setMicStatus(`Listening... speak to ${npc.name}!`);
    setListening(true);
    try {
      const rec = new Ctor();
      rec.lang = 'en-US';
      rec.interimResults = true;
      rec.continuous = false;
      recognitionRef.current = rec;

      let finalTranscript = '';
      rec.onresult = (ev) => {
        let interim = '';
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          const txt = r?.[0]?.transcript ?? '';
          if (r?.isFinal) finalTranscript += txt + ' ';
          else interim += txt;
        }
        const live = (finalTranscript + interim).trim();
        if (live) setInput(live);
        if (finalTranscript.trim()) {
          const toSend = finalTranscript.trim();
          finalTranscript = '';
          setMicStatus(null);
          void sendMessage(toSend);
        }
      };
      rec.onerror = (err) => {
        setListening(false);
        const code = err?.error ?? 'error';
        setMicStatus(
          code === 'not-allowed'
            ? 'Mic permission blocked — allow microphone access or type below.'
            : 'Didn’t catch that — tap the mic again or type below.'
        );
      };
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      rec.start();
    } catch {
      setListening(false);
      setMicStatus('Could not start microphone — type below!');
    }
  };

  const quickChips = [
    `What's happening in ${zone?.name ?? 'SF'}?`,
    'Any X-Team sightings?',
    npc.allowedActions.includes('HEAL_PARTY')
      ? 'Heal my Pals please!'
      : npc.allowedActions.includes('OPEN_SHOP')
      ? 'Show me the Mart!'
      : npc.allowedActions.includes('OFFER_TRADE')
      ? 'Let’s trade Pals!'
      : 'Tell me about Mesh Quests!',
  ];

  // Authentic portrait matching THIS exact NPC (unique portrait if defined, otherwise THEIR OWN actor SVG!)
  const hasUniquePortrait = Boolean(npc.portraitSvgId) || npc.role === 'PRIMAL_TERMINAL';
  const uniquePortraitId = npc.portraitSvgId ?? 'primal_overmind';
  const rolePretty =
    npc.role === 'PRIMAL_TERMINAL'
      ? 'System AI Broadcast'
      : npc.role === 'NURSE'
      ? 'FurryCare Nurse'
      : npc.role === 'SHOPKEEPER'
      ? 'Bay Supply Mart'
      : npc.role === 'TRADE_NPC'
      ? 'Pal Trader'
      : npc.role === 'GUIDE'
      ? 'Bay Guide'
      : `${zone?.name ?? 'SF Bay'} Local`;

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-end sm:items-center justify-center p-2">
      <div
        className={`w-full max-w-[450px] max-h-[86vh] flex flex-col rounded-xl overflow-hidden shadow-2xl ${
          npc.role === 'PRIMAL_TERMINAL' ? 'retro-frame-primal' : 'rpg-parchment'
        }`}
      >
        {/* Clean Handheld RPG Character Header */}
        <div
          className={`px-3 py-2.5 flex items-center gap-3 border-b-2 ${
            npc.role === 'PRIMAL_TERMINAL'
              ? 'bg-[#2c0e20] border-rose-500/60 text-amber-200'
              : 'bg-[#ede4c8] border-[#181425] text-[#181425]'
          }`}
        >
          <div
            className={`w-14 h-14 rounded-lg border-2 overflow-hidden shrink-0 flex items-center justify-center ${
              npc.role === 'PRIMAL_TERMINAL'
                ? 'bg-[#120612] border-rose-400'
                : 'bg-[#fff9eb] border-[#181425]'
            }`}
          >
            {hasUniquePortrait ? (
              <QwenSvgView
                portraitId={uniquePortraitId}
                wireframe={wireframe}
                lipSyncRms={voiceState.isSpeaking ? voiceState.rmsLevel : 0}
                className="w-14 h-14"
              />
            ) : (
              <QwenSvgView
                actorId={npc.spriteSheetId}
                angle="front"
                wireframe={wireframe}
                lipSyncRms={voiceState.isSpeaking ? voiceState.rmsLevel : 0}
                className="w-16 h-16 translate-y-1.5"
              />
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-black truncate">{npc.name}</h2>
                <div
                  className={`text-[10px] font-bold ${
                    npc.role === 'PRIMAL_TERMINAL' ? 'text-rose-300' : 'text-amber-800'
                  }`}
                >
                  {rolePretty}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {voiceState.isSpeaking ? (
                  <button
                    type="button"
                    onClick={() => audioEngine.stopVoiceover()}
                    aria-label="Stop Voice"
                    className="p-1.5 rounded-lg bg-rose-600 text-white border border-[#181425]"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const lastNpc = [...messages].reverse().find((m) => m.sender !== 'PLAYER');
                      if (lastNpc) {
                        void audioEngine.speakNpcLine(
                          lastNpc.text,
                          npc.name,
                          npc.voiceProfileId,
                          state.primalAi.instabilityStage
                        );
                      }
                    }}
                    aria-label="Replay NPC Voice"
                    className="p-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#181425] border border-[#181425]"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={onClose}
                  aria-label="Close Dialogue"
                  className="p-1.5 rounded-lg bg-[#181425] text-[#f8f3e3] hover:opacity-90"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Dialogue Transcript */}
        <div
          ref={scrollRef}
          className={`flex-1 overflow-y-auto p-3 space-y-2 min-h-[170px] ${
            npc.role === 'PRIMAL_TERMINAL' ? 'bg-[#160812]' : 'bg-[#fbf7eb]'
          }`}
        >
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.sender === 'PLAYER' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-lg px-3 py-2 text-xs font-medium leading-relaxed border-2 ${
                  m.sender === 'PLAYER'
                    ? 'bg-[#2a2442] border-[#181425] text-[#f8f4e8]'
                    : m.sender === 'PRIMAL_AI'
                    ? 'bg-[#2d0d22] border-rose-500 text-amber-100'
                    : 'bg-white border-[#181425] text-[#181425] shadow-sm'
                }`}
              >
                <div>{m.text}</div>
              </div>
            </div>
          ))}
          {thinking && (
            <div className="text-xs font-bold text-amber-700 animate-pulse flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> {npc.name} is thinking...
            </div>
          )}
        </div>

        {/* Contextual RPG Action Buttons (Heal / Shop / Vault / Trade) */}
        {npc.allowedActions.some((a) => a !== 'GIVE_HINT') && (
          <div className="px-3 py-1.5 bg-[#ede4c8] border-t border-[#181425]/25 flex flex-wrap gap-1.5">
            {npc.allowedActions
              .filter((a) => a !== 'GIVE_HINT')
              .map((act) => (
                <button
                  key={act}
                  onClick={() => onExecuteAction(npc.id, act)}
                  className="text-[10px] font-black px-2.5 py-1 rounded-md bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425]"
                >
                  ▸ {act.replace(/_/g, ' ')}
                </button>
              ))}
          </div>
        )}

        {/* Quick Topic Chips */}
        <div
          className={`px-3 pt-2 pb-1 flex flex-wrap gap-1 border-t ${
            npc.role === 'PRIMAL_TERMINAL'
              ? 'bg-[#200a19] border-rose-500/30'
              : 'bg-[#f2ebd4] border-[#181425]/20'
          }`}
        >
          {quickChips.map((chip) => (
            <button
              key={chip}
              onClick={() => sendMessage(chip)}
              disabled={thinking}
              className="text-[10px] font-bold px-2 py-1 rounded-full bg-white hover:bg-amber-100 border border-[#181425]/40 text-[#181425]"
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Mic Status Notice */}
        {micStatus && (
          <div className="px-3 py-1 bg-amber-200 text-[#181425] text-[10px] font-bold flex items-center justify-between">
            <span>🎙️ {micStatus}</span>
            <button type="button" onClick={() => setMicStatus(null)} className="ml-2 font-black">
              ✕
            </button>
          </div>
        )}

        {/* Clean Talk Input + Push-to-Talk Mic */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className={`p-2 flex gap-1.5 items-center ${
            npc.role === 'PRIMAL_TERMINAL' ? 'bg-[#1a0814]' : 'bg-[#ede4c8]'
          }`}
        >
          <button
            type="button"
            onClick={toggleVoiceMic}
            aria-label="Speak to NPC"
            className={`p-2 rounded-lg border-2 border-[#181425] ${
              listening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-white text-[#181425] hover:bg-amber-100'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Talk to ${npc.name.split(' ')[0]}...`}
            aria-label="Free-form NPC chat message"
            className="flex-1 bg-white border-2 border-[#181425] rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#181425] placeholder:text-stone-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={thinking || !input.trim()}
            aria-label="Send message"
            className="px-3 py-1.5 rounded-lg bg-[#181425] hover:bg-[#2a2442] disabled:opacity-40 text-amber-300 font-black text-xs flex items-center gap-1"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
