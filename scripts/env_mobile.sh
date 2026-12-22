#!/usr/bin/env bash
# Source this file before Android/iOS Tauri builds:
#   source scripts/env_mobile.sh

_furries_root="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")/.." && pwd)"

if [[ -f "$_furries_root/.env.mobile" ]]; then
  set -a
  # shellcheck disable=SC1090
  source "$_furries_root/.env.mobile"
  set +a
fi

# Auto-detect JDK 17
if [[ -z "${JAVA_HOME:-}" || ! -d "${JAVA_HOME:-}" ]]; then
  if [[ -d "$HOME/.local/jdk17/Contents/Home" ]]; then
    export JAVA_HOME="$HOME/.local/jdk17/Contents/Home"
  elif command -v /usr/libexec/java_home >/dev/null 2>&1 && /usr/libexec/java_home -v 17 >/dev/null 2>&1; then
    export JAVA_HOME="$(/usr/libexec/java_home -v 17)"
  elif [[ -d "/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" ]]; then
    export JAVA_HOME="/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
  elif [[ -d "/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home" ]]; then
    export JAVA_HOME="/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
  fi
fi

# Auto-detect Android SDK
if [[ -z "${ANDROID_HOME:-}" || ! -d "${ANDROID_HOME:-}" ]]; then
  if [[ -d "$HOME/Library/Android/sdk" ]]; then
    export ANDROID_HOME="$HOME/Library/Android/sdk"
  elif [[ -d "$HOME/Android/Sdk" ]]; then
    export ANDROID_HOME="$HOME/Android/Sdk"
  fi
fi
export ANDROID_SDK_ROOT="${ANDROID_HOME:-}"

# Auto-detect NDK (prefer 27.0.12077973, fallback to latest installed)
if [[ -n "${ANDROID_HOME:-}" && ( -z "${NDK_HOME:-}" || ! -d "${NDK_HOME:-}" ) ]]; then
  if [[ -d "$ANDROID_HOME/ndk/27.0.12077973" ]]; then
    export NDK_HOME="$ANDROID_HOME/ndk/27.0.12077973"
  elif [[ -d "$ANDROID_HOME/ndk" ]]; then
    _latest_ndk="$(ls -1 "$ANDROID_HOME/ndk" 2>/dev/null | sort -V | tail -n 1 || true)"
    if [[ -n "$_latest_ndk" && -d "$ANDROID_HOME/ndk/$_latest_ndk" ]]; then
      export NDK_HOME="$ANDROID_HOME/ndk/$_latest_ndk"
    fi
  fi
fi

export PATH="${JAVA_HOME:+$JAVA_HOME/bin:}${ANDROID_HOME:+$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/platform-tools:}$HOME/.local/bin:$HOME/.cargo/bin:$HOME/.bun/bin:$PATH"

echo "Furries Mobile Env Ready:"
echo "  JAVA_HOME=${JAVA_HOME:-<not found>}"
echo "  ANDROID_HOME=${ANDROID_HOME:-<not found>}"
echo "  NDK_HOME=${NDK_HOME:-<not found>}"
