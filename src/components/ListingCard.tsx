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
    <article className="group flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-all duration-200 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm">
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
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : listing.kind === 'seeker' ? (
          <div className="w-full h-full flex flex-col justify-between p-5 bg-gradient-to-br from-slate-100 via-teal-50/40 to-slate-200/70 dark:from-slate-800 dark:via-teal-950/35 dark:to-slate-900">
            <div className="flex items-start justify-between">
              <div className="w-14 h-14 rounded-xl bg-white dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-center font-display text-xl font-bold tracking-tight text-teal-800 dark:text-teal-300">
                {getInitials(listing.hostName)}
              </div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Seeker Profile
              </span>
            </div>
            <div>
              <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                {listing.hostName}, {listing.hostAge}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                {listing.occupation} · Budget up to {formatMoney(listing.monthlyRent, currency)}
              </p>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 bg-gradient-to-br from-slate-100 to-slate-200/80 dark:from-slate-800 dark:to-slate-900 text-slate-500 dark:text-slate-400">
            <Home className="w-8 h-8 opacity-60" />
            <span className="text-xs font-medium text-center">{listing.locality}, {listing.city}</span>
          </div>
        )}

        {/* Scrim only for photo readability on score badge */}
        {showPhoto && (
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/60 via-slate-950/20 to-transparent pointer-events-none"
          />
        )}

        {/* AI Compatibility Score Badge (requested by user: Green 80%+, Amber 60-79%, Gray <60%) */}
        <div className="absolute top-3 left-3">
          {isScoring && !compatibility ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm text-xs font-medium text-slate-700 dark:text-slate-300">
              <Loader2 className="w-3 h-3 animate-spin" />
              Scoring...
            </span>
          ) : compatibility && scoreTier ? (
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-semibold backdrop-blur-sm shadow-xs ${scoreTier.classes}`}
            >
              <span className="font-mono-num">{compatibility.score}%</span>
              <span aria-hidden="true">·</span>
              <span>{scoreTier.label}</span>
            </span>
          ) : null}
        </div>

        {/* Save button overlay */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(listing.id);
          }}
          aria-label={isBookmarked ? 'Remove from saved' : 'Save listing'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center backdrop-blur-sm border transition-colors ${
            isBookmarked
              ? 'bg-teal-700 text-white border-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:border-teal-500'
              : 'bg-white/90 dark:bg-slate-900/85 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-700/80 hover:bg-white dark:hover:bg-slate-900'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`} />
        </button>

        {/* Bottom locality text over photo */}
        {showPhoto && (
          <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs text-white/95">
            <span className="truncate font-medium">
              {listing.locality}, {listing.city}
              {distanceKm !== null ? ` · ${distanceKm} km` : ''}
            </span>
            {listing.isSample && (
              <span className="text-[11px] text-white/80 shrink-0">Sample</span>
            )}
          </div>
        )}
      </button>

      {/* Content Body */}
      <div className="flex flex-col flex-1 p-4 space-y-3">
        {/* Quiet 1-line kicker */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {listing.verified && (
              <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-medium shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                {listing.verifiedLabel === 'Verified Student' ? 'Student' : 'Verified'}
              </span>
            )}
            {listing.verified && <span aria-hidden="true">·</span>}
            <span className="truncate">
              {listing.kind === 'room' ? `${listing.roomType} room` : `${listing.roomType} preferred`}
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
          <h3 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 leading-snug line-clamp-2 group-hover:text-teal-800 dark:group-hover:text-teal-300 transition-colors">
            {listing.title}
          </h3>
        </button>

        {/* Rent & Locality fallback */}
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="font-mono-num text-lg font-semibold text-slate-900 dark:text-slate-50">
              {formatMoney(listing.monthlyRent, currency)}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {listing.kind === 'room' ? '/mo' : '/mo budget'}
            </span>
          </div>
          {!showPhoto && (
            <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {listing.locality}, {listing.city}
              {distanceKm !== null ? ` · ${distanceKm} km` : ''}
            </span>
          )}
        </div>

        {/* Top 3 lifestyle traits — clean unboxed metadata */}
        <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
          {topTags.join(' · ')}
        </p>

        {/* AI match highlight when present */}
        {compatibility && compatibility.matchReasons[0] && (
          <p className="text-xs text-slate-600 dark:text-slate-300 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 line-clamp-1">
            <span className="font-medium text-slate-900 dark:text-slate-100">Why it fits:</span>{' '}
            {compatibility.matchReasons[0]}
          </p>
        )}

        {/* Action Footer */}
        <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
          {connectionStatus === 'none' ? (
            <button
              type="button"
              onClick={() => onSendInterest(listing)}
              className="flex-1 inline-flex items-center justify-center px-3 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 rounded-lg transition-colors whitespace-nowrap"
            >
              Send Interest
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenChat(listing)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800/80 rounded-lg hover:bg-teal-100/80 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              {connectionStatus === 'accepted' ? 'Matched' : 'Interest Sent'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenChat(listing)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Message
          </button>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-slate-200 dark:bg-slate-800" />
      <div className="p-4 space-y-3">
        <div className="h-3 w-2/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-5 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="h-3 w-3/5 rounded bg-slate-200 dark:bg-slate-800" />
        <div className="pt-3 flex gap-2 border-t border-slate-100 dark:border-slate-800">
          <div className="h-8 flex-1 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-24 rounded-lg bg-slate-200 dark:bg-slate-800" />
        </div>
      </div>
    </div>
  );
}
