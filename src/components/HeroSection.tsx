import { Building2, Sparkles } from 'lucide-react';
import { SearchBar } from './SearchBar.tsx';
import type { DatasetMetadata } from '../types/company.ts';

interface SearchExample {
  label: string;
  query: string;
  hint: string;
}

const SEARCH_EXAMPLES: SearchExample[] = [
  { label: 'Bluepeik', query: 'Bluepeik', hint: 'Misspelled name' },
  { label: 'Everline Foods', query: 'Everline Foods', hint: 'Previous name' },
  { label: 'U91543WB1991PTC100411', query: 'U91543WB1991PTC100411', hint: 'Exact CIN' },
  { label: '100411', query: '100411', hint: 'Partial CIN' },
  { label: 'Girnar Infra India', query: 'Girnar Infra India', hint: 'Missing punctuation' },
  { label: 'Manthan Logistics', query: 'Manthan Logistics', hint: 'Duplicate names' },
];

interface HeroSectionProps {
  query: string;
  onQueryChange: (value: string) => void;
  onClearSearch: () => void;
  isSearching: boolean;
  wasTruncated: boolean;
  metadata: DatasetMetadata | null;
  disabled?: boolean;
}

export function HeroSection({
  query,
  onQueryChange,
  onClearSearch,
  isSearching,
  wasTruncated,
  metadata,
  disabled = false,
}: HeroSectionProps) {
  return (
    <section className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-indigo-100 bg-indigo-50/70 px-3.5 py-1 text-xs font-medium text-indigo-700">
            <Building2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {metadata
                ? `${metadata.totalCompanies.toLocaleString('en-IN')} fictional sample records · ${metadata.states.length} states`
                : 'Loading fictional sample dataset...'}
            </span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.15]">
            Find the Right Company
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-600 sm:text-base">
            Search Indian company records by registered name, previous name or CIN.
            Find the information you need, even when you don&apos;t know the exact
            registered name.
          </p>

          <p className="mx-auto mt-2 max-w-xl text-xs text-slate-500">
            Uses fictional sample records provided for this take-home assignment —
            not official MCA records.
          </p>

          <div className="mt-6 text-left">
            <SearchBar
              value={query}
              onChange={onQueryChange}
              onClear={onClearSearch}
              isSearching={isSearching}
              wasTruncated={wasTruncated}
              disabled={disabled}
            />
          </div>

          {/* Clickable Search Examples */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Sparkles className="h-3 w-3 text-indigo-500" aria-hidden="true" />
              Try:
            </span>
            {SEARCH_EXAMPLES.map((example) => (
              <button
                key={example.query}
                type="button"
                disabled={disabled}
                onClick={() => onQueryChange(example.query)}
                title={`Search example: ${example.hint}`}
                className="group inline-flex max-w-full items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
              >
                <span
                  className={
                    example.hint.includes('CIN')
                      ? 'truncate font-mono text-[11px]'
                      : 'font-medium'
                  }
                >
                  {example.label}
                </span>
                <span className="hidden text-[10px] text-slate-400 group-hover:text-indigo-500 sm:inline">
                  {example.hint}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
