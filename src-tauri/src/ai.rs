use crate::storage::FurriesStorage;
use base64::Engine;
use ring::digest;
use serde::{Deserialize, Serialize};
use std::process::Command;
use std::sync::Arc;
use std::time::Duration;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalAiProbe {
    pub ollama_available: bool,
    pub selected_model: Option<String>,
    pub available_models: Vec<String>,
    pub hardware_tier: String,
    pub cpu_cores: usize,
    pub supports_transformers_js: bool,
    pub local_tts_engine: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NpcChatLocalResult {
    pub reply: String,
    pub model_used: String,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LocalVoiceResult {
    pub wav_base64: String,
    pub engine_label: String,
    pub cached: bool,
}

#[derive(Deserialize)]
struct OllamaTagsResp {
    models: Option<Vec<OllamaModelEntry>>,
}

#[derive(Deserialize)]
struct OllamaModelEntry {
    name: String,
}

#[derive(Deserialize)]
struct OllamaChatResp {
    message: Option<OllamaMsg>,
}

#[derive(Deserialize)]
struct OllamaMsg {
    content: String,
}

fn build_local_client() -> reqwest::Client {
    reqwest::Client::builder()
        .no_proxy()
        .timeout(Duration::from_secs(12))
        .build()
        .unwrap_or_else(|_| reqwest::Client::new())
}

pub async fn probe_local_ai() -> LocalAiProbe {
    let cpu_cores = std::thread::available_parallelism()
        .map(|n| n.get())
        .unwrap_or(4);
    let client = build_local_client();
    let mut available_models: Vec<String> = Vec::new();
    let mut ollama_available = false;

    if let Ok(resp) = client.get("http://127.0.0.1:11434/api/tags").send().await {
        if let Ok(parsed) = resp.json::<OllamaTagsResp>().await {
            ollama_available = true;
            if let Some(list) = parsed.models {
                available_models = list.into_iter().map(|m| m.name).collect();
            }
        }
    }

    // Prefer fast compact instruct models ideal for low-latency NPC chat
    let preferred_hints = [
        "lfm2.5-1.2b",
        "gemma-3-1b",
        "llama-3.2-1b",
        "lfm3-1.7b",
        "ministral-3-3b",
        "qwen4",
    ];
    let selected_model = preferred_hints
        .iter()
        .find_map(|hint| {
            available_models
                .iter()
                .find(|m| m.to_lowercase().contains(hint))
                .cloned()
        })
        .or_else(|| available_models.first().cloned());

    let hardware_tier = if ollama_available && cpu_cores >= 8 {
        "TIER_S_DESKTOP_LOCAL"
    } else if cpu_cores >= 6 {
        "TIER_A_TRANSFORMERS_WEBGPU"
    } else {
        "TIER_B_MOBILE_WASM_EDGE"
    }
    .to_string();

    let local_tts_engine = if cfg!(target_os = "macos") {
        "Human Natural macOS Voices + Kokoro-82M Neural + Broadcast Mastering (LRU Cached)".to_string()
    } else if cfg!(target_os = "android") {
        "Kokoro-82M Neural + Android Natural TTS (LRU Cached)".to_string()
    } else {
        "Kokoro-82M Neural + Natural Human Speech".to_string()
    };

    LocalAiProbe {
        ollama_available,
        selected_model,
        available_models,
        hardware_tier,
        cpu_cores,
        supports_transformers_js: true,
        local_tts_engine,
    }
}

pub async fn npc_chat_local(
    storage: &Arc<FurriesStorage>,
    npc_id: &str,
    system_prompt: &str,
    user_message: &str,
    _primal_stage: u8,
) -> NpcChatLocalResult {
    let _ = storage.append_npc_turn(npc_id, "user", user_message);
    let history = storage.get_npc_memory(npc_id, 6).unwrap_or_default();

    let probe = probe_local_ai().await;
    if probe.ollama_available {
        if let Some(model) = probe.selected_model {
            let client = build_local_client();
            let mut messages = vec![serde_json::json!({
                "role": "system",
                "content": system_prompt
            })];
            for turn in history {
                messages.push(serde_json::json!({
                    "role": turn.role,
                    "content": turn.content
                }));
            }
            let body = serde_json::json!({
                "model": model,
                "stream": false,
                "messages": messages,
                "options": {
                    "num_predict": 120,
                    "temperature": 0.78
                }
            });

            if let Ok(resp) = client
                .post("http://127.0.0.1:11434/api/chat")
                .json(&body)
                .send()
                .await
            {
                if let Ok(parsed) = resp.json::<OllamaChatResp>().await {
                    if let Some(msg) = parsed.message {
                        let reply = msg.content.trim().to_string();
                        if !reply.is_empty() {
                            let _ = storage.append_npc_turn(npc_id, "assistant", &reply);
                            return NpcChatLocalResult {
                                reply,
                                model_used: format!("Ollama ({})", model),
                                source: "ollama".to_string(),
                            };
                        }
                    }
                }
            }
        }
    }

    NpcChatLocalResult {
        reply: String::new(),
        model_used: "fallback".to_string(),
        source: "fallback".to_string(),
    }
}

/// Strictly whitelist verified natural human-recorded macOS voices so robotic
/// Eloquence voices (Eddy, Flo, Albert, Fred, Grandpa, Grandma, etc.) can never fire.
fn sanitize_human_macos_voice(requested: &str) -> &'static str {
    match requested.trim() {
        "Samantha" => "Samantha",
        "Daniel" => "Daniel",
        "Karen" => "Karen",
        "Moira" => "Moira",
        "Tessa" => "Tessa",
        "Rishi" => "Rishi",
        _ => "Daniel",
    }
}

/// Applies clean, warm broadcast-announcer mastering (gentle saturation + subtle
/// arena PA slapback at high primal stages) — ZERO harsh metallic ring-modulation,
/// so the DCC-style System AI always sounds like a real, expressive, unhinged human host.
pub fn apply_primal_broadcast_warmth_wav(wav: &mut Vec<u8>, primal_stage: u8) {
    if primal_stage < 4 || wav.len() <= 48 {
        return;
    }
    let intensity = ((primal_stage - 3) as f32 / 5.0).clamp(0.0, 1.0);
    let mut offset = 44usize;
    for i in 12..wav.len().saturating_sub(8) {
        if &wav[i..i + 4] == b"data" {
            offset = i + 8;
            break;
        }
    }

    // Subtle 55ms stadium PA echo (~1320 samples @ 24kHz) + gentle tube broadcast warmth
    let delay_samples: usize = 1320;
    let total_samples = (wav.len().saturating_sub(offset)) / 2;
    let mut dry: Vec<f32> = Vec::with_capacity(total_samples);
    let mut pos = offset;
    while pos + 1 < wav.len() {
        dry.push(i16::from_le_bytes([wav[pos], wav[pos + 1]]) as f32 / 32768.0);
        pos += 2;
    }

    let echo_mix = 0.08 + intensity * 0.10;
    let drive = 1.08 + intensity * 0.16;
    for idx in 0..dry.len() {
        let mut s = dry[idx];
        if idx >= delay_samples {
            s += dry[idx - delay_samples] * echo_mix;
        }
        // Smooth tanh broadcast announcer warmth (no metallic distortion!)
        let warm = (s * drive).tanh() * 0.94;
        let clamped = (warm * 32767.0).clamp(-32767.0, 32767.0) as i16;
        let bytes = clamped.to_le_bytes();
        let byte_pos = offset + idx * 2;
        wav[byte_pos] = bytes[0];
        wav[byte_pos + 1] = bytes[1];
    }
}

pub fn synthesize_local_voice(
    storage: &Arc<FurriesStorage>,
    text: &str,
    voice_profile_id: &str,
    macos_voice: &str,
    primal_stage: u8,
) -> Option<LocalVoiceResult> {
    let safe_voice = sanitize_human_macos_voice(macos_voice);
    let key_input = format!("v2|{}|{}|{}|{}", voice_profile_id, safe_voice, primal_stage, text);
    let cache_key = hex::encode(digest::digest(&digest::SHA256, key_input.as_bytes()).as_ref());

    if let Ok(Some(cached_wav)) = storage.get_cached_tts(&cache_key) {
        return Some(LocalVoiceResult {
            wav_base64: base64::engine::general_purpose::STANDARD.encode(cached_wav),
            engine_label: format!("Human Voice ({})", safe_voice),
            cached: true,
        });
    }

    #[cfg(target_os = "macos")]
    {
        let tmp_wav = std::env::temp_dir().join(format!("furries_tts_{}.wav", &cache_key[..16]));
        let clean_text: String = text
            .chars()
            .filter(|c| !matches!(c, '`' | '$' | '\\'))
            .take(420)
            .collect();

        let status = Command::new("say")
            .arg("-v")
            .arg(safe_voice)
            .arg("--file-format=WAVE")
            .arg("--data-format=LEI16@24000")
            .arg("-o")
            .arg(&tmp_wav)
            .arg(&clean_text)
            .status();

        if let Ok(st) = status {
            if st.success() {
                if let Ok(mut wav) = std::fs::read(&tmp_wav) {
                    let _ = std::fs::remove_file(&tmp_wav);
                    if wav.len() > 44 {
                        apply_primal_broadcast_warmth_wav(&mut wav, primal_stage);
                        let _ = storage.put_cached_tts(&cache_key, voice_profile_id, &wav);
                        return Some(LocalVoiceResult {
                            wav_base64: base64::engine::general_purpose::STANDARD.encode(wav),
                            engine_label: format!("Human Voice ({})", safe_voice),
                            cached: false,
                        });
                    }
                }
            }
        }
    }

    None
}
