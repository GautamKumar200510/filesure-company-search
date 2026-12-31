import type {
  CompaniesApiResponse,
  Company,
  DataSourceMode,
  DatasetMetadata,
  SortOption,
} from '../types/company.ts';
import { computeDatasetMetadata, parseCompaniesCsv } from './csvParser.ts';

export interface LoadedDataset {
  companies: Company[];
  metadata: DatasetMetadata;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

function buildApiUrl(path: string, params?: Record<string, string | number | undefined>): string {
  const base = API_BASE || '';
  const url = `${base}${path}`;
  if (!params) return url;
  const searchParams = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      searchParams.set(k, String(v));
    }
  }
  const qs = searchParams.toString();
  return qs ? `${url}?${qs}` : url;
}

export async function loadCompaniesFromCsv(signal?: AbortSignal): Promise<LoadedDataset> {
  const response = await fetch('/companies.csv', {
    signal,
    cache: 'no-cache',
  });

  if (!response.ok) {
    throw new Error(
      `Failed to load companies.csv (HTTP ${response.status} ${response.statusText}).`
    );
  }

  const csvText = await response.text();
  // Detect SPA fallback returning index.html instead of CSV
  if (csvText.trimStart().startsWith('<!doctype html') || csvText.trimStart().startsWith('<html')) {
    throw new Error(
      'Expected companies.csv data, but received an HTML page. Verify public/companies.csv is deployed.'
    );
  }

  const companies = parseCompaniesCsv(csvText);
  const metadata = computeDatasetMetadata(companies);

  return { companies, metadata };
}

/**
 * Checks whether the optional Express REST API is reachable.
 * Returns metadata when available, or null when running in standalone static mode.
 */
export async function probeBackendApi(
  signal?: AbortSignal
): Promise<DatasetMetadata | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1500);
    if (signal) {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }

    const res = await fetch(buildApiUrl('/api/meta'), {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    clearTimeout(timeout);

    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) return null;

    const data = (await res.json()) as DatasetMetadata;
    if (typeof data.totalCompanies !== 'number' || data.totalCompanies === 0) {
      return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function fetchCompaniesFromApi(params: {
  q: string;
  state: string;
  status: string;
  sortBy: SortOption;
  page: number;
  pageSize: number;
  signal?: AbortSignal;
}): Promise<CompaniesApiResponse> {
  const url = buildApiUrl('/api/companies', {
    q: params.q,
    state: params.state,
    status: params.status,
    sortBy: params.sortBy,
    page: params.page,
    pageSize: params.pageSize,
  });

  const res = await fetch(url, {
    signal: params.signal,
    headers: { Accept: 'application/json' },
  });

  if (!res.ok) {
    throw new Error(`API request failed (HTTP ${res.status})`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('API returned non-JSON response');
  }

  const data = (await res.json()) as Omit<CompaniesApiResponse, 'source'>;
  return { ...data, source: 'api' };
}

export function getPreferredMode(): DataSourceMode | 'auto' {
  const envMode = (import.meta.env.VITE_DATA_SOURCE ?? 'auto').toLowerCase();
  if (envMode === 'api' || envMode === 'local') return envMode;
  return 'auto';
}
