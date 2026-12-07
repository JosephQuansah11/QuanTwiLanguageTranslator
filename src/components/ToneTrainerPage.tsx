import {
  ArrowLeft,
  Download,
  Loader2,
  Plus,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { TranslatedDocument } from '../data/scriptContent';
import {
  autoGeneratePhoneticCue,
  cueToEspeakPhonemes,
  ELONGATION_LABEL_MAP,
  ELONGATION_SYMBOL_MAP,
  elongationToDurationScale,
  formatWordWithToneSymbols,
  splitTwiSyllables,
  stripToneSymbols,
  TONAL_MINIMAL_PAIRS,
  TONE_CALIBRATION_PRESETS,
  TONE_LABEL_MAP,
  TONE_SYMBOL_MAP,
  toneLevelToPitchPct,
  TWI_SOUND_RULES,
  twiWordToEspeakPhonemes,
  type ElongationLevel,
  type LexiconEntry,
  type ToneCalibration,
  type ToneContourSpan,
  type ToneLevel,
} from '../data/twiPhonetics';
import {
  type BrowserVoiceOption,
  ENGINE_OPTIONS,
  ESPEAK_VOICE_OPTIONS,
  PITCH_REGISTER_MAP,
  VOICE_OPTIONS,
  type EspeakVoiceId,
  type PitchRegister,
  type SpeechEngine,
  type SpeechOverrideOptions,
  type VoiceOptionId,
} from '../hooks/useTwiSpeech';
import { CopyButton } from './CopyButton';

interface ToneTrainerPageProps {
  doc: TranslatedDocument;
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
  activeAudioUrl: string | null;
  isLoading: boolean;
  isPlaying: boolean;
  error: string | null;
  onDismissError: () => void;
  onStop: () => void;
  onPreviewPhrase: (
    label: string,
    twiText: string,
    overrideOptions?: SpeechOverrideOptions
  ) => void;
  lexicon: LexiconEntry[];
  onSaveLexiconRule: (entry: Omit<LexiconEntry, 'id'>) => void;
  onDeleteLexiconEntry: (id: string) => void;
  onResetLexicon: () => void;
  toneCalibration: ToneCalibration;
  onChangeCalibration: (cal: ToneCalibration) => void;
  onBackToStudio: () => void;
}

interface WorkbenchToken {
  id: string;
  wordIndex: number;
  wordClean: string;
  syllableIndex: number;
  label: string;
  tone: ToneLevel;
  elongation: ElongationLevel;
}

const SPEED_OPTIONS = [0.85, 1, 1.15];
const REGISTER_KEYS: PitchRegister[] = ['low', 'mid', 'high'];
const TONE_LEVELS: ToneLevel[] = ['H', 'M', 'L'];
const ELONGATION_LEVELS: ElongationLevel[] = ['normal', 'long', 'extra'];

const ELONGATION_DRILLS: {
  id: string;
  label: string;
  marked: string;
  note: string;
}[] = [
  {
    id: 'drill-kese',
    label: 'kɛseɛ (extra wide)',
    marked: '→kɛ·↑seːː·↓ɛ',
    note: 'Sustains -se- to emphasize greatness',
  },
  {
    id: 'drill-da',
    label: 'da (long time / forever)',
    marked: '↑daːː',
    note: 'High sustained vowel duration',
  },
  {
    id: 'drill-nyinaa',
    label: 'nyinaa (all / completely)',
    marked: '↓nyi·↑naaː',
    note: 'Holds final open vowel naturally',
  },
  {
    id: 'drill-onyankopon',
    label: 'Onyankopɔn (reverent hold)',
    marked: '↓O·↑nyan·→ko·↑pɔnː',
    note: 'L-H-M-H contour with reverent lengthening',
  },
];

function toneTileStyle(tone: ToneLevel): string {
  if (tone === 'H') return 'border-[#1E3A8A] bg-[#1E3A8A]/[0.07] text-[#1E3A8A]';
  if (tone === 'L') return 'border-[#78350F] bg-[#78350F]/[0.07] text-[#78350F]';
  return 'border-stone-300 bg-white text-stone-700';
}

function toneButtonClass(active: boolean, tone: ToneLevel): string {
  if (!active) {
    return 'text-stone-500 hover:text-stone-900 hover:bg-stone-100';
  }
  if (tone === 'H') return 'bg-[#1E3A8A] text-white';
  if (tone === 'L') return 'bg-[#78350F] text-white';
  return 'bg-stone-700 text-white';
}

function elongationButtonClass(active: boolean, level: ElongationLevel): string {
  if (!active) {
    return 'text-stone-500 hover:text-stone-900 hover:bg-stone-100';
  }
  if (level === 'extra') return 'bg-[#14532D] text-white';
  if (level === 'long') return 'bg-[#166534]/85 text-white';
  return 'bg-stone-700 text-white';
}

function parseTokensFromText(
  rawText: string,
  mode: 'word' | 'syllable',
  lexicon: LexiconEntry[],
  previousTones: Map<string, ToneLevel>,
  previousElongations: Map<string, ElongationLevel>
): WorkbenchToken[] {
  const lexiconMap = new Map<string, LexiconEntry>();
  for (const item of lexicon) {
    const key = stripToneSymbols(item.word).toLowerCase();
    if (key) lexiconMap.set(key, item);
  }

  const rawWords = rawText.trim().split(/\s+/).filter(Boolean);
  const tokens: WorkbenchToken[] = [];

  rawWords.forEach((rawWord, wordIdx) => {
    const cleanWord = stripToneSymbols(rawWord).replace(/^[“"'‘(]+|[”"'’),.!?;:—–]+$/g, '');
    if (!cleanWord) return;

    const lexMatch = lexiconMap.get(cleanWord.toLowerCase());
    const hasInlineTone = /[↑→↓]/.test(rawWord);
    const hasInlineElong = /ː/.test(rawWord);

    if (mode === 'word') {
      const id = `w-${wordIdx}-${cleanWord.toLowerCase()}`;
      let tone: ToneLevel = previousTones.get(id) ?? 'M';
      let elongation: ElongationLevel = previousElongations.get(id) ?? 'normal';

      if (hasInlineTone) {
        if (rawWord.includes('↑') && !rawWord.includes('↓')) tone = 'H';
        else if (rawWord.includes('↓') && !rawWord.includes('↑')) tone = 'L';
        else if (rawWord.includes('↑')) tone = 'H';
        else if (rawWord.includes('↓')) tone = 'L';
      } else if (!previousTones.has(id) && lexMatch?.tones && lexMatch.tones.length > 0) {
        const highs = lexMatch.tones.filter((t) => t === 'H').length;
        const lows = lexMatch.tones.filter((t) => t === 'L').length;
        if (highs > lows) tone = 'H';
        else if (lows > highs) tone = 'L';
        else tone = lexMatch.tones[0];
      }

      if (hasInlineElong) {
        elongation = rawWord.includes('ːː') ? 'extra' : 'long';
      } else if (
        !previousElongations.has(id) &&
        lexMatch?.elongations &&
        lexMatch.elongations.length > 0
      ) {
        if (lexMatch.elongations.includes('extra')) elongation = 'extra';
        else if (lexMatch.elongations.includes('long')) elongation = 'long';
      }

      tokens.push({
        id,
        wordIndex: wordIdx,
        wordClean: cleanWord,
        syllableIndex: 0,
        label: cleanWord,
        tone,
        elongation,
      });
    } else {
      // Syllable mode
      const syllables =
        lexMatch?.syllables && lexMatch.syllables.length > 0
          ? lexMatch.syllables
          : splitTwiSyllables(cleanWord);

      const inlineTones: ToneLevel[] = [];
      const inlineElongs: ElongationLevel[] = [];
      if (hasInlineTone || hasInlineElong) {
        const dotParts = rawWord.split('·').filter(Boolean);
        for (const part of dotParts) {
          const subChunks = part.split(/(?=[↑→↓])/).filter(Boolean);
          for (const sub of subChunks) {
            let curTone: ToneLevel = 'M';
            let rest = sub;
            if (rest.startsWith('↑')) {
              curTone = 'H';
              rest = rest.slice(1);
            } else if (rest.startsWith('↓')) {
              curTone = 'L';
              rest = rest.slice(1);
            } else if (rest.startsWith('→')) {
              curTone = 'M';
              rest = rest.slice(1);
            }
            const curElong: ElongationLevel = rest.includes('ːː')
              ? 'extra'
              : rest.includes('ː')
                ? 'long'
                : 'normal';
            const subSyls = splitTwiSyllables(rest);
            subSyls.forEach((_, subIdx) => {
              inlineTones.push(curTone);
              inlineElongs.push(subIdx === subSyls.length - 1 ? curElong : 'normal');
            });
          }
        }
      }

      syllables.forEach((syl, sylIdx) => {
        const id = `s-${wordIdx}-${sylIdx}-${syl.toLowerCase()}`;
        let tone: ToneLevel = previousTones.get(id) ?? 'M';
        let elongation: ElongationLevel = previousElongations.get(id) ?? 'normal';

        if (hasInlineTone && inlineTones[sylIdx]) {
          tone = inlineTones[sylIdx];
        } else if (!previousTones.has(id) && lexMatch?.tones?.[sylIdx]) {
          tone = lexMatch.tones[sylIdx];
        }

        if (hasInlineElong && inlineElongs[sylIdx]) {
          elongation = inlineElongs[sylIdx];
        } else if (!previousElongations.has(id) && lexMatch?.elongations?.[sylIdx]) {
          elongation = lexMatch.elongations[sylIdx];
        }

        tokens.push({
          id,
          wordIndex: wordIdx,
          wordClean: cleanWord,
          syllableIndex: sylIdx,
          label: syl,
          tone,
          elongation,
        });
      });
    }
  });

  return tokens;
}

export function ToneTrainerPage({
  doc,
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
  activeAudioUrl,
  isLoading,
  isPlaying,
  error,
  onDismissError,
  onStop,
  onPreviewPhrase,
  lexicon,
  onSaveLexiconRule,
  onDeleteLexiconEntry,
  onResetLexicon,
  toneCalibration,
  onChangeCalibration,
  onBackToStudio,
}: ToneTrainerPageProps) {
  const [practiceText, setPracticeText] = useState('Onyankopɔn ne Awurade bɔfoɔ');
  const [granularity, setGranularity] = useState<'word' | 'syllable'>('syllable');
  const [tokenToneOverrides, setTokenToneOverrides] = useState<Map<string, ToneLevel>>(
    () => new Map()
  );
  const [tokenElongOverrides, setTokenElongOverrides] = useState<Map<string, ElongationLevel>>(
    () => new Map()
  );
  const [selectedWordIndex, setSelectedWordIndex] = useState<number>(0);

  // Manual Lexicon Rule Editor State
  const [ruleWord, setRuleWord] = useState('Onyankopɔn');
  const [ruleSyllablesInput, setRuleSyllablesInput] = useState('O · nyan · ko · pɔn');
  const [ruleTones, setRuleTones] = useState<ToneLevel[]>(['L', 'H', 'M', 'H']);
  const [ruleElongations, setRuleElongations] = useState<ElongationLevel[]>([
    'normal',
    'normal',
    'normal',
    'normal',
  ]);
  const [rulePhonetic, setRulePhonetic] = useState('Oh-nyahn-kaw-pawn');
  const [ruleEspeak, setRuleEspeak] = useState("On^aNkO'pOn");
  const [ruleNote, setRuleNote] = useState('Almighty God · rise on -nyan- and -pɔn');
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleFeedback, setRuleFeedback] = useState<string | null>(null);

  const scriptSentenceChoices = useMemo(() => {
    const items: { label: string; text: string }[] = [{ label: 'Title', text: doc.titleTwi }];
    doc.sections.forEach((sec) => {
      sec.blocks.slice(0, 2).forEach((blk, idx) => {
        const firstSentence = blk.twi.split(/[.!?]/)[0]?.trim();
        if (firstSentence) {
          items.push({
            label: `${sec.navLabel} (${idx + 1})`,
            text: firstSentence,
          });
        }
      });
    });
    return items.slice(0, 8);
  }, [doc]);

  const tokens = useMemo(
    () =>
      parseTokensFromText(
        practiceText,
        granularity,
        lexicon,
        tokenToneOverrides,
        tokenElongOverrides
      ),
    [practiceText, granularity, lexicon, tokenToneOverrides, tokenElongOverrides]
  );

  const symbolMarkedText = useMemo(() => {
    if (tokens.length === 0) return '';
    if (granularity === 'word') {
      return tokens
        .map((t) => `${TONE_SYMBOL_MAP[t.tone]}${t.label}${ELONGATION_SYMBOL_MAP[t.elongation]}`)
        .join(' ');
    }
    const grouped: string[] = [];
    let currentWordIdx = -1;
    let parts: string[] = [];
    for (const tok of tokens) {
      if (tok.wordIndex !== currentWordIdx) {
        if (parts.length > 0) grouped.push(parts.join('·'));
        currentWordIdx = tok.wordIndex;
        parts = [];
      }
      parts.push(
        `${TONE_SYMBOL_MAP[tok.tone]}${tok.label}${ELONGATION_SYMBOL_MAP[tok.elongation]}`
      );
    }
    if (parts.length > 0) grouped.push(parts.join('·'));
    return grouped.join(' ');
  }, [tokens, granularity]);

  const contourSpans: ToneContourSpan[] = useMemo(
    () =>
      tokens.map((t) => ({
        text: t.label,
        pitchPct: toneLevelToPitchPct(t.tone, toneCalibration),
        durationScale: elongationToDurationScale(t.elongation, toneCalibration),
        tone: t.tone,
        elongation: t.elongation,
      })),
    [tokens, toneCalibration]
  );

  const filteredLexicon = useMemo(() => {
    const q = ruleSearch.trim().toLowerCase();
    if (!q) return lexicon;
    return lexicon.filter(
      (entry) =>
        entry.word.toLowerCase().includes(q) ||
        entry.phonetic.toLowerCase().includes(q) ||
        (entry.note ?? '').toLowerCase().includes(q)
    );
  }, [lexicon, ruleSearch]);

  const parsedRuleSyllables = useMemo(() => {
    const manual = ruleSyllablesInput
      .split(/[·\-/\s]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (manual.length > 0) return manual;
    return splitTwiSyllables(ruleWord);
  }, [ruleSyllablesInput, ruleWord]);

  const normalizedRuleTones = useMemo(
    () => parsedRuleSyllables.map((_, idx) => ruleTones[idx] ?? 'M'),
    [parsedRuleSyllables, ruleTones]
  );

  const normalizedRuleElongs = useMemo(
    () => parsedRuleSyllables.map((_, idx) => ruleElongations[idx] ?? 'normal'),
    [parsedRuleSyllables, ruleElongations]
  );

  function handleSetTokenTone(tokenId: string, tone: ToneLevel, wordIndex: number) {
    setSelectedWordIndex(wordIndex);
    setTokenToneOverrides((prev) => {
      const next = new Map(prev);
      next.set(tokenId, tone);
      return next;
    });
  }

  function handleSetTokenElongation(
    tokenId: string,
    elongation: ElongationLevel,
    wordIndex: number
  ) {
    setSelectedWordIndex(wordIndex);
    setTokenElongOverrides((prev) => {
      const next = new Map(prev);
      next.set(tokenId, elongation);
      return next;
    });
  }

  function handlePracticeTextChange(nextText: string) {
    setPracticeText(nextText);
    setTokenToneOverrides(new Map());
    setTokenElongOverrides(new Map());
    setSelectedWordIndex(0);
  }

  function handleClearPracticeMarks() {
    const stripped = stripToneSymbols(practiceText);
    setPracticeText(stripped);
    const resetTones = new Map<string, ToneLevel>();
    const resetElongs = new Map<string, ElongationLevel>();
    tokens.forEach((tok) => {
      resetTones.set(tok.id, 'M');
      resetElongs.set(tok.id, 'normal');
    });
    setTokenToneOverrides(resetTones);
    setTokenElongOverrides(resetElongs);
  }

  function handleApplyInlinePattern(pattern: ToneLevel) {
    const nextMap = new Map(tokenToneOverrides);
    tokens.forEach((tok) => {
      if (tok.wordIndex === selectedWordIndex) {
        nextMap.set(tok.id, pattern);
      }
    });
    setTokenToneOverrides(nextMap);
  }

  function handleApplyInlineElongation(level: ElongationLevel) {
    const nextMap = new Map(tokenElongOverrides);
    tokens.forEach((tok) => {
      if (tok.wordIndex === selectedWordIndex) {
        nextMap.set(tok.id, level);
      }
    });
    setTokenElongOverrides(nextMap);
  }

  function handleLoadWordIntoRuleEditor(wordIndex: number) {
    const wordTokens = tokens.filter((t) => t.wordIndex === wordIndex);
    if (wordTokens.length === 0) return;
    const cleanWord = wordTokens[0].wordClean;
    const existing = lexicon.find(
      (e) => stripToneSymbols(e.word).toLowerCase() === cleanWord.toLowerCase()
    );
    const syls =
      granularity === 'syllable'
        ? wordTokens.map((t) => t.label)
        : existing?.syllables && existing.syllables.length > 0
          ? existing.syllables
          : splitTwiSyllables(cleanWord);

    const tones: ToneLevel[] =
      granularity === 'syllable'
        ? wordTokens.map((t) => t.tone)
        : syls.map((_, i) => existing?.tones?.[i] ?? wordTokens[0].tone);

    const elongs: ElongationLevel[] =
      granularity === 'syllable'
        ? wordTokens.map((t) => t.elongation)
        : syls.map((_, i) => existing?.elongations?.[i] ?? wordTokens[0].elongation);

    setRuleWord(cleanWord);
    setRuleSyllablesInput(syls.join(' · '));
    setRuleTones(tones);
    setRuleElongations(elongs);
    setRulePhonetic(existing?.phonetic || autoGeneratePhoneticCue(cleanWord, tones));
    setRuleEspeak(existing?.espeak || twiWordToEspeakPhonemes(cleanWord));
    setRuleNote(existing?.note || '');
    setRuleFeedback(`Loaded "${cleanWord}" into the rule trainer below.`);
    document.getElementById('rule-trainer-form')?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleHearWorkbench(bypassTones = false) {
    if (!practiceText.trim()) return;
    const clean = stripToneSymbols(practiceText);
    onPreviewPhrase(
      bypassTones ? 'Trainer · Flat Baseline' : 'Trainer · Tone & Stretch Contour',
      bypassTones ? clean : symbolMarkedText || clean,
      bypassTones
        ? { bypassTones: true }
        : {
            overrideSpans: contourSpans,
          }
    );
  }

  function handleRuleWordInputChange(nextWord: string) {
    setRuleWord(nextWord);
    const clean = stripToneSymbols(nextWord);
    const syls = splitTwiSyllables(clean);
    setRuleSyllablesInput(syls.join(' · '));
    setRuleTones((prev) => syls.map((_, idx) => prev[idx] ?? 'M'));
    setRuleElongations((prev) => syls.map((_, idx) => prev[idx] ?? 'normal'));
    setRuleEspeak(twiWordToEspeakPhonemes(clean));
    setRulePhonetic(autoGeneratePhoneticCue(clean, syls.map((_, idx) => ruleTones[idx] ?? 'M')));
  }

  function handleSetRuleSyllableTone(idx: number, tone: ToneLevel) {
    const nextTones = parsedRuleSyllables.map((_, i) => (i === idx ? tone : normalizedRuleTones[i]));
    setRuleTones(nextTones);
  }

  function handleSetRuleSyllableElongation(idx: number, level: ElongationLevel) {
    const nextElongs = parsedRuleSyllables.map((_, i) =>
      i === idx ? level : normalizedRuleElongs[i]
    );
    setRuleElongations(nextElongs);
  }

  function handleSaveRuleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanWord = stripToneSymbols(ruleWord).trim();
    const cleanPhonetic =
      rulePhonetic.trim() || autoGeneratePhoneticCue(cleanWord, normalizedRuleTones);
    if (!cleanWord) {
      setRuleFeedback('Please enter an Asante Twi word to train.');
      return;
    }

    const cleanEspeak = ruleEspeak.trim() || cueToEspeakPhonemes(cleanPhonetic);
    onSaveLexiconRule({
      word: cleanWord,
      phonetic: cleanPhonetic,
      espeak: cleanEspeak,
      syllables: parsedRuleSyllables,
      tones: normalizedRuleTones,
      elongations: normalizedRuleElongs,
      note: ruleNote.trim() || undefined,
    });
    setRuleFeedback(
      `Saved "${cleanWord}" (${formatWordWithToneSymbols(
        parsedRuleSyllables,
        normalizedRuleTones,
        normalizedRuleElongs
      )}) to the sound model.`
    );
  }

  function handleHearRuleEntry(entry: LexiconEntry) {
    const syls =
      entry.syllables && entry.syllables.length > 0
        ? entry.syllables
        : splitTwiSyllables(entry.word);
    const tones =
      entry.tones && entry.tones.length > 0 ? entry.tones : syls.map(() => 'M' as ToneLevel);
    const elongs =
      entry.elongations && entry.elongations.length > 0
        ? entry.elongations
        : syls.map(() => 'normal' as ElongationLevel);

    const spans: ToneContourSpan[] =
      tones.length === syls.length
        ? syls.map((s, idx) => ({
            text: s,
            pitchPct: toneLevelToPitchPct(tones[idx], toneCalibration),
            durationScale: elongationToDurationScale(elongs[idx] ?? 'normal', toneCalibration),
            tone: tones[idx],
            elongation: elongs[idx] ?? 'normal',
          }))
        : [
            {
              text: entry.word,
              pitchPct: toneLevelToPitchPct(tones[0], toneCalibration),
              durationScale: elongationToDurationScale(elongs[0] ?? 'normal', toneCalibration),
              tone: tones[0],
              elongation: elongs[0] ?? 'normal',
            },
          ];

    const dominantScale = Math.max(...spans.map((s) => s.durationScale), 1);
    const rateAttr =
      dominantScale > 1.08
        ? ` rate="${Math.max(42, Math.min(95, Math.round(100 / dominantScale)))}%"`
        : '';

    onPreviewPhrase(
      `Trained Rule · ${entry.word}`,
      tones.length === syls.length ? formatWordWithToneSymbols(syls, tones, elongs) : entry.word,
      {
        overrideSpans: spans,
        espeakPhonemes:
          engine === 'espeak'
            ? `<speak><prosody pitch="${
                toneLevelToPitchPct(tones[0] ?? 'M', toneCalibration) >= 0 ? '+' : ''
              }${toneLevelToPitchPct(tones[0] ?? 'M', toneCalibration)}%"${rateAttr}>[[${
                entry.espeak || cueToEspeakPhonemes(entry.phonetic)
              }]]</prosody></speak>`
            : undefined,
      }
    );
  }

  function handleLoadPairIntoWorkbench(
    word: string,
    syllables: string[],
    tones: ToneLevel[],
    phonetic: string,
    gloss: string
  ) {
    const marked = formatWordWithToneSymbols(syllables, tones);
    setGranularity('syllable');
    setPracticeText(marked);
    setTokenToneOverrides(new Map());
    setTokenElongOverrides(new Map());
    setRuleWord(word);
    setRuleSyllablesInput(syllables.join(' · '));
    setRuleTones(tones);
    setRuleElongations(syllables.map(() => 'normal'));
    setRulePhonetic(phonetic);
    setRuleEspeak(twiWordToEspeakPhonemes(word));
    setRuleNote(gloss);
  }

  function handleExportRules() {
    const blob = new Blob([JSON.stringify(lexicon, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'asante-twi-sound-model-rules.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // SVG Pitch & Length Contour Geometry
  const svgWidth = Math.max(420, contourSpans.length * 80);
  const svgHeight = 96;
  const pitchNodes = contourSpans.map((span, idx) => {
    const x =
      contourSpans.length === 1
        ? svgWidth / 2
        : 40 + (idx / (contourSpans.length - 1)) * (svgWidth - 80);
    const y = span.tone === 'H' ? 20 : span.tone === 'L' ? 76 : 48;
    const width = span.elongation === 'extra' ? 32 : span.elongation === 'long' ? 20 : 10;
    return { x, y, width, span };
  });
  const svgPoints = pitchNodes.map((n) => `${n.x},${n.y}`).join(' ');

  return (
    <div className="space-y-10">
      {/* Page Editorial Header */}
      <section className="pb-8 border-b border-stone-200">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest text-stone-500">
            <span>Manual Sound &amp; Tone Studio</span>
            <span aria-hidden="true">·</span>
            <span className="text-stone-800 font-medium">Asante Twi (ASWDC)</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lexicon.length} Trained Rules</span>
          </div>

          <button
            type="button"
            onClick={onBackToStudio}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Script Studio</span>
          </button>
        </div>

        <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 leading-[1.12] text-balance max-w-3xl">
          Train Asante Twi Pronunciation, Tone &amp; Sound Elongation
        </h1>
        <p className="mt-3 text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
          Mark where voice pitch rises (<span className="font-semibold text-[#1E3A8A]">↑ High</span>
          ), holds steady (<span className="font-semibold text-stone-800">→ Mid</span>), or drops (
          <span className="font-semibold text-[#78350F]">↓ Low</span>), elongate vowels or syllables
          (<span className="font-semibold text-[#14532D]">ː Long / ːː Extra</span>), and calibrate
          both pitch height and stretch multipliers across every voice engine.
        </p>
      </section>

      {/* Active Engine & Playback Controls */}
      <section
        aria-label="Trainer speech engine controls"
        className="bg-[#F3EFE7] border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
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

          <div className="flex flex-wrap items-center gap-2.5">
            {engine === 'espeak' && (
              <>
                <select
                  aria-label="eSpeak voice"
                  value={espeakVoice}
                  onChange={(e) => onEspeakVoiceChange(e.target.value as EspeakVoiceId)}
                  className="px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-800 cursor-pointer"
                >
                  {ESPEAK_VOICE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-1 p-1 bg-[#E7E1D5] rounded-md">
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
              <select
                aria-label="Gemini voice"
                value={voiceName}
                onChange={(e) => onVoiceChange(e.target.value as VoiceOptionId)}
                className="px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-800 cursor-pointer"
              >
                {VOICE_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            )}

            {engine === 'browser' && browserVoices.length > 0 && (
              <select
                aria-label="Browser OS voice"
                value={browserVoiceURI}
                onChange={(e) => onBrowserVoiceChange(e.target.value)}
                className="max-w-[200px] truncate px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-800 cursor-pointer"
              >
                {browserVoices.map((v) => (
                  <option key={v.voiceURI} value={v.voiceURI}>
                    {v.label}
                  </option>
                ))}
              </select>
            )}

            <div className="flex items-center gap-1 p-1 bg-[#E7E1D5] rounded-md">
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

            {(isPlaying || isLoading) && (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
              >
                <Square className="w-3 h-3" aria-hidden="true" />
                <span>Stop</span>
              </button>
            )}

            {activeAudioUrl && engine !== 'browser' && (
              <a
                href={activeAudioUrl}
                download={`twi-trainer-${engine}.wav`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save .WAV</span>
              </a>
            )}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-md border border-red-300 bg-red-50 text-xs text-red-900 flex items-center justify-between gap-4"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onDismissError}
              className="font-medium underline underline-offset-2 shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </section>

      {/* Main Focal Workbench: Left (8 cols) Tone & Elongation Sequencer / Right (4 cols) Calibration */}
      <section
        aria-label="Interactive tone and elongation workbench"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Phrase Input + Clickable Word/Syllable Tone & Elongation Tiles + SVG Curve */}
        <div className="lg:col-span-8 bg-white border border-stone-200 rounded-xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-stone-200">
            <div>
              <p className="text-xs uppercase tracking-widest text-stone-500">
                01. Interactive Pitch &amp; Elongation Sequencer
              </p>
              <h2 className="font-serif text-2xl font-semibold text-stone-900 mt-1">
                Set Pitch (↑ → ↓) &amp; Sound Stretch (ː / ːː)
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Tone assignment granularity"
              className="flex items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg"
            >
              <button
                type="button"
                role="tab"
                aria-selected={granularity === 'word'}
                onClick={() => setGranularity('word')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  granularity === 'word'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Word Level
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={granularity === 'syllable'}
                onClick={() => setGranularity('syllable')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  granularity === 'syllable'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                Syllable Level
              </button>
            </div>
          </div>

          {/* Phrase Input + Script Selector + Elongation Drills */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="tone-practice-input" className="text-xs font-medium text-stone-700">
                Asante Twi Practice Word or Phrase (type ↑, →, ↓ or ː / ːː inline)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Load sentence from current script"
                  value=""
                  onChange={(e) => {
                    if (e.target.value) handlePracticeTextChange(e.target.value);
                  }}
                  className="max-w-[200px] px-2.5 py-1.5 rounded-md border border-stone-300 bg-[#FBF9F5] text-xs text-stone-700 cursor-pointer"
                >
                  <option value="">Load from script...</option>
                  {scriptSentenceChoices.map((item) => (
                    <option key={item.label} value={item.text}>
                      {item.label}: {item.text.slice(0, 42)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleClearPracticeMarks}
                  className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-white text-xs text-stone-600 hover:text-stone-900 cursor-pointer"
                >
                  Reset Marks
                </button>
              </div>
            </div>

            <textarea
              id="tone-practice-input"
              rows={2}
              value={practiceText}
              onChange={(e) => handlePracticeTextChange(e.target.value)}
              placeholder="Enter Asante Twi words, e.g. Onyankopɔn ne Awurade bɔfoɔ"
              className="w-full px-3.5 py-2.5 rounded-lg border border-stone-300 bg-[#FBF9F5] text-base font-medium text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
            />

            {/* Quick Insert Bar: Pitch + Elongation Symbols + Sample Drills */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600">
              <div className="flex flex-wrap items-center gap-1.5">
                <span>Insert:</span>
                {TONE_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPracticeText((prev) => `${prev}${TONE_SYMBOL_MAP[lvl]}`)}
                    className="px-2 py-1 rounded border border-stone-300 bg-white text-stone-800 font-medium hover:border-stone-400 cursor-pointer"
                  >
                    {TONE_SYMBOL_MAP[lvl]} {TONE_LABEL_MAP[lvl]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPracticeText((prev) => `${prev}ː`)}
                  className="px-2 py-1 rounded border border-stone-300 bg-white text-[#14532D] font-medium hover:border-[#14532D] cursor-pointer"
                >
                  ː Long
                </button>
                <button
                  type="button"
                  onClick={() => setPracticeText((prev) => `${prev}ːː`)}
                  className="px-2 py-1 rounded border border-stone-300 bg-white text-[#14532D] font-medium hover:border-[#14532D] cursor-pointer"
                >
                  ːː Extra
                </button>
              </div>
              <button
                type="button"
                onClick={() => handleLoadWordIntoRuleEditor(selectedWordIndex)}
                className="text-[#1E3A8A] font-medium hover:underline underline-offset-4 cursor-pointer"
              >
                Train selected word in lexicon below
              </button>
            </div>

            {/* Quick Elongated Twi Examples */}
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="text-stone-500">Elongation examples:</span>
              {ELONGATION_DRILLS.map((drill) => (
                <button
                  key={drill.id}
                  type="button"
                  onClick={() => {
                    setGranularity('syllable');
                    handlePracticeTextChange(drill.marked);
                  }}
                  title={drill.note}
                  className="px-2.5 py-1 rounded border border-stone-200 bg-[#FBF9F5] text-stone-700 hover:border-stone-400 hover:text-stone-900 cursor-pointer"
                >
                  {drill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Clickable Pitch & Stretch Tiles */}
          {tokens.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                <span>
                  Click pitch (↑ → ↓) and stretch (1x · ː · ːː) on each{' '}
                  {granularity === 'word' ? 'word' : 'syllable'}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>Word quick-set:</span>
                  {TONE_LEVELS.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleApplyInlinePattern(lvl)}
                      className="px-2 py-0.5 rounded border border-stone-300 bg-[#FBF9F5] text-stone-700 hover:text-stone-900 cursor-pointer"
                    >
                      {TONE_SYMBOL_MAP[lvl]}
                    </button>
                  ))}
                  {ELONGATION_LEVELS.map((el) => (
                    <button
                      key={el}
                      type="button"
                      onClick={() => handleApplyInlineElongation(el)}
                      className="px-2 py-0.5 rounded border border-stone-300 bg-[#FBF9F5] text-[#14532D] hover:text-stone-900 cursor-pointer"
                    >
                      {ELONGATION_LABEL_MAP[el]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {tokens.map((tok) => (
                  <div
                    key={tok.id}
                    onClick={() => setSelectedWordIndex(tok.wordIndex)}
                    className={`rounded-lg border px-3 py-2.5 min-w-[104px] flex flex-col items-center gap-2 transition-colors ${toneTileStyle(
                      tok.tone
                    )} ${
                      tok.wordIndex === selectedWordIndex ? 'ring-1 ring-stone-400/60' : ''
                    }`}
                  >
                    <div className="flex items-baseline gap-1">
                      <span className="text-xs font-mono opacity-80">
                        {TONE_SYMBOL_MAP[tok.tone]}
                      </span>
                      <span className="text-sm font-semibold text-stone-900">{tok.label}</span>
                      {tok.elongation !== 'normal' && (
                        <span className="text-xs font-mono font-bold text-[#14532D]">
                          {ELONGATION_SYMBOL_MAP[tok.elongation]}
                        </span>
                      )}
                    </div>

                    {/* Pitch Contour Row */}
                    <div className="flex items-center gap-1 bg-white/90 p-0.5 rounded border border-stone-200">
                      {TONE_LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          aria-label={`Set ${tok.label} to ${TONE_LABEL_MAP[lvl]} pitch`}
                          aria-pressed={tok.tone === lvl}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetTokenTone(tok.id, lvl, tok.wordIndex);
                          }}
                          className={`px-2 py-0.5 text-xs font-semibold rounded transition-colors cursor-pointer ${toneButtonClass(
                            tok.tone === lvl,
                            lvl
                          )}`}
                        >
                          {TONE_SYMBOL_MAP[lvl]}
                        </button>
                      ))}
                    </div>

                    {/* Sound Elongation Row */}
                    <div
                      role="group"
                      aria-label={`Set duration length for ${tok.label}`}
                      className="flex items-center gap-1 bg-white/90 p-0.5 rounded border border-stone-200"
                    >
                      {ELONGATION_LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          aria-label={`Set ${tok.label} stretch to ${ELONGATION_LABEL_MAP[lvl]}`}
                          aria-pressed={tok.elongation === lvl}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetTokenElongation(tok.id, lvl, tok.wordIndex);
                          }}
                          className={`px-1.5 py-0.5 text-[11px] font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${elongationButtonClass(
                            tok.elongation === lvl,
                            lvl
                          )}`}
                        >
                          {lvl === 'normal' ? '1x' : ELONGATION_SYMBOL_MAP[lvl]}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* SVG Live Pitch & Length Contour Graph */}
              <div className="bg-[#FBF9F5] border border-stone-200 rounded-lg p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                  <span>Visual Pitch &amp; Vowel Stretch Contour</span>
                  <span className="font-mono text-[11px] tabular-nums">
                    ↑ {toneCalibration.highPct >= 0 ? `+${toneCalibration.highPct}%` : `${toneCalibration.highPct}%`} · ↓ {toneCalibration.lowPct}% · ː {toneCalibration.longScale.toFixed(2)}x · ːː {toneCalibration.extraScale.toFixed(2)}x
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    className="w-full min-w-[420px] h-24"
                    role="img"
                    aria-label="Pitch and vowel length contour curve across syllables and words"
                  >
                    <line
                      x1={16}
                      y1={20}
                      x2={svgWidth - 16}
                      y2={20}
                      stroke="#E7E5E4"
                      strokeDasharray="3 3"
                    />
                    <line x1={16} y1={48} x2={svgWidth - 16} y2={48} stroke="#D6D3D1" />
                    <line
                      x1={16}
                      y1={76}
                      x2={svgWidth - 16}
                      y2={76}
                      stroke="#E7E5E4"
                      strokeDasharray="3 3"
                    />
                    <text x={4} y={24} fontSize="10" fill="#1E3A8A" fontWeight="600">
                      ↑
                    </text>
                    <text x={4} y={52} fontSize="10" fill="#78716C" fontWeight="600">
                      →
                    </text>
                    <text x={4} y={80} fontSize="10" fill="#78350F" fontWeight="600">
                      ↓
                    </text>
                    {pitchNodes.length > 1 && (
                      <polyline
                        fill="none"
                        stroke="#1E3A8A"
                        strokeWidth="2"
                        strokeLinejoin="round"
                        points={svgPoints}
                      />
                    )}
                    {pitchNodes.map((node, idx) => (
                      <g key={`${node.span.text}-${idx}`}>
                        <rect
                          x={node.x - node.width / 2}
                          y={node.y - 5}
                          width={node.width}
                          height={10}
                          rx={5}
                          fill={
                            node.span.elongation !== 'normal'
                              ? '#14532D'
                              : node.span.tone === 'H'
                                ? '#1E3A8A'
                                : node.span.tone === 'L'
                                  ? '#78350F'
                                  : '#57534E'
                          }
                        />
                        <text
                          x={node.x}
                          y={node.y > 60 ? node.y - 11 : node.y + 16}
                          textAnchor="middle"
                          fontSize="11"
                          fill="#1C1917"
                          fontWeight="500"
                        >
                          {node.span.text}
                          {ELONGATION_SYMBOL_MAP[node.span.elongation]}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>

              {/* Formatted Symbol Output & Playback Actions */}
              <div className="p-4 rounded-lg bg-[#F3EFE7] border border-stone-200 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-[11px] uppercase tracking-widest text-stone-500">
                    Marked Pitch &amp; Elongation Notation
                  </p>
                  <p className="font-mono text-sm text-stone-900 break-words">{symbolMarkedText}</p>
                </div>
                <CopyButton
                  text={symbolMarkedText}
                  label="Copy Symbols"
                  copiedLabel="Copied"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={isLoading || tokens.length === 0}
                  onClick={() => handleHearWorkbench(false)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Hear with Tone &amp; Elongation</span>
                </button>

                <button
                  type="button"
                  disabled={isLoading || tokens.length === 0}
                  onClick={() => handleHearWorkbench(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-stone-300 bg-white text-stone-800 text-xs font-medium hover:border-stone-400 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare Flat (No Marks)</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right: Adjustable Pitch & Duration Calibration Panel */}
        <aside className="lg:col-span-4 bg-[#F3EFE7] border border-stone-200 rounded-xl p-6 space-y-6">
          <div className="space-y-1 pb-4 border-b border-stone-300/70">
            <p className="text-xs uppercase tracking-widest text-stone-500">
              02. Pitch &amp; Stretch Calibration
            </p>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Adjust ↑ · → · ↓ &amp; ː Levels
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              Control exact pitch lift/drop and how long sustained sounds (ː / ːː) are held.
            </p>
          </div>

          {/* Presets */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-stone-700">Quick Calibration Presets</span>
            <div className="grid grid-cols-3 gap-1.5">
              {TONE_CALIBRATION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeCalibration(preset.calibration)}
                  className="px-2.5 py-2 rounded-md border border-stone-300 bg-white text-[11px] font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* High Tone Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-high-tone" className="font-semibold text-[#1E3A8A]">
                ↑ Higher Tone Lift
              </label>
              <span className="font-mono font-semibold text-stone-900 tabular-nums">
                +{toneCalibration.highPct}%
              </span>
            </div>
            <input
              id="slider-high-tone"
              type="range"
              min={8}
              max={45}
              step={1}
              value={toneCalibration.highPct}
              onChange={(e) =>
                onChangeCalibration({ ...toneCalibration, highPct: Number(e.target.value) })
              }
              className="w-full accent-[#1E3A8A] cursor-pointer"
            />
          </div>

          {/* Mid Tone Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-mid-tone" className="font-semibold text-stone-800">
                → Mid Tone Baseline
              </label>
              <span className="font-mono font-semibold text-stone-900 tabular-nums">
                {toneCalibration.midPct >= 0
                  ? `+${toneCalibration.midPct}%`
                  : `${toneCalibration.midPct}%`}
              </span>
            </div>
            <input
              id="slider-mid-tone"
              type="range"
              min={-10}
              max={10}
              step={1}
              value={toneCalibration.midPct}
              onChange={(e) =>
                onChangeCalibration({ ...toneCalibration, midPct: Number(e.target.value) })
              }
              className="w-full accent-stone-700 cursor-pointer"
            />
          </div>

          {/* Low Tone Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="slider-low-tone" className="font-semibold text-[#78350F]">
                ↓ Lower Tone Drop
              </label>
              <span className="font-mono font-semibold text-stone-900 tabular-nums">
                {toneCalibration.lowPct}%
              </span>
            </div>
            <input
              id="slider-low-tone"
              type="range"
              min={-38}
              max={-8}
              step={1}
              value={toneCalibration.lowPct}
              onChange={(e) =>
                onChangeCalibration({ ...toneCalibration, lowPct: Number(e.target.value) })
              }
              className="w-full accent-[#78350F] cursor-pointer"
            />
          </div>

          {/* Elongation Calibration Sliders */}
          <div className="space-y-4 pt-3 border-t border-stone-300/70">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-long-stretch" className="font-semibold text-[#14532D]">
                  ː Long Sound Stretch
                </label>
                <span className="font-mono font-semibold text-stone-900 tabular-nums">
                  {toneCalibration.longScale.toFixed(2)}x
                </span>
              </div>
              <input
                id="slider-long-stretch"
                type="range"
                min={1.2}
                max={2.4}
                step={0.05}
                value={toneCalibration.longScale}
                onChange={(e) =>
                  onChangeCalibration({ ...toneCalibration, longScale: Number(e.target.value) })
                }
                className="w-full accent-[#14532D] cursor-pointer"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="slider-extra-stretch" className="font-semibold text-[#14532D]">
                  ːː Extra Long Stretch
                </label>
                <span className="font-mono font-semibold text-stone-900 tabular-nums">
                  {toneCalibration.extraScale.toFixed(2)}x
                </span>
              </div>
              <input
                id="slider-extra-stretch"
                type="range"
                min={1.6}
                max={3.4}
                step={0.05}
                value={toneCalibration.extraScale}
                onChange={(e) =>
                  onChangeCalibration({ ...toneCalibration, extraScale: Number(e.target.value) })
                }
                className="w-full accent-[#14532D] cursor-pointer"
              />
            </div>
          </div>

          {/* Transition Glide Style */}
          <div className="space-y-2 pt-2 border-t border-stone-300/70">
            <span className="text-xs font-medium text-stone-700">Tone Transition Glide</span>
            <div className="grid grid-cols-3 gap-1 p-1 bg-[#E7E1D5] rounded-md">
              {(['crisp', 'smooth', 'slow'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeCalibration({ ...toneCalibration, smoothness: mode })}
                  className={`py-1.5 text-xs font-medium rounded capitalize transition-colors cursor-pointer ${
                    toneCalibration.smoothness === mode
                      ? 'bg-white text-stone-900 shadow-sm'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Symbol Key Legend */}
          <dl className="pt-3 border-t border-stone-300/70 space-y-2 text-xs">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-mono font-semibold text-[#1E3A8A]">↑ High Tone</dt>
              <dd className="text-stone-600 text-right">High Akan pitch register</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-mono font-semibold text-stone-800">→ Mid Tone</dt>
              <dd className="text-stone-600 text-right">Level / downstepped center</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-mono font-semibold text-[#78350F]">↓ Low Tone</dt>
              <dd className="text-stone-600 text-right">Grounded lower pitch</dd>
            </div>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="font-mono font-semibold text-[#14532D]">ː / ːː Stretch</dt>
              <dd className="text-stone-600 text-right">Long / sustained vowel hold</dd>
            </div>
          </dl>
        </aside>
      </section>

      {/* Section 3: Manual Pronunciation & Sound Lexicon Trainer */}
      <section
        id="rule-trainer-form"
        aria-label="Manual pronunciation and lexicon rule trainer"
        className="bg-white border border-stone-200 rounded-xl p-6 space-y-6 scroll-mt-24"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-stone-200">
          <div className="max-w-2xl space-y-1">
            <p className="text-xs uppercase tracking-widest text-stone-500">
              03. Persistent Model Lexicon
            </p>
            <h2 className="font-serif text-2xl font-semibold text-stone-900">
              Teach Custom Words, Tone Contours &amp; Stretched Vowels
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              Every word rule you save here trains the Audio Reader permanently—so full devotional
              scripts and teleprompter readings inherit your pronunciation, pitch, and stretch marks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportRules}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export Rules (.JSON)</span>
            </button>
            <button
              type="button"
              onClick={onResetLexicon}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Column */}
          <form onSubmit={handleSaveRuleSubmit} className="lg:col-span-5 space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="rule-word-input" className="text-xs font-medium text-stone-700">
                Asante Twi Word
              </label>
              <input
                id="rule-word-input"
                type="text"
                value={ruleWord}
                onChange={(e) => handleRuleWordInputChange(e.target.value)}
                placeholder="e.g. Onyankopɔn"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="rule-syllables-input" className="text-xs font-medium text-stone-700">
                  Syllable Breakdown (separate with · or -)
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const syls = splitTwiSyllables(ruleWord);
                    setRuleSyllablesInput(syls.join(' · '));
                    setRuleTones(syls.map(() => 'M'));
                    setRuleElongations(syls.map(() => 'normal'));
                  }}
                  className="text-[11px] text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Auto-split syllables
                </button>
              </div>
              <input
                id="rule-syllables-input"
                type="text"
                value={ruleSyllablesInput}
                onChange={(e) => setRuleSyllablesInput(e.target.value)}
                placeholder="O · nyan · ko · pɔn"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs font-mono text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            {/* Interactive Syllable Tone & Elongation Assigner */}
            {parsedRuleSyllables.length > 0 && (
              <div className="space-y-2 p-3.5 rounded-lg bg-[#FBF9F5] border border-stone-200">
                <p className="text-[11px] uppercase tracking-widest text-stone-500">
                  Word Syllable Pitch &amp; Stretch Pattern
                </p>
                <div className="flex flex-wrap gap-2">
                  {parsedRuleSyllables.map((syl, idx) => {
                    const t = normalizedRuleTones[idx];
                    const el = normalizedRuleElongs[idx];
                    return (
                      <div
                        key={`${syl}-${idx}`}
                        className={`rounded-md border px-2.5 py-2 flex flex-col items-center gap-1.5 ${toneTileStyle(
                          t
                        )}`}
                      >
                        <span className="text-xs font-semibold text-stone-900">
                          {TONE_SYMBOL_MAP[t]} {syl}
                          {ELONGATION_SYMBOL_MAP[el]}
                        </span>
                        <div className="flex items-center gap-0.5 bg-white p-0.5 rounded border border-stone-200">
                          {TONE_LEVELS.map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => handleSetRuleSyllableTone(idx, lvl)}
                              className={`px-1.5 py-0.5 text-[11px] font-semibold rounded cursor-pointer ${toneButtonClass(
                                t === lvl,
                                lvl
                              )}`}
                            >
                              {TONE_SYMBOL_MAP[lvl]}
                            </button>
                          ))}
                        </div>
                        <div className="flex items-center gap-0.5 bg-white p-0.5 rounded border border-stone-200">
                          {ELONGATION_LEVELS.map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => handleSetRuleSyllableElongation(idx, lvl)}
                              className={`px-1.5 py-0.5 text-[10px] font-medium rounded cursor-pointer ${elongationButtonClass(
                                el === lvl,
                                lvl
                              )}`}
                            >
                              {lvl === 'normal' ? '1x' : ELONGATION_SYMBOL_MAP[lvl]}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="rule-phonetic-input" className="text-xs font-medium text-stone-700">
                  Phonetic Cue (for Browser Speech &amp; Gemini)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    setRulePhonetic(autoGeneratePhoneticCue(ruleWord, normalizedRuleTones))
                  }
                  className="text-[11px] text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Auto-generate cue
                </button>
              </div>
              <input
                id="rule-phonetic-input"
                type="text"
                value={rulePhonetic}
                onChange={(e) => setRulePhonetic(e.target.value)}
                placeholder="Oh-nyahn-kaw-pawn"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="rule-espeak-input" className="text-xs font-medium text-stone-700">
                  eSpeak-NG Phoneme Tokens
                </label>
                <button
                  type="button"
                  onClick={() => setRuleEspeak(twiWordToEspeakPhonemes(ruleWord))}
                  className="text-[11px] text-[#1E3A8A] hover:underline cursor-pointer"
                >
                  Auto IPA tokens
                </button>
              </div>
              <input
                id="rule-espeak-input"
                type="text"
                value={ruleEspeak}
                onChange={(e) => setRuleEspeak(e.target.value)}
                placeholder="On^aNkO'pOn"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs font-mono text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="rule-note-input" className="text-xs font-medium text-stone-700">
                Meaning / Pronunciation Note
              </label>
              <input
                id="rule-note-input"
                type="text"
                value={ruleNote}
                onChange={(e) => setRuleNote(e.target.value)}
                placeholder="Optional note or gloss"
                className="w-full px-3 py-2 rounded-md border border-stone-300 text-xs text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-[#1E3A8A] text-white text-xs font-medium hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Word Rule</span>
              </button>

              <button
                type="button"
                disabled={!ruleWord.trim() || isLoading}
                onClick={() =>
                  handleHearRuleEntry({
                    id: 'preview',
                    word: stripToneSymbols(ruleWord),
                    phonetic: rulePhonetic,
                    espeak: ruleEspeak,
                    syllables: parsedRuleSyllables,
                    tones: normalizedRuleTones,
                    elongations: normalizedRuleElongs,
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:text-stone-900 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Test Audio</span>
              </button>
            </div>

            {ruleFeedback && <p className="text-xs text-[#1E3A8A] font-medium">{ruleFeedback}</p>}
          </form>

          {/* Saved Lexicon Rules Column */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xs uppercase tracking-widest text-stone-500">
                Saved Trained Rules ({filteredLexicon.length})
              </h3>
              <input
                type="search"
                aria-label="Filter trained rules"
                value={ruleSearch}
                onChange={(e) => setRuleSearch(e.target.value)}
                placeholder="Filter saved words..."
                className="px-3 py-1.5 rounded-md border border-stone-300 bg-[#FBF9F5] text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            <div className="max-h-[460px] overflow-y-auto border border-stone-200 rounded-lg divide-y divide-stone-200">
              {filteredLexicon.map((entry) => {
                const syls =
                  entry.syllables && entry.syllables.length > 0
                    ? entry.syllables
                    : splitTwiSyllables(entry.word);
                const tones =
                  entry.tones && entry.tones.length > 0
                    ? entry.tones
                    : syls.map(() => 'M' as ToneLevel);
                const elongs =
                  entry.elongations && entry.elongations.length > 0
                    ? entry.elongations
                    : syls.map(() => 'normal' as ElongationLevel);
                const toneDisplay =
                  tones.length === syls.length
                    ? formatWordWithToneSymbols(syls, tones, elongs)
                    : tones.map((t) => TONE_SYMBOL_MAP[t]).join('·');

                return (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs hover:bg-[#FBF9F5]"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="font-semibold text-sm text-stone-900">{entry.word}</span>
                        <span className="font-mono text-[#1E3A8A] font-medium">
                          {toneDisplay}
                        </span>
                        {entry.note && <span className="text-stone-500">· {entry.note}</span>}
                      </div>
                      <p className="text-stone-600 font-mono text-[11px] truncate">
                        Cue: {entry.phonetic} · IPA: [[{entry.espeak || cueToEspeakPhonemes(entry.phonetic)}]]
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleHearRuleEntry(entry)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" aria-hidden="true" />
                        <span>Hear</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRuleWord(entry.word);
                          setRuleSyllablesInput(syls.join(' · '));
                          setRuleTones(tones);
                          setRuleElongations(elongs);
                          setRulePhonetic(entry.phonetic);
                          setRuleEspeak(entry.espeak || cueToEspeakPhonemes(entry.phonetic));
                          setRuleNote(entry.note || '');
                        }}
                        className="px-2.5 py-1.5 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLexiconEntry(entry.id)}
                        aria-label={`Delete rule for ${entry.word}`}
                        className="p-1.5 rounded text-stone-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Curated Tonal Minimal Pairs & Asante Sound Drills */}
      <section
        aria-label="Asante Twi tonal drills and sound reference"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Tonal Minimal Pairs */}
        <div className="lg:col-span-6 bg-[#F3EFE7] border border-stone-200 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-stone-500">
              04. Akan Tone Contrast Drills
            </p>
            <h3 className="font-serif text-xl font-semibold text-stone-900">
              Words Where Higher vs. Lower Pitch Changes Meaning
            </h3>
          </div>

          <div className="bg-white border border-stone-200 rounded-lg divide-y divide-stone-200">
            {TONAL_MINIMAL_PAIRS.map((pair) => {
              const marked = formatWordWithToneSymbols(pair.syllables, pair.tones);
              const spans: ToneContourSpan[] = pair.syllables.map((s, idx) => ({
                text: s,
                pitchPct: toneLevelToPitchPct(pair.tones[idx], toneCalibration),
                durationScale: 1.0,
                tone: pair.tones[idx],
                elongation: 'normal',
              }));

              return (
                <div
                  key={pair.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold text-stone-900">{pair.word}</span>
                      <span className="font-mono text-[#1E3A8A] font-medium">{marked}</span>
                    </div>
                    <p className="text-stone-600 mt-0.5">{pair.gloss}</p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        handleLoadPairIntoWorkbench(
                          pair.word,
                          pair.syllables,
                          pair.tones,
                          pair.phonetic,
                          pair.gloss
                        )
                      }
                      className="px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                    >
                      Load
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onPreviewPhrase(`Tone Drill · ${pair.gloss}`, marked, {
                          overrideSpans: spans,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" aria-hidden="true" />
                      <span>Hear</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Asante Twi Sound Rules Reference */}
        <div className="lg:col-span-6 bg-white border border-stone-200 rounded-xl p-6 space-y-4">
          <div className="space-y-1">
            <p className="text-xs uppercase tracking-widest text-stone-500">
              05. Asante Grapheme Matrix
            </p>
            <h3 className="font-serif text-xl font-semibold text-stone-900">
              Open Vowels &amp; Digraph Articulation Guide
            </h3>
          </div>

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

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePracticeTextChange(rule.exampleTwi)}
                    className="px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewPhrase(rule.exampleTwi, rule.exampleTwi, {
                        geminiText: rule.examplePhonetic,
                        espeakPhonemes: rule.exampleEspeak,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-stone-300 bg-white text-stone-700 hover:text-stone-900 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" aria-hidden="true" />
                    <span>Hear</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
