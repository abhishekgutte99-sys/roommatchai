import { Loader2, LocateFixed, Search, X } from 'lucide-react';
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
  'Quiet vegetarian room in Gachibowli under ₹14,000, non-smoker',
  'Pet-friendly social flatmate in Indiranagar under ₹20,000',
  'WFH private room near Koramangala for female professional',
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
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 p-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md shadow-sm focus-within:border-teal-600 dark:focus-within:border-teal-400 transition-colors"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0 px-2.5">
          <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" aria-hidden="true" />
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Describe your ideal flat or roommate — e.g., Quiet veg roommate in Gachibowli under ₹10,000"
            aria-label="Search rooms or roommates with natural language"
            className="w-full py-2 text-sm sm:text-[15px] bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none min-w-0"
          />
          {value && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear search query"
              className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors shrink-0"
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
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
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
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 dark:bg-teal-500 dark:text-slate-950 dark:hover:bg-teal-400 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            {isParsing && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{isParsing ? 'Analyzing...' : 'Smart Search'}</span>
          </button>
        </div>
      </form>

      {/* Quick try-it prompts */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium text-slate-600 dark:text-slate-300">Try:</span>
        {EXAMPLE_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => {
              onChange(prompt);
              onSubmitAiSearch(prompt);
            }}
            className="text-left underline decoration-slate-300 dark:decoration-slate-600 underline-offset-4 hover:text-teal-700 dark:hover:text-teal-300 hover:decoration-teal-600 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Inline feedback */}
      {lastSummary && !errorMessage && (
        <p className="text-xs sm:text-sm text-teal-800 dark:text-teal-300 bg-teal-50/80 dark:bg-teal-950/40 border border-teal-200/80 dark:border-teal-800/70 rounded-lg px-3 py-2">
          Filters applied: {lastSummary}
        </p>
      )}
      {errorMessage && (
        <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-3 py-2">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
