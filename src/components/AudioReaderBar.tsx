import {
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Square,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import type { SpeechSegment } from '../data/scriptContent';
import type { LexiconEntry, ToneCalibration } from '../data/twiPhonetics';
import {
  type BrowserVoiceOption,
  ENGINE_OPTIONS,
  ESPEAK_VOICE_OPTIONS,
  PITCH_REGISTER_MAP,
  VOICE_OPTIONS,
  type EspeakVoiceId,
  type PitchRegister,
  type SpeechEngine,
  type VoiceOptionId,
} from '../hooks/useTwiSpeech';
import { PhoneticsCoachPanel } from './PhoneticsCoachPanel';

interface AudioReaderBarProps {
  defaultSegments: SpeechSegment[];
  engine: SpeechEngine;
  onEngineChange: (engine: SpeechEngine) => void;
  voiceName: VoiceOptionId;
  onVoiceChange: (voice: VoiceOptionId) => void;
  espeakVoice: EspeakVoiceId;
  onEspeakVoiceChange: (voice: EspeakVoiceId) => void;
  pitchRegister: PitchRegister;
  onPitchRegisterChange: (register: PitchRegister) => void;
  browserVoices: BrowserVoiceOption[];
  browserVoiceURI: string;
  onBrowserVoiceChange: (uri: string) => void;
  playbackRate: number;
  onPlaybackRateChange: (rate: number) => void;
  activeSegment: SpeechSegment | null;
  activeIndex: number;
  totalQueueLength: number;
  activeAudioUrl: string | null;
  isLoading: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  error: string | null;
  onDismissError: () => void;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onNext: () => void;
  onPrevious: () => void;
  coachingEnabled: boolean;
  onToggleCoaching: (enabled: boolean) => void;
  autoRulesEnabled: boolean;
  onToggleAutoRules: (enabled: boolean) => void;
  lexicon: LexiconEntry[];
  toneCalibration: ToneCalibration;
  onOpenToneTrainer: () => void;
  onAddLexiconEntry: (word: string, phonetic: string, note: string) => void;
  onDeleteLexiconEntry: (id: string) => void;
  onResetLexicon: () => void;
  onTestPronunciation: (
    label: string,
    twiText: string,
    phoneticOverride?: string,
    espeakOverride?: string
  ) => void;
  previewSampleTwi: string;
}

const SPEED_OPTIONS = [0.85, 1, 1.15];
const REGISTER_KEYS: PitchRegister[] = ['low', 'mid', 'high'];

export function AudioReaderBar({
  defaultSegments,
  engine,
  onEngineChange,
  voiceName,
  onVoiceChange,
  espeakVoice,
  onEspeakVoiceChange,
  pitchRegister,
  onPitchRegisterChange,
  browserVoices,
  browserVoiceURI,
  onBrowserVoiceChange,
  playbackRate,
  onPlaybackRateChange,
  activeSegment,
  activeIndex,
  totalQueueLength,
  activeAudioUrl,
  isLoading,
  isPlaying,
  isPaused,
  error,
  onDismissError,
  onTogglePlayPause,
  onStop,
  onNext,
  onPrevious,
  coachingEnabled,
  onToggleCoaching,
  autoRulesEnabled,
  onToggleAutoRules,
  lexicon,
  toneCalibration,
  onOpenToneTrainer,
  onAddLexiconEntry,
  onDeleteLexiconEntry,
  onResetLexicon,
  onTestPronunciation,
  previewSampleTwi,
}: AudioReaderBarProps) {
  const [coachOpen, setCoachOpen] = useState(false);
  const hasActive = isLoading || isPlaying || isPaused;
  const activeEngineMeta = ENGINE_OPTIONS.find((e) => e.id === engine) ?? ENGINE_OPTIONS[0];

  return (
    <div id="audio-reader" className="space-y-4 scroll-mt-24">
      <section
        aria-label="Asante Twi Audio Narration Reader"
        className="bg-[#F3EFE7] border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4"
      >
        {/* Engine Switcher Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-stone-300/70">
          <div
            role="tablist"
            aria-label="Audio speech engine"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#E7E1D5] rounded-md"
          >
            {ENGINE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={engine === opt.id}
                onClick={() => onEngineChange(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  engine === opt.id
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenToneTrainer}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-[#1E3A8A] hover:border-[#1E3A8A] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Tone &amp; Sound Trainer</span>
            </button>

            <button
              type="button"
              onClick={() => setCoachOpen((open) => !open)}
              aria-expanded={coachOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                coachOpen
                  ? 'border-[#1E3A8A] bg-white text-[#1E3A8A]'
                  : 'border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:text-stone-900'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Teach Twi Phonetics</span>
              {coachOpen ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Playback Controls & Voice Options Row */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Left: Primary Playback Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onTogglePlayPause}
              disabled={defaultSegments.length === 0 || isLoading}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>
                    {engine === 'mms' || engine === 'kasanoma'
                      ? 'Preparing Neural Voice'
                      : 'Preparing Audio'}
                  </span>
                </>
              ) : isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pause Reading</span>
                </>
              ) : isPaused ? (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Resume Reading</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Read All Aloud</span>
                </>
              )}
            </button>

            {hasActive && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onPrevious}
                  disabled={activeIndex <= 0 || isLoading}
                  aria-label="Previous segment"
                  className="p-2 rounded-md border border-stone-300 bg-white text-stone-700 hover:text-stone-900 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  disabled={activeIndex < 0 || activeIndex >= totalQueueLength - 1 || isLoading}
                  aria-label="Next segment"
                  className="p-2 rounded-md border border-stone-300 bg-white text-stone-700 hover:text-stone-900 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onStop}
                  aria-label="Stop reading"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-3 h-3" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              </div>
            )}
          </div>

          {/* Right: Engine-Specific Voice, Pitch Register & Speed */}
          <div className="flex flex-wrap items-center gap-3">
            {engine === 'espeak' && (
              <>
                <div className="flex items-center gap-2">
                  <label htmlFor="voice-select" className="text-xs text-stone-600 whitespace-nowrap">
                    Voice
                  </label>
                  <select
                    id="voice-select"
                    value={espeakVoice}
                    onChange={(e) => onEspeakVoiceChange(e.target.value as EspeakVoiceId)}
                    className="px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-800 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] cursor-pointer"
                  >
                    {ESPEAK_VOICE_OPTIONS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div
                  role="group"
                  aria-label="Vocal pitch register"
                  className="flex items-center gap-1 p-1 bg-[#E7E1D5] rounded-md"
                >
                  {REGISTER_KEYS.map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      onClick={() => onPitchRegisterChange(reg)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        pitchRegister === reg
                          ? 'bg-white text-stone-900 shadow-sm'
                          : 'text-stone-600 hover:text-stone-900'
                      }`}
                    >
                      {PITCH_REGISTER_MAP[reg].label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {engine === 'gemini' && (
              <div className="flex items-center gap-2">
                <label htmlFor="voice-select" className="text-xs text-stone-600 whitespace-nowrap">
                  Voice
                </label>
                <select
                  id="voice-select"
                  value={voiceName}
                  onChange={(e) => onVoiceChange(e.target.value as VoiceOptionId)}
                  className="px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-800 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] cursor-pointer"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {engine === 'browser' && browserVoices.length > 0 && (
              <div className="flex items-center gap-2">
                <label htmlFor="voice-select" className="text-xs text-stone-600 whitespace-nowrap">
                  OS Voice
                </label>
                <select
                  id="voice-select"
                  value={browserVoiceURI}
                  onChange={(e) => onBrowserVoiceChange(e.target.value)}
                  className="max-w-[220px] truncate px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-800 focus-visible:outline-2 focus-visible:outline-[#1E3A8A] cursor-pointer"
                >
                  {browserVoices.map((v) => (
                    <option key={v.voiceURI} value={v.voiceURI}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div
              role="group"
              aria-label="Playback speed"
              className="flex items-center gap-1 p-1 bg-[#E7E1D5] rounded-md"
            >
              {SPEED_OPTIONS.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onPlaybackRateChange(rate)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                    playbackRate === rate
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            {activeAudioUrl && engine !== 'browser' && (
              <a
                href={activeAudioUrl}
                download={`asante-twi-${engine}-${activeSegment?.id || 'narration'}.wav`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save .WAV</span>
              </a>
            )}
          </div>
        </div>

        {/* Status & Current Reading Line */}
        <div className="pt-3 border-t border-stone-300/70 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
          {activeSegment ? (
            <p className="font-medium text-stone-800">
              Now reading ({activeEngineMeta.label}): {activeSegment.label}
              <span className="text-stone-500 font-normal ml-2 tabular-nums">
                ({activeIndex + 1} / {totalQueueLength})
              </span>
            </p>
          ) : (
            <p>{activeEngineMeta.summary}</p>
          )}

          <span className="text-stone-500 tabular-nums">
            {defaultSegments.length} audio segments
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-md border border-red-300 bg-red-50 text-xs text-red-900 flex items-center justify-between gap-4"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="text-red-800 font-medium underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {coachOpen && (
        <PhoneticsCoachPanel
          engine={engine}
          coachingEnabled={coachingEnabled}
          onToggleCoaching={onToggleCoaching}
          autoRulesEnabled={autoRulesEnabled}
          onToggleAutoRules={onToggleAutoRules}
          lexicon={lexicon}
          toneCalibration={toneCalibration}
          onOpenToneTrainer={onOpenToneTrainer}
          onAddEntry={onAddLexiconEntry}
          onDeleteEntry={onDeleteLexiconEntry}
          onResetLexicon={onResetLexicon}
          onTestPronunciation={onTestPronunciation}
          previewSampleTwi={previewSampleTwi}
        />
      )}
    </div>
  );
}
