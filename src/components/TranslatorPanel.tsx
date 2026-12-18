import { FileUp, Languages, Loader2, RotateCcw, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { ORIGINAL_SAMPLES, type TranslatedDocument } from '../data/scriptContent';

interface TranslatorPanelProps {
  onTranslated: (doc: TranslatedDocument, autoRead: boolean) => void;
  onResetDefault: () => void;
  isDefaultActive: boolean;
}

export function TranslatorPanel({
  onTranslated,
  onResetDefault,
  isDefaultActive,
}: TranslatorPanelProps) {
  const [sourceText, setSourceText] = useState<string>(ORIGINAL_SAMPLES[0].text);
  const [dialect, setDialect] = useState<'aswdc' | 'asw' | 'asna'>('aswdc');
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  async function runTranslation(autoRead: boolean) {
    const trimmed = sourceText.trim();
    if (!trimmed) {
      setError('Please enter or paste text in any language to translate into Asante Twi.');
      return;
    }

    setError(null);
    setIsTranslating(true);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, dialect }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `Translation failed (${response.status})`);
      }

      if (!data.sections || !Array.isArray(data.sections) || data.sections.length === 0) {
        throw new Error('Unexpected translation format returned.');
      }

      onTranslated(data as TranslatedDocument, autoRead);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to translate text right now. Please try again.'
      );
    } finally {
      setIsTranslating(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 100_000) {
      setError('Please upload a plain text file under 100 KB.');
      return;
    }
    const content = await file.text();
    setSourceText(content);
    setError(null);
    e.target.value = '';
  }

  return (
    <section
      id="translate"
      aria-label="Translate any language to Asante Twi"
      className="py-8 border-b border-stone-200 scroll-mt-20"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#1E3A8A] mb-1.5">
            Universal Source Translator
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-stone-900 tracking-tight">
            Translate Any Language to Asante Twi
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.md,text/plain"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load .TXT File</span>
          </button>

          {!isDefaultActive && (
            <button
              type="button"
              onClick={() => {
                setSourceText(ORIGINAL_SAMPLES[0].text);
                setError(null);
                onResetDefault();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-stone-300 bg-white text-xs font-medium text-stone-700 hover:border-stone-400 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Restore Original Script</span>
            </button>
          )}
        </div>
      </div>

      {/* Dialect Selector Comparison Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 p-3 bg-white border border-stone-200 rounded-lg text-xs">
        <div className="flex items-center gap-2">
          <span className="font-medium text-stone-700">Select Dialect Target:</span>
          <div className="inline-flex p-0.5 bg-stone-100 rounded-md border border-stone-200">
            <button
              type="button"
              onClick={() => setDialect('aswdc')}
              className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                dialect === 'aswdc'
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              ASWDC (Bible Standard)
            </button>
            <button
              type="button"
              onClick={() => setDialect('asw')}
              className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                dialect === 'asw'
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              asw (Regional Colloquial)
            </button>
            <button
              type="button"
              onClick={() => setDialect('asna')}
              className={`px-3 py-1.5 rounded font-medium transition-colors cursor-pointer ${
                dialect === 'asna'
                  ? 'bg-[#1E3A8A] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              asna (Classical Standard)
            </button>
          </div>
        </div>
        <span className="text-stone-500 text-[11px]">
          {dialect === 'aswdc'
            ? 'Formal liturgy & Twerɛ Kronkron biblical standard.'
            : dialect === 'asw'
              ? 'Natural modern spoken Ghanaian idiom & conversational rhythm.'
              : 'Deep traditional Asante phonology & classical rhetorical cadence.'}
        </span>
      </div>

      {/* Quick sample selector */}
      <div className="flex flex-wrap items-center gap-2 mb-3 text-xs">
        <span className="text-stone-500 mr-1">Sample texts:</span>
        {ORIGINAL_SAMPLES.map((sample) => (
          <button
            key={sample.id}
            type="button"
            onClick={() => {
              setSourceText(sample.text);
              setError(null);
            }}
            className="px-2.5 py-1.5 rounded-md border border-stone-300 bg-[#F3EFE7] text-stone-700 hover:bg-white hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-stone-200 rounded-xl p-4 sm:p-5 space-y-4">
        <label htmlFor="source-text-input" className="sr-only">
          Original text in any language
        </label>
        <textarea
          id="source-text-input"
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value)}
          rows={6}
          placeholder="Paste or type text in any original language (English, French, Spanish, German, Portuguese, Arabic, etc.) to convert and translate everything into Asante Twi — ASWDC..."
          className="w-full resize-y bg-transparent text-sm sm:text-[15px] text-stone-800 placeholder:text-stone-400 leading-relaxed focus:outline-none"
        />

        <div className="pt-3 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs text-stone-500 tabular-nums">
            {sourceText.length.toLocaleString()} / 25,000 characters · Auto-detects source language
          </span>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={isTranslating}
              onClick={() => runTranslation(false)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {isTranslating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>Translating to ASWDC...</span>
                </>
              ) : (
                <>
                  <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Translate to Asante Twi</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isTranslating}
              onClick={() => runTranslation(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-xs font-medium border border-stone-300 bg-white text-stone-800 hover:border-stone-400 hover:bg-[#F3EFE7] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Translate &amp; Read Aloud</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-md border border-red-300 bg-red-50 text-xs text-red-900"
          >
            {error}
          </div>
        )}
      </div>
    </section>
  );
}
