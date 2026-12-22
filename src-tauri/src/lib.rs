pub mod ai;
pub mod mesh;
pub mod storage;

use ai::{LocalAiProbe, LocalVoiceResult, NpcChatLocalResult};
use mesh::{EventConsensusReceipt, FurriesMeshRouter, MeshPacket, MeshSnapshot};
use std::sync::Arc;
use storage::{FurriesStorage, StoredNpcTurn};
use tauri::{Manager, State};

pub struct AppServices {
    pub storage: Arc<FurriesStorage>,
    pub mesh: Arc<FurriesMeshRouter>,
}

#[tauri::command]
async fn probe_local_ai() -> Result<LocalAiProbe, String> {
    Ok(ai::probe_local_ai().await)
}

#[tauri::command]
async fn npc_chat_local(
    services: State<'_, AppServices>,
    npc_id: String,
    system_prompt: String,
    user_message: String,
    primal_stage: u8,
) -> Result<NpcChatLocalResult, String> {
    Ok(ai::npc_chat_local(
        &services.storage,
        &npc_id,
        &system_prompt,
        &user_message,
        primal_stage,
    )
    .await)
}

#[tauri::command]
fn get_npc_memory(
    services: State<'_, AppServices>,
    npc_id: String,
) -> Result<Vec<StoredNpcTurn>, String> {
    services
        .storage
        .get_npc_memory(&npc_id, 12)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn synthesize_local_voice(
    services: State<'_, AppServices>,
    text: String,
    voice_profile_id: String,
    macos_voice: String,
    primal_stage: u8,
) -> Result<Option<LocalVoiceResult>, String> {
    Ok(ai::synthesize_local_voice(
        &services.storage,
        &text,
        &voice_profile_id,
        &macos_voice,
        primal_stage,
    ))
}

#[tauri::command]
fn save_game_slot(
    services: State<'_, AppServices>,
    slot_id: String,
    state_json: String,
) -> Result<(), String> {
    services
        .storage
        .save_game(&slot_id, &state_json)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn load_game_slot(
    services: State<'_, AppServices>,
    slot_id: String,
) -> Result<Option<String>, String> {
    services
        .storage
        .load_game(&slot_id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn delete_game_slot(
    services: State<'_, AppServices>,
    slot_id: String,
) -> Result<bool, String> {
    services
        .storage
        .delete_game(&slot_id)
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn list_save_slots(services: State<'_, AppServices>) -> Result<Vec<String>, String> {
    services
        .storage
        .list_save_slots()
        .map_err(|e| e.to_string())
}

#[tauri::command]
fn mesh_get_state(services: State<'_, AppServices>) -> Result<MeshSnapshot, String> {
    Ok(services.mesh.snapshot())
}

#[tauri::command]
fn mesh_update_presence(
    services: State<'_, AppServices>,
    callsign: String,
    sf_zone: String,
    physical_sync: bool,
    active_playing: bool,
    sku: String,
    avg_level: u8,
    squad_passphrase: Option<String>,
) -> Result<MeshSnapshot, String> {
    services.mesh.update_presence(
        callsign,
        sf_zone,
        physical_sync,
        active_playing,
        sku,
        avg_level,
        squad_passphrase,
    );
    let _ = services.mesh.create_and_broadcast_chat("PUBLIC_BAY_MESH", "BEACON", "BEACON");
    Ok(services.mesh.snapshot())
}

#[tauri::command]
fn mesh_send_chat(
    services: State<'_, AppServices>,
    channel: String,
    text: String,
    kind: Option<String>,
) -> Result<MeshPacket, String> {
    Ok(services
        .mesh
        .create_and_broadcast_chat(&channel, &text, kind.as_deref().unwrap_or("CHAT")))
}

#[tauri::command]
fn mesh_ingest_ble_packet(
    services: State<'_, AppServices>,
    packet_json: String,
    transport: String,
) -> Result<Option<MeshPacket>, String> {
    Ok(services.mesh.ingest_packet_json(&packet_json, &transport))
}

#[tauri::command]
fn mesh_commit_event_consensus(
    services: State<'_, AppServices>,
    zone_id: String,
    event_title: String,
    reward_id: String,
    peer_ids: Vec<String>,
    shards_json: String,
) -> Result<EventConsensusReceipt, String> {
    Ok(services.mesh.commit_event_consensus(
        &services.storage,
        &zone_id,
        &event_title,
        &reward_id,
        peer_ids,
        &shards_json,
    ))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let db_path = app
                .path()
                .app_data_dir()
                .unwrap_or_else(|_| std::env::temp_dir().join("furries_data"))
                .join("furries.sqlite");
            let storage = Arc::new(
                FurriesStorage::open(&db_path)
                    .unwrap_or_else(|_| FurriesStorage::open_in_memory().expect("mem sqlite")),
            );
            let mesh = FurriesMeshRouter::new();
            mesh.start_udp_mesh_listener();
            app.manage(AppServices { storage, mesh });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            probe_local_ai,
            npc_chat_local,
            get_npc_memory,
            synthesize_local_voice,
            save_game_slot,
            load_game_slot,
            delete_game_slot,
            list_save_slots,
            mesh_get_state,
            mesh_update_presence,
            mesh_send_chat,
            mesh_ingest_ble_packet,
            mesh_commit_event_consensus,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Furries Tauri application");
}
