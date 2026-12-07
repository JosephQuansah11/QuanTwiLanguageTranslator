import { Loader2, Minus, Pause, Play, Plus, RotateCcw, Volume2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { TranslatedDocument } from '../data/scriptContent';

type PaceOption = {
  id: 'slow' | 'natural' | 'brisk';
  label: string;
  pxPerSec: number;
};

const PACE_OPTIONS: PaceOption[] = [
  { id: 'slow', label: 'Slow · 110 WPM', pxPerSec: 26 },
  { id: 'natural', label: 'Natural · 135 WPM', pxPerSec: 38 },
  { id: 'brisk', label: 'Brisk · 160 WPM', pxPerSec: 52 },
];

interface TeleprompterViewProps {
  doc: TranslatedDocument;
  isAudioPlaying: boolean;
  isAudioLoading: boolean;
  activeSegmentId: string | null;
  onToggleReadAloud: () => void;
}

export function TeleprompterView({
  doc,
  isAudioPlaying,
  isAudioLoading,
  activeSegmentId,
  onToggleReadAloud,
}: TeleprompterViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [pace, setPace] = useState<PaceOption['id']>('natural');
  const [fontSize, setFontSize] = useState<number>(28);

  useEffect(() => {
    if (!isPlaying) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setIsPlaying(false);
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    const speed = PACE_OPTIONS.find((p) => p.id === pace)?.pxPerSec ?? 38;

    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      const el = scrollContainerRef.current;
      if (el) {
        el.scrollTop += speed * dt;
        const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 4;
        if (atBottom) {
          setIsPlaying(false);
          return;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, pace]);

  function handleReset() {
    setIsPlaying(false);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function jumpToSection(sectionId: string) {
    setIsPlaying(false);
    const container = scrollContainerRef.current;
    if (!container) return;
    const target = container.querySelector<HTMLElement>(`[data-prompter-id="${sectionId}"]`);
    if (target) {
      container.scrollTo({ top: target.offsetTop - 28, behavior: 'smooth' });
    }
  }

  return (
    <section
      aria-label="Asante Twi Teleprompter"
      className="bg-[#171513] text-[#F5F2EB] rounded-xl border border-stone-800 overflow-hidden"
    >
      {/* Teleprompter Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-stone-800 bg-[#1E1B18]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-medium bg-[#1E3A8A] text-white hover:bg-[#2546A6] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Scroll</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Start Scroll</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleReadAloud}
            disabled={isAudioLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border border-stone-700 bg-stone-800 text-stone-100 hover:bg-stone-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAudioLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Loading Voice</span>
              </>
            ) : isAudioPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Pause Voice</span>
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Read Aloud</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset teleprompter to top"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium border border-stone-700 text-stone-300 hover:text-white hover:border-stone-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {/* Pace selector */}
        <div className="flex items-center gap-1 p-1 bg-stone-900 rounded-md border border-stone-800">
          {PACE_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setPace(option.id)}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                pace === option.id
                  ? 'bg-stone-700 text-white'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {/* Font size controls */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-stone-400 whitespace-nowrap">Text Size</span>
          <div className="flex items-center border border-stone-700 rounded-md overflow-hidden">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(20, s - 2))}
              aria-label="Decrease teleprompter font size"
              className="px-2.5 py-1.5 text-stone-300 hover:bg-stone-800 hover:text-white transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 text-xs font-mono tabular-nums text-stone-200">{fontSize}px</span>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(40, s + 2))}
              aria-label="Increase teleprompter font size"
              className="px-2.5 py-1.5 text-stone-300 hover:bg-stone-800 hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Section jump bar */}
      <div className="flex flex-wrap items-center gap-4 px-5 py-2.5 border-b border-stone-800/80 bg-[#191714] text-xs text-stone-400">
        <span className="text-stone-500 whitespace-nowrap">Jump to:</span>
        {doc.sections.map((sec) => (
          <button
            key={sec.id}
            type="button"
            onClick={() => jumpToSection(sec.id)}
            className="hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {sec.titleTwi}
          </button>
        ))}
      </div>

      {/* Scrollable Narration Canvas */}
      <div
        ref={scrollContainerRef}
        className="h-[62vh] min-h-[420px] max-h-[680px] overflow-y-auto px-6 sm:px-12 py-12 scroll-smooth"
      >
        <div className="max-w-3xl mx-auto space-y-12 pb-32 tracking-[0.01em]">
          <header
            className={`pb-8 border-b border-stone-800 transition-colors ${
              activeSegmentId === 'title' ? 'bg-stone-800/40 rounded-lg p-4' : ''
            }`}
          >
            <p className="text-xs uppercase tracking-widest text-stone-400 mb-3">
              {doc.detectedLanguage} → Asante Twi (ASWDC)
            </p>
            <h2
              className="font-serif font-semibold text-[#FBF9F5] leading-snug"
              style={{ fontSize: `${Math.min(fontSize + 8, 44)}px` }}
            >
              {doc.titleTwi}
            </h2>
            {(doc.coverPrimaryTwi || doc.coverSecondaryTwi) && (
              <p className="mt-4 text-sm text-stone-400">
                Cover: {[doc.coverPrimaryTwi, doc.coverSecondaryTwi].filter(Boolean).join(' / ')}
              </p>
            )}
          </header>

          {doc.sections.map((section) => (
            <div key={section.id} data-prompter-id={section.id} className="space-y-6">
              <p className="text-xs uppercase tracking-widest text-stone-400 pt-2">
                {section.titleTwi}
              </p>

              {section.blocks.map((block) => {
                const isSpoken = activeSegmentId === block.id;
                return (
                  <div
                    key={block.id}
                    className={`transition-colors rounded-lg ${
                      isSpoken ? 'bg-[#1E3A8A]/25 px-4 py-3' : ''
                    }`}
                  >
                    {block.kind === 'quote' || block.kind === 'scripture' ? (
                      <blockquote className="py-5 my-4 border-y border-stone-800">
                        {block.attributionTwi && (
                          <p className="text-sm text-stone-400 mb-2">{block.attributionTwi}:</p>
                        )}
                        <p
                          className="font-serif italic text-[#FAF6ED] leading-relaxed"
                          style={{ fontSize: `${fontSize + 2}px` }}
                        >
                          {block.twi}
                        </p>
                      </blockquote>
                    ) : (
                      <p
                        className="text-[#F5F2EB] leading-[1.65]"
                        style={{ fontSize: `${fontSize}px` }}
                      >
                        {block.twi}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
