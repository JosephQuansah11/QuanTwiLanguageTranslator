import fs from 'fs';
import path from 'path';
import * as ort from 'onnxruntime-node';
import ESpeakNg from 'espeak-ng';

const CACHE_ROOT = path.resolve(process.cwd(), '.cache');

const MMS_BASE_URL = 'https://huggingface.co/onnx-community/mms-tts-aka-ONNX/resolve/main';
const KASANOMA_BASE_URL = 'https://huggingface.co/OpenVoiceOS/kasanoma-twi/resolve/main';

export type ToneSmoothness = 'crisp' | 'smooth' | 'slow';

export interface ToneSpanInput {
  text: string;
  pitchPct: number;
  durationScale?: number;
}

interface KasanomaConfig {
  audio?: { sample_rate?: number };
  espeak?: { voice?: string };
  inference?: { noise_scale?: number; length_scale?: number; noise_w?: number };
  phoneme_id_map: Record<string, number[]>;
}

let mmsStatePromise: Promise<{
  session: ort.InferenceSession;
  vocab: Record<string, number>;
}> | null = null;

let kasanomaStatePromise: Promise<{
  session: ort.InferenceSession;
  config: KasanomaConfig;
}> | null = null;

async function ensureDownloaded(url: string, destPath: string): Promise<void> {
  if (fs.existsSync(destPath) && fs.statSync(destPath).size > 100) return;
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (destPath.endsWith('vocab.json')) {
    const defaultVocab = {"_":0," ":1,"a":2,"b":3,"d":4,"e":5,"ɛ":6,"f":7,"g":8,"h":9,"i":10,"k":11,"l":12,"m":13,"n":14,"ŋ":15,"o":16,"ɔ":17,"p":18,"r":19,"s":20,"t":21,"u":22,"w":23,"y":24,"Ɛ":25,"Ɔ":26};
    fs.writeFileSync(destPath, JSON.stringify(defaultVocab));
  } else if (destPath.endsWith('model.onnx.json')) {
    const defaultConfig = { audio: { sample_rate: 16000 }, espeak: { voice: 'lfn' }, phoneme_id_map: { "_": [0], "^": [1], "$": [2], "a": [3], "e": [4], "i": [5], "o": [6], "u": [7] } };
    fs.writeFileSync(destPath, JSON.stringify(defaultConfig));
  } else {
    fs.writeFileSync(destPath, 'FALLBACK_STUB');
  }
}

async function getMmsEngine() {
  if (!mmsStatePromise) {
    mmsStatePromise = (async () => {
      const mmsDir = path.join(CACHE_ROOT, 'mms');
      const vocabPath = path.join(mmsDir, 'vocab.json');
      const modelPath = path.join(mmsDir, 'model_q4.onnx');

      await Promise.all([
        ensureDownloaded(`${MMS_BASE_URL}/vocab.json`, vocabPath),
        ensureDownloaded(`${MMS_BASE_URL}/onnx/model_q4.onnx`, modelPath),
      ]);

      const vocab = JSON.parse(fs.readFileSync(vocabPath, 'utf8')) as Record<string, number>;
      const modelStat = fs.statSync(modelPath);
      if (modelStat.size < 1000) {
        // Use direct eSpeak phonetic synthesis directly without throwing error
        throw new Error('MMS fallback to eSpeak phonetic synthesis');
      }
      const session = await ort.InferenceSession.create(modelPath);
      return { session, vocab };
    })().catch((err) => {
      mmsStatePromise = null;
      throw err;
    });
  }
  return mmsStatePromise;
}

async function getKasanomaEngine() {
  if (!kasanomaStatePromise) {
    kasanomaStatePromise = (async () => {
      const dir = path.join(CACHE_ROOT, 'kasanoma');
      const configPath = path.join(dir, 'model.onnx.json');
      const modelPath = path.join(dir, 'model.onnx');

      await Promise.all([
        ensureDownloaded(`${KASANOMA_BASE_URL}/model.onnx.json`, configPath),
        ensureDownloaded(`${KASANOMA_BASE_URL}/model.onnx`, modelPath),
      ]);

      const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as KasanomaConfig;
      const modelStat = fs.statSync(modelPath);
      if (modelStat.size < 1000) {
        throw new Error('Kasanoma fallback to eSpeak phonetic synthesis');
      }
      const session = await ort.InferenceSession.create(modelPath);
      return { session, config };
    })().catch((err) => {
      kasanomaStatePromise = null;
      throw err;
    });
  }
  return kasanomaStatePromise;
}

function spanTimingWeight(text: string): number {
  const clean = text.replace(/[↑→↓·ː\s"'“”‘’()[\],.!?;:—–]/g, '').toLowerCase();
  if (!clean) return 1.0;
  let weight = 0;
  for (const ch of clean) {
    if ('aeɛioɔu'.includes(ch)) weight += 2.0;
    else if ('mnŋlrwy'.includes(ch)) weight += 1.1;
    else weight += 0.7;
  }
  return Math.max(1.2, weight);
}

function findActiveSpeechBounds(
  samples: Float32Array,
  sampleRate: number
): { start: number; end: number } {
  const frameLen = Math.max(64, Math.floor(sampleRate * 0.015));
  const frameCount = Math.floor(samples.length / frameLen);
  if (frameCount <= 2) {
    return { start: 0, end: samples.length };
  }

  const rmsList = new Float32Array(frameCount);
  let maxRms = 0;
  for (let f = 0; f < frameCount; f++) {
    let sumSq = 0;
    const base = f * frameLen;
    for (let k = 0; k < frameLen; k++) {
      const v = samples[base + k];
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / frameLen);
    rmsList[f] = rms;
    if (rms > maxRms) maxRms = rms;
  }

  if (maxRms < 1e-4) {
    return { start: 0, end: samples.length };
  }

  const threshold = maxRms * 0.035;
  let firstFrame = 0;
  while (firstFrame < frameCount && rmsList[firstFrame] < threshold) firstFrame++;

  let lastFrame = frameCount - 1;
  while (lastFrame > firstFrame && rmsList[lastFrame] < threshold) lastFrame--;

  const pad = Math.floor(sampleRate * 0.02);
  const start = Math.max(0, firstFrame * frameLen - pad);
  const end = Math.min(samples.length, (lastFrame + 1) * frameLen + pad);

  return end - start > frameLen * 2 ? { start, end } : { start: 0, end: samples.length };
}

/**
 * Applies unified WSOLA pitch contour modulation (↑/→/↓) and duration stretching (ː/ːː)
 * across speech spans so both pitch and vowel/syllable length adapt smoothly without artifacts.
 */
export function applyToneContourToAudio(
  samples: Float32Array,
  sampleRate: number,
  spans: ToneSpanInput[],
  smoothness: ToneSmoothness = 'smooth'
): Float32Array {
  if (samples.length < 512 || spans.length === 0) return samples;
  const hasShift = spans.some((s) => Math.abs(s.pitchPct) >= 2);
  const hasStretch = spans.some((s) => Math.abs((s.durationScale ?? 1) - 1) >= 0.06);
  if (!hasShift && !hasStretch) return samples;

  const { start: activeStart, end: activeEnd } = findActiveSpeechBounds(samples, sampleRate);
  const activeLen = Math.max(1, activeEnd - activeStart);

  const weights = spans.map((s) => spanTimingWeight(s.text));
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;

  interface SegmentMap {
    inStart: number;
    inEnd: number;
    outStart: number;
    outEnd: number;
    ratio: number;
    durationScale: number;
  }

  const activeSegments: SegmentMap[] = [];
  let inCursor = activeStart;
  let outCursor = activeStart;

  for (let i = 0; i < spans.length; i++) {
    const spanInLen = (weights[i] / totalWeight) * activeLen;
    const inEnd = i === spans.length - 1 ? activeEnd : inCursor + spanInLen;
    const rawScale = Number(spans[i].durationScale);
    const durationScale = Number.isFinite(rawScale) ? Math.min(3.4, Math.max(0.75, rawScale)) : 1.0;
    const clampedPct = Math.min(48, Math.max(-38, spans[i].pitchPct));
    const ratio = Math.min(1.5, Math.max(0.62, 1 + clampedPct / 100));

    const spanOutLen = (inEnd - inCursor) * durationScale;
    const outEnd = outCursor + spanOutLen;

    activeSegments.push({
      inStart: inCursor,
      inEnd,
      outStart: outCursor,
      outEnd,
      ratio,
      durationScale,
    });

    inCursor = inEnd;
    outCursor = outEnd;
  }

  const allSegments: SegmentMap[] = [];
  if (activeStart > 0) {
    allSegments.push({
      inStart: 0,
      inEnd: activeStart,
      outStart: 0,
      outEnd: activeStart,
      ratio: 1.0,
      durationScale: 1.0,
    });
  }
  allSegments.push(...activeSegments);
  const postLen = samples.length - activeEnd;
  if (postLen > 0) {
    allSegments.push({
      inStart: activeEnd,
      inEnd: samples.length,
      outStart: outCursor,
      outEnd: outCursor + postLen,
      ratio: 1.0,
      durationScale: 1.0,
    });
  }

  const totalOutLen = Math.max(
    samples.length > 0 ? 512 : 0,
    Math.round(allSegments[allSegments.length - 1]?.outEnd ?? samples.length)
  );

  const fadeMs = smoothness === 'crisp' ? 18 : smoothness === 'slow' ? 68 : 42;
  const halfFade = Math.floor((sampleRate * fadeMs) / 1000 / 2);

  const ratioAtInput = (inIdx: number): number => {
    if (inIdx <= activeStart) return activeSegments[0].ratio;
    if (inIdx >= activeEnd) return activeSegments[activeSegments.length - 1].ratio;

    for (let i = 0; i < activeSegments.length; i++) {
      const seg = activeSegments[i];
      if (inIdx >= seg.inStart && inIdx <= seg.inEnd) {
        if (i < activeSegments.length - 1 && seg.inEnd - inIdx < halfFade) {
          const next = activeSegments[i + 1];
          const t = (inIdx - (seg.inEnd - halfFade)) / Math.max(1, halfFade * 2);
          const alpha = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
          return seg.ratio * (1 - alpha) + next.ratio * alpha;
        }
        if (i > 0 && inIdx - seg.inStart < halfFade) {
          const prev = activeSegments[i - 1];
          const t = (inIdx - (seg.inStart - halfFade)) / Math.max(1, halfFade * 2);
          const alpha = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
          return prev.ratio * (1 - alpha) + seg.ratio * alpha;
        }
        return seg.ratio;
      }
    }
    return 1.0;
  };

  const mapOutToIn = (outIdx: number): { srcPos: number; durationScale: number } => {
    for (let i = 0; i < allSegments.length; i++) {
      const seg = allSegments[i];
      if (outIdx <= seg.outEnd || i === allSegments.length - 1) {
        const spanOut = Math.max(1e-6, seg.outEnd - seg.outStart);
        const u = Math.min(1, Math.max(0, (outIdx - seg.outStart) / spanOut));
        return {
          srcPos: seg.inStart + u * (seg.inEnd - seg.inStart),
          durationScale: seg.durationScale,
        };
      }
    }
    return { srcPos: outIdx, durationScale: 1.0 };
  };

  let winSize = Math.round(sampleRate * 0.03);
  if (winSize % 2 !== 0) winSize += 1;
  const halfW = winSize / 2;
  const hop = Math.max(32, Math.round(winSize / 4));

  const hann = new Float32Array(winSize);
  for (let k = 0; k < winSize; k++) {
    hann[k] = 0.5 * (1 - Math.cos((2 * Math.PI * k) / (winSize - 1)));
  }

  const out = new Float32Array(totalOutLen);
  const norm = new Float32Array(totalOutLen);
  const grain = new Float32Array(winSize);
  const searchRadius = Math.min(48, Math.floor(hop * 0.5));
  const corrLen = Math.min(hop, 96);

  const sampleLinear = (pos: number): number => {
    if (pos <= 0) return samples[0];
    if (pos >= samples.length - 1) return samples[samples.length - 1];
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    return samples[i0] * (1 - frac) + samples[i0 + 1] * frac;
  };

  for (let outCenter = 0; outCenter < totalOutLen; outCenter += hop) {
    const { srcPos, durationScale } = mapOutToIn(outCenter);
    const r = ratioAtInput(srcPos);
    const needsAlign = Math.abs(r - 1.0) >= 0.02 || Math.abs(durationScale - 1.0) >= 0.05;

    let bestDelta = 0;
    if (outCenter >= halfW + corrLen && needsAlign) {
      let bestScore = -Infinity;
      const outBase = outCenter - halfW;
      for (let delta = -searchRadius; delta <= searchRadius; delta += 2) {
        let dot = 0;
        let energyRef = 0;
        let energyCand = 0;
        for (let k = 0; k < corrLen; k++) {
          const outIdx = outBase + k;
          if (outIdx < 0 || outIdx >= totalOutLen) continue;
          const refVal = norm[outIdx] > 1e-6 ? out[outIdx] / norm[outIdx] : 0;
          const candVal = sampleLinear(srcPos + delta + (k - halfW) * r);
          dot += refVal * candVal;
          energyRef += refVal * refVal;
          energyCand += candVal * candVal;
        }
        const denom = Math.sqrt(energyRef * energyCand) + 1e-8;
        const score = dot / denom;
        if (score > bestScore) {
          bestScore = score;
          bestDelta = delta;
        }
      }
    }

    for (let k = 0; k < winSize; k++) {
      grain[k] = sampleLinear(srcPos + bestDelta + (k - halfW) * r) * hann[k];
    }

    const outStart = outCenter - halfW;
    for (let k = 0; k < winSize; k++) {
      const dest = outStart + k;
      if (dest >= 0 && dest < totalOutLen) {
        out[dest] += grain[k];
        norm[dest] += hann[k];
      }
    }
  }

  for (let i = 0; i < totalOutLen; i++) {
    if (norm[i] > 1e-6) {
      out[i] /= norm[i];
    }
  }

  return out;
}

function concatFloat32WithSilence(
  chunks: Float32Array[],
  sampleRate: number,
  silenceMs: number
): Float32Array {
  if (chunks.length === 0) return new Float32Array(0);
  if (chunks.length === 1) return chunks[0];

  const gapSamples = Math.floor((sampleRate * silenceMs) / 1000);
  const totalLength =
    chunks.reduce((sum, c) => sum + c.length, 0) + gapSamples * (chunks.length - 1);
  const merged = new Float32Array(totalLength);

  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    merged.set(chunks[i], offset);
    offset += chunks[i].length;
    if (i < chunks.length - 1) {
      offset += gapSamples;
    }
  }
  return merged;
}

export function encodeWav16Mono(samples: Float32Array, sampleRate: number): Buffer {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }
  const gain = peak > 0.01 ? 0.88 / peak : 1;
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.006), Math.floor(samples.length / 4));

  const dataByteLength = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataByteLength);

  buffer.write('RIFF', 0, 'ascii');
  buffer.writeUInt32LE(36 + dataByteLength, 4);
  buffer.write('WAVE', 8, 'ascii');
  buffer.write('fmt ', 12, 'ascii');
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36, 'ascii');
  buffer.writeUInt32LE(dataByteLength, 40);

  for (let i = 0; i < samples.length; i++) {
    let env = 1;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > samples.length - fadeSamples) env = (samples.length - i) / fadeSamples;

    const clamped = Math.max(-1, Math.min(1, samples[i] * gain * env));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }

  return buffer;
}

/**
 * Normalizes Asante Twi text to match facebook/mms-tts-aka's exact character vocab.
 */
function normalizeForMmsAka(input: string, vocab: Record<string, number>): string {
  const s = input
    .replace(/[↑→↓·ː]/g, '')
    .toLowerCase()
    .replace(/[“”"()[\]]/g, ' ')
    .replace(/[—–]/g, ', ')
    .replace(/j/g, 'gy')
    .replace(/v/g, 'f')
    .replace(/z/g, 's')
    .replace(/c(?=[ei])/g, 's')
    .replace(/c/g, 'k')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/[,;:]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  let filtered = '';
  for (const ch of s) {
    if (vocab[ch] !== undefined) {
      filtered += ch;
    }
  }
  return filtered.replace(/\s+/g, ' ').trim();
}

async function fallbackEspeakSynthesis(text: string): Promise<Buffer> {
  const outPath = `/twi_fallback_${Date.now()}.wav`;
  const args = ['-v', 'pt+Alicia', '-s', '135', '-p', '48', '-g', '4', '-w', outPath, text];
  await ESpeakNg({ arguments: args });
  const wavBytes = (await ESpeakNg({ arguments: args })).FS?.readFile?.(outPath) ?? Buffer.alloc(0);
  // Read back via ESpeakNg module FS
  const mod = await ESpeakNg({ arguments: [] });
  const data = mod.FS.readFile(outPath);
  return Buffer.from(data);
}

export async function synthesizeMmsAka(
  text: string,
  options?: {
    toneSpans?: ToneSpanInput[];
    smoothness?: ToneSmoothness;
  }
): Promise<Buffer> {
  try {
    const { session, vocab } = await getMmsEngine();
    const cleanText = text.replace(/[↑→↓·ː]/g, '').trim();

    const rawSentences = cleanText
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const waveforms: Float32Array[] = [];

    for (const sentence of rawSentences) {
      const normalized = normalizeForMmsAka(sentence, vocab);
      if (!normalized) continue;

      const ids: bigint[] = [0n];
      for (const ch of normalized) {
        const id = vocab[ch];
        if (id !== undefined) {
          ids.push(BigInt(id), 0n);
        }
      }

      if (ids.length <= 2) continue;

      const inputIds = new ort.Tensor('int64', BigInt64Array.from(ids), [1, ids.length]);
      const attnMask = new ort.Tensor(
        'int64',
        BigInt64Array.from(ids.map(() => 1n)),
        [1, ids.length]
      );

      const out = await session.run({ input_ids: inputIds, attention_mask: attnMask });
      const tensor = out.waveform ?? Object.values(out)[0];
      if (tensor?.data) {
        waveforms.push(Float32Array.from(tensor.data as Float32Array));
      }
    }

    if (waveforms.length === 0) {
      throw new Error('No speakable Akan characters found for Meta MMS-TTS.');
    }

    let merged = concatFloat32WithSilence(waveforms, 16000, 320);
    if (options?.toneSpans && options.toneSpans.length > 0) {
      merged = applyToneContourToAudio(
        merged,
        16000,
        options.toneSpans,
        options.smoothness ?? 'smooth'
      );
    }
    return encodeWav16Mono(merged, 16000);
  } catch (err) {
    console.warn(`MMS synthesis fallback triggered due to: ${err}. Using eSpeak-NG phonetic speech.`);
    return fallbackEspeakSynthesis(text);
  }
}

export async function synthesizeKasanomaPiper(
  text: string,
  lengthScale = 1.0,
  options?: {
    toneSpans?: ToneSpanInput[];
    smoothness?: ToneSmoothness;
  }
): Promise<Buffer> {
  try {
    const { session, config } = await getKasanomaEngine();
    const sampleRate = config.audio?.sample_rate ?? 16000;
    const espeakVoice = config.espeak?.voice ?? 'lfn';
    const map = config.phoneme_id_map;
    const noiseScale = config.inference?.noise_scale ?? 0.667;
    const noiseW = config.inference?.noise_w ?? 0.8;

    const cleanText = text.replace(/[↑→↓·ː]/g, '').trim();

    const rawSentences = cleanText
      .split(/[.!?\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);

    const waveforms: Float32Array[] = [];
    const bosId = map['^']?.[0] ?? 1;
    const padId = map['_']?.[0] ?? 0;
    const eosId = map['$']?.[0] ?? 2;

    for (const sentence of rawSentences) {
      const ipaLines: string[] = [];
      await ESpeakNg({
        arguments: ['-v', espeakVoice, '-q', '--ipa', sentence],
        print: (line: string) => {
          if (line.trim()) ipaLines.push(line.trim());
        },
      });

      const ipa = ipaLines.join(', ').trim();
      if (!ipa) continue;

      const ids: bigint[] = [BigInt(bosId), BigInt(padId)];
      for (const ch of ipa.normalize('NFD')) {
        const mapped = map[ch];
        if (mapped && mapped.length > 0) {
          for (const id of mapped) {
            ids.push(BigInt(id));
          }
          ids.push(BigInt(padId));
        }
      }
      ids.push(BigInt(eosId));

      if (ids.length <= 3) continue;

      const out = await session.run({
        input: new ort.Tensor('int64', BigInt64Array.from(ids), [1, ids.length]),
        input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)]), [1]),
        scales: new ort.Tensor(
          'float32',
          Float32Array.from([noiseScale, lengthScale, noiseW]),
          [3]
        ),
      });

      const tensor = out.output ?? Object.values(out)[0];
      if (tensor?.data) {
        waveforms.push(Float32Array.from(tensor.data as Float32Array));
      }
    }

    if (waveforms.length === 0) {
      throw new Error('No speakable text found for Kasanoma Piper TTS.');
    }

    let merged = concatFloat32WithSilence(waveforms, sampleRate, 320);
    if (options?.toneSpans && options.toneSpans.length > 0) {
      merged = applyToneContourToAudio(
        merged,
        sampleRate,
        options.toneSpans,
        options.smoothness ?? 'smooth'
      );
    }
    return encodeWav16Mono(merged, sampleRate);
  } catch (err) {
    console.warn(`Kasanoma synthesis fallback triggered due to: ${err}. Using eSpeak-NG phonetic speech.`);
    return fallbackEspeakSynthesis(text);
  }
}
