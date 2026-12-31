import { useEffect, useState } from 'react';
import { Menu, Search, Server, HardDrive, X, Info } from 'lucide-react';
import type { DataSourceMode } from '../types/company.ts';

export type ActiveTab = 'search' | 'about';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  dataSource: DataSourceMode;
  totalCompanies: number | null;
}

export function Header({
  activeTab,
  onSelectTab,
  dataSource,
  totalCompanies,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [mobileMenuOpen]);

  const handleNav = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => handleNav('search')}
          className="group flex shrink-0 items-center gap-2.5 rounded-lg py-1 text-left focus-visible:outline-indigo-600"
          aria-label="Go to Company Search home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs transition-colors group-hover:bg-indigo-700">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path
                d="M4 5.5A1.5 1.5 0 0 1 5.5 4h7A1.5 1.5 0 0 1 14 5.5v13a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 4 18.5v-13Z"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M7.5 8.5h3M7.5 12h3M7.5 15.5h2"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
              <circle cx="17" cy="14" r="3" stroke="#93C5FD" strokeWidth="2" />
              <path
                d="M19.2 16.2 21 18"
                stroke="#93C5FD"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-slate-900">
              FileSure <span className="font-normal text-slate-500">Company Search</span>
            </span>
            <span className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-slate-500">
              Assignment Demo · Sample Data
            </span>
          </span>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleNav('search')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'search'
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            aria-current={activeTab === 'search' ? 'page' : undefined}
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            Company Search
          </button>
          <button
            type="button"
            onClick={() => handleNav('about')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
              activeTab === 'about'
                ? 'bg-slate-100 text-slate-900'
                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
            aria-current={activeTab === 'about' ? 'page' : undefined}
          >
            <Info className="h-4 w-4" aria-hidden="true" />
            About &amp; Methodology
          </button>
        </nav>

        {/* Status Indicator & Mobile Toggle */}
        <div className="flex shrink-0 items-center gap-2.5">
          {totalCompanies !== null && (
            <div
              className="hidden items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 lg:inline-flex"
              title={
                dataSource === 'api'
                  ? 'Connected to the Express REST API backend serving fictional sample records from public/companies.csv'
                  : 'Running standalone in browser using PapaParse + Fuse.js on fictional sample records from public/companies.csv'
              }
            >
              {dataSource === 'api' ? (
                <Server className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              ) : (
                <HardDrive className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              )}
              <span>{dataSource === 'api' ? 'REST API' : 'Local CSV'}</span>
              <span className="text-slate-300">•</span>
              <span className="tabular-nums text-slate-700">{totalCompanies} sample</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 md:hidden"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="animate-fade-in border-t border-slate-200 bg-white px-4 py-3 md:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            <button
              type="button"
              onClick={() => handleNav('search')}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                activeTab === 'search'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
              aria-current={activeTab === 'search' ? 'page' : undefined}
            >
              <Search className="h-4 w-4" aria-hidden="true" />
              Company Search
            </button>
            <button
              type="button"
              onClick={() => handleNav('about')}
              className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                activeTab === 'about'
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
              aria-current={activeTab === 'about' ? 'page' : undefined}
            >
              <Info className="h-4 w-4" aria-hidden="true" />
              About &amp; Methodology
            </button>
            {totalCompanies !== null && (
              <div className="mt-2 flex items-center justify-between gap-2 border-t border-slate-100 px-3 pt-2.5 text-xs text-slate-500">
                <span>Dataset</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  {dataSource === 'api' ? (
                    <Server className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <HardDrive className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                  )}
                  {dataSource === 'api' ? 'Express REST API' : 'Local CSV'} ·{' '}
                  {totalCompanies} fictional records
                </span>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
