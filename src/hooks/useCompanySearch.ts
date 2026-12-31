import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchCompaniesFromApi,
  getPreferredMode,
  loadCompaniesFromCsv,
  probeBackendApi,
} from '../data/companyData.ts';
import { createCompanySearchEngine } from '../utils/search.ts';
import type {
  Company,
  DataSourceMode,
  DatasetMetadata,
  SearchResultItem,
  SortOption,
} from '../types/company.ts';

export const PAGE_SIZE = 20;

export interface UseCompanySearchReturn {
  // Raw state
  query: string;
  debouncedQuery: string;
  selectedState: string;
  selectedStatus: string;
  sortBy: SortOption;
  page: number;
  pageSize: number;

  // Results & metadata
  items: SearchResultItem[];
  totalMatching: number;
  totalPages: number;
  metadata: DatasetMetadata | null;
  dataSource: DataSourceMode;

  // Search flags
  wasTruncated: boolean;
  isEmptyQuery: boolean;
  isMeaninglessQuery: boolean;
  isLoading: boolean;
  isSearching: boolean;
  error: string | null;

  // Derived helpers
  hasActiveFilters: boolean;
  activeFilterCount: number;
  duplicateNameSet: Set<string>;

  // Actions
  setQuery: (value: string) => void;
  setSelectedState: (value: string) => void;
  setSelectedStatus: (value: string) => void;
  setSortBy: (value: SortOption) => void;
  setPage: (value: number) => void;
  clearSearch: () => void;
  clearFilters: () => void;
  clearAll: () => void;
  retry: () => void;
}

export function useCompanySearch(): UseCompanySearchReturn {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [metadata, setMetadata] = useState<DatasetMetadata | null>(null);
  const [dataSource, setDataSource] = useState<DataSourceMode>('local');

  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const [query, setQueryState] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedState, setSelectedStateValue] = useState('ALL');
  const [selectedStatus, setSelectedStatusValue] = useState('ALL');
  const [sortBy, setSortByValue] = useState<SortOption>('relevance');
  const [page, setPage] = useState(1);

  const [apiItems, setApiItems] = useState<SearchResultItem[]>([]);
  const [apiTotal, setApiTotal] = useState(0);
  const [apiFlags, setApiFlags] = useState({
    wasTruncated: false,
    isEmptyQuery: true,
    isMeaninglessQuery: false,
  });

  const abortRef = useRef<AbortController | null>(null);

  // Debounce typing to keep keystrokes silky smooth on slower devices / API mode
  useEffect(() => {
    const delay = query.trim() === '' ? 0 : 140;
    const handle = window.setTimeout(() => {
      setDebouncedQuery(query);
    }, delay);
    return () => window.clearTimeout(handle);
  }, [query]);

  // Initial dataset / backend bootstrap
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function initialize() {
      setIsLoading(true);
      setError(null);
      const preferred = getPreferredMode();

      if (preferred !== 'local') {
        const apiMeta = await probeBackendApi(controller.signal);
        if (cancelled) return;
        if (apiMeta) {
          setDataSource('api');
          setMetadata(apiMeta);
          // Also keep CSV optional? No, API mode serves everything over HTTP!
          setIsLoading(false);
          return;
        }
        if (preferred === 'api') {
          setError(
            'Could not connect to the backend API (/api/meta). Start the server with "npm run dev:server" or set VITE_DATA_SOURCE=local.'
          );
          setIsLoading(false);
          return;
        }
      }

      try {
        const loaded = await loadCompaniesFromCsv(controller.signal);
        if (cancelled) return;
        setCompanies(loaded.companies);
        setMetadata(loaded.metadata);
        setDataSource('local');
        setError(null);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load the company dataset.';
        setError(message);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void initialize();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [reloadToken]);

  // Build Fuse.js engine once for local mode
  const searchEngine = useMemo(() => {
    if (companies.length === 0) return null;
    return createCompanySearchEngine(companies);
  }, [companies]);

  // Track which company names appear multiple times across the full dataset
  const duplicateNameSet = useMemo(() => {
    return new Set(metadata?.duplicateNames ?? []);
  }, [metadata]);

  // Local mode instant search computation
  const localResult = useMemo(() => {
    if (dataSource !== 'local' || !searchEngine) return null;
    return searchEngine.search(debouncedQuery, {
      state: selectedState,
      status: selectedStatus,
      sortBy,
    });
  }, [dataSource, searchEngine, debouncedQuery, selectedState, selectedStatus, sortBy]);

  // API mode server-side search request
  useEffect(() => {
    if (dataSource !== 'api' || isLoading || error) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    let cancelled = false;
    setIsSearching(true);

    fetchCompaniesFromApi({
      q: debouncedQuery,
      state: selectedState,
      status: selectedStatus,
      sortBy,
      page,
      pageSize: PAGE_SIZE,
      signal: controller.signal,
    })
      .then((res) => {
        if (cancelled) return;
        setApiItems(res.items);
        setApiTotal(res.total);
        setApiFlags({
          wasTruncated: res.wasTruncated,
          isEmptyQuery: res.isEmptyQuery,
          isMeaninglessQuery: res.isMeaninglessQuery,
        });
        if (res.meta) setMetadata(res.meta);
      })
      .catch(async (err) => {
        if (cancelled) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        // Seamless graceful fallback to local CSV if API drops mid-session
        if (getPreferredMode() === 'auto') {
          try {
            const loaded = await loadCompaniesFromCsv();
            if (cancelled) return;
            setCompanies(loaded.companies);
            setMetadata(loaded.metadata);
            setDataSource('local');
            return;
          } catch {
            // Fall through to showing the error
          }
        }
        setError(
          err instanceof Error ? err.message : 'Search request failed.'
        );
      })
      .finally(() => {
        if (!cancelled) setIsSearching(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [
    dataSource,
    isLoading,
    error,
    debouncedQuery,
    selectedState,
    selectedStatus,
    sortBy,
    page,
  ]);

  const setQuery = useCallback((value: string) => {
    setQueryState(value);
    setPage(1);
  }, []);

  const setSelectedState = useCallback((value: string) => {
    setSelectedStateValue(value);
    setPage(1);
  }, []);

  const setSelectedStatus = useCallback((value: string) => {
    setSelectedStatusValue(value);
    setPage(1);
  }, []);

  const setSortBy = useCallback((value: SortOption) => {
    setSortByValue(value);
    setPage(1);
  }, []);

  const clearSearch = useCallback(() => {
    setQueryState('');
    setDebouncedQuery('');
    setPage(1);
  }, []);

  const clearFilters = useCallback(() => {
    setSelectedStateValue('ALL');
    setSelectedStatusValue('ALL');
    setSortByValue('relevance');
    setPage(1);
  }, []);

  const clearAll = useCallback(() => {
    setQueryState('');
    setDebouncedQuery('');
    setSelectedStateValue('ALL');
    setSelectedStatusValue('ALL');
    setSortByValue('relevance');
    setPage(1);
  }, []);

  const retry = useCallback(() => {
    setReloadToken((t) => t + 1);
  }, []);

  const totalMatching =
    dataSource === 'api' ? apiTotal : (localResult?.totalMatching ?? 0);
  const totalPages = Math.max(1, Math.ceil(totalMatching / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const items = useMemo(() => {
    if (dataSource === 'api') return apiItems;
    if (!localResult) return [];
    const start = (safePage - 1) * PAGE_SIZE;
    return localResult.items.slice(start, start + PAGE_SIZE);
  }, [dataSource, apiItems, localResult, safePage]);

  const activeFilterCount =
    (selectedState !== 'ALL' ? 1 : 0) + (selectedStatus !== 'ALL' ? 1 : 0);

  return {
    query,
    debouncedQuery,
    selectedState,
    selectedStatus,
    sortBy,
    page: safePage,
    pageSize: PAGE_SIZE,

    items,
    totalMatching,
    totalPages,
    metadata,
    dataSource,

    wasTruncated:
      dataSource === 'api'
        ? apiFlags.wasTruncated
        : (localResult?.wasTruncated ?? false),
    isEmptyQuery:
      dataSource === 'api'
        ? apiFlags.isEmptyQuery
        : (localResult?.isEmptyQuery ?? true),
    isMeaninglessQuery:
      dataSource === 'api'
        ? apiFlags.isMeaninglessQuery
        : (localResult?.isMeaninglessQuery ?? false),
    isLoading,
    isSearching,
    error,

    hasActiveFilters: activeFilterCount > 0,
    activeFilterCount,
    duplicateNameSet,

    setQuery,
    setSelectedState,
    setSelectedStatus,
    setSortBy,
    setPage,
    clearSearch,
    clearFilters,
    clearAll,
    retry,
  };
}
