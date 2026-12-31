import { useEffect } from 'react';
import {
  Building2,
  Calendar,
  Hash,
  History,
  IndianRupee,
  MapPin,
  X,
} from 'lucide-react';
import type { Company } from '../types/company.ts';
import {
  formatDate,
  formatInrCompact,
  formatInrExact,
  getCompanyAgeYears,
} from '../utils/formatters.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { CopyCinButton } from './CopyCinButton.tsx';

interface CompanyDetailDrawerProps {
  company: Company | null;
  onClose: () => void;
  onSearchSimilar: (name: string) => void;
}

interface CinParts {
  listingStatus: string;
  industryCode: string;
  stateCode: string;
  year: string;
  companyType: string;
  registrationNumber: string;
}

function parseCin(cin: string): CinParts | null {
  const match = cin.trim().match(/^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/);
  if (!match) return null;
  return {
    listingStatus: match[1] === 'L' ? 'Listed (L)' : 'Unlisted (U)',
    industryCode: match[2],
    stateCode: match[3],
    year: match[4],
    companyType:
      match[5] === 'PTC'
        ? 'Private Limited (PTC)'
        : match[5] === 'PLC'
          ? 'Public Limited (PLC)'
          : match[5],
    registrationNumber: match[6],
  };
}

export function CompanyDetailDrawer({
  company,
  onClose,
  onSearchSimilar,
}: CompanyDetailDrawerProps) {
  useEffect(() => {
    if (!company) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [company, onClose]);

  if (!company) return null;

  const age = getCompanyAgeYears(company.incorporated);
  const cinParts = parseCin(company.company_number);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="company-drawer-title"
    >
      <div
        className="animate-slide-in-right flex h-full w-full flex-col overflow-x-hidden bg-white shadow-2xl sm:max-w-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={company.status} />
              {age !== null && (
                <span className="text-xs font-medium text-slate-500">
                  {age === 0 ? 'Incorporated this year' : `${age} yrs old`}
                </span>
              )}
            </div>
            <h2
              id="company-drawer-title"
              className="break-words text-lg font-bold leading-snug text-slate-900 sm:text-xl"
            >
              {company.name}
            </h2>
            <div className="mt-3">
              <CopyCinButton cin={company.company_number} />
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close company details"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5 sm:space-y-6 sm:px-6 sm:py-6">
          {/* Core Summary Grid */}
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Registered State
              </dt>
              <dd className="mt-1.5 text-sm font-semibold text-slate-900">
                {company.state}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Incorporation Date
              </dt>
              <dd className="mt-1.5 text-sm font-semibold tabular-nums text-slate-900">
                {formatDate(company.incorporated)}
              </dd>
              <dd className="mt-0.5 font-mono text-[11px] text-slate-400">
                {company.incorporated}
              </dd>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:col-span-2">
              <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <IndianRupee className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Paid-Up Capital (INR)
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-baseline gap-2">
                <span className="text-xl font-bold tabular-nums text-slate-900">
                  {formatInrExact(company.paid_up_capital_inr)}
                </span>
                <span className="text-sm font-medium tabular-nums text-slate-500">
                  ({formatInrCompact(company.paid_up_capital_inr)})
                </span>
              </dd>
            </div>
          </dl>

          {/* Previous Name Section */}
          <section className="rounded-xl border border-slate-200 p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              <History className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Name History
            </h3>
            {company.old_name ? (
              <div className="mt-2.5 space-y-2 text-sm">
                <div>
                  <span className="text-xs text-slate-500">Previous Name</span>
                  <p className="break-words font-medium text-slate-900">{company.old_name}</p>
                </div>
                <div className="border-t border-slate-100 pt-2">
                  <span className="text-xs text-slate-500">Current Name</span>
                  <p className="break-words font-medium text-slate-900">{company.name}</p>
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-500">
                No previous company name is recorded in this sample dataset for this entry.
              </p>
            )}
          </section>

          {/* CIN Structure Breakdown */}
          {cinParts && (
            <section className="rounded-xl border border-slate-200 p-4">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                <Hash className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                CIN Format Breakdown (Sample)
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt className="text-slate-500">Listing Status</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {cinParts.listingStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Industry Code</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900">
                    {cinParts.industryCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">State Code</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900">
                    {cinParts.stateCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Incorp. Year</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900">
                    {cinParts.year}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Entity Class</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {cinParts.companyType}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Reg. Sequence</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900">
                    {cinParts.registrationNumber}
                  </dd>
                </div>
              </dl>
            </section>
          )}

          <p className="rounded-lg border border-amber-200/70 bg-amber-50/70 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
            <strong>Sample record:</strong> Fictional data from{' '}
            <span className="font-mono">companies.csv</span> provided for this
            assignment. Not an official MCA record and not affiliated with FileSure.
          </p>
        </div>

        {/* Drawer Footer */}
        <div className="flex flex-col-reverse gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={() => {
              onSearchSimilar(company.name);
              onClose();
            }}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 sm:h-9 sm:w-auto"
          >
            <Building2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Find similarly named companies
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-slate-900 px-4 text-xs font-medium text-white transition-colors hover:bg-slate-800 sm:h-9 sm:w-auto"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
