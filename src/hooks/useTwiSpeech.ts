import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeechSegment } from '../data/scriptContent';
import {
  buildSpokenTwiText,
  buildToneContourPlan,
  convertTwiToEspeakPhonemes,
  DEFAULT_TONE_CALIBRATION,
  elongateTextVowels,
  stripToneSymbols,
  type LexiconEntry,
  type ToneCalibration,
  type ToneContourSpan,
} from '../data/twiPhonetics';

export type SpeechEngine = 'mms' | 'kasanoma' | 'browser' | 'espeak' | 'gemini';
export type VoiceOptionId = 'Kore' | 'Charon' | 'Zephyr' | 'Puck' | 'Fenrir';
export type EspeakVoiceId =
  | 'pt+Alicia'
  | 'pt+Steph3'
  | 'pt+f5'
  | 'pt+Gene2'
  | 'pt+Max'
  | 'pt+m7';
export type PitchRegister = 'low' | 'mid' | 'high';

export interface BrowserVoiceOption {
  voiceURI: string;
  label: string;
}

export const ENGINE_OPTIONS: {
  id: SpeechEngine;
  label: string;
  summary: string;
}[] = [
  {
    id: 'mms',
    label: 'Meta MMS-TTS',
    summary: 'Open-source Meta Akan/Asante Twi neural voice (onnx-community/mms-tts-aka) · Free, no API key',
  },
  {
    id: 'kasanoma',
    label: 'Kasanoma Piper',
    summary: 'Open-source offline-first African Twi Piper ONNX model (michsethowusu/kasanoma) · Free, no API key',
  },
  {
    id: 'browser',
    label: 'Browser Speech',
    summary: 'Built-in Web Speech API paired with Asante Twi Phonetic Coaching (ɛ → eh, ɔ → aw, tw → chw) · Free, no API key',
  },
  {
    id: 'espeak',
    label: 'eSpeak-NG',
    summary: 'Offline Akan phoneme synthesizer with SSML pauses, pitch ranges & warm vocal EQ · Free, no API key',
  },
  {
    id: 'gemini',
    label: 'Gemini Voice',
    summary: 'Cloud neural text-to-speech (gemini-3.8-flash-lite-tts) · Uses Gemini API key',
  },
];

export const VOICE_OPTIONS: { id: VoiceOptionId; label: string }[] = [
  { id: 'Kore', label: 'Kore · Warm Female' },
  { id: 'Charon', label: 'Charon · Deep Male' },
  { id: 'Zephyr', label: 'Zephyr · Clear Narrator' },
  { id: 'Puck', label: 'Puck · Expressive' },
  { id: 'Fenrir', label: 'Fenrir · Resonant' },
];

export const ESPEAK_VOICE_OPTIONS: { id: EspeakVoiceId; label: string }[] = [
  { id: 'pt+Alicia', label: 'Alicia · Warm Female' },
  { id: 'pt+Steph3', label: 'Steph · Expressive Female' },
  { id: 'pt+f5', label: 'Soft Alto Female' },
  { id: 'pt+Gene2', label: 'Gene · Warm Male' },
  { id: 'pt+Max', label: 'Max · Deep Resonant Male' },
  { id: 'pt+m7', label: 'Natural Baritone Male' },
];

export const PITCH_REGISTER_MAP: Record<PitchRegister, { label: string; pitch: number }> = {
  low: { label: 'Lower Warm', pitch: 36 },
  mid: { label: 'Natural Mid', pitch: 48 },
  high: { label: 'Higher Bright', pitch: 62 },
};

export interface PhoneticsSettings {
  enabled: boolean;
  autoRules: boolean;
  lexicon: LexiconEntry[];
  toneCalibration: ToneCalibration;
}

export interface SpeechOverrideOptions {
  geminiText?: string;
  espeakPhonemes?: string;
  overrideSpans?: ToneContourSpan[];
  bypassTones?: boolean;
}

function base64ToBlobUrl(base64: string, mimeType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

export function useTwiSpeech(phonetics: PhoneticsSettings) {
  const [engine, setEngine] = useState<SpeechEngine>('mms');
  const [voiceName, setVoiceName] = useState<VoiceOptionId>('Kore');
  const [espeakVoice, setEspeakVoice] = useState<EspeakVoiceId>('pt+Alicia');
  const [pitchRegister, setPitchRegister] = useState<PitchRegister>('mid');
  const [browserVoices, setBrowserVoices] = useState<BrowserVoiceOption[]>([]);
  const [browserVoiceURI, setBrowserVoiceURI] = useState<string>('');
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [queue, setQueue] = useState<SpeechSegment[]>([]);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeAudioUrl, setActiveAudioUrl] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const inflightRef = useRef<Map<string, Promise<string>>>(new Map());
  const sessionTokenRef = useRef<number>(0);
  const queueRef = useRef<SpeechSegment[]>([]);
  const engineRef = useRef<SpeechEngine>('mms');
  const voiceRef = useRef<VoiceOptionId>('Kore');
  const espeakVoiceRef = useRef<EspeakVoiceId>('pt+Alicia');
  const registerRef = useRef<PitchRegister>('mid');
  const browserVoiceRef = useRef<string>('');
  const rateRef = useRef<number>(1);
  const phoneticsRef = useRef<PhoneticsSettings>(phonetics);

  queueRef.current = queue;
  engineRef.current = engine;
  voiceRef.current = voiceName;
  espeakVoiceRef.current = espeakVoice;
  registerRef.current = pitchRegister;
  browserVoiceRef.current = browserVoiceURI;
  rateRef.current = playbackRate;
  phoneticsRef.current = phonetics;

  // Populate Web Speech API system voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const refreshVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (voices.length === 0) return;
      const mapped = voices.map((v) => ({
        voiceURI: v.voiceURI,
        label: `${v.name} (${v.lang})`,
      }));
      setBrowserVoices(mapped);
      setBrowserVoiceURI((prev) => {
        if (prev && mapped.some((m) => m.voiceURI === prev)) return prev;
        const preferred =
          voices.find((v) => v.lang.startsWith('en-GH')) ??
          voices.find((v) => v.lang.startsWith('en-GB')) ??
          voices.find((v) => v.lang.startsWith('en')) ??
          voices[0];
        return preferred?.voiceURI ?? '';
      });
    };

    refreshVoices();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
    };
  }, []);

  const resolveTonePlan = useCallback(
    (rawTwiText: string, directOverride?: SpeechOverrideOptions) => {
      const cal = phoneticsRef.current.toneCalibration ?? DEFAULT_TONE_CALIBRATION;
      if (directOverride?.bypassTones) {
        return {
          cleanText: stripToneSymbols(rawTwiText),
          spans: [] as ToneContourSpan[],
          hasCustomTones: false,
          calibration: cal,
        };
      }
      if (directOverride?.overrideSpans && directOverride.overrideSpans.length > 0) {
        return {
          cleanText: stripToneSymbols(rawTwiText),
          spans: directOverride.overrideSpans,
          hasCustomTones: directOverride.overrideSpans.some((s) => Math.abs(s.pitchPct) >= 2),
          calibration: cal,
        };
      }
      const plan = buildToneContourPlan(rawTwiText, {
        enabled: phoneticsRef.current.enabled,
        lexicon: phoneticsRef.current.lexicon,
        toneCalibration: cal,
      });
      return { ...plan, calibration: cal };
    },
    []
  );

  const fetchAudioUrl = useCallback(
    async (
      rawTwiText: string,
      activeEngine: SpeechEngine,
      geminiVoice: VoiceOptionId,
      activeEspeakVoice: EspeakVoiceId,
      activeRegister: PitchRegister,
      directOverride?: SpeechOverrideOptions
    ): Promise<string> => {
      if (activeEngine === 'browser') {
        throw new Error('Browser speech plays directly without audio file downloads.');
      }

      const tonePlan = resolveTonePlan(rawTwiText, directOverride);
      let payloadText = tonePlan.cleanText || rawTwiText;

      if (activeEngine === 'espeak') {
        payloadText =
          directOverride?.espeakPhonemes ??
          convertTwiToEspeakPhonemes(rawTwiText, {
            enabled: phoneticsRef.current.enabled,
            autoRules: phoneticsRef.current.autoRules,
            lexicon: phoneticsRef.current.lexicon,
            toneCalibration: tonePlan.calibration,
            bypassTones: directOverride?.bypassTones,
          });
      } else if (activeEngine === 'gemini') {
        const geminiSource =
          tonePlan.hasCustomTones && tonePlan.spans.some((s) => s.elongation !== 'normal')
            ? tonePlan.spans.map((s) => elongateTextVowels(s.text, s.elongation)).join(' ')
            : tonePlan.cleanText;
        payloadText =
          directOverride?.geminiText ??
          buildSpokenTwiText(geminiSource, phoneticsRef.current);
      }

      const pitchValue = PITCH_REGISTER_MAP[activeRegister].pitch;
      const spanSignature =
        tonePlan.hasCustomTones && !directOverride?.bypassTones
          ? `${tonePlan.calibration.smoothness}:${tonePlan.spans
              .map((s) => `${s.text}@${Math.round(s.pitchPct)}x${s.durationScale.toFixed(2)}`)
              .join('|')}`
          : 'flat';

      const voiceKey =
        activeEngine === 'espeak'
          ? `${activeEspeakVoice}:${pitchValue}:${spanSignature}`
          : activeEngine === 'gemini'
            ? `${geminiVoice}:${spanSignature}`
            : activeEngine === 'kasanoma'
              ? `len:${rateRef.current}:${spanSignature}`
              : `aka:${spanSignature}`;

      const key = `${activeEngine}::${voiceKey}::${payloadText}`;
      const cached = cacheRef.current.get(key);
      if (cached) return cached;

      const existingPromise = inflightRef.current.get(key);
      if (existingPromise) return existingPromise;

      const promise = (async () => {
        let endpoint = '/api/tts-mms';
        const serializedSpans = tonePlan.hasCustomTones
          ? tonePlan.spans.map((s) => ({
              text: s.text,
              pitchPct: s.pitchPct,
              durationScale: s.durationScale,
            }))
          : [];

        let body: Record<string, unknown> = {
          text: payloadText,
          toneSpans: serializedSpans,
          smoothness: tonePlan.calibration.smoothness,
        };

        if (activeEngine === 'kasanoma') {
          endpoint = '/api/tts-kasanoma';
          body = {
            text: payloadText,
            lengthScale: rateRef.current > 1 ? 0.9 : rateRef.current < 1 ? 1.15 : 1.0,
            toneSpans: serializedSpans,
            smoothness: tonePlan.calibration.smoothness,
          };
        } else if (activeEngine === 'espeak') {
          endpoint = '/api/espeak';
          body = {
            text: payloadText,
            voice: activeEspeakVoice,
            pitch: pitchValue,
            speed: 138,
            warmFilter: true,
          };
        } else if (activeEngine === 'gemini') {
          endpoint = '/api/tts';
          const highTargets = tonePlan.spans
            .filter((s) => s.tone === 'H')
            .map((s) => s.text)
            .slice(0, 6);
          const lowTargets = tonePlan.spans
            .filter((s) => s.tone === 'L')
            .map((s) => s.text)
            .slice(0, 6);
          const longTargets = tonePlan.spans
            .filter((s) => s.elongation !== 'normal')
            .map((s) => s.text)
            .slice(0, 6);
          const toneGuidance =
            tonePlan.hasCustomTones &&
            (highTargets.length > 0 || lowTargets.length > 0 || longTargets.length > 0)
              ? ` Honor Asante Twi pitch and vowel length: raise pitch clearly on [${highTargets.join(', ') || 'none'}], lower pitch warmly on [${lowTargets.join(', ') || 'none'}], and elongate/hold vowels smoothly on [${longTargets.join(', ') || 'none'}].`
              : '';

          const style = phoneticsRef.current.enabled
            ? `Warm, clear, reverent Ghanaian Asante Twi speaker. Pronounce syllable-timed Akan vowels evenly ("eh" for ɛ, "aw" for ɔ), soften "ch" and "j", and speak with calm devotional cadence.${toneGuidance}`
            : `Warm, clear, reverent Ghanaian Asante Twi narrator reading articulately with natural Akan vowel tones and steady devotional pacing.${toneGuidance}`;
          body = {
            text: payloadText,
            voiceName: geminiVoice,
            style,
          };
        }

        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || `Speech synthesis failed (${response.status})`);
        }
        if (!data.audioBase64) {
          throw new Error('No audio returned from speech engine.');
        }

        const url = base64ToBlobUrl(data.audioBase64, data.mimeType || 'audio/wav');
        cacheRef.current.set(key, url);
        return url;
      })();

      inflightRef.current.set(key, promise);
      try {
        return await promise;
      } finally {
        inflightRef.current.delete(key);
      }
    },
    [resolveTonePlan]
  );

  const stop = useCallback(() => {
    sessionTokenRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setIsLoading(false);
    setActiveIndex(-1);
    setActiveAudioUrl(null);
  }, []);

  const playAtIndex = useCallback(
    async (
      targetQueue: SpeechSegment[],
      index: number,
      activeEngine: SpeechEngine,
      geminiVoice: VoiceOptionId,
      activeEspeakVoice: EspeakVoiceId,
      activeRegister: PitchRegister,
      directOverride?: SpeechOverrideOptions
    ) => {
      if (index < 0 || index >= targetQueue.length) {
        setIsPlaying(false);
        setIsPaused(false);
        setIsLoading(false);
        setActiveIndex(-1);
        return;
      }

      const token = ++sessionTokenRef.current;
      const segment = targetQueue[index];

      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      setError(null);
      setActiveIndex(index);
      setIsPaused(false);

      // Branch 1: Browser Built-In Web Speech API (supports tonal pitch steps!)
      if (activeEngine === 'browser') {
        if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
          setIsLoading(false);
          setIsPlaying(false);
          setError('Web Speech API is not supported in this browser.');
          return;
        }

        setActiveAudioUrl(null);
        setIsLoading(false);
        const voices = window.speechSynthesis.getVoices();
        const chosen = voices.find((v) => v.voiceURI === browserVoiceRef.current);

        const tonePlan = resolveTonePlan(segment.text, directOverride);
        const useTonalChunks =
          !directOverride?.geminiText &&
          tonePlan.hasCustomTones &&
          tonePlan.spans.length > 0 &&
          tonePlan.spans.length <= 28;

        const chunks: { text: string; pitch: number; rateMultiplier: number }[] = [];
        if (useTonalChunks) {
          let currentPitch = tonePlan.spans[0].pitchPct;
          let currentScale = tonePlan.spans[0].durationScale;
          let bucket: string[] = [];
          const flushChunk = () => {
            if (bucket.length === 0) return;
            const phrase = bucket.join(' ');
            const spoken = buildSpokenTwiText(phrase, phoneticsRef.current);
            const pitch = Math.min(1.2, Math.max(0.85, 1 + currentPitch / 220));
            const rateMultiplier = Math.min(1.08, Math.max(0.88, 1 / Math.max(0.85, currentScale)));
            chunks.push({ text: spoken, pitch, rateMultiplier });
            bucket = [];
          };
          for (const span of tonePlan.spans) {
            if (
              Math.abs(span.pitchPct - currentPitch) >= 4 ||
              Math.abs(span.durationScale - currentScale) >= 0.15
            ) {
              flushChunk();
              currentPitch = span.pitchPct;
              currentScale = span.durationScale;
            }
            bucket.push(
              span.elongation !== 'normal'
                ? elongateTextVowels(span.text, span.elongation)
                : span.text
            );
          }
          flushChunk();
        } else {
          const spokenText =
            directOverride?.geminiText ??
            buildSpokenTwiText(tonePlan.cleanText, phoneticsRef.current);
          chunks.push({ text: spokenText, pitch: 1, rateMultiplier: 1 });
        }

        const speakChunk = (chunkIdx: number) => {
          if (sessionTokenRef.current !== token) return;
          const chunk = chunks[chunkIdx];
          if (!chunk) {
            if (index + 1 < queueRef.current.length) {
              void playAtIndex(
                queueRef.current,
                index + 1,
                engineRef.current,
                voiceRef.current,
                espeakVoiceRef.current,
                registerRef.current
              );
            } else {
              setIsPlaying(false);
              setIsPaused(false);
              setActiveIndex(-1);
            }
            return;
          }

          const utterance = new SpeechSynthesisUtterance(chunk.text);
          utterance.rate = Math.min(2.0, Math.max(0.35, rateRef.current * chunk.rateMultiplier));
          utterance.pitch = chunk.pitch;
          if (chosen) utterance.voice = chosen;

          utterance.onstart = () => {
            if (sessionTokenRef.current !== token) return;
            setIsPlaying(true);
          };

          utterance.onend = () => {
            if (sessionTokenRef.current !== token) return;
            speakChunk(chunkIdx + 1);
          };

          utterance.onerror = (ev) => {
            if (sessionTokenRef.current !== token) return;
            if (ev.error === 'canceled' || ev.error === 'interrupted') return;
            setIsPlaying(false);
            setError(`Browser speech error: ${ev.error}`);
          };

          window.speechSynthesis.speak(utterance);
        };

        setIsPlaying(true);
        speakChunk(0);
        return;
      }

      // Branch 2: Server WAV engines (Meta MMS-TTS, Kasanoma Piper, eSpeak-NG, Gemini)
      setIsLoading(true);
      setIsPlaying(false);

      try {
        const url = await fetchAudioUrl(
          segment.text,
          activeEngine,
          geminiVoice,
          activeEspeakVoice,
          activeRegister,
          directOverride
        );
        if (sessionTokenRef.current !== token) return;

        if (!directOverride && index + 1 < targetQueue.length) {
          void fetchAudioUrl(
            targetQueue[index + 1].text,
            activeEngine,
            geminiVoice,
            activeEspeakVoice,
            activeRegister
          ).catch(() => {});
        }

        const audio = audioRef.current ?? new Audio();
        audioRef.current = audio;
        audio.src = url;
        audio.playbackRate = activeEngine === 'kasanoma' ? 1 : rateRef.current;
        setActiveAudioUrl(url);

        audio.onended = () => {
          if (sessionTokenRef.current !== token) return;
          if (index + 1 < queueRef.current.length) {
            void playAtIndex(
              queueRef.current,
              index + 1,
              engineRef.current,
              voiceRef.current,
              espeakVoiceRef.current,
              registerRef.current
            );
          } else {
            setIsPlaying(false);
            setIsPaused(false);
            setActiveIndex(-1);
          }
        };

        audio.onerror = () => {
          if (sessionTokenRef.current !== token) return;
          setIsPlaying(false);
          setIsLoading(false);
          setError('Audio playback failed in the browser.');
        };

        await audio.play();
        if (sessionTokenRef.current !== token) {
          audio.pause();
          return;
        }
        setIsLoading(false);
        setIsPlaying(true);
      } catch (err) {
        if (sessionTokenRef.current !== token) return;
        setIsLoading(false);
        setIsPlaying(false);
        setError(err instanceof Error ? err.message : 'Unable to generate Asante Twi audio.');
      }
    },
    [fetchAudioUrl, resolveTonePlan]
  );

  const startQueue = useCallback(
    (segments: SpeechSegment[], startIndex = 0) => {
      if (segments.length === 0) return;
      setQueue(segments);
      queueRef.current = segments;
      void playAtIndex(
        segments,
        startIndex,
        engineRef.current,
        voiceRef.current,
        espeakVoiceRef.current,
        registerRef.current
      );
    },
    [playAtIndex]
  );

  const testPhrase = useCallback(
    (
      label: string,
      twiWord: string,
      phoneticOverride?: string,
      espeakOverride?: string
    ) => {
      const testSegment: SpeechSegment = {
        id: `test-${twiWord}`,
        sectionId: 'phonetics',
        label: `Pronunciation Test: ${label}`,
        text: twiWord,
      };
      setQueue([testSegment]);
      queueRef.current = [testSegment];
      void playAtIndex(
        [testSegment],
        0,
        engineRef.current,
        voiceRef.current,
        espeakVoiceRef.current,
        registerRef.current,
        {
          geminiText: phoneticOverride,
          espeakPhonemes: espeakOverride,
        }
      );
    },
    [playAtIndex]
  );

  const previewCustomPhrase = useCallback(
    (label: string, twiText: string, overrideOptions?: SpeechOverrideOptions) => {
      const testSegment: SpeechSegment = {
        id: `trainer-${Date.now()}`,
        sectionId: 'trainer',
        label,
        text: twiText,
      };
      setQueue([testSegment]);
      queueRef.current = [testSegment];
      void playAtIndex(
        [testSegment],
        0,
        engineRef.current,
        voiceRef.current,
        espeakVoiceRef.current,
        registerRef.current,
        overrideOptions
      );
    },
    [playAtIndex]
  );

  const togglePlayPause = useCallback(
    (defaultSegments: SpeechSegment[]) => {
      if (engineRef.current === 'browser' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        if (isPlaying) {
          window.speechSynthesis.pause();
          setIsPlaying(false);
          setIsPaused(true);
          return;
        }
        if (isPaused && activeIndex >= 0) {
          window.speechSynthesis.resume();
          setIsPlaying(true);
          setIsPaused(false);
          return;
        }
        startQueue(defaultSegments, 0);
        return;
      }

      const audio = audioRef.current;
      if (isPlaying && audio) {
        audio.pause();
        setIsPlaying(false);
        setIsPaused(true);
        return;
      }
      if (isPaused && audio && activeIndex >= 0) {
        audio.playbackRate = engineRef.current === 'kasanoma' ? 1 : playbackRate;
        void audio.play();
        setIsPlaying(true);
        setIsPaused(false);
        return;
      }
      startQueue(defaultSegments, 0);
    },
    [activeIndex, isPaused, isPlaying, playbackRate, startQueue]
  );

  const next = useCallback(() => {
    if (activeIndex >= 0 && activeIndex + 1 < queue.length) {
      void playAtIndex(
        queue,
        activeIndex + 1,
        engine,
        voiceName,
        espeakVoice,
        pitchRegister
      );
    }
  }, [activeIndex, engine, espeakVoice, pitchRegister, playAtIndex, queue, voiceName]);

  const previous = useCallback(() => {
    if (activeIndex > 0) {
      void playAtIndex(
        queue,
        activeIndex - 1,
        engine,
        voiceName,
        espeakVoice,
        pitchRegister
      );
    }
  }, [activeIndex, engine, espeakVoice, pitchRegister, playAtIndex, queue, voiceName]);

  const updatePlaybackRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (audioRef.current && engineRef.current !== 'kasanoma') {
      audioRef.current.playbackRate = rate;
    }
  }, []);

  const updateEngine = useCallback(
    (nextEngine: SpeechEngine) => {
      const wasActive = isPlaying || isPaused;
      const resumeIdx = activeIndex;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setEngine(nextEngine);
      engineRef.current = nextEngine;
      if (wasActive && resumeIdx >= 0 && queueRef.current.length > 0) {
        void playAtIndex(
          queueRef.current,
          resumeIdx,
          nextEngine,
          voiceRef.current,
          espeakVoiceRef.current,
          registerRef.current
        );
      }
    },
    [activeIndex, isPaused, isPlaying, playAtIndex]
  );

  const updateVoiceName = useCallback(
    (nextVoice: VoiceOptionId) => {
      setVoiceName(nextVoice);
      voiceRef.current = nextVoice;
      if (
        engineRef.current === 'gemini' &&
        (isPlaying || isPaused) &&
        activeIndex >= 0 &&
        queueRef.current.length > 0
      ) {
        void playAtIndex(
          queueRef.current,
          activeIndex,
          'gemini',
          nextVoice,
          espeakVoiceRef.current,
          registerRef.current
        );
      }
    },
    [activeIndex, isPaused, isPlaying, playAtIndex]
  );

  const updateEspeakVoice = useCallback(
    (nextVoice: EspeakVoiceId) => {
      setEspeakVoice(nextVoice);
      espeakVoiceRef.current = nextVoice;
      if (
        engineRef.current === 'espeak' &&
        (isPlaying || isPaused) &&
        activeIndex >= 0 &&
        queueRef.current.length > 0
      ) {
        void playAtIndex(
          queueRef.current,
          activeIndex,
          'espeak',
          voiceRef.current,
          nextVoice,
          registerRef.current
        );
      }
    },
    [activeIndex, isPaused, isPlaying, playAtIndex]
  );

  const updatePitchRegister = useCallback(
    (nextRegister: PitchRegister) => {
      setPitchRegister(nextRegister);
      registerRef.current = nextRegister;
      if (
        engineRef.current === 'espeak' &&
        (isPlaying || isPaused) &&
        activeIndex >= 0 &&
        queueRef.current.length > 0
      ) {
        void playAtIndex(
          queueRef.current,
          activeIndex,
          'espeak',
          voiceRef.current,
          espeakVoiceRef.current,
          nextRegister
        );
      }
    },
    [activeIndex, isPaused, isPlaying, playAtIndex]
  );

  const updateBrowserVoice = useCallback(
    (nextUri: string) => {
      setBrowserVoiceURI(nextUri);
      browserVoiceRef.current = nextUri;
      if (
        engineRef.current === 'browser' &&
        (isPlaying || isPaused) &&
        activeIndex >= 0 &&
        queueRef.current.length > 0
      ) {
        void playAtIndex(
          queueRef.current,
          activeIndex,
          'browser',
          voiceRef.current,
          espeakVoiceRef.current,
          registerRef.current
        );
      }
    },
    [activeIndex, isPaused, isPlaying, playAtIndex]
  );

  useEffect(() => {
    const cache = cacheRef.current;
    return () => {
      sessionTokenRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      for (const url of cache.values()) {
        URL.revokeObjectURL(url);
      }
      cache.clear();
    };
  }, []);

  const activeSegment = activeIndex >= 0 ? queue[activeIndex] ?? null : null;

  return {
    engine,
    setEngine: updateEngine,
    voiceName,
    setVoiceName: updateVoiceName,
    espeakVoice,
    setEspeakVoice: updateEspeakVoice,
    pitchRegister,
    setPitchRegister: updatePitchRegister,
    browserVoices,
    browserVoiceURI,
    setBrowserVoiceURI: updateBrowserVoice,
    playbackRate,
    setPlaybackRate: updatePlaybackRate,
    queue,
    activeIndex,
    activeSegment,
    activeSegmentId: activeSegment?.id ?? null,
    activeAudioUrl,
    isLoading,
    isPlaying,
    isPaused,
    error,
    clearError: () => setError(null),
    startQueue,
    testPhrase,
    previewCustomPhrase,
    togglePlayPause,
    stop,
    next,
    previous,
  };
}
