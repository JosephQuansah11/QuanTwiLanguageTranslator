import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  variant?: 'primary' | 'subtle' | 'dark';
  className?: string;
}

export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  variant = 'subtle',
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  }

  const baseStyles =
    'inline-flex items-center justify-center gap-2 rounded-md text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] cursor-pointer';

  const variantStyles = {
    primary: copied
      ? 'px-4 py-2.5 bg-emerald-800 text-white'
      : 'px-4 py-2.5 bg-[#1E3A8A] text-white hover:bg-[#172E6E]',
    subtle: copied
      ? 'px-3 py-2 border border-emerald-700/30 bg-emerald-50 text-emerald-900'
      : 'px-3 py-2 border border-stone-300 bg-white text-stone-700 hover:border-stone-400 hover:text-stone-900',
    dark: copied
      ? 'px-3 py-2 border border-emerald-500/40 bg-emerald-950/60 text-emerald-200'
      : 'px-3 py-2 border border-stone-700 bg-stone-800 text-stone-200 hover:bg-stone-700 hover:text-white',
  }[variant];

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? copiedLabel : label}
      className={`${baseStyles} ${variantStyles} ${className}`}
    >
      {copied ? (
        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
}
