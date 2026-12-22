# FURRIES — 8-Bit San Francisco Bay Area RPG

An 8-bit mobile RPG built with **Tauri v2 (Rust)** + **React 19 + TypeScript**, designed for **Android** (`android-cli-plugin`), **iOS**, and **Desktop**.

Aliens instantaneously terraformed Earth into a world of Furries and Dungeons—mapped across an **8-bit San Francisco Bay Area**—all monitored and broadcast by a **progressively more Primal AI** (Stages 1 → 8).

## Key Features & Standards Met
- **8-Bit San Francisco Bay Area World**:
  - **11 Hub Settlements**: 2 small towns (*Pacifica Cove*, *Sausalito Dockside*), 8 major cities/islands (*Daly Mesa*, *SF Embarcadero*, *Oakland Merritt*, *Berkeley Canopy*, *San Jose Basin*, *Palo Alto Citadel*, *Alcatraz Atoll*, *SF Twin Peaks*), and 1 endgame tournament hub (*Mt. Tamalpais Apex Spire*).
  - **25 Connecting Bay Routes**: *Skyline Trail*, *Ocean Beach*, *Bay Bridge Span*, *Golden Gate Span*, *Highway 1 Bluffs*, *Dipsea Steps*, etc. featuring tall grass, surf water, one-way ledges, cuttable vines (`HM01 Shred`), and boulders (`HM04 Heave`).
  - **10 Multi-Floor Dungeons**: *Muir Sporewood*, *Sutro Baths Caverns*, *S.S. Jeremiah Terra-Ark*, *Transbay BART Tube* (dark maze requiring `HM05 Flare`), *Coit Ossuary Spire*, *Chinatown Under-Vault*, *Salesforce Prism Tower*, *Farallon Sea-Caves*, *Hunters Point Reactor*, and *Caldecott Victory Conduit*.
- **Progression & Bosses**: 8 Regional Arena Gatekeepers (badges raising obedience caps `Lv.10 → Lv.100` & unlocking HMs), 5-Boss Consecutive Endgame Gauntlet (zero hub returns), 7+1 Rival Vex milestones, 3 Director Kael Syndicate arcs, Palo Alto Fighting Dojo mini-boss, and 4 stationary Legendaries.
- **Entities & Inventory Limits**: **340 Combatant Trainers**, **390 Overworld/Town NPCs** (reusing 28 8-bit PNG sprite sheets), **140 Unique Items** (38 consumables/capture, 27 key, 50 single-use TMs, 5 reusable HMs, 20 relics), hard-capped **20-slot Bag (stack 99)** and **50-slot PC Item Storage**.
- **Creature & Combat Database**: **151 original Furry species** across **15 elemental types**, **13 Apex Red + 13 Feral Cyan SKU exclusives** + trade evolutions, **167 moves** (max 4 active), **6-creature Party**, and **12 × 20 = 240 Bio-Vault storage**.
- **Qwen-SVG + 8-Bit PNG Pipeline**: Crisp nearest-neighbor 8-bit PNG atlases + **151 Qwen-SVG 4-layer animated SVG creatures** (`CodeImage` semantic `<g>` rigs, `CodeVideo` SMIL `<animateTransform>` + CSS keyframes, `CodeLanguage` vector callouts, `CodeAudio` WebAudio 8-bit cries) + live TTS mouth lip-sync.
- **Fundamental Draw 1 — Free-Form Local-AI In-Character NPC Chat**: Every one of the **390 NPCs** chats freely in character using **Transformers.js (WebGPU/WASM ONNX)** or Tauri Rust **Ollama** bridge with persistent per-NPC memory, **ActionGuard** safety validation, and a **24-Voice Local Speech Engine** with 150MB LRU WAV caching and Stage 3–8 Primal AI DSP modulation.
- **Fundamental Draw 2 — Working BLE Mesh Networking Chat & Decentralized Local-AI Convergence Events**:
  - Hardware **Gamepad API** & classic handheld D-Pad exploration is preferred and always available without moving physically.
  - Opting into **Physical SF Bay GPS Sync** while actively playing near other trainers forms a **Bluetooth LE Mesh** (`Android BleMeshBridge.kt` GATT/Advertising, `iOS FurriesBleMeshBridge.swift` CoreBluetooth, `Rust UDP Multicast + Ed25519/AES-256-GCM`).
  - Participating devices' **Local AI** instances compute signed event shards (Lore Coordinator, Encounter Tactician, Top-Tier Reward Forge) via cryptographic consensus to spawn **in-person-only Top-Tier Exclusive Rewards**.

## Playable Web Preview (GitHub Pages)

- **Live Demo**: https://nothm.github.io/furries/
- **Repository**: https://github.com/NotHM/furries
- **Mobile Deployment Guide**: [docs/MOBILE_DEPLOY.md](docs/MOBILE_DEPLOY.md)

```bash
# Build & preview the exact GitHub Pages subpath bundle locally
bun run build:pages
bun run preview:pages   # http://localhost:4173/furries/
```

## Commands

```bash
# Regenerate all 8-bit PNG atlases & 151+ Qwen-SVG animated files
bun run assets:build

# Run unit tests (1,436 assertions), 8-Agent Studio Audit (100/100), and production build
bun run check

# Run Rust Tauri v2 backend tests
cargo test --manifest-path src-tauri/Cargo.toml

# Run desktop Tauri app (auto-connects to local Ollama + macOS 24-voice neural speech + UDP Mesh)
bun run dev           # in terminal 1 (http://localhost:1420)
bun run tauri:dev     # in terminal 2

# Tauri Mobile Developer Tooling (Android & iOS)
bun run mobile:doctor             # Check JDK 17, Android SDK/NDK, Rust targets, Tauri CLI, Xcode & signing
bun run mobile:setup              # Install missing Rust mobile targets & generate local.properties
bun run mobile:android:dev        # Launch Android dev build
bun run mobile:android:apk        # Build debug APK
bun run mobile:android:aab        # Build release Play Store AAB
bun run mobile:android:deploy     # Deploy & launch latest APK via `android run` / `adb`
bun run mobile:android:keystore   # Generate upload keystore & gitignored keystore.properties
bun run mobile:ios:dev            # Launch iOS dev build (requires full Xcode on macOS)
bun run mobile:ios:sim list       # List available iOS simulators
bun run mobile:version 1.1.0 2    # Sync version across JS, Tauri, Rust & Android Gradle
```
