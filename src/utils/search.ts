import Fuse from 'fuse.js';
import type {
  Company,
  MatchField,
  MatchType,
  SearchExecutionResult,
  SearchOptions,
  SearchResultItem,
  SortOption,
} from '../types/company.ts';

export const MAX_QUERY_LENGTH = 140;

const GENERIC_TOKENS = new Set([
  'private',
  'limited',
  'pvt',
  'ltd',
  'india',
  'company',
  'co',
  'llp',
  'and',
  'the',
  'of',
]);

interface IndexedCompany {
  company: Company;
  cinUpper: string;
  cinCompact: string;
  nameNorm: string;
  nameCanonical: string;
  nameTokens: string[];
  nameDistinctiveTokens: string[];
  nameBrandText: string;
  oldNameNorm: string;
  oldNameCanonical: string;
  oldNameTokens: string[];
  oldNameDistinctiveTokens: string[];
  oldNameBrandText: string;
}

export interface CompanySearchEngine {
  readonly companies: Company[];
  search: (query: string, options?: SearchOptions) => SearchExecutionResult;
  findByCin: (cin: string) => Company | undefined;
}

/**
 * Collapses whitespace, strips common punctuation, and lowercases.
 * Preserves letters, digits, and single spaces.
 */
export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[().,/\\'"&:;!?[\]{}_\-]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Expands common Indian corporate suffixes so "Pvt Ltd" matches "Private Limited".
 * Never mutates the original displayed company names.
 */
export function canonicalizeCompanyName(value: string): string {
  const norm = normalizeText(value);
  if (!norm) return '';
  return norm
    .split(' ')
    .map((token) => {
      if (token === 'pvt') return 'private';
      if (token === 'ltd') return 'limited';
      return token;
    })
    .join(' ');
}

export function normalizeCin(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Computes Levenshtein edit distance (used as a lightweight false-positive guard
 * and typo verifier so meaningless queries never leak irrelevant matches).
 */
function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j += 1) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    const chA = a[i - 1];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = chA === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j += 1) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

function isTokenApproxMatch(queryToken: string, candidateToken: string): boolean {
  if (queryToken === candidateToken) return true;
  if (candidateToken.startsWith(queryToken) && queryToken.length >= 2) return true;
  if (queryToken.startsWith(candidateToken) && candidateToken.length >= 3) return true;

  const maxLen = Math.max(queryToken.length, candidateToken.length);
  if (queryToken.length < 3 || maxLen < 3) return false;

  const allowedEdits =
    maxLen <= 4 ? 1 : maxLen <= 7 ? 2 : maxLen <= 11 ? 3 : 4;

  if (Math.abs(queryToken.length - candidateToken.length) > allowedEdits) {
    return false;
  }

  return levenshtein(queryToken, candidateToken) <= allowedEdits;
}

function allTokensMatch(queryTokens: string[], targetTokens: string[]): boolean {
  if (queryTokens.length === 0 || targetTokens.length === 0) return false;
  return queryTokens.every((qt) =>
    targetTokens.some((tt) => tt === qt || (qt.length >= 2 && tt.startsWith(qt)))
  );
}

function tokenCoverageScore(queryTokens: string[], candidateTokens: string[]): number {
  if (queryTokens.length === 0 || candidateTokens.length === 0) return 0;
  let matched = 0;
  for (const qt of queryTokens) {
    if (candidateTokens.some((ct) => isTokenApproxMatch(qt, ct))) {
      matched += 1;
    }
  }
  return matched / queryTokens.length;
}

function looksLikeCinQuery(rawNorm: string, cinCompact: string): boolean {
  if (cinCompact.length < 3 || rawNorm.includes(' ')) return false;
  const hasDigit = /\d/.test(cinCompact);
  if (hasDigit) return true;
  // Standard Indian CIN prefixes like PTC, PLC, U, MH, DL, KA etc.
  return /^(u|l)\d/.test(cinCompact.toLowerCase());
}

function getTier(matchType: MatchType): number {
  switch (matchType) {
    case 'exact_cin':
      return 0;
    case 'exact_name':
      return 1;
    case 'exact_old_name':
      return 2;
    case 'partial_cin':
      return 3;
    case 'partial_name':
      return 4;
    case 'partial_old_name':
      return 5;
    case 'fuzzy_name':
      return 6;
    case 'fuzzy_old_name':
      return 7;
    case 'fuzzy_cin':
      return 8;
    case 'browse':
    default:
      return 9;
  }
}

function sortResults(items: SearchResultItem[], sortBy: SortOption): SearchResultItem[] {
  const copy = [...items];
  switch (sortBy) {
    case 'name_asc':
      return copy.sort(
        (a, b) =>
          a.company.name.localeCompare(b.company.name) ||
          a.company.company_number.localeCompare(b.company.company_number)
      );
    case 'name_desc':
      return copy.sort(
        (a, b) =>
          b.company.name.localeCompare(a.company.name) ||
          a.company.company_number.localeCompare(b.company.company_number)
      );
    case 'incorporated_desc':
      return copy.sort(
        (a, b) =>
          b.company.incorporated.localeCompare(a.company.incorporated) ||
          a.company.name.localeCompare(b.company.name)
      );
    case 'incorporated_asc':
      return copy.sort(
        (a, b) =>
          a.company.incorporated.localeCompare(b.company.incorporated) ||
          a.company.name.localeCompare(b.company.name)
      );
    case 'capital_desc':
      return copy.sort(
        (a, b) =>
          b.company.paid_up_capital_inr - a.company.paid_up_capital_inr ||
          a.company.name.localeCompare(b.company.name)
      );
    case 'capital_asc':
      return copy.sort(
        (a, b) =>
          a.company.paid_up_capital_inr - b.company.paid_up_capital_inr ||
          a.company.name.localeCompare(b.company.name)
      );
    case 'relevance':
    default:
      return copy.sort((a, b) => {
        const tierDiff = getTier(a.matchType) - getTier(b.matchType);
        if (tierDiff !== 0) return tierDiff;
        const scoreDiff = a.score - b.score;
        if (Math.abs(scoreDiff) > 0.001) return scoreDiff;
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.company_number.localeCompare(b.company.company_number)
        );
      });
  }
}

function passesFilters(company: Company, state?: string, status?: string): boolean {
  if (state && state !== 'ALL' && company.state !== state) {
    return false;
  }
  if (status && status !== 'ALL' && company.status !== status) {
    return false;
  }
  return true;
}

export function createCompanySearchEngine(companies: Company[]): CompanySearchEngine {
  const indexed: IndexedCompany[] = companies.map((company) => {
    const cinUpper = company.company_number.toUpperCase();
    const cinCompact = normalizeCin(company.company_number);
    const nameNorm = normalizeText(company.name);
    const nameCanonical = canonicalizeCompanyName(company.name);
    const nameTokens = nameCanonical ? nameCanonical.split(' ') : [];
    const nameDistinctiveTokens = nameTokens.filter((t) => !GENERIC_TOKENS.has(t));
    const nameBrandText = nameDistinctiveTokens.join(' ');

    const oldNameNorm = normalizeText(company.old_name);
    const oldNameCanonical = canonicalizeCompanyName(company.old_name);
    const oldNameTokens = oldNameCanonical ? oldNameCanonical.split(' ') : [];
    const oldNameDistinctiveTokens = oldNameTokens.filter((t) => !GENERIC_TOKENS.has(t));
    const oldNameBrandText = oldNameDistinctiveTokens.join(' ');

    return {
      company,
      cinUpper,
      cinCompact,
      nameNorm,
      nameCanonical,
      nameTokens,
      nameDistinctiveTokens,
      nameBrandText,
      oldNameNorm,
      oldNameCanonical,
      oldNameTokens,
      oldNameDistinctiveTokens,
      oldNameBrandText,
    };
  });

  const byCin = new Map<string, Company>();
  for (const item of indexed) {
    byCin.set(item.cinCompact, item.company);
  }

  // Fuse.js fuzzy index configured over normalized CIN, canonical name, and old name.
  // Weights reflect real-world priority: CIN > current registered name > previous name.
  const fuse = new Fuse<IndexedCompany>(indexed, {
    includeScore: true,
    includeMatches: true,
    shouldSort: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: 0.34,
    distance: 100,
    keys: [
      { name: 'cinCompact', weight: 0.45 },
      { name: 'nameCanonical', weight: 0.35 },
      { name: 'oldNameCanonical', weight: 0.2 },
    ],
  });

  // Separate single-key Fuse indexes for current brand text and previous brand text.
  // Engineering note: In Fuse.js, combining keys with weights inflates the score
  // when only a lower-weighted key (like old_name) matches, causing valid typos
  // such as "Everlyne Fods" to score ~0.55 and be dropped. Separate indexes give
  // accurate raw fuzzy scores, while our tier ranker explicitly prioritizes
  // current registered names above previous names.
  const nameBrandFuse = new Fuse<IndexedCompany>(indexed, {
    includeScore: true,
    shouldSort: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: 0.34,
    distance: 100,
    keys: ['nameBrandText'],
  });

  const oldNameIndexed = indexed.filter((entry) => entry.oldNameBrandText.length > 0);
  const oldNameBrandFuse = new Fuse<IndexedCompany>(oldNameIndexed, {
    includeScore: true,
    shouldSort: true,
    ignoreLocation: true,
    minMatchCharLength: 2,
    threshold: 0.34,
    distance: 100,
    keys: ['oldNameBrandText'],
  });

  function search(rawQuery: string, options: SearchOptions = {}): SearchExecutionResult {
    const { state = 'ALL', status = 'ALL', sortBy = 'relevance' } = options;

    const trimmed = rawQuery.trim();
    const wasTruncated = trimmed.length > MAX_QUERY_LENGTH;
    const effectiveQuery = (wasTruncated ? trimmed.slice(0, MAX_QUERY_LENGTH) : trimmed)
      .replace(/\s+/g, ' ')
      .trim();

    if (!effectiveQuery) {
      const browsed = companies
        .filter((c) => passesFilters(c, state, status))
        .map<SearchResultItem>((company) => ({
          company,
          score: 0,
          matchType: 'browse',
          matchField: 'none',
        }));

      const sorted = sortResults(
        browsed,
        sortBy === 'relevance' ? 'name_asc' : sortBy
      );

      return {
        items: sorted,
        normalizedQuery: '',
        effectiveQuery: '',
        wasTruncated,
        isEmptyQuery: true,
        isMeaninglessQuery: false,
        totalMatching: sorted.length,
      };
    }

    const qNorm = normalizeText(effectiveQuery);
    const qCanonical = canonicalizeCompanyName(effectiveQuery);
    const qCinCompact = normalizeCin(effectiveQuery);

    // Query had only punctuation / symbols
    if (!qNorm && !qCinCompact) {
      return {
        items: [],
        normalizedQuery: '',
        effectiveQuery,
        wasTruncated,
        isEmptyQuery: false,
        isMeaninglessQuery: true,
        totalMatching: 0,
      };
    }

    const qTokens = qCanonical ? qCanonical.split(' ') : [];
    const qDistinctiveTokens = qTokens.filter((t) => !GENERIC_TOKENS.has(t));
    const cinLike = looksLikeCinQuery(qNorm, qCinCompact);

    const bestByCin = new Map<string, SearchResultItem>();

    const upsert = (
      company: Company,
      matchType: MatchType,
      matchField: MatchField,
      score: number
    ) => {
      if (!passesFilters(company, state, status)) return;
      const key = company.company_number.toUpperCase();
      const existing = bestByCin.get(key);
      if (!existing) {
        bestByCin.set(key, { company, matchType, matchField, score });
        return;
      }
      const newTier = getTier(matchType);
      const oldTier = getTier(existing.matchType);
      if (newTier < oldTier || (newTier === oldTier && score < existing.score)) {
        bestByCin.set(key, { company, matchType, matchField, score });
      }
    };

    // Stage 1: Deterministic exact, prefix, and token-conjunction signals
    for (const entry of indexed) {
      const { company } = entry;

      if (qCinCompact && entry.cinCompact === qCinCompact) {
        upsert(company, 'exact_cin', 'cin', 0);
        continue;
      }

      if (
        qCanonical &&
        (entry.nameCanonical === qCanonical || entry.nameNorm === qNorm)
      ) {
        upsert(company, 'exact_name', 'name', 0.01);
        continue;
      }

      if (
        entry.oldNameCanonical &&
        qCanonical &&
        (entry.oldNameCanonical === qCanonical || entry.oldNameNorm === qNorm)
      ) {
        upsert(company, 'exact_old_name', 'old_name', 0.02);
        continue;
      }

      if (cinLike && entry.cinCompact.includes(qCinCompact)) {
        const isPrefix = entry.cinCompact.startsWith(qCinCompact);
        const lengthRatio = 1 - qCinCompact.length / entry.cinCompact.length;
        const score = isPrefix ? 0.03 + lengthRatio * 0.08 : 0.12 + lengthRatio * 0.15;
        upsert(company, 'partial_cin', 'cin', score);
        continue;
      }

      if (qCanonical && qCanonical.length >= 2) {
        if (entry.nameCanonical.startsWith(qCanonical)) {
          const lengthRatio = 1 - qCanonical.length / entry.nameCanonical.length;
          upsert(company, 'partial_name', 'name', 0.05 + lengthRatio * 0.12);
          continue;
        }
        if (allTokensMatch(qTokens, entry.nameTokens)) {
          const ratio = qTokens.length / Math.max(1, entry.nameTokens.length);
          upsert(company, 'partial_name', 'name', 0.12 + (1 - ratio) * 0.12);
          continue;
        }
        if (entry.oldNameCanonical) {
          if (entry.oldNameCanonical.startsWith(qCanonical)) {
            const lengthRatio = 1 - qCanonical.length / entry.oldNameCanonical.length;
            upsert(
              company,
              'partial_old_name',
              'old_name',
              0.08 + lengthRatio * 0.12
            );
            continue;
          }
          if (allTokensMatch(qTokens, entry.oldNameTokens)) {
            const ratio = qTokens.length / Math.max(1, entry.oldNameTokens.length);
            upsert(
              company,
              'partial_old_name',
              'old_name',
              0.15 + (1 - ratio) * 0.12
            );
            continue;
          }
        }
      }
    }

    // Stage 2: Fuzzy retrieval via Fuse.js (for queries >= 2 chars)
    if (qCanonical.length >= 2 || qCinCompact.length >= 3) {
      // Primary index (full normalized fields)
      const primaryHits = fuse.search(cinLike ? qCinCompact : qCanonical);
      for (const hit of primaryHits) {
        const entry = hit.item;
        const fuseScore = hit.score ?? 1;
        const matchedKeys = (hit.matches ?? []).map((m) => m.key);

        if (cinLike) {
          // Guard against random alphanumeric garbage matching arbitrary CINs
          if (fuseScore <= 0.28 && matchedKeys.includes('cinCompact')) {
            const shared = qCinCompact
              .split('')
              .filter((ch) => entry.cinCompact.includes(ch)).length;
            if (shared / qCinCompact.length >= 0.75) {
              upsert(entry.company, 'fuzzy_cin', 'cin', 0.3 + fuseScore * 0.4);
            }
          }
          continue;
        }

        // Guard against false positives on meaningless queries
        const nameCoverage = tokenCoverageScore(qTokens, entry.nameTokens);
        const oldCoverage = entry.oldNameTokens.length
          ? tokenCoverageScore(qTokens, entry.oldNameTokens)
          : 0;
        const distinctiveCoverageName = qDistinctiveTokens.length
          ? tokenCoverageScore(qDistinctiveTokens, entry.nameDistinctiveTokens)
          : nameCoverage;
        const distinctiveCoverageOld =
          qDistinctiveTokens.length && entry.oldNameDistinctiveTokens.length
            ? tokenCoverageScore(qDistinctiveTokens, entry.oldNameDistinctiveTokens)
            : oldCoverage;

        const requireStrongCoverage = qDistinctiveTokens.length > 0 ? 0.5 : 0.6;

        if (
          matchedKeys.includes('nameCanonical') &&
          distinctiveCoverageName >= requireStrongCoverage &&
          nameCoverage >= 0.5 &&
          fuseScore <= 0.34
        ) {
          upsert(entry.company, 'fuzzy_name', 'name', 0.28 + fuseScore * 0.45);
        } else if (
          entry.oldNameCanonical &&
          matchedKeys.includes('oldNameCanonical') &&
          distinctiveCoverageOld >= requireStrongCoverage &&
          oldCoverage >= 0.5 &&
          fuseScore <= 0.34
        ) {
          upsert(entry.company, 'fuzzy_old_name', 'old_name', 0.32 + fuseScore * 0.45);
        }
      }

      // Secondary single-key brand indexes (handles misspelled single & multi-word
      // queries cleanly for both current names and previous names)
      if (!cinLike && qDistinctiveTokens.length > 0) {
        const brandQuery = qDistinctiveTokens.join(' ');

        const nameBrandHits = nameBrandFuse.search(brandQuery);
        for (const hit of nameBrandHits) {
          const entry = hit.item;
          const fuseScore = hit.score ?? 1;
          if (fuseScore > 0.34) continue;

          const nameDistCov = tokenCoverageScore(
            qDistinctiveTokens,
            entry.nameDistinctiveTokens
          );
          if (nameDistCov >= 0.75) {
            upsert(
              entry.company,
              'fuzzy_name',
              'name',
              0.2 + (1 - nameDistCov) * 0.25 + fuseScore * 0.35
            );
          }
        }

        const oldBrandHits = oldNameBrandFuse.search(brandQuery);
        for (const hit of oldBrandHits) {
          const entry = hit.item;
          const fuseScore = hit.score ?? 1;
          if (fuseScore > 0.34) continue;

          const oldDistCov = tokenCoverageScore(
            qDistinctiveTokens,
            entry.oldNameDistinctiveTokens
          );
          if (oldDistCov >= 0.75) {
            upsert(
              entry.company,
              'fuzzy_old_name',
              'old_name',
              0.24 + (1 - oldDistCov) * 0.25 + fuseScore * 0.35
            );
          }
        }
      }
    }

    const sorted = sortResults(Array.from(bestByCin.values()), sortBy);

    // Extra sanity pass: detect completely meaningless queries (no hits & long consonant soup or gibberish)
    const isMeaninglessQuery = sorted.length === 0 && qNorm.length >= 2;

    return {
      items: sorted,
      normalizedQuery: qNorm,
      effectiveQuery,
      wasTruncated,
      isEmptyQuery: false,
      isMeaninglessQuery,
      totalMatching: sorted.length,
    };
  }

  return {
    companies,
    search,
    findByCin: (cin: string) => byCin.get(normalizeCin(cin)),
  };
}
