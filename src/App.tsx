import { useEffect, useState } from 'react';
import { Header, type ActiveTab } from './components/Header.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { FilterPanel } from './components/FilterPanel.tsx';
import { CompanyResults } from './components/CompanyResults.tsx';
import { CompanyDetailDrawer } from './components/CompanyDetailDrawer.tsx';
import { AboutSection } from './components/AboutSection.tsx';
import { useCompanySearch } from './hooks/useCompanySearch.ts';
import type { Company } from './types/company.ts';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    window.location.hash === '#about' ? 'about' : 'search'
  );
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  const search = useCompanySearch();

  useEffect(() => {
    const syncHash = () => {
      setActiveTab(window.location.hash === '#about' ? 'about' : 'search');
    };
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.history.replaceState(null, '', tab === 'about' ? '#about' : '#search');
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        dataSource={search.dataSource}
        totalCompanies={search.metadata?.totalCompanies ?? null}
      />

      <main className="flex-1">
        {activeTab === 'about' ? (
          <AboutSection
            metadata={search.metadata}
            dataSource={search.dataSource}
            onBackToSearch={() => handleSelectTab('search')}
          />
        ) : (
          <>
            <HeroSection
              query={search.query}
              onQueryChange={search.setQuery}
              onClearSearch={search.clearSearch}
              isSearching={search.isSearching}
              wasTruncated={search.wasTruncated}
              metadata={search.metadata}
              disabled={Boolean(search.error)}
            />

            <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              <FilterPanel
                metadata={search.metadata}
                selectedState={search.selectedState}
                selectedStatus={search.selectedStatus}
                sortBy={search.sortBy}
                query={search.query}
                hasActiveFilters={search.hasActiveFilters}
                onStateChange={search.setSelectedState}
                onStatusChange={search.setSelectedStatus}
                onSortChange={search.setSortBy}
                onClearFilters={search.clearFilters}
                onClearAll={search.clearAll}
                disabled={search.isLoading || Boolean(search.error)}
              />

              <CompanyResults
                items={search.items}
                totalMatching={search.totalMatching}
                totalInDataset={search.metadata?.totalCompanies ?? 0}
                page={search.page}
                pageSize={search.pageSize}
                totalPages={search.totalPages}
                query={search.debouncedQuery}
                selectedState={search.selectedState}
                selectedStatus={search.selectedStatus}
                hasActiveFilters={search.hasActiveFilters}
                duplicateNameSet={search.duplicateNameSet}
                isLoading={search.isLoading}
                isSearching={search.isSearching}
                error={search.error}
                onSelectCompany={setSelectedCompany}
                onPageChange={(nextPage) => {
                  search.setPage(nextPage);
                  document
                    .getElementById('results-section')
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                onClearSearch={search.clearSearch}
                onClearFilters={search.clearFilters}
                onClearAll={search.clearAll}
                onRetry={search.retry}
              />
            </div>
          </>
        )}
      </main>

      <footer className="mt-12 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-center text-xs text-slate-500 sm:flex-row sm:px-6 sm:text-left lg:px-8">
          <p>
            Independent take-home assignment inspired by FileSure · Not official MCA
            records or affiliated with FileSure.
          </p>
          <p className="tabular-nums">
            {search.metadata
              ? `${search.metadata.totalCompanies} fictional sample companies · React + TypeScript + Fuse.js + PapaParse`
              : '600 fictional sample companies · React + TypeScript + Fuse.js + PapaParse'}
          </p>
        </div>
      </footer>

      <CompanyDetailDrawer
        company={selectedCompany}
        onClose={() => setSelectedCompany(null)}
        onSearchSimilar={(name) => search.setQuery(name)}
      />
    </div>
  );
}

export default App;
