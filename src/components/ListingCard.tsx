import { Bookmark, Check, Home, Loader2, MessageSquare, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { CompatibilityResult, ConnectionStatus, CurrencyCode, Listing } from '../types';
import { formatMoney, getCompatibilityTier, getInitials } from '../utils/format';

interface ListingCardProps {
  listing: Listing;
  currency: CurrencyCode;
  compatibility?: CompatibilityResult;
  isScoring?: boolean;
  isBookmarked: boolean;
  connectionStatus: ConnectionStatus;
  distanceKm: number | null;
  onOpenDetail: (listing: Listing) => void;
  onToggleBookmark: (id: string) => void;
  onSendInterest: (listing: Listing) => void;
  onOpenChat: (listing: Listing) => void;
}

export function ListingCard({
  listing,
  currency,
  compatibility,
  isScoring = false,
  isBookmarked,
  connectionStatus,
  distanceKm,
  onOpenDetail,
  onToggleBookmark,
  onSendInterest,
  onOpenChat,
}: ListingCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const topTags = listing.lifestyleTags.slice(0, 3);
  const scoreTier = compatibility ? getCompatibilityTier(compatibility.score) : null;

  const showPhoto = Boolean(listing.imageUrl) && !imgFailed;

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-slate-900/95 overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-[0_16px_32px_-20px_rgba(15,23,42,0.28)] dark:hover:shadow-[0_18px_36px_-22px_rgba(0,0,0,0.85)]">
      {/* Media Header */}
      <button
        type="button"
        onClick={() => onOpenDetail(listing)}
        className="relative w-full aspect-[4/3] overflow-hidden text-left bg-slate-100 dark:bg-slate-800/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
      >
        {showPhoto ? (
          <img
            src={listing.imageUrl}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : listing.kind === 'seeker' ? (
          <div className="w-full h-full rm-arch-grid flex flex-col justify-between p-5 bg-gradient-to-br from-slate-100 via-white to-teal-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/40">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 rounded-xl bg-slate-950 text-white dark:bg-teal-400 dark:text-slate-950 flex items-center justify-center font-display text-lg font-extrabold tracking-tight shadow-sm">
                {getInitials(listing.hostName)}
              </div>
              <span className="text-[11px] font-semibold tracking-wide text-slate-600 dark:text-slate-400">
                Seeker
              </span>
            </div>
            <div className="space-y-0.5">
              <p className="font-display text-lg font-bold text-slate-950 dark:text-white leading-tight">
                {listing.hostName}, {listing.hostAge}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {listing.occupation} · Up to {formatMoney(listing.monthlyRent, currency)}/mo
              </p>
            </div>
          </div>
        ) : (
          <div className="w-full h-full rm-arch-grid flex flex-col items-center justify-center gap-2 p-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <Home className="w-8 h-8 opacity-60" />
            <span className="text-xs font-medium text-center">
              {listing.locality}, {listing.city}
            </span>
          </div>
        )}

        {/* Measured scrim for crisp text legibility */}
        {showPhoto && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent pointer-events-none"
          />
        )}

        {/* Compatibility Score Badge */}
        <div className="absolute top-3 left-3">
          {isScoring && !compatibility ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200/90 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm text-xs font-medium text-slate-700 dark:text-slate-300 shadow-xs">
              <Loader2 className="w-3 h-3 animate-spin" />
              Scoring
            </span>
          ) : compatibility && scoreTier ? (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold backdrop-blur-md shadow-xs ${scoreTier.classes}`}
            >
              <span className="font-mono-num">{compatibility.score}%</span>
              <span aria-hidden="true">·</span>
              <span>{scoreTier.label}</span>
            </span>
          ) : null}
        </div>

        {/* Save button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(listing.id);
          }}
          aria-label={isBookmarked ? 'Remove from saved' : 'Save listing'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center backdrop-blur-md border transition-colors ${
            isBookmarked
              ? 'bg-teal-700 text-white border-teal-700 dark:bg-teal-400 dark:text-slate-950 dark:border-teal-400'
              : 'bg-white/92 dark:bg-slate-950/75 text-slate-800 dark:text-slate-100 border-white/60 dark:border-slate-700/80 hover:bg-white dark:hover:bg-slate-900'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom locality caption on photos */}
        {showPhoto && (
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between gap-2 text-xs text-white">
            <span className="truncate font-semibold tracking-tight">
              {listing.locality}, {listing.city}
              {distanceKm !== null ? ` · ${distanceKm} km` : ''}
            </span>
            {listing.isSample && (
              <span className="text-[11px] font-medium text-white/80 shrink-0">Sample</span>
            )}
          </div>
        )}
      </button>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5 space-y-3">
        {/* Quiet 1-line metadata */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {listing.verified && (
              <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-300 font-semibold shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {listing.verifiedLabel === 'Verified Student' ? 'Student' : 'Verified'}
              </span>
            )}
            {listing.verified && <span aria-hidden="true">·</span>}
            <span className="truncate">
              {listing.kind === 'room' ? `${listing.roomType}` : `${listing.roomType} pref`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{listing.moveIn}</span>
          </div>
          {!showPhoto && listing.isSample && (
            <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">Sample</span>
          )}
        </div>

        {/* Title */}
        <button
          type="button"
          onClick={() => onOpenDetail(listing)}
          className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded"
        >
          <h3 className="font-display text-[16px] font-bold text-slate-950 dark:text-white leading-snug line-clamp-2 group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
            {listing.title}
          </h3>
        </button>

        {/* Price row */}
        <div className="flex items-baseline justify-between gap-2 pt-0.5">
          <div className="flex items-baseline gap-1">
            <span className="font-mono-num text-xl font-bold text-slate-950 dark:text-white">
              {formatMoney(listing.monthlyRent, currency)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {listing.kind === 'room' ? '/mo' : 'budget'}
            </span>
          </div>
          {!showPhoto && (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {listing.locality}
              {distanceKm !== null ? ` · ${distanceKm} km` : ''}
            </span>
          )}
        </div>

        {/* Top 3 lifestyle traits */}
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
          {topTags.join(' · ')}
        </p>

        {/* Concise compatibility reason */}
        {compatibility && compatibility.matchReasons[0] && (
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-100 dark:border-slate-800/80 line-clamp-1">
            <span className="font-semibold text-slate-900 dark:text-slate-100">Fit:</span>{' '}
            {compatibility.matchReasons[0]}
          </p>
        )}

        {/* Action Row */}
        <div className="mt-auto pt-3.5 flex items-center gap-2">
          {connectionStatus === 'none' ? (
            <button
              type="button"
              onClick={() => onSendInterest(listing)}
              className="flex-1 inline-flex items-center justify-center px-3.5 py-2.5 text-xs font-semibold text-white bg-slate-950 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap"
            >
              Send Interest
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenChat(listing)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 rounded-lg hover:bg-teal-100/80 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              {connectionStatus === 'accepted' ? 'Matched' : 'Interest Sent'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChat(listing)}
            aria-label={`Message ${listing.hostName}`}
            title={`Message ${listing.hostName}`}
            className="inline-flex items-center justify-center w-10 h-[38px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <MessageSquare className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-slate-200/80 dark:bg-slate-800" />
      <div className="p-5 space-y-3">
        <div className="h-3 w-2/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-3/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="pt-3 flex gap-2">
          <div className="h-9 flex-1 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-9 w-10 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
