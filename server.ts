import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import ESpeakNg from 'espeak-ng';
import { synthesizeKasanomaPiper, synthesizeMmsAka } from './server/localTts.ts';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_VOICES = new Set(['Kore', 'Charon', 'Puck', 'Fenrir', 'Zephyr']);
const ALLOWED_ESPEAK_VOICES = new Set([
  'pt+Alicia',
  'pt+Steph3',
  'pt+f5',
  'pt+Gene2',
  'pt+Max',
  'pt+m7',
  'pt+f3',
  'pt+m3',
]);

interface BiquadCoeffs {
  b0: number;
  b1: number;
  b2: number;
  a1: number;
  a2: number;
}

function makePeakingFilter(sampleRate: number, freq: number, gainDb: number, q: number): BiquadCoeffs {
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * freq) / sampleRate;
  const alpha = Math.sin(w0) / (2 * q);
  const cosW0 = Math.cos(w0);

  const a0 = 1 + alpha / A;
  return {
    b0: (1 + alpha * A) / a0,
    b1: (-2 * cosW0) / a0,
    b2: (1 - alpha * A) / a0,
    a1: (-2 * cosW0) / a0,
    a2: (1 - alpha / A) / a0,
  };
}

function makeHighShelfFilter(sampleRate: number, freq: number, gainDb: number, slope = 0.707): BiquadCoeffs {
  const A = Math.pow(10, gainDb / 40);
  const w0 = (2 * Math.PI * freq) / sampleRate;
  const cosW0 = Math.cos(w0);
  const sinW0 = Math.sin(w0);
  const alpha = (sinW0 / 2) * Math.sqrt((A + 1 / A) * (1 / slope - 1) + 2);
  const twoSqrtAAlpha = 2 * Math.sqrt(A) * alpha;

  const a0 = A + 1 - (A - 1) * cosW0 + twoSqrtAAlpha;
  return {
    b0: (A * (A + 1 + (A - 1) * cosW0 + twoSqrtAAlpha)) / a0,
    b1: (-2 * A * (A - 1 + (A + 1) * cosW0)) / a0,
    b2: (A * (A + 1 + (A - 1) * cosW0 - twoSqrtAAlpha)) / a0,
    a1: (2 * (A - 1 - (A + 1) * cosW0)) / a0,
    a2: (A + 1 - (A - 1) * cosW0 - twoSqrtAAlpha) / a0,
  };
}

function runBiquad(samples: Float64Array, coeffs: BiquadCoeffs): void {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 =
      coeffs.b0 * x0 + coeffs.b1 * x1 + coeffs.b2 * x2 - coeffs.a1 * y1 - coeffs.a2 * y2;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
    samples[i] = y0;
  }
}

/**
 * Smooths raw eSpeak formant harmonics into warmer human vocal frequencies:
 * boosts chest fundamental (~205Hz), tames metallic nasal peak (~2.3kHz),
 * rolls off harsh synthetic buzz (>3.4kHz), and gently normalizes dynamics.
 */
function applyWarmVocalFilter(wavBuffer: Buffer): Buffer {
  if (wavBuffer.length < 44 || wavBuffer.subarray(0, 4).toString('ascii') !== 'RIFF') {
    return wavBuffer;
  }

  const sampleRate = wavBuffer.readUInt32LE(24);
  const bitsPerSample = wavBuffer.readUInt16LE(34);
  if (bitsPerSample !== 16 || sampleRate < 8000) {
    return wavBuffer;
  }

  let offset = 12;
  let dataOffset = -1;
  let dataSize = 0;
  while (offset + 8 <= wavBuffer.length) {
    const chunkId = wavBuffer.subarray(offset, offset + 4).toString('ascii');
    const chunkSize = wavBuffer.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(chunkSize, wavBuffer.length - dataOffset);
      break;
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }

  if (dataOffset < 0 || dataSize < 4) return wavBuffer;

  const sampleCount = Math.floor(dataSize / 2);
  const samples = new Float64Array(sampleCount);
  for (let i = 0; i < sampleCount; i++) {
    samples[i] = wavBuffer.readInt16LE(dataOffset + i * 2) / 32768;
  }

  runBiquad(samples, makePeakingFilter(sampleRate, 205, 4.5, 0.85));
  runBiquad(samples, makePeakingFilter(sampleRate, 2300, -3.5, 1.0));
  runBiquad(samples, makeHighShelfFilter(sampleRate, 3400, -7.5, 0.707));

  let peak = 0;
  for (let i = 0; i < sampleCount; i++) {
    // Gentle analog warmth saturation
    samples[i] = Math.tanh(samples[i] * 1.15);
    const abs = Math.abs(samples[i]);
    if (abs > peak) peak = abs;
  }

  const normGain = peak > 0.01 ? 0.84 / peak : 1;
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.008), Math.floor(sampleCount / 4));

  const out = Buffer.from(wavBuffer);
  for (let i = 0; i < sampleCount; i++) {
    let env = 1;
    if (i < fadeSamples) env = i / fadeSamples;
    else if (i > sampleCount - fadeSamples) env = (sampleCount - i) / fadeSamples;

    const val = Math.max(-1, Math.min(1, samples[i] * normGain * env));
    out.writeInt16LE(Math.round(val * 32767), dataOffset + i * 2);
  }

  return out;
}

const geminiApiKey = process.env.GEMINI_API_KEY || 'AQ.Ab8RN6Kugb6Ye013C5H29vVPFfStqf26nPEajJCW6V0PFJdH0w'?.trim();

const ai = new GoogleGenAI({
  apiKey: geminiApiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
const ttsAi = new GoogleGenAI({
  apiKey: geminiApiKey,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const TRANSLATION_SYSTEM_INSTRUCTION = `You are an elite expert Akan (Asante Twi) linguist, literary translator, and biblical scholar specializing strictly in the Twerɛ Kronkron (ASWDC — Bible Society of Ghana Asante Twi) standard.

Your task is to detect the original source language of ANY input text (English, French, Spanish, German, Portuguese, Arabic, Latin, Italian, or any other language) and convert and translate ALL of it into natural, idiomatic, reverent, and 100% grammatically correct Asante Twi — ASWDC.

Strict ASWDC Asante Twi diacritic and accent rules:
1. Absolute Diacritic Precision: You must rigorously include all open vowel diacritics (ɛ, ɔ, Ɛ, Ɔ) and noun/verb suffix forms (-oɔ, -eɛ, e.g., bɔfoɔ, abɔfra, fofroɔ, berɛ, daeɛ, kɛseɛ, dabereɛ, akyɛdeɛ, asraafoɔ, atukɔfoɔ, atubrafoɔ). Never omit or replace ɛ with e or ɔ with o where Asante Twi orthography requires the open vowel.
2. Biblical & Proper Noun Standards: For all biblical names, places, and Scripture passages, strictly follow Twerɛ Kronkron (ASWDC) conventions: Yesu, Awurade, Onyankopɔn, Yosef, Maria, Betlehem, Yerusalem, Misraim, Herode, Mateo, Yohane, Paulo, Nnwom, etc. Render all Scripture citations in authentic ASWDC wording.
3. Complete Structural Fidelity: Translate titles, headings, body prose, quotations, and footnote labels completely into Asante Twi (ASWDC), while preserving the original text cleanly in the paired "original" fields for side-by-side verification.
4. Keep the paragraph structure and logical sections faithful to the input. If the input has no explicit section headings, organize it cleanly into 1 or more well-paced sections with concise Asante Twi and English headings.
5. Never omit sentences, footnotes, or quotations.`;

const TRANSLATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    detectedLanguage: {
      type: Type.STRING,
      description: 'The detected original language name in English, e.g. English, French, Spanish, German.',
    },
    titleTwi: {
      type: Type.STRING,
      description: 'Main title or headline translated into Asante Twi (ASWDC).',
    },
    titleOriginal: {
      type: Type.STRING,
      description: 'Main title or headline in the original source language (or a concise original summary title if none was explicit).',
    },
    coverPrimaryTwi: {
      type: Type.STRING,
      description: 'Optional primary cover/subtitle line in Asante Twi (ASWDC), or empty string if not applicable.',
    },
    coverSecondaryTwi: {
      type: Type.STRING,
      description: 'Optional secondary cover/question line in Asante Twi (ASWDC), or empty string if not applicable.',
    },
    coverPrimaryOriginal: {
      type: Type.STRING,
      description: 'Optional primary cover line in the original language, or empty string.',
    },
    coverSecondaryOriginal: {
      type: Type.STRING,
      description: 'Optional secondary cover line in the original language, or empty string.',
    },
    scriptureRef: {
      type: Type.STRING,
      description: 'Detected Scripture reference in Asante Twi if applicable (e.g. Mateo 2:13–15 (ASWDC)), or general reference label.',
    },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          index: { type: Type.STRING },
          navLabel: { type: Type.STRING },
          titleTwi: { type: Type.STRING },
          titleOriginal: { type: Type.STRING },
          blocks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                kind: {
                  type: Type.STRING,
                  description: 'One of: prose, scripture, quote',
                },
                twi: { type: Type.STRING },
                original: { type: Type.STRING },
                attributionTwi: { type: Type.STRING },
                attributionOriginal: { type: Type.STRING },
                footnoteRef: { type: Type.INTEGER },
              },
              required: ['id', 'kind', 'twi', 'original'],
            },
          },
        },
        required: ['id', 'index', 'navLabel', 'titleTwi', 'titleOriginal', 'blocks'],
      },
    },
    footnotes: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          number: { type: Type.INTEGER },
          citation: { type: Type.STRING },
        },
        required: ['number', 'citation'],
      },
    },
  },
  required: ['detectedLanguage', 'titleTwi', 'titleOriginal', 'scriptureRef', 'sections', 'footnotes'],
};

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Please check your key in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Rate limit reached on Gemini API. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'An unexpected server error occurred while calling Gemini.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/translate', async (req: Request, res: Response) => {
    if (!geminiApiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Please provide text to translate into Asante Twi (ASWDC).' });
      return;
    }
    if (rawText.length > 25000) {
      res.status(400).json({ error: 'Input text exceeds the 25,000-character limit per translation.' });
      return;
    }

const TRANSLATION_SYSTEM_INSTRUCTION_ASWDC = `You are an elite expert Akan (Asante Twi) linguist, literary translator, and biblical scholar specializing strictly in the Twerɛ Kronkron (ASWDC — Bible Society of Ghana Asante Twi) standard.

Your task is to detect the original source language of ANY input text and translate ALL of it into formal, reverent, and precise Asante Twi — ASWDC (Bible Society standard with strict open vowels ɛ, ɔ, Ɛ, Ɔ and traditional suffix forms like bɔfoɔ, abɔfra, berɛ).`;

const TRANSLATION_SYSTEM_INSTRUCTION_ASW = `You are an expert Akan (Asante Twi) linguist and native conversationalist specializing in the modern Asante Twi (Ghana) · asw regional colloquial dialect (popular spoken idiom, daily colloquial phrasing, and contemporary urban Asante speech).

Your task is to detect the original source language of ANY input text and translate ALL of it into natural, fluent, and vibrant modern spoken Asante Twi (asw dialect), capturing contemporary Ghanaian speech rhythms, idioms, and natural conversational phrasing.`;

const TRANSLATION_SYSTEM_INSTRUCTION_ASNA = `You are an expert Akan (Asante Twi) linguist and native scholar specializing in the Asante Twi (Ghana) · asna dialect standard (deep traditional Asante phonology, formal rhetorical structures, and classical Asante acoustic phrasing).

Your task is to detect the original source language of ANY input text and translate ALL of it into authentic Asante Twi (asna standard), emphasizing traditional Akan literary elegance, poetic cadence, and precise dialectal depth.`;

    const bodyDialect = req.body?.dialect;
    const dialect = bodyDialect === 'asw' ? 'asw' : bodyDialect === 'asna' ? 'asna' : 'aswdc';
    const systemInstruction =
      dialect === 'asw'
        ? TRANSLATION_SYSTEM_INSTRUCTION_ASW
        : dialect === 'asna'
          ? TRANSLATION_SYSTEM_INSTRUCTION_ASNA
          : TRANSLATION_SYSTEM_INSTRUCTION_ASWDC;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Translate the following text completely from its original language into Asante Twi (${dialect === 'asw' ? 'Asante Twi (Ghana) · asw regional colloquial' : dialect === 'asna' ? 'Asante Twi (Ghana) · asna classical standard' : 'ASWDC Twerɛ Kronkron standard'}). Preserve all headings, scripture references, quotations, and footnotes:\n\n${rawText}`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: TRANSLATION_SCHEMA,
        },
      });

      const jsonText = (response.text ?? '').trim();
      if (!jsonText) {
        res.status(502).json({ error: 'Translation model returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(jsonText);
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!geminiApiKey) {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Please provide text to read aloud.' });
      return;
    }
    if (rawText.length > 3500) {
      res.status(400).json({ error: 'Audio segment exceeds 3,500 characters.' });
      return;
    }

    const requestedVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName : 'Kore';
    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
    const style =
      typeof req.body?.style === 'string' && req.body.style.trim()
        ? req.body.style.trim().slice(0, 240)
        : 'Warm, clear, reverent Ghanaian Asante Twi narrator reading articulately with natural Akan vowel tones (ɛ, ɔ) and steady devotional pacing.';

    try {
      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: rawText,
                speechMetadata: {
                  style,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const parts = response.candidates?.[0]?.content?.parts ?? [];
      const audioPart = parts.find((p) => p.inlineData?.data);
      const base64Audio = audioPart?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({ error: 'Speech model did not return audio data.' });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: audioPart?.inlineData?.mimeType || 'audio/wav',
      });
    } catch (err) {
      const { status, message } = formatApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/espeak', async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Please provide text or phonemes for eSpeak-NG.' });
      return;
    }
    if (rawText.length > 12000) {
      res.status(400).json({ error: 'eSpeak audio segment exceeds 12,000 characters.' });
      return;
    }

    const requestedVoice = typeof req.body?.voice === 'string' ? req.body.voice : 'pt+Alicia';
    const voice = ALLOWED_ESPEAK_VOICES.has(requestedVoice) ? requestedVoice : 'pt+Alicia';
    const rawSpeed = Number(req.body?.speed);
    const speed = Number.isFinite(rawSpeed) ? Math.min(220, Math.max(85, Math.round(rawSpeed))) : 138;
    const rawPitch = Number(req.body?.pitch);
    const pitch = Number.isFinite(rawPitch) ? Math.min(78, Math.max(22, Math.round(rawPitch))) : 48;
    const useWarmFilter = req.body?.warmFilter !== false;
    const isSsml = rawText.startsWith('<speak>');

    try {
      const outPath = '/twi_out.wav';
      const args = [
        '-v',
        voice,
        '-s',
        String(speed),
        '-p',
        String(pitch),
        '-g',
        '4',
        ...(isSsml ? ['-m'] : []),
        '-w',
        outPath,
        rawText,
      ];

      const mod = await ESpeakNg({ arguments: args });
      const wavBytes = mod.FS.readFile(outPath);
      if (!wavBytes || wavBytes.length === 0) {
        res.status(502).json({ error: 'eSpeak-NG did not produce audio output.' });
        return;
      }

      const rawBuffer = Buffer.from(wavBytes);
      const processed = useWarmFilter ? applyWarmVocalFilter(rawBuffer) : rawBuffer;
      const audioBase64 = processed.toString('base64');
      res.json({
        audioBase64,
        mimeType: 'audio/wav',
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'eSpeak-NG synthesis failed.',
      });
    }
  });

  app.post('/api/tts-mms', async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Please provide Asante Twi text for Meta MMS-TTS.' });
      return;
    }
    if (rawText.length > 4000) {
      res.status(400).json({ error: 'MMS-TTS audio segment exceeds 4,000 characters.' });
      return;
    }

    const rawSpans = Array.isArray(req.body?.toneSpans) ? req.body.toneSpans.slice(0, 120) : [];
    const toneSpans = rawSpans
      .filter((s: unknown): s is { text: string; pitchPct: number; durationScale?: number } =>
        Boolean(
          s &&
            typeof s === 'object' &&
            typeof (s as { text?: unknown }).text === 'string' &&
            typeof (s as { pitchPct?: unknown }).pitchPct === 'number'
        )
      )
      .map((s: { text: string; pitchPct: number; durationScale?: number }) => ({
        text: s.text.slice(0, 120),
        pitchPct: Number.isFinite(s.pitchPct) ? Math.min(48, Math.max(-38, s.pitchPct)) : 0,
        durationScale: Number.isFinite(Number(s.durationScale))
          ? Math.min(3.4, Math.max(0.75, Number(s.durationScale)))
          : 1.0,
      }));

    const smoothness =
      req.body?.smoothness === 'crisp' ||
      req.body?.smoothness === 'slow' ||
      req.body?.smoothness === 'smooth'
        ? req.body.smoothness
        : 'smooth';

    try {
      const wavBuffer = await synthesizeMmsAka(rawText, { toneSpans, smoothness });
      res.json({
        audioBase64: wavBuffer.toString('base64'),
        mimeType: 'audio/wav',
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Meta MMS-TTS synthesis failed.',
      });
    }
  });

  app.post('/api/tts-kasanoma', async (req: Request, res: Response) => {
    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Please provide Asante Twi text for Kasanoma Piper TTS.' });
      return;
    }
    if (rawText.length > 4000) {
      res.status(400).json({ error: 'Kasanoma audio segment exceeds 4,000 characters.' });
      return;
    }

    const rawLengthScale = Number(req.body?.lengthScale);
    const lengthScale = Number.isFinite(rawLengthScale)
      ? Math.min(1.4, Math.max(0.75, rawLengthScale))
      : 1.0;

    const rawSpans = Array.isArray(req.body?.toneSpans) ? req.body.toneSpans.slice(0, 120) : [];
    const toneSpans = rawSpans
      .filter((s: unknown): s is { text: string; pitchPct: number; durationScale?: number } =>
        Boolean(
          s &&
            typeof s === 'object' &&
            typeof (s as { text?: unknown }).text === 'string' &&
            typeof (s as { pitchPct?: unknown }).pitchPct === 'number'
        )
      )
      .map((s: { text: string; pitchPct: number; durationScale?: number }) => ({
        text: s.text.slice(0, 120),
        pitchPct: Number.isFinite(s.pitchPct) ? Math.min(48, Math.max(-38, s.pitchPct)) : 0,
        durationScale: Number.isFinite(Number(s.durationScale))
          ? Math.min(3.4, Math.max(0.75, Number(s.durationScale)))
          : 1.0,
      }));

    const smoothness =
      req.body?.smoothness === 'crisp' ||
      req.body?.smoothness === 'slow' ||
      req.body?.smoothness === 'smooth'
        ? req.body.smoothness
        : 'smooth';

    try {
      const wavBuffer = await synthesizeKasanomaPiper(rawText, lengthScale, {
        toneSpans,
        smoothness,
      });
      res.json({
        audioBase64: wavBuffer.toString('base64'),
        mimeType: 'audio/wav',
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Kasanoma Piper synthesis failed.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
