const inrExactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatInrExact(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  return inrExactFormatter.format(amount);
}

export function formatInrCompact(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  if (amount >= 10_000_000) {
    const crores = amount / 10_000_000;
    return `₹${crores.toFixed(crores % 1 === 0 ? 1 : 2).replace(/\.?0+$/, '')} Cr`;
  }
  if (amount >= 100_000) {
    const lakhs = amount / 100_000;
    return `₹${lakhs.toFixed(lakhs % 1 === 0 ? 1 : 2).replace(/\.?0+$/, '')} L`;
  }
  return formatInrExact(amount);
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '—';
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return dateFormatter.format(parsed);
}

export function getCompanyAgeYears(isoDate: string): number | null {
  if (!isoDate) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  const now = new Date();
  let years = now.getUTCFullYear() - parsed.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - parsed.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < parsed.getUTCDate())) {
    years -= 1;
  }
  return Math.max(0, years);
}

export function getMatchBadgeLabel(matchType: string): string | null {
  switch (matchType) {
    case 'exact_cin':
      return 'Exact CIN';
    case 'partial_cin':
      return 'CIN match';
    case 'exact_name':
      return 'Exact name';
    case 'exact_old_name':
      return 'Exact old name';
    case 'partial_old_name':
    case 'fuzzy_old_name':
      return 'Old name match';
    case 'fuzzy_name':
      return 'Approx. match';
    case 'fuzzy_cin':
      return 'Approx. CIN';
    default:
      return null;
  }
}

export function getStatusStyles(status: string): {
  badge: string;
  dot: string;
} {
  switch (status) {
    case 'Active':
      return {
        badge: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
        dot: 'bg-emerald-500',
      };
    case 'Strike Off':
      return {
        badge: 'bg-rose-50 text-rose-700 ring-rose-600/20',
        dot: 'bg-rose-500',
      };
    case 'Amalgamated':
      return {
        badge: 'bg-sky-50 text-sky-700 ring-sky-600/20',
        dot: 'bg-sky-500',
      };
    case 'Under Liquidation':
      return {
        badge: 'bg-amber-50 text-amber-800 ring-amber-600/20',
        dot: 'bg-amber-500',
      };
    default:
      return {
        badge: 'bg-slate-100 text-slate-700 ring-slate-500/20',
        dot: 'bg-slate-400',
      };
  }
}
