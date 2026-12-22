import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const ROOT = path.resolve(import.meta.dir, '..');
const ANDROID_DIR = path.join(ROOT, 'src-tauri', 'gen', 'android');
const ANDROID_APP_GRADLE = path.join(ANDROID_DIR, 'app', 'build.gradle.kts');
const KEYSTORE_PROPS_PATH = path.join(ANDROID_DIR, 'keystore.properties');
const LOCAL_PROPS_PATH = path.join(ANDROID_DIR, 'local.properties');
const DEFAULT_KEYSTORE_FILE = path.join(ROOT, '.secrets', 'furries-upload.jks');
const TAURI_CONF_PATH = path.join(ROOT, 'src-tauri', 'tauri.conf.json');
const CARGO_TOML_PATH = path.join(ROOT, 'src-tauri', 'Cargo.toml');
const PACKAGE_JSON_PATH = path.join(ROOT, 'package.json');

const ANDROID_TARGETS = [
  'aarch64-linux-android',
  'armv7-linux-android',
  'x86_64-linux-android',
];
const IOS_TARGETS = ['aarch64-apple-ios', 'aarch64-apple-ios-sim'];
const REQUIRED_SDK_PACKAGES = [
  'platforms/android-35',
  'build-tools/35.0.0',
  'ndk/27.0.12077973',
];

type CheckStatus = 'PASS' | 'WARN' | 'FAIL';

interface DoctorCheck {
  label: string;
  status: CheckStatus;
  detail: string;
  fix?: string;
}

function loadEnvMobileFile(): Record<string, string> {
  const envFile = path.join(ROOT, '.env.mobile');
  const out: Record<string, string> = {};
  if (!fs.existsSync(envFile)) return out;
  for (const rawLine of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    const val = line
      .slice(eq + 1)
      .trim()
      .replace(/^['"]|['"]$/g, '');
    out[key] = val;
  }
  return out;
}

function runCapture(
  cmd: string[],
  env?: Record<string, string | undefined>,
  cwd = ROOT
): { ok: boolean; code: number; stdout: string; stderr: string } {
  try {
    const proc = Bun.spawnSync({
      cmd,
      cwd,
      env: env as Record<string, string> | undefined,
      stdout: 'pipe',
      stderr: 'pipe',
    });
    return {
      ok: proc.exitCode === 0,
      code: proc.exitCode ?? 1,
      stdout: new TextDecoder().decode(proc.stdout).trim(),
      stderr: new TextDecoder().decode(proc.stderr).trim(),
    };
  } catch (err) {
    return {
      ok: false,
      code: 127,
      stdout: '',
      stderr: err instanceof Error ? err.message : String(err),
    };
  }
}

function runInherit(
  cmd: string[],
  env: Record<string, string | undefined>,
  cwd = ROOT
): number {
  const proc = Bun.spawnSync({
    cmd,
    cwd,
    env: env as Record<string, string>,
    stdin: 'inherit',
    stdout: 'inherit',
    stderr: 'inherit',
  });
  return proc.exitCode ?? 1;
}

function detectJavaHome(baseEnv: Record<string, string | undefined>): string | undefined {
  const home = os.homedir();
  const candidates = [
    baseEnv.JAVA_HOME,
    path.join(home, '.local', 'jdk17', 'Contents', 'Home'),
    '/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home',
    '/usr/local/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home',
  ].filter((c): c is string => Boolean(c));

  for (const c of candidates) {
    if (fs.existsSync(path.join(c, 'bin', 'java'))) return c;
  }
  if (process.platform === 'darwin') {
    const jh = runCapture(['/usr/libexec/java_home', '-v', '17'], baseEnv);
    if (jh.ok && jh.stdout && fs.existsSync(path.join(jh.stdout, 'bin', 'java'))) {
      return jh.stdout;
    }
  }
  return undefined;
}

function detectAndroidHome(baseEnv: Record<string, string | undefined>): string | undefined {
  const home = os.homedir();
  const candidates = [
    baseEnv.ANDROID_HOME,
    baseEnv.ANDROID_SDK_ROOT,
    path.join(home, 'Library', 'Android', 'sdk'),
    path.join(home, 'Android', 'Sdk'),
  ].filter((c): c is string => Boolean(c));

  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function detectNdkHome(
  androidHome: string | undefined,
  baseEnv: Record<string, string | undefined>
): string | undefined {
  if (baseEnv.NDK_HOME && fs.existsSync(baseEnv.NDK_HOME)) return baseEnv.NDK_HOME;
  if (!androidHome) return undefined;
  const preferred = path.join(androidHome, 'ndk', '27.0.12077973');
  if (fs.existsSync(preferred)) return preferred;
  const ndkRoot = path.join(androidHome, 'ndk');
  if (!fs.existsSync(ndkRoot)) return undefined;
  const entries = fs
    .readdirSync(ndkRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  const latest = entries.at(-1);
  return latest ? path.join(ndkRoot, latest) : undefined;
}

function buildMobileEnv(): {
  env: Record<string, string | undefined>;
  javaHome?: string;
  androidHome?: string;
  ndkHome?: string;
} {
  const fileEnv = loadEnvMobileFile();
  const merged: Record<string, string | undefined> = { ...fileEnv, ...process.env };
  const javaHome = detectJavaHome(merged);
  const androidHome = detectAndroidHome(merged);
  const ndkHome = detectNdkHome(androidHome, merged);
  const home = os.homedir();

  const extraPaths = [
    javaHome ? path.join(javaHome, 'bin') : '',
    androidHome ? path.join(androidHome, 'cmdline-tools', 'latest', 'bin') : '',
    androidHome ? path.join(androidHome, 'platform-tools') : '',
    path.join(home, '.local', 'bin'),
    path.join(home, '.cargo', 'bin'),
    path.join(home, '.bun', 'bin'),
  ].filter(Boolean);

  const currentPath = merged.PATH ?? '';
  merged.PATH = [...extraPaths, currentPath].join(path.delimiter);
  if (javaHome) merged.JAVA_HOME = javaHome;
  if (androidHome) {
    merged.ANDROID_HOME = androidHome;
    merged.ANDROID_SDK_ROOT = androidHome;
  }
  if (ndkHome) merged.NDK_HOME = ndkHome;

  return { env: merged, javaHome, androidHome, ndkHome };
}

function findCommand(name: string, env: Record<string, string | undefined>): string | undefined {
  const res = runCapture(['which', name], env);
  return res.ok && res.stdout ? res.stdout.split('\n')[0] : undefined;
}

function getTauriRunner(env: Record<string, string | undefined>): {
  cmdPrefix: string[];
  label: string;
} {
  const cargoTauri = runCapture(['cargo', 'tauri', '--version'], env);
  if (cargoTauri.ok) {
    return { cmdPrefix: ['cargo', 'tauri'], label: `cargo-tauri (${cargoTauri.stdout})` };
  }
  const tauriBin = findCommand('tauri', env);
  if (tauriBin) {
    const ver = runCapture([tauriBin, '--version'], env);
    return { cmdPrefix: [tauriBin], label: `tauri (${ver.stdout || tauriBin})` };
  }
  return {
    cmdPrefix: ['bunx', '--bun', '@tauri-apps/cli'],
    label: 'bunx @tauri-apps/cli (fallback)',
  };
}

function hasAndroidSigningConfig(env: Record<string, string | undefined>): boolean {
  if (fs.existsSync(KEYSTORE_PROPS_PATH)) return true;
  return Boolean(
    env.ANDROID_KEYSTORE_PATH &&
      env.ANDROID_KEYSTORE_PASSWORD &&
      env.ANDROID_KEY_ALIAS &&
      env.ANDROID_KEY_PASSWORD
  );
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function findFilesByExt(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...findFilesByExt(full, exts));
    } else if (exts.some((e) => entry.name.endsWith(e))) {
      results.push(full);
    }
  }
  return results;
}

function runDoctor(): number {
  const { env, javaHome, androidHome, ndkHome } = buildMobileEnv();
  const checks: DoctorCheck[] = [];

  // Bun
  const bunVer = runCapture(['bun', '--version'], env);
  checks.push({
    label: 'Bun Runtime',
    status: bunVer.ok ? 'PASS' : 'FAIL',
    detail: bunVer.ok ? `v${bunVer.stdout}` : 'not found',
  });

  // Rust / Cargo
  const cargoVer = runCapture(['cargo', '--version'], env);
  checks.push({
    label: 'Rust / Cargo',
    status: cargoVer.ok ? 'PASS' : 'FAIL',
    detail: cargoVer.ok ? cargoVer.stdout : 'not found',
    fix: cargoVer.ok ? undefined : 'curl --proto "=https" --tlsv1.2 -sSf https://sh.rustup.rs | sh',
  });

  // Rustup Targets
  const targetsRes = runCapture(['rustup', 'target', 'list', '--installed'], env);
  const installedTargets = targetsRes.ok
    ? targetsRes.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    : [];
  const missingAndroidTargets = ANDROID_TARGETS.filter((t) => !installedTargets.includes(t));
  const missingIosTargets = IOS_TARGETS.filter((t) => !installedTargets.includes(t));
  checks.push({
    label: 'Rust Android Targets',
    status: missingAndroidTargets.length === 0 ? 'PASS' : 'WARN',
    detail:
      missingAndroidTargets.length === 0
        ? ANDROID_TARGETS.join(', ')
        : `missing: ${missingAndroidTargets.join(', ')}`,
    fix: missingAndroidTargets.length
      ? `bun run mobile:setup  (or: rustup target add ${missingAndroidTargets.join(' ')})`
      : undefined,
  });
  if (process.platform === 'darwin') {
    checks.push({
      label: 'Rust iOS Targets',
      status: missingIosTargets.length === 0 ? 'PASS' : 'WARN',
      detail:
        missingIosTargets.length === 0
          ? IOS_TARGETS.join(', ')
          : `missing: ${missingIosTargets.join(', ')}`,
      fix: missingIosTargets.length
        ? `bun run mobile:setup  (or: rustup target add ${missingIosTargets.join(' ')})`
        : undefined,
    });
  }

  // Tauri CLI
  const cargoTauri = runCapture(['cargo', 'tauri', '--version'], env);
  const tauriBin = findCommand('tauri', env);
  checks.push({
    label: 'Tauri CLI',
    status: cargoTauri.ok || Boolean(tauriBin) ? 'PASS' : 'WARN',
    detail: cargoTauri.ok
      ? `cargo-tauri ${cargoTauri.stdout}`
      : tauriBin
      ? `tauri ${tauriBin}`
      : 'not installed globally (commands will use bunx @tauri-apps/cli)',
    fix:
      cargoTauri.ok || Boolean(tauriBin)
        ? undefined
        : 'cargo install tauri-cli --version "^2" --locked',
  });

  // JDK 17
  if (javaHome) {
    const jv = runCapture([path.join(javaHome, 'bin', 'java'), '-version'], env);
    const firstLine = (jv.stderr || jv.stdout).split(/\r?\n/)[0] || javaHome;
    checks.push({
      label: 'JDK 17',
      status: firstLine.includes('"17.') || firstLine.includes(' 17') ? 'PASS' : 'WARN',
      detail: `${firstLine} (${javaHome})`,
    });
  } else {
    checks.push({
      label: 'JDK 17',
      status: 'FAIL',
      detail: 'not found',
      fix: 'Install Temurin/OpenJDK 17 or set JAVA_HOME in .env.mobile',
    });
  }

  // Android SDK / Build-Tools / Platform 35 / NDK / adb
  checks.push({
    label: 'ANDROID_HOME',
    status: androidHome ? 'PASS' : 'FAIL',
    detail: androidHome ?? 'not found',
    fix: androidHome ? undefined : 'Install Android SDK or set ANDROID_HOME in .env.mobile',
  });

  const hasPlatform35 = Boolean(
    androidHome && fs.existsSync(path.join(androidHome, 'platforms', 'android-35'))
  );
  const hasBuildTools35 = Boolean(
    androidHome && fs.existsSync(path.join(androidHome, 'build-tools', '35.0.0'))
  );
  checks.push({
    label: 'Android SDK 35 + Build-Tools',
    status: hasPlatform35 && hasBuildTools35 ? 'PASS' : 'WARN',
    detail: `android-35=${hasPlatform35 ? 'ok' : 'missing'}, build-tools/35.0.0=${hasBuildTools35 ? 'ok' : 'missing'}`,
    fix:
      hasPlatform35 && hasBuildTools35
        ? undefined
        : 'android sdk install platforms/android-35 build-tools/35.0.0',
  });

  checks.push({
    label: 'Android NDK',
    status: ndkHome ? 'PASS' : 'WARN',
    detail: ndkHome ?? 'not found',
    fix: ndkHome ? undefined : 'android sdk install ndk/27.0.12077973',
  });

  const adbPath = findCommand('adb', env);
  checks.push({
    label: 'adb (platform-tools)',
    status: adbPath ? 'PASS' : 'WARN',
    detail: adbPath ?? 'not found on PATH',
    fix: adbPath ? undefined : 'android sdk install platform-tools',
  });

  // Google android CLI
  const androidCliPath = findCommand('android', env);
  const androidCliVer = androidCliPath ? runCapture([androidCliPath, '--version'], env) : null;
  checks.push({
    label: 'Google android CLI',
    status: androidCliPath ? 'PASS' : 'WARN',
    detail: androidCliPath
      ? `${androidCliVer?.stdout || 'installed'} (${androidCliPath})`
      : 'not found',
    fix: androidCliPath
      ? undefined
      : 'curl -fsSL https://dl.google.com/android/cli/latest/darwin_arm64/install.sh | bash',
  });

  // Android Release Signing
  const signed = hasAndroidSigningConfig(env);
  checks.push({
    label: 'Android Release Keystore',
    status: signed ? 'PASS' : 'WARN',
    detail: signed
      ? fs.existsSync(KEYSTORE_PROPS_PATH)
        ? 'configured via src-tauri/gen/android/keystore.properties'
        : 'configured via environment variables'
      : 'not configured (debug builds work; required for signed release/Play Store)',
    fix: signed ? undefined : 'bun run mobile:android:keystore',
  });

  // macOS Xcode / iOS
  if (process.platform === 'darwin') {
    const xcs = runCapture(['xcode-select', '-p'], env);
    const fullXcode = xcs.ok && xcs.stdout.includes('Xcode.app');
    const xcb = fullXcode ? runCapture(['xcodebuild', '-version'], env) : null;
    const simctl = fullXcode ? runCapture(['xcrun', 'simctl', 'list', 'devices', 'available'], env) : null;
    checks.push({
      label: 'Xcode (iOS Builds)',
      status: fullXcode ? 'PASS' : 'WARN',
      detail: fullXcode
        ? `${xcb?.stdout.replace(/\s+/g, ' ') || xcs.stdout} (simctl=${simctl?.ok ? 'ok' : 'unavailable'})`
        : `${xcs.stdout || 'not configured'} (Command Line Tools only; full Xcode required for iOS)`,
      fix: fullXcode
        ? undefined
        : 'Install Xcode from the App Store, then run: sudo xcode-select -s /Applications/Xcode.app/Contents/Developer',
    });
  }

  console.log('\nFurries Tauri Mobile Toolchain Doctor');
  console.log('=====================================');
  const pad = Math.max(...checks.map((c) => c.label.length));
  for (const c of checks) {
    const badge = c.status === 'PASS' ? '[PASS]' : c.status === 'WARN' ? '[WARN]' : '[FAIL]';
    console.log(`${badge} ${c.label.padEnd(pad)}  ${c.detail}`);
    if (c.fix) {
      console.log(`       -> fix: ${c.fix}`);
    }
  }

  const fails = checks.filter((c) => c.status === 'FAIL').length;
  const warns = checks.filter((c) => c.status === 'WARN').length;
  console.log(`\nSummary: ${checks.length - fails - warns} passed, ${warns} warning(s), ${fails} failure(s).\n`);
  return fails > 0 ? 1 : 0;
}

function runSetup(args: string[]): number {
  const { env, androidHome } = buildMobileEnv();
  const skipSdk = args.includes('--skip-sdk');

  const targets = process.platform === 'darwin' ? [...ANDROID_TARGETS, ...IOS_TARGETS] : ANDROID_TARGETS;
  const installedRes = runCapture(['rustup', 'target', 'list', '--installed'], env);
  const installed = installedRes.ok
    ? installedRes.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    : [];
  const missingTargets = targets.filter((t) => !installed.includes(t));

  if (missingTargets.length > 0) {
    console.log(`Installing Rust mobile targets: ${missingTargets.join(', ')}`);
    const code = runInherit(['rustup', 'target', 'add', ...missingTargets], env);
    if (code !== 0) return code;
  } else {
    console.log('All Rust mobile targets already installed.');
  }

  if (androidHome) {
    fs.mkdirSync(ANDROID_DIR, { recursive: true });
    const escapedSdkDir = androidHome.replace(/\\/g, '\\\\');
    const localPropsContent = `# Auto-generated by scripts/mobile.ts setup\nsdk.dir=${escapedSdkDir}\n`;
    fs.writeFileSync(LOCAL_PROPS_PATH, localPropsContent, 'utf8');
    console.log(`Updated ${path.relative(ROOT, LOCAL_PROPS_PATH)} -> sdk.dir=${androidHome}`);

    if (!skipSdk) {
      const missingPkgs = REQUIRED_SDK_PACKAGES.filter(
        (pkg) => !fs.existsSync(path.join(androidHome, pkg))
      );
      if (missingPkgs.length > 0) {
        const androidBin = findCommand('android', env);
        if (androidBin) {
          console.log(`Installing missing Android SDK packages: ${missingPkgs.join(', ')}`);
          const code = runInherit([androidBin, 'sdk', 'install', ...missingPkgs], env);
          if (code !== 0) return code;
        } else {
          console.warn(
            `Missing Android SDK packages (${missingPkgs.join(', ')}), but Google android CLI was not found.`
          );
        }
      } else {
        console.log('Required Android SDK packages already present.');
      }
    }
  } else {
    console.warn('ANDROID_HOME not found; skipping local.properties and Android SDK install.');
  }

  console.log('Mobile setup complete. Run `bun run mobile:doctor` to verify.');
  return 0;
}

function runAndroidDev(args: string[]): number {
  const { env } = buildMobileEnv();
  const tauri = getTauriRunner(env);
  console.log(`Starting Android dev via ${tauri.label}...`);
  return runInherit([...tauri.cmdPrefix, 'android', 'dev', ...args], env);
}

function runAndroidBuild(args: string[]): number {
  const { env } = buildMobileEnv();
  const isRelease = args.includes('--release');
  const isAab = args.includes('--aab');
  const targetIdx = args.indexOf('--target');
  const targetArg = targetIdx !== -1 ? args[targetIdx + 1] : undefined;

  if (isRelease && !hasAndroidSigningConfig(env)) {
    console.warn(
      'Warning: No Android release keystore configured. Building unsigned release artifact.\n' +
        'Run `bun run mobile:android:keystore` to configure Play Store/upload signing.'
    );
  }

  console.log('Building web frontend bundle (`bun run build`)...');
  const webCode = runInherit(['bun', 'run', 'build'], env);
  if (webCode !== 0) return webCode;

  const tauri = getTauriRunner(env);
  const cmd = [...tauri.cmdPrefix, 'android', 'build'];
  cmd.push(isAab ? '--aab' : '--apk');
  if (!isRelease) cmd.push('--debug');
  if (targetArg && targetArg !== 'all') {
    cmd.push('--target', targetArg);
  }

  console.log(`Building Android ${isAab ? 'AAB' : 'APK'} (${isRelease ? 'release' : 'debug'}) via ${tauri.label}...`);
  const code = runInherit(cmd, env);
  if (code !== 0) return code;

  const outDir = path.join(ANDROID_DIR, 'app', 'build', 'outputs');
  const artifacts = findFilesByExt(outDir, ['.apk', '.aab']);
  if (artifacts.length > 0) {
    console.log('\nBuilt Android artifacts:');
    for (const file of artifacts) {
      const stat = fs.statSync(file);
      console.log(`  - ${path.relative(ROOT, file)} (${formatBytes(stat.size)})`);
    }
  }
  return 0;
}

function runAndroidDeploy(args: string[]): number {
  const { env } = buildMobileEnv();
  const isRelease = args.includes('--release');
  const devIdx = args.indexOf('--device');
  const device = devIdx !== -1 ? args[devIdx + 1] : undefined;

  const outDir = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk');
  const apks = findFilesByExt(outDir, ['.apk']).sort((a, b) => {
    const aRel = a.includes('release');
    const bRel = b.includes('release');
    if (isRelease && aRel !== bRel) return aRel ? -1 : 1;
    if (!isRelease && aRel !== bRel) return aRel ? 1 : -1;
    return fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs;
  });

  if (apks.length === 0) {
    console.error('No built APK found. Run `bun run mobile:android:apk` first.');
    return 1;
  }

  const apk = apks[0];
  console.log(`Deploying ${path.relative(ROOT, apk)}...`);

  const androidBin = findCommand('android', env);
  if (androidBin) {
    runInherit([androidBin, 'describe', `--project_dir=${path.relative(ROOT, ANDROID_DIR)}`], env);
    const runArgs = [androidBin, 'run', `--apks=${apk}`];
    if (device) runArgs.push(`--device=${device}`);
    const code = runInherit(runArgs, env);
    if (code === 0) return 0;
    console.warn('`android run` failed; falling back to adb install...');
  }

  const adbBin = findCommand('adb', env);
  if (!adbBin) {
    console.error('Neither `android` CLI nor `adb` succeeded / was found on PATH.');
    return 1;
  }
  const adbArgs = device ? [adbBin, '-s', device, 'install', '-r', apk] : [adbBin, 'install', '-r', apk];
  return runInherit(adbArgs, env);
}

function runAndroidEmulators(args: string[]): number {
  const { env } = buildMobileEnv();
  const androidBin = findCommand('android', env);
  if (!androidBin) {
    console.error('Google `android` CLI not found on PATH.');
    return 1;
  }
  const sub = args[0] ?? 'list';
  if (sub === 'info') {
    return runInherit([androidBin, 'info'], env);
  }
  return runInherit([androidBin, 'emulator', ...args.slice(args[0] ? 0 : 1)], env);
}

async function runAndroidKeystore(): Promise<number> {
  const { env, javaHome } = buildMobileEnv();
  const keytool = javaHome ? path.join(javaHome, 'bin', 'keytool') : findCommand('keytool', env);
  if (!keytool) {
    console.error('`keytool` not found. Ensure JDK 17 is installed and JAVA_HOME is set.');
    return 1;
  }

  const interactive = process.stdin.isTTY && !env.ANDROID_KEYSTORE_PASSWORD;
  let storePassword = env.ANDROID_KEYSTORE_PASSWORD ?? '';
  let keyAlias = env.ANDROID_KEY_ALIAS ?? 'furries-upload';
  let keyPassword = env.ANDROID_KEY_PASSWORD ?? '';
  let dname = env.ANDROID_KEY_DNAME ?? 'CN=Furries, OU=Mobile, O=Furries Studio, L=San Francisco, ST=CA, C=US';
  const keystorePath = path.resolve(env.ANDROID_KEYSTORE_PATH || DEFAULT_KEYSTORE_FILE);

  if (interactive) {
    const rl = readline.createInterface({ input, output });
    try {
      keyAlias = (await rl.question(`Key alias [${keyAlias}]: `)).trim() || keyAlias;
      storePassword = (await rl.question('Keystore password (min 6 chars): ')).trim();
      keyPassword = (await rl.question('Key password (blank = same as keystore): ')).trim() || storePassword;
      dname = (await rl.question(`Certificate DN [${dname}]: `)).trim() || dname;
    } finally {
      rl.close();
    }
  } else if (!keyPassword) {
    keyPassword = storePassword;
  }

  if (storePassword.length < 6) {
    console.error('Keystore password must be at least 6 characters (or set ANDROID_KEYSTORE_PASSWORD).');
    return 1;
  }

  fs.mkdirSync(path.dirname(keystorePath), { recursive: true });
  const genCode = runInherit(
    [
      keytool,
      '-genkeypair',
      '-v',
      '-keystore',
      keystorePath,
      '-alias',
      keyAlias,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '10000',
      '-storepass',
      storePassword,
      '-keypass',
      keyPassword,
      '-dname',
      dname,
    ],
    env
  );
  if (genCode !== 0) return genCode;

  const relStore = path.relative(ANDROID_DIR, keystorePath).replace(/\\/g, '/');
  const props = [
    '# Local Android upload signing config (gitignored; do not commit!)',
    `storeFile=${relStore}`,
    `storePassword=${storePassword}`,
    `keyAlias=${keyAlias}`,
    `keyPassword=${keyPassword}`,
    '',
  ].join('\n');
  fs.writeFileSync(KEYSTORE_PROPS_PATH, props, 'utf8');
  console.log(`\nCreated keystore: ${path.relative(ROOT, keystorePath)}`);
  console.log(`Wrote signing config: ${path.relative(ROOT, KEYSTORE_PROPS_PATH)}`);
  console.log('Both files are gitignored. Back up your keystore securely.');
  return 0;
}

function ensureFullXcode(env: Record<string, string | undefined>): boolean {
  if (process.platform !== 'darwin') {
    console.error('iOS builds and simulators require macOS with Xcode.');
    return false;
  }
  const xcs = runCapture(['xcode-select', '-p'], env);
  if (!xcs.ok || !xcs.stdout.includes('Xcode.app')) {
    console.error(
      'Full Xcode is not currently selected (found: ' + (xcs.stdout || 'none') + ').\n' +
        'Install Xcode from the Mac App Store, then run:\n' +
        '  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer\n' +
        '  sudo xcodebuild -license accept'
    );
    return false;
  }
  return true;
}

function runIosDev(args: string[]): number {
  const { env } = buildMobileEnv();
  if (!ensureFullXcode(env)) return 1;
  const tauri = getTauriRunner(env);
  return runInherit([...tauri.cmdPrefix, 'ios', 'dev', ...args], env);
}

function runIosBuild(args: string[]): number {
  const { env } = buildMobileEnv();
  if (!ensureFullXcode(env)) return 1;
  const webCode = runInherit(['bun', 'run', 'build'], env);
  if (webCode !== 0) return webCode;
  const isRelease = args.includes('--release');
  const tauri = getTauriRunner(env);
  const cmd = [...tauri.cmdPrefix, 'ios', 'build'];
  if (!isRelease) cmd.push('--debug');
  return runInherit(cmd, env);
}

function runIosSim(args: string[]): number {
  const { env } = buildMobileEnv();
  if (!ensureFullXcode(env)) return 1;
  const sub = args[0] ?? 'list';
  if (sub === 'list') {
    return runInherit(['xcrun', 'simctl', 'list', 'devices', 'available'], env);
  }
  return runInherit(['xcrun', 'simctl', ...args], env);
}

function runVersion(args: string[]): number {
  const semver = args[0];
  const versionCodeArg = args[1];
  if (!semver || !/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(semver)) {
    console.error('Usage: bun run mobile:version <semver> [androidVersionCode]');
    console.error('Example: bun run mobile:version 1.1.0 2');
    return 1;
  }

  // package.json
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, 'utf8')) as Record<string, unknown>;
  pkg.version = semver;
  fs.writeFileSync(PACKAGE_JSON_PATH, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

  // src-tauri/tauri.conf.json
  const tauriConf = JSON.parse(fs.readFileSync(TAURI_CONF_PATH, 'utf8')) as Record<string, unknown>;
  tauriConf.version = semver;
  fs.writeFileSync(TAURI_CONF_PATH, `${JSON.stringify(tauriConf, null, 2)}\n`, 'utf8');

  // src-tauri/Cargo.toml
  let cargo = fs.readFileSync(CARGO_TOML_PATH, 'utf8');
  cargo = cargo.replace(/^version\s*=\s*"[^"]+"/m, `version = "${semver}"`);
  fs.writeFileSync(CARGO_TOML_PATH, cargo, 'utf8');

  // src-tauri/gen/android/app/build.gradle.kts
  let gradle = fs.readFileSync(ANDROID_APP_GRADLE, 'utf8');
  gradle = gradle.replace(/versionName\s*=\s*"[^"]+"/, `versionName = "${semver}"`);
  let nextCode = versionCodeArg ? Number(versionCodeArg) : NaN;
  if (!Number.isInteger(nextCode) || nextCode < 1) {
    const match = gradle.match(/versionCode\s*=\s*(\d+)/);
    nextCode = match ? Number(match[1]) + 1 : 1;
  }
  gradle = gradle.replace(/versionCode\s*=\s*\d+/, `versionCode = ${nextCode}`);
  fs.writeFileSync(ANDROID_APP_GRADLE, gradle, 'utf8');

  console.log(`Synced version -> ${semver} (Android versionCode=${nextCode}) across:`);
  console.log('  - package.json');
  console.log('  - src-tauri/tauri.conf.json');
  console.log('  - src-tauri/Cargo.toml');
  console.log('  - src-tauri/gen/android/app/build.gradle.kts');
  return 0;
}

function printHelp() {
  console.log(`Furries Tauri Mobile CLI
Usage: bun scripts/mobile.ts <command> [args]

Commands:
  doctor                          Check Bun, Rust targets, Tauri CLI, JDK 17, Android SDK/NDK, Xcode & signing
  setup [--skip-sdk]              Install missing Rust mobile targets, write local.properties, install SDK pkgs
  android:dev [args...]           Launch Tauri Android dev build on emulator/device
  android:build [--release] [--aab] [--target <arch>]
                                  Build frontend + Android APK/AAB (default: debug APK)
  android:deploy [--release] [--device <serial>]
                                  Install and launch the latest built APK via android CLI or adb
  android:emulators [args...]     Manage AVDs (default: list)
  android:keystore                Generate upload keystore & gitignored keystore.properties
  ios:dev [args...]               Launch Tauri iOS dev build (macOS + full Xcode)
  ios:build [--release]           Build frontend + iOS app (macOS + full Xcode)
  ios:sim [list|...]              List/control available iOS simulators (macOS + full Xcode)
  version <semver> [versionCode]  Sync version across package.json, tauri.conf.json, Cargo.toml & Gradle`);
}

const [, , command, ...rest] = process.argv;

switch (command) {
  case 'doctor':
    process.exit(runDoctor());
  case 'setup':
    process.exit(runSetup(rest));
  case 'android:dev':
    process.exit(runAndroidDev(rest));
  case 'android:build':
    process.exit(runAndroidBuild(rest));
  case 'android:deploy':
    process.exit(runAndroidDeploy(rest));
  case 'android:emulators':
    process.exit(runAndroidEmulators(rest));
  case 'android:keystore':
    process.exit(await runAndroidKeystore());
  case 'ios:dev':
    process.exit(runIosDev(rest));
  case 'ios:build':
    process.exit(runIosBuild(rest));
  case 'ios:sim':
    process.exit(runIosSim(rest));
  case 'version':
    process.exit(runVersion(rest));
  default:
    printHelp();
    process.exit(command && command !== 'help' && command !== '--help' ? 1 : 0);
}
