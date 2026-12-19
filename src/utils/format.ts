import type { CurrencyCode, Listing } from '../types';

const INR_PER_USD = 84;

export function formatMoney(amountInr: number, currency: CurrencyCode): string {
  if (currency === 'USD') {
    const usd = Math.round(amountInr / INR_PER_USD);
    return `$${usd.toLocaleString('en-US')}`;
  }
  return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
}

export function haversineKm(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number }
): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat +
    Math.cos((a.lat * Math.PI) / 180) *
      Math.cos((b.lat * Math.PI) / 180) *
      sinLng *
      sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function getCompatibilityTier(score: number): {
  label: string;
  classes: string;
  dotColor: string;
} {
  if (score >= 80) {
    return {
      label: 'Strong Fit',
      classes:
        'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
      dotColor: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (score >= 60) {
    return {
      label: 'Good Fit',
      classes:
        'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
      dotColor: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    label: 'Worth Discussing',
    classes:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:border-slate-700',
    dotColor: 'text-slate-500 dark:text-slate-400',
  };
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  hyderabad: { lat: 17.4401, lng: 78.3489 },
  bengaluru: { lat: 12.9716, lng: 77.5946 },
  bangalore: { lat: 12.9716, lng: 77.5946 },
  mumbai: { lat: 19.0596, lng: 72.8295 },
  'new delhi': { lat: 28.5494, lng: 77.2001 },
  delhi: { lat: 28.5494, lng: 77.2001 },
  pune: { lat: 18.559, lng: 73.7868 },
};

export function findNearestCity(lat: number, lng: number): string {
  let bestCity = 'Hyderabad';
  let bestDist = Infinity;
  for (const [city, coords] of Object.entries(CITY_COORDS)) {
    const d = haversineKm({ lat, lng }, coords);
    if (d < bestDist) {
      bestDist = d;
      bestCity =
        city === 'bangalore'
          ? 'Bengaluru'
          : city === 'delhi'
          ? 'New Delhi'
          : city
              .split(' ')
              .map((w) => w[0].toUpperCase() + w.slice(1))
              .join(' ');
    }
  }
  return bestCity;
}

export function getListingDistanceKm(
  listing: Listing,
  userCoords: { lat: number; lng: number } | null
): number | null {
  if (!userCoords) return null;
  return Number(haversineKm(userCoords, listing.coords).toFixed(1));
}
