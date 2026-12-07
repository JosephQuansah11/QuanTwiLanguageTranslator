import { ArrowUp, BookOpen, Download, Volume2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { AudioReaderBar } from './components/AudioReaderBar';
import { CopyButton } from './components/CopyButton';
import { TeleprompterView } from './components/TeleprompterView';
import { ToneTrainerPage } from './components/ToneTrainerPage';
import { TranslatorPanel } from './components/TranslatorPanel';
import {
  buildSectionSpeechQueue,
  buildSpeechQueue,
  DEFAULT_DOCUMENT,
  formatFullTwiDocument,
  formatSectionTwi,
  type TranslatedDocument,
} from './data/scriptContent';
import {
  cueToEspeakPhonemes,
  DEFAULT_LEXICON,
  loadSavedLexicon,
  loadToneCalibration,
  saveLexicon,
  saveToneCalibration,
  stripToneSymbols,
  type LexiconEntry,
  type ToneCalibration,
} from './data/twiPhonetics';
import { useTwiSpeech } from './hooks/useTwiSpeech';

type ViewMode = 'twi' | 'bilingual' | 'teleprompter';
type ActivePage = 'studio' | 'trainer';

const HERO_ARTWORK_URL = '/src/assets/images/flight_to_egypt_editorial_1796597900080.jpg';

const ORTHOGRAPHY_NOTES = [
  { term: 'Awurade bɔfoɔ', gloss: 'Angel of the Lord (ASWDC)' },
  { term: 'abɔfra / akuraa', gloss: 'Child / village' },
  { term: 'Misraim / Betlehem', gloss: 'Egypt / Bethlehem' },
  { term: 'atukɔfoɔ / atubrafoɔ', gloss: 'Refugees / exiles' },
  { term: 'fofroɔ / berɛ / daeɛ', gloss: 'New / time / dream' },
];

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>(() =>
    typeof window !== 'undefined' && window.location.hash === '#sound-trainer' ? 'trainer' : 'studio'
  );
  const [doc, setDoc] = useState<TranslatedDocument>(DEFAULT_DOCUMENT);
  const [isDefaultDoc, setIsDefaultDoc] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('twi');
  const [imageFailed, setImageFailed] = useState(false);

  const [coachingEnabled, setCoachingEnabled] = useState(true);
  const [autoRulesEnabled, setAutoRulesEnabled] = useState(true);
  const [lexicon, setLexicon] = useState<LexiconEntry[]>(() => loadSavedLexicon());
  const [toneCalibration, setToneCalibration] = useState<ToneCalibration>(() =>
    loadToneCalibration()
  );

  useEffect(() => {
    const onHashChange = () => {
      if (window.location.hash === '#sound-trainer') {
        setActivePage('trainer');
      } else if (
        window.location.hash === '#translate' ||
        window.location.hash === '#audio-reader' ||
        window.location.hash === '#script-reader' ||
        window.location.hash === '#overview'
      ) {
        setActivePage('studio');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function openPage(page: ActivePage, sectionAnchor?: string) {
    setActivePage(page);
    if (page === 'trainer') {
      window.history.replaceState(null, '', '#sound-trainer');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      window.history.replaceState(null, '', sectionAnchor || '#overview');
      if (sectionAnchor) {
        window.setTimeout(() => {
          document.getElementById(sectionAnchor.replace('#', ''))?.scrollIntoView({
            behavior: 'smooth',
          });
        }, 40);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  }

  function handleCalibrationChange(nextCal: ToneCalibration) {
    setToneCalibration(nextCal);
    saveToneCalibration(nextCal);
  }

  const speech = useTwiSpeech({
    enabled: coachingEnabled,
    autoRules: autoRulesEnabled,
    lexicon,
    toneCalibration,
  });

  function handleSaveLexiconRule(rule: Omit<LexiconEntry, 'id'>) {
    const cleanWord = stripToneSymbols(rule.word).trim();
    if (!cleanWord) return;
    const nextEntry: LexiconEntry = {
      id: `lex-${Date.now()}`,
      word: cleanWord,
      phonetic: rule.phonetic.trim(),
      espeak: rule.espeak?.trim() || cueToEspeakPhonemes(rule.phonetic),
      syllables: rule.syllables,
      tones: rule.tones,
      elongations: rule.elongations,
      note: rule.note?.trim() || undefined,
    };
    const next = [
      nextEntry,
      ...lexicon.filter((item) => stripToneSymbols(item.word).toLowerCase() !== cleanWord.toLowerCase()),
    ];
    setLexicon(next);
    saveLexicon(next);
  }

  function handleAddLexiconEntry(word: string, phonetic: string, note: string) {
    handleSaveLexiconRule({
      word: word.trim(),
      phonetic: phonetic.trim(),
      espeak: cueToEspeakPhonemes(phonetic.trim()),
      note: note.trim() || undefined,
    });
  }

  function handleDeleteLexiconEntry(id: string) {
    const next = lexicon.filter((item) => item.id !== id);
    setLexicon(next);
    saveLexicon(next);
  }

  function handleResetLexicon() {
    setLexicon(DEFAULT_LEXICON);
    saveLexicon(DEFAULT_LEXICON);
  }

  const fullTwiScript = useMemo(() => formatFullTwiDocument(doc), [doc]);
  const fullSpeechQueue = useMemo(() => buildSpeechQueue(doc), [doc]);

  function handleDownloadTxt() {
    const blob = new Blob([fullTwiScript], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'asante-twi-aswdc-translation.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function handleTranslated(nextDoc: TranslatedDocument, autoRead: boolean) {
    speech.stop();
    setDoc(nextDoc);
    setIsDefaultDoc(false);
    if (autoRead) {
      const nextQueue = buildSpeechQueue(nextDoc);
      speech.startQueue(nextQueue, 0);
    }
    window.setTimeout(() => {
      document.getElementById('script-reader')?.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }

  function handleResetDefault() {
    speech.stop();
    setDoc(DEFAULT_DOCUMENT);
    setIsDefaultDoc(true);
  }

  function handleReadSection(sectionIndex: number) {
    const section = doc.sections[sectionIndex];
    if (!section) return;
    const sectionQueue = buildSectionSpeechQueue(section);
    speech.startQueue(sectionQueue, 0);
  }

  function handleReadTitle() {
    speech.startQueue(
      [
        {
          id: 'title',
          sectionId: 'overview',
          label: 'Title · Asante Twi (ASWDC)',
          text: doc.titleTwi,
        },
      ],
      0
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-[1200px] mx-auto px-6 h-14 sm:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              openPage('studio', '#overview');
            }}
            className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0"
          >
            Asante Twi · ASWDC
          </a>

          {/* Zone 2: 5 concise single-line text nav links */}
          <nav
            aria-label="Workspace sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
          >
            <a
              href="#translate"
              onClick={(e) => {
                e.preventDefault();
                openPage('studio', '#translate');
              }}
              className={`hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'studio' ? '' : 'text-stone-600'
              }`}
            >
              Translate
            </a>
            <a
              href="#audio-reader"
              onClick={(e) => {
                e.preventDefault();
                openPage('studio', '#audio-reader');
              }}
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Audio Reader
            </a>
            <a
              href="#script-reader"
              onClick={(e) => {
                e.preventDefault();
                if (viewMode === 'teleprompter') setViewMode('twi');
                openPage('studio', '#script-reader');
              }}
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Script Reader
            </a>
            <button
              type="button"
              onClick={() => {
                setViewMode('teleprompter');
                openPage('studio', '#script-reader');
              }}
              className="hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Teleprompter
            </button>
            <a
              href="#sound-trainer"
              onClick={(e) => {
                e.preventDefault();
                openPage('trainer');
              }}
              className={`hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activePage === 'trainer' ? 'text-[#1E3A8A] underline font-semibold' : ''
              }`}
            >
              Sound Trainer
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="shrink-0">
            <CopyButton
              text={fullTwiScript}
              label="Copy Full Twi"
              copiedLabel="Twi Copied"
              variant="primary"
            />
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 py-10 sm:py-12">
        {activePage === 'trainer' ? (
          <ToneTrainerPage
            doc={doc}
            engine={speech.engine}
            onEngineChange={speech.setEngine}
            voiceName={speech.voiceName}
            onVoiceChange={speech.setVoiceName}
            espeakVoice={speech.espeakVoice}
            onEspeakVoiceChange={speech.setEspeakVoice}
            pitchRegister={speech.pitchRegister}
            onPitchRegisterChange={speech.setPitchRegister}
            browserVoices={speech.browserVoices}
            browserVoiceURI={speech.browserVoiceURI}
            onBrowserVoiceChange={speech.setBrowserVoiceURI}
            playbackRate={speech.playbackRate}
            onPlaybackRateChange={speech.setPlaybackRate}
            activeAudioUrl={speech.activeAudioUrl}
            isLoading={speech.isLoading}
            isPlaying={speech.isPlaying}
            error={speech.error}
            onDismissError={speech.clearError}
            onStop={speech.stop}
            onPreviewPhrase={speech.previewCustomPhrase}
            lexicon={lexicon}
            onSaveLexiconRule={handleSaveLexiconRule}
            onDeleteLexiconEntry={handleDeleteLexiconEntry}
            onResetLexicon={handleResetLexicon}
            toneCalibration={toneCalibration}
            onChangeCalibration={handleCalibrationChange}
            onBackToStudio={() => openPage('studio', '#audio-reader')}
          />
        ) : (
          <>
        {/* Translator Input Workspace */}
        <TranslatorPanel
          onTranslated={handleTranslated}
          onResetDefault={handleResetDefault}
          isDefaultActive={isDefaultDoc}
        />

        {/* Translated Editorial Overview & Title */}
        <section id="overview" className="py-10 border-b border-stone-200 scroll-mt-20">
          {/* Unboxed metadata line */}
          <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-widest text-stone-500 mb-5">
            <span>Detected: {doc.detectedLanguage}</span>
            <span aria-hidden="true">→</span>
            <span className="text-stone-800 font-medium">Asante Twi (ASWDC)</span>
            <span aria-hidden="true">·</span>
            <span>{doc.scriptureRef}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{doc.sections.length} Sections</span>
          </div>

          <div className="max-w-4xl">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-3">
              <p className="text-xs font-medium uppercase tracking-widest text-[#1E3A8A]">
                Translated Title (Asante Twi — ASWDC)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReadTitle}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Listen</span>
                </button>
                <CopyButton
                  text={doc.titleTwi}
                  label="Copy Title"
                  copiedLabel="Title Copied"
                />
              </div>
            </div>

            <h1
              className={`font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-900 leading-[1.14] text-balance rounded-lg transition-colors ${
                speech.activeSegmentId === 'title' ? 'bg-[#1E3A8A]/[0.06] p-3 -m-3' : ''
              }`}
            >
              {doc.titleTwi}
            </h1>

            <p className="mt-4 text-sm sm:text-base text-stone-600 leading-relaxed max-w-2xl">
              Original ({doc.detectedLanguage}): &ldquo;{doc.titleOriginal}&rdquo;
            </p>
          </div>

          {/* Two-column cover & artwork split when default devotional or cover titles exist */}
          {(doc.coverPrimaryTwi || doc.coverSecondaryTwi || isDefaultDoc) && (
            <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              <div className="lg:col-span-5 bg-[#F3EFE7] border border-stone-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-4 border-b border-stone-300/70">
                    <span className="text-xs uppercase tracking-widest text-stone-500">
                      Cover / Thumbnail Title
                    </span>
                    <CopyButton
                      text={[doc.coverPrimaryTwi, doc.coverSecondaryTwi]
                        .filter(Boolean)
                        .join(' / ')}
                      label="Copy Cover"
                      copiedLabel="Cover Copied"
                    />
                  </div>

                  <div className="mt-6 space-y-3">
                    {doc.coverPrimaryTwi && (
                      <p className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 leading-snug text-balance">
                        {doc.coverPrimaryTwi}
                      </p>
                    )}
                    {doc.coverSecondaryTwi && (
                      <p className="font-serif text-xl sm:text-2xl italic font-medium text-[#1E3A8A]">
                        {doc.coverSecondaryTwi}
                      </p>
                    )}
                  </div>
                </div>

                {(doc.coverPrimaryOriginal || doc.coverSecondaryOriginal) && (
                  <div className="mt-8 pt-4 border-t border-stone-300/70 text-xs text-stone-600 space-y-1">
                    <p>
                      Original ({doc.detectedLanguage}):{' '}
                      {[doc.coverPrimaryOriginal, doc.coverSecondaryOriginal]
                        .filter(Boolean)
                        .join(' / ')}
                    </p>
                    <p className="text-stone-500">
                      Rendered in standard Asante Twi orthography matching Twerɛ Kronkron (ASWDC).
                    </p>
                  </div>
                )}
              </div>

              <figure className="lg:col-span-7 flex flex-col">
                <div className="relative flex-1 min-h-[260px] rounded-xl overflow-hidden border border-stone-200 bg-[#1B1F2A]">
                  {!imageFailed ? (
                    <img
                      src={HERO_ARTWORK_URL}
                      alt="Nocturnal journey outside Bethlehem: Mary and Joseph walking along a desert ridge by lantern light toward Egypt"
                      referrerPolicy="no-referrer"
                      onError={() => setImageFailed(true)}
                      className="w-full h-full object-cover lg:absolute lg:inset-0"
                    />
                  ) : (
                    <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#172033] to-[#26211D] text-[#F5F2EB]">
                      <BookOpen className="w-8 h-8 text-stone-300 mb-3" aria-hidden="true" />
                      <p className="font-serif text-2xl italic">
                        Atukɔ kɔ Misraim · Mateo 2:13–15
                      </p>
                      <p className="text-xs text-stone-400 mt-2">
                        Maria ne Yosef de abɔfra Yesu firi Betlehem anadwo
                      </p>
                    </div>
                  )}
                </div>
                <figcaption className="mt-2.5 text-xs font-serif italic text-stone-500">
                  Fig. 1 — Atukɔ kɔ Misraim (Mateo 2:13–15). Maria ne Yosef de wɔn abarimaa no firi Betlehem anadwo dasuom.
                </figcaption>
              </figure>
            </div>
          )}
        </section>

        {/* Audio Narration Bar */}
        <div className="pt-8">
          <AudioReaderBar
            defaultSegments={fullSpeechQueue}
            engine={speech.engine}
            onEngineChange={speech.setEngine}
            voiceName={speech.voiceName}
            onVoiceChange={speech.setVoiceName}
            espeakVoice={speech.espeakVoice}
            onEspeakVoiceChange={speech.setEspeakVoice}
            pitchRegister={speech.pitchRegister}
            onPitchRegisterChange={speech.setPitchRegister}
            browserVoices={speech.browserVoices}
            browserVoiceURI={speech.browserVoiceURI}
            onBrowserVoiceChange={speech.setBrowserVoiceURI}
            playbackRate={speech.playbackRate}
            onPlaybackRateChange={speech.setPlaybackRate}
            activeSegment={speech.activeSegment}
            activeIndex={speech.activeIndex}
            totalQueueLength={speech.queue.length || fullSpeechQueue.length}
            activeAudioUrl={speech.activeAudioUrl}
            isLoading={speech.isLoading}
            isPlaying={speech.isPlaying}
            isPaused={speech.isPaused}
            error={speech.error}
            onDismissError={speech.clearError}
            onTogglePlayPause={() => speech.togglePlayPause(fullSpeechQueue)}
            onStop={speech.stop}
            onNext={speech.next}
            onPrevious={speech.previous}
            coachingEnabled={coachingEnabled}
            onToggleCoaching={setCoachingEnabled}
            autoRulesEnabled={autoRulesEnabled}
            onToggleAutoRules={setAutoRulesEnabled}
            lexicon={lexicon}
            toneCalibration={toneCalibration}
            onOpenToneTrainer={() => openPage('trainer')}
            onAddLexiconEntry={handleAddLexiconEntry}
            onDeleteLexiconEntry={handleDeleteLexiconEntry}
            onResetLexicon={handleResetLexicon}
            onTestPronunciation={speech.testPhrase}
            previewSampleTwi={doc.titleTwi}
          />
        </div>

        {/* Workspace Toolbar: View Mode Tabs + TXT Export */}
        <section
          id="script-reader"
          aria-label="Reading mode and export controls"
          className="py-6 border-b border-stone-200 flex flex-wrap items-center justify-between gap-4 scroll-mt-20"
        >
          <div
            role="tablist"
            aria-label="Script display mode"
            className="flex flex-wrap items-center gap-1 p-1 bg-[#EFEAE0] rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'twi'}
              onClick={() => setViewMode('twi')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'twi'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Asante Twi (ASWDC)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'bilingual'}
              onClick={() => setViewMode('bilingual')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'bilingual'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Side-by-Side (Twi + {doc.detectedLanguage})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'teleprompter'}
              onClick={() => setViewMode('teleprompter')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'teleprompter'
                  ? 'bg-white text-stone-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Teleprompter
            </button>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download .TXT</span>
            </button>
          </div>
        </section>

        {/* Main Content Canvas */}
        <div className="pt-10">
          {viewMode === 'teleprompter' ? (
            <TeleprompterView
              doc={doc}
              isAudioPlaying={speech.isPlaying}
              isAudioLoading={speech.isLoading}
              activeSegmentId={speech.activeSegmentId}
              onToggleReadAloud={() => speech.togglePlayPause(fullSpeechQueue)}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
              {/* Main Reading Column (70%) */}
              <div className="lg:col-span-8 space-y-14">
                {doc.sections.map((section, sectionIdx) => (
                  <article
                    key={section.id}
                    id={section.id}
                    className="scroll-mt-24 pb-12 border-b border-stone-200 last:border-b-0"
                  >
                    {/* Section Header */}
                    <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
                      <div>
                        <p className="text-xs uppercase tracking-widest text-stone-500 mb-1.5">
                          <span className="tabular-nums">{section.index}</span>
                          <span className="mx-2" aria-hidden="true">
                            ·
                          </span>
                          <span>{section.titleOriginal}</span>
                        </p>
                        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
                          {section.titleTwi}
                        </h2>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReadSection(sectionIdx)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Listen</span>
                        </button>
                        <CopyButton
                          text={formatSectionTwi(section)}
                          label="Copy Section"
                          copiedLabel="Section Copied"
                        />
                      </div>
                    </div>

                    {/* Section Blocks */}
                    <div className="space-y-6">
                      {section.blocks.map((block, blockIdx) => {
                        const isDropCap =
                          viewMode === 'twi' && sectionIdx === 0 && blockIdx === 0;
                        const isActiveReading = speech.activeSegmentId === block.id;

                        if (viewMode === 'bilingual') {
                          return (
                            <div
                              key={block.id}
                              className={`grid grid-cols-1 md:grid-cols-2 gap-8 py-5 transition-colors ${
                                isActiveReading
                                  ? 'bg-[#1E3A8A]/[0.06] px-5 rounded-lg border-y border-[#1E3A8A]/25'
                                  : block.kind === 'quote' || block.kind === 'scripture'
                                    ? 'border-y border-stone-300 bg-[#F5F1E9]/60 px-5 rounded-lg'
                                    : 'border-b border-stone-200/70 last:border-b-0'
                              }`}
                            >
                              <div>
                                {block.attributionTwi && (
                                  <p className="text-xs uppercase tracking-wider text-[#1E3A8A] mb-2">
                                    {block.attributionTwi}
                                  </p>
                                )}
                                <p
                                  className={
                                    block.kind === 'quote' || block.kind === 'scripture'
                                      ? 'font-serif italic text-xl text-stone-900 leading-relaxed'
                                      : 'text-[16px] text-stone-800 leading-[1.75]'
                                  }
                                >
                                  {block.twi}
                                  {block.footnoteRef && (
                                    <a
                                      href={`#footnote-${block.footnoteRef}`}
                                      className="ml-1 text-xs font-sans not-italic font-semibold text-[#1E3A8A] hover:underline"
                                    >
                                      [{block.footnoteRef}]
                                    </a>
                                  )}
                                </p>
                              </div>

                              <div className="pt-4 border-t border-stone-200/70 md:pt-0 md:border-t-0">
                                {block.attributionOriginal && (
                                  <p className="text-xs uppercase tracking-wider text-stone-400 mb-2">
                                    {block.attributionOriginal}
                                  </p>
                                )}
                                <p
                                  className={
                                    block.kind === 'quote' || block.kind === 'scripture'
                                      ? 'font-serif italic text-lg text-stone-600 leading-relaxed'
                                      : 'text-[15px] text-stone-600 leading-[1.75]'
                                  }
                                >
                                  {block.original}
                                </p>
                              </div>
                            </div>
                          );
                        }

                        if (block.kind === 'scripture' || block.kind === 'quote') {
                          return (
                            <blockquote
                              key={block.id}
                              className={`my-8 py-6 border-y transition-colors ${
                                isActiveReading
                                  ? 'bg-[#1E3A8A]/[0.06] border-[#1E3A8A]/30 px-4 rounded-lg'
                                  : 'border-stone-300'
                              }`}
                            >
                              {block.attributionTwi && (
                                <p className="text-xs uppercase tracking-widest text-[#1E3A8A] mb-3">
                                  {block.attributionTwi}
                                </p>
                              )}
                              <p className="font-serif italic text-2xl sm:text-[26px] text-stone-900 leading-[1.5]">
                                {block.twi}
                                {block.footnoteRef && (
                                  <a
                                    href={`#footnote-${block.footnoteRef}`}
                                    className="ml-1.5 text-xs font-sans not-italic font-semibold text-[#1E3A8A] align-super hover:underline"
                                  >
                                    [{block.footnoteRef}]
                                  </a>
                                )}
                              </p>
                            </blockquote>
                          );
                        }

                        return (
                          <p
                            key={block.id}
                            className={`text-[16px] sm:text-[17px] text-stone-800 leading-[1.8] max-w-prose transition-colors ${
                              isActiveReading ? 'bg-[#1E3A8A]/[0.06] px-4 py-3 -mx-4 rounded-lg' : ''
                            } ${
                              isDropCap
                                ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none first-letter:text-[#1E3A8A]'
                                : ''
                            }`}
                          >
                            {block.twi}
                          </p>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>

              {/* Curatorial Margin Column (30%) */}
              <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-24">
                {/* Scripture & Translation Note */}
                <div className="bg-[#F3EFE7] border border-stone-200 rounded-xl p-6 space-y-4">
                  <h3 className="font-serif text-xl font-semibold text-stone-900">
                    Twerɛ Kronkron (ASWDC)
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed">
                    Every translated passage follows the Asante Twi{' '}
                    <span className="font-medium text-stone-900">Twerɛ Kronkron (ASWDC)</span>{' '}
                    orthography and biblical naming standard, ready for voiceover playback and publication.
                  </p>
                  <dl className="pt-3 border-t border-stone-300/70 space-y-2.5 text-xs">
                    {ORTHOGRAPHY_NOTES.map((item) => (
                      <div key={item.term} className="flex items-baseline justify-between gap-3">
                        <dt className="font-semibold text-stone-900">{item.term}</dt>
                        <dd className="text-stone-600 text-right">{item.gloss}</dd>
                      </div>
                    ))}
                  </dl>
                </div>

                {/* Footnotes & Citations */}
                {doc.footnotes.length > 0 && (
                  <div className="border border-stone-200 bg-white rounded-xl p-6 space-y-5">
                    <h3 className="font-serif text-xl font-semibold text-stone-900">
                      Nsɛm a Wɔfaa Firii Nwoma Mu
                    </h3>
                    <p className="text-xs uppercase tracking-widest text-stone-500">
                      Editorial Citations
                    </p>
                    <ol className="space-y-4 text-xs text-stone-600 leading-relaxed">
                      {doc.footnotes.map((fn) => (
                        <li
                          key={fn.number}
                          id={`footnote-${fn.number}`}
                          className="pt-3 border-t border-stone-200/80 first:border-t-0 first:pt-0"
                        >
                          <span className="font-semibold text-[#1E3A8A] tabular-nums mr-1.5">
                            [{fn.number}]
                          </span>
                          <span>{fn.citation}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </aside>
            </div>
          )}
        </div>
          </>
        )}
      </main>

      {/* Clean Editorial Footer */}
      <footer className="border-t border-stone-200 bg-[#F3EFE7]/70 mt-12">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-stone-600">
          <div className="flex flex-wrap items-center gap-2">
            <span>Asante Twi (ASWDC) Translator &amp; Audio Reader</span>
            <span aria-hidden="true">·</span>
            <span>{doc.scriptureRef}</span>
          </div>

          <a
            href="#translate"
            className="inline-flex items-center gap-1.5 text-stone-700 hover:text-stone-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to top</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
