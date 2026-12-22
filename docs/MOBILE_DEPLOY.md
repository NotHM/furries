# Furries Mobile Deployment & GitHub Pages Guide

This guide covers previewing the playable web demo on **GitHub Pages** and building/deploying native **Android** and **iOS** builds with **Tauri v2** using the unified `scripts/mobile.ts` CLI.

---

## Live Web Demo (GitHub Pages)

- **Live Preview**: https://nothm.github.io/furries/
- **Repository**: https://github.com/NotHM/furries
- **Auto-Deploy**: Pushes to `main` trigger [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml).

### Test the exact GitHub Pages subpath locally

```bash
bun run build:pages
bun run preview:pages
# Opens at http://localhost:4173/furries/
```

Notes for static web hosting:
- `vite.config.ts` uses `base: './'` and `QwenSvgView.tsx` resolves SVGs via `import.meta.env.BASE_URL`, so all 151 species, 29 actors, 140 items, 46 locations, and portraits load properly under `/furries/`.
- Dev-only `/api/local-*` endpoints (local Ollama/macOS `say`) are gated behind `import.meta.env.DEV`, preventing 404 console errors in production.
- Audio falls back automatically to WebAudio chiptune music, Qwen-SVG CodeAudio cries, and browser Web Speech API.
- Cross-tab `BroadcastChannel` BLE Mesh relay still works when you open two tabs of the demo side by side.

---

## Tauri Mobile Developer Tooling

All commands auto-detect `JAVA_HOME` (JDK 17), `ANDROID_HOME`, `NDK_HOME`, and `.env.mobile` overrides.

### 1. Check your toolchain

```bash
bun run mobile:doctor
```

Checks:
- Bun, Rust/Cargo, Tauri CLI (`cargo-tauri` or `bunx @tauri-apps/cli`)
- Installed `rustup` mobile targets (Android + iOS)
- JDK 17, `ANDROID_HOME`, `platforms/android-35`, `build-tools/35.0.0`, `ndk/27.0.12077973`, `adb`
- Google `android` CLI
- Android release keystore signing status
- Full Xcode & `xcrun simctl` (on macOS)

### 2. Install missing Rust targets & configure `local.properties`

```bash
bun run mobile:setup
# Or skip Android SDK installs if already installed:
bun run mobile:setup --skip-sdk
```

You can also load the environment into your shell manually:

```bash
source scripts/env_mobile.sh
```

Copy `.env.mobile.example` to `.env.mobile` (gitignored) if you want custom paths, `TAURI_DEV_HOST`, or `APPLE_DEVELOPMENT_TEAM`.

---

## Android Workflow

```bash
# Manage Android Virtual Devices (AVDs)
bun run mobile:android:emulators list

# Run live dev app on emulator or USB device
bun run mobile:android:dev

# Build debug APK
bun run mobile:android:apk

# Deploy & launch latest APK (uses `android run`, falls back to `adb install -r`)
bun run mobile:android:deploy

# Generate upload keystore & gitignored src-tauri/gen/android/keystore.properties
bun run mobile:android:keystore

# Build signed release APK or Play Store AAB
bun run mobile:android:apk:release
bun run mobile:android:aab
```

### Android Release Signing

`src-tauri/gen/android/app/build.gradle.kts` reads signing credentials automatically from either:
1. `src-tauri/gen/android/keystore.properties` (see `keystore.properties.example`), **or**
2. Environment variables: `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.

Debug builds and unsigned release builds work without a keystore.

---

## iOS Workflow (macOS)

Requires **full Xcode** (not just Command Line Tools):

```bash
sudo xcode-select -s /Applications/Xcode.app/Contents/Developer
sudo xcodebuild -license accept
```

Then:

```bash
# List available iOS simulators
bun run mobile:ios:sim list

# Run live dev app on simulator or device
bun run mobile:ios:dev

# Build iOS app bundle (add --release for release)
bun run mobile:ios:build
```

---

## Version Sync Across All Platforms

Bump `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `src-tauri/gen/android/app/build.gradle.kts` (`versionName` & `versionCode`) in one command:

```bash
bun run mobile:version 1.1.0 2
```

---

## GitHub Actions Mobile CI

[`.github/workflows/mobile-build.yml`](../.github/workflows/mobile-build.yml) can be triggered manually from the Actions tab (`workflow_dispatch`) or automatically on tags matching `v*`.

Optional repository secrets for signed Android CI release builds:
- `ANDROID_KEYSTORE_BASE64` (base64-encoded `.jks` file)
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`
