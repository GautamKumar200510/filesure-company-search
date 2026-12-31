import { ArrowUpDown, Filter, RotateCcw, X } from 'lucide-react';
import type { DatasetMetadata, SortOption } from '../types/company.ts';

interface FilterPanelProps {
  metadata: DatasetMetadata | null;
  selectedState: string;
  selectedStatus: string;
  sortBy: SortOption;
  query: string;
  hasActiveFilters: boolean;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onSortChange: (sortBy: SortOption) => void;
  onClearFilters: () => void;
  onClearAll: () => void;
  disabled?: boolean;
}

export function FilterPanel({
  metadata,
  selectedState,
  selectedStatus,
  sortBy,
  query,
  hasActiveFilters,
  onStateChange,
  onStatusChange,
  onSortChange,
  onClearFilters,
  onClearAll,
  disabled = false,
}: FilterPanelProps) {
  const states = metadata?.states ?? [];
  const statuses = metadata?.statuses ?? [];
  const hasQueryOrFilters = hasActiveFilters || query.trim().length > 0;

  return (
    <section
      aria-label="Filter company results"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:px-5"
    >
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-end lg:justify-between lg:gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:flex lg:flex-1 lg:flex-wrap lg:items-end lg:gap-4">
          {/* State Filter */}
          <div className="min-w-0 lg:w-56 xl:w-60">
            <label
              htmlFor="filter-state"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600"
            >
              <Filter className="h-3 w-3 text-slate-400" aria-hidden="true" />
              State
            </label>
            <select
              id="filter-state"
              value={selectedState}
              disabled={disabled || states.length === 0}
              onChange={(e) => onStateChange(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="ALL">
                All States ({metadata?.totalCompanies ?? 0})
              </option>
              {states.map((state) => (
                <option key={state} value={state}>
                  {state} ({metadata?.stateCounts[state] ?? 0})
                </option>
              ))}
            </select>
          </div>

          {/* Status Filter */}
          <div className="min-w-0 lg:w-56 xl:w-60">
            <label
              htmlFor="filter-status"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              Company Status
            </label>
            <select
              id="filter-status"
              value={selectedStatus}
              disabled={disabled || statuses.length === 0}
              onChange={(e) => onStatusChange(e.target.value)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="ALL">
                All Statuses ({metadata?.totalCompanies ?? 0})
              </option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status} ({metadata?.statusCounts[status] ?? 0})
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="min-w-0 sm:col-span-2 md:col-span-1 lg:w-56 xl:w-60">
            <label
              htmlFor="filter-sort"
              className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-600"
            >
              <ArrowUpDown className="h-3 w-3 text-slate-400" aria-hidden="true" />
              Sort By
            </label>
            <select
              id="filter-sort"
              value={sortBy}
              disabled={disabled}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 transition-colors hover:border-slate-400 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-600/15 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              <option value="relevance">Best Match (Relevance)</option>
              <option value="name_asc">Name (A → Z)</option>
              <option value="name_desc">Name (Z → A)</option>
              <option value="incorporated_desc">Newest Incorporated</option>
              <option value="incorporated_asc">Oldest Incorporated</option>
              <option value="capital_desc">Paid-up Capital (High → Low)</option>
              <option value="capital_asc">Paid-up Capital (Low → High)</option>
            </select>
          </div>
        </div>

        {/* Clear Button */}
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            disabled={disabled || !hasQueryOrFilters}
            onClick={hasActiveFilters ? onClearFilters : onClearAll}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{hasActiveFilters ? 'Clear All Filters' : 'Reset'}</span>
          </button>
        </div>
      </div>

      {/* Active Filter Chips */}
      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-medium text-slate-500">Active filters:</span>

          {selectedState !== 'ALL' && (
            <button
              type="button"
              onClick={() => onStateChange('ALL')}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
              aria-label={`Remove state filter ${selectedState}`}
            >
              <span>State: {selectedState}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}

          {selectedStatus !== 'ALL' && (
            <button
              type="button"
              onClick={() => onStatusChange('ALL')}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
              aria-label={`Remove status filter ${selectedStatus}`}
            >
              <span>Status: {selectedStatus}</span>
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </section>
  );
}
