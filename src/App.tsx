import {
  ArrowUpRight,
  Bookmark,
  Check,
  Gauge,
  LayoutGrid,
  Loader2,
  Map as MapIcon,
  MessageSquare,
  Moon,
  SlidersHorizontal,
  Sun,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatDrawer } from './components/ChatDrawer';
import { CreateListingModal } from './components/CreateListingModal';
import { FilterSidebar } from './components/FilterSidebar';
import { ListingCard, ListingCardSkeleton } from './components/ListingCard';
import { LocalityClusterView } from './components/LocalityClusterView';
import { MatchDetailModal } from './components/MatchDetailModal';
import { Navbar } from './components/Navbar';
import { ProfileSettings } from './components/ProfileSettings';
import { SearchBar } from './components/SearchBar';
import {
  analyzeCompatibility,
  checkAiHealth,
  parseNaturalLanguageSearch,
} from './services/geminiService';
import { storageService } from './services/storage';
import {
  ALL_LIFESTYLE_TAGS,
  POPULAR_CITIES,
  type AppSection,
  type CompatibilityResult,
  type ConnectionStatus,
  type Conversation,
  type CurrencyCode,
  type FilterState,
  type GenderPreference,
  type LifestyleTag,
  type Listing,
  type MoveInTimeline,
  type RoomType,
  type UserProfile,
  type UserRole,
  type ViewMode,
} from './types';
import {
  CITY_COORDS,
  findNearestCity,
  formatMoney,
  formatRelativeTime,
  getCompatibilityTier,
  getInitials,
  getListingDistanceKm,
} from './utils/format';

type SortOption = 'best_match' | 'rent_asc' | 'rent_desc' | 'newest' | 'nearest';

const HERO_IMG_PRIMARY = '/src/assets/images/room_indiranagar_balcony_1797690865154.jpg';
const HERO_IMG_SECONDARY = '/src/assets/images/room_gachibowli_modern_1797690863496.jpg';

const DEFAULT_FILTERS: FilterState = {
  query: '',
  city: '',
  locality: '',
  maxRent: 45000,
  radiusKm: 25,
  moveIn: '',
  roomType: '',
  genderPreference: '',
  lifestyleTags: [],
  verifiedOnly: false,
};

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => storageService.getProfile());
  const [listings, setListings] = useState<Listing[]>(() => storageService.getListings());
  const [bookmarks, setBookmarks] = useState<string[]>(() => storageService.getBookmarks());
  const [conversations, setConversations] = useState<Conversation[]>(() =>
    storageService.getConversations()
  );
  const [compatibilityMap, setCompatibilityMap] = useState<Record<string, CompatibilityResult>>(
    () => storageService.getCompatibilityMap()
  );
  const [blockedIds, setBlockedIds] = useState<string[]>(() => storageService.getBlockedIds());

  const [activeSection, setActiveSection] = useState<AppSection>('discover');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [sortBy, setSortBy] = useState<SortOption>('best_match');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Geolocation state
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [detectedLabel, setDetectedLabel] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);

  // AI Search & Scoring state
  const [isParsingSearch, setIsParsingSearch] = useState(false);
  const [searchSummary, setSearchSummary] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isScoringBatch, setIsScoringBatch] = useState(false);
  const [scoringError, setScoringError] = useState<string | null>(null);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [activeKeywords, setActiveKeywords] = useState<string[]>([]);
  const autoScoredRef = useRef<Set<string>>(new Set());

  // Modals & Drawers
  const [selectedListingId, setSelectedListingId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [chatListingId, setChatListingId] = useState<string | null>(null);
  const [chatPrefill, setChatPrefill] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Sync Tailwind v4 class-based dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', profile.theme === 'dark');
  }, [profile.theme]);

  useEffect(() => {
    checkAiHealth().then((status) => setAiAvailable(status.aiConfigured));
  }, []);

  const updateProfile = useCallback((next: UserProfile) => {
    setProfile(next);
    storageService.saveProfile(next);
  }, []);

  const handleToggleTheme = () => {
    updateProfile({ ...profile, theme: profile.theme === 'dark' ? 'light' : 'dark' });
  };

  const handleCurrencyChange = (code: CurrencyCode) => {
    updateProfile({ ...profile, currency: code });
  };

  const handleRoleChange = (role: UserRole) => {
    updateProfile({ ...profile, role });
    setSearchSummary(null);
    setScoringError(null);
  };

  const connectionMap = useMemo(() => {
    const map: Record<string, ConnectionStatus> = {};
    for (const conv of conversations) {
      map[conv.listingId] = conv.status;
    }
    return map;
  }, [conversations]);

  const targetKind = profile.role === 'seeking_room' ? 'room' : 'seeker';

  // Counts per city for quick city bar
  const cityCounts = useMemo(() => {
    const blockedSet = new Set(blockedIds);
    const counts: Record<string, number> = {};
    for (const item of listings) {
      if (blockedSet.has(item.id) || item.kind !== targetKind) continue;
      counts[item.city] = (counts[item.city] ?? 0) + 1;
    }
    return counts;
  }, [listings, blockedIds, targetKind]);

  const filteredListings = useMemo(() => {
    const blockedSet = new Set(blockedIds);
    const locQuery = filters.locality.trim().toLowerCase();
    const textQuery = filters.query.trim().toLowerCase();

    const list = listings.filter((item) => {
      if (blockedSet.has(item.id)) return false;
      if (item.kind !== targetKind) return false;
      if (filters.city && item.city.toLowerCase() !== filters.city.toLowerCase()) return false;
      if (locQuery) {
        const hay = `${item.locality} ${item.landmark} ${item.city}`.toLowerCase();
        if (!hay.includes(locQuery)) return false;
      }
      if (filters.maxRent < 45000 && item.monthlyRent > filters.maxRent) return false;
      if (filters.moveIn && item.moveIn !== filters.moveIn) return false;
      if (filters.roomType && item.roomType !== filters.roomType) return false;
      if (
        filters.genderPreference &&
        filters.genderPreference !== 'Any' &&
        item.genderPreference !== 'Any' &&
        item.genderPreference !== filters.genderPreference
      ) {
        return false;
      }
      if (filters.verifiedOnly && !item.verified) return false;
      if (filters.lifestyleTags.length > 0) {
        const hasAll = filters.lifestyleTags.every((tag) => item.lifestyleTags.includes(tag));
        if (!hasAll) return false;
      }
      if (userCoords && !filters.city && !locQuery && filters.radiusKm < 40) {
        const d = getListingDistanceKm(item, userCoords);
        if (d !== null && d > filters.radiusKm) return false;
      }
      if (activeKeywords.length > 0 && !searchSummary) {
        const hay = `${item.title} ${item.description} ${item.locality} ${item.landmark}`.toLowerCase();
        if (!activeKeywords.some((kw) => hay.includes(kw.toLowerCase()))) return false;
      } else if (textQuery && !searchSummary) {
        const hay = `${item.title} ${item.description} ${item.locality} ${item.city} ${item.landmark} ${item.lifestyleTags.join(' ')}`.toLowerCase();
        const terms = textQuery.split(/\s+/).filter((t) => t.length > 2);
        if (terms.length > 0 && !terms.some((t) => hay.includes(t))) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'rent_asc') return a.monthlyRent - b.monthlyRent;
      if (sortBy === 'rent_desc') return b.monthlyRent - a.monthlyRent;
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'nearest' && userCoords) {
        const dA = getListingDistanceKm(a, userCoords) ?? 9999;
        const dB = getListingDistanceKm(b, userCoords) ?? 9999;
        return dA - dB;
      }
      const scoreA = compatibilityMap[a.id]?.score ?? -1;
      const scoreB = compatibilityMap[b.id]?.score ?? -1;
      if (scoreA !== scoreB) return scoreB - scoreA;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    listings,
    blockedIds,
    targetKind,
    filters,
    userCoords,
    compatibilityMap,
    activeKeywords,
    searchSummary,
    sortBy,
  ]);

  // Top Match Spotlight when scores exist and grid has >= 2 items
  const topSpotlight = useMemo(() => {
    if (viewMode !== 'grid' || filteredListings.length < 2) return null;
    let best: Listing | null = null;
    let bestScore = -1;
    for (const item of filteredListings) {
      const s = compatibilityMap[item.id]?.score ?? -1;
      if (s > bestScore) {
        bestScore = s;
        best = item;
      }
    }
    if (!best || bestScore < 75) return null;
    return { listing: best, compat: compatibilityMap[best.id] };
  }, [viewMode, filteredListings, compatibilityMap]);

  const savedListings = useMemo(() => {
    const savedSet = new Set(bookmarks);
    const blockedSet = new Set(blockedIds);
    return listings.filter((item) => savedSet.has(item.id) && !blockedSet.has(item.id));
  }, [listings, bookmarks, blockedIds]);

  const activeConversations = useMemo(() => {
    const listingById = new Map(listings.map((l) => [l.id, l]));
    return conversations
      .filter((c) => listingById.has(c.listingId) && (c.messages.length > 0 || c.status !== 'none'))
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .map((conv) => ({ conv, listing: listingById.get(conv.listingId)! }));
  }, [conversations, listings]);

  // Active removable filter summary items
  const activeFilterChips = useMemo(() => {
    const items: Array<{ key: string; label: string; remove: () => void }> = [];
    if (filters.city) {
      items.push({
        key: 'city',
        label: filters.city,
        remove: () => setFilters((p) => ({ ...p, city: '' })),
      });
    }
    if (filters.locality) {
      items.push({
        key: 'locality',
        label: `Area: ${filters.locality}`,
        remove: () => setFilters((p) => ({ ...p, locality: '' })),
      });
    }
    if (filters.maxRent < 45000) {
      items.push({
        key: 'rent',
        label: `Under ${formatMoney(filters.maxRent, profile.currency)}`,
        remove: () => setFilters((p) => ({ ...p, maxRent: 45000 })),
      });
    }
    if (filters.moveIn) {
      items.push({
        key: 'moveIn',
        label: `Move-in: ${filters.moveIn}`,
        remove: () => setFilters((p) => ({ ...p, moveIn: '' })),
      });
    }
    if (filters.roomType) {
      items.push({
        key: 'roomType',
        label: filters.roomType,
        remove: () => setFilters((p) => ({ ...p, roomType: '' })),
      });
    }
    if (filters.genderPreference) {
      items.push({
        key: 'gender',
        label: `Pref: ${filters.genderPreference}`,
        remove: () => setFilters((p) => ({ ...p, genderPreference: '' })),
      });
    }
    if (filters.verifiedOnly) {
      items.push({
        key: 'verified',
        label: 'Verified only',
        remove: () => setFilters((p) => ({ ...p, verifiedOnly: false })),
      });
    }
    for (const tag of filters.lifestyleTags) {
      items.push({
        key: `tag-${tag}`,
        label: tag,
        remove: () =>
          setFilters((p) => ({
            ...p,
            lifestyleTags: p.lifestyleTags.filter((t) => t !== tag),
          })),
      });
    }
    return items;
  }, [filters, profile.currency]);

  // Run batch AI compatibility scoring
  const runCompatibilityScoring = useCallback(
    async (itemsToScore: Listing[], silentIfNoKey = false) => {
      if (itemsToScore.length === 0) return;
      setIsScoringBatch(true);
      setScoringError(null);
      try {
        const results = await analyzeCompatibility(
          { ...profile, searchQuery: filters.query },
          itemsToScore
        );
        setCompatibilityMap((prev) => {
          const next = { ...prev };
          for (const res of results) {
            next[res.id] = res;
          }
          storageService.saveCompatibilityMap(next);
          return next;
        });
      } catch (err) {
        if (!silentIfNoKey) {
          setScoringError(
            err instanceof Error ? err.message : 'Could not calculate compatibility scores.'
          );
        }
      } finally {
        setIsScoringBatch(false);
      }
    },
    [profile, filters.query]
  );

  useEffect(() => {
    if (!aiAvailable || isScoringBatch) return;
    const unscored = filteredListings.filter(
      (item) => !compatibilityMap[item.id] && !autoScoredRef.current.has(item.id)
    );
    if (unscored.length === 0) return;
    for (const item of unscored) autoScoredRef.current.add(item.id);
    runCompatibilityScoring(unscored.slice(0, 6), true);
  }, [aiAvailable, filteredListings, compatibilityMap, isScoringBatch, runCompatibilityScoring]);

  const handleAiSearch = async (query: string) => {
    if (!query) return;
    setIsParsingSearch(true);
    setSearchError(null);
    setSearchSummary(null);
    try {
      const parsed = await parseNaturalLanguageSearch(query);
      const validTags = (parsed.lifestyleTags || []).filter((t): t is LifestyleTag =>
        ALL_LIFESTYLE_TAGS.includes(t as LifestyleTag)
      );
      const moveInVal = ['Immediate', 'This Month', 'Next Month'].includes(parsed.moveIn)
        ? (parsed.moveIn as MoveInTimeline)
        : '';
      const roomTypeVal = ['Private', 'Shared', 'Entire Flat'].includes(parsed.roomType)
        ? (parsed.roomType as RoomType)
        : '';
      const genderVal = ['Any', 'Female', 'Male'].includes(parsed.genderPreference)
        ? (parsed.genderPreference as GenderPreference)
        : '';

      setFilters((prev) => ({
        ...prev,
        query,
        city: parsed.city || '',
        locality: parsed.locality || '',
        maxRent: parsed.maxRent && parsed.maxRent >= 4000 ? Math.min(45000, parsed.maxRent) : 45000,
        moveIn: moveInVal,
        roomType: roomTypeVal,
        genderPreference: genderVal,
        lifestyleTags: validTags,
      }));
      setActiveKeywords(parsed.keywords || []);
      setSearchSummary(parsed.summary || 'Updated filters from your search.');
      setActiveSection('discover');
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : 'Could not run AI search parsing. Use the filter sidebar to narrow results.'
      );
    } finally {
      setIsParsingSearch(false);
    }
  };

  const handleClearSearch = () => {
    setFilters(DEFAULT_FILTERS);
    setActiveKeywords([]);
    setSearchSummary(null);
    setSearchError(null);
  };

  const handleQuickCityJump = (city: string, locality = '') => {
    setFilters((prev) => ({ ...prev, city, locality }));
    setSearchSummary(null);
    document.getElementById('results-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setSearchError('Geolocation is not supported in this browser. Pick a city below instead.');
      return;
    }
    setIsLocating(true);
    setSearchError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const nearest = findNearestCity(coords.lat, coords.lng);
        setUserCoords(coords);
        setDetectedLabel(nearest);
        setFilters((prev) => ({ ...prev, city: nearest, locality: '' }));
        setIsLocating(false);
        showToast(`Showing listings near ${nearest}`);
      },
      () => {
        const fallbackCity = profile.city || 'Hyderabad';
        const fallbackCoords = CITY_COORDS[fallbackCity.toLowerCase()] ?? CITY_COORDS.hyderabad;
        setUserCoords(fallbackCoords);
        setDetectedLabel(fallbackCity);
        setFilters((prev) => ({ ...prev, city: fallbackCity }));
        setIsLocating(false);
        showToast(`Location access declined — using ${fallbackCity}`);
      },
      { timeout: 6000 }
    );
  };

  const handleToggleBookmark = (id: string) => {
    const next = storageService.toggleBookmark(id);
    setBookmarks(next);
    showToast(next.includes(id) ? 'Saved to your shortlist' : 'Removed from saved');
  };

  const upsertConversation = (
    listingId: string,
    updater: (existing: Conversation) => Conversation
  ) => {
    setConversations((prev) => {
      const idx = prev.findIndex((c) => c.listingId === listingId);
      const base: Conversation =
        idx >= 0
          ? prev[idx]
          : {
              listingId,
              status: 'none',
              messages: [],
              updatedAt: new Date().toISOString(),
            };
      const updated = updater(base);
      const next = idx >= 0 ? prev.map((c, i) => (i === idx ? updated : c)) : [updated, ...prev];
      storageService.saveConversations(next);
      return next;
    });
  };

  const handleSendInterest = (listing: Listing) => {
    upsertConversation(listing.id, (existing) => ({
      ...existing,
      status: existing.status === 'accepted' ? 'accepted' : 'interest_sent',
      updatedAt: new Date().toISOString(),
      messages:
        existing.messages.length === 0
          ? [
              {
                id: `sys-${Date.now()}`,
                sender: 'system',
                text: `You sent interest to ${listing.hostName}. Exact address unlocks once both sides accept.`,
                timestamp: new Date().toISOString(),
              },
            ]
          : existing.messages,
    }));
    showToast(`Interest sent to ${listing.hostName}`);
  };

  const handleOpenChat = (listing: Listing, prefillMessage?: string) => {
    setSelectedListingId(null);
    setChatListingId(listing.id);
    if (prefillMessage) setChatPrefill(prefillMessage);
  };

  const handleSendMessage = (listingId: string, text: string) => {
    upsertConversation(listingId, (existing) => ({
      ...existing,
      status: existing.status === 'none' ? 'interest_sent' : existing.status,
      updatedAt: new Date().toISOString(),
      messages: [
        ...existing.messages,
        {
          id: `msg-${Date.now()}`,
          sender: 'me',
          text,
          timestamp: new Date().toISOString(),
        },
      ],
    }));
  };

  const handleAcceptDemoMatch = (listingId: string) => {
    const target = listings.find((l) => l.id === listingId);
    upsertConversation(listingId, (existing) => ({
      ...existing,
      status: 'accepted',
      updatedAt: new Date().toISOString(),
      messages: [
        ...existing.messages,
        {
          id: `sys-accept-${Date.now()}`,
          sender: 'system',
          text: `${target?.hostName ?? 'Match'} accepted your connection request. Locality details are now unlocked.`,
          timestamp: new Date().toISOString(),
        },
      ],
    }));
    showToast('Mutual match accepted (demo)');
  };

  const handleCreateListing = (listing: Listing) => {
    const next = storageService.addListing(listing);
    setListings(next);
    const targetRole: UserRole = listing.kind === 'room' ? 'seeking_room' : 'seeking_roommate';
    updateProfile({ ...profile, role: targetRole });
    setActiveSection('discover');
    showToast(
      listing.kind === 'room'
        ? 'Room listing published locally'
        : 'Seeker profile published locally'
    );
  };

  const handleReport = (id: string) => {
    storageService.reportListing(id);
    showToast('Listing reported for review.');
  };

  const handleBlock = (id: string) => {
    const next = storageService.blockListing(id);
    setBlockedIds(next);
    showToast('Listing blocked and hidden from your feed.');
  };

  const handleClearSampleData = () => {
    const next = storageService.clearSampleData();
    setListings(next);
    setBookmarks(storageService.getBookmarks());
    setConversations(storageService.getConversations());
    showToast('Sample data cleared.');
  };

  const handleRestoreSampleData = () => {
    const next = storageService.restoreSampleData();
    setListings(next);
    autoScoredRef.current.clear();
    showToast('Sample listings restored.');
  };

  const handleResetSafety = () => {
    storageService.resetAllSafetyLists();
    setBlockedIds([]);
    showToast('Blocked listings restored.');
  };

  const handleClearAiCache = () => {
    storageService.clearCompatibilityCache();
    autoScoredRef.current.clear();
    setCompatibilityMap({});
    showToast('Cached compatibility scores cleared.');
  };

  const selectedListing = listings.find((l) => l.id === selectedListingId) ?? null;
  const chatListing = listings.find((l) => l.id === chatListingId) ?? null;
  const chatConversation = chatListing
    ? conversations.find((c) => c.listingId === chatListing.id) ?? null
    : null;
  const hasSampleData = listings.some((l) => Boolean(l.isSample));

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F8FA] text-slate-950 dark:bg-[#070D19] dark:text-slate-100">
      <Navbar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        userRole={profile.role}
        savedCount={savedListings.length}
        messageCount={activeConversations.length}
        onOpenCreate={() => setCreateOpen(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:py-10">
        {activeSection === 'discover' && (
          <div className="space-y-8 sm:space-y-10">
            {/* Editorial Split Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
              {/* Left: Command & Copy */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-6 py-1 sm:py-2">
                <div className="space-y-5">
                  {/* Top utility row: Role Switcher + Theme Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="tablist"
                      aria-label="Choose your mode"
                      className="inline-flex p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700/80"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={profile.role === 'seeking_room'}
                        onClick={() => handleRoleChange('seeking_room')}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                          profile.role === 'seeking_room'
                            ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                        }`}
                      >
                        Looking for a Room
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={profile.role === 'seeking_roommate'}
                        onClick={() => handleRoleChange('seeking_roommate')}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                          profile.role === 'seeking_roommate'
                            ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                        }`}
                      >
                        Looking for a Roommate
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleToggleTheme}
                      aria-label={`Switch to ${profile.theme === 'dark' ? 'light' : 'dark'} mode`}
                      title={`Switch to ${profile.theme === 'dark' ? 'light' : 'dark'} mode`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    >
                      {profile.theme === 'dark' ? (
                        <>
                          <Sun className="w-3.5 h-3.5" />
                          <span>Light</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5" />
                          <span>Dark</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Display Headline */}
                  <div className="space-y-3 pt-1">
                    <h1
                      className="font-display font-extrabold tracking-[-0.03em] text-slate-950 dark:text-white leading-[1.06]"
                      style={{
                        fontSize: 'clamp(2.1rem, 4.2vw, 3.35rem)',
                        textWrap: 'balance',
                      }}
                    >
                      Shared living built around how you actually live.
                    </h1>
                    <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                      Search by locality in plain language, compare real lifestyle compatibility, and keep exact addresses private until both sides accept.
                    </p>
                  </div>
                </div>

                {/* Smart Search Bar */}
                <div className="pt-2">
                  <SearchBar
                    value={filters.query}
                    onChange={(val) => {
                      setFilters((prev) => ({ ...prev, query: val }));
                      if (!val.trim()) {
                        setSearchSummary(null);
                        setActiveKeywords([]);
                      }
                    }}
                    onSubmitAiSearch={handleAiSearch}
                    onClear={handleClearSearch}
                    onDetectLocation={handleDetectLocation}
                    isParsing={isParsingSearch}
                    isLocating={isLocating}
                    detectedLabel={detectedLabel}
                    lastSummary={searchSummary}
                    errorMessage={searchError}
                  />
                </div>
              </div>

              {/* Right: Architectural Photography Collage */}
              <div className="hidden lg:grid lg:col-span-5 grid-cols-12 gap-3.5 items-stretch min-h-[360px]">
                <button
                  type="button"
                  onClick={() => handleQuickCityJump('Bengaluru', 'Indiranagar')}
                  className="group relative col-span-7 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <img
                    src={HERO_IMG_PRIMARY}
                    alt="Sunlit balcony apartment in Indiranagar, Bengaluru"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
                  />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-2 text-white">
                    <div>
                      <p className="text-xs text-white/80">Bengaluru</p>
                      <p className="font-display text-base font-bold leading-tight">Indiranagar</p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-white/85 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </button>

                <div className="col-span-5 flex flex-col gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleQuickCityJump('Hyderabad', 'Gachibowli')}
                    className="group relative flex-1 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <img
                      src={HERO_IMG_SECONDARY}
                      alt="Modern sunlit private bedroom in Gachibowli, Hyderabad"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
                    />
                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2 text-white">
                      <div>
                        <p className="text-[11px] text-white/80">Hyderabad</p>
                        <p className="font-display text-sm font-bold leading-tight">Gachibowli</p>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-white/85" />
                    </div>
                  </button>

                  <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-2">
                    <p className="font-display text-sm font-bold text-slate-950 dark:text-white leading-snug">
                      {Object.keys(cityCounts).length} active cities
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Exact apartment addresses stay locked until both sides accept chat.
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Quick City Filter Strip */}
            <div
              id="results-workspace"
              className="scroll-mt-20 flex flex-wrap items-center justify-between gap-3 border-y border-slate-200/90 dark:border-slate-800 py-3"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto rm-no-scrollbar max-w-full">
                <button
                  type="button"
                  onClick={() => setFilters((prev) => ({ ...prev, city: '', locality: '' }))}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    !filters.city
                      ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  All cities
                </button>
                {POPULAR_CITIES.map((city) => {
                  const active = filters.city === city;
                  const count = cityCounts[city] ?? 0;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setFilters((prev) => ({ ...prev, city, locality: '' }))}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-950 text-white dark:bg-white dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      {city}
                      {count > 0 ? (
                        <span className={`ml-1.5 font-mono-num text-[11px] ${active ? 'opacity-75' : 'text-slate-400 dark:text-slate-500'}`}>
                          {count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <label htmlFor="sort-select" className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  Sort
                </label>
                <select
                  id="sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                >
                  <option value="best_match">Best match</option>
                  <option value="rent_asc">Rent: Low to high</option>
                  <option value="rent_desc">Rent: High to low</option>
                  <option value="newest">Newest</option>
                  {userCoords && <option value="nearest">Nearest first</option>}
                </select>
              </div>
            </div>

            {/* Main Workspace Grid */}
            <div className="flex flex-col lg:flex-row gap-7 items-start">
              <FilterSidebar
                filters={filters}
                onChange={(next) => {
                  setFilters(next);
                  setSearchSummary(null);
                }}
                onReset={handleClearSearch}
                currency={profile.currency}
                onCurrencyChange={handleCurrencyChange}
                mobileOpen={mobileFiltersOpen}
                onCloseMobile={() => setMobileFiltersOpen(false)}
              />

              <div className="flex-1 min-w-0 w-full space-y-5">
                {/* Workspace Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white whitespace-nowrap">
                      {profile.role === 'seeking_room' ? 'Available rooms' : 'Roommate seekers'}
                    </h2>
                    <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                      {filteredListings.length}
                    </span>
                    {hasSampleData && (
                      <span className="hidden sm:inline text-xs text-slate-400 dark:text-slate-500">
                        · Sample data active
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(true)}
                      className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      Filters
                    </button>

                    <button
                      type="button"
                      onClick={() => runCompatibilityScoring(filteredListings.slice(0, 8), false)}
                      disabled={isScoringBatch || filteredListings.length === 0}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-teal-700/70 dark:border-teal-400/70 text-teal-900 dark:text-teal-200 bg-teal-50/70 dark:bg-teal-950/50 hover:bg-teal-100/70 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap disabled:opacity-50"
                    >
                      {isScoringBatch ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Gauge className="w-3.5 h-3.5" />
                      )}
                      {isScoringBatch ? 'Scoring...' : 'Score Matches'}
                    </button>

                    <div className="inline-flex p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80">
                      <button
                        type="button"
                        onClick={() => setViewMode('grid')}
                        aria-label="Grid view"
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                          viewMode === 'grid'
                            ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('cluster')}
                        aria-label="Locality cluster view"
                        className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors ${
                          viewMode === 'cluster'
                            ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <MapIcon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Localities</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Removable Active Filter Chips */}
                {activeFilterChips.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {activeFilterChips.map((chip) => (
                      <button
                        key={chip.key}
                        type="button"
                        onClick={chip.remove}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-500 transition-colors"
                      >
                        <span>{chip.label}</span>
                        <X className="w-3 h-3 text-slate-400" />
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      className="px-2 py-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                    >
                      Clear all
                    </button>
                  </div>
                )}

                {scoringError && (
                  <p className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3">
                    {scoringError}
                  </p>
                )}

                {/* Featured Top Match Banner */}
                {topSpotlight && !isParsingSearch && (
                  <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden grid grid-cols-1 md:grid-cols-12">
                    <div className="md:col-span-4 relative bg-slate-100 dark:bg-slate-800 min-h-[160px]">
                      {topSpotlight.listing.imageUrl ? (
                        <img
                          src={topSpotlight.listing.imageUrl}
                          alt={topSpotlight.listing.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full rm-arch-grid flex items-center justify-center p-6">
                          <div className="w-16 h-16 rounded-2xl bg-slate-950 text-white dark:bg-teal-400 dark:text-slate-950 flex items-center justify-center font-display text-2xl font-extrabold">
                            {getInitials(topSpotlight.listing.hostName)}
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-teal-800 dark:text-teal-300">
                            Top match for your routine
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-xs font-semibold ${
                              getCompatibilityTier(topSpotlight.compat.score).classes
                            }`}
                          >
                            <span className="font-mono-num">{topSpotlight.compat.score}%</span>
                            <span aria-hidden="true">·</span>
                            <span>{getCompatibilityTier(topSpotlight.compat.score).label}</span>
                          </span>
                        </div>
                        <h3 className="font-display text-lg sm:text-xl font-bold text-slate-950 dark:text-white leading-snug">
                          {topSpotlight.listing.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                          {topSpotlight.listing.locality}, {topSpotlight.listing.city} ·{' '}
                          <span className="font-mono-num font-semibold text-slate-950 dark:text-white">
                            {formatMoney(topSpotlight.listing.monthlyRent, profile.currency)}/mo
                          </span>
                          {topSpotlight.compat.matchReasons[0]
                            ? ` · ${topSpotlight.compat.matchReasons[0]}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedListingId(topSpotlight.listing.id)}
                          className="px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950 dark:hover:bg-teal-300 rounded-lg transition-colors"
                        >
                          View Match Analysis
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenChat(topSpotlight.listing, topSpotlight.compat.icebreaker)
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Start Chat
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Results Grid / Cluster / Loading / Empty */}
                {isParsingSearch ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    <ListingCardSkeleton />
                    <ListingCardSkeleton />
                    <ListingCardSkeleton />
                  </div>
                ) : filteredListings.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-12 text-center space-y-4">
                    <div className="space-y-1.5 max-w-md mx-auto">
                      <h3 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                        No matching {profile.role === 'seeking_room' ? 'rooms' : 'seekers'} found
                      </h3>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {listings.length === 0
                          ? 'Your workspace is empty. Post a listing or restore sample listings from Settings.'
                          : 'Try widening your budget slider, switching cities, or clearing a lifestyle filter.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      {listings.length > 0 && (
                        <button
                          type="button"
                          onClick={handleClearSearch}
                          className="px-4 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                        >
                          Reset Filters
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setCreateOpen(true)}
                        className="px-4 py-2 text-sm font-semibold rounded-lg text-white bg-slate-950 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950"
                      >
                        {profile.role === 'seeking_roommate' ? 'Post a Room' : 'Create Profile'}
                      </button>
                    </div>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {filteredListings.map((listing) => (
                      <ListingCard
                        key={listing.id}
                        listing={listing}
                        currency={profile.currency}
                        compatibility={compatibilityMap[listing.id]}
                        isScoring={isScoringBatch && !compatibilityMap[listing.id]}
                        isBookmarked={bookmarks.includes(listing.id)}
                        connectionStatus={connectionMap[listing.id] ?? 'none'}
                        distanceKm={getListingDistanceKm(listing, userCoords)}
                        onOpenDetail={(item) => setSelectedListingId(item.id)}
                        onToggleBookmark={handleToggleBookmark}
                        onSendInterest={handleSendInterest}
                        onOpenChat={(item) => handleOpenChat(item)}
                      />
                    ))}
                  </div>
                ) : (
                  <LocalityClusterView
                    listings={filteredListings}
                    currency={profile.currency}
                    compatibilityMap={compatibilityMap}
                    connections={connectionMap}
                    userCoords={userCoords}
                    onOpenDetail={(item) => setSelectedListingId(item.id)}
                    onOpenChat={(item) => handleOpenChat(item)}
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {activeSection === 'saved' && (
          <div className="space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                  Saved Shortlist
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Compare your bookmarked rooms and prospective flatmates side by side.
                </p>
              </div>
              {savedListings.length > 0 && (
                <span className="font-mono-num text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {savedListings.length} saved
                </span>
              )}
            </div>

            {savedListings.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-14 text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <Bookmark className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    No saved listings yet
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Bookmark any room or roommate profile to compare options here before messaging.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('discover')}
                  className="px-4 py-2.5 text-sm font-semibold rounded-lg text-white bg-slate-950 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950"
                >
                  Browse Listings
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {savedListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    currency={profile.currency}
                    compatibility={compatibilityMap[listing.id]}
                    isBookmarked={true}
                    connectionStatus={connectionMap[listing.id] ?? 'none'}
                    distanceKm={getListingDistanceKm(listing, userCoords)}
                    onOpenDetail={(item) => setSelectedListingId(item.id)}
                    onToggleBookmark={handleToggleBookmark}
                    onSendInterest={handleSendInterest}
                    onOpenChat={(item) => handleOpenChat(item)}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeSection === 'messages' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="border-b border-slate-200 dark:border-slate-800 pb-4">
              <h2 className="font-display text-2xl font-bold text-slate-950 dark:text-white">
                Messages & Interests
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                Exact addresses and contact details remain hidden until both sides mutually accept.
              </p>
            </div>

            {activeConversations.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-14 text-center space-y-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto text-slate-400">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div className="space-y-1 max-w-sm mx-auto">
                  <h3 className="font-display text-base font-bold text-slate-950 dark:text-white">
                    No conversations yet
                  </h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Send interest or message a host to ask about utilities, maid charges, and house routines.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('discover')}
                  className="px-4 py-2.5 text-sm font-semibold rounded-lg text-white bg-slate-950 hover:bg-teal-800 dark:bg-teal-400 dark:text-slate-950"
                >
                  Explore Matches
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
                {activeConversations.map(({ conv, listing }) => {
                  const lastMsg = conv.messages[conv.messages.length - 1];
                  return (
                    <button
                      key={conv.listingId}
                      type="button"
                      onClick={() => handleOpenChat(listing)}
                      className="w-full text-left flex items-center gap-4 p-5 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-xl bg-slate-950 text-white dark:bg-teal-400 dark:text-slate-950 flex items-center justify-center font-display text-sm font-extrabold shrink-0">
                        {getInitials(listing.hostName)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="font-display text-[15px] font-bold text-slate-950 dark:text-white truncate">
                            {listing.hostName}
                          </p>
                          <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0">
                            {formatRelativeTime(conv.updatedAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {listing.locality}, {listing.city} ·{' '}
                          <span className="font-mono-num">
                            {formatMoney(listing.monthlyRent, profile.currency)}/mo
                          </span>{' '}
                          ·{' '}
                          <span
                            className={
                              conv.status === 'accepted'
                                ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                                : 'font-medium'
                            }
                          >
                            {conv.status === 'accepted' ? 'Mutual match' : 'Interest sent'}
                          </span>
                        </p>
                        {lastMsg && (
                          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 truncate mt-1">
                            {lastMsg.sender === 'me' ? 'You: ' : ''}
                            {lastMsg.text}
                          </p>
                        )}
                      </div>
                      <Check className="w-4 h-4 text-slate-300 dark:text-slate-600 shrink-0 hidden sm:block" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeSection === 'settings' && (
          <ProfileSettings
            profile={profile}
            hasSampleData={hasSampleData}
            blockedCount={blockedIds.length}
            onUpdateProfile={updateProfile}
            onClearSampleData={handleClearSampleData}
            onRestoreSampleData={handleRestoreSampleData}
            onResetSafetyLists={handleResetSafety}
            onClearAiCache={handleClearAiCache}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 py-7 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p className="font-display font-bold text-slate-900 dark:text-slate-200">
            RoomMatch AI
          </p>
          <p>Stored locally in your browser · Exact addresses protected until mutual acceptance.</p>
        </div>
      </footer>

      <MatchDetailModal
        listing={selectedListing}
        currency={profile.currency}
        compatibility={selectedListing ? compatibilityMap[selectedListing.id] : undefined}
        isScoring={isScoringBatch}
        isBookmarked={selectedListing ? bookmarks.includes(selectedListing.id) : false}
        connectionStatus={selectedListing ? connectionMap[selectedListing.id] ?? 'none' : 'none'}
        onClose={() => setSelectedListingId(null)}
        onAnalyzeSingle={(item) => runCompatibilityScoring([item], false)}
        onToggleBookmark={handleToggleBookmark}
        onSendInterest={handleSendInterest}
        onOpenChat={handleOpenChat}
        onReport={handleReport}
        onBlock={handleBlock}
      />

      <CreateListingModal
        open={createOpen}
        defaultKind={profile.role === 'seeking_roommate' ? 'room' : 'seeker'}
        userProfile={profile}
        currency={profile.currency}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateListing}
      />

      <ChatDrawer
        open={Boolean(chatListing)}
        listing={chatListing}
        conversation={chatConversation}
        compatibility={chatListing ? compatibilityMap[chatListing.id] : undefined}
        currency={profile.currency}
        prefillText={chatPrefill}
        onClearPrefill={() => setChatPrefill(undefined)}
        onClose={() => setChatListingId(null)}
        onSendMessage={handleSendMessage}
        onAcceptDemoMatch={handleAcceptDemoMatch}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="rm-modal-enter fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-slate-950 text-white dark:bg-white dark:text-slate-950 text-xs font-semibold shadow-xl whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
