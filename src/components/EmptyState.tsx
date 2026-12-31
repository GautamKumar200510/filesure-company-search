import {
  AlertTriangle,
  FilterX,
  RefreshCw,
  RotateCcw,
  SearchX,
} from 'lucide-react';

export type EmptyStateVariant =
  | 'no_results'
  | 'no_filter_matches'
  | 'csv_error';

interface EmptyStateProps {
  variant: EmptyStateVariant;
  query?: string;
  selectedState?: string;
  selectedStatus?: string;
  errorMessage?: string | null;
  onClearSearch?: () => void;
  onClearFilters?: () => void;
  onClearAll?: () => void;
  onRetry?: () => void;
}

const NO_RESULT_SUGGESTIONS = [
  'Check your spelling or try fewer words.',
  'Try searching by the company’s previous name.',
  'Search using the exact or partial CIN number.',
  'Remove active state or status filters.',
  'Try a shorter search query (e.g., the brand name only).',
];

export function EmptyState({
  variant,
  query = '',
  selectedState = 'ALL',
  selectedStatus = 'ALL',
  errorMessage,
  onClearSearch,
  onClearFilters,
  onClearAll,
  onRetry,
}: EmptyStateProps) {
  if (variant === 'csv_error') {
    return (
      <div
        role="alert"
        className="rounded-xl border border-rose-200 bg-white px-6 py-12 text-center shadow-xs"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <AlertTriangle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          Unable to load sample dataset
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          {errorMessage ||
            'An unexpected error occurred while loading companies.csv. Please try again.'}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry loading dataset
          </button>
        )}
      </div>
    );
  }

  if (variant === 'no_filter_matches') {
    const activeLabels = [
      selectedState !== 'ALL' ? `State: ${selectedState}` : null,
      selectedStatus !== 'ALL' ? `Status: ${selectedStatus}` : null,
    ].filter(Boolean);

    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
          <FilterX className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-900">
          No companies found
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          No sample records match the selected filters
          {activeLabels.length > 0 ? ` (${activeLabels.join(' · ')})` : ''}
          {query.trim() ? ` for “${query.trim()}”` : ''}.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          {onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear All Filters
            </button>
          )}
          {query.trim() && onClearAll && (
            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Reset Search &amp; Filters
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="mt-4 text-lg font-semibold text-slate-900">
        No companies found
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        We couldn&apos;t find a reliable match for{' '}
        <span className="font-semibold text-slate-900">“{query.trim()}”</span>.
      </p>

      <div className="mx-auto mt-6 max-w-md rounded-lg border border-slate-100 bg-slate-50 p-4 text-left">
        <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
          Suggestions
        </p>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
          {NO_RESULT_SUGGESTIONS.map((tip) => (
            <li key={tip} className="flex items-start gap-2">
              <span
                className="mt-2 h-1 w-1 shrink-0 rounded-full bg-slate-400"
                aria-hidden="true"
              />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {onClearSearch && (
          <button
            type="button"
            onClick={onClearSearch}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800"
          >
            Clear search
          </button>
        )}
        {onClearAll && (selectedState !== 'ALL' || selectedStatus !== 'ALL') && (
          <button
            type="button"
            onClick={onClearAll}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Clear All Filters
          </button>
        )}
      </div>
    </div>
  );
}
