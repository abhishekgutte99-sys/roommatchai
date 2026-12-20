import { ArrowRight, Loader2, LocateFixed, Search, X } from 'lucide-react';
import type { FormEvent } from 'react';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmitAiSearch: (query: string) => void;
  onClear: () => void;
  onDetectLocation: () => void;
  isParsing: boolean;
  isLocating: boolean;
  detectedLabel: string | null;
  lastSummary: string | null;
  errorMessage: string | null;
}

const EXAMPLE_PROMPTS = [
  { label: 'Quiet veg room · Gachibowli', query: 'Quiet vegetarian room in Gachibowli under ₹14,000, non-smoker' },
  { label: 'Pet-friendly · Indiranagar', query: 'Pet-friendly social flatmate in Indiranagar under ₹20,000' },
  { label: 'WFH female flat · Koramangala', query: 'WFH private room near Koramangala for female professional' },
];

export function SearchBar({
  value,
  onChange,
  onSubmitAiSearch,
  onClear,
  onDetectLocation,
  isParsing,
  isLocating,
  detectedLabel,
  lastSummary,
  errorMessage,
}: SearchBarProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitAiSearch(value.trim());
  };

  return (
    <div className="w-full space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl border border-slate-300/90 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-[0_6px_24px_-12px_rgba(15,23,42,0.18)] dark:shadow-[0_10px_28px_-14px_rgba(0,0,0,0.65)] focus-within:border-teal-700 dark:focus-within:border-teal-400 focus-within:ring-4 focus-within:ring-teal-700/10 dark:focus-within:ring-teal-400/10 transition-all"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0 px-3">
          <Search className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Try: Quiet veg roommate in Gachibowli under ₹14,000..."
            aria-label="Search rooms or roommates with natural language"
            className="w-full py-2.5 text-sm sm:text-[15px] bg-transparent text-slate-950 dark:text-slate-50 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none min-w-0"
          />
          {value && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search query"
              className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 px-1 sm:px-0">
          <button
            type="button"
            onClick={onDetectLocation}
            disabled={isLocating}
            title="Detect your current city"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isLocating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <LocateFixed className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            )}
            <span>{detectedLabel ? detectedLabel : 'Near me'}</span>
          </button>

          <button
            type="submit"
            disabled={isParsing || !value.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-45"
          >
            {isParsing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Parsing</span>
              </>
            ) : (
              <>
                <span>Search</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Clean quick example links */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">Quick tries:</span>
        {EXAMPLE_PROMPTS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => {
              onChange(item.query);
              onSubmitAiSearch(item.query);
            }}
            className="text-left hover:text-teal-700 dark:hover:text-teal-300 underline decoration-slate-300 dark:decoration-slate-700 underline-offset-4 hover:decoration-teal-600 transition-colors whitespace-nowrap"
          >
            {item.label}
          </button>
        ))}
      </div>

      {lastSummary && !errorMessage && (
        <p className="text-xs sm:text-sm text-teal-900 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800/80 rounded-lg px-3.5 py-2.5">
          <span className="font-semibold">Applied from query:</span> {lastSummary}
        </p>
      )}
      {errorMessage && (
        <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-3.5 py-2.5">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
