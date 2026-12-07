import { Plus, RotateCcw, SlidersHorizontal, Trash2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import {
  buildSpokenTwiText,
  convertTwiToEspeakPhonemes,
  cueToEspeakPhonemes,
  DEFAULT_TONE_CALIBRATION,
  TWI_SOUND_RULES,
  type LexiconEntry,
  type ToneCalibration,
} from '../data/twiPhonetics';
import type { SpeechEngine } from '../hooks/useTwiSpeech';

interface PhoneticsCoachPanelProps {
  engine: SpeechEngine;
  coachingEnabled: boolean;
  onToggleCoaching: (enabled: boolean) => void;
  autoRulesEnabled: boolean;
  onToggleAutoRules: (enabled: boolean) => void;
  lexicon: LexiconEntry[];
  toneCalibration?: ToneCalibration;
  onOpenToneTrainer?: () => void;
  onAddEntry: (word: string, phonetic: string, note: string) => void;
  onDeleteEntry: (id: string) => void;
  onResetLexicon: () => void;
  onTestPronunciation: (
    label: string,
    twiText: string,
    phoneticOverride?: string,
    espeakOverride?: string
  ) => void;
  previewSampleTwi: string;
}

export function PhoneticsCoachPanel({
  engine,
  coachingEnabled,
  onToggleCoaching,
  autoRulesEnabled,
  onToggleAutoRules,
  lexicon,
  toneCalibration = DEFAULT_TONE_CALIBRATION,
  onOpenToneTrainer,
  onAddEntry,
  onDeleteEntry,
  onResetLexicon,
  onTestPronunciation,
  previewSampleTwi,
}: PhoneticsCoachPanelProps) {
  const [newWord, setNewWord] = useState('');
  const [newPhonetic, setNewPhonetic] = useState('');
  const [newNote, setNewNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const spokenPreview =
    engine === 'espeak'
      ? convertTwiToEspeakPhonemes(previewSampleTwi, {
          enabled: coachingEnabled,
          autoRules: autoRulesEnabled,
          lexicon,
          toneCalibration,
        })
      : buildSpokenTwiText(previewSampleTwi, {
          enabled: coachingEnabled,
          autoRules: autoRulesEnabled,
          lexicon,
        });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const w = newWord.trim();
    const p = newPhonetic.trim();
    if (!w || !p) {
      setFormError('Enter both the Asante Twi word and its phonetic pronunciation.');
      return;
    }
    setFormError(null);
    onAddEntry(w, p, newNote.trim());
    setNewWord('');
    setNewPhonetic('');
    setNewNote('');
  }

  return (
    <div className="bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-6">
      {/* Coaching Mode Toggles */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-stone-200">
        <div className="max-w-xl space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="font-serif text-xl sm:text-2xl font-semibold text-stone-900">
              Asante Twi Phonetics &amp; Pronunciation Coach
            </h3>
            {onOpenToneTrainer && (
              <button
                type="button"
                onClick={onOpenToneTrainer}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Open Full Sound &amp; Tone Trainer</span>
              </button>
            )}
          </div>
          <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
            {engine === 'espeak'
              ? 'eSpeak-NG compiles every Asante Twi word directly into IPA-mapped phonemes ([[tSwE*E]], [[bOfoO]]) so open-mid vowels (ɛ, ɔ) and digraphs (ky, gy, tw, dw, ny, nw) are spoken accurately with zero API keys.'
              : engine === 'mms' || engine === 'kasanoma'
                ? 'Meta MMS-TTS and Kasanoma Piper are natively trained on Akan/Asante Twi. Use the Sound & Tone Trainer to mark Higher (↑), Mid (→), or Lower (↓) word pitch contours and tune pronunciation.'
                : 'Teach Browser Speech and Gemini voices how to pronounce Asante Twi words and Akan vowel/digraph sounds (ɛ → eh, ɔ → aw, tw → chw) without altering the displayed ASWDC spelling.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer text-stone-800 font-medium">
            <input
              type="checkbox"
              checked={coachingEnabled}
              onChange={(e) => onToggleCoaching(e.target.checked)}
              className="w-4 h-4 accent-[#1E3A8A] rounded cursor-pointer"
            />
            <span>Phonetic Coaching Active</span>
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer text-stone-700">
            <input
              type="checkbox"
              checked={autoRulesEnabled}
              disabled={!coachingEnabled}
              onChange={(e) => onToggleAutoRules(e.target.checked)}
              className="w-4 h-4 accent-[#1E3A8A] rounded cursor-pointer disabled:opacity-50"
            />
            <span>Auto Akan G2P Rules (ɛ, ɔ, ky, tw...)</span>
          </label>
        </div>
      </div>

      {/* Teach a Custom Word Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h4 className="text-xs uppercase tracking-widest text-stone-500">
              Custom Pronunciation Lexicon ({lexicon.length} rules saved)
            </h4>
            <button
              type="button"
              onClick={onResetLexicon}
              className="inline-flex items-center gap-1.5 text-xs text-stone-600 hover:text-stone-900 underline-offset-4 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="sm:col-span-4">
              <label htmlFor="twi-word-input" className="sr-only">
                Asante Twi word
              </label>
              <input
                id="twi-word-input"
                type="text"
                value={newWord}
                onChange={(e) => setNewWord(e.target.value)}
                placeholder="Twi word (e.g. Twerɛ)"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="twi-phonetic-input" className="sr-only">
                Phonetic spelling or eSpeak phoneme brackets
              </label>
              <input
                id="twi-phonetic-input"
                type="text"
                value={newPhonetic}
                onChange={(e) => setNewPhonetic(e.target.value)}
                placeholder="Cue or [[phonemes]] (e.g. Chweh-reh)"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="twi-note-input" className="sr-only">
                Optional note
              </label>
              <input
                id="twi-note-input"
                type="text"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Note"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Teach</span>
              </button>
            </div>
          </form>

          {formError && <p className="text-xs text-red-700">{formError}</p>}

          {/* Lexicon Table */}
          <div className="max-h-64 overflow-y-auto border border-stone-200 rounded-lg divide-y divide-stone-200">
            {lexicon.map((entry) => {
              const espeakToken = entry.espeak || cueToEspeakPhonemes(entry.phonetic);
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs hover:bg-[#FBF9F5]"
                >
                  <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-3 items-baseline">
                    <span className="font-semibold text-stone-900 truncate">{entry.word}</span>
                    <span className="font-mono text-[#1E3A8A] truncate">
                      {engine === 'espeak' ? `[[${espeakToken}]]` : entry.phonetic}
                    </span>
                    <span className="text-stone-500 truncate">{entry.note || 'Custom rule'}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onTestPronunciation(
                          entry.word,
                          entry.word,
                          entry.phonetic,
                          `[[${espeakToken}]]`
                        )
                      }
                      aria-label={`Test pronunciation of ${entry.word}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Remove ${entry.word}`}
                      className="p-1.5 rounded text-stone-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Spoken Preview */}
          <div className="p-3.5 rounded-lg bg-[#F3EFE7] border border-stone-200 space-y-1.5">
            <p className="text-[11px] uppercase tracking-widest text-stone-500">
              {engine === 'espeak'
                ? 'Live eSpeak-NG Phoneme Stream (Title)'
                : 'Live Spoken Output Preview (Title)'}
            </p>
            <p className="text-xs text-stone-800 leading-relaxed font-mono break-words">
              {spokenPreview}
            </p>
          </div>
        </div>

        {/* Asante Twi Sound Reference Chart */}
        <div className="lg:col-span-5 space-y-3">
          <h4 className="text-xs uppercase tracking-widest text-stone-500">
            Asante Twi Phonetics Reference
          </h4>
          <div className="border border-stone-200 rounded-lg divide-y divide-stone-200">
            {TWI_SOUND_RULES.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="font-semibold text-stone-900">{rule.grapheme}</span>
                    <span className="font-mono text-stone-500">{rule.ipa}</span>
                    <span className="text-stone-400">·</span>
                    <span className="text-stone-700 font-medium">{rule.exampleTwi}</span>
                  </div>
                  <p className="text-stone-500 mt-0.5">{rule.cue}</p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onTestPronunciation(
                      rule.exampleTwi,
                      rule.exampleTwi,
                      rule.examplePhonetic,
                      rule.exampleEspeak
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                  <span>Hear</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
