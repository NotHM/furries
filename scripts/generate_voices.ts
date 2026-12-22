import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { buildVoiceScriptCatalog, type VoicePreloadTier } from './voice/voiceScriptCatalog';

/**
 * Local AI Character Voice Batch Generator
 * Uses ALREADY-INSTALLED Ollama `phonon:latest` (or optional `lfm3-audio:latest`)
 * and transcodes 24kHz PCM WAV -> compact universal mono MP3 (36 kbps) for instant
 * offline/static playback on desktop, mobile, and GitHub Pages!
 *
 * Flags:
 *   --force              Regenerate every clip even if cached hash matches
 *   --only=<prefix>      Generate only clip IDs starting with <prefix>
 *   --model=<name>       Ollama TTS model (default: phonon:latest)
 *   --dry-run            Print catalog count & skip synthesis
 */

const OLLAMA_URL = process.env.OLLAMA_HOST || 'http://localhost:11434';
const args = process.argv.slice(2);
const force = args.includes('--force');
const dryRun = args.includes('--dry-run');
const onlyArg = args.find((a) => a.startsWith('--only='))?.slice(7);
const modelArg = args.find((a) => a.startsWith('--model='))?.slice(8) || 'phonon:latest';

const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio/voices');
const MANIFEST_PATH = path.join(OUT_DIR, 'manifest.json');
const TMP_DIR = path.resolve('/tmp/furries_voice_build');

export interface ManifestClip {
  id: string;
  file: string;
  speaker: string;
  voiceProfileId: string;
  phononVoice: string;
  text: string;
  textKey: string;
  zoneIds: string[];
  preloadTier: VoicePreloadTier;
  bytes: number;
  hash: string;
}

export interface VoiceManifest {
  version: number;
  model: string;
  generatedAt: string;
  clipCount: number;
  totalBytes: number;
  clips: Record<string, ManifestClip>;
  textIndex: Record<string, string>; // normalized text -> clipId
}

function normalizeTextKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 140);
}

function computeHash(model: string, voice: string, text: string, fx: boolean): string {
  return crypto
    .createHash('sha256')
    .update(`${model}|${voice}|${fx ? 'fx' : 'dry'}|${text}`)
    .digest('hex')
    .slice(0, 16);
}

async function synthesizeToWav(model: string, voice: string, text: string, wavPath: string) {
  const resp = await fetch(`${OLLAMA_URL}/v1/audio/speech`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      input: text,
      voice,
      response_format: 'wav',
    }),
  });
  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Ollama TTS failed (${resp.status}): ${errText.slice(0, 200)}`);
  }
  const buf = Buffer.from(await resp.arrayBuffer());
  if (buf.length < 1000) throw new Error(`Tiny/empty WAV (${buf.length} bytes)`);
  fs.writeFileSync(wavPath, buf);
}

function transcodeWavToMp3(wavPath: string, mp3Path: string, isRadioFx: boolean) {
  const af = isRadioFx
    ? 'silenceremove=start_periods=1:start_threshold=-45dB,highpass=f=180,lowpass=f=5400,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-17:TP=-2'
    : 'silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-16:TP=-2';
  execFileSync(
    'ffmpeg',
    ['-y', '-i', wavPath, '-af', af, '-ac', '1', '-ar', '24000', '-b:a', '36k', mp3Path],
    { stdio: 'pipe' }
  );
}

async function main() {
  const catalog = buildVoiceScriptCatalog().filter((e) => !onlyArg || e.id.startsWith(onlyArg));
  console.log(`Voice catalog: ${catalog.length} clips (model=${modelArg}, ollama=${OLLAMA_URL})`);
  if (dryRun) {
    console.log('Dry run complete. Sample:', catalog.slice(0, 3).map((c) => `${c.id} [${c.phononVoice}]`));
    return;
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });

  // Load existing manifest for incremental caching
  let existing: VoiceManifest | null = null;
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      existing = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8')) as VoiceManifest;
    } catch {
      existing = null;
    }
  }

  const clips: Record<string, ManifestClip> = { ...(existing?.clips ?? {}) };
  let generated = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < catalog.length; i++) {
    const entry = catalog[i];
    const hash = computeHash(modelArg, entry.phononVoice, entry.text, Boolean(entry.isRadioFx));
    const file = `${entry.id}.mp3`;
    const mp3Path = path.join(OUT_DIR, file);
    const prev = clips[entry.id];

    if (!force && prev && prev.hash === hash && fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 500) {
      skipped++;
      continue;
    }

    const wavPath = path.join(TMP_DIR, `${entry.id}.wav`);
    try {
      await synthesizeToWav(modelArg, entry.phononVoice, entry.text, wavPath);
      transcodeWavToMp3(wavPath, mp3Path, Boolean(entry.isRadioFx));
      const bytes = fs.statSync(mp3Path).size;
      clips[entry.id] = {
        id: entry.id,
        file,
        speaker: entry.speaker,
        voiceProfileId: entry.voiceProfileId,
        phononVoice: entry.phononVoice,
        text: entry.text,
        textKey: normalizeTextKey(entry.text),
        zoneIds: entry.zoneIds,
        preloadTier: entry.preloadTier,
        bytes,
        hash,
      };
      generated++;
      if (generated % 10 === 0 || i === catalog.length - 1) {
        console.log(`  [${i + 1}/${catalog.length}] generated=${generated} skipped=${skipped} failed=${failed} (${entry.id}: ${(bytes / 1024).toFixed(1)} KB)`);
      }
    } catch (err) {
      failed++;
      console.warn(`  WARN [${entry.id}] (${entry.phononVoice}):`, (err as Error).message);
    } finally {
      if (fs.existsSync(wavPath)) fs.unlinkSync(wavPath);
    }
  }

  // Build text lookup index for instant auto-matching in speakNpcLine()
  const textIndex: Record<string, string> = {};
  let totalBytes = 0;
  for (const clip of Object.values(clips)) {
    totalBytes += clip.bytes;
    if (clip.textKey) textIndex[clip.textKey] = clip.id;
  }

  const manifest: VoiceManifest = {
    version: 1,
    model: modelArg,
    generatedAt: new Date().toISOString(),
    clipCount: Object.keys(clips).length,
    totalBytes,
    clips,
    textIndex,
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
  console.log(
    `Done! ${manifest.clipCount} clips in manifest (${(totalBytes / (1024 * 1024)).toFixed(2)} MB total). generated=${generated} skipped=${skipped} failed=${failed}`
  );
  if (failed > 0 && manifest.clipCount === 0) process.exit(1);
}

main();
