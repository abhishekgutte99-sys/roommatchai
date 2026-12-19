import { Loader2, Moon, PenLine, RotateCcw, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { generateAiBio } from '../services/geminiService';
import {
  ALL_LIFESTYLE_TAGS,
  POPULAR_CITIES,
  type CurrencyCode,
  type LifestyleTag,
  type MoveInTimeline,
  type Occupation,
  type UserProfile,
  type UserRole,
} from '../types';

interface ProfileSettingsProps {
  profile: UserProfile;
  hasSampleData: boolean;
  blockedCount: number;
  onUpdateProfile: (next: UserProfile) => void;
  onClearSampleData: () => void;
  onRestoreSampleData: () => void;
  onResetSafetyLists: () => void;
  onClearAiCache: () => void;
}

export function ProfileSettings({
  profile,
  hasSampleData,
  blockedCount,
  onUpdateProfile,
  onClearSampleData,
  onRestoreSampleData,
  onResetSafetyLists,
  onClearAiCache,
}: ProfileSettingsProps) {
  const [bioLoading, setBioLoading] = useState(false);
  const [bioError, setBioError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    onUpdateProfile({ ...profile, [key]: value });
    setSavedNotice('Changes saved locally.');
  };

  const toggleTag = (tag: LifestyleTag) => {
    const exists = profile.lifestyleTags.includes(tag);
    const nextTags = exists
      ? profile.lifestyleTags.filter((t) => t !== tag)
      : [...profile.lifestyleTags, tag];
    update('lifestyleTags', nextTags);
  };

  const handleGenerateBio = async () => {
    setBioLoading(true);
    setBioError(null);
    try {
      const bio = await generateAiBio({
        role: profile.role,
        occupation: profile.occupation,
        city: profile.city,
        locality: profile.preferredLocality,
        lifestyleTags: profile.lifestyleTags,
        budget: profile.maxBudget,
      });
      if (bio) update('bio', bio);
    } catch (err) {
      setBioError(err instanceof Error ? err.message : 'Could not draft bio right now.');
    } finally {
      setBioLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
            Profile & Preferences
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Your preferences power compatibility scoring and stay stored locally in your browser.
          </p>
        </div>
        {savedNotice && (
          <span className="text-xs font-medium text-teal-700 dark:text-teal-400">
            {savedNotice}
          </span>
        )}
      </div>

      {/* Appearance & Currency */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Display & Mode
        </h3>

        <div className="grid sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Theme
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => update('theme', 'light')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-md transition-colors ${
                  profile.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => update('theme', 'dark')}
                className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium rounded-md transition-colors ${
                  profile.theme === 'dark'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Currency
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['INR', 'USD'] as CurrencyCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => update('currency', code)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors ${
                    profile.currency === code
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {code === 'INR' ? 'INR (₹)' : 'USD ($)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Default discovery mode
          </span>
          <div className="grid sm:grid-cols-2 gap-2">
            {(
              [
                { id: 'seeking_room', label: 'Looking for a Room' },
                { id: 'seeking_roommate', label: 'Looking for a Roommate' },
              ] as Array<{ id: UserRole; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('role', opt.id)}
                className={`px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors ${
                  profile.role === opt.id
                    ? 'bg-teal-50 text-teal-800 border-teal-600 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-500'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Personal Profile */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Your Flatmate Profile
          </h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <ShieldCheck className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            Verified badge
            <input
              type="checkbox"
              checked={profile.verified}
              onChange={(e) => update('verified', e.target.checked)}
              className="w-4 h-4 accent-teal-700 dark:accent-teal-400"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Name
            </label>
            <input
              type="text"
              value={profile.name}
              onChange={(e) => update('name', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Occupation
            </label>
            <select
              value={profile.occupation}
              onChange={(e) => update('occupation', e.target.value as Occupation)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="Working Professional">Working Professional</option>
              <option value="Student">Student</option>
              <option value="Founder / Freelancer">Founder / Freelancer</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              City
            </label>
            <select
              value={profile.city}
              onChange={(e) => update('city', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {POPULAR_CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Preferred locality
            </label>
            <input
              type="text"
              value={profile.preferredLocality}
              onChange={(e) => update('preferredLocality', e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Target monthly budget (₹)
            </label>
            <input
              type="number"
              min={4000}
              step={500}
              value={profile.maxBudget}
              onChange={(e) => update('maxBudget', Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-mono-num"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Move-in timeline
            </label>
            <select
              value={profile.moveIn}
              onChange={(e) => update('moveIn', e.target.value as MoveInTimeline)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              <option value="Immediate">Immediate</option>
              <option value="This Month">This Month</option>
              <option value="Next Month">Next Month</option>
            </select>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Your lifestyle habits
          </span>
          <div className="flex flex-wrap gap-2">
            {ALL_LIFESTYLE_TAGS.map((tag) => {
              const active = profile.lifestyleTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    active
                      ? 'bg-teal-50 text-teal-800 border-teal-600 dark:bg-teal-950/70 dark:text-teal-200 dark:border-teal-500'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              About me
            </label>
            <button
              type="button"
              onClick={handleGenerateBio}
              disabled={bioLoading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline disabled:opacity-60"
            >
              {bioLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PenLine className="w-3.5 h-3.5" />}
              {bioLoading ? 'Drafting...' : 'Rewrite with AI'}
            </button>
          </div>
          <textarea
            rows={3}
            value={profile.bio}
            onChange={(e) => update('bio', e.target.value)}
            className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          />
          {bioError && <p className="text-xs text-amber-800 dark:text-amber-300">{bioError}</p>}
        </div>
      </section>

      {/* Data & Safety Controls */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Data & Safety
        </h3>

        <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Sample listings
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {hasSampleData
                ? 'Demo listings are currently loaded so you can test search and matching right away.'
                : 'Sample listings have been cleared. Only your own posts are visible.'}
            </p>
          </div>
          {hasSampleData ? (
            <button
              type="button"
              onClick={onClearSampleData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-red-200 dark:border-red-900/70 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Sample Data
            </button>
          ) : (
            <button
              type="button"
              onClick={onRestoreSampleData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore Samples
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Refresh match scores
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Clear cached compatibility scores after updating your preferences.
            </p>
          </div>
          <button
            type="button"
            onClick={onClearAiCache}
            className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            Clear Cached Scores
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Blocked & reported listings
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {blockedCount === 0
                ? 'No listings are currently blocked.'
                : `${blockedCount} ${blockedCount === 1 ? 'listing is' : 'listings are'} hidden from your feed.`}
            </p>
          </div>
          {blockedCount > 0 && (
            <button
              type="button"
              onClick={onResetSafetyLists}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Unblock All
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
