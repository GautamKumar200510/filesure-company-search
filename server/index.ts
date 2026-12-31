import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { computeDatasetMetadata, parseCompaniesCsv } from '../src/data/csvParser.ts';
import { createCompanySearchEngine } from '../src/utils/search.ts';
import type { SortOption } from '../src/types/company.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3001);
const CSV_PATH = path.resolve(__dirname, '../public/companies.csv');
const ALLOWED_SORTS = new Set<SortOption>([
  'relevance',
  'name_asc',
  'name_desc',
  'incorporated_desc',
  'incorporated_asc',
  'capital_desc',
  'capital_asc',
]);

// Load and index companies.csv once at startup
let csvContent: string;
try {
  csvContent = fs.readFileSync(CSV_PATH, 'utf8');
} catch (err) {
  console.error(`Failed to read dataset at ${CSV_PATH}:`, err);
  process.exit(1);
}

const companies = parseCompaniesCsv(csvContent);
const metadata = computeDatasetMetadata(companies);
const searchEngine = createCompanySearchEngine(companies);
const startedAt = Date.now();

const app = express();
app.use(cors());
app.use(express.json());

// Basic health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'filesure-company-search-api',
    totalCompanies: companies.length,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    datasetPath: 'public/companies.csv',
  });
});

// Dynamic filter metadata and dataset statistics
app.get('/api/meta', (_req, res) => {
  res.json(metadata);
});

// Intelligent fuzzy search, filtering, sorting, and pagination
app.get('/api/companies', (req, res) => {
  const rawQuery = typeof req.query.q === 'string' ? req.query.q : '';
  const state = typeof req.query.state === 'string' ? req.query.state.trim() : 'ALL';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'ALL';

  const rawSort = typeof req.query.sortBy === 'string' ? req.query.sortBy : 'relevance';
  const sortBy: SortOption = ALLOWED_SORTS.has(rawSort as SortOption)
    ? (rawSort as SortOption)
    : 'relevance';

  const parsedPage = Number.parseInt(
    typeof req.query.page === 'string' ? req.query.page : '1',
    10
  );
  const parsedPageSize = Number.parseInt(
    typeof req.query.pageSize === 'string' ? req.query.pageSize : '20',
    10
  );

  const pageSize = Number.isFinite(parsedPageSize)
    ? Math.min(Math.max(parsedPageSize, 1), 100)
    : 20;

  const result = searchEngine.search(rawQuery, {
    state: state || 'ALL',
    status: status || 'ALL',
    sortBy,
  });

  const totalPages = Math.max(1, Math.ceil(result.totalMatching / pageSize));
  const page = Number.isFinite(parsedPage)
    ? Math.min(Math.max(parsedPage, 1), totalPages)
    : 1;

  const start = (page - 1) * pageSize;
  const items = result.items.slice(start, start + pageSize);

  res.json({
    items,
    total: result.totalMatching,
    totalInDataset: companies.length,
    page,
    pageSize,
    totalPages,
    normalizedQuery: result.normalizedQuery,
    wasTruncated: result.wasTruncated,
    isEmptyQuery: result.isEmptyQuery,
    isMeaninglessQuery: result.isMeaninglessQuery,
  });
});

// Exact CIN lookup endpoint
app.get('/api/companies/:cin', (req, res) => {
  const cin = req.params.cin ?? '';
  const match = searchEngine.findByCin(cin);
  if (!match) {
    res.status(404).json({
      error: 'Company not found',
      cin,
    });
    return;
  }
  res.json(match);
});

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Serve built frontend only in production when dist/index.html exists.
// During development (npm run dev:full), Vite on port 5173 serves the frontend.
const isProduction = process.env.NODE_ENV === 'production';
const distDir = path.resolve(__dirname, '../dist');
const indexHtmlPath = path.join(distDir, 'index.html');

if (isProduction && fs.existsSync(indexHtmlPath)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    // Use relative filename with { root: distDir } so dot-prefixed parent
    // directories (e.g. ".gemini") are not rejected by Express/send's dotfile check.
    res.sendFile('index.html', { root: distDir });
  });
} else {
  app.use((_req, res) => {
    res.status(404).json({
      error: 'Route not found',
      message: isProduction
        ? 'Frontend build not found (dist/index.html missing).'
        : 'In development mode, open the Vite frontend on http://localhost:5173.',
    });
  });
}

app.listen(PORT, () => {
  console.log(
    `[FileSure API] Loaded ${companies.length} companies from public/companies.csv`
  );
  console.log(`[FileSure API] Listening on http://localhost:${PORT}`);
});
