import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyCinButtonProps {
  cin: string;
  compact?: boolean;
}

export function CopyCinButton({ cin, compact = false }: CopyCinButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    try {
      await navigator.clipboard.writeText(cin);
    } catch {
      // Fallback for non-secure contexts
      const textarea = document.createElement('textarea');
      textarea.value = cin;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? 'Copied to clipboard' : `Copy CIN ${cin}`}
      aria-label={copied ? `Copied CIN ${cin}` : `Copy CIN ${cin}`}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-md font-mono transition-colors ${
        compact
          ? 'min-h-7 px-1.5 py-0.5 text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
          : 'min-h-9 border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700'
      }`}
    >
      <span className="truncate tabular-nums tracking-tight">{cin}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
      ) : (
        <Copy className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
      )}
    </button>
  );
}
