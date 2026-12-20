import {
  CheckCircle2,
  Loader2,
  Lock,
  MessageSquarePlus,
  Send,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { generateNegotiationSuggestions } from '../services/geminiService';
import type {
  CompatibilityResult,
  Conversation,
  CurrencyCode,
  Listing,
  NegotiationSuggestion,
} from '../types';
import { formatMoney, formatRelativeTime, getInitials } from '../utils/format';

interface ChatDrawerProps {
  open: boolean;
  listing: Listing | null;
  conversation: Conversation | null;
  compatibility?: CompatibilityResult;
  currency: CurrencyCode;
  prefillText?: string;
  onClearPrefill: () => void;
  onClose: () => void;
  onSendMessage: (listingId: string, text: string) => void;
  onAcceptDemoMatch: (listingId: string) => void;
}

export function ChatDrawer({
  open,
  listing,
  conversation,
  compatibility,
  currency,
  prefillText,
  onClearPrefill,
  onClose,
  onSendMessage,
  onAcceptDemoMatch,
}: ChatDrawerProps) {
  const [draft, setDraft] = useState('');
  const [suggestions, setSuggestions] = useState<NegotiationSuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefillText) {
      setDraft(prefillText);
      onClearPrefill();
    }
  }, [prefillText, onClearPrefill]);

  useEffect(() => {
    setSuggestions([]);
    setSuggestError(null);
  }, [listing?.id]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, conversation?.messages.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !listing) return null;

  const status = conversation?.status ?? 'none';
  const messages = conversation?.messages ?? [];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(listing.id, trimmed);
    setDraft('');
  };

  const handleNegotiate = async () => {
    setLoadingSuggestions(true);
    setSuggestError(null);
    try {
      const items = await generateNegotiationSuggestions({
        listingTitle: listing.title,
        locality: `${listing.locality}, ${listing.city}`,
        monthlyRent: listing.monthlyRent,
        topic: 'electricity split, maid/cook charges, deposit terms, and house rules',
        recentMessages: messages.map((m) => ({ sender: m.sender, text: m.text })),
      });
      setSuggestions(items);
    } catch (err) {
      setSuggestError(err instanceof Error ? err.message : 'Could not load message suggestions.');
    } finally {
      setLoadingSuggestions(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-sm rm-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`Conversation with ${listing.hostName}`}
    >
      <div className="flex-1" onClick={onClose} aria-hidden="true" />

      <div className="rm-drawer-enter w-full max-w-md h-full flex flex-col bg-white dark:bg-[#0F172A] border-l border-slate-200 dark:border-slate-800 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200/70 dark:border-teal-800 flex items-center justify-center font-display text-sm font-bold text-teal-800 dark:text-teal-300 shrink-0">
              {getInitials(listing.hostName)}
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {listing.hostName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {listing.locality} · {formatMoney(listing.monthlyRent, currency)}/mo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Privacy / Mutual Acceptance Banner */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 min-w-0">
            {status === 'accepted' ? (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="truncate">
                  {listing.privateContactNote || 'Mutual match accepted — safe to share exact details.'}
                </span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">Exact address hidden until mutual acceptance</span>
              </>
            )}
          </div>
          {status !== 'accepted' && listing.isSample && (
            <button
              type="button"
              onClick={() => onAcceptDemoMatch(listing.id)}
              className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
            >
              Simulate accept
            </button>
          )}
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto rm-scroll p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-10 space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                <MessageSquarePlus className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Start a conversation with {listing.hostName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs">
                  Ask about move-in flexibility, utility splits, or schedule a quick call before visiting.
                </p>
              </div>
              {compatibility?.icebreaker && (
                <button
                  type="button"
                  onClick={() => setDraft(compatibility.icebreaker)}
                  className="mt-2 w-full text-left p-3 rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/70 dark:bg-teal-950/40 hover:bg-teal-50 dark:hover:bg-teal-950/70 transition-colors"
                >
                  <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                    Use suggested icebreaker
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-1">
                    &ldquo;{compatibility.icebreaker}&rdquo;
                  </p>
                </button>
              )}
            </div>
          ) : (
            messages.map((msg) =>
              msg.sender === 'system' ? (
                <p
                  key={msg.id}
                  className="text-center text-[11px] text-slate-500 dark:text-slate-400 py-1"
                >
                  {msg.text}
                </p>
              ) : (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.sender === 'me' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed ${
                      msg.sender === 'me'
                        ? 'bg-teal-700 text-white dark:bg-teal-500 dark:text-slate-950'
                        : 'bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 px-1">
                    {formatRelativeTime(msg.timestamp)}
                  </span>
                </div>
              )
            )
          )}
          <div ref={endRef} />
        </div>

        {/* AI Negotiation Helper */}
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Need help phrasing a question?
            </span>
            <button
              type="button"
              onClick={handleNegotiate}
              disabled={loadingSuggestions}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline disabled:opacity-60"
            >
              {loadingSuggestions && <Loader2 className="w-3 h-3 animate-spin" />}
              {loadingSuggestions ? 'Drafting...' : 'AI Negotiation Helper'}
            </button>
          </div>

          {suggestError && (
            <p className="text-[11px] text-amber-800 dark:text-amber-300">{suggestError}</p>
          )}

          {suggestions.length > 0 && (
            <div className="space-y-1.5 max-h-36 overflow-y-auto rm-scroll">
              {suggestions.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setDraft(item.message)}
                  className="w-full text-left p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-teal-600 dark:hover:border-teal-400 transition-colors"
                >
                  <p className="text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                    {item.label}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-slate-300 mt-0.5 line-clamp-2">
                    {item.message}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="flex items-end gap-2 p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F172A]"
        >
          <textarea
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Write a polite message..."
            className="flex-1 min-h-[40px] max-h-28 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/40 resize-none"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Send message"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 transition-colors disabled:opacity-40 shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
