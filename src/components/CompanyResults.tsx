import { AlertCircle } from 'lucide-react';
import type { Company, SearchResultItem } from '../types/company.ts';
import { CompanyTable } from './CompanyTable.tsx';
import { CompanyCard } from './CompanyCard.tsx';
import { EmptyState } from './EmptyState.tsx';
import { Pagination } from './Pagination.tsx';

interface CompanyResultsProps {
  items: SearchResultItem[];
  totalMatching: number;
  totalInDataset: number;
  page: number;
  pageSize: number;
  totalPages: number;
  query: string;
  selectedState: string;
  selectedStatus: string;
  hasActiveFilters: boolean;
  duplicateNameSet: Set<string>;
  isLoading: boolean;
  isSearching: boolean;
  error: string | null;
  onSelectCompany: (company: Company) => void;
  onPageChange: (page: number) => void;
  onClearSearch: () => void;
  onClearFilters: () => void;
  onClearAll: () => void;
  onRetry: () => void;
}

function ResultsSkeleton() {
  return (
    <div
      className="space-y-3"
      role="status"
      aria-label="Loading company records"
    >
      <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-2 sm:w-1/3">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
              </div>
              <div className="h-4 w-40 animate-pulse rounded bg-slate-100" />
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
              <div className="h-5 w-20 animate-pulse rounded-full bg-slate-100" />
              <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CompanyResults({
  items,
  totalMatching,
  totalInDataset,
  page,
  pageSize,
  totalPages,
  query,
  selectedState,
  selectedStatus,
  hasActiveFilters,
  duplicateNameSet,
  isLoading,
  isSearching,
  error,
  onSelectCompany,
  onPageChange,
  onClearSearch,
  onClearFilters,
  onClearAll,
  onRetry,
}: CompanyResultsProps) {
  if (error) {
    return <EmptyState variant="csv_error" errorMessage={error} onRetry={onRetry} />;
  }

  if (isLoading) {
    return <ResultsSkeleton />;
  }

  const trimmedQuery = query.trim();

  // Check if any company on this page shares a name with another in the dataset
  const hasDuplicateOnPage = items.some((item) =>
    duplicateNameSet.has(item.company.name.toLowerCase())
  );

  return (
    <section id="results-section" aria-label="Search results" className="scroll-mt-20 space-y-4">
      {/* Result Summary Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p
          aria-live="polite"
          className="text-sm leading-relaxed text-slate-600"
        >
          {trimmedQuery ? (
            <>
              Found{' '}
              <span className="font-semibold tabular-nums text-slate-900">
                {totalMatching.toLocaleString('en-IN')}
              </span>{' '}
              {totalMatching === 1 ? 'sample company' : 'sample companies'} of{' '}
              <span className="tabular-nums text-slate-700">
                {totalInDataset.toLocaleString('en-IN')}
              </span>{' '}
              for{' '}
              <span className="break-words font-semibold text-slate-900">
                “{trimmedQuery}”
              </span>
            </>
          ) : (
            <>
              Showing{' '}
              <span className="font-semibold tabular-nums text-slate-900">
                {totalMatching.toLocaleString('en-IN')}
              </span>{' '}
              of{' '}
              <span className="tabular-nums text-slate-700">
                {totalInDataset.toLocaleString('en-IN')}
              </span>{' '}
              fictional sample companies
              {hasActiveFilters ? ' matching selected filters' : ' · browse or search above'}
            </>
          )}
        </p>

        {isSearching && (
          <span className="text-xs font-medium text-indigo-600">
            Updating results…
          </span>
        )}
      </div>

      {/* Disambiguation hint when similarly named companies appear during search */}
      {trimmedQuery && hasDuplicateOnPage && totalMatching > 1 && (
        <div className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900">
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" aria-hidden="true" />
          <span>
            Multiple sample records share similar names. Confirm the right
            company using its <span className="font-semibold">CIN</span>,{' '}
            <span className="font-semibold">state</span>,{' '}
            <span className="font-semibold">incorporation date</span>, and{' '}
            <span className="font-semibold">status</span>.
          </span>
        </div>
      )}

      {/* Results or Empty States */}
      {totalMatching === 0 ? (
        <EmptyState
          variant={hasActiveFilters ? 'no_filter_matches' : 'no_results'}
          query={trimmedQuery}
          selectedState={selectedState}
          selectedStatus={selectedStatus}
          onClearSearch={onClearSearch}
          onClearFilters={onClearFilters}
          onClearAll={onClearAll}
        />
      ) : (
        <div className={isSearching ? 'opacity-70 transition-opacity' : 'transition-opacity'}>
          {/* Desktop Table */}
          <div className="hidden lg:block">
            <CompanyTable
              items={items}
              duplicateNameSet={duplicateNameSet}
              onSelect={onSelectCompany}
            />
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:hidden">
            {items.map((item) => (
              <CompanyCard
                key={item.company.company_number}
                item={item}
                isDuplicateName={duplicateNameSet.has(item.company.name.toLowerCase())}
                onSelect={onSelectCompany}
              />
            ))}
          </div>

          <div className="mt-4">
            <Pagination
              page={page}
              pageSize={pageSize}
              totalItems={totalMatching}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          </div>
        </div>
      )}
    </section>
  );
}
