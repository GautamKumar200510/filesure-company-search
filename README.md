# FileSure — Intelligent Company Search

An independent, production-style company registry search application built for the FileSure Careers take-home assignment. It enables Chartered Accountants, lawyers, business owners, finance professionals, and researchers to find Indian companies reliably even when they enter an incomplete name, a previous legal name, a partial CIN, or a misspelled query.

> **Disclaimer:** This is an independent project inspired by the FileSure assignment. It does not use FileSure's official logo, is not affiliated with FileSure or the Ministry of Corporate Affairs (MCA), and uses only the provided fictional dataset of 600 companies (`public/companies.csv`).

---

## 1. Problem Statement

Users rarely type an Indian company's registered legal name verbatim. Official names contain punctuation (`(India)`), inconsistent abbreviations (`Pvt Ltd` vs `Private Limited`), frequent duplicates across states, and legacy names from prior rebrandings. Naive `includes()` search fails on typos, abbreviations, punctuation, and historical names, while untuned fuzzy search returns noisy false positives for meaningless queries.

---

## 2. Main Features

- **Hybrid Intelligent Search Engine** combining deterministic exact/prefix/token matching with carefully tuned **Fuse.js** fuzzy search.
- **Full Dataset Support:** Loads all **600 original records** from `public/companies.csv` without modifying registered names or CIN numbers.
- **Previous Name (`old_name`) Discovery:** Searches historical company names and treats `Pvt` ↔ `Private` and `Ltd` ↔ `Limited` equivalently.
- **CIN Lookup & Disambiguation:** Prioritizes exact and partial CIN matches, offers one-click CIN copying, and flags shared company names so similarly named entities can be distinguished immediately by CIN, state, incorporation date, and status.
- **CIN Structure Decoder:** Clicking any company opens a detail drawer showing full INR paid-up capital, incorporation age, previous name history, and parsed CIN components (listing status, industry code, state code, year, entity class, registration sequence).
- **Dynamic Combined Filters & Sorting:** State dropdown, Company Status dropdown (populated dynamically from CSV with record counts), sort selector, removable active filter chips, and one-click Clear All Filters.
- **Responsive Enterprise UI:** Structured data table on desktop (`lg+`) and clean card grid on tablets and mobile devices with zero horizontal overflow.
- **All Required Empty & Error States:** Loading skeleton, browse/empty query state, no matching company (with 5 suggestions), no matching filters, and CSV load failure with retry.
- **Dual-Mode Full-Stack Architecture:**
  - **Standalone Frontend (default on Vercel):** Fetches `public/companies.csv`, parses with **PapaParse**, and searches in-browser with **Fuse.js** — zero backend or paid services required.
  - **Optional Express REST API (`server/index.ts`):** Exposes `/api/health`, `/api/meta`, `/api/companies`, and `/api/companies/:cin` using the exact same CSV parser and shared search engine module. The frontend automatically detects the API when running locally and gracefully falls back to local CSV mode if unavailable.

---

## 3. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 6 |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`) + custom CSS tokens |
| Fuzzy Search | Fuse.js 7 + Levenshtein false-positive guard |
| CSV Parsing | PapaParse 5 |
| Icons | Lucide React |
| Backend API (optional) | Node.js (v22.6+ / v24 native TS) + Express 5 + CORS |
| Deployment | Vercel (static Vite SPA, zero paid services) |

---

## 4. Dataset Structure (`public/companies.csv`)

Verified profile of the exact 600-record dataset:

| Metric | Value |
| --- | --- |
| Total records | 600 (600 unique CINs, 0 malformed rows) |
| Columns | `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr` |
| States (10) | Delhi (70), Uttar Pradesh (70), Gujarat (67), Rajasthan (65), Karnataka (62), Maharashtra (60), West Bengal (57), Kerala (52), Tamil Nadu (52), Telangana (45) |
| Statuses (4) | Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85) |
| Records with `old_name` | 90 (510 empty, handled gracefully) |
| Duplicate name groups | 132 (e.g., 5 entities named *Manthan Logistics Private Limited*) |
| Incorporation range | `1985-01-05` to `2024-12-17` |
| Paid-up capital range | `₹2,00,000` (₹2 L) to `₹4,99,00,000` (₹4.99 Cr) |

---

## 5. Search Methodology (`src/utils/search.ts`)

### Input Normalization
1. Trim whitespace and clamp excessively long queries to **140 characters** (`wasTruncated` notifies the user instead of hanging or crashing).
2. Collapse repeated spaces and lowercase input.
3. Strip punctuation (`()`, `.`, `,`, `-`, `/`, `&`, etc.) so `"Girnar Infra India Limited"` matches `"Girnar Infra (India) Limited"`.
4. Canonicalize legal suffixes (`pvt` → `private`, `ltd` → `limited`) for matching only — displayed records remain untouched.
5. Reject punctuation-only/symbol-only queries immediately with zero matches.

### Two-Stage Hybrid Ranking

| Tier | Match Type | Purpose |
| --- | --- | --- |
| `0` | `exact_cin` | Exact CIN match (highest priority) |
| `1` | `exact_name` | Exact registered company name |
| `2` | `exact_old_name` | Exact previous legal name |
| `3` | `partial_cin` | Substring / prefix CIN match (e.g., `100411`, `MH1991`) |
| `4` | `partial_name` | Name prefix or all-token conjunction (handles missing middle words) |
| `5` | `partial_old_name` | Previous-name prefix or all-token conjunction |
| `6` | `fuzzy_name` | Fuse.js approximate match on registered name |
| `7` | `fuzzy_old_name` | Fuse.js approximate match on previous name |
| `8` | `fuzzy_cin` | Fuse.js approximate match on CIN |

### Key Fuse.js Tuning & False-Positive Protection
- **Primary full-field index:** `cinCompact` (0.45), `nameCanonical` (0.35), `oldNameCanonical` (0.20), `ignoreLocation: true`, `threshold: 0.34`.
- **Two separate single-key brand indexes (`nameBrandFuse` & `oldNameBrandFuse`):** Index only distinctive tokens (stripping generic words like `private`, `limited`, `india`).
- **False-positive guard:** Every Fuse.js hit must also satisfy token edit-distance coverage checks via Levenshtein distance so random queries (`"zzzzqqqqxxxx"`, `"banana pizza rocket"`, `"qwertyuiopasdf"`) return **0 irrelevant results**.

---

## 6. Key Engineering Decisions & Bugs Found During Testing

1. **Multi-key Fuse.js weight dilution bug (caught & fixed):**
   - *Initial approach:* Single secondary Fuse index with weighted keys (`nameBrandText: 0.65`, `oldNameBrandText: 0.35`).
   - *Observed failure:* A typo on a previous company name (`"Everlyne Fods"` → `"Everline Foods Pvt Ltd"`) scored **`0.558`** due to weight dilution and was dropped; single-word brand typo `"Bluepeik"` scored `0.357` (just above `0.34`).
   - *Fix:* Split into two independent single-key indexes (`nameBrandFuse` and `oldNameBrandFuse`), while enforcing priority explicitly through our ranking tiers. All 6 typo benchmarks now pass cleanly with accurate scores.
2. **Array-field vs joined-string mismatch (caught & fixed):**
   - *Initial approach:* Indexed `nameDistinctiveTokens` as an array and queried it with multi-word strings (`"sahyadrya helthcare"`). Fuse compared the 19-char query against each 10-char token individually and returned 0 hits.
   - *Fix:* Indexed `nameBrandText` and `oldNameBrandText` as joined strings of distinctive words.
3. **API-mode duplicate-name disambiguation bug (caught & fixed):**
   - *Initial approach:* Computed `duplicateNameSet` from the current result slice in `useCompanySearch`. In paginated API mode, that only inspected 20 items at a time and could miss duplicates on other pages.
   - *Fix:* Moved `duplicateNames` into `DatasetMetadata` computed once across all 600 records and returned by `/api/meta`.
4. **Shared single source of truth:** `src/data/csvParser.ts` and `src/utils/search.ts` are pure TypeScript modules imported identically by both the React frontend and `server/index.ts`.

---

## 7. Project Architecture

```text
filesure-company-search/
├── public/
│   └── companies.csv              # Exact 600-record dataset
├── server/
│   └── index.ts                   # Optional Express 5 REST API
├── scripts/
│   ├── dev-full.mjs               # Runs API server + Vite dev server together
│   ├── test-search.ts             # 16 automated search & filter test suites
│   └── test-api.mjs               # Live HTTP endpoint verification script
├── src/
│   ├── components/
│   │   ├── AboutSection.tsx       # Dataset charts, methodology & API docs
│   │   ├── CompanyCard.tsx        # Responsive mobile/tablet card view
│   │   ├── CompanyDetailDrawer.tsx# Slide-over inspector + CIN decoder
│   │   ├── CompanyResults.tsx     # Summary bar, responsive switcher & states
│   │   ├── CompanyTable.tsx       # Structured desktop table view
│   │   ├── CopyCinButton.tsx      # Accessible one-click CIN copy button
│   │   ├── EmptyState.tsx         # No results / filter mismatch / CSV error
│   │   ├── FilterPanel.tsx        # Dynamic state/status/sort filters + chips
│   │   ├── Header.tsx             # Navigation, mode badge & mobile menu
│   │   ├── HeroSection.tsx        # Heading, search bar & clickable examples
│   │   ├── Pagination.tsx         # Windowed accessible pagination
│   │   ├── SearchBar.tsx          # Search input, `/` shortcut, clear button
│   │   └── StatusBadge.tsx        # Semantic company status pill
│   ├── data/
│   │   ├── companyData.ts         # Browser CSV loader & optional API client
│   │   └── csvParser.ts           # Shared PapaParse parser & metadata builder
│   ├── hooks/
│   │   └── useCompanySearch.ts    # Debounced search, filters, sorting, paging
│   ├── types/
│   │   └── company.ts             # Shared TypeScript interfaces
│   ├── utils/
│   │   ├── formatters.ts          # INR currency, date, age & badge helpers
│   │   └── search.ts              # Shared hybrid Fuse.js search engine
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── vite-env.d.ts
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
├── tsconfig.server.json
├── vercel.json
└── vite.config.ts
```

---

## 8. Installation & Local Development

> **Windows PowerShell note:** If execution policies block `npm`, use `npm.cmd`.

```bash
npm install
```

### Frontend only (static CSV mode — matches Vercel deployment)
```bash
npm run dev
```
Open `http://localhost:5173`.

### Full-stack mode (Express REST API + Vite frontend with `/api` proxy)
```bash
npm run dev:full
```
- Frontend: `http://localhost:5173` (automatically detects and displays `REST API` in the header)
- Backend API: `http://localhost:3001`

### Backend API server only
```bash
npm run dev:server
```

---

## 9. Build & Testing

```bash
# Typecheck frontend + backend TypeScript
npm run typecheck

# Build production bundle (dist/)
npm run build

# Run 16 search & filter test suites against all 600 CSV records
npm run test:search

# Test live REST API endpoints (run while server is listening on port 3001)
npm run test:api
```

### Verified Test Results
- `npm run test:search`: **16 / 16 passed** covering exact name, partial name, 6 real typos (`Bluepeik`, `Sahyadrya Helthcare`, `Harborly Logistcs`, `Kaverya Chemicls`, `Zephyros`, `Everlyne Fods`), `old_name` + `Pvt Ltd`/`Private Limited` equivalence, exact & partial CIN, punctuation removal, missing middle words, duplicate names, state/status combined filters, empty/whitespace queries, 6 meaningless/junk queries returning **0 false positives**, very long query truncation, extra spaces/mixed casing, sorting, and `findByCin`.
- `npm run test:api`: **7 / 7 passed** (`/api/health`, `/api/meta`, fuzzy `/api/companies`, combined filters, exact CIN lookup, 404 handling, nonsense query 0 results).
- `npm run typecheck`: **0 errors** (frontend + server).
- `npm run build`: **Succeeded cleanly** (`dist/assets/index-*.js` ~107 kB gzipped).

---

## 10. Deployment to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Framework preset is automatically detected as **Vite** (`vercel.json` is included):
   - Build command: `npm run build`
   - Output directory: `dist`
4. No environment variables or backend services are required. The app runs entirely in the browser using `public/companies.csv`.
5. Optional: If you separately host `server/index.ts`, set `VITE_API_BASE_URL` and `VITE_DATA_SOURCE=api` (see `.env.example`).

---

## 11. Known Limitations

- The dataset is a static fictional CSV of 600 Indian companies; it does not reflect live MCA filings.
- Very large datasets (100,000+ rows) would benefit from a server-side search engine (e.g., PostgreSQL trigram/FTS, Meilisearch, or Typesense) rather than shipping the CSV to the browser.
- Automated headless browser visual QA was not run in this environment; responsive layouts should be spot-checked manually in desktop and mobile DevTools viewports before submission.
- Running `server/index.ts` directly without a build step requires Node.js v22.6+ (tested on Node.js v24.18.1).
