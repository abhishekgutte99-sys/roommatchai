import { ArrowUpRight, MapPin, Navigation } from 'lucide-react';
import type { CompatibilityResult, ConnectionStatus, CurrencyCode, Listing } from '../types';
import { formatMoney, getCompatibilityTier, getListingDistanceKm } from '../utils/format';

interface LocalityClusterViewProps {
  listings: Listing[];
  currency: CurrencyCode;
  compatibilityMap: Record<string, CompatibilityResult>;
  connections: Record<string, ConnectionStatus>;
  userCoords: { lat: number; lng: number } | null;
  onOpenDetail: (listing: Listing) => void;
  onOpenChat: (listing: Listing) => void;
}

interface ClusterGroup {
  key: string;
  city: string;
  locality: string;
  items: Listing[];
  avgRent: number;
  minDist: number | null;
  topScore: number | null;
}

export function LocalityClusterView({
  listings,
  currency,
  compatibilityMap,
  connections,
  userCoords,
  onOpenDetail,
  onOpenChat,
}: LocalityClusterViewProps) {
  const groupsMap = new Map<string, ClusterGroup>();

  for (const item of listings) {
    const key = `${item.city}::${item.locality}`;
    const dist = getListingDistanceKm(item, userCoords);
    const score = compatibilityMap[item.id]?.score ?? null;
    const existing = groupsMap.get(key);

    if (!existing) {
      groupsMap.set(key, {
        key,
        city: item.city,
        locality: item.locality,
        items: [item],
        avgRent: item.monthlyRent,
        minDist: dist,
        topScore: score,
      });
    } else {
      existing.items.push(item);
      existing.avgRent =
        existing.items.reduce((acc, l) => acc + l.monthlyRent, 0) / existing.items.length;
      if (dist !== null && (existing.minDist === null || dist < existing.minDist)) {
        existing.minDist = dist;
      }
      if (score !== null && (existing.topScore === null || score > existing.topScore)) {
        existing.topScore = score;
      }
    }
  }

  const groups = Array.from(groupsMap.values()).sort((a, b) => {
    if (a.minDist !== null && b.minDist !== null) return a.minDist - b.minDist;
    return b.items.length - a.items.length;
  });

  return (
    <div className="space-y-8">
      {/* Locality Overview Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {groups.map((group) => (
          <a
            key={`jump-${group.key}`}
            href={`#cluster-${encodeURIComponent(group.key)}`}
            className="group flex flex-col justify-between gap-4 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-700/70 dark:hover:border-teal-400/70 transition-all hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-bold text-slate-950 dark:text-white">
                  <MapPin className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
                  <span className="truncate">{group.locality}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {group.city} · {group.items.length}{' '}
                  {group.items.length === 1 ? 'listing' : 'listings'}
                  {group.minDist !== null ? ` · ${group.minDist} km` : ''}
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors shrink-0" />
            </div>
            <div className="flex items-baseline justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <span className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                  {formatMoney(group.avgRent, currency)}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1">avg/mo</span>
              </div>
              {group.topScore !== null && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  Top <strong className="font-mono-num">{group.topScore}%</strong>
                </span>
              )}
            </div>
          </a>
        ))}
      </div>

      {/* Grouped Locality Lists */}
      <div className="space-y-8">
        {groups.map((group) => (
          <section
            key={group.key}
            id={`cluster-${encodeURIComponent(group.key)}`}
            className="scroll-mt-24 space-y-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-baseline gap-2.5">
                <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {group.locality}
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {group.city}
                  {group.minDist !== null ? ` · ~${group.minDist} km away` : ''}
                </span>
              </div>
              {group.topScore !== null && (
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Best match:{' '}
                  <strong className="font-mono-num text-slate-950 dark:text-white">
                    {group.topScore}%
                  </strong>
                </span>
              )}
            </div>

            <div className="divide-y divide-slate-200/80 dark:divide-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {group.items.map((item) => {
                const compat = compatibilityMap[item.id];
                const tier = compat ? getCompatibilityTier(compat.score) : null;
                const dist = getListingDistanceKm(item, userCoords);
                const status = connections[item.id] ?? 'none';

                return (
                  <div
                    key={item.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenDetail(item)}
                      className="text-left min-w-0 flex-1 space-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
                    >
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-display text-sm sm:text-[15px] font-bold text-slate-950 dark:text-white truncate">
                          {item.title}
                        </span>
                        {tier && compat && (
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${tier.classes}`}
                          >
                            <span className="font-mono-num">{compat.score}%</span> · {tier.label}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="inline-flex items-center gap-1">
                          <Navigation className="w-3 h-3" aria-hidden="true" />
                          {item.landmark}
                          {dist !== null ? ` (${dist} km)` : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.moveIn}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.lifestyleTags.slice(0, 3).join(' · ')}</span>
                      </p>
                    </button>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="text-left sm:text-right">
                        <p className="font-mono-num text-base font-bold text-slate-950 dark:text-white">
                          {formatMoney(item.monthlyRent, currency)}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {item.roomType} · {item.hostName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenChat(item)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-950 hover:text-white hover:border-slate-950 dark:hover:bg-teal-400 dark:hover:text-slate-950 dark:hover:border-teal-400 transition-colors whitespace-nowrap"
                      >
                        {status === 'accepted' ? 'Open Chat' : 'Message'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
