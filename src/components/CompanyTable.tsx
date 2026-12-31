import { ChevronRight, History } from 'lucide-react';
import type { Company, SearchResultItem } from '../types/company.ts';
import {
  formatDate,
  formatInrCompact,
  formatInrExact,
  getMatchBadgeLabel,
} from '../utils/formatters.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { CopyCinButton } from './CopyCinButton.tsx';

interface CompanyTableProps {
  items: SearchResultItem[];
  duplicateNameSet: Set<string>;
  onSelect: (company: Company) => void;
}

export function CompanyTable({
  items,
  duplicateNameSet,
  onSelect,
}: CompanyTableProps) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
              <th scope="col" className="min-w-[290px] py-3.5 pr-4 pl-6">
                Company Name
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                CIN / Number
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                State
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                Incorporated
              </th>
              <th scope="col" className="px-4 py-3.5 whitespace-nowrap">
                Status
              </th>
              <th scope="col" className="px-4 py-3.5 text-right whitespace-nowrap">
                Paid-up Capital
              </th>
              <th scope="col" className="w-10 py-3.5 pr-5 pl-1">
                <span className="sr-only">Inspect</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item) => {
              const { company, matchType } = item;
              const matchBadge = getMatchBadgeLabel(matchType);
              const isDup = duplicateNameSet.has(company.name.toLowerCase());

              return (
                <tr
                  key={company.company_number}
                  onClick={() => onSelect(company)}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(company);
                    }
                  }}
                  aria-label={`View details for ${company.name}, CIN ${company.company_number}`}
                  className="group cursor-pointer transition-colors hover:bg-indigo-50/40 focus-visible:bg-indigo-50/60 focus-visible:outline-none"
                >
                  <td className="min-w-[290px] max-w-md py-4 pr-4 pl-6 align-top">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[14px] font-semibold leading-snug text-slate-900 group-hover:text-indigo-700">
                        {company.name}
                      </span>
                      {matchBadge && (
                        <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-600/15">
                          {matchBadge}
                        </span>
                      )}
                    </div>
                    {company.old_name && (
                      <div
                        className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"
                        title={`Formerly: ${company.old_name}`}
                      >
                        <History
                          className="h-3.5 w-3.5 shrink-0 text-slate-400"
                          aria-hidden="true"
                        />
                        <span className="max-w-[340px] truncate">
                          <span className="font-medium text-slate-500">Formerly:</span>{' '}
                          {company.old_name}
                        </span>
                      </div>
                    )}
                    {isDup && (
                      <div className="mt-1 text-[11px] text-slate-400">
                        Shared name · Verify by CIN &amp; state
                      </div>
                    )}
                  </td>

                  <td className="px-4 py-4 align-top whitespace-nowrap">
                    <CopyCinButton cin={company.company_number} compact />
                  </td>

                  <td className="px-4 py-4 align-top text-sm whitespace-nowrap text-slate-700">
                    {company.state}
                  </td>

                  <td className="px-4 py-4 align-top text-sm tabular-nums whitespace-nowrap text-slate-600">
                    {formatDate(company.incorporated)}
                  </td>

                  <td className="px-4 py-4 align-top whitespace-nowrap">
                    <StatusBadge status={company.status} />
                  </td>

                  <td className="px-4 py-4 text-right align-top whitespace-nowrap">
                    <div className="text-sm font-semibold tabular-nums text-slate-900">
                      {formatInrExact(company.paid_up_capital_inr)}
                    </div>
                    <div className="mt-0.5 text-[11px] tabular-nums text-slate-400">
                      {formatInrCompact(company.paid_up_capital_inr)}
                    </div>
                  </td>

                  <td className="py-4 pr-5 pl-1 text-right align-middle">
                    <ChevronRight
                      className="inline-block h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500"
                      aria-hidden="true"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
