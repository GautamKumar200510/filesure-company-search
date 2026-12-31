import Papa from 'papaparse';
import type { Company, DatasetMetadata } from '../types/company.ts';

const REQUIRED_COLUMNS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

interface RawCompanyRow {
  company_number?: string;
  name?: string;
  old_name?: string;
  state?: string;
  incorporated?: string;
  status?: string;
  paid_up_capital_inr?: string;
}

export function parseCompaniesCsv(csvText: string): Company[] {
  const trimmed = csvText.trim();
  if (!trimmed) {
    throw new Error('The companies CSV file is empty.');
  }

  const parsed = Papa.parse<RawCompanyRow>(trimmed, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  });

  if (parsed.errors.length > 0 && parsed.data.length === 0) {
    throw new Error(`CSV parsing failed: ${parsed.errors[0].message}`);
  }

  const fields = parsed.meta.fields ?? [];
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !fields.includes(col));
  if (missingColumns.length > 0) {
    throw new Error(
      `CSV is missing required column(s): ${missingColumns.join(', ')}`
    );
  }

  const companies: Company[] = [];

  for (const row of parsed.data) {
    const companyNumber = (row.company_number ?? '').trim();
    const name = (row.name ?? '').trim();
    if (!companyNumber || !name) {
      continue;
    }

    const rawCapital = (row.paid_up_capital_inr ?? '').trim().replace(/,/g, '');
    const capital = Number(rawCapital);

    companies.push({
      company_number: companyNumber,
      name,
      old_name: (row.old_name ?? '').trim(),
      state: (row.state ?? '').trim(),
      incorporated: (row.incorporated ?? '').trim(),
      status: (row.status ?? '').trim(),
      paid_up_capital_inr: Number.isFinite(capital) ? capital : 0,
    });
  }

  if (companies.length === 0) {
    throw new Error('No valid company records were found in companies.csv.');
  }

  return companies;
}

export function computeDatasetMetadata(companies: Company[]): DatasetMetadata {
  const stateCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const nameCounts: Record<string, number> = {};
  let withOldNameCount = 0;
  let totalPaidUpCapitalInr = 0;
  let minIncorporated = '';
  let maxIncorporated = '';

  for (const c of companies) {
    if (c.state) {
      stateCounts[c.state] = (stateCounts[c.state] ?? 0) + 1;
    }
    if (c.status) {
      statusCounts[c.status] = (statusCounts[c.status] ?? 0) + 1;
    }
    const nameKey = c.name.toLowerCase();
    nameCounts[nameKey] = (nameCounts[nameKey] ?? 0) + 1;
    if (c.old_name) withOldNameCount += 1;
    totalPaidUpCapitalInr += c.paid_up_capital_inr;

    if (c.incorporated) {
      if (!minIncorporated || c.incorporated < minIncorporated) {
        minIncorporated = c.incorporated;
      }
      if (!maxIncorporated || c.incorporated > maxIncorporated) {
        maxIncorporated = c.incorporated;
      }
    }
  }

  const states = Object.keys(stateCounts).sort((a, b) => a.localeCompare(b));
  const statuses = Object.keys(statusCounts).sort((a, b) => a.localeCompare(b));
  const duplicateNames = Object.entries(nameCounts)
    .filter(([, n]) => n > 1)
    .map(([name]) => name);

  return {
    totalCompanies: companies.length,
    states,
    statuses,
    statusCounts,
    stateCounts,
    withOldNameCount,
    duplicateNameGroups: duplicateNames.length,
    duplicateNames,
    totalPaidUpCapitalInr,
    minIncorporated,
    maxIncorporated,
  };
}
