import {
  ArrowLeft,
  Database,
  Layers,
  SearchCheck,
  Server,
  ShieldAlert,
} from 'lucide-react';
import type { DataSourceMode, DatasetMetadata } from '../types/company.ts';
import { formatInrCompact, getStatusStyles } from '../utils/formatters.ts';

interface AboutSectionProps {
  metadata: DatasetMetadata | null;
  dataSource: DataSourceMode;
  onBackToSearch: () => void;
}

const API_ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/health',
    desc: 'Service status, dataset count, and uptime check.',
  },
  {
    method: 'GET',
    path: '/api/meta',
    desc: 'Dynamic state/status filters, counts, capital sum, and date range.',
  },
  {
    method: 'GET',
    path: '/api/companies?q=&state=&status=&sortBy=&page=&pageSize=',
    desc: 'Hybrid fuzzy search, combined filters, sorting, and pagination.',
  },
  {
    method: 'GET',
    path: '/api/companies/:cin',
    desc: 'Direct company lookup by exact Corporate Identification Number.',
  },
];

const SEARCH_TIERS = [
  { tier: '0', label: 'Exact CIN', detail: 'Case-insensitive, punctuation-stripped exact match.' },
  { tier: '1', label: 'Exact Name', detail: 'Canonicalized match (treats Pvt ↔ Private, Ltd ↔ Limited).' },
  { tier: '2', label: 'Exact Old Name', detail: 'Matches companies searched under their former sample name.' },
  { tier: '3', label: 'Partial CIN', detail: 'Prefix or substring match for numbers like “100411” or “MH1991”.' },
  { tier: '4–5', label: 'Prefix / Token Match', detail: 'Handles missing middle words and punctuation differences.' },
  { tier: '6–8', label: 'Fuse.js Fuzzy Match', detail: 'Weighted full-field index plus separate single-key brand & old-name indexes with Levenshtein false-positive guards.' },
];

export function AboutSection({
  metadata,
  dataSource,
  onBackToSearch,
}: AboutSectionProps) {
  const maxStateCount = metadata
    ? Math.max(...Object.values(metadata.stateCounts), 1)
    : 1;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:py-12">
      <div className="max-w-4xl">
        <button
          type="button"
          onClick={onBackToSearch}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Company Search
        </button>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          About &amp; Search Methodology
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-slate-600 sm:text-base">
          An independent full-stack company search application built for the
          FileSure Careers take-home assignment. All 600 companies shown in this
          app are <strong>fictional sample records</strong> provided solely for
          this assignment — not official Ministry of Corporate Affairs (MCA)
          records.
        </p>
      </div>

      {/* Live Dataset Summary Cards */}
      {metadata && (
        <section aria-label="Sample dataset overview" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Fictional Sample Records</p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
              {metadata.totalCompanies.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Incorporated {metadata.minIncorporated.slice(0, 4)}–{metadata.maxIncorporated.slice(0, 4)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">With Previous Name</p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
              {metadata.withOldNameCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {Math.round((metadata.withOldNameCount / metadata.totalCompanies) * 100)}% of sample records
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Shared Name Groups</p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
              {metadata.duplicateNameGroups}
            </p>
            <p className="mt-1 text-xs text-slate-500">Require CIN disambiguation</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Combined Sample Capital</p>
            <p className="mt-1.5 text-3xl font-bold tabular-nums tracking-tight text-slate-900">
              {formatInrCompact(metadata.totalPaidUpCapitalInr)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Across {metadata.states.length} states
            </p>
          </div>
        </section>
      )}

      {/* Search Methodology */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:p-7">
        <div className="flex items-center gap-2">
          <SearchCheck className="h-5 w-5 text-indigo-600" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
            Intelligent Search Methodology
          </h2>
        </div>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-slate-600">
          Rather than relying solely on naive substring checks or untuned fuzzy
          scores, search runs a two-stage hybrid engine shared between the React
          frontend and the optional Express backend API. Input is trimmed, clamped
          to 140 characters, whitespace-collapsed, punctuation-normalized, and
          canonicalized (expanding <span className="font-mono text-xs">Pvt/Ltd</span>{' '}
          abbreviations without altering stored records).
        </p>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {SEARCH_TIERS.map((item) => (
            <div
              key={item.tier}
              className="rounded-lg border border-slate-100 bg-slate-50 p-4"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 shrink-0 items-center rounded bg-slate-900 px-1.5 font-mono text-[10px] font-semibold text-white">
                  Tier {item.tier}
                </span>
                <span className="text-sm font-semibold text-slate-900">
                  {item.label}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Live Distribution Breakdown */}
      {metadata && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:p-7">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                Sample Companies by State
              </h2>
            </div>
            <div className="mt-5 space-y-3">
              {Object.entries(metadata.stateCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([state, count]) => (
                  <div key={state} className="space-y-1.5">
                    <div className="flex justify-between text-xs sm:text-[13px]">
                      <span className="font-medium text-slate-700">{state}</span>
                      <span className="tabular-nums text-slate-500">{count}</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${(count / maxStateCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </section>

          <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:p-7">
            <div className="flex items-center gap-2">
              <Layers className="h-5 w-5 text-indigo-600" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 sm:text-lg">
                Sample Companies by Status
              </h2>
            </div>
            <div className="mt-5 space-y-3">
              {Object.entries(metadata.statusCounts)
                .sort((a, b) => b[1] - a[1])
                .map(([status, count]) => {
                  const pct = (count / metadata.totalCompanies) * 100;
                  const styles = getStatusStyles(status);
                  return (
                    <div
                      key={status}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3"
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${styles.badge}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
                        {status}
                      </span>
                      <span className="text-sm font-semibold tabular-nums text-slate-900">
                        {count}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({pct.toFixed(1)}%)
                        </span>
                      </span>
                    </div>
                  );
                })}
            </div>
            <p className="mt-auto pt-5 text-xs leading-relaxed text-slate-500">
              Counts are computed dynamically from the 600 fictional sample
              records in <span className="font-mono">public/companies.csv</span>.
            </p>
          </section>
        </div>
      )}

      {/* Full-Stack Architecture & Optional API */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 lg:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-indigo-600" aria-hidden="true" />
            <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">
              Dual-Mode Architecture (Frontend + Optional REST API)
            </h2>
          </div>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
            Active mode: {dataSource === 'api' ? 'Express REST API' : 'Standalone Local CSV'}
          </span>
        </div>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-slate-600">
          For zero-cost Vercel deployment, the app loads{' '}
          <span className="font-mono text-xs">public/companies.csv</span> directly
          in the browser via PapaParse and indexes it with Fuse.js. When the
          companion Express server (<span className="font-mono text-xs">server/index.ts</span>)
          is running locally, the frontend automatically detects and queries the
          HTTP API — sharing the exact same search engine module with zero
          duplicated logic.
        </p>

        <div className="mt-5 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs sm:text-[13px]">
            <thead className="bg-slate-50 text-[11px] text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3 font-semibold">Method</th>
                <th className="px-4 py-3 font-semibold">Endpoint</th>
                <th className="px-4 py-3 font-semibold">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {API_ENDPOINTS.map((ep) => (
                <tr key={ep.path}>
                  <td className="px-4 py-3">
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-xs font-semibold text-emerald-700">
                      {ep.method}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-slate-800 whitespace-nowrap">
                    {ep.path}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{ep.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Independent Project Notice */}
      <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-900 sm:p-5">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong>Sample Dataset Disclaimer:</strong> This application is an
          independent take-home assignment project inspired by FileSure. It does
          not use FileSure&apos;s official logo and is not affiliated with
          FileSure or the Ministry of Corporate Affairs (MCA). All 600 companies,
          CINs, dates, statuses, and capital figures are{' '}
          <strong>fictional sample records provided for this assignment</strong>{' '}
          and must not be treated as actual official MCA records.
        </p>
      </div>
    </div>
  );
}
