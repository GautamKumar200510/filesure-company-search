import { Calendar, ChevronRight, History, IndianRupee, MapPin } from 'lucide-react';
import type { Company, SearchResultItem } from '../types/company.ts';
import {
  formatDate,
  formatInrCompact,
  formatInrExact,
  getMatchBadgeLabel,
} from '../utils/formatters.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { CopyCinButton } from './CopyCinButton.tsx';

interface CompanyCardProps {
  item: SearchResultItem;
  isDuplicateName: boolean;
  onSelect: (company: Company) => void;
}

export function CompanyCard({
  item,
  isDuplicateName,
  onSelect,
}: CompanyCardProps) {
  const { company, matchType } = item;
  const matchBadge = getMatchBadgeLabel(matchType);

  return (
    <article
      onClick={() => onSelect(company)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(company);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${company.name}, CIN ${company.company_number}`}
      className="group flex h-full cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-indigo-300 hover:shadow-sm focus-visible:outline-indigo-600 sm:p-5"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="break-words text-[15px] font-semibold leading-snug text-slate-900 group-hover:text-indigo-700">
            {company.name}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <CopyCinButton cin={company.company_number} compact />
            {matchBadge && (
              <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
                {matchBadge}
              </span>
            )}
            {isDuplicateName && (
              <span
                className="inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
                title="Multiple sample records share this name — distinguish by CIN, state, and incorporation date."
              >
                Similar name
              </span>
            )}
          </div>
        </div>
        <div className="shrink-0">
          <StatusBadge status={company.status} />
        </div>
      </div>

      {company.old_name && (
        <div className="mt-3 flex items-start gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
          <History
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
            aria-hidden="true"
          />
          <span className="min-w-0 break-words">
            <span className="font-medium text-slate-500">Formerly:</span>{' '}
            {company.old_name}
          </span>
        </div>
      )}

      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
        <div className="flex items-center gap-1.5 text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <dt className="sr-only">State</dt>
          <dd className="truncate font-medium text-slate-700">{company.state}</dd>
        </div>

        <div className="flex items-center gap-1.5 text-slate-600">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <dt className="sr-only">Incorporated</dt>
          <dd className="tabular-nums text-slate-700">
            {formatDate(company.incorporated)}
          </dd>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 sm:col-span-2">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <IndianRupee
              className="h-3.5 w-3.5 shrink-0 text-slate-400"
              aria-hidden="true"
            />
            <dt className="text-slate-500">Capital:</dt>
            <dd
              className="font-semibold tabular-nums text-slate-900"
              title={formatInrExact(company.paid_up_capital_inr)}
            >
              {formatInrCompact(company.paid_up_capital_inr)}
            </dd>
            <span className="hidden text-[11px] tabular-nums text-slate-400 sm:inline">
              ({formatInrExact(company.paid_up_capital_inr)})
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center text-xs font-medium text-indigo-600 transition-transform group-hover:translate-x-0.5">
            Details
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
      </dl>
    </article>
  );
}
