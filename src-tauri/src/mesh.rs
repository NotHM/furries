use crate::storage::FurriesStorage;
use base64::Engine;
use chrono::Utc;
use ring::aead::{Aad, LessSafeKey, Nonce, UnboundKey, AES_256_GCM};
use ring::digest;
use ring::rand::{SecureRandom, SystemRandom};
use ring::signature::{Ed25519KeyPair, KeyPair};
use serde::{Deserialize, Serialize};
use socket2::{Domain, Protocol, Socket, Type};
use std::collections::{HashMap, HashSet, VecDeque};
use std::net::{Ipv4Addr, SocketAddr, SocketAddrV4};
use std::sync::{Arc, Mutex};
use tokio::net::UdpSocket;

pub const MESH_MULTICAST_ADDR: Ipv4Addr = Ipv4Addr::new(239, 255, 70, 82);
pub const MESH_UDP_PORT: u16 = 47082;
const DEFAULT_TTL: u8 = 5;
const MAX_SEEN_IDS: usize = 2048;
const MAX_STORE_FORWARD: usize = 64;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MeshPeer {
    pub peer_id: String,
    pub callsign: String,
    pub sf_zone: String,
    pub rssi: i32,
    pub hops: u8,
    pub transport: String,
    pub last_seen_ms: i64,
    pub physical_sync: bool,
    pub active_playing: bool,
    pub sku: String,
    pub avg_level: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MeshPacket {
    pub packet_id: String,
    pub sender_id: String,
    pub callsign: String,
    pub sf_zone: String,
    pub channel: String,
    pub ttl: u8,
    pub hops: u8,
    pub encrypted: bool,
    pub verified: bool,
    pub text: String,
    pub ciphertext_b64: Option<String>,
    pub nonce_b64: Option<String>,
    pub signature_hex: String,
    pub timestamp_ms: i64,
    pub kind: String, // CHAT | BEACON | EVENT_SHARD | TRADE_SIGNAL
    pub physical_sync: bool,
    pub active_playing: bool,
    pub sku: String,
    pub avg_level: u8,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MeshSnapshot {
    pub node_id: String,
    pub callsign: String,
    pub sf_zone: String,
    pub mesh_active: bool,
    pub udp_bound: bool,
    pub peers: Vec<MeshPeer>,
    pub messages: Vec<MeshPacket>,
    pub seen_packet_count: usize,
    pub relayed_count: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct EventConsensusReceipt {
    pub consensus_hash: String,
    pub quorum_peers: Vec<String>,
    pub coordinator_node_id: String,
    pub signature_hex: String,
    pub verified: bool,
}

struct MeshInner {
    callsign: String,
    sf_zone: String,
    physical_sync: bool,
    active_playing: bool,
    sku: String,
    avg_level: u8,
    squad_passphrase: String,
    mesh_active: bool,
    udp_bound: bool,
    peers: HashMap<String, MeshPeer>,
    messages: VecDeque<MeshPacket>,
    seen_ids: HashSet<String>,
    seen_order: VecDeque<String>,
    relayed_count: u64,
}

pub struct FurriesMeshRouter {
    pub node_id: String,
    keypair: Ed25519KeyPair,
    rng: SystemRandom,
    inner: Mutex<MeshInner>,
    udp_socket: Mutex<Option<Arc<UdpSocket>>>,
}

impl FurriesMeshRouter {
    pub fn new() -> Arc<Self> {
        let rng = SystemRandom::new();
        let pkcs8 = Ed25519KeyPair::generate_pkcs8(&rng).expect("ed25519 keygen");
        let keypair = Ed25519KeyPair::from_pkcs8(pkcs8.as_ref()).expect("ed25519 load");
        let pub_hash = digest::digest(&digest::SHA256, keypair.public_key().as_ref());
        let node_id = format!("sf_{}", &hex::encode(pub_hash.as_ref())[..12]);

        Arc::new(Self {
            node_id,
            keypair,
            rng,
            inner: Mutex::new(MeshInner {
                callsign: "BayTrainer".to_string(),
                sf_zone: "Pacifica Cove".to_string(),
                physical_sync: false,
                active_playing: true,
                sku: "APEX_RED".to_string(),
                avg_level: 5,
                squad_passphrase: "SF-BAY-MESH-DEFAULT".to_string(),
                mesh_active: true,
                udp_bound: false,
                peers: HashMap::new(),
                messages: VecDeque::with_capacity(MAX_STORE_FORWARD),
                seen_ids: HashSet::new(),
                seen_order: VecDeque::with_capacity(MAX_SEEN_IDS),
                relayed_count: 0,
            }),
            udp_socket: Mutex::new(None),
        })
    }

    fn derive_aes_key(passphrase: &str) -> LessSafeKey {
        let hash = digest::digest(&digest::SHA256, passphrase.as_bytes());
        let unbound = UnboundKey::new(&AES_256_GCM, hash.as_ref()).expect("aes256 key");
        LessSafeKey::new(unbound)
    }

    pub fn encrypt_payload(&self, plaintext: &str, passphrase: &str) -> (String, String) {
        let key = Self::derive_aes_key(passphrase);
        let mut nonce_bytes = [0u8; 12];
        let _ = self.rng.fill(&mut nonce_bytes);
        let nonce = Nonce::assume_unique_for_key(nonce_bytes);
        let mut in_out = plaintext.as_bytes().to_vec();
        key.seal_in_place_append_tag(nonce, Aad::empty(), &mut in_out)
            .expect("aes-gcm seal");
        (
            base64::engine::general_purpose::STANDARD.encode(in_out),
            base64::engine::general_purpose::STANDARD.encode(nonce_bytes),
        )
    }

    pub fn decrypt_payload(ciphertext_b64: &str, nonce_b64: &str, passphrase: &str) -> Option<String> {
        let key = Self::derive_aes_key(passphrase);
        let mut buf = base64::engine::general_purpose::STANDARD.decode(ciphertext_b64).ok()?;
        let nb = base64::engine::general_purpose::STANDARD.decode(nonce_b64).ok()?;
        if nb.len() != 12 {
            return None;
        }
        let mut arr = [0u8; 12];
        arr.copy_from_slice(&nb);
        let plain = key
            .open_in_place(Nonce::assume_unique_for_key(arr), Aad::empty(), &mut buf)
            .ok()?;
        String::from_utf8(plain.to_vec()).ok()
    }

    fn sign_packet_fields(&self, packet_id: &str, sender_id: &str, channel: &str, body: &str) -> String {
        let msg = format!("{}|{}|{}|{}", packet_id, sender_id, channel, body);
        let sig = self.keypair.sign(msg.as_bytes());
        hex::encode(sig.as_ref())
    }

    pub fn start_udp_mesh_listener(self: &Arc<Self>) {
        let router = Arc::clone(self);
        tokio::spawn(async move {
            let bind_res: anyhow::Result<UdpSocket> = (|| {
                let sock = Socket::new(Domain::IPV4, Type::DGRAM, Some(Protocol::UDP))?;
                sock.set_reuse_address(true)?;
                #[cfg(unix)]
                let _ = sock.set_reuse_port(true);
                sock.set_nonblocking(true)?;
                let addr = SocketAddrV4::new(Ipv4Addr::UNSPECIFIED, MESH_UDP_PORT);
                sock.bind(&addr.into())?;
                let std_udp: std::net::UdpSocket = sock.into();
                let _ = std_udp.join_multicast_v4(&MESH_MULTICAST_ADDR, &Ipv4Addr::UNSPECIFIED);
                let _ = std_udp.set_multicast_loop_v4(true);
                Ok(UdpSocket::from_std(std_udp)?)
            })();

            let Ok(udp) = bind_res else {
                return;
            };
            let udp = Arc::new(udp);
            {
                *router.udp_socket.lock().unwrap() = Some(Arc::clone(&udp));
                router.inner.lock().unwrap().udp_bound = true;
            }

            let mut buf = vec![0u8; 8192];
            loop {
                match udp.recv_from(&mut buf).await {
                    Ok((len, _src)) => {
                        if let Ok(json) = std::str::from_utf8(&buf[..len]) {
                            let _ = router.ingest_packet_json(json, "LAN_MESH_UDP");
                        }
                    }
                    Err(_) => {
                        tokio::time::sleep(std::time::Duration::from_millis(200)).await;
                    }
                }
            }
        });
    }

    pub fn update_presence(
        &self,
        callsign: String,
        sf_zone: String,
        physical_sync: bool,
        active_playing: bool,
        sku: String,
        avg_level: u8,
        squad_passphrase: Option<String>,
    ) {
        let mut st = self.inner.lock().unwrap();
        st.callsign = callsign;
        st.sf_zone = sf_zone;
        st.physical_sync = physical_sync;
        st.active_playing = active_playing;
        st.sku = sku;
        st.avg_level = avg_level;
        if let Some(p) = squad_passphrase {
            if !p.trim().is_empty() {
                st.squad_passphrase = p;
            }
        }
    }

    pub fn create_and_broadcast_chat(
        &self,
        channel: &str,
        text: &str,
        kind: &str,
    ) -> MeshPacket {
        let (callsign, sf_zone, physical_sync, active_playing, sku, avg_level, pass) = {
            let st = self.inner.lock().unwrap();
            (
                st.callsign.clone(),
                st.sf_zone.clone(),
                st.physical_sync,
                st.active_playing,
                st.sku.clone(),
                st.avg_level,
                st.squad_passphrase.clone(),
            )
        };

        let mut rand_bytes = [0u8; 8];
        let _ = self.rng.fill(&mut rand_bytes);
        let packet_id = format!("pkt_{}_{}", Utc::now().timestamp_millis(), hex::encode(rand_bytes));
        let encrypted = channel == "SQUAD_ENCRYPTED";

        let (wire_text, ciphertext_b64, nonce_b64) = if encrypted {
            let (ct, nb) = self.encrypt_payload(text, &pass);
            ("[AES-256-GCM Encrypted Squad Msg]".to_string(), Some(ct), Some(nb))
        } else {
            (text.to_string(), None, None)
        };

        let body_for_sig = ciphertext_b64.as_deref().unwrap_or(&wire_text);
        let signature_hex = self.sign_packet_fields(&packet_id, &self.node_id, channel, body_for_sig);

        let pkt = MeshPacket {
            packet_id: packet_id.clone(),
            sender_id: self.node_id.clone(),
            callsign,
            sf_zone,
            channel: channel.to_string(),
            ttl: DEFAULT_TTL,
            hops: 0,
            encrypted,
            verified: true,
            text: text.to_string(), // local display plaintext
            ciphertext_b64,
            nonce_b64,
            signature_hex,
            timestamp_ms: Utc::now().timestamp_millis(),
            kind: kind.to_string(),
            physical_sync,
            active_playing,
            sku,
            avg_level,
        };

        // Mark seen & append to store-and-forward log
        {
            let mut st = self.inner.lock().unwrap();
            st.seen_ids.insert(packet_id.clone());
            st.seen_order.push_back(packet_id);
            if kind != "BEACON" {
                st.messages.push_back(pkt.clone());
                while st.messages.len() > MAX_STORE_FORWARD {
                    st.messages.pop_front();
                }
            }
        }

        // Send wire-safe version (without cleartext if encrypted!) across UDP multicast mesh
        let mut wire_pkt = pkt.clone();
        if encrypted {
            wire_pkt.text = wire_text;
        }
        self.send_udp_packet(&wire_pkt);
        pkt
    }

    fn send_udp_packet(&self, pkt: &MeshPacket) {
        let maybe_sock = self.udp_socket.lock().unwrap().clone();
        if let Some(sock) = maybe_sock {
            if let Ok(json) = serde_json::to_vec(pkt) {
                let target = SocketAddr::V4(SocketAddrV4::new(MESH_MULTICAST_ADDR, MESH_UDP_PORT));
                tokio::spawn(async move {
                    let _ = sock.send_to(&json, target).await;
                });
            }
        }
    }

    /// Managed-Flooding Ingest: deduplicates by packet_id, updates peer table, decrypts Squad
    /// packets if key matches, and relays packets with TTL > 1!
    pub fn ingest_packet_json(&self, raw_json: &str, transport: &str) -> Option<MeshPacket> {
        let mut pkt: MeshPacket = serde_json::from_str(raw_json).ok()?;
        if pkt.sender_id == self.node_id {
            return None;
        }

        let mut should_relay = false;
        let relay_pkt: Option<MeshPacket>;

        {
            let mut st = self.inner.lock().unwrap();
            // Always refresh peer presence even on duplicates
            st.peers.insert(
                pkt.sender_id.clone(),
                MeshPeer {
                    peer_id: pkt.sender_id.clone(),
                    callsign: pkt.callsign.clone(),
                    sf_zone: pkt.sf_zone.clone(),
                    rssi: -52 - (pkt.hops as i32 * 8),
                    hops: pkt.hops,
                    transport: transport.to_string(),
                    last_seen_ms: Utc::now().timestamp_millis(),
                    physical_sync: pkt.physical_sync,
                    active_playing: pkt.active_playing,
                    sku: pkt.sku.clone(),
                    avg_level: pkt.avg_level,
                },
            );

            if st.seen_ids.contains(&pkt.packet_id) {
                return None;
            }
            st.seen_ids.insert(pkt.packet_id.clone());
            st.seen_order.push_back(pkt.packet_id.clone());
            while st.seen_order.len() > MAX_SEEN_IDS {
                if let Some(old) = st.seen_order.pop_front() {
                    st.seen_ids.remove(&old);
                }
            }

            if pkt.encrypted {
                if let (Some(ct), Some(nb)) = (&pkt.ciphertext_b64, &pkt.nonce_b64) {
                    if let Some(dec) = Self::decrypt_payload(ct, nb, &st.squad_passphrase) {
                        pkt.text = dec;
                    }
                }
            }

            if pkt.kind != "BEACON" {
                st.messages.push_back(pkt.clone());
                while st.messages.len() > MAX_STORE_FORWARD {
                    st.messages.pop_front();
                }
            }

            if pkt.ttl > 1 {
                should_relay = true;
                st.relayed_count += 1;
                let mut forwarded = pkt.clone();
                forwarded.ttl -= 1;
                forwarded.hops = forwarded.hops.saturating_add(1);
                if forwarded.encrypted {
                    forwarded.text = "[AES-256-GCM Encrypted Squad Msg]".to_string();
                }
                relay_pkt = Some(forwarded);
            } else {
                relay_pkt = None;
            }
        }

        if should_relay {
            if let Some(fwd) = relay_pkt {
                self.send_udp_packet(&fwd);
            }
        }
        Some(pkt)
    }

    pub fn snapshot(&self) -> MeshSnapshot {
        let st = self.inner.lock().unwrap();
        let now = Utc::now().timestamp_millis();
        let peers = st
            .peers
            .values()
            .filter(|p| now - p.last_seen_ms < 180_000)
            .cloned()
            .collect();
        MeshSnapshot {
            node_id: self.node_id.clone(),
            callsign: st.callsign.clone(),
            sf_zone: st.sf_zone.clone(),
            mesh_active: st.mesh_active,
            udp_bound: st.udp_bound,
            peers,
            messages: st.messages.iter().cloned().collect(),
            seen_packet_count: st.seen_ids.len(),
            relayed_count: st.relayed_count,
        }
    }

    pub fn commit_event_consensus(
        &self,
        storage: &Arc<FurriesStorage>,
        zone_id: &str,
        event_title: &str,
        reward_id: &str,
        peer_ids: Vec<String>,
        shards_json: &str,
    ) -> EventConsensusReceipt {
        let mut sorted = peer_ids;
        if !sorted.contains(&self.node_id) {
            sorted.push(self.node_id.clone());
        }
        sorted.sort();
        sorted.dedup();
        let coordinator_node_id = sorted
            .first()
            .cloned()
            .unwrap_or_else(|| self.node_id.clone());
        let preimage = format!(
            "{}|{}|{}|{}|{}",
            zone_id,
            event_title,
            reward_id,
            sorted.join(","),
            shards_json
        );
        let consensus_hash = hex::encode(digest::digest(&digest::SHA256, preimage.as_bytes()).as_ref());
        let signature_hex = hex::encode(self.keypair.sign(consensus_hash.as_bytes()).as_ref());
        let verified = sorted.len() >= 2;
        if verified {
            let peers_json = serde_json::to_string(&sorted).unwrap_or_else(|_| "[]".to_string());
            let _ = storage.record_mesh_event(
                &consensus_hash,
                zone_id,
                event_title,
                reward_id,
                &peers_json,
                &signature_hex,
            );
        }
        EventConsensusReceipt {
            consensus_hash,
            quorum_peers: sorted,
            coordinator_node_id,
            signature_hex,
            verified,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_ble_mesh_encryption_dedup_and_ttl_relay() {
        let node_a = FurriesMeshRouter::new();
        let node_b = FurriesMeshRouter::new();
        node_a.update_presence(
            "SF_Alice".into(),
            "SF Embarcadero".into(),
            true,
            true,
            "APEX_RED".into(),
            24,
            Some("BAY-SECRET-99".into()),
        );
        node_b.update_presence(
            "Oak_Bob".into(),
            "SF Embarcadero".into(),
            true,
            true,
            "FERAL_CYAN".into(),
            26,
            Some("BAY-SECRET-99".into()),
        );

        let pkt = node_a.create_and_broadcast_chat("SQUAD_ENCRYPTED", "Meet by Pier 39 for Rift!", "CHAT");
        assert!(pkt.encrypted);
        assert!(pkt.ciphertext_b64.is_some());

        // Wire transfer simulates BLE GATT packet (no cleartext!)
        let mut wire = pkt.clone();
        wire.text = "[AES-256-GCM Encrypted Squad Msg]".into();
        let wire_json = serde_json::to_string(&wire).unwrap();

        let received = node_b.ingest_packet_json(&wire_json, "BLE_GATT").unwrap();
        assert_eq!(received.text, "Meet by Pier 39 for Rift!");
        assert_eq!(node_b.snapshot().peers.len(), 1);
        assert_eq!(node_b.snapshot().relayed_count, 1);

        // Duplicate packet must be deduplicated cleanly
        assert!(node_b.ingest_packet_json(&wire_json, "BLE_GATT").is_none());
    }
}
