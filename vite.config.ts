import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const execFileAsync = promisify(execFile);
const host = process.env.TAURI_DEV_HOST;

const ALLOWED_HUMAN_MACOS_VOICES = new Set([
  'Samantha',
  'Daniel',
  'Karen',
  'Moira',
  'Tessa',
  'Rishi',
]);

const ttsWavCache = new Map<string, Buffer>();

function applyWarmBroadcastMastering(wav: Buffer, primalStage: number): Buffer {
  if (primalStage < 4 || wav.length <= 48) return wav;
  const out = Buffer.from(wav);
  let offset = 44;
  for (let i = 12; i < out.length - 8; i++) {
    if (
      out[i] === 0x64 &&
      out[i + 1] === 0x61 &&
      out[i + 2] === 0x74 &&
      out[i + 3] === 0x61
    ) {
      offset = i + 8;
      break;
    }
  }
  const intensity = Math.max(0, Math.min(1, (primalStage - 3) / 5));
  const totalSamples = Math.floor((out.length - offset) / 2);
  const dry = new Float32Array(totalSamples);
  for (let i = 0; i < totalSamples; i++) {
    dry[i] = out.readInt16LE(offset + i * 2) / 32768;
  }
  const delaySamples = 1320; // ~55ms subtle stadium PA slapback
  const echoMix = 0.08 + intensity * 0.1;
  const drive = 1.08 + intensity * 0.15;
  for (let i = 0; i < totalSamples; i++) {
    let s = dry[i];
    if (i >= delaySamples) s += dry[i - delaySamples] * echoMix;
    const warm = Math.tanh(s * drive) * 0.94;
    const clamped = Math.max(-32767, Math.min(32767, Math.round(warm * 32767)));
    out.writeInt16LE(clamped, offset + i * 2);
  }
  return out;
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>);
      } catch {
        resolve({});
      }
    });
    req.on('error', () => resolve({}));
  });
}

function ollamaHttpRequest(
  reqPath: string,
  method: 'GET' | 'POST',
  bodyObj?: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  return new Promise((resolve) => {
    const payload = bodyObj ? JSON.stringify(bodyObj) : undefined;
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: 11434,
        path: reqPath,
        method,
        timeout: 14000,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
            }
          : undefined,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (c: Buffer) => chunks.push(c));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
            resolve({ ok: (res.statusCode ?? 500) < 400, status: res.statusCode ?? 500, data: parsed });
          } catch {
            resolve({ ok: false, status: res.statusCode ?? 500, data: {} });
          }
        });
      }
    );
    req.on('error', () => resolve({ ok: false, status: 503, data: {} }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ ok: false, status: 504, data: {} });
    });
    if (payload) req.write(payload);
    req.end();
  });
}

function pickPreferredOllamaModel(models: string[]): string | null {
  const hints = ['lfm2.5-1.2b', 'gemma-3-1b', 'llama-3.2-1b', 'lfm3-1.7b', 'qwen4'];
  for (const h of hints) {
    const found = models.find((m) => m.toLowerCase().includes(h));
    if (found) return found;
  }
  return models[0] ?? null;
}

function furriesLocalDevBridgePlugin(): Plugin {
  return {
    name: 'furries-local-voice-and-llm-bridge',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0] ?? '';

        if (url === '/api/local-ai-probe' && req.method === 'GET') {
          const tags = await ollamaHttpRequest('/api/tags', 'GET');
          const models = Array.isArray(tags.data?.models)
            ? (tags.data.models as Array<{ name?: string }>)
                .map((m) => m.name ?? '')
                .filter(Boolean)
            : [];
          const selectedModel = pickPreferredOllamaModel(models);
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ollamaAvailable: tags.ok && models.length > 0,
              selectedModel,
              availableModels: models,
              localTtsAvailable: process.platform === 'darwin',
            })
          );
          return;
        }

        if (url === '/api/local-llm' && req.method === 'POST') {
          const body = await readJsonBody(req);
          const systemPrompt = String(body.systemPrompt ?? '');
          const userPrompt = String(body.userPrompt ?? body.userMessage ?? '');
          const tags = await ollamaHttpRequest('/api/tags', 'GET');
          const models = Array.isArray(tags.data?.models)
            ? (tags.data.models as Array<{ name?: string }>)
                .map((m) => m.name ?? '')
                .filter(Boolean)
            : [];
          const model = pickPreferredOllamaModel(models);
          if (!model) {
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, fallback: true, reason: 'Local Ollama offline — using Persona/Transformers.js' }));
            return;
          }

          const chat = await ollamaHttpRequest('/api/chat', 'POST', {
            model,
            stream: false,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            options: { num_predict: 120, temperature: 0.78 },
          });

          const reply =
            typeof (chat.data?.message as { content?: string } | undefined)?.content === 'string'
              ? ((chat.data.message as { content: string }).content).trim()
              : '';
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: Boolean(reply),
              reply,
              modelUsed: `Local Ollama (${model.split('/').pop()})`,
            })
          );
          return;
        }

        if (url === '/api/local-tts' && req.method === 'POST') {
          if (process.platform !== 'darwin') {
            res.statusCode = 501;
            res.end('Local macOS TTS unavailable on non-mac host');
            return;
          }
          const body = await readJsonBody(req);
          const rawText = String(body.text ?? '')
            .replace(/[`$\\]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 420);
          if (!rawText) {
            res.statusCode = 400;
            res.end('Empty text');
            return;
          }
          const reqVoice = String(body.macosVoice ?? 'Daniel');
          const safeVoice = ALLOWED_HUMAN_MACOS_VOICES.has(reqVoice) ? reqVoice : 'Daniel';
          const primalStage = Number(body.primalStage ?? 0) || 0;
          const cacheKey = crypto
            .createHash('sha256')
            .update(`${safeVoice}|${primalStage}|${rawText}`)
            .digest('hex');

          let wavBuf = ttsWavCache.get(cacheKey);
          if (!wavBuf) {
            const tmpPath = path.join(os.tmpdir(), `furries_dev_tts_${cacheKey.slice(0, 14)}.wav`);
            try {
              await execFileAsync(
                'say',
                [
                  '-v',
                  safeVoice,
                  '--file-format=WAVE',
                  '--data-format=LEI16@24000',
                  '-o',
                  tmpPath,
                  rawText,
                ],
                { timeout: 10000 }
              );
              const rawWav = await fs.readFile(tmpPath);
              await fs.unlink(tmpPath).catch(() => undefined);
              wavBuf = applyWarmBroadcastMastering(rawWav, primalStage);
              if (ttsWavCache.size > 120) {
                const oldest = ttsWavCache.keys().next().value;
                if (oldest) ttsWavCache.delete(oldest);
              }
              ttsWavCache.set(cacheKey, wavBuf);
            } catch (err) {
              await fs.unlink(tmpPath).catch(() => undefined);
              res.statusCode = 500;
              res.end(`TTS failed: ${String(err)}`);
              return;
            }
          }

          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('X-Furries-Voice', safeVoice);
          res.setHeader('Cache-Control', 'no-store');
          res.end(wavBuf);
          return;
        }

        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), furriesLocalDevBridgePlugin()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || '0.0.0.0',
    hmr: host
      ? {
          protocol: 'ws',
          host,
          port: 1421,
        }
      : undefined,
  },
  envPrefix: ['VITE_', 'TAURI_ENV_*'],
  build: {
    target: process.env.TAURI_ENV_PLATFORM === 'windows' ? 'chrome105' : 'safari15',
    minify: !process.env.TAURI_ENV_DEBUG ? 'esbuild' : false,
    sourcemap: !!process.env.TAURI_ENV_DEBUG,
  },
});
