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
import { useState } from 'react';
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

  if (!listing) return null;

  const tier = compatibility ? getCompatibilityTier(compatibility.score) : null;
  const showPhoto = Boolean(listing.imageUrl) && !imgFailed;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-detail-title"
    >
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rm-scroll rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A] shadow-2xl">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-lg flex items-center justify-center bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top media banner */}
        {showPhoto ? (
          <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100 dark:bg-slate-800">
            <img
              src={listing.imageUrl}
              alt={listing.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          </div>
        ) : (
          <div className="px-6 pt-6 pb-4 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-display text-xl font-bold text-teal-800 dark:text-teal-300 shrink-0">
              {listing.kind === 'seeker' ? getInitials(listing.hostName) : <Home className="w-7 h-7" />}
            </div>
            <div className="min-w-0 pr-10">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {listing.kind === 'seeker' ? 'Roommate Seeker Profile' : 'Room Listing'}
                {listing.isSample ? ' · Sample Listing' : ''}
              </p>
              <p className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                {listing.hostName}, {listing.hostAge}
              </p>
            </div>
          </div>
        )}

        <div className="p-6 space-y-6">
          {/* Header info */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span>{listing.locality}, {listing.city}</span>
              <span aria-hidden="true">·</span>
              <span>{listing.landmark}</span>
              {listing.verified && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-teal-700 dark:text-teal-400 font-medium">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {listing.verifiedLabel || 'Verified Member'}
                  </span>
                </>
              )}
            </div>

            <h2
              id="match-detail-title"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50 leading-tight"
            >
              {listing.title}
            </h2>

            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2 pt-1">
              <div>
                <span className="font-mono-num text-2xl font-semibold text-slate-900 dark:text-slate-50">
                  {formatMoney(listing.monthlyRent, currency)}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                  {listing.kind === 'room' ? '/ month rent' : '/ month max budget'}
                </span>
              </div>
              {listing.deposit ? (
                <div className="text-sm text-slate-600 dark:text-slate-400">
                  Deposit: <span className="font-mono-num font-medium text-slate-900 dark:text-slate-200">{formatMoney(listing.deposit, currency)}</span>
                </div>
              ) : null}
              <div className="text-sm text-slate-600 dark:text-slate-400">
                Move-in: <span className="font-medium text-slate-900 dark:text-slate-200">{listing.moveIn}</span>
              </div>
            </div>
          </div>

          {/* Compatibility Analysis Section */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Compatibility Analysis
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Compared against your locality, budget, and lifestyle preferences
                </p>
              </div>

              {compatibility && tier ? (
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-xs font-semibold ${tier.classes}`}>
                  <span className="font-mono-num text-sm">{compatibility.score}%</span>
                  <span aria-hidden="true">·</span>
                  <span>{tier.label}</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onAnalyzeSingle(listing)}
                  disabled={isScoring}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 disabled:opacity-60"
                >
                  {isScoring && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {isScoring ? 'Analyzing...' : 'Check Match Score'}
                </button>
              )}
            </div>

            {compatibility && (
              <div className="space-y-4 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                      Why you match
                    </p>
                    <ul className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      {compatibility.matchReasons.map((reason) => (
                        <li key={reason} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 mt-1 shrink-0" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                      Worth discussing first
                    </p>
                    <ul className="space-y-1 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                      {compatibility.potentialConflicts.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 mt-1 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {compatibility.icebreaker && (
                  <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        Suggested opening message
                      </p>
                      <p className="text-sm text-slate-800 dark:text-slate-200 italic mt-0.5">
                        &ldquo;{compatibility.icebreaker}&rdquo;
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenChat(listing, compatibility.icebreaker)}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-teal-600 text-teal-800 dark:border-teal-400 dark:text-teal-300 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors whitespace-nowrap shrink-0"
                    >
                      Use icebreaker
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Description & Hosted by */}
          <div className="space-y-2">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
              About {listing.hostName} & the setup
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {listing.description}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              {listing.hostName}, {listing.hostAge} · {listing.occupation} · Prefers: {listing.genderPreference}
            </p>
          </div>

          {/* Lifestyle & Amenities */}
          <div className="grid sm:grid-cols-2 gap-5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Lifestyle habits
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {listing.lifestyleTags.join(' · ')}
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
                {listing.kind === 'room' ? 'Amenities included' : 'Looking for'}
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {listing.amenities.length > 0 ? listing.amenities.join(' · ') : 'Standard essentials'}
              </p>
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400 pt-4 border-t border-slate-200 dark:border-slate-800">
            <Lock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p>
              {connectionStatus === 'accepted'
                ? listing.privateContactNote || 'Mutual match accepted. You can now exchange exact address and contact details in chat.'
                : 'Privacy protected: exact apartment door numbers and phone numbers remain hidden until both users mutually accept a chat request.'}
            </p>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleBookmark(listing.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  isBookmarked
                    ? 'bg-teal-50 text-teal-800 border-teal-600 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-500'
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
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <Flag className="w-3.5 h-3.5" />
                  Report / Block
                </button>
                {safetyOpen && (
                  <div className="absolute left-0 bottom-full mb-2 w-48 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-1.5 z-20">
                    <button
                      type="button"
                      onClick={() => {
                        onReport(listing.id);
                        setSafetyOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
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
                      className="w-full text-left px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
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
                  className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 rounded-lg transition-colors whitespace-nowrap"
                >
                  Send Interest
                </button>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-teal-800 dark:text-teal-300">
                  <Check className="w-3.5 h-3.5" />
                  {connectionStatus === 'accepted' ? 'Mutual match' : 'Interest sent'}
                </span>
              )}
              <button
                type="button"
                onClick={() => onOpenChat(listing)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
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
