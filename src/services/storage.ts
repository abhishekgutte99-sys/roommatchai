/**
 * RoomMatch AI — Storage Adapter
 *
 * All reads and writes are isolated here so Supabase (PostgreSQL) or another
 * backend can be swapped in later without touching UI components.
 *
 * Current implementation: browser localStorage with safe JSON guards.
 */

import { DEFAULT_USER_PROFILE, SAMPLE_LISTINGS } from '../data/sampleData';
import type { CompatibilityResult, Conversation, Listing, UserProfile } from '../types';

const KEYS = {
  profile: 'roommatch_v1_profile',
  listings: 'roommatch_v1_listings',
  bookmarks: 'roommatch_v1_bookmarks',
  conversations: 'roommatch_v1_conversations',
  compatibility: 'roommatch_v1_compatibility',
  reported: 'roommatch_v1_reported',
  blocked: 'roommatch_v1_blocked',
  samplesCleared: 'roommatch_v1_samples_cleared',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('localStorage write failed:', err);
  }
}

export const storageService = {
  // --- Profile ---
  getProfile(): UserProfile {
    const saved = readJson<Partial<UserProfile> | null>(KEYS.profile, null);
    if (!saved) return { ...DEFAULT_USER_PROFILE };
    return { ...DEFAULT_USER_PROFILE, ...saved };
  },

  saveProfile(profile: UserProfile): void {
    writeJson(KEYS.profile, profile);
  },

  // --- Listings & Seeker Profiles ---
  getListings(): Listing[] {
    const cleared = readJson<boolean>(KEYS.samplesCleared, false);
    const saved = readJson<Listing[] | null>(KEYS.listings, null);
    if (saved === null) {
      if (cleared) return [];
      writeJson(KEYS.listings, SAMPLE_LISTINGS);
      return SAMPLE_LISTINGS;
    }
    return saved;
  },

  saveListings(listings: Listing[]): void {
    writeJson(KEYS.listings, listings);
  },

  addListing(listing: Listing): Listing[] {
    const current = this.getListings();
    const next = [listing, ...current];
    this.saveListings(next);
    return next;
  },

  deleteListing(id: string): Listing[] {
    const next = this.getListings().filter((item) => item.id !== id);
    this.saveListings(next);
    return next;
  },

  clearSampleData(): Listing[] {
    writeJson(KEYS.samplesCleared, true);
    const remaining = this.getListings().filter((item) => !item.isSample);
    this.saveListings(remaining);
    const remainingIds = new Set(remaining.map((r) => r.id));

    const bookmarks = this.getBookmarks().filter((id) => remainingIds.has(id));
    this.saveBookmarks(bookmarks);

    const convs = this.getConversations().filter((c) => remainingIds.has(c.listingId));
    this.saveConversations(convs);

    return remaining;
  },

  restoreSampleData(): Listing[] {
    writeJson(KEYS.samplesCleared, false);
    const userCreated = this.getListings().filter((item) => !item.isSample);
    const next = [...SAMPLE_LISTINGS, ...userCreated];
    this.saveListings(next);
    return next;
  },

  hasSampleData(): boolean {
    return this.getListings().some((item) => Boolean(item.isSample));
  },

  // --- Bookmarks ---
  getBookmarks(): string[] {
    return readJson<string[]>(KEYS.bookmarks, []);
  },

  saveBookmarks(ids: string[]): void {
    writeJson(KEYS.bookmarks, ids);
  },

  toggleBookmark(id: string): string[] {
    const current = new Set(this.getBookmarks());
    if (current.has(id)) {
      current.delete(id);
    } else {
      current.add(id);
    }
    const next = Array.from(current);
    this.saveBookmarks(next);
    return next;
  },

  // --- Conversations ---
  getConversations(): Conversation[] {
    return readJson<Conversation[]>(KEYS.conversations, []);
  },

  saveConversations(conversations: Conversation[]): void {
    writeJson(KEYS.conversations, conversations);
  },

  // --- Compatibility Cache ---
  getCompatibilityMap(): Record<string, CompatibilityResult> {
    return readJson<Record<string, CompatibilityResult>>(KEYS.compatibility, {});
  },

  saveCompatibilityMap(map: Record<string, CompatibilityResult>): void {
    writeJson(KEYS.compatibility, map);
  },

  clearCompatibilityCache(): void {
    writeJson(KEYS.compatibility, {});
  },

  // --- Safety: Reported / Blocked ---
  getReportedIds(): string[] {
    return readJson<string[]>(KEYS.reported, []);
  },

  reportListing(id: string): string[] {
    const next = Array.from(new Set([...this.getReportedIds(), id]));
    writeJson(KEYS.reported, next);
    return next;
  },

  getBlockedIds(): string[] {
    return readJson<string[]>(KEYS.blocked, []);
  },

  blockListing(id: string): string[] {
    const next = Array.from(new Set([...this.getBlockedIds(), id]));
    writeJson(KEYS.blocked, next);
    return next;
  },

  resetAllSafetyLists(): void {
    writeJson(KEYS.reported, []);
    writeJson(KEYS.blocked, []);
  },
};
