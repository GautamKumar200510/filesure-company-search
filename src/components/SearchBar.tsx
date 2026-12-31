import { useEffect, useRef } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { MAX_QUERY_LENGTH } from '../utils/search.ts';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  isSearching?: boolean;
  wasTruncated?: boolean;
  disabled?: boolean;
}

export function SearchBar({
  value,
  onChange,
  onClear,
  isSearching = false,
  wasTruncated = false,
  disabled = false,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleGlobalKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (event.key === '/' && !isEditable && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && value) {
      event.preventDefault();
      onClear();
    }
  };

  return (
    <div className="w-full">
      <div className="relative flex items-center">
        <label htmlFor="company-search-input" className="sr-only">
          Search by company name, old name or CIN
        </label>

        <div className="pointer-events-none absolute left-4 flex items-center text-slate-400">
          {isSearching ? (
            <Loader2
              className="h-5 w-5 animate-spin text-indigo-600"
              aria-hidden="true"
            />
          ) : (
            <Search className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <input
          ref={inputRef}
          id="company-search-input"
          type="search"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search by company name, old name or CIN..."
          className={`h-13 w-full rounded-xl border border-slate-300 bg-white pl-11 text-base text-slate-900 shadow-sm transition-all placeholder:text-slate-400 hover:border-slate-400 focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/10 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 sm:h-14 sm:pl-12 sm:text-[15px] [&::-webkit-search-cancel-button]:hidden ${
            value ? 'pr-20 sm:pr-24' : 'pr-4 sm:pr-12'
          }`}
        />

        <div className="absolute right-2.5 flex items-center gap-2 sm:right-3">
          {value ? (
            <button
              type="button"
              onClick={() => {
                onClear();
                inputRef.current?.focus();
              }}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
              aria-label="Clear search query"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          ) : (
            <kbd
              className="hidden items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-400 sm:inline-flex"
              aria-hidden="true"
            >
              /
            </kbd>
          )}
        </div>
      </div>

      {wasTruncated && (
        <p
          role="status"
          className="mt-2 text-xs font-medium text-amber-700"
        >
          Your search query was shortened to the first {MAX_QUERY_LENGTH} characters for safe matching.
        </p>
      )}
    </div>
  );
}
