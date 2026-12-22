use anyhow::Result;
use chrono::Utc;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

const MAX_TTS_CACHE_BYTES: usize = 150 * 1024 * 1024; // 150MB mobile LRU audio cap

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct StoredNpcTurn {
    pub role: String,
    pub content: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
struct TtsCacheEntry {
    voice_id: String,
    byte_size: usize,
    last_used_ms: i64,
    #[serde(skip)]
    wav_bytes: Option<Vec<u8>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MeshEventLedgerRecord {
    pub consensus_hash: String,
    pub zone_id: String,
    pub event_title: String,
    pub reward_id: String,
    pub peers_json: String,
    pub signature_hex: String,
    pub created_at: i64,
}

#[derive(Debug, Default, Serialize, Deserialize)]
struct PersistedState {
    saves: HashMap<String, String>,
    npc_memory: HashMap<String, Vec<StoredNpcTurn>>,
    tts_index: HashMap<String, TtsCacheEntry>,
    mesh_events: HashMap<String, MeshEventLedgerRecord>,
}

pub struct FurriesStorage {
    base_dir: Option<PathBuf>,
    state: Mutex<PersistedState>,
}

impl FurriesStorage {
    pub fn open(base_dir: &Path) -> Result<Self> {
        std::fs::create_dir_all(base_dir)?;
        std::fs::create_dir_all(base_dir.join("tts_cache"))?;
        let index_path = base_dir.join("furries_store.json");
        let loaded = if index_path.exists() {
            let raw = std::fs::read_to_string(&index_path).unwrap_or_default();
            serde_json::from_str::<PersistedState>(&raw).unwrap_or_default()
        } else {
            PersistedState::default()
        };
        Ok(Self {
            base_dir: Some(base_dir.to_path_buf()),
            state: Mutex::new(loaded),
        })
    }

    pub fn open_in_memory() -> Result<Self> {
        Ok(Self {
            base_dir: None,
            state: Mutex::new(PersistedState::default()),
        })
    }

    fn flush_locked(&self, st: &PersistedState) {
        if let Some(dir) = &self.base_dir {
            let tmp = dir.join("furries_store.json.tmp");
            let dst = dir.join("furries_store.json");
            if let Ok(json) = serde_json::to_string_pretty(st) {
                if std::fs::write(&tmp, json).is_ok() {
                    let _ = std::fs::rename(&tmp, &dst);
                }
            }
        }
    }

    pub fn save_game(&self, slot_id: &str, state_json: &str) -> Result<()> {
        let mut st = self.state.lock().unwrap();
        st.saves.insert(slot_id.to_string(), state_json.to_string());
        self.flush_locked(&st);
        Ok(())
    }

    pub fn load_game(&self, slot_id: &str) -> Result<Option<String>> {
        let st = self.state.lock().unwrap();
        Ok(st.saves.get(slot_id).cloned())
    }

    pub fn delete_game(&self, slot_id: &str) -> Result<bool> {
        let mut st = self.state.lock().unwrap();
        let removed = st.saves.remove(slot_id).is_some();
        if removed {
            self.flush_locked(&st);
        }
        Ok(removed)
    }

    pub fn list_save_slots(&self) -> Result<Vec<String>> {
        let st = self.state.lock().unwrap();
        let mut keys: Vec<String> = st.saves.keys().cloned().collect();
        keys.sort();
        Ok(keys)
    }

    pub fn append_npc_turn(&self, npc_id: &str, role: &str, content: &str) -> Result<()> {
        let now = Utc::now().timestamp_millis();
        let mut st = self.state.lock().unwrap();
        let entry = st.npc_memory.entry(npc_id.to_string()).or_default();
        entry.push(StoredNpcTurn {
            role: role.to_string(),
            content: content.to_string(),
            created_at: now,
        });
        if entry.len() > 24 {
            let drain = entry.len() - 24;
            entry.drain(0..drain);
        }
        self.flush_locked(&st);
        Ok(())
    }

    pub fn get_npc_memory(&self, npc_id: &str, limit: usize) -> Result<Vec<StoredNpcTurn>> {
        let st = self.state.lock().unwrap();
        let list = st.npc_memory.get(npc_id).cloned().unwrap_or_default();
        let start = list.len().saturating_sub(limit);
        Ok(list[start..].to_vec())
    }

    pub fn get_cached_tts(&self, cache_key: &str) -> Result<Option<Vec<u8>>> {
        let now = Utc::now().timestamp_millis();
        let mut st = self.state.lock().unwrap();
        let Some(entry) = st.tts_index.get_mut(cache_key) else {
            return Ok(None);
        };
        entry.last_used_ms = now;
        if let Some(mem) = &entry.wav_bytes {
            return Ok(Some(mem.clone()));
        }
        if let Some(dir) = &self.base_dir {
            let p = dir.join("tts_cache").join(format!("{}.wav", cache_key));
            if let Ok(bytes) = std::fs::read(&p) {
                entry.wav_bytes = Some(bytes.clone());
                return Ok(Some(bytes));
            }
        }
        Ok(None)
    }

    pub fn put_cached_tts(&self, cache_key: &str, voice_id: &str, wav_bytes: &[u8]) -> Result<()> {
        self.put_cached_tts_with_cap(cache_key, voice_id, wav_bytes, MAX_TTS_CACHE_BYTES)
    }

    pub fn put_cached_tts_with_cap(
        &self,
        cache_key: &str,
        voice_id: &str,
        wav_bytes: &[u8],
        cap_bytes: usize,
    ) -> Result<()> {
        let now = Utc::now().timestamp_millis();
        if let Some(dir) = &self.base_dir {
            let p = dir.join("tts_cache").join(format!("{}.wav", cache_key));
            let _ = std::fs::write(&p, wav_bytes);
        }
        let mut st = self.state.lock().unwrap();
        st.tts_index.insert(
            cache_key.to_string(),
            TtsCacheEntry {
                voice_id: voice_id.to_string(),
                byte_size: wav_bytes.len(),
                last_used_ms: now,
                wav_bytes: Some(wav_bytes.to_vec()),
            },
        );

        // Enforce strict LRU cap
        loop {
            let total: usize = st.tts_index.values().map(|e| e.byte_size).sum();
            if total <= cap_bytes {
                break;
            }
            let oldest_key = st
                .tts_index
                .iter()
                .min_by_key(|(_, e)| e.last_used_ms)
                .map(|(k, _)| k.clone());
            let Some(k) = oldest_key else { break };
            st.tts_index.remove(&k);
            if let Some(dir) = &self.base_dir {
                let _ = std::fs::remove_file(dir.join("tts_cache").join(format!("{}.wav", k)));
            }
        }
        self.flush_locked(&st);
        Ok(())
    }

    pub fn record_mesh_event(
        &self,
        consensus_hash: &str,
        zone_id: &str,
        event_title: &str,
        reward_id: &str,
        peers_json: &str,
        signature_hex: &str,
    ) -> Result<()> {
        let now = Utc::now().timestamp_millis();
        let mut st = self.state.lock().unwrap();
        st.mesh_events.entry(consensus_hash.to_string()).or_insert(
            MeshEventLedgerRecord {
                consensus_hash: consensus_hash.to_string(),
                zone_id: zone_id.to_string(),
                event_title: event_title.to_string(),
                reward_id: reward_id.to_string(),
                peers_json: peers_json.to_string(),
                signature_hex: signature_hex.to_string(),
                created_at: now,
            },
        );
        self.flush_locked(&st);
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_npc_memory_and_lru_eviction() {
        let db = FurriesStorage::open_in_memory().unwrap();
        db.append_npc_turn("npc_prof_lupin", "user", "Hello Professor!")
            .unwrap();
        db.append_npc_turn("npc_prof_lupin", "assistant", "Welcome to Pacifica Cove!")
            .unwrap();
        let mem = db.get_npc_memory("npc_prof_lupin", 6).unwrap();
        assert_eq!(mem.len(), 2);
        assert_eq!(mem[0].role, "user");
        assert_eq!(mem[1].content, "Welcome to Pacifica Cove!");

        // Strict LRU eviction at 100-byte cap
        db.put_cached_tts_with_cap("k1", "v1", &vec![1u8; 60], 100)
            .unwrap();
        std::thread::sleep(std::time::Duration::from_millis(5));
        db.put_cached_tts_with_cap("k2", "v1", &vec![2u8; 60], 100)
            .unwrap();
        assert!(db.get_cached_tts("k1").unwrap().is_none());
        assert!(db.get_cached_tts("k2").unwrap().is_some());
    }

    #[test]
    fn test_multi_slot_save_load_list_and_delete() {
        let db = FurriesStorage::open_in_memory().unwrap();
        db.save_game("slot_1", r#"{"playerName":"Alex"}"#).unwrap();
        db.save_game("slot_2", r#"{"playerName":"Maya"}"#).unwrap();
        let mut slots = db.list_save_slots().unwrap();
        slots.sort();
        assert_eq!(slots, vec!["slot_1".to_string(), "slot_2".to_string()]);
        assert_eq!(
            db.load_game("slot_1").unwrap().as_deref(),
            Some(r#"{"playerName":"Alex"}"#)
        );
        assert!(db.delete_game("slot_1").unwrap());
        assert!(db.load_game("slot_1").unwrap().is_none());
        assert_eq!(db.list_save_slots().unwrap(), vec!["slot_2".to_string()]);
    }
}
