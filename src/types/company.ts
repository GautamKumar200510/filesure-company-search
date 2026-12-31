export type CompanyStatus =
  | 'Active'
  | 'Strike Off'
  | 'Amalgamated'
  | 'Under Liquidation'
  | (string & {});

export interface Company {
  company_number: string;
  name: string;
  old_name: string;
  state: string;
  incorporated: string;
  status: CompanyStatus;
  paid_up_capital_inr: number;
}

export type MatchType =
  | 'browse'
  | 'exact_cin'
  | 'partial_cin'
  | 'exact_name'
  | 'partial_name'
  | 'exact_old_name'
  | 'partial_old_name'
  | 'fuzzy_cin'
  | 'fuzzy_name'
  | 'fuzzy_old_name';

export type MatchField = 'none' | 'cin' | 'name' | 'old_name';

export interface SearchResultItem {
  company: Company;
  score: number;
  matchType: MatchType;
  matchField: MatchField;
}

export type SortOption =
  | 'relevance'
  | 'name_asc'
  | 'name_desc'
  | 'incorporated_desc'
  | 'incorporated_asc'
  | 'capital_desc'
  | 'capital_asc';

export interface SearchOptions {
  state?: string;
  status?: string;
  sortBy?: SortOption;
}

export interface SearchExecutionResult {
  items: SearchResultItem[];
  normalizedQuery: string;
  effectiveQuery: string;
  wasTruncated: boolean;
  isEmptyQuery: boolean;
  isMeaninglessQuery: boolean;
  totalMatching: number;
}

export interface DatasetMetadata {
  totalCompanies: number;
  states: string[];
  statuses: string[];
  statusCounts: Record<string, number>;
  stateCounts: Record<string, number>;
  withOldNameCount: number;
  duplicateNameGroups: number;
  duplicateNames: string[];
  totalPaidUpCapitalInr: number;
  minIncorporated: string;
  maxIncorporated: string;
}

export interface CompaniesApiResponse {
  items: SearchResultItem[];
  total: number;
  totalInDataset: number;
  page: number;
  pageSize: number;
  totalPages: number;
  normalizedQuery: string;
  wasTruncated: boolean;
  isEmptyQuery: boolean;
  isMeaninglessQuery: boolean;
  meta?: DatasetMetadata;
  source: 'api' | 'local';
}

export type DataSourceMode = 'api' | 'local';
