export type ToneLevel = 'H' | 'M' | 'L';
export type ElongationLevel = 'normal' | 'long' | 'extra';

export interface ToneCalibration {
  highPct: number;
  midPct: number;
  lowPct: number;
  longScale: number;
  extraScale: number;
  smoothness: 'crisp' | 'smooth' | 'slow';
}

export interface ToneContourSpan {
  text: string;
  pitchPct: number;
  durationScale: number;
  tone: ToneLevel;
  elongation: ElongationLevel;
}

export interface LexiconEntry {
  id: string;
  word: string;
  phonetic: string;
  espeak?: string;
  syllables?: string[];
  tones?: ToneLevel[];
  elongations?: ElongationLevel[];
  note?: string;
}

export interface TwiSoundRule {
  id: string;
  grapheme: string;
  ipa: string;
  cue: string;
  exampleTwi: string;
  examplePhonetic: string;
  exampleEspeak: string;
}

export interface TonalMinimalPair {
  id: string;
  word: string;
  syllables: string[];
  tones: ToneLevel[];
  gloss: string;
  phonetic: string;
  category: string;
}

export const TONE_SYMBOL_MAP: Record<ToneLevel, string> = {
  H: '↑',
  M: '→',
  L: '↓',
};

export const TONE_LABEL_MAP: Record<ToneLevel, string> = {
  H: 'Higher',
  M: 'Mid',
  L: 'Lower',
};

export const ELONGATION_SYMBOL_MAP: Record<ElongationLevel, string> = {
  normal: '',
  long: 'ː',
  extra: 'ːː',
};

export const ELONGATION_LABEL_MAP: Record<ElongationLevel, string> = {
  normal: '1x',
  long: 'ː Long',
  extra: 'ːː Extra',
};

export const DEFAULT_TONE_CALIBRATION: ToneCalibration = {
  highPct: 24,
  midPct: 0,
  lowPct: -20,
  longScale: 1.55,
  extraScale: 2.3,
  smoothness: 'smooth',
};

export const TONE_CALIBRATION_PRESETS: {
  id: string;
  label: string;
  calibration: ToneCalibration;
}[] = [
  {
    id: 'subtle',
    label: 'Subtle Natural',
    calibration: {
      highPct: 14,
      midPct: 0,
      lowPct: -12,
      longScale: 1.35,
      extraScale: 1.85,
      smoothness: 'smooth',
    },
  },
  {
    id: 'standard',
    label: 'Standard Twi',
    calibration: {
      highPct: 24,
      midPct: 0,
      lowPct: -20,
      longScale: 1.55,
      extraScale: 2.3,
      smoothness: 'smooth',
    },
  },
  {
    id: 'expressive',
    label: 'Expressive Drill',
    calibration: {
      highPct: 34,
      midPct: 0,
      lowPct: -28,
      longScale: 1.8,
      extraScale: 2.75,
      smoothness: 'slow',
    },
  },
];

export const TWI_SOUND_RULES: TwiSoundRule[] = [
  {
    id: 'eh',
    grapheme: 'ɛ / Ɛ',
    ipa: '/ɛ/',
    cue: 'Open "eh" as in "bed"',
    exampleTwi: 'berɛ',
    examplePhonetic: 'beh-reh',
    exampleEspeak: "<speak><prosody range='+60%'>[[b'e*E]]</prosody></speak>",
  },
  {
    id: 'aw',
    grapheme: 'ɔ / Ɔ',
    ipa: '/ɔ/',
    cue: 'Open "aw" as in "law"',
    exampleTwi: 'kɔ',
    examplePhonetic: 'kaw',
    exampleEspeak: "<speak><prosody range='+60%'>[['kO]]</prosody></speak>",
  },
  {
    id: 'ky',
    grapheme: 'ky',
    ipa: '/tɕ/',
    cue: 'Soft "ch" as in "cheese"',
    exampleTwi: 'akyɛdeɛ',
    examplePhonetic: 'ah-cheh-deh-eh',
    exampleEspeak: "<speak><prosody range='+60%'>[[atS'EdeE]]</prosody></speak>",
  },
  {
    id: 'gy',
    grapheme: 'gy',
    ipa: '/dʑ/',
    cue: 'Soft "j" as in "joy"',
    exampleTwi: 'gye',
    examplePhonetic: 'jeh',
    exampleEspeak: "<speak><prosody range='+60%'>[[dZ'e]]</prosody></speak>",
  },
  {
    id: 'hy',
    grapheme: 'hy',
    ipa: '/ɕ/',
    cue: 'Soft "sh" as in "shine"',
    exampleTwi: 'hyɛ',
    examplePhonetic: 'sheh',
    exampleEspeak: "<speak><prosody range='+60%'>[['SE]]</prosody></speak>",
  },
  {
    id: 'tw',
    grapheme: 'tw',
    ipa: '/tɕɥ/',
    cue: 'Rounded "chw" (lips forward)',
    exampleTwi: 'Twerɛ',
    examplePhonetic: 'Chweh-reh',
    exampleEspeak: "<speak><prosody range='+60%'>[[tSw'E*E]]</prosody></speak>",
  },
  {
    id: 'dw',
    grapheme: 'dw',
    ipa: '/dʑɥ/',
    cue: 'Rounded "jw" (lips forward)',
    exampleTwi: 'dwene',
    examplePhonetic: 'jweh-neh',
    exampleEspeak: "<speak><prosody range='+60%'>[[dZw'ene]]</prosody></speak>",
  },
  {
    id: 'ny',
    grapheme: 'ny',
    ipa: '/ɲ/',
    cue: 'Nasal "ny" as in "canyon"',
    exampleTwi: 'nya',
    examplePhonetic: 'nyah',
    exampleEspeak: "<speak><prosody range='+60%'>[[n^'a]]</prosody></speak>",
  },
  {
    id: 'nw',
    grapheme: 'nw',
    ipa: '/ŋʷ/',
    cue: 'Nasal "ngw" with rounded lips',
    exampleTwi: 'nwoma',
    examplePhonetic: 'ngwoh-mah',
    exampleEspeak: "<speak><prosody range='+60%'>[[Nw'oma]]</prosody></speak>",
  },
  {
    id: 'suffixes',
    grapheme: '-oɔ / -eɛ',
    ipa: '/oɔ, eɛ/',
    cue: 'Two distinct beats: "oh-aw" / "eh-eh"',
    exampleTwi: 'bɔfoɔ',
    examplePhonetic: 'baw-foh-aw',
    exampleEspeak: "<speak><prosody range='+60%'>[['bOfoO]]</prosody></speak>",
  },
];

export const TONAL_MINIMAL_PAIRS: TonalMinimalPair[] = [
  {
    id: 'pair-papa-father',
    word: 'papa',
    syllables: ['pa', 'pa'],
    tones: ['L', 'L'],
    gloss: 'Father (low-low)',
    phonetic: 'pah-pah',
    category: 'Tonal contrast',
  },
  {
    id: 'pair-papa-good',
    word: 'papa',
    syllables: ['pa', 'pa'],
    tones: ['H', 'H'],
    gloss: 'Good / well (high-high)',
    phonetic: 'pah-pah',
    category: 'Tonal contrast',
  },
  {
    id: 'pair-papa-fan',
    word: 'papa',
    syllables: ['pa', 'pa'],
    tones: ['L', 'H'],
    gloss: 'Fan (low-high)',
    phonetic: 'pah-pah',
    category: 'Tonal contrast',
  },
  {
    id: 'pair-da-sleep',
    word: 'da',
    syllables: ['da'],
    tones: ['L'],
    gloss: 'To sleep (low)',
    phonetic: 'dah',
    category: 'Monosyllabic tone',
  },
  {
    id: 'pair-da-day',
    word: 'da',
    syllables: ['da'],
    tones: ['H'],
    gloss: 'Day / ever (high)',
    phonetic: 'dah',
    category: 'Monosyllabic tone',
  },
  {
    id: 'pair-bo-strike',
    word: 'bɔ',
    syllables: ['bɔ'],
    tones: ['L'],
    gloss: 'To strike / hit (low)',
    phonetic: 'baw',
    category: 'Monosyllabic tone',
  },
  {
    id: 'pair-bo-create',
    word: 'bɔ',
    syllables: ['bɔ'],
    tones: ['H'],
    gloss: 'To create / mention (high)',
    phonetic: 'baw',
    category: 'Monosyllabic tone',
  },
  {
    id: 'pair-nsuo',
    word: 'nsuo',
    syllables: ['n', 'su', 'o'],
    tones: ['L', 'H', 'M'],
    gloss: 'Water (low-high-mid)',
    phonetic: 'n-soo-oh',
    category: 'Syllabic nasal',
  },
  {
    id: 'pair-sore',
    word: 'sɔre',
    syllables: ['sɔ', 're'],
    tones: ['H', 'L'],
    gloss: 'Rise up / stand (high-low)',
    phonetic: 'saw-reh',
    category: 'Imperative verb',
  },
  {
    id: 'pair-onyankopon',
    word: 'Onyankopɔn',
    syllables: ['O', 'nyan', 'ko', 'pɔn'],
    tones: ['L', 'H', 'M', 'H'],
    gloss: 'Almighty God (L-H-M-H)',
    phonetic: 'Oh-nyahn-koh-pawn',
    category: 'Devotional core',
  },
];

export const DEFAULT_LEXICON: LexiconEntry[] = [
  {
    id: 'lex-1',
    word: 'Twerɛ',
    phonetic: 'Chweh-reh',
    espeak: "tSw'E*E",
    syllables: ['Twe', 'rɛ'],
    tones: ['H', 'L'],
    note: 'Scripture / writing',
  },
  {
    id: 'lex-2',
    word: 'Kronkron',
    phonetic: 'Krohn-krohn',
    espeak: "k*'ONk*ON",
    syllables: ['Kron', 'kron'],
    tones: ['H', 'M'],
    note: 'Holy',
  },
  {
    id: 'lex-3',
    word: 'Onyankopɔn',
    phonetic: 'Oh-nyahn-koh-pawn',
    espeak: "On^aNkO'pOn",
    syllables: ['O', 'nyan', 'ko', 'pɔn'],
    tones: ['L', 'H', 'M', 'H'],
    note: 'God',
  },
  {
    id: 'lex-4',
    word: 'Awurade',
    phonetic: 'Ah-woo-rah-deh',
    espeak: "awu*'ade",
    syllables: ['A', 'wu', 'ra', 'de'],
    tones: ['L', 'H', 'M', 'L'],
    note: 'Lord',
  },
  {
    id: 'lex-5',
    word: 'bɔfoɔ',
    phonetic: 'baw-foh-aw',
    espeak: "'bOfoO",
    syllables: ['bɔ', 'fo', 'ɔ'],
    tones: ['H', 'M', 'L'],
    note: 'Angel / messenger',
  },
  {
    id: 'lex-6',
    word: 'abɔfra',
    phonetic: 'ah-baw-frah',
    espeak: "a'bOf*a",
    syllables: ['a', 'bɔ', 'fra'],
    tones: ['L', 'H', 'L'],
    note: 'Child',
  },
  {
    id: 'lex-7',
    word: 'Misraim',
    phonetic: 'Mees-rah-eem',
    espeak: "mis*'aim",
    syllables: ['Mi', 'sra', 'im'],
    tones: ['H', 'M', 'L'],
    note: 'Egypt (ASWDC)',
  },
  {
    id: 'lex-8',
    word: 'Betlehem',
    phonetic: 'Beht-leh-hehm',
    espeak: "'betlehem",
    syllables: ['Be', 'tle', 'hem'],
    tones: ['H', 'M', 'L'],
    note: 'Bethlehem',
  },
  {
    id: 'lex-9',
    word: 'Yerusalem',
    phonetic: 'Yeh-roo-sah-lehm',
    espeak: "je*'usalem",
    syllables: ['Ye', 'ru', 'sa', 'lem'],
    tones: ['L', 'H', 'M', 'L'],
    note: 'Jerusalem',
  },
  {
    id: 'lex-10',
    word: 'Herode',
    phonetic: 'Heh-roh-deh',
    espeak: "he*'ode",
    syllables: ['He', 'ro', 'de'],
    tones: ['H', 'M', 'L'],
    note: 'Herod',
  },
  {
    id: 'lex-11',
    word: 'Yosef',
    phonetic: 'Yoh-sehf',
    espeak: "j'osef",
    syllables: ['Yo', 'sef'],
    tones: ['H', 'L'],
    note: 'Joseph',
  },
  {
    id: 'lex-12',
    word: 'Maria',
    phonetic: 'Mah-ree-ah',
    espeak: "ma*'ia",
    syllables: ['Ma', 'ri', 'a'],
    tones: ['L', 'H', 'L'],
    note: 'Mary',
  },
  {
    id: 'lex-13',
    word: 'Yesu',
    phonetic: 'Yeh-soo',
    espeak: "j'esu",
    syllables: ['Ye', 'su'],
    tones: ['H', 'L'],
    note: 'Jesus',
  },
  {
    id: 'lex-14',
    word: 'fofroɔ',
    phonetic: 'foh-froh-aw',
    espeak: "fo'f*oO",
    syllables: ['fo', 'fro', 'ɔ'],
    tones: ['L', 'H', 'L'],
    note: 'New',
  },
  {
    id: 'lex-15',
    word: 'atukɔfoɔ',
    phonetic: 'ah-too-kaw-foh-aw',
    espeak: "atukO'foO",
    syllables: ['a', 'tu', 'kɔ', 'fo', 'ɔ'],
    tones: ['L', 'M', 'H', 'M', 'L'],
    note: 'Refugees',
  },
  {
    id: 'lex-16',
    word: 'akokoduro',
    phonetic: 'ah-koh-koh-doo-roh',
    espeak: "akoko'du*o",
    syllables: ['a', 'ko', 'ko', 'du', 'ro'],
    tones: ['L', 'M', 'H', 'M', 'L'],
    note: 'Courage',
  },
];

const UNSTRESSED_PARTICLES = new Set([
  'a',
  'na',
  'ne',
  'no',
  'mu',
  'wɔ',
  'sɛ',
  'so',
  'de',
  'ho',
  'ma',
  'bi',
  'yi',
  'nso',
  'mpo',
  'ara',
  'soɔ',
]);

const LEXICON_STORAGE_KEY = 'asante_twi_aswdc_lexicon_v3';
const CALIBRATION_STORAGE_KEY = 'asante_twi_tone_calibration_v1';

export function loadSavedLexicon(): LexiconEntry[] {
  try {
    const raw = window.localStorage.getItem(LEXICON_STORAGE_KEY);
    if (!raw) return DEFAULT_LEXICON;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch {
    // Fallback to default lexicon if localStorage is unavailable
  }
  return DEFAULT_LEXICON;
}

export function saveLexicon(entries: LexiconEntry[]): void {
  try {
    window.localStorage.setItem(LEXICON_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export function loadToneCalibration(): ToneCalibration {
  try {
    const raw = window.localStorage.getItem(CALIBRATION_STORAGE_KEY);
    if (!raw) return DEFAULT_TONE_CALIBRATION;
    const parsed = JSON.parse(raw) as Partial<ToneCalibration>;
    const highPct = Number.isFinite(Number(parsed.highPct))
      ? Math.min(45, Math.max(6, Number(parsed.highPct)))
      : DEFAULT_TONE_CALIBRATION.highPct;
    const midPct = Number.isFinite(Number(parsed.midPct))
      ? Math.min(12, Math.max(-12, Number(parsed.midPct)))
      : DEFAULT_TONE_CALIBRATION.midPct;
    const lowPct = Number.isFinite(Number(parsed.lowPct))
      ? Math.min(-6, Math.max(-38, Number(parsed.lowPct)))
      : DEFAULT_TONE_CALIBRATION.lowPct;
    const longScale = Number.isFinite(Number(parsed.longScale))
      ? Math.min(2.4, Math.max(1.15, Number(parsed.longScale)))
      : DEFAULT_TONE_CALIBRATION.longScale;
    const extraScale = Number.isFinite(Number(parsed.extraScale))
      ? Math.min(3.4, Math.max(1.6, Number(parsed.extraScale)))
      : DEFAULT_TONE_CALIBRATION.extraScale;
    const smoothness =
      parsed.smoothness === 'crisp' || parsed.smoothness === 'smooth' || parsed.smoothness === 'slow'
        ? parsed.smoothness
        : DEFAULT_TONE_CALIBRATION.smoothness;
    return { highPct, midPct, lowPct, longScale, extraScale, smoothness };
  } catch {
    return DEFAULT_TONE_CALIBRATION;
  }
}

export function saveToneCalibration(cal: ToneCalibration): void {
  try {
    window.localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(cal));
  } catch {
    // Ignore storage errors
  }
}

export function toneLevelToPitchPct(tone: ToneLevel, cal: ToneCalibration): number {
  if (tone === 'H') return cal.highPct;
  if (tone === 'L') return cal.lowPct;
  return cal.midPct;
}

export function elongationToDurationScale(
  elongation: ElongationLevel,
  cal: ToneCalibration
): number {
  if (elongation === 'long') return cal.longScale ?? DEFAULT_TONE_CALIBRATION.longScale;
  if (elongation === 'extra') return cal.extraScale ?? DEFAULT_TONE_CALIBRATION.extraScale;
  return 1.0;
}

export function stripToneSymbols(text: string): string {
  return text.replace(/[↑→↓·ː]/g, '').replace(/\s+/g, ' ').trim();
}

const TWI_VOWELS = new Set(['a', 'e', 'ɛ', 'i', 'o', 'ɔ', 'u']);
const TWI_ONSET_DIGRAPHS = [
  'ky',
  'gy',
  'hy',
  'tw',
  'dw',
  'hw',
  'kw',
  'ny',
  'nw',
  'sh',
  'ch',
  'pr',
  'br',
  'tr',
  'dr',
  'kr',
  'gr',
  'fr',
  'sr',
  'tl',
  'bl',
  'pl',
];

function isTwiVowelChar(ch: string): boolean {
  return TWI_VOWELS.has(ch.toLowerCase());
}

/**
 * Splits an Asante Twi word into natural Akan syllables (CV, V, or syllabic nasal).
 */
export function splitTwiSyllables(word: string): string[] {
  const clean = word.replace(/[↑→↓·ː"'“”‘’()[\],.!?;:—–]/g, '').trim();
  if (!clean) return [];

  const syllables: string[] = [];
  let i = 0;

  while (i < clean.length) {
    let current = '';
    const lowerRest = clean.slice(i).toLowerCase();

    // Check for initial syllabic nasal before another consonant (not ny/nw followed by vowel)
    if (
      (lowerRest[0] === 'n' || lowerRest[0] === 'm') &&
      lowerRest.length > 1 &&
      !isTwiVowelChar(lowerRest[1]) &&
      !((lowerRest.startsWith('ny') || lowerRest.startsWith('nw')) && isTwiVowelChar(lowerRest[2] ?? ''))
    ) {
      syllables.push(clean[i]);
      i += 1;
      continue;
    }

    // Consume optional onset consonant / digraph
    const digraph = TWI_ONSET_DIGRAPHS.find((d) => lowerRest.startsWith(d));
    if (digraph) {
      current += clean.slice(i, i + digraph.length);
      i += digraph.length;
    } else if (i < clean.length && !isTwiVowelChar(clean[i])) {
      current += clean[i];
      i += 1;
    }

    // Consume vowel nucleus (single vowel; two adjacent vowels split into separate syllables in Twi, e.g. o-ɔ, e-ɛ, i-a)
    if (i < clean.length && isTwiVowelChar(clean[i])) {
      current += clean[i];
      i += 1;
    }

    // Consume nasal/liquid coda if followed by another consonant (e.g. nyan-ko, kron-kron, be-tle-hem)
    if (i < clean.length && !isTwiVowelChar(clean[i])) {
      const chLower = clean[i].toLowerCase();
      const nextLower = clean[i + 1]?.toLowerCase() ?? '';
      const isLastChar = i === clean.length - 1;
      const followedByConsonant = Boolean(nextLower) && !isTwiVowelChar(nextLower);
      const isCodaConsonant = 'mnŋrsfl'.includes(chLower);

      if (current && (isLastChar || (followedByConsonant && isCodaConsonant))) {
        current += clean[i];
        i += 1;
      }
    }

    if (current) {
      syllables.push(current);
    } else {
      i += 1;
    }
  }

  return syllables.length > 0 ? syllables : [clean];
}

/**
 * Generates an intuitive spoken phonetic cue directly from Asante Twi text.
 */
export function autoGeneratePhoneticCue(twiWord: string, tones?: ToneLevel[]): string {
  const clean = stripToneSymbols(twiWord);
  if (!clean) return '';
  const syllables = splitTwiSyllables(clean);
  return syllables
    .map((syl, idx) => {
      const cue = transliterateWordToPhonetics(syl).replace(/a$/i, 'ah').replace(/e$/i, 'eh');
      const tone = tones?.[idx];
      return tone === 'H' ? cue.toUpperCase() : cue;
    })
    .join('-');
}

export function formatWordWithToneSymbols(
  syllables: string[],
  tones: ToneLevel[],
  elongations?: ElongationLevel[]
): string {
  return syllables
    .map(
      (syl, idx) =>
        `${TONE_SYMBOL_MAP[tones[idx] ?? 'M']}${syl}${ELONGATION_SYMBOL_MAP[elongations?.[idx] ?? 'normal']}`
    )
    .join('·');
}

export function elongateTextVowels(text: string, level: ElongationLevel): string {
  if (level === 'normal') return text;
  const repeats = level === 'extra' ? 3 : 2;
  const m = text.match(/([aeɛioɔuAEƐIOƆU])([^aeɛioɔuAEƐIOƆU]*)$/);
  if (!m || m.index === undefined) return text;
  return `${text.slice(0, m.index)}${m[1].repeat(repeats)}${m[2]}`;
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function transliterateWordToPhonetics(word: string): string {
  let w = word;
  w = w.replace(/oɔ\b/gi, 'oh-aw');
  w = w.replace(/eɛ\b/gi, 'eh-eh');
  w = w.replace(/ky/gi, 'ch');
  w = w.replace(/gy/gi, 'j');
  w = w.replace(/hy/gi, 'sh');
  w = w.replace(/tw/gi, 'chw');
  w = w.replace(/dw/gi, 'jw');
  w = w.replace(/ɛ/g, 'eh').replace(/Ɛ/g, 'Eh');
  w = w.replace(/ɔ/g, 'aw').replace(/Ɔ/g, 'Aw');
  return w;
}

/**
 * Places a natural Akan stress mark `'` before the stressed vowel/onset
 * so eSpeak-NG creates pitch inflection across syllables instead of flat monotone.
 */
function addAkanStress(phonemeWord: string, isContentWord: boolean): string {
  if (!isContentWord || phonemeWord.includes("'") || phonemeWord.length <= 2) {
    return phonemeWord;
  }
  const vowelMatches = [...phonemeWord.matchAll(/[aeiouEO]/g)];
  if (vowelMatches.length === 0) return phonemeWord;
  const targetIdx =
    vowelMatches.length === 1
      ? vowelMatches[0].index ?? 0
      : vowelMatches[Math.max(0, vowelMatches.length - 2)].index ?? 0;

  return `${phonemeWord.slice(0, targetIdx)}'${phonemeWord.slice(targetIdx)}`;
}

/**
 * Converts a readable phonetic cue (e.g. "Chweh-reh" or "[[tSwE*E]]")
 * into eSpeak-NG phoneme tokens.
 */
export function cueToEspeakPhonemes(cue: string): string {
  const trimmed = cue.trim();
  const bracketMatch = trimmed.match(/^\[\[(.+)\]\]$/);
  if (bracketMatch) {
    return bracketMatch[1].trim();
  }

  let s = trimmed.toLowerCase().replace(/-/g, '');
  s = s.replace(/ngw/g, 'Nw');
  s = s.replace(/chw/g, 'tSw');
  s = s.replace(/jwh?|jw/g, 'dZw');
  s = s.replace(/ch/g, 'tS');
  s = s.replace(/sh/g, 'S');
  s = s.replace(/ny/g, 'n^');
  s = s.replace(/nk/g, 'Nk');
  s = s.replace(/ng/g, 'N');
  s = s.replace(/aw/g, 'O');
  s = s.replace(/eh/g, 'E');
  s = s.replace(/oh/g, 'o');
  s = s.replace(/ah/g, 'a');
  s = s.replace(/ee/g, 'i');
  s = s.replace(/oo/g, 'u');
  s = s.replace(/j/g, 'dZ');
  s = s.replace(/y/g, 'j');
  s = s.replace(/r/g, '*');
  s = s.replace(/ɛ/g, 'E').replace(/ɔ/g, 'O');
  s = s.replace(/[^a-zA-Z*@^':, ]/g, '');
  return addAkanStress(s, true);
}

/**
 * Converts a single Asante Twi (ASWDC) word directly into eSpeak-NG IPA-backed phonemes.
 */
export function twiWordToEspeakPhonemes(word: string, addStress = true): string {
  const lower = stripToneSymbols(word).toLowerCase().replace(/[’']/g, '');
  if (!lower) return '';
  if (/^\d+$/.test(lower)) return lower;

  let out = '';
  let i = 0;

  while (i < lower.length) {
    const rest = lower.slice(i);

    if (rest.startsWith('ky')) {
      out += 'tS';
      i += 2;
    } else if (rest.startsWith('gy')) {
      out += 'dZ';
      i += 2;
    } else if (rest.startsWith('hy')) {
      out += 'S';
      i += 2;
    } else if (rest.startsWith('tw')) {
      out += 'tSw';
      i += 2;
    } else if (rest.startsWith('dw')) {
      out += 'dZw';
      i += 2;
    } else if (rest.startsWith('hw')) {
      out += 'Sw';
      i += 2;
    } else if (rest.startsWith('kw')) {
      out += 'kw';
      i += 2;
    } else if (rest.startsWith('ny')) {
      out += 'n^';
      i += 2;
    } else if (rest.startsWith('nw')) {
      out += 'Nw';
      i += 2;
    } else if (rest.startsWith('nk')) {
      out += 'Nk';
      i += 2;
    } else if (rest.startsWith('ng')) {
      out += 'Ng';
      i += 2;
    } else if (rest.startsWith('sh')) {
      out += 'S';
      i += 2;
    } else if (rest.startsWith('ch')) {
      out += 'tS';
      i += 2;
    } else {
      const ch = lower[i];
      if (ch === 'ɛ') out += 'E';
      else if (ch === 'ɔ') out += 'O';
      else if (ch === 'r') out += '*';
      else if (ch === 'y') out += 'j';
      else if (ch === 'c') {
        const next = lower[i + 1] ?? '';
        out += next === 'e' || next === 'i' ? 's' : 'k';
      } else if (ch === 'q') out += 'k';
      else if (ch === 'x') out += 'ks';
      else if ('abdefghijklmnopstuvwz'.includes(ch)) out += ch;
      i += 1;
    }
  }

  return addStress ? addAkanStress(out, !UNSTRESSED_PARTICLES.has(lower)) : out;
}

function symbolToTone(sym: string): ToneLevel {
  if (sym === '↑') return 'H';
  if (sym === '↓') return 'L';
  return 'M';
}

/**
 * Parses inline tone-marked and elongated Twi text (e.g. "↑Sɔː·↓re fa ↓abɔfra")
 * and merges saved lexicon syllable/word tone & elongation patterns into ToneContourSpans.
 */
export function buildToneContourPlan(
  text: string,
  options: {
    enabled?: boolean;
    lexicon: LexiconEntry[];
    toneCalibration: ToneCalibration;
  }
): {
  cleanText: string;
  spans: ToneContourSpan[];
  hasCustomTones: boolean;
} {
  const cleanText = stripToneSymbols(text);
  const cal = options.toneCalibration ?? DEFAULT_TONE_CALIBRATION;

  if (options.enabled === false) {
    return {
      cleanText,
      spans: cleanText
        ? [
            {
              text: cleanText,
              pitchPct: 0,
              durationScale: 1,
              tone: 'M',
              elongation: 'normal',
            },
          ]
        : [],
      hasCustomTones: false,
    };
  }

  const lexiconMap = new Map<string, LexiconEntry>();
  for (const entry of options.lexicon) {
    const key = stripToneSymbols(entry.word).toLowerCase();
    if (key) lexiconMap.set(key, entry);
  }

  const rawTokens = text.trim().split(/\s+/).filter(Boolean);
  const spans: ToneContourSpan[] = [];
  let hasCustomTones = false;

  for (const rawToken of rawTokens) {
    // Check if token contains inline tone or elongation symbols (↑, →, ↓, ː)
    if (/[↑→↓ː]/.test(rawToken)) {
      hasCustomTones = true;
      const dotParts = rawToken.split('·').filter(Boolean);
      for (const part of dotParts) {
        const subChunks = part.split(/(?=[↑→↓])/).filter(Boolean);
        for (const sub of subChunks) {
          let tone: ToneLevel = 'M';
          let rest = sub;
          if (rest.startsWith('↑') || rest.startsWith('→') || rest.startsWith('↓')) {
            tone = symbolToTone(rest[0]);
            rest = rest.slice(1);
          }
          let elongation: ElongationLevel = 'normal';
          if (rest.includes('ːː')) elongation = 'extra';
          else if (rest.includes('ː')) elongation = 'long';

          const cleanPiece = rest.replace(/ː/g, '').trim();
          if (cleanPiece) {
            spans.push({
              text: cleanPiece,
              pitchPct: toneLevelToPitchPct(tone, cal),
              durationScale: elongationToDurationScale(elongation, cal),
              tone,
              elongation,
            });
          }
        }
      }
      continue;
    }

    // No inline symbol: check trained lexicon for this word
    const strippedPunct = rawToken.replace(/^[“"'‘(]+|[”"'’),.!?;:—–]+$/g, '');
    const lex = lexiconMap.get(strippedPunct.toLowerCase());

    const hasLexTones = Boolean(lex?.tones && lex.tones.length > 0);
    const hasLexElong = Boolean(lex?.elongations && lex.elongations.some((e) => e !== 'normal'));

    if (lex && (hasLexTones || hasLexElong)) {
      hasCustomTones = true;
      const syllables =
        lex.syllables && lex.syllables.length > 0
          ? lex.syllables
          : splitTwiSyllables(strippedPunct);

      const toneLen = lex.tones?.length ?? 0;
      const elongLen = lex.elongations?.length ?? 0;

      if (syllables.length > 1 && (toneLen === syllables.length || elongLen === syllables.length)) {
        syllables.forEach((syl, sIdx) => {
          const tone = lex.tones?.[sIdx] ?? lex.tones?.[0] ?? 'M';
          const elongation = lex.elongations?.[sIdx] ?? lex.elongations?.[0] ?? 'normal';
          spans.push({
            text: syl,
            pitchPct: toneLevelToPitchPct(tone, cal),
            durationScale: elongationToDurationScale(elongation, cal),
            tone,
            elongation,
          });
        });
      } else {
        const tone = lex.tones?.[0] ?? 'M';
        const elongation = lex.elongations?.[0] ?? 'normal';
        spans.push({
          text: rawToken,
          pitchPct: toneLevelToPitchPct(tone, cal),
          durationScale: elongationToDurationScale(elongation, cal),
          tone,
          elongation,
        });
      }
    } else {
      spans.push({
        text: rawToken,
        pitchPct: toneLevelToPitchPct('M', cal),
        durationScale: 1.0,
        tone: 'M',
        elongation: 'normal',
      });
    }
  }

  return { cleanText, spans, hasCustomTones };
}

export function buildSpokenTwiText(
  text: string,
  options: {
    enabled: boolean;
    autoRules: boolean;
    lexicon: LexiconEntry[];
  }
): string {
  const cleanInput = stripToneSymbols(text);
  if (!options.enabled) return cleanInput;

  const sortedLexicon = [...options.lexicon]
    .filter((entry) => entry.word.trim() && entry.phonetic.trim())
    .sort((a, b) => b.word.trim().length - a.word.trim().length);

  const placeholders = new Map<string, string>();
  let working = cleanInput;

  sortedLexicon.forEach((entry, idx) => {
    const cleanWord = stripToneSymbols(entry.word);
    const pattern = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapeRegExp(cleanWord)}(?![\\p{L}\\p{N}])`,
      'giu'
    );
    const token = `__LEXICON_${idx}__`;
    if (pattern.test(working)) {
      placeholders.set(token, entry.phonetic.trim());
      working = working.replace(pattern, token);
    }
  });

  if (options.autoRules) {
    working = working.replace(/[\p{L}’']+/gu, (token) => {
      if (token.startsWith('__LEXICON_')) return token;
      if (/[ɛɔƐƆ]|ky|gy|hy|tw|dw|oɔ\b|eɛ\b/i.test(token)) {
        return transliterateWordToPhonetics(token);
      }
      return token;
    });
  }

  for (const [token, phonetic] of placeholders.entries()) {
    working = working.split(token).join(phonetic);
  }

  return working;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatPitchTag(pct: number): string {
  const clamped = Math.min(50, Math.max(-40, Math.round(pct)));
  return clamped >= 0 ? `+${clamped}%` : `${clamped}%`;
}

function lengthenEspeakPhonemeVowel(phoneme: string, durationScale: number): string {
  if (durationScale < 1.25 || phoneme.includes(':')) return phoneme;
  const m = phoneme.match(/[aeiouEO](?=[^aeiouEO]*$)/);
  if (!m || m.index === undefined) return phoneme;
  return `${phoneme.slice(0, m.index + 1)}:${phoneme.slice(m.index + 1)}`;
}

function compileClauseToPhonemes(
  clauseText: string,
  lexiconMap: Map<string, LexiconEntry>,
  autoRules: boolean,
  isQuestionEnd: boolean,
  calibration: ToneCalibration,
  respectTones: boolean
): string {
  const words = clauseText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  const chunks: {
    phoneme: string;
    pitchPct: number | null;
    durationScale: number;
    rawWord: string;
  }[] = [];
  let hasPhonemes = false;

  for (let idx = 0; idx < words.length; idx++) {
    const rawWord = words[idx];
    const hasInlineSymbol = respectTones && /[↑→↓ː]/.test(rawWord);
    const cleanToken = stripToneSymbols(rawWord).replace(/^["“”'‘(]+|["“”'’)]+$/g, '');
    if (!cleanToken) continue;

    let pitchPct: number | null = null;
    let durationScale = 1.0;

    if (hasInlineSymbol) {
      const highCount = (rawWord.match(/↑/g) || []).length;
      const lowCount = (rawWord.match(/↓/g) || []).length;
      if (highCount > lowCount) pitchPct = calibration.highPct;
      else if (lowCount > highCount) pitchPct = calibration.lowPct;
      else if (/[↑→↓]/.test(rawWord)) pitchPct = calibration.midPct;

      if (rawWord.includes('ːː')) durationScale = calibration.extraScale;
      else if (rawWord.includes('ː')) durationScale = calibration.longScale;
    } else if (respectTones) {
      const lexEntry = lexiconMap.get(cleanToken.toLowerCase());
      if (lexEntry?.tones && lexEntry.tones.length > 0) {
        const highCount = lexEntry.tones.filter((t) => t === 'H').length;
        const lowCount = lexEntry.tones.filter((t) => t === 'L').length;
        if (highCount > lowCount) pitchPct = calibration.highPct;
        else if (lowCount > highCount) pitchPct = calibration.lowPct;
        else if (lexEntry.tones.some((t) => t !== 'M')) {
          pitchPct = toneLevelToPitchPct(lexEntry.tones[0], calibration);
        }
      }
      if (lexEntry?.elongations && lexEntry.elongations.length > 0) {
        if (lexEntry.elongations.includes('extra')) durationScale = calibration.extraScale;
        else if (lexEntry.elongations.includes('long')) durationScale = calibration.longScale;
      }
    }

    const custom = lexiconMap.get(cleanToken.toLowerCase());
    const customEspeak =
      custom?.espeak?.trim() || (custom?.phonetic ? cueToEspeakPhonemes(custom.phonetic) : '');
    let token = '';

    if (customEspeak) {
      token = customEspeak;
      hasPhonemes = true;
    } else if (/^\d+$/.test(cleanToken)) {
      token = cleanToken;
    } else if (autoRules) {
      token = twiWordToEspeakPhonemes(cleanToken);
      if (token) hasPhonemes = true;
    } else {
      token = cleanToken;
    }

    if (!token) continue;

    if (durationScale > 1.2 && hasPhonemes) {
      token = lengthenEspeakPhonemeVowel(token, durationScale);
    }

    if (isQuestionEnd && idx === words.length - 1 && hasPhonemes && !token.includes(';')) {
      const m = token.match(/[aeiouEO](?=[^aeiouEO]*$)/);
      if (m && m.index !== undefined) {
        token = `${token.slice(0, m.index)};${token.slice(m.index)}`;
      }
    }

    chunks.push({ phoneme: token, pitchPct, durationScale, rawWord: cleanToken });
  }

  if (chunks.length === 0) return '';

  const hasProsodyOverrides = chunks.some(
    (c) => (c.pitchPct !== null && c.pitchPct !== 0) || c.durationScale > 1.08
  );

  if (hasPhonemes && autoRules) {
    if (!hasProsodyOverrides) {
      return `[[${chunks.map((c) => c.phoneme).join(' ')}]]`;
    }
    const ssmlGroups: string[] = [];
    let currentPitch: number | null = chunks[0].pitchPct;
    let currentScale: number = chunks[0].durationScale;
    let bucket: string[] = [];

    const flush = () => {
      if (bucket.length === 0) return;
      const body = `[[${bucket.join(' ')}]]`;
      const attrs: string[] = [];
      if (currentPitch !== null && currentPitch !== 0) {
        attrs.push(`pitch="${formatPitchTag(currentPitch)}"`);
      }
      if (currentScale > 1.08) {
        const ratePct = Math.max(42, Math.min(95, Math.round(100 / currentScale)));
        attrs.push(`rate="${ratePct}%"`);
      }
      if (attrs.length > 0) {
        ssmlGroups.push(`<prosody ${attrs.join(' ')}>${body}</prosody>`);
      } else {
        ssmlGroups.push(body);
      }
      bucket = [];
    };

    for (const chunk of chunks) {
      if (chunk.pitchPct !== currentPitch || Math.abs(chunk.durationScale - currentScale) > 0.05) {
        flush();
        currentPitch = chunk.pitchPct;
        currentScale = chunk.durationScale;
      }
      bucket.push(chunk.phoneme);
    }
    flush();

    return ssmlGroups.join(' ');
  }

  return chunks
    .map((chunk) => {
      const custom = lexiconMap.get(chunk.rawWord.toLowerCase());
      const ep =
        custom?.espeak?.trim() || (custom?.phonetic ? cueToEspeakPhonemes(custom.phonetic) : '');
      const spoken = ep ? `[[${ep}]]` : escapeXml(chunk.rawWord);
      const attrs: string[] = [];
      if (chunk.pitchPct !== null && chunk.pitchPct !== 0) {
        attrs.push(`pitch="${formatPitchTag(chunk.pitchPct)}"`);
      }
      if (chunk.durationScale > 1.08) {
        const ratePct = Math.max(42, Math.min(95, Math.round(100 / chunk.durationScale)));
        attrs.push(`rate="${ratePct}%"`);
      }
      return attrs.length > 0 ? `<prosody ${attrs.join(' ')}>${spoken}</prosody>` : spoken;
    })
    .join(' ');
}

/**
 * Compiles Asante Twi text into expressive eSpeak-NG SSML (`<speak>...</speak>`)
 * with natural breath pauses, exclamation lift, question inflection, wide pitch range,
 * trained tonal contours, and alternating warm lower/higher narrative registers.
 */
export function convertTwiToEspeakPhonemes(
  text: string,
  options: {
    enabled: boolean;
    autoRules: boolean;
    lexicon: LexiconEntry[];
    toneCalibration?: ToneCalibration;
    bypassTones?: boolean;
  }
): string {
  const lexiconMap = new Map<string, LexiconEntry>();
  for (const entry of options.lexicon) {
    const w = stripToneSymbols(entry.word).toLowerCase();
    if (w) lexiconMap.set(w, entry);
  }

  const cal = options.toneCalibration ?? DEFAULT_TONE_CALIBRATION;
  const respectTones = !options.bypassTones;

  const sentenceParts = text.trim().split(/([.!?]+)/);
  const sentences: { body: string; end: string }[] = [];

  for (let i = 0; i < sentenceParts.length; i += 2) {
    const body = (sentenceParts[i] ?? '').trim();
    const end = (sentenceParts[i + 1] ?? '').trim();
    if (body) {
      sentences.push({ body, end });
    }
  }

  if (sentences.length === 0) {
    return `<speak>${escapeXml(stripToneSymbols(text))}</speak>`;
  }

  const ssmlSentences = sentences.map((sent, sIdx) => {
    const isExclamation = sent.end.includes('!');
    const isQuestion = sent.end.includes('?');
    const isQuote = sent.body.includes('“') || sent.body.includes('"');

    const clauseParts = sent.body.split(/([,;:—–]+)/);
    const clauseSsml: string[] = [];

    for (let c = 0; c < clauseParts.length; c += 2) {
      const clauseBody = (clauseParts[c] ?? '').trim();
      const clausePunct = (clauseParts[c + 1] ?? '').trim();
      const isLastClause = c + 2 >= clauseParts.length;

      if (clauseBody) {
        const spokenClause = options.enabled
          ? compileClauseToPhonemes(
              clauseBody,
              lexiconMap,
              options.autoRules,
              isQuestion && isLastClause,
              cal,
              respectTones
            )
          : escapeXml(stripToneSymbols(clauseBody));

        if (spokenClause) {
          clauseSsml.push(spokenClause);
        }
      }

      if (clausePunct) {
        if (clausePunct.includes(',') || clausePunct.includes('—') || clausePunct.includes('–')) {
          clauseSsml.push('<break time="260ms"/>');
        } else if (clausePunct.includes(':') || clausePunct.includes(';')) {
          clauseSsml.push('<break time="380ms"/>');
        }
      }
    }

    const inner = clauseSsml.join(' ');
    const terminalPause = isQuestion
      ? '<break time="640ms"/>'
      : isExclamation
        ? '<break time="600ms"/>'
        : sent.end
          ? '<break time="520ms"/>'
          : '';

    if (isExclamation) {
      return `<prosody pitch="+14%" range="+75%" rate="91%" volume="+2dB"><emphasis level="strong">${inner}!</emphasis></prosody>${terminalPause}`;
    }
    if (isQuestion) {
      return `<prosody pitch="+9%" range="+70%" rate="93%">${inner}?</prosody>${terminalPause}`;
    }
    if (isQuote) {
      return `<prosody pitch="-7%" range="+55%" rate="89%">${inner}.</prosody>${terminalPause}`;
    }

    const pitchShift = sIdx % 3 === 1 ? '-5%' : sIdx % 3 === 2 ? '+5%' : '0%';
    return `<prosody pitch="${pitchShift}" range="+62%" rate="94%">${inner}${sent.end ? '.' : ''}</prosody>${terminalPause}`;
  });

  return `<speak><prosody range="+65%" rate="95%">${ssmlSentences.join(' ')}</prosody></speak>`;
}
