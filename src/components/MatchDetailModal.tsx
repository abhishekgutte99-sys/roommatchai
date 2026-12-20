import {
  AlertTriangle,
  Bookmark,
  Check,
  Flag,
  Home,
  Loader2,
  Lock,
  MessageSquare,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CompatibilityResult, ConnectionStatus, CurrencyCode, Listing } from '../types';
import { formatMoney, getCompatibilityTier, getInitials } from '../utils/format';

interface MatchDetailModalProps {
  listing: Listing | null;
  currency: CurrencyCode;
  compatibility?: CompatibilityResult;
  isScoring: boolean;
  isBookmarked: boolean;
  connectionStatus: ConnectionStatus;
  onClose: () => void;
  onAnalyzeSingle: (listing: Listing) => void;
  onToggleBookmark: (id: string) => void;
  onSendInterest: (listing: Listing) => void;
  onOpenChat: (listing: Listing, prefillMessage?: string) => void;
  onReport: (id: string) => void;
  onBlock: (id: string) => void;
}

export function MatchDetailModal({
  listing,
  currency,
  compatibility,
  isScoring,
  isBookmarked,
  connectionStatus,
  onClose,
  onAnalyzeSingle,
  onToggleBookmark,
  onSendInterest,
  onOpenChat,
  onReport,
  onBlock,
}: MatchDetailModalProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [safetyOpen, setSafetyOpen] = useState(false);

  useEffect(() => {
    setImgFailed(false);
    setSafetyOpen(false);
  }, [listing?.id]);

  useEffect(() => {
    if (!listing) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [listing, onClose]);

  if (!listing) return null;

  const tier = compatibility ? getCompatibilityTier(compatibility.score) : null;
  const showPhoto = Boolean(listing.imageUrl) && !imgFailed;

  const barColorClass =
    compatibility && compatibility.score >= 80
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : compatibility && compatibility.score >= 60
      ? 'bg-amber-500 dark:bg-amber-400'
      : 'bg-slate-400 dark:bg-slate-500';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/65 backdrop-blur-sm rm-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-detail-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="rm-modal-enter relative w-full max-w-5xl max-h-[90vh] flex flex-col lg:grid lg:grid-cols-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl overflow-hidden">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-lg flex items-center justify-center bg-white/95 dark:bg-slate-900/95 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-xs"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Column: Full-bleed Media / Architectural Seeker Card */}
        <div className="lg:col-span-5 relative shrink-0 min-h-[220px] lg:min-h-[540px] bg-slate-100 dark:bg-slate-800">
          {showPhoto ? (
            <>
              <img
                src={listing.imageUrl}
                alt={listing.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-56 sm:h-64 lg:h-full object-cover"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent"
              />
              <div className="absolute bottom-4 left-5 right-5 text-white space-y-1">
                <p className="text-xs font-medium text-white/85">
                  {listing.locality}, {listing.city}
                  {listing.isSample ? ' · Sample Listing' : ''}
                </p>
                <div className="flex items-baseline gap-2">
                  <span className="font-mono-num text-2xl font-bold">
                    {formatMoney(listing.monthlyRent, currency)}
                  </span>
                  <span className="text-xs text-white/80">/ month</span>
                </div>
                {listing.deposit ? (
                  <p className="text-xs text-white/80">
                    Deposit {formatMoney(listing.deposit, currency)} · {listing.roomType} room
                  </p>
                ) : null}
              </div>
            </>
          ) : (
            <div className="w-full h-full rm-arch-grid flex flex-col justify-between p-6 lg:p-8 bg-gradient-to-br from-slate-100 via-white to-teal-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/45">
              <div className="flex items-start justify-between">
                <div className="w-16 h-16 rounded-2xl bg-slate-950 text-white dark:bg-teal-400 dark:text-slate-950 flex items-center justify-center font-display text-2xl font-extrabold shadow-sm">
                  {listing.kind === 'seeker' ? (
                    getInitials(listing.hostName)
                  ) : (
                    <Home className="w-7 h-7" />
                  )}
                </div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 pr-10 lg:pr-0">
                  {listing.kind === 'seeker' ? 'Seeker Profile' : 'Room Listing'}
                </span>
              </div>

              <div className="space-y-3 pt-6">
                <div>
                  <p className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                    {listing.hostName}, {listing.hostAge}
                  </p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
                    {listing.occupation} · {listing.locality}, {listing.city}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Monthly budget</p>
                  <p className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white">
                    {formatMoney(listing.monthlyRent, currency)}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400 ml-1">
                      /mo
                    </span>
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Scrollable Details + Sticky Action Footer */}
        <div className="lg:col-span-7 flex flex-col max-h-[60vh] lg:max-h-[90vh]">
          <div className="flex-1 overflow-y-auto rm-scroll p-6 lg:p-7 space-y-6">
            {/* Title & meta */}
            <div className="space-y-2 pr-8">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span>{listing.landmark}</span>
                <span aria-hidden="true">·</span>
                <span>Move-in: {listing.moveIn}</span>
                {listing.verified && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-teal-800 dark:text-teal-300 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {listing.verifiedLabel || 'Verified'}
                    </span>
                  </>
                )}
              </div>
              <h2
                id="match-detail-title"
                className="font-display text-xl sm:text-2xl font-bold text-slate-950 dark:text-white leading-tight"
              >
                {listing.title}
              </h2>
            </div>

            {/* Compatibility Breakdown Panel */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                    Compatibility Breakdown
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Matched against your locality, budget, and lifestyle habits
                  </p>
                </div>

                {compatibility && tier ? (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold ${tier.classes}`}
                  >
                    <span className="font-mono-num text-sm">{compatibility.score}%</span>
                    <span aria-hidden="true">·</span>
                    <span>{tier.label}</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAnalyzeSingle(listing)}
                    disabled={isScoring}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950 disabled:opacity-60"
                  >
                    {isScoring && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {isScoring ? 'Analyzing...' : 'Calculate Match'}
                  </button>
                )}
              </div>

              {compatibility && (
                <>
                  {/* Clean horizontal score meter */}
                  <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ease-out rounded-full ${barColorClass}`}
                      style={{ width: `${compatibility.score}%` }}
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 pt-1">
                    <div className="space-y-2">
                      <p className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        Why you match
                      </p>
                      <ul className="space-y-1.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300">
                        {compatibility.matchReasons.map((reason) => (
                          <li key={reason} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        Worth discussing
                      </p>
                      <ul className="space-y-1.5 text-xs sm:text-[13px] text-slate-700 dark:text-slate-300">
                        {compatibility.potentialConflicts.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {compatibility.icebreaker && (
                    <div className="pt-3.5 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Suggested opener
                        </p>
                        <p className="text-sm text-slate-900 dark:text-slate-100 italic mt-0.5">
                          &ldquo;{compatibility.icebreaker}&rdquo;
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenChat(listing, compatibility.icebreaker)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-teal-700 text-teal-800 dark:border-teal-400 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors whitespace-nowrap shrink-0"
                      >
                        Use in chat
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Description */}
            <div className="space-y-2">
              <h3 className="font-display text-sm font-bold text-slate-950 dark:text-white">
                About {listing.hostName}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {listing.description}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {listing.hostName}, {listing.hostAge} · {listing.occupation} · Prefers:{' '}
                {listing.genderPreference}
              </p>
            </div>

            {/* Habits & Amenities */}
            <div className="grid sm:grid-cols-2 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Lifestyle habits
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {listing.lifestyleTags.join(' · ')}
                </p>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  {listing.kind === 'room' ? 'Amenities included' : 'Looking for'}
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {listing.amenities.length > 0
                    ? listing.amenities.join(' · ')
                    : 'Standard essentials'}
                </p>
              </div>
            </div>

            {/* Privacy note */}
            <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 pt-4 border-t border-slate-200 dark:border-slate-800">
              <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <p>
                {connectionStatus === 'accepted'
                  ? listing.privateContactNote ||
                    'Mutual match accepted. You can now exchange exact address and contact details in chat.'
                  : 'Privacy protected: exact door numbers and phone numbers stay hidden until both users mutually accept a connection.'}
              </p>
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shrink-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleBookmark(listing.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  isBookmarked
                    ? 'bg-teal-50 text-teal-900 border-teal-700 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-400'
                    : 'text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isBookmarked ? 'fill-current' : ''}`} />
                {isBookmarked ? 'Saved' : 'Save'}
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setSafetyOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Report / Block</span>
                </button>
                {safetyOpen && (
                  <div className="absolute left-0 bottom-full mb-2 w-48 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-1.5 z-20">
                    <button
                      type="button"
                      onClick={() => {
                        onReport(listing.id);
                        setSafetyOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Report listing for review
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBlock(listing.id);
                        setSafetyOpen(false);
                        onClose();
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40"
                    >
                      Block & hide from feed
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {connectionStatus === 'none' ? (
                <button
                  type="button"
                  onClick={() => onSendInterest(listing)}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  Send Interest
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-teal-800 dark:text-teal-300">
                  <Check className="w-3.5 h-3.5" />
                  {connectionStatus === 'accepted' ? 'Mutual match' : 'Interest sent'}
                </span>
              )}
              <button
                type="button"
                onClick={() => onOpenChat(listing)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4" />
                Message
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
