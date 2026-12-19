import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  ALL_LIFESTYLE_TAGS,
  POPULAR_CITIES,
  type CurrencyCode,
  type FilterState,
  type GenderPreference,
  type LifestyleTag,
  type MoveInTimeline,
  type RoomType,
} from '../types';
import { formatMoney } from '../utils/format';

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
  currency: CurrencyCode;
  onCurrencyChange: (code: CurrencyCode) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const MOVE_IN_OPTIONS: Array<MoveInTimeline | ''> = ['', 'Immediate', 'This Month', 'Next Month'];
const ROOM_TYPES: Array<RoomType | ''> = ['', 'Private', 'Shared', 'Entire Flat'];
const GENDER_PREFS: Array<GenderPreference | ''> = ['', 'Any', 'Female', 'Male'];

export function FilterSidebar({
  filters,
  onChange,
  onReset,
  currency,
  onCurrencyChange,
  mobileOpen = false,
  onCloseMobile,
}: FilterSidebarProps) {
  const toggleTag = (tag: LifestyleTag) => {
    const exists = filters.lifestyleTags.includes(tag);
    const nextTags = exists
      ? filters.lifestyleTags.filter((t) => t !== tag)
      : [...filters.lifestyleTags, tag];
    onChange({ ...filters, lifestyleTags: nextTags });
  };

  const hasActiveFilters =
    Boolean(filters.city) ||
    Boolean(filters.locality) ||
    filters.maxRent < 45000 ||
    Boolean(filters.moveIn) ||
    Boolean(filters.roomType) ||
    Boolean(filters.genderPreference) ||
    filters.lifestyleTags.length > 0 ||
    filters.verifiedOnly;

  const content = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
          <SlidersHorizontal className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <span>Filters</span>
        </div>
        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              Reset
            </button>
          )}
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close filters"
              className="lg:hidden p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* City & Locality */}
      <div className="space-y-3">
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          City & locality
        </label>
        <select
          value={filters.city}
          onChange={(e) => onChange({ ...filters, city: e.target.value })}
          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
        >
          <option value="">All cities</option>
          {POPULAR_CITIES.map((city) => (
            <option key={city} value={city}>
              {city}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={filters.locality}
          onChange={(e) => onChange({ ...filters, locality: e.target.value })}
          placeholder="Area (e.g. Gachibowli, Indiranagar)"
          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
        />
        <div className="pt-1">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
            <span>Search radius</span>
            <span className="font-mono-num font-medium text-slate-900 dark:text-slate-100">
              {filters.radiusKm} km
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={40}
            step={1}
            value={filters.radiusKm}
            onChange={(e) => onChange({ ...filters, radiusKm: Number(e.target.value) })}
            className="rm-slider w-full bg-slate-200 dark:bg-slate-700"
          />
        </div>
      </div>

      {/* Budget & Currency */}
      <div className="space-y-2.5 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Max monthly rent
          </label>
          <div className="inline-flex rounded-md p-0.5 bg-slate-100 dark:bg-slate-800 border border-slate-200/70 dark:border-slate-700">
            {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onCurrencyChange(code)}
                className={`px-2 py-0.5 text-[11px] font-medium rounded transition-colors ${
                  currency === code
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {code === 'INR' ? '₹' : '$'}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="font-mono-num text-lg font-semibold text-slate-900 dark:text-slate-50">
            {filters.maxRent >= 45000 ? `${formatMoney(45000, currency)}+` : formatMoney(filters.maxRent, currency)}
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">per month</span>
        </div>
        <input
          type="range"
          min={5000}
          max={45000}
          step={500}
          value={filters.maxRent}
          onChange={(e) => onChange({ ...filters, maxRent: Number(e.target.value) })}
          className="rm-slider w-full bg-slate-200 dark:bg-slate-700"
        />
      </div>

      {/* Move-in timeline */}
      <div className="space-y-2.5 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Move-in timeline
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {MOVE_IN_OPTIONS.map((opt) => {
            const active = filters.moveIn === opt;
            return (
              <button
                key={opt || 'any'}
                type="button"
                onClick={() => onChange({ ...filters, moveIn: opt })}
                className={`px-2.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-700 text-white border-teal-700 dark:bg-teal-500 dark:text-slate-950 dark:border-teal-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {opt || 'Any time'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Room type & Gender preference */}
      <div className="space-y-4 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Room type
          </span>
          <div className="flex flex-wrap gap-1.5">
            {ROOM_TYPES.map((type) => {
              const active = filters.roomType === type;
              return (
                <button
                  key={type || 'all'}
                  type="button"
                  onClick={() => onChange({ ...filters, roomType: type })}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {type || 'All'}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Preferred flatmate
          </span>
          <div className="flex flex-wrap gap-1.5">
            {GENDER_PREFS.map((pref) => {
              const active = filters.genderPreference === pref;
              return (
                <button
                  key={pref || 'all-genders'}
                  type="button"
                  onClick={() => onChange({ ...filters, genderPreference: pref })}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  {pref || 'All'}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Lifestyle Preferences */}
      <div className="space-y-2.5 border-t border-slate-200/70 dark:border-slate-800/80 pt-5">
        <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          Lifestyle habits
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ALL_LIFESTYLE_TAGS.map((tag) => {
            const active = filters.lifestyleTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-50 text-teal-800 border-teal-600 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-500'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Verified toggle */}
      <label className="flex items-center justify-between gap-3 border-t border-slate-200/70 dark:border-slate-800/80 pt-5 cursor-pointer">
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Verified profiles only
        </span>
        <input
          type="checkbox"
          checked={filters.verifiedOnly}
          onChange={(e) => onChange({ ...filters, verifiedOnly: e.target.checked })}
          className="w-4 h-4 accent-teal-700 dark:accent-teal-400 rounded cursor-pointer"
        />
      </label>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-68 shrink-0">
        <div className="sticky top-22 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/90 p-5">
          {content}
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <button
            type="button"
            aria-label="Dismiss filters"
            onClick={onCloseMobile}
            className="flex-1 bg-slate-950/50 backdrop-blur-[2px]"
          />
          <div className="w-[300px] max-w-[85vw] bg-white dark:bg-[#0F172A] h-full overflow-y-auto rm-scroll p-5 border-l border-slate-200 dark:border-slate-800 shadow-2xl">
            {content}
          </div>
        </div>
      )}
    </>
  );
}
